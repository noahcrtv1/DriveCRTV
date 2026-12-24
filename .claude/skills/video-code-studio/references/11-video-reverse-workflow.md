# 视频逆向拆解与提示词反推主流程（内置零依赖引擎规范）

> 本手册定义本技能包内置的**端到端视频逆向工程与提示词反推工作流**，完全依托内置零依赖脚本 [reverse_video_probe.py](../scripts/reverse_video_probe.py)（仅需系统 `python3` + `ffmpeg`/`ffprobe`）与多模态 Agent 视觉复核协同完成，在 **GPT、Claude、Gemini、Muse、豆包工作、千问、MiniMax、Kimi** 全平台均可直接落地，无需安装任何外部逆向 CLI。

---

## 一、逆向工程六大核心任务

当用户提供一条参考视频，要求「**反推视频提示词 / 拆解怎么做的 / 判断是不是 AI / 拉片复刻 / 抓魔术或高光瞬间 / 做同款二创**」时，必须系统回答以下 6 个维度：

1. **底层画面来源判定（11 大分类 + 7 类 AI 二次加工）**
   - 逐镜头从 11 类中判定：`live_action`（实拍）/ `film_footage`（影视片段）/ `ai_video`（AI 视频）/ `avatar`（数字人）/ `cg_3d`（3D 渲染）/ `anim_2d`（2D 动画）/ `stop_motion`（定格动画）/ `code_render`（代码模板渲染）/ `screen_capture`（录屏截图）/ `still_motion`（静态图推拉）/ `static_hold`（静帧）。
   - 若底层为实拍/定格，进一步核查是否经过 AI 二次加工（换脸、对口型、风格化重绘、AI 换装、抠像换背景、物体增删、美颜），记入 `ai_edits`（完整判别规则见 [12-visual-taxonomy-and-audio.md](./12-visual-taxonomy-and-audio.md)）。
2. **后期叠加层（剪辑包装）拆解**
   - 逐句字幕（起止时间轴、颜色、描边、底框、关键词高亮、入场动效）、花字、标题、章节牌、物体跟随标签、贴纸 / GIF / 表情包 / 画中画、常驻图层（角标、免责声明），以及哪些音效精准卡在文字弹出或贴纸出现上。
3. **用户真实素材 vs 参考素材严格区分**
   - **真实素材（嵌入像素）**：实拍片段、真实照片、网页/App 截图、录屏、版式内嵌播放片段 → 复刻时必须由用户提供原文件，**严禁写成「用 AI 生成」**。
   - **参考素材（生成依据）**：AI / 3D 画面里出现的商品、Logo、人物 → 记为复刻时要准备的参考图（`@图片N`）。
4. **声音全轨拆解、波形卡点与来源判别**
   - 自动生成带红线切点标注的音轨波形图 `audio.png`，估算 BPM 与切镜卡点率、检测静音停顿，并进一步拆清人声（TTS / AI 原生 / 真人、音色、语气）、BGM（风格 / BPM / 调性 / 段落 / 来源：AI 歌还是现成曲库）、音效（精确时间点 → 对应画面事件）。
5. **实拍镜头的拍摄、布光、调色与剪辑参数**
   - 景别、机位角度、手持/支架、正常/慢动作/延时；主光方向/软硬/光比/色温、补光/轮廓光/环境实用光源与户内外标注；调色风格（自然、青橙、日系、胶片、黑白、暗调）；跳剪、推近切、B-roll 插入节奏与器材清单。
6. **可视化报告、反推提示词与可执行本地复刻**
   - 自动产出四层省 Token `VIDEO.md` 拆片包 + 一体化离线网页报告 `report.html`（支持一键导出 `report.pdf`）。
   - 按镜头或合并后的生成单元，反推出可直接用于主流 AI 视频模型的中英双语提示词、用于代码渲染镜头（Canvas / Remotion / HyperFrames / Three.js）的精确 `@帧号` 动效与色板规格，并支持本地按原时间线无损组装复刻成片（模板见 [13-videomd-prompt-and-remake.md](./13-videomd-prompt-and-remake.md)）。

> **第一性原则**：每个结论都必须有画面或测量证据支撑；确定不了时如实标注「**待确认（倾向 X，约 Y%）**」并说明缺失证据，绝不编造确定答案。

---

## 二、内置全流程标准命令（零外部依赖，开箱即用）

所有子命令均由内置脚本 `scripts/reverse_video_probe.py` 原生提供：

```bash
PROBE=.claude/skills/video-code-studio/scripts/reverse_video_probe.py

# ⓪ 读取/记录长期偏好与历史纠错记忆（保存在 ~/.video-code-studio/memory.json）
python3 "$PROBE" memory show
python3 "$PROBE" memory set default_model seedance-2.5
python3 "$PROBE" memory set lang zh

# ① 一键全量拆解：元数据/转码/AIGC取证 + 智能切镜 + 逐镜像素/重复帧/色板取证
#    + 音频波形 audio.png 与 BPM 卡点 + 故事板 + 逐镜首中尾三联图/首尾帧
#    + 4层 VIDEO.md 拆片包 + review_tasks/answers + 可视化网页 report.html
python3 "$PROBE" decompose ref.mp4 -o out/ref
# 针对细微快剪可调低切镜阈值（默认 0.30）：
python3 "$PROBE" decompose ref.mp4 -o out/ref --scene-threshold 0.22

# ② 打印极省 Token 的全片精简摘要（约 400 Token，一眼看清待复核镜头）
python3 "$PROBE" summary out/ref

# ③ 多模态 Agent 看图复核并写回融合：
#    先读 out/ref/VIDEO.md -> 看 storyboard.jpg 与 shots/shot_XXX.jpg -> 填写 review_answers.json
#    运行 apply-review 自动按融合规则更新 breakdown.json、VIDEO.md、video/*.md 与 report.html！
python3 "$PROBE" apply-review out/ref --by agent

# ④ 特殊时刻（魔术揭秘 / 剧情反转 / 动作高潮 / 穿帮）高密抽帧图解 + 0.25x 慢放短片
python3 "$PROBE" moments ref.mp4 -o out/ref --start 5.0 --end 7.2 --every 0.1 --slow 0.25

# ⑤ 本地零成本复刻组装：自动重建静图推拉镜头 + 把新生成的镜头(remake/mine.json)按原时间线拼回并合入原音轨
python3 "$PROBE" remake out/ref

# ⑥ 一键导出可打印 PDF 报告（自动调用本机 Chrome/Chromium/Edge）
python3 "$PROBE" pdf out/ref
```

### 省 Token 逐层阅读协议
1. 先跑 `summary out/ref` 或读 `out/ref/VIDEO.md`（约 1–2k Token），90% 宏观问题到这里就能回答；
2. 需要逐镜分析时读 `video/timeline.md`（一行一镜，键名带 `~` 为推断，不带为画面客观所见）；
3. 核实某一镜时再打开 `video/shots/00X.md` 与 `shots/shot_00X.jpg`（三联关键帧），切勿直接把庞大的 `breakdown.json` 贴进对话；
4. 写纯代码复刻时重点读 `video/rhythm.md`（精确帧号 `@N`、每 0.5s 画面变化曲线与主色板 Hex）。

---

## 三、看图复核规则与证据融合准则（核心防误判机制）

### 1. 没看过画面，绝不替工具下「实拍 vs AI」定论
帧率、噪声、设备元数据都能被插帧、转码、手机重导出改写。如果当前 Agent **无法看图**：
- 禁止仅凭像素统计（用色数、平坦块、噪声值）推翻工具判断——盲猜极易把 AI 铅笔素描误判成白底版式卡、把玻璃质感 3D 误判成代码界面。
- 回复开头必须坦诚告知用户「未经过视觉看图复核，无法确认实拍还是 AI」，只汇报时间轴切点、元数据（AIGC 标识 / 平台转码标记）、音轨响度/BPM 与待确认镜头。

### 2. 多来源证据融合优先级（`apply-review` 内置执行）
- **强确定性硬证据**：规律的 `24→30` 重复帧（约 14%–28% 重复帧）、原生 `≥48fps` 高帧率 + 拍摄设备元数据、GB 45438 `AIGC` 隐式标识（`Label=1`）。
- **视觉看图绝对优势领域**：`anim_2d`（2D 动画）、`stop_motion`（定格动画）、`film_footage`（影视片段）像素统计无法直接识别，必须以看图判断为准；同时 3D 渲染 vs 代码动效 vs 录屏的区分以看图为准。
- **平台二次转码视频（微信 / 抖音 / TikTok 下载件）**：若元数据含 `Tencent CAPD MTS`、`Wxmm_`、`vid:v...` 等转码痕迹，**传感器噪声证据失效**（不可因「无噪点」就判 AI）。此时以「是否有 `24→30` 重复帧 + AIGC 标识 + 看图核验真手/真文字/物理合理性」综合判断；若同时存在规律 `24→30` 重复帧与 AIGC 标识，即使看图未见明显破绽也不可改判为实拍，最多写「倾向 AI，实拍待确认」。
- **单镜头原片防误杀（反方证据原则）**：对只有一个连续镜头、无 AIGC 标识、无 `24→30` 重复帧的写实或手作质感视频（定格动画、俯拍生活片、微缩模型），在找到明确 AI 破绽（手指/牙齿畸变、文字乱码、纹理沸腾闪烁、物理错误）前，**严禁给出高置信 AI 判定**，必须同时列出正反两方证据且置信度不超过 70%。

### 3. 特殊时刻抓帧揭秘（魔术 / 反转 / 高光 / 穿帮）
当用户要求分析魔术手法、剧情反转、卡点高潮或穿帮瞬间时：
1. 先通读台词与故事板定大致秒段，运行 `moments` 命令以 `0.05s–0.1s` 步长生成高密网格图与 `0.25x` 慢放短片。
2. 固定定位 4 个关键状态帧：**初始状态 → 手法/触发瞬间 → 变化瞬间（常早于镜头亮出或人物惊呼）→ 观众/角色反应**。
3. 用 3–6 步写清「画面看得见的客观变化」「推测的底层手法」「为什么观众第一眼没发现」，并写入 `video/moments.md`。

---

## 四、绝对不可违背的五条红线

1. **不要只凭画风判断**：卡通 3D 风格既可能是 AI 视频，也可能是 Blender 渲染，必须核查形变、纹理闪烁与几何稳定性。
2. **不要把代码渲染画面里的文字算成「后期叠加层」**：在 Remotion / HTML / Canvas 渲染镜头中，排版文字本身就是底层画面。
3. **不要把用户的真实素材写成「可用 AI 生成」**：实拍、真实产品照、真实界面截图/录屏必须在素材清单中单列。
4. **不要把元数据缺失当成「不是 AI」的证据**：社交媒体平台转码几乎总会清除原始编码器与 AIGC 元数据。
5. **不要在用户明确确认费用前调用任何收费视频/图像生成 API**。
