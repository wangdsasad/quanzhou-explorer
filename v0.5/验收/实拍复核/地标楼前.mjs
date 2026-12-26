import {browser,read,save,next} from './浏览器.mjs'
const rows=await read('../../expansion/region5/corridors.json')
const inventory=rows.flatMap(c=>c.buildings.map(b=>({id:b.id,kind:b.kind,basis:b.basis,town:c.town,street:c.id,door:b.door,at:[b.x,b.z]})))
const samples=['retail','residential','industrial','apartments','commercial'].map(kind=>inventory.find(b=>b.kind===kind&&b.id.startsWith('q5-d-'))||inventory.find(b=>b.kind===kind))
samples.push(inventory.find(b=>b.basis==='footprint'))
await browser('地标与楼前画面',5263,async({p,rep,snap,check,open})=>{
 const select=async(id,action)=>{
  await open()
  const ok=await p.evaluate(id=>quanzhouMap.focus(id),id)
  if(!ok)throw Error('地图找不到 '+id)
  await p.locator('#explorer .ex-card [data-action='+action+']').click()
  await next(p,5)
 }
 for(const [id,title] of [['site:0','中国闽台缘博物馆'],['site:1','泉州博物馆']]){
  await select(id,'fly')
  await p.locator('#viewRange [data-range="0"]').click()
  await p.waitForTimeout(1150);await next(p,5)
  const state=await p.evaluate(()=>({air:quanzhou.state.air,landmark:quanzhou.state.landmark}))
  check(state.air&&state.landmark===Number(id.slice(5)),'航拍异常 '+title)
  await snap(title+'近景')
  await p.locator('#toStreet').click();await next(p,4)
 }
 await select('old:0','walk');await snap('钟楼街口')
 rep.rows=[]
 const labels=['商铺','民居','厂房','公寓','商业楼','原始轮廓']
 for(const [i,b] of samples.entries()){
  await select(b.id,'walk');await next(p,4)
  const result=await p.evaluate(b=>{
   const q=quanzhou,m=quanzhouMap,s=q.state,radar=m.visible().radar
   const geom=q.inspectGround(...b.at),link=q.getBuildingLink(b.id)
   const roof=geom.some(hit=>hit.roofCandidate&&hit.footprintIds.includes(b.id)),delta=Math.hypot(s.x-b.door[0],s.z-b.door[1])
   const mini=radar.buildings.includes(b.id)&&radar.links.includes(b.id)
   return {roof,delta,mini,ok:roof&&!s.air&&!s.god&&delta<.16&&mini&&q.isWalkable(s.x,s.z)&&q.inspectPath(link.path,.2).ok}
  },b)
  rep.rows.push({...b,...result})
  check(result.ok,'楼前未通过 '+b.id)
  await snap(labels[i]+'入口')
 }
 const island=rows.filter(c=>c.island)
 rep.islands=[]
 for(const c of island){
  await select(c.id,'god')
  const a=await p.evaluate(()=>({god:quanzhou.state.god,cam:quanzhou.state.cam}))
  await p.keyboard.down('Shift');await p.keyboard.down('w');await next(p,7);await p.keyboard.up('w');await p.keyboard.up('Shift')
  const v=await p.evaluate(cam=>Math.hypot(...quanzhou.state.cam.map((x,i)=>x-cam[i])),a.cam)
  check(a.god&&v>1,'飞行移动异常 '+c.town)
  await snap('岛上飞行-'+c.town)
  await select(c.id,'walk')
  const landing=await p.evaluate(entry=>{
    const q=quanzhou,s=q.state
    return !s.air&&!s.god&&Math.hypot(s.x-entry[0],s.z-entry[1])<.2&&q.isWalkable(s.x,s.z)
  },c.entry)
  check(landing,'岛上落地异常 '+c.town)
  rep.islands.push({id:c.id,town:c.town,move:v,landing})
 }
 rep.info={types:rep.rows.length,islands:rep.islands.length}
})
