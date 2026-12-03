import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { pickProvider, resolveVoiceId, synthesizeOne } from "./tts.mjs";
import { synthesizeVolcengine, VOLCENGINE_VOICE, volcengineConfigured } from "./volcengine-tts.mjs";

const key = "synthetic-tts-key";
const done = 'event: 152\ndata: {"code":20000000,"message":"OK","data":null}';

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), "volcengine-tts-"));
  const previous = process.env.VOLCENGINE_TTS_API_KEY;
  process.env.VOLCENGINE_TTS_API_KEY = key;
  t.after(() => {
    if (previous === undefined) delete process.env.VOLCENGINE_TTS_API_KEY;
    else process.env.VOLCENGINE_TTS_API_KEY = previous;
    rmSync(dir, { recursive: true, force: true });
  });
  return { text: "你好！", wavAbs: join(dir, "voice.wav") };
}

function streamedEvents(source) {
  const bytes = Buffer.from(source);
  return new Response(new ReadableStream({
    start(controller) {
      const firstBreak = bytes.indexOf("\r") + 1;
      const textSplit = bytes.indexOf("你") + 1;
      controller.enqueue(bytes.subarray(0, firstBreak));
      controller.enqueue(bytes.subarray(firstBreak, textSplit));
      controller.enqueue(bytes.subarray(textSplit));
      controller.close();
    },
  }));
}

test("Chinese narration uses Yunzhou at 1.18x and respects provider, speaker and speed overrides", async (t) => {
  const args = fixture(t);
  const lang = "zh-CN";
  const provider = pickProvider("auto", { lang });
  assert.equal(provider, "volcengine");
  assert.equal(pickProvider("kokoro", { lang }), "kokoro");
  const voiceId = await resolveVoiceId({ provider, lang });
  assert.equal(voiceId, "zh_male_m191_uranus_bigtts");

  const requests = [];
  t.mock.method(globalThis, "fetch", async (_, options) => {
    const { speaker, audio_params } = JSON.parse(options.body).req_params;
    requests.push([speaker, audio_params.speech_rate]);
    return new Response('event: 352\ndata: {"code":0,"data":"AAA="}\n\n' + done);
  });
  for (const overrides of [{}, { speed: 1 }, { voiceId: "another-voice" }, { lang: "en" }]) {
    const result = await synthesizeOne({ ...args, provider, lang, voiceId, ...overrides });
    assert.equal(result.ok, true, result.error);
  }
  assert.deepEqual(requests, [[voiceId, 18], [voiceId, 0], ["another-voice", 0], [voiceId, 0]]);
});

test("requests Doubao 2.0, joins fragmented PCM into a WAV, and uses native word timings", async (t) => {
  const args = fixture(t);
  assert.equal(volcengineConfigured(), true);
  const result = await synthesizeVolcengine({ ...args, speed: 1.2 }, {
    fetchImpl: async (url, options) => {
      assert.equal(url, "https://openspeech.bytedance.com/api/v3/tts/unidirectional/sse");
      assert.equal(options.headers.Accept, "text/event-stream");
      assert.equal(options.headers["X-Api-Key"], key);
      assert.equal(options.headers["X-Api-Resource-Id"], "seed-tts-2.0");
      assert.match(options.headers["X-Api-Request-Id"], /^[\da-f-]{36}$/);
      assert.equal(options.redirect, "error");
      const request = JSON.parse(options.body);
      assert.deepEqual(request.user, { uid: "video-workspace" });
      assert.deepEqual(request.req_params, {
        text: args.text,
        speaker: VOLCENGINE_VOICE,
        audio_params: { format: "pcm", sample_rate: 24000, speech_rate: 20, enable_subtitle: true },
      });
      const frames = [
        ": heartbeat",
        "id: 1\nretry: 1000\nevent: 350\ndata:",
        'event: 352\ndata: {"code":0,"data":"AQID"}',
        'event: 352\ndata: {"code":0,\ndata: "data":"BA=="}',
        'event: 351\ndata: {"code":0,"sentence":{"words":[{"word":"你","startTime":0,"endTime":0.1}]}}',
        done,
      ];
      return streamedEvents(frames.join("\n\n").replaceAll("\n", "\r\n"));
    },
  });
  assert.deepEqual(result, { ok: true, words: [{ text: "你", start: 0, end: 0.1 }] });
  const wav = readFileSync(args.wavAbs);
  assert.equal(wav.toString("ascii", 0, 4), "RIFF");
  assert.equal(wav.toString("ascii", 8, 12), "WAVE");
  assert.equal(wav.readUInt32LE(24), 24000);
  assert.equal(wav.readUInt32LE(40), 4);
  assert.deepEqual([...wav.subarray(44)], [1, 2, 3, 4]);
});

test("an unsupported subtitle language produces a WAV for the transcription fallback", async (t) => {
  const args = fixture(t);
  const result = await synthesizeVolcengine({ ...args, voiceId: "another-voice", lang: "es" }, {
    fetchImpl: async (_, options) => {
      const { req_params } = JSON.parse(options.body);
      assert.equal(req_params.speaker, "another-voice");
      assert.equal(req_params.audio_params.enable_subtitle, false);
      return new Response('event: 352\ndata: {"code":0,"data":"AAA="}\n\n' + done);
    },
  });
  assert.deepEqual(result, { ok: true, words: null });
});

test("errors and truncated streams preserve existing output and redact credentials", async (t) => {
  const args = fixture(t);
  writeFileSync(args.wavAbs, "previous voice");
  const audio = 'event: 352\ndata: {"code":0,"data":"AQI="}';
  const failures = [
    [new Response(audio), /ended before synthesis completed/],
    [new Response(`${audio}\n\nevent: 153\ndata: {"code":45000000,"message":"denied for ${key}"}`), /45000000.*redacted/],
    [new Response(`${audio}\n\nevent: 151\n\n${done}`), /failed.*151/],
    [new Response(`${audio}\n\nevent: 152\ndata: {"code":0}`), /ended before synthesis completed/],
    [Response.json({ header: { code: 45000000, message: `unauthorized ${key}` } }, { status: 403 }),
      /HTTP 403.*45000000.*redacted/],
    [new Response(done), /Empty or incomplete/],
    [new Response('event: 352\ndata: {"code":0,"data":"invalid!!"}'), /Invalid base64/],
    [new Response(`event: 352\ndata: {"code":0,"data":"AQ=="}\n\n${done}`), /incomplete 16-bit/],
  ];
  for (const [response, reason] of failures) {
    const result = await synthesizeVolcengine(args, { fetchImpl: async () => response });
    assert.equal(result.ok, false);
    assert.match(result.error, reason);
    assert.equal(result.error.includes(key), false);
    assert.equal(readFileSync(args.wavAbs, "utf8"), "previous voice");
  }
});

test("invalid speed, empty text, or a missing credential fails before fetching", async (t) => {
  const args = fixture(t);
  let calls = 0;
  const deps = { fetchImpl: () => { calls++; } };
  assert.match((await synthesizeVolcengine({ ...args, speed: 2.2 }, deps)).error, /speed/);
  assert.match((await synthesizeVolcengine({ ...args, text: "  " }, deps)).error, /empty/i);
  delete process.env.VOLCENGINE_TTS_API_KEY;
  assert.equal(volcengineConfigured(), false);
  assert.match((await synthesizeVolcengine(args, deps)).error, /VOLCENGINE_TTS_API_KEY/);
  assert.equal(calls, 0);
});
