# Paquete de Habilidades de Video con Código GPT (`video-code-studio`)

<p align="center">
  <a href="../README.md">简体中文</a> ·
  <a href="./README.zh-TW.md">繁體中文</a> ·
  <a href="./README.en.md">English</a> ·
  <strong>Español</strong> ·
  <a href="./README.ru.md">Русский</a> ·
  <a href="./README.ja.md">日本語</a>
</p>

> **¡Compatible con GPT, Claude, Gemini, Muse, Doubao Work (豆包工作), Qwen, MiniMax y Kimi!**  
> Un **Agent Skill integral para producción de video mediante código, ingeniería inversa de video con extracción de prompts, replicación estricta de alta fidelidad y dirección de animación 2D/3D** — incluye un **motor local sin dependencias de análisis de video, informes HTML/PDF, cámara lenta y ensamblaje de remake**, especificación **`VIDEO.md` en 4 capas**, **reglas estrictas de replicación**, **662 habilidades open-source de video en 10 categorías**, **16 benchmarks reales** y un **SOP de producción 100% en código**.

---

## Capacidades Principales

Diseñado bajo **Divulgación Progresiva (Progressive Disclosure)** para mantener ligero el contexto del agente:

1. **Motor Integrado Sin Dependencias de Ingeniería Inversa, Informes Visuales y Extracción de Prompts (`scripts/reverse_video_probe.py`)**
   - **Análisis forense plano a plano**: Con solo `python3` + `ffmpeg`/`ffprobe`, extrae metadatos/transcodificación/etiquetas AIGC, detección automática de cortes con número exacto de fotograma (`@frame`), tasa de fotogramas duplicados, paleta Hex dominante, forma de onda (`audio.png`) con marcas de corte, estimación de BPM y sincronización rítmica, storyboard completo y tiras de 3 fotogramas por plano.
   - **Salida doble**: Genera un paquete **`VIDEO.md` de 4 capas** optimizado para lectura por agentes IA y un informe web interactivo offline **`report.html`** (con **selector de 6 idiomas en vivo** en la cabecera y exportación directa a `report.pdf`).
   - **Taxonomía de 11 tipos visuales y fusión multimodal**: Distingue 11 métodos de producción (grabación real, metraje de cine, video IA, avatar, 3D CG, animación 2D, stop-motion, render por código, captura de pantalla, ken burns y fotograma estático), 7 ediciones IA secundarias, 10 transiciones y auditoría de audio; `apply-review` fusiona la revisión visual con la evidencia determinista.
   - **Extrae 3 tipos de prompts listos para usar**: Prompts bilingües de imagen/video IA (`image_prompt` / `video_prompt`), especificaciones exactas de animación en código (`@frame` + paleta Hex para Canvas / Remotion / HyperFrames / Manim / Three.js) y plantillas `intent.yaml` + validación física `adapt` para intercambio de protagonista/producto.
   - **Momentos especiales en cámara lenta + Ensamblaje local + Memoria**: Subcomandos `moments` (cuadrícula densa + video a `0.25x`), `remake` (reconstrucción local de planos estáticos y empalme de clips nuevos en la línea temporal original con audio) y `memory`.
2. **Reglas Estrictas de Replicación de Alta Fidelidad**
   - Incluye ciclo de 8 pasos, 4 reglas de oro de segmento, prioridad de imagen real del producto con verificación visual, bloqueo de identidad y vestuario *One Sitting*, lip-sync nativo (*One Take Per Run*) y control de calidad final de 6 puertas.
3. **662 Habilidades Open-Source de Video en 10 Categorías**
   - Metadatos bilingües, enlaces directos a GitHub, estrellas, lenguaje, licencia, auditoría de seguridad (`SAFE` / `CAUTION`) y benchmarks.
4. **SOP de Dirección 100% en Código (6 Pasos Deterministas)**
   - Producción local 1080p60 sin costo de APIs pagas, con auditoría visual obligatoria de fotogramas clave, síntesis procedural de audio estéreo y verificación final con `ffprobe`.
5. **Dos Herramientas CLI en Python 3 Sin Dependencias (con 6 Idiomas)**
   - `scripts/query_skills.py` y `scripts/reverse_video_probe.py` aceptan `--lang zh-CN|zh-TW|en|es|ru|ja`.
6. **Guardarraíles de Seguridad (`SAFE` vs `CAUTION`)**
   - 640 repositorios `SAFE` y 22 `CAUTION`; prioriza siempre `SAFE` y advierte antes de ejecutar cualquier repositorio marcado como `CAUTION`.

---

## Las 10 Categorías y Manuales de Referencia

| # | Módulo / ID | Categoría | Alcance | Manual |
|---:|---|---|---:|---|
| 0 | `benchmark` | 🧪 Benchmarks de Extremo a Extremo | 16 pruebas + 4 casos | [00-benchmarks-and-opus-showcase.md](../references/00-benchmarks-and-opus-showcase.md) |
| 1 | `general` | 🧱 Frameworks y Toolkits | 122 repos | [01-general-frameworks.md](../references/01-general-frameworks.md) |
| 2 | `promo` | 📣 Promos y Demos de Producto | 123 repos | [02-promo-and-demos.md](../references/02-promo-and-demos.md) |
| 3 | `explainer` | 🎓 Videos Explicativos y Educación | 116 repos | [03-explainers.md](../references/03-explainers.md) |
| 4 | `editing` | ✂️ Edición y Postproducción | 76 repos | [04-editing.md](../references/04-editing.md) |
| 5 | `shorts` | 📱 Shorts, Reels y Redes Sociales | 93 repos | [05-shorts-and-social.md](../references/05-shorts-and-social.md) |
| 6 | `avatar` | 🧑‍💼 Avatares Digitales y Lip-Sync | 11 repos | [06-avatars.md](../references/06-avatars.md) |
| 7 | `story` | 📖 Historias y Animación 2D/3D | 44 repos | [07-stories-and-animation.md](../references/07-stories-and-animation.md) |
| 8 | `motion` | 🎞 Motion Graphics y Logos | 45 repos | [08-motion-graphics.md](../references/08-motion-graphics.md) |
| 9 | `craft` | 📝 Guiones y Análisis Fílmico | 10 repos | [09-scripts-and-learning.md](../references/09-scripts-and-learning.md) |
| 10 | `music` | 🎵 Videos Musicales (MV) | 22 repos | [10-music-videos.md](../references/10-music-videos.md) |
| 11 | `reverse` | 🔍 Flujo de Ingeniería Inversa de Video | Motor integrado | [11-video-reverse-workflow.md](../references/11-video-reverse-workflow.md) |
| 12 | `taxonomy` | 🧠 Taxonomía de 11 Clases y Audio | Norma integrada | [12-visual-taxonomy-and-audio.md](../references/12-visual-taxonomy-and-audio.md) |
| 13 | `videomd` | 📋 Extracción de Prompts y `VIDEO.md` | Norma integrada | [13-videomd-prompt-and-remake.md](../references/13-videomd-prompt-and-remake.md) |
| 14 | `replication` | 🛡️ Reglas Estrictas de Replicación | Basado en Popost | [14-popost-strict-replication-rules.md](../references/14-popost-strict-replication-rules.md) |
| 15 | `prompts` | 🎯 Plantillas de Prompts de Replicación | Basado en Popost | [15-popost-remake-prompts-and-templates.md](../references/15-popost-remake-prompts-and-templates.md) |

---

## Instalación Rápida y Uso

```bash
# Gemini / Antigravity / Muse / Estándar .agents
git clone https://github.com/zhenbai123/GPT-code-video-skills.git ~/.agents/skills/video-code-studio

# Claude (Claude Code / Claude Desktop)
git clone https://github.com/zhenbai123/GPT-code-video-skills.git ~/.claude/skills/video-code-studio

# GPT (Codex CLI)
git clone https://github.com/zhenbai123/GPT-code-video-skills.git ~/.codex/skills/video-code-studio
```

> Doubao Work (豆包工作), Qwen, MiniMax y Kimi también admiten cargar directamente `SKILL.md`, los 16 manuales de referencia (`00`–`15`) y los scripts de Python sin dependencias.

### Comandos CLI con Cambio de Idioma (`zh-CN` / `zh-TW` / `en` / `es` / `ru` / `ja`)

```bash
# Buscar en los 662 skills en español
python3 scripts/query_skills.py --stats --lang es
python3 scripts/query_skills.py -c story --safe-only -n 15 --lang es

# Ingeniería inversa de video -> VIDEO.md + report.html interactivo (con selector de 6 idiomas)
python3 scripts/reverse_video_probe.py decompose ref.mp4 -o out/ref --lang es
python3 scripts/reverse_video_probe.py summary out/ref --lang es
python3 scripts/reverse_video_probe.py apply-review out/ref --by agent --lang es
python3 scripts/reverse_video_probe.py moments ref.mp4 -o out/ref --start 5.0 --end 7.0 --every 0.1 --slow 0.25
python3 scripts/reverse_video_probe.py remake out/ref
python3 scripts/reverse_video_probe.py pdf out/ref
python3 scripts/reverse_video_probe.py memory set lang es
```

---

## Atribuciones y Licencia

- **Catálogo de 662 skills y benchmarks** recopilados de [zhuyansen/awesome-claude-video-skills](https://github.com/zhuyansen/awesome-claude-video-skills) y [Agent Skills Hub](https://agentskillshub.top/best/claude-video-skills/).
- **Reglas estrictas de replicación** destiladas de [PopostAI/popost](https://github.com/PopostAI/popost) (ver [NOTICE](../NOTICE)).
