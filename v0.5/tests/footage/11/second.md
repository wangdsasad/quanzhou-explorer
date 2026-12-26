# 丰泽 21 栋已关联同街轮廓二次复核

逐项复核 21 栋，新增可提取 1 栋，缺证 20 栋。以原实机环和任务表为准，X 东 Z 南。距离为模型中心至所述路口或参照物坐标的平面直线距离，无楼体比例尺实测。候选边号按 buildings.csv 从零开始，沿原环相邻两点连接。

[逐栋结果](second.json) · [已交增量，已合入时勿重复导入](supplement.json) · [原街段](streets.csv) · [原模型环](buildings.csv)

## 复核方法

沿原片相邻时码识别前后路口、行进方向、第一排与后排。把未渲染的 OSM 建筑也作为真实画面遮挡物核对。没有可靠轮廓对应的远景不作为立面。新截图仅作本地检验，视频、截图和音频不进游戏。微 1 路法坊路、大兴街顺序参考[泉州晚报线路说明](https://www.qzwb.com/gb/content/2021-12/30/content_7121498.htm)，原片中先掉头，后从法坊路右转。

## 第二轮增补片源与边界

[微 2 路](https://www.bilibili.com/video/BV1Fa411271M/?t=207.5) 片页标明 2022 年 1 月 1 日拍摄。核对 204–214 秒两处横道、空地和虎都园门。西北行时右侧长楼东南面为环边 1，墙色 #585451 及窗高比 0.47 均属阴影下画面估计。仅报告历史侧墙。原地块对应 [OSM 1583240679](https://www.openstreetmap.org/way/1583240679)，园区边缘见 [OSM 1583240267](https://www.openstreetmap.org/way/1583240267)。[本地原始轮廓对照](second/vicinity.json) 取自福建 PBF，© OpenStreetMap contributors，按原工程投影保留，选取条件见 [vicinity.py](vicinity.py)。

[21 路](https://www.bilibili.com/video/BV1dVCDYEENR/?t=194.5) 补东行泉秀街的商铺、横道和站位。[33 路](https://www.bilibili.com/video/BV1za1RYzE4U/?t=1) 查首末站及坑尾路口。[K902](https://www.bilibili.com/video/BV1VzrTYREYU/?t=624) 查从丰泽街转刺桐路所见的角楼和遮挡。[跨江视角](https://www.bilibili.com/video/BV1m7411Z78X/?t=18) 看塔群间相对位置。街角广告、站名提示及远处天际线不能替代单楼证据。

普通清晰度在原网页播放并按链接时间暂停，核验时看同一行的前后帧。检验帧按实拍截图原尺寸保存。可在本目录运行 python -X utf8 bonus.py 复算全表，node --experimental-strip-types verify_second.mjs 校验主批合入前后的独立 ID、参数、边号、哈希和路径。

## 逐栋判定

### 1 · 运通路 · osm-way-1560727082-p01-fz · 缺证

fz-r2-b-15676d51e69dab2a / fz-r2-3ff5720edfe2bb

osm-way-1560727082-p01-fz 中心 (1315.74,2534.6)，距对照点 (1280.18,2707.1) 约 176 米。在运通路北口向北的西侧，L 形短翼在北；镜头从泉秀街西行掠过，没有转入。可见的白双拱和商铺属于路口第一排，无法穿过前排取得此楼侧翼。21 路东行过横道时左侧仅见沿街树和首排外廊，未见北巷西侧 L 形转角。

[原片 (23.75s)](https://www.bilibili.com/video/BV1e3411B7V9/?t=23.75) [检验帧](second/BV1e3411B7V9/23.75.jpg)　·　[原片 (25.75s)](https://www.bilibili.com/video/BV1e3411B7V9/?t=25.75) [检验帧](second/BV1e3411B7V9/25.75.jpg)　·　[原片 (26.5s)](https://www.bilibili.com/video/BV1e3411B7V9/?t=26.5) [检验帧](BV1e3411B7V9/26.5.jpg)　·　[原片 (193.5s)](https://www.bilibili.com/video/BV1dVCDYEENR/?t=193.5) [检验帧](second/BV1dVCDYEENR/193.5.jpg)　·　[原片 (194.5s)](https://www.bilibili.com/video/BV1dVCDYEENR/?t=194.5) [检验帧](second/BV1dVCDYEENR/194.5.jpg)

### 2 · 运通路 · osm-way-1560727081-p01-fz · 缺证

fz-r2-b-0611b963dd5cc23d / fz-r2-3ff5720edfe2bb

osm-way-1560727081-p01-fz 中心 (1321.01,2512.46)，距对照点 (1280.18,2707.1) 约 199 米。运通路接北端横巷前的细长条楼，位于 1560727082 更北一排。路口向北的视线被树冠截断，未见北端横巷、两排分界或背侧端墙。从对向看，194 秒前方车辆和左侧行道树之间没有北端横巷的视角，无法核准这栋更北的条楼。

[原片 (24.25s)](https://www.bilibili.com/video/BV1e3411B7V9/?t=24.25) [检验帧](second/BV1e3411B7V9/24.25.jpg)　·　[原片 (26s)](https://www.bilibili.com/video/BV1e3411B7V9/?t=26) [检验帧](second/BV1e3411B7V9/26.jpg)　·　[原片 (26.75s)](https://www.bilibili.com/video/BV1e3411B7V9/?t=26.75) [检验帧](second/BV1e3411B7V9/26.75.jpg)　·　[原片 (193s)](https://www.bilibili.com/video/BV1dVCDYEENR/?t=193) [检验帧](second/BV1dVCDYEENR/193.jpg)　·　[原片 (194s)](https://www.bilibili.com/video/BV1dVCDYEENR/?t=194) [检验帧](second/BV1dVCDYEENR/194.jpg)

### 3 · 运通路 · osm-way-564537433-p01-fz · 缺证

fz-r2-b-6bd2cd4c8097fac8 / fz-r2-3ff5720edfe2bb

osm-way-564537433-p01-fz 中心 (1341.41,2672.38)，距对照点 (1280.18,2707.1) 约 70 米。运通路东侧、泉秀街北面的第二排条楼。way/564537437 横在本栋和主街之间。26.25 秒双拱上方浅色楼首先对着主街，不能当作本栋南墙。21 路左侧红色招面近路缘，与北侧第二排仍隔着一排门面，不能计为本楼首层。

[原片 (23.5s)](https://www.bilibili.com/video/BV1e3411B7V9/?t=23.5) [检验帧](second/BV1e3411B7V9/23.5.jpg)　·　[原片 (26.25s)](https://www.bilibili.com/video/BV1e3411B7V9/?t=26.25) [检验帧](BV1e3411B7V9/26.25.jpg)　·　[原片 (26.5s)](https://www.bilibili.com/video/BV1e3411B7V9/?t=26.5) [检验帧](BV1e3411B7V9/26.5.jpg)　·　[原片 (195s)](https://www.bilibili.com/video/BV1dVCDYEENR/?t=195) [检验帧](second/BV1dVCDYEENR/195.jpg)　·　[原片 (196.5s)](https://www.bilibili.com/video/BV1dVCDYEENR/?t=196.5) [检验帧](second/BV1dVCDYEENR/196.5.jpg)

### 4 · 运通路 · osm-way-564537432-p01-fz · 缺证

fz-r2-b-6b8122115eedef9f / fz-r2-3ff5720edfe2bb

osm-way-564537432-p01-fz 中心 (1347.74,2643.13)，距对照点 (1280.18,2707.1) 约 93 米。与 way/564537433 近乎平行，更往北退约 29 米。沿泉秀街只能看见绿篱外底层整排招面和前排上部，两排端部都未能同时独立识别。新片驶离巷口后左边只见路缘和树后的连续檐下阴影，看不到更靠北的第三排。

[原片 (23.75s)](https://www.bilibili.com/video/BV1e3411B7V9/?t=23.75) [检验帧](second/BV1e3411B7V9/23.75.jpg)　·　[原片 (25.25s)](https://www.bilibili.com/video/BV1e3411B7V9/?t=25.25) [检验帧](second/BV1e3411B7V9/25.25.jpg)　·　[原片 (26.75s)](https://www.bilibili.com/video/BV1e3411B7V9/?t=26.75) [检验帧](second/BV1e3411B7V9/26.75.jpg)　·　[原片 (195.5s)](https://www.bilibili.com/video/BV1dVCDYEENR/?t=195.5) [检验帧](second/BV1dVCDYEENR/195.5.jpg)　·　[原片 (197s)](https://www.bilibili.com/video/BV1dVCDYEENR/?t=197) [检验帧](second/BV1dVCDYEENR/197.jpg)

### 5 · 运通路 · osm-way-564724259-p01-fz · 缺证

fz-r2-b-d019e82e8da81842 / fz-r2-3ff5720edfe2bb

osm-way-564724259-p01-fz 中心 (1416.01,2593.41)，距对照点 (1280.18,2707.1) 约 177 米。东北侧长条住宅在另一条长楼 way/564537436 后面。镜头中越过绿篱的白色塔楼与这座东西长条形体没有独立对应关系，没见到其南面两端。21 路反向在接近刺桐口时，左上远楼出框，左侧近景一直有沿街前排，未见后排分隔。

[原片 (21.5s)](https://www.bilibili.com/video/BV1e3411B7V9/?t=21.5) [检验帧](second/BV1e3411B7V9/21.5.jpg)　·　[原片 (22.5s)](https://www.bilibili.com/video/BV1e3411B7V9/?t=22.5) [检验帧](second/BV1e3411B7V9/22.5.jpg)　·　[原片 (23.25s)](https://www.bilibili.com/video/BV1e3411B7V9/?t=23.25) [检验帧](second/BV1e3411B7V9/23.25.jpg)　·　[原片 (26s)](https://www.bilibili.com/video/BV1e3411B7V9/?t=26) [检验帧](second/BV1e3411B7V9/26.jpg)　·　[原片 (197.5s)](https://www.bilibili.com/video/BV1dVCDYEENR/?t=197.5) [检验帧](second/BV1dVCDYEENR/197.5.jpg)　·　[原片 (199s)](https://www.bilibili.com/video/BV1dVCDYEENR/?t=199) [检验帧](second/BV1dVCDYEENR/199.jpg)　·　[原片 (200s)](https://www.bilibili.com/video/BV1dVCDYEENR/?t=200) [检验帧](second/BV1dVCDYEENR/200.jpg)

### 6 · 未命名道路段 8427a7 · osm-way-1561751547-p01-fz · 缺证

fz-r2-b-1aca5e657bc5e45a / fz-r2-52593ec28427a7

osm-way-1561751547-p01-fz 中心 (282.28,2184.15)，距对照点 (335,2105) 约 95 米。以旧站房为参照，目标是后侧停车用地西边的七边形小楼。站名、窗口和候车区属于 way/666232725；另查泉秀街俯拍也看不到西南侧的完整斜边和两种楼体的分界。33 路新片在温陵南路看到出站口、值班亭及右边二层灰墙；相机位于站外，只见一条平直墙面，无法把它和七边形轮廓西南斜边或北侧短边锁定。9.5 秒已经切入车内，转向后不再回看站内。

[原片 (14s)](https://www.bilibili.com/video/BV1uz4y1r7WG/?t=14) [检验帧](BV1uz4y1r7WG/14.jpg)　·　[原片 (18s)](https://www.bilibili.com/video/BV1uz4y1r7WG/?t=18) [检验帧](BV1uz4y1r7WG/18.jpg)　·　[原片 (199s)](https://www.bilibili.com/video/BV1uz4y1r7WG/?t=199) [检验帧](BV1uz4y1r7WG/199.jpg)　·　[原片 (25s)](https://www.bilibili.com/video/BV1HJ4m1x7Gc/?t=25) [检验帧](second/BV1HJ4m1x7Gc/25.jpg)　·　[原片 (30s)](https://www.bilibili.com/video/BV1HJ4m1x7Gc/?t=30) [检验帧](second/BV1HJ4m1x7Gc/30.jpg)　·　[原片 (35s)](https://www.bilibili.com/video/BV1HJ4m1x7Gc/?t=35) [检验帧](second/BV1HJ4m1x7Gc/35.jpg)　·　[原片 (1s)](https://www.bilibili.com/video/BV1za1RYzE4U/?t=1) [检验帧](second/BV1za1RYzE4U/1.jpg)　·　[原片 (8s)](https://www.bilibili.com/video/BV1za1RYzE4U/?t=8) [检验帧](second/BV1za1RYzE4U/8.jpg)　·　[原片 (9.5s)](https://www.bilibili.com/video/BV1za1RYzE4U/?t=9.5) [检验帧](second/BV1za1RYzE4U/9.5.jpg)　·　[原片 (10.5s)](https://www.bilibili.com/video/BV1za1RYzE4U/?t=10.5) [检验帧](second/BV1za1RYzE4U/10.5.jpg)

### 7 · 丰惠路 · osm-way-1556351286-p01-fz · 缺证

fz-r2-b-e2aa255e3944bdc1 / fz-r2-5ffbcd14d7416d

肯特楼 中心 (-1309.96,-2509.55)，距对照点 (-1245.48,-2527.74) 约 67 米。位于丰惠路口西南、坑尾站牌偏西的凹口楼，临北清路边为 7。33 路东行画面右边连续树冠、候车亭与广告遮住这一侧，出站才显露的台阶在路口另一边，不能借给肯特楼。反向 33 路从新华北路左转后，坑尾站左手的道路中隔绿化与车厢竖框挡住了南侧底层；路口远处连续有多座浅色楼，缺少肯特楼凹口或独立楼名。

[原片 (134s)](https://www.bilibili.com/video/BV1Vp4y1B7na/?t=134) [检验帧](../15/north-134.jpg)　·　[原片 (134.7s)](https://www.bilibili.com/video/BV1Vp4y1B7na/?t=134.7) [检验帧](../15/north-134.7.jpg)　·　[原片 (135.2s)](https://www.bilibili.com/video/BV1Vp4y1B7na/?t=135.2) [检验帧](../15/north-135.2.jpg)　·　[原片 (135.4s)](https://www.bilibili.com/video/BV1Vp4y1B7na/?t=135.4) [检验帧](../15/north-135.4.jpg)　·　[原片 (172s)](https://www.bilibili.com/video/BV1za1RYzE4U/?t=172) [检验帧](second/BV1za1RYzE4U/172.jpg)　·　[原片 (175s)](https://www.bilibili.com/video/BV1za1RYzE4U/?t=175) [检验帧](second/BV1za1RYzE4U/175.jpg)　·　[原片 (177s)](https://www.bilibili.com/video/BV1za1RYzE4U/?t=177) [检验帧](second/BV1za1RYzE4U/177.jpg)　·　[原片 (178s)](https://www.bilibili.com/video/BV1za1RYzE4U/?t=178) [检验帧](second/BV1za1RYzE4U/178.jpg)　·　[原片 (179s)](https://www.bilibili.com/video/BV1za1RYzE4U/?t=179) [检验帧](second/BV1za1RYzE4U/179.jpg)　·　[原片 (180s)](https://www.bilibili.com/video/BV1za1RYzE4U/?t=180) [检验帧](second/BV1za1RYzE4U/180.jpg)

### 8 · 浔丰路 · osm-way-1590444233-p01-fz · 缺证

fz-r2-b-bfecfa00e1d5a608 / fz-r2-89f36a3e62dd81

宏讯科技园 中心 (5642.02,-864.13)，距对照点 (5955.65,-1340.32) 约 570 米。通源街交口西南约半公里，位于浔丰路转折之后。32 路和 K902 隔着路口所见两层街屋、树带和电线前景不足以辨识近方形园区。

[原片 (336s)](https://www.bilibili.com/video/BV1Ea411Y7Uv/?t=336) [检验帧](second/BV1Ea411Y7Uv/336.jpg)　·　[原片 (338.5s)](https://www.bilibili.com/video/BV1Ea411Y7Uv/?t=338.5) [检验帧](second/BV1Ea411Y7Uv/338.5.jpg)　·　[原片 (340.5s)](https://www.bilibili.com/video/BV1Ea411Y7Uv/?t=340.5) [检验帧](second/BV1Ea411Y7Uv/340.5.jpg)　·　[原片 (35s)](https://www.bilibili.com/video/BV12J4m177QH/?t=35) [检验帧](BV12J4m177QH/35.jpg)　·　[原片 (39s)](https://www.bilibili.com/video/BV12J4m177QH/?t=39) [检验帧](BV12J4m177QH/39.jpg)

### 9 · 浔丰路 · osm-way-1587002012-p01-fz · 缺证

fz-r2-b-db495f0914020922 / fz-r2-89f36a3e62dd81

osm-way-1587002012-p01-fz 中心 (5788.9,-1075.29)，距对照点 (5955.65,-1340.32) 约 313 米。在两座小办公楼中靠西南，约 20 米长；与北侧相邻楼相隔很小。镜头只扫过浔丰路口，近路口低商铺挡住沿街纵深，两楼凹角、门牌均未入画。

[原片 (338.5s)](https://www.bilibili.com/video/BV1Ea411Y7Uv/?t=338.5) [检验帧](second/BV1Ea411Y7Uv/338.5.jpg)　·　[原片 (339.5s)](https://www.bilibili.com/video/BV1Ea411Y7Uv/?t=339.5) [检验帧](second/BV1Ea411Y7Uv/339.5.jpg)　·　[原片 (38s)](https://www.bilibili.com/video/BV12J4m177QH/?t=38) [检验帧](BV12J4m177QH/38.jpg)　·　[原片 (39s)](https://www.bilibili.com/video/BV12J4m177QH/?t=39) [检验帧](BV12J4m177QH/39.jpg)

### 10 · 浔丰路 · osm-way-1587002013-p01-fz · 缺证

fz-r2-b-0f55e9f0b08ddf50 / fz-r2-89f36a3e62dd81

osm-way-1587002013-p01-fz 中心 (5801.77,-1096.3)，距对照点 (5955.65,-1340.32) 约 288 米。在浔丰路折点以南，位于 way/1587002012 东北约 25 米，西北侧多一个凹口。画面右侧见横道和贴路口的招面，反向见电线下白楼，不见远处这对楼的分界。

[原片 (338.5s)](https://www.bilibili.com/video/BV1Ea411Y7Uv/?t=338.5) [检验帧](second/BV1Ea411Y7Uv/338.5.jpg)　·　[原片 (340.5s)](https://www.bilibili.com/video/BV1Ea411Y7Uv/?t=340.5) [检验帧](second/BV1Ea411Y7Uv/340.5.jpg)　·　[原片 (35s)](https://www.bilibili.com/video/BV12J4m177QH/?t=35) [检验帧](BV12J4m177QH/35.jpg)　·　[原片 (38s)](https://www.bilibili.com/video/BV12J4m177QH/?t=38) [检验帧](BV12J4m177QH/38.jpg)　·　[原片 (39s)](https://www.bilibili.com/video/BV12J4m177QH/?t=39) [检验帧](BV12J4m177QH/39.jpg)

### 11 · 未命名道路段 fa0c70 · osm-way-1560210708-p01-fz · 缺证

fz-r2-b-d9ccfe68e4937aec / fz-r2-a4478d86fa0c70

国际商厦 中心 (2104.88,1110.47)，距对照点 (2096.91,1023.95) 约 87 米。西面候选边 3。丰泽街以北人保楼后的浅墙、竖玻璃楼在同一投影内，浅墙还可能对应外经贸楼；西侧车窗视点被树遮挡，看不到目标南、北两端。另一个 K902 从丰泽街转入时，624 秒可见绿色竖窗的弧形转角，随后右侧只剩树和车门，不能将角楼延伸到国际商厦。

[原片 (224.875s)](https://www.bilibili.com/video/BV1Ea411Y7Uv/?t=224.875) [检验帧](second/BV1Ea411Y7Uv/224.875.jpg)　·　[原片 (225.25s)](https://www.bilibili.com/video/BV1Ea411Y7Uv/?t=225.25) [检验帧](second/BV1Ea411Y7Uv/225.25.jpg)　·　[原片 (225.75s)](https://www.bilibili.com/video/BV1Ea411Y7Uv/?t=225.75) [检验帧](second/BV1Ea411Y7Uv/225.75.jpg)　·　[原片 (226.25s)](https://www.bilibili.com/video/BV1Ea411Y7Uv/?t=226.25) [检验帧](second/BV1Ea411Y7Uv/226.25.jpg)　·　[原片 (135s)](https://www.bilibili.com/video/BV12J4m177QH/?t=135) [检验帧](second/BV12J4m177QH/135.jpg)　·　[原片 (136s)](https://www.bilibili.com/video/BV12J4m177QH/?t=136) [检验帧](second/BV12J4m177QH/136.jpg)　·　[原片 (622s)](https://www.bilibili.com/video/BV1VzrTYREYU/?t=622) [检验帧](second/BV1VzrTYREYU/622.jpg)　·　[原片 (624s)](https://www.bilibili.com/video/BV1VzrTYREYU/?t=624) [检验帧](second/BV1VzrTYREYU/624.jpg)　·　[原片 (626s)](https://www.bilibili.com/video/BV1VzrTYREYU/?t=626) [检验帧](second/BV1VzrTYREYU/626.jpg)

### 12 · 未命名道路段 fa0c70 · osm-way-1560210707-p01-fz · 缺证

fz-r2-b-4cba7ddf245cd039 / fz-r2-a4478d86fa0c70

泉州市国家税务局大楼 中心 (2129.5,1065.97)，距对照点 (2096.91,1023.95) 约 53 米。在巷口南侧，西面候选边 3。227.875 秒可见的弧形蓝玻璃位于开口另一侧，国税局站牌不能证明站牌前每一栋楼的归属。未将它或国际商厦套在本栋。新 K902 在国税局站前后，蓝色指路牌及车窗立柱遮住临街西面，站名不能替代楼名。

[原片 (226.625s)](https://www.bilibili.com/video/BV1Ea411Y7Uv/?t=226.625) [检验帧](second/BV1Ea411Y7Uv/226.625.jpg)　·　[原片 (227.125s)](https://www.bilibili.com/video/BV1Ea411Y7Uv/?t=227.125) [检验帧](second/BV1Ea411Y7Uv/227.125.jpg)　·　[原片 (227.625s)](https://www.bilibili.com/video/BV1Ea411Y7Uv/?t=227.625) [检验帧](second/BV1Ea411Y7Uv/227.625.jpg)　·　[原片 (227.875s)](https://www.bilibili.com/video/BV1Ea411Y7Uv/?t=227.875) [检验帧](second/BV1Ea411Y7Uv/227.875.jpg)　·　[原片 (230s)](https://www.bilibili.com/video/BV1Ea411Y7Uv/?t=230) [检验帧](BV1Ea411Y7Uv/230.jpg)　·　[原片 (626s)](https://www.bilibili.com/video/BV1VzrTYREYU/?t=626) [检验帧](second/BV1VzrTYREYU/626.jpg)　·　[原片 (628s)](https://www.bilibili.com/video/BV1VzrTYREYU/?t=628) [检验帧](second/BV1VzrTYREYU/628.jpg)　·　[原片 (630s)](https://www.bilibili.com/video/BV1VzrTYREYU/?t=630) [检验帧](second/BV1VzrTYREYU/630.jpg)

### 13 · 运通路 · osm-way-1561084247-p01-fz · 缺证

fz-r2-b-19531efe50501849 / fz-r2-a987af6e697cce

osm-way-1561084247-p01-fz 中心 (1190.18,2728.17)，距对照点 (1270.92,2713.62) 约 82 米。与洛江外贸大厦几乎贴邻，在该楼南侧。西行镜头中偏暖的端墙和蓝灰带随外贸楼同时移出画面，不见其背后窄楼的独立边界。新片东行时引导牌和沿街大厦包住路口近角，未转进支路，无从分辨后侧窄体。

[原片 (26.5s)](https://www.bilibili.com/video/BV1e3411B7V9/?t=26.5) [检验帧](BV1e3411B7V9/26.5.jpg)　·　[原片 (27s)](https://www.bilibili.com/video/BV1e3411B7V9/?t=27) [检验帧](second/BV1e3411B7V9/27.jpg)　·　[原片 (27.25s)](https://www.bilibili.com/video/BV1e3411B7V9/?t=27.25) [检验帧](BV1e3411B7V9/27.25.jpg)　·　[原片 (27.5s)](https://www.bilibili.com/video/BV1e3411B7V9/?t=27.5) [检验帧](second/BV1e3411B7V9/27.5.jpg)　·　[原片 (28s)](https://www.bilibili.com/video/BV1e3411B7V9/?t=28) [检验帧](second/BV1e3411B7V9/28.jpg)　·　[原片 (192s)](https://www.bilibili.com/video/BV1dVCDYEENR/?t=192) [检验帧](second/BV1dVCDYEENR/192.jpg)　·　[原片 (192.5s)](https://www.bilibili.com/video/BV1dVCDYEENR/?t=192.5) [检验帧](second/BV1dVCDYEENR/192.5.jpg)　·　[原片 (193s)](https://www.bilibili.com/video/BV1dVCDYEENR/?t=193) [检验帧](second/BV1dVCDYEENR/193.jpg)

### 14 · 运通路 · osm-way-1561084245-p01-fz · 缺证

fz-r2-b-6646635c49608800 / fz-r2-a987af6e697cce

美菊阁 中心 (1265.87,2781.57)，距对照点 (1270.92,2713.62) 约 68 米。运通路东侧第二排，西北侧前方有 way/1561084244 长楼。22.5 至 25.25 秒浅色楼排与红白塔相连，街口前后均未独立见到后排的美菊阁。21 路另一方向能看到横道对面的浅色柱脚，位于前方商业长楼一线，不能由此跨排赋给美菊阁。

[原片 (22.5s)](https://www.bilibili.com/video/BV1e3411B7V9/?t=22.5) [检验帧](second/BV1e3411B7V9/22.5.jpg)　·　[原片 (23.25s)](https://www.bilibili.com/video/BV1e3411B7V9/?t=23.25) [检验帧](second/BV1e3411B7V9/23.25.jpg)　·　[原片 (24.5s)](https://www.bilibili.com/video/BV1e3411B7V9/?t=24.5) [检验帧](second/BV1e3411B7V9/24.5.jpg)　·　[原片 (25.25s)](https://www.bilibili.com/video/BV1e3411B7V9/?t=25.25) [检验帧](second/BV1e3411B7V9/25.25.jpg)　·　[原片 (194.5s)](https://www.bilibili.com/video/BV1dVCDYEENR/?t=194.5) [检验帧](second/BV1dVCDYEENR/194.5.jpg)　·　[原片 (196.5s)](https://www.bilibili.com/video/BV1dVCDYEENR/?t=196.5) [检验帧](second/BV1dVCDYEENR/196.5.jpg)

### 15 · 运通路 · osm-way-1561084244-p01-fz · 缺证

fz-r2-b-f2c1015973f7aade / fz-r2-a987af6e697cce

osm-way-1561084244-p01-fz 中心 (1303.71,2766.63)，距对照点 (1270.92,2713.62) 约 62 米。临泉秀街的候选长边 2，在悦华酒店与运通路之间。西行画面靠近该楼时，左侧树带与指示牌挡住下层，无法仅凭上方连续阳台判断底层店铺归属。21 路在两站之间的横道东侧能见柱脚和招面，之后立刻被车柱、站牌及树木截断。路外停车指示并非楼名，未能同时确定西端转角位置及其与悦华酒店的分界。保留这个候选，暂不把角落一跨当作整段商业立面。

[原片 (22.5s)](https://www.bilibili.com/video/BV1e3411B7V9/?t=22.5) [检验帧](second/BV1e3411B7V9/22.5.jpg)　·　[原片 (23.25s)](https://www.bilibili.com/video/BV1e3411B7V9/?t=23.25) [检验帧](second/BV1e3411B7V9/23.25.jpg)　·　[原片 (23.75s)](https://www.bilibili.com/video/BV1e3411B7V9/?t=23.75) [检验帧](second/BV1e3411B7V9/23.75.jpg)　·　[原片 (24.25s)](https://www.bilibili.com/video/BV1e3411B7V9/?t=24.25) [检验帧](second/BV1e3411B7V9/24.25.jpg)　·　[原片 (193.5s)](https://www.bilibili.com/video/BV1dVCDYEENR/?t=193.5) [检验帧](second/BV1dVCDYEENR/193.5.jpg)　·　[原片 (194.5s)](https://www.bilibili.com/video/BV1dVCDYEENR/?t=194.5) [检验帧](second/BV1dVCDYEENR/194.5.jpg)　·　[原片 (195.5s)](https://www.bilibili.com/video/BV1dVCDYEENR/?t=195.5) [检验帧](second/BV1dVCDYEENR/195.5.jpg)　·　[原片 (196.5s)](https://www.bilibili.com/video/BV1dVCDYEENR/?t=196.5) [检验帧](second/BV1dVCDYEENR/196.5.jpg)　·　[原片 (197.5s)](https://www.bilibili.com/video/BV1dVCDYEENR/?t=197.5) [检验帧](second/BV1dVCDYEENR/197.5.jpg)　·　[原片 (199s)](https://www.bilibili.com/video/BV1dVCDYEENR/?t=199) [检验帧](second/BV1dVCDYEENR/199.jpg)　·　[原片 (200s)](https://www.bilibili.com/video/BV1dVCDYEENR/?t=200) [检验帧](second/BV1dVCDYEENR/200.jpg)

### 16 · 浦西路 · osm-way-1552615222-p01-fz · 缺证

fz-r2-b-bbfd16dbd1d8bc1e / fz-r2-b4b14e336490cb

丰泽恒美口腔门诊部 中心 (861.97,2743.53)，距对照点 (971.46,2529.17) 约 241 米。浦西路从泉秀街接入后约 240 米，已越过红顶屋排。西行画面中只见街口前一排浅墙、过街线与后方开孔屋架，不见沿浦西路的口腔门诊入口。21 路从另一方向经过横道，随后停靠浦西路口站；左转视线未覆盖右侧支路深处，不把街角红顶建筑当作门诊。

[原片 (31s)](https://www.bilibili.com/video/BV1e3411B7V9/?t=31) [检验帧](BV1e3411B7V9/31.jpg)　·　[原片 (32s)](https://www.bilibili.com/video/BV1e3411B7V9/?t=32) [检验帧](second/BV1e3411B7V9/32.jpg)　·　[原片 (33s)](https://www.bilibili.com/video/BV1e3411B7V9/?t=33) [检验帧](BV1e3411B7V9/33.jpg)　·　[原片 (34.5s)](https://www.bilibili.com/video/BV1e3411B7V9/?t=34.5) [检验帧](second/BV1e3411B7V9/34.5.jpg)　·　[原片 (35s)](https://www.bilibili.com/video/BV1e3411B7V9/?t=35) [检验帧](BV1e3411B7V9/35.jpg)　·　[原片 (184s)](https://www.bilibili.com/video/BV1dVCDYEENR/?t=184) [检验帧](second/BV1dVCDYEENR/184.jpg)　·　[原片 (188s)](https://www.bilibili.com/video/BV1dVCDYEENR/?t=188) [检验帧](second/BV1dVCDYEENR/188.jpg)　·　[原片 (190s)](https://www.bilibili.com/video/BV1dVCDYEENR/?t=190) [检验帧](second/BV1dVCDYEENR/190.jpg)　·　[原片 (192s)](https://www.bilibili.com/video/BV1dVCDYEENR/?t=192) [检验帧](second/BV1dVCDYEENR/192.jpg)

### 17 · 兰台路 · osm-way-1589897428-p01-fz · 缺证

fz-r2-b-fc9811b4125b790a / fz-r2-bb43090061d518

怡祥阁 中心 (2178.98,468.31)，距对照点 (1826.69,408.39) 约 357 米。位于兰台路靠刺桐路的南侧。G324 片从田安北路经过西口，距此楼超过 350 米；从刺桐路北行看另端，中央树带把兰台路以内的楼遮在后面。K902 从刺桐北路北行时向西的视线被围挡、行道树压低，未见兰台路南侧这一段独立西墙。

[原片 (34s)](https://www.bilibili.com/video/BV1DP4y1t7tY/?t=34) [检验帧](BV1DP4y1t7tY/34.jpg)　·　[原片 (38s)](https://www.bilibili.com/video/BV1DP4y1t7tY/?t=38) [检验帧](BV1DP4y1t7tY/38.jpg)　·　[原片 (42s)](https://www.bilibili.com/video/BV1DP4y1t7tY/?t=42) [检验帧](BV1DP4y1t7tY/42.jpg)　·　[原片 (245s)](https://www.bilibili.com/video/BV1Ea411Y7Uv/?t=245) [检验帧](second/BV1Ea411Y7Uv/245.jpg)　·　[原片 (250s)](https://www.bilibili.com/video/BV1Ea411Y7Uv/?t=250) [检验帧](second/BV1Ea411Y7Uv/250.jpg)　·　[原片 (632s)](https://www.bilibili.com/video/BV1VzrTYREYU/?t=632) [检验帧](second/BV1VzrTYREYU/632.jpg)　·　[原片 (636s)](https://www.bilibili.com/video/BV1VzrTYREYU/?t=636) [检验帧](second/BV1VzrTYREYU/636.jpg)　·　[原片 (640s)](https://www.bilibili.com/video/BV1VzrTYREYU/?t=640) [检验帧](second/BV1VzrTYREYU/640.jpg)　·　[原片 (642s)](https://www.bilibili.com/video/BV1VzrTYREYU/?t=642) [检验帧](second/BV1VzrTYREYU/642.jpg)

### 18 · 大兴街 · osm-way-1562677554-p01-fz · 缺证

fz-r2-b-dc37bca42fa88570 / fz-r2-d72e3beb88ba94

osm-way-1562677554-p01-fz 中心 (4613.99,4269.87)，距对照点 (4574.6,4227.04) 约 58 米。法坊路转弯点东南侧，西端靠近博亚国际酒店，北边 2 才临大兴街。微 1 掉头后右侧行道树和车窗边框掩去近楼，左侧竖框是街对面的 5 号楼。掉头前后再查 203.875 秒，近侧被车窗遮挡；跨江片虽有河岸高楼群，但未见法坊路弯折和同栋基脚相接。

[原片 (203.5s)](https://www.bilibili.com/video/BV14xUYz5Eoz/?t=203.5) [检验帧](second/BV14xUYz5Eoz/203.5.jpg)　·　[原片 (204.25s)](https://www.bilibili.com/video/BV14xUYz5Eoz/?t=204.25) [检验帧](second/BV14xUYz5Eoz/204.25.jpg)　·　[原片 (205.25s)](https://www.bilibili.com/video/BV14xUYz5Eoz/?t=205.25) [检验帧](second/BV14xUYz5Eoz/205.25.jpg)　·　[原片 (205.75s)](https://www.bilibili.com/video/BV14xUYz5Eoz/?t=205.75) [检验帧](second/BV14xUYz5Eoz/205.75.jpg)　·　[原片 (206.25s)](https://www.bilibili.com/video/BV14xUYz5Eoz/?t=206.25) [检验帧](second/BV14xUYz5Eoz/206.25.jpg)　·　[原片 (203.25s)](https://www.bilibili.com/video/BV14xUYz5Eoz/?t=203.25) [检验帧](second/BV14xUYz5Eoz/203.25.jpg)　·　[原片 (203.875s)](https://www.bilibili.com/video/BV14xUYz5Eoz/?t=203.875) [检验帧](second/BV14xUYz5Eoz/203.875.jpg)　·　[原片 (204.125s)](https://www.bilibili.com/video/BV14xUYz5Eoz/?t=204.125) [检验帧](second/BV14xUYz5Eoz/204.125.jpg)　·　[原片 (15s)](https://www.bilibili.com/video/BV1m7411Z78X/?t=15) [检验帧](second/BV1m7411Z78X/15.jpg)　·　[原片 (18s)](https://www.bilibili.com/video/BV1m7411Z78X/?t=18) [检验帧](second/BV1m7411Z78X/18.jpg)　·　[原片 (22s)](https://www.bilibili.com/video/BV1m7411Z78X/?t=22) [检验帧](second/BV1m7411Z78X/22.jpg)　·　[原片 (42s)](https://www.bilibili.com/video/BV1m7411Z78X/?t=42) [检验帧](second/BV1m7411Z78X/42.jpg)

### 19 · 通源街 · osm-way-1585702571-p01-fz · 缺证

fz-r2-b-ca135d243e4e558b / fz-r2-de192b820bb704

osm-way-1585702571-p01-fz 中心 (6320.1,-1133.59)，距对照点 (6172.77,-1149.66) 约 148 米。通源街北侧，泉信科技园东北端紧接的短楼。左转前只露一小块浅色上缘，随后被泉信灰墙挡住；东辅路上白色横窗长楼位于另一方向。补查微 2 西行。214 秒横道后，右侧白色高楼朝道路，目标短楼退在沿街空地和树带之后。216.5 秒路边白楼移出时仍看不出后方短楼的角和长边。

[原片 (347.75s)](https://www.bilibili.com/video/BV1Ea411Y7Uv/?t=347.75) [检验帧](second/BV1Ea411Y7Uv/347.75.jpg)　·　[原片 (348.625s)](https://www.bilibili.com/video/BV1Ea411Y7Uv/?t=348.625) [检验帧](second/BV1Ea411Y7Uv/348.625.jpg)　·　[原片 (349.25s)](https://www.bilibili.com/video/BV1Ea411Y7Uv/?t=349.25) [检验帧](BV1Ea411Y7Uv/349.25.jpg)　·　[原片 (27.5s)](https://www.bilibili.com/video/BV12J4m177QH/?t=27.5) [检验帧](BV12J4m177QH/27.5.jpg)　·　[原片 (29.25s)](https://www.bilibili.com/video/BV12J4m177QH/?t=29.25) [检验帧](BV12J4m177QH/29.25.jpg)　·　[原片 (214s)](https://www.bilibili.com/video/BV1Fa411271M/?t=214) [检验帧](second/BV1Fa411271M/214.jpg)　·　[原片 (215.5s)](https://www.bilibili.com/video/BV1Fa411271M/?t=215.5) [检验帧](second/BV1Fa411271M/215.5.jpg)　·　[原片 (216.5s)](https://www.bilibili.com/video/BV1Fa411271M/?t=216.5) [检验帧](second/BV1Fa411271M/216.5.jpg)　·　[原片 (217s)](https://www.bilibili.com/video/BV1Fa411271M/?t=217) [检验帧](second/BV1Fa411271M/217.jpg)　·　[原片 (220s)](https://www.bilibili.com/video/BV1Fa411271M/?t=220) [检验帧](second/BV1Fa411271M/220.jpg)

### 20 · 通源街 · osm-way-1583240679-p01-fz · 可提取

fz-r2-b-777a2c14766e7415 / fz-r2-de192b820bb704

戴梦酒店 中心 (6480.27,-970.2)，距对照点 (6172.77,-1149.66) 约 356 米。通源街靠安吉路方向的酒店。车辆在东辅路左转，远景塔群只露天际线，左侧树冠遮挡酒店招牌和临街短边；反向车右转进桥洞，也没走酒店这段。另据 2022 年 1 月微 2 路完整通过此段。微 2 路沿通源街往东辅路，先过辉达大厦一侧横道和空地，再过虎都园门，最后到下一横道。way/1583240267 虎都工业园东南角的退界与 way/1583240679 长边吻合。两路口间空地西缘只有这座长轴垂直于街的条楼，朝来车方向为实机环边 1。实机边 1 从 (6469.37,-940.67) 至 (6508.08,-985.17)，朝东南。只取 207.5 秒历史窗间墙和窄窗比例。原环高度 7.2 米与画面可见的多排窗有差异，未改高，未认定现酒店装修、总层数或门脸。

[原片 (346.5s)](https://www.bilibili.com/video/BV1Ea411Y7Uv/?t=346.5) [检验帧](second/BV1Ea411Y7Uv/346.5.jpg)　·　[原片 (347.75s)](https://www.bilibili.com/video/BV1Ea411Y7Uv/?t=347.75) [检验帧](second/BV1Ea411Y7Uv/347.75.jpg)　·　[原片 (348.25s)](https://www.bilibili.com/video/BV1Ea411Y7Uv/?t=348.25) [检验帧](second/BV1Ea411Y7Uv/348.25.jpg)　·　[原片 (30.5s)](https://www.bilibili.com/video/BV12J4m177QH/?t=30.5) [检验帧](BV12J4m177QH/30.5.jpg)　·　[原片 (31s)](https://www.bilibili.com/video/BV12J4m177QH/?t=31) [检验帧](BV12J4m177QH/31.jpg)　·　[原片 (204s)](https://www.bilibili.com/video/BV1Fa411271M/?t=204) [检验帧](second/BV1Fa411271M/204.jpg)　·　[原片 (206s)](https://www.bilibili.com/video/BV1Fa411271M/?t=206) [检验帧](second/BV1Fa411271M/206.jpg)　·　[原片 (207.5s)](https://www.bilibili.com/video/BV1Fa411271M/?t=207.5) [检验帧](second/BV1Fa411271M/207.5.jpg)　·　[原片 (208.5s)](https://www.bilibili.com/video/BV1Fa411271M/?t=208.5) [检验帧](second/BV1Fa411271M/208.5.jpg)　·　[原片 (211.5s)](https://www.bilibili.com/video/BV1Fa411271M/?t=211.5) [检验帧](second/BV1Fa411271M/211.5.jpg)　·　[原片 (214s)](https://www.bilibili.com/video/BV1Fa411271M/?t=214) [检验帧](second/BV1Fa411271M/214.jpg)

### 21 · 大兴街 · osm-way-1562677565-p01-fz · 缺证

fz-r2-b-49ada67ab20bb77e / fz-r2-e849b656ed2856

7号楼 中心 (4849.63,4158.6)，距对照点 (4598.01,4197.62) 约 255 米。大兴街北侧，位于 6 号楼以东、1 号楼以南，朝街短边为 0。路中树冠挡住底部，正前方浅塔是港湾街方向远景；停站后左侧只见树与围栏，未能辨明 6、7 号楼之间的缝隙。跨江远景中多座浅色塔楼重叠，港湾街侧未见单元号，也没有同时显示 1、6、7 号楼地面环相互次序的俯角。

[原片 (205.75s)](https://www.bilibili.com/video/BV14xUYz5Eoz/?t=205.75) [检验帧](second/BV14xUYz5Eoz/205.75.jpg)　·　[原片 (206.75s)](https://www.bilibili.com/video/BV14xUYz5Eoz/?t=206.75) [检验帧](second/BV14xUYz5Eoz/206.75.jpg)　·　[原片 (207.25s)](https://www.bilibili.com/video/BV14xUYz5Eoz/?t=207.25) [检验帧](second/BV14xUYz5Eoz/207.25.jpg)　·　[原片 (208.75s)](https://www.bilibili.com/video/BV14xUYz5Eoz/?t=208.75) [检验帧](second/BV14xUYz5Eoz/208.75.jpg)　·　[原片 (210s)](https://www.bilibili.com/video/BV14xUYz5Eoz/?t=210) [检验帧](BV14xUYz5Eoz/210.jpg)　·　[原片 (15s)](https://www.bilibili.com/video/BV1m7411Z78X/?t=15) [检验帧](second/BV1m7411Z78X/15.jpg)　·　[原片 (18s)](https://www.bilibili.com/video/BV1m7411Z78X/?t=18) [检验帧](second/BV1m7411Z78X/18.jpg)　·　[原片 (22s)](https://www.bilibili.com/video/BV1m7411Z78X/?t=22) [检验帧](second/BV1m7411Z78X/22.jpg)　·　[原片 (42s)](https://www.bilibili.com/video/BV1m7411Z78X/?t=42) [检验帧](second/BV1m7411Z78X/42.jpg)　·　[原片 (60s)](https://www.bilibili.com/video/BV1m7411Z78X/?t=60) [检验帧](second/BV1m7411Z78X/60.jpg)

[本地检验帧 SHA-256](second-hashes.json)
