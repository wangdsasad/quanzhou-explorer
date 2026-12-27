// node tools/build-region5-sites.mjs [--check | --write]
// Select both kerbs on the game map. Runtime placement still checks the
// final model and its boarding point against the loaded collision geometry.
// Geography © OpenStreetMap contributors, ODbL (expansion/region5/sources11.json).
import {readFileSync,writeFileSync} from 'node:fs'
import {northAnchors} from './bus-north.mjs'
import {westAnchors} from './bus-west.mjs'
import {southAnchors} from './bus-south.mjs'
import {nananWestAnchors} from './bus-nanan-west.mjs'
import {quangangAnchors} from './bus-quangang.mjs'
import {honglaiAnchors} from './bus-honglai.mjs'
import {nananHillsAnchors} from './bus-nanan-hills.mjs'
import {nananMatouAnchors} from './bus-nanan-matou.mjs'
import {nananNorthAnchors} from './bus-nanan-north.mjs'
import {batch9Anchors,all as batch9} from './bus9-plan.mjs'
import {batch8Anchors,villages} from './bus8-plan.mjs'
import {nananVillageAnchors} from './bus-nanan-villages.mjs'
import {villageAnchors} from './bus-village.mjs'
import {nananSouthAnchors} from './bus-nanan-south.mjs'
import {coastVillageAnchors} from './bus-coast-village.mjs'
import {southVillageAnchors} from './bus-south-village.mjs'
import {eastCoastAnchors} from './bus-east-coast.mjs'
import {shishiAnchors} from './bus-shishi.mjs'
import {qingmengAnchors} from './bus-qingmeng.mjs'
import {donghaiAnchors} from './bus-donghai.mjs'
import {jinjiangExtraAnchors} from './bus-jinjiang-extra.mjs'
import {nananAnchors} from './bus-nanan.mjs'
import {hongshanCoastAnchors} from './bus-hongshan-coast.mjs'
const read=file=>JSON.parse(readFileSync(new URL('../expansion/'+file+'.json',import.meta.url),'utf8'))
// [x,z,preferredRoad?] in game metres. Use a name, ref, index or a pair
// of carriageway IDs for divided streets without region5 road metadata.
// Anchor estimates use the street network and towns.json / settlements.json.
// The rail hubs use the forecourts near the coordinates of 泉州东站 and 惠安站
// (zh.wikipedia.org/wiki/泉州东站 and /wiki/惠安站). 南安客运中心站 is near
// OpenStreetMap node 9910606533. The 183 stop serves the S307 junction.
// 城区旧图没有 roadMeta，指定两侧车道，避免把中央分隔带当站台。
const batch10Anchors={
 '东湖公园':[1120,252,['region:136','region:15']],
 '明湖路口':[1580,1090,['region:233','region:232']],
 '宝洲街中段':[1000,3210,[301,1536]],
 '惠安汽车南站':[18970,-9850,'惠泉南路']
}
// 13路公开站序与东田美洋小学（OSM way 1305971488）附近的双侧路缘。
const batch11Anchors={
 '山西埔边':[-32887,2595,'S213;X305'],
 // 取学校西北的直道，避开对向候车亭后方障碍。
 '东田美洋小学':[-31028,1484,'S213;X305'],
 '东田街中':[-29542,257,'S213;X305']
}
const anchors={
 '洛阳三角牌':[9750,-5080,'G324'],
 '洛阳镇政府':[10460,-4990,'G324'],
 '华光学院':[11340,-5010,'G324'],
 '玉坂村口':[15780,-1600],
 '福厦高铁泉州东站':[18236,-1199,16969],
 '四黄':[-9220,-340,'南环路'],
 '霞美镇政府':[-10400,-2340,'镇府路'],
 '霞美镇政府路口':[-10790,-2000,'南环路'],
 '成辉国际':[-12310,-3250,'滨江大道'],
 '双阳街道办事处':[3450,-8590],
 '智能装备产业园':[1250,-14350],
 '泉州仙公山':[2740,-21690,'X304'],
 '马甲':[3090,-22850,'X304'],
 '罗溪':[1770,-32950,'X304'],
 '东宏路公交首末站':[7410,5930,1560],
 '溪东路口':[16940,-6560,'G324'],
 '大红埔':[18730,-9200],
 '泉港行政中心':[33580,-24200],
 '泉港区大众公交总站':[29170,-23250],
 '泉州客运中心站':[1919,2867,2122],
 '南安职专':[-17600,-4900,'成功街'],
 '南安客运中心站':[-21579,-6177],
 '荆山':[2080,17560,'石泉路'],
 '狮标':[3070,18860,'石泉路'],
 '凤凰城（八卦街）':[3880,19100,'镇中路'],
 '石狮中医院':[4410,18480,'香江路'],
 '闽南理工学院南门':[7440,21030],
 '洛伽寺':[12240,26430,'红塔湾旅游公路'],
 '永宁公交站':[11450,25960,'红塔湾旅游公路'],
 '百崎回族乡':[13110,4050],
 '海丝公园东门':[14010,-1530],
 '东园镇政府':[16660,-275],
 '惠安体育馆':[18870,-10520,'世纪大道'],
 '城北交通枢纽站':[22440,-15590],
 '惠安动车站':[12408,-16110],
 '黄塘镇政府':[11700,-11320],
 // The divided G324 has no pedestrian access to this block. Use the
 // parallel street at the q5-c-9470cece95313bd2 entrance.
 '螺阳镇政府':[19892,-10560,9349],
 '涂寨镇政府':[24240,-7520],
 '山霞镇政府':[29810,-2510],
 '崇武镇政府':[32990,2830],
 '崇武公交站':[34250,3500],
 '省新镇政府':[-20933,-13743],
 '金淘镇政府':[-23624,-22713,'S307'],
 '叶飞故居路口':[-27060,-25060,'S307'],
 '诗山车站':[-30645,-29994,'S206'],
 '凤山寺':[-31650,-29455],
 '蓬华镇政府':[-40272,-31658,'X347'],
 '华美村':[-40604,-32308,'X347'],
 // Use the street by the entrance, since the through road has no foot access.
 '黎明大学':[4419,3169,1935],
 '泉州行政中心':[8700,4300,559],
 '海星小区':[9200,3450,[3717,8463]],
 '上埔村':[11280,1370,'东西大道'],
 '海丝生态公园东一区':[13230,1350,9589],
 ...westAnchors,
 ...southAnchors,
 ...northAnchors,
 ...donghaiAnchors,
 ...jinjiangExtraAnchors,
 ...nananAnchors,
 ...hongshanCoastAnchors,
 ...qingmengAnchors,
 ...eastCoastAnchors,
 ...shishiAnchors,
 ...nananWestAnchors,
 ...quangangAnchors,
 ...honglaiAnchors,
 ...nananHillsAnchors,
 ...nananMatouAnchors,
 ...nananNorthAnchors,
 ...villageAnchors,
 ...nananSouthAnchors,
 ...coastVillageAnchors,
 ...southVillageAnchors,
 ...nananVillageAnchors(read('region5/corridors')),
 ...batch8Anchors,
 ...batch9Anchors,
 ...batch10Anchors,
 ...batch11Anchors
}
const scene=read('world/sceneGeometry'),geo=read('geo/base'),outer=read('region5/base')
const meta=new Map(read('region5/roadMeta').map(r=>[r.baseIndex,r]))
const trees=[...geo.trees,...outer.trees]
const entries=['fz','lc','jn','js','region5'].flatMap(d=>read(d+'/corridors').map(c=>c.entry))
const dist=([x,z],[a,b])=>Math.hypot(x-a,z-b)
const point=({a:[x,z],c,s},u,v=0)=>[x+c*u-s*v,z+s*u+c*v]
const along=({a:[x,z],c,s},[u,v])=>(u-x)*c+(v-z)*s
const clamp=(t,lo,hi)=>Math.min(hi,Math.max(lo,t))
const separation=(seg,p)=>dist(p,point(seg,clamp(along(seg,p),0,seg.len)))
const axes=[]
const namedRoads=new Set(Object.values(anchors).flatMap(a=>a[2]??[]))
for(const {id,width,points} of scene.roads){
 const idx=id.startsWith('base:')?Number(id.slice(5)):id,tag=meta.get(idx)
 if(typeof idx==='string'&&!namedRoads.has(idx))continue
 // Legacy streets lack roadMeta. Allow those kerbs only by explicit ID.
 const ok=tag?!tag.bridge&&!tag.tunnel&&tag.layer==='0'&&
  /^(primary|secondary|tertiary|residential|unclassified|trunk)$/.test(tag.highway)&&
  !['private','no'].includes(tag.access)&&tag.motorroad!=='yes':false
 // A reverse one-way (e.g. 伍鸿路) carries traffic against the stored
 // geometry. Orient the tangent before choosing the right-hand curb.
 const reversed=tag?.oneway==='-1'
 const split=reversed||tag?.oneway==='yes'
 for(let j=1;j<points.length;j++){
  const a=points[reversed?j:j-1],b=points[reversed?j-1:j],len=dist(a,b)
  if(len<.1)continue
  axes.push({idx,width,tag,ok,split,a,b,len,c:(b[0]-a[0])/len,s:(b[1]-a[1])/len})
 }
}
function poly(ring){
 let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity
 for(const [x,z] of ring){
  x0=Math.min(x,x0);x1=Math.max(x,x1);z0=Math.min(z,z0);z1=Math.max(z,z1)
 }
 return {x0,x1,z0,z1,ring}
}
const solid=[...scene.buildings.map(b=>poly(b.ring)),
 ...[...geo.water,...outer.water].map(([ring,...holes])=>({...poly(ring),holes}))]
const near=({x0,x1,z0,z1},[x,z],m)=>x>=x0-m&&x<=x1+m&&z>=z0-m&&z<=z1+m
function inside(p,[x,z]){
 let hit=false
 for(let i=0,j=p.length-1;i<p.length;j=i++){
  const [a,b]=p[i],[c,d]=p[j]
  if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit
 }
 return hit
}
// Water polygons can enclose dry land, including streets near 凤池西路.
function contains(o,p){
 return inside(o.ring,p)&&!o.holes?.some(r=>inside(r,p))
}
const reserved=[]
function choose(name,target){
 const local=Object.hasOwn(batch8Anchors,name)||Object.hasOwn(batch9Anchors,name)||Object.hasOwn(batch10Anchors,name)||Object.hasOwn(batch11Anchors,name)
 const [x,z,prefer]=target
 const roads=axes.filter(({a,b})=>Math.min(a[0],b[0])<x+900&&Math.max(a[0],b[0])>x-900&&Math.min(a[1],b[1])<z+900&&Math.max(a[1],b[1])>z-900)
 const obstacles=solid.filter(p=>near(p,target,900)),objects=[...entries,...trees].filter(p=>dist(p,target)<900)
 const ids=Array.isArray(prefer)?prefer:[prefer]
 // 长富村只在已核对的地面支路设小型接驳，旁边的步道只供步行。
 const narrow=r=>name==='长富村'&&r.idx===15280&&r.tag?.wayId===1064566634&&r.tag.walkable&&
   r.tag.layer==='0'&&!r.tag.bridge&&!r.tag.tunnel&&r.width>=4
 const candidates=roads.filter(r=>((r.ok||(!r.tag&&ids.includes(r.idx)))&&r.width>=5||narrow(r))&&r.len>15&&separation(r,target)<800)
  .map(r=>!r.tag&&ids.length>1?{...r,split:true}:r)
 const samples=[]
 for(const r of candidates){
  const t=clamp(along(r,target),7,r.len-7)
  for(let n=-10;n<=10;n++){
   const u=t+n*8
   if(u<7||u>r.len-7)continue
   const p=point(r,u)
   const preferRoad=ids.includes(r.idx)||prefer===r.tag?.name||prefer===r.tag?.ref
   // Prefer a matching main street to a parallel service road or narrow alley.
   const score=dist(p,target)+(prefer!==undefined&&!preferRoad?380:0)+(r.width<7?(local?24:140):0)
   samples.push({r,u,p,score})
  }
 }
 function place(r,u,sign){
  const center=point(r,u),offset=r.width/2+1.25
  const curb=point(r,u,offset*sign)
  if(local&&reserved.some(o=>dist(o,curb)<32))return
  const clear=obstacles.filter(o=>near(o,curb,15))
  // Reserve the 6 m on each side needed by the shelter and separate display.
  const onRoad=roads.some(other=>other.idx!==r.idx&&
    separation(other,curb)<other.width/2+Math.abs(other.s*r.c-other.c*r.s)*6+.65)
  if(onRoad||objects.some(p=>dist(p,curb)<7))return
  for(const o of clear){
   if(contains(o,curb)||contains(o,center))return
   for(const ring of [o.ring,...o.holes??[]]){
    for(const [a,b] of ring)if(Math.hypot(curb[0]-a,curb[1]-b)<6.5)return
   }
   for(const i of [-6,-4,-2,0,2,4,6]){
    if([0,offset-2,offset+2].some(j=>contains(o,point(r,u+i,j*sign))))return
   }
  }
  return [...center.map(v=>+v.toFixed(2)),+Math.atan2(r.s*sign,r.c*sign).toFixed(5),+offset.toFixed(2)]
 }
 for(const {r,u,p} of samples.sort((a,b)=>a.score-b.score)){
  const a=place(r,u,1)
  if(!a)continue
  if(!r.split){
   const b=place(r,u,-1)
   if(b)return [[a,b],r,r]
  }else{
   // On a divided road the opposing curb must be beyond the median.
   const reverse=candidates.filter(o=>o.split&&o.c*r.c+o.s*r.s<-.96&&separation(o,p)<46)
   for(const o of reverse.sort((a,b)=>separation(a,p)-separation(b,p))){
    const v=clamp(along(o,p),7,o.len-7)
    const [ex,ez]=point(o,v)
    if((ez-p[1])*r.c-(ex-p[0])*r.s>-2)continue
    const b=place(o,v,1)
    if(b)return [[a,b],r,o]
   }
  }
 }
 throw Error('未找到合适的双向站台 '+name)
}

const out=["import type {Site} from './stationSites'","",
 "// 游戏近似站位，按合并底图道路选址。非实地站牌坐标。道路 © OpenStreetMap contributors，ODbL 1.0。",
 "// 由 node tools/build-region5-sites.mjs --write 生成，注释为 sceneGeometry 道路编号。",
 "export const region5Sites:Record<string,Site[]>={"]
let errors=0
for(const [name,target] of Object.entries(anchors)){
 try{
  const [pair,a,b]=choose(name,target)
  // 坵洋村是接驳终点，对向车道回到原村口要走约2公里。上下客共用村口一侧。
  const sites=name==='坵洋村'?pair.filter((_,i)=>[a,b][i].idx===9159):pair
  if(name==='坵洋村'&&sites.length!==1)throw Error('请复查坵洋村的路侧')
  const ref=sites.length===1?9159:a.idx===b.idx?a.idx:a.idx+' / '+b.idx
  const curbs=sites.map(([x,z,h,d])=>[x-Math.sin(h)*d,z+Math.cos(h)*d])
  reserved.push(...curbs)
  const toStreet=Math.max(...curbs.map(p=>Math.min(...entries.map(q=>dist(p,q)))))
  const village=[...villages,...batch9].find(r=>r.stop===name&&r.access.roadId)
  if(village&&curbs.some(p=>dist(p,village.access.entry)>800))throw Error(name+' 距村道入口过远')
  if(!village&&toStreet>800)console.warn(name+' 站位距最近街段入口超过 800 米，请核对步行接驳')
  console.log(name,sites[0].slice(0,2).join(','),a.tag?.name||a.tag?.ref||a.tag?.highway||'-',ref,'距街段入口',Math.round(toStreet)+' 米')
  const prefix=typeof a.idx==='number'?'base ':''
  out.push('  '+JSON.stringify(name)+':'+JSON.stringify(sites)+', // '+prefix+ref)
 }catch(e){console.error(e.message);errors++}
}
if(errors)throw Error('未完成 '+errors+' 处选址')
out.push('}','')
const destination=new URL('../src/transit/region5Sites.ts',import.meta.url)
if(process.argv.includes('--check')){
 if(readFileSync(destination,'utf8').replaceAll('\r\n','\n')!==out.join('\n'))throw Error('站台生成结果已变化，请复核后再更新')
}else if(process.argv.includes('--write'))writeFileSync(destination,out.join('\n'))
