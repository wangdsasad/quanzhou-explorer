# 网上泉州 · 丰泽、鲤城、晋江逐街漫游

v0.4 保留 v0.3 的旧城、四处旧地标、43 处扩建地点和骑行体验，并增加逐街搜索与沿街建筑参数浏览。第二轮街段数据按 28 个指定镇街登记，地图坐标沿用 v0.3 米制投影。离线入口单独写入项目根目录的 `网上泉州·逐街漫游.html`，不会覆盖 `网上泉州.html` 或 `网上泉州·三地漫游.html`。

## 街景设计清单

打开[图文清单](街景设计清单.html)或[文字版](街景设计清单.md)。在图文清单里可以查看[模型图册](街景设计清单.html#models)、[八组同机位对比](街景设计清单.html#compare)和[补充建议](街景设计清单.html#ideas)。勾选后可以调整优先级、写备注或添加新需求。选择保存在本机浏览器，点击“导出补充单”生成 Markdown 文件。图片使用项目相对路径，请保留清单与 src、tests 目录的相对位置。

普通街屋和一部分程序推断的商住楼共用 [facade.ts](src/streetscape/facade.ts) 的窗型和窗套。带来源记录、明确轮廓或专门立面配置的扩展建筑继续走原有逻辑。老城行道树、门前盆栽和花池与样板共用 [trees.ts](src/streetscape/trees.ts)、[gardens.ts](src/streetscape/gardens.ts) 和 [materials.ts](src/streetscape/materials.ts)。西街样板的地块组合和指定种植位置仍由 [west100](src/west100/README.md) 维护。

在 v0.4 目录执行 `npm run catalog:models` 重新渲染模型图。执行 `npm run build` 更新普通版后，可用 `npm run catalog:views` 重新拍摄八个机位。保留 tests/design/before 作为对照。运行 `npm run catalog` 生成清单，`npm run test:catalog` 检查图片、筛选、选择和导出。新增种类时需同步更新 [清单分类与说明](tools/design-catalog.mjs)。

## 随身道具

打开[西街 100 米样板](../网上泉州·西街100米样板.html)即可步行试玩。在[逐街漫游版](../网上泉州·逐街漫游.html)先按 **E** 下车，等角色站稳。三件道具随身可用，无需到店解锁。左上角的道具栏也可以用鼠标操作。[查看实机短片](tests/props/西街道具试玩.mp4)（静音）。

| 快捷键 | 道具 | 操作 |
|---|---|---|
| 1 | 四果汤发射器 | 拖动画面瞄准，点按 J 发射，长按 J 看预计落点和距离，松手发射。L 切换单发和连发，连发时按住 J |
| 2 | 手持仙女棒 | J 点燃，持续 16 秒。再次按 J 挥舞并续燃。可边走边挥舞 |
| 3 | 升空烟花 | 拖动选择方向，J 燃放。L 循环切换金丝垂柳、刺桐花开和海丝星环。屋檐挡住弹道时可换个方向或移到开阔处 |

**X** 收起道具，上车自动收起。**K** 同时开关脚步和道具音效。**N** 切换时段，样板开场按两次 N 可进入夜景。装备道具后按 **P** 进入合影，**C** 显隐人物，装备烟花时仍可用 **J** 燃放，**Enter** 保存带署名的 PNG。拍照状态下先取景，烟花仍沿进入拍照前的朝向升空。无道具时按 P 保留原先的空景拍照方式。

四果汤飞行时检测附近的行人、随身电动车、建筑、地面与水面。西街和钟楼的环境行人被击中时会擦脸和摆手。食材、水花及烟花均为短时效果，不改变导航、任务或通行状态。碰撞沿用简化的场景轮廓，细小檐饰和部分树叶只会遮挡画面。

模型、道具逻辑、粒子、界面与音效在 `src/props/`。两套离线入口共用实现。在 v0.4 目录执行 `npm run build` 和 `npm run build:west100` 更新两个版本，再用 `npm run test:props` 检查离线操作、命中、拍照和状态切换，用 `npm run bench:props` 检查西街起点的原生帧间隔。查看[操作记录](tests/props/results.json)、[帧率记录](tests/props/performance.json)与[烟花合影](tests/props/photo.png)。录制短片可运行 `node tools/preview-props.mjs`，需安装 FFmpeg。

## 骑楼和沿街店面

钟楼旁的骑楼按相邻柱线的夹角和门面退距划分铺位。门框、台阶、灯具和招牌跟随铺宽，转角只留一根共用柱。补建街屋时会避开已有骑楼和西街前院。打开[16 组同机位游戏截图](tests/storefronts/门面对比.html)，左右拖动分隔线即可查看修改前后的变化。

[新增素材](src/fronts/README.md)包括 36 款店面和 9 款民居。普通铺位按地址选款，同时检查 24 米内已分配的门面和招牌，优先避开重复。重新加载、转身或切换远近景时，同一铺位保持原样。特殊建筑和有资料对应的专属门面保留原设定。

在 v0.4 目录执行 `npm run build` 后用 `npm run test:shops` 检查店面重复、招牌与邻墙的相交情况、骑楼通行和墙体碰撞，并在断网 Chrome 中拍摄[实机截图](tests/storefronts/after/)。

## 步行与动作

双击项目根目录的 [网上泉州·逐街漫游.html](../网上泉州·逐街漫游.html)，在钟楼按 **E** 下车。想从步行开始，可在游戏网址末尾加 `#west`。也可在全城地图中选中地标后点“落地步行”。

| 操作 | 效果 |
|---|---|
| WASD / 方向键 | 相对镜头移动。轻点挪步，长按行走 |
| 按住 Z / Q / Shift 再移动 | 缓步 / 慢跑 / 奔跑 |
| 空格 | 起跳。朝可跨越的低栏移动并按空格，前方有平坦落脚点时自动收腿跨过 |
| E | 骑车或下车。行驶中会先刹车，再按一次可取消刹车下车。上下车过程中再按可反向切换 |
| T / 滚轮 / 双击画面 | 轮换远近景 / 细调距离 / 回正 |
| K | 开关脚步和道具音效，浏览器允许时记住设置 |
| C | 选择角色。点击“步行”或“奔跑”可并排预览五人的步态，拖动画面可查看侧面 |

在西街试试短按 W、跑动中换到 S、斜向拐入巷子。西街过街处有低栏，刺桐阁正面有连续石阶。步行和奔跑分别按落脚距离推进，松键时支撑脚留在地面上，另一只脚收步。撞墙后的屈膝、撑手和回稳使用程序化姿势。脚步声根据道路、园地、码头和天气作近似区分，浏览器第一次接收键盘或鼠标操作后才会启用声音。

按住 W 和 Q 慢跑，松开 Q 换按 Shift 冲刺，再单独松开 Shift 看角色如何收回步幅。慢跑时手臂靠近身体，冲刺时脚跟收得更高，肩膀随对侧腿向前摆。跑动中急停或掉头会先找支撑脚。可查看[西街同机位跑步对比](tests/motion/running-comparison.mp4)，左侧是调整前，右侧是当前版本，中段以半速播放。

### 动作系统维护与复测

- `src/locomotion.ts` 负责起停、转身、空中轨迹、落脚与收步。每个运动子步先规划位移，再由 `src/main.ts` 完成墙体、水域、边界和高差检查，最后按实际位移更新步态。地图、换装、飞行和拍照会清除未完成的短按输入。
- `src/actors.ts` 负责髋、胸、头、四肢的姿势和两段式逆向运动学。`src/wardrobe.ts` 在走跑预览中复用同一套求解。`src/follow.ts` 控制镜头。`src/footsteps.ts` 仅在脚落地时触发本地音效和雨天水纹。
- 在 v0.4 目录用 Node.js 24 执行 `npm run build` 后执行 `npm run test:motion`。前半段校验五名角色在四档速度和三种帧率下的位移，并以每秒 120 次采样检查髋部起伏、腿长、脚跟回收时机、肩胯配合和不同落脚阶段的减速、急停与掉头。后半段使用断网 Chrome 操作刚生成的独立页面，检查实际鞋子坐标、转向、起跳落地、上下车、阶梯、低栏和换装。详见 [实测数据](tests/motion/results.json) 与 [动作预览](tests/motion/walking.mp4)。
- 游戏运行时可从 `window.quanzhou.motion` 只读查看动作状态、速度、脚底接触点、鞋子位置、支撑腿长度与镜头参数。需要重新录制静音预览时，用已安装 FFmpeg 的环境执行 `node tools/check-motion-browser.mjs --preview`。游戏本身不依赖 FFmpeg。

## 本地运行

在 v0.4 目录执行以下命令。依赖复用项目根目录的 `node_modules`，无需复制或安装整份依赖树。

```powershell
npm run dev
```

## 地图和飞行

- 按 **M**，或点 HUD 上的地图按钮、小地图，打开全屏地图。航拍和上帝飞行也可按 M。打开地图会暂停场景，关闭后松开再按移动键即可继续。
- 搜索地标、定制立面或街段。选中后可设为目的地、落地步行、航拍或飞到上空。右键点地图或在触屏上长按可设自定义路标。地图图标代表建筑位置，地面路线通往附近入口。道路和落点会检查游戏场景中的墙体、水面与边界。找不到可行路径时会显示原因，地图覆盖不代表所有道路已连通。
- 放大地图后可以选择普通建筑，也能按楼栋编号检索。已有接路线的楼栋按可步行路线导航至门外。楼前路径按实际拐点连接指定道路，接近门外时会沿步道继续引导。尚未核准的入口不能当作已接通道路。楼前落点不代表可进入建筑内部。
- 骑往闽台缘博物馆时，地图显示实际剩余路线。自行设置目的地会结束骑行导航并暂停送信任务。右上角 **×** 或地图中的“清除导航”可结束导航。若要继续送信，从地图的“古城”入口恢复跟随。
- **V** 进入上帝飞行。用 WASD 水平移动，Q / E 降低或升高，滚轮调速，Shift 加速，空格慢速，拖动环顾。Enter 在附近安全落地，V 或 Esc 回到进入前的位置。**G** 仍用于环绕航拍和落地，**U** 隐藏或恢复界面，飞行和航拍时按 P 保存照片。
- 从新地图的“全城”“逐街”“骑行”“古城”进入原有面板。窄屏上先关闭选中的地点卡片，再展开地点列表即可看到这些入口。

## 逐街资料

打开全城地图后选择“逐街”，可按行政区、镇街、街名、建筑参数和影像出处检索。目录会先显示 60 段，按需追加，搜索仍会检查完整清册。筛选项可查看有逐栋参数、通过碰撞筛选保留、有影像来源、有实拍帧，以及同时有保留建筑和实拍帧的路线。每段详情展示请求的楼数、保留渲染数和避让数。选中街段会在等比例地图上高亮路径，可进入航拍或从验证门口落地步行。建筑参数按画面可定位、OSM 轮廓和推估区分，来源列表展示平台、标题、时码、定位、参数备注与置信说明。没有画面证据的参数不会标成实拍。

街段详情中的“本镇街实拍资料”和“本镇街视频预览”分开列出该镇街已核看的公开画面，包括时码、定位依据、可见参数和模型引用状态。暂时无法定位到具体街段或单栋的记录会标为“待定位”，不会增加逐栋实拍覆盖数。通源街夜景按街段级样式记录。东埔、福林等村域画面只作片区样式参考，不能说明具体单栋位置。相同节目同一时码的记录在界面合并显示，并保留指向已关联模型的证据记录。步行到已选街段附近时，HUD 优先显示街名和所属镇街，离开街段范围后回到当前位置定位。

## 构建和验收

```powershell
npm run build
npm run acceptance
```

`npm run build` 先运行完整 TypeScript 检查，再构建 Web 资源与独立离线 HTML。离线构建只写入 `../网上泉州·逐街漫游.html`。验收流程读取现有接路线、场景轮廓、三维铺装及改线文件，不运行生成器。构建和验收的产物写入 `dist`、上述离线入口和 `tests`。`npm run acceptance` 先报告技术数据结构与来源引用检查，再单独运行实际画面覆盖审计，然后继续完成离线和浏览器回归检查。技术数据合格不会代替实际画面覆盖结论。

上次发布的离线版本覆盖 28 个目标镇街，含 4,979 段街路和 3,908 栋参数楼。场景保留 2,885 栋，因避让筛掉 1,023 栋。地图有 135 个独立到访点，按界面分类分为 92 个地标和 43 处立面。它们与楼栋清单有交叉。离线浏览器复核了全部 135 个到访点，步行和入口余量检查均通过，见[离线集成记录](tests/integration/offline.json)。

返工前，全部 4,979 段街路均有经验证的落点，其中 2 处需要调整原始位置。按不超过 1 米的间隔检查道路中心线，仍有 90 段存在受阻点。新增的参数楼和独立轮廓楼共 3,351 栋，3,199 栋找到局部接路路径，152 栋尚未确认。检查方法和明细见[三维道路与入口复核](expansion/world/三维通行复核.md)。

上次发布的构建、技术数据、断网离线和浏览器回归检查通过。实拍覆盖审计未通过，因此 `npm run acceptance` 整体返回 1。42 条去重证据中有 37 条实拍帧和 5 条预览。6 段街路关联实拍帧，4 栋推估建筑关联帧，尚无单栋获得唯一定位实拍帧。详见[覆盖审计](tests/coverage-report.json)。

返工基线记录了 90 个街段的 1,193 个受阻采样点，另按楼栋编号登记 556 栋待核建筑，包含底图建筑。参见[开发服通行报告](tests/integration/alignment.json)。报告会随复测刷新。原线和改线在同一版三维场景中分别采样，因此原线受阻数也会随场景修复而改变。无接路线的楼栋单列为 pending，缺轮廓、路径受阻、道路不匹配和可通行分别检查。报告的 clear 数量只统计本次复核清单。

单项检查可分别运行。开发环境下可用 `node tests/integration/dev.mjs` 启动独立的 5196 端口浏览器测试，结束时自动关闭。离线检查通过 `file://` 在禁用网络的浏览器中运行，同时核对基础、地图和飞行界面样式是否各加载一次。

```powershell
npm run typecheck
node tests/integration/dev.mjs --audit
node tools/check-completeness.mjs
node tools/check-coverage.mjs
node tools/check-offline.mjs
node tests/integration/dev.mjs --offline
node tools/test.mjs
```

加上 `--audit` 会比较地图和场景的街段坐标、楼栋轮廓、接路线及修正水域，保留原有 0.65 米余量检查，并按步行半径和地面高差复核楼前路径。程序从当前已加载的场景抽测三种接路铺装，再由浏览器实操一栋楼的门外至道路往返。见[实走记录](tests/integration/approach.json)、[地图导航](tests/integration/approach-map.jpg)和[步行视角](tests/integration/approach-walk.jpg)。断网检查会额外核对离线包中的场景数据是否与源码一致，结果写入 `tests/integration/offline-alignment.json`。

跨区落地回归从泉州钟楼打开全城地图，在九十九溪跨水路面右键设置自定义路标并步行。测试会在点击事件结束时核对地名、小地图、任务、巡航和骑行入口，随后用射线检查脚下的三维路面。见[落地界面](tests/integration/cross-district.jpg)和[实测记录](tests/integration/cross-district.json)。

技术检查完整错误列表写入 `tests/completeness-report.json`，终端输出按问题类型汇总，便于数据仍在并行交付时定位缺项。
`npm run coverage` 将独立写出 `tests/coverage-report.json`，分别统计街段和楼栋的来源关联、实拍帧、预览、未定位和缺证据数量。只有所有街段均有实拍帧、所有楼栋均有可定位实拍帧且 evidence 文件齐全时，实拍覆盖审计才会通过。`inferred` 与 `footprint` 模型可以没有视频来源，但仍计入实拍缺口。无来源记录不会伪装成覆盖。

## 数据与证据

- `expansion/fz/corridors.json`、`lc`、`jn`、`js` 保存分区街段及逐栋参数
- `expansion/*/evidence.json` 保存各分区已登记画面，`media` 与 `broadcast` 可提供去重后的跨平台证据
- `expansion/geo/base.json` 保存米制 OSM 道路、建筑轮廓、岸线和行政边界
- `expansion/world/streets.ts` 合并街段与证据并提供 `streetLanding(id)`
- `expansion/world/siteDetours.json`、`waterDetours.json`、`cornerDetours.json` 保留改线原因及完整坐标。7 条改线中有 6 条属于原 90 段，另 1 条是泉州博物馆东侧园路 `fz-r2-d632f7368420bf`，在原清单外单列。`streetChanges` 和全城资料下载均带来源文件 `source`，原线可单独查询
- `expansion/world/surfaceWater.json` 区分地表水和地下水道，地图、三维和增量下载共用修正后的地表水域
- `expansion/world/sceneGeometry.json` 提供场景中的建筑轮廓和路面分段，`buildingLinks.json` 记录从楼前到道路的路径
- `src/sceneLinksData.json` 记录需补绘的铺装，安装一次，不改变地面高度和墙体判定
- `src/streets.ts` 提供 UI 和浏览器验收使用的稳定街段数据接口

`observed` 仅用于能从已关联画面定位的单栋建筑，`footprint` 表示可追溯到真实建筑轮廓，`inferred` 表示基于片段样式或周边参数推估。复用立面模板不能标成逐栋实拍。道路、水系、建筑轮廓与行政边界遵循 OpenStreetMap contributors 和 ODbL 1.0 署名要求。

## 浏览器验收接口

```js
window.quanzhou.streetIds
window.quanzhou.streetLanding(id)
window.quanzhou.streetDeclaredLanding(id)  // 原始资料
window.quanzhou.streetRuntimeLanding(id)   // 应用纠偏后
window.quanzhou.getOriginalStreet(id)
window.quanzhou.getStreetChange(id)
window.quanzhou.streetChanges
window.quanzhou.getBuildingLink(id)
window.quanzhou.buildingLinks
window.quanzhou.getSceneBuildings(id)
window.quanzhou.getSceneRoads(roadId)
window.quanzhou.sceneGeometry
window.quanzhou.surfaceWater
window.quanzhou.waterCrossings
window.quanzhou.getWaterCrossing(id)    // 跨渠段编号或从 0 开始的数组下标
window.quanzhou.getWaterCrossings(id)   // 按街段、道路或跨渠段编号查询
window.quanzhou.waterCuts
window.quanzhou.flyStreet(id)
window.quanzhou.walkStreet(id)
window.quanzhou.getStreet(id)
window.quanzhou.evidenceForStreet(id)
window.quanzhou.probePoint(x, z)  // 0.65 米入口余量
window.quanzhou.isWalkable(x, z)  // 0.31 米步行半径
window.quanzhou.floorAt(x, z)
window.quanzhou.wallAt(x, z, 0.31)
window.quanzhou.probeSurface(x, z)
window.quanzhou.inspectGround(x, z)
window.quanzhou.inspectPath(path, 0.2)
window.quanzhou.pois
window.quanzhou.state  // god、explorer、waypoint、navOk、navDistance、live
```

`waterCrossings` 与三维场景使用同一组记录。每条跨水路面都保留 `basis`、`roadId`、`streets`、`points` 和 `parts`，可用 `inspectPath` 检查连续性。按连续道路推估的路面仍需核实桥型。可在附近用 `inspectGround` 查看 `flags.inferredCrossing`，此标记来自三维铺装的材质颜色和高度。`waterCuts` 另列需截短的路面。

`inspectGround` 仅在主动调用时向下投射射线，按高度返回当前已加载的可见网格。可看 `name`、`y`、`kind`、`meshId` 和材质信息。接路石板带 `link: true`，`tileLinkIds` 列出同一网格分块包含的编号。匿名合并网格在建筑轮廓上方超过 2 米的命中标为 `roofCandidate`，并附 `footprintIds`，供复核楼顶。该标记也可能命中遮阳棚等高处构件。尚未加载的远处楼顶或路面可能没有命中，应先在附近观察，再复核。射线结果与 `probeSurface` 所查的物理地面和墙体分别记录。街段、接路线及场景几何查询返回副本。

旧 `flyPlace`、`walkPlace`、`landingPlace` 和地标、骑行 API 保持可用。

`streetLanding(id)` 返回经过地面与碰撞检查的有效入口，航拍预览和步行使用同一坐标。该检查覆盖入口及两种模式的位置一致性，不代表整段路线上每个位置都可连续通行。`streetDeclaredLanding(id)` 只供验收查看场景数据原始申报值。
