# 《闹闹不会飞》MVP ImageGen提示词记录 v0.1

> 执行模式：OpenAI内置 `image_gen`  
> 用途分类：`stylized-concept`、`logo-brand`、`background-extraction`  
> 参考图角色：`docs/references/闹闹不会飞原.png`  
> 更新日期：2026-08-27

## 1. 公共美术方向

```text
Original hand-painted 2D mobile game art; watercolor and gouache texture;
soft irregular deep-brown linework; warm pastoral Eastern sky-fantasy;
warm daylight from upper left; clear readable silhouette at small mobile size.
Use project images only as character, palette, brushwork and world references.
Do not imitate any named artist or existing film.
No trademark, no watermark, no unrelated text.
```

## 2. 闹闹角色母版

```text
Use case: stylized-concept
Asset type: production-ready 2D mobile game character pose sheet
Subject: one consistent golden-yellow puppy named Naonao, huge soft ear-wings,
small black nose, expressive dark eyes, short legs and tail, brick-red scarf.
Poses: idle hover; powered flight upward; free fall; impact squash; defeated tumble.
Composition: five isolated full-body side-view poses, all facing right, one horizontal strip.
Palette: golden fur #EFB63B, ochre shadows, scarf #A94632.
Constraints: genuine transparent alpha; same identity and proportions in all poses;
no scenery, floor, cast shadow, labels or extra characters.
```

## 3. 闹闹动画表

公共要求：

```text
Use case: stylized-concept
Asset type: 2D mobile game character animation sprite sheet
Input: approved Naonao pose sheet as identity anchor.
Composition: six consecutive frames in one horizontal row, equal cells,
same character scale and anchor, full body visible, all facing right.
Constraints: genuine transparent alpha; exact same character and scarf;
smooth frame progression; no background, checkerboard, text or watermark.
```

状态差异：

- `idle`：身体轻微浮沉、眨眼、耳朵完成一次慢拍，首尾循环。
- `fly_up`：身体向右上倾斜、耳朵完成一次强力扑动，围巾向左飘，首尾循环。
- `fall`：身体逐渐向下倾斜、耳朵被气流托起、表情紧张。
- `hit`：预备、挤压、耳朵压缩、星星、回弹，一次性播放。
- `dead_fall`：受惊后顺时针翻滚、耳朵下垂、围巾跟随，一次性播放。

## 4. 静态障碍

```text
Use case: stylized-concept
Asset type: 2D game static obstacle sheet
Composition: strict 3-by-3 grid.
Top row: three floating mountain variants with moss, grass and tiny flowers.
Middle row: three ruined ivory celestial pillars with cloud motifs, cracks and moss.
Bottom row: three deep blue-gray storm clouds with concentrated lower edges.
Constraints: genuine transparent alpha; each sprite isolated; no labels or scenery;
clean collision silhouettes; decorative plants and mist do not imply collision.
```

## 5. 火球

透明生成和两轮背景提取未能稳定输出真实Alpha，最终采用Additive版本：

```text
Use case: stylized-concept
Asset type: additive-blend 2D game fireball sprite sheet
States: warning sparks; compact active fireball; stretched active fireball with left trail;
fading embers.
Style: hand-painted watercolor and gouache; pale-yellow core; orange-red flame;
restrained glow and crisp readable shapes.
Composition: four evenly spaced horizontal cells.
Constraints: pure solid black #000000 canvas for additive blending;
no checkerboard, gray, white, text, smoke, scene or watermark.
```

## 6. 雷电

```text
Use case: stylized-concept
Asset type: lightning hazard state sheet
States: calm dark-blue storm cloud; internal warning glow; pale vertical warning path;
active blue-white lightning bolt; fading residual glow.
Composition: five isolated horizontal cells, consistent scale.
Constraints: genuine transparent alpha; warning and active states unmistakably different;
only active bolt looks dangerous; no full-screen flash or scenery.
```

## 7. 风火轮

```text
Use case: stylized-concept
Asset type: wind-fire-wheel state sheet
Subject: original antique bronze-gold celestial wheel, rounded cloud-and-flame spokes,
four balanced spokes, orange-red outer flames.
Composition: four front-view phases in one horizontal row.
Constraints: genuine transparent alpha; identical size and design;
original mythology-inspired design, not copied from any franchise.
```

## 8. 天空与完整背景

天空底图：

```text
Use case: stylized-concept
Asset type: opaque portrait game sky layer
Composition: 9:16, open central corridor, deep sky blue at top, light cyan below,
warm upper-left sunlight, only faint high clouds.
Constraints: opaque; no mountains, buildings, characters, text or watermark.
```

MVP完整背景：

```text
Use case: stylized-concept
Asset type: opaque portrait mobile-game gameplay background
Scene: blue sky, warm sunlight, distant warm-white cloud sea,
small desaturated floating immortal mountains, restrained ivory and dark-red
celestial palace silhouettes in far middle distance.
Composition: portrait 9:16; central flight corridor and left-center character area
remain open and low contrast; no foreground gameplay obstacles.
Constraints: opaque; no text, logo, watermark or character.
```

## 9. 前景气氛层

```text
Use case: stylized-concept
Asset type: transparent foreground parallax strip
Elements: sparse pale cloud wisps, tiny pink and white petals, olive leaves,
very small soft-focus floating pebbles and subtle curved wind strokes.
Composition: wide and low density; keep flight corridor open.
Constraints: genuine transparent alpha; decorative, softer than hazards;
no large rocks, dense fog, text or watermark.
```

## 10. 标题

```text
Use case: logo-brand
Asset type: transparent game title logo
Text verbatim: "闹闹不会飞"
Typography: large rounded playful hand-painted Chinese characters,
warm cream-gold fill, deep-brown outline, soft warm shadow,
tiny abstract ear-wing and cloud accents.
Constraints: render exactly the five characters once; genuine transparent alpha;
no subtitle, English, extra text, character illustration or copied lettering.
```

## 11. UI组件

```text
Use case: stylized-concept
Asset type: 2D game UI component sheet
Composition: strict 3-by-3 grid.
Row 1: primary button normal, pressed, disabled.
Row 2: scroll result panel, cloud-framed icon button, hold tutorial hand gesture.
Row 3: sound-on, vibration-on, pause icons.
Style: warm-white cloud and paper forms, restrained red-gold accents,
deep-brown readable icon shapes.
Constraints: genuine transparent alpha; no baked words or numbers;
no glassmorphism, neon, modern metal or watermark.
```

## 12. 分数字体

```text
Use case: stylized-concept
Asset type: score numeral sprite sheet
Text verbatim: "0 1 2 3 4 5 6 7 8 9"
Typography: rounded chunky numerals, warm cream-white fill,
deep-brown outline, subtle warm-gold shading.
Composition: one horizontal row, exact ascending order, equal baseline and height.
Constraints: genuine transparent alpha; exactly one of each digit; no extra text.
```

## 13. 反馈特效

```text
Use case: stylized-concept
Asset type: game feedback VFX sheet
Composition: strict 2-by-3 grid.
Effects: golden score burst; white cloud-ring puff; pale ear-flap air streaks;
ochre impact burst; dizzy stars; orange fire warning sparks.
Constraints: genuine transparent alpha; low particle count; no realistic smoke,
lens flare, neon, character, scene, labels or watermark.
```

## 14. 透明修复模板

```text
Use case: background-extraction
Input images: Image 1 is the only edit target.
Primary request: Remove only the baked gray-and-white checkerboard background
and replace it with genuine transparent alpha.
Constraints: preserve every foreground sprite exactly: design, pose, expression,
colors, texture, size, position, spacing, count and grid; preserve soft edges;
no halos; no crop; do not redraw, add, remove or rearrange content.
```

## 15. 生成记录说明

- 成功透明提取：角色母版、5组角色动画、静态障碍、风火轮、UI、数字、标题、VFX、前景气氛。
- 初次即成功透明：雷电状态表。
- 火球：透明提取不稳定，最终使用黑底Additive方案。
- 云海、远山、宫殿宽幅分层：大面积柔边Alpha提取不稳定，原始结果保存在 `source/generated_raw`，MVP改用完整合成背景。
