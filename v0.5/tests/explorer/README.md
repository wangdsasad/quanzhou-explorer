# 百镇地图与场景核对

按 **M → 百镇总览**，可在九个区县与功能区之间浏览，切换原有 28 镇街或第一至三步的 8、19、45 镇街。总览按实际街道取景，数字为区县下的镇街数或镇街下的街段数。带星号的归属按聚落位置推估。镇街卡展示已核验的推荐入口、导航、飞行，列表第一行同样是推荐入口。镇街内的方向和距离相对该入口。楼前按钮列出已在场景中保留、具备接线的沿街楼。近距可点击轮廓，路宽、门位和外观含推估。游戏可达性不代表现实通行状况。

在 `v0.5` 目录中一次只运行一个脚本。Chrome 测试使用 5195 端口并在退出时关闭服务。

- `node tests/explorer/towns.mjs` 从游戏入口检查地图、三步检索、100 个推荐入口、16,012 条高亮线、旧受检清单、离岛提示、旧全城图，以及每步各一例导航、楼前步行、小地图和飞行，写入 `town-report.json`。
- `node tests/explorer/towns.mjs --map` 使用独立地图页与实际场景数据，无三维运行和导航测试。检查浏览器公开接口、界面与响应布局，写入 `map-report.json`。
- `node tests/explorer/townGeometry.mjs --strict` 使用 Vite SSR 加载运行时场景，无需 Chrome。对照所有新增楼体的归属、轮廓内锚点、楼前入口及道路接点，核验每个推荐入口和全部街段的高亮长度，写入 `geometry-report.json`。

打开地图后可在浏览器控制台运行以下命令。若需核对画面，请等下一帧绘制完成再读 `visible()`。

```js
const m = window.quanzhouMap
m.overview(3)
m.towns().map(t=>[t.key, t.entryId, t.verified, t.streets, t.buildings])
m.focusTown('惠安县', '崇武镇')
const town=m.town('惠安县', '崇武镇')
m.focus(town.entryId)
m.street(town.entryId)
m.focus(town.buildingIds[0])
m.building(town.buildingIds[0])
m.visible().radar
```

[百镇全图](town-overview.png) · [镇街卡](town-local.png) · [手机界面](town-phone-local.png) · [楼前接线](town-house.png) · [旧全城图](town-atlas.png)

## 旧地点和原始 ID

在游戏中按 **M**。点分类栏右侧的筛选图标，选择 **受检楼栋** 或 **复核街段**。普通地点菜单保持原有总数。可直接在搜索框粘贴完整的原始建筑或街段 ID，再按回车。楼栋卡上的编号可复制。

放大后，青色轮廓代表已有楼前步道数据的受检楼，浅橙轮廓代表入口待核。点选楼栋后，金色标出实际楼体分片，金点为楼前入口，青点为接到道路的位置。步行和飞到楼前均使用接线第一点。没有入口依据时只能从空中查看。选中街段后显示有实际路面支撑的高亮区间；未覆盖的区间不补画。地图高亮范围不等于碰撞通行结论。

## 公开核对接口

游戏启动后在浏览器控制台使用 `window.quanzhouMap`。除了 `focus` 需要打开地图，读取数据不必切换模式。查询均返回独立副本。

```js
const m = window.quanzhouMap
const ids = m.reviewIDs()
m.summary()
const id = ids.buildings.find(id => m.building(id).link)
m.focus(id)
const b = m.building(id)
m.atScreen(...m.toScreen(...b.anchor))
m.visible()
m.road(b.link.roadId)
m.street(ids.streets[0])
```

- `reviewIDs()` 给出 556 个楼栋和 90 个街段的原始 ID。
- `building(id)` 返回同一 ID 的全部边界 `rings`、轮廓内的点 `anchor`、接路记录 `link`。缺线时 `link` 为 `null`。建筑前缀 `building:` 仅用于游戏交互对象。
- `street(id)` 返回原线 `originalPoints`、运行时中心线 `points`、原入口和现入口、变更说明、实际高亮分段 `displayed` 及两种长度。路段坐标以场景米制 X、Z 表示。
- `road(id)` 返回三维导出中同一编号的所有路面分段。旧路名、改线和桥面不能仅靠字符串拼接互认，需要核对坐标。
- `visible()` 提供当前大图提交的楼体、路面、接路 ID，及小地图缓存覆盖的对应 ID。小地图缓存含视窗边缘外的预绘区域。投影以全屏地图左上角为原点，使用 CSS 像素。
- `focus(id)` 只改变地图选中状态和图幅。不会传送角色，也不会生成导航。真实步行与飞行从地点卡进入。

## 独立自测

在 v0.5 目录执行 `node tests/explorer/alignment.mjs`。脚本使用 5195 端口，退出时关闭开发服。它在 Chrome 中对照两份场景导出，逐栋检查轮廓、接线与点击命中，逐街记录原线、现线和高亮长度，检查实际落点和旧全城图。结果保存在本目录的 `alignment.json`。需要单独检查未接路、未匹配、覆盖缺口和通行测试结果。地图核对不改变碰撞规则。

搜索“九十九溪”或在右侧筛选中选“推估跨水路面”。跨水记录按 `waterCrossings.json` 各行的 `streets` 关联。卡片给出“按连续道路推估跨水路面 · 桥型未核实”，显示 `wetMeters` 的合计和分项。点每一处的定位按钮放大到对应位置。跨水记录只作信息标注，路面来自三维导出的分段。多处跨水示例为 `jn-r2-road-8a69216a4a204286`，单处示例为 `jn-r2-road-024024ac993285d4`。在控制台读 `m.street(id).crossings`、`wetMeters`、`waterName` 和 `notice`。

改线示例可在搜索框粘贴 `jn-r2-road-9b43f67fb1ce1531`。卡片分列原线和步行绕行的米数，说明绕行原因。橙色虚线只在选中时出现。它表示经过现有路面的步行路径，沿途道路仍沿用各自的原名。导航里程是当前位置到入口的路线，单独显示。

`m.street(id)` 的 `originalMeters`、`currentMeters` 和 `displayedMeters` 分别为原线长度、运行时长度和受实际路面支撑的高亮长度。核对水域时请同时查看原线、运行时线和三维通行探测结果。

执行 alignment.mjs 后可查看 [手机点选](audit-phone.png)、[实景落点](audit-door.png)、[上帝飞行](audit-flight.png)、[桌面绕行](audit-detour-desktop.png) 和 [手机绕行](audit-detour-phone.png)。
