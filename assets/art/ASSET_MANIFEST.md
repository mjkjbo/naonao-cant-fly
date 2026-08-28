# 《闹闹不会飞》MVP视觉素材清单

> 素材包版本：v0.1  
> 生成方式：OpenAI内置 `image_gen`  
> 基准风格：日式手绘动画电影质感 × 东方天宫幻想 × 温暖田园冒险  
> 更新日期：2026-08-27

## 1. 使用状态

这是一套用于MVP原型与首轮视觉整合的基础素材包，已覆盖：

- 闹闹角色母版及5组状态动画表
- 3种山峰、3种石柱、3种乌云
- 火球、雷电、风火轮动态状态
- 竖屏天宫背景、天空底图和透明前景气氛层
- 标题、UI组件、分数字体和反馈特效

当前素材可以支持MVP开发和试玩，但AI生成图片不包含真正的分层绘画源文件。角色母表已生成30张独立运行时帧，避免非等宽排布造成邻帧串入。正式商业发布前仍需美术完成角色一致性复核、动画节奏修整、边缘清理、图集优化和授权归档。

## 2. 目录结构

```text
assets/art/
├─ character/
│  └─ naonao/
│     ├─ player_naonao_pose_sheet_v01.png
│     └─ animations/
│        ├─ player_naonao_idle_sheet_v01.png
│        ├─ player_naonao_fly_up_sheet_v01.png
│        ├─ player_naonao_fall_sheet_v01.png
│        ├─ player_naonao_hit_sheet_v01.png
│        └─ player_naonao_dead_fall_sheet_v01.png
├─ obstacles/
│  ├─ static/obstacle_static_set_v01.png
│  └─ dynamic/
│     ├─ obstacle_fireball_additive_states_v01.png
│     ├─ obstacle_lightning_states_v01.png
│     └─ obstacle_wind_fire_wheel_states_v01.png
├─ environment/
│  ├─ composite/bg_gameplay_day_composite_v01.png
│  ├─ sky/bg_sky_day_v01.png
│  ├─ foreground_fx/bg_foreground_fx_strip_v01.png
│  ├─ cloud_sea/
│  ├─ far_mountains/
│  └─ mid_palace/
├─ ui/
│  ├─ ui_title_logo_v01.png
│  ├─ ui_components_sheet_v01.png
│  └─ ui_score_digits_sheet_v01.png
├─ vfx/vfx_feedback_sheet_v01.png
└─ source/
   ├─ generated_raw/
   └─ prompts/MVP_IMAGEGEN_PROMPTS_V01.md
```

角色运行时帧位于 `assets/resources/art/player/<state>/`，由 `tools/split_player_animation_frames.py` 从上述5张母表可重复生成。
3种石柱运行时帧位于 `assets/resources/art/obstacles/pillar/`，由 `tools/split_pillar_obstacle_frames.py` 从静态障碍母表提取，避免上一行山峰碎片串入。

`source/generated_raw` 仅用于追溯生成过程，不应导入Cocos Creator运行时资源。部分原始版本带有烘焙棋盘格或失败的透明通道，已明确使用 `_raw` 或 `_failed_alpha` 后缀。

## 3. 命名规则

```text
<category>_<subject>_<state-or-purpose>_v<version>.png
```

- 文件和目录只使用小写英文、数字和下划线。
- `player_`：玩家角色。
- `obstacle_`：可碰撞障碍。
- `bg_`：背景与视差层。
- `ui_`：界面、标题和分数。
- `vfx_`：视觉反馈特效。
- `sheet`：包含多个可切分帧或组件。
- `states`：由逻辑状态机选择，不一定连续逐帧播放。
- `additive`：需要加色混合材质。
- 版本使用 `v01`、`v02`，不使用 `final`、`new`、`最终版`。

## 4. 运行时素材

| 文件 | 尺寸 | 透明 | 切分 | 用途 |
|---|---:|---:|---|---|
| `character/naonao/player_naonao_pose_sheet_v01.png` | 2172 × 724 | 是 | 5格横排，手动Trim | 角色身份和5种状态母版 |
| `character/naonao/animations/player_naonao_idle_sheet_v01.png` | 2103 × 748 | 是 | 6格横排 | Ready待机循环 |
| `character/naonao/animations/player_naonao_fly_up_sheet_v01.png` | 2172 × 724 | 是 | 6格横排 | 单次点击扑飞反馈，可短循环衔接 |
| `character/naonao/animations/player_naonao_fall_sheet_v01.png` | 2172 × 724 | 是 | 6格横排 | 停止点击后的下落循环 |
| `character/naonao/animations/player_naonao_hit_sheet_v01.png` | 2172 × 724 | 是 | 6格横排 | 受击一次性动画 |
| `character/naonao/animations/player_naonao_dead_fall_sheet_v01.png` | 2172 × 724 | 是 | 6格横排 | 失败翻滚一次性动画 |
| `obstacles/static/obstacle_static_set_v01.png` | 1285 × 1224 | 是 | 3 × 3近似网格 | 上排山峰、中排石柱、下排乌云 |
| `obstacles/dynamic/obstacle_fireball_additive_states_v01.png` | 2172 × 724 | 否，黑底 | 4格横排 | 预警、紧凑、拖尾、消散；使用Additive |
| `obstacles/dynamic/obstacle_lightning_states_v01.png` | 2172 × 724 | 是 | 5格横排 | 平静、闪烁、预警、落雷、残光 |
| `obstacles/dynamic/obstacle_wind_fire_wheel_states_v01.png` | 2172 × 724 | 是 | 4格横排 | 风火轮状态；推荐选一帧后程序旋转 |
| `environment/composite/bg_gameplay_day_composite_v01.png` | 941 × 1672 | 否 | 不切分 | MVP直接使用的9:16完整天宫背景 |
| `environment/sky/bg_sky_day_v01.png` | 940 × 1672 | 否 | 不切分 | 独立天空底图或主界面底图 |
| `environment/foreground_fx/bg_foreground_fx_strip_v01.png` | 1983 × 793 | 是 | 整体或手动拆分 | 花瓣、叶片、薄云和小浮石前景层 |
| `ui/ui_title_logo_v01.png` | 2020 × 779 | 是 | 不切分 | 精确标题“闹闹不会飞” |
| `ui/ui_components_sheet_v01.png` | 1271 × 1238 | 是 | 3 × 3近似网格 | 按钮三态、结算卷轴、图标框、手势、声音、震动、暂停 |
| `ui/ui_score_digits_sheet_v01.png` | 2172 × 724 | 是 | 10格横排 | 0～9分数字体 |
| `vfx/vfx_feedback_sheet_v01.png` | 1536 × 1024 | 是 | 3 × 2，每格512 × 512 | 得分、云圈、气流、冲击、眩晕星、火花 |

## 5. Cocos Creator导入建议

### 5.1 通用

- 初次导入关闭自动图集，先确认切分、锚点和边缘。
- 切分后对每个SpriteFrame启用Trim，但同一动画必须统一逻辑锚点。
- 动画表并非所有图片都能整除帧数，应按可见间隔手动切分，不机械平均裁切。
- 角色锚点建议设在身体核心中心，不以耳尖包围盒中心为锚点。
- 碰撞体独立于SpriteFrame，不随耳朵和围巾变化。
- 验证后再决定动态图集、压缩格式和缩放等级。

### 5.2 动画播放建议

| 动画 | 初始帧率 | 循环 |
|---|---:|---:|
| Idle | 12 fps | 是 |
| FlyUp | 16 fps | 是 |
| Fall | 12 fps | 是 |
| Hit | 18 fps | 否 |
| DeadFall | 12 fps | 否 |

这些是首轮实现值，必须以真机观感调整。生成帧之间仍可能存在轻微比例或锚点漂移，切分后应在Cocos动画编辑器中逐帧校正位置。

### 5.3 动态障碍

- 火球使用黑底加色混合。材质应让黑色背景在渲染时消失，并在低端机验证过绘与色彩强度。
- 雷电不是连续动画：逻辑状态机选择平静、预警、Active和Residual帧；只有Active开启伤害碰撞体。
- 风火轮不需要四帧高速播放。推荐选择最稳定的一帧作为主体，由程序持续旋转节点；其他帧可用于轻微火焰变化。

### 5.4 背景

- MVP直接使用 `bg_gameplay_day_composite_v01.png` 作为不透明底图。
- `bg_foreground_fx_strip_v01.png` 作为独立透明近景层缓慢循环。
- `bg_sky_day_v01.png` 可用于主界面或后续真正分层背景的底层。
- `cloud_sea`、`far_mountains` 和 `mid_palace` 目录已预留。内置生成器未能稳定输出这些大面积柔边层的真实Alpha，因此不把失败文件放入运行时目录。
- 若后续必须实现完整五层视差，需要美术在PSD/Krita等源文件中分层绘制，或对原始概念层进行专业抠图和边缘修整。

## 6. 切分语义

### 6.1 静态障碍3 × 3

```text
mountain_a | mountain_b | mountain_c
pillar_a   | pillar_b   | pillar_c
cloud_a    | cloud_b    | cloud_c
```

建议切分后命名：

```text
obstacle_mountain_a
obstacle_mountain_b
obstacle_mountain_c
obstacle_pillar_a
obstacle_pillar_b
obstacle_pillar_c
obstacle_cloud_a
obstacle_cloud_b
obstacle_cloud_c
```

### 6.2 UI 3 × 3

```text
button_primary_normal | button_primary_pressed | button_primary_disabled
panel_result          | icon_frame             | tutorial_hold_gesture
icon_audio_on         | icon_vibration_on      | icon_pause
```

### 6.3 VFX 3 × 2

```text
vfx_score_burst | vfx_cloud_ring | vfx_ear_air_streaks
vfx_impact      | vfx_dizzy_star | vfx_fire_warning
```

## 7. 质量检查结果

- 所有标记为透明的运行时PNG已验证为32位ARGB，左上角Alpha为0。
- 天空与完整背景按设计为不透明RGB。
- 火球按设计为近纯黑底RGB，必须使用Additive材质。
- 标题文字已检查为“闹闹不会飞”，没有额外字符。
- 角色5组母表均为6帧横排；运行时使用统一512 × 384画布的30张独立透明帧。
- 源文件区与运行时目录已隔离。

## 8. 已知限制

- 角色动画是AI生成的帧级母版，邻帧串入已经通过独立帧流水线消除；仍可能存在局部线条和耳朵形变，需要美术清稿才能达到正式商用品质。
- 火球是加色混合资源，不是Alpha透明资源。
- 当前MVP使用完整合成背景 + 透明前景层，尚未实现真正的五层独立视差。
- 图集尚未针对微信小游戏包体和目标设备完成压缩优化。
- 未生成音乐和音效；音频属于独立制作任务，不应由视觉图片素材代替。

## 9. 提示词记录

完整的生成与透明修复提示词规范见：

[source/prompts/MVP_IMAGEGEN_PROMPTS_V01.md](source/prompts/MVP_IMAGEGEN_PROMPTS_V01.md)
