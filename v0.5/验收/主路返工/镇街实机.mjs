import {browser,param,opt,save,table,next} from './浏览器.mjs'
import {towns,norm,districtName} from '../清单.mjs'
const short=opt('quick'),specific=param('town')?.split(',')||[]
const tag='地图实走'+(specific.length?'指定':short?'速测':'')
const examples='开元街道 清源街道 临江街道 陈埭镇 东海街道 马甲镇 洛阳镇 祥芝镇 九都镇 向阳乡 崇武镇 石井镇 山腰街道'.split(' ')
const snaps='清源街道 东海街道 马甲镇 洛阳镇 祥芝镇 九都镇 崇武镇 山腰街道'.split(' ')
await browser(tag,5259,async({p,rep,check,open,snap})=>{
 const cat=await p.evaluate(()=>{const m=quanzhouMap,q=quanzhou;return m.towns().map(({streetIds,buildingIds,...t})=>({...t,building:buildingIds[0],sample:q.getStreet(t.entryId)?.name,roadId:q.getStreet(t.entryId)?.roadId,includes:streetIds.includes(t.entryId)}))})
 await save('地图入口',cat)
 const unmatched=towns.filter(t=>!cat.some(r=>t.town===norm(r.town)&&t.district===districtName(r.district)&&r.stage===t.stage&&r.includes))
 check(cat.length===100&&!unmatched.length,'镇街或主要入口有误 '+unmatched.map(r=>r.town))
 for(const k of [-1,0,1,2,3]){
  await p.evaluate(k=>quanzhouMap.overview(k),k);await next(p,2)
  const n=await p.locator('#explorer [data-town]').count()
  check(n===(k<0?100:[28,8,19,45][k]),k+' 阶段按钮 '+n)
  if(k===-1||k===3)await snap(k<0?'百镇总览':'第三步筛选')
 }
 const pick=cat.filter(t=>specific.length?specific.includes(t.town):!short||examples.includes(t.town))
 rep.rows=[]
 for(const t of pick){
  const manual=examples.includes(t.town),picture=snaps.includes(t.town)
  await open()
  if(manual){
   await p.evaluate(()=>quanzhouMap.overview())
   await p.locator('#explorer input[type=search]').first().fill(t.town)
   await p.locator('#explorer [data-town="'+t.key+'"]').click({timeout:9000})
  }else await p.evaluate(t=>quanzhouMap.focusTown(t.district,t.town),t)
  const local=await p.evaluate(()=>quanzhouMap.visible().town)
  await p.locator('#explorer [data-action=entry]').click({timeout:8500})
  await next(p,2)
  const street=await p.evaluate(()=>quanzhouMap.visible().selected?.streetId)
  if(picture)await snap('地图-'+t.town)
  await p.locator('#explorer .ex-card [data-action=walk]').click({timeout:7000})
  const r=await p.evaluate(async t=>{
    const q=quanzhou,m=quanzhouMap,radar=()=>m.visible().radar
    for(let j=0;j<10;j++){
      await new Promise(requestAnimationFrame)
      if(j>=4&&radar().roads.length)break
    }
    const {x,z,air,god,draw,tris,street}=q.state
    const entry=q.getStreet(t.entryId).entry
    const delta=Math.hypot(x-entry[0],z-entry[1]),posMatch=Math.hypot(t.x-entry[0],t.z-entry[1])<.05
    const walk=!god&&!air&&q.isWalkable(x,z)&&Number.isFinite(q.floorAt(x,z))
    const near=radar().roads,probe=q.inspectGround(x,z).slice(0,12).map(s=>[s.kind,Math.round(s.y*1e3)/1e3,s.color])
    let off=Infinity,best=null
    for(const id of new Set(near)){
      for(const {points,width} of m.road(id))for(let j=1;j<points.length;j++){
        const [a,b]=points[j-1],dx=points[j][0]-a,dz=points[j][1]-b
        const f=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
        const d=Math.hypot(x-a-dx*f,z-b-dz*f)-width/2
        if(d<off){off=d;best=id}
      }
    }
    return {x,z,entry,delta,walk,posMatch,draw,tris,street,probe,radar:off<=.15,near:near.length,off,sceneRoad:best}
  },t)
  const row={...t,...r,local:local===t.key,selected:street===t.entryId}
  row.ok=row.walk&&row.delta<.2&&row.posMatch&&row.local&&row.selected&&row.radar&&row.tris>0
  if(picture||!row.ok)await snap('路面-'+t.town)
  if(picture&&t.building){
   await open()
   const id=t.building
   row.pin=await p.evaluate(id=>{const m=quanzhouMap;if(!m.focus(id))return false;const r=m.visible();return r.buildings.includes(id)&&r.links.includes(id)},id)
   await next(p,2);await snap('楼前地图-'+t.town)
   await p.locator('#explorer .ex-card [data-action=god]').click()
   await next(p,6);await snap('飞行-'+t.town)
   row.god=await p.evaluate(()=>quanzhou.state.god)
   await open();await p.evaluate(id=>quanzhouMap.focus(id),id)
   await p.locator('#explorer .ex-card [data-action=walk]').click()
   await next(p,6)
   row.door=await p.evaluate(id=>{
    const q=quanzhou,m=quanzhouMap,{x,z,god,air}=q.state,ref=q.getBuildingLink(id).path[0]
    const view=m.visible().radar,live=view.buildings.includes(id)&&view.links.includes(id)
    return !god&&!air&&live&&Math.hypot(x-ref[0],z-ref[1])<.16&&q.isWalkable(x,z)
   },id)
   await snap('落地-'+t.town)
   row.ok&&=row.door&&row.pin&&row.god
  }
  rep.rows.push(row)
  if(!row.ok||rep.rows.length%5===0)await save(tag+'进度',rep.rows)
 }
 const bad=rep.rows.filter(t=>!t.ok)
 rep.info={count:pick.length,passed:pick.length-bad.length,radarMatch:rep.rows.filter(t=>t.radar).length,examples:rep.rows.filter(r=>r.pin).length,manual:rep.rows.filter(r=>examples.includes(r.town)).length}
 check(pick.length>0&&!bad.length,'入口实走异常 '+bad.map(r=>r.town))
 await table(tag,[['阶段','区县','镇街','街段','步行','偏移米','小地图道路','楼前飞行','楼前落地','实机结果'],...rep.rows.map(r=>[r.stage,r.district,r.town,r.entryId,r.walk,r.delta.toFixed(3),r.near,r.god,r.door,r.ok])])
 await open()
 await p.setViewportSize({width:390,height:844})
 await p.evaluate(()=>quanzhouMap.overview(3));await next(p,3);await snap('手机镇街')
 await p.locator('#explorer [data-town="惠安县/崇武镇"]').click()
 await p.locator('#explorer [data-action=entry]').click()
 await next(p,4);await snap('手机街段')
 await p.locator('#explorer .ex-card [data-action=god]').click()
 await next(p,5);await snap('手机飞行');check(await p.evaluate(()=>quanzhou.state.god),'手机未飞行')
})
