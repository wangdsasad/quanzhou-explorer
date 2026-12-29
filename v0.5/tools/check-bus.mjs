import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {observePage} from './browser-probes.mjs'
import {createHash} from 'node:crypto'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {trips,stopNames,linesAt,alightAt,afterNextStop} from '../src/transit/planner.ts'
import {lines,routeStops,lineGroups,matchesLine} from '../src/transit/routes.ts'
import {region5Sites} from '../src/transit/region5Sites.ts'
import {stationSites} from '../src/transit/stationSites.ts'
import {viaPoints,schematicOnly} from '../src/transit/shape.ts'
import {villageAccess} from '../src/transit/villageAccess.ts'
import {villageStops} from '../src/transit/villageStops.ts'
import {nearby} from '../src/transit/stationInfo.ts'
import {villages,extras,inserts} from './bus8-plan.mjs'
import {villages as ninth,extras as additions,inserts as extensions,courtRows} from './bus9-plan.mjs'
import {checkVillageDirectory} from './check-village-directory.mjs'
import {villageEntries} from './bus-nanan-villages.mjs'
import {nananVillageHints} from '../src/transit/nananVillageRoutes.ts'

const places=(await Promise.all(['fz','lc','jn','js'].map(async d=>JSON.parse(await readFile('expansion/'+d+'/places.json','utf8'))))).flat().map(({id,name})=>({id,name}))
assert.equal(places.length,43)
assert.equal(lines.length,201)
assert.equal(new Set(lines.map(l=>l.id)).size,lines.length)
assert.equal(lines.filter(l=>!l.service).length,82)
assert.equal(lines.filter(l=>l.service==='城乡客运').length,6)
assert.equal(stopNames.length,807)
assert.equal(stopNames.filter(n=>linesAt(n).length>1).length,357)
assert.equal(Object.keys(region5Sites).length,618)
assert.equal(lines.filter(l=>l.service==='游戏接驳').length,85)
const directory=await checkVillageDirectory()
assert.deepEqual([directory.unique,directory.batch9,directory.accounted,directory.pending],[426,193,426,0])
const current=new Map(ninth.map(row=>[row.town+'/'+row.village,row]))
for(const [line,after,added] of [...inserts,...extensions]){
 const stops=lines.find(l=>l.id===line).stops
 const i=stops.indexOf(after)
 assert.ok(i>=0,line)
 assert.deepEqual(stops.slice(i+1,i+1+added.length),added,line)
}
const nodes=JSON.parse(await readFile('expansion/region5/settlements.json','utf8'))
const targets=[...villageAccess].flatMap(([stop,items])=>items.map(item=>({stop,...item})))
assert.equal(nodes.length,123)
assert.equal(villageStops.size,13+courtRows.length)
assert.equal(targets.length,directory.accounted)
assert.equal(new Set(villages.map(r=>r.stop)).size,110)
assert.deepEqual(targets.map(t=>t.town+t.village).sort(),[...nodes.map(n=>n.town+n.name),...[...villages,...ninth].map(v=>v.town+v.village)].sort())
for(const {stop,town,village,ids,entrances} of targets){
 assert.ok(nearby[stop].includes(town+village),stop)
 if(!ids.length&&!entrances){
  const ref=current.get(town+'/'+village)
  assert.deepEqual(villageStops.get(stop).gate,ref?ref.access.entry:nodes.find(n=>n.town===town&&n.name===village).placeXZ)
  if(ref)assert.ok(ref.access.court&&ref.stop===stop)
  else assert.ok(linesAt(stop).every(l=>l.service==='游戏接驳'))
 }
}
assert.deepEqual(Object.keys(stationSites).sort(),stopNames.slice().sort())
for(const line of lines)assert.equal(new Set(line.stops).size,line.stops.length,line.id)
for(const [to,route] of [
 ['九溪村',['21路','K202路','南安107路']],
 ['珠渊村委会',['21路','东西快线','南安8路']],
 ['占石村委会',['21路','东西快线','南安182路']],
 ['山溪村',['21路','深沪快线','南安洪梅班线']],
 ['水口村',['21路','东西快线','南安码头班线','水口接驳']],
 ['宫占村',['21路','空港快线','惠南快线','宫占接驳']],
 ['南湖村',['21路','东西快线','南安117路支线','南湖接驳']],
 ['崇武公交站',['21路','东西快线']],
 ['崇武古城风景区',['旅游4路','K1路','崇武客运专线']],
 ['大岞惠女民俗风情园',['21路','东西快线','惠安221路']],
 ['石渔村（林銮渡）',['旅游1路','K902路','石狮7路']],
 ['古浮绿地公园',['21路','K603路','狮城快线','石狮滨海1号']],
 ['九日山',['旅游1路','旅游7路']],
 ['东埔路口',['旅游1路','K902路','晋江31路']],
 ['福林村',['21路','深沪快线','福林接驳']],
 ['黄山村村口',['21路','K202路','南安107路']],
 ['白云寺路口',['21路','东西快线','南安106路']],
 ['清境桃源',['旅游1路','旅游7路','丰州古城接驳']],
 ['跃进村口',['21路','深沪快线','四都接驳']],
 ['仙河村',['21路','4路','仙河接驳']],
 ['天心洞',['旅游1路','环湾快线','天心洞接驳']],
 ['石井溪东',['旅游1路','环湾快线','738路']],
 ['满山红',['21路','东西快线','南安21路']],
 ['省东路口',['21路','东西快线','美林接驳','南安23路']],
 ['眉山家风记忆馆',['21路','东西快线','南安117路支线']],
 ['泉港行政中心',['旅游4路','E5路']],
 ['罗溪',['21路','11路复线']],
 ['华美村',['21路','东西快线','南安183路']],
 ['洛伽寺',['21路','K603路','狮城快线']],
 ['成辉国际',['21路','4路']],
 ['泉州行政中心',['旅游1路','K1路']],
 ['南安石井泉金客运码头',['旅游1路','东海快线','南翼快线']],
 ['石狮服装城客运站',['21路','K901路']],
 ['石狮服装城客运站',['旅游1路','K902路']],
 ['古浮村',['旅游4路','K607路','石狮12路']],
 ['峰尾诚峰一级渔港码头',['旅游4路','E5路','泉港6路']],
 ['市井十洲城',['旅游1路','蟳埔微公交']],
 ['市井十洲城',['21路','师院微公交']],
 ['嘉吉路口（市井十洲城）',['旅游1路']],
 ['梧林传统村落',['旅游4路','K607路','晋江工业游2号']],
 ['衙口风景区',['21路','K608路','晋江32路']],
 ['虹山乡政府',['21路','11路复线','虹山快线']],
 ['小岞美术馆',['21路','K201路','小岞定制客运','惠安25路']],
 ['龟山湾旅游区',['旅游4路','707路']],
 ['东桥镇政府',['旅游4路','E5路','惠安23路']],
 ['鸿山公交站',['旅游1路','K902路','石狮18路']],
 ['眉山乡政府',['21路','东西快线']],
 ['申鹭达',['21路','东西快线','南安翔云班线']],
 ['东田镇政府',['21路','东西快线','狮城快线']],
 ['南安北站',['21路','东西快线','南安26路']],
 ['金枝',['旅游4路','东海快线','虹山快线']],
 ['汤井小学',['旅游4路','东海快线','南翼快线','南安7路']],
 ['露江工业区',['21路','K201路','南安27路']],
 ['太山村',['21路','东西快线','三凌接驳']],
 ['沙溪村',['21路','东西快线','山海快线','翔山接驳']],
 ['杏田村',['21路','空港快线','五台山接驳']],
 ['翔云镇政府',['21路','东西快线','山海快线']],
 ['码头镇政府',['21路','空港快线','惠南快线']],
 ['乐峰街',['21路','深沪快线','南安向阳班线']],
 ['向阳乡政府',['21路','空港快线']],
 ['洪梅镇政府',['21路','空港快线','虹山快线']],
 ['鸠林南庄村路口',['旅游4路','E5路','泉港9路']],
 ['九都镇政府',['旅游4路','东海快线','九都快线']],
 ['清濛唐厝村',['21路','27路']],
 ['泉州开发区管委会',['21路','35路']]
])assert.ok(trips('钟楼',to).some(t=>t.map(l=>l.line.id).join('/')===route.join('/')),to)
// 23 路接入后，从钟楼去小岞可经 E5。原先在惠安体育馆换 K11 的
// 行程仍应能分段乘坐，即使规划器只显示同一首程下站数更少的方案。
for(const [from,to,line] of [
 ['惠安动车站','罗东镇区','惠南快线'],
 ['向阳乡政府','福厦高铁泉州南站','空港快线'],
 ['石井客运站','泉港行政中心','环湾快线'],
 ['泉州晋江国际机场','关帝庙','K603路'],
 ['东湖公园','明湖路口','K1路'],
 ['惠安汽车南站','宝洲街中段','K701路'],
 ['福厦高铁泉州东站','福厦铁路泉州站','K507路'],
 ['南安客运中心站','观山村口','南安117路'],
 ['蔡氏古民居建筑群','白云寺路口','南安126路'],
 ['南安客运中心站','必利达大厦','南安4路'],
 ['洪濑镇政府','前瑶跃进','南安112路'],
 ['九都镇政府','金圭村三角街','南安152路'],
 ['罗东镇区','诗山车站','罗东诗山班线'],
 ['向阳乡政府','杏田村','向阳接驳'],
 ['南安客运中心站','河滨公园西','南安4路'],
 ['码头镇政府','宫占村','宫占接驳'],
 ['观山村口','眉山家风记忆馆','南安117路支线'],
 ['南安客运中心站','申鹭达','南安118路'],
 ['河滨公园西','南安客运中心站','南安151路'],
 ['梅山汽车站','乐峰街','南安乐峰班线'],
 ['福厦高铁泉州东站','惠安体育馆','惠安K19路'],
 ['惠安体育馆','螺阳镇政府','惠安K11路'],
 ['螺阳镇政府','小岞美术馆','惠安25路']
])assert.ok(trips(from,to).some(t=>t.length===1&&t[0].line.id===line))
for(const [name,expected] of [
 ['山西埔边',['南安13路','东田山乡接驳']],
 ['东田街中',['南安13路','东田山乡接驳']],
 ['东田美洋小学',['东田山乡接驳']],
 ['格头村',['雪峰接驳','东田山乡接驳']],
 ['西坑村',['雪峰接驳','东田山乡接驳']],
 ['雪峰村',['雪峰接驳','东田山乡接驳']],
 ['明湖路口',['K1路','K603路']],
 ['宝洲街中段',['K701路','深沪快线']],
 ['惠安汽车南站',['K701路','环湾快线']],
 ['展览城',['K202路','K207路','K901路','27路','空港快线','狮城快线','青阳快线']],
 ['崇武公交站',['惠安K11路','崇武古城专线','惠安221路','崇武客运专线','惠南快线','东西快线']],
 ['石湖港（六胜塔公园）',['石狮7路','石狮滨海1号']],
 ['蔡氏古民居建筑群',['K202路','南安126路','南安107路','南安106路','官桥镇区接驳']],
 ['西吴村',['晋江工业游2号','福林接驳','深沪快线','青阳快线']],
 ['泉州木偶剧院',['旅游1路','旅游7路']],
 ['东宏路公交首末站',['旅游1路','E5路','K1路','环湾快线']],
 ['梅山汽车站',['南安151路','南安152路','南安乐峰班线','罗东诗山班线','诗溪接驳','芙蓉接驳','格内接驳','梅山泉州班线','惠南快线','空港快线','九都快线']],
 ['洪濑汽车站',['南安151路','K208路','南安洪梅班线','南安向阳班线','洪濑镇区接驳','四都接驳','梅山泉州班线','深沪快线']],
 ['乐峰街',['南安乐峰班线','南安向阳班线','卓厝接驳','厚阳接驳','惠南快线','虹山快线']],
 ['河滨公园西',['南安151路','南安13路','南安翔云班线','南安126路','南安4路','南安26路','南安20路','东田山乡接驳','泉港快线']],
 ['一中江北校区',['南安4路','南安10路','柳城接驳','东溪接驳']],
 ['南安市医院',['南安7路','南安10路','南安11路','溪美老街接驳','南翼快线']],
 ['天山村委会',['南安117路','眉山接驳','三凌接驳']],
 ['省新镇政府',['南安183路','南安码头班线','南安21路','省新接驳','南安181路','南安182路','南北快线','九都快线']],
 ['市井十洲城',['师院微公交','蟳埔微公交']],
 ['仙公山公园',['27路','35路']],
 ['罗溪',['11路复线','302路','惠南快线','虹山快线']],
 ['涂寨镇政府',['惠安K11路','惠安25路','惠南快线']],
 ['福厦高铁泉港站',['泉港6路','惠安K16路','泉港快线']],
 ['洋下村',['K901路','石狮12路']],
 ['福厦高铁泉州东站',['旅游4路','惠安K19路','K501路','707路','K507路','环湾快线','东西快线']],
 ['惠安体育馆',['惠安K19路','惠安K11路','惠安23路','惠安K15路','山海快线','惠南快线','环湾快线','泉港快线']],
 ['东岭车站',['惠安25路','惠安23路']],
 ['东岭公交站',['惠安23路']],
 ['狮标',['石狮801路','K902路','石狮18路','石狮7路','空港快线','狮城快线','深沪快线']],
 ['服装城公交站',['石狮18路','石狮7路','狮城快线']],
 ['中国水暖城',['南安117路','南安118路','南安翔云班线','水暖城接驳','蕉坑接驳','山海快线']],
 ['泉港行政中心',['E5路','泉港6路','泉港9路','山海快线','环湾快线']]
])assert.deepEqual(linesAt(name).map(l=>l.id).sort(),expected.sort(),name)
assert.ok(schematicOnly('翔山村','沙溪村')&&schematicOnly('沙溪村','翔山村'))
for(const line of lines)for(const [i,b] of routeStops(line).entries()){
 if(!i)continue
 const a=line.stops[i-1],via=viaPoints(a,b)
 if(villageStops.has(a)||villageStops.has(b))assert.ok(schematicOnly(a,b)&&schematicOnly(b,a))
 assert.ok(via.length&&via.flat().every(Number.isFinite),a+' → '+b)
 assert.deepEqual(via,viaPoints(b,a).slice().reverse())
}
const dongtian=new Set(['西坑村','格头村','雪峰村'])
for(const from of dongtian)for(const to of ['南安客运中心站','东田镇政府','山西埔边','东田街中','东田美洋小学']){
 for(const [a,b] of [[from,to],[to,from]])assert.equal(trips(a,b)[0][0].line.id,'东田山乡接驳')
}
let pairs=0
for(const a of stopNames){
 const hops=new Map([[a,0]])
 for(const [s,n] of hops)for(const l of linesAt(s))for(const t of l.stops)if(!hops.has(t))hops.set(t,n+1)
 for(const b of stopNames){
  const options=trips(a,b)
  if(a===b){assert.equal(options.length,0);continue}
  pairs++
  const direct=linesAt(a).filter(l=>l.stops.includes(b))
  assert.ok(options.length,a+' → '+b)
  assert.ok(hops.get(b)<=(dongtian.has(a)||dongtian.has(b)?3:4),'Too many boardings '+a+' → '+b)
  for(const l of direct)assert.ok(options.some(p=>p.length===1&&p[0].line===l))
  for(const plan of options){
   assert.equal(plan.length,hops.get(b),a+' → '+b)
   let stop=a
   for(const {from,to,via,line,towards} of plan){
    assert.equal(from,stop)
    const i=line.stops.indexOf(from),j=line.stops.indexOf(to),sign=line.loop?1:Math.sign(j-i),n=line.stops.length
    assert.ok(i>=0&&j>=0&&i!==j)
    if(line.loop)assert.equal(towards,line.stops[(i+1)%n]+' · 单向环线')
    else assert.equal(towards,line.towards[sign===1?0:1])
    const steps=line.loop?(j-i+n)%n:Math.abs(j-i)
    assert.deepEqual(via,Array.from({length:steps-1},(_,k)=>line.stops[(i+sign*(k+1)+n)%n]))
    stop=to
   }
   assert.equal(stop,b)
   if(plan[0].via.length){
    const here=plan[0].via[0],next=afterNextStop(plan)
    assert.equal(next[0].from,here)
    assert.equal(next[0].to,plan[0].to)
    assert.deepEqual(next[0].via,plan[0].via.slice(1))
    const first=alightAt(plan,0,here)
    assert.equal(first.length,1)
    assert.deepEqual(first[0].via,[])
    assert.equal(first[0].to,here)
    assert.equal(plan[0].via[0],here)
   }
  }
 }
}
assert.equal(pairs,650442)
console.log('Verified '+pairs+' pairs across '+stopNames.length+' stops and '+lines.length+' lines, including all direct services')
if(process.argv.includes('--data'))process.exit(0)
const out=resolve(process.env.SHOTS||'dist/test-bus')
await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'msedge',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
const errors=[]
try{
 const p=await browser.newPage({offline:true,viewport:{width:1366,height:768}})
 p.setDefaultTimeout(60000)
 const probe=await observePage(p,out,errors,{resources:true})
 const key=k=>p.keyboard.press(k),click=s=>p.locator(s).click(),snap=async file=>{
  await p.screenshot({path:resolve(out,file+'.jpg'),quality:90,timeout:15000})
 }
 const bus=()=>p.evaluate(()=>window.quanzhou.bus)
 const waitRide=async t=>p.waitForFunction(t=>window.quanzhou.bus.time>=t,t)
 const arrival=async station=>{
  await p.waitForFunction(s=>{const q=window.quanzhou;return !q.bus.current&&!q.bus.opened&&q.bus.nearby===s&&!q.state.ride},station)
 }
 const choose=to=>click('[data-bus-stop="'+to+'"]')
 const choosePlan=async via=>{
  const button=p.locator('[data-bus-choice]').filter({hasText:via})
  if(await button.isVisible())return button.click()
  await p.locator('#busPanel select').selectOption(await button.getAttribute('data-bus-choice'))
 }
 const ok=()=>click('#busPanel [data-bus-action="ride"]')
 const board=async name=>{
  await key('m')
  await click('[data-group="公交"]')
  await click('.ex-list [data-id="bus:'+name+'"]')
  await click('.ex-card [data-action=walk]')
  await arrival(name)
  await key('Enter')
  await p.waitForSelector('#busPanel[open]')
 }
 const root=resolve(process.env.QZ_OFFLINE_PREVIEW||'..')
 const file=resolve(root,'网上泉州·百镇漫游.html'),game=pathToFileURL(file).href
 const shortcut=resolve(root,'v0.5/从钟楼坐公交.html')
 const continuous=process.argv.includes('--continuous')
 const browserSession=await browser.newBrowserCDPSession()
 const gpuPid=async()=>(await browserSession.send('SystemInfo.getProcessInfo')).processInfo.find(p=>p.type.toLowerCase()==='gpu')?.id
 probe.write('run',{file,sha256:createHash('sha256').update(await readFile(file)).digest('hex'),
  browser:browser.version(),continuous,pairs,stops:stopNames.length,nodePid:process.pid,gpuPid:await gpuPid()})
 if(process.env.QZ_OFFLINE_PREVIEW){
  await mkdir(resolve(root,'v0.5'),{recursive:true})
  const original=await readFile('从钟楼坐公交.html')
  try{await writeFile(shortcut,original,{flag:'wx'})}catch(e){if(e.code!=='EEXIST')throw e}
  assert.deepEqual(await readFile(shortcut),original)
 }
 async function verifyWalks(){
  const entrances=(await Promise.all(['fz','lc','jn','js','region5'].map(async d=>
   JSON.parse(await readFile('expansion/'+d+'/corridors.json','utf8')).map(({entry,id,town,district,name})=>({entry,id,town,district,name}))))).flat()
  // A street across a town boundary does not demonstrate a new town's access.
  // Require a walk to a street in each target town from both platforms.
  const newStops=['山西埔边','东田美洋小学','东田街中']
  const local=new Map([
   ...newStops.map(s=>[s,'东田镇']),
   ['玉沙湾公园','张坂镇'],['东桥镇政府','东桥镇'],['锦尚镇政府','锦尚镇'],
   ['鸿山公交站','鸿山镇'],['中国水暖城','仑苍镇'],['眉山乡政府','眉山乡'],
   ['英都中学','英都镇'],['泉港植物园','后龙镇'],['东张村委会','界山镇'],
   ['东田镇政府','东田镇'],['乐峰街','乐峰镇'],['向阳乡政府','向阳乡'],
   ['洪梅镇政府','洪梅镇'],['码头镇政府','码头镇'],['翔云镇政府','翔云镇']
  ])
  const platforms=(await bus()).platforms
  const stops=platforms.filter(s=>Object.hasOwn(region5Sites,s.name))
  assert.equal(stops.length,2*Object.keys(region5Sites).length-1)
  for(const name of local.keys())assert.equal(stops.filter(s=>s.name===name).length,2,name)
  // Screen by straight-line distance, then check the actual path from a bus
  // door. Keep the first valid sample, not an estimate of the shortest walk.
  const approach=async pairs=>{
   pairs.sort((a,b)=>a.d-b.d)
   const i=await p.evaluate(candidates=>{
    const q=window.quanzhou
    for(const [index,{id,door}] of candidates.entries()){
     const r=q.routeBetween(door,q.getStreet(id).entry)
     if(r.ok&&!r.ferries?.length&&r.distance<=800&&q.inspectPath(r.path,.25).ok)return {index,metres:Math.ceil(r.distance)}
    }
   },pairs.map(({street,door})=>({id:street.id,door})))
   return i&&{...pairs[i.index],metres:i.metres}
  }
  const candidates=(streets,stations)=>{
   const pairs=[]
   for(const street of streets)for(const {name,door} of stations){
    const dx=street.entry[0]-door[0],dz=street.entry[1]-door[1]
    if(dx*dx+dz*dz<=800*800)pairs.push({street,name,door,d:dx*dx+dz*dz})
   }
   return pairs
  }
  const failures=[]
  let longest=0
  // 村道点也须在对应站台逐侧验证往返，见下方 checks。
  const villageRoads=new Set([...villages,...ninth,...additions].filter(v=>v.access.roadId||v.alternate?.roadId).map(v=>v.stop))
  const streetStops=stops.filter(s=>!villageRoads.has(s.name))
  assert.equal(stops.length-streetStops.length,villageRoads.size*2)
  for(const stop of streetStops){
   const town=local.get(stop.name)
   const walk=await approach(candidates(town?entrances.filter(e=>e.town===town):entrances,[stop]))
   if(!walk){failures.push({name:stop.name,door:stop.door});continue}
   if(newStops.includes(stop.name)){
    assert.ok(stop.shelter&&stop.directory,stop.name+' should have two screens')
    console.log(stop.name,'到东田镇街段入口',walk.metres,'米')
   }
   longest=Math.max(longest,walk.metres)
  }
  assert.deepEqual(failures,[],'No clear street approach within 800 m at '+JSON.stringify(failures))
  console.log('Street approaches verified for '+streetStops.length+' street platforms, longest checked walk '+longest+' m')
  // Check the intended village/scenic entrance on both sides, not only the
  // nearest road. On divided streets keep the two parallel entrance IDs.
  for(const [name,...ids] of [
   ['眉山家风记忆馆','q5-c-9694a38fd567f03c'],
   ['丰溪村路口','q5-c-e2cc71c5480d1337'],
   ['东旭','q5-c-82217509b94f19b3'],
   ['小眉小学','q5-c-3a5eedd69d5ab831'],
   ['李西路口','q5-c-8c297d40838a8961'],
   ['满山红','q5-c-bff0c00af51de168'],
   ['杏莲','q5-c-3b8ee03e5687e1af','q5-c-a0069da5a4026a05'],
   ['白云寺路口','q5-c-fcc8f39fadc739fe'],
   ['下都村委会','q5-c-5aa28bcc9f4a72d0'],
   ['前梧村口','q5-c-55f27f0ecd0bf1cf'],
   ['周厝村田墘路口','q5-c-05bc66f2c71d0e1b'],
   ['东头村','q5-c-06e5836448d3dbea','q5-c-c9014024dd0c2e47'],
   ['黄山村村口','q5-c-af335247427652ea'],
   ['崇武古城风景区','q5-c-b32efd507e928d3e'],
   ['大岞村','q5-c-4bc96ed60a084861'],
   ['石湖港（六胜塔公园）','q5-c-42c457dc15ebcb98'],
   ['石渔村（林銮渡）','q5-c-453df8ee188875e5'],
   ['古浮绿地公园','q5-c-a876a58c2313c74c'],
   ['檀林后山','q5-c-1252193e7e7e89d1','q5-c-919489630af069d2']
  ]){
   const pair=stops.filter(s=>s.name===name),targets=entrances.filter(e=>ids.includes(e.id))
   assert.equal(pair.length,2,name)
   assert.equal(targets.length,ids.length,name)
   for(const stop of pair){
    const access=await approach(candidates(targets,[stop]))
    assert.ok(access&&access.metres<=400,'Check village entrance at '+name)
   }
  }
  // These four POIs have modelled doors, so test the door itself.
  const villageDoors=await p.evaluate(()=>{
   const q=window.quanzhou,pois=q.pois
   return [
    ['龙西','js-r2-e-b350671daab1b30e'],['福林村','js-r2-e-5aa03c6f391de373'],
    ['东埔路口','js-r2-e-0c18e90b0f112c28'],['东埔路口','js-r2-e-12f518082f371ec7']
   ].flatMap(([name,id])=>{
    const target=pois.find(p=>p.id===id)
    return q.bus.platforms.filter(s=>s.name===name).map(stop=>{
     const r=q.routeBetween(stop.door,target.door)
     return r.ok&&!r.ferries?.length&&q.inspectPath(r.path,.25).ok?Math.ceil(r.distance):null
    })
   })
  })
  assert.equal(villageDoors.length,8)
  assert.ok(villageDoors.every(d=>d!==null&&d<=100),JSON.stringify(villageDoors))
  console.log('19 entrance checks and 4 village doors on both sides passed',villageDoors)
  const villageRows=(await readFile('tests/bus/第六批村落步行对照.csv','utf8')).trim().split(/\r?\n/).slice(1)
  // Keep the original, fixed set of 110 entrances. The other 13 reference
  // points have no same-town street within 650 m and are outside this test.
  const samples=villageRows.map(line=>line.slice(1,-1).split('","')).filter(row=>Number(row[3])<=650)
  const assigned=new Map(Object.entries(villageEntries).map(([name,id])=>[id,name]))
  assert.equal(samples.length,110)
  assert.equal(assigned.size,57)
  const byId=new Map(entrances.map(e=>[e.id,e]))
  const accessRows=[['镇街','村落或社区','街段编号','第六批步行站名','第七批步行站名','停靠线路','下车步行样本（米）','另一站台（米）','检查范围']]
  let checked=0,maxWalk=0
  for(const [town,village,id,,,,,,oldName] of samples){
   const street=byId.get(id)
   assert.equal(street?.town,town,'Check street entry for '+town+village)
   const name=assigned.get(id)
   assert.equal(!!name,!oldName,'Unexpected change of target '+town+village)
   let walks
   if(name){
    assert.ok(nananVillageHints[name].includes(town+village),name)
    const sides=stops.filter(s=>s.name===name)
    assert.equal(sides.length,name==='坵洋村'?1:2,name)
    walks=await Promise.all(sides.map(s=>approach(candidates([street],[s]))))
    checked+=sides.length
   }else{
    // Retain the original stop if possible. Only one walk was required in batch 6.
    walks=[await approach(candidates([street],platforms.filter(s=>s.name===oldName)))||
           await approach(candidates([street],platforms))]
   }
   for(const walk of walks)assert.ok(walk,'No walk within 800 m for '+town+village+' '+id)
   const stop=walks[0].name
   if(name)maxWalk=Math.max(maxWalk,...walks.map(w=>w.metres))
   accessRows.push([town,village,id,oldName,stop,linesAt(stop).map(l=>l.id).join('、'),
    walks[0].metres,walks[1]?.metres??'',!name?'原有入口复查':walks.length===2?'两侧站台':'往返共用站台'])
  }
  assert.equal(checked,113)
  console.log('Verified 53 previous and 57 new village approaches, '+checked+' new alighting points, longest '+maxWalk+' m')
  // 上批 110 条记录固定原站及首选街段，新增 13 处只测站台到真实参考点的本地步道。
  const previous=new Map(accessRows.slice(1).map(r=>[r[0]+r[1],r]))
  const checks=targets.map(({stop,town,village,ids,entrances})=>{
   const added=current.get(town+'/'+village)
   if(added?.access.court){
    return {stop,town,village,ids,gate:added.access.entry,added:true,scope:'游戏村口接驳场'}
   }
   if(entrances){
    const ref=added??villages.find(v=>v.town===town&&v.village===village)
    assert.equal(ref.stop,stop)
    const entries=[ref.access,ref.alternate].filter(Boolean)
    assert.deepEqual(entrances,entries.map(e=>e.id??e.entry))
    for(const e of entries){
     assert.ok(e.metres<=650,stop)
     if(e.id)assert.equal(byId.get(e.id)?.town,ref.mapTown??town)
     else assert.ok(e.roadId&&e.wayId,stop)
    }
    return {stop,town,village,ids,added:!!added,options:entries.map(e=>({id:e.id??e.roadId,entry:e.entry})),scope:ref.access.id?'街段入口':'村道入口'}
   }
   const node=nodes.find(n=>n.town===town&&n.name===village)
   if(ids.length){
    const original=previous.get(town+village)
    assert.deepEqual([ids[0],stop],[original[2],original[4]],town+village)
    for(const id of ids){
     const street=byId.get(id)
     assert.equal(street?.town,town,id)
     assert.ok(Math.hypot(street.entry[0]-node.placeXZ[0],street.entry[1]-node.placeXZ[1])<=node.searchRadiusM,id)
    }
   }
   return {stop,town,village,ids,gate:node.placeXZ}
  })
  const results=await p.evaluate(checks=>{
   const q=window.quanzhou,platforms=q.bus.platforms
   function walk(a,b){
    const r=q.routeBetween(a,b)
    return r.ok&&!r.ferries?.length&&r.distance<=800&&q.inspectPath(r.path,.25).ok?Math.ceil(r.distance):null
   }
   return checks.map(({stop,ids,gate,options})=>platforms.filter(s=>s.name===stop).map(({door})=>{
    const dist=p=>Math.hypot(p.entry[0]-door[0],p.entry[1]-door[1])
    const entries=options?options.slice().sort((a,b)=>dist(a)-dist(b)):
     ids.length?ids.map(id=>({id,entry:q.getStreet(id).entry})):[{id:'门楼',entry:gate}]
    for(const {id,entry} of entries){
     const out=walk(door,entry),back=walk(entry,door)
     if(out!==null&&back!==null)return {id,out,back}
    }
    return null
   }))
  },checks)
  const reviewed=[['镇街','村落或社区','入口基准','上批站名','下车站名','停靠线路','站台一步行（米）','站台二步行（米）','检查范围','入口一','入口二','返程一（米）','返程二（米）']]
  const batch8=[reviewed[0]],batch9=[reviewed[0]]
  const failed=[]
  for(const [i,{stop,town,village,ids,scope,options}] of checks.entries()){
   const sides=results[i]
   if(sides.length!==stationSites[stop].length||sides.some(s=>!s)){failed.push(town+village+' '+stop+' '+JSON.stringify(sides));continue}
   const [a,b]=sides
   const table=checks[i].added?batch9:scope?batch8:reviewed
   table.push([town,village,options?.[0].id??ids[0]??(checks[i].added?'村口门楼':'聚落参考点'),previous.get(town+village)?.[4]??'',stop,linesAt(stop).map(l=>l.id).join('、'),
    a.out,b?.out??'',scope??(!ids.length?'游戏村口接驳场':b?'两侧站台':'往返共用站台'),a.id,b?.id??'',a.back,b?.back??''])
  }
  assert.deepEqual(failed,[])
  assert.equal(reviewed.length,124)
  assert.equal(batch8.length,111)
  assert.equal(batch9.length,194)
  assert.equal(results.flat().length,452+2*ninth.length-courtRows.length)
  for(const {stop,access} of additions){
   const sides=stops.filter(s=>s.name===stop)
   assert.equal(sides.length,2)
   for(const s of sides)assert.ok(await p.evaluate(({entry,door})=>{
    const q=window.quanzhou
    return [[entry,door],[door,entry]].every(([a,b])=>{
     const r=q.routeBetween(a,b)
     return r.ok&&!r.ferries?.length&&r.distance<=800&&q.inspectPath(r.path,.25).ok
    })
   },{entry:access.entry,door:s.door}),stop)
  }
  for(const {stop,access,town} of extras){
   const street=byId.get(access.id)
   assert.equal(street?.town,town)
   const pair=stops.filter(s=>s.name===stop)
   assert.equal(pair.length,2)
   for(const platform of pair)assert.ok(await approach(candidates([street],[platform])),stop)
  }
  console.log('Checked',villageRoads.size*2,'platforms with village road entrances, including both walking directions')
  console.log('Verified',checks.length,'villages,',results.flat().length*2,'walks, longest',Math.max(...results.flat().flatMap(r=>[r.out,r.back])),'m')
  const towns=Object.groupBy(entrances,e=>e.district+e.town)
  assert.equal(Object.keys(towns).length,100)
  const rows=[['区县与镇街','样本站名','下车点 X','下车点 Z','目标街道','街段编号','步行距离（米，向上取整）','检查结果']]
  for(const [town,streets] of Object.entries(towns)){
   const walk=await approach(candidates(streets,platforms))
   assert.ok(walk,'No access to '+town+' within 800 m')
   const {name,door,street,metres}=walk
   rows.push([town,name,...door.map(n=>n.toFixed(2)),street.name,street.id,metres,'通过'])
  }
  if(process.argv.includes('--write-access')){
   for(const [file,table] of [['镇街步行接入',rows],['第九批村居步行复核',batch9]]){
    const csv=table.map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')
    await writeFile('tests/bus/'+file+'.csv','\uFEFF'+csv+'\r\n')
   }
  }
  console.log('Verified town access for '+(rows.length-1)+' towns')
 }
 let starts=0
 const start=async (hash='')=>{
  probe.stage('start '+(++starts))
  await p.goto(game+hash,{waitUntil:'domcontentloaded'})
  await p.waitForFunction(()=>window.quanzhou&&document.querySelector('#loading')===null)
  const audit=await p.evaluate(ids=>{
   const q=window.quanzhou,ps=q.bus.platforms
   const distances=ids.map(({id})=>{
    const {x,z}=q.landingPlace(id)
    return Math.min(...ps.map(s=>Math.hypot(s.door[0]-x,s.door[1]-z)))
   })
   return {world:q.worldSummary,count:ps.length,shelters:ps.filter(p=>p.shelter).length,dual:ps.filter(p=>p.shelter&&p.directory).length,names:ps.map(p=>p.name),
    places:ids.length,worst:Math.ceil(Math.max(...distances)),
    blocked:ps.filter(s=>!q.isWalkable(...s.door)||q.probePoint(...s.door).blocked||!Number.isFinite(q.floorAt(...s.door)))}
  },places)
  const missing=stopNames.filter(s=>audit.names.filter(n=>n===s).length!==stationSites[s].length)
  console.log('百镇漫游',JSON.stringify({...audit,names:undefined,missing}))
  assert.deepEqual([audit.world.towns,audit.world.streets,audit.world.ferries],[100,16012,2])
  assert.deepEqual([audit.count,audit.shelters,audit.dual],[1524,1512,1512])
  assert.ok(audit.worst<=800)
  assert.deepEqual(missing,[]);assert.deepEqual(audit.blocked,[])
  const slopes=await p.evaluate(names=>{
   const q=window.quanzhou,heights=q.terrain.at
   return q.bus.platforms.flatMap(({name,x,z,heading,door,span,directory})=>{
    const c=Math.cos(heading),s=Math.sin(heading),base=heights(x,z)
    const court=names.includes(name)
    const corners=court?[[-21,-17],[32,-17],[-21,32],[32,32],[13,9],[2,-2]]:
     [span?.2-span:-1.25,0,directory?directory+1.01:2.57].flatMap(a=>[[a,-1],[a,.75]])
    const rise=Math.max(...corners.map(([u,v])=>Math.abs(heights(x+u*c-v*s,z+u*s+v*c)-base)))
    const gap=Math.abs(heights(...door)-base)
    return rise>(court?.001:.24)||gap>(court?.001:.12)?[{name,rise,gap}]:[]
   })
  },[...villageStops.keys()])
  assert.deepEqual(slopes,[])
  await probe.sample('ready '+starts)
  probe.write('gpu',{gpuPid:await gpuPid()})
 }
 await start()
 await verifyWalks()
 await key('o')
 await p.waitForSelector('#busPanel[open]')
 await snap('browse')
 const unmatched=await p.evaluate(places=>{
  const field=document.querySelector('#busPanel input')
  const search=value=>{field.value=value;field.dispatchEvent(new Event('input',{bubbles:true}))}
  const missing=places.filter(({name})=>{search(name);return !document.querySelector('[data-bus-stop]')})
  search('')
  return missing
 },places)
 assert.deepEqual(unmatched,[])
 const searchVillages=(selector,items)=>p.evaluate(({selector,items})=>{
  const input=document.querySelector(selector)
  const search=value=>{
   input.value=value
   input.dispatchEvent(new Event('input',{bubbles:true}))
  }
  const missing=[]
  for(const {town,village,stop} of items){
   for(const value of [town+village,village]){
    search(value)
    const names=selector.startsWith('#bus')?[...document.querySelectorAll('[data-bus-stop]')].map(el=>el.dataset.busStop):
     [...document.querySelectorAll('.ex-list [data-id^="bus:"]')].map(el=>el.dataset.id.slice(4))
    if(!names.includes(stop)||value===town+village&&names[0]!==stop)missing.push({value,stop,names})
   }
  }
  search('')
  return missing
 },{selector,items})
 assert.deepEqual(await searchVillages('#busPanel input',targets),[])
 await choose('钟楼')
 await click('[data-bus-action="navigate"]')
 const nav=await p.evaluate(()=>window.quanzhou.state.waypoint?.id)
 assert.equal(nav,'bus:钟楼')
 assert.equal(await p.evaluate(()=>window.quanzhou.state.navOk),true)
 if(!(await p.evaluate(()=>window.quanzhou.state.explorer)))await key('m')
 await click('[data-group="公交"]')
 assert.equal(await p.locator('.ex-list [data-id^="bus:"]').count(),stopNames.length)
 assert.deepEqual(await searchVillages('#explorer .ex-search input',targets),[])
 for(const group of lineGroups){
  await click('[data-network="'+group+'"]')
  const subset=lines.filter(l=>matchesLine(l,group))
  assert.equal(await p.locator('[data-line]:visible').count(),subset.length)
  assert.equal(await p.locator('.ex-list [data-id^="bus:"]').count(),new Set(subset.flatMap(l=>l.stops)).size)
 }
 await click('[data-network="市区"]')
 await click('[data-line="21路"]')
 await snap('map')
 await click('.ex-list [data-id="bus:钟楼"]')
 await click('.ex-card [data-action=walk]')
 await arrival('钟楼')
 await p.waitForTimeout(500)
 await snap('clock')
 await key('Enter')
 await choose('闽台缘博物馆')
 await choosePlan('西湖公园换乘')
 await snap('plan')
 await ok()
 await waitRide(.1)
 assert.equal((await bus()).current.line.id,'21路')
 await key('m')
 await key('e')
 await waitRide(2.8)
 await snap('lake')
 console.log('Mid-ride',await p.evaluate(()=>[window.quanzhou.bus.time,window.quanzhou.bus.sound]))
 await arrival('西湖公园')
 assert.equal((await bus()).transfer[0].line.id,'旅游5路')
 await snap('change')
 await key('Enter')
 await p.waitForSelector('[data-bus-action=ride]')
 assert.match(await p.locator('[data-bus-action=ride]').innerText(),/继续/)
 await ok()
 await waitRide(.5)
 await key('Space')
 await arrival('闽台缘博物馆')
 await snap('museum')
 await click('#busNearby')
 await click('[data-bus-tab=lines]')
 await click('[data-bus-line="旅游5路"]')
 await click('[data-bus-action=reverse]')
 await click('[data-bus-node="开元寺西门"]')
 await ok()
 await waitRide(.3)
 await click('[data-skip]')
 await arrival('开元寺西门')
 await key('m')
 await click('[data-group="公交"]')
 await snap('network')
 await key('Escape')
 console.log('Transfers, skips, return and station interaction passed')
 await board('钟楼')
 await choose('崇武公交站')
 await snap('to-chongwu')
 for(const [id,name] of [['21路','海关大楼'],['东西快线','崇武公交站']]){
  await ok();await waitRide(.1)
  assert.equal((await bus()).current.line.id,id)
  await key('Space');await arrival(name)
  if(name!=='崇武公交站'){
   await key('Enter')
   assert.match(await p.locator('[data-bus-action=ride]').innerText(),/继续/)
  }
 }
 await board('南安客运中心站');await choose('华美村');await ok();await waitRide(.2)
 await key('x');await click('[data-exit="诗山车站"]');await waitRide(.2)
 await key('Space');await arrival('诗山车站')
 assert.deepEqual((await bus()).transfer,[])
 console.log('Regional transfers and early alighting passed')
 await board('文化宫');await choose('福厦高铁泉州东站');await ok();await waitRide(.2)
 assert.equal((await bus()).current.line.id,'K501路')
 await key('x');await click('[data-exit="泉州行政中心"]');await waitRide(.2)
 await key('Space');await arrival('泉州行政中心')
 await board('惠安动车站');await choose('峰尾诚峰一级渔港码头');await choosePlan('惠安K16路')
 await ok();await waitRide(.1)
 assert.equal((await bus()).current.line.id,'惠安K16路')
 await key('Space');await arrival('泉港六中')
 assert.equal((await bus()).transfer[0].line.id,'泉港6路')
 await key('Enter');await ok();await waitRide(.1)
 await key('Space');await arrival('峰尾诚峰一级渔港码头')
 console.log('K501 intermediate stop and K16 to 泉港6路 passed')
 await board('钟楼')
 await p.locator('#busPanel input').fill('十洲城')
 assert.equal(await p.locator('[data-bus-stop]').count(),2)
 await choose('市井十洲城');await choosePlan('蟳埔菜市换乘');await ok();await waitRide(.1)
 await key('Space');await arrival('蟳埔菜市')
 assert.equal((await bus()).transfer[0].line.id,'蟳埔微公交')
 await key('Enter');await ok();await waitRide(.1)
 await key('Space');await arrival('市井十洲城')
 await board('福厦高铁泉州南站');await choose('梧林传统村落');await ok();await waitRide(.2)
 assert.equal((await bus()).scene.retro,true)
 assert.equal((await bus()).scene.area,'old')
 await key('Space');await arrival('梧林传统村落')
 console.log('Donghai transfer and Wulin sightseeing service passed')
 await board('钟楼');await choose('龟山湾旅游区');await ok();await waitRide(.1)
 await key('Space');await arrival('玉坂村口')
 assert.equal((await bus()).transfer[0].line.id,'707路')
 await key('Enter');await ok();await waitRide(.2)
 await key('x');await click('[data-exit="玉沙湾公园"]');await waitRide(.1)
 assert.equal((await bus()).scene.area,'coast')
 await key('Space');await arrival('玉沙湾公园')
 assert.deepEqual((await bus()).transfer,[])
 await board('中国水暖城');await choose('眉山乡政府');await ok();await waitRide(.1)
 assert.equal((await bus()).scene.area,'hills')
 await key('Space');await arrival('眉山乡政府')
 console.log('707 transfer, early alighting and Nanan hill service passed')
 await board('福厦铁路泉州站');await choose('洪梅镇政府');await choosePlan('K208路');await ok();await waitRide(.1)
 assert.equal((await bus()).current.line.id,'K208路')
 await key('Space');await arrival('素雅工业区')
 assert.equal((await bus()).transfer[0].line.id,'虹山快线')
 await key('Enter');await ok();await waitRide(.1)
 await key('Space');await arrival('洪梅镇政府')
 await board('梅山汽车站');await choose('乐峰街');await choosePlan('南安乐峰班线')
 await ok();await waitRide(.1)
 assert.equal((await bus()).current.line.id,'南安乐峰班线')
 await key('Space');await arrival('乐峰街')
 await key('Enter');await choose('向阳乡政府');await ok();await waitRide(.1)
 assert.equal((await bus()).current.line.id,'南安向阳班线')
 assert.equal((await bus()).scene.area,'hills')
 await key('x');await click('[data-exit="乐峰北"]');await waitRide(.1)
 await key('Space');await arrival('乐峰北')
 assert.deepEqual((await bus()).transfer,[])
 console.log('K208 to Hongmei and Nanan rural transfers passed')
 await board('钟楼');await choose('九日山');await ok();await waitRide(.1)
 await key('Space');await arrival('泉州木偶剧院')
 assert.equal((await bus()).transfer[0].line.id,'旅游7路')
 await key('Enter');await ok();await waitRide(.1)
 await key('Space');await arrival('九日山')
 await board('崇武公交站');await choose('大岞惠女民俗风情园');await ok();await waitRide(.1)
 assert.equal((await bus()).current.line.id,'惠安221路')
 await key('x');await click('[data-exit="大岞村"]');await waitRide(.1)
 await key('Space');await arrival('大岞村')
 assert.deepEqual((await bus()).transfer,[])
 console.log('Scenic transfer and early village stop passed')
 await board('南安客运中心站')
 await p.locator('#busPanel input').fill('园内村')
 assert.equal(await p.locator('[data-bus-stop]').count(),2)
 await p.locator('#busPanel input').fill('省新镇园内村')
 assert.equal(await p.locator('[data-bus-stop]').getAttribute('data-bus-stop'),'省新园内村路口')
 await p.locator('#busPanel input').fill('眉山乡太山村')
 await choose('太山村');await choosePlan('南安117路');await ok();await waitRide(.1)
 assert.equal((await bus()).current.line.id,'南安117路')
 await key('Space');await arrival('天山村委会')
 assert.equal((await bus()).transfer[0].line.id,'眉山接驳')
 await key('Enter');await ok();await waitRide(.1);await key('Space');await arrival('太山村')
 await board('向阳乡政府');await click('[data-bus-tab=lines]');await click('[data-bus-line="向阳接驳"]');await click('[data-bus-node="杏田村"]');await ok();await waitRide(.1)
 await key('x');await click('[data-exit="马迹村"]');await waitRide(.1)
 await key('Space');await arrival('马迹村')
 assert.deepEqual((await bus()).transfer,[])
 console.log('Nanan village search, onward travel and intermediate alighting passed')
 await board('钱山村');await choose('文山村');await ok();await waitRide(.1)
 assert.equal((await bus()).current.line.id,'南湖接驳')
 await key('Space');await arrival('文山村')
 await key('Enter');await click('[data-bus-action=village]')
 await click('.ex-card [data-action=village0]')
 const gate=await p.evaluate(()=>{const s=window.quanzhou.state;return [s.navOk,s.waypoint?.door,Math.ceil(s.navDistance)]})
 assert.deepEqual(gate,[true,villageStops.get('文山村').gate,24])
 await key('Enter');await choose('钱山村');await ok();await waitRide(.1)
 await key('Space');await arrival('钱山村')
 console.log('Village court, gate navigation and return journey passed')
 await board('钟楼')
 await p.locator('#busPanel input').fill('五店市')
 await choose('五店市东（石鼓庙）')
 await choosePlan('关帝庙、华洲换乘')
 await snap('wudian')
 assert.ok(await p.evaluate(()=>document.querySelector('.bp-arrival').getBoundingClientRect().bottom<=document.querySelector('.bp-detail').getBoundingClientRect().bottom))
 for(const [id,name] of [['21路','关帝庙'],['K603路','华洲'],['青阳快线','五店市东（石鼓庙）']]){
  await ok();await waitRide(.1)
  assert.equal((await bus()).current.line.id,id)
  await key('Space');await arrival(name)
  if(id!=='青阳快线'){
   await key('Enter')
   assert.match(await p.locator('[data-bus-action=ride]').innerText(),/继续/)
  }
 }
 // Pick an earlier stop before leaving. Keep the user's selected service.
 await board('钟楼');await choose('泉州师院')
 await click('.bp-journey summary');await click('[data-via="关帝庙"]')
 assert.equal(await p.locator('.bp-arrival strong').innerText(),'关帝庙')
 await ok();await waitRide(.1)
 assert.equal((await bus()).current.line.id,'21路')
 await key('Space');await arrival('关帝庙')
 // Pause a trip with a planned transfer. A change of destination must
 // replace the boards and must not offer the previous connection.
 await board('钟楼');await choose('五店市东（石鼓庙）')
 await choosePlan('关帝庙、华洲换乘')
 await ok();await waitRide(.2)
 await key('x');await p.waitForSelector('#brSelect[open]')
 const paused=await bus()
 assert.equal(paused.status,'choosing');assert.equal(paused.sound,false)
 await p.waitForTimeout(300)
 assert.equal((await bus()).time,paused.time)
 await key('Escape');await waitRide(paused.time+.15)
 await click('[data-ride-stops]');await click('[data-exit="承天寺"]')
 await waitRide(.2);assert.equal((await bus()).scene.to,'承天寺')
 await key('Space');await arrival('承天寺')
 assert.deepEqual((await bus()).transfer,[])
 // Dwell at an intermediate station, then stay on the same bus or alight.
 await board('钟楼');await choose('西湖公园');await click('[data-bus-action=local]')
 await p.waitForFunction(()=>window.quanzhou.bus.status==='stopped')
 assert.equal((await bus()).current.to,'医大二院鲤城院区')
 await snap('dwell')
 await click('[data-continue]');await waitRide(.15);await key('Space')
 assert.equal((await bus()).status,'stopped')
 await click('[data-alight]');await arrival('华侨新村')
 await board('钟楼');await choose('西湖公园');await click('[data-bus-action=local]')
 await waitRide(.1);await key('Space');await click('[data-express]')
 await waitRide(.1);await key('Space');await arrival('西湖公园')
 // A one-way loop is still selectable across its list boundary.
 await board('金洲街');await choose('甲第巷口');await ok();await waitRide(.1)
 await key('x');await click('[data-exit="源和堂1916"]');await waitRide(.2)
 await key('Space');await arrival('源和堂1916')
 console.log('Early alighting, pause, local stops, express return and loop passed')
 await board('惠安动车站');await choose('霞峰村')
 await snap('express-transfer')
 await ok();await waitRide(.1)
 assert.equal((await bus()).current.line.id,'惠南快线')
 await key('Space');await arrival('罗东镇区')
 assert.equal((await bus()).transfer[0].line.id,'洪梅接驳')
 await key('Enter');await ok();await waitRide(.1);await key('Space');await arrival('霞峰村')
 await board('石井客运站');await choose('泉港行政中心');await ok();await waitRide(.1)
 assert.equal((await bus()).current.line.id,'环湾快线')
 await key('x');await click('[data-exit="惠安汽车南站"]');await waitRide(.1)
 await key('Space');await arrival('惠安汽车南站')
 assert.deepEqual((await bus()).transfer,[])
 console.log('Express transfers, mid-trip alighting and new interchange passed')
 await board('格头村');await choose('晋江博物馆');await snap('dongtian-plan')
 await ok();await waitRide(.1)
 assert.equal((await bus()).current.line.id,'东田山乡接驳')
 await key('Space');await arrival('南安客运中心站')
 assert.equal((await bus()).transfer[0].line.id,'青阳快线')
 await key('Enter');await ok();await waitRide(.1);await key('Space');await arrival('晋江博物馆')
 await board('西坑村');await choose('南安客运中心站');await ok();await waitRide(.1)
 await key('x');await click('[data-exit="东田美洋小学"]');await waitRide(.1)
 await key('Space');await arrival('东田美洋小学')
 assert.deepEqual((await bus()).transfer,[])
 await key('Enter');await choose('雪峰村');await ok();await waitRide(.1)
 await key('Space');await arrival('雪峰村')
 console.log('Dongtian villages, school alighting and direct return passed')
 let completed=0
 for(const [index,line] of lines.entries()){
  // Refresh the WebGL context periodically during the full network sweep.
  if(index===0||(!continuous&&index%48===0)){
   probe.stage('reload after '+index)
   await p.goto('about:blank')
   await start()
  }
  const label=(index+1)+' '+line.id
  probe.stage(label)
  const from=line.loop?line.stops.at(-1):line.stops[0],to=line.loop?line.stops[0]:line.stops.at(-1)
  await board(from)
  await click('[data-bus-tab=lines]')
  await click('[data-bus-line="'+line.id+'"]')
  assert.equal(await p.locator('[data-bus-action=reverse]').count(),line.loop?0:1)
  await click('[data-bus-node="'+to+'"]')
  await ok();await waitRide(.1)
  assert.equal((await bus()).current.line.id,line.id)
  await probe.sample(label+' ride')
  await key('Space');await arrival(to)
  await probe.sample(label+' arrived')
  completed++
  console.log('Verified line',line.id,from,to)
 }
 assert.equal(completed,201)
 assert.equal(starts,continuous?2:6)
 probe.stage('return trips')
 for(const [from,to,id] of [['钟楼','蟳埔菜市','旅游1路'],['钟楼','洛阳桥（桥南）','旅游4路'],['福厦铁路泉州站','华侨大学','203路'],['关帝庙','安平桥公园','K608路']]){
  await board(from);await choose(to);await ok();await waitRide(.2)
  assert.equal((await bus()).current.line.id,id)
  if(to==='蟳埔菜市'){
   await waitRide(2.86);await snap('retro')
   await key('k');assert.equal((await bus()).sound,false);await key('k')
  }
  if((await bus()).current)await key('Space')
  await arrival(to)
  console.log('Arrived',id,to)
 }
 await key('p')
 await p.waitForFunction(()=>window.quanzhou.state.photo)
 await key('p')
 await key('e')
 await p.waitForFunction(()=>window.quanzhou.motion.mode==='ride')
 await start()
 await key('o')
 await p.waitForSelector('#busPanel[open]')
 await p.setViewportSize({width:390,height:844})
 probe.stage('390x844')
 await p.locator('#busPanel input').fill('西街')
 await choose('钟楼')
 await snap('mobile')
 await click('[data-bus-action=locate]')
 await click('.ex-card [data-action=walk]')
 await arrival('钟楼')
 await snap('mobile-station')
 await key('n');await key('n');await key('b')
 await key('Enter');await choose('洛阳桥（桥南）')
 await snap('mobile-ride')
 await ok()
 await waitRide(.2)
 const state=await p.evaluate(()=>window.quanzhou.state)
 assert.ok(state.wet&&state.hour>=19)
 await key('Space')
 await arrival('洛阳桥（桥南）')
 await key('Enter');await choose('钟楼');await ok();await waitRide(.1)
 await click('[data-ride-stops]');await snap('mobile-pick')
 await click('[data-exit="华侨大学"]');await waitRide(.1);await click('[data-skip]')
 await arrival('华侨大学')
 await probe.sample('mobile return')
 await p.setViewportSize({width:1280,height:720})
 await p.goto('about:blank')
 await p.goto(pathToFileURL(shortcut).href,{waitUntil:'commit'})
 await p.waitForFunction(()=>window.quanzhou?.bus.nearby==='钟楼')
 await p.mouse.click(200,373)
 await p.waitForSelector('#busPanel[open]')
 await key('Escape')
 await p.mouse.click(638,464)
 assert.ok(!(await bus()).opened,'bench must not trigger boarding')
 await p.mouse.click(817,338)
 await p.waitForSelector('#busPanel[open]')
 await key('Escape')
 assert.ok(!(await bus()).opened)
 await key('m')
 await click('[data-group="公交"]')
 await snap('network')
 await key('Escape')
 await probe.sample('shortcut')
 assert.deepEqual(errors,[])
 probe.write('passed',{completed,continuous,starts,errors})
 console.log('Offline transit passed on desktop and mobile')
}finally{await browser.close()}
