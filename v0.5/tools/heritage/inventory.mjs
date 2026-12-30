// Produce a handoff index directly from the registered site list and the
// exported GLB headers. Neither Blender nor the game needs to be running.
import {open,readFile,writeFile,mkdir,stat} from 'node:fs/promises'
import {resolve,relative} from 'node:path'
const list=JSON.parse(await readFile('src/heritage.json','utf8'))
const directory=resolve(process.env.QZ_OFFLINE_PREVIEW??'../../地标精修版')
const work=resolve('../../workspace/泉州地标')
const file='网上泉州·百镇漫游.html'
const launch=hash=>'./'+file+hash
const rel=p=>relative(directory,p).replaceAll('\\','/').replaceAll(' ','%20')
async function header(path) {
 const handle=await open(path)
 try{
  const b=Buffer.alloc(20)
  await handle.read(b,0,b.length,0)
  const block=Buffer.alloc(b.readUInt32LE(12))
  await handle.read(block,0,block.length,20)
  const gltf=JSON.parse(block)
  const parts=gltf.meshes.flatMap(m=>m.primitives)
  const tris=parts.reduce((n,p)=>n+gltf.accessors[p.indices].count/3,0)
  return {name:gltf.nodes[gltf.scenes[0].nodes[0]].name,tris,count:parts.length,bytes:b.readUInt32LE(8)}
 }finally{await handle.close()}
}
const plan=JSON.parse(await readFile('tools/heritage/chongwu-plan.json','utf8'))
const gaps=plan.gaps.map(({at,metres,reason},i)=>{
 const kind=reason==='short'?'短余段':reason.startsWith('base:')?'道路 '+reason:'建筑 '+reason
 return '| '+(i+1)+' | '+at[0].toFixed(2)+' | '+at[1].toFixed(2)+' | '+metres.toFixed(2)+' | '+kind+' |'
})
const links=[
 ['钟楼与西街','#west'],['小西埕','#heritage-xixi'],['开元寺','#heritage-kaiyuan'],
 ['东塔','#heritage-east'],['西塔','#heritage-west'],['中国闽台缘博物馆','#mintai'],['泉州博物馆','#museum'],['西湖刺桐阁','#pavilion'],['洛阳桥','#luoyang'],
 ['泉州站','#visit=fz-beifeng'],['晋江站','#visit=js-neikeng-station'],['东湖二公亭','#visit=fz-donghu'],['源和1916','#visit=lc-lizhong-yuanhe'],['磁灶窑','#visit=js-cizao-kiln'],['东石老街','#visit=js-dongshi-old-street'],
 ['藏经阁','#visit=heritage-cangjing'],['泉州影剧院','#visit=heritage-cinema'],['泉南堂','#visit=heritage-quannan'],
 ['北帝庙','#visit=heritage-beidi'],['祖阁苏民居','#visit=heritage-zuge'],
 ['万寿塔','#visit=heritage-wanshou'],
 ['崇武天后宫','#visit=heritage-gangma'],
 ['西沙湾烈士庙','#visit=heritage-xishawan'],
 ['青山宫','#visit=heritage-qingshan'],
 ['沙格灵慈宫','#visit=heritage-shage'],
 ['陈埭丁氏宗祠','#visit=heritage-dingci'],
 ['泉郡富美宫','#visit=heritage-fumei'],
 ['报恩禅寺','#visit=heritage-baoen'],
 ['洪濑关帝庙','#visit=heritage-honglai'],
 ['泉州木偶剧院','#visit=heritage-puppet'],['泉州歌舞剧院','#visit=heritage-dance'],
 ['龙山寺','#visit=heritage-longshan'],
 ['六胜塔','#visit=heritage-liusheng'],
 ['草庵','#visit=heritage-caoan-hall'],
 ['法石真武庙','#visit=heritage-zhenwu-main'],
 ['石湖码头','#visit=heritage-shihu-jetty'],
 ['灵山圣墓','#visit=heritage-lingshan-arc'],
 ['泉州海外交通史博物馆','#visit=heritage-seamuseum-body'],
 ['洛伽寺','#visit=heritage-luojia-arch'],
 ['黄金海岸踏浪观音','#visit=heritage-luojia-seaguanyin'],
 ['泉州南少林寺','#visit=heritage-shaolin-gate'],['少林胜迹牌坊','#visit=heritage-shaolin-arch'],
 ['南少林寺观音阁','#visit=heritage-shaolin-lotus'],['南少林寺演武场','#visit=heritage-shaolin-yard'],
 ['九日山西峰祈风石刻','#visit=heritage-jiuri-west'],['九日山东峰祈风石刻','#visit=heritage-jiuri-east'],['九日山石佛岩','#visit=heritage-jiuri-buddha'],['九日山延福寺','#visit=heritage-jiuri-yanfu'],['九日山昭惠庙','#visit=heritage-jiuri-zhaohui'],
 ['泉州市舶司遗址','#visit=heritage-offices-trade'],['水仙宫','#visit=heritage-offices-shui-front'],['南外宗正司遗址陈列馆','#visit=heritage-offices-clan'],
 ['江口码头 · 文兴码头','#visit=heritage-jiangkou-wenxing'],['江口码头 · 美山码头','#visit=heritage-jiangkou-meishan'],['法石宋代古船遗址','#visit=heritage-jiangkou-ship'],['美山天妃宫','#visit=heritage-meishan-gate'],
 ['陈延奎体育场','#visit=heritage-arena-south'],['陈延奎体育场内场','#visit=heritage-arena-field'],
 ['泉州侨乡体育馆','#visit=heritage-arena-gym'],['泉州高甲剧院','#visit=heritage-gaojia-hall'],
 ['泉州非物质文化遗产馆','#visit=heritage-arena-museum'],['吕振万游泳馆','#visit=heritage-arena-pool'],
 ['梨园古典剧院','#visit=heritage-liyuan-house'],['施琅故宅','#visit=heritage-shilang-gate'],
 ['蔡清故居','#visit=heritage-caiqing-gate'],['东观西台吴氏大宗祠','#visit=heritage-dongguan-entry'],
 ['一峰书院（梅石书院）','#visit=heritage-yifeng-hall'],['梅花石','#visit=heritage-yifeng-stone'],
 ['泉州华侨历史博物馆','#visit=heritage-huaqiao-main'],['泉州市图书馆东湖街旧馆','#visit=heritage-donghu-library'],['泉州市图书馆少儿分馆','#visit=heritage-citong-library'],
 ['朵莲寺','#visit=heritage-duolian-gate'],['朵莲寺奉茶亭','#visit=heritage-duolian-tea'],
 ['威远楼','#visit=heritage-gatehouse-weiyuan'],['泉山门','#visit=heritage-gatehouse-quanshan'],['朝天门','#visit=heritage-gatehouse-chaotian'],['泉山土地公宫','#visit=heritage-gatehouse-earth'],
 ['华侨新村','#visit=heritage-aiguo-3'],['惠世楼','#visit=heritage-huishi-main'],
 ['小山丛竹','#visit=heritage-xiaoshan-arch'],
 ['泉州府城隍庙','#visit=heritage-beicheng-fu'],['晋江县城隍庙','#visit=heritage-beicheng-xian'],['白耉庙','#visit=heritage-beicheng-baigoumen'],
 ['金粟古寺','#visit=heritage-beicheng-jinsudoor'],['北山宫','#visit=heritage-beicheng-well'],
 ['泉州海峡体育中心','#visit=heritage-strait-north'],['海峡体育场内场','#visit=heritage-strait-field'],
 ['海峡体育中心综合体育馆','#visit=heritage-strait-gym'],
 ['泉州南站','#visit=heritage-quanzhounan-hall'],
 ['泉州晋江国际机场','#visit=heritage-jjn-main'],
 ['弘一法师舍利塔','#visit=heritage-qingyuan-pagoda'],['振衣亭','#visit=heritage-qingyuan-zhenyi'],['千手岩','#visit=heritage-qingyuan-qianshou'],
 ['弥陀岩','#visit=heritage-qingyuan-mituo'],['碧霄岩','#visit=heritage-qingyuan-bixiao'],['瑞像岩','#visit=heritage-qingyuan-ruixiang'],
 ['南台寺','#visit=heritage-nantai-gate'],
 ['魁星阁','#visit=heritage-nantai-kuixing'],['清源洞','#visit=heritage-nantai-sky'],['清源天湖','#visit=heritage-nantai-lodge'],
 ['泉州南音艺苑','#visit=heritage-nanyin-house'],
 ['泉州东站','#visit=heritage-quanzhoudong-hall'],
 ['泉港站','#visit=heritage-quangang-hall'],
 ['晋江第二体育中心','#visit=heritage-jjsport-arena'],['晋江二体游泳馆','#visit=heritage-jjsport-swim'],['晋江二体训练馆','#visit=heritage-jjsport-hall1'],
 ['晋江二体露天小剧场','#visit=heritage-jjsport-theatre'],['晋江二体篮球公园','#visit=heritage-jjsport-basket'],['晋江二体运动员生活区','#visit=heritage-jjsport-pool'],
 ['祖昌体育馆','#visit=heritage-qingyang-zuchang'],['晋江宝龙体育场','#visit=heritage-qingyang-pitch'],
 ['临漳门','#visit=heritage-linzhang-rampart'],
 ['浮桥石笋','#visit=heritage-shisun'],['泉郡接官亭','#visit=heritage-jieguan-middle'],
 ['接官亭大雄宝殿','#visit=heritage-jieguan-daxiong'],
 ['龟山石桥','#visit=heritage-jieguan-bridge'],
 ['黄甲元帅殿','#visit=heritage-jieguan-hjgate'],
 ['接官亭西山门','#visit=heritage-jieguan-westgate'],
 ['西岳龙山寺','#visit=heritage-xiyue-main'],
 ['铁炉庙','#visit=heritage-xiangfeng-tielu'],
 ['奉圣宫','#visit=heritage-xiangfeng-fengsheng'],['妙因宫','#visit=heritage-xiangfeng-miaoyin'],
 ['开元寺紫云屏','#visit=heritage-ziyun-screen'],
 ['开元寺拜圣亭','#visit=heritage-ziyun-bai'],['开元寺宝箧印经塔','#visit=heritage-ziyun-box-e'],
 ['大雄宝殿后檐石柱','#visit=heritage-ziyun-relief-e'],
 ['开元寺麒麟壁','#visit=heritage-qilin-wall'],
 ['开元寺檀樾祠','#visit=heritage-tanyue-gate'],
 ['石狮堂','#visit=heritage-shishi-hall-fengli'],
 ['基督教蚶江堂','#visit=heritage-shishi-hall-hanjiang'],
 ['凤里庵','#visit=heritage-bagua-fengli'],
 ['石狮城隍庙','#visit=heritage-bagua-city'],
 ['八卦街钟楼','#visit=heritage-bagua-clock'],
 ['镇中路北厝','#visit=heritage-zhenzhong-north'],['镇中路中厝','#visit=heritage-zhenzhong-middle'],['镇中路南厝','#visit=heritage-zhenzhong-south-entry'],
 ['石狮市步行街','#visit=heritage-xinhu-arch'],['步行街广场钟楼','#visit=heritage-xinhu-dial'],
 ['石狮世茂摩天城','#visit=heritage-motian-mall'],['石狮之眼摩天轮','#visit=heritage-motian-wheel'],
 ['世茂北天幕','#visit=heritage-motian-screen-n'],['世茂南天幕','#visit=heritage-motian-screen-s'],
 ['石狮服装城展览艺术中心','#visit=heritage-garment-atrium'],['服装城星光休闲广场','#visit=heritage-garment-plaza'],
 ['石狮服装城二号馆','#visit=heritage-garment-two'],
 ['服装城北区','#visit=heritage-garment-nd'],['服装城南区','#visit=heritage-garment-sc'],
 ['石狮国际轻纺城','#visit=heritage-textile-c'],['轻纺城一号楼','#visit=heritage-textile-office1'],
 ['永宁城隍庙','#visit=heritage-yongning-gate'],['永宁城隍庙戏台','#visit=heritage-yongning-stage'],
 ['杨家大楼六也亭','#visit=heritage-liuye-front'],['六也亭内天井','#visit=heritage-liuye-yard'],['杨家祖厝','#visit=heritage-liuye-house-a-gate'],
 ['虎岫禅寺','#visit=heritage-huxiu-gate'],['虎岫寺半月池','#visit=heritage-huxiu-moon'],['虎岫寺真武大殿','#visit=heritage-huxiu-hall'],['虎岫寺聚星阁','#visit=heritage-huxiu-upper'],['虎岫寺虎洞','#visit=heritage-huxiu-cliff'],
 ['朝天寺仙祖殿','#visit=heritage-chaotian-xianzu'],
 ['弘一法师纪念馆','#visit=heritage-hongyi'],['花巷天主教堂','#visit=heritage-huaxiang'],['真济宫','#visit=heritage-zhenji'],
 ['古船陈列馆','#visit=heritage-shiphall'],['泉西堂','#visit=heritage-quanxi'],['花巷傅宅','#visit=heritage-fuzhai'],
 ['锡兰世家','#visit=heritage-xilan'],['天后宫','#visit=lc-linjiang-tianhou'],['德济门遗址','#visit=lc-linjiang-deji'],
 ['清净寺','#visit=heritage-qingjing-gate'],['府文庙','#visit=heritage-dacheng'],
 ['通淮关岳庙','#visit=heritage-guanyue-wucheng'],['承天寺','#visit=heritage-chengtian-main'],
 ['蟳埔','#visit=fz-donghai'],['五店市','#visit=jn-wudian'],['安平桥东段','#visit=js-anhai-anping-bridge'],
 ['泉州大剧院','#visit=heritage-donghai-theatre'],['科技与规划馆','#visit=heritage-donghai-science'],['图书馆东海馆','#visit=heritage-donghai-library'],
 ['东海工人文化宫','#visit=heritage-donghai-workers'],['红色小剧场','#visit=heritage-donghai-spiral'],
 ['瑞光塔','#visit=heritage-ruiguang'],['水心禅寺','#visit=heritage-shuixin'],['石井书院','#visit=heritage-shijing'],
 ['梧林朝东楼','#visit=heritage-wulin-east'],['修养楼','#visit=heritage-wulin-xiuyang'],['梧林戏台','#visit=heritage-wulin-stage'],
 ['崇武古城东门','#visit=heritage-chongwu-east'],['崇武古城南门','#visit=heritage-chongwu-south'],
 ['崇武古城西门','#visit=heritage-chongwu-west'],['崇武古城北门','#visit=heritage-chongwu-north']
]
if(list.some(p=>p.id==='laojun'))links.push(['老君岩','#visit=fz-qingyuan'])
const rows=[]
const masters=new Set()
let mastersBytes=0
let total=0,heavy=0,parts=0
for(const [i,p] of list.entries()){
 // A clone contains the packed GLBs. The Blender workspace is optional.
 let title=p.label
 try{
  const master=await header(resolve(work,'export',p.id+'.glb'))
  const local=resolve(work,master.name+'.blend')
  if(!masters.has(local))mastersBytes+=(await stat(local)).size
  masters.add(local)
  title='['+p.label+']('+rel(local)+')'
 }catch(e){
  if(e.code!=='ENOENT')throw e
 }
 const details=[]
 for(const suffix of ['','-mid','-far']){
  const path=resolve('public/landmarks',p.id+suffix+'.glb')
  const slot=await header(path)
  details.push('['+slot.tris.toLocaleString('en-US')+']('+rel(path)+')')
  total+=slot.bytes
  if(!suffix){heavy+=slot.tris;parts+=slot.count}
 }
 rows.push('| '+(i+1)+' | '+title+' | '+details.join(' | ')+' | '+p.x.toFixed(2)+' | '+p.z.toFixed(2)+' |')
}
await mkdir(directory,{recursive:true})
const mb=n=>(n/1048576).toFixed(1)
const size=(await stat(resolve(directory,file))).size
const lightDir=resolve(directory,'按需加载')
const compactSize=await stat(resolve(lightDir,file)).then(s=>s.size,e=>{if(e.code==='ENOENT')return 0;throw e})
const doc=[
 '# 网上泉州 · 地标精修版','',
 '[地标导览](./地标导览.html)　·　[进入游戏](./'+file+')　·　[制作方法与资料]('+rel(resolve('tools/heritage/README.md'))+')','',
 '离线文件 '+mb(size)+' MiB，内嵌本批 '+list.length+' 份独立模型的 '+list.length*3+' 个分级文件。可直接复制整个 HTML 文件，母版和清单可留在制作电脑。','',
 ...(compactSize?['[按需加载版导览](./按需加载/地标导览.html)　·　[直接进入按需加载版](./按需加载/'+file+')。入口约 '+mb(compactSize)+' MiB，模型在靠近时从本地读取。复制时请带上整个“按需加载”文件夹。','']:[]),
 '## 直接前往','',links.map(([label,hash])=>'['+label+']('+launch(hash)+')').join('　·　'),'',
 '## 范围与精度','',
 '- 计数单位为可单独替换的模型。包含 '+list.filter(p=>p.id.startsWith('front-')).length+' 处骑楼上层立面，以及殿堂、桥段、院内陈设、经幢等。钟楼和原有商铺首层继续使用原游戏内容。',
 '- 底图决定建筑朝向、可用空间和步行路线。天后宫、通淮关岳庙和承天寺的比例、院距与通道为游戏适配。德济门为遗址表达，安平桥只制作东段 68 米。',
 '- 府城隍庙表现模范巷后殿与两厢，小城隍按历史庙貌和游戏房块重构。白耉庙、敬字亭内的雕像和故事浮雕为艺术演绎。',
 '- 小山丛竹按园路与坡地安排诚正堂、不二祠、晚晴室、过化亭、石坊与竹径。院距、雕塑和书斋陈设为游戏创作，匾额以通用字形排刻。',
 '- 华侨新村三栋洋楼为街区风貌示意。惠世楼依二院原有主楼占地建模。威远楼前两尊风狮爷分别制作，保留原路面与通道。',
 '- 威远楼、泉山门、朝天门沿用旧城骑行路线的原门洞与碰撞，泉山土地公宫为临街面。朵莲寺原地块整体封闭，院内仅作景观，奉茶亭单设在围墙外。',
 '- 一峰书院讲堂按北部轮廓建造，梅花石另按石址塑形，碑不摹录原文。华侨历史博物馆表现东湖街主楼，图书馆旧馆保留玻璃中厅。少儿分馆的书页、海鸟邮票图案为游戏设计。',
 '- 蔡清故居两进替换五间街屋外观，沿用旧碰撞边界。吴氏大宗祠保留前三进、后宅和三天井，面宽按两侧巷道调整，题匾与题联为游戏字体，石碑纹理仅作示意。',
 '- 梨园古典剧院可沿中间过道看三面台，场地避开原街屋，按资料制作 407 个池座和 127 个楼座，未配置演出、入座或登楼操作。施琅故宅的三进、门楼、东护厝和院墙分开加载，层高、院距与细部为推定。',
 '- 非遗馆依馆外照片资料处理高低错落的幕墙和坡顶。吕振万游泳馆包括 50 × 25 米标准池和两座 25 × 12.5 米训练池，分布位置与顶棚跨度为游戏推定，水面为静态场景。管理服务中心沿用四层底图。',
 '- 侨乡体育馆按体育中心南侧空地定位，立面与折板屋顶为游戏设计。高甲剧院结合底图凹形平面和文史记载，东侧为车道退让，附楼用途未考，折扇和丑角面饰为原创。',
 '- 体育场四角各有灯塔和阶梯，70 米火炬塔的方位暂定西北角。综合体育馆和训练馆共用原建筑用地，按外观制作。',
 '- 城东海峡体育场的内场与四片看台分开加载，按环道范围重建。各区通道、钢架和排座经过调整，席位不作精确统计，主屏为静态装饰。',
 '- 陈延奎体育场包含内场、东西挑棚及南北弧形看台，设置南北通道。座位数、计分牌、棚顶与外墙按游戏尺度布置。设施为场景模型，未接入比赛玩法。',
 '- 江口码头按游戏水岸高度适配。文兴码头沿原图伸入江中，美山码头中心为避开丰海路向江面移约 19 米。法石宋代古船已回填，现场展示为缩小的四舱示意。美山天妃宫沿用大殿地块，附属建筑位置为推定。为避开原街道，戏台移至宫前一侧。',
 '- 市舶司遗址以碑、砖铺地和探方示意展示，保护棚和遗迹位置按游戏设计。水仙宫含前后殿与东大厅。南外宗正司遗址陈列馆沿用古榕巷街屋轮廓，夯土和朱廊色彩来自公开的展厅描述，未还原整座考古公园。',
 '- 九日山保留原登山步道，延福寺殿身中心比底图寺址标记向北约 11 米。昭惠庙、石佛岩和十方石刻依地形调整。岩面仅选用题记片段，刻字、磨蚀纹理和各方位置均为艺术表现。',
 '- 泉州南少林寺保留原山地和道路，寺内台地和殿宇顺序参考建筑名录。观音阁高约 22 米，阁中木雕连座高约 12 米。门向、台阶、护栏、壁龛、拳姿浮雕、训练器具和单体位置为游戏设计。',
 '- 洛伽寺沿原图进岛路线铺设金桥，保留下方地形。殿宇位置、海堤标高、塔林的九座塔和院内陈设为游戏设计。',
 '- 草庵以游戏山坡方向为准，摩尼光佛为石刻的艺术表现。法石真武庙沿用正殿位置，山门、拜亭、吞海碑和井的位置为推估。草庵石阶与真武庙石阶设置了连续的步行坡面。',
 '- 六胜塔、龙山寺和陈埭丁氏宗祠以外观为主。龙山寺仅含原殿宇地块内的中轴，丁氏宗祠与富美宫沿用原图的整块碰撞边界。两座泉山路剧院的屋顶和装饰经过简化，木偶剧院的浮雕为原创图案。',
 '- 石狮万寿塔含塔前石亭。崇武天后宫只表现山门，西沙湾烈士庙制作正殿和山门。青山宫只做中轴，沙格灵慈宫院内尺度按地块调整。',
 '- 安海报恩禅寺、洪濑关帝庙、北帝庙及祖阁苏民居沿用街区原地块，门向、开间、屋顶和内埕格局属推估。',
 '- 藏经阁与法堂按甘露戒坛后侧无名建筑的轮廓推定位置。泉州影剧院和泉南堂遵循底图外轮廓，立面细节参考公开资料进行概括。',
 '- 弘一法师纪念馆院落、古船馆门廊、花巷天主教堂彩窗、真济宫檐饰及梧林戏台朝向等按原地块设计，未实测。锡兰世家侧重临街门头，花巷傅宅侧重南洋楼。',
 '- 东海公共文化中心采用原图地块与步道位置。场馆高度、穿孔分布、玻璃体和小剧场的螺旋曲面经游戏化处理。保留底图地面，不包含地下和下沉空间。',
 '- 源和 1916 沿用原园区的厂房、烟囱和旧筒仓布局。磁灶窑按原有坡地表现四条窑址。东石老街按原项目的镇中心示意点放置祠堂，不代表特定宗祠的测绘原址。',
 '- 东侧藏经阁、僧寮、功德堂和西侧客堂按文字记录补入。客堂与藏经阁底层设家具，古榕造型、建筑开间及层高为美术推估。',
 '- 接官亭北山门外直桥及池岸随游戏高程布置。五轮石塔、重檐石亭和黄甲元帅殿依文字资料建模，各自坐标未作实地测绘。',
 '- 浮桥石笋按五节柱身与两道底座建模，不同资料对高度和段数有出入。泉郡接官亭以十字五亭为核心，庭院建筑布局、神像和纹饰为游戏复原。',
 '- 临漳门保留穿越券洞的原步道。两侧城台可各自登临，城楼上层和门洞正上方未设横穿通道。门前护城河展示段与杉木吊桥的范围和构造为示意。',
 '- 祖昌体育馆和宝龙体育场分别按圆形馆体轮廓及足球场轴线建模。北附楼用途未确认，主看台雨棚、灯塔和电子屏按场地近似布置。场地和门口高差按游戏地形处理。',
 '- 晋江二体南侧小剧场以抬高坐阶表现下沉关系，篮球公园七片场地合并登记，运动员生活区东西楼分开登记。露天泳池、看台与篮球场为静态场景，位置按现有地形推定。',
 '- 晋江第二体育中心两座卵石形场馆借用原有地块与碰撞范围，训练馆三部分和步行平台分别建模。仅主馆按公开轴长和高度定形，训练馆位置、檐口、平台标高按游戏推估，场馆仅展示外观。',
 '- 泉港站采用前黄镇一带的站房轮廓，两条正线沿底图铺设。到发线、桥墩、站台和门厅位置为近似布置，前场沿用游戏道路，无列车通行与地下通道。',
 '- 泉州东站采用东园镇新站位置，呈现两台五线与跨线天桥。游戏在站房和轨道范围内修整山坡，底图及原始高程数据保留。站场仅供看景。',
 '- 泉州南音艺苑按地块建模，保留 10 米宽、11 米深的中心舞台及两层共 236 席。游戏将座位分为池座 160 席、楼座 76 席。中间过道和两侧观演梯有单独地面，排练办公厢房封闭。',
 '- 清源山接入原徒步场景，沿用山地踏道和地形基准。山腰石室、亭子、造像和碑记按游戏原有位置分开建模。碑刻字面为游戏字体，未经实测。',
 '- 西岳龙山寺按旧寺双殿回廊的记述重构，现寺在 2002 年重建。殿内陈设、井栏及间距为推定，沿地块转角避开旧民房。',
 '- 开元寺新增紫云屏，墙身和三块题石按资料尺寸设计。象峰巷铁炉庙保留原街屋边界，从巷口看殿内。奉圣宫、妙因宫可进殿，朝向配合巷口调整，乐器、药柜等为示意陈设。',
 '- 开元寺花岗岩拜庭分区合计 2800 平方米，避开现有花坛和灯列。两座宝箧印经塔高 5.48 米。其余石塔和经幢按资料中的形制与总数重构，分布、细分数量、造像和刻纹为示意。',
 '- 开元寺大雄宝殿新增前方石台、四根外檐龙柱、后檐两根十六棱立柱与二十四面圆盘浮雕。新补东西廊为保留花坛和横向通道分为六段，古榕按两侧各四株布置。',
 '- 麒麟壁靠西塔东北的小路，彩釉主题和砖雕取材于公开记述。檀樾祠按四进重构，藏经阁东侧具体落点和进深推定，木雕与陈设为游戏表现。',
 '- 石狮堂、蚶江堂依底图轮廓设计，门廊、塔楼和礼拜厅是游戏近似形象。蚶江堂一百八十席及课室取材于早期地方文史资料。',
 '- 石狮凤里庵和城隍庙分别参考约460和560平方米的占地。庵前广场、石狮、庙内廊道和对街戏台依游戏地块与坡度调整，台口、题字、神龛及细部为艺术表现。',
 '- 八卦街钟楼按旧塔方形白楼记载重构，落点由老街路口推定并作避让。镇中路三座大厝和停车楼上盖因地制宜，茶席、印版和南音展示为游戏设计，车库只表现外墙与出入口。',
 '- 九二路步行街南入口、2005年落成的广场钟楼、水池和绿廊按街道走向放置，造型和尺寸为近似设计。八卦街和步行街两座钟楼的指针使用游戏时钟。',
 '- 世茂摩天城按屋顶摩天轮总高110米和设备图册估算22米商业裙楼。42舱、18分钟一圈为游戏参数，可沿侧梯登屋顶观赏，不提供乘坐。外立面和观景动线为游戏设计。',
 '- 世茂天幕步行街分两段共532米，上层布置406个气枕。两侧16栋商街建筑按游戏路网重排，店名、门面和屏幕光影均为创作。',
 '- 服装城圆台玻璃大厅参考46米高度，三楼设静态T台和864席。游戏复原主要体块、广场与观展路线，展馆位置按街区道路推定，未复原一二楼全部展位。',
 '- 服装城二号馆设布料展示通道，南北各四栋交易楼设一层通廊。北D和南C外墙按蓝、橙改造方案设计，连廊和屋顶车位用于外观展示。',
 '- 石狮国际轻纺城按一期三座交易楼、三座写字楼表达。C 区南广场布置蓝色折锥入口。交易通廊、布样与商务门厅是为漫游设计的场景，一号楼双塔为 22 层，二、三号楼按工程资料取 24、21 层，立面、尺寸及各座精确位置有推定。',
 '- 永宁城隍庙据约 2,800 平方米院址、三进五开间资料布置。地面依游戏山坡设阶，门楼和后殿轴距、神龛配像排位、碑序与受损古炮的陈列位置属推定。戏台展示拼合状态，碑面只刻题名并以浅痕表现正文。',
 '- 后杆柄村杨家大楼含六也亭四面楼体、八角楼、双旋梯、屋顶圆亭、东副楼、护厝钟楼、走马楼、新旧回向房和四座传统民居。钟楼按铜钟捐出后处理。各院位置、步道和水池形状按村路推定，厅堂陈设、题名石和部分门额为场景设计。西园、北院、西北大厝按方位命名。',
 '- 虎岫禅寺按塔石村寺址和山坡布置，真武殿取高 10.67 米，飞来双塔参照民间故事的六尺取约两米。上下堂、碑林、池岸、殿内陈设、洞道和阶数为示意，题刻未临摹原笔迹。',
 '- 朝天寺本次仅制作仙祖殿、十八仙祖和接入既有山路的石埕甬道。按山脊地势设三级台地，殿宇尺度、七开间重檐、仙公衣冠和龛位属艺术推定。',
 '- 晋江机场按现有路网给地面接驳车道留出空间。主航站楼、国际厅、南扩楼、连接楼分开制作，塔台按资料所载高度示意。十五条廊桥分别计为模型单元，编号仅作制作索引。仅表现建筑外观。',
 '- 泉州南站为站房、七线站场与三处站台雨棚。高差按地形调整，桥墩为游戏化处理，轨道仅展示站内一段。',
 '- 泉州站、晋江站及雨棚以原场景铁路和站前广场为准，比例、朝向经游戏化处理。站名用于识别建筑，未复原列车运行或室内候车空间。',
 '- 近景按建筑部件分开建模，游戏版使用 Meshopt 压缩。所有分级文件合计 '+mb(total)+' MiB，近景共 '+heavy.toLocaleString('en-US')+' 个三角面，按距离分批加载。未实机试玩或测帧。','',
 '## 模型清单','',
 ...(masters.size?['本地可用 '+masters.size+' 份可编辑的 Blender 母版，合计 '+mb(mastersBytes)+' MiB。','']:[]),
 (masters.size?'有链接的名称可打开本地 Blender 母版。':'')+'三角面数链接指向实际导出的 GLB。X、Z 为游戏世界坐标，单位为米。','',
 '| 序号 | 建筑或部件 | 近景 | 中景 | 远景 | X | Z |',
 '| ---: | --- | ---: | ---: | ---: | ---: | ---: |',...rows,'',
 '## 崇武门区与预留位置','',
 '墙线采用 [OSM 837879529](https://www.openstreetmap.org/way/837879529) 在游戏坐标系中的投影，总长约 '+plan.total.toFixed(1)+' 米。分段城墙合计 '+plan.covered.toFixed(1)+' 米，四座城门及附属墙体另计。下表列出模型避开的 '+gaps.length+' 个区间，坐标为区间中点，相邻区间可能连为一个开口。这些数据仅用于游戏，不能当作现场测绘结果。','',
 '© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · ODbL 1.0','',
 '| 序号 | X | Z | 预留长度（米） | 原因及原图编号 |','| ---: | ---: | ---: | ---: | --- |',...gaps,''
].join('\n')
await writeFile(resolve(directory,'制作清单.md'),doc)
console.log('模型',list.length,'GLB',list.length*3,'MiB',mb(total),'近景三角面',heavy,'近景图元组',parts)

const districts=[
 ['钟楼与开元寺',[
  ['钟楼与西街','百货大楼 · 旧城骑楼'],['小西埕','西街巷内的题字墙'],['开元寺','山门 · 大雄宝殿 · 甘露戒坛'],
  ['藏经阁','戒坛后方 · 位置推定'],['泉州影剧院','西街口 · 旧城剧场'],['泉南堂','中山中路 · 礼拜厅与钟楼'],
  ['东塔','开元寺镇国塔'],['西塔','开元寺仁寿塔'],['弘一法师纪念馆','准提禅林院落'],
  ['古船陈列馆','泉州湾古船馆'],['泉西堂','礼拜厅 · 尖顶钟楼'],['源和1916','老厂房 · 车间 · 砖烟囱']
 ]],
 ['古城街巷',[
  ['开元寺檀樾祠','藏经阁东侧 · 黄氏祖祠'],
  ['开元寺麒麟壁','西塔东北侧 · 戒贪壁'],
  ['大雄宝殿后檐石柱','开元寺 · 十六棱石柱'],
  ['开元寺拜圣亭','西街 · 天王殿内'],['开元寺宝箧印经塔','拜庭 · 东西两座'],
  ['开元寺紫云屏','西街 · 山门对面'],
  ['奉圣宫','升文社区 · 奉圣巷口'],['妙因宫','曾井巷 · 妙因慈济宫'],
  ['铁炉庙','象峰巷 · 铁炉寺'],
  ['西岳龙山寺','升平社区 · 泉郡西岳宫'],
  ['接官亭西山门','黄甲街 · 西侧入口和客堂'],
  ['黄甲元帅殿','黄甲街 · 门厅、两廊和帅殿'],
  ['龟山石桥','黄甲街 · 接官亭山门外的直桥'],
  ['接官亭大雄宝殿','黄甲街 · 盘龙石柱和五间敞殿'],
  ['浮桥石笋','石笋公园 · 花岗岩柱与斜纹石座'],['泉郡接官亭','石笋公园 · 十字布局的观音亭'],
  ['临漳门','新门街西端 · 券洞、歇山门楼和新门吊桥'],
  ['泉州南音艺苑','新门街 · 飞檐舞台与双层观众席'],
  ['金粟古寺','北山巷 · 东南门、三殿和柱联'],['北山宫','北山巷 · 单开间正殿和井上拜亭'],
  ['泉州府城隍庙','模范巷 · 后殿与两厢'],['晋江县城隍庙','小城隍巷 · 六中旧庙大殿与山门'],['白耉庙','模范巷 · 正殿、天井与敬字亭'],
  ['小山丛竹','模范巷 · 穿石坊游书院与晚晴室'],
  ['华侨新村','爱国路 · 题名墙和三栋红砖洋楼'],['惠世楼','中山北路 · 红砖塔楼与三角山花'],
  ['威远楼','中山北路 · 七开间楼阁与花岗岩石拱'],['泉山门','中山公园北侧 · 青砖城台与灰瓦门楼'],['朝天门','北门街环岛 · 两层木构与五开间歇山顶'],['泉山土地公宫','爱国路口 · 临街红墙与石柱'],
  ['一峰书院（梅石书院）','学府街 · 朱色讲堂、书案与梅花挂屏'],['梅花石','学府街 · 五瓣裂石与双碑'],
  ['蔡清故居','孝感巷 · 燕尾脊与文庄蔡公故宅旧匾'],['东观西台吴氏大宗祠','吴厝埕 · 四进、三天井与吴鲁题联'],
  ['梨园古典剧院','新门街 · 穿过门廊看三面舞台'],['施琅故宅','通源巷 · 东南门、三进五开间与天井'],
  ['泉州市舶司遗址','两方石碑与遗迹展示'],['水仙宫','水门巷 · 石埕与前后殿'],['南外宗正司遗址陈列馆','古榕巷 · 旧梨园剧场改建的展馆'],
  ['泉郡富美宫','临江街道 · 富美古渡'],
  ['北帝庙','开元街道 · 形制推估'],['祖阁苏民居','海滨街道 · 闽南民居'],
  ['花巷天主教堂','许厝埕 · 粉红教堂'],['花巷傅宅','南洋楼 · 半圆柱廊'],['真济宫','花巷 · 仙姑亭'],
  ['清净寺','涂门街 · 望月台与礼拜堂'],['锡兰世家','锡兰侨民旧居门楼'],['通淮关岳庙','关帝庙 · 三殿并列'],
  ['府文庙','泮宫 · 大成殿'],['承天寺','南俊路 · 五殿一幢'],['天后宫','山门 · 正殿 · 寝殿'],['德济门遗址','古城南门遗址']
 ]],
 ['山水与博物馆',[
  ['魁星阁','清源山 · 南台寺侧前方'],['清源洞','清源山 · 第一洞天与裴仙洞府'],['清源天湖','清源山 · 弧坝与对岸水榭'],
  ['南台寺','清源山 · 山门、四方桥与大雄宝殿'],
  ['弥陀岩','清源山 · 歇山石室与双石塔'],['碧霄岩','清源山 · 上层石廊与三世佛'],['瑞像岩','清源山 · 四角攒尖顶与望洲亭'],
  ['弘一法师舍利塔','清源山 · 石塔与法师坐像'],['振衣亭','清源山 · 六角亭与第一山碑'],['千手岩','清源山 · 红砖门面与花窗'],
  ['海峡体育中心综合体育馆','安吉路 · 椭球主馆和训练馆'],
  ['泉州海峡体育中心','城东 · 主体育场北看台和入场坡道'],['海峡体育场内场','从南侧球门望向北看台和旗台'],
  ['泉州华侨历史博物馆','东湖街 · 大拱门与红色台阶'],['泉州市图书馆东湖街旧馆','东湖街 · 前楼阅览区、玻璃厅和后书库'],['泉州市图书馆少儿分馆','刺桐路 · 书页与邮票主题立面'],
  ['泉州非物质文化遗产馆','体育中心东北 · 红瓦玻璃展厅与馆名墙'],['吕振万游泳馆','标准池 · 出发台与钢网架顶棚'],
  ['泉州侨乡体育馆','东湖街 · 折面屋盖与入口雨篷'],['泉州高甲剧院','东湖街 · 剧场与高甲戏面饰'],
  ['陈延奎体育场','东湖街 · 南门与双挑棚看台'],['陈延奎体育场内场','从南端球门看北看台'],
  ['南少林寺观音阁','三重檐八角阁与荷瓶观音'],['南少林寺演武场','东侧演武坪、木人桩和兵器架'],
  ['泉州南少林寺','东岳山 · 从山门登石阶'],['少林胜迹牌坊','石狮与三间石牌坊'],
  ['泉州海外交通史博物馆','东湖馆 · 船身与帆桅'],
  ['灵山圣墓','半月形墓廊与石亭'],
  ['泉州木偶剧院','泉山路 · 帆形红砖墙'],['泉州歌舞剧院','泉山路 · 斜屋面与中庭'],
  ['泉州站','站房与曲线屋檐'],['老君岩','清源山 · 石造像'],['东湖二公亭','东湖公园岸边步道'],['西湖刺桐阁','西湖公园 · 楼阁'],
  ['泉州博物馆','石牌楼与主展厅'],['中国闽台缘博物馆','主楼及前广场'],['洛阳桥','石梁 · 石塔 · 碑亭与昭惠庙']
 ]],
 ['东海与蟳埔',[
  ['江口码头 · 文兴码头','法石港 · 缓坡条石踏步'],['江口码头 · 美山码头','法石港 · 高墩台与两侧坡道'],['法石宋代古船遗址','回填遗址与福船隔舱示意'],['美山天妃宫','临江山门、朱漆大殿和两廊'],
  ['法石真武庙','武当山门 · 吞海碑 · 八角拜亭'],
  ['泉州大剧院','公共文化中心 · 层叠横带'],['科技与规划馆','府西路 · 方孔幕墙'],['图书馆东海馆','大兴街 · 散点外墙'],
  ['东海工人文化宫','滨海街 · 斜向孔阵'],['红色小剧场','市民广场 · 螺旋外墙'],['蟳埔','顺济宫 · 蚵壳厝']
 ]],
 ['南安与泉港',[
  ['泉港站','泉港高铁片区 · 红砖翼墙与波浪屋盖'],
  ['九日山西峰祈风石刻','八方题刻与岩壁石径'],['九日山东峰祈风石刻','两方题刻与观景台'],['九日山石佛岩','西峰 · 石刻坐佛和硬山石亭'],['九日山延福寺','南麓 · 五开间重檐大雄宝殿'],['九日山昭惠庙','通远王祠与石构雨廊'],
  ['沙格灵慈宫','泉港南埔 · 重檐拜亭'],
  ['洪濑关帝庙','南安 · 洪濑镇'],
 ]],
 ['晋江与安海',[
  ['祖昌体育馆','青阳街道 · 圆形蓝玻璃体育馆'],['晋江宝龙体育场','青阳街道 · 天然草场和八道跑道'],
  ['晋江二体露天小剧场','陈埭镇 · 主馆南侧的扇形剧场'],['晋江二体篮球公园','陈埭镇 · 七片室外篮球场'],['晋江二体运动员生活区','陈埭镇 · 东西楼和二层露天泳池'],
  ['晋江第二体育中心','陈埭镇 · 主馆、游泳馆与空中平台'],['晋江二体游泳馆','陈埭镇 · 北侧游泳馆'],['晋江二体训练馆','陈埭镇 · 综合馆、健身馆与展厅'],
  ['泉州晋江国际机场','青阳街道 · 航站楼、候车厅与塔台'],
  ['泉州南站','永和镇 · 燕尾脊站房与三站台'],
  ['朵莲寺','晋江南岸 · 山门与重檐大殿'],['朵莲寺奉茶亭','树下小亭 · 茶桶、杯盏与题联'],
  ['草庵','华表山 · 石室与摩尼光佛'],
  ['龙山寺','安海 · 金刚殿与圆通宝殿'],
  ['报恩禅寺','安海 · 殿身与前廊'],
  ['陈埭丁氏宗祠','岸兜村 · 回字形布局'],
  ['晋江站','内坑站房与双线雨棚'],['五店市','晋江 · 闽南红砖厝'],['梧林朝东楼','主楼 · 西南翼敞亭'],['修养楼','梧林 · 枪楼'],['梧林戏台','木构台架与燕尾脊'],
  ['安平桥东段','现有石桥展示段'],['瑞光塔','安平桥 · 白塔'],['水心禅寺','安海 · 临塔殿宇'],['石井书院','安海 · 仪门、两庑与大成殿'],
  ['磁灶窑','金交椅山 · 坡地龙窑'],['东石老街','街巷示意 · 巷尾祠堂']
 ]],
 ['石狮与泉州湾',[
  ['朝天寺仙祖殿','十八仙祖与七开间重檐'],
  ['虎岫禅寺','三门牌楼与山门路亭'],['虎岫寺半月池','池岸、飞来双塔与石磴'],['虎岫寺真武大殿','盘龙石柱、玄帝龛与三十六神将'],['虎岫寺聚星阁','上堂、如来坐像与十八罗汉'],['虎岫寺虎洞','西北石崖、洞口题刻与石泉'],
  ['杨家大楼六也亭','鹰狮圆亭 / 八角楼'],['六也亭内天井','花瓶柱旋梯 / 后厅花砖'],['杨家祖厝','五开间 / 双护龙'],
  ['永宁城隍庙','雷厉风行 / 三进五开间'],['永宁城隍庙戏台','内埕 / 藻井与拼装木台'],
  ['石狮国际轻纺城','蓝色折锥 / 南门广场'],['轻纺城一号楼','跨境电商总部 / 东西塔'],
  ['服装城北区','北 D · 男装交易区'],['服装城南区','南 C · 南区交易楼'],
  ['石狮服装城二号馆','面料展廊 · 双向入口'],
  ['石狮服装城展览艺术中心','圆台大厅 · 三楼秀场'],['服装城星光休闲广场','水庭 · 中轴步道'],
  ['世茂北天幕','气枕天幕 · 北段商街'],['世茂南天幕','街角与廊下 · 南段商街'],
  ['石狮世茂摩天城','灵秀镇 · 商场正面'],['石狮之眼摩天轮','商场屋顶 · 观景台'],
  ['石狮市步行街','九二路 · 南口拱门'],['步行街广场钟楼','2005 年 · 新湖社区'],
  ['镇中路北厝','五开间 · 游戏茶厅'],['镇中路中厝','三开间 · 游戏手作厅'],['镇中路南厝','天井 · 游戏南音厅'],
  ['八卦街钟楼','白色方塔 · 四面钟'],
  ['石狮城隍庙','八卦街 · 城隍街'],
  ['凤里庵','八卦街 · 凤里庵入口广场'],
  ['基督教蚶江堂','蚶江镇 · 礼拜厅与前庭'],
  ['石狮堂','凤里街道 · 镇中路西侧'],
  ['泉州东站','台商投资区 · 福厦高铁新站'],
  ['黄金海岸踏浪观音','净瓶、莲台与翻浪石座'],
  ['洛伽寺','宫屿岛 · 金桥、钟鼓楼与圆通宝殿'],
  ['石湖码头','林銮渡 · 通济桥与天然礁盘'],
  ['六胜塔','石湖 · 金钗山石塔'],
  ['青山宫','惠安山霞 · 山门至后殿'],
  ['万寿塔','石狮宝盖山 · 姑嫂塔'],
 ]],
 ['崇武古城',[
  ['西沙湾烈士庙','崇武 · 山门和正殿'],
  ['崇武天后宫','西门外 · 五间山门'],
  ['崇武古城东门','惠安 · 东侧月城'],['崇武古城南门','南门与照壁'],['崇武古城西门','西门和沿线石墙'],['崇武古城北门','北门月城与城垣']
 ]]
]
const targets=new Map(links)
const esc=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const blocks=districts.map(([place,items],i)=>{
 const destinations=items.map(([label,note])=>{
  const path=targets.get(label)
  if(!path)return ''
  return '<a href="'+esc(launch(path))+'"><span><b>'+esc(label)+'</b><small>'+esc(note)+'</small></span><i aria-hidden="true">↗</i></a>'
 }).join('')
 return '<section data-place="'+place+'"><div class="head"><h2><small>'+String(i+1).padStart(2,'0')+'</small>'+place+'</h2><span></span></div><div class="links">'+destinations+'</div></section>'
}).join('\n')
const tabs=['全部',...districts.map(d=>d[0])].map(d=>'<button type="button">'+d+'</button>').join('')
const guide=(await readFile('tools/heritage/guide.html','utf8')).replace('{{N}}',list.length).replace('{{BUTTONS}}',tabs).replace('{{SECTIONS}}',blocks)
const lead='游戏文件约 {{MB}} MiB，首次打开需要一些时间。'
if(compactSize){
 const light=guide.replace(lead,'入口约 '+mb(compactSize)+' MiB，走近地标后读取本地模型。复制时请保留整个文件夹。')
  .replace('地标精修版　 /　离线导览','地标精修版　 /　按需加载').replace('<a href="./制作清单.md">制作清单</a>','本地分包')
 await writeFile(resolve(lightDir,'地标导览.html'),light)
}
const alt=compactSize?'　<a href="./按需加载/地标导览.html">切换到按需加载版 ↗</a>':''
await writeFile(resolve(directory,'地标导览.html'),guide.replace(lead,'单文件版约 '+mb(size)+' MiB。'+alt))
console.log('导览地点',links.length)
