# 百镇主路返工 · 路网复核

本组使用运行时路由和碰撞场景检验通行。界面点选、登船操作、画面与离线包由主对话另验。联络步道、分层设施、候船点及航线均为游戏推估，现实通行权和渡运信息未核实。

## 复跑

在 v0.5 目录依次执行。重型检查仅开一个进程，预留 9 GB 以上可用物理内存，测试结束自行关闭 Vite。

```powershell
node tests/rework/14/publish.mjs 11 12 13 14
node tests/rework/14/ramp.mjs
node tests/rework/14/doorLayers.mjs
node --max-old-space-size=7200 tests/rework/14/test.mjs --full --audit
node tests/rework/14/final.mjs
```

第一条默认只读，核对各组增量与分层几何。生产版已合入，无需再次写入。第二、三条读取正式分层表，分别复走旧地面边和楼前线。第四条不注入草案，读取正式接线与正式楼前步道。第五条交叉核对 17 组三维导出、正式 ID 和全量结果，生成 final.json、相应文件校验值和逐条明细 byId.csv。

## 如何核对

- 首轮全量异常见 before-audit.json、before-fallback.json 和 before-ramp.json。螺城地面街段 db571c290dd916d2 在 rw11-666 坡道侧面误升高约 0.785 米。另检出 rw11-579 和 rw12-632 邻近地面道路可能误上坡。前两条调整坡脚和坡长。第三条在保留两端的前提下增加两处拐点。回归仍采用 0.54 米高差上限。
- rw12-632 的北侧过渡方案（Z 偏移 -4 米）让 16012 个街段全部连通，但覆盖 q5-i-292c048ddb71c742 楼门上方，楼前接线起始高度被误判为 2.598 米。该版归档在 north-audit.json、before-doorLayers.json 和 before-buildings.json.gz。正式方案采用南侧（Z 偏移 +7.5 米），门及步道均未改动。doorLayers.json 以 0.10 米步长双向核对所有正式楼前线是否误上坡，完整场景另验墙体、水和高差。
- ramp.json 逐一列出正式 39 个分层区间与旧网地面边的邻近检查。在局部图以 0.08、0.31、0.4 米三档步长双向携带上一点高度，发现异常计入 issues。这里只检查误上坡侧落的风险，高架本身与水、墙及到达性另由全场景检验。grade.json 与 grade-paths.json.gz 是三个重点坡道附近 9 个街段入口及 1 个楼门往返实走。

- all.json 逐 ID 保存由钟楼 (16.7, 8.06) 到 260 条原街段入口和两座楼门口的行程。from、to 为世界 X、Z，metres 是总米数，steps 为按方向及前序高度核验的陆路采样数，ms 是预载场景检索耗时。walks 中每段都需通过，ferries 单列乘船段。离岛和两栋楼另有 return 反向行程，离岛 walkOnly 必须为 false。
- paths.json.gz 是全程折点，含返程和两岛换乘。解压为 JSON 数组。先走 path，再依次自每段 ferries 的 from 登船，沿 water 至 to 下船，接走 after。transfer.json 是两岛互达的单独记录。sea.json 按 0.2 米以内间距逐点检查航线在水面、无地面且不能步行，登船短栈桥另计。
- ui.json 为地图实际选取的 100 个推荐入口，锁定基线 ID 与原坐标。links.json 是 338 条联络路的双向 0.65 米净空、0.1 米步长核验，非分层路另查原水面。water.json 单列 49 个既有过水段。buildings.json.gz 为全部楼前步道的 0.31 米净空、0.2 米步长检验。
- audit.json 汇总回归。physicalPaths.json 每行是 [街段 ID, 逐边到达距离的四舍五入米数]。从钟楼出发，在真实图上逐边逼近，沿路携带上一步高度，超过 0.54 米的高差不纳入。树上距离仅为证实连通的路径长度，不代表导航最短距离。无法由树直接接入的入口改用正式 journey 逐条检验，详见 fallback.json。两部分去重后才能统计全网。此处不宣称全部 16012 个入口都做了单独 UI 点选。
- 为避免在海上拼出步行直线，纯步行 route 不跨岛，混合行程 journey 才规划渡运。岸线来自本地 PBF，船行折线以连续海面及游戏水域的交集为约束。shore.py、docks.py、land.mjs、sail.py 保留选址和航路生成过程。重生成会写入游戏航线，常规回归不运行这些脚本。
- shared.mjs 预加载 44363 个碰撞格及古城、地标、沿街、骑行与其他模型。路径每段以不大于 0.31 米步长独立复走，按前一步高度选择坡道或地面。静态场景可复用已验证边，正式游戏保持动态探测。渲染无关的画布绘制使用空画布。
- batch219.json 和 batch219-partial.json 为旧 328 条联络道的过渡结果。水头分量 519 经 rw12-680 连 520，再经 rw11-681 连回主网。早期快照缺后者。含这座天桥的正式结果按这两个入口优先排序，见 all.json 前两行。current.json.gz 是返工前分量和受限面的协作底稿，非回归结果。

