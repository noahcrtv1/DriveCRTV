#!/usr/bin/env python3
"""
Video Code Studio — Self-Contained Video Reverse-Engineering, Prompt-Extraction,
Visual Report & Local Remake Engine (Zero pip dependencies; Python 3 + ffmpeg/ffprobe).

Subcommands (also supports direct `reverse_video_probe.py ref.mp4 -o out/ref`):
  decompose    Full shot-by-shot breakdown: metadata, pixel/cadence forensics, audio
               waveform (audio.png) & BPM/beat-sync, storyboard, per-shot 3-frame strips,
               4-layer VIDEO.md reel, review_tasks/answers templates, and standalone report.html
  summary      Compact token-saving digest of a breakdown directory (~400 tokens)
  apply-review Fuse multimodal visual review answers with deterministic hard evidence,
               regenerating VIDEO.md, video/*.md, and report.html
  moments      Capture special moments (magic reveals, plot twists, highlights, glitches)
               as labeled dense contact sheets + slow-motion breakdown MP4 + video/moments.md
  remake       Assemble replacement clips (remake/mine.json) + rebuild still/static shots
               back onto the exact original timeline with audio & status checklist
  pdf          Export report.html to printable report.pdf via local Chrome/Chromium/Edge
  memory       Manage persistent user preferences & correction memory (~/.video-code-studio/)
"""

import argparse
import html as html_lib
import json
import math
import os
import re
import shutil
import struct
import subprocess
import sys
import wave
from collections import Counter
from datetime import datetime

try:
    import numpy as np
    HAS_NUMPY = True
except Exception:
    HAS_NUMPY = False


MEMORY_DIR = os.path.expanduser("~/.video-code-studio")
MEMORY_FILE = os.path.join(MEMORY_DIR, "memory.json")

SUPPORTED_LANGS = ("zh-CN", "zh-TW", "en", "es", "ru", "ja")
LANG_DISPLAY = {
    "zh-CN": "简体中文",
    "zh-TW": "繁體中文",
    "en": "English",
    "es": "Español",
    "ru": "Русский",
    "ja": "日本語",
}
LANG_ALIASES = {
    "zh": "zh-CN", "cn": "zh-CN", "zh-cn": "zh-CN", "zh_cn": "zh-CN", "chs": "zh-CN", "zh-hans": "zh-CN",
    "tw": "zh-TW", "hk": "zh-TW", "zh-tw": "zh-TW", "zh_tw": "zh-TW", "zh-hk": "zh-TW", "cht": "zh-TW", "zh-hant": "zh-TW",
    "en": "en", "en-us": "en", "en-gb": "en", "english": "en",
    "es": "es", "es-es": "es", "es-419": "es", "sp": "es", "spanish": "es",
    "ru": "ru", "ru-ru": "ru", "russian": "ru",
    "ja": "ja", "jp": "ja", "ja-jp": "ja", "japanese": "ja",
}

CLASS_LABELS_I18N = {
    "zh-CN": {
        "live_action": "实拍", "ai_video": "AI 生成视频", "avatar": "数字人口播", "cg_3d": "3D 渲染",
        "code_render": "代码/模板渲染", "screen_capture": "录屏/截图", "still_motion": "静态图推拉",
        "static_hold": "静帧", "anim_2d": "2D 动画", "stop_motion": "定格动画", "film_footage": "影视片段",
    },
    "zh-TW": {
        "live_action": "實拍", "ai_video": "AI 生成影片", "avatar": "數位人口播", "cg_3d": "3D 渲染",
        "code_render": "程式碼/範本渲染", "screen_capture": "錄屏/截圖", "still_motion": "靜態圖推拉",
        "static_hold": "靜影格", "anim_2d": "2D 動畫", "stop_motion": "定格動畫", "film_footage": "影視片段",
    },
    "en": {
        "live_action": "Live-Action", "ai_video": "AI Video", "avatar": "Digital Avatar", "cg_3d": "3D CG Render",
        "code_render": "Code / Motion Render", "screen_capture": "Screen Capture", "still_motion": "Still Zoom/Pan",
        "static_hold": "Static Frame", "anim_2d": "2D Animation", "stop_motion": "Stop-Motion", "film_footage": "Film / TV Footage",
    },
    "es": {
        "live_action": "Grabación Real", "ai_video": "Video IA", "avatar": "Avatar Digital", "cg_3d": "Render 3D CG",
        "code_render": "Render por Código", "screen_capture": "Captura de Pantalla", "still_motion": "Foto con Movimiento",
        "static_hold": "Fotograma Estático", "anim_2d": "Animación 2D", "stop_motion": "Stop-Motion", "film_footage": "Metraje de Cine",
    },
    "ru": {
        "live_action": "Натурная съёмка", "ai_video": "ИИ-видео", "avatar": "Цифровой аватар", "cg_3d": "3D-рендер",
        "code_render": "Кодовый рендер", "screen_capture": "Запись экрана", "still_motion": "Движение по фото",
        "static_hold": "Статичный кадр", "anim_2d": "2D-анимация", "stop_motion": "Stop-Motion", "film_footage": "Фрагмент кино",
    },
    "ja": {
        "live_action": "実写撮影", "ai_video": "AI 生成動画", "avatar": "デジタルアバター", "cg_3d": "3D CG レンダリング",
        "code_render": "コード描画", "screen_capture": "画面録画", "still_motion": "静止画ズームパン",
        "static_hold": "静止画", "anim_2d": "2D アニメ", "stop_motion": "ストップモーション", "film_footage": "映画・ドラマ素材",
    },
}

ROUTE_LABELS_I18N = {
    "zh-CN": {
        "live_action": "按布光/机位清单实拍，或 AI 图生视频近似",
        "ai_video": "反推首尾帧/多镜头生成单元调用视频模型",
        "avatar": "情绪 TTS/克隆 + 数字人口型同步驱动",
        "cg_3d": "Three.js / Blender / C4D，或 AI 首尾帧近似",
        "code_render": "纯代码重建（Canvas 2D / Remotion / HyperFrames / Manim）",
        "screen_capture": "真实软件/游戏界面重新录屏截图",
        "still_motion": "本地 ffmpeg 静图缩放平移（zoompan）无损重建",
        "static_hold": "单张静态底图定格 + 后期叠加层",
        "anim_2d": "角色设定图 + Canvas2D/Spine/AE 或 AI 首尾帧",
        "stop_motion": "固定机位约 12fps 实物逐帧拍摄（AI 仅可近似）",
        "film_footage": "版权原片授权剪辑，或按同景别布光翻拍/AI 近似",
    },
    "zh-TW": {
        "live_action": "按打光/機位清單實拍，或 AI 圖生影片近似",
        "ai_video": "反推首尾影格/多鏡頭生成單元呼叫影片模型",
        "avatar": "情緒 TTS/複製 + 數位人口型同步驅動",
        "cg_3d": "Three.js / Blender / C4D，或 AI 首尾影格近似",
        "code_render": "純程式碼重建（Canvas 2D / Remotion / HyperFrames / Manim）",
        "screen_capture": "真實軟體/遊戲介面重新錄屏截圖",
        "still_motion": "本地 ffmpeg 靜圖縮放平移（zoompan）無損重建",
        "static_hold": "單張靜態底圖定格 + 後期疊加層",
        "anim_2d": "角色設定圖 + Canvas2D/Spine/AE 或 AI 首尾影格",
        "stop_motion": "固定機位約 12fps 實物逐影格拍攝（AI 僅可近似）",
        "film_footage": "版權原片授權剪輯，或按同景別打光翻拍/AI 近似",
    },
    "en": {
        "live_action": "Reshoot using lighting/camera checklist, or approximate via AI I2V",
        "ai_video": "Reverse-engineer first/last keyframes or multi-shot unit for video model",
        "avatar": "Expressive TTS / voice clone + digital avatar lip-sync driver",
        "cg_3d": "Rebuild in Three.js / Blender / C4D, or approximate via AI keyframes",
        "code_render": "Pure-code rebuild (Canvas 2D / Remotion / HyperFrames / Manim)",
        "screen_capture": "Re-record authentic app / web / game screen capture",
        "still_motion": "Zero-cost local ffmpeg zoompan rebuild from still image",
        "static_hold": "Static base image hold + post-production overlay layer",
        "anim_2d": "Character sheet + Canvas2D / Spine / AE, or AI start/end keyframes",
        "stop_motion": "Locked-off ~12fps physical frame-by-frame capture (AI approximates only)",
        "film_footage": "Licensed source clip edit, or matching framing/lighting reshoot / AI",
    },
    "es": {
        "live_action": "Grabar con lista de luz/cámara o aproximar con video IA (I2V)",
        "ai_video": "Extraer fotogramas clave o unidad multi-plano para modelo de video IA",
        "avatar": "TTS expresivo / clonación de voz + sincronización labial de avatar",
        "cg_3d": "Reconstruir en Three.js / Blender / C4D o aproximar con IA",
        "code_render": "Reconstrucción en código puro (Canvas 2D / Remotion / HyperFrames / Manim)",
        "screen_capture": "Volver a grabar la interfaz real de la app / web / juego",
        "still_motion": "Reconstrucción local sin costo con ffmpeg zoompan",
        "static_hold": "Imagen base estática + capa de superposición en edición",
        "anim_2d": "Hoja de personaje + Canvas2D / Spine / AE o fotogramas clave IA",
        "stop_motion": "Captura física cuadro a cuadro ~12fps con cámara fija",
        "film_footage": "Edición con licencia oficial o recreación con misma iluminación",
    },
    "ru": {
        "live_action": "Переснять по карте света/камеры или приблизить через AI I2V",
        "ai_video": "Извлечь ключевые кадры / мульти-шот юнит для видеомодели ИИ",
        "avatar": "Эмоциональный TTS / клон голоса + липсинк цифрового аватара",
        "cg_3d": "Воссоздать в Three.js / Blender / C4D или приблизить через ИИ",
        "code_render": "Воссоздание чистым кодом (Canvas 2D / Remotion / HyperFrames / Manim)",
        "screen_capture": "Записать реальный интерфейс программы / сайта / игры заново",
        "still_motion": "Локальная бесплатная пересборка через ffmpeg zoompan",
        "static_hold": "Статичная подложка + слой оверлеев на монтаже",
        "anim_2d": "Лист персонажа + Canvas2D / Spine / AE или ключевые кадры ИИ",
        "stop_motion": "Покадровая физическая съёмка ~12fps со штатива",
        "film_footage": "Лицензионный исходник или пересъёмка в том же свете/кадрировании",
    },
    "ja": {
        "live_action": "照明・カメラ表に沿って実写再撮影、または AI I2V で近似",
        "ai_video": "先頭/末尾フレームまたはマルチカット単位を逆算し動画モデルで生成",
        "avatar": "感情 TTS / 音声クローン + デジタルアバターのリップシンク駆動",
        "cg_3d": "Three.js / Blender / C4D で再構築、または AI キーフレーム近似",
        "code_render": "純コード再構築（Canvas 2D / Remotion / HyperFrames / Manim）",
        "screen_capture": "実アプリ / Web / ゲーム画面を実機で再録画",
        "still_motion": "ローカル ffmpeg の zoompan で静止画から無劣化再生成",
        "static_hold": "静止ベース画像＋編集工程のオーバーレイ合成",
        "anim_2d": "キャラ設定画＋Canvas2D / Spine / AE、または AI 前後フレーム生成",
        "stop_motion": "固定カメラ約 12fps の実物コマ撮り（AI は近似のみ）",
        "film_footage": "正規許諾素材を使用、または同画角・照明でリメイク撮影",
    },
}

ASPECT_LABELS_I18N = {
    "zh-CN": {"portrait": "9:16 竖屏", "square": "1:1 方屏", "landscape": "16:9 横屏"},
    "zh-TW": {"portrait": "9:16 豎屏", "square": "1:1 方屏", "landscape": "16:9 橫屏"},
    "en": {"portrait": "9:16 Portrait", "square": "1:1 Square", "landscape": "16:9 Landscape"},
    "es": {"portrait": "9:16 Vertical", "square": "1:1 Cuadrado", "landscape": "16:9 Horizontal"},
    "ru": {"portrait": "9:16 Вертикальное", "square": "1:1 Квадрат", "landscape": "16:9 Горизонтальное"},
    "ja": {"portrait": "9:16 縦長", "square": "1:1 正方形", "landscape": "16:9 横長"},
}

UI_I18N = {
    "zh-CN": {
        "report_title": "视频逆向拆解与提示词反推报告",
        "file_lbl": "文件：", "gen_lbl": "生成时间：", "style_lbl": "风格定调：",
        "kpi_res": "分辨率 / 画幅", "kpi_fps": "帧率 / 总帧数", "kpi_dur": "时长 / 镜头数",
        "kpi_pace": "剪辑节奏", "kpi_bpm": "估算 BPM / 卡点", "kpi_vol": "音轨响度",
        "shots_unit": "镜", "cuts_unit": "刀/分", "no_audio": "无声",
        "core_summary": "核心梗概：", "sec_storyboard": "全片故事板总览（Storyboard）",
        "sec_audio": "音轨波形与切镜卡点时间轴（红线 = 镜头切点）",
        "audio_hint_lbl": "声音线索：", "silences_lbl": "静音停顿：", "motion_lbl": "0.5s 画面变化曲线：",
        "sec_shots": "逐镜拆解、视觉证据与反推提示词",
        "route_lbl": "复刻路线：", "palette_lbl": "色板：", "dup_lbl": "重复帧：", "flat_lbl": "平坦度：",
        "seen_lbl": "画面所见：", "ev_lbl": "证据线索：",
        "box_img": "首帧图提示词 (Image Prompt)", "box_vid": "动态视频提示词 (Video Prompt)",
        "box_en": "English Video Prompt", "box_code": "纯代码复刻规格 (Code Spec)",
        "status_ok": "已复核", "status_warn": "待看图复核",
        "default_summary": "请运行多模态看图复核并将结果写入 review_answers.json，随后执行 apply-review 自动更新本报告。",
        "default_style": "待看图定调",
        "vm_title_suffix": "逆向拆解与提示词反推拆片包", "vm_verdict": "一句话结论",
        "vm_mix": "制作占比（推断）", "vm_sound": "声音与节奏", "vm_map": "拆片包文件地图（逐层读取，极省 Token）",
        "vm_uncertain": "不确定点与核验提示", "sum_file": "文件", "sum_mix": "制作占比~",
        "sum_audio": "声音", "sum_has_audio": "有声", "sum_review": "复核状态", "sum_shots": "逐镜速览",
    },
    "zh-TW": {
        "report_title": "影片逆向拆解與提示詞反推報告",
        "file_lbl": "檔案：", "gen_lbl": "產生時間：", "style_lbl": "風格定調：",
        "kpi_res": "解析度 / 畫幅", "kpi_fps": "影格率 / 總影格數", "kpi_dur": "時長 / 鏡頭數",
        "kpi_pace": "剪輯節奏", "kpi_bpm": "估算 BPM / 卡點", "kpi_vol": "音軌響度",
        "shots_unit": "鏡", "cuts_unit": "刀/分", "no_audio": "無聲",
        "core_summary": "核心梗概：", "sec_storyboard": "全片故事板總覽（Storyboard）",
        "sec_audio": "音軌波形與切鏡卡點時間軸（紅線 = 鏡頭切點）",
        "audio_hint_lbl": "聲音線索：", "silences_lbl": "靜音停頓：", "motion_lbl": "0.5s 畫面變化曲線：",
        "sec_shots": "逐鏡拆解、視覺證據與反推提示詞",
        "route_lbl": "復刻路線：", "palette_lbl": "色板：", "dup_lbl": "重複影格：", "flat_lbl": "平坦度：",
        "seen_lbl": "畫面所見：", "ev_lbl": "證據線索：",
        "box_img": "首影格圖提示詞 (Image Prompt)", "box_vid": "動態影片提示詞 (Video Prompt)",
        "box_en": "English Video Prompt", "box_code": "純程式碼復刻規格 (Code Spec)",
        "status_ok": "已覆核", "status_warn": "待看圖覆核",
        "default_summary": "請執行多模態看圖覆核並將結果寫入 review_answers.json，隨後執行 apply-review 自動更新本報告。",
        "default_style": "待看圖定調",
        "vm_title_suffix": "逆向拆解與提示詞反推拆片包", "vm_verdict": "一句話結論",
        "vm_mix": "製作佔比（推斷）", "vm_sound": "聲音與節奏", "vm_map": "拆片包檔案地圖（逐層讀取，極省 Token）",
        "vm_uncertain": "不確定點與核驗提示", "sum_file": "檔案", "sum_mix": "製作佔比~",
        "sum_audio": "聲音", "sum_has_audio": "有聲", "sum_review": "覆核狀態", "sum_shots": "逐鏡速覽",
    },
    "en": {
        "report_title": "Video Reverse-Engineering & Prompt-Extraction Report",
        "file_lbl": "File: ", "gen_lbl": "Generated: ", "style_lbl": "Visual Style: ",
        "kpi_res": "Resolution / Aspect", "kpi_fps": "FPS / Total Frames", "kpi_dur": "Duration / Shots",
        "kpi_pace": "Edit Pace", "kpi_bpm": "Est. BPM / Beat Sync", "kpi_vol": "Audio Loudness",
        "shots_unit": "shots", "cuts_unit": "cuts/min", "no_audio": "Silent",
        "core_summary": "Summary: ", "sec_storyboard": "Full Storyboard Overview",
        "sec_audio": "Audio Waveform & Cut-Sync Timeline (Red = Scene Cuts)",
        "audio_hint_lbl": "Audio clue: ", "silences_lbl": "Silence pauses: ", "motion_lbl": "0.5s motion curve: ",
        "sec_shots": "Shot-by-Shot Breakdown, Evidence & Reverse Prompts",
        "route_lbl": "Remake route: ", "palette_lbl": "Palette: ", "dup_lbl": "Dup frames: ", "flat_lbl": "Flatness: ",
        "seen_lbl": "Visual observation: ", "ev_lbl": "Evidence: ",
        "box_img": "First-Frame Image Prompt", "box_vid": "Video Prompt (Local)",
        "box_en": "English Video Prompt", "box_code": "Pure-Code Remake Spec",
        "status_ok": "Verified", "status_warn": "Needs Visual Review",
        "default_summary": "Inspect storyboard.jpg & shots/shot_XXX.jpg visually, populate review_answers.json, then run apply-review to refresh this report.",
        "default_style": "Pending visual review",
        "vm_title_suffix": "Reverse-Engineering & Prompt-Extraction Reel", "vm_verdict": "One-Line Verdict",
        "vm_mix": "Production Mix (inferred)", "vm_sound": "Audio & Rhythm", "vm_map": "Progressive Reel File Map",
        "vm_uncertain": "Uncertainties & Verification Notes", "sum_file": "File", "sum_mix": "Made mix~",
        "sum_audio": "Audio", "sum_has_audio": "Audio", "sum_review": "Review", "sum_shots": "Shots",
    },
    "es": {
        "report_title": "Informe de Ingeniería Inversa de Video y Extracción de Prompts",
        "file_lbl": "Archivo: ", "gen_lbl": "Generado: ", "style_lbl": "Estilo Visual: ",
        "kpi_res": "Resolución / Formato", "kpi_fps": "FPS / Fotogramas", "kpi_dur": "Duración / Planos",
        "kpi_pace": "Ritmo de Edición", "kpi_bpm": "BPM Est. / Ritmo", "kpi_vol": "Volumen Audio",
        "shots_unit": "planos", "cuts_unit": "cortes/min", "no_audio": "Sin audio",
        "core_summary": "Resumen: ", "sec_storyboard": "Storyboard Completo",
        "sec_audio": "Forma de Onda y Cortes (Línea roja = Corte de plano)",
        "audio_hint_lbl": "Pista de audio: ", "silences_lbl": "Silencios: ", "motion_lbl": "Curva de cambio 0.5s: ",
        "sec_shots": "Desglose Plano a Plano, Evidencia y Prompts",
        "route_lbl": "Ruta de remake: ", "palette_lbl": "Paleta: ", "dup_lbl": "Duplicados: ", "flat_lbl": "Planitud: ",
        "seen_lbl": "Lo visto en pantalla: ", "ev_lbl": "Evidencia: ",
        "box_img": "Prompt de Imagen Inicial (Image Prompt)", "box_vid": "Prompt de Video (Video Prompt)",
        "box_en": "English Video Prompt", "box_code": "Especificación en Código (Code Spec)",
        "status_ok": "Verificado", "status_warn": "Pendiente de revisión visual",
        "default_summary": "Revisa storyboard.jpg y shots/shot_XXX.jpg visualmente, completa review_answers.json y ejecuta apply-review.",
        "default_style": "Pendiente de revisión",
        "vm_title_suffix": "Paquete de Ingeniería Inversa y Prompts", "vm_verdict": "Veredicto Rápido",
        "vm_mix": "Mezcla de producción (inferida)", "vm_sound": "Audio y Ritmo", "vm_map": "Mapa de Archivos (Lectura Progresiva)",
        "vm_uncertain": "Incertidumbres y Notas de Verificación", "sum_file": "Archivo", "sum_mix": "Producción~",
        "sum_audio": "Audio", "sum_has_audio": "Con audio", "sum_review": "Revisión", "sum_shots": "Planos",
    },
    "ru": {
        "report_title": "Отчёт реверс-инжиниринга видео и извлечения промптов",
        "file_lbl": "Файл: ", "gen_lbl": "Создано: ", "style_lbl": "Визуальный стиль: ",
        "kpi_res": "Разрешение / Формат", "kpi_fps": "FPS / Всего кадров", "kpi_dur": "Длительность / Планы",
        "kpi_pace": "Темп монтажа", "kpi_bpm": "BPM / Попадание в бит", "kpi_vol": "Громкость аудио",
        "shots_unit": "план.", "cuts_unit": "скл./мин", "no_audio": "Без звука",
        "core_summary": "Сюжет: ", "sec_storyboard": "Общая раскадровка (Storyboard)",
        "sec_audio": "Осциллограмма и склейки (Красные линии = склейки)",
        "audio_hint_lbl": "Аудио-признаки: ", "silences_lbl": "Паузы тишины: ", "motion_lbl": "Кривая движения (0.5с): ",
        "sec_shots": "Покадровый разбор, улики и промпты",
        "route_lbl": "Маршрут ремейка: ", "palette_lbl": "Палитра: ", "dup_lbl": "Дубликаты: ", "flat_lbl": "Плоскость: ",
        "seen_lbl": "В кадре: ", "ev_lbl": "Доказательства: ",
        "box_img": "Промпт первого кадра (Image Prompt)", "box_vid": "Видео-промпт (Video Prompt)",
        "box_en": "English Video Prompt", "box_code": "Спецификация для кода (Code Spec)",
        "status_ok": "Проверено", "status_warn": "Нужна визуальная проверка",
        "default_summary": "Просмотрите storyboard.jpg и shots/shot_XXX.jpg, заполните review_answers.json и запустите apply-review.",
        "default_style": "Ожидает визуальной проверки",
        "vm_title_suffix": "Пакет реверс-инжиниринга и промптов", "vm_verdict": "Краткий вердикт",
        "vm_mix": "Состав производства (оценка)", "vm_sound": "Звук и ритм", "vm_map": "Карта файлов пакета",
        "vm_uncertain": "Неопределённости и проверка", "sum_file": "Файл", "sum_mix": "Состав~",
        "sum_audio": "Звук", "sum_has_audio": "Есть звук", "sum_review": "Проверка", "sum_shots": "Планы",
    },
    "ja": {
        "report_title": "動画リバース解析＆プロンプト逆算レポート",
        "file_lbl": "ファイル：", "gen_lbl": "生成日時：", "style_lbl": "映像スタイル：",
        "kpi_res": "解像度 / アスペクト", "kpi_fps": "FPS / 総フレーム数", "kpi_dur": "尺 / カット数",
        "kpi_pace": "編集テンポ", "kpi_bpm": "推定 BPM / ビート同期", "kpi_vol": "音量ラウドネス",
        "shots_unit": "カット", "cuts_unit": "回/分", "no_audio": "無音",
        "core_summary": "概要：", "sec_storyboard": "全体絵コンテ（Storyboard）",
        "sec_audio": "音声波形＆カット同期タイムライン（赤線＝カット点）",
        "audio_hint_lbl": "音声の手掛かり：", "silences_lbl": "無音区間：", "motion_lbl": "0.5秒変化曲線：",
        "sec_shots": "カット別解析・視覚証拠＆逆算プロンプト",
        "route_lbl": "リメイク経路：", "palette_lbl": "配色：", "dup_lbl": "重複フレーム：", "flat_lbl": "平坦度：",
        "seen_lbl": "映像描写：", "ev_lbl": "判定根拠：",
        "box_img": "先頭静止画プロンプト (Image Prompt)", "box_vid": "動画生成プロンプト (Video Prompt)",
        "box_en": "English Video Prompt", "box_code": "純コード再構築仕様 (Code Spec)",
        "status_ok": "確認済み", "status_warn": "目視レビュー待ち",
        "default_summary": "storyboard.jpg と shots/shot_XXX.jpg を目視確認し、review_answers.json を記入後 apply-review を実行してください。",
        "default_style": "目視レビュー待ち",
        "vm_title_suffix": "逆解析＆プロンプト逆算パッケージ", "vm_verdict": "一言サマリー",
        "vm_mix": "制作方式内訳（推定）", "vm_sound": "音声とテンポ", "vm_map": "ファイルマップ（段階読込対応）",
        "vm_uncertain": "不確定点と確認メモ", "sum_file": "ファイル", "sum_mix": "制作内訳~",
        "sum_audio": "音声", "sum_has_audio": "音声あり", "sum_review": "レビュー状態", "sum_shots": "カット一覧",
    },
}

CLASS_LABELS_ZH = CLASS_LABELS_I18N["zh-CN"]
VISUAL_ONLY_CLASSES = {"anim_2d", "stop_motion", "film_footage"}


def normalize_lang(val, default: str = "zh-CN") -> str:
    if not val:
        return default
    return LANG_ALIASES.get(str(val).strip().lower(), default)


def get_default_lang() -> str:
    if os.path.exists(MEMORY_FILE):
        try:
            mem = json.load(open(MEMORY_FILE, encoding="utf-8"))
            raw = (mem.get("prefs") or {}).get("lang")
            if raw:
                return normalize_lang(raw, "zh-CN")
        except Exception:
            pass
    return "zh-CN"


def get_class_label(cls_id: str, lang: str = "zh-CN") -> str:
    return CLASS_LABELS_I18N.get(lang, CLASS_LABELS_ZH).get(cls_id, cls_id)


def get_ui(lang: str = "zh-CN") -> dict:
    return UI_I18N.get(lang, UI_I18N["zh-CN"])


def run_cmd(cmd):
    proc = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    return proc.returncode, proc.stdout, proc.stderr


def run_cmd_bytes(cmd):
    proc = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    return proc.returncode, proc.stdout, proc.stderr.decode("utf-8", errors="replace")


def parse_frac(s: str) -> float:
    if not s or s == "0/0":
        return 0.0
    if "/" in s:
        a, b = s.split("/", 1)
        bf = float(b)
        return float(a) / bf if bf else 0.0
    return float(s)


def fmt_ts(sec: float) -> str:
    m = int(sec // 60)
    s = sec - m * 60
    return f"{m}:{s:05.2f}"


# =========================================================================
# 1. MEDIA & METADATA FORENSICS
# =========================================================================

def probe_media(video_path: str) -> dict:
    code, out, err = run_cmd([
        "ffprobe", "-v", "error",
        "-show_format", "-show_streams",
        "-of", "json",
        video_path,
    ])
    if code != 0:
        raise RuntimeError(f"ffprobe failed: {err}")
    data = json.loads(out)
    fmt = data.get("format", {})
    streams = data.get("streams", [])
    v_stream = next((s for s in streams if s.get("codec_type") == "video"), {})
    a_stream = next((s for s in streams if s.get("codec_type") == "audio"), None)

    duration = float(fmt.get("duration") or v_stream.get("duration") or 0.0)
    fps = parse_frac(v_stream.get("avg_frame_rate") or v_stream.get("r_frame_rate") or "30/1")
    if fps <= 0:
        fps = 30.0

    all_tags = {}
    all_tags.update(fmt.get("tags") or {})
    all_tags.update(v_stream.get("tags") or {})
    tag_blob = json.dumps(all_tags, ensure_ascii=False)

    transcoded_hints = [
        m for m in ["Tencent CAPD MTS", "Wxmm_", "vid:v", "TikTok", "Douyin", "ByteDance"]
        if m.lower() in tag_blob.lower()
    ]
    aigc_hints = [
        f"{k}={v}" for k, v in all_tags.items()
        if "aigc" in k.lower() or "aigc" in str(v).lower() or "label=1" in str(v).lower()
    ]
    camera_hints = [
        f"{k}={v}" for k, v in all_tags.items()
        if any(tok in k.lower() or tok in str(v).lower() for tok in ["apple", "iphone", "sony", "canon", "nikon", "dji", "gopro", "xiaomi", "huawei", "com.apple.quicktime.make"])
    ]

    # Quick letterbox / black-bar detection on midpoint sample
    letterbox_ratio = 0.0
    width = int(v_stream.get("width") or 0)
    height = int(v_stream.get("height") or 0)
    if width > 0 and height > 0 and duration > 0.5:
        _, _, cd_err = run_cmd([
            "ffmpeg", "-ss", f"{min(duration * 0.4, max(0.0, duration - 0.5)):.2f}",
            "-i", video_path, "-t", "1.0",
            "-vf", "cropdetect=24:16:0", "-f", "null", "-",
        ])
        crops = re.findall(r"crop=(\d+):(\d+):(\d+):(\d+)", cd_err)
        if crops:
            cw, ch, _, _ = [int(x) for x in crops[-1]]
            active_area = (cw * ch) / max(1, width * height)
            letterbox_ratio = round(max(0.0, 1.0 - active_area), 3)

    return {
        "file": os.path.abspath(video_path),
        "filename": os.path.basename(video_path),
        "duration": round(duration, 3),
        "size_bytes": int(fmt.get("size") or 0),
        "bitrate_kbps": round(int(fmt.get("bit_rate") or 0) / 1000, 1),
        "width": width,
        "height": height,
        "aspect": "9:16 竖屏" if height > width * 1.1 else ("1:1 方屏" if abs(width - height) <= width * 0.1 else "16:9 横屏"),
        "aspect_key": "portrait" if height > width * 1.1 else ("square" if abs(width - height) <= width * 0.1 else "landscape"),
        "fps": round(fps, 3),
        "total_frames_est": int(round(duration * fps)),
        "video_codec": v_stream.get("codec_name") or "unknown",
        "pix_fmt": v_stream.get("pix_fmt") or "unknown",
        "has_audio": a_stream is not None,
        "audio_codec": a_stream.get("codec_name") if a_stream else None,
        "audio_sample_rate": int(a_stream.get("sample_rate")) if a_stream and a_stream.get("sample_rate") else None,
        "audio_channels": int(a_stream.get("channels")) if a_stream and a_stream.get("channels") else None,
        "encoder": all_tags.get("encoder") or "",
        "transcoded": len(transcoded_hints) > 0,
        "transcoded_hints": transcoded_hints,
        "aigc_hints": aigc_hints,
        "camera_hints": camera_hints,
        "letterbox_ratio": letterbox_ratio,
        "tags": all_tags,
    }


# =========================================================================
# 2. AUDIO ANALYSIS, BPM / BEAT-SYNC & WAVEFORM VISUALIZATION (audio.png)
# =========================================================================

def analyze_audio(video_path: str, out_dir: str, duration: float, cuts: list) -> dict:
    result = {
        "has_audio": False,
        "mean_volume_db": None,
        "max_volume_db": None,
        "silences": [],
        "bpm_est": None,
        "bpm_candidates": [],
        "beat_sync_ratio": None,
        "audio_png": None,
        "voice_activity_hint": "待听音确认",
    }

    _, _, err = run_cmd([
        "ffmpeg", "-v", "info", "-i", video_path,
        "-af", "volumedetect,silencedetect=noise=-35dB:d=0.45",
        "-f", "null", "-",
    ])
    m_mean = re.search(r"mean_volume:\s*([-\d.]+)\s*dB", err)
    m_max = re.search(r"max_volume:\s*([-\d.]+)\s*dB", err)
    if m_mean:
        result["has_audio"] = True
        result["mean_volume_db"] = float(m_mean.group(1))
    if m_max:
        result["max_volume_db"] = float(m_max.group(1))

    cur_start = None
    for line in err.splitlines():
        ms = re.search(r"silence_start:\s*([\d.]+)", line)
        me = re.search(r"silence_end:\s*([\d.]+)\s*\|\s*silence_duration:\s*([\d.]+)", line)
        if ms:
            cur_start = float(ms.group(1))
        elif me:
            end_t = float(me.group(1))
            dur_t = float(me.group(2))
            result["silences"].append({
                "start": round(cur_start if cur_start is not None else max(0.0, end_t - dur_t), 2),
                "end": round(end_t, 2),
                "duration": round(dur_t, 2),
            })
            cur_start = None

    if not result["has_audio"]:
        return result

    # Render clean high-contrast audio waveform timeline image (audio.png)
    audio_png = os.path.join(out_dir, "audio.png")
    c_wav, _, _ = run_cmd([
        "ffmpeg", "-y", "-v", "error", "-i", video_path,
        "-filter_complex", "aformat=channel_layouts=mono,showwavespic=s=1600x260:colors=#38bdf8|#0ea5e9:scale=sqrt",
        "-frames:v", "1", audio_png,
    ])
    if c_wav == 0 and os.path.exists(audio_png):
        # Add dark background & subtle cut markers using ffmpeg drawbox if cuts exist
        bg_png = os.path.join(out_dir, "_audio_styled.png")
        cut_filters = []
        if duration > 0 and cuts:
            for ct in cuts[:40]:
                cx = max(0, min(1598, int(round((ct / duration) * 1600))))
                cut_filters.append(f"drawbox=x={cx}:y=0:w=2:h=260:color=#f43f5e@0.75:t=fill")
        fc = "color=c=#0b1220:s=1600x260[bg];[bg][0:v]overlay=0:0"
        if cut_filters:
            fc += "," + ",".join(cut_filters)
        c2, _, _ = run_cmd([
            "ffmpeg", "-y", "-v", "error", "-i", audio_png,
            "-filter_complex", fc, "-frames:v", "1", bg_png,
        ])
        if c2 == 0 and os.path.exists(bg_png):
            shutil.move(bg_png, audio_png)
        result["audio_png"] = "audio.png"

    # Extract lightweight mono 8kHz WAV for onset BPM estimation & speech cadence hint
    tmp_wav = os.path.join(out_dir, "_tmp_audio_8k.wav")
    c3, _, _ = run_cmd([
        "ffmpeg", "-y", "-v", "error", "-i", video_path,
        "-ac", "1", "-ar", "8000", "-acodec", "pcm_s16le", tmp_wav,
    ])
    if c3 == 0 and os.path.exists(tmp_wav):
        try:
            with wave.open(tmp_wav, "rb") as wf:
                raw = wf.readframes(wf.getnframes())
            n_samp = len(raw) // 2
            if n_samp > 8000:
                if HAS_NUMPY:
                    samples = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
                    hop = 160  # 20ms -> 50 Hz envelope
                    n_frames = len(samples) // hop
                    frames = samples[: n_frames * hop].reshape(n_frames, hop)
                    rms = np.sqrt(np.mean(frames * frames, axis=1) + 1e-12)
                    onset = np.maximum(0.0, np.diff(rms, prepend=rms[0]))
                    onset = onset - np.mean(onset)
                    if np.std(onset) > 1e-5 and len(onset) > 150:
                        # Autocorrelation over BPM range 65..175 (lag in 50Hz frames)
                        env_sr = 50.0
                        best_scores = []
                        for bpm in range(65, 176):
                            lag = int(round(env_sr * 60.0 / bpm))
                            if lag < len(onset) // 2:
                                corr = float(np.dot(onset[:-lag], onset[lag:]) / (len(onset) - lag))
                                best_scores.append((corr, bpm))
                        best_scores.sort(reverse=True)
                        if best_scores and best_scores[0][0] > 0:
                            top_bpm = best_scores[0][1]
                            result["bpm_est"] = top_bpm
                            cands = [top_bpm]
                            if top_bpm * 2 <= 185:
                                cands.append(top_bpm * 2)
                            if top_bpm // 2 >= 60:
                                cands.append(top_bpm // 2)
                            result["bpm_candidates"] = sorted(set(cands))

                            # Beat-sync ratio: fraction of cuts within ±110ms of a beat grid
                            if cuts:
                                beat_period = 60.0 / top_bpm
                                best_sync = 0.0
                                for phase_idx in range(10):
                                    offset = (phase_idx / 10.0) * beat_period
                                    hits = 0
                                    for ct in cuts:
                                        rem = ((ct - offset) % beat_period)
                                        dist = min(rem, beat_period - rem)
                                        if dist <= 0.11:
                                            hits += 1
                                    best_sync = max(best_sync, hits / len(cuts))
                                result["beat_sync_ratio"] = round(best_sync, 2)

                    # Rough energy variance / silence hint for speech vs continuous music
                    active_ratio = float(np.mean(rms > 0.015))
                    if active_ratio > 0.90 and len(result["silences"]) == 0:
                        result["voice_activity_hint"] = "音轨持续饱满（疑似全程配乐/MV 或无停顿混音，需听音确认人声）"
                    elif len(result["silences"]) >= 2:
                        result["voice_activity_hint"] = f"检测到 {len(result['silences'])} 处明显静音/句间停顿（典型口播/旁白节奏）"
                    else:
                        result["voice_activity_hint"] = "中等连续音轨（疑似旁白+垫底 BGM 或连续场景声，需听音确认）"
                else:
                    # Pure-Python lightweight fallback
                    vals = struct.unpack(f"<{n_samp}h", raw)
                    hop = 400
                    rms_list = []
                    for i in range(0, n_samp - hop, hop):
                        seg = vals[i : i + hop]
                        rms_list.append(math.sqrt(sum(v * v for v in seg) / hop) / 32768.0)
                    active_ratio = sum(1 for r in rms_list if r > 0.015) / max(1, len(rms_list))
                    result["voice_activity_hint"] = (
                        "音轨持续饱满（疑似全程配乐/MV）" if active_ratio > 0.9 else "存在动态起伏（疑似旁白+配乐或同期声）"
                    )
        finally:
            if os.path.exists(tmp_wav):
                os.remove(tmp_wav)

    return result


# =========================================================================
# 3. SHOT BOUNDARY DETECTION & PER-SHOT PIXEL/CADENCE FORENSICS
# =========================================================================

def detect_cuts(video_path: str, duration: float, threshold: float = 0.30, min_shot_sec: float = 0.35):
    _, _, err = run_cmd([
        "ffmpeg", "-i", video_path,
        "-filter:v", f"select='gt(scene,{threshold})',showinfo",
        "-f", "null", "-",
    ])
    raw_times = []
    for m in re.finditer(r"pts_time:([\d.]+)", err):
        t = float(m.group(1))
        if min_shot_sec <= t <= max(0.0, duration - min_shot_sec):
            raw_times.append(t)

    cuts = []
    for t in sorted(raw_times):
        if not cuts or (t - cuts[-1]) >= min_shot_sec:
            cuts.append(round(t, 3))

    points = [0.0] + cuts + [round(duration, 3)]
    shots = []
    for idx in range(len(points) - 1):
        s, e = points[idx], points[idx + 1]
        if e - s < 0.08:
            continue
        shots.append({
            "index": len(shots) + 1,
            "start": round(s, 3),
            "end": round(e, 3),
            "duration": round(e - s, 3),
        })

    if not shots and duration > 0:
        shots.append({"index": 1, "start": 0.0, "end": round(duration, 3), "duration": round(duration, 3)})
    return cuts, shots


def compute_motion_curve(video_path: str, duration: float) -> str:
    """Compute a compact 0-9 visual change digit every 0.5s across the video."""
    if duration <= 0:
        return ""
    w, h = 64, 36
    code, raw, _ = run_cmd_bytes([
        "ffmpeg", "-v", "error", "-i", video_path,
        "-vf", f"fps=2,scale={w}:{h}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-",
    ])
    frame_size = w * h * 3
    if code != 0 or len(raw) < frame_size * 2:
        return ""
    n = len(raw) // frame_size
    digits = []
    if HAS_NUMPY:
        arr = np.frombuffer(raw[: n * frame_size], dtype=np.uint8).reshape(n, frame_size).astype(np.float32)
        diffs = np.mean(np.abs(np.diff(arr, axis=0)), axis=1)
        for d in diffs:
            digits.append(str(min(9, int(round(d / 7.5)))))
    else:
        for i in range(1, n):
            f0 = raw[(i - 1) * frame_size : i * frame_size]
            f1 = raw[i * frame_size : (i + 1) * frame_size]
            diff = sum(abs(a - b) for a, b in zip(f0[::6], f1[::6])) / (frame_size / 6)
            digits.append(str(min(9, int(round(diff / 7.5)))))
    return "".join(digits)


def analyze_shot_forensics(video_path: str, shot: dict, meta: dict) -> dict:
    """
    Deterministic per-shot visual & cadence forensic measurement:
    - Duplicate frame ratio (static_hold / 24->30 cadence clue)
    - Quantized color richness & flat-block ratio (code_render / UI clue)
    - Dominant Hex color palette (directly useful for pure-code remake!)
    - Initial conservative heuristic label (never replaces visual review for AI vs Live!)
    """
    s = shot["start"]
    dur = min(shot["duration"], 2.5)  # inspect up to 2.5s sample window per shot
    w, h = 128, 72
    frame_size = w * h * 3
    sample_fps = min(30.0, max(12.0, meta["fps"]))

    code, raw, _ = run_cmd_bytes([
        "ffmpeg", "-v", "error",
        "-ss", f"{s:.3f}", "-t", f"{max(0.2, dur):.3f}",
        "-i", video_path,
        "-vf", f"fps={sample_fps:.2f},scale={w}:{h}",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-",
    ])

    metrics = {
        "frames_sampled": 0,
        "dup_frame_ratio": 0.0,
        "mean_frame_diff": 0.0,
        "quantized_colors": 0,
        "flat_block_ratio": 0.0,
        "dark_ratio": 0.0,
        "light_ui_ratio": 0.0,
        "dominant_hex": [],
    }

    if code == 0 and len(raw) >= frame_size:
        n = len(raw) // frame_size
        metrics["frames_sampled"] = n
        if HAS_NUMPY:
            frames = np.frombuffer(raw[: n * frame_size], dtype=np.uint8).reshape(n, h, w, 3)
            if n >= 2:
                diffs = np.mean(np.abs(frames[1:].astype(np.float32) - frames[:-1].astype(np.float32)), axis=(1, 2, 3))
                metrics["mean_frame_diff"] = round(float(np.mean(diffs)), 2)
                metrics["dup_frame_ratio"] = round(float(np.mean(diffs < 0.85)), 3)

            mid = frames[n // 2]
            # 4-bit per channel quantization (0..15) for palette compactness
            q = (mid >> 4).astype(np.int32)
            packed = (q[:, :, 0] << 8) | (q[:, :, 1] << 4) | q[:, :, 2]
            uniq, counts = np.unique(packed, return_counts=True)
            metrics["quantized_colors"] = int(len(uniq))

            # Top 5 dominant Hex colors
            top_idx = np.argsort(-counts)[:5]
            dom_hex = []
            for idx in top_idx:
                val = int(uniq[idx])
                r = ((val >> 8) & 0xF) * 17
                g = ((val >> 4) & 0xF) * 17
                b = (val & 0xF) * 17
                dom_hex.append(f"#{r:02x}{g:02x}{b:02x}")
            metrics["dominant_hex"] = dom_hex

            # Spatial flatness (gradient magnitude < 4)
            gx = np.mean(np.abs(mid[:, 1:, :].astype(np.float32) - mid[:, :-1, :].astype(np.float32)), axis=2)
            gy = np.mean(np.abs(mid[1:, :, :].astype(np.float32) - mid[:-1, :, :].astype(np.float32)), axis=2)
            metrics["flat_block_ratio"] = round(float(0.5 * (np.mean(gx < 3.5) + np.mean(gy < 3.5))), 3)

            lum = 0.299 * mid[:, :, 0] + 0.587 * mid[:, :, 1] + 0.114 * mid[:, :, 2]
            metrics["dark_ratio"] = round(float(np.mean(lum < 32)), 3)
            metrics["light_ui_ratio"] = round(float(np.mean(lum > 225)), 3)
        else:
            # Pure-Python fallback on midpoint frame
            mid_off = (n // 2) * frame_size
            mid_bytes = raw[mid_off : mid_off + frame_size]
            color_counts = Counter()
            dark_cnt = 0
            light_cnt = 0
            total_px = w * h
            for i in range(0, frame_size, 3):
                r, g, b = mid_bytes[i], mid_bytes[i + 1], mid_bytes[i + 2]
                color_counts[((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4)] += 1
                lum = 0.299 * r + 0.587 * g + 0.114 * b
                if lum < 32:
                    dark_cnt += 1
                elif lum > 225:
                    light_cnt += 1
            metrics["quantized_colors"] = len(color_counts)
            metrics["dark_ratio"] = round(dark_cnt / total_px, 3)
            metrics["light_ui_ratio"] = round(light_cnt / total_px, 3)
            metrics["dominant_hex"] = [
                f"#{((k >> 8) & 0xF)*17:02x}{((k >> 4) & 0xF)*17:02x}{(k & 0xF)*17:02x}"
                for k, _ in color_counts.most_common(5)
            ]

    # Conservative deterministic heuristic (strictly flags visual review!)
    ev = []
    guess = "live_action"
    runner_up = "ai_video"
    conf = 0.40
    needs_review = True
    review_reason = "实拍 / AI / 2D / 影视片段必须经多模态看图复核确认"

    dup = metrics["dup_frame_ratio"]
    qcol = metrics["quantized_colors"]
    flat = metrics["flat_block_ratio"]

    if dup >= 0.85 and metrics["frames_sampled"] >= 5:
        if qcol < 75 and flat > 0.65:
            guess, runner_up, conf = "code_render", "static_hold", 0.72
            ev.append(f"静帧重复率 {dup:.0%} 且平坦少色(用色 {qcol}，平坦度 {flat:.0%}) → 倾向代码渲染卡片")
        else:
            guess, runner_up, conf = "static_hold", "still_motion", 0.78
            ev.append(f"相邻帧重复率 {dup:.0%}（>=85%）→ 静帧")
            review_reason = "需看图确认静帧底图是真实照片、AI 图还是渲染卡片"
    elif metrics["light_ui_ratio"] > 0.45 and flat > 0.60 and qcol < 140:
        guess, runner_up, conf = "screen_capture", "code_render", 0.65
        ev.append(f"浅色界面占比 {metrics['light_ui_ratio']:.0%}、高平坦度 {flat:.0%} → 倾向录屏/界面截图")
        review_reason = "需看图确认是否为真实软件界面或代码模板演示"
    elif flat > 0.68 and qcol < 85:
        guess, runner_up, conf = "code_render", "anim_2d", 0.68
        ev.append(f"低用色({qcol}) + 高平坦区块({flat:.0%}) → 倾向代码/矢量/2D 动画渲染")
        review_reason = "需看图区分代码动效、2D 动画还是平涂 3D 渲染"
    elif meta["fps"] >= 28.5 and meta["fps"] <= 31.5 and 0.14 <= dup <= 0.28 and metrics["frames_sampled"] >= 10:
        guess, runner_up, conf = "ai_video", "film_footage", 0.58
        ev.append(f"30fps 时间线下检出约 {dup:.0%} 重复帧（典型 24→30 源痕迹：AI / 3D / 影视素材）")
        if meta["aigc_hints"]:
            conf = 0.72
            ev.append("容器存在 AIGC 元数据标识")
        review_reason = "存在 24→30 帧率线索，需看图区分 AI 视频、3D 渲染或影视片段"
    else:
        if meta["aigc_hints"]:
            guess, runner_up, conf = "ai_video", "live_action", 0.56
            ev.append("容器含 AIGC 元数据声明（逐镜仍须看图核验）")
        elif meta["camera_hints"] and meta["fps"] >= 48:
            guess, runner_up, conf = "live_action", "code_render", 0.64
            ev.append(f"原生高帧率 {meta['fps']}fps + 拍摄设备元数据")
        elif meta["letterbox_ratio"] > 0.18:
            guess, runner_up, conf = "film_footage", "ai_video", 0.48
            ev.append(f"检测到约 {meta['letterbox_ratio']:.0%} 上下/左右黑边（影视解说/电影宽画幅线索）")
        else:
            guess, runner_up, conf = "live_action", "ai_video", 0.42
            ev.append("像素统计不足以区分实拍与 AI 生成，已标记待看图确认")

    if meta["transcoded"]:
        ev.append("存在平台二次转码标记，噪声类证据已自动降权")

    return {
        "metrics": metrics,
        "inferred": {
            "label": guess,
            "label_zh": CLASS_LABELS_ZH.get(guess, guess),
            "confidence": round(conf, 2),
            "runner_up": runner_up,
            "runner_up_zh": CLASS_LABELS_ZH.get(runner_up, runner_up),
            "decided_by": "deterministic_probe",
            "needs_visual_review": needs_review,
            "review_reason": review_reason,
            "evidence": ev,
        },
    }


# =========================================================================
# 4. KEYFRAME EXTRACTION, STORYBOARD & SPECIAL MOMENTS
# =========================================================================

def extract_shot_visuals(video_path: str, shot: dict, shots_dir: str):
    """Extract first frame, last frame, and a 3-frame (first/mid/last) contact strip."""
    s = shot["start"]
    e = shot["end"]
    dur = max(0.05, e - s)
    t1 = min(e, s + min(0.10, dur * 0.12))
    t2 = s + dur * 0.50
    t3 = max(s, e - min(0.10, dur * 0.12))

    idx_s = f"{shot['index']:03d}"
    first_jpg = os.path.join(shots_dir, f"shot_{idx_s}_first.jpg")
    mid_jpg = os.path.join(shots_dir, f"_tmp_{idx_s}_mid.jpg")
    last_jpg = os.path.join(shots_dir, f"shot_{idx_s}_last.jpg")
    strip_jpg = os.path.join(shots_dir, f"shot_{idx_s}.jpg")

    for ts, out_p, scale_w in [(t1, first_jpg, 720), (t2, mid_jpg, 480), (t3, last_jpg, 720)]:
        run_cmd([
            "ffmpeg", "-y", "-v", "error",
            "-ss", f"{ts:.3f}", "-i", video_path,
            "-frames:v", "1", "-vf", f"scale={scale_w}:-2", "-q:v", "3", out_p,
        ])

    # Build 3-frame contact strip (scaled uniformly to 480w)
    if all(os.path.exists(p) for p in [first_jpg, mid_jpg, last_jpg]):
        run_cmd([
            "ffmpeg", "-y", "-v", "error",
            "-i", first_jpg, "-i", mid_jpg, "-i", last_jpg,
            "-filter_complex", "[0:v]scale=480:-2[a];[1:v]scale=480:-2[b];[2:v]scale=480:-2[c];[a][b][c]hstack=inputs=3",
            "-q:v", "3", strip_jpg,
        ])
    elif os.path.exists(first_jpg):
        shutil.copy2(first_jpg, strip_jpg)

    if os.path.exists(mid_jpg):
        os.remove(mid_jpg)

    return {
        "strip": f"shots/shot_{idx_s}.jpg",
        "first": f"shots/shot_{idx_s}_first.jpg",
        "last": f"shots/shot_{idx_s}_last.jpg",
    }


def render_storyboard(video_path: str, duration: float, out_jpg: str, max_frames: int = 20):
    n = min(max_frames, max(6, int(math.ceil(duration / 1.5))))
    cols = 4
    rows = int(math.ceil(n / cols))
    fps_sample = max(0.1, n / max(0.5, duration))
    run_cmd([
        "ffmpeg", "-y", "-v", "error",
        "-i", video_path,
        "-vf", f"fps={fps_sample:.4f},scale=420:-2,tile={cols}x{rows}",
        "-frames:v", "1", "-q:v", "3", out_jpg,
    ])


def render_moment_assets(video_path: str, out_dir: str, start_s: float, end_s: float, every_s: float = 0.1, slow_factor: float = 0.25):
    """Export dense labeled frame grid + slow-motion reveal MP4 for magic/highlight/glitch inspection."""
    moments_dir = os.path.join(out_dir, "moments")
    os.makedirs(moments_dir, exist_ok=True)
    dur = max(0.15, end_s - start_s)
    count = max(2, min(25, int(math.ceil(dur / max(0.03, every_s)))))
    cols = min(5, count)
    rows = int(math.ceil(count / cols))
    fps_val = count / dur

    tag = f"{start_s:.1f}s_{end_s:.1f}s".replace(".", "p")
    grid_jpg = os.path.join(moments_dir, f"moment_{tag}_grid.jpg")
    slow_mp4 = os.path.join(moments_dir, f"moment_{tag}_slow.mp4")

    run_cmd([
        "ffmpeg", "-y", "-v", "error",
        "-ss", f"{start_s:.3f}", "-t", f"{dur:.3f}", "-i", video_path,
        "-vf", f"fps={fps_val:.4f},scale=384:-2,tile={cols}x{rows}",
        "-frames:v", "1", "-q:v", "2", grid_jpg,
    ])

    pts_mult = 1.0 / max(0.1, min(1.0, slow_factor))
    run_cmd([
        "ffmpeg", "-y", "-v", "error",
        "-ss", f"{start_s:.3f}", "-t", f"{dur:.3f}", "-i", video_path,
        "-filter:v", f"setpts={pts_mult:.2f}*PTS",
        "-an", "-c:v", "libx264", "-preset", "veryfast", "-pix_fmt", "yuv420p", "-crf", "18",
        "-movflags", "+faststart", slow_mp4,
    ])

    # Write / append video/moments.md
    v_dir = os.path.join(out_dir, "video")
    os.makedirs(v_dir, exist_ok=True)
    m_md = os.path.join(v_dir, "moments.md")
    header = "# 特殊时刻逐帧揭秘（魔术 / 反转 / 高潮 / 穿帮）\n\n"
    existing = open(m_md, encoding="utf-8").read() if os.path.exists(m_md) else header
    entry = (
        f"## 片段 `{fmt_ts(start_s)}–{fmt_ts(end_s)}`（步长 `{every_s}s` / 慢放 `{slow_factor}x`）\n\n"
        f"- **逐帧图解网格**：`moments/{os.path.basename(grid_jpg)}`\n"
        f"- **慢放揭秘短片**：`moments/{os.path.basename(slow_mp4)}`\n"
        f"- **四帧定位（待看图填写）**：\n"
        f"  1. `初始状态`：`<时间点 + 画面客观状态>`\n"
        f"  2. `手法 / 触发瞬间`：`<时间点 + 关键微动作>`\n"
        f"  3. `变化瞬间`：`<时间点 + 变化早于亮出/惊呼的位置>`\n"
        f"  4. `结果 / 反应`：`<时间点 + 揭示与情绪反应>`\n"
        f"- **3–6 步讲解与为什么第一眼没发现**：`<待多模态看图补写>`\n\n"
    )
    with open(m_md, "w", encoding="utf-8") as f:
        f.write(existing + entry)
    return grid_jpg, slow_mp4, m_md


# =========================================================================
# 5. FOUR-LAYER VIDEO.md REEL + STANDALONE INTERACTIVE REPORT.HTML
# =========================================================================

def compute_made_mix(shots: list, total_dur: float) -> dict:
    acc = Counter()
    denom = max(0.01, sum(sh["duration"] for sh in shots) or total_dur)
    for sh in shots:
        lbl = sh["inferred"]["label"]
        acc[lbl] += sh["duration"]
    return {k: round(v / denom * 100.0, 1) for k, v in acc.most_common()}


def write_review_templates(out_dir: str, breakdown: dict):
    tasks = {
        "instructions": (
            "请多模态 Agent 依次查看 storyboard.jpg 与每个镜头的 shots/shot_XXX.jpg，"
            "将真实视觉判断填入 review_answers.json，然后运行 "
            "`python3 scripts/reverse_video_probe.py apply-review <输出目录> --by agent` 融合写回报告。"
            "未看图的镜头请保持 label_probs 为空 {}。"
        ),
        "storyboard": "storyboard.jpg",
        "audio_png": breakdown["audio"].get("audio_png"),
        "shots": [],
    }
    answers = {
        "story": {
            "summary": "",
            "hook": "",
            "highlights": [],
        },
        "cast": {
            "visual_style": "",
            "characters": [],
            "settings": [],
            "props_and_real_materials": [],
        },
        "audio_review": {
            "voice_source": "",
            "bgm_source": "",
            "sfx_events": [],
        },
        "shots": {},
    }

    for sh in breakdown["shots"]:
        sid = str(sh["index"])
        inf = sh["inferred"]
        priority = "high" if inf["needs_visual_review"] or inf["confidence"] < 0.65 else "normal"
        tasks["shots"].append({
            "shot": sh["index"],
            "time": f"{fmt_ts(sh['start'])}–{fmt_ts(sh['end'])}",
            "frames": f"@{sh['start_frame']}–@{sh['end_frame']}",
            "priority": priority,
            "image": sh["files"]["strip"],
            "probe_guess": inf["label"],
            "probe_confidence": inf["confidence"],
            "probe_evidence": inf["evidence"],
            "reason": inf["review_reason"],
        })
        answers["shots"][sid] = {
            "label_probs": {},
            "ai_edits": [],
            "evidence": "",
            "description": "",
            "camera": "",
            "narrative": {"role": "", "point": ""},
            "performance": {"emotion": "", "action": "", "tone": ""},
            "overlay_text": "",
            "embedded_assets": [],
            "image_prompt": "",
            "video_prompt": "",
            "video_prompt_en": "",
            "code_spec": "",
        }

    with open(os.path.join(out_dir, "review_tasks.json"), "w", encoding="utf-8") as f:
        json.dump(tasks, f, ensure_ascii=False, indent=2)

    ans_path = os.path.join(out_dir, "review_answers.json")
    if not os.path.exists(ans_path):
        with open(ans_path, "w", encoding="utf-8") as f:
            json.dump(answers, f, ensure_ascii=False, indent=2)


def write_videomd_package(out_dir: str, breakdown: dict, lang: str = "zh-CN"):
    """Write the 4-layer progressive-disclosure VIDEO.md + video/*.md reel package."""
    lang = normalize_lang(lang, "zh-CN")
    ui = get_ui(lang)
    meta = breakdown["metadata"]
    audio = breakdown["audio"]
    shots = breakdown["shots"]
    story = breakdown.get("story") or {}
    cast = breakdown.get("cast") or {}
    made_mix = breakdown["made_mix"]
    readers = breakdown.get("readers", ["deterministic_probe"])
    fps = meta["fps"]
    aspect_key = meta.get("aspect_key") or ("portrait" if meta["height"] > meta["width"] * 1.1 else ("square" if abs(meta["width"] - meta["height"]) <= meta["width"] * 0.1 else "landscape"))
    aspect_lbl = ASPECT_LABELS_I18N.get(lang, ASPECT_LABELS_I18N["zh-CN"]).get(aspect_key, meta["aspect"])

    v_dir = os.path.join(out_dir, "video")
    v_shots_dir = os.path.join(v_dir, "shots")
    os.makedirs(v_shots_dir, exist_ok=True)

    mix_str = " / ".join(f"{get_class_label(k, lang)} {v:.0f}%" for k, v in made_mix.items())
    pending_cnt = sum(1 for sh in shots if sh["inferred"].get("needs_visual_review"))
    reviewed_ok = pending_cnt == 0

    # --- Layer 1: Root VIDEO.md (Card + Verdict + Narrative + File Map) ---
    root_lines = [
        "---",
        f"source_file: {meta['filename']}",
        f"lang: {lang}",
        f"duration_sec: {meta['duration']}",
        f"resolution: {meta['width']}x{meta['height']}",
        f"aspect: {aspect_lbl}",
        f"fps: {meta['fps']}",
        f"shots_count: {len(shots)}",
        f"cuts_per_min: {breakdown['rhythm']['cuts_per_min']}",
        f"has_audio: {str(audio['has_audio']).lower()}",
        f"bpm_est: {audio.get('bpm_est')}",
        f"transcoded: {str(meta['transcoded']).lower()}",
        f"readers: [{', '.join(readers)}]",
        f"review_status: {'verified' if reviewed_ok else 'pending_visual_review'}",
        f"made_mix: {json.dumps(made_mix, ensure_ascii=False)}",
        "---",
        "",
        f"# VIDEO.md — `{meta['filename']}` {ui['vm_title_suffix']}",
        "",
        f"## {ui['vm_verdict']}",
        "",
        f"- **{ui['vm_mix']}**：{mix_str}（`{len(shots)}` {ui['shots_unit']}，`{meta['duration']}s`，`{meta['width']}×{meta['height']} @ {meta['fps']}fps`；"
        + (f"{ui['status_warn']} `{pending_cnt}`" if pending_cnt else ui["status_ok"])
        + "）。",
        f"- **{ui['vm_sound']}**："
        + (
            f"{ui['sum_has_audio']} (`{audio['mean_volume_db']} dB`, max `{audio['max_volume_db']} dB`)"
            + (f", BPM `{audio['bpm_est']}` (`{int((audio['beat_sync_ratio'] or 0)*100)}%`)" if audio.get("bpm_est") else "")
            if audio["has_audio"] else ui["no_audio"]
        )
        + f", `{breakdown['rhythm']['cuts_per_min']}` {ui['cuts_unit']}.",
    ]

    if story.get("summary"):
        root_lines.append(f"- **{ui['core_summary']}**{story['summary']}")
    if story.get("hook"):
        root_lines.append(f"- **Hook**: {story['hook']}")

    root_lines.extend([
        "",
        f"## {ui['vm_map']}",
        "",
        "| Path | Tokens | Content |",
        "|---|---:|---|",
        "| `report.html` | Browser | Standalone interactive visual report (built-in live 6-language toggle) |",
        "| `storyboard.jpg` | Vision | Full-video storyboard grid — inspect first |",
        "| `video/timeline.md` | ~1.5k | One-line-per-shot timeline (`~` = inferred, plain = observed) |",
        "| `video/rhythm.md` | ~0.8k | Exact `@frame` cut points, 0.5s motion curve, BPM & beat-sync |",
        "| `video/cast.md` | ~0.6k | Locked visual style, characters, settings & real materials |",
        "| `video/sound.md` | ~0.8k | Audio loudness, `audio.png` waveform, voice/BGM/SFX verification |",
        "| `video/packaging.md` | ~0.6k | Subtitles, stickers, PiP & persistent overlays (isolated from base) |",
        "| `video/remake.md` | ~1.5k | Per-shot reverse prompts, pure-code specs & `remake/mine.json` guide |",
        "| `video/shots/001.md..` | On-demand | Per-shot deep dossier (3-frame strip, evidence, prompts & code spec) |",
        "| `review_tasks.json` | ~1k | Multimodal visual review queue & `review_answers.json` template |",
        "",
        f"## {ui['vm_uncertain']}",
        "",
    ])
    if pending_cnt > 0:
        root_lines.append(f"- 当前有 **{pending_cnt}/{len(shots)}** 个镜头尚未经过多模态看图复核（实拍 / AI / 2D / 定格 / 影视片段必须看图判定）。请查看 `storyboard.jpg` 与 `shots/shot_XXX.jpg`，填写 `review_answers.json` 后运行 `apply-review`。")
    else:
        root_lines.append("- 所有镜头均已完成看图复核融合；若存在置信度 `<70%` 的低置信镜头，已在对应单镜档案中注明反方证据。")
    if meta["transcoded"]:
        root_lines.append(f"- 容器检出平台转码痕迹（`{', '.join(meta['transcoded_hints'])}`），像素噪声证据已自动失效，以帧率规律与看图细节为准。")

    with open(os.path.join(out_dir, "VIDEO.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(root_lines) + "\n")

    # --- Layer 2: video/timeline.md ---
    tl = [
        "# 全片时间线（一行一镜）",
        "",
        "> 键名带 `~`（如 `made~`）表示综合推断及置信度；不带 `~` 表示客观测量或看图可见事实。",
        "",
        "| # | 起止时间 (`@帧号`) | 时长 | `story` | `seen`（画面与运镜） | `overlay` | `made~` | 复刻路线 | `flag` |",
        "|---:|---|---:|---|---|---|---|---|---|",
    ]
    for sh in shots:
        inf = sh["inferred"]
        rev = sh.get("review") or {}
        nar = rev.get("narrative") or {}
        story_cell = f"{nar.get('role','')}: {nar.get('point','')}".strip(": ") or "-"
        seen_cell = (rev.get("description") or "<待看图>").replace("|", "\\|")
        if rev.get("camera"):
            seen_cell += f"（运镜：{rev['camera']}）"
        ov_cell = (rev.get("overlay_text") or "-").replace("|", "\\|")
        made_cell = f"`{inf['label']}` {int(inf['confidence']*100)}%"
        route = _recommend_route(inf["label"], lang)
        flag = f"⚠️ {ui['status_warn']}" if inf.get("needs_visual_review") else "OK"
        tl.append(
            f"| {sh['index']} | {fmt_ts(sh['start'])}–{fmt_ts(sh['end'])} (`@{sh['start_frame']}–@{sh['end_frame']}`) | {sh['duration']:.2f}s | {story_cell} | {seen_cell} | {ov_cell} | {made_cell} | {route} | {flag} |"
        )
    with open(os.path.join(v_dir, "timeline.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(tl) + "\n")

    # --- video/rhythm.md ---
    rhy = breakdown["rhythm"]
    r_lines = [
        "# 节奏、精确帧号切点与画面变化曲线",
        "",
        f"- **原片帧率**：`{fps} fps`（纯代码复刻请严格使用同帧率与下方 `@帧号`，勿按四舍五入秒数排帧）",
        f"- **总镜头数**：`{len(shots)}` ｜ **剪辑密度**：`{rhy['cuts_per_min']}` 刀/分钟 ｜ **平均镜长**：`{rhy['avg_shot_sec']}s`（最短 `{rhy['min_shot_sec']}s` / 最长 `{rhy['max_shot_sec']}s`）",
        f"- **估算 BPM**：`{audio.get('bpm_est') or '无明显打击节拍'}` ｜ **切镜卡点率**：`{str(int(audio['beat_sync_ratio']*100))+'%' if audio.get('beat_sync_ratio') is not None else 'N/A'}`",
        f"- **每 0.5 秒画面变化曲线（0=静止，9=剧烈运动/切镜）**：`{rhy['motion_curve'] or 'N/A'}`",
        "",
        "| 镜头 | 起始 (`@帧`) | 结束 (`@帧`) | 时长 | 主导色板 Hex | 重复帧率 | 平坦度 |",
        "|---:|---|---|---:|---|---:|---:|",
    ]
    for sh in shots:
        m = sh["metrics"]
        hexes = " ".join(f"`{c}`" for c in m.get("dominant_hex", [])[:4]) or "-"
        r_lines.append(
            f"| #{sh['index']:02d} | {fmt_ts(sh['start'])} (`@{sh['start_frame']}`) | {fmt_ts(sh['end'])} (`@{sh['end_frame']}`) | {sh['duration']:.2f}s | {hexes} | {m['dup_frame_ratio']:.0%} | {m['flat_block_ratio']:.0%} |"
        )
    with open(os.path.join(v_dir, "rhythm.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(r_lines) + "\n")

    # --- video/sound.md ---
    ar = breakdown.get("audio_review") or {}
    s_lines = [
        "# 声音全轨拆解与来源核查",
        "",
        f"- **音轨规格**：`{'有声 (' + str(meta['audio_codec']) + ', ' + str(meta['audio_sample_rate']) + 'Hz, ' + str(meta['audio_channels']) + 'ch)' if audio['has_audio'] else '无声'}`",
        f"- **响度统计**：平均 `{audio['mean_volume_db']} dB` / 峰值 `{audio['max_volume_db']} dB`",
        f"- **BPM 与候选倍速**：`{audio.get('bpm_est') or '未检出明显节拍'}`（候选：`{audio.get('bpm_candidates') or []}`）",
        f"- **切镜卡点率**：`{str(int(audio['beat_sync_ratio']*100))+'%' if audio.get('beat_sync_ratio') is not None else 'N/A'}`",
        f"- **活跃度线索**：{audio.get('voice_activity_hint')}",
        f"- **可视化波形**：`{audio.get('audio_png') or '无'}`（红线标记为检测到的镜头切点）",
        "",
        "## 听音与来源复核结论",
        f"- **人声来源**：{ar.get('voice_source') or '<待听音确认：真人实录 / TTS / AI 视频原生出声>'}",
        f"- **BGM 来源**：{ar.get('bgm_source') or '<待确认：普通配乐倾向曲库但 AI 工作流常混用 Suno；MV 全程演唱倾向 AI 定制歌>'}",
        f"- **静音/呼吸停顿段（共 {len(audio['silences'])} 处）**：" + (
            ", ".join(f"`{x['start']}s–{x['end']}s`({x['duration']}s)" for x in audio["silences"][:15]) if audio["silences"] else "无明显静音段"
        ),
    ]
    with open(os.path.join(v_dir, "sound.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(s_lines) + "\n")

    # --- video/cast.md ---
    c_lines = [
        "# 全片视觉资产锁定（角色 / 场景 / 道具 / 真实素材）",
        "",
        f"- **整体视觉风格**：{cast.get('visual_style') or '<待看图填写：画风、调色、材质、镜头语言>'}",
        "- **角色列表（跨镜头固定参考图）**：",
    ]
    for ch in (cast.get("characters") or ["<待看图填写>"]):
        c_lines.append(f"  - {ch}")
    c_lines.append("- **场景列表**：")
    for st in (cast.get("settings") or ["<待看图填写>"]):
        c_lines.append(f"  - {st}")
    c_lines.append("- **道具与用户真实素材（严格区分参考图 vs 必须用户提供的真实像素）**：")
    for pr in (cast.get("props_and_real_materials") or ["<待看图填写>"]):
        c_lines.append(f"  - {pr}")
    with open(os.path.join(v_dir, "cast.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(c_lines) + "\n")

    # --- video/packaging.md ---
    p_lines = [
        "# 后期剪辑包装层（字幕 / 花字 / 贴纸 / 画中画 / 常驻图层）",
        "",
        "> 复刻铁律：AI 生成底片保持干净无字，以下包装层一律在后期剪辑或代码中按时间轴叠加；`code_render` 画面内的文字属于底层画面本身，不计为叠加层。",
        "",
        "| 镜头 | 时间 | 画面内后期叠加文字 / 元素 | 嵌入真实素材 |",
        "|---:|---|---|---|",
    ]
    for sh in shots:
        rev = sh.get("review") or {}
        ov = (rev.get("overlay_text") or "-").replace("|", "\\|")
        emb = ", ".join(rev.get("embedded_assets") or []) or "-"
        p_lines.append(f"| #{sh['index']:02d} | {fmt_ts(sh['start'])}–{fmt_ts(sh['end'])} | {ov} | {emb} |")
    with open(os.path.join(v_dir, "packaging.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(p_lines) + "\n")

    # --- video/remake.md & per-shot video/shots/XXX.md ---
    rm_lines = [
        "# 复刻执行方案与逐镜反推提示词总表",
        "",
        "> 使用本地 `remake` 命令可将用户新生成或重拍的镜头精准按原时间线拼回成片：创建 `remake/mine.json`（格式 `{\"results\": {\"1\": {\"video\": \"/绝对路径/shot1.mp4\"}}}`），然后运行 `python3 scripts/reverse_video_probe.py remake <本目录>`。",
        "",
    ]

    for sh in shots:
        inf = sh["inferred"]
        rev = sh.get("review") or {}
        m = sh["metrics"]
        hexes = ", ".join(m.get("dominant_hex", [])) or "-"
        route = _recommend_route(inf["label"], lang)
        cls_loc = get_class_label(inf["label"], lang)

        default_code_spec = f"Palette {hexes} | exact frames @{sh['start_frame']}–@{sh['end_frame']}"
        shot_block = [
            f"## Shot #{sh['index']:02d}（{fmt_ts(sh['start'])}–{fmt_ts(sh['end'])} / `@{sh['start_frame']}–@{sh['end_frame']}` / {sh['duration']:.2f}s）",
            "",
            f"- **Class (`made~`)**: `{inf['label']}` ({cls_loc}, `{int(inf['confidence']*100)}%`, runner-up `{inf['runner_up']}`, by `{inf['decided_by']}`)",
            f"- **{ui['route_lbl']}**{route}",
            f"- **参考帧**：三联图 `{sh['files']['strip']}` ｜ 首帧 `{sh['files']['first']}` ｜ 尾帧 `{sh['files']['last']}`",
            f"- **实测色板**：{hexes} ｜ 重复帧率 `{m['dup_frame_ratio']:.0%}` ｜ 平坦度 `{m['flat_block_ratio']:.0%}`",
            f"- **画面客观描述**：{rev.get('description') or '<待看图补全>'}",
            f"- **判定证据**：{rev.get('evidence') or '；'.join(inf['evidence'])}",
            f"- **首帧图提示词（Image Prompt）**：{rev.get('image_prompt') or '<待多模态看图反推>'}",
            f"- **动态视频提示词（Video Prompt 中文）**：{rev.get('video_prompt') or '<待多模态看图反推：写清运镜、主体运动、可见表情与音效，不写字幕>'}",
            f"- **English Video Prompt**：{rev.get('video_prompt_en') or '<Pending multimodal reverse-prompt>'}",
            f"- **纯代码复刻规格（Code Spec）**：{rev.get('code_spec') or default_code_spec}",
            "",
        ]
        rm_lines.extend(shot_block)

        with open(os.path.join(v_shots_dir, f"{sh['index']:03d}.md"), "w", encoding="utf-8") as sf:
            sf.write("\n".join(shot_block))

    with open(os.path.join(v_dir, "remake.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(rm_lines))


def _recommend_route(label: str, lang: str = "zh-CN") -> str:
    table = ROUTE_LABELS_I18N.get(lang, ROUTE_LABELS_I18N["zh-CN"])
    return table.get(label, get_ui(lang)["status_warn"])


def write_html_report(out_dir: str, breakdown: dict, lang: str = "zh-CN"):
    """Generate a gorgeous standalone interactive HTML report (report.html) with live 6-language toggle."""
    lang = normalize_lang(lang, "zh-CN")
    ui = get_ui(lang)
    meta = breakdown["metadata"]
    audio = breakdown["audio"]
    rhy = breakdown["rhythm"]
    shots = breakdown["shots"]
    made_mix = breakdown["made_mix"]
    story = breakdown.get("story") or {}
    cast = breakdown.get("cast") or {}
    aspect_key = meta.get("aspect_key") or ("portrait" if meta["height"] > meta["width"] * 1.1 else ("square" if abs(meta["width"] - meta["height"]) <= meta["width"] * 0.1 else "landscape"))
    aspect_lbl = ASPECT_LABELS_I18N.get(lang, ASPECT_LABELS_I18N["zh-CN"]).get(aspect_key, meta["aspect"])

    palette = {
        "ai_video": "#a855f7",
        "code_render": "#38bdf8",
        "live_action": "#22c55e",
        "anim_2d": "#f59e0b",
        "cg_3d": "#6366f1",
        "screen_capture": "#14b8a6",
        "still_motion": "#ec4899",
        "static_hold": "#64748b",
        "avatar": "#f97316",
        "stop_motion": "#eab308",
        "film_footage": "#ef4444",
    }

    mix_bars = []
    mix_legend = []
    for k, pct in made_mix.items():
        col = palette.get(k, "#94a3b8")
        clbl = get_class_label(k, lang)
        mix_bars.append(f'<div style="width:{pct}%;background:{col}" data-class-title="{k}" data-pct="{pct:.0f}" title="{clbl} {pct:.0f}%"></div>')
        mix_legend.append(f'<span class="leg"><i style="background:{col}"></i><span data-class="{k}">{clbl}</span> <b>{pct:.0f}%</b></span>')

    lang_buttons = "".join(
        f'<button type="button" class="lbtn{" active" if code == lang else ""}" data-set-lang="{code}">{LANG_DISPLAY[code]}</button>'
        for code in SUPPORTED_LANGS
    )

    shot_cards = []
    for sh in shots:
        inf = sh["inferred"]
        rev = sh.get("review") or {}
        m = sh["metrics"]
        col = palette.get(inf["label"], "#38bdf8")
        badge_cls = "warn" if inf.get("needs_visual_review") else "ok"
        badge_key = "status_warn" if inf.get("needs_visual_review") else "status_ok"
        badge_txt = ui[badge_key]
        clbl = get_class_label(inf["label"], lang)
        conf_pct = int(inf["confidence"] * 100)
        swatches = "".join(
            f'<span class="sw" style="background:{hx}" title="{hx}"></span>'
            for hx in m.get("dominant_hex", [])[:5]
        )
        ev_text = html_lib.escape(rev.get("evidence") or "；".join(inf["evidence"]))
        desc_text = html_lib.escape(rev.get("description") or f"({ui['status_warn']})")
        img_p = html_lib.escape(rev.get("image_prompt") or f"<{ui['box_img']}>")
        vid_p = html_lib.escape(rev.get("video_prompt") or f"<{ui['box_vid']}>")
        vid_en = html_lib.escape(rev.get("video_prompt_en") or "<Pending English video prompt>")
        code_p = html_lib.escape(
            rev.get("code_spec") or f"@{sh['start_frame']}–@{sh['end_frame']} | {', '.join(m.get('dominant_hex', []))}"
        )

        shot_cards.append(f"""
        <article class="shot-card">
          <div class="shot-head">
            <div>
              <span class="shot-idx">Shot #{sh['index']:02d}</span>
              <span class="shot-time">{fmt_ts(sh['start'])} – {fmt_ts(sh['end'])} ({sh['duration']:.2f}s · @{sh['start_frame']}–@{sh['end_frame']})</span>
            </div>
            <div class="badges">
              <span class="tag" style="background:{col}22;border:1px solid {col};color:{col}"><span data-class="{inf['label']}">{clbl}</span> · {conf_pct}%</span>
              <span class="tag {badge_cls}" data-i18n="{badge_key}">{badge_txt}</span>
            </div>
          </div>
          <img class="strip" src="{html_lib.escape(sh['files']['strip'])}" alt="Shot {sh['index']} contact strip" loading="lazy" />
          <div class="shot-meta">
            <span><b data-i18n="route_lbl">{ui['route_lbl']}</b><span data-route="{inf['label']}">{html_lib.escape(_recommend_route(inf['label'], lang))}</span></span>
            <span><b data-i18n="palette_lbl">{ui['palette_lbl']}</b>{swatches}</span>
            <span><b data-i18n="dup_lbl">{ui['dup_lbl']}</b>{m['dup_frame_ratio']:.0%} · <b data-i18n="flat_lbl">{ui['flat_lbl']}</b>{m['flat_block_ratio']:.0%}</span>
          </div>
          <p class="desc"><b data-i18n="seen_lbl">{ui['seen_lbl']}</b>{desc_text}</p>
          <p class="ev"><b data-i18n="ev_lbl">{ui['ev_lbl']}</b>{ev_text}</p>
          <div class="prompts-grid">
            <div class="pbox"><label data-i18n="box_img">{ui['box_img']}</label><pre>{img_p}</pre></div>
            <div class="pbox"><label data-i18n="box_vid">{ui['box_vid']}</label><pre>{vid_p}</pre></div>
            <div class="pbox"><label data-i18n="box_en">{ui['box_en']}</label><pre>{vid_en}</pre></div>
            <div class="pbox"><label data-i18n="box_code">{ui['box_code']}</label><pre>{code_p}</pre></div>
          </div>
        </article>""")

    audio_block = (
        f'<img class="wave" src="{html_lib.escape(audio["audio_png"])}" alt="Audio waveform with cut lines" />'
        if audio.get("audio_png") else f'<p class="muted" data-i18n="no_audio">{ui["no_audio"]}</p>'
    )
    has_custom_summary = bool(story.get("summary"))
    summary_html = html_lib.escape(story.get("summary") or ui["default_summary"])
    summary_attr = "" if has_custom_summary else ' data-i18n="default_summary"'
    has_custom_style = bool(cast.get("visual_style"))
    style_html = html_lib.escape(cast.get("visual_style") or ui["default_style"])
    style_attr = "" if has_custom_style else ' data-i18n="default_style"'
    vol_html = (
        f"{audio['mean_volume_db']} dB"
        if audio["mean_volume_db"] is not None
        else f'<span data-i18n="no_audio">{ui["no_audio"]}</span>'
    )
    bpm_sync_str = str(int(audio["beat_sync_ratio"] * 100)) + "%" if audio.get("beat_sync_ratio") is not None else "-"
    i18n_bundle = json.dumps({
        "initial": lang,
        "filename": meta["filename"],
        "ui": UI_I18N,
        "classes": CLASS_LABELS_I18N,
        "routes": ROUTE_LABELS_I18N,
        "aspects": ASPECT_LABELS_I18N,
    }, ensure_ascii=False).replace("</", "<\\/")

    page = f"""<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>{html_lib.escape(ui['report_title'])} — {html_lib.escape(meta['filename'])}</title>
<style>
  :root {{ --bg:#070c16; --card:#0f172a; --line:#1e293b; --txt:#e2e8f0; --muted:#94a3b8; --accent:#38bdf8; }}
  * {{ box-sizing:border-box; }}
  body {{ margin:0; padding:28px; background:var(--bg); color:var(--txt); font:14px/1.6 -apple-system,BlinkMacSystemFont,"PingFang SC","Segoe UI",sans-serif; }}
  .wrap {{ max-width:1240px; margin:0 auto; }}
  header {{ background:linear-gradient(135deg,#0f172a,#172554); border:1px solid #1e3a8a; border-radius:16px; padding:24px 28px; margin-bottom:22px; }}
  .head-top {{ display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px; margin-bottom:6px; }}
  h1 {{ margin:0; font-size:24px; color:#f8fafc; }}
  .lang-bar {{ display:inline-flex; flex-wrap:wrap; gap:4px; background:#070c16aa; border:1px solid #1e3a8a; border-radius:999px; padding:4px; }}
  .lbtn {{ border:0; background:transparent; color:#cbd5e1; padding:4px 10px; border-radius:999px; cursor:pointer; font:12px/1.3 inherit; transition:all .15s; }}
  .lbtn:hover {{ background:#1e293b; color:#fff; }}
  .lbtn.active {{ background:var(--accent); color:#04111f; font-weight:700; }}
  .sub {{ color:#bae6fd; margin:0 0 16px; }}
  .kpis {{ display:grid; grid-template-columns:repeat(auto-fit,minmax(150px,1fr)); gap:12px; margin:16px 0; }}
  .kpi {{ background:#0b1222; border:1px solid var(--line); border-radius:10px; padding:12px 14px; }}
  .kpi small {{ display:block; color:var(--muted); font-size:12px; }}
  .kpi b {{ font-size:17px; color:#f8fafc; }}
  .mix-bar {{ display:flex; height:12px; border-radius:999px; overflow:hidden; background:#1e293b; margin:14px 0 8px; }}
  .leg {{ display:inline-flex; align-items:center; gap:6px; margin-right:14px; font-size:13px; color:#cbd5e1; }}
  .leg i {{ width:10px; height:10px; border-radius:50%; display:inline-block; }}
  section {{ background:var(--card); border:1px solid var(--line); border-radius:14px; padding:20px 22px; margin-bottom:20px; }}
  h2 {{ margin:0 0 14px; font-size:18px; color:#f8fafc; border-left:4px solid var(--accent); padding-left:10px; }}
  .board, .wave {{ width:100%; border-radius:10px; border:1px solid var(--line); display:block; }}
  .shot-card {{ background:#0b1222; border:1px solid var(--line); border-radius:12px; padding:16px; margin-bottom:16px; page-break-inside:avoid; }}
  .shot-head {{ display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px; }}
  .shot-idx {{ font-weight:700; font-size:16px; color:var(--accent); margin-right:10px; }}
  .shot-time {{ color:var(--muted); font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:13px; }}
  .tag {{ font-size:12px; padding:3px 9px; border-radius:999px; font-weight:600; }}
  .tag.ok {{ background:#14532d; color:#86efac; border:1px solid #22c55e; }}
  .tag.warn {{ background:#451a03; color:#fcd34d; border:1px solid #f59e0b; }}
  .strip {{ width:100%; border-radius:8px; border:1px solid #1e293b; margin-bottom:10px; }}
  .shot-meta {{ display:flex; flex-wrap:wrap; gap:16px; align-items:center; font-size:13px; color:#cbd5e1; margin-bottom:8px; }}
  .sw {{ display:inline-block; width:14px; height:14px; border-radius:3px; border:1px solid #ffffff33; vertical-align:middle; margin-right:3px; }}
  .desc, .ev {{ margin:6px 0; font-size:13.5px; }}
  .ev {{ color:var(--muted); }}
  .prompts-grid {{ display:grid; grid-template-columns:repeat(auto-fit,minmax(260px,1fr)); gap:10px; margin-top:10px; }}
  .pbox {{ background:#060a14; border:1px solid #1e293b; border-radius:8px; padding:10px; }}
  .pbox label {{ display:block; font-size:11.5px; color:var(--accent); font-weight:600; margin-bottom:5px; }}
  .pbox pre {{ margin:0; white-space:pre-wrap; word-break:break-word; font:12.5px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace; color:#e2e8f0; }}
  .muted {{ color:var(--muted); }}
  @media print {{ .lang-bar {{ display:none !important; }} body {{ background:#fff; color:#111; }} section,.shot-card,header,.kpi,.pbox {{ background:#fff; border-color:#ddd; color:#111; }} .pbox pre {{ color:#111; }} }}
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div class="head-top">
      <h1 data-i18n="report_title">{html_lib.escape(ui['report_title'])}</h1>
      <nav class="lang-bar" aria-label="Language switcher">{lang_buttons}</nav>
    </div>
    <p class="sub"><span data-i18n="file_lbl">{ui['file_lbl']}</span><code>{html_lib.escape(meta['filename'])}</code> ｜ <span data-i18n="gen_lbl">{ui['gen_lbl']}</span>{datetime.now().strftime('%Y-%m-%d %H:%M')} ｜ <span data-i18n="style_lbl">{ui['style_lbl']}</span><span{style_attr}>{style_html}</span></p>
    <div class="mix-bar">{''.join(mix_bars)}</div>
    <div>{''.join(mix_legend)}</div>
    <div class="kpis">
      <div class="kpi"><small data-i18n="kpi_res">{ui['kpi_res']}</small><b>{meta['width']}×{meta['height']} (<span data-aspect="{aspect_key}">{aspect_lbl}</span>)</b></div>
      <div class="kpi"><small data-i18n="kpi_fps">{ui['kpi_fps']}</small><b>{meta['fps']} fps ({meta['total_frames_est']})</b></div>
      <div class="kpi"><small data-i18n="kpi_dur">{ui['kpi_dur']}</small><b>{meta['duration']}s · {len(shots)} <span data-i18n="shots_unit">{ui['shots_unit']}</span></b></div>
      <div class="kpi"><small data-i18n="kpi_pace">{ui['kpi_pace']}</small><b>{rhy['cuts_per_min']} <span data-i18n="cuts_unit">{ui['cuts_unit']}</span></b></div>
      <div class="kpi"><small data-i18n="kpi_bpm">{ui['kpi_bpm']}</small><b>{audio.get('bpm_est') or '-'} BPM ({bpm_sync_str})</b></div>
      <div class="kpi"><small data-i18n="kpi_vol">{ui['kpi_vol']}</small><b>{vol_html}</b></div>
    </div>
    <p style="margin:8px 0 0;color:#e2e8f0"><b data-i18n="core_summary">{ui['core_summary']}</b><span{summary_attr}>{summary_html}</span></p>
  </header>

  <section>
    <h2 data-i18n="sec_storyboard">{ui['sec_storyboard']}</h2>
    <img class="board" src="storyboard.jpg" alt="Full storyboard overview" />
  </section>

  <section>
    <h2 data-i18n="sec_audio">{ui['sec_audio']}</h2>
    {audio_block}
    <p class="muted" style="margin:10px 0 0"><span data-i18n="audio_hint_lbl">{ui['audio_hint_lbl']}</span>{html_lib.escape(audio.get('voice_activity_hint') or '-')} ｜ <span data-i18n="silences_lbl">{ui['silences_lbl']}</span>{len(audio['silences'])} ｜ <span data-i18n="motion_lbl">{ui['motion_lbl']}</span><code>{html_lib.escape(rhy['motion_curve'] or '-')}</code></p>
  </section>

  <section>
    <h2><span data-i18n="sec_shots">{ui['sec_shots']}</span> ({len(shots)})</h2>
    {''.join(shot_cards)}
  </section>
</div>
<script>
(function() {{
  var DATA = {i18n_bundle};
  function applyLang(lang) {{
    if (!DATA.ui[lang]) lang = "zh-CN";
    var ui = DATA.ui[lang], cls = DATA.classes[lang] || {{}}, rts = DATA.routes[lang] || {{}}, asp = DATA.aspects[lang] || {{}};
    document.documentElement.lang = lang;
    document.title = ui.report_title + " — " + DATA.filename;
    document.querySelectorAll("[data-i18n]").forEach(function(el) {{
      var k = el.getAttribute("data-i18n");
      if (ui[k] !== undefined) el.textContent = ui[k];
    }});
    document.querySelectorAll("[data-class]").forEach(function(el) {{
      var k = el.getAttribute("data-class");
      if (cls[k]) el.textContent = cls[k];
    }});
    document.querySelectorAll("[data-class-title]").forEach(function(el) {{
      var k = el.getAttribute("data-class-title"), pct = el.getAttribute("data-pct");
      if (cls[k]) el.title = cls[k] + " " + pct + "%";
    }});
    document.querySelectorAll("[data-route]").forEach(function(el) {{
      var k = el.getAttribute("data-route");
      if (rts[k]) el.textContent = rts[k];
    }});
    document.querySelectorAll("[data-aspect]").forEach(function(el) {{
      var k = el.getAttribute("data-aspect");
      if (asp[k]) el.textContent = asp[k];
    }});
    document.querySelectorAll(".lbtn").forEach(function(b) {{
      b.classList.toggle("active", b.getAttribute("data-set-lang") === lang);
    }});
    try {{ localStorage.setItem("vcs_report_lang", lang); }} catch (e) {{}}
  }}
  document.querySelectorAll(".lbtn").forEach(function(btn) {{
    btn.addEventListener("click", function() {{ applyLang(btn.getAttribute("data-set-lang")); }});
  }});
  applyLang(DATA.initial);
}})();
</script>
</body>
</html>"""

    with open(os.path.join(out_dir, "report.html"), "w", encoding="utf-8") as f:
        f.write(page)


# =========================================================================
# 6. SUBCOMMANDS: DECOMPOSE / APPLY-REVIEW / SUMMARY / MOMENTS / REMAKE / PDF / MEMORY
# =========================================================================

def cmd_decompose(args):
    if not os.path.exists(args.video):
        print(f"错误：找不到输入视频文件: {args.video}", file=sys.stderr)
        sys.exit(1)

    os.makedirs(args.output, exist_ok=True)
    # Backward compatibility: legacy --tiles-start / --tiles-end flags
    if getattr(args, "tiles_start", None) is not None and getattr(args, "tiles_end", None) is not None:
        g, s, m = render_moment_assets(args.video, args.output, args.tiles_start, args.tiles_end, args.tiles_every, 0.25)
        print(f"已输出特殊时刻逐帧图与慢放短片：\n  - 网格图: {g}\n  - 慢放MP4: {s}\n  - 说明文档: {m}")
        return

    shots_dir = os.path.join(args.output, "shots")
    os.makedirs(shots_dir, exist_ok=True)

    meta = probe_media(args.video)
    cuts, shots = detect_cuts(args.video, meta["duration"], threshold=args.scene_threshold, min_shot_sec=args.min_shot)
    audio = analyze_audio(args.video, args.output, meta["duration"], cuts)
    motion_curve = compute_motion_curve(args.video, meta["duration"])
    render_storyboard(args.video, meta["duration"], os.path.join(args.output, "storyboard.jpg"))

    fps = meta["fps"]
    enriched_shots = []
    for sh in shots:
        sh["start_frame"] = int(round(sh["start"] * fps))
        sh["end_frame"] = int(round(sh["end"] * fps))
        sh["files"] = extract_shot_visuals(args.video, sh, shots_dir)
        forensics = analyze_shot_forensics(args.video, sh, meta)
        sh["metrics"] = forensics["metrics"]
        sh["inferred"] = forensics["inferred"]
        sh["review"] = {}
        enriched_shots.append(sh)

    durs = [sh["duration"] for sh in enriched_shots] or [0.0]
    rhythm = {
        "cuts_count": len(cuts),
        "cuts_sec": cuts,
        "cuts_per_min": round(len(cuts) / max(0.05, meta["duration"] / 60.0), 1),
        "avg_shot_sec": round(sum(durs) / len(durs), 2),
        "min_shot_sec": round(min(durs), 2),
        "max_shot_sec": round(max(durs), 2),
        "motion_curve": motion_curve,
    }

    lang = normalize_lang(getattr(args, "lang", None), get_default_lang())
    breakdown = {
        "schema_version": "2.1",
        "lang": lang,
        "generated_at": datetime.now().isoformat(timespec="seconds"),
        "metadata": meta,
        "audio": audio,
        "rhythm": rhythm,
        "made_mix": compute_made_mix(enriched_shots, meta["duration"]),
        "readers": ["deterministic_probe"],
        "story": {},
        "cast": {},
        "audio_review": {},
        "shots": enriched_shots,
    }

    with open(os.path.join(args.output, "breakdown.json"), "w", encoding="utf-8") as f:
        json.dump(breakdown, f, ensure_ascii=False, indent=2)
    # Keep shots_manifest.json for backward compatibility with older scripts
    with open(os.path.join(args.output, "shots_manifest.json"), "w", encoding="utf-8") as f:
        json.dump({"metadata": meta, "audio": audio, "rhythm": rhythm, "shots": enriched_shots}, f, ensure_ascii=False, indent=2)

    write_review_templates(args.output, breakdown)
    write_videomd_package(args.output, breakdown, lang=lang)
    write_html_report(args.output, breakdown, lang=lang)

    ui = get_ui(lang)
    print(f"[{lang}] {ui['report_title']} -> {os.path.abspath(args.output)}")
    print(f"  - Spec: {meta['width']}x{meta['height']} ({meta['aspect']}) @ {meta['fps']}fps, {meta['duration']}s")
    print(f"  - Shots: {len(enriched_shots)} ({rhythm['cuts_per_min']} {ui['cuts_unit']}), BPM: {audio.get('bpm_est') or '-'}")
    print(f"  - Reel: VIDEO.md + video/{{timeline,rhythm,sound,cast,packaging,remake}}.md + video/shots/")
    print(f"  - Visuals: storyboard.jpg + audio.png + shots/shot_XXX.jpg + report.html (6-lang toggle)")
    print(f"  - Next: review images -> review_answers.json -> `apply-review {args.output} --by agent --lang {lang}`")


def cmd_apply_review(args):
    bd_path = os.path.join(args.out_dir, "breakdown.json")
    ans_path = os.path.join(args.out_dir, "review_answers.json")
    if not os.path.exists(bd_path) or not os.path.exists(ans_path):
        print("错误：目录中缺少 breakdown.json 或 review_answers.json", file=sys.stderr)
        sys.exit(1)

    breakdown = json.load(open(bd_path, encoding="utf-8"))
    answers = json.load(open(ans_path, encoding="utf-8"))
    meta = breakdown["metadata"]

    if answers.get("story"):
        breakdown["story"] = {k: v for k, v in answers["story"].items() if v}
    if answers.get("cast"):
        breakdown["cast"] = {k: v for k, v in answers["cast"].items() if v}
    if answers.get("audio_review"):
        breakdown["audio_review"] = {k: v for k, v in answers["audio_review"].items() if v}

    reviewer = args.by or "agent"
    if reviewer not in breakdown.get("readers", []):
        breakdown.setdefault("readers", []).append(reviewer)

    changed = []
    ans_shots = answers.get("shots") or {}
    for sh in breakdown["shots"]:
        sid = str(sh["index"])
        rev = ans_shots.get(sid)
        if not rev:
            continue
        sh["review"] = rev
        lprobs = rev.get("label_probs") or {}
        if lprobs:
            # Fusion rule: sort agent probabilities; preserve hard 24->30 + AIGC evidence if conflicting
            top_lbl, top_p = max(lprobs.items(), key=lambda kv: float(kv[1]))
            top_p = float(top_p)
            old_lbl = sh["inferred"]["label"]
            dup = sh["metrics"]["dup_frame_ratio"]

            hard_ai = (meta["fps"] >= 28.5 and meta["fps"] <= 31.5 and 0.14 <= dup <= 0.28 and bool(meta["aigc_hints"]))
            if hard_ai and top_lbl == "live_action":
                # Do not silently override combined 24->30 + AIGC hard evidence
                sh["inferred"]["confidence"] = min(0.65, top_p)
                sh["inferred"]["evidence"].append("看图倾向实拍，但与 24→30 重复帧 + AIGC 标识冲突，保留待确认")
                sh["inferred"]["needs_visual_review"] = True
            else:
                # Single-shot realism anti-false-positive cap
                if len(breakdown["shots"]) == 1 and top_lbl == "ai_video" and not meta["aigc_hints"] and dup < 0.14 and not rev.get("evidence"):
                    top_p = min(top_p, 0.70)
                second = sorted(lprobs.items(), key=lambda kv: -float(kv[1]))
                runner = second[1][0] if len(second) > 1 else sh["inferred"]["runner_up"]
                sh["inferred"]["label"] = top_lbl
                sh["inferred"]["label_zh"] = CLASS_LABELS_ZH.get(top_lbl, top_lbl)
                sh["inferred"]["confidence"] = round(top_p, 2)
                sh["inferred"]["runner_up"] = runner
                sh["inferred"]["runner_up_zh"] = CLASS_LABELS_ZH.get(runner, runner)
                sh["inferred"]["decided_by"] = f"fused({reviewer})"
                sh["inferred"]["needs_visual_review"] = False
                if rev.get("evidence"):
                    sh["inferred"]["evidence"].append(f"[{reviewer}] {rev['evidence']}")
                if old_lbl != top_lbl:
                    changed.append(f"#{sh['index']:02d}: {old_lbl} -> {top_lbl} ({int(top_p*100)}%)")

    lang = normalize_lang(getattr(args, "lang", None), breakdown.get("lang") or get_default_lang())
    breakdown["lang"] = lang
    breakdown["made_mix"] = compute_made_mix(breakdown["shots"], meta["duration"])
    with open(bd_path, "w", encoding="utf-8") as f:
        json.dump(breakdown, f, ensure_ascii=False, indent=2)

    write_videomd_package(args.out_dir, breakdown, lang=lang)
    write_html_report(args.out_dir, breakdown, lang=lang)
    print(f"[{lang}] Applied visual review ({reviewer}) -> VIDEO.md, video/*.md & report.html updated!")
    print(f"  - Reclassified shots: {len(changed)}")
    for c in changed:
        print(f"    * {c}")


def cmd_summary(args):
    bd_path = os.path.join(args.out_dir, "breakdown.json") if os.path.isdir(args.out_dir) else args.out_dir
    if not os.path.exists(bd_path):
        print(f"Error: missing {bd_path}", file=sys.stderr)
        sys.exit(1)
    b = json.load(open(bd_path, encoding="utf-8"))
    lang = normalize_lang(getattr(args, "lang", None), b.get("lang") or get_default_lang())
    ui = get_ui(lang)
    m = b["metadata"]
    a = b["audio"]
    r = b["rhythm"]
    aspect_key = m.get("aspect_key") or ("portrait" if m["height"] > m["width"] * 1.1 else ("square" if abs(m["width"] - m["height"]) <= m["width"] * 0.1 else "landscape"))
    aspect_lbl = ASPECT_LABELS_I18N.get(lang, ASPECT_LABELS_I18N["zh-CN"]).get(aspect_key, m["aspect"])
    mix = " / ".join(f"{get_class_label(k, lang)} {v:.0f}%" for k, v in b["made_mix"].items())
    flagged = [sh["index"] for sh in b["shots"] if sh["inferred"].get("needs_visual_review")]
    print(f"{ui['sum_file']}: {m['filename']} | {m['width']}x{m['height']} ({aspect_lbl}) @ {m['fps']}fps | {m['duration']}s | {len(b['shots'])} {ui['shots_unit']} ({r['cuts_per_min']} {ui['cuts_unit']}) [lang={lang}]")
    print(f"{ui['sum_mix']}: {mix}")
    print(f"{ui['sum_audio']}: {ui['sum_has_audio'] if a['has_audio'] else ui['no_audio']} | mean {a['mean_volume_db']} dB | BPM: {a.get('bpm_est') or '-'} | sync: {a.get('beat_sync_ratio')}")
    print(f"{ui['sum_review']}: readers={b.get('readers')} | pending={flagged}")
    print(f"{ui['sum_shots']}:")
    for sh in b["shots"]:
        inf = sh["inferred"]
        rev = sh.get("review") or {}
        clbl = get_class_label(inf["label"], lang)
        print(f"  #{sh['index']:02d} [{fmt_ts(sh['start'])}–{fmt_ts(sh['end'])} @{sh['start_frame']}] {inf['label']}({clbl} {int(inf['confidence']*100)}%) | {rev.get('description') or inf['evidence'][0]}")


def cmd_moments(args):
    g, s, m = render_moment_assets(args.video, args.output, args.start, args.end, args.every, args.slow)
    print(f"特殊时刻提取完成：\n  - 逐帧大格图解: {g}\n  - 慢放揭秘短片: {s}\n  - 结构化记录: {m}")


def cmd_remake(args):
    bd_path = os.path.join(args.out_dir, "breakdown.json")
    if not os.path.exists(bd_path):
        print("错误：找不到 breakdown.json，请先运行 decompose", file=sys.stderr)
        sys.exit(1)
    b = json.load(open(bd_path, encoding="utf-8"))
    m = b["metadata"]
    src_video = m["file"]
    remake_dir = os.path.join(args.out_dir, "remake")
    clips_dir = os.path.join(remake_dir, "clips")
    os.makedirs(clips_dir, exist_ok=True)

    mine_path = args.mine or os.path.join(remake_dir, "mine.json")
    mine = {}
    if os.path.exists(mine_path):
        mine = (json.load(open(mine_path, encoding="utf-8")).get("results") or {})

    w, h, fps = m["width"], m["height"], m["fps"]
    seg_files = []
    status_lines = [
        "# 复刻时间线组装状态（remake/status.md）",
        "",
        "| 镜头 | 时长 | 来源状态 | 使用文件 | 下一步操作 |",
        "|---:|---:|---|---|---|",
    ]

    for sh in b["shots"]:
        sid = str(sh["index"])
        dur = max(0.1, sh["duration"])
        seg_out = os.path.join(clips_dir, f"seg_{sh['index']:03d}.mp4")
        user_entry = mine.get(sid) or mine.get(f"shot_{sh['index']:03d}")

        if user_entry and user_entry.get("video") and os.path.exists(user_entry["video"]):
            # Conform user replacement clip to exact target geometry, fps & duration
            src = user_entry["video"]
            run_cmd([
                "ffmpeg", "-y", "-v", "error", "-i", src,
                "-t", f"{dur:.3f}",
                "-vf", f"scale={w}:{h}:force_original_aspect_ratio=decrease,pad={w}:{h}:(ow-iw)/2:(oh-ih)/2,fps={fps}",
                "-an", "-c:v", "libx264", "-preset", "veryfast", "-pix_fmt", "yuv420p", "-crf", "18", seg_out,
            ])
            status_lines.append(f"| #{sh['index']:02d} | {dur:.2f}s | ✅ 已替换 | `{os.path.basename(src)}` | 已合入时间线 |")
        elif sh["inferred"]["label"] in ("static_hold", "still_motion") and os.path.exists(os.path.join(args.out_dir, sh["files"]["first"])):
            # Local zero-cost rebuild from first frame with subtle Ken Burns zoom for still_motion
            img_p = os.path.join(args.out_dir, sh["files"]["first"])
            n_frames = max(2, int(round(dur * fps)))
            vf = (
                f"scale={w}:{h}:force_original_aspect_ratio=increase,crop={w}:{h},zoompan=z='min(zoom+0.0008,1.08)':d={n_frames}:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s={w}x{h}:fps={fps}"
                if sh["inferred"]["label"] == "still_motion"
                else f"scale={w}:{h}:force_original_aspect_ratio=decrease,pad={w}:{h}:(ow-iw)/2:(oh-ih)/2"
            )
            run_cmd([
                "ffmpeg", "-y", "-v", "error", "-loop", "1", "-i", img_p,
                "-t", f"{dur:.3f}", "-vf", vf, "-r", f"{fps}",
                "-an", "-c:v", "libx264", "-preset", "veryfast", "-pix_fmt", "yuv420p", "-crf", "18", seg_out,
            ])
            status_lines.append(f"| #{sh['index']:02d} | {dur:.2f}s | 🔧 本地自动重建 | `{sh['files']['first']}` | 静态/推拉镜头已本地重建 |")
        else:
            # Placeholder slice from original reference video
            run_cmd([
                "ffmpeg", "-y", "-v", "error",
                "-ss", f"{sh['start']:.3f}", "-t", f"{dur:.3f}", "-i", src_video,
                "-vf", f"scale={w}:{h},fps={fps}",
                "-an", "-c:v", "libx264", "-preset", "veryfast", "-pix_fmt", "yuv420p", "-crf", "18", seg_out,
            ])
            status_lines.append(f"| #{sh['index']:02d} | {dur:.2f}s | ⏳ 原片占位 | 原片片段 | 按 video/remake.md 制作后写入 remake/mine.json |")
        seg_files.append(seg_out)

    concat_txt = os.path.join(remake_dir, "concat.txt")
    with open(concat_txt, "w", encoding="utf-8") as f:
        for sf in seg_files:
            f.write(f"file '{os.path.abspath(sf)}'\n")

    out_mp4 = args.output or os.path.join(remake_dir, "assembled.mp4")
    mux_cmd = ["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", concat_txt]
    if m["has_audio"] and os.path.exists(src_video):
        mux_cmd.extend(["-i", src_video, "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest"])
    else:
        mux_cmd.extend(["-c:v", "copy"])
    mux_cmd.extend(["-movflags", "+faststart", out_mp4])
    run_cmd(mux_cmd)

    status_md = os.path.join(remake_dir, "status.md")
    with open(status_md, "w", encoding="utf-8") as f:
        f.write("\n".join(status_lines) + "\n")
    print(f"复刻时间线组装完成：\n  - 成片/预览: {os.path.abspath(out_mp4)}\n  - 进度状态表: {os.path.abspath(status_md)}")


def cmd_pdf(args):
    html_path = os.path.abspath(os.path.join(args.out_dir, "report.html"))
    pdf_path = os.path.abspath(os.path.join(args.out_dir, "report.pdf"))
    if not os.path.exists(html_path):
        print("错误：找不到 report.html", file=sys.stderr)
        sys.exit(1)
    chrome_cands = [
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
        shutil.which("google-chrome"),
        shutil.which("chromium"),
    ]
    chrome = next((c for c in chrome_cands if c and os.path.exists(c)), None)
    if not chrome:
        print("错误：未找到 Chrome / Chromium / Edge，无法导出 PDF（可直接用浏览器打开 report.html 打印保存）", file=sys.stderr)
        sys.exit(1)
    code, _, err = run_cmd([
        chrome, "--headless=new", "--no-sandbox", "--disable-gpu",
        f"--print-to-pdf={pdf_path}", f"file://{html_path}",
    ])
    if code != 0 or not os.path.exists(pdf_path):
        print(f"PDF 导出失败: {err}", file=sys.stderr)
        sys.exit(1)
    print(f"已导出可打印 PDF 报告: {pdf_path}")


def cmd_memory(args):
    os.makedirs(MEMORY_DIR, exist_ok=True)
    mem = json.load(open(MEMORY_FILE, encoding="utf-8")) if os.path.exists(MEMORY_FILE) else {
        "prefs": {"lang": "zh-CN", "default_model": "seedance-2.5"},
        "corrections": [],
    }
    if args.action == "show":
        print(json.dumps(mem, ensure_ascii=False, indent=2))
    elif args.action == "set":
        if not args.key or args.value is None:
            print("Usage: memory set <key> <value> (e.g. memory set lang zh-CN|zh-TW|en|es|ru|ja)", file=sys.stderr)
            sys.exit(1)
        val = normalize_lang(args.value, args.value) if args.key == "lang" else args.value
        mem.setdefault("prefs", {})[args.key] = val
        json.dump(mem, open(MEMORY_FILE, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        print(f"Saved preference: {args.key} = {val}")
    elif args.action == "correct":
        if not args.key or args.value is None:
            print("用法: memory correct <原误判类> <正确类> [--note 原因]", file=sys.stderr)
            sys.exit(1)
        mem.setdefault("corrections", []).append({
            "at": datetime.now().strftime("%Y-%m-%d"),
            "from": args.key,
            "to": args.value,
            "note": args.note or "",
        })
        json.dump(mem, open(MEMORY_FILE, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        print(f"已记录纠错规则：{args.key} -> {args.value}")


def build_parser():
    p = argparse.ArgumentParser(description="Video Code Studio — 零依赖视频逆向拆解、提示词反推与复刻引擎")
    sub = p.add_subparsers(dest="cmd")

    pd = sub.add_parser("decompose", help="全量拆解视频：切镜、像素/帧率取证、音频波形与 BPM、4层 VIDEO.md 与 report.html")
    pd.add_argument("video", help="输入参考视频路径")
    pd.add_argument("-o", "--output", default="out/video_reverse", help="输出目录")
    pd.add_argument("--lang", default=None, help="输出语言: zh-CN | zh-TW | en | es | ru | ja（默认读取 memory.json 或 zh-CN）")
    pd.add_argument("--scene-threshold", type=float, default=0.30, help="切镜阈值（0.15–0.45，默认 0.30）")
    pd.add_argument("--min-shot", type=float, default=0.35, help="最短镜头秒数（默认 0.35）")
    pd.add_argument("--tiles-start", type=float, default=None)
    pd.add_argument("--tiles-end", type=float, default=None)
    pd.add_argument("--tiles-every", type=float, default=0.1)

    ps = sub.add_parser("summary", help="打印拆片目录的精简摘要（省 Token）")
    ps.add_argument("out_dir", help="拆解输出目录或 breakdown.json 路径")
    ps.add_argument("--lang", default=None, help="摘要语言: zh-CN | zh-TW | en | es | ru | ja")

    pa = sub.add_parser("apply-review", help="将看图复核结果 review_answers.json 融合写回 VIDEO.md 与 report.html")
    pa.add_argument("out_dir", help="拆解输出目录")
    pa.add_argument("--by", default="agent", help="复核者标识（默认 agent）")
    pa.add_argument("--lang", default=None, help="报告输出语言: zh-CN | zh-TW | en | es | ru | ja")

    pm = sub.add_parser("moments", help="提取特殊时刻（魔术/反转/高潮/穿帮）逐帧图解与慢放短片")
    pm.add_argument("video", help="输入参考视频路径")
    pm.add_argument("-o", "--output", default="out/video_reverse", help="输出目录")
    pm.add_argument("--start", type=float, required=True, help="起始秒数")
    pm.add_argument("--end", type=float, required=True, help="结束秒数")
    pm.add_argument("--every", type=float, default=0.1, help="抽帧间隔秒数（默认 0.1）")
    pm.add_argument("--slow", type=float, default=0.25, help="慢放倍率（默认 0.25）")

    pr = sub.add_parser("remake", help="按原时间线组装新镜头（remake/mine.json）并本地重建静图/推拉镜头")
    pr.add_argument("out_dir", help="拆解输出目录")
    pr.add_argument("--mine", default=None, help="替换镜头映射 JSON（默认 remake/mine.json）")
    pr.add_argument("-o", "--output", default=None, help="输出合成 MP4 路径")

    pp = sub.add_parser("pdf", help="将 report.html 导出为可打印 report.pdf")
    pp.add_argument("out_dir", help="拆解输出目录")

    pmem = sub.add_parser("memory", help="查看/写入长期偏好与纠错记忆")
    pmem.add_argument("action", nargs="?", default="show", choices=["show", "set", "correct"])
    pmem.add_argument("key", nargs="?", default=None)
    pmem.add_argument("value", nargs="?", default=None)
    pmem.add_argument("--note", default="")

    return p


def main():
    known_cmds = {"decompose", "summary", "apply-review", "moments", "remake", "pdf", "memory", "-h", "--help"}
    argv = sys.argv[1:]
    # Backward compatibility: `reverse_video_probe.py ref.mp4 -o out/ref` -> auto-prepend `decompose`
    if argv and argv[0] not in known_cmds and not argv[0].startswith("-"):
        argv = ["decompose"] + argv

    parser = build_parser()
    args = parser.parse_args(argv)
    if args.cmd == "decompose":
        cmd_decompose(args)
    elif args.cmd == "summary":
        cmd_summary(args)
    elif args.cmd == "apply-review":
        cmd_apply_review(args)
    elif args.cmd == "moments":
        cmd_moments(args)
    elif args.cmd == "remake":
        cmd_remake(args)
    elif args.cmd == "pdf":
        cmd_pdf(args)
    elif args.cmd == "memory":
        cmd_memory(args)
    else:
        parser.print_help()


if __name__ == "__main__":
    main()
