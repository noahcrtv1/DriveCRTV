# Пакет навыков генерации видео кодом GPT (`video-code-studio`)

<p align="center">
  <a href="../README.md">简体中文</a> ·
  <a href="./README.zh-TW.md">繁體中文</a> ·
  <a href="./README.en.md">English</a> ·
  <a href="./README.es.md">Español</a> ·
  <strong>Русский</strong> ·
  <a href="./README.ja.md">日本語</a>
</p>

> **Подходит для GPT, Claude, Gemini, Muse, Doubao Work (豆包工作), Qwen, MiniMax и Kimi!**  
> Универсальный **Agent Skill для программной генерации видео, реверс-инжиниринга видео с извлечением промптов, точного воспроизведения роликов и режиссуры 2D/3D-анимации чистым кодом** — включает **локальный движок анализа видео без сторонних Python-зависимостей, HTML/PDF-отчёты, замедленный разбор моментов и сборку таймлайна**, **4-уровневый стандарт `VIDEO.md`**, **строгие правила репликации**, **662 open-source видео-навыка в 10 категориях**, **16 сквозных бенчмарков** и **SOP создания видео чистым кодом**.

---

## Ключевые возможности

Построен по принципу **постепенного раскрытия (Progressive Disclosure)** — экономит токены контекста и открывает нужные справочники по требованию:

1. **Встроенный движок реверс-инжиниринга видео, визуальных отчётов и извлечения промптов (`scripts/reverse_video_probe.py`)**
   - **Покадровый форензик-анализ**: Требуется только системный `python3` + `ffmpeg`/`ffprobe`. Автоматически определяет метаданные, следы перекодировки и AIGC-метки, находит склейки с точными номерами кадров `@frame`, измеряет долю дубликатов кадров, плоские области и доминирующую Hex-палитру, строит осциллограмму `audio.png` с линиями склеек, оценивает BPM и попадание в бит, формирует раскадровку `storyboard.jpg` и 3-кадровые полосы каждого плана.
   - **Два формата выдачи**: Компактный **4-уровневый пакет `VIDEO.md`** для ИИ-агентов и автономный интерактивный веб-отчёт **`report.html`** (с **мгновенным переключателем 6 языков** в шапке и экспортом в `report.pdf`).
   - **Классификация 11 типов видео и мультимодальное слияние**: Охватывает 11 базовых способов производства (натурная съёмка, фрагменты кино, ИИ-видео, аватар, 3D CG, 2D-анимация, stop-motion, кодовый рендер, запись экрана, движение по фото, статичный кадр), 7 типов вторичной ИИ-обработки, 10 типов переходов и аудит звука; команда `apply-review` объединяет визуальную проверку с объективными данными.
   - **Извлечение 3 типов готовых промптов**: Двуязычные AI Image/Video промпты (с фиксацией персонажей `cast` и отделением оверлеев), точные спецификации кодовой анимации (`@frame` + Hex-палитра для Canvas / Remotion / HyperFrames / Manim / Three.js) и шаблоны замены объекта `intent.yaml` + физическая проверка `adapt`.
   - **Замедленный разбор особых моментов + Локальная сборка ремейка + Память**: Команды `moments` (плотная сетка кадров + замедленное видео `0.25x`), `remake` (автопересборка статичных/zoompan-планов и вклейка новых клипов из `remake/mine.json` в исходный таймлайн со звуком) и `memory`.
2. **Строгие стандарты высокоточной репликации видео**
   - 8-шаговый цикл, 4 золотых правила сегментов, приоритет реальных фото продукта с визуальной сверкой, фиксация личности и одного съёмочного образа (*One Sitting*), нативный липсинк (*One Take Per Run*) и 6-ступенчатая финальная приёмка.
3. **662 open-source видео-навыка в 10 категориях**
   - Двуязычные описания, прямые ссылки на GitHub, звёзды, языки, лицензии, оценки безопасности (`SAFE` / `CAUTION`) и метки тестов.
4. **6-шаговый SOP создания видео чистым кодом (1080p60 без платных API)**
   - Детерминированный рендеринг (Canvas 2D / Remotion / Manim / Three.js), обязательный визуальный контроль ключевых кадров, процедурный синтез стереозвука и проверка через `ffprobe`.
5. **Две CLI-утилиты на Python 3 без pip-зависимостей (6 языков)**
   - `scripts/query_skills.py` и `scripts/reverse_video_probe.py` поддерживают `--lang zh-CN|zh-TW|en|es|ru|ja`.
6. **Контроль безопасности (`SAFE` и `CAUTION`)**
   - 640 безопасных (`SAFE`) и 22 требующих осторожности (`CAUTION`) репозитория; автоматический запуск скриптов `CAUTION` без явного подтверждения запрещён.

---

## 10 категорий навыков и встроенные справочники

| № | Модуль / ID | Категория | Объём | Справочник |
|---:|---|---|---:|---|
| 0 | `benchmark` | 🧪 Сквозные бенчмарки | 16 тестов + 4 кейса | [00-benchmarks-and-opus-showcase.md](../references/00-benchmarks-and-opus-showcase.md) |
| 1 | `general` | 🧱 Фреймворки и тулкиты | 122 репо | [01-general-frameworks.md](../references/01-general-frameworks.md) |
| 2 | `promo` | 📣 Промо и демо продуктов | 123 репо | [02-promo-and-demos.md](../references/02-promo-and-demos.md) |
| 3 | `explainer` | 🎓 Обучающие и научпоп-видео | 116 репо | [03-explainers.md](../references/03-explainers.md) |
| 4 | `editing` | ✂️ Монтаж и постпродакшн | 76 репо | [04-editing.md](../references/04-editing.md) |
| 5 | `shorts` | 📱 Shorts, Reels и соцсети | 93 репо | [05-shorts-and-social.md](../references/05-shorts-and-social.md) |
| 6 | `avatar` | 🧑‍💼 Цифровые аватары и липсинк | 11 репо | [06-avatars.md](../references/06-avatars.md) |
| 7 | `story` | 📖 Истории и 2D/3D-анимация | 44 репо | [07-stories-and-animation.md](../references/07-stories-and-animation.md) |
| 8 | `motion` | 🎞 Моушн-графика и логотипы | 45 репо | [08-motion-graphics.md](../references/08-motion-graphics.md) |
| 9 | `craft` | 📝 Сценарии и разбор киноязыка | 10 репо | [09-scripts-and-learning.md](../references/09-scripts-and-learning.md) |
| 10 | `music` | 🎵 Музыкальные клипы (MV) | 22 репо | [10-music-videos.md](../references/10-music-videos.md) |
| 11 | `reverse` | 🔍 Процесс реверс-инжиниринга видео | Встроенный движок | [11-video-reverse-workflow.md](../references/11-video-reverse-workflow.md) |
| 12 | `taxonomy` | 🧠 Таксономия 11 типов и аудит аудио | Встроенный стандарт | [12-visual-taxonomy-and-audio.md](../references/12-visual-taxonomy-and-audio.md) |
| 13 | `videomd` | 📋 Извлечение промптов и `VIDEO.md` | Встроенный стандарт | [13-videomd-prompt-and-remake.md](../references/13-videomd-prompt-and-remake.md) |
| 14 | `replication` | 🛡️ Строгие правила репликации | На базе Popost | [14-popost-strict-replication-rules.md](../references/14-popost-strict-replication-rules.md) |
| 15 | `prompts` | 🎯 Шаблоны промптов репликации | На базе Popost | [15-popost-remake-prompts-and-templates.md](../references/15-popost-remake-prompts-and-templates.md) |

---

## Быстрая установка и запуск

```bash
# Gemini / Antigravity / Muse / Стандартный путь .agents
git clone https://github.com/zhenbai123/GPT-code-video-skills.git ~/.agents/skills/video-code-studio

# Claude (Claude Code / Claude Desktop)
git clone https://github.com/zhenbai123/GPT-code-video-skills.git ~/.claude/skills/video-code-studio

# GPT (Codex CLI)
git clone https://github.com/zhenbai123/GPT-code-video-skills.git ~/.codex/skills/video-code-studio
```

> Doubao Work (豆包工作), Qwen, MiniMax и Kimi также поддерживают прямую загрузку `SKILL.md`, всех 16 справочников (`00`–`15`) и Python-скриптов без зависимостей.

### Команды CLI и переключение языка (`zh-CN` / `zh-TW` / `en` / `es` / `ru` / `ja`)

```bash
# Поиск по 662 навыкам на русском языке
python3 scripts/query_skills.py --stats --lang ru
python3 scripts/query_skills.py -c story --safe-only -n 15 --lang ru

# Реверс-инжиниринг видео -> VIDEO.md + интерактивный report.html (с переключением 6 языков)
python3 scripts/reverse_video_probe.py decompose ref.mp4 -o out/ref --lang ru
python3 scripts/reverse_video_probe.py summary out/ref --lang ru
python3 scripts/reverse_video_probe.py apply-review out/ref --by agent --lang ru
python3 scripts/reverse_video_probe.py moments ref.mp4 -o out/ref --start 5.0 --end 7.0 --every 0.1 --slow 0.25
python3 scripts/reverse_video_probe.py remake out/ref
python3 scripts/reverse_video_probe.py pdf out/ref
python3 scripts/reverse_video_probe.py memory set lang ru
```

---

## Источники и лицензия

- **Каталог из 662 навыков и 16 бенчмарков** собран на основе [zhuyansen/awesome-claude-video-skills](https://github.com/zhuyansen/awesome-claude-video-skills) и [Agent Skills Hub](https://agentskillshub.top/best/claude-video-skills/).
- **Правила строгой репликации** систематизированы на основе [PopostAI/popost](https://github.com/PopostAI/popost) (см. [NOTICE](../NOTICE)).
