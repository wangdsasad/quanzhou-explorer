import {browser,read,save,table,opt,param,next} from './浏览器.mjs'
const frozen=await read('基线/remaining.json')
const pinned=await read('首测/故障复现.json')
const only=param('only')?.split(',')
const baseline=opt('baseline'),quick=opt('quick'),tag=only?'指定位置':quick?'落地抽检':'逐处落地'
const buildings=pinned.doors.map(t=>({id:t.id,town:'旧建筑',body:t.body,reason:'旧楼入口'}))
const targets=[...baseline?[]:buildings,...frozen].filter((t,i)=>only?only.includes(t.id)||only.includes(t.town):!quick||t.body||t.reason.includes('离岛')||i%25===0)
await browser(tag,5269,async({p,rep,check,snap,open})=>{
 rep.rows=[]
 const pics=new Set()
 await p.setViewportSize({width:1080,height:675})
 for(let i=0;i<targets.length;i++){
  const t=targets[i]
  const pic=!!t.body||!!only||!pics.has(t.reason)||t.reason.includes('离岛')&&!pics.has(t.reason+t.town)
  await open()
  const map=await p.evaluate(t=>{
   const m=quanzhouMap,q=quanzhou
   if(!m.focus(t.id))return {error:'无法在地图上定位'}
   const v=m.visible(),c=document.querySelector('#explorer .ex-card')
   const same=!!t.body?JSON.stringify(t.body)===JSON.stringify(m.building(t.id).rings)&&v.links.includes(t.id)&&v.buildings.includes(t.id):v.selected?.streetId===t.id
   const b=c.querySelector('[data-action=walk]')
   const link=t.body?q.getBuildingLink(t.id):null
   return {selected:v.selected?.id,same,ready:!!b&&!b.disabled,entry:t.body?link?.path[0]:q.getStreet(t.id).entry,expected:t.body?link?.path[0]:t.entry,card:c.innerText.slice(0,310),mapRoads:v.roads.length,mapLinks:v.links.length}
  },t)
  const row={id:t.id,town:t.town,reason:t.reason,map,ok:false}
  rep.rows.push(row)
  if(!map.ready||!map.same){row.issue=map.error||'定位或落地按钮缺失';continue}
  const title=(t.town+'-'+t.id).replaceAll(':','-')
  if(pic){
   pics.add(t.reason);pics.add(t.reason+t.town)
   await next(p,1);await snap('选中-'+title)
  }
  const hit=await p.evaluate(async({t,map})=>{
   const q=quanzhou,m=quanzhouMap
   document.querySelector('#explorer .ex-card [data-action=walk]').click()
   for(let n=0;n<8;n++){
    await new Promise(requestAnimationFrame)
    if(n>=2&&m.visible().radar.roads.length)break
   }
   const {x,z,god,air,draw,tris,street,explorer}=q.state
   const delta=Math.hypot(x-map.expected[0],z-map.expected[1]),radar=m.visible().radar
   const floor=q.floorAt(x,z),free=q.isWalkable(x,z)
   const close=(X,Z)=>{
    const sample=q.inspectGround(X,Z)
    return sample.filter(h=>Math.abs(h.y-floor)<.26).map(h=>[h.kind,h.y,h.color,h.tileLinkIds?.includes(t.id)||undefined,h.name])
   }
   const near=close(x,z)
   let road=null,off=Infinity
   for(const id of new Set(radar.roads)){
    for(const {width,points} of m.road(id))for(let k=1;k<points.length;k++){
     const [a,b]=points[k-1],[u,v]=points[k],dx=u-a,dz=v-b,h=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
     const d=Math.hypot(x-a-dx*h,z-b-dz*h)-width/2
     if(d<off){off=d;road=id}
    }
   }
   const radarOk=t.body?radar.buildings.includes(t.id)&&radar.links.includes(t.id):off<=.12
   // county.ts uses granite paving for designated alleys at y=0.002.
   let surface=near.some(h=>t.body?h[0]==='sceneLink':h[0]==='road'||h[0]==='oldPaving'||h[0]==='sidewalk'||h[2]==='#eadfca'&&Math.abs(h[1]-.002)<.001)
   let extra
   if(t.body){
    const [a,b]=q.getBuildingLink(t.id).path
    extra=close((a[0]+b[0])/2,(a[1]+b[1])/2)
    surface=surface||extra.some(h=>h[0]==='sceneLink')
   }
   return {x,z,delta,walkable:free,floor,air,god,draw,tris,street,explorer,near,extra,road,off,radarOk,surface,ok:delta<.16&&Number.isFinite(floor)&&free&&!air&&!god&&!explorer&&tris>0&&radarOk&&surface}
  },{t,map})
  Object.assign(row,hit)
  if(pic||!hit.ok&&rep.rows.filter(r=>!r.ok).length<=6)await snap('落地-'+title)
  if(i%8===0||i===targets.length-1)await save(tag+'进度',{count:i+1,total:targets.length,bad:rep.rows.filter(r=>!r.ok).map(r=>[r.id,r.issue||r.near,r.delta,r.radarOk])})
 }
 const bad=rep.rows.filter(r=>!r.ok)
 rep.info={total:rep.rows.length,pass:rep.rows.length-bad.length,miss:bad.length,radar:rep.rows.filter(r=>r.radarOk).length,hit:rep.rows.filter(r=>r.surface).length,offset:Math.max(...rep.rows.map(t=>t.delta||0))}
 if(!only&&!quick)check(rep.rows.length===(baseline?260:262),'复核对象缺项')
 check(!bad.length&&rep.rows.length>0,'落地未通过 '+bad.slice(0,6).map(r=>r.id))
 await table(tag,[['对象','镇街','原始问题','地图选中','原地落脚','偏移米','可走','小地图对应','最近路面','可见地面射线命中','三角形数','核对结果'],...rep.rows.map(r=>[r.id,r.town,r.reason,r.map.selected,[r.x,r.z],r.delta?.toFixed(4),r.walkable,r.radarOk,r.road,r.surface,r.tris,r.ok?'通过':r.issue||'需检查'])])
})
