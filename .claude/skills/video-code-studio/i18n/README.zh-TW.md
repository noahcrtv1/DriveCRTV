# GPT程式碼生成影片技能包

<p align="center">
  <a href="../README.md">简体中文</a> ·
  <strong>繁體中文</strong> ·
  <a href="./README.en.md">English</a> ·
  <a href="./README.es.md">Español</a> ·
  <a href="./README.ru.md">Русский</a> ·
  <a href="./README.ja.md">日本語</a>
</p>

> **GPT、Claude、Gemini、Muse、豆包工作、千問、MiniMax、Kimi 全平台皆適用！**  
> 一站式 **AI 程式製作影片、影片逆向拆解與提示詞反推、高保真嚴格影片復刻與純程式碼動畫導演 Agent Skill** —— 內建**零依賴影片逆向拆解、視覺化網頁/PDF 報告、特殊時刻慢放與本地復刻組裝引擎**、**四層 `VIDEO.md` 拆片包規範**、**高保真嚴格影片復刻準則與雙語提示詞工程**、**全量 662 個開源 AI 影片技能與 10 大官方分類手冊**、**16 項端到端實測基準**以及**純程式碼自主出片導演 SOP**。  
> 完整相容 **GPT（Codex / ChatGPT）**、**Claude（Claude Code / Claude Desktop）**、**Gemini（Antigravity / Gemini CLI）**、**Muse**、**豆包工作**、**千問（Qwen）**、**MiniMax**、**Kimi** 以及 Cursor / Windsurf 等主流 AI 模型與程式助手。

---

## 核心功能介紹

本技能包（主技能名稱：`video-code-studio`）採用 **漸進式揭露（Progressive Disclosure）** 架構，將影片逆向引擎、高保真復刻護欄、海量分類知識與本地可執行腳本清晰分層，既節省上下文 Token，又能在任意 AI 程式助手中零依賴即裝即用，核心提供 **六大能力**：

1. **內建零依賴「影片逆向拆解、視覺化報告與反推影片提示詞」引擎（`scripts/reverse_video_probe.py`）**
   - **一站式逐鏡深度剖析**：輸入任意本地參考影片（MP4 / MOV 等），僅需系統 `python3` + `ffmpeg`/`ffprobe`，自動完成**容器/轉碼/AIGC 取證 → 智慧切鏡與 `@影格號` 定位 → 逐鏡重複影格率/平坦度/主導 Hex 色板取證 → 產生帶切鏡紅線的音軌波形 `audio.png`、估算 BPM 與卡點率 → 全片故事板 `storyboard.jpg` 與逐鏡首中尾三聯圖/首尾高畫質影格**。
   - **雙形態專業產出**：同步產生供 AI 逐層省 Token 讀取的**四層開放 `VIDEO.md` 拆片包**與給人看的**一體化離線視覺化網頁報告 `report.html`**（右上角內建 **6 語言即時切換**，並支援一鍵匯出 `report.pdf`）。
   - **完整 11 類畫面判定與多模態融合覆核**：內建 11 類底層畫面分類法、7 類實拍 AI 二次加工偵測、12 組易混畫面對照、10 類轉場及聲音來源判別；支援 `apply-review` 將 Agent 看圖判斷與硬證據自動融合並更新全套報告。
   - **直接反推三類高可用影片提示詞**：AI 文生圖/圖生影片中英雙語 Prompt、精確到原片 `@影格號` 與 Hex 色板的純程式碼動畫規格，以及 `intent.yaml` + `adapt` 換主體二創動作校驗範本。
   - **特殊時刻抓影格慢放 + 本地時間軸復刻組裝 + 長期偏好記憶**：內建 `moments`（魔術/反轉/高光逐影格大格圖解 + `0.25x` 慢放短片）、`remake`（自動本地重建靜圖推拉鏡頭並按 `remake/mine.json` 拼回原時間軸與音軌）與 `memory` 偏好記憶。
2. **高保真嚴格影片復刻準則與雙語提示詞工程**
   - 完整沉澱 **8 步復刻閉環 + 四件套契約**與**四條黃金片段紅線**（口播定長與 `±3%/±10%` 總時長門禁、乾淨全畫幅底片、嚴禁偽去背、圖層運動必用程式碼分層合成）。
   - 內建 **商品「實圖優先」與 10 項事實表規範**、**人物身分隔離、同場拍攝（One Sitting）、真人肌理（`natural-human`）與原生對口型（One Take Per Run）**雙語提示詞模組與六重交付終驗清單。
3. **全量 662 個開源影片技能按類路由與選型**
   - 覆蓋 10 大官方影片賽道，每條技能皆含中英文簡介、GitHub 直連、星數、程式語言、開源授權、安全評級與端到端實測標籤。
4. **零依賴純程式碼自主導演成片 SOP（6 步閉環）**
   - 無須任何付費影片生成 API，從參數契約、Canvas / Remotion / Manim / Three.js 選型、分鏡編排、**關鍵影格視覺自檢**、NumPy 程式化立體聲配樂/音效對軌到 `ffmpeg` 並行封裝與 `ffprobe` 終驗。
5. **雙內建零依賴 Python 3 CLI 工具（支援 6 語言切換）**
   - `scripts/query_skills.py`：毫秒級檢索全部 662 個技能，支援 `--lang zh-CN|zh-TW|en|es|ru|ja`；
   - `scripts/reverse_video_probe.py`：內建 7 大子命令（`decompose` / `summary` / `apply-review` / `moments` / `remake` / `pdf` / `memory`），完整支援 `--lang` 6 語種輸出與 `report.html` 即時切換。
6. **安全評級護欄（`SAFE` vs `CAUTION`）**
   - 全庫 662 個技能中：`SAFE` 共 **640** 個，`CAUTION` 共 **22** 個；預設優先推薦 `SAFE`，遇 `CAUTION` 主動告警且未經人工確認禁止自動執行腳本。

---

## 10 大影片技能分類與專項內建手冊

| 序號 | 分類 / 模組 | 名稱 | 數量 / 內容 | 核心適用場景 | 完整手冊 |
|---:|---|---|---:|---|---|
| 0 | `benchmark` | 🧪 端到端實測基準 | 16 項實測 + 4 標竿 | 16 個頭部 Skill 同題耗時、有聲/無聲與視覺觀感對比 | [00-benchmarks-and-opus-showcase.md](../references/00-benchmarks-and-opus-showcase.md) |
| 1 | `general` | 🧱 框架與通用工具包 | 122 個 | 底層純程式碼影片渲染引擎、多管線導演框架與通用工具包 | [01-general-frameworks.md](../references/01-general-frameworks.md) |
| 2 | `promo` | 📣 產品宣傳與展示 | 123 個 | SaaS/App 發布片、商業廣告、功能展示與 Landing Page 動效片 | [02-promo-and-demos.md](../references/02-promo-and-demos.md) |
| 3 | `explainer` | 🎓 講解科普 | 116 個 | 科普解說、論文/程式碼倉庫轉影片、Vox 風格資訊圖與教學課程 | [03-explainers.md](../references/03-explainers.md) |
| 4 | `editing` | ✂️ 剪輯與後期 | 76 個 | 既有素材自動粗剪、去靜音口癖、字幕特效、B-roll 配對 | [04-editing.md](../references/04-editing.md) |
| 5 | `shorts` | 📱 短影音與口播 | 93 個 | Reels / Shorts / TikTok / 抖音 9:16 豎屏爆款、火柴人動畫與口播 | [05-shorts-and-social.md](../references/05-shorts-and-social.md) |
| 6 | `avatar` | 🧑‍💼 數位人 | 11 個 | 虛擬主播、AI 數位人口播、口型同步（Lip-Sync）與形象驅動 | [06-avatars.md](../references/06-avatars.md) |
| 7 | `story` | 📖 故事與動畫 | 44 個 | 2D/3D 動畫短片、手繪卡通、AI 漫劇與多鏡頭連貫短劇 | [07-stories-and-animation.md](../references/07-stories-and-animation.md) |
| 8 | `motion` | 🎞 動效與 Logo | 45 個 | Logo 演繹、片頭標題、動態排版、Lottie/SVG 微動效與 GIF 工廠 | [08-motion-graphics.md](../references/08-motion-graphics.md) |
| 9 | `craft` | 📝 劇本與學習 | 10 個 | 編劇腳本創作、爆款影片逐影格拉片拆解、鏡頭語言逆向復刻 | [09-scripts-and-learning.md](../references/09-scripts-and-learning.md) |
| 10 | `music` | 🎵 音樂影片 | 22 個 | 程式碼驅動 MV、節拍卡點同步、歌詞動畫與手繪音樂短片 | [10-music-videos.md](../references/10-music-videos.md) |
| 11 | `reverse` | 🔍 影片逆向與反推主流程 | 全內建引擎 | 6 大拆解維度、7 子命令全流程、看圖融合準則、特殊時刻慢放 | [11-video-reverse-workflow.md](../references/11-video-reverse-workflow.md) |
| 12 | `taxonomy` | 🧠 11 類畫面與聲音/素材核查 | 全內建規範 | 11 類底層畫面、7 類 AI 加工、12 組易混對照、10 類轉場判別 | [12-visual-taxonomy-and-audio.md](../references/12-visual-taxonomy-and-audio.md) |
| 13 | `videomd` | 📋 提示詞反推與四層拆片包 | 全內建規範 | 四層 `VIDEO.md` + `report.html`、AI/程式碼反推公式、本地拼裝 | [13-videomd-prompt-and-remake.md](../references/13-videomd-prompt-and-remake.md) |
| 14 | `replication` | 🛡️ 嚴格影片復刻核心準則 | 融合 Popost | 8 步閉環、4 黃金紅線、商品實圖優先、人物同場、原生對口型 | [14-popost-strict-replication-rules.md](../references/14-popost-strict-replication-rules.md) |
| 15 | `prompts` | 🎯 嚴格復刻提示詞範本庫 | 融合 Popost | 雙語商品塊、角色/真人肌理、同場錨點、原生對白時間軸與交付範本 | [15-popost-remake-prompts-and-templates.md](../references/15-popost-remake-prompts-and-templates.md) |

---

## 快速安裝與使用

### 1. 安裝為本地 AI Agent Skill（全平台通用）

```bash
# Gemini / Antigravity / Muse / 通用 .agents 規範
git clone https://github.com/zhenbai123/GPT-code-video-skills.git ~/.agents/skills/video-code-studio

# Claude（Claude Code / Claude Desktop）
git clone https://github.com/zhenbai123/GPT-code-video-skills.git ~/.claude/skills/video-code-studio

# GPT（Codex CLI）
git clone https://github.com/zhenbai123/GPT-code-video-skills.git ~/.codex/skills/video-code-studio
```

> 豆包工作、千問（Qwen）、MiniMax、Kimi Agent 同樣支援直接載入 `SKILL.md`、16 份參考手冊與零依賴 Python 腳本。

### 2. 命令列使用與 6 語言自由切換

支援語言代碼：`zh-CN`（简体中文）、`zh-TW`（繁體中文）、`en`（English）、`es`（Español）、`ru`（Русский）、`ja`（日本語）。

```bash
# 檢索全部 662 個開源影片技能（繁體中文介面輸出）
python3 scripts/query_skills.py --stats --lang zh-TW
python3 scripts/query_skills.py -c story --safe-only -n 15 --lang zh-TW

# 全能影片逆向拆解與視覺化報告（report.html 內建 6 語言即時切換按鈕）
python3 scripts/reverse_video_probe.py decompose ref.mp4 -o out/ref --lang zh-TW
python3 scripts/reverse_video_probe.py summary out/ref --lang zh-TW
python3 scripts/reverse_video_probe.py apply-review out/ref --by agent --lang zh-TW
python3 scripts/reverse_video_probe.py moments ref.mp4 -o out/ref --start 5.0 --end 7.0 --every 0.1 --slow 0.25
python3 scripts/reverse_video_probe.py remake out/ref
python3 scripts/reverse_video_probe.py pdf out/ref
python3 scripts/reverse_video_probe.py memory set lang zh-TW
```

---

## 開源歸屬與致謝

- **662 技能清單、分類體系與 16 項實測基準**整理自 [zhuyansen/awesome-claude-video-skills](https://github.com/zhuyansen/awesome-claude-video-skills) 及 [Agent Skills Hub](https://agentskillshub.top/best/claude-video-skills/)。
- **高保真嚴格影片復刻準則與雙語提示詞組裝模式**提煉自 [PopostAI/popost](https://github.com/PopostAI/popost)（詳見 [NOTICE](../NOTICE)）。
