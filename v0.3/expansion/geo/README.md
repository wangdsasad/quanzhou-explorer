# v0.3 三地空间底图

本目录提供 `base.json` 以及可重建脚本和逐镇街校验记录。数据范围是丰泽区、鲤城区、晋江市的 36 个街道或镇，并保留了必要的边界连接。`v0.2/public/region.json`、旧入口和其他组目录均未修改。

## 数据内容

`base.json` 使用计划约定的 WGS84 局部坐标，原点为 `[118.5865803, 24.9153194]`，`x=(lon−118.5865803)×101020`，`z=(24.9153194−lat)×110770`。`bounds`、`boundaries`、道路、水面和地点检查全部使用同一局部米制 X/Z 坐标。该近似坐标随纬度和离原点距离产生误差，不能用于测绘。

- `roads` 来自 OSM `highway` way 的实际节点顺序。`bridge` 标记来自 OSM 桥梁标签。宽度优先用 `width` 或 `lanes`，其余按 highway 类别估算。
- `water` 来自 OSM 水面多边形和河、渠、溪等 OSM 线状水系的窄幅缓冲。缺少宽度标签时，河道宽度为估算值。未推断或填充未能判定的开海区域。
- `shorelines` 保存 OSM `natural=coastline` 岸线折线，不作为海面填充边界。
- `parks` 来自 OSM 公园、绿地和自然覆盖面。
- `lots` 只含 OSM 建筑轮廓。为了匹配旧 `Area` 格式，轮廓转成最小旋转矩形，朝向与长宽来自轮廓；高度优先使用 `height` 或 `building:levels`，缺失时按用途估算。
- `trees` 只含 OSM 已标注的 `natural=tree` 点，不补程序化树阵。
- `boundaries` 含 3 个区级外边界、36 个镇街边界，以及清濛经济开发区和安平开发区两个单列边界。边界的多岛外环均保留，未把开发区算入 36 个镇街。

增量渲染要素避开 v0.2 的保守 X/Z 矩形范围 `[-2380,-5650,10800,1250]`，避免与原图层重复。行政边界仍保留完整全域形状。合并地图的边界范围由旧底图和新 `base.bounds` 共同决定。

## 来源与许可

- 福建 OSM PBF 由 [Geofabrik 福建下载页](https://download.geofabrik.de/asia/china/fujian/index.html)提供，原始数据来自 OpenStreetMap 贡献者。
- 区级和镇街行政关系来自 [OpenStreetMap relation API](https://api.openstreetmap.org/)。清单、根 relation ID、文件 SHA-256、服务端 `Last-Modified` 和许可证记录在 `sources.json`。
- OSM 数据按 ODbL 1.0 提供，项目需保留 `© OpenStreetMap contributors` 署名及许可证链接。派生数据库也按 ODbL 1.0 处理。
- API XML 只在内存中解析。项目目录不保存 API 原始响应，也不保存 API 返回的贡献者用户名或用户 ID。

## 重建

需要 Python 3.11 或兼容版本、`osmium` 和 `shapely`。联网重建会下载福建省 PBF，并对三个区级 relation 各请求一次完整关系。默认 PBF 缓存在系统临时目录。

```powershell
python -m pip install osmium shapely
python v0.3/expansion/geo/build_base.py
```

使用本地 PBF 时可传入 `--pbf`，并以 `--snapshot-last-modified` 填入该文件经 HTTP 头核实的 UTC 时间。脚本写出 `base.json`、`sources.json`、`coverage.json` 和 `validation.json`。

## 实测与限制

本次记录见 `coverage.json` 和 `validation.json`。它们包括 36 个单元分别统计的 OSM 路长、桥梁、建筑轮廓、所有已交付地点的行政区内外、水面命中、道路近邻，以及 v0.2 与新水面的合并几何检查。

水面在 1 毫米局部坐标输出精度下执行拓扑检查。自交面用 GEOS `buffer(0)` 修复并拆为有效多边形组件，零面积退化内环剔除。修复前后水面面积差写入校验记录，阈值为 1%。这不会按模型出生点挖水面缺口。

当前 OSM 对地面树木点的覆盖很稀疏，建筑高度和不少道路宽度需要估算。不能据此声称逐栋或逐树还原。旧版河道端点仍属于 v0.2 原始图层，本组未重写它们；集成时仍应检查旧、新水面在旧图层边缘的接缝。`coverage.json` 也列出没有桥梁标签但与 OSM 水面相交的道路段，需与桥梁模型及现场资料复核。
