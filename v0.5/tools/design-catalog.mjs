import {readFileSync,existsSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {strict as assert} from 'node:assert'
import {shops,services,sheets} from '../src/shopPlan.ts'
import {parcels} from '../src/rideNorthPlan.ts'
import {hasPosts} from '../src/arcadePlan.ts'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const read=file=>readFileSync(file,'utf8')
const json=file=>JSON.parse(read(file+'.json'))
const west=json('public/west'),area=json('public/region'),{fronts}=west
const all=['fz','lc','jn','js'].map(code=>({code,places:json('expansion/'+code+'/places'),streets:json('expansion/'+code+'/corridors')}))
const count=n=>n.toLocaleString('en-US')
const list=a=>a.join('、')
const ordinary=west.houses.filter(v=>v[5]<100),arcades=fronts.filter(hasPosts)
const sumBays=rows=>rows.reduce((n,v)=>n+v.signs.length,0)
const location=read('src/poiCatalogOld.ts')
const names=Object.fromEntries([...location.matchAll(/\b([NESP]\d\d):'([^']+)'/g)].map(m=>[m[1],m[2]]))
const boards=[...read('src/streetArt.ts').split('const boards=[')[1].split('boards.forEach')[0].matchAll(/\['([^']+)'/g)].map(m=>m[1].replaceAll(' ','').replace('85°CBakeryCafé','85°C Bakery Café').replace('DCOFFEE','D COFFEE').replace('公安POLICE','公安 POLICE').replace('七栩KAIPUU','七栩 KAIPUU'))
const trade=(file,id)=>[...read('src/'+file+'.ts').split(id+':[string,Panel][]=[')[1].split('\n]')[0].matchAll(/\['([^']+)'/g)].map(m=>m[1])
const cast=[...read('src/costumes.ts').matchAll(/name:'([^']+)',role:'([^']+)'/g)].map(m=>m[1]+'（'+m[2]+'）')
const blocks=read('src/west100/houses.ts').split('export const designs:')[1].split('\n}')[0]
const pilots=[...blocks.matchAll(/([NS]\d\d):\[/g)].map(m=>m[1])
const units=[...blocks.matchAll(/\['([a-z]+)',(\d+),/g)]
const stats=[[count(ordinary.length),'普通房屋记录'],[fronts.length,'专用立面段'],[sheets.flat().length,'店面与住宅背景图'],[all.flatMap(v=>v.places).length,'扩展场景']]
const sections=[],rows=[]
const section=(id,title,desc,img,caption)=>sections.push({id,title,desc,img:'tests/'+img,caption})
const add=(type,name,detail,source,extra={})=>{
 const category=sections.at(-1).id
 rows.push({id:category+'-'+(extra.code||name),category,type,name,detail,source,...extra})
}
const common=(...args)=>add('通用',...args),local=(...args)=>add('局部',...args),sample=(...args)=>add('样板',...args)
const propose=(...args)=>add('待补',...args)
const city='src/city.ts',county='src/county.ts',shop='src/shopPlan.ts',west100='src/west100/houses.ts'
const visuals=existsSync('tests/design/after/brick.png')
const note=(name,detail,source,shot)=>{if(visuals)add('本轮',name,detail,source,{shot})}

section('base','基础建筑','先看房子怎样生成。老城的普通街屋、沿线专门设计的楼和扩展街道各有自己的规则。','design/'+(visuals?'after':'before')+'/brick.png','西街 · 普通街屋')
const kinds=['传统街屋','沿街骑楼','普通商住楼','普通住宅','混合层数民居']
const desc=['一至三层，红砖墙、坡瓦顶、翘脊、木色店框和遮阳棚。','两至三层，首层退入 1.35 米，立柱、斜托、通廊和栏杆。','两至四层，底层商铺、招牌，部分两层采用传统坡屋顶。','两至四层，首层用民居门面，墙色、窗格与屋顶有变化。','一至四层，住宅门面、平顶或坡顶，作为街坊内部和沿街背景。']
kinds.forEach((name,i)=>common(name,desc[i]+'老城源数据有 '+count(ordinary.filter(v=>v[5]===i+1).length)+' 条。',city))
note('共用楼上窗与窗台','普通街屋使用木窗、窗台、百叶或竹帘，骑楼复用钟楼拱窗。部分扩展区商住楼的窗型与老城共用。保留铺位、层高和原位置。','src/streetscape/facade.ts','brick')
local('中山北路与北门街','沿路分段的骑楼、南段街屋、北段街屋，另有医院、校门、别墅、城门、邮局和公园围墙。','src/rideOldArt.ts')
local('朝天门以北','沿线 '+parcels.length+' 个地块。诊所、交警队、商超、古地、办公主楼与后楼、酒店、酒楼、水疗酒店、社区、街屋、塔楼、别墅。','src/rideNorthPlan.ts')
common('区域底图建筑',count(area.lots.length)+' 条地块记录。小体量坡屋顶，大体量平屋顶、楼层分隔、屋面机房。部分地块按道路边界裁切。',county)
common('沿街建筑','按朝向、楼层和开间绘制。包括商住、住宅、公寓、办公、商业、仓储及工业门面，建筑用途标签可能共用同一种外观。',county)
common('建筑轮廓','从多边形拉起体量，沿长边排窗并选择临街边。部分仅有轮廓和高度，缺少逐户立面资料。',county)
common('背景补景','现代楼、闽南坡顶、普通住区、工业厂房四类。按空余地块填充，受道路和保护范围限制。',county)
local('五种有资料的专项立面','东埔村弧形文化楼、龙西小学教学楼、东埔村红瓦民居、福林村红砖洋楼、通源街夜市店面。还有独立记录的招牌、木门与圆木装饰。','expansion/world/streets.ts')

section('elements','屋顶与立面构件','同一种楼型可以组合多套墙面、窗、栏杆和屋顶。以下按能看到的构件分组。','junction/facades/after/south.png','钟楼 · 南侧骑楼')
common('墙体与基座','红砖、米白灰泥、土黄和灰色墙面、石质勒脚、腰线、山墙、转角墙和女儿墙。',city)
common('屋顶与檐口','平屋顶、双坡瓦顶、屋脊、翘尾、挑檐、压顶、檐下齿饰和层间横带。',city)
common('门窗与阳台','横竖格窗、侧窗、窗楣、窗台、悬挑阳台、铁栏杆、玻璃橱窗和住宅门面。',city)
common('店铺外构件','横匾、竖挂招牌、灯箱、木框、条纹或单色遮阳篷、雨檐、外摆木柜、果篮及开门或闭店图。',city)
common('生活设施','空调外机及支架、落水管和管箍、架空线缆、门灯、挂灯笼。',city)
local('钟楼骑楼细部','方柱、圆柱、石柱脚、柱头、转角斜接、门厅退进、半圆拱、扇形气窗、开合百叶、栏板、山花和浮雕。','src/junction/upper.ts')
local('店内外衔接','立体门套、门槛、柱面与侧面饰材、顶棚、吊灯、店内背景和部分柜台陈设。背景图只提供视觉纵深。','src/junction/shops.ts')
local('钟楼材质图集','红砖、花岗石、花砖、牡丹石雕、青绿和胡桃木窗、木格窗、百叶、青花砖、竹帘、木板、玻璃、茶店、门厅、礼品店、小吃店。','src/junction/arcades.webp')
local('闽南大型建筑','燕尾脊、歇山屋面、瓦垄、斗栱、彩梁、石柱、匾额、石栏、塔檐、宝顶、石狮、香炉。','src/landmarks.ts')
local('现代与产业构件','玻璃窗带、圆角立面、连廊、女儿墙、金属门、厂房大门、装卸棚、鞋服陈列和石材堆场。','expansion/js/models.ts')
const pilotTypes={brick:['红砖瓦屋','浅石带、青绿百叶、筒瓦'],arch:['弧顶拱廊','曲线女儿墙、拱口、铁栏、吊灯、垂花'],gallery:['内退廊屋','挑檐、内退阳台、石栏或铁栏'],timber:['木楼','低檐、木格窗、板墙'],terrace:['平顶楼','花砖通风口、多层窗'],lime:['抹灰街屋','外挑小阳台、盆栽'],oyster:['出砖入石街屋','混砌墙面、石窗框']}
for(const [key,[name,detail]] of Object.entries(pilotTypes))sample('西街 · '+name,detail+'。样板配置 '+units.filter(m=>m[1]===key).length+' 个上层单元。',west100)

section('fronts','钟楼与西街逐段','共 '+fronts.length+' 段，含警务亭与百货大楼各翼。其中 '+arcades.length+' 段带柱廊，共 '+sumBays(arcades)+' 个柱廊开间。高度和退距采用场景配置。','junction/facades/after/passage.png','钟楼 · 沿柱廊步行')
for(const f of fronts){
 assert.ok(names[f.code],f.code)
 local(f.code+' · '+names[f.code],f.signs.length+' 个开间 · 高 '+f.h+' 米 · '+(hasPosts(f)?'柱廊退入 ':'门面退入 ')+f.inset+' 米'+(pilots.includes(f.code)?' · 样板有独立上层设计':''),'public/west.json',{code:f.code})
}
section('shop','店铺与招牌','背景图、招牌和实际铺位分开统计。同一张背景图可匹配几块招牌，商号按场景记录列出。','junction/facades/after/south-door.png','钟楼 · 店面近景')
common('老城招牌 · '+shops.length+' 种',list(shops),shop)
common('社区服务招牌 · '+services.length+' 种',list(services.map(v=>v[0])),shop)
local('钟楼专用牌面 · '+boards.length+' 张',list(boards),'src/streetArt.ts')
for(const [file,key,name] of [['rideOldArt','trades','中山北路和北门街'],['rideNorthArt','northTrades','朝天门以北']]){
 const trades=trade(file,key)
 local(name+' · '+trades.length+' 种业态字样',list(trades),'src/'+file+'.ts')
}
const tileNames=['润饼 冰品 肉粽 糕点 面食 卤烤 干货 茶饮 热炒','古玩 花店 陶瓷 花灯 书店 药铺 丝绸 香铺 茶叶','咖啡吧 水果 客栈 伴手礼 咖啡馆 簪花 茶室 便利店 南音','理发 五金 修车 眼镜 裁缝 洗衣 文具 日杂 装裱','红砖门 蓝门 车库 红门 百叶门 院门 铁门 绿门 拱门','厨房 茶铺 杂货 闭店 面包房 宅门 百货 小吃店']
const tileFiles=['food','craft','neighborhood','services','homes','front']
const tileGroups=['食品','手艺与老店','街坊与文旅','日常服务','住宅入口','原有混合门面']
sheets.forEach((a,i)=>{
 const labels=tileNames[i].split(' ')
 assert.equal(a.length,labels.length)
 const asset=i===5?'src/front.png':'src/fronts/'+tileFiles[i]+'.webp'
 common(tileGroups[i]+' · '+a.length+' 张背景图',list(labels),asset,{tiles:labels,cols:i===5?2:3})
})
section('green','绿化与景观','按树形、种植方式和使用范围区分。树位数量是放置记录，树种数量由模型和配置决定。','west100/after/garden.png','西街样板 · 花池与街树')
common('普通乔木与树荫','分枝树干、板根、层叠叶簇和树下阴影。老城底图含 '+west.trees.length+' 个树位，另有沿街指定树位。',city)
common('区域乔木与补景树','区域底图含 '+count(area.trees.length)+' 个树位，树干、斜枝和交错叶面随距离简化，补景树另行布置。',county)
common('灌木与树池','低矮叶团、地被、土面、圆形围边、树下绿植、散植和行道树列。',city)
common('店前盆栽和花箱','门侧花盆、绿叶、小花、长条种植箱和花池边框。',city)
common('阳台三角梅','垂花、枝条和栏杆花盆，应用于钟楼骑楼及部分普通街屋阳台。','src/streetscape/gardens.ts')
local('公园、寺院与山地','中山公园树列和园路、寺院古树和庭院、清源山林缘、东湖和西湖岸线、博物馆绿地及局部棕榈。','src/rideOldArt.ts')
local('河口与海岸','洛阳桥一带红树林、露根、成片树冠、湿滩、岛岸植被。河岸、渔港和沙堤另有各自布置。','src/mangrove.ts')
sample('老榕树','曲干、板根、气生根和伸向街面的横枝，配宽石围。树幅较大，需单独选位。','src/west100/index.ts')
common('小叶榄仁','细干、分层冠幅、黄绿色叶簇、石围和地被。老城部分行道树与样板共用。','src/streetscape/trees.ts')
common('鸡蛋花','低矮分叉、宽叶和白色花簇。老城部分行道树与样板共用。','src/streetscape/trees.ts')
for(const [name,detail] of [
 ['蕨类盆栽','陶盆与向外弯曲的绿叶，多用于街屋门前和阳台。'],
 ['虎尾兰','青灰釉盆和竖向叶片，占地较小。'],
 ['开花盆栽','白色花簇和三角梅混植，配红陶盆。'],
 ['长条花池','浅色石材压顶，蕨叶间穿插红花与白花，沿街口布置。']
])common(name,detail,'src/streetscape/gardens.ts')
sample('芭蕉花池','西街样板院落前的双株芭蕉和混植花池。','src/west100/index.ts')
note('普通街道种植','普通版在已有行道树点位使用分层树冠和开花树。门前增加不同盆型与叶形，街角花池按原边界布置。','src/streetscape/gardens.ts','garden')
section('roads','道路与街道设施','路面、路缘、标线、街具和通行判断分开处理。优先核对走路和骑车时的视角。','west-road/regular/approach.png','西街 · 车道和步道的分界')
common('车道与步行道','灰色沥青、石铺路、窄巷、石板人行道、路缘条、排水沟和雨水箅。老城 '+west.roads.length+' 条道路记录。','src/westPaving.ts')
common('区域路网与桥面','区域底图 '+count(area.roads.length)+' 条道路记录。支路、主路、步道、路边人行带、桥板、栏杆与跨水路面。',county)
local('钟楼路口','分段斑马线、石球路障、入口护栏、禁停与限速牌、路名牌、城市题牌、路灯、树池和花箱。',city)
local('北行道路','双向分幅道路、转向车道、环岛、导流岛、中心线、边线、箭头、停止线、过街线和交叉口开口。','src/rideStreet.ts')
local('照明与导向','双头仿古灯、单臂路灯、悬挂灯笼、过街灯串、交通信号灯、双语路牌、路名牌和指路牌。','src/rideStreetCraft.ts')
local('公交站牌','医大二院鲤城院区、华侨新村、北门街、普明村、清源街道办事处，各有两个方向的站牌。','src/rideStops.ts')
local('沿街小设施','邮筒、停放电动车、院墙、栏杆、停车区、社区门楼、公园入口题名石和局部垃圾桶。','src/rideNorth.ts')
local('水岸与公园','区域底图 '+area.parks.length+' 条公园记录、'+area.water.length+' 条水域记录。湖边护栏、滨水步道、石阶、岛屿、桥墩、栈桥、渔船及码头。','src/luoyang.ts')
section('sites','地标与专项场景','老城、北行沿线、原有四处地标和扩展场景分列。名称来自项目配置，部分是街段或建筑群，细节中有推估内容。','west100/after/tower.png','西街样板 · 回望钟楼')
local('钟楼本体','四面钟盘、指针、台座、檐口和塔顶，路口另有独立的相机避让。','src/belfry.ts')
local('开元寺','山门、东西双塔、大雄宝殿、甘露戒坛、庭院、香炉和附属殿堂。','src/landmarks.ts')
local('北行历史街区','威远楼、惠世楼、泉山门、泉山土地公宫、华侨新村、中山公园、朝天门、普明古地。','src/poiCatalogOld.ts')
local('北行学校、医院与生活街区','医大二院鲤城院区、新村小学、实验小学西门、中国邮政、清源街道社区卫生服务中心、交警鲤城大队一中队、清源街道办事处、永相逢、维也纳酒店、万鸿大酒楼、缘泉美食水疗酒店、西湖豪庭和西湖公园入口。','src/poiCatalogOld.ts')
for(const [name,detail,src] of [['中国闽台缘博物馆','博物馆主体、广场、台阶和入口。','mintai'],['泉州博物馆','展馆建筑、院落、入口与外墙细节。','quanzhouMuseum'],['西湖公园 · 刺桐阁','层塔、屋檐、栏杆、台地和楼梯。','lakePavilion'],['洛阳桥','石板桥、桥墩、石塔、碑亭、祠宇和中洲。','luoyang']])local(name,detail,'src/'+src+'.ts')
for(const {code,places} of all)for(const p of places)local(p.name,p.district+' · '+p.town+'。'+(list((p.style.visibleFeatures??p.style.features).slice(0,4))),'expansion/'+code+'/places.json',{code:p.id})
section('life','人物与环境','决定街景氛围的动态内容也列在这里，便于区分可以操作的对象和固定装饰。','junction/facades/after/lamps.png','钟楼 · 灯火初上')
common('可选角色',list(cast),'src/costumes.ts')
local('街上人物与交通','西街步行人群、骑行者、停放电动车、路人反应。部分产业街区有工作车，水边有渔船。','src/actors.ts')
common('光照与天气','晨光、午后、日落、灯火初上，晴雨切换、雨丝、湿路反光、天空、雾和阴影。','src/sky.ts')
common('行走与观察','步行、奔跑、跳跃、电动车、巡航、地图导航、拍照、空中漫游和安全落地。','src/main.ts')
common('互动道具','四果汤发射器、手持仙女棒、升空烟花，可选择模式或花型。','src/props')
section('ideas','建议补充','下面是下一步候选项。优先级按日常漫游中出现的频率和画面影响排列，可按你的判断调整。','junction/facades/after/east.png','东街 · 观察骑楼转角与店铺衔接')
for(const [level,name,detail] of [
 ['优先','街角与侧墙','给裸露侧墙补山墙、侧窗、巷口小门和转角店面。先检查钟楼四个方向和骑楼尽头，避免穿插和悬空。'],
 ['优先','路面交接与路口','增加沥青、石板、巷道、车道过渡处的自动检查。重点查铺装侵入车道、斑马线越界、花箱和骑行线冲突。'],
 ['优先','树下与店前的空间','按人行道宽度选择树冠、树池或平齐树篦，保留出入口、骑楼净宽和视线。窄巷优先用壁挂或窗台花。'],
 ['优先','门面营业状态','为同一店铺准备营业、半开、打烊三种状态，加入卷闸、折叠玻璃门、布帘和夜间局部灯光。'],
 ['其次','普通住宅的年代感','区分老式自建房、瓷砖外墙、九十年代单元楼、新小区和沿街出租屋，增加防盗网、晾衣架、纱窗和旧雨棚。'],
 ['其次','按街区搭配树种','老城补古榕与三角梅，宽路成列布置小叶榄仁、香樟，滨水试用凤凰木或木棉。先确认希望呈现的季节。'],
 ['其次','街道小设施','扩充井盖、盲道、坡道、坐凳、垃圾分类桶、配电箱、消防栓、自行车架和候车亭，按路段选择密度。'],
 ['其次','居民日常与小摊','增加早餐摊、菜摊、鱼摊、修理摊、摊主与顾客，根据时间调整陈列，保留通道。'],
 ['可选','公共建筑通用外观','把校门、社区诊所、菜市场、银行和办公入口做成可复用构件，保留已有的专门模型。'],
 ['可选','渔村与产业细节','按地段扩展蚵壳墙、渔网、晾晒架、石材作坊、鞋服货架和装卸场，避免沿街统一套用。'],
 ['可选','节庆和季节','增加花期、落叶、台风雨后、元宵花灯、节日门联等可开关的环境变化。']
])propose(name,detail,'',{level})
assert.equal(new Set(rows.map(v=>v.id)).size,rows.length)
const photos=[
 ['brick','西街 · 木窗与百叶','看二楼的窗框、百叶和阳台垂花，也可以对比门口的花盆。'],
 ['row','西街 · 连排街屋','沿街看树冠、店招与二层街屋的关系。'],
 ['garden','西街 · 树池与花台','原来的圆形树池换成分块石围，树干、枝条、花叶和树下地被分层呈现。'],
 ['grove','西街 · 林荫与骑行视线','对比远近树冠的层次、下方净空和临街商铺的可见程度。'],
 ['homes','中山中路 · 骑楼','对比扇形气窗、石拱、窗台和木框，原有门洞与柱列保持原位。'],
 ['trees','钟楼街口 · 行道树','街口树形、树池和骑楼阳台的垂花。'],
 ['upper','新华路 · 商住楼','普通推断楼的上层窗户接入共用规则，不同窗户会配上竹帘。'],
 ['district','新华路 · 沿街商铺','首层店名、店面与开间延续原配置。']
]
for(const s of sections)assert.ok(existsSync(s.img),s.img)
if(visuals)for(const [name] of photos)for(const stage of ['before','after'])assert.ok(existsSync('tests/design/'+stage+'/'+name+'.png'))
// A model picture illustrates a single design, never an additional map location.
const models=[]
const attach=(v,id,title=v.name)=>{
 const image='tests/design/models/'+id+'.jpg'
 assert.ok(existsSync(image),image)
 ;(v.models??=[]).push(id)
 models.push({id,title,image,parent:v.id,category:v.category})
}
const examples={
 '普通乔木与树荫':'tree','灌木与树池':'shrub','阳台三角梅':'cascade','老榕树':'banyan',
 '小叶榄仁':'almond','鸡蛋花':'plumeria','蕨类盆栽':'fern','虎尾兰':'sansevieria',
 '开花盆栽':'blossom','长条花池':'bed','芭蕉花池':'banana','钟楼本体':'clock','开元寺':'temple',
 '中国闽台缘博物馆':'mintai','泉州博物馆':'quanzhouMuseum','西湖公园 · 刺桐阁':'lakePavilion','洛阳桥':'luoyang'
}
for(const v of rows){
 if(kinds.includes(v.name))attach(v,'kind-'+(kinds.indexOf(v.name)+1))
 else if(examples[v.name])attach(v,examples[v.name])
 else if(v.code){
  attach(v,v.code)
  if(pilots.includes(v.code))attach(v,'pilot-'+v.code,v.name+' · 西街样板')
 }
}
assert.equal(models.length,5+fronts.length+pilots.length+Object.keys(examples).length+all.flatMap(v=>v.places).length)
const data={sections,rows,models,stats,photos:visuals?photos:[]}
const summary='老城有 '+count(ordinary.length)+' 条普通房屋和 '+fronts.length+' 段专用立面记录。西街百米样板覆盖其中 '+pilots.length+' 段、'+sumBays(fronts.filter(f=>pilots.includes(f.code)))+' 个开间，组合成 '+units.length+' 个上层建筑单元。扩展区有 '+count(all.flatMap(v=>v.streets).length)+' 条街段记录和 '+all.flatMap(v=>v.places).length+' 处专项场景。'
const scope='模型预览采用独立布光和自动取景，图中各建筑的比例尺不同。普通房屋按生成规则选样，实机对比图来自漫游版。数字来自项目配置。不同图层有重叠，加载时会避让道路、裁切地块和过滤重复内容。记录数不能相加当作实机可见建筑数。通用项仅在采用同一规则的街区联动，局部项由指定地点单独控制。'
data.summary=summary
data.scope=scope
let md='# 网上泉州 · 街景设计清单\n\n'+summary+'\n\n'+scope+'\n\n'
for(const s of sections){
 md+='## '+s.title+'\n\n'+s.desc+'\n\n'
 for(const item of rows.filter(r=>r.category===s.id)){
  if(item.source)assert.ok(existsSync(item.source),item.source)
  md+='- ['+(item.level||item.type)+'] **'+item.name+'**　'+item.detail+'\n'
 }
 md+='\n'
}
writeFileSync('街景设计清单.md',md)
writeFileSync('街景设计清单.html',read('tools/design-catalog.html').replace('/*APP*/',()=>read('tools/design-catalog.js')).replace('/*DATA*/',()=>JSON.stringify(data).replaceAll('<','\\u003c')))
console.log(summary,rows.length,rows.filter(r=>r.type==='待补').length)
