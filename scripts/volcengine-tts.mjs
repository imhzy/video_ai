import { readFile } from "node:fs/promises";
import { extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import {
  loadEnvFromDir,
  noteProjectProviderKey,
} from "../.agents/skills/media-use/audio/scripts/lib/heygen.mjs";
import {
  synthesizeVolcengine,
  VOLCENGINE_NARRATION_SPEED,
  VOLCENGINE_VOICE,
  volcengineConfigured,
} from "../.agents/skills/media-use/audio/scripts/lib/volcengine-tts.mjs";
import { terminalText } from "../.agents/skills/media-use/scripts/lib/terminal-text.mjs";

const workspace = fileURLToPath(new URL("../", import.meta.url));
const help = `用火山引擎豆包语音合成生成 WAV 配音。

  node scripts/volcengine-tts.mjs "你好，欢迎收听。"
  node scripts/volcengine-tts.mjs --text-file 旁白.txt --output out/旁白.wav

  --text-file <文件>    从 UTF-8 文稿读取，与命令行文本二选一
  --output, -o <文件>   WAV 输出路径，默认 out/volcengine-tts.wav
  --voice <音色 ID>     默认 ${VOLCENGINE_VOICE}
  --speed <倍率>        0.5 到 2，默认云舟旁白 ${VOLCENGINE_NARRATION_SPEED} 倍
  --help, -h            显示帮助

在环境变量或工作区根目录的 .env 文件中设置 VOLCENGINE_TTS_API_KEY。`;

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      "text-file": { type: "string" },
      output: { type: "string", short: "o", default: "out/volcengine-tts.wav" },
      voice: { type: "string", default: VOLCENGINE_VOICE },
      speed: { type: "string" },
      help: { type: "boolean", short: "h" },
    },
  });
  if (values.help) {
    console.log(help);
    return;
  }
  const file = values["text-file"];
  const validInput = file === undefined
    ? positionals.length === 1
    : positionals.length === 0 && file.trim() !== "";
  if (!validInput) {
    throw new Error("请输入一段用引号括起来的文本，或用 --text-file 指定一份 UTF-8 文稿。");
  }
  const speed = values.speed === undefined ? undefined : Number(values.speed);
  if (speed !== undefined && (!Number.isFinite(speed) || speed < 0.5 || speed > 2)) {
    throw new Error("--speed 必须为 0.5 到 2 之间的数字。");
  }
  const voiceId = values.voice.trim();
  if (!voiceId) throw new Error("--voice 需要填写音色 ID。");
  const wavAbs = resolve(values.output);
  if (extname(wavAbs).toLowerCase() !== ".wav") throw new Error("--output 需要指定 .wav 文件。");
  if (file && wavAbs === resolve(file)) throw new Error("文稿和 WAV 输出需要使用不同的文件名。");

  let text = positionals[0];
  if (file) {
    try {
      text = new TextDecoder("utf-8", { fatal: true }).decode(await readFile(file));
    } catch (error) {
      throw new Error(`无法读取 UTF-8 文稿 ${file}（${error.message}）。`);
    }
  }
  text = text.trim();
  if (!text) throw new Error("配音文本为空。");
  loadEnvFromDir(process.cwd());
  if (!volcengineConfigured()) loadEnvFromDir(workspace);
  if (!volcengineConfigured()) throw new Error("请在环境变量或工作区 .env 中设置 VOLCENGINE_TTS_API_KEY。");
  noteProjectProviderKey("VOLCENGINE_TTS_API_KEY", "配音文本将发送到此密钥对应的火山引擎账号");
  const result = await synthesizeVolcengine({ text, voiceId, speed, wavAbs });
  if (!result.ok) throw new Error(result.error || "火山引擎未返回音频。");
  console.log(`配音已保存到 ${terminalText(wavAbs)}`);
}

try {
  await main();
} catch (error) {
  console.error(`配音失败：${terminalText(error.message)}`);
  process.exitCode = 1;
}
