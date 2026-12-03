import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { replaceFile } from "../../../scripts/lib/link-safe-write.mjs";

export const VOLCENGINE_VOICE = "zh_male_m191_uranus_bigtts";
export const VOLCENGINE_NARRATION_SPEED = 1.18;
const ENDPOINT = "https://openspeech.bytedance.com/api/v3/tts/unidirectional/sse";
const SAMPLE_RATE = 24000;

export function usesDefaultChineseVoice(lang, voiceId) {
  return /^zh(?:[-_]|$)/i.test(lang) && (!voiceId || voiceId === VOLCENGINE_VOICE);
}

export function volcengineConfigured() {
  return Boolean(process.env.VOLCENGINE_TTS_API_KEY?.trim());
}

// Keep a trailing CR pending in case the next network chunk starts with LF.
async function* responseLines(body) {
  let pending = "";
  for await (const chunk of body.pipeThrough(new TextDecoderStream())) {
    const lines = (pending + chunk).split(/\r\n|\r(?!$)|\n/);
    pending = lines.pop();
    yield* lines;
  }
  if (pending) yield pending.replace(/\r$/, "");
  yield ""; // Flush a final frame even when the server closes immediately after its payload.
}

async function* serverEvents(body) {
  let type = "";
  let data = [];
  for await (const line of responseLines(body)) {
    if (!line) {
      if (type || data.length) yield { type, data: data.join("\n") };
      type = "";
      data = [];
      continue;
    }
    const colon = line.indexOf(":");
    const field = colon < 0 ? line : line.slice(0, colon);
    const value = colon < 0 ? "" : line.slice(colon + 1).replace(/^ /, "");
    if (field === "event") type = value;
    if (field === "data") data.push(value);
  }
}

function pcmWav(chunks) {
  const byteLength = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  if (!byteLength || byteLength % 2) throw new Error("Empty or incomplete 16-bit PCM audio");
  const header = Buffer.alloc(44);
  header.write("RIFF");
  header.writeUInt32LE(36 + byteLength, 4);
  header.write("WAVEfmt ", 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(SAMPLE_RATE, 24);
  header.writeUInt32LE(SAMPLE_RATE * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(byteLength, 40);
  return Buffer.concat([header, ...chunks]);
}

function serviceError(payload) {
  const detail = payload?.header ?? payload;
  return [detail?.code, detail?.message].filter(Boolean).join(" ");
}

export async function synthesizeVolcengine(
  {
    text, voiceId = VOLCENGINE_VOICE, lang = "zh",
    speed = usesDefaultChineseVoice(lang, voiceId) ? VOLCENGINE_NARRATION_SPEED : 1,
    wavAbs,
  },
  { fetchImpl = fetch } = {},
) {
  const key = process.env.VOLCENGINE_TTS_API_KEY?.trim();
  try {
    if (!key) throw new Error("Set VOLCENGINE_TTS_API_KEY to your Doubao Speech API Key");
    if (typeof text !== "string" || !text.trim()) throw new Error("Speech text is empty");
    if (!Number.isFinite(speed) || speed < 0.5 || speed > 2)
      throw new Error("Volcengine TTS speed must be between 0.5 and 2");
    mkdirSync(dirname(wavAbs), { recursive: true });
    const response = await fetchImpl(ENDPOINT, {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(120_000),
      headers: {
        Accept: "text/event-stream",
        "Content-Type": "application/json",
        "X-Api-Key": key,
        "X-Api-Resource-Id": "seed-tts-2.0",
        "X-Api-Request-Id": randomUUID(),
      },
      body: JSON.stringify({
        user: { uid: "video-workspace" },
        req_params: {
          text,
          speaker: voiceId,
          audio_params: {
            format: "pcm",
            sample_rate: SAMPLE_RATE,
            speech_rate: Math.round((speed - 1) * 100),
            enable_subtitle: /^(en|zh)(?:[-_]|$)/i.test(lang),
          },
        },
      }),
    });
    if (!response.ok) {
      const payload = await response.json().catch(() => null);
      throw new Error([`HTTP ${response.status}`, serviceError(payload)].filter(Boolean).join(": "));
    }
    const chunks = [];
    const words = [];
    let finished = false;
    for await (const frame of serverEvents(response.body)) {
      const event = frame.data.trim() ? JSON.parse(frame.data) : null;
      if (["151", "153", "error"].includes(frame.type))
        throw new Error(serviceError(event) || `Session failed (event ${frame.type})`);
      if (!event) continue;
      if (event.code === 20000000 && (!frame.type || frame.type === "152")) {
        finished = true;
        break;
      }
      if (event.code !== 0) throw new Error(serviceError(event) || "Unknown response status");
      if (event.data) {
        const audio = Buffer.from(event.data, "base64");
        if (audio.toString("base64") !== event.data) throw new Error("Invalid base64 audio");
        chunks.push(audio);
      }
      for (const { word, startTime, endTime } of event.sentence?.words ?? []) {
        if (typeof word === "string" && word.trim() && Number.isFinite(startTime) &&
            Number.isFinite(endTime) && startTime >= 0 && endTime >= startTime)
          words.push({ text: word, start: startTime, end: endTime });
      }
    }
    if (!finished) throw new Error("Stream ended before synthesis completed");
    replaceFile(wavAbs, pcmWav(chunks));
    return { ok: true, words: words.length ? words : null };
  } catch (error) {
    const detail = [error.message, error.cause?.message].filter(Boolean).join(": ");
    const safe = key ? detail.replaceAll(key, "[redacted]") : detail;
    return { ok: false, words: null, error: `Volcengine TTS: ${safe.slice(0, 500)}` };
  }
}
