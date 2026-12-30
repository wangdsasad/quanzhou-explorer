# 网上泉州 · 地标建模与接入

仓库包含[游戏用 GLB](../../public/landmarks/)、[位置和通行面](../../src/heritage.json)及本目录的 Blender 建模脚本。每份模型对应一个可单独替换的单元。城墙分段、桥上构筑物、街屋上层和殿前的香炉均单独计数。无需安装 Blender 即可运行游戏。

## 从仓库打开新版地图

用 Node.js 22，在 `v0.5` 目录安装依赖并启动网页版。仓库根目录原有的离线 HTML 保留其原版内容。

```powershell
npm ci --prefix ..
npm ci
npm run dev
```

打开 [朝天寺仙祖殿](http://127.0.0.1:5196/#visit=heritage-chaotian-xianzu) 或 [虎岫禅寺](http://127.0.0.1:5196/#visit=heritage-huxiu-gate)。也可在地图中搜索地标。

若要导出两个离线版本和导览，在 `v0.5` 目录执行以下命令。输出位于仓库同级目录 `地标精修版`，可按需修改路径。

```powershell
$env:QZ_OFFLINE_PREVIEW = [IO.Path]::GetFullPath((Join-Path (Get-Location) '..\..\地标精修版'))
node --max-old-space-size=8192 tools/offline.mjs --with-detail-pack
node tools/heritage/inventory.mjs
```

分体版请完整复制 `按需加载` 目录。整合版的游戏 HTML 已内嵌所有模型。可编辑的 .blend 母版和未压缩的导出文件保存在仓库同级的 `workspace/泉州地标`，不随 Git 分发。清单会为本机已有的母版提供链接。

## 制作和坐标

- Blender 使用米制，Z 向上，正面朝本地负 Y，导出时转换到 glTF 的 Y 向上。地图以 X 向东、Z 向南。地图点 (x,z) 与角度 angle 由 [登记表](../../src/heritage.json) 保存，渲染时设置 rotation.y = -angle。调角度要同时核对门口和外围轮廓。
- 保留原钟楼、可以互动的店铺首层、旧景区通行面与任务。开元寺、老城、景区和县域各自提供现有物体的挂接点。近景解码完成后隐藏原节点，离开或解码失败时保留已有模型。独立殿堂和城墙另设简版轮廓及通行边界。可看见的门窗、台阶和楼梯不一定能进入或攀爬。
- 大体量模型一般按 80、250、850 米逐级切换。小物件、沿街楼层和桥梁的距离判定另算。每次最多两个解码任务。各级独立建模与压缩，近景保留几何细节，远处保留体块和主要轮廓。近景三角面数按构件复杂度分配，见制作清单。
- 有实拍索引的街屋按项目所记录的边线、颜色和特征制作。其余方位、尺寸、材质老化、纹饰、不可见部位以及相邻间距均有艺术处理。现有项目中的老君岩和闽台缘博物馆形体被用作对应母版的基础。建筑为游戏用的外观模型，未做现场测绘。未进行实机试玩、路线验收或帧率测试。

## 后续编辑

在 v0.5 目录执行 `npm ci --prefix tools/heritage` 恢复 gltfpack。建模使用 Blender 4.5、系统楷体和 Node。PowerShell 脚本优先读取环境变量 `QZ_BLENDER` 指定的可执行文件，再查找工作区的 `tools/blender.cmd` 和 PATH 中的 `blender.exe`。可用 `QZ_FONT` 指定中文字体文件。

1. 单体入口为 [author.py](author.py)。共用网格和材质在 [craft.py](craft.py)，中式木作及题字在 [ornament.py](ornament.py)。手改母版之前请另存副本，再次运行建模脚本会覆盖同名母版。若只改母版，请将需要更新的层级直接导回工作区的 export 子目录，再执行压缩。
2. 例如重建镇国塔，在 PowerShell 中运行下方第一条命令。脚本依次保存母版、导出三级 GLB、压缩、登记地图。第二条为单独重新压缩的示例。

```powershell
& .\tools\heritage\next.ps1 -Id zhenguo -Label '开元寺 · 镇国塔' -Pose @('-470.925','-125.29','48.27','0')
node tools/heritage/pack.mjs zhenguo
```

3. 新增建筑要有对应的场景挂接点。已有街屋可以用第五项参数指定源建筑 ID。新殿堂用 @宽x深x门洞宽，城墙和城门用 @fort 与同名放置文件。仅给坐标并不会自动删除原建筑。变更原地图几何时需沿用项目原有的地图导出流程。
4. [heritage.ts](../../src/heritage.ts) 管理替换、距离、夜景和释放。[heritageStops.ts](../../src/heritageStops.ts) 为新增地点提供搜索、步行与航拍资料。旧景区沿用原入口。

## 取材和精度

- 开元寺的双塔按[泉州市政府的双塔资料](https://www.quanzhou.gov.cn/lyb/lswh/zdww/201609/t20160913_372302.htm)区分高度和细节，殿堂参考[开元寺介绍](https://www.quanzhou.gov.cn/lyb/lytj/rmjdtj/202202/t20220224_2699974.htm)。塔身雕刻、梁架和装饰包含概括与重复构件。
- 天后宫正殿的开间、屋顶与柱饰参考[天后宫资料](https://www.quanzhou.gov.cn/lyb/lswh/zdww/201510/t20151029_183308.htm)。[德济门](https://www.quanzhou.gov.cn/lyb/lytj/rmjdtj/202202/t20220224_2699980.htm)以遗址状态表达。
- 古城宗教建筑分别参考[清净寺](https://www.quanzhou.gov.cn/lyb/lswh/zdww/201609/t20160913_372305.htm)、[泉州府文庙](https://cbtb.quanzhou.gov.cn/lyfw/wwgj/201607/t20160711_1906273.htm)、[通淮关岳庙](https://qzlc.gov.cn/zjlc/lcfq/ji/200804/t20080418_1279099.htm)与[承天寺](https://www.quanzhou.gov.cn/lyb/lysy/zjsm/200808/t20080811_3512.htm)。体量、通道和院距按游戏街坊调整。
- [锡兰侨民旧居资料](https://www.mnw.cn/wenhua/jz/2874283.html)与项目 g12-tm 实拍用于门楣和木作。此处模型只表现临街部分。同一轮廓内的排屋依据原底图概括。[花巷傅宅资料](https://www.qzwb.com/gb/content/2024-11/15/content_9116081.htm)与 g12-fu 记录用于洋楼北侧圆廊与砖墙窗饰。
- 泉州湾与沿海参考[洛阳桥](https://www.quanzhou.gov.cn/lyb/lytj/rmjdtj/202202/t20220224_2699966.htm)、[蟳埔民居](https://www.quanzhou.gov.cn/lyb/lysy/mnjz/201510/t20151024_176949.htm)和[崇武城墙](https://www.quanzhou.gov.cn/lyb/lswh/zdww/201609/t20160913_372299.htm)。安平桥只包含游戏原有的东段。门楼、垛口、城墙断面和月城按游戏空间近似表达。
- 崇武墙线与附属墙体位置来自 OpenStreetMap 的 [837879529](https://www.openstreetmap.org/way/837879529)、[1217923382](https://www.openstreetmap.org/way/1217923382)、[1217923383](https://www.openstreetmap.org/way/1217923383)、[1217923384](https://www.openstreetmap.org/way/1217923384)。© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · ODbL 1.0。投影和来源记录于 [chongwu.json](chongwu.json)，[wallplan.mjs](wallplan.mjs) 依照游戏道路和建筑裁切墙线，保留的空隙见 [chongwu-plan.json](chongwu-plan.json) 及制作清单。

- [泉西堂](https://www.qzwb.com/gb/content/2021-04/17/content_7085042.htm)结合实拍 g12 的屋面配色，门厅和尖顶高度为游戏推估。[泉州湾古船陈列馆](https://www.qzwb.com/gb/content/2024-11/26/content_9130910.htm)依照开元寺东侧原建筑轮廓与展馆沿革，门廊、窗扇和船形装饰是设计性补充。
- 梧林的朝东楼与修养楼参考[晋江市政府洋楼路线](https://www.jinjiang.gov.cn/jdhy/hygq/202405/t20240520_3038668.htm)、[朝东楼外观报道](https://www.mnw.cn/jinjiang/news/3066989.html)及项目实拍第 13 组。第 16 组可辨木戏台檐脊，台基、藻井和朝向按广场与游戏空间设计。
- [弘一法师纪念馆](https://mnwhstq.com/whdt_347/202512/t20251202_215122.htm)依照开元寺内地块做院落外观，厢房分布为游戏安排。花巷天主教堂的色彩参考[鲤城区政府](https://qzlc.gov.cn/xxgk/zfxxgk/lcqzfxxgkml/30yzdgkdqtzfxx/202608/t20260804_3316078.htm)，构图参考[公开的教堂外观资料](https://www.wingontravel.com/discovery/scenic-quanzhoutianzhu-church-15004414)。[真济宫历史建筑资料](https://zfjsj.quanzhou.gov.cn/zwgk/gggs/202010/P020201029616562725206.pdf#page=80)用于两进式格局，天井与屋面装饰按游戏尺寸简化。
- 东海公共文化中心的布局参考[泉州市政府](https://www.quanzhou.gov.cn/zfb/xxgk/zfxxgkzl/qzdt/tpxw/201811/t20181126_794547.htm)和[原设计团队公开说明](https://www.archina.com/index.php?a=show&g=works&id=9648&m=index)，结合项目实拍第 162 至 165 号地块设置各异的表皮。中央的红色螺旋小剧场参考[项目施工资料](https://www.chaoqing.org/Wap/News/Show-5047.html)。高度、玻璃曲率、折板与孔阵按现有轮廓设计，未开挖地下空间。
- [石井书院](https://www.jinjiang.gov.cn/xxgk/jjyw/202612/t20261224_3355051.htm)结合实拍仪门和公开资料布置两庑、拜亭和大成殿。安平桥东侧的[瑞光塔](https://www.quanzhou.gov.cn/zfb/xxgk/ztxxgk/ggwhty/whssml/202305/t20230516_2880599.htm)按五层六角和葫芦塔刹制作。位置采用 [OSM 白塔节点](https://www.openstreetmap.org/node/10094789772)与[水心禅寺节点](https://www.openstreetmap.org/node/10094789773)，© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · ODbL 1.0。寺院只制作底图已有的临塔建筑。桥的展示段保留原位置，未延伸至塔下。
- [东湖二公亭](https://www.openstreetmap.org/way/1560577806)沿用原项目岸边锚点及亭基布局。[源和 1916 工业遗存](https://www.qzwb.com/gb/content/2026-02/06/content_9214374.htm)依照游戏工厂街坊布置，锯齿顶、加固件和旧筒仓按景观设计细化。磁灶窑的四条窑址、残拱、窑门和陶片参考[福建省文旅厅](https://wlt.fujian.gov.cn/zwgk/ztzl/bmwu/202407/t20240718_6485396.htm)和[泉州市政府](https://quanzhou.gov.cn/lyb/lytj/rmjdtj/202202/t20220224_2699969.htm)，保留原游戏坡度，长度、朝向及廊棚为场景适配。东石老街沿用镇中心范围，巷尾祠堂为街坊示意。
- 开元寺[中轴线和藏经阁形制](https://mzzj.quanzhou.gov.cn/zjzc/qzzjhdcs/200712/t20071207_2313558.htm)与[泉州市政府资料](https://www.quanzhou.gov.cn/zfb/xxgk/ztxxgk/ggwhty/whssml/202305/t20230516_2880608.htm)为依据，戒坛后无名地块 1512085423 为位置推定。[泉州影剧院位置](https://szb.qzwb.com/qzwb/pc/att/202407/23/626c34c6-9dd4-44ff-99be-3f895b832213.pdf#page=1)及[外观资料](https://www.kankanpiao.com/item/205757884.html)用于剧院门廊和标牌。泉南堂依照[市民族与宗教事务局的重建资料](https://mzzj.quanzhou.gov.cn/zjzc/qzzjhdcs/200801/t20080116_2313562.htm)与[中山路采光天窗记录](https://www.sohu.com/a/239342208_683837)制作，外墙和拱窗为近似表现。
- [泉州站建筑设计](https://archcy.com/classic_case/anlishangxi/gn_jz/90fe19d78d6c44f3)和[开通前报道](https://fj.sina.com.cn/news/z/2009-11-10/192533.html)用于曲面屋檐和红墙白柱。晋江站参考项目实拍第 14 组的三段坡顶和弧形玻璃，尺度按原站房及站前道路适配。列车与车站内部不在模型中。

- [北帝庙](https://www.openstreetmap.org/way/1551566386)与[祖阁苏民居](https://www.openstreetmap.org/way/1554532949)沿用原地块，依本地庙宇、红砖厝形制推估开间、门向、檐饰和院落。缺少现场依据，不能当作这两处的实景记录。

- [石狮宝盖山万寿塔](https://www.quanzhou.gov.cn/lyb/lswh/zdww/201609/t20160913_372288.htm)按石亭、底层环廊、七龛、八角叠檐及葫芦顶制作，塔身中心由地块圆弧推算。山地基座加深，浮雕与风化并非逐块实测。
- [崇武天后宫](https://zh.wikipedia.org/wiki/崇武天后宫)只做临港山门，所用轮廓来自项目已有的 [1217923396](https://www.openstreetmap.org/way/1217923396)。[西沙湾解放军烈士庙](https://www.huian.gov.cn/zwgk/zfxxgkzl/zfxxgkml/qtyzdgkdzfxx/202204/t20220404_2714040.htm)制作正殿和[山门](https://bkso.baidu.com/item/解放军烈士庙/4220736)，门的位置按与殿堂共轴推估，未制作纪念馆和塑像。

- [惠安青山宫](https://travel.isgoodgood.com/fujian-look/quanzhou-look/26784.html)以门楼、两廊、前后殿与拱亭为主。[泉港沙格灵慈宫](https://zh.wikipedia.org/wiki/沙格灵慈宫)表现重檐、拜亭及藻井。两处的体量均按项目地块适配，装饰纹样为概括。沿海新增位置取自 [原始地块表](../../expansion/region5/parcels.json)。© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · ODbL 1.0。

- [陈埭丁氏宗祠](https://www.jinjiang.gov.cn/xxgk/zdxxgk/ggwhty/whycbh/202012/t20201211_2476996.htm)按晋江市资料所述三间硬山正厅制作。采用 [泉郡富美宫](https://www.qzlc.gov.cn/zjlc/lcfq/ji/200804/t20080418_1279084.htm)的两进及西侧附殿布局。沿用地图已有两处完整的碰撞轮廓，院内细节可航拍查看。

- [报恩禅寺](https://www.openstreetmap.org/way/1557397315)与[洪濑关帝庙](https://www.openstreetmap.org/way/515401542)的位置采用项目底图。没有足够立面照片，按各自的轮廓和闽南庙宇形制推估，连同朝向和附属构件均非测绘复原。

- [泉州木偶剧院](https://www.mnw.cn/quanzhou/news/836400.html)重点表现红砖与帆形轮廓，提线和波纹组成的浮雕是原创图案。[歌舞剧院设计说明](https://www.mnw.cn/quanzhou/news/716053.html)和[建成报道](https://www.sohu.com/a/521400847_746918)用于观众入口、斜屋面与院落，舞台后区和排练厅布置为创作。

- [安海龙山寺](https://www.jinjiang.gov.cn/yxjj/szjj/jsjs/202512/t20251201_3236499.htm)制作建筑中轴，与地块 655 和 659 重合的两个原始模型一起切换。多重挂接使用竖线分隔的编号，如 `'base-lot:655|base-lot:659'`。石柱与花窗做局部细化，堂前院距按地图压缩。

- [六胜塔](https://quanzhou.gov.cn/lyb/lytj/rmjdtj/202202/t20220224_2699960.htm)按 36.06 米、五层八面、双层须弥座、交错券门和方龛制作。位置由 [OSM 节点 4651493209](https://www.openstreetmap.org/node/4651493209)的[公开坐标](https://mapcarta.com/N4651493209)按游戏投影换算。底围、逐层收分、石刻造像及刹顶相轮都有概括。

- [草庵摩尼教石刻](https://www.quanzhou.gov.cn/lyb/lswh/zdww/201609/t20160913_372292.htm)与[草庵位置](https://www.openstreetmap.org/node/5713544306)用于石室、石龛和独立摩尼光佛浮雕。为适应游戏华表山的坡向，石室沿下降方向开门，基座石级按游戏高程设计。石刻的线条、材质和颜色均为近似表现。

- [法石真武庙](https://www.quanzhou.gov.cn/lyb/lswh/zdww/201510/t20151029_183284.htm)按[正殿所在节点](https://www.openstreetmap.org/node/7229823966)在[庙区](https://www.openstreetmap.org/way/1552615232)布置四个独立单元。[二十四级石阶和拜亭](https://www.quanzhou.gov.cn/lyb/lytj/rmjdtj/202202/t20220224_2699978.htm)的尺寸、朝向和台地高度按游戏调整，门侧砖雕为概括性造型。

- [石湖码头](https://quanzhou.gov.cn/lyb/lytj/rmjdtj/202202/t20220224_2699961.htm)区分 66 米通济栈桥与海上的天然礁盘，沿岸台阶为适配地面增加。[系缆孔与引堤资料](https://www.shishi.gov.cn/zjss/csfm/201709/t20170929_544500.htm)描述的引堤全长与栈桥长度统计范围不同。系缆孔、潮间带和隆起幅度为近似。码头轮廓参考 [OSM 816381699](https://www.openstreetmap.org/way/816381699)，与游戏海岸线衔接。

- [灵山圣墓](https://www.quanzhou.gov.cn/lyb/lytj/rmjdtj/202202/t20220224_2699971.htm)与[墓廊和墓盖石资料](https://www.quanzhou.gov.cn/gastronomy/ch/qzgk/syzc/202502/t20250211_3138568.htm)用于半月形石廊、四柱石亭和莲瓣纹。两座墓盖石表现外部造型，未复刻任何经文。[园区位置](https://www.openstreetmap.org/way/1343719236)来自公开轮廓，内部位置参照地形推估。

- [泉州海外交通史博物馆东湖馆](https://www.mnwhstq.com/szzy/qzwszlqwk/201608/t20160816_106956.htm)采用两层船身和七层帆桅的外观特征，位置与尺度参考 [OSM 294951078](https://www.openstreetmap.org/way/294951078)及原图东湖街支路。帆板、屋顶采光窗和码头式门廊为设计性细化。

- [石狮洛伽寺](https://www.fjdh.cn/ffzt/fjhy/ahsy2013/09/091332282401.html)的金桥、牌坊、山门与院落以[宫屿岛寺址](https://www.openstreetmap.org/node/7548511028)、游戏海岸与进岛公路为基准。山门参考[游客的图文记录](https://gs.ctrip.com/html5/you/travels/243/4159972.html)。原图已将进岛道路处理为陆桥，模型沿路铺设石栏与桥面，未挖除下方地形。寺院内各建筑轴线、相对间距和高程均为游戏适配。

- [黄金海岸踏浪观音](https://www.qzwb.com/spec/content/2020-08/04/content_7085244.htm)使用[底图点位](https://www.openstreetmap.org/node/9944126072)，外形和总高参考[游客记录](https://www.sohu.com/a/393236388_115776)。朝向、岩座、手势、面容与衣褶为手工造型。洛伽寺内塔林的九座石塔、石灯和香炉位置按游戏内空地布设。

- [泉州少林寺](https://www.openstreetmap.org/way/294951082)保留游戏的东岳山地形，台面与坡道随底图改编，单座建筑位置均属推定。建筑名录和分区参考[泉州市民族与宗教事务局](https://mzzj.quanzhou.gov.cn/xxgk/dtxx/gzdt/202305/t20230503_2875688.htm)与[泉州晚报](https://www.qzwb.com/gb/content/2023-01/08/content_7179460.htm)，牌坊、观音阁参考[东南早报的实地报道](https://szb.qzwb.com/dnzb/pad/cons/202505/23/content_135777.html)。石狮、花格、脊饰、壁龛和彩绘等为游戏设计。

- 大殿前的铜鼎参照[泉州少林寺观音阁奠基报道](https://fo.ifeng.com/news/200708/0807_14_45349.shtml)中约 5.2 米的高度和“少林禅寺”铭文，炉盖、兽足和平台位置为造型推定。

- 九日山以[延福寺](https://www.openstreetmap.org/node/10049686654)、[昭惠庙](https://www.openstreetmap.org/node/10125569203)、底图峰顶和路径为基准。殿堂参考[延福寺资料](https://www.fjdh.cn/ffzt/fjhy/ahsy2013/09/084223282925.html)及[《南安县志》](https://data.fjdsfzw.org.cn/upload/Annals/2011/%E5%8D%97%E5%AE%89%E5%8E%BF%E5%BF%97/epub/ops/1285.htm)。延福寺主殿北移约 11 米以留出横向步道。
- [九日山摩崖石刻与石佛岩](https://www.quanzhou.gov.cn/lyb/lswh/zdww/201609/t20160913_372297.htm)按[西峰八方、东峰两方的数量分布](https://www.quanzhou.gov.cn/gastronomy/ch/qzgk/syzc/202502/t20250211_3138657.htm)造型。题刻采用[泉州文史资料](https://www.mnwhstq.com/szzy/qzwszlqwk/201608/t20160816_106161.htm)、[泉州晚报](https://www.qzwb.com/gb/content/2021-03/16/content_7080246.htm)和[福建日报](https://fjnews.fjsen.com/wap/2023-09/22/content_31416929_0.htm)收录的题记片段。岩石与石佛未做拓印或扫描，位置、比例及字形均为游戏表现。

- [泉州市舶司遗址](https://quanzhou.gov.cn/lyb/lytj/rmjdtj/202202/t20220224_2699981.htm)按[标志点](https://www.openstreetmap.org/node/12433083541)、周边建筑方向和游戏巷道，表现石碑与小型考古展示，探方陈设参考发现的石墩、砖地与卵石，遮棚为设计。旁边的[水仙宫](https://www.openstreetmap.org/node/9891255290)参考[水门巷和水沟巷的记录](https://www.mnwhstq.com/whdt_347/201908/t20190813_199836.htm)，以缩小的石埕、前后殿与东大厅表达周边关系。
- [南外宗正司遗址陈列馆](https://www.openstreetmap.org/node/11399728249)按古榕巷旧城地块布置，参考[《泉州晚报》的一馆双展介绍](https://www.qzwb.com/gb/content/2022-07/30/content_7154279.htm)将剧场剖面、夯土和朱红廊道的色彩转化为建筑外观。覆盖原有街屋外观时保留底图碰撞，未表现整个考古公园。

- [文兴码头](https://www.openstreetmap.org/way/819707676)按原图四角铺设石阶，南北长约 30 米。[美山码头](https://www.mnwhstq.com/szzy/qzwszlqwk/201608/t20160816_106982.htm)依据[江口码头标记](https://www.openstreetmap.org/node/14265308626)，为避让丰海路将墩台中心向江中移约 19 米，表现收分石砌与两侧斜坡。[古船遗址](https://www.openstreetmap.org/node/14265308625)已回填，四舱小模型与铭牌依据[江口码头资料](https://www.quanzhou.gov.cn/lyb/lytj/rmjdtj/202202/t20220224_2699962.htm)设计，未还原现场展陈。
- [美山天妃宫](https://www.openstreetmap.org/way/1556384800)以原地图的宗教建筑为大殿。门楣文字、山门、石狮、月台和殿堂序列参考[泉州文史资料](https://www.mnwhstq.com/szzy/qzwszlqwk/201608/t20160816_106992.htm)，为适应游戏路线，前方戏台偏向一侧。

- [陈延奎体育场](https://www.openstreetmap.org/way/294846504)依据[泉州市人民政府场馆介绍](https://www.quanzhou.gov.cn/zfb/xxgk/ztxxgk/ggwhty/ssjssy/202003/t20200311_2087968.htm)和[泉州晚报](https://www.qzwb.com/gb/content/2023-08/22/content_9006199.htm)制作草坪、塑胶跑道、东西双挑棚与计分牌。内场、四面看台各为单体，场地抬高以适配坡地，座椅密度、通道与挑棚曲率为设计。

- [泉州侨乡体育中心](https://www.mnwhstq.com/szzy/qzwszlqwk/201608/t20160816_106952.htm)及[场馆介绍](https://www.mnw.cn/quanzhou/tycg/803075.html)用于体育馆区位，建筑尺寸、墙面、蓝玻璃和折面屋盖据场地设计。
- [泉州市高甲戏剧团](https://www.mnwhstq.com/szzy/qzwszlqwk/201608/t20160816_106948.htm)用于剧场和办公楼的组合与楼层。采用 OSM way 1589897421 主轮廓，短翼退让车道，南翼用途无依据，立面、戏牌、面具和扇子为原创建模。

- [泉州非物质文化遗产馆](https://www.quanzhou.gov.cn/zfb/xxgk/ztxxgk/ggwhty/whssml/202307/t20230704_2900255.htm)、[艺术馆年报第 13 页](https://www.qzsysg.cn/upload/default/20250908/de2fb977c2893d0615e1aeb1bed472dc.pdf#page=13)及[原馆改建报道](https://www.qzwb.com/qzfb/content/2019-10/23/content_7008349.htm)用于层次和立面。位置据 OSM node 13063355047，具体屋坡、花圃、尺寸及背墙推估。
- [体育局场馆信息](https://tyj.quanzhou.gov.cn/wsbs/bmcx/201208/t20120813_254682.htm)、[央广场馆介绍](https://www.cnr.cn/2008zt/6nyh/mlqz/200810/t20081022_505130451.html)、[泉州体育局提案答复](https://tyj.quanzhou.gov.cn/xxgk/zfxxgk/fdzdgknr/rdjyzxta/zxwyta/202607/t20260722_3311210.htm)用于标准池、双训练池尺寸和钢网架。两馆在东北空地推定布局，坐席数量、出发台与棚架细部按游戏表现。体育场馆管理服务中心沿用 way 1493331695 的四层轮廓，立面为推定。

- 梨园古典剧院参考[主体竣工报道](https://news.sina.com.cn/c/2007-11-27/074412975527s.shtml)的勾栏式三面台、[场馆资料](https://www.sohu.com/a/345110553_120204627)的一楼 407 席及楼座 127 席。OSM way 587715497 范围内缩小、偏移以保留原三栋街屋，入口改向临街，舞台帷幕、池座排布、吊顶与格扇为游戏设计。楼座为视觉模型。
- 施琅故宅采用[福建日报](https://www.fjdaily.com/app/content/2025-01/04/content_3024349.html)和[修缮报道](https://qz.fjsen.com/wap/2023-04/08/content_31289240_2.htm)所述东南开门、三进五开间、硬山、木隔板、红砖墁地和条石天井。OSM way 1188026640 的院落按地形分台，东侧保留一间护厝，未复原已失构筑，门簪、石鼓与墙、窗纹饰按地方形式推定。

- [泉州晚报孝感巷专文](https://www.qzwb.com/gb/content/2019-01/10/content_5931547.htm)用于蔡清故居两进五开间、硬山燕尾、题匾内容与砖雕缺损。OSM way 1556351310 对应区顺应五间旧街屋分成前后两栋，保留原碰撞，题匾用游戏字形。
- 东观西台位置依 OSM way 1315123271。参考[泉州晚报的宗祠沿革与石刻](https://www.qzwb.com/gb/content/2022-08/05/content_7155114.htm)、[泉州市政府的四进五间和吴鲁题联资料](https://www.quanzhou.gov.cn/zfb/xxgk/zfxxgkzl/qzdt/qzyw/202406/t20240603_3043350.htm)及[第四落旧宅的侧门](https://www.nanyangxg.com/lsrw/38413.jhtml)。首三进和后宅顺巷道逐进减小面宽，天井、木作、祭案和碑面纹理为推定。

- 一峰书院参考[泉州晚报一峰书](https://www.qzwb.com/gb/content/2022-08/12/content_7156350.htm)及[鲤城区复建说明](https://www.qzlc.gov.cn/xxgk/gzdt/lcxw/202206/t20220617_2739469.htm)。讲堂作在 way 1560494563 北部，梅花石按 node 14196630972，五瓣岩体、双碑、挂屏、木作陈设为推估。
- 华侨历史博物馆东湖主楼依 OSM way 294951080，[馆史](https://www.mnwhstq.com/szzy/qzwszlqwk/201608/t20160816_106955.htm)与[建筑规模](https://www.ydylcn.com/skwx_ydyl/initDatabaseDetail?contentId=7758039&contentType=literature&siteId=1)，[馆外照片资料](https://accpublishing.com.au/wp-content/uploads/2025/09/%E4%B8%AD%E5%8D%8E%E4%B9%8B%E5%A3%B0%E6%8A%A5-%E7%AC%AC1%E6%9C%9F.pdf#page=5)。主体约 24 米，旗杆不计，阶数、窗格和拱门进深为推定。
- [东湖街旧馆](https://www.mnwhstq.com/szzy/qzwszlqwk/201608/t20160816_106950.htm)依原街区建筑和前四层、后五层与玻璃屋盖资料制作，立面为推定。[刺桐路少儿分馆](https://www.qzlib.com.cn/gk/lxwm/)依 way 1589897404 和街角原有地块、[少儿分馆在原艺术馆开办的报道](https://szb.mnw.cn/html/2017-03/14/content_4441361.htm)制作。书页、邮票齿孔、鸟与海浪均为原创装饰。

- 朵莲寺沿用原游戏实体地块 way 1562677583，殿位据 node 9935620050，游戏只表现寺内景观。参考[奉茶亭报道](https://m.mnw.cn/tour/lvyou/1828860.html)、[寺前见闻](https://k.sina.com.cn/article_6729205697_1911787c100100yyia.html)的门联及奉茶陈设。亭位沿墙外推定，文字用游戏字体，未摹写原书法。
- 旧城门洞沿用骑行路线原边界、前庭和岛面。参考[威远楼及泉山门重兴纪实](https://www.sohu.com/a/406251131_99919448)的 5 米券跨和七间木楼，围廊柱位按游戏调整；[泉山门](https://www.quanzhou.gov.cn/lyb/lyxw/202010/t20201003_2431967.htm)的青砖、灰瓦、双面匾额；[朝天门](https://qzlc.gov.cn/zjlc/lcfq/ji/200804/t20080405_1279132.htm)的总高和层数。爱国路的[泉山土地公宫](https://www.mnwhstq.com/bhqgk/201703/t20170330_123383.htm)仅替换临街门面，立面细部据原场景推定。

- [东南网 · 华侨新村](https://qz.fjsen.com/wap/2024-12/17/content_31799643.htm) 以爱国路三处原型表现洋楼立面和题名墙，花饰、颜色与分间为街区风格示意。
- [市住建局历史建筑公示](https://zfjsj.quanzhou.gov.cn/zwgk/gggs/202101/t20210127_2504693.htm)、[修缮后的惠世楼](https://www.qzwb.com/gb/content/2025-02/28/content_9131528.htm) 采用三角山花、方圆柱与平梁外廊，按游戏占地表现主楼。窗扇、开间与屋面细节为推定。
- [泉州网 · 泉州石狮子为何很特别](https://www.qzwb.com/gb/content/2022-12/20/content_7176202.htm) 威远楼前的直视、仰首露牙、半立造型按报道描述，双狮花板、卷鬃按原场景尺度雕塑化处理。

- [泉州市政府 · 小山丛竹修复](https://www.quanzhou.gov.cn/zfb/xxgk/zfxxgkzl/qzdt/bmdt/202005/t20200525_2294196.htm)、[古牌坊](https://quanzhou.gov.cn/lyb/lswh/lsyc/201609/t20160913_372230.htm)、[泉州晚报 · 小山丛竹](https://www.qzwb.com/spec/content/2020-04/01/content_7027086.htm)、[温陵得名](https://www.qzwb.com/gb/content/2025-05/29/content_9170318.htm) 与 [小山书院的阅读空间](https://cbgc.scol.com.cn/news/7264611)。诚正堂按书院 POI 布置，晚晴室、不二祠、过化亭、石坊和竹径依游戏园路和坡度安排。采用石坊二柱、亭中圆座和三间老屋。讲堂、雕像、匾额与陈设为艺术重构，未复刻书法原迹。

- [泉州府城隍庙](https://www.quanzhou.gov.cn/lyb/lysy/zjsm/202011/t20201109_2449665.htm) 取模范巷现存后殿及左右厢房，在底图整块建筑表面展现三间两进。麒麟壁未移回。
- [晋江县城隍庙建筑规制](https://m.fx361.com/news/2025/0612/27970877.html)、[小城隍巷](https://www.qzwb.com/gb/content/2023-02/10/content_7183770.htm)、[重檐大殿与廊屋](https://www.fjdh.cn/wumin/2010/12/085113134201.html) 取六中旧址，按游戏房块布置历史庙貌。正殿和山门隔巷相对，中间门扇闭合，两侧通行。立面与尺度属推定。
- [鲤城文保清单](https://qzlc.gov.cn/xxgk/ggwhty/gkwhcg/202312/t20231208_2978694.htm)、[模范巷口白耇庙](https://www.qzwb.com/spec/content/2026-07/24/content_9243268.htm)、[白色泥塑](https://m.mnw.cn/quanzhou/news/280115.html)。题名沿用地方异体字。门厅和天井间距适配现有道路，敬字亭两方石刻按所载故事另作浅浮雕。

- [北山巷访谈](https://www.qzwb.com/gb/content/2024-12/03/content_9118944.htm) 和 [市住建局 · 金粟古寺与北山宫](https://zfjsj.quanzhou.gov.cn/zwgk/gggs/202010/P020201029616562725206.pdf#page=44)。按资料表现东南门、三开间、牵手规、柱联和北山宫单开间正殿与拜亭。山门与殿身参照游戏道路略偏东南，三殿前后次序、佛龛细节、木辇、石井均属示意。大殿柱联依报道所录李伯瑜撰联排刻，未摹写原书法。

- [体育场观众席设计](https://archcy.com/focus/sports_venue/6337c91257942451)、[海峡体育中心施工](https://news.sohu.com/20070410/n249329102.shtml)、[主体育场概况](https://www.sohu.com/a/1015826572_121106994)。以底图环道为界布置四片看台。设计中的 6.250、11.572、21.310 米平台、23 间包厢与南侧主屏作为构形依据。坐席排列、通道、罩棚曲面和照明构件按游戏资源预算重构。采用北缘地面作为共同高程基准，内场垫高并增加四条连接坡道。

- [海峡体育中心初现容颜](https://news.sina.cn/sa/2008-04-02/detail-ikkntian0468290.d.html?wm=3049_0015)、[综合体育馆与训练馆](https://sports.enorth.com.cn/system/2008/07/20/003569276.shtml)。四角灯塔各用独立模型，参考一座兼作 70 米火炬塔的记载，方位暂取西北角。阶梯沿场外环道切向衔接。综合馆和训练馆使用同一建筑地块，依据端部椭圆与西侧长形轮廓重构铝板、幕墙及筒壳。

- [泉州南站站房](https://www.jinjiang.gov.cn/xxgk/jjyw/202208/t20220802_2758338.htm)、[三台七线及雨棚面积](https://www.mnw.cn/quanzhou/news/2713987.html)。参考 OSM way/1163052575、1331299494、1331299495、1337964549 定位站房和三处雨棚。内场采用 450 米长的站台和七条平行股道，弯道和接线未模拟。地形在轨道处起伏超过二十米，按地形架设桥面以保持平直。整体抬高与桥墩为游戏地形适配，站前道路维持原样。

- [晋江机场扩能工程](https://www.cscec.com/xwzx_new/zqydt_new/202403/3763971.html)、[扩建指标](https://sthjj.quanzhou.gov.cn/hjgl/hbsp/hpslqkgk/202012/P020201209378773013197.pdf#page=79)、[机场通航三十周年报道](https://www.qzwb.com/gb/content/2026-12/12/content_9266744.htm)。参照 OSM way/204232351 的航站楼轮廓，跨车道部分改为高位挑檐。区域功能分配、塔台落点、题字与屋面造型为游戏化推定。仅供漫游观赏。

- 机场登机廊桥沿 OpenStreetMap way/1336731479 至 way/1336731491、way/1515282215 和 way/1515282216 以及底图对应折线分开制作，连接楼、伸缩段和风琴罩均为静态模型。编号 01 至 15 用作资产索引，不代表实际登机口编号。

- 清源山山腰沿用项目徒步预览的地点与朝向。参考[泉州晚报古塔资料](https://www.qzwb.com/gb/content/2022-09/23/content_7162940.htm)表现弘一法师舍利塔的花岗岩仿木构与阁刹。坐像、振衣亭和第一山碑按原踏道位置重绘，石刻以可读字形示意。千手岩仅表现山门。位置和尺寸均为游戏近似值。
- [泉州市政府清源山石造像群](https://www.quanzhou.gov.cn/lyb/lswh/zdww/201510/t20151024_176929.htm)及[市文旅局文物资料](https://cbtb.quanzhou.gov.cn/lyfw/wwgj/201607/t20160711_1906266.htm)用于辨别石室、立像、造像数量和石塔层数。

- [泉州晚报介绍南台寺](https://www.qzwb.com/gb/content/2018-08/24/content_5860942.htm)与[闽南文化生态保护区魁星阁资料](https://www.mnwhstq.com/whdt_347/202504/t20250411_214627.htm)。山门三开间，正殿五开间，门柱楹联参考报道录文。十六罗汉线刻、白石观音和庭院配饰重新绘制。原徒步场景的台基、水面边线、石阶和山路限定了院落大小与位置。

- [泉州晚报裴巷与清源洞](https://www.qzwb.com/spec/content/2026-01/06/content_9209208.htm)、[第一洞天题刻](https://www.hxdsb.com/html/content/qz/cb6117fecc934b4188eeecd4e88def50.shtml)用于核对山门题字。仅选取第二山门与上层祠院。南台岩休息亭、[清源天湖](https://travel.sina.com.cn/spot/qingyuanth.html)水榭以已有场景为准，不指认实际经营单位。

- 泉州南音艺苑沿用 OpenStreetMap way/1094655263 的地块与新门街方向。底图名有“南站音”误字，导览用[新门街 483 号对外名称](https://www.hxdsb.com/html/content/qz/dccf82fd12be482d8134c4d1cdc558d0.shtml)。[泉州剧场建设报道](https://fj.cri.cn/20180928/5976211d-404e-1339-16da-fb068c7dd6e9.html)与[落成报道](https://news.sina.cn/sa/2008-02-23/detail-ikknscsk3439602.d.html)用于确定 10 米 × 11 米舞台、台顶挑檐和共 236 席的双层看台。[漫话泉州南音](https://www.mnwhstq.com/szzy/qzwszlqwk/201608/t20160816_100658.htm)用于五人坐堂乐器配置。上下层分配、茶桌、色彩和外立面为游戏示意，无演奏和录音。

- [新泉州东站](https://www.quanzhou.gov.cn/zfb/xxgk/zfxxgkzl/ztzl/zdjsxm/zhxx/202304/t20230419_2870577.htm)、[台商投资区报道](https://szb.qzwb.com/tstzq/pad/cons/202309/28/content_46867.html)。OpenStreetMap [站房](https://www.openstreetmap.org/way/1163058491)、站台 1389272959 与 1389272960、五线 1208415560、1251038322 和 1389272956 至 1389272958。周边原有山地和线路高差大，仅在运行时修整站房与站场范围，保留站前接站道路。两台五线和 12 米跨线桥按公开资料表现，天桥纵向位置、幕墙分格和护坡为推定。

- [福建日报 · 泉港站](https://www.fjdaily.com/app/content/2023-09/22/content_2075010.html) 与[站房设计介绍](https://www.fjdaily.com/app/content/2023-04/06/content_1836860.html)记载站前落客平台、下层出站、双层侧翼和闽南砖石元素。根据[泉港区交通运输局](https://www.qg.gov.cn/zwgk/yatabljg/zxta/202406/t20240617_3047476.htm)，站区处在三镇交界。站房采用 [OpenStreetMap 1421694825](https://www.openstreetmap.org/way/1421694825)，正线据 1208415530 和 1251038284。导览归前黄镇。游戏以变高度桥墩消化站场两端约 25 米地形差。

- [晋江市第二体育中心三馆设计资料](https://bp.bjkcsj.com/html/2024-03/1661.html)与[中建海峡主馆施工记录](https://scdc.cscec.com/xwzx68/gskx68/201903/2917113.html)。主馆 195 × 150 米、高 41.22 米，采用双层围护和弧形金属屋盖。底图地块 361、362 对应 [OSM 1071438118](https://www.openstreetmap.org/way/1071438118) 和 [1071438119](https://www.openstreetmap.org/way/1071438119)。西侧馆群、室外平台与登阶为本地图近似布置。

- 晋江二体南广场的[七片室外篮球场](https://news.ijjnews.com/system/2020/09/27/030040275.shtml)合并为一个场地模型。[福建省住建厅资料](https://zjt.fj.gov.cn/ztzl/fjsjzygzlfzzl/dbxmzs/202410/P020241008388760660532.pdf)和[人民网福建频道](https://fj.people.com.cn/n2/2023/1221/c181466-40686627.html)记载的运动员生活区采用约 240 × 76 米总体尺度。庭院泳池、入口以及室外球场和小剧场的分布按游戏空地近似配置。

- 青阳晋江市体育中心采用 [OSM 馆体](https://www.openstreetmap.org/way/754698891)、[北附楼](https://www.openstreetmap.org/way/754698892) 和[球场](https://www.openstreetmap.org/way/754698890)。参考[福建日报主场报道](https://www.fjdaily.com/app/content/2023-02/07/content_1765476.html)、[改造资料](https://news.ijjnews.com/system/2018/05/26/011026043.shtml)和[晋江经济报](https://jjjjb.fjdaily.com/pc/con/202404/04/content_355601.html)。看台、计分屏、灯塔和入口为场景化表现，灯阵和模型座位数不作实际设备清单。

- [临漳门及环境配套设计资料](https://news.sohu.com/20041010/n222413583.shtml)、[闽南文化生态保护区图览](https://www.mnwhstq.com/bhqgk/201703/t20170330_123383.htm)及[新门吊桥介绍](https://www.sohu.com/a/225316235_746918)。门楼、石墙轴向依据 [OSM 1220475173](https://www.openstreetmap.org/way/1220475173) 与 [470484041](https://www.openstreetmap.org/way/470484041)。中央保留地图通路，两侧登城道独立上行。水面范围、吊桥机构和立面纹饰为游戏示意。

- 浮桥石笋位置据 [OSM 节点 5857625487](https://www.openstreetmap.org/node/5857625487)。[福建日报](https://www.fjdaily.com/app/content/2023-12/15/content_2235431.html)记约三米、五段，[闽南网公园报道](https://www.mnw.cn/quanzhou/gongyuan/806720.html)记约四米、七段。模型以五节石柱另加两道底座表达，非测量结论。
- 泉郡接官亭用 [OSM 节点 8428220308](https://www.openstreetmap.org/node/8428220308) 作中亭参考点。[鲤城区人民政府](https://www.qzlc.gov.cn/zjlc/lcfq/ji/200804/t20080418_1279096.htm)与[东南网现场报道](https://fjnews.fjsen.com/wap/2023-07/11/content_31358243.htm)介绍了朝向、五亭布局、梭形柱与神龛。造像和木石雕刻按文字重新创作，建筑间距、庭院边界为推定。

- [东南网 · 接官亭的附属建筑及植物](https://fjnews.fjsen.com/wap/2023-07/11/content_31358243.htm)作为黄甲元帅殿、石塔、石亭、古榕、藏经阁、客堂、僧寮和功德堂的布局依据。两座山门与相邻院墙使用同一石埕标高，西门与北门都预留穿行口。

- 西岳龙山寺采用 [OSM 8383773193](https://www.openstreetmap.org/node/8383773193) 的位置，沿道路压缩庭院。参考[鲤城区古城祈福游](https://www.qzlc.gov.cn/zjlc/lcfq/you/202303/t20230323_2861132.htm)、[《吴茂华醉笔龙山寺》](https://jz.hbwus.com/wushizixun/528.html)关于旧寺两殿、拜亭、两廊和潮汐井的记述，匾额参考[古城徒步游](https://www.sohu.com/a/139771088_704999)。门额使用“西岳龙山寺”。雕刻、彩画、井圈、神像与层高依游戏尺度重构，未摹写原作。

- 铁炉庙位于[象峰巷 OSM 点](https://www.openstreetmap.org/node/11399728248)所落入的[建筑轮廓](https://www.openstreetmap.org/way/1558895240)。沿用底图不可进入的街屋边界。参考[鲤城区铺境文化游](https://www.qzlc.gov.cn/zjlc/lcfq/you/202303/t20230322_2860255.htm)的门额用字和迁建年代，[泉州晚报](https://www.qzwb.com/gb/content/2024-01/05/content_9030976.htm)的三圣及明碑记述重构，碑面仅刻标题和版式。

- [奉圣宫](https://www.openstreetmap.org/node/10076339120)的门朝向奉圣巷街口，参考[闽南文化生态保护区](https://www.mnwhstq.com/bhqgk/201703/t20170330_123383.htm)与[旧约所资料](https://zh.wikipedia.org/wiki/奉圣宫)表现乐师与圣谕。琵琶、额枋、门厅和间距推定。[妙因宫](https://www.openstreetmap.org/node/10102269425)在底图两路相交处移入街角约五米，入口对着西街，按[《巷遇·曾井巷》](https://www.qzwb.com/gb/content/2024-04/09/content_9046488.htm)中重修后约四十平方米的规模及门联重构，药柜为主题陈设。

- 紫云屏按[鲤城区开元寺资料](https://www.qzlc.gov.cn/zjlc/lcfq/ji/200804/t20080405_1279117.htm)采用高 6 米、墙身宽 15 米、厚 0.85 米及[《桑莲法界》](https://www.fx361.com/page/2019/1010/11175456.shtml)的三方 50 厘米题石。位置顺着游戏西街对面店面前沿稍转，字体使用本机楷体调整宽高比。

- 开元寺拜圣亭和拜庭按[鲤城区政府资料](https://www.qzlc.gov.cn/zjlc/lcfq/ji/200804/t20080405_1279117.htm)的高度、铺石面积和十三座石塔经幢总量安排。两座[宝箧印经塔](https://www.quanzhou.gov.cn/lyb/lswh/zjwh/201609/t20160913_372277.htm)各高 5.48 米，基座、拱龛和翼兽为游戏浮雕。其余按[泉州开元寺资料](https://mzzj.quanzhou.gov.cn/zjzc/qzzjhdcs/200712/t20071207_2313558.htm)的陀罗尼经幢及覆钵塔形制，分为六座经幢、五座覆钵塔。细分数量和摆位均为推估，编号仅为区分模型，刻槽示意行列，未复刻原经文。

- 按[鲤城区资料](https://www.qzlc.gov.cn/zjlc/lcfq/ji/200804/t20080405_1279117.htm)在开元寺拜庭补入两列共八株古榕，按灯列和花坛位置留隙。树形及根部环石由程序生成，三档模型共用树干和主要枝杈。

- 大雄宝殿前石台配合原有香炉与石灯调节宽度。[外檐中间四柱为盘龙柱](https://www.qzlc.gov.cn/zjlc/lcfq/ji/200804/t20080405_1279117.htm)，沿用原梁架，在两侧各平移一盏灯至柱间。后檐两石柱参考[泉州市政府印度教石刻介绍](https://www.quanzhou.gov.cn/lyb/lswh/zjwh/201609/t20160913_372275.htm)的三段四面和[泉州网图文](https://www.qzwb.com/gb/content/2021-04/14/content_7084561.htm)。全组二十四面，浮雕的图案和方位为创作。

- 开元寺东西廊按 [OSM 东廊](https://www.openstreetmap.org/way/1510172055)和[西廊](https://www.openstreetmap.org/way/1510172050)的曲折轮廓与[泉州市政府资料](https://www.quanzhou.gov.cn/zfb/xxgk/ztxxgk/ggwhty/whssml/202305/t20230516_2880608.htm)安排。出于既有花坛、石灯及游戏横向石路的需要，各分三段并留出空隙。开间、石花板和灯具均为示意。

- 开元寺麒麟壁按 [OSM 戒贪壁](https://www.openstreetmap.org/node/13911404476) 定位，装饰面转向游戏小路。参考[胡晓伟《泉州麒麟壁》](https://www.cactch.org.cn/webfile/upload/2021/02-10/23-19-410643-673300892.pdf)的约十九米长、五米高、七十厘米厚和两端一点五米耳屏，并结合[泉州晚报的记述](https://www.qzwb.com/gb/content/2022-01/07/content_7122574.htm)，以凸起几何表现交趾陶、铜钱甲和砖雕。两侧花鸟与兽纹为节选重绘。

- 开元寺檀樾祠参照[泉州晚报](https://www.qzwb.com/gb/content/2022-01/07/content_7122567.htm)的四进空间次序，以及[闽台宗祠](https://www.sohu.com/a/219900048_99906251)的两侍童、山门题联和荣誉匾额。按藏经阁东侧[无名细长建筑](https://www.openstreetmap.org/way/1512085424)推定院落，稍向西平移避让游戏树带，原址未核定。过堂挂轴和后厅牌位仅表现排版与刻线。

- [石狮堂](https://www.openstreetmap.org/way/934516983)以[泉州晚报](https://szb.qzwb.com/qzwb/pc/cons/202412/13/content_113577.html)所记镇中路西侧及地块为定位依据，三角屋架、拱窗、塔楼为游戏设计。朝向临街，按坡面设置八级登堂台阶。[蚶江堂](https://www.openstreetmap.org/way/1573421326)依[文史资料《蚶江基督教会史略》](https://www.mnwhstq.com/szzy/qzwszlqwk/201608/t20160816_99977.htm)的早期一百八十席礼拜堂及附设教室记述在现址地块重构，不代表当前建筑格局。

- [凤里庵位置](https://www.openstreetmap.org/node/9784207979)向西移约十米，沿底图巷口斜轴落位。[石狮市政府资料](https://www.shishi.gov.cn/zjss/csfm/201709/t20170930_545690.htm)记述现存约 460 平方米的双层结构、祖狮爷红绸与香案前地板磨痕。入口石坪顺坡，室内用东梯接后廊，二楼其余部分未开放。

- [石狮市人民政府 · 石狮城隍庙](https://www.shishi.gov.cn/zjss/csfm/201710/t20171006_547110.htm) 记载约560平方米、盘龙柱、万年炉、匾额及1933年兴建的两层弧形排楼和戏台。依[庙址](https://www.openstreetmap.org/node/8386590820)和现有道路将正殿中轴往东南平移约4.8米并顺路旋转，入口和戏台隔街相望。弧度与开间、后台、藻井、廊碑及神龛是游戏诠释，题匾为电脑字。

- [石狮日报 · 宽仁古地名盘点](https://ssrb.fjdaily.com/pc/con/202412/10/content_416877.html)、[闽南文化生态保护区 · 石狮八卦街](https://www.mnwhstq.com/whdt_347/202412/t20241219_214420.htm) 记载白色四方旧钟楼和后续复建。[老街店巷资料](https://www.mnw.cn/shishi/news/2874278.html)及[底图路口](https://www.openstreetmap.org/way/1220429973)用于推定区位。为让出车道将塔移至路口侧面。高约6米，券洞与檐口为设计，母版定格10时10分，游戏把八根针绕各自表盘转动。

- [石狮市人民政府 · 红砖古厝 老街古韵](https://www.shishi.gov.cn/zwgk/xwzx/jrss/202312/t20231208_2978164.htm)、[闽南网 · 八卦街改造](https://www.mnw.cn/shishi/news/2841404.html) 记载镇中路停车楼上盖三座新建红砖古大厝与步道绿化。游戏在镇中路东侧约5米地势落差上连通四道步梯，停车楼仅制作路边出入口和外墙。三厝的北中南命名、体量、格局和茶席、印花、南音展示均为创作，不代表运营业态。

- [石狮市融媒体中心 · 钟楼下的石狮时光](https://www.chinashishi.net/folder113/folder114/folder408/2025-03-09/127049.html)、[石狮市政府 · 湖滨街道新湖社区](https://www.shishi.gov.cn/zwgk/jjgsz/gzjd/hbjdbsc/) 和 [步行街路轴](https://www.openstreetmap.org/way/902960053) 分别为九二路步行街广场钟楼、圆形水体广场和商业绿廊的依据。门楣参考公开街景形象，牌楼横跨南入口，两根立柱避开既有道路。钟楼外观高度及其在广场的位置、喷水造型和廊架为游戏设计。

- [世茂集团项目介绍](https://www.shimaogroup.com/html/yewu/sy/20180911/269.html)、[闽南网 · 橙色支柱和六色轿厢](https://www.mnw.cn/shishi/news/1035934.html)、[施工报道 · 屋顶位置及336人总容量](https://mn.sina.com.cn/news/m/2016-01-05/detail-ifxneept3716842.shtml)、[巨马产品图册 · 石狮项目型号与同级设备参数](https://cdn.asp.events/CLIENT_DMG_Even_3A648F5C_9502_5004_99E8F7AED794D022/sites/SEA-2023-Arabic/media/libraries/brochures/3780-JUMA-Brochure%E5%AE%A3%E4%BC%A0%E5%9B%BE%E5%86%8C%EF%BC%88%E5%B0%8F%E5%9B%BE%E5%86%8C%EF%BC%8923%E5%B9%B4%E7%89%88.pdf#page=5)。按88米级设备与项目公布的110米总高估算22米屋面，42舱、约18分钟一圈采用同级设备比例；实际座舱数及转速未核实。购物中心、观景楼梯和候乘站是[项目区](https://www.openstreetmap.org/node/10096952125)附近的游戏近似布局。主轴固定，吊舱保持直立，没有载人交互。

- [上海太阳膜结构 · 石狮天幕工程](https://www.taiyokogyo.com.cn/index.php/2024/05/23/shishi-shimao-international-plaza-skylight/) 为南北分区、长约532米、约406个气枕和约1.2万平方米覆盖面积的依据。[天幕屏资料](https://www.sohu.com/a/136571181_707463)与[项目业态介绍](https://club.shimaogroup.com/pub/newsdetails.aspx?ChannelID=119&MetaDataId=299396)用于参考。两段各取266米、203个气枕，采样坡地并以折线避开路网。海浪光带为原创程序效果。两侧16座商业楼的体量、用途、分铺与招牌是游戏设计，不指认实际商家。

- [石狮市政府 · 服装城](https://www.shishi.gov.cn/zjss/csfm/201710/t20171006_547111.htm)与[底图地块](https://www.openstreetmap.org/way/1084335193)确定总体功能和区位。展览艺术中心圆台玻璃大厅高46米，裙摆意象用于曲翼屋面，星光广场面朝展馆。三楼多功能厅按800至1000人范围取864座并布置静态T台，双梯、座位、灯光、池形和铺装为游戏设计。一二楼展位未逐个制作。

- [石狮市政府 · 服装城八个交易区与屋顶停车](https://www.shishi.gov.cn/zjss/csfm/201710/t20171006_547111.htm)、[蓝色北D与橙色南C外立面改造](https://www.shishi.gov.cn/zwgk/xwzx/jrss/202605/t20260521_3293444.htm)、[二号馆展区](https://m.mnw.cn/shishi/news/2147785.html)和[海博会南北八区](https://www.chinashishi.net/mobile/folder113/folder115/folder127/2025-04-22/130378.html)为依据。依道路放置南北A—D及二号馆，外墙与通道采用游戏尺寸，摊位和店名为示意，没有逐家还原或核实当期商户。外廊数量、楼栋排序与楼顶车位布局为推定，步行仅到一层。

- 石狮国际轻纺城参考[石狮市政府项目资料](https://www.shishi.gov.cn/zjss/csfm/201710/t20171006_547112.htm)、[已建一期的 3 座交易楼、3 座写字楼](https://www.efbexpo.com/industrys/19)和[地块环评周边关系](https://www.shishi.gov.cn/zwgk/zwgkzdgz/hjbh/jsxmhjyxpjxx/202604/W020260402615819481379.pdf#page=10)。商办组合参考[石狮市政府 · 国际贸易中心、跨境电商运营总部](https://www.shishi.gov.cn/zwgk/xwzx/jrss/202504/t20250405_3155539.htm)，楼层另参考[一期工程概况](https://www.jszhaobiao.cn/vipproject-detail-29159947.html)。按游戏街区估计间距和立面模数，交易楼的折面入口、经纬遮阳、样布架、穿行门厅等为外观与玩法转译，计入已建成组团，未扩建远期规划。

- [永宁城隍庙 · 石狮市人民政府](https://www.shishi.gov.cn/zjss/csfm/201710/t20171006_547118.htm)提供三进、五开间、双檐与祭祀布局。[永宁城隍庙探源](https://m.mnw.cn/shishi/news/2933165.html)和[泉州文史资料全文库](https://www.mnwhstq.com/szzy/qzwszlqwk/201608/t20160816_99923.htm)补充戏台朝向、两廊与二十四司。[泉州晚报石刻与古炮照片](https://szb.qzwb.com/qzwb/pc/cons/202408/09/content_95136.html)、[拜亭侧狮、重修碑刻](https://szb.qzwb.com/qzwb/pc/att/202407/05/e39f4eac-9844-4f15-9680-69022b517562.pdf#page=1)及[幼狮、绣球、可拆台板](https://xinjiapo.news/news/270250)供雕刻参考。以 OpenStreetMap 节点 [9847847361](https://www.openstreetmap.org/node/9847847361) 落位，游戏中轴向南偏西，40 × 70 米的分台院落为估算。供像、雕刻、内景和游线为游戏表达。

- 杨家大楼按[石狮市政府](https://www.shishi.gov.cn/zjss/csfm/201710/t20171006_547124.htm)的四栋五间张、四面楼房、东副楼及北排长屋组合，参考[闽南网实地走访](https://www.mnw.cn/quanzhou/news/3052848.html)的鹰狮、旋梯、天井和捐钟记载，[中国侨网](https://www.chinaqw.com/zgqj/qxcz/200608/18/41409.shtml)的八角楼、石雕与水井，[六也亭建筑影像说明](https://www.youtube.com/watch?v=ResDoA8fmkg)的中央圆亭与[亭柱楹联](https://www.sohu.com/a/15880839_134541)。参考 [OpenStreetMap 后杆柄村节点](https://www.openstreetmap.org/node/11524793584)与村路布置，房间仅局部开放。花砖、神龛、门额和石埕园景为游戏表达，宅院相对朝向及间距按地形估算。

- [石狮市政府 · 虎岫禅寺](https://www.shishi.gov.cn/zjss/csfm/201709/t20170930_545565.htm)、[石狮日报 · 虎年探虎岫寺](https://ssrb.fjdaily.com/pc/con/202202/28/content_160707.html)及[闽南文化生态保护区 · 飞来双塔](https://www.mnwhstq.com/szzy/mnwk/wxyywz/201607/P020160816549334357062.pdf#page=68)。按[塔石村寺址](https://www.openstreetmap.org/node/10096952122)和公路地势共用一个基准，主殿单檐歇山，青石龙柱、玄帝和两壁三十六将分别建模。上堂与文昌祠等按地形抬高，双塔高度仅据地方传说换算，塔形、神龛、配殿间距、台阶、后山帝爷殿位置、西崖碑数、泉涧与二池形制属游戏推定。虎洞仅表现入口，题刻和牌匾以游戏字体排印。

- [石狮市政府 · 朝天寺](https://www.shishi.gov.cn/zjss/csfm/201709/t20170930_545609.htm)及[朝天寺位置](https://www.openstreetmap.org/node/10096952121)。取中殿仙祖殿一座，关圣帝君与南仙公八尊、北仙公九尊分开建模。建筑宽深、开间、屋顶、龛像排列、供器与灯柱为艺术推定。石埕依现有路网向南延伸，没有复原整组寺院。

## 本地查看

生成离线包后打开 `地标导览.html`，选择分区或输入景点名称。导览与离线游戏放在同一目录即可通过链接跳转。单独复制单文件版也能从原菜单进入。打包命令在独立预览目录下加上 `--with-detail-pack`，可同时生成 `按需加载/地标导览.html`。此版须连同 `landmarks` 子目录一起复制。制作清单中的文件链接按当前工作区的相对路径生成。
