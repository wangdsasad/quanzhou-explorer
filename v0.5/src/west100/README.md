# 网上泉州 · 西街 100 米样板

[打开离线样板](../../../网上泉州·西街100米样板.html)　[12 组实机对比](../../tests/west100/实机对比.html)　[漫游短片](../../tests/west100/西街实机漫游.mp4)

本样板保留现有游戏的道路、铺位、店名、角色和操作。街景参考此前的效果图进行设计，具体立面、树种和住户布局是美术设计，不作为测绘记录。样板从街中朝钟楼起步。WASD 移动，Shift 奔跑，鼠标拖动视角，U 显隐界面，P 进入拍照模式，N 切换时段，E 可骑旁边的电动车。双击画面恢复原跟随视角。

## 范围与复用

以钟楼为原点，向西为正里程，沿原街道 0.15 弧度的轴线取 23.55 至 123.55 米。建筑采用完整地块，覆盖北侧 N06–N11、南侧 S05–S10，保留边界上延伸到样板外的 N12 整栋。样板串起原有 41 个铺位，上层组合成 30 个建筑单元。位置、种植和样式由本地配置控制，进出区块、切换视角或重新打开后均保持一致。

- [houses.ts](houses.ts) 中的 `designs` 为每一组临街铺面配置 `[类型, 占用铺位数, 檐高米数, 外观变体]`，按该地块原有顺序排列，北侧从西往东，南侧从东往西。每组占用铺位的总数必须等于既有开间数。示例 `[['timber',1,6.08,0],['arch',1,7.92,1],['brick',1,7.49,3]]` 组合了三家相邻店铺的上层。维护布局时保留首层商铺与招牌的原始数据。
- [trees.ts](../streetscape/trees.ts) 中的 `avenue(p, {x,z,kind,s,seed}, lod)` 在世界坐标放置街树。支持 `banyan` 老榕、`almond` 小叶榄仁、`plumeria` 鸡蛋花。树干有体积，弯曲枝条沿路径生成截面，枝叶分散在真实枝头。近景用细根、叶簇和石围，中远景减少枝叶和细部。
- [gardens.ts](../streetscape/gardens.ts) 中的 `pot`、`plant`、`cascading`、`bed`、`bananaBed` 分别用于盆器、叶丛、垂花、长花池和芭蕉花台。单位为米，使用当前 Pen 的局部坐标。花盆可搭配蕨、虎尾兰、芭蕉或花簇。阳台三角梅与栏杆独立，可单独调节尺度和方向。
- [index.ts](index.ts) 单列树位和开场机位。柱廊、商铺分配和道路仍由主游戏提供。建筑碰撞和门前花盆按同一套布局计算，加载区块时只更新可见模型。树位与街道灯杆的调整限于样板路段。
- [materials.ts](../streetscape/materials.ts) 负责两张 WebP 图集的解码与 UV。材质在整个样板中共享，各区块按材质合批。拱廊、挑檐、开合的百叶、栏杆和树干均为几何体。窗内陈设和细小枝叶采用纹理。纯色小叶片并入既有实体批次。

| 立面类型 | 主要构件 |
| --- | --- |
| brick | 红砖、浅色石带、青绿百叶与筒瓦 |
| arch | 曲线女儿墙、拱口、铁栏、吊灯与垂花 |
| gallery | 内退阳台、挑檐与石栏或铁栏 |
| timber | 低屋檐、木格窗与木板墙 |
| terrace | 平屋顶、花砖通风口与多层窗 |
| lime | 抹灰墙、外挑小阳台与盆栽 |
| oyster | 出砖入石墙面与石窗框 |

## 构建与验证

在 v0.4 目录运行。普通版与样板共用街树、花草和两张图集。样板独有的地块、树位及开场机位仍单独加载。开发服务使用 `/#west100` 进入样板。

```powershell
npm run build:west100
node tools/offline.mjs --check
node tools/check-shop-plan.mjs
node tools/check-storefronts.mjs --west100 --before '../网上泉州·逐街漫游.html'
npm run test:west100
npm run bench:west100
npm run preview:west100
```

实机对比使用同版本 Chrome、相同拍照机位与视场角。检查数据保存在 [before](../../tests/west100/before) 和 [after](../../tests/west100/after)。[性能数据](../../tests/west100/performance.json) 记录两版离线游戏以相同起点、方向和按键沿街跑过 100 米的原生浏览器帧间隔，不包含加载和寻位。帧率可能受到屏幕刷新率限制。单次结果只反映本机与该路段，不能推算全城或低端设备的开销。

短片由浏览器实际渲染的画面直接编码。前 6 秒为第三人称开场和步行，后续由游戏内拍照模式缓慢移动，用于看清房屋和树冠。导出规格为 1440 × 810、30 帧每秒、无声，与运行帧率测试分开。

## 图集源文件

素材采用 ImageGen 内置图片生成工具的文生图模式，源图和运行文件都保存在本目录。游戏仅载入 WebP。实机截图与视频来自 Three.js 游戏画面。

| 图集 | 源图 | 游戏文件 | 内容 |
| --- | --- | --- | --- |
| 建筑与树皮 | [masonry.png](masonry.png) | [masonry.webp](../streetscape/masonry.webp) | 4 × 3。红砖、灰泥、砖石、筒瓦、四组窗、百叶、花砖、树皮、木板 |
| 枝叶与花 | [foliage.png](foliage.png) | [foliage.webp](../streetscape/foliage.webp) | 2 × 2。榕树、小叶榄仁、三角梅、鸡蛋花，保留透明通道 |

<details>
<summary>建筑与树皮图集的生成提示词</summary>

```text
Use case: stylized-concept. Create one production texture atlas artwork for an original Quanzhou, Fujian street environment in a 3D walking game. LANDSCAPE 4:3 image, an EXACT orthogonal 4-column by 3-row grid of TWELVE square photographic architectural material texture samples. All exactly equal size. Four columns with seams at x 25%,50%,75%. Three rows with seams at y 33.33% and 66.67%. NO borders, no gutter, no padding, no writing, no signs, no text, no margin, no dividers. Edge to edge. True straight on rectified architectural textures for mesh surfaces. Fine natural surface variation, subtle age, bright neutral diffuse cloudy illumination, no dramatic directional shading. Based on warm subtropical streets of historic southern Fujian. Very high detail, accurate, crisp color, no perspective. 
FIRST ROW from left to right, FOUR different square uninterrupted tileable materials, no features except the materials themselves, no doors/windows: 
1. Authentic local fired terracotta brick wall, long thin orange red Minnan bricks, pale warm light sand grey fine distinct mortar in offset running bond, about 9 bricks across and 24 courses high. Slight tone variation and a few dark fired bricks. 
2. Plain creamy ivory weathered limewash with smooth warm fine sand texture, minute warm grey stains and a few extremely fine cracks, understated, uninterrupted.
3. Intricate traditional Fujian “出砖入石” masonry made of irregular scattered big pale grey granite stone fragments amidst horizontal courses of small burnt red slivers of brick set in creamy mortar. Authentic, quite red. 
4. Uninterrupted tightly packed TERRACOTTA roof tiles, top-down orange-red Chinese traditional half-round channels in parallel vertical lines, about 12 columns and 11 rows of overlapping tiles, weathered. Same texture from edge to edge. No roof edges.
SECOND ROW from left to right, FOUR square FRONT VIEW WINDOWS. Each square is entirely occupied edge to edge by the entire window including narrow wooden perimeter frame only. NO wall, NO trim, NO shutters outside, NO plants, NO window ledges. Each window NO surrounding building, framed flush right on the four edges of the square. Square scene is two casements together, y axis upright. Deep slightly dark glass panes, light and shadow from realistic domestic interiors, gentle street reflections on glass. All different. 
1. A deep teal lacquered wooden double casement window with 2x3 panes per half, faded turquoise wood. One side dimly reflecting a sunlit tree and the other shows light linen behind panes. 
2. A dark walnut wood door-height double French window with many narrow panes, some gauze curtains parted, subtle view of a warm tungsten white paper pendant lamp in the room behind, warm ambience.
3. Rustic antique honey reddish dark timber traditional southern Chinese small fretwork lattice window pair, aged carved wood with dense intricate geometric pattern on top and solid timber panels below.
4. Simple older slimmer bronze grey aluminium residential window with four equal sliding panels and pale curtains unevenly arranged, glimpse of leafy plant behind the glass. Thin high horizontal top transom.
BOTTOM ROW from left to right, FOUR different, edge-to-edge SQUARE materials. No surrounding frame, no other architectural features.
1. Close view of one single muted very dark green-teal weathered painted timber louver shutter, horizontal wood slats filling most of image from left to right, plain border timber stiles on all four edges. 
2. Fired reddish ornamental traditional Fujian piercework, tiled terracotta Chinese geometric flower ventilation brick grille in an even square lattice, black dark openings in warm red clay, striking, beautiful, 4 repeats across.
3. True vertically oriented rough tree bark material of an ancient Chinese banyan tree. Grey brown and umber with fine sinuous ripples and longitudinal crevices. Fill whole square with bark, no other objects.
4. An uninterrupted wall of horizontal golden chestnut wooden planks, sun-warmed old dark brown wood, fine worn grain, twelve horizontal courses with subtle seams. No holes. 
Make all three rows of four SQUARE cells the exact same height; no frame lines around this sheet. Absolutely NO text, no annotations.
```

</details>

<details>
<summary>枝叶与花图集的生成提示词</summary>

```text
Use case: stylized-concept. A production-ready DIGITAL CUTOUT MATERIAL ATLAS for 3D game foliage assets. Square image with genuine fully transparent alpha background. Exactly FOUR separate photo-real cutout plant BRANCHES, isolated, one centered in each quadrant of a 2 by 2 grid. Each object is fully contained inside its own equal square, a small clear space around all the edges, even through the center, no two touching. No labelling, no grid lines, no text, zero shadows on background, NO pots, no containers, no whole trees, just leafy sprays for attaching to 3D branches. No halos, crisp and opaque leaves and thin brown twigs with genuine transparent air gaps. Neutral warm diffuse daylight, colors as in a high quality nature photograph, balanced shadows. 
Top left: a broad irregular cloud of about 160 small glossy medium-to-deep olive/jade green Indian laurel BANYAN leaves in sprigs with a few warm pale yellow-green tips, irregular lateral aspect, little gaps in the silhouette. A cutout of an end bough, not a single leaf. A few very thin small brown twigs fan out from just off lower center, dense toward middle. 
Top right: another broad, flatter and airier spray of about 140 delicate little golden yellow-green and apple green leaves of the tropical Madagascar almond shade tree in small clusters, scattered with smaller gaps, nearly horizontal layered shape around thin fine branching twig. 
Bottom left: one dense spray of vivid pink magenta bougainvillea blossoms on branching stems with dark green heart shaped leaves, asymmetrical irregular botanical silhouette, flowering profusely, a few small offshoots, rich magenta, dark shadows and some bright sunny bracts. 
Bottom right: a small irregular close cluster of bright white and buttery yellow PLUMERIA flowers held among a radiating rosette of 12 long rich verdant green plumeria leaves with distinctive central veins. No branch visible below. 
Each cutout fills approx 90% width of its own square. All four are correctly separated by a transparent gutter, edge details intact, avoid stray leaves in other quadrants. Make these realistic photo detailed texture elements, not illustrations, evenly lit, absolutely no white or color background.
```

</details>
