import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const read=async n=>JSON.parse(await readFile(new URL(n+'.json',import.meta.url),'utf8'))
export async function extensions({rows,src,check,join,distance}){
 const meta=await read('../../expansion/region5/roadMeta')
 const legacy=await read('../../src/roadRouterLinks')
 const north=process.argv.includes('--north'),last=process.argv.includes('--last')
 rows.push(...legacy.filter(r=>last?!r.id.startsWith('network:q5-valley-'):north?!r.id.startsWith('network:q5-north-'):!r.id.startsWith('network:q5-')))
 assert.equal(rows.length,last?34:north?27:19)
 const links=[]
 function store(slug,points,source,ways){
  const id='network:q5-'+slug
  const streetIds=src.corridors.filter(r=>ways.includes(r.wayId)).map(r=>r.id)
  if(!points||points.length<2||check(points)){
   console.log('unresolved',id,points&&check(points));return
  }
  const length=points.slice(1).reduce((n,p,i)=>n+distance(points[i],p),0)
  const row={id,points,width:1.2,source,streetIds,ways}
  links.push(row);console.log(id,Math.round(length),streetIds.length)
 }
 if(north){
  const list=await read('dry')
  const latest=await read('latest')
  list.push(...latest.filter(r=>r.g===405))
  const sectors={541:'涂岭 · 实有高架下方地面',548:'山腰 · 同岸住宅街',618:'马甲 · 山间支路',559:'涂岭 · 山间支路',562:'界山 · 山间支路',405:'官桥 · 住宅街'}
  for(const {g,candidates} of list){
   if(!sectors[g])continue
   let found=false
   for(const {a,b,h,ways=[]} of candidates){
    const path=join([a,b])
    if(!path)continue
    store('north-'+g+'-'+(h??'main'),path,sectors[g]+' · 连接实绘道路的场景地面步道，现实通行待核。',ways)
    found=true
    break
   }
   if(!found)console.log('no ground',g)
  }
  rows.push(...links)
  return
 }
 // G355 consists of two-lane, two-way segments here, not an expressway.
 // The strips follow the dry edge of its surveyed 6.5 m pavement. The route
 // between these strips uses the existing tertiary street, not a new span.
 const shoulders=last?[[198707068,0,12,360148501]]:[[360152252,65,98,635112408],[759249709,3,40,635108431]]
 for(const [way,first,final,adjacent] of shoulders){
  const i=meta.findIndex(m=>m.wayId===way),r=meta[i]
  assert(r.ref==='G355;S206'&&r.highway==='trunk'&&r.oneway==='no'&&!r.motorroad&&!r.foot&&!r.access&&!r.tunnel&&!r.bridge)
  const [w,,bridge,path]=src.area.roads[10951+i]
  assert(w===6.5&&!bridge)
  const axis=path.slice(first,final+1)
  for(const side of [1,-1]){
   const points=[axis[0]]
   for(let j=0;j<axis.length;j++){
    const p=axis[j],a=axis[Math.max(j-1,0)],b=axis[Math.min(j+1,axis.length-1)]
    const ratio=side*(w/2-.85)/distance(a,b)
    points.push([p[0]-(b[1]-a[1])*ratio,p[1]+(b[0]-a[0])*ratio])
   }
   points.push(axis.at(-1))
   if(check(points))continue
   store((last?'valley-':'')+'g355-'+way,points,'沿 G355 / S206 双向两车道路缘推估游戏步行线，现实步行条件待核。OSM '+way,[way,last?360148426:360152275,adjacent])
   break
  }
 }
 if(last){
  const {candidates}=(await read('dry')).find(g=>g.g===553)
  for(const {a,b,ways} of candidates){
   const path=join([a,b])
   if(!path)continue
   store('valley-heshi',path,'河市镇 · 沿河流同岸干地推估的游戏联络步道，连接 OSM 360003038 与 1557397334。未核实有现实步道。',ways)
   break
  }
  rows.push(...links)
  return
 }
 const east=[[26297.3,-18528.77],[26405.16,-18580.85]]
 store('shanyao',join(east),'山腰街道 · 从 G228 东侧接点至住宅街的场景地面步道，现实通行待核。',[151874223,1521075499])
 const gaps=await read('physical')
 for(const [g,slug,label] of [[147,'shenhu','深沪港'],[155,'chengdong','城东街道'],[385,'luoshan','罗山街道'],
  [298,'chidian','池店镇'],[42,'chendai','陈埭镇'],[547,'zishan','紫山镇']]){
  const group=gaps.find(r=>r.g===g)
  let path
  for(const {a,b} of group.candidates){
   path=join([a,b])
   if(path)break
  }
  if(!path){console.log('unresolved',label);continue}
  store(slug,path,label+' · 沿两条实绘道路间的干燥场景地面接通，现实通行待核。',[])
  links.at(-1).streetIds=group.targets.filter(id=>!id.startsWith('w'))
 }
 rows.push(...links)
}
