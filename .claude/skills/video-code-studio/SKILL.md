---
name: video-code-studio
description: >-
  全景 AI 编程做视频、视频逆向拆解反推提示词、高保真严格视频复刻与纯代码动画导演技能（GPT、Claude、Gemini、Muse、豆包工作、千问、MiniMax、Kimi 全平台都适用；内置 6 语言自由切换：简体中文/繁體中文/English/Español/Русский/日本語；内置零依赖视频逆向拆解与可视化报告引擎、四层 VIDEO.md 拆片规范、严格视频复刻核心准则、662 个开源视频 Skill、10 大分类手册与 16 项实测基准）。
  当用户需要以下任一任务时激活本技能：(1) 逆向拆解参考视频、逐镜判断 11 类制作方式（实拍/AI/3D/2D/定格/代码渲染/影视片段等）与 AI 二次加工、提取音轨波形与 BPM 卡点、抓魔术/反转/高光逐帧慢放、反推视频提示词（文生图 Image Prompt / 图生视频 Video Prompt / 纯代码动效规格）或生成 VIDEO.md 拆片包与可视化 report.html/PDF 报告；
  (2) 高保真复刻/二创参考视频（含本地时间线组装、静图推拉重建、商品实图优先与目视核验、人物身份与同场拍摄 One Sitting 锁定、原生对口型与连续口播一条过、四条剪辑与合成红线、多镜头连贯性与绑定成片的终验闭环）；
  (3) 使用纯代码（HTML5 Canvas / Remotion / HyperFrames / Manim / Three.js / FFmpeg）生成或渲染 2D/3D 动画、宣传片、科普解说、短视频、动效 Logo 或 MV；
  (4) 根据具体视频需求从 662 个开源 AI 视频技能中按分类、星数、技术栈与安全评级精准选型、检索或对比。
---

# Video Code Studio — 全景 AI 视频导演、逆向反推引擎与 662 技能路由库

> **适用平台**：**GPT（Codex / ChatGPT）、Claude（Claude Code / Claude Desktop）、Gemini（Antigravity / Gemini CLI）、Muse、豆包工作、千问（Qwen）、MiniMax、Kimi 全平台都适用！**  
> **6 语言自由切换**：原生支持 **`zh-CN`（简体中文）/ `zh-TW`（繁體中文）/ `en`（English）/ `es`（Español）/ `ru`（Русский）/ `ja`（日本語）**。当用户用任一语言对话或明确指定切换语言时，全程使用该语言回复，在调用下方脚本时透传 `--lang <代码>`，并通过 `memory set lang <代码>` 持久化记住偏好；生成的 `report.html` 右上角自带 6 语种实时切换按钮。

本技能将四大核心视频工程能力完整内建于本地（无需安装任何外部逆向或商业 CLI）：
1. **零依赖视频逆向拆解与提示词反推引擎**（内置 `scripts/reverse_video_probe.py`，仅需 `python3` + `ffmpeg`/`ffprobe`，一站式完成元数据/转码/AIGC 取证、智能切镜、逐镜重复帧/平坦度/色板检测、音轨波形 `audio.png` 与 BPM 卡点估算、全片故事板、四层省 Token `VIDEO.md` 拆片包、离线可视化网页报告 `report.html`/`report.pdf`、魔术/高光慢放抓帧 `moments`、看图复核融合 `apply-review` 与本地时间线组装 `remake`）。
2. **高保真严格视频复刻引擎与双语提示词工程**（覆盖源视频不变量契约、商品「实图优先」与目视核验、人物身份/同场造型 One Sitting 分离、原生对口型/连续口播一条过、四条剪辑合成红线及绑定成品的六重终验门禁）。
3. **662 技能全景路由库**（覆盖 **10 大官方视频分类**、**16 项端到端同题实测基准**、中英双语词库与安全评级护栏，配零依赖检索脚本 `scripts/query_skills.py`）。
4. **纯代码自主导演成片 SOP**（面向 2D/3D 动画、宣传片、科普与 MG 动效的 6 步确定性渲染、视觉关键帧自检、程序化立体声配乐音效与 `ffprobe` 终验闭环）。

> **渐进式加载原则**：不要一次性读取所有参考手册。先根据用户意图锁定对应模式（选型 → 模式 A；逆向拆解/反推提示词/高保真复刻 → 模式 B；纯代码直接出片 → 模式 C），再按需打开对应 `references/*.md` 或运行 `scripts/*.py`。

---

## 一、10 大分类路由矩阵（全量 662 个技能）

| 分类 ID | 分类名称 | 数量 | 核心适用场景 | 首选 SAFE 标杆（按星数/实测） | 完整分类手册 |
|---|---|---:|---|---|---|
| `general` | 🧱 框架与通用工具包 | 122 | 底层渲染引擎（HyperFrames / Remotion / Manim / Canvas）、通用视频导演框架 | `heygen-com/hyperframes`, `hypit-ai/hypit`, `nexu-io/openmotion`, `remotion-dev/skills` | [01-general-frameworks.md](./references/01-general-frameworks.md) |
| `promo` | 📣 产品宣传与演示 | 123 | SaaS/App 发布片、商业广告、功能演示、Landing Page 动效片 | `feitangyuan/onetake`, `Tejashmakwana/motionmaxxing`, `echris6/motion-video-kit`, `op7418/guizang-product-video-skill` | [02-promo-and-demos.md](./references/02-promo-and-demos.md) |
| `explainer` | 🎓 讲解科普 | 116 | 科普视频、论文/仓库转视频、Vox 风格信息图、教学旁白课程 | `EverMind-AI/Raven/skills/git-story-film`, `Alisa0808/vox-director`, `vincentsch/explainroo`, `HeyChengC/vibe-knowledge-film` | [03-explainers.md](./references/03-explainers.md) |
| `editing` | ✂️ 剪辑与后期 | 76 | 已有素材粗剪、自动字幕、去气口静音、B-roll 插入、剪映/达芬奇联动 | `FireRedTeam/FireRed-OpenStoryline`, `0xsline/OpenChatCut`, `Agentchengfeng/chengfeng-videocut-skills`, `JimLiu/baocut` | [04-editing.md](./references/04-editing.md) |
| `shorts` | 📱 短视频与口播 | 93 | 抖音/小红书/Reels/Shorts 9:16 竖屏爆款、火柴人动画、口播切片 | `kaomei/stickman-video-director`, `artemnovitckii/claude-animation-skills`, `adunext/adu-motion-video`, `lumtekvn/lumreels` | [05-shorts-and-social.md](./references/05-shorts-and-social.md) |
| `avatar` | 🧑‍💼 数字人 | 11 | 虚拟主播、AI 数字人口播、口型同步（Lip-Sync） | `cclank/lanshu-create-ai-presenter-video`, `heygen-com/skills`, `Upload-Post/avatar-mix` | [06-avatars.md](./references/06-avatars.md) |
| `story` | 📖 故事与动画 | 44 | 2D/3D 动画短片、手绘卡通、AI 漫剧、多镜头连贯短剧 | `lemomo-ai/lemo-opuscar`, `alchaincyf/huashu-art-motion`, `JohnHeibel/ClaudeAnimationBase`, `gnipbao/story-to-handdrawn-video` | [07-stories-and-animation.md](./references/07-stories-and-animation.md) |
| `motion` | 🎞 动效与 Logo | 45 | Logo 演绎、动态排版、Lottie/SVG 界面微动效、GIF 工厂 | `diffusionstudio/lottie`, `alexgreensh/anidoodle`, `nolangz/pixel2motion`, `WoYun520/gif-factory` | [08-motion-graphics.md](./references/08-motion-graphics.md) |
| `craft` | 📝 剧本与学习 | 10 | 编剧脚本、爆款拉片拆解、视频逆向复刻分析 | `jtydhr88/screenwriting-skills`, `eternityspring/reelbench-skills`, `gnipbao/minimax-h3-video-reverse-skill` | [09-scripts-and-learning.md](./references/09-scripts-and-learning.md) |
| `music` | 🎵 音乐视频 | 22 | 代码 MV、歌词卡点、节拍同步视觉、手绘/黑胶音乐短片 | `JohnHeibel/PDoomVideo`, `EGSECDA/vocaloid-style-mv-pipeline`, `Joker-chichi/claude-mv-skill`, `10291124jcjc-dotcom/ancient-rap-battle` | [10-music-videos.md](./references/10-music-videos.md) |

### 专项内置源码手册与工具
- 📊 **16 项端到端同题实测与 Opus 5.5 标杆样片**：[00-benchmarks-and-opus-showcase.md](./references/00-benchmarks-and-opus-showcase.md)
- 🔍 **视频逆向拆解与提示词反推主流程（全内置引擎）**：[11-video-reverse-workflow.md](./references/11-video-reverse-workflow.md)
- 🧠 **11 类画面制作方式、7 类 AI 加工、转场与声音/素材核查手册**：[12-visual-taxonomy-and-audio.md](./references/12-visual-taxonomy-and-audio.md)
- 📝 **视频提示词反推模板、四层 `VIDEO.md` 拆片包与多路线复刻指南**：[13-videomd-prompt-and-remake.md](./references/13-videomd-prompt-and-remake.md)
- 🛡️ **严格视频复刻核心准则与工程护栏**：[14-popost-strict-replication-rules.md](./references/14-popost-strict-replication-rules.md)
- 🎯 **严格复刻提示词模板库与系统提示词模块（商品/角色/同场/原生对白/终验）**：[15-popost-remake-prompts-and-templates.md](./references/15-popost-remake-prompts-and-templates.md)
- ⚙️ **662 技能极速检索脚本**：[query_skills.py](./scripts/query_skills.py) ｜ **零依赖视频逆向拆解/报告/复刻引擎**：[reverse_video_probe.py](./scripts/reverse_video_probe.py)
- 📦 **全量 662 条双语 JSON 词库**：[skills_catalog.json](./resources/skills_catalog.json)

---

## 二、内置零依赖 CLI 脚本速查

```bash
# 1) 检索全部 662 个开源视频技能（支持 --lang zh-CN|zh-TW|en|es|ru|ja 自由切换 6 语种输出）
python3 .claude/skills/video-code-studio/scripts/query_skills.py --stats --lang zh-CN
python3 .claude/skills/video-code-studio/scripts/query_skills.py -c story --safe-only -n 15 --lang en
python3 .claude/skills/video-code-studio/scripts/query_skills.py -q "remotion 剪映" --safe-only
python3 .claude/skills/video-code-studio/scripts/query_skills.py --tested --format detail

# 2) 内置全功能视频逆向拆解、可视化报告、特殊时刻与本地复刻引擎（report.html 内置 6 语言实时切换）
PROBE=.claude/skills/video-code-studio/scripts/reverse_video_probe.py
python3 "$PROBE" decompose ref.mp4 -o out/ref --lang zh-CN # 全量拆解 -> VIDEO.md + video/*.md + storyboard + audio.png + report.html
python3 "$PROBE" summary out/ref --lang ja                 # 任意语言打印极省 Token 的紧凑摘要
python3 "$PROBE" apply-review out/ref --by agent           # 将看图复核结果 review_answers.json 融合重写全包与 report.html
python3 "$PROBE" moments ref.mp4 -o out/ref --start 5.0 --end 7.0 --every 0.1 --slow 0.25  # 魔术/高光逐帧网格 + 0.25x慢放
python3 "$PROBE" remake out/ref                            # 自动重建静图推拉 + 按 remake/mine.json 组装复刻成片
python3 "$PROBE" pdf out/ref                               # 导出可打印 report.pdf
python3 "$PROBE" memory set lang zh-CN                     # 持久化默认语言（zh-CN / zh-TW / en / es / ru / ja）与纠错偏好
```

---

## 三、三大核心执行模式

### 模式 A：开源 Skill 精准选型与安全复用
1. **明确需求形态**：锁定 10 大分类之一、画幅（16:9 / 9:16）、有无实拍素材及是否零付费 API。
2. **检索与对比**：用 `query_skills.py` 或对应 `references/01..10-*.md` 筛出 3–5 个 `SAFE` 候选，结合 [00-benchmarks-and-opus-showcase.md](./references/00-benchmarks-and-opus-showcase.md) 的实测耗时与观感给出推荐。
3. **安全审查红线**：全库 `SAFE` 640 个、`CAUTION` 22 个。默认优先推荐 `SAFE`；若涉及 `CAUTION` 仓库，必须显式提示风险与审计链接，**未经用户明确同意严禁自动执行其安装或远程脚本**。

### 模式 B：视频逆向拆解、提示词反推与高保真严格复刻
当用户发来一条参考视频，要求「**反推视频提示词 / 拉片拆解 / 判断是否 AI 生成 / 抓魔术或高光瞬间 / 照原片高保真复刻 / 换上自己产品或主角做同款二创**」时：
1. **先读核心规范**：拆解反推按需加载 [11-video-reverse-workflow.md](./references/11-video-reverse-workflow.md)、[12-visual-taxonomy-and-audio.md](./references/12-visual-taxonomy-and-audio.md) 与 [13-videomd-prompt-and-remake.md](./references/13-videomd-prompt-and-remake.md)；**进入高保真实战复刻或编写复刻级提示词时，必读 [14-popost-strict-replication-rules.md](./references/14-popost-strict-replication-rules.md) 与 [15-popost-remake-prompts-and-templates.md](./references/15-popost-remake-prompts-and-templates.md)**。
2. **跑内置全量拆解引擎**：执行 `scripts/reverse_video_probe.py decompose ref.mp4 -o out/ref`（并运行 `summary out/ref` 速览），自动产出四层 `VIDEO.md` 拆片包、逐镜像素/重复帧/主色板取证、`audio.png` 波形与 BPM 卡点、全片 `storyboard.jpg`、逐镜三联图与首尾帧、`review_tasks.json` / `review_answers.json` 以及离线网页报告 `report.html`。
3. **多模态看图复核并融合写回（严禁瞎猜）**：
   - 必须亲眼查看 `storyboard.jpg` 与 `shots/shot_XXX.jpg`（实测与画面冲突时以画面为准），从 **11 类底层画面** + **7 类 `ai_edits`** 给出带视觉证据的判定，标清 **6 类音频意图**（`on-camera` / `narration` / `exhibit` / `sung` / `fragments` / `none`）与 `notRecovered` 未恢复项，填入 `review_answers.json` 后运行 `apply-review out/ref --by agent` 自动融合刷新 `VIDEO.md` 与 `report.html`。
   - 严格区分**后期叠加层**（字幕/花字/贴纸，代码画面内文字不算叠加层）与**用户真实素材 vs 参考素材**（真实商品照、网页/App 录屏绝不写成「AI 生成」）。
   - 若为魔术/高光/反转/穿帮，运行 `moments` 子命令输出逐帧图解网格与 `0.25x` 慢放短片，抓出「初始 → 手法 → 变化 → 反应」四帧拆解。
4. **严格复刻铁律与提示词组装（直接复用 `13`、`14`、`15` 手册模块）**：
   - **四条黄金片段红线**：① 口播按语速预算定长（中文约 5 字/秒、英文约 15 字符/秒），绝不半词硬切，总时长锚定原片 `±3%`（超 `±10%` 报错返工）；② AI 片段只求**干净全画幅**，绝不写进字幕/画中画/水印，严禁用 Logo 贴纸盖错；③ 无真实人物抠像时**严禁伪抠像**（改置不遮挡旁侧并在交付说明披露）；④ 编辑器式图层拖拽/选框运动**一律代码分层合成**，绝不交给视频模型。
   - **商品保真与实图优先**：建 10 项商品事实表（正面陈述不变项、纯矩形裁净他人人脸）；定妆/标签/近景必用真实原图做镜头动效；仅手持使用走 AI 参考图生成（单镜单动作 + 固定 Product Block + 参考图优先级「商品 > 身份/同场 > 自有 > 锚点」）；每条与成片必做「原图 vs 帧」目视核验，二次失败强制回退实图合成，绝不带错交付。
   - **人物身份、同场（One Sitting）与原生对口型**：保留原型但绝不私自复刻原片创作者人脸；跨镜角色先锁定身份图，同场多镜共享同场造型图（首条验收后再发同场其余条）；真人启用 `natural-human` 真实肌理规则；原片出镜说话必由视频模型**原生对口型**并将连续口播合并为 **One Take Per Run**，AI 片段音频归属视频模型（产品画外音用 `offscreen: true`），严禁闭嘴静音配 TTS。
   - **付费前一次性输入总确认**：启动任何付费生成前，单条消息汇总展示全部提示词（英文模型附中文翻译）、裁切后将发送的实图、推断事实、模型规格与预估总价/修复预算。
   - **换主体二创、本地拼装与纯代码路由**：换主体必写 `intent.yaml` 与 `adapt` 动作物理合理性校验并清干净旧商品矛盾描述；新生成/重拍镜头写入 `remake/mine.json` 后运行 `remake` 子命令按原时间线一键拼装；代码动效提取精确 `@帧号`、色板 Hex、三层动效与缓动曲线，无缝移交下方**模式 C**。
5. **绑定成片的六重终验门禁**：对最终成片逐项核查「原生口播 ASR（≥80% 匹配）与唇动」「总时长偏差」「商品目视比对」「同场横向审片与人物小窗近景头肩」「全镜/自定义转场/切口 `join` 视听与字幕可读性（字高 ≥1.8%）」及诚实留痕 `NOTES.md`，失败项绝不静默放行；交付时附带 `report.html`（或运行 `pdf` 生成 `report.pdf`）。

### 模式 C：零依赖纯代码自主导演成片 SOP
当用户希望直接「纯代码制作动画/宣传片/科普视频」或将模式 B 反推的代码镜头落地重做时，严格执行 6 步闭环（动效细节、三层结构、阻尼缓动、Overlay 跟随 `footage.position` 与 14 类声画卡点 Cue 同步遵循 [14-popost-strict-replication-rules.md](./references/14-popost-strict-replication-rules.md) 第六节）：
1. **锁定交付契约**：确认时长、分辨率（`1920×1080` / `1080×1920`）、帧率（`30/60fps`）、有无配乐配音与交付路径，并体检本机 `ffmpeg` / `node` / `python3` / 浏览器与系统字体。
2. **确定性技术栈选型**：2D 动画/特效/书法排版 → `HTML5 Canvas 2D + Headless Chrome 并行渲染`；数学几何 → `Manim`；Web 组件化演示 → `Remotion` / `HyperFrames`；3D 运镜 → `Three.js / WebGL`（全帧严格由 `frame` 确定性驱动）。
3. **编排多幕分镜表**：明确起止秒数（或反推的原片 `@帧号`）、景别运镜、特效与音画卡点。
4. **关键帧视觉自检（强制）**：全量渲染前先抽样输出 8–12 张关键帧 PNG 并逐张看图审片，排查遮挡、字体缺失、比例穿帮与构图出框，修复通过后再全片渲染。
5. **音画对轨**：无外部素材时用 `Python + NumPy` 程序化合成 48kHz 立体声配乐与帧同步音效（RMS 约 `-14 dBFS`，峰值 `< -0.5 dBFS`）；解说类先出 TTS 音频反推镜头时长。
6. **并行渲染与 `ffprobe` 终验**：H.264 (`yuv420p`) + AAC (`256kbps`, `48kHz`) 封装 `+faststart` MP4，必须运行 `ffprobe` 核验全部参数达标后交付。
