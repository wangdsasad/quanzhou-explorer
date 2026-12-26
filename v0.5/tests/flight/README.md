# 三维场景导出与实机复核

在 `v0.5` 内按顺序运行。先让场景、楼前路径、路网连接及绕行数据落盘。开发期 checkGeometry 省略 `--full` 时，仅巡检已接入的镇街。冻结后的正式检查必须保留 `--full`。

```powershell
node tests/flight/reworkMeshes.mjs
node --max-old-space-size=7500 tests/flight/buildGeometry.mjs
node tests/flight/joinRoads.mjs
node tests/flight/doorCheck.mjs
node --max-old-space-size=6100 tests/flight/checkMuseum.mjs --live
node --max-old-space-size=1024 tests/flight/checkMesh.mjs
node tests/flight/routerCoverage.mjs
node tests/flight/mapGaps.mjs --strict
node tests/flight/verifyExport.mjs --record
node tests/flight/rampOverlap.mjs --live
node tests/flight/slope666.mjs
node tests/flight/rampRegression.mjs
node --no-warnings tests/flight/rampDoors.mjs
node tests/flight/checkGeometry.mjs --full
node tests/flight/reworkById.mjs
node tests/flight/check.mjs --extent --integrated
node tests/flight/verifyExport.mjs
```

首条命令在独立 Vite 模块中加载场景和地标，只遍历实际登记的分区，生成三份数据。它会核对输入文件内容，如果生成途中模型或路径更新，应重跑。接着复读序列化的楼前接线与轮廓，独立加载实际网格逐块做射线检查，再核对地图中心线。`checkGeometry` 和 `check` 使用 Chrome，端口 5197，结束后关闭浏览器和开发服。全程无需生产打包。

## 地图与实景

- `src/sceneLinksFerry.ts` 使用 `src/roadRouterFerries.json` 的陆端、岛端和水上折线。石井四个目标共用同一航线，南埔一个目标使用另一条。两岸均有游戏推估码头和候船，船中心与实际航行坐标同步。跨海距离不计入步行铺装。游戏路线及设施不代表现实班次、通行权或实测桥型。
- `src/sceneLinksLayers.ts` 按 `expansion/world/layers5.json` 的 deck 和 heights 构建每段斜面。制图逐段保留 kind、heights、start、end、rise、ramp。分层区间从地面补铺中切除，同一路线可有多个区间。上层渡槽水面按 aqueduct 的独立标高，不能作为步道。
- `src/sceneLinksArcade.ts` 从正式 `expansion/world/arcade13.json` 读取两处推估门面和完整梁上体量。首层墙体、碰撞由县域模块按同一数据生成，地图按三片同 ID 底层轮廓表达。新增 1542、1543 两条接线附在 `src/sceneLinks5.json` 尾部，各自保留 path、roadId、sceneRoadId、inferred 和来源。原 554 条和 36,531 条保持原 ID。

- `expansion/world/sceneGeometry.json` 的坐标为游戏世界的 X、Z，单位米，保留到毫米。建筑按 `{id,ring}` 保存地面轮廓，原建筑裁成多片时保留同一 ID。地标仍由专属到访点定位。街景和独立轮廓使用实际保留的模型，古城骑楼按底层退进量收边。
- 路面按 `{id,points,width}` 保存。取自实际底板，断口、宽度变化和跨水铺装边界处分段。古城按铺装三角形裁切，两馆广场另查近景模型顶面。跨水路面是否为推估见 `expansion/world/waterCrossings.json`，以 `roadId` 和端点对应底板。推估只说明现有道路连续，桥型尚未核实。
- 楼前接路沿用 `buildingLinks.json` 的 `path`。路网补接沿用 `src/roadRouterLinks.json` 的 `points`。仅将实景中需要新增的部分写到 `src/sceneLinksData.json`，行格式为 `[id,x,z,u,v,width,kind,y]`。重合的路面、人行道和手工铺装复用原网格。渲染器不改地面高度、碰撞或通行权限。

## 复核记录

- 最终以 17:08:16 发布的 632 坡面修正版为准。`rampDoors.mjs` 逐一检查楼前到道路的全部 37,087 条接线，对所有平台和斜坡全宽求交，再依照实际层面选择函数双向检查每个楼前脚点。门外点位置以正式 sceneLinks5 和旧 buildingLinks 为准。最新结果见 `rampDoors.json`。

- `rampOverlap.mjs --live` 用完整宽度求交并核对 39 段的地图投影和高度。记录的投影相交包含桥头正常接坡和原路延续。核查 579、632、666 时，旧道路误爬坡的三处全宽相交均须为零。`rampRegression.mjs` 用原来有问题的 4 条地面边和 3 条完整上层步道双向复验，另按 2 厘米射线检查。`slope666.mjs` 复核整条螺城旧街和新坡道。坡面最新证据取自这三项与 `reworkMeshes.json`，先前 `scene-check.json` 仍保留旧版浏览器结果以便追溯。

- `reworkMeshes.mjs` 在内存中加载正式模型，检验甲板、两向航行和上下船时角色脚下网格、每处桥面斜坡、渡槽和两处门面。报告中 demo 为单独的合成测试，actual 只计正式数据。浏览器全检使用两张码头卡片设定画面检查的起点，实际登船后记录船位、相机可见范围、海面不可步行、乘员同步和抵达位置。全程步行与渡运的连通性由路由组另行实走。
- `reworkById.mjs` 需要路由组完成 `tests/rework/14/all.json` 后运行，按固定原入口逐一比对从钟楼出发的连续实走记录、实绘路面、分层、渡运、两门入口，结果为 `reworkById.json`。文件中的步数和里程来自路由组，模型与铺面证据来自本组的浏览器、射线与连续求交复核。

- `routerCoverage.mjs` 从交付几何重新建立有限矩形索引，逐段裁切全部联络线及新增推估过水线，记录未被覆盖的区间。连续求交不扩宽矩形，另按 0.2 米间距复查，结果见 `routerCoverage.json`。联络石板在已有铺面边界处保留完整坐标精度，整条折线完成切割后才注册为后续路线的可用铺面。浏览器测试另行双向检查联络线和全部推估过水的实际通行。

- `checkMuseum.mjs --live` 可在同一场景中复核补密楼体和楼前路径。加 `--strict` 的 mapGaps 用 0.25 米步长核对全街段可见铺装。verifyExport 只在 --record 时写入三份交付文件、公共依赖及源码输入的 SHA-256 清单，之后运行直接比对。
- `crossing-records.json` 描述从实际底板采集的推估过水区间，保留原方向、折点、路宽和结构未核说明。独立的 `node tests/flight/checkSpans.mjs` 可直接从场景重新采样这些区间，不会写入交付文件。

- `checkMuseum.mjs` 在内存里重算两馆道路与补铺网格，核对泉博两个旧接缝。沿原两条路线每 0.25 米检查地图覆盖，接缝前后 0.3 米按 1 毫米复核，并对实际模型和石板网格投射射线。只写 `museum-check.json`，不更新游戏数据。处于斜交边界的两馆道路和截点保留浮点坐标，避免毫米级取整放大成纵向缺口。
- `node tests/flight/checkDensity.mjs` 检查 13 组补密草稿中 q5-d- 楼体的门朝向、位置推估标注和现有路面接点。结果见 `density-check.json`，不能替代正式全场景碰撞与接线验收。

新增楼前接线的 `roadId` 对应 q5-r 街道资料，`streetId` 对应 q5-c 街段，`sceneRoadId` 对应 `sceneGeometry.roads` 真实铺装。先筛出末点在有限矩形内的路面，优先同一底图道路，再按轴线距离排序。完全没有落在铺装上时拒绝写出。旧版接线仍按原 roadId 查铺装。检查多片同 ID 的路面时应逐段检索。

- 新楼入口按 `doorPath`、`path`、`[door,roadPoint]` 的顺序取真实输入。检查实际楼体、路径端点、全线通行、可见路面和补铺条件。合格的增量写入 `src/sceneLinks5.json`，每行有 id、streetId、roadId、path。未核行写入 `link-report.json` 的 unverified，不挪动或覆盖旧 554 条。
- `legacy.json` 仅提取旧通行返工基线的街段 ID、受阻区间和楼栋 ID，方便在新版独立复查。旧版目录不作为测试输出。
- `geometry-report.json` 的 towns 依照 72 镇街目录逐项保留，包括未加载的镇街。每项记载入口、地图缺口、缺失楼体、越界及可复验样例。实机检查按镇街选择一条同时带合格楼体和路径的街道，依次操作地图高亮、街段飞行、楼前飞行、步行落地和小地图，检查镜头投影及建筑射线。结果见 `scene-check.json` 的 towns。
- `extent-check.json` 对照候选道路的全部折点与实际飞行边界，并在每镇最远点验证相机居中。该项单独验证飞行范围，不代表道路已通或楼体已载入。
- `doors.json` 记录楼外点至实际轮廓、接路点至所属街段的距离和接线 ID 对应关系。`mesh-check.json` 统计实际生成的三角面、网格缓冲大小和逐块射线漏检。
- `node tests/flight/checkGeometry.mjs --town-sample` 在主入口抽检清源街道、洛阳镇、九都镇、涂岭镇，结果写入 `town-sample.json`。此模式跳过耗时的全量射线与全街路径检查，不能代替正式全检。
- `node tests/flight/checkGeometry.mjs --visits` 用单个标签页逐一访问 72 镇街，跳过全量地图缓存和全部道路的浏览器检测，结果写入 `visits.json`。

- `geometry-report.json` 记录分区、网格底板、建筑分类、裁切片数、基线缺失 ID 和输入指纹。
- `link-report.json` 的 `checks` 对照原线与运行线，`allFaults` 按原线路程追溯 1,193 个受阻采样点。原线因真实障碍保留的不可走点要与改线结果分开查看。详细的楼前、路网和场地检查见 `groups`。其中 `covered` 为复用路面，`authored` 为模型内铺装，`painted` 为新增石板，`excluded` 为避让段，单位均为米。`rejected` 表示存在未通过的检查。地图覆盖本身不能证明通行。
- `scene-check.json` 记录游戏地图逐街显示、全量楼前及路网路径每 0.2 米通行、逐块新增铺装向下射线、恢复楼体的逐顶点比对、推估路面实机抽查。每处推估路面沿线验走，并在最长一段的中点检查实际渲染。现场截图见 `link-0.jpg` 至 `link-3.jpg`。

飞行控制另用 `node tests/flight/check.mjs --integrated` 复核，避免与上述浏览器测试同时占用端口。
