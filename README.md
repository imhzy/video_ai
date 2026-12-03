# 跨平台 AI 视频剪辑与动效工作区（macOS & Windows）

本仓库开箱集成 **HyperFrames 编程动效**（剪法二）、**数字人/真人口播精剪**（剪法三）以及面向 macOS 的 **Editroom MCP 自动化剪辑**（剪法一）全套工作流与 23 个 Agent 技能。已验证支持 **macOS (`zsh`)** 与 **Windows 11 (`PowerShell / RTX CUDA`)** 双平台协作开发。

---

## 目录结构

```text
video_ai/
├── .agents/skills/          # 23 个 Agent 技能（HyperFrames 核心 6 个、vibe-motion 15 个、sound、gbro-collage-broll）
├── assets/                  # 公共素材（字体、Logo、BGM、音效等）
├── projects/                # 视频工程目录（一条片子一个子文件夹）
│   └── us-financial-crisis-2008/  # 示例工程：2008 美国金融危机始末（含源码、字库与 CC0 音效）
├── scripts/
│   ├── transcribe.py        # 跨平台毫秒级逐字转写（输出 .words.json 与 .srt；Windows 自动启用 CUDA）
│   └── cutout.py            # 跨平台人像抠图 + 黑白报纸网点贴纸生成
├── references/              # 按需克隆的外部参考仓库（已被 .gitignore 忽略）
├── .venv/                   # 本地 Python 虚拟环境（按需在各自系统创建，不入库）
├── requirements.txt         # 跨平台 Python 依赖清单
├── GEMINI.md                # 工作区 Agent 规则（自动识别 macOS / Windows）
└── README.md                # 本使用说明
```

---

## macOS 快速初始化指南

在新 Mac 上克隆本仓库后，按以下步骤完成环境准备：

### 1. 克隆仓库并安装基础工具

```zsh
git clone https://github.com/imhzy/video_ai.git
cd video_ai

brew install ffmpeg node uv
```

### 2. 安装 HyperFrames CLI 并自检

```zsh
npm install -g hyperframes
hyperframes doctor
```

### 3. 创建 Python 虚拟环境

```zsh
uv venv --python 3.11
uv pip install -r requirements.txt
```

或使用系统自带 `python3`：

```zsh
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
```

### 4. 可选：配置 `zsh` 快捷启动别名（`~/.zshrc`）

```zsh
alias neon='agy --model gemini-4-neon-high --dangerously-skip-permissions'
alias neonx='agy --model gemini-4-neon-xhigh --dangerously-skip-permissions'
```

修改 `~/.zshrc` 后执行 `source ~/.zshrc`，再新开终端进入 `video_ai/` 目录即可通过 `neon` / `neonx` 启动。

### 5. 可选：方法一 Editroom MCP（macOS 原生支持）

- 下载并打开 `Editroom.app`（`robbietilton/Editroom`）。
- 在 Antigravity 中注册本地 stdio MCP 服务器：
  ```text
  "/Applications/Editroom.app/Contents/MacOS/Editroom" --mcp
  ```

### 6. 可选：克隆外部参考仓库（按需）

```zsh
git clone --depth 1 https://github.com/heygen-com/hyperframes-launches.git references/hyperframes-launches
git clone --depth 1 https://github.com/YeJe-cpu/SeeCut.git references/SeeCut
```

### 7. 预览或渲染仓库内置示例项目

```zsh
cd projects/us-financial-crisis-2008
hyperframes preview
# 或直接导出交付成片 out.mp4（产物不会提交到 Git）
hyperframes render --quality delivery -o out.mp4
```

---

## Windows 11 说明

Windows 11 环境下已针对 **32 GB RAM + NVIDIA GeForce RTX 4070 SUPER (12 GB VRAM) + CUDA 12** 配置好环境：

- 请在新打开的终端（PowerShell / CMD）进入工作区运行 `neon` 或 `neonx`。
- **平台注意点**：不要调用 `python3`（会触发 Microsoft Store 空桩），请统一使用 `.venv\Scripts\python.exe`（跑脚本）或 `python`（跑标准库脚本如 `sfx.py`）。
- **Editroom 替代方案**：`robbietilton/Editroom` 仅提供 macOS 版本，Windows 下请使用 **HyperFrames 桌面端应用**（<https://hyperframes.studio/studio/download>）或 **剪映专业版（JianYing Pro）**（可配合 [`references/SeeCut`](references/SeeCut)）。

> **提示**：首次切换环境、创建 `.venv` 或新增技能后，请确保在**新的终端 / 新建 Antigravity 会话**中打开本文件夹，以便重新加载 `.agents/skills/` 和新的环境变量 `PATH`。

---

## 本地工具速查（双平台对照）

| 用途 | macOS (`zsh`) | Windows (`PowerShell`) |
| --- | --- | --- |
| 检查 HyperFrames 环境 | `hyperframes doctor` | `hyperframes doctor` |
| 毫秒级逐字转写 | `.venv/bin/python scripts/transcribe.py <口播.mp4>` | `.venv\Scripts\python.exe scripts\transcribe.py <口播.mp4>` |
| 人像抠图 / 报纸网点贴纸 | `.venv/bin/python scripts/cutout.py <输入> --time 1.0 --halftone --outline 8 -o cutout.png` | `.venv\Scripts\python.exe scripts\cutout.py <输入> --time 1.0 --halftone --outline 8 -o cutout.png` |
| 搜索下载 Freesound 音效 | `python3 .agents/skills/sound/scripts/sfx.py freesound "whoosh" --license cc0 --urls` | `python .agents\skills\sound\scripts\sfx.py freesound "whoosh" --license cc0 --urls` |

---

## 火山引擎配音

在豆包语音控制台为目标项目开通「豆包语音合成模型 2.0」，在同一项目创建 API Key。打开工作区根目录的 `.env`（新克隆的仓库需自行创建），将密钥填在 `VOLCENGINE_TTS_API_KEY=` 后并保存。该文件已由 Git 忽略，也可以使用同名环境变量。[豆包语音 API Key 管理](https://console.volcengine.com/speech/new/setting/apikeys?projectName=default)

在工作区根目录运行以下任一命令。中文旁白默认使用豆包「云舟 2.0」青年男声，语速 1.18 倍。使用其他 2.0 音色时加 `--voice 音色ID`，用 `--speed` 指定 0.5 到 2 之间的语速。

```sh
node scripts/volcengine-tts.mjs "你好，这是火山引擎配音测试。" --output out/试听.wav
node scripts/volcengine-tts.mjs --text-file 旁白.txt --output out/旁白.wav
```

视频工程可在 `audio_request.json` 中按连贯段落填写台词。音频引擎读取进程环境或 `--hyperframes` 指定目录下的 `.env`。

```json
{
  "provider": "volcengine",
  "lang": "zh",
  "lines": [{ "id": "intro", "text": "大家好，欢迎收看。" }]
}
```

从工作区根目录执行下列命令，将 `项目名` 换成该工程的文件夹名。每段旁白的 WAV 路径、实测时长和可用的逐字时间戳都会写入工程下的 `audio_meta.json`。

```sh
node .agents/skills/media-use/audio/scripts/audio.mjs --hyperframes projects/项目名 --only tts
```

## 可直接复制的提示词

人物追思、传记类的竖屏短片可参考[人物纪念短片制作指南](docs/人物纪念短片.md)，涵盖原声取段、旁白试读、字幕对齐与成片验收。

财经或科技解说可参考[财经科技解说短片制作指南](docs/财经科技解说短片.md)，涵盖新闻核实、叙事转折、连续配音与导出验收。

### 剪法一：Editroom 自动化剪辑（macOS）

```text
连接到此电脑上的本地 Editroom MCP 服务器。
使用以下确切命令注册名为 editroom 的 stdio MCP 服务器：
"/Applications/Editroom.app/Contents/MacOS/Editroom" --mcp
注册后，请验证 editroom 已启用且可被发现。

然后读取 <素材文件夹> 里的所有素材，按下面要求剪：<描述成片要求，例如：口播放主轨、去停顿、关键词弹大字、BGM 压低>。
同时开 5 个并发 MCP 客户端分工处理不同轨道。剪之前先量好每段素材真实时长，转场两边对齐整数帧；如果同时处理带音轨片段，把音频单独抽轨保证干净。剪完从头播放给我看，不要直接导出。
```

### 剪法二：Vibe Motion 动效视频（跨平台 HyperFrames）

```text
用 HyperFrames 做一条 <时长> 秒、<画幅，如 16:9 或 9:16> 的动效视频，主题是 <主题>，放到 projects/<项目名>/。
视觉参考：<references/hyperframes-launches/某目录 或 参考视频路径>，先分析它的配色、构图和动效节奏，再照着这个质感做。
2D 画布或适度的 3D 效果均可（注意不要同时开过多独立 3D WebGL 上下文）。
做完先用 hyperframes check 与关键时刻截图自查：文字有没有溢出或撞到别的元素、有没有空白帧、字是不是太小，修完再渲染终版。
最后用项目里的 .agents/skills/sound 技能给这条视频配音效和 BGM，并通过 hyperframes audio 核验响度与削波。
```

### 剪法三：数字人 / 真人口播网感精剪（跨平台 HyperFrames）

```text
1. 用当前系统的虚拟环境 Python 运行 scripts/transcribe.py <口播.mp4>（macOS 用 .venv/bin/python，Windows 用 .venv\Scripts\python.exe），把口播转成逐字毫秒时间轴（.words.json 和 .srt）。后面所有切镜、弹字、音效都卡在关键词说出来的那一刻，不要卡在句首。
2. 看这条对标视频 <对标.mp4>，把它的剪辑风格拆成可执行的规则：几种颜色、什么句子配什么画面、字幕和贴纸放哪、节奏多快。
3. 拿着时间轴和规则写《视觉编排表》：全屏出镜和 B-roll 每 2–3.5 秒交替，不连续超过 2 个同类镜头；出镜镜头贴纸不挡脸；每次切镜和重音都写好音效。写完先给我看。
4. 按编排表在 projects/<项目名>/ 下用 HyperFrames 做 1080×1920、60 帧竖屏。原片用原生 <video> 播放保证口型同步；从原片截一帧正脸，用 scripts/cutout.py <口播.mp4> --time 1.0 --halftone --outline 8 做成网点贴纸。
5. 第一版先别给我：每个镜头截图自查文字溢出、元素相撞、挡脸、露黑边，修完再渲终版；终版从头检查确认声画同步。最后用 .agents/skills/sound 配音效和 BGM，人说话时 BGM 压低并统一响度。
```

---

## 可选参考资源（按需获取）

- **124 张镜头配方卡（约 205 MB）**：如需使用可按需克隆到 `references/`：
  ```bash
  git clone --depth 1 https://github.com/Vincentwei1021/video-shotcraft.git references/video-shotcraft
  ```
- **动效灵感库**：<https://motionface.cc/>
- **HyperFrames 桌面端应用**：<https://hyperframes.studio/studio/download>
