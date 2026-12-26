import {run,baseline as base} from './实机环境.mjs'
const group=process.argv.includes('--buildings')?'到楼导航':process.argv.includes('--poi')?'专属导航':'到街导航'
const batch=process.argv.find(v=>v.startsWith('--batch='))?.slice(8).split('/').map(Number)??[0,1]
const only=process.argv.find(v=>v.startsWith('--only='))?.slice(7).split(',')
const tag=group+(batch[1]>1?batch[0]+'-'+batch[1]:'')+(only?'抽查':'')
await run(tag,async({p,rep,check,table,json,snap})=>{
 const keys=group==='到楼导航'?base.buildings.map(r=>r.id):group==='专属导航'?base.allPoi.map(r=>r.id):[...new Set([...base.blocked,...base.outside])]
 const list=keys.filter((id,i)=>only?only.some(k=>id===k||id.endsWith(k)):i%batch[1]===batch[0])
 rep.rows=[]
 const summary=rep.info
 for(let i=0;i<list.length;i++){
  const target=list[i]
  const data=await p.evaluate(({id,group})=>{
   const m=window.quanzhouMap,q=window.quanzhou
   if(!m.focus(id))return {id,ok:false,reason:'无法选择'}
   const card=document.querySelector('#explorer .ex-card'),b=card.querySelector('[data-action="route"]')
   if(!b)return {id,ok:false,reason:'无导航按钮'}
   const current=m.visible().selected,start=performance.now()
   b.click()
   const ms=Math.round(performance.now()-start),{x,z,waypoint,navOk,path,live,navDistance}=q.state
   if(!waypoint||waypoint.id!==current.id)return {id,ok:false,reason:'选中与目的地不符'}
   const expected=group==='到楼导航'?q.getBuildingLink(id)?.path?.[0]:group==='到街导航'?q.getStreet(id).entry:current.door
   if(!navOk||path.length<2)return {id,ok:false,ms,reason:live.route?.reason||'没有有效路线'}
   const d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
   const delta=Math.max(d([x,z],path[0]),d(waypoint.door,path.at(-1))),offset=expected?d(expected,waypoint.door):Infinity
   let prev=null,meters=0,steps=0,hit=null,block=0,voids=0,jump=0
   for(let j=1;j<path.length;j++){
    const [a,b]=path[j-1],[u,v]=path[j],len=d(path[j-1],path[j]),n=Math.ceil(len/.4)
    meters+=len
    for(let k=j===1?0:1;k<=n;k++){
     const x=a+(u-a)*k/n,z=b+(v-b)*k/n,h=q.floorAt(x,z)
     const bad=!q.isWalkable(x,z),air=!Number.isFinite(h),high=Number.isFinite(prev)&&!air&&Math.abs(h-prev)>.54
     if(bad||air||high)hit??=[x,z,h,prev]
     if(bad)block++;if(air)voids++;if(high)jump++
     prev=h;steps++
    }
   }
   const ok=!hit&&delta<.2&&Math.abs(meters-navDistance)<.2&&offset<=(group==='到街导航'?18:.2)
   return {id,name:waypoint.name,ok,meters,steps,ms,delta,offset,block,voids,jump,hit,reason:ok?'':hit?'途中受阻或高差异常':'路线与入口不符'}
  },{id:target,group})
  rep.rows.push(data)
  if(i===0||(!data.ok&&!rep.first)){await snap(tag+(data.ok?'路线':'待核'));if(!data.ok)rep.first=data.id}
  if(i%12===11){await json(tag+'进度',rep.rows);console.log(tag,i+1,rep.rows.filter(r=>!r.ok).length)}
 }
 Object.assign(summary,{count:list.length,ok:rep.rows.filter(r=>r.ok).length,adjusted:rep.rows.filter(r=>r.offset>.2).length,probes:rep.rows.reduce((n,r)=>n+(r.steps||0),0),maxMs:Math.max(...rep.rows.map(r=>r.ms||0))})
 const bad=rep.rows.filter(r=>!r.ok)
 check(!bad.length&&list.length>0,'未通过 '+bad.length+' '+bad.slice(0,8).map(r=>[r.id,r.reason,r.hit]))
 await table(tag,[['编号','名称','导航实测','距离米','耗时毫秒','入口调整米','检测点数','步行受阻','无地面','高差','异常位置','说明'],...rep.rows.map(r=>[r.id,r.name,r.ok?'通过':'待核',r.meters?.toFixed(2),r.ms,r.offset?.toFixed(2),r.steps,r.block,r.voids,r.jump,r.hit,r.reason])])
},5200+batch[0]+(group==='到楼导航'?1:group==='专属导航'?8:0))
