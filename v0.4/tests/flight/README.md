# 三维场景导出与实机复核

在 `v0.4` 内按顺序运行。先让场景、楼前路径、路网连接及绕行数据落盘。

```powershell
node --max-old-space-size=7500 tests/flight/buildGeometry.mjs
node tests/flight/mapGaps.mjs
node tests/flight/checkGeometry.mjs
```

第一步在独立 Vite 模块中加载场景和地标，遍历完整分区，生成两份数据。它会核对输入文件内容，如果生成途中模型或路径更新，应重跑。第二步对地图中心线做快速检查。第三步使用 Chrome 和游戏主入口，端口 5197，结束后关闭浏览器和开发服。三步均无需生产打包。

## 地图与实景

- `expansion/world/sceneGeometry.json` 的坐标为游戏世界的 X、Z，单位米，保留到毫米。建筑按 `{id,ring}` 保存地面轮廓，原建筑裁成多片时保留同一 ID。地标仍由专属到访点定位。街景和独立轮廓使用实际保留的模型，古城骑楼按底层退进量收边。
- 路面按 `{id,points,width}` 保存。取自实际底板，断口、宽度变化和跨水铺装边界处分段。古城按铺装三角形裁切，两馆广场另查近景模型顶面。跨水路面是否为推估见 `expansion/world/waterCrossings.json`，以 `roadId` 和端点对应底板。推估只说明现有道路连续，桥型尚未核实。
- 楼前接路沿用 `buildingLinks.json` 的 `path`。路网补接沿用 `src/roadRouterLinks.json` 的 `points`。仅将实景中需要新增的部分写到 `src/sceneLinksData.json`，行格式为 `[id,x,z,u,v,width,kind,y]`。重合的路面、人行道和手工铺装复用原网格。渲染器不改地面高度、碰撞或通行权限。

## 复核记录

- `geometry-report.json` 记录分区、网格底板、建筑分类、裁切片数、基线缺失 ID 和输入指纹。
- `link-report.json` 的 `checks` 对照原线与运行线，`allFaults` 按原线路程追溯 1,193 个受阻采样点。原线因真实障碍保留的不可走点要与改线结果分开查看。详细的楼前、路网和场地检查见 `groups`。其中 `covered` 为复用路面，`authored` 为模型内铺装，`painted` 为新增石板，`excluded` 为避让段，单位均为米。`rejected` 表示存在未通过的检查。地图覆盖本身不能证明通行。
- `scene-check.json` 记录游戏地图逐街显示、全量楼前及路网路径每 0.2 米通行、逐块新增铺装向下射线、恢复楼体的逐顶点比对、推估路面实机抽查。每处推估路面沿线验走，并在最长一段的中点检查实际渲染。现场截图见 `link-0.jpg` 至 `link-3.jpg`。

飞行控制另用 `node tests/flight/check.mjs --integrated` 复核，避免与上述浏览器测试同时占用端口。
