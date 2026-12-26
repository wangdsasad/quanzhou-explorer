# 网上泉州 · 丰泽、鲤城、晋江三地漫游

v0.3 在保留钟楼、西街和原有四个城市地标的基础上，加入丰泽区、鲤城区和晋江市的地点、道路与地理底图。Web 入口从本目录运行，独立离线入口生成在项目上一级的 [网上泉州·三地漫游.html](../网上泉州·三地漫游.html)。根目录原有的 [网上泉州.html](../网上泉州.html) 不会被构建脚本覆盖。

## 本地运行

在 `v0.3` 目录执行以下命令。首次运行先安装锁文件中的依赖。

```powershell
npm ci
npm run dev
```

浏览器中按 M 打开地图。全城地图可按地点或街镇搜索，可进入航拍或步行，并查看已登记来源。安平桥步行面包含桥面和引坡高度，水面侧缘不可通行。

## 构建和验收

```powershell
npm run build
npm run acceptance
```

`npm run build` 会先运行完整 TypeScript 检查，再生成 `dist` Web 产物和上一级目录的独立离线 HTML。`npm run acceptance` 继续检查镇街覆盖、离线文件嵌入、地图与来源 UI、所有新地点落点与 G 返回、旧城回归和窄屏布局。浏览器测试默认使用本机 Chrome，可通过 `BROWSER` 环境变量指定 Playwright 支持的浏览器渠道。

单项检查可分别运行。

```powershell
npm run typecheck
node tools/check-completeness.mjs
node tools/check-offline.mjs
node tools/test.mjs
```

离线构建只写入 `../网上泉州·三地漫游.html`。它内嵌旧版街区数据、新增 OSM 底图、地标数据与脚本，不在打开时请求网络。地图面板提供合并数据和增量底图两个 JSON 下载入口，导出中保留 OSM 署名与 ODbL 1.0 标记。

## 项目分层

- `src/main.ts` 管理主交互、地点搜索、来源查看、步行与航拍
- `src/views.ts` 接入原城市与扩建场景，并统一地面与落点计算
- `src/atlas.ts` 绘制全城地图、行政区边界、缩放与本地雷达
- `expansion/world/index.ts` 合并地点、模型、底图和边界数据
- `expansion/fz`、`expansion/lc`、`expansion/jn`、`expansion/js` 保存对应分区数据
- `tests` 保存浏览器验收报告与截图

地图几何来自 OpenStreetMap contributors，按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。来源面板会区分已核对的画面、文字或地图资料与尚未播放核验的视频线索。
