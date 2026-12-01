# Windows Video Editing Workspace Rules (`c:\Users\Administrator\Desktop\video`)

## Host Machine & Platform Guardrails

- **OS / Shell**: Windows 11 (PowerShell 5.1 / CMD).
- **Hardware**: 32 GB RAM, NVIDIA GeForce RTX 4070 SUPER (12 GB VRAM).
- **NEVER run macOS-only commands or tools**:
  - Do NOT invoke `macOS 人像抠图`, `osascript`, `open -a ...`, `zsh`, or `/Applications/Editroom.app/Contents/MacOS/Editroom`.
  - Do NOT invoke `python3` — on Windows it triggers the Microsoft Store stub. Always use `.venv\Scripts\python.exe` (for venv tools) or `python` (for standard-library scripts like `sound`).

## Installed Local Toolchain

- **HyperFrames CLI**: globally installed `hyperframes` (`0.10.4`) with cached Chrome Headless Shell and `ffmpeg` / `ffprobe` (`9.1`).
- **Python Virtual Environment**: `.venv\Scripts\python.exe` (Python 3.10.11) with CUDA 12 (`cublas64_12.dll`, `cudnn64_9.dll`) enabled for RTX 4070 SUPER:
  - **Word-level ms transcription**:
    ```powershell
    .venv\Scripts\python.exe scripts/transcribe.py <video_or_audio> [--model large-v3-turbo] [--language zh]
    ```
    Outputs `<stem>.words.json` (with `start_ms` / `end_ms` per word) and `<stem>.srt`.
  - **Portrait cutout & halftone sticker** (Windows replacement for macOS portrait cutout):
    ```powershell
    .venv\Scripts\python.exe scripts/cutout.py <image_or_video> [--time 1.0] [--halftone] [--outline 8] -o <out.png>
    ```
  - **Freesound SFX search & download**:
    ```powershell
    python .agents/skills/sound/scripts/sfx.py freesound "<English query>" --license cc0 --urls
    python .agents/skills/sound/scripts/sfx.py get <sfx_dir> fs:<id>...
    ```
- **Workspace Skills (`.agents/skills/`)**: 23 skills installed — HyperFrames core (`hyperframes`, `hyperframes-cli`, `hyperframes-registry`, `media-use`, `reverse-any-video`, `style-sampling`), 15 `vibe-motion/skills`, `sound`, and `gbro-collage-broll`.
- **Reference Repositories (`references/`)**:
  - `references/hyperframes-launches`: HeyGen official HyperFrames product launch compositions.
  - `references/SeeCut`: Talking-head AI editing pipeline & JianYing draft reference.

## Project Organization & Video Production Rules

1. **One Folder Per Video**: Create every new video project inside `projects/<video-name>/`. Commit clean milestones with `git commit` before running `/clear`.
2. **Method 1 (`Editroom` MCP) Note**: `robbietilton/Editroom` is macOS-only (Swift/Xcode `.dmg`) and has no Windows build. Do NOT try to register Editroom MCP on this machine. For timeline-based GUI editing on Windows, use **HyperFrames Studio** or **剪映 (JianYing Pro)** (referenced in `references/SeeCut`).
3. **Method 2 (Vibe Motion / Motion Graphics)**:
   - Always inspect the given reference video or repository first (color palette, typography, composition, pacing) before coding.
   - This machine has 32 GB RAM and an RTX 4070 SUPER (12 GB VRAM), so both 2D Canvas and moderate Three.js 3D scenes are supported (still avoid spawning too many simultaneous WebGL contexts).
   - Take screenshots at key timestamps to self-check for text overflow, element collisions, blank frames (especially inside looping animations), and small illegible text before rendering the final MP4.
   - Use `.agents/skills/sound/scripts/sfx.py` (`python`, not `python3`) to add SFX and BGM.
4. **Method 3 (Talking-Head / Digital Human Editing)**:
   - Run `.venv\Scripts\python.exe scripts/transcribe.py <clip.mp4>` first to obtain millisecond word timestamps.
   - Sync cuts, pop-up titles, and SFX to the exact **keyword** timestamp — never to sentence starts (which makes motion feel one beat early).
   - Write a **Visual Storyboard Table (`视觉编排表`)** first (start–end time, trigger keyword, A-roll vs B-roll, visuals, SFX), alternating A-roll and B-roll every 2–3.5s, never more than 2 consecutive same-type shots, and never letting stickers cover the speaker's face. Present the table to the user before building unless told otherwise.
   - Use HyperFrames' native `<video>` playback for the A-roll talking head so lip-sync stays locked (never split A-roll into frame images).
   - Use `.venv\Scripts\python.exe scripts/cutout.py` for portrait cutouts and B&W newspaper halftone stickers.
   - Screenshot-check every shot for text overflow, collisions, face occlusion, and black borders before the final render; inspect/watch the rendered MP4 end-to-end for A/V sync; duck BGM under speech and normalize final loudness.
