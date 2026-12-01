# Windows 11 视频剪辑与 AI 动效工作区

本工作区已针对 **Windows 11 + 32 GB RAM + NVIDIA GeForce RTX 4070 SUPER (12 GB VRAM)** 完成环境配置，开箱支持 **HyperFrames 编程动效**（剪法二）与 **数字人/真人口播精剪**（剪法三）。

---

## 目录结构

```text
c:\Users\Administrator\Desktop\video\
├── .agents/skills/          # 23 个 Agent 技能（HyperFrames 核心 6 个、vibe-motion 15 个、sound、gbro-collage-broll）
├── .venv/                   # Python 3.10 虚拟环境（CUDA 12 版 faster-whisper、rembg、pillow、google-genai）
├── assets/                  # 公共素材（字体、Logo、BGM、音效等）
├── projects/                # 视频工程目录（一条片子一个子文件夹）
├── references/              # 参考仓库（hyperframes-launches、SeeCut）
├── scripts/
│   ├── transcribe.py        # GPU 毫秒级逐字转写（输出 .words.json 与 .srt）
│   └── cutout.py            # Windows 人像抠图 + 黑白网点贴纸生成（替代 macOS 抠图）
├── GEMINI.md                # 工作区 Agent 规则（自动加载）
└── README.md                # 本使用说明
```

---

## 一键启动命令

在**新打开的终端**（PowerShell、CMD 或 Git Bash/zsh）进入本目录后直接运行：

```powershell
cd c:\Users\Administrator\Desktop\video
neon    # Gemini 4 Neon (High) + 自动确认权限
# 或
neonx   # Gemini 4 Neon (XHigh) + 自动确认权限
```

> **提示**：首次切换环境或新增技能后，请确保在**新的终端 / 新建 Antigravity 会话**中打开本文件夹，以便重新加载 `.agents/skills/` 和新的环境变量 `PATH`。

---

## 本地工具速查

| 用途 | 命令 |
| --- | --- |
| 检查 HyperFrames 环境 | `hyperframes doctor` |
| 毫秒级逐字转写（GPU 加速） | `.venv\Scripts\python.exe scripts\transcribe.py <口播.mp4>` |
| 人像抠图 / 报纸网点贴纸 | `.venv\Scripts\python.exe scripts\cutout.py <图片或视频> --time 1.0 --halftone --outline 8 -o cutout.png` |
| 搜索下载 Freesound 音效 | `python .agents\skills\sound\scripts\sfx.py freesound "whoosh" --license cc0 --urls` |

---

## 可直接复制的提示词（Windows 适配版）

### 剪法二：Vibe Motion 动效视频

```text
用 HyperFrames 做一条 <时长> 秒、<画幅，如 16:9 或 9:16> 的动效视频，主题是 <主题>，放到 projects/<项目名>/。
视觉参考：<references/hyperframes-launches/某目录 或 参考视频路径>，先分析它的配色、构图和动效节奏，再照着这个质感做。
本机有 32GB 内存和 RTX 4070 SUPER，可用 2D 画布或适度的 3D 效果（但不要同时开过多独立 3D 画布）。
做完先在关键时刻截图自己检查：文字有没有溢出或撞到别的元素、有没有空白帧、字是不是太小，修完再渲染终版。
最后用项目里的 .agents/skills/sound 技能（使用 python，不要用 python3）给这条视频配音效和 BGM。
```

### 剪法三：数字人 / 真人口播网感精剪

```text
1. 用 `.venv\Scripts\python.exe scripts/transcribe.py <口播.mp4>` 把口播转成逐字毫秒时间轴（.words.json 和 .srt）。后面所有切镜、弹字、音效都卡在关键词说出来的那一刻，不要卡在句首。
2. 看这条对标视频 <对标.mp4>，把它的剪辑风格拆成可执行的规则：几种颜色、什么句子配什么画面、字幕和贴纸放哪、节奏多快。
3. 拿着时间轴和规则写《视觉编排表》：全屏出镜和 B-roll 每 2–3.5 秒交替，不连续超过 2 个同类镜头；出镜镜头贴纸不挡脸；每次切镜和重音都写好音效。写完先给我看。
4. 按编排表在 projects/<项目名>/ 下用 HyperFrames 做 1080×1920、60 帧竖屏。原片用原生视频播放保证口型同步；从原片截一帧正脸，用 `.venv\Scripts\python.exe scripts/cutout.py <口播.mp4> --time 1.0 --halftone --outline 8` 做成网点贴纸。
5. 第一版先别给我：每个镜头截图自查文字溢出、元素相撞、挡脸、露黑边，修完再渲终版；终版从头检查确认声画同步。最后用 .agents/skills/sound 配音效和 BGM，人说话时 BGM 压低并统一响度。
```

---

## 关于剪法一（Editroom 自动化剪辑）的平台说明与替代方案

原教程中的 **Editroom**（`robbietilton/Editroom`）目前基于 macOS 原生 Swift/Xcode 开发，GitHub Releases 仅提供 `Editroom.dmg`，**没有官方 Windows 版本**，因此本机未安装 Editroom，也未注册 `/Applications/Editroom.app/... --mcp`。

Windows 下的推荐替代方案：
1. **HyperFrames Studio**（官方跨平台桌面版，含时间轴与可视化点选微调）：<https://hyperframes.studio/studio/download>
2. **剪映专业版（JianYing Pro）**：本机 `%LOCALAPPDATA%\JianyingPro` 已安装；若需 AI 生成可微调的多轨剪映草稿，可参考已克隆的 [`references/SeeCut`](references/SeeCut) 及其配套的 `easy-jianying` 方案。

---

## 可选参考资源（按需获取）

- **124 张镜头配方卡（约 205 MB）**：如需使用可按需克隆到 `references/`：
  ```powershell
  git clone --depth 1 https://github.com/Vincentwei1021/video-shotcraft.git references\video-shotcraft
  ```
- **动效灵感库**：<https://motionface.cc/>
