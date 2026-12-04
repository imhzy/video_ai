# Cross-Platform Video Editing Workspace Rules (macOS & Windows)

Always detect the current host OS before executing shell commands or recommending tools.

## Platform-Aware Guardrails

- **On macOS (`zsh`)**:
  - Use `.venv/bin/python` for venv scripts (`scripts/transcribe.py`, `scripts/cutout.py`) and `python3` for standard-library scripts (`.agents/skills/sound/scripts/sfx.py`).
  - **Method 1 (`Editroom` MCP)** is natively supported when `Editroom.app` is installed and running (`/Applications/Editroom.app/Contents/MacOS/Editroom --mcp`).
  - Apple Silicon / macOS runs `faster-whisper` (`scripts/transcribe.py`) on `cpu` (`int8`) automatically via `_resolve_device("auto")` (no CUDA DLL check).
- **On Windows 11 (PowerShell 5.1 / CMD)**:
  - **NEVER run macOS-only commands or tools**: Do NOT invoke `macOS 人像抠图`, `osascript`, `open -a ...`, `zsh`, or `/Applications/Editroom.app/Contents/MacOS/Editroom`.
  - **NEVER invoke `python3`** — on Windows it triggers the Microsoft Store stub. Always use `.venv\Scripts\python.exe` (for venv tools) or `python` (for standard-library scripts like `sound`).
  - **Method 1 (`Editroom` MCP)** has no official Windows build. Do NOT register Editroom MCP on Windows; use the **HyperFrames desktop app** or **剪映 (JianYing Pro)** (`references/SeeCut`).
  - Note Windows specs when available: e.g. 32 GB RAM + NVIDIA GeForce RTX 4070 SUPER (12 GB VRAM) with CUDA 12 (`cublas64_12.dll`, `cudnn64_9.dll`) enabled in `.venv`.

## Installed Local Toolchain

- **HyperFrames CLI**: `hyperframes` (`npm install -g hyperframes`) with Chrome Headless Shell and `ffmpeg` / `ffprobe`. Run `hyperframes doctor` to check readiness.
- **Cross-Platform Python Environment** (`.venv`, installed via `requirements.txt`):
  - **Word-level ms transcription** (outputs `<stem>.words.json` with `start_ms`/`end_ms` per word and `<stem>.srt`):
    - macOS: `.venv/bin/python scripts/transcribe.py <video_or_audio> [--model large-v3-turbo] [--language zh]`
    - Windows: `.venv\Scripts\python.exe scripts/transcribe.py <video_or_audio> [--model large-v3-turbo] [--language zh]`
  - **Portrait cutout & halftone sticker**:
    - macOS: `.venv/bin/python scripts/cutout.py <image_or_video> [--time 1.0] [--halftone] [--outline 8] -o <out.png>`
    - Windows: `.venv\Scripts\python.exe scripts/cutout.py <image_or_video> [--time 1.0] [--halftone] [--outline 8] -o <out.png>`
  - **Freesound SFX search & download**:
    - macOS: `python3 .agents/skills/sound/scripts/sfx.py freesound "<English query>" --license cc0 --urls` / `python3 .agents/skills/sound/scripts/sfx.py get <sfx_dir> fs:<id>...`
    - Windows: `python .agents/skills/sound/scripts/sfx.py freesound "<English query>" --license cc0 --urls` / `python .agents/skills/sound/scripts/sfx.py get <sfx_dir> fs:<id>...`
- **Workspace Skills (`.agents/skills/`)**: 23 skills installed — HyperFrames core (`hyperframes`, `hyperframes-cli`, `hyperframes-registry`, `media-use`, `reverse-any-video`, `style-sampling`), 15 `vibe-motion/skills`, `sound`, and `gbro-collage-broll`.
- **Optional Reference Repositories (`references/`, gitignored; clone as needed)**:
  - `references/hyperframes-launches`: HeyGen official HyperFrames product launch compositions (`https://github.com/heygen-com/hyperframes-launches.git`).
  - `references/SeeCut`: Talking-head AI editing pipeline & JianYing draft reference (`https://github.com/YeJe-cpu/SeeCut.git`).

## Project Organization & Video Production Rules

**中国大陆抖音发布安全（全流程强制）**：所有视频默认遵守[抖音内容安全规范](docs/抖音内容安全规范.md)。生成前、渲染前和交付前审核文案、语音、字幕、图像、视频、封面和发布表达；避开非必要高风险内容，保证事实、授权及 AI 标识准确，不规避审核。有实质风险时停止交付并请用户复核。

1. **One Folder Per Video**: Create every new video project inside `projects/<video-name>/`. Commit clean source milestones with `git commit` before switching machines or running `/clear`.
2. **Method 1 (`Editroom` MCP / Timeline GUI)**:
   - On **macOS**, when `Editroom.app` is installed and running, register and drive its stdio MCP server (`/Applications/Editroom.app/Contents/MacOS/Editroom --mcp`): measure exact media durations first, align cuts/transitions to integer frames, separate spoken audio when using concurrent cursors, and hand back the editable timeline.
   - On **Windows** (or when Editroom is not used), use the **HyperFrames desktop app** (`https://hyperframes.studio/studio/download`) or **剪映 (JianYing Pro)** (`references/SeeCut`).
3. **Method 2 (Vibe Motion / Motion Graphics)**:
   - Always inspect the given reference video or repository first (color palette, typography, composition, pacing) before coding.
   - Support both 2D Canvas and moderate Three.js 3D scenes (avoid spawning too many simultaneous WebGL contexts).
   - Take screenshots (`hyperframes snapshot` / `hyperframes check --json --snapshots`) at key timestamps to verify zero text overflow, collisions, blank frames, or illegible micro-text before rendering the final MP4.
   - Use `.agents/skills/sound/scripts/sfx.py` (`python3` on macOS, `python` on Windows) to add CC0 SFX and BGM, and verify audio loudness via `hyperframes audio`.
4. **Method 3 (Talking-Head / Digital Human Editing)**:
   - Run `scripts/transcribe.py <clip.mp4>` first to obtain millisecond word timestamps.
   - Sync cuts, pop-up titles, and SFX to the exact **keyword** timestamp — never to sentence starts (which makes motion feel one beat early).
   - Write a **Visual Storyboard Table (`视觉编排表`)** first (start–end time, trigger keyword, A-roll vs B-roll, visuals, SFX), alternating A-roll and B-roll every 2–3.5s, never more than 2 consecutive same-type shots, and never letting stickers cover the speaker's face. Present the table to the user before building unless told otherwise.
   - Use HyperFrames' native `<video>` playback for the A-roll talking head so lip-sync stays locked (never split A-roll into frame images).
   - Use `scripts/cutout.py` for portrait cutouts and B&W newspaper halftone stickers (or native macOS cutout when preferred on macOS).
   - Screenshot-check every shot for text overflow, collisions, face occlusion, and black borders before the final render; inspect/watch the rendered MP4 end-to-end for A/V sync; duck BGM under speech and normalize final loudness.
5. 制作**人物纪念或传记类竖屏短片**时，参考[人物纪念短片制作指南](docs/人物纪念短片.md)安排原声、配音试读与快慢版本，优先沿用用户确认的稿本、片长和原声段落。
6. 制作或重剪**财经、科技新闻解说**时，参考[财经科技解说短片制作指南](docs/财经科技解说短片.md)安排证据核实、叙事转折、配音和交付验收。
