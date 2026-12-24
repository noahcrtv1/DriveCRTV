# GPT代码生成视频技能包

<p align="center">
  <strong>简体中文</strong> ·
  <a href="./i18n/README.zh-TW.md">繁體中文</a> ·
  <a href="./i18n/README.en.md">English</a> ·
  <a href="./i18n/README.es.md">Español</a> ·
  <a href="./i18n/README.ru.md">Русский</a> ·
  <a href="./i18n/README.ja.md">日本語</a>
</p>

> **GPT、Claude、Gemini、Muse、豆包工作、千问、MiniMax、Kimi 全平台都适用！**  
> 一站式 **AI 编程做视频、视频逆向拆解与提示词反推、高保真严格视频复刻与纯代码动画导演 Agent Skill** —— 内置**零依赖视频逆向拆解、可视化网页/PDF 报告、特殊时刻慢放与本地复刻组装引擎**、**四层 `VIDEO.md` 拆片包规范**、**高保真严格视频复刻准则与双语提示词工程**、**全量 662 个开源 AI 视频技能与 10 大官方分类手册**、**16 项端到端实测基准**以及**纯代码自主出片导演 SOP**。  
> 完整兼容 **GPT（Codex / ChatGPT）**、**Claude（Claude Code / Claude Desktop）**、**Gemini（Antigravity / Gemini CLI）**、**Muse**、**豆包工作**、**千问（Qwen）**、**MiniMax**、**Kimi** 以及 Cursor / Windsurf 等国内外主流 AI 模型与编程助手。

---

## 核心功能介绍

本技能包（主技能名：`video-code-studio`）采用 **渐进式披露（Progressive Disclosure）** 架构，将视频逆向引擎、高保真复刻护栏、海量行业知识与本地可执行脚本清晰分层，既不浪费上下文 Token，又能在任意 AI 编程助手中零依赖即装即用，核心提供 **六大能力**：

1. **内置零依赖「视频逆向拆解、可视化报告与反推视频提示词」引擎（`scripts/reverse_video_probe.py`）**
   - **一站式逐镜深度解剖**：输入任意本地参考视频（MP4 / MOV 等），仅需系统 `python3` + `ffmpeg`/`ffprobe`，自动完成**容器/转码/AIGC 取证 → 智能切镜与 `@帧号` 定位 → 逐镜重复帧率/平坦度/主导 Hex 色板取证 → 生成带切镜红线的音轨波形 `audio.png`、估算 BPM 与卡点率 → 全片故事板 `storyboard.jpg` 与逐镜首中尾三联图/首尾高清帧**。
   - **双形态专业产出**：同步生成给 AI 逐层省 Token 读取的**四层开放 `VIDEO.md` 拆片包**（`VIDEO.md` + `video/{timeline,rhythm,sound,cast,packaging,remake,shots}`）以及给人看的**一体化离线可视化网页报告 `report.html`**（支持一键导出 `report.pdf`）。
   - **完整 11 类画面判定与多模态融合复核**：内置 11 类底层画面分类法（实拍 / 影视片段 / AI 视频 / 数字人 / 3D / 2D 动画 / 定格 / 代码渲染 / 录屏 / 静图推拉 / 静帧）、7 类实拍 AI 二次加工检测、12 组易混画面对照、10 类转场及声音来源判别；支持 `apply-review` 将 Agent 看图判断与硬证据自动融合并刷新全套报告。
   - **直接反推三类高可用视频提示词**：
     - **AI 文生图 / 图生视频 Prompt**（`image_prompt` + 中英双语 `video_prompt`，带角色/场景 `cast` 锁定、多镜头合并生成单元、首帧精简运动描写与包装层隔离）；
     - **纯代码动画复刻规格**（精确到原片 `@帧号` 的节奏表、自动提取的主色板 Hex、每 0.5s 画面变化曲线与缓动规格，可直接交由 GPT / Claude / Gemini / Muse / 豆包工作 / 千问 / MiniMax / Kimi 写 Canvas / Remotion / HyperFrames 代码还原）；
     - **换主体二创改编模板**（`intent.yaml` + `adapt` 物理动作合理性校验，换产品/换主角不穿帮）。
   - **特殊时刻抓帧慢放 + 本地时间线复刻组装 + 长期偏好记忆**：内置 `moments` 子命令（魔术/反转/高光/穿帮一键出逐帧大格图解 + `0.25x` 慢放揭秘短片）、`remake` 子命令（自动本地重建静图推拉镜头并按 `remake/mine.json` 拼回原时间线与音轨）以及 `memory` 长期偏好与纠错记忆。
2. **高保真严格视频复刻准则与双语提示词工程**
   - 完整沉淀 **8 步复刻闭环 + 四件套契约（源不变量 / 目标计划 / 音频溯源 / 绑定成片的审查）** 与 **四条黄金片段红线**（口播定长与 `±3%/±10%` 总时长门禁、干净全画幅底片、严禁伪抠像、图层运动必用代码分层合成）。
   - 内置 **商品「实图优先」与 10 项事实表规范**（纯矩形裁切去人脸、标签/定妆照必用实图动效、参考图配额硬优先级、逐片段与成片 8 维目视比对及二次失败回退机制）。
   - 内置 **人物身份隔离、同场拍摄（One Sitting）、真人肌理（`natural-human`）与原生对口型（One Take Per Run）** 全套中英双语可直接复用提示词模块，以及三层动效、阻尼缓动、14 类声画卡点 Cue 与六重交付终验清单。
3. **全量 662 个开源视频技能按类路由与选型**
   - 覆盖 10 大官方视频赛道，每条技能均包含中文简介、英文原简介、GitHub 直链、星数、语言、开源协议、安全评级与端到端实测标签。
4. **零依赖纯代码自主导演成片 SOP（6 步闭环）**
   - 无需任何付费视频生成 API，内置从参数契约、Canvas / Remotion / Manim / Three.js 选型、分镜编排、**关键帧视觉自检**、NumPy 程序化立体声配乐/音效对轨，到 `ffmpeg` 并行封装与 `ffprobe` 终验的完整成片流程。
5. **双内置零依赖 Python 3 CLI 工具**
   - `scripts/query_skills.py`：毫秒级按分类、中英文多关键词、星数、语言、实测标签与安全等级检索全部 662 个技能；
   - `scripts/reverse_video_probe.py`：内置 7 大子命令（`decompose` / `summary` / `apply-review` / `moments` / `remake` / `pdf` / `memory`），零 pip 依赖完成从拆片到复刻组装全链路。
6. **安全评级护栏（`SAFE` vs `CAUTION`）**
   - 全库 662 个技能中：`SAFE` 共 **640** 个，`CAUTION` 共 **22** 个。主指令强制优先推荐 `SAFE`，遇到 `CAUTION` 明确告警且未经人工确认禁止自动执行脚本。

---

## 10 大视频技能分类与专项内置手册

### 分类与专项手册总览表

| 序号 | 分类 / 模块 | 名称 | 数量 / 内容 | 核心适用场景 | 完整手册 |
|---:|---|---|---:|---|---|
| 0 | `benchmark` | 🧪 端到端实测基准 | 16 项实测 + 4 标杆 | 16 个头部 Skill 同题耗时、有声/无声与视觉观感实测对比 | [00-benchmarks-and-opus-showcase.md](./references/00-benchmarks-and-opus-showcase.md) |
| 1 | `general` | 🧱 框架与通用工具包 | 122 个 | 底层纯代码视频渲染引擎、多管线导演框架与通用视频工具包 | [01-general-frameworks.md](./references/01-general-frameworks.md) |
| 2 | `promo` | 📣 产品宣传与演示 | 123 个 | SaaS/App 发布片、商业广告、功能演示与 Landing Page 动效片 | [02-promo-and-demos.md](./references/02-promo-and-demos.md) |
| 3 | `explainer` | 🎓 讲解科普 | 116 个 | 科普解说、论文/代码仓库转视频、Vox 风格信息图与旁白课程 | [03-explainers.md](./references/03-explainers.md) |
| 4 | `editing` | ✂️ 剪辑与后期 | 76 个 | 已有素材自动粗剪、去静音口癖、字幕特效、B-roll 配对与剪映联动 | [04-editing.md](./references/04-editing.md) |
| 5 | `shorts` | 📱 短视频与口播 | 93 个 | 抖音/小红书/Reels/Shorts 9:16 竖屏爆款、火柴人动画与口播切片 | [05-shorts-and-social.md](./references/05-shorts-and-social.md) |
| 6 | `avatar` | 🧑‍💼 数字人 | 11 个 | 虚拟主播、AI 数字人口播、口型同步（Lip-Sync）与虚拟形象驱动 | [06-avatars.md](./references/06-avatars.md) |
| 7 | `story` | 📖 故事与动画 | 44 个 | 2D/3D 动画短片、手绘卡通、AI 漫剧、多镜头连贯短剧与电影感叙事 | [07-stories-and-animation.md](./references/07-stories-and-animation.md) |
| 8 | `motion` | 🎞 动效与 Logo | 45 个 | Logo 演绎、片头标题、动态排版、Lottie/SVG 微动效与 GIF 工厂 | [08-motion-graphics.md](./references/08-motion-graphics.md) |
| 9 | `craft` | 📝 剧本与学习 | 10 个 | 编剧脚本创作、爆款视频逐帧拉片拆解、镜头语言逆向复刻 | [09-scripts-and-learning.md](./references/09-scripts-and-learning.md) |
| 10 | `music` | 🎵 音乐视频 | 22 个 | 代码驱动 MV、节拍卡点同步、歌词动画、黑胶视觉与手绘音乐短片 | [10-music-videos.md](./references/10-music-videos.md) |
| 11 | `reverse` | 🔍 视频逆向与反推主流程 | 全内置引擎 | 6 大拆解维度、7 子命令全流程、看图融合准则、特殊时刻慢放抓帧 | [11-video-reverse-workflow.md](./references/11-video-reverse-workflow.md) |
| 12 | `taxonomy` | 🧠 11 类画面与声音/素材核查 | 全内置规范 | 11 类底层画面、7 类 AI 加工、12 组易混对照、10 类转场与声音判别 | [12-visual-taxonomy-and-audio.md](./references/12-visual-taxonomy-and-audio.md) |
| 13 | `videomd` | 📋 提示词反推与四层拆片包 | 全内置规范 | 四层 `VIDEO.md` + `report.html`、AI/代码反推公式、`intent.yaml` 与本地拼装 | [13-videomd-prompt-and-remake.md](./references/13-videomd-prompt-and-remake.md) |
| 14 | `replication` | 🛡️ 严格视频复刻核心准则 | 融合 Popost | 8 步闭环、4 黄金红线、商品实图优先、人物同场、原生对口型、动效与终验门禁 | [14-popost-strict-replication-rules.md](./references/14-popost-strict-replication-rules.md) |
| 15 | `prompts` | 🎯 严格复刻提示词模板库 | 融合 Popost | 中英双语商品块、角色/真人肌理、同场锚点、原生对白时间线、规划与交付报告模板 | [15-popost-remake-prompts-and-templates.md](./references/15-popost-remake-prompts-and-templates.md) |

---

### 各模块与分类详细功能说明

- **🔍 视频逆向拆解、可视化报告、提示词反推与高保真严格复刻（`references/11..15` + `scripts/reverse_video_probe.py`）**  
  从「输入一条参考视频 → 自动像素/帧率/音轨取证、输出四层 `VIDEO.md` 与 `report.html`/`report.pdf`、多模态看图判别 11 类画面、抓魔术/反转/高光逐帧慢放、反推 AI/纯代码视频提示词」一路打通到「本地时间线复刻组装、商品实图优先与目视核验、人物身份与同场造型锁定、原生对口型一条过、四条剪辑合成红线及六重绑定成片终验」。
- **🧱 1. 框架与通用工具包（`general`，122 个）**  
  覆盖 HTML 写视频（`heygen-com/hyperframes`）、React 可编程视频官方技能（`remotion-dev/skills`）、56 合一动效技能集（`iart-ai/motion-skills`）、WebGL/Manim/FFmpeg 编排基础设施。
- **📣 2. 产品宣传与演示（`promo`，123 个）**  
  专攻软件发布、产品宣传片与录屏包装：一镜到底创意流（`feitangyuan/onetake`）、电影感宣传动效（`Tejashmakwana/motionmaxxing`）、插画风套件（`echris6/motion-video-kit`）及归藏产品宣传技能（`op7418/guizang-product-video-skill`）。
- **🎓 3. 讲解科普（`explainer`，116 个）**  
  把文章、Git 仓库历史、论文或技术概念转为带旁白、字幕与进度条的科普片：Git 历史拍电影（`EverMind-AI/Raven/skills/git-story-film`）、Vox 信息图导演（`Alisa0808/vox-director`）与实测最快有声成片（`vincentsch/explainroo`）。
- **✂️ 4. 剪辑与后期（`editing`，76 个）**  
  针对已有实拍/录屏素材自动粗剪、去静音口癖、字幕与 B-roll 配对及剪映联动：`FireRedTeam/FireRed-OpenStoryline`、`0xsline/OpenChatCut`、`Agentchengfeng/chengfeng-videocut-skills`、`JimLiu/baocut`。
- **📱 5. 短视频与口播（`shorts`，93 个）**  
  面向抖音、小红书、TikTok、YouTube Shorts 的 9:16 竖屏爆款：火柴人导演（`kaomei/stickman-video-director`）、动态排版口播（`artemnovitckii/claude-animation-skills`）、自动化流水线（`adunext/adu-motion-video`）。
- **🧑‍💼 6. 数字人（`avatar`，11 个）**  
  虚拟主播、数字人口播与口型同步：`cclank/lanshu-create-ai-presenter-video`、`heygen-com/skills`、`Upload-Post/avatar-mix`。
- **📖 7. 故事与动画（`story`，44 个）**  
  剧情短片、2D 番剧/手绘卡通与风格化动画：39 种影片风格提示词与样片库（`lemomo-ai/lemo-opuscar`）、35 种艺术画风代码动画（`alchaincyf/huashu-art-motion`）、p5.js 手绘卡通套件（`JohnHeibel/ClaudeAnimationBase`）。
- **🎞 8. 动效与 Logo（`motion`，45 个）**  
  Lottie 矢量动效（`diffusionstudio/lottie`）、涂鸦动效（`alexgreensh/anidoodle`）、像素动效（`nolangz/pixel2motion`）、GIF 批量工厂（`WoYun520/gif-factory`）。
- **📝 9. 剧本与学习（`craft`，10 个）**  
  编剧分场（`jtydhr88/screenwriting-skills`）、镜头基准评估（`eternityspring/reelbench-skills`）、爆款逆向拉片（`gnipbao/minimax-h3-video-reverse-skill`）。
- **🎵 10. 音乐视频（`music`，22 个）**  
  全代码手绘 MV（`JohnHeibel/PDoomVideo`）、术力口 MV 管线（`EGSECDA/vocaloid-style-mv-pipeline`）、古风说唱对战（`10291124jcjc-dotcom/ancient-rap-battle`）。

---

## 目录结构

```text
.
├── README.md                                     # 项目说明（简体中文主入口，顶部支持 6 语言一键切换）
├── i18n/                                         # 多语言文档（繁體中文 / English / Español / Русский / 日本語）
│   ├── README.zh-TW.md
│   ├── README.en.md
│   ├── README.es.md
│   ├── README.ru.md
│   └── README.ja.md
├── SKILL.md                                      # Agent Skill 主指令文件（三大模式路由与完整 SOP）
├── LICENSE                                       # MIT 开源许可
├── NOTICE                                        # 第三方开源数据与方法论归属声明
├── scripts/
│   ├── query_skills.py                           # 零依赖 Python 3 技能库本地秒查/筛选工具
│   └── reverse_video_probe.py                    # 零依赖视频逆向拆解、像素/音频取证、HTML/PDF报告、慢放与本地复刻引擎
├── resources/
│   └── skills_catalog.json                       # 全量 662 条双语结构化技能数据库
└── references/
    ├── 00-benchmarks-and-opus-showcase.md        # 16项端到端实测对比与标杆案例
    ├── 01-general-frameworks.md                  # 🧱 框架与通用工具包（122）
    ├── 02-promo-and-demos.md                     # 📣 产品宣传与演示（123）
    ├── 03-explainers.md                          # 🎓 讲解科普（116）
    ├── 04-editing.md                             # ✂️ 剪辑与后期（76）
    ├── 05-shorts-and-social.md                   # 📱 短视频与口播（93）
    ├── 06-avatars.md                             # 🧑‍💼 数字人（11）
    ├── 07-stories-and-animation.md               # 📖 故事与动画（44）
    ├── 08-motion-graphics.md                     # 🎞 动效与 Logo（45）
    ├── 09-scripts-and-learning.md                # 📝 剧本与学习（10）
    ├── 10-music-videos.md                        # 🎵 音乐视频（22）
    ├── 11-video-reverse-workflow.md              # 🔍 视频逆向拆解与提示词反推主流程（全内置引擎）
    ├── 12-visual-taxonomy-and-audio.md           # 🧠 11类画面分类法、7类AI加工、转场与声音/素材核查
    ├── 13-videomd-prompt-and-remake.md           # 📋 四层 VIDEO.md 拆片包、反推模板与本地时间线复刻
    ├── 14-popost-strict-replication-rules.md     # 🛡️ 严格视频复刻核心准则与工程护栏（融合 Popost）
    └── 15-popost-remake-prompts-and-templates.md # 🎯 严格复刻双语提示词模板库与确认/交付模板
```

---

## 快速安装与使用

### 1. 安装为本地 AI Agent Skill（GPT / Claude / Gemini / Muse / 豆包工作 / 千问 / MiniMax / Kimi 通用）

本技能包采用标准 `SKILL.md` 规范，**GPT、Claude、Gemini、Muse、豆包工作、千问、MiniMax、Kimi 全平台都适用**。将本仓库克隆到对应平台的技能目录（或在豆包工作 / 千问 / MiniMax / Kimi Agent 中导入 `SKILL.md` 与 `references/`）即可生效：

```bash
# Gemini / Antigravity / Muse / 通用 .agents 规范
git clone https://github.com/zhenbai123/GPT-code-video-skills.git ~/.agents/skills/video-code-studio

# Claude（Claude Code / Claude Desktop）
git clone https://github.com/zhenbai123/GPT-code-video-skills.git ~/.claude/skills/video-code-studio

# GPT（Codex CLI）
git clone https://github.com/zhenbai123/GPT-code-video-skills.git ~/.codex/skills/video-code-studio
```

> 豆包工作（电脑版工作模式）、千问（Qwen Code / 百炼 Agent）、MiniMax（MiniMax Agent / Coding Plan）、Kimi（Kimi Code / Kimi Agent）同样支持直接加载本仓库中的 `SKILL.md`、16 份参考手册（`00`–`15`）与零依赖 Python 脚本。

安装后在对话中直接输入例如：
- 「帮我拆解这条 `demo.mp4`，逐镜判断是实拍、AI 还是代码渲染，生成 `report.html`，并**反推每个镜头的视频提示词**和纯代码复刻方案」
- 「把这条视频 `5.0s–7.0s` 的魔术/特效瞬间做逐帧慢放拆解」
- 「帮我从 662 个技能库里找几个适合做 2D 动漫短片且安全评级为 SAFE 的开源方案」
- 「使用 `video-code-studio` 纯代码制作一段 30 秒 1080p 60fps 有声科普动画」

### 2. 命令行直接使用两大内置脚本（零 pip 依赖）

```bash
# ① 检索全部 662 个开源视频技能（支持 --lang zh-CN|zh-TW|en|es|ru|ja）
python3 scripts/query_skills.py --stats --lang zh-CN
python3 scripts/query_skills.py -c story --safe-only -n 15
python3 scripts/query_skills.py -q "remotion 剪映" --safe-only
python3 scripts/query_skills.py --tested --format detail

# ② 全能视频逆向拆解、可视化报告、特殊时刻慢放与本地复刻组装（report.html 右上角支持 6 语言实时切换）
python3 scripts/reverse_video_probe.py decompose ref.mp4 -o out/ref --lang zh-CN
python3 scripts/reverse_video_probe.py summary out/ref --lang en
python3 scripts/reverse_video_probe.py apply-review out/ref --by agent
python3 scripts/reverse_video_probe.py moments ref.mp4 -o out/ref --start 5.0 --end 7.0 --every 0.1 --slow 0.25
python3 scripts/reverse_video_probe.py remake out/ref
python3 scripts/reverse_video_probe.py pdf out/ref
python3 scripts/reverse_video_probe.py memory set lang zh-CN   # 可自由切换 zh-CN / zh-TW / en / es / ru / ja
```

---

## 开源归属与致谢

- **662 技能清单、分类体系与 16 项实测基准**整理自 [zhuyansen/awesome-claude-video-skills](https://github.com/zhuyansen/awesome-claude-video-skills) 及 [Agent Skills Hub (agentskillshub.top)](https://agentskillshub.top/best/claude-video-skills/)（快照日期：`2026-12-11`）。
- **高保真严格视频复刻核心准则、商品/人物/同场/原生音画护栏与双语提示词组装模式**系统学习、提炼并原创中文化融合自 [PopostAI/popost](https://github.com/PopostAI/popost)（详见仓库根目录 [NOTICE](./NOTICE)）。
