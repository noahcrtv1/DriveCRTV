# GPT Code Video Skills Pack (`video-code-studio`)

<p align="center">
  <a href="../README.md">简体中文</a> ·
  <a href="./README.zh-TW.md">繁體中文</a> ·
  <strong>English</strong> ·
  <a href="./README.es.md">Español</a> ·
  <a href="./README.ru.md">Русский</a> ·
  <a href="./README.ja.md">日本語</a>
</p>

> **Works across GPT, Claude, Gemini, Muse, Doubao Work (豆包工作), Qwen, MiniMax, and Kimi!**  
> An all-in-one **AI Coding Video Director, Video Reverse-Engineering & Prompt-Extraction Engine, Strict Video Replication Playbook, and Pure-Code Animation Skill** — bundling a **zero-dependency local video breakdown / HTML & PDF report / slow-motion reveal / timeline remake engine**, a **4-layer `VIDEO.md` specification**, **strict high-fidelity replication guardrails**, **662 curated open-source AI video skills across 10 categories**, **16 end-to-end benchmarks**, and a **pure-code 1080p60 production SOP**.  
> Fully compatible with **GPT (Codex / ChatGPT)**, **Claude (Claude Code / Claude Desktop)**, **Gemini (Antigravity / Gemini CLI)**, **Muse**, **Doubao Work (豆包工作)**, **Qwen**, **MiniMax**, **Kimi**, Cursor, and Windsurf.

---

## Core Capabilities

Built with **Progressive Disclosure** architecture so coding agents never bloat their context window while retaining full depth on demand:

1. **Built-in Zero-Dependency Video Reverse-Engineering, Visual Reports & Prompt Extraction (`scripts/reverse_video_probe.py`)**
   - **Shot-by-Shot Forensic Analysis**: Pass any local reference video (MP4 / MOV) using only system `python3` + `ffmpeg`/`ffprobe` to automatically run container/transcode/AIGC forensics, scene-cut detection with exact `@frame` numbers, per-shot duplicate-frame/flatness/dominant-Hex-palette measurement, audio waveform (`audio.png`) with cut lines, BPM & beat-sync estimation, full storyboard grid, and per-shot 3-frame strips + first/last keyframes.
   - **Dual Outputs**: Generates both a token-efficient **4-layer `VIDEO.md` reel** (`VIDEO.md` + `video/{timeline,rhythm,sound,cast,packaging,remake,shots}`) for AI agents and an **offline interactive `report.html`** (featuring an instant **6-language switcher** in the header and 1-command `report.pdf` export).
   - **11-Class Visual Taxonomy & Multimodal Review Fusion**: Covers 11 base production types (live-action, film footage, AI video, avatar, 3D CG, 2D animation, stop-motion, code render, screen capture, still motion, static hold), 7 AI post-edits, 12 look-alike confusion guides, 10 transitions, and audio source verification; `apply-review` fuses visual checks with hard evidence to rebuild all reports.
   - **Reverse-Engineers 3 Actionable Prompt Types**: Bilingual AI Image/Video prompts (with locked `cast` consistency and clean overlay isolation), frame-exact `@frame` + Hex palette **pure-code animation specs** (Canvas / Remotion / HyperFrames / Manim / Three.js), and subject-swap adaptation templates (`intent.yaml` + physical `adapt` checks).
   - **Special Moments Slow-Mo + Local Timeline Remake + Memory**: Includes `moments` (dense frame grid + `0.25x` slow-motion breakdown MP4 for magic tricks, twists, highlights, or glitches), `remake` (zero-cost local still/zoompan rebuild + splicing replacement clips from `remake/mine.json` onto the exact original timeline with audio), and `memory` (persistent preferences & correction history).
2. **High-Fidelity Strict Video Replication Guardrails & Bilingual Prompt Engineering**
   - Codifies an **8-step replication loop**, **4 Golden Segment Rules** (speech pacing & `±3%/±10%` duration gates, clean full-frame base clips, no fake masking, layered code compositing for UI/editor motion), **Real-Product-Image-First** visual verification, **Performer Identity & One-Sitting Wardrobe Locking**, **Native Lip-Sync (One Take Per Run)**, and a **6-gate final-video QA checklist**.
3. **662 Curated Open-Source Video Skills Across 10 Categories**
   - Bilingual metadata, direct GitHub URLs, live snapshot stars, language, license, `SAFE`/`CAUTION` security audit grades, and benchmark badges.
4. **Pure-Code Direct Production SOP (6-Step Deterministic Pipeline)**
   - End-to-end zero-API-cost workflow from spec lock and deterministic rendering (Canvas 2D / Remotion / Manim / Three.js) through mandatory keyframe visual QA, procedural stereo audio synthesis, and `ffprobe` final verification.
5. **Dual Zero-Dependency Python 3 CLI Tools (with 6-Language Support)**
   - `scripts/query_skills.py` & `scripts/reverse_video_probe.py` both support `--lang zh-CN|zh-TW|en|es|ru|ja`.
6. **Security Guardrails (`SAFE` vs `CAUTION`)**
   - 640 `SAFE` and 22 `CAUTION` repos audited; agents default to `SAFE` and must warn users before touching any `CAUTION` repository.

---

## 10 Skill Categories & Built-In Reference Manuals

| # | Module / ID | Category | Scope | Reference Manual |
|---:|---|---|---:|---|
| 0 | `benchmark` | 🧪 End-to-End Benchmarks | 16 tested + 4 showcases | [00-benchmarks-and-opus-showcase.md](../references/00-benchmarks-and-opus-showcase.md) |
| 1 | `general` | 🧱 Frameworks & Toolkits | 122 repos | [01-general-frameworks.md](../references/01-general-frameworks.md) |
| 2 | `promo` | 📣 Promo & Product Demos | 123 repos | [02-promo-and-demos.md](../references/02-promo-and-demos.md) |
| 3 | `explainer` | 🎓 Explainers & Education | 116 repos | [03-explainers.md](../references/03-explainers.md) |
| 4 | `editing` | ✂️ Editing & Post-Production | 76 repos | [04-editing.md](../references/04-editing.md) |
| 5 | `shorts` | 📱 Shorts, Reels & Social | 93 repos | [05-shorts-and-social.md](../references/05-shorts-and-social.md) |
| 6 | `avatar` | 🧑‍💼 Digital Avatars & Lip-Sync | 11 repos | [06-avatars.md](../references/06-avatars.md) |
| 7 | `story` | 📖 Stories & 2D/3D Animation | 44 repos | [07-stories-and-animation.md](../references/07-stories-and-animation.md) |
| 8 | `motion` | 🎞 Motion Graphics & Logos | 45 repos | [08-motion-graphics.md](../references/08-motion-graphics.md) |
| 9 | `craft` | 📝 Scripts & Craft Study | 10 repos | [09-scripts-and-learning.md](../references/09-scripts-and-learning.md) |
| 10 | `music` | 🎵 Music Videos (MV) | 22 repos | [10-music-videos.md](../references/10-music-videos.md) |
| 11 | `reverse` | 🔍 Video Reverse-Engineering Workflow | Built-in engine | [11-video-reverse-workflow.md](../references/11-video-reverse-workflow.md) |
| 12 | `taxonomy` | 🧠 11-Class Taxonomy & Audio/Material Audit | Built-in spec | [12-visual-taxonomy-and-audio.md](../references/12-visual-taxonomy-and-audio.md) |
| 13 | `videomd` | 📋 Prompt Extraction & 4-Layer `VIDEO.md` | Built-in spec | [13-videomd-prompt-and-remake.md](../references/13-videomd-prompt-and-remake.md) |
| 14 | `replication` | 🛡️ Strict Video Replication Rules | Popost-distilled | [14-popost-strict-replication-rules.md](../references/14-popost-strict-replication-rules.md) |
| 15 | `prompts` | 🎯 Strict Replication Prompt Templates | Popost-distilled | [15-popost-remake-prompts-and-templates.md](../references/15-popost-remake-prompts-and-templates.md) |

---

## Quick Installation & Usage

### 1. Install as a Local AI Agent Skill

```bash
# Gemini / Antigravity / Muse / Standard .agents path
git clone https://github.com/zhenbai123/GPT-code-video-skills.git ~/.agents/skills/video-code-studio

# Claude (Claude Code / Claude Desktop)
git clone https://github.com/zhenbai123/GPT-code-video-skills.git ~/.claude/skills/video-code-studio

# GPT (Codex CLI)
git clone https://github.com/zhenbai123/GPT-code-video-skills.git ~/.codex/skills/video-code-studio
```

> Doubao Work (豆包工作), Qwen, MiniMax, and Kimi Agents can also load `SKILL.md`, all 16 reference manuals (`00`–`15`), and the zero-dependency Python scripts directly.

### 2. CLI Commands & 6-Language Switching

Supported `--lang` values: `zh-CN`, `zh-TW`, `en`, `es`, `ru`, `ja`.

```bash
# Query all 662 open-source video skills in English
python3 scripts/query_skills.py --stats --lang en
python3 scripts/query_skills.py -c story --safe-only -n 15 --lang en
python3 scripts/query_skills.py --tested --format detail --lang en

# Reverse-engineer any video -> 4-layer VIDEO.md + interactive report.html (with live 6-language toggle)
python3 scripts/reverse_video_probe.py decompose ref.mp4 -o out/ref --lang en
python3 scripts/reverse_video_probe.py summary out/ref --lang en
python3 scripts/reverse_video_probe.py apply-review out/ref --by agent --lang en
python3 scripts/reverse_video_probe.py moments ref.mp4 -o out/ref --start 5.0 --end 7.0 --every 0.1 --slow 0.25
python3 scripts/reverse_video_probe.py remake out/ref
python3 scripts/reverse_video_probe.py pdf out/ref
python3 scripts/reverse_video_probe.py memory set lang en
```

---

## Credits & License

- **662-skill catalog, taxonomy & 16 benchmarks** curated from [zhuyansen/awesome-claude-video-skills](https://github.com/zhuyansen/awesome-claude-video-skills) and [Agent Skills Hub](https://agentskillshub.top/best/claude-video-skills/).
- **Strict video replication guardrails & bilingual prompt assembly** distilled from [PopostAI/popost](https://github.com/PopostAI/popost) (see [NOTICE](../NOTICE)).
