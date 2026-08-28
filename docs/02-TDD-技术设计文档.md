# 《闹闹不会飞》技术设计文档（TDD）

> 文档版本：v0.1  
> 状态：MVP技术基线  
> 目标平台：微信小游戏  
> 引擎：Cocos Creator 3.8.8  
> 更新日期：2026-08-27

## 1. 技术目标

- 以最小工程复杂度完成稳定的MVP闭环。
- 保证飞行与碰撞逻辑独立于帧率。
- 保证障碍随机可验证、可复现、可调参。
- 支持连续重开，不产生监听器、节点或内存泄漏。
- 将微信API隔离在平台适配层，便于浏览器预览和自动测试。
- 资源和逻辑结构为后续增加障碍、皮肤和排行榜保留扩展点，但不提前建设无需求系统。

## 2. 技术边界与假设

- 使用TypeScript。
- 使用Cocos Creator 3.x的2D节点、UI、动画、碰撞能力。
- 采用竖屏，设计分辨率750 × 1334。
- MVP使用本地存储，不依赖业务服务器。
- MVP不接入广告、支付、开放数据域或云端排行榜。
- 游戏世界采用“角色X基本固定、世界向左移动”的实现。
- 精确引擎版本锁定为Cocos Creator 3.8.8，工程基于其官方`empty-2d`模板创建。

## 3. 总体架构

### 3.1 分层

```text
Presentation  UI、动画、音效、特效、摄像机
Gameplay      玩家、障碍、计分、难度、游戏状态
Services      存档、音频、配置、对象池、日志
Platform      微信API与浏览器降级实现
Data          难度、障碍、音频和资源配置
```

依赖方向只能向下。Platform不得反向依赖具体玩法；UI不得直接控制障碍或修改存档。

### 3.2 核心模块

| 模块 | 职责 | 不负责 |
|---|---|---|
| `GameManager` | 状态切换、开局、暂停、失败、重开 | 具体飞行计算 |
| `InputController` | 有效点击、点击去抖、多点触控、取消 | 直接修改角色坐标 |
| `PlayerController` | 垂直速度、升力、重力、边界、碰撞入口 | 播放具体动画 |
| `PlayerView` | 动画、倾角、围巾、表情、特效 | 决定生死和分数 |
| `ObstacleSpawner` | 选择模板、校验约束、生成障碍组 | 单个动态行为 |
| `ObstacleGroup` | 整组移动、计分线、回收 | 决定全局难度 |
| `ObstacleBehavior` | 火球、雷电、风火轮行为 | 生成下一组 |
| `DifficultySystem` | 按分数返回难度快照 | 直接操作节点 |
| `ScoreSystem` | 本局分数、一次性计分、最高分比较 | UI排版 |
| `ObjectPool` | 预热、取出、归还 | 玩法状态判断 |
| `SaveService` | 本地数据读取、校验、保存 | 直接调用UI |
| `AudioManager` | 音乐、音效、音量和生命周期 | 判断障碍命中 |
| `PlatformService` | 微信能力与浏览器兼容层 | 游戏规则 |
| `UIManager` | 页面和HUD状态映射 | 直接写入存档 |
| `ParallaxController` | 背景层移动与循环 | 障碍碰撞 |

## 4. 场景与节点结构

### 4.1 场景

- `Boot.scene`：创建持久服务、加载配置、读取存档、进入游戏场景。
- `Game.scene`：主界面、Ready、Playing、Dying和Result都在同一场景内完成。

MVP不为每个UI页面建立独立场景。

### 4.2 Game场景建议

```text
GameScene
├─ Camera2D
├─ BackgroundRoot
│  ├─ SkyLayer
│  ├─ CloudSeaLayer
│  ├─ FarMountainLayer
│  ├─ PalaceLayer
│  └─ ForegroundFxLayer
├─ GameplayRoot
│  ├─ ObstacleRoot
│  ├─ ScoreTriggerRoot
│  ├─ PlayerRoot
│  └─ WorldBoundary
├─ VfxRoot
└─ Canvas
   ├─ SafeAreaRoot
   ├─ HomePanel
   ├─ HudPanel
   ├─ PausePanel
   └─ ResultPanel
```

渲染层级固定：背景 < 障碍 < 角色 < 游戏特效 < UI。

## 5. 游戏状态机

```ts
export enum GameState {
  Boot,
  Ready,
  Playing,
  Paused,
  Dying,
  Result,
}
```

### 5.1 合法转换

```text
Boot -> Ready
Ready -> Playing
Playing -> Paused -> Playing
Playing -> Dying -> Result
Result -> Ready
任意可运行状态 -> Paused（平台进入后台）
```

### 5.2 状态进入职责

- `Ready`：清场、重置玩家、准备首批障碍、关闭计分。
- `Playing`：启用飞行、障碍移动、生成和计分。
- `Paused`：冻结游戏时间、清除待处理点击和活动触点、暂停音频。
- `Dying`：禁止输入、停止生成和计分，播放失败表现。
- `Result`：保存最高分，展示结算。

所有状态切换通过`GameManager.transitionTo()`完成，并拒绝非法转换。

## 6. 输入系统

### 6.1 输入状态

```ts
export interface FlightInputState {
  tapQueued: boolean;
  lastTapAt: number;
  activePointerId: number | null;
}
```

- 只追踪首个有效触点，忽略额外触点。
- UI命中的触摸不得传播给飞行输入。
- `TOUCH_CANCEL`、窗口失焦、微信切后台都清除活动触点和待处理点击。
- Ready状态的首次有效点击先切换到Playing，再向玩家控制器发送一次扑飞指令。
- 长按只产生首次`TOUCH_START`对应的一次扑飞，不通过保持状态重复触发。
- 可设置约60 ms最短点击间隔，过滤同一触摸的重复事件，但不得吞掉正常连点。
- Result状态只有明确按钮可触发重开，避免结算出现时残留触摸误开局。

## 7. 飞行模拟

### 7.1 数据模型

```ts
export interface FlightConfig {
  gravity: number;
  tapRiseSpeed: number;
  minTapIntervalMs: number;
  maxRiseSpeed: number;
  maxFallSpeed: number;
  topBoundaryMode: 'fail' | 'softClamp';
  topSoftForce: number;
}
```

### 7.2 更新公式

每帧使用实际`deltaTime`，并对异常大帧做上限保护：

```text
dt = min(deltaTime, 1 / 20)
if tapQueued:
    velocityY = min(tapRiseSpeed, maxRiseSpeed)
velocityY = clamp(velocityY + gravity * dt, -maxFallSpeed, maxRiseSpeed)
positionY = positionY + velocityY * dt
tapQueued = false
```

如果采用柔性顶部边界，在进入顶部缓冲区后增加向下作用力；不得直接每帧将角色位置硬设为边界值，以免产生抖动。

### 7.3 视觉姿态

`PlayerView`根据归一化垂直速度计算目标倾角，使用阻尼插值平滑过渡。视觉节点旋转与物理碰撞节点分离。

### 7.4 可复现调试

开发模式支持：

- 显示速度、最近点击时间、点击是否被消费以及当前状态。
- 在Inspector或调试面板实时修改飞行参数。
- 一键重置默认参数。
- 记录一次飞行参数快照，方便对比试玩反馈。

## 8. 障碍数据与生成

### 8.1 类型

```ts
export type LowerObstacleType = 'mountain' | 'pillar' | 'fireball';
export type UpperObstacleType = 'cloud' | 'lightning' | 'windFireWheel';

export interface ObstacleTemplate {
  id: string;
  lowerType: LowerObstacleType;
  upperType: UpperObstacleType;
  difficultyTier: number;
  gapHeight: number;
  gapCenterRange: [number, number];
  minPreviousDistance: number;
  maxCenterDelta: number;
  dynamicConfigIds: string[];
  weight: number;
}
```

### 8.2 难度快照

每次生成新组时，`DifficultySystem`依据当前分数返回不可变快照：

```ts
export interface DifficultySnapshot {
  tier: number;
  scrollSpeed: number;
  gapHeightRange: [number, number];
  groupDistanceRange: [number, number];
  allowedTemplateIds: string[];
  maxHardTemplateStreak: number;
}
```

已生成的障碍不因玩家随后得分而改变速度以外的结构参数，避免通道突然变化。

### 8.3 生成算法

```text
读取当前难度快照
-> 按权重抽取允许模板
-> 抽取通道高度与中心
-> 根据上一组中心限制高度变化
-> 计算上下动态障碍的运动包络
-> 校验安全通道、边界和水平反应距离
-> 校验连续困难模板数量
-> 通过则实例化；失败则重试有限次数
-> 多次失败时回退到已知安全模板
```

禁止无限重试。建议最多尝试8次，之后使用当前阶段的安全兜底模板。

### 8.4 随机种子

- 每局生成一个`runSeed`。
- 所有关卡随机都通过项目内统一伪随机服务完成。
- 调试日志记录`runSeed`、模板ID和参数。
- 发现死局或异常时可使用相同种子复现。

### 8.5 动态包络

- 火球和风火轮使用运动中心 ± 最大位移 + 碰撞半径计算占用区。
- 雷电以伤害线宽度、伤害区长度和预警期间玩家可达范围校验。
- 视觉拖尾、火星和残光不进入包络。

## 9. 动态障碍状态

### 9.1 公共接口

```ts
export interface IObstacleBehavior {
  activate(context: ObstacleContext): void;
  tick(dt: number): void;
  deactivate(): void;
  getDangerBounds(): ReadonlyArray<Rect>;
}
```

### 9.2 火球

- 使用正弦或平滑曲线进行上下往复。
- 激活时记录初相位，避免所有火球同步。
- 动画位置和碰撞位置来自同一逻辑值。

### 9.3 雷电

```text
Idle -> Warning -> Active -> Residual -> Cooldown
```

- 只有`Active`启用伤害碰撞体。
- `Warning`进入时播放预警动画与音效。
- 进入后台或暂停时，阶段计时随游戏时间冻结。
- 重开或回收时恢复到Idle并关闭所有碰撞体和特效。

### 9.4 风火轮

- 逻辑中心做上下往复。
- 视觉子节点独立持续旋转。
- 碰撞体不随火焰逐帧轮廓变化。

## 10. 移动、计分与回收

### 10.1 世界移动

- 玩家X位置基本固定。
- 每个障碍组按`scrollSpeed * dt`向左移动。
- 背景层使用独立速度系数，不参与玩法碰撞。
- 同一帧内先更新输入和玩家，再更新障碍，最后执行碰撞与计分结果。

### 10.2 计分

障碍组持有`hasScored`。当计分线从玩家中心右侧移动到左侧时触发一次计分，并立即置为true。

计分条件必须附加`GameState === Playing`，Dying后不得继续得分。

### 10.3 对象池

- 障碍组、动态特效和常用得分特效使用对象池。
- `onAcquire()`负责设置本次参数。
- `onRelease()`必须停止调度、Tween、动画回调和音频，关闭碰撞体并清理事件。
- 预热数量根据屏幕内最大同时存在组数 + 2确定。
- 对象池不足可以扩容，但开发环境输出告警用于调整预热值。

## 11. 碰撞设计

- 角色使用简单胶囊近似、圆形组合或少量矩形，最终以试玩公平性决定。
- 静态障碍使用简化多边形或矩形组合。
- 动态障碍逻辑碰撞体与视觉特效分离。
- 碰撞分组至少包括：`Player`、`Obstacle`、`ScoreTrigger`、`Boundary`。
- 单次受击必须幂等：进入Dying后忽略后续碰撞事件。
- 开发构建提供碰撞体显示开关。

不使用贴图像素级碰撞，也不为植物、围巾、火星、雨丝和拖尾建立碰撞体。

## 12. 配置系统

### 12.1 配置类别

- `FlightConfig`
- `DifficultyConfig`
- `ObstacleTemplateConfig`
- `DynamicObstacleConfig`
- `AudioConfig`
- `UiConfig`

### 12.2 原则

- 默认配置随包发布。
- 配置加载失败时使用代码内最小安全默认值，并输出错误。
- 配置包含`schemaVersion`。
- 参数采用统一设计坐标和秒，不混用帧数、毫秒和真实像素。
- 调试版允许导出当前调参快照；正式版关闭调试入口。

## 13. 存档

### 13.1 数据结构

```ts
export interface LocalSaveData {
  schemaVersion: 1;
  highScore: number;
  audioEnabled: boolean;
  vibrationEnabled: boolean;
  firstLaunchCompleted: boolean;
}
```

### 13.2 规则

- 启动时读取并校验类型和范围。
- 数据缺失或损坏时回退默认值，不阻塞启动。
- 只在最高分变化或设置变化时保存。
- 保存失败记录告警，但不使游戏崩溃。
- 后续字段变化通过`schemaVersion`迁移，不直接假设旧数据完整。

## 14. 平台适配

```ts
export interface PlatformService {
  initialize(): Promise<void>;
  getSafeArea(): SafeAreaInsets;
  vibrateShort(): void;
  onHide(callback: () => void): Unsubscribe;
  onShow(callback: () => void): Unsubscribe;
  getStorage<T>(key: string): T | null;
  setStorage<T>(key: string, value: T): boolean;
}
```

- `WeChatPlatformService`封装微信API。
- `BrowserPlatformService`为编辑器和浏览器预览提供降级实现。
- Gameplay层只依赖接口，不检查全局`wx`对象。
- 切后台时进入Paused、释放输入、暂停音频。
- 返回前台不补发点击；显示恢复提示并等待玩家下一次主动点击。

## 15. UI架构

- UI由游戏状态驱动，不由按钮自行决定全局状态。
- `HomePanel`、`HudPanel`、`PausePanel`、`ResultPanel`分别负责显示。
- 分数通过事件或只读状态更新，不每帧轮询。
- 所有按钮防重复点击；重开只接受第一次有效点击。
- 使用安全区域根节点适配刘海屏和圆角屏。
- 不同宽高比下优先保留玩法区域，背景允许裁切，UI不可越界。

## 16. 音频与生命周期

- 背景音乐单实例循环。
- 同类高频音效设置最小重放间隔，避免扑耳声叠加失真。
- 暂停和后台切换时统一暂停；恢复时根据设置恢复。
- 雷电预警和Active声音由同一状态机触发。
- 关闭音效后停止当前非必要循环音效。

## 17. 资源加载

- Boot只加载公共配置、主界面和首局必要资源。
- 非首屏音频和部分障碍资源可在Ready阶段预加载。
- 首个障碍生成前保证对应Prefab、贴图和音效已就绪。
- 加载失败使用明确日志和安全占位，不允许无限等待。
- 所有异步回调在场景销毁后检查有效性。

## 18. 性能预算

### 18.1 目标

- 主流目标设备：稳定60 FPS。
- 低档测试设备：稳定30 FPS以上且输入不丢失。
- 连续游戏和重开不出现持续内存增长。
- 物理、生成和动态障碍逻辑不产生明显帧尖峰。

### 18.2 约束

- 屏外障碍及时回收。
- 高频逻辑不在`update`中创建临时数组、对象或闭包。
- 避免每帧节点查找和字符串路径查找。
- 大背景避免超大透明空白区域。
- 粒子数量设硬上限，优先少量逐帧和程序运动。
- 合批以视觉层级正确为前提，不为降低Draw Call破坏资源组织。

纹理尺寸、压缩格式、包体和分包预算，在锁定引擎及当前微信规范后形成专项资源表。

## 19. 日志与调试工具

开发构建至少提供：

- 游戏状态、分数、FPS、垂直速度显示。
- 碰撞体和动态危险包络显示。
- 当前难度层级、模板ID、随机种子显示。
- 强制生成指定障碍组合。
- 固定随机种子重跑。
- 无敌模式和慢动作模式。
- 一键清除本地最高分。

正式构建关闭调试面板和详细运行日志。

## 20. 自动化与可测试性

优先将以下逻辑写成不依赖Cocos节点的纯TypeScript模块：

- 速度积分和边界判断
- 难度阶段选择
- 加权随机与安全模板回退
- 通道与动态包络校验
- 计分幂等
- 存档校验和迁移

必须覆盖的单元场景：

- 相同随机种子产生相同模板序列。
- 生成连续失败后使用安全模板。
- Dying状态不重复计分或重复死亡。
- 异常`deltaTime`被限制。
- 损坏存档回退默认值。

完整验收详见 [05-QA-MVP验收标准.md](05-QA-MVP验收标准.md)。

## 21. 推荐工程目录

```text
assets/
├─ art/
│  ├─ character/
│  ├─ obstacles/
│  ├─ environment/
│  ├─ ui/
│  └─ vfx/
├─ audio/
│  ├─ music/
│  └─ sfx/
├─ data/
├─ prefabs/
│  ├─ player/
│  ├─ obstacles/
│  ├─ environment/
│  └─ ui/
├─ scenes/
├─ scripts/
│  ├─ core/
│  ├─ gameplay/player/
│  ├─ gameplay/obstacles/
│  ├─ services/
│  ├─ platform/
│  ├─ ui/
│  └─ debug/
└─ tests/
```

命名统一使用英文，避免构建工具、脚本和跨平台文件系统对中文资源路径处理不一致。面向用户的中文文案保存在本地化或配置资源中。

## 22. 实现顺序

1. 锁定Cocos Creator版本和基础工程设置。
2. 建立状态机、输入和灰盒玩家飞行。
3. 建立单一静态障碍、碰撞、计分和重开。
4. 建立配置、对象池和受约束随机。
5. 加入6类障碍及动态状态机。
6. 接入正式美术、动画、UI、音频。
7. 接入微信平台适配、本地存档和安全区域。
8. 完成调试工具、测试、性能优化和发布检查。

阶段出口见 [04-MVP-开发计划.md](04-MVP-开发计划.md)。

## 23. 待技术决策

- 碰撞采用内置2D物理系统还是轻量几何检测；M1灰盒后依据需求复杂度决定。
- 闹闹动画采用序列帧、骨骼动画还是混合方案。
- 美术资源的最终压缩格式和图集拆分方案。
- 自动化测试运行环境和CI方式。

## 24. 版本记录

| 版本 | 日期 | 变更 |
|---|---|---|
| v0.1 | 2026-08-27 | 建立MVP技术架构、核心数据和实现约束 |
