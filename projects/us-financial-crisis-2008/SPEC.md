# SPEC — 《2008 美国金融危机的始末》

```text
GOAL:    48 秒内用硬核金融数据与报纸印刷视觉，让观众看懂「低利率泡沫 → 次级贷与 CDO 炼金 → 连环加息刺破 → 雷曼多米诺 → 股市与就业崩盘 → 救市与反思」的完整因果链。
OUTPUT:  HyperFrames, 1920 x 1080 (16:9), 30 fps
TIME:    48.0s × 30 fps = 1440 frames; 6 幕 × 8.0s (240 frames/幕); BGM 101.8 BPM (Foreboding Interlude, 47.0s, 自然高潮落点 24.8s 对应雷曼危机爆发)
LOOK:    Double-world Print & Ledger Medium:
         - Broadsheet Ground (S1–S3, S6): #F6D8BE (FT Salmon Newsprint) + 2.5% radial halftone/paper grain
           - Primary Ink: #161412 (Contrast vs #F6D8BE = ~12.8:1)
           - Secondary Ink: #4A3E36 (Contrast vs #F6D8BE = ~7.1:1)
           - Forest Dollar / AAA Green: #154734 (Contrast vs #F6D8BE = ~7.6:1)
           - Crisis Vermilion: #A61C14 (Contrast vs #F6D8BE = ~5.8:1)
         - Crisis Carbon Ledger (S4–S5): #141210 (Dark Ink Ledger) + crisp 1px #2B2622 ledger hairlines
           - Primary Ink: #F5ECE2 (Warm Cream, Contrast vs #141210 = ~15.4:1)
           - Secondary Ink: #C6B9AC (Contrast vs #141210 = ~9.1:1)
           - Crisis Vermilion: #FF5247 (Contrast vs #141210 = ~6.1:1)
           - Slate Steel: #3A342F
         - Typography:
           - Display Chinese: 'FZCuHeiSong' (assets/fonts/FZCuHeiSong.ttf), 64–92px, line-height 1.15, letter-spacing -0.02em
           - Body & Labels: 'NotoSansSC' (assets/fonts/NotoSansSC-VF.ttf), weight 500–700, >= 28px (strictly above 2.6% short-side floor)
           - Hero Numbers & Dates: 'Oswald' (bundled, tabular-nums), weight 700, 120–210px
           - Ledger Tags / Sources: 'Space Mono' + 'NotoSansSC', 28–32px
         - Margins: >= 96px left/right, >= 64px top/bottom (strictly inside 90% action-safe & 80% title-safe)
OBJECTS:
         - S1: 活字印刷报纸报头 + 联邦基金利率表盘 (6.50% → 1.00%) + 建筑蓝图独栋住宅随 Case-Shiller 房价曲线上升 (100 → 184.6, +84%)
         - S2: 华尔街 CDO 风险打包机（钢制漏斗 + 三层立体债券塔：次级劣后级 #A61C14 / 夹层级 #9E5A10 / 优先级 ~80% #154734）+ 双边框翡翠绿「AAA」橡胶印章
         - S3: 2004–2006 美联储连续 17 次加息阶梯柱状图 (1.0% → 5.25%) + 延续 S2 的 CDO 债券塔与锯齿状断供裂缝（最终劈裂 AAA 印章）
         - S4: 华尔街五大机构多米诺石碑阵（贝尔斯登 / 两房 / 雷曼兄弟主碑 / AIG / 全球信贷）+ 破产冲击波底轨 + 「2008·09·15」归档标尺
         - S5: 真实标普 500 指数历史折线图 (2007.10: 1,565 → 2008.03: 1,322 → 2008.09: 1,166 → 2008.11: 896 → 2009.03: 676, -56.8%，线上直接标注，无图例) + 下栏「870 万」失业账单
         - S6: 对开双栏《财政救市公报》（左栏 $7,000亿 TARP 已批准印章 / 右栏 0% + QE 量化宽松）→ 清场定格总结海报
MOTION:  - Enter: expo.out (0.45–0.65s) / power4.out; word/line staggers 60–90ms
         - Stamp slam: scale 2.1 → 1.0 over 0.22s with back.out(1.6) recoil
         - Domino fall: power3.in acceleration to impact + 2-frame rebound + 6px camera shake
         - Charts/counters: linear or power2.out driven inside GSAP onUpdate (pure function of timeline time)
         - Exit: power3.in (40% shorter than entrance) with horizontal whip blur or colour flood
SHOTS:
         - Shot 1 [0.00s–8.00s | f0–f240] s1-hook:
           F0 immediately shows masthead + 《2008 美国金融危机》 + Fed gauge & house blueprint.
           0.0–3.8s: Fed rate sweeps 6.50% → 1.00% ("美联储把利率压到 1.0%").
           3.8–7.7s: House rises along Case-Shiller curve to +84% ("美国房价六年飙涨 +84%").
           SFX: typewriter tick (0.5s), page slide (3.5s), whoosh out (7.65s).
         - Shot 2 [8.00s–16.00s | f240–f480] s2-alchemy:
           8.0–11.8s: Three subprime loan slips drop into funnel; "$6,000亿" lands ("银行把房贷借给还不起的人").
           11.8–15.65s: 3-tier CDO bond tower extrudes; AAA stamp slams at 13.35s ("坏账打包成 CDO，摇身变成 AAA 级资产").
           SFX: register calc (8.8s), traditional stamp (13.31s), whoosh out (15.65s).
         - Shot 3 [16.00s–24.00s | f480–f720] s3-cracks:
           16.0–19.8s: 17-step Fed rate staircase climbs 1.0% → 5.25%; bottom subprime layer fractures ("连续 17 次加息，断供潮引爆").
           19.8–23.6s: Crack climbs vertically through mezzanine and splits AAA seal in half ("违约穿透全链条，AAA 神话碎裂").
           23.6–24.0s: Colour flood into dark #141210.
           SFX: typewriter ticks (17.2s, 18.4s, 19.6s), whoosh out (23.6s).
         - Shot 4 [24.00s–32.00s | f720–f960] s4-lehman:
           24.0–27.8s: Bear Stearns & Fannie/Freddie tip (24.6s, 25.1s), triggering Lehman Brothers monolith crash at 25.7s; "$6,390亿" stamps in ("158 年历史的雷曼兄弟轰然倒闭").
           27.8–31.65s: AIG (28.0s) & Global Credit (28.7s) topple along shockwave rail ("恐慌多米诺式蔓延，全球信贷一夜冰封").
           SFX: sub-bass drop (25.68s), whoosh out (31.65s).
         - Shot 5 [32.00s–40.00s | f960–f1200] s5-crash:
           32.0–36.2s: S&P 500 axes & 1,565 peak line appear; curve draws down to 676 (-56.8%) with direct node callouts ("标普 500 自峰值腰斩 -56.8%").
           36.2–39.6s: Unemployment ledger band slides in ("870 万美国人失去工作", "华尔街的账单，最终由普通人买单").
           39.6–40.0s: Colour flood back to salmon #F6D8BE.
           SFX: typewriter tick (36.5s), whoosh out (39.65s).
         - Shot 6 [40.00s–48.00s | f1200–f1440] s6-aftermath:
           40.0–44.2s: Two-column bailout broadsheet ($7,000亿 TARP + 已批准 stamp at 40.8s; 0% + QE).
           44.2–44.5s: Smooth blur-clear into dead-still closing poster (data-hold).
           44.5–48.0s: "泡沫从不是突然破灭的，它只是把风险藏到了所有人看不见的地方。" Held still for 3.5s.
           SFX: traditional stamp (40.76s).
BANNED:  黑底霓虹光晕/粒子、通用奶油底+编号01/02圆角卡片、三卡片并排、图表图例、文字落地后继续漂移、低于28px文字、品牌尾卡。
QA:      1. `hyperframes check --json --snapshots` 零 error，核验工艺警告。
         2. `hyperframes snapshot --review --json` 检查 `review-beats.jpg`、`review-phone.jpg`、`review-seam-*.jpg` 与 6 幕单帧高清 PNG（确认方正粗黑宋与思源黑体无缺字/溢出/遮挡）。
         3. `hyperframes render --quality delivery -o out.mp4` 后检查 `ffprobe`、`hyperframes audio out.mp4 --json`（声画落点与响度，无削波）与抽帧核验。
```
