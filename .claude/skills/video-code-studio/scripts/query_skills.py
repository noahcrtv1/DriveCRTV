#!/usr/bin/env python3
"""
Local CLI query & filter helper for the video-code-studio skill catalog (662 video skills).
Zero external dependencies — runs with macOS/Linux system Python 3.
Supports 6 UI languages: zh-CN, zh-TW, en, es, ru, ja.
"""

import argparse
import json
import os
import sys
from collections import Counter

CATALOG_PATH = os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
    "resources",
    "skills_catalog.json",
)
MEMORY_FILE = os.path.expanduser("~/.video-code-studio/memory.json")

SUPPORTED_UI_LANGS = ("zh-CN", "zh-TW", "en", "es", "ru", "ja")
UI_LANG_ALIASES = {
    "zh": "zh-CN", "cn": "zh-CN", "zh-cn": "zh-CN", "zh_cn": "zh-CN", "chs": "zh-CN", "zh-hans": "zh-CN",
    "tw": "zh-TW", "hk": "zh-TW", "zh-tw": "zh-TW", "zh_tw": "zh-TW", "zh-hk": "zh-TW", "cht": "zh-TW", "zh-hant": "zh-TW",
    "en": "en", "en-us": "en", "en-gb": "en", "english": "en",
    "es": "es", "es-es": "es", "es-419": "es", "sp": "es", "spanish": "es",
    "ru": "ru", "ru-ru": "ru", "russian": "ru",
    "ja": "ja", "jp": "ja", "ja-jp": "ja", "japanese": "ja",
}

CATEGORY_NAMES = {
    "zh-CN": {
        "general": "框架与通用工具包", "promo": "产品宣传与演示", "explainer": "讲解科普",
        "editing": "剪辑与后期", "shorts": "短视频与口播", "avatar": "数字人",
        "story": "故事与动画", "motion": "动效与 Logo", "craft": "剧本与学习", "music": "音乐视频",
    },
    "zh-TW": {
        "general": "框架與通用工具包", "promo": "產品宣傳與展示", "explainer": "講解科普",
        "editing": "剪輯與後期", "shorts": "短影音與口播", "avatar": "數位人",
        "story": "故事與動畫", "motion": "動效與 Logo", "craft": "劇本與學習", "music": "音樂影片",
    },
    "en": {
        "general": "Frameworks & Toolkits", "promo": "Promo & Demos", "explainer": "Explainers",
        "editing": "Editing & Post", "shorts": "Shorts & Social", "avatar": "Digital Avatars",
        "story": "Stories & Animation", "motion": "Motion & Logos", "craft": "Scripts & Craft", "music": "Music Videos",
    },
    "es": {
        "general": "Frameworks y Toolkits", "promo": "Promos y Demos", "explainer": "Explicativos",
        "editing": "Edición y Post", "shorts": "Shorts y Redes", "avatar": "Avatares Digitales",
        "story": "Historias y Animación", "motion": "Motion y Logos", "craft": "Guiones y Análisis", "music": "Videos Musicales",
    },
    "ru": {
        "general": "Фреймворки и тулкиты", "promo": "Промо и демо", "explainer": "Обучающие видео",
        "editing": "Монтаж и пост", "shorts": "Shorts и соцсети", "avatar": "Цифровые аватары",
        "story": "Истории и анимация", "motion": "Моушн и логотипы", "craft": "Сценарии и разбор", "music": "Музыкальные клипы",
    },
    "ja": {
        "general": "フレームワーク＆汎用", "promo": "製品プロモ＆デモ", "explainer": "解説・教育動画",
        "editing": "編集・ポスト処理", "shorts": "ショート動画・SNS", "avatar": "デジタルアバター",
        "story": "ストーリー＆アニメ", "motion": "モーション＆ロゴ", "craft": "脚本＆映像分析", "music": "ミュージックビデオ",
    },
}

UI_TEXT = {
    "zh-CN": {
        "source": "数据源", "snapshot": "快照", "total": "总技能数", "security": "安全分布",
        "cat_header": "10 大分类统计", "unit": "个", "top_langs": "主要编程语言 Top 8",
        "matched": "共匹配 {total} 个技能（展示前 {shown} 条，按 Star 降序）：",
        "col_repo": "仓库 / Skill", "col_cat": "分类", "col_stars": "星数",
        "col_lang": "语言", "col_sec": "安全", "col_desc": "简介",
        "bench_lbl": "实测", "dur_lbl": "耗时", "audio_lbl": "声音", "visual_lbl": "观感",
        "desc_primary": "中文",
    },
    "zh-TW": {
        "source": "資料來源", "snapshot": "快照", "total": "總技能數", "security": "安全分布",
        "cat_header": "10 大分類統計", "unit": "個", "top_langs": "主要程式語言 Top 8",
        "matched": "共符合 {total} 個技能（顯示前 {shown} 筆，按 Star 降序）：",
        "col_repo": "倉庫 / Skill", "col_cat": "分類", "col_stars": "星數",
        "col_lang": "語言", "col_sec": "安全", "col_desc": "簡介",
        "bench_lbl": "實測", "dur_lbl": "耗時", "audio_lbl": "聲音", "visual_lbl": "觀感",
        "desc_primary": "中文",
    },
    "en": {
        "source": "Source", "snapshot": "Snapshot", "total": "Total skills", "security": "Security",
        "cat_header": "10 Categories Breakdown", "unit": "repos", "top_langs": "Top 8 Programming Languages",
        "matched": "Matched {total} skills (showing top {shown}, sorted by stars):",
        "col_repo": "Repository / Skill", "col_cat": "Category", "col_stars": "Stars",
        "col_lang": "Lang", "col_sec": "Security", "col_desc": "Description",
        "bench_lbl": "Benchmark", "dur_lbl": "Duration", "audio_lbl": "Audio", "visual_lbl": "Visual",
        "desc_primary": "Desc",
    },
    "es": {
        "source": "Fuente", "snapshot": "Fecha", "total": "Total de skills", "security": "Seguridad",
        "cat_header": "Estadísticas de las 10 Categorías", "unit": "repos", "top_langs": "Top 8 Lenguajes de Programación",
        "matched": "Se encontraron {total} skills (mostrando {shown}, ordenados por estrellas):",
        "col_repo": "Repositorio / Skill", "col_cat": "Categoría", "col_stars": "Estrellas",
        "col_lang": "Lenguaje", "col_sec": "Seguridad", "col_desc": "Descripción",
        "bench_lbl": "Benchmark", "dur_lbl": "Duración", "audio_lbl": "Audio", "visual_lbl": "Visual",
        "desc_primary": "Desc",
    },
    "ru": {
        "source": "Источник", "snapshot": "Снимок", "total": "Всего навыков", "security": "Безопасность",
        "cat_header": "Статистика по 10 категориям", "unit": "репо", "top_langs": "Топ-8 языков программирования",
        "matched": "Найдено навыков: {total} (показано {shown}, по звёздам):",
        "col_repo": "Репозиторий / Skill", "col_cat": "Категория", "col_stars": "Звёзды",
        "col_lang": "Язык", "col_sec": "Статус", "col_desc": "Описание",
        "bench_lbl": "Тест", "dur_lbl": "Время", "audio_lbl": "Звук", "visual_lbl": "Визуал",
        "desc_primary": "Описание",
    },
    "ja": {
        "source": "データ元", "snapshot": "スナップショット", "total": "総スキル数", "security": "セキュリティ分布",
        "cat_header": "10 カテゴリー統計", "unit": "件", "top_langs": "主要プログラミング言語 Top 8",
        "matched": "{total} 件のスキルが一致（上位 {shown} 件を Star 降順で表示）：",
        "col_repo": "リポジトリ / Skill", "col_cat": "カテゴリー", "col_stars": "Star",
        "col_lang": "言語", "col_sec": "安全性", "col_desc": "概要",
        "bench_lbl": "実測", "dur_lbl": "所要時間", "audio_lbl": "音声", "visual_lbl": "品質",
        "desc_primary": "概要",
    },
}


def parse_ui_lang(val):
    if not val:
        return None
    return UI_LANG_ALIASES.get(str(val).strip().lower())


def get_default_ui_lang() -> str:
    if os.path.exists(MEMORY_FILE):
        try:
            mem = json.load(open(MEMORY_FILE, encoding="utf-8"))
            saved = parse_ui_lang((mem.get("prefs") or {}).get("lang"))
            if saved:
                return saved
        except Exception:
            pass
    return "zh-CN"


def fmt_stars(n: int) -> str:
    return f"{n / 1000:.1f}k" if n >= 1000 else str(n)


def load_catalog():
    with open(CATALOG_PATH, encoding="utf-8") as f:
        return json.load(f)


def pick_description(s: dict, ui_lang: str) -> str:
    if ui_lang in ("zh-CN", "zh-TW"):
        return s.get("description_zh") or s.get("description_en") or ""
    return s.get("description_en") or s.get("description_zh") or ""


def cmd_stats(cat, ui_lang: str):
    t = UI_TEXT[ui_lang]
    cat_map = CATEGORY_NAMES[ui_lang]
    print(f"{t['source']}: {cat['source_repo']} ({t['snapshot']}: {cat['snapshot_date']})")
    print(f"{t['total']}: {cat['total_skills']} | {t['security']}: {cat['security_summary']} | UI: {ui_lang}")
    print(f"\n{t['cat_header']}:")
    for c in cat["categories"]:
        cname = cat_map.get(c["id"], c["zh"])
        print(f"  {c['icon']} {c['id']:10s} | {cname:22s} | {c['count']:3d} {t['unit']} | references/{c['file']}")
    langs = Counter(s["language"] for s in cat["skills"] if s.get("language") and s["language"] != "-")
    print(f"\n{t['top_langs']}:")
    for lang, cnt in langs.most_common(8):
        print(f"  {lang:16s}: {cnt}")


def filter_skills(cat, args, code_lang_filter):
    items = cat["skills"]
    if args.category:
        wanted = {c.strip().lower() for c in args.category.split(",")}
        items = [s for s in items if s["kind"].lower() in wanted]
    if args.safe_only:
        items = [s for s in items if s["security_grade"] == "safe"]
    if args.caution_only:
        items = [s for s in items if s["security_grade"] != "safe"]
    if args.min_stars > 0:
        items = [s for s in items if s["stars"] >= args.min_stars]
    if code_lang_filter:
        lw = code_lang_filter.lower()
        items = [s for s in items if lw in (s.get("language") or "").lower()]
    if args.tested:
        items = [s for s in items if s.get("tested")]
    if args.opus:
        items = [s for s in items if s.get("opus_showcase")]
    if args.query:
        tokens = [t.lower() for t in args.query.split() if t.strip()]

        def match(s):
            hay = " ".join([
                s.get("id", ""),
                s.get("description_zh", ""),
                s.get("description_en", ""),
                s.get("kind", ""),
                s.get("language", ""),
            ]).lower()
            return all(tok in hay for tok in tokens)

        items = [s for s in items if match(s)]
    return items


def print_results(items, total_matched, args, ui_lang: str):
    if args.format == "json":
        print(json.dumps({"ui_lang": ui_lang, "matched": total_matched, "shown": len(items), "results": items}, ensure_ascii=False, indent=2))
        return

    t = UI_TEXT[ui_lang]
    print(t["matched"].format(total=total_matched, shown=len(items)) + "\n")
    if args.format == "detail":
        for idx, s in enumerate(items, 1):
            grade = "SAFE" if s["security_grade"] == "safe" else "⚠️ CAUTION"
            extra = ""
            if s.get("benchmark"):
                b = s["benchmark"]
                extra = f"\n   {t['bench_lbl']}: {t['dur_lbl']} {b['duration']} | {t['audio_lbl']}: {b['has_audio']} | {t['visual_lbl']}: {b['visual_verdict']}"
            print(f"{idx}. {s['id']} (★{fmt_stars(s['stars'])} | {s['kind']} | {s['language']} | {grade})")
            print(f"   URL: {s['url']}")
            if ui_lang in ("zh-CN", "zh-TW"):
                print(f"   {t['desc_primary']}: {s.get('description_zh') or s.get('description_en') or ''}")
                if s.get("description_en"):
                    print(f"   EN:  {s['description_en']}")
            else:
                print(f"   {t['desc_primary']}: {s.get('description_en') or s.get('description_zh') or ''}")
                if s.get("description_zh") and s.get("description_en"):
                    print(f"   ZH:  {s['description_zh']}")
            if extra:
                print(extra)
            print()
        return

    # Compact markdown table output
    print(f"| # | {t['col_repo']} | {t['col_cat']} | {t['col_stars']} | {t['col_lang']} | {t['col_sec']} | {t['col_desc']} |")
    print("|---:|---|:---:|---:|:---:|:---:|---|")
    for idx, s in enumerate(items, 1):
        grade = "SAFE" if s["security_grade"] == "safe" else "**CAUTION**"
        desc = pick_description(s, ui_lang).replace("|", "\\|")
        print(f"| {idx} | [{s['id']}]({s['url']}) | `{s['kind']}` | {fmt_stars(s['stars'])} | {s['language']} | {grade} | {desc} |")


def main():
    p = argparse.ArgumentParser(description="Query video-code-studio 662 AI video skills catalog (6 UI languages: zh-CN, zh-TW, en, es, ru, ja)")
    p.add_argument("--stats", action="store_true", help="Show 10-category summary & programming language stats")
    p.add_argument("-c", "--category", help="Filter by category (comma-separated): general,promo,explainer,editing,shorts,avatar,story,motion,craft,music")
    p.add_argument("-q", "--query", help="Keyword search (space-separated AND across repo name & bilingual descriptions)")
    p.add_argument("--min-stars", type=int, default=0, help="Minimum GitHub stars")
    p.add_argument("--lang", help="UI language (zh-CN|zh-TW|en|es|ru|ja) or legacy programming language filter (e.g. Python/TypeScript)")
    p.add_argument("--ui-lang", help="Explicit UI language: zh-CN, zh-TW, en, es, ru, ja")
    p.add_argument("--code-lang", help="Filter by programming language (e.g. TypeScript, Python, JavaScript)")
    p.add_argument("--safe-only", action="store_true", help="Show SAFE skills only")
    p.add_argument("--caution-only", action="store_true", help="Show CAUTION skills only")
    p.add_argument("--tested", action="store_true", help="Show 16 benchmarked skills only")
    p.add_argument("--opus", action="store_true", help="Show Claude Opus 5.5 showcase repos only")
    p.add_argument("-n", "--limit", type=int, default=20, help="Max results (default 20, 0 for all)")
    p.add_argument("--format", choices=["table", "detail", "json"], default="table", help="Output format")
    args = p.parse_args()

    # Smart resolution: --lang accepts either one of the 6 UI languages OR a programming language filter
    ui_lang = parse_ui_lang(args.ui_lang)
    code_lang_filter = args.code_lang
    if args.lang:
        parsed = parse_ui_lang(args.lang)
        if parsed:
            if not ui_lang:
                ui_lang = parsed
        else:
            if not code_lang_filter:
                code_lang_filter = args.lang
    if not ui_lang:
        ui_lang = get_default_ui_lang()

    cat = load_catalog()
    if args.stats:
        cmd_stats(cat, ui_lang)
        return

    matched = filter_skills(cat, args, code_lang_filter)
    shown = matched if args.limit <= 0 else matched[: args.limit]
    print_results(shown, len(matched), args, ui_lang)


if __name__ == "__main__":
    main()
