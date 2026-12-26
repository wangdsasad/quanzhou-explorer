import {read,run} from './实机环境.mjs'
const quick=process.argv.includes('--quick')
const data=await read('../../expansion/world/waterCrossings.json')
const sorted=data.slice().sort((a,b)=>b.wetMeters-a.wetMeters)
const items=quick?[sorted[0],sorted[1],sorted.at(-1)]:sorted
function at(line,f){
 const lengths=line.slice(1).map(([x,z],i)=>Math.hypot(x-line[i][0],z-line[i][1]))
 let at=lengths.reduce((s,l)=>s+l,0)*f
 for(let i=0;i<lengths.length;i++){
  const n=lengths[i]
  if(at>n){at-=n;continue}
  const [x,z]=line[i],c=(line[i+1][0]-x)/n,s=(line[i+1][1]-z)/n
  return [x+c*at,z+s*at,c,s]
 }
}
await run('跨水实机',async({p,rep,check,snap,table,json})=>{
 rep.rows=[]
 const runtime=await p.evaluate(()=>window.quanzhou.waterCrossings)
 rep.same=runtime?JSON.stringify(runtime)===JSON.stringify(data):null
 check(rep.same!==false,'打包的跨水位置与核对文件不符')
 for(const [i,h] of items.entries()){
   const [x,z,c,s]=at(h.points,.5),street=h.streets[0]
   const row={id:h.id,way:h.road,water:h.water,kind:h.kind,street,length:h.wetMeters,x,z}
   rep.rows.push(row)
   try{
    if(!await p.locator('#explorer[open]').count())await p.keyboard.press('m')
    await p.locator('#explorer[open]').waitFor()
    const pos=await p.evaluate(({x,z,street})=>{
     const m=window.quanzhouMap
     if(!m.focus(street))throw new Error('无法聚焦')
     return {p:m.toScreen(x,z),k:m.visible().view.k,card:document.querySelector('#explorer .ex-card').innerText}
    },{x,z,street})
    row.basis=pos.card.includes('推估')
    if(i===0||i===1||i===items.length-1)await snap('跨水地图'+i)
    const [u,v]=pos.p
    if(u<0||v<0||u>1200||v>750)throw new Error('路段中心未显示 '+u+' '+v)
    await p.mouse.move(u,v)
    for(let count=0;count<4;count++){
     const now=await p.evaluate(()=>window.quanzhouMap.visible().view.k)
     if(now>=3.2)break
     await p.mouse.wheel(0,-700)
     await p.waitForFunction(k=>window.quanzhouMap.visible().view.k>k,now,{timeout:1700}).catch(()=>{})
    }
    const [a,b]=await p.evaluate(([x,z])=>window.quanzhouMap.toScreen(x,z),[x,z])
    // The map ignores a second pin within 400 ms to de-duplicate long taps.
    await p.waitForTimeout(460)
    await p.mouse.click(a,b,{button:'right'})
    await p.waitForFunction(()=>window.quanzhouMap.visible().selected?.id.startsWith('pin:'),null,{timeout:7500})
    await p.locator('#explorer .ex-card [data-action=walk]').click({timeout:5000})
    await p.waitForFunction(()=>!window.quanzhou.state.explorer)
    await p.evaluate(async()=>{for(let frame=0;frame<6;frame++)await new Promise(r=>requestAnimationFrame(r))})
    row.hud=await p.locator('#location').innerText()
    const result=await p.evaluate(({x,z,c,s,width,line})=>{
     const q=window.quanzhou,m=window.quanzhouMap,state=q.state
     const gap=Math.hypot(state.x-x,state.z-z)
     const at=(x,z)=>{
      const h=q.probeSurface(x,z)
      const surf=q.inspectGround(x,z).filter(t=>Math.abs(t.y-(h.floor||0))<4).map(v=>[v.kind,v.name,Math.round(v.y*1000)/1000,v.color,v.parents.slice(-2)])
      return {x,z,walk:h.walkable,floor:h.floor,wall:h.clearanceWall,surf:surf.filter(a=>Math.abs(a[2])<.18)}
     }
     const center=at(x,z),side=[-1,1].map(scale=>at(x-s*scale*(width/2+1.2),z+c*scale*(width/2+1.2)))
     let probes=0,failed=0,prev=null
     for(let i=1;i<line.length;i++){
      const [a,b]=line[i-1],[u,v]=line[i],n=Math.ceil(Math.hypot(u-a,v-b)/.08)
      for(let j=0;j<=n;j++){
       const t=q.probeSurface(a+(u-a)*j/n,b+(v-b)*j/n)
       probes++
       if(!t.walkable||t.clearanceWall||!Number.isFinite(t.floor)||Number.isFinite(prev)&&Math.abs(t.floor-prev)>.54)failed++
       prev=t.floor
      }
     }
     const deck=center.surf.some(([,,h,color])=>Math.abs(h-.064)<.002&&color==='#898a80')
     const surface=center.surf.some(([,,h,color])=>Math.abs(h-.065)<.002&&['#c7bda8','#929697'].includes(color))
     const water=center.surf.some(([,,h,color])=>h<.01&&color==='#5b9787')
     const road=deck&&surface&&water
     return {gap,center,side,probes,failed,road,mini:m.visible().radar.roads.length}
    },{x,z,c,s,width:h.width,line:h.points})
    Object.assign(row,result)
    if(i===0||i===1||i===items.length-1)await snap('跨水实景'+i)
    row.ok=row.gap<1.1&&row.center.walk&&!row.failed&&row.road&&row.basis&&!row.hud.includes('泉州钟楼')
   }catch(e){row.error=String(e).slice(0,250);await snap('跨水异常'+i)}
   if(i%4===0)await json('跨水进度',rep.rows)
 }
 const bad=rep.rows.filter(r=>!r.ok)
 rep.info={spans:items.length,ok:items.length-bad.length,missing:rep.rows.filter(r=>!r.road).length,unlabelled:rep.rows.filter(r=>!r.basis).length,fail:rep.rows.filter(r=>r.failed).length,dryBoth:rep.rows.filter(r=>r.side?.every(v=>v.walk)).length,probes:rep.rows.reduce((a,r)=>a+(r.probes||0),0)}
 check(!bad.length,'未通过 '+bad.slice(0,4).map(r=>r.id))
 await table('跨水路面核对',[['编号','关联街段','道路来源','水系来源','跨度米','推估已明示','路面与水面网格','行走检查数','阻挡点','左侧可走','右侧可走','落地显示','结果','异常'],...rep.rows.map(r=>[r.id,r.street,r.way,r.water,r.length,r.basis,r.road,r.probes,r.failed,r.side?.[0].walk,r.side?.[1].walk,r.hud?.replaceAll('\n',' '),r.ok,r.error])])
},5224)
