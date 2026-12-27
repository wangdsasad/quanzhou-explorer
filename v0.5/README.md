# 网上泉州 · 百镇漫游

这是网上泉州的主版本。打开[百镇漫游](../网上泉州·百镇漫游.html)，按 **M** 选择镇街，在钟楼、城东街道通源街和永宁镇石永二路观察人流变化。按 **N** 切换时段。

## 山地漫游

按 **L** 选「泉山路」和「沿路上山」，经山前环岛、清朋路走到步道内 220 米处。全程约 2.41 公里，途中可用方向键或 WASD 接管，也可在面板里改为下山。选「西湖望山」可从湖面上空看山，按 **V** 落地。重载平地图会重置当前位置和漫游状态。

[地形接入与扩图](地形接入.md) · [山地验收和陡坡清单](验收/山地地形/验收与待办.md) · [各版本进度与待办](../开发进度.md)

## 街头行人

行人只在玩家附近活动。钟楼和西街保留原有角色，其他路人使用简化服装、书包、帽子和发型区分。行人会结伴、聊天、看手机、在路边停留或候车。行人和电动车共用一段步道时，行人靠店铺侧，电动车靠路沿。详见[行人与性能检查](src/crowd/README.md)。

## 百镇公交

[从钟楼公交站出发](从钟楼坐公交.html) · [完整站序和换乘指南](公交线路.md) · [扩图手册与接入站查询](公交扩图手册.html) · [进度与全部任务](公交进度与任务.md)

按 **O** 搜站名、地标或线路，按 **M** 选「公交」看分区图。站旁步行按 **Enter** 或点击电子屏上车。到换乘点后再次按 **Enter** 继续。途中按 **X** 改选本段下车站，或在出发前选择「逐站停靠」。骑车时先按 **E** 下车。

全网 **201 条线路、807 个站名、1,524 处站台**，357 站可换线。第十一批新增东田山乡接驳和 6 条游戏快线，南安 13 路增停山西埔边和东田街中。按 **M** 选「公交 → 快线」可查看全部 14 条游戏快线。

西坑村、格头村、雪峰村都能直达东田美洋小学、东田镇政府和南安客运中心站。从三村到任一站最多换 2 次。原来需要换 4 次的 13,386 组有向行程现在都能在 3 次换乘内到达。[第十一批换乘复核](tests/bus/第十一批东田接驳复核.md) · [按站查线路](公交扩图手册.html#lookup)

第十批增加 8 条游戏快线、5 条跨区客运选段及 5 条公交选段，新增东湖公园、明湖路口、宝洲街中段和惠安汽车南站。

第十批与第九批的 800 站比较，280,946 组有向行程减少了换乘，最多换乘从 7 次降至 4 次。试从惠安动车站去霞峰村，搭惠南快线到罗东镇区，再换洪梅接驳。[第十批线路依据与复核](tests/bus/第十批跨区快线复核.md) · [查跨区线路](公交扩图手册.html#lookup)

第九批新增 44 条线路、177 个站名和 286 处站台，另为 5 条既有线路补站。南安本版村务目录中的 **426 个村居** 均有对应下车站。按 **O** 搜“九都镇新民村”，可在梅山汽车站坐南安 152 路到[新民洋顶](tests/bus/第九批新民洋顶.jpg)。下车后按 **Enter** 选“村口步行”，走约 24 米到新民村门楼。

[第九批复核报告](tests/bus/第九批南安复核.md) · [新增 193 个村居下车站和选址依据](tests/bus/第九批村居接入.csv) · [各侧往返步行距离](tests/bus/第九批村居步行复核.csv)

第八批接入南安洪濑、丰州、霞美、水头、石井 110 个村社，按公开线路选段 7 条，另设 20 条游戏接驳，给 K208 路、南安 151 路和 126 路补站。新增 111 个站名、222 处双屏站台。[第八批五镇复核](tests/bus/第八批五镇复核.md) · [110 个村社双侧步行表](tests/bus/第八批村居步行复核.csv)

按 **O** 搜“石井镇溪东村”，可从石井客运站坐 [738 路](tests/bus/第八批石井线路.jpg)到[石井溪东](tests/bus/第八批石井溪东.jpg)，下车后按 **Enter** 选“村口步行”。去洪濑镇跃进村中厝，坐四都接驳到跃进村口。

南安第七批的 57 个村居入口全部接通。随后开通南湖、水口、宫占 3 条游戏接驳，延伸 5 条接驳，补上另 13 个村口。虚线段用乘车过场连接。到站按 **Enter** 选“村口步行”，可以沿步道到门楼或街段入口。按 **O** 搜“园内村”可区分省新和康美两个方向。从南安客运中心站坐 26 路可到西埔村、[南安北站](tests/bus/南安北站.jpg)。去眉山的太山村，坐 117 路到天山村委会再换眉山接驳。[查询下车站和步行距离](公交扩图手册.html#lookup) · [南安 123 个已定位村居往返实测表](tests/bus/南安村落步行复核.csv) · [估位与游戏选址复查清单](tests/bus/南安村居选址复查.csv) · [前七批复核](tests/bus/南安公交复核.md)

从钟楼坐旅游 1 路到泉州木偶剧院，换旅游 7 路去[九日山](tests/bus/钟楼到九日山.jpg)。在崇武公交站可坐古城专线到崇武古城风景区，也可换[惠安 221 路](tests/bus/惠安221路地图.jpg)到大岞村和惠女民俗风情园。

从晋江博物馆搜“文化楼”，乘晋江 31 路在[东埔路口](tests/bus/东埔路口.jpg)下车，步行约 50 米到东埔村弧形文化楼。想去福林村红砖洋楼，在西吴村换游戏专设的福林接驳。

从福厦铁路泉州站坐 K208 路，在洪濑汽车站换[南安洪梅班线](tests/bus/泉州站到洪梅.jpg)。从梅山汽车站出发，可坐南安乐峰班线到乐峰街，再换南安向阳班线进山。城乡客运班线以公开起讫地为依据，中途停靠按游戏地图设置。

从钟楼坐旅游 4 路到玉坂村口，换 707 路去[龟山湾旅游区](tests/bus/钟楼去龟山湾.jpg)。想在海边提前下车，可在 707 路上按 **X**，选玉沙湾公园。

从钟楼坐旅游 1 路，选“嘉吉路口（市井十洲城）”可直接下车。想体验东海微公交，就选“市井十洲城”，在蟳埔菜市换车。想去梧林，在福厦高铁泉州南站选晋江工业游 2 号，乘复古铛铛车到下一站。

线路选取部分现实站点，在游戏路网上近似落位。过场按行程呈现城街、跨江、海岸和山村等风景。公交示意线只供选站，实际步行导航和海岛渡运仍遵循百镇地图通行规则。

在 v0.5 目录运行 `npm run build` 更新网页版及离线页，运行 `npm run test:bus` 检查网络、离线乘车及新站步行接入。普通游戏构建遇到仓库未包含的实拍复核图，会比对已归档的逐帧索引和场景校验值。`npm run check:footage` 和实拍候选构建仍要求本地原图。

## 地图范围

v0.5 保留西街、骑楼、旧地标、骑行、人物动作、随身道具和四果汤等玩法，沿用原版米制投影。原 28 个镇街的 4,979 个街段和 3,908 栋参数楼保留原始编号。新增数据分三步接入，实际载入数可在地图和逐街面板查询。

本轮共 16,012 段街路，新增 11,033 段，三步分别增加 2,497、3,142、5,394 段。第二轮增密后，新增 36,531 栋沿街模型，三步分别增加 6,089、10,391、20,051 栋。逐街参数资料共 40,439 栋。以上统计只计逐街参数楼，底图轮廓和古城建筑另计。

| 范围 | 镇街数 | 地区 |
| --- | ---: | --- |
| 原有 | 28 | 丰泽、鲤城、晋江原有街段 |
| 第一步 | 8 | 丰泽清源、东海，鲤城临江，晋江梅岭、陈埭、安海、深沪、金井 |
| 第二步 | 19 | 洛江 6、泉州台商投资区 4、石狮 9 |
| 第三步 | 45 | 南安 26、惠安 12、泉港 7，惠安不重复统计台商区 |

## 进入游戏

直接体验时，下载根目录的 [网上泉州·百镇漫游.html](../网上泉州·百镇漫游.html) 后用电脑浏览器打开即可。查看三地的实拍覆盖范围、楼体参数和前后对照，请见[实拍复核报告](验收/实拍复核/实机验收.md)。

从源码启动时，先在仓库根目录运行 `npm ci`，供各版本共用模块解析依赖。公开仓库收录[逐帧核对表](验收/实拍复核/离线/逐帧核对.csv)里的原片链接、时间点、材料路径和 SHA-256。视频复查截图保留在本地。执行 `npm run check:footage` 或 `npm run candidate:footage` 前，需按核对表恢复对应的复查材料。

在 v0.5 目录运行 `npm run dev`，访问 [本地入口](http://127.0.0.1:5196/)。正式构建输出为根目录的 [网上泉州·百镇漫游.html](../网上泉州·百镇漫游.html)，可用近期版本的 Chrome 或 Edge 双击离线打开。页面用浏览器内置的 DecompressionStream 解压较大的本地地理文件，解压后移除临时内容，无需联网。启动默认保留原骑行。按 **M** 打开地图，搜索镇街、道路或建筑，选中后可导航、步行或航拍。进入“逐街”后，可按区县和镇街筛选，选择道路查看分段长度、参数楼、估计依据、来源及功能按钮。

可把 `#street=` 加上 `encodeURIComponent(id)` 拼在地址末尾，例如 [泉州博物馆东侧园路](../网上泉州·百镇漫游.html#street=fz-r2-d632f7368420bf)。入口直接选中街段卡片，角色保留在初始位置，导航由玩家另行发起。编号无效时打开普通地图。原有 `#west`、`#ride`、`#clock` 及地标入口仍可用。

## 游戏渡运和分层步道

在地图选中石井或南埔的离岛入口，点“导航”。先沿陆路走到大陆侧渡口。距码头 4 米以内且路面无阻挡时，按 **B** 或点“登船”。骑行时先按 **E** 下车。人物沿栈桥走上甲板，船按地图中的航线移动。**空格** 切换 1、5、20、60 倍速，按住 **Shift** 临时加速。短航程会限制最高速度，方便看清航行。按 **R** 原路返航，**M** 暂停查看地图，**P** 保存照片。靠岸后按 **B** 下船，导航从岸上接续到原目标。手机可直接使用下方的操作按钮。

两条双向航线服务 5 个离岛入口。船、码头和航线为游戏推估，不能作为现实班次或乘船依据。地图“步行”按钮可直接定位到安全落点，此功能与导航分开。跨海寻路保留渡运步骤，不允许人物在水面行走。

新增 133 条游戏联络道，与原 205 条合计 338 条。原东海联络道 `network:q5-path-d0a1927b6e842540` 两个中间折点向东避墙 0.15 米，两端保留。38 条分层线路包含 39 段结构，其中上跨 9 段、步桥 29 段、渡槽下通道 1 段。地图按实际三维路面绘制。行走时按所在高度判断能否接上坡道。

## 如何看数据

第二轮增加 17 处沿原路推估的窄溪过水路面，结构未核。原 32 处过水记录保留，另有 256 个无依据的水中区间继续断开。路网接线、楼门步道与分层设施分别统计。

新增街段的 OSM 原始道路编号与游戏分段编号分别保留。没有真实路名的段按“未命名”检索。部分南安镇街缺少完整行政区边界，以公开聚落附近的道路估计归属，HUD 标注“附近”。OSM 楼面只能说明平面轮廓。楼高、门位、外观和补充楼体按资料分别标注估计依据，不计作逐栋实拍。离岛路段保留真实位置，能从空中查看或在安全位置落地不表示存在陆路连接。补绘的步道和道路接线为游戏通行推估，不能用作真实道路通行依据。

`expansion/region5/towns.json` 是新增 72 镇街清册。运行时使用 `base.json`、`corridors.json`、`streets.json`、`footprints.json` 和 `src/sceneLinks5.json`。旧底图索引保留，增量置尾。河口修正使用 `expansion/world/estuary5.json`，地图、导航和三维场景共用 `mergeArea`。合并下载保留原始数据，`surfaceCorrections.water0` 为修正后的河口，应用于 `original.water[0]` 后再合并增量。原 554 条接线和 36,531 条新增楼前步道保留。`base-lot:1542` 和 `base-lot:1543` 各自从原入口接至共用过厅，再走到 `base:571`，合计 37,087 条接线。两栋楼门位与过厅通行权均为游戏推估，现实情况待核。西街骑楼替代的两栋推估楼保留资料编号，不再绘制重叠轮廓。

## 街景设计清单

打开[图文清单（v0.4）](../v0.4/街景设计清单.html)或[文字版（v0.4）](../v0.4/街景设计清单.md)。在图文清单里可以查看[模型图册（v0.4）](../v0.4/街景设计清单.html#models)、[八组同机位对比（v0.4）](../v0.4/街景设计清单.html#compare)和[补充建议（v0.4）](../v0.4/街景设计清单.html#ideas)。勾选后可以调整优先级、写备注或添加新需求。选择保存在本机浏览器，点击“导出补充单”生成 Markdown 文件。图片使用项目相对路径，请保留清单与 src、tests 目录的相对位置。

普通街屋和一部分程序推断的商住楼共用 [facade.ts](src/streetscape/facade.ts) 的窗型和窗套。带来源记录、明确轮廓或专门立面配置的扩展建筑继续走原有逻辑。老城行道树、门前盆栽和花池与样板共用 [trees.ts](src/streetscape/trees.ts)、[gardens.ts](src/streetscape/gardens.ts) 和 [materials.ts](src/streetscape/materials.ts)。西街样板的地块组合和指定种植位置仍由 [west100](src/west100/README.md) 维护。

在 v0.5 目录执行 `npm run catalog:models` 重新渲染模型图。执行 `npm run build` 更新普通版后，可用 `npm run catalog:views` 重新拍摄八个机位。保留 tests/design/before 作为对照。运行 `npm run catalog` 生成清单，`npm run test:catalog` 检查图片、筛选、选择和导出。新增种类时需同步更新 [清单分类与说明](tools/design-catalog.mjs)。

## 天后路四果汤

在[西街 100 米样板](tests/integration/west100-v05.html)和[百镇漫游](../网上泉州·百镇漫游.html)中，点漫游工具栏上方的「四果汤店」或按 **Y** 进店。骑车时也可以直接进入。进店会暂停街景，按 **Esc** 或点「回街上」可收摊，原有的地点、角色、导航和骑乘状态保留。

[实机试玩，含音效](tests/dessert/四果汤店实机试玩.mp4) · [选料台](tests/dessert/prep.jpg) · [炸物调饮台](tests/dessert/cook.jpg) · [装盘](tests/dessert/plated.jpg) · [收款](tests/dessert/result.jpg)

1. **选料台**　对照订单选碗。小碗、中碗、大碗分别装 4、5、6 种料。连续点料盆，勺子会依次舀料。再点一次或点撤销，可以取消正在舀的料。配料随取随有。
2. **下锅**　按 **2** 或点右下角去炸物调饮台。点一种炸物下锅，点炸篮可以轻晃。火候从入油开始算，中火约 12 秒到达 60%，再过 6 秒到 90%。在绿色区点「起锅」锁定火候。可以提前选调味，也能在沥油区再调味。想换配料，起锅后按 **1** 或点左上角回选料台。
3. **调汤与加冰**　炸制时可以同步调汤。点透明桶接奶茶、椰奶或鲜牛奶，接满后碗会滑回来。做蜂蜜水时，少糖压 1 泵、半糖 2 泵、全糖 3 泵，再点补水。点冰量按钮或用冰铲加冰。
4. **装盘与出餐**　把沥油区的一份炸物和做好的四果汤分别拖进木餐盘。放进盘内任意位置都会自动摆好，也可以点成品装盘。点盘里的食物取回。装齐后点「出餐」，顾客会试吃并付款。按选料与碗型 40 分、汤底与冰量 30 分、炸物火候 20 分、调味 10 分结算。按钮上显示满分价格，收据列出实收金额。

| 从后到前 | 第 1 格 | 第 2 格 | 第 3 格 | 第 4 格 | 第 5 格 | 第 6 格 |
| --- | --- | --- | --- | --- | --- | --- |
| 第 1 排 | 马蹄爆珠 | 哈密瓜 | 西米 | 小丸子 | 石花膏（细丝） | 布丁 |
| 第 2 排 | 葡萄干 | 西瓜 | 带馅芋圆 | 珍珠 | 椰果 | 烧仙草 |
| 第 3 排 | 菠萝 | 木瓜 | 芋圆 | 花生阿达子 | 薏米 | 小麦 |
| 第 4 排 | 芒果 | 火龙果丁 | 彩色椰果 | 芋泥 | 绿豆 | 红豆 |

营业不限时。右上角暂停键或 **Esc** 可暂停、收摊，切到后台会自动暂停。**K** 切换与漫游共用的音效。系统启用「减少动态效果」时，会省略部分制作过场，保留火候和水量判定。

进店时营业额从零开始，已收款项记入钱包。火候不足 60% 时要先回锅，达到金黄后再装盘。钱包保存在当前浏览器本地，不上传。不同浏览器、站点或离线文件的记录可能分开。禁用本地存储时仅保留本页记录。

通用浮窗、顾客模型、钱包与反馈在 [src/activities](src/activities/)。[订单和计分](src/dessert/game.ts)、[进店与结算](src/dessert/index.ts)、[选料动作](src/dessert/motion.ts)和[炸物调饮台](src/dessert/station.ts)共用同一份订单和成品状态。[食材](src/dessert/food.ts)、[炸物](src/dessert/snack.ts)和[器具](src/dessert/kit.ts)由代码绘制，顾客沿用漫游模型。

用 Node.js 24 在 v0.5 目录依次运行 `npm run build` 和 `npm run build:west100`。运行 `npm run test:dessert` 检查两份离线文件、500 张订单、三档火力、装盘、暂停、评分和钱包存档。运行 `npm run test:dessert:touch` 检查网页版触控和 16 个视口。`npm run preview:dessert` 可用 FFmpeg 录制实机操作与游戏内音效。

## 随身道具

打开[西街 100 米样板](tests/integration/west100-v05.html)即可步行试玩。在[百镇漫游版](../网上泉州·百镇漫游.html)先按 **E** 下车，等角色站稳。三件道具随身可用，无需到店解锁。左上角的道具栏也可以用鼠标操作。[查看实机短片（v0.4）](../v0.4/tests/props/西街道具试玩.mp4)（静音）。

| 快捷键 | 道具 | 操作 |
|---|---|---|
| 1 | 四果汤发射器 | 拖动画面瞄准，点按 J 发射，长按 J 看预计落点和距离，松手发射。L 切换单发和连发，连发时按住 J |
| 2 | 手持仙女棒 | J 点燃，持续 16 秒。再次按 J 挥舞并续燃。可边走边挥舞 |
| 3 | 升空烟花 | 拖动选择方向，J 燃放。L 循环切换金丝垂柳、刺桐花开和海丝星环。屋檐挡住弹道时可换个方向或移到开阔处 |

**X** 收起道具，上车自动收起。**K** 同时开关脚步和道具音效。**N** 切换时段，样板开场按两次 N 可进入夜景。装备道具后按 **P** 进入合影，**C** 显隐人物，装备烟花时仍可用 **J** 燃放，**Enter** 保存带署名的 PNG。拍照状态下先取景，烟花仍沿进入拍照前的朝向升空。无道具时按 P 保留原先的空景拍照方式。

四果汤飞行时检测附近的行人、随身电动车、建筑、地面与水面。西街和钟楼的环境行人被击中时会擦脸和摆手。食材、水花及烟花均为短时效果，不改变导航、任务或通行状态。碰撞沿用简化的场景轮廓，细小檐饰和部分树叶只会遮挡画面。

模型、道具逻辑、粒子、界面与音效在 `src/props/`。两套离线入口共用实现。在 v0.5 目录执行 `npm run build` 和 `npm run build:west100` 更新两个版本，再用 `npm run test:props` 检查离线操作、命中、拍照和状态切换，用 `npm run bench:props` 检查西街起点的原生帧间隔。查看[操作记录](tests/props/results.json)、[帧率记录](tests/props/performance.json)与[烟花合影（v0.4）](../v0.4/tests/props/photo.png)。录制短片可运行 `node tools/preview-props.mjs`，需安装 FFmpeg。

## 骑楼和沿街店面

钟楼旁的骑楼按相邻柱线的夹角和门面退距划分铺位。门框、台阶、灯具和招牌跟随铺宽，转角只留一根共用柱。补建街屋时会避开已有骑楼和西街前院。打开[16 组同机位游戏截图](tests/storefronts/门面对比.html)，左右拖动分隔线即可查看修改前后的变化。

[新增素材](src/fronts/README.md)包括 36 款店面和 9 款民居。普通铺位按地址选款，同时检查 24 米内已分配的门面和招牌，优先避开重复。重新加载、转身或切换远近景时，同一铺位保持原样。特殊建筑和有资料对应的专属门面保留原设定。

在 v0.5 目录执行 `npm run build` 后用 `npm run test:shops` 检查店面重复、招牌与邻墙的相交情况、骑楼通行和墙体碰撞，并在断网 Chrome 中拍摄[实机截图](tests/storefronts/after/)。

## 步行与动作

双击项目根目录的 [网上泉州·百镇漫游.html](../网上泉州·百镇漫游.html)，在钟楼按 **E** 下车。想从步行开始，可在游戏网址末尾加 `#west`。也可在全城地图中选中地标后点“落地步行”。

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

按住 W 和 Q 慢跑，松开 Q 换按 Shift 冲刺，再单独松开 Shift 看角色如何收回步幅。慢跑时手臂靠近身体，冲刺时脚跟收得更高，肩膀随对侧腿向前摆。跑动中急停或掉头会先找支撑脚。可查看[西街同机位跑步对比（v0.4）](../v0.4/tests/motion/running-comparison.mp4)，左侧是调整前，右侧是当前版本，中段以半速播放。

### 动作系统维护与复测

- `src/locomotion.ts` 负责起停、转身、空中轨迹、落脚与收步。每个运动子步先规划位移，再由 `src/main.ts` 完成墙体、水域、边界和高差检查，最后按实际位移更新步态。地图、换装、飞行和拍照会清除未完成的短按输入。
- `src/actors.ts` 负责髋、胸、头、四肢的姿势和两段式逆向运动学。`src/wardrobe.ts` 在走跑预览中复用同一套求解。`src/follow.ts` 控制镜头。`src/footsteps.ts` 仅在脚落地时触发本地音效和雨天水纹。
- 在 v0.5 目录用 Node.js 24 执行 `npm run build` 后执行 `npm run test:motion`。前半段校验五名角色在四档速度和三种帧率下的位移，并以每秒 120 次采样检查髋部起伏、腿长、脚跟回收时机、肩胯配合和不同落脚阶段的减速、急停与掉头。后半段使用断网 Chrome 操作刚生成的独立页面，检查实际鞋子坐标、转向、起跳落地、上下车、阶梯、低栏和换装。详见 [实测数据](tests/motion/results.json) 与 [动作预览（v0.4）](../v0.4/tests/motion/walking.mp4)。
- 游戏运行时可从 `window.quanzhou.motion` 只读查看动作状态、速度、脚底接触点、鞋子位置、支撑腿长度与镜头参数。需要重新录制静音预览时，用已安装 FFmpeg 的环境执行 `node tools/check-motion-browser.mjs --preview`。游戏本身不依赖 FFmpeg。

## 本地运行

在 v0.5 目录执行以下命令。依赖复用项目根目录的 `node_modules`，无需复制或安装整份依赖树。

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

`npm run build` 先运行完整 TypeScript 检查，再构建 Web 资源与独立离线 HTML。离线构建只写入 `../网上泉州·百镇漫游.html`。验收流程读取现有接路线、场景轮廓、三维铺装及改线文件，不运行生成器。构建和验收的产物写入 `dist`、上述离线入口和 `tests`。`npm run acceptance` 先报告技术数据结构与来源引用检查，再单独运行实际画面覆盖审计，然后继续完成离线和浏览器回归检查。技术数据合格不会代替实际画面覆盖结论。

v0.4 的 135 个独立到访点继续保留。新增楼栋以实际渲染保留数和验证过的接路线为准。西街骑楼避让后，原 3,908 栋参数楼中保留 2,883 栋，另有 1,025 栋保留原始资料。

返工前，全部 4,979 段街路均有经验证的落点，其中 2 处需要调整原始位置。按不超过 1 米的间隔检查道路中心线，仍有 90 段存在受阻点。新增的参数楼和独立轮廓楼共 3,351 栋，3,199 栋找到局部接路路径，152 栋尚未确认。检查方法和明细见[三维道路与入口复核](expansion/world/三维通行复核.md)。

[第二轮出包复核](tests/integration/release-status.json)记录 38,758,402 字节的正式单文件。100 个推荐入口和新增 17 处过水路面实测通过。初次并发测试启动超过 8 秒，后续断网复测 7.887 秒，无联网和页面错误。Web 桌面启动 7.499 秒，步行后 G 键回航断言未通过，详见[本组 Web 回归日志](tests/integration/second-web-regression.log)。

[首轮出包复核](tests/integration/release-first-status.json)记录了 v0.5.0 的文件摘要、启动计时和实机结果。首次运行 `npm run acceptance` 时，断网单文件和百镇入口检查通过，Web 预览首次启动超时。随后只重建 Web 端，把大块地理数据拆成并行解压的资源，单独复跑完整 `node tools/test.mjs` 通过。离线文件未改写。断网单文件启动 7.142 秒，Web 复测桌面 6.799 秒，手机 6.766 秒。不同机器和负载下耗时会变化。

本版全量实拍覆盖审计仍未通过。原始审计口径保留 37 条正片记录和 5 条预览。三地复核另按街段、实机模型、底图轮廓与专模局部分列，去重时码及当前缺口见[三地统计](tests/footage/16/status.json)。只有全部达到原有标准时，实拍分项才会通过。详见[覆盖审计](tests/coverage-report.json)。

返工基线记录了 90 个街段的 1,193 个受阻采样点，另按楼栋编号登记 556 栋待核建筑，包含底图建筑。参见[开发服通行报告](tests/integration/alignment.json)。报告会随复测刷新。原线和改线在同一版三维场景中分别采样，因此原线受阻数也会随场景修复而改变。无接路线的楼栋单列为 pending，缺轮廓、路径受阻、道路不匹配和可通行分别检查。报告的 clear 数量只统计本次复核清单。

`npm run check:transport` 核对 260 个原入口、推荐镇街、分层桥面与渡运线路。`npm run test:ferry` 在 5196 端口实测两条航线，记录移动端和桌面截图、航迹、地面和地图接线。`node tests/integration/ferry.mjs --offline` 在断网环境下打开已发布的单文件复测。两种测试均独立从钟楼原点核验 5 个离岛入口及两栋旧楼的导航。

控制台可从 `window.quanzhou` 读取 `ferryRoutes`、`ferry`、`layers` 和 `courtyardLinks`。`routeBetween(from,to)` 只查纯步行，`journeyBetween(from,to)` 可含渡运。后者的 `path` 记录起点至码头的步行折线，`ferries` 按次序记录上下船点、水路 `water` 与下船步行段 `after`。点位格式为米制坐标 `[x,z]`。`inspectGround(x,z)` 检查已加载的场景，命中船或码头时返回 `kind` 和 `flags.ferryId`。

`npm run check:towns` 核对旧资料哈希、新街几何和每栋门口接线，用坐标核对入口与接路点是否落在真实绘制的路面上。`npm run test:towns` 对每个镇街抽取地图推荐入口，检查直达、步行落点、地面射线、镇街名，并在每一阶段检查航拍、飞行和 PNG 下载。落地抽检与全程步行寻路分开记录。

单项检查可分别运行。开发环境下可用 `node tests/integration/dev.mjs` 启动独立的 5196 端口浏览器测试，结束时自动关闭。离线检查通过 `file://` 在禁用网络的浏览器中运行，同时核对基础、地图和飞行界面样式是否各加载一次。

```powershell
npm run typecheck
npm run check:towns
npm run check:crossings
node tests/integration/compression.mjs
npm run test:towns
node tests/integration/towns.mjs --offline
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
window.quanzhou.worldSummary
window.quanzhou.townCoverage   // 按原有及三个新增阶段统计
window.quanzhou.townDirectory
window.quanzhou.getTown(district, town)
window.quanzhou.administrativeArea(x, z)
window.quanzhou.nearestStreet(x, z)
window.quanzhou.getStreetModels(id) // 含 retained
window.quanzhou.getStreetModel(buildingId)
window.quanzhou.getAreaRoad(index)  // 完整合并道路
window.quanzhou.getBaseRoad(index)  // base: 编号
window.quanzhou.getAreaWater(index)
window.quanzhou.getAreaLot(index)
window.quanzhou.linkCounts
window.quanzhou.roadLinks
window.quanzhou.getRoadLink(id)
window.quanzhou.routeBetween([x, z], [u, v])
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
window.quanzhou.waterCuts5  // 新区水中无桥标路面裁剪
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

## 三地公共视频复核

进入地图后选择「实拍复核」，可以按区、街名、地标或楼名查找。逐街漫游里的「沿街内容 → 实拍复核 · 楼体及局部」也能展开定位依据、分项参数、时码和公开来源。来源日期按节目网页登记，只有明确标注的拍摄时间才能当作拍摄日期。离线游戏内只有观察记录与参数。查看原片要联网，由玩家主动点击。

- 卡片上的「看立面」使用近景流式建模后确认的真实取景点。该操作进入上帝飞行精检速度，拖动查看，WASD 平移，Q / E 升降。M 或飞行地图按钮回到该卡片，V 或 Esc 退出飞行。没有取景方案的记录不展示入口。原有「飞到此处」仍可在高处俯瞰。
- 使用 `#footage=old%3A0` 直达泉州钟楼的实拍资料。也可将街段或楼体的原始 ID 经 `encodeURIComponent` 后接在 `#footage=` 后。无效 ID 回到地图首页，打开卡片不会自动设置导航。原有 `#street=`、`#ride`、`#west` 保持原有用途。
- 街段分为镜头能确认的路面局部和仅有模型归属的街段，后者不计入实见路面。三地实机清册有 7476 个街段，其中 2174 段保留沿街参数楼，共 8972 个沿街模型 ID。底图楼、独立轮廓、旧城专模、折面及岗亭分别列示。同楼的不同翼、不同折面不换算成多栋实楼。
- 参数分直接可见、图像估计和比例尺量取。颜色来自特定光线与机位，不能直接当作实测材料。卡片逐项显示已绘制、近景尚未载入或待核未应用。已绘制只表示当前会话曾生成对应几何，不能据此判定整栋已经复原。底图偏角和体量差异在对应卡片标明。
- 在 v0.5 目录执行 `npm run check:footage` 验证来源、证明文件、同帧独立框、实际模型和参数引用。此命令会在本地生成带检验图的索引。公开资料见[逐帧核对表](验收/实拍复核/离线/逐帧核对.csv)、[统计](tests/footage/16/status.json)、[三地街段](tests/footage/16/streets.json)、[沿街模型](tests/footage/16/buildings.json)、[独立映射](tests/footage/16/bindings.json)。原有 37 条正片、5 条预览另见 [逐条复查](tests/footage/16/legacy.csv)，未经复核不升格。
- `npm run test:footage` 使用 5196 端口的临时开发服。指定 `npm run test:footage -- --offline` 则断网运行根目录已发布单文件。前者仅验证开发源码，后者要求发布物与本次源码一致。全量实拍覆盖沿用 `npm run coverage` 独立门槛，技术验收通过不代表实拍覆盖通过。
- 在实机中可查询 `window.quanzhou.footage`、`footageForStreet(id)`、`footageForBuilding(id)`、`footageInfo(id)`、`footageFieldState(id,key)`、`footageFrame(id)`。`window.quanzhouFootage3D.rows()` 返回实际渲染状态和已应用 / 待核参数，`window.quanzhouMap.footageItem(id)` 可对照来源。`window.quanzhou.state.viewingFacade` 记录本次立面入口，漫游位置和导航数据独立保留。

### 已发布的首轮离线复核（822088fc）

首轮 63 个公开来源共 500 个去重正片时码，其中 495 个可关联，5 个仍待定位。丰泽、鲤城、晋江共有 152 个关联街段，画面直接见路 142 段，仅楼体归属 10 段。三地沿街清册 8972 个实装模型中，本批有独立画面定位的为 23 个，另外核了 20 个底图或独立轮廓和 13 个专模或构件。合计 56 个对象，包含同楼的局部、折面与岗亭。213 个参数中 108 个直接可见，105 个图像估计，未取得实测尺度。15 个底图地块核对了 OSM 同物外环，退让和切分另见对应卡片，未据影像推算真实尺寸。

- [断网游戏截图和逐项复核入口](tests/integration/footage-release/review.html)可直接打开，也可选「进入游戏看立面」打开对应候选包的地图卡片。截图只随测试资料留存。
- 首轮只读存档见 `tests/integration/footage-release/`。旧版的检查结果包含当时已执行的移动端项目，复测门槛现已限定为电脑网页。
- 新一轮在 PowerShell 设置 `$env:QZ_TRIAL_STAGE='fix'`，核对 `node tools/footage-release.mjs preflight` 通过后按授权执行 `node tools/footage-release.mjs stage`，运行 `node tests/integration/footage-trial.mjs --candidate` 检查候选包。全量实拍覆盖仍不达标，整体进程返回非零值，单项结果及失败日志保存在 `tests/integration/footage-fix/`。技术检查与覆盖结果分列。用 `node tests/integration/footage-review.mjs` 生成逐项游戏近景页面，再用 `node tools/footage-release.mjs check` 核对发布条件。发布只复用已检验的 HTML 与 Web 构建文件，校验前后摘要一致，旧版留档。

### 电脑网页增量复核

复查同街 57 栋后，8 栋有独立画面和位置依据，余下 49 栋不取邻楼参数。合并后涵盖 69 个公开来源、530 个去重正片时码、64 个楼体或局部及 243 项参数。31 项对应实装沿街模型，20 项为底图或独立轮廓，13 项为专模或构件。142 个街段能确认路面，10 个仅为楼体归属。通源街 284 号只反映 2022 年东南侧历史画面。枪楼南北两座红砖厝、临塘院落、枪楼和戏台分别取证。

本次对照 822088fc 已检验的三维可见轮廓、接路线和路网源文件散列，完全一致时沿用该版的全量路网检查。电脑端另行执行实拍卡片、机位、上帝飞行、街段与地标、离线及 Web 启动等检查。旧版行驶轨迹和统计保存在 `tests/integration/footage-release/evidence-822088/`。

- 打开 `#footage=base-lot%3A477` 查看水心禅寺。首轮存在翘檐裁切和脊饰不清的缺陷。新版须在 1280×800、1280×720 和 1536×864 实机看见两端与有证据一侧的局部彩饰，检查截图包含界面。彩饰的题材、尺度、精确数量未核实。
- `node tools/footage-supplement.mjs scan` 预检新增记录。旧版逐条保留，新时码按原片网址和时间去重。枪楼墙色是唯一获准修正的旧字段，原阴影样本与新日间估计详见[枪楼配色记录](tests/footage/16/supplement/tower-wall.json)。运行 `node tests/footage/16/supplement-test.mjs` 检查批准的修订和旧版保护。
- 电脑端使用鼠标与键盘回归地图、入口、拍照、飞行、步行、骑行和渡运。新版记录明确列出本轮未运行的移动专项。已通过程序绘制检查的参数还须对照截图检查可见性。
