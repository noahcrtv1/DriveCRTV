# 严格视频复刻提示词模板库与系统提示词模块（融合 Popost 核心提示词工程）

> 本手册提炼并结构化整理了 [PopostAI/popost](https://github.com/PopostAI/popost) 在实际视频生产管线中用于驱动图像模型、视频模型与规划 LLM 的**核心提示词组装模块与防错校验规则**。
> 所有模块均提供**中英双语可直接复用模板**，配合 [14-popost-strict-replication-rules.md](./14-popost-strict-replication-rules.md) 使用，可大幅降低商品变形、跨镜换脸换衣、口型跑偏、乱加字幕水印与模型误解图层动画等常见翻车率。

---

## 一、提示词语言策略与上线前静态防坑自检

### 1. 提示词语言规则
- **默认跟随用户语言**：当目标图像/视频模型原生支持用户的语言（如中文模型或原生多语种模型）时，全套提示词、商品事实块、人物锁定句与对白指令统一用**用户语言**编写。
- **英文受限模型双语展示（`promptLanguage: "en"`）**：当目标模型仅稳定支持英文提示词时，实际发往模型的提示词用英文编写，但给用户审阅的输入确认单必须**并排给出忠实的中文对照翻译**。
- **固定 Token 严禁翻译**：参考图占位符（`@image1`、`@image2`）、角色 ID、商品 ID、文件名以及**引用的台词原文/商品印刷原文**在任何语言模式下都保持原样一字不改。

### 2. 发往视频模型前的 4 项静态自检（防踩坑清单）
在把任意视频 Prompt 发给生成模型前，逐条扫描以下高危模式（排除「不要字幕」「no watermark」这类否定句）：
1. **扫「图层拖拽词」**：若提示词同时包含「拖动/拖拽/拖移/`drag`/`reposition`」与「图层/编辑器/修图/选框/控制点/`editor`/`layer`/`selection box`/`transform handles`」→ **立刻拦截，改走代码分层合成**（见 `14` 手册红线 4）。
2. **扫「画面内包装词」**：若提示词正向要求「画中画/小窗/分屏/字幕/水印/花字/贴纸/角标/`picture-in-picture`/`pip`/`subtitles`/`captions`/`watermark`/`lower-third`/`on-screen text`」→ **立刻删掉**，改为要求干净全画幅，包装留给后期。
3. **扫「负面词引导物」**：商品不变项（`constant`）或画面约束中出现「不要泵头 / no pump / 不要盒子」时，模型反而容易把提到的词画出来 → **改写为正面描述**（如「瓶口是细长裸露尖嘴」）。
4. **扫「矛盾覆盖」**：换主体二创时，务必从原片描述中**彻底删净旧商品的颜色、标签、规格与卖点**，绝不要保留旧描述再在末尾硬拼一段新商品块！

---

## 二、模块 1：商品事实表与固定商品提示词块（Product Block）

只要镜头里出现用户的真实商品，**不要在每个镜头里临时用自己的话重新形容商品**，而是在 `prompt` 中只写「动作与景别」，再把由商品事实表生成的**固定同一份商品块**拼接到末尾（并附带全部经无脸核查的商品原图）。

### 1. 结构化商品事实表骨架（JSON）
```json
{
  "id": "flask",
  "names": ["Northwind", "保温杯", "水杯"],
  "pictures": [{ "file": "assets/product/flask-01.png", "no_face_confirmed": true }],
  "constant": [
    "带金属提环的平顶旋盖除正在拧开外全程保持盖紧",
    "正面竖排品牌文字始终保持居中清晰"
  ],
  "what":       { "value": "Northwind 500ml 不锈钢保温杯", "from": "user", "quote": "我的 Northwind 500ml 保温杯" },
  "label":      { "value": "NORTHWIND 500", "from": "picture" },
  "shape":      { "value": "直筒圆柱机身配短肩与平顶旋盖，高宽比约 3.5:1", "from": "picture" },
  "size":       { "value": "高约 24cm，直径约 7cm", "from": "picture" },
  "sizeAnchor": { "value": "略长于成年人手掌，单手握持时手指可环绕杯身", "from": "picture" },
  "colour":     { "value": "哑光深蓝杯身，拉丝银色不锈钢瓶盖与底座环", "from": "picture" },
  "material":   { "value": "哑光喷塑不锈钢", "from": "picture" },
  "parts":      { "value": "旋盖逆时针拧开后整体取下", "from": "picture" },
  "use":        { "value": "单手稳握杯身，另一手逆时针拧开瓶盖，对杯口饮用后拧紧", "from": "usage" },
  "quantity":   { "value": "1 个保温杯", "from": "picture" }
}
```

### 2. 固定商品提示词块模板（直接拼在动作 Prompt 之后）

**中文版（参考图模式）**：
```text
商品“{product_id}”：{@image1、@image2}是用户自己提供的商品图片。只从图片中取商品本身，图片里的其他内容（人物、背景、屏幕上的文字）一概不取。它是{what}。{无印刷写“它上面没有印任何文字。”；有印刷写“它上面印的文字，一字不差：‘{label}’。”}形状：{shape}。尺寸：{size}；{sizeAnchor}。颜色和材质：{colour}；{material}。部件：{parts}。用法：{use}。数量：{quantity}。每一帧都保持不变：{constant 列表以分号连接}。无论出现在哪里，从第一帧到最后一帧它都是这同一件物品，轮廓、比例、相对手和身体的大小、印刷文字、颜色、部件和数量都相同。
```
> 若采用真实商品原图作首帧（`firstFrame` 模式无参考图槽位），首句替换为：`商品“{product_id}”：就是本片段第一帧里的那件商品。`

**English Version (Reference-Image Mode)**：
```text
Product "{product_id}": {@image1 and @image2} are the user's own pictures of it. Take the product from them and nothing else that is in those pictures (a person, a background, text on a screen). It is {what}. {If none: "Nothing is printed on it." Else: 'Printed on it, exactly: "{label}".'} Shape: {shape}. Size: {size}; {sizeAnchor}. Colour and material: {colour}; {material}. Parts: {parts}. How it is used: {use}. Count: {quantity}. The same in every frame: {constant joined by "; "}. Wherever it appears it is this exact item from the first frame to the last, with the same outline, proportions, size against the hand and body, printed text, colours, parts and count.
```

---

## 三、模块 2：角色身份设定图 Prompt 与真人质感块（Cast & Natural-Human）

用于为跨镜头角色生成**干净的锁定身份参考图**，并在视频生成提示词中维持跨镜头一致的媒介风格与自然真人质感。

### 1. 角色身份参考图生成 Prompt（先出图，目视确认与原片创作者人脸不同后再用）

**中文版（头肩口播 / 全身通用）**：
```text
{口播用：按指定的视觉媒介和风格，生成一张干净的头肩角色身份肖像，脸部大、清晰可辨、对焦准确，纯色背景。｜全身用：按指定的视觉媒介和风格，生成一张干净的角色身份参考图，全身，脸部清晰可辨，中性光线，纯色背景。}
{角色外观描述}
视觉媒介：{medium，如“写实摄影 / 2D 赛璐璐动画 / 黏土 3D”，严禁跨媒介乱转}。
视觉风格：{style 列表}。
{若为真人写实追加：摄影级真人质感：一个有辨识度、可信的个体，面部有细微自然的不对称。健康、未经修饰的皮肤在当前景别下保留细小毛孔、细绒毛、轻微的肤色变化，以及与年龄相符的眼周和唇部纹理。这些细节在表情变化和不同镜头之间保持一致，皮肤的高光和阴影符合场景光线。保持选定的年龄和面部结构；不要美颜磨皮、蜡质皮肤、夸张的毛孔、额外的年龄感或凭空添加的明显瑕疵。}
形象类型：年龄感：{ageFeel}；身材比例：{build}；服装类别：{wardrobe}；气质和状态：{presence}；大致的面部风格：{facialStyle}。
{默认新建虚构角色：创造一个独特的虚构个体，有自己的面部结构和五官。描述给出的是形象类型，绝不是参考视频创作者的身份。不要复现真实的参考人物。除非用户要求改动，保持观察到的年龄感、身材比例、服装类别和状态，新身份改变的是面部身份，不是这些特征。}
不要文字、水印、拼贴或额外的人物。之后的所有镜头都保持这个身份。{若全片只有一套主造型追加：按视频中的造型：{look}。}
```

**English Version**：
```text
{Portrait: Create a single clean head-and-shoulders character identity portrait in the specified visual medium and style, with the face large, clearly readable and in focus, on a plain background. | Full-body: Create a single clean character identity reference in the specified visual medium and style, full body and a clearly readable face, neutral lighting and plain background.}
{role description}
Visual medium: {medium}. Visual style: {styles}.
{If photographic human: Photographic human realism: a distinctive, believable individual with subtle natural facial asymmetry. Healthy unretouched skin retains fine pores, fine facial hair, slight tonal variation and age-appropriate eye and lip texture at the visible shot scale. Preserve these details through expression changes and across shots, with physically plausible skin highlights and shadows under the scene lighting. Keep the selected age and facial structure; avoid beauty-filter smoothing, waxy skin, exaggerated pores, added age or invented prominent blemishes.}
Presentation archetype: age impression: {ageFeel}; body proportions: {build}; wardrobe category: {wardrobe}; presentation and energy: {presence}; broad facial style: {facialStyle}.
{Default new fictional cast: Invent a distinct fictional individual with their own facial geometry and features. The description specifies an archetype, never the identity of a reference creator. Do not reproduce a real reference person. Unless the user requests a change, retain the observed age impression, body proportions, wardrobe category and presentation energy.}
No text, watermark, collage, or additional person. Keep this identity for all subsequent shots. {Optional single-look: Dressed and styled for the video: {look}.}
```

### 2. 视频片段中的角色锁定附加句（Cast Lock Block）
- **中文**：`最后 {K} 张参考图是锁定的出镜人物。{role_id}：{description}。保持所描述的身份、脸、身材、发型和服装。表演时保持自然、非周期性的眨眼、呼吸与随重音变化的微表情和头部微动，避免僵硬微笑或机械点头。不要引入参考视频的创作者或别的演员。`
- **English**：`The final {K} reference image(s) are the locked cast. {role_id}: {description}. Preserve the described identity, face, build, hair and wardrobe. Use natural, non-repetitive blinks, breathing and subtle expression/head shifts following the words and emphasis; avoid a fixed smile or periodic nodding. Do not introduce a reference creator or a different actor.`

---

## 四、模块 3：同场拍摄（One Sitting）与通用跨镜锚点块

解决「参考图既想锁服装场景、又把每条片段的姿势景别吸成一模一样」的经典矛盾，并明晰**多张参考图之间的权重优先级**。

### 1. 同场造型与场所锚定块（Sitting Sentence）

**中文版**：
```text
@image{N} 是本片段所属的同一场拍摄：{shares，1-2句平实描述服装、配饰与环境}。其中提到的内容（每个人的造型、场所）按 @image{N} 中的样子保持{若同时传了人物身份图：，出镜人物图中的服装或发型不同时也以 @image{N} 为准；人物的脸以出镜人物图为准}。姿势、动作、景别和台词按本片段自己的描述，不按 @image{N}，图中的其他内容不要添加。{若同时含商品：商品以上面指明的商品图片为准，不以 @image{N} 为准。}
```

**English Version**：
```text
@image{N} shows the sitting this clip was filmed in: {shares}. Take what is named there (how each person looks, the place) from @image{N} as it shows it{if cast images attached: , even where the cast pictures show other clothes or hair; the faces stay those of the cast pictures}. The pose, the action, the framing and the words follow this clip's own description, not @image{N}, and nothing else is taken from it.{if product attached: The product follows its own pictures named above, not @image{N}.}
```

### 2. 无角色/无同场时的通用视觉锚点块（Anchor Sentence）
- **中文**：`@image{N} 是同一条视频另一个片段的一帧。本片段与它共有的内容（人物及其服装、商品、场所）要和图中完全一样；上面的描述没有要求的内容，不要从图中添加。{若含商品：商品以上面指明的商品图片为准，不以 @image{N} 为准。}`
- **English**：`@image{N} is a frame of another clip of the same video. Whatever this clip shares with it (a person and their clothes, a product, a place) looks exactly as it does there; add nothing from it that the description above does not ask for.{if product: The product follows its own pictures named above, not @image{N}.}`

---

## 五、模块 4：原生对口型、画外音时间线与禁配乐隔离块

用于让支持原生音频的视频模型（Seedance / Veo / Kling 等）精准按时间线说出目标台词、区分出镜对口型与画外音，并在需要外挂独立音乐轨道时保持干声环境干净。

### 1. 纯出镜对口型时间线块（On-Camera Native Dialogue）

**中文版**：
```text
对白：用{语言全称，如“中文普通话 / 粤语 / 美式英语”}原生说出，与画面同时录制并对好口型，{speaker}的嘴与台词完全同步。台词的时间线，从片段开始算起，单位为秒：{0.3-2.4 秒 host 说 "第一句精确台词"；2.8-5.1 秒 host 说 "第二句精确台词"}。这些时间之外没有人说话，两句台词之间嘴保持闭合。没有其他对白，没有旁白，没有字幕或屏幕文字，没有配音，也没有翻译后的语音。生成的语音就是最终音频，之后不会被替换。
```

**English Version**：
```text
Dialogue: native speech in {languageName, e.g. Mandarin Chinese / American English}, recorded with the picture and lip-synced, the mouth of {speaker} moving exactly with the words. Timeline of the lines, in seconds from the start of the clip: {0.3-2.4 s host says "Exact line 1"; 2.8-5.1 s host says "Exact line 2"}. Nobody speaks outside these times, and mouths rest closed between the lines. No other dialogue, no narrator, no captions or on-screen text, no dubbing and no translated speech. The generated speech is the final audio and is not replaced afterwards.
```

### 2. 含画外音 / 商品特写口播时间线块（Mixed / Offscreen Native Speech）

**中文版**：
```text
用{语言全称}按时间原生录制以下对白：{0.3-2.5 秒 host（画外，不出镜） 说 "里面是加厚抓绒内胆，保暖又轻便。"；2.9-4.8 秒 host（出镜，对口型） 说 "现在下单还有专属礼盒。"}。画外说话人的声音来自镜头后方，画面不出现画外说话人。出镜人物只在自己的台词时对口型，听对方时自然反应。没有额外对白、旁白、字幕或屏幕文字。
```

**English Version**：
```text
Record this native dialogue in {languageName}: {0.3-2.5 s host (off camera, heard only) says "..."; 2.9-4.8 s host (visible, lip-synced) says "..."}. Off-camera speakers are heard from behind the camera and are never shown in those lines. Visible speakers lip-sync only to their own lines and react naturally while listening. No extra dialogue, narrator, captions or on-screen text.
```

### 3. 独立音乐轨道时的「片段禁配乐」隔离句（`NO_MUSIC`）
当全片使用用户上传音乐或单独一条配乐轨时，给每条 AI 片段末尾附加上隔离句，防止生成杂乱背景乐撞车：
- **中文**：`本片段没有背景音乐，也没有配乐：只有场景的环境声、音效和对白。视频的音乐是单独的一条音轨。`
- **English**：`No background music and no score in this clip: only the ambient sound of the scene, its sound effects and any dialogue. The music of the video is a separate track.`

### 4. 商品特写画外音请求示例（完整组合参考）
```json
{
  "file": "assets/detail-liner.mp4",
  "seconds": 5,
  "aspect": "9:16",
  "cast": [],
  "products": ["jacket"],
  "sound": "speech",
  "prompt": "干净全画幅特写镜头：一双手在自然室内光下自然翻开夹克内侧展示内胆纹理，动作稳健清晰。同一位主讲人在画外用中文普通话自然讲解，音色与首条合格口播片段保持一致，伴随轻微布料摩擦声与拉链声。画面干净，无字幕、无贴纸、无画中画。",
  "speech": {
    "mode": "native",
    "language": "zh-CN",
    "lines": [
      { "speaker": "host", "text": "里面是抓绒内胆，保暖又舒服。", "offscreen": true }
    ]
  }
}
```

---

## 六、模块 5：模板填充规划系统提示词与纠错提示词（Plan & Repair）

当由 LLM 把新主题/新素材填入参考视频的镜头模板时，采用「**模型只填内容与位置、程序/表格管死时间轴**」设计，杜绝 LLM 胡编秒数和帧号：

### 1. 模板规划系统提示词（中文提炼版）
```text
你正在按固定模板复刻一条视频。模板已经锁定了每个镜头的结构、切点、转场与字幕节拍，你只负责填写每个镜头的内容与每拍台词：
1. 仅输出一个合法 JSON 对象，不加解释说明和多余包裹。
2. 严禁自行编造时间点或帧号；唯一允许的帧号字段是素材入点 "in"（按该素材自身帧率计数；不确定填 0；衔接上一镜同一素材填 "continue"）。
3. 只能使用“可用素材清单”中精确拼写的文件，绝不凭空编造文件路径。
4. 每拍台词必须严格遵守该拍字数预算，且读起来是完整连贯的自然句；字数超限时宁可精简次要细节、保留核心卖点，绝不硬塞或截成病句。
5. 标为 on-camera 的节拍由出镜片段人物原生说出，标为 narration 的节拍走画外音，严禁错配；不照抄原片无法兑现的促销承诺或原片自身数据。
6. 严格保留原片的视觉媒介、渲染质感、运镜路径、揭示机制与转场载体；素材暂缺或单次生成失败绝不构成把电影感/人物镜头降级为扁平文字卡或简陋几何图形的理由。
```

### 2. 结构化自动纠错提示词（Repair Prompt）
```text
上一轮规划结果存在 {N} 处明确问题。请仅修正以下条目，其余已通过内容保持不变，重新输出完整 JSON 对象：
- {位置，如 shots[2].footage}：{具体冲突原因}。允许取值：{allowed}。修正方式：{fix}。
```

---

## 七、模块 6：付费前「一次性输入确认单」与终验 `NOTES.md` 模板

### 1. 付费前一次性输入确认单（发给用户一次拍板，不逐条打扰）
```markdown
### 复刻生产前确认单（确认后开始执行）

#### 1. 费用与规格总览
- **视频/图像模型**：`<模型名称 (model_id)>`，分辨率 `720p/1080p`，画幅 `9:16`，计费方式 `按秒/按张`
- **计划生成清单**：共 `X` 条视频片段（合计 `Y` 秒，例如「1 条 8s 片段用于 7.5s 成片」）+ `Z` 张设定图
- **预估费用与修复预留**：基础 `A` + 修复预算 `B` = 总上限 `C`
- **音乐与声音方案**：`原生片段音频 / 用户提供音乐 / 保留无台词原片音乐 / 无配乐`

#### 2. 商品与角色事实确认（请核对推断项，有误直接指出）
- **实图 vs 生成分配**：镜头 `#2, #5` 直接使用您的真实商品原图做合成动效；镜头 `#1, #3, #4` 附带您的 `N` 张商品原图（均已目视确认无他人人脸 / 已矩形裁切）生成。
- **看图/常识推断事实（非您原话）**：`标签: ...；尺寸: ...；颜色材质: ...；用法: ...`（确认无误或直接纠正）
- **人物与同场规划**：角色 `host`（全新虚构身份，非原片创作者），共 `1` 场同场拍摄 `studio`（已附定妆图/角色描述）。

#### 3. 将实际发送的完整提示词（英文模型附中文对照）
- **片段 1 (`assets/take-1.mp4`, 8s, 含商品 `["flask"]`, 同场 `studio`)**：
  - 提示词全文：`...`
  - 原生台词：`0.3-2.6s "..."` / `3.0-6.2s "..."`
```

### 2. 严格复刻终验交付报告模板（`NOTES.md`）
```markdown
# 严格复刻交付与验收报告（NOTES.md）

## 1. 交付产物与基础校验
- **成片文件**：`final.mp4`（分辨率 / 帧率 / 时长 `Xs`，相对原片 `Ys` 误差 `±Z%`）
- **总体状态**：`accepted`（已全部通过） / `draft-with-gaps`（草稿，含以下未解项并已获用户确认）

## 2. 商品保真核验记录（若含商品）
- **用户原图**：共 `N` 张（其中 `M` 张经纯矩形裁切去人脸），100% 附带至每条含商品请求。
- **镜头承载方式**：实图合成镜头 `#2, #5`；AI 参考图生成镜头 `#1, #3, #4`。
- **目视核验结果**：逐片段及成片首/中/尾帧均与原图对比 8 项通过（或记录重生成/回退实图替换明细）；未确认的推断事实：`无 / 列表`。

## 3. 人物、同场与口播实测记录
- **人物与同场审片**：各 `sitting` 横向对比通过；所有人物展示小窗已单独放大确认头肩完整。
- **原生口播 ASR 与唇动核查**：全部口播片段实说词匹配 `≥80%`，无漏句/重播/半词硬切（如存在模型偶发吞字/音色偏差，如实写明秒段与现象）。

## 4. 切口、转场、字幕与音频总结
- **切口（`join`）与转场**：全部切点及自定义转场均已正常播速视听复核。
- **字幕可读性**：最小字高 `≥1.8%` 画高，背景对比度清晰。
- **音频归属**：原片 `speech-kind` 为 `...`；成品音轨构成（原生口播 / 画外音 / 演示声 `exhibit` / 音乐来源 / 音效数量）。

## 5. 与原片差异及未恢复项（`notRecovered`）
- **未恢复项与复刻假设**：（逐条列出原片看不清/未测出项及替代方案，不隐瞒）
- **保留差异与正当理由**：（仅列「原片缺失 / 工具局限且已告知 / 用户要求 / 无人物抠像改置旁侧」等客观理由）
```
