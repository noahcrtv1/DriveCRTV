# GPT コード動画生成スキルパック (`video-code-studio`)

<p align="center">
  <a href="../README.md">简体中文</a> ·
  <a href="./README.zh-TW.md">繁體中文</a> ·
  <a href="./README.en.md">English</a> ·
  <a href="./README.es.md">Español</a> ·
  <a href="./README.ru.md">Русский</a> ·
  <strong>日本語</strong>
</p>

> **GPT・Claude・Gemini・Muse・豆包工作（Doubao Work）・Qwen（千問）・MiniMax・Kimi 全プラットフォーム対応！**  
> **AI コーディングによる動画制作、動画リバースエンジニアリング＆プロンプト逆算、高精細な厳格リメイク、純コード 2D/3D アニメーション演出**を一体化したオールインワン Agent Skill です。**依存ライブラリ不要のローカル動画解析・HTML/PDF レポート・スローモーション分解・タイムライン再構築エンジン**、**4 階層 `VIDEO.md` 仕様**、**厳格リメイク規則**、**10 カテゴリー全 662 個のオープンソース動画スキル**、**16 件の実測ベンチマーク**、**純コード動画制作 SOP** をすべて内蔵しています。

---

## 主な機能

**段階的開示（Progressive Disclosure）** 設計により、コンテキストトークンを圧迫せず必要なマニュアルだけをオンデマンドで読み込みます：

1. **依存ゼロの内蔵「動画逆解析・可視化レポート・プロンプト逆算」エンジン（`scripts/reverse_video_probe.py`）**
   - **カット単位のフォレンジック解析**：システムの `python3` と `ffmpeg`/`ffprobe` のみで動作。メタデータ・再エンコード痕跡・AIGC 識別子の検出、正確なフレーム番号（`@frame`）付きカット検出、重複フレーム率・平坦領域・主要 Hex カラーパレット抽出、カット線入り音声波形 `audio.png`、BPM・ビート同期率推定、絵コンテ `storyboard.jpg` および各カット 3 コマ連絡票を自動生成。
   - **2 種類のプロ仕様出力**：AI エージェントが低トークンで階層読み込みできる **4 階層 `VIDEO.md` パッケージ**と、ブラウザで即閲覧できるオフライン対応の **インタラクティブ `report.html`**（ヘッダー右上で **6 言語をリアルタイム切替可能**、`pdf` コマンドで印刷用 `report.pdf` を出力）。
   - **11 分類の映像制作方式判定＆マルチモーダル融合レビュー**：実写・映画/ドラマ素材・AI 動画・デジタルアバター・3D CG・2D アニメ・ストップモーション・コード描画・画面録画・静止画ズームパン・静止画の 11 種類、7 種の AI 二次加工、10 種のトランジション、音源判定を網羅。`apply-review` で視覚レビューと機械測定を統合して全レポートを再生成します。
   - **3 種類の即戦力プロンプトを逆算**：AI 画像/動画生成用プロンプト（`cast` キャラ固定＋字幕分離）、`@frame` ＆ Hex パレット指定の**純コードアニメーション仕様**（Canvas / Remotion / HyperFrames / Manim / Three.js 向け）、商品・人物差し替え用 `intent.yaml` ＋物理整合チェック `adapt`。
   - **決定的瞬間のスロー分解＋ローカル再構成＋長期メモリ**：`moments`（マジック・伏線・ハイライトの高密度グリッド＋ `0.25x` スロー動画）、`remake`（静止画ズームパンのローカル再生成と `remake/mine.json` による元タイムライン＆音声への自動結合）、`memory`（言語・モデル設定の永続保存）。
2. **高精細な厳格動画リメイク基準＆バイリンガルプロンプト設計**
   - 8 ステップのリメイク閉ループ、4 つの黄金セグメント規約、実物商品画像優先と目視検証、人物アイデンティティ＆同一撮影（One Sitting）固定、ネイティブリップシンク（One Take Per Run）、6 項目の最終検収ゲートを収録。
3. **10 カテゴリー全 662 個のオープンソース動画スキル検索**
   - 中英解説、GitHub 直リンク、スター数、使用言語、ライセンス、`SAFE` / `CAUTION` セキュリティ評価、実測ラベルを網羅。
4. **純コード自律演出 6 ステップ SOP（有料 API 不要）**
   - 仕様確定から Canvas 2D / Remotion / Manim / Three.js 実装、必須キーフレーム目視検収、NumPy ステレオ音源合成、`ffprobe` 最終検証まで一貫対応。
5. **依存ゼロの Python 3 CLI ツール 2 本（6 言語切替対応）**
   - `scripts/query_skills.py` と `scripts/reverse_video_probe.py` は `--lang zh-CN|zh-TW|en|es|ru|ja` に完全対応。
6. **セキュリティガードレール（`SAFE` vs `CAUTION`）**
   - 640 件が `SAFE`、22 件が `CAUTION`。原則 `SAFE` を優先提案し、`CAUTION` リポジトリは事前承認なしのスクリプト実行を禁止します。

---

## 10 カテゴリー＆内蔵リファレンスマニュアル

| # | モジュール / ID | カテゴリー | 件数 / 内容 | マニュアル |
|---:|---|---|---:|---|
| 0 | `benchmark` | 🧪 実測ベンチマーク | 16 実測 + 4 作例 | [00-benchmarks-and-opus-showcase.md](../references/00-benchmarks-and-opus-showcase.md) |
| 1 | `general` | 🧱 フレームワーク＆汎用ツール | 122 件 | [01-general-frameworks.md](../references/01-general-frameworks.md) |
| 2 | `promo` | 📣 製品プロモ＆デモ | 123 件 | [02-promo-and-demos.md](../references/02-promo-and-demos.md) |
| 3 | `explainer` | 🎓 解説・教育動画 | 116 件 | [03-explainers.md](../references/03-explainers.md) |
| 4 | `editing` | ✂️ 編集・ポストプロダクション | 76 件 | [04-editing.md](../references/04-editing.md) |
| 5 | `shorts` | 📱 ショート動画・SNS | 93 件 | [05-shorts-and-social.md](../references/05-shorts-and-social.md) |
| 6 | `avatar` | 🧑‍💼 デジタルアバター | 11 件 | [06-avatars.md](../references/06-avatars.md) |
| 7 | `story` | 📖 ストーリー＆2D/3D アニメ | 44 件 | [07-stories-and-animation.md](../references/07-stories-and-animation.md) |
| 8 | `motion` | 🎞 モーショングラフィックス＆ロゴ | 45 件 | [08-motion-graphics.md](../references/08-motion-graphics.md) |
| 9 | `craft` | 📝 脚本＆映像分析 | 10 件 | [09-scripts-and-learning.md](../references/09-scripts-and-learning.md) |
| 10 | `music` | 🎵 ミュージックビデオ（MV） | 22 件 | [10-music-videos.md](../references/10-music-videos.md) |
| 11 | `reverse` | 🔍 動画逆解析ワークフロー | 内蔵エンジン | [11-video-reverse-workflow.md](../references/11-video-reverse-workflow.md) |
| 12 | `taxonomy` | 🧠 11 分類＆音声・素材監査 | 内蔵仕様 | [12-visual-taxonomy-and-audio.md](../references/12-visual-taxonomy-and-audio.md) |
| 13 | `videomd` | 📋 プロンプト逆算＆4 階層 `VIDEO.md` | 内蔵仕様 | [13-videomd-prompt-and-remake.md](../references/13-videomd-prompt-and-remake.md) |
| 14 | `replication` | 🛡️ 厳格リメイクコア規則 | Popost 統合 | [14-popost-strict-replication-rules.md](../references/14-popost-strict-replication-rules.md) |
| 15 | `prompts` | 🎯 厳格リメイク用プロンプト集 | Popost 統合 | [15-popost-remake-prompts-and-templates.md](../references/15-popost-remake-prompts-and-templates.md) |

---

## クイックインストール＆使い方

```bash
# Gemini / Antigravity / Muse / 標準 .agents ディレクトリ
git clone https://github.com/zhenbai123/GPT-code-video-skills.git ~/.agents/skills/video-code-studio

# Claude（Claude Code / Claude Desktop）
git clone https://github.com/zhenbai123/GPT-code-video-skills.git ~/.claude/skills/video-code-studio

# GPT（Codex CLI）
git clone https://github.com/zhenbai123/GPT-code-video-skills.git ~/.codex/skills/video-code-studio
```

> 豆包工作（Doubao Work）、Qwen（千問）、MiniMax、Kimi の各エージェントでも、`SKILL.md`、全 16 本のマニュアル（`00`–`15`）、依存ゼロ Python スクリプトを直接読み込んで利用できます。

### CLI コマンドと 6 言語切替（`zh-CN` / `zh-TW` / `en` / `es` / `ru` / `ja`）

```bash
# 全 662 個の動画スキルを日本語 UI で検索
python3 scripts/query_skills.py --stats --lang ja
python3 scripts/query_skills.py -c story --safe-only -n 15 --lang ja

# 動画リバース解析 -> VIDEO.md ＋ 6 言語リアルタイム切替対応 report.html
python3 scripts/reverse_video_probe.py decompose ref.mp4 -o out/ref --lang ja
python3 scripts/reverse_video_probe.py summary out/ref --lang ja
python3 scripts/reverse_video_probe.py apply-review out/ref --by agent --lang ja
python3 scripts/reverse_video_probe.py moments ref.mp4 -o out/ref --start 5.0 --end 7.0 --every 0.1 --slow 0.25
python3 scripts/reverse_video_probe.py remake out/ref
python3 scripts/reverse_video_probe.py pdf out/ref
python3 scripts/reverse_video_probe.py memory set lang ja
```

---

## クレジット＆ライセンス

- **662 スキル一覧と 16 件のベンチマーク**は [zhuyansen/awesome-claude-video-skills](https://github.com/zhuyansen/awesome-claude-video-skills) および [Agent Skills Hub](https://agentskillshub.top/best/claude-video-skills/) を基に整理しています。
- **厳格リメイク規則とプロンプト設計**は [PopostAI/popost](https://github.com/PopostAI/popost) の知見を統合しています（詳細は [NOTICE](../NOTICE) を参照）。
