# 实拍立面复核

[实机截图索引](review.html) 中每张图可打开大图，[逐栋记录](review.json) 保存朝向、视点、构件、命中和帧编号。[原片核读](frames.md) 说明本组取得的西街时码与限制。其他取证组的时码、原始页、存档帧索引按同一 frameId 在 expansion/footage/11–16.json 内查询。首批 56 个对象，第二批在原有 56 个 ID 上增补 8 项。64 个对象包含旧城件、独立建筑、参数楼和局部，多栋可以绑定一条街，不能据此认为全部 7476 街段、8972 栋均已实拍。

## 电脑网页第二批

改动对象与原帧对照见 [第二轮记录](second.md)、[桌面视点索引](desktop.html)。第 1 批 822088 保留在 [原始索引](822088/review.html)。本批只测电脑网页。重导的三个地面文件与 822088 的 SHA-256 均一致，沿用该版全量通行、射线和 15 地块物理记录，未重跑整套交通测试。12 个新改对象各测 1280×800、1280×720、1360×765。其余对象保留取景不变，全 64 个重跑近景检查。

在 v0.5 执行 `node tests/footage/17/inspect.mjs "777a2c14766e7415|base-lot:477|1315123275|1352092086|1355176874|121792558[78]|1355105535|1582797669|1509403880|15094351(49|50)" --desktop` 后依次运行无选项的 inspect.mjs、verify.mjs、verifyDesktop.mjs。最后一项会检查原 56 个 ID 和楼面号保留、取景变化仅 4 项、原参数除枪楼修色外保持一致、全 36 张桌面视点和 36 张带 HUD 原图存在，以及正式产物与此前地面哈希完全相同。

## 实机检查

在运行中的游戏开发者控制台只读调用 `quanzhouFootage3D.building('base-lot:658')`。看 face.part、face.edge 确认原模型分片和实际外墙。view.at 与 view.target 为游戏坐标的相机与目标 [x,y,z]，不会改变状态。没有经过近景加载时 status 为 not-streamed，不能计作已绘制。进入地图点“看立面”后，同一查询应返回 drawn，applied 列出实际构件使用的参数，pending 保留任何未应用字段。合批的旧城构件和本体不会额外标记单独网格。沿街露天看台的目标面是原地面边，不是座椅后排，正中射线可穿越露天空间，应同时看截图。

游戏内不存第三方影像、对白、音轨、实拍商标或可识别个人信息。像素颜色、装饰深度、阴影、非实测高度、坡度、装饰重复量和座位行数均属示意。梧林戏台只还原可见长檐、木构和局部屋面。安海西楼 657 仅上檐，东楼 658 双檐和几何花墙。38 秒影像不能确定楼阁对应钟或鼓。鞋纺城 262 保留原地面车道，立面上部横梁是取景比例示意。体育场原落地轮廓保持，座席与弧棚按当前环截面绘制。

## 地面约束

1. 在 v0.5 执行 `python tests/footage/17/angles.py` 从本地 OSM 快照复核中心、旋转角和外环，结果为 angles.csv 和 candidates.json。仅对有独立对应的 15 个 ID 处理，原始底图不变。
2. `python tests/footage/17/checkLots.py` 对路面、楼体、楼前接线、路网和水面做多边形交集测试。`python tests/footage/17/correct.py` 输出 trial.json。164、262、373 在原路面外留 29 厘米，262 仍是同一 ID 的两个地面分片。657 在 656 外留 9.6 厘米。相邻 655、659 本身重叠，均未更改，未计入证据。
3. `node tests/footage/17/candidate.mjs --candidate-lots` 把试算数据仅在开发服务器内代入，按外沿 10 厘米和内部 75 厘米采样，检查所有原围挡、模型、水面与新墙体。试算通过后将同一份 trial.json 用作 src/footageLots.json，正式跑该脚本时去掉选项。
4. `node --max-old-space-size=5600 tests/flight/buildGeometry.mjs` 导出后运行 `node tests/footage/17/compare.mjs`。冻结前置文件 frozen.json 和 temple-before.json 不得重建。比较时先还原两座楼阁的旧版记录复核第一次冻结的非目标轮廓整体哈希，再逐环核 15 栋新地面几何。compare 只检验数据，不修正模型。所有道路和全部原 ID 都须与冻结文件完全一致。
5. 先后执行 tests/flight 下 verifyExport.mjs --record、checkMesh.mjs、routerCoverage.mjs、rampOverlap.mjs --live、rampRegression.mjs、checkGeometry.mjs --full、reworkById.mjs、verifyExport.mjs。正常复核无需重新写入哈希，直接运行末项。用 `node tests/footage/17/inspect.mjs` 通过游戏实际入口逐栋截取像素，再运行 `node tests/footage/17/verify.mjs` 核验实机图、地块、来源与物理采样。各浏览器测试独占端口 5197，用后自动关闭。
