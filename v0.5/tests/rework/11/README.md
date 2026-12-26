## 11 组交付和复核

固定 149 个入口归入 55 个基线分组。以 14 组 current.json.gz 的实际地面分量重建接点，按原 ID 关联旧分组，未挪动任何入口。47 条地面绕行，8 条有独立上层的人行天桥，路宽均 1.6 米，总长约 36.21 公里。分层只在两侧干地接地，平台 5.8 米，两端各 24 米坡面（螺阳 rw11-666 两端各 19 米，洛阳 rw11-579 两端各 17 米，避开旧路），平面路和天桥不共享中段节点。全部属于游戏推估，未主张现实设施存在或现实可通行。

- [links11.json](../links11.json) 与 [layers11.json](../layers11.json) 为正式接口。14 组已合并全部 55 条，12 组已合并 8 个区间。17 组已导出地图实线。8 处平台的导出坐标、宽度和高度与正式物理表逐项一致。
- [byId.csv](byId.csv) 对同一原目标列出区县、镇街、入口坐标、基线组号、关联步道、两轮不同检查。683 接同侧 594，667 接同侧 666，均保留本组原 ID。所属接线是本分量的接路工程，正式最短路线可能选择其他组已合并的更短通路。
- [clearance.json](clearance.json) 对比 1,602 个地面受限道路面和正式层数据，路面向外留出本组完整半路宽 0.8 米，天桥处用平台覆盖，8 处均不把坡道设在限制带内。7 处跨 trunk，青阳 378 跨 OSM 792756645 的 access=private 道路。该受限路和桥下区域没有新增路由接点。既有交叉层结构不会与上层几何重叠。
- [proposedPhysical.json](proposedPhysical.json) 使用真实三维物理逐 0.2 米独立检查所有 55 条接线，检查半径 0.65 米、地面水域和墙体，共 181,190 步，0 拒绝。此项专门检验下方干地。在 [proposedWalk.json](proposedWalk.json) 中按 0.4 米采样，从 (16.7,8.06) 路由到 149 个原点全部通过。该轮使用本组候选接线，正式层高度另独立复验。
- [levelCheck.json](levelCheck.json) 直接读取正式 layers5.ts 的 layerFloor，按 0.1 米逐步跟踪上次脚底高度，正反向 110 条，共 724,694 处。最大单步高差约 0.0342 米。全部坡根落地、桥面达到 5.8 米，下层在平台区不能跃上桥面。
- [summary11.json](summary11.json) 记录本组实测和 14 组合并报告逐项对照，不把两轮样本当作互相独立的实地证据。

## 复跑

在 tests/rework/11 运行。输入保留原验收 remaining.json、14/current.json.gz 和 14/coast.json 以及旧路网、实际建筑轮廓、正式水面和海岸。地面搜索先按干地四连通性过滤，用不切墙角的多源路径搜索查找同侧绕行，再把折线每一段对回矢量避障范围。不能在地面接通的分组优先接已经绕行的相邻路组，其余检查双端干地、平台覆盖、坡面长度和层间隔离。

1. 如需重跑完整生成，在 PowerShell 用 g++ -std=c++17 -shared -O3 -static-libgcc -static-libstdc++ search11.cpp -o search11.dll 编译本地加速器。只供测试，不进入游戏。无该文件时 route11.py 有 Python 回退，浮点排序可能不同，以已交付折点为准。
2. 依次运行 python -X utf8 route11.py、python -X utf8 diagnosis.py、python -X utf8 options.py。current.json 对应 45 条首批干地，节点号以 14 组第一版 current.json.gz 为准。zones.py 为绘制十处受阻区域的诊断脚本，蓝色为待接支路，绿色为已通路，红色为受限车道，灰色为水面、建筑或边界外。
3. 使用 node --max-old-space-size=7168 check.mjs current --route --one 测第一批候选。运行 python -X utf8 finalize.py 生成本组 proposed.json、elevation.json；仅加 --publish 才会替换本组两个交付文件。运行 node --max-old-space-size=7168 check.mjs proposed --route 可复测本组全部候选。上述场景脚本使用 5191，不可并发。
4. 现有正式场景无需再生成。只读检查可用 python -X utf8 audit11.py、node height11.mjs、python -X utf8 summary11.py。live11.mjs 为合并后的可选全场景脚本，内存开销较高，当前采用 14 组正式合并复核报告。全部输出仅写本组测试目录。


### 旧地面回归

17:05 冻结版仅变更 rw11-666 和 rw11-579 两个坡道参数。使用 node regression666.mjs 及 node regression666.mjs --579 对正式层数据作旧路双向地面高度检查。两个旧路测试段均没有误抬升，细节见 regression666.json、regression579.json。height11.mjs 确认所有本组接线的连续步高。byId.csv 和 proposedWalk.json 为前轮原点通行记录，最终全城逐线与实物检查以 14、17 组最新冻结版报告为准。
