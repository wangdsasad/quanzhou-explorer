import {browser,read,save,table,opt,param,next} from './浏览器.mjs'
import {towns,norm,districtName} from '../清单.mjs'
const group=opt('poi')?'旧地标':opt('extra')?'第二入口':opt('buildings')?'镇街楼前':opt('review')?'原受阻街段':opt('linked')?'旧版楼前':'百镇入口'
const only=(param('town')||'').split(',').filter(Boolean)
const part=param('batch')?.split('/').map(Number)??[0,1]
const quick=opt('quick'),tag=group+'导航'+(part[1]>1?part.join('-'):'')+(only.length?'抽测':quick?'速测':'')
const baseline=await read('../旧版/原版清单.json')
await browser(tag,5240+(group==='百镇入口'?0:group==='旧地标'?4:group==='第二入口'?8:12)+part[0],async({p,rep,check,snap})=>{
 const source=await p.evaluate(group=>{
  const q=window.quanzhou,m=window.quanzhouMap,catalog=m.towns()
  return catalog.map(t=>{
   let id=t.entryId
   const first=q.getStreet(id)
   if(group==='镇街楼前')id=first.buildings.find(b=>q.getBuildingLink(b.id))?.id||t.buildingIds[0]
   else if(group==='第二入口'){
    const d=first.entry
    const others=t.streetIds.map(id=>q.getStreet(id)).filter(c=>c.id!==t.entryId)
    const ranked=others.sort((a,b)=>Math.hypot(b.entry[0]-d[0],b.entry[1]-d[1])-Math.hypot(a.entry[0]-d[0],a.entry[1]-d[1]))
    id=ranked.find(c=>c.buildings.some(b=>q.getBuildingLink(b.id)))?.id||ranked[0]?.id
   }
   return {id,town:t.town,district:t.district,stage:t.stage,primary:t.entryId}
  })
 },group)
 const all=group==='旧地标'?baseline.pois.map(r=>({...r,stage:0})):group==='旧版楼前'?baseline.buildingLinks.map(r=>({id:r.id,stage:0,door:r.path[0]})):group==='原受阻街段'?baseline.reviews.streets.map(id=>({id,stage:0})):source.filter(r=>group==='百镇入口'||r.stage)
 const picked=all.filter((d,i)=>only.length?only.includes(d.id)||only.includes(d.town):i%part[1]===part[0])
 if(!only.length&&part[1]===1)check(picked.length===({'百镇入口':100,'旧地标':135,'旧版楼前':554,'原受阻街段':90}[group]??72),'期望总数不符 '+picked.length)
 rep.rows=[]
 for(let i=0;i<picked.length;i++){
  const target=picked[i],row=await p.evaluate(({target,group,quick})=>{
   const q=window.quanzhou,m=window.quanzhouMap,id=target.id
   if(!id||!m.focus(id))return {ok:false,error:'地图没有对象'}
   const card=document.querySelector('#explorer .ex-card'),button=card.querySelector('[data-action="route"]')
   if(!button)return {ok:false,error:'卡片没有导航选项'}
   const sel=m.visible().selected,start=performance.now()
   button.click()
   const ms=Math.round(performance.now()-start)
   const {x,z,waypoint,path,live,navDistance,navOk}=q.state
   const expected=group==='旧地标'||group==='旧版楼前'?target.door:group==='镇街楼前'?q.getBuildingLink(id)?.path?.[0]:q.getStreet(id)?.entry
   const fail={ok:false,ms,name:sel?.name}
   if(!navOk||!waypoint||path.length<2)return {...fail,error:live?.route?.reason||'选中后无可走路径'}
   if(sel.id!==waypoint.id||!(waypoint.id===id||waypoint.id==='street:'+id||waypoint.id==='building:'+id))return {...fail,error:'地图与导航目的地不同'}
   const dist=(a,b)=>a&&b?Math.hypot(a[0]-b[0],a[1]-b[1]):1e6
   const legs=live.route.ferries??[]
   const delta=Math.max(dist([x,z],path[0]),dist(legs[0]?.from??waypoint.door,path.at(-1)),dist(expected,waypoint.door))
   if(legs.length){
    const l=legs[0],p=q.inspectPath(path,.25),a=q.inspectPath(l.after,.25)
    const line=[l.from,...l.water,l.to]
    const water=line.slice(1).reduce((s,b,i)=>s+dist(line[i],b),0)
    const err=Math.max(dist(l.after[0],l.to),dist(l.after.at(-1),waypoint.door),Math.abs(l.distance-water),Math.abs(navDistance-water-p.distance-a.distance),delta)
    const ok=legs.length===1&&err<.21&&p.ok&&a.ok&&!q.inspectPath(l.water).ok&&Math.hypot(x-16.7,z-8.06)<.1
    return {ok,name:waypoint.name,delta:err,ms,meters:navDistance,boat:water,ferry:l.id,count:p.samples+a.samples,error:ok?'':'混合行程不连续'}
   }
   let meters=0,count=0,prev=null,blocked=0,water=0,jump=0,bad=null
   for(let k=1;k<path.length;k++){
     const [a,b]=path[k-1],[u,v]=path[k],len=dist(path[k-1],path[k]),n=Math.max(1,Math.ceil(len/(quick?3:.5)))
     meters+=len
     for(let j=k===1?0:1;j<=n;j++){
      const X=a+(u-a)*j/n,Z=b+(v-b)*j/n,h=q.floorAt(X,Z)
      const hit=!q.isWalkable(X,Z),air=!Number.isFinite(h),rise=!air&&Number.isFinite(prev)&&Math.abs(prev-h)>.54
      if(hit||air||rise)bad??=[X,Z,h,prev]
      count++;prev=h;if(hit)blocked++;if(air)water++;if(rise)jump++
     }
   }
   const ok=!bad&&delta<.21&&Math.abs(navDistance-meters)<.21&&Math.hypot(x-16.7,z-8.06)<.1
   return {ok,name:waypoint.name,from:[x,z],end:waypoint.door,delta,meters,ms,count,blocked,water,jump,bad,error:ok?'':bad?'通行异常':'距离或起止坐标不符'}
  },{target,group,quick})
  rep.rows.push({...target,...row})
  if(i===0||(!row.ok&&!rep.first)||['石井镇','崇武镇','山腰街道','马甲镇','东园镇','向阳乡'].includes(target.town)){
    await next(p,1);await snap(tag+'-'+(target.town||target.id.replaceAll(':','-')));if(!row.ok)rep.first=target.id
  }
  if(i%5===4)await save(tag+'进度',{done:i+1,total:picked.length,bad:rep.rows.filter(r=>!r.ok).map(r=>[r.id,r.town,r.error])})
 }
 const bad=rep.rows.filter(r=>!r.ok)
 rep.info={count:rep.rows.length,ok:rep.rows.length-bad.length,probes:rep.rows.reduce((s,r)=>s+(r.count||0),0),maxMs:Math.max(0,...rep.rows.map(r=>r.ms||0)),longestM:Math.round(Math.max(0,...rep.rows.map(r=>r.meters||0)))}
 if(group==='第二入口'&&!only.length&&part[1]===1){
   const islands=(await read('../../expansion/region5/corridors.json')).filter(c=>c.island&&[1189632841,770978291].includes(Number(c.wayId))).map(c=>c.id)
   rep.offshore=rep.rows.filter(b=>islands.includes(b.id)&&b.ok&&b.ferry).map(b=>b.town)
   check(!bad.length&&rep.offshore.length===2,'第二入口或跨岛续航有误 '+JSON.stringify(bad.map(r=>r.town)))
 }else check(!!picked.length&&!bad.length,'未通过 '+bad.length+' '+bad.slice(0,8).map(r=>r.town||r.id).join(' '))
 await table(tag,[['阶段','区县','镇街','对象','名称','从钟楼导航','路程米','计算毫秒','步行检测点','入口偏移米','受阻','水面','异常高差','首个异常','原因'],...rep.rows.map(r=>[r.stage,r.district,r.town,r.id,r.name,r.ok?'通过':'待核',r.meters?.toFixed(2),r.ms,r.count,r.delta?.toFixed(3),r.blocked,r.water,r.jump,r.bad,r.error])])
})
