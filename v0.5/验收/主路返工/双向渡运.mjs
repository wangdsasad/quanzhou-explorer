import {browser,read,save,table,opt,param,next} from './浏览器.mjs'
const only=param('only'),tag=only?'渡运试航-'+only:'双向渡运'
const water=await read('../../src/roadRouterFerries.json')
const gap=(a,b)=>a&&b?Math.hypot(a[0]-b[0],a[1]-b[1]):1e6
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
await browser(tag,5280,async({p,rep,check,snap,open})=>{
 rep.rows=[]
 const active=await p.evaluate(()=>{
   const m=quanzhouMap,q=quanzhou
   return {map:m.transport().routes,live:q.ferryRoutes,clock:q.pois.find(p=>p.name==='泉州钟楼')?.id||q.pois[0].id}
 })
 for(const service of water.filter(r=>!only||r.id===only)){
  const {id,water:lane,main,island,streetIds}=service
  for(const [label,items] of [['地图',active.map],['游戏',active.live]]){
   const route=items.find(r=>r.id===id)
   check(route&&eq(lane,route.water)&&eq(main,route.main)&&eq(island,route.island),id+label+'船线或码头不同')
  }
  const focus=async id=>{
   await open()
   if(!await p.evaluate(id=>quanzhouMap.focus(id),id))throw Error('地图没有 '+id)
   await next(p,2)
  }
  await focus('dock:'+id+':0')
  await p.locator('#explorer .ex-card [data-action=walk]').click()
  await p.locator('#ferryBoard:visible').waitFor({timeout:15000})
  const alias=id==='shijing'?'石井':'南埔'
  await snap(alias+'渡口')
  for(const reverse of [false,true]){
    if(reverse&&opt('oneway'))break
    const name=alias+(reverse?'回程':'去程'),from=reverse?island:main,to=reverse?main:island
    const dest=reverse?active.clock:streetIds[0]
    const start=await p.evaluate(()=>{const s=quanzhou.state;return [s.x,s.z]})
    check(gap(from,start)<.16,name+'不是从码头出发')
    await focus(dest)
    await p.locator('#explorer .ex-card [data-action=route]').click()
    await next(p,2)
    const nav=await p.evaluate(()=>{
      const q=quanzhou,m=quanzhouMap,s=q.state,route=s.live.route,journey=route?.ferries?.[0]
      return {id:s.waypoint?.id,entry:s.waypoint?.door,ship:journey?.id,lane:journey?.water,ok:s.navOk,why:route?.reason,
        reversed:journey?.reverse,walk:route?.path?.at(-1),landing:journey?.after?.[0],end:journey?.after?.at(-1),text:document.querySelector('.ex-card')?.innerText?.slice(0,510),
        onMap:m.visible().ferries,legs:[...document.querySelectorAll('.ex-journey [data-mode]')].map(b=>b.dataset.mode)}
    })
    const row={name,id,reverse,from,to,dest,nav};rep.rows.push(row)
    check(nav.ok&&nav.ship===id&&nav.reversed===reverse&&eq(nav.lane,reverse?[...lane].reverse():lane),name+'登船前导航异常 '+nav.why)
    check(gap(nav.landing,to)<.05&&gap(nav.entry,nav.end)<.05,name+'没有接上岸路')
    check(nav.onMap?.includes(id)&&nav.text.includes('渡运'),name+'地图未标船段')
    await snap(name+'全程')
    await p.locator('#explorer [data-action=exit]').first().click();await p.locator('#explorer[open]').waitFor({state:'hidden'})
    await p.locator('#ferryBoard:visible').waitFor()
    await p.evaluate(()=>{
      window.__sail=[]
      window.__record=true
      const frame=()=>{
        if(!window.__record)return
        const q=quanzhou,f=q.ferry
        if(f){
          const s=q.state
          window.__sail.push([performance.now(),f.phase,f.progress,s.x,s.z,f.vessel[0],f.vessel[1],s.live.x,s.live.z,f.remaining,f.rate,f.reverse])
        }
        requestAnimationFrame(frame)
      }
      requestAnimationFrame(frame)
    })
    if(reverse)await p.keyboard.press('b')
    else await p.locator('#ferryBoard').click()
    await p.waitForFunction(()=>quanzhou.ferry?.phase==='sailing',null,{timeout:90000})
    for(let i=0;i<3;i++){
     if(reverse)await p.keyboard.press('Space')
     else await p.locator('#ferryRate').click()
    }
    await p.waitForFunction(()=>quanzhou.ferry?.progress>.27,null,{timeout:120000})
    row.atSea=await p.evaluate(()=>{
      const q=quanzhou,m=quanzhouMap,s=q.state
      return {phase:s.ferry?.phase,rate:s.ferry?.rate,x:s.x,z:s.z,live:s.live.ferry,radar:m.visible().radar.ferries,ground:q.floorAt(s.x,s.z),free:q.isWalkable(s.x,s.z),
        surface:q.inspectGround(s.x,s.z).filter(h=>h.y<.1).slice(0,6).map(h=>[h.kind,h.name,h.color,h.y]),tris:s.tris}
    })
    check(row.atSea.radar.includes(id)&&!row.atSea.free&&row.atSea.ground===null&&row.atSea.live.id===id&&row.atSea.tris>0,name+'水面/雷达/船位不对')
    check(row.atSea.rate===60,name+'倍速无效')
    if(!reverse){
      await snap(name+'船上')
      await p.locator('#ferryMap').click()
      await p.locator('#explorer[open]').waitFor()
      await next(p,2)
      const pause=await p.evaluate(()=>[quanzhou.ferry?.remaining,quanzhouMap.visible().ferries,quanzhouMap.transport().ferry])
      await snap(name+'船位图')
      const left=await p.evaluate(()=>quanzhou.ferry?.remaining)
      check(Math.abs(pause[0]-left)<.01&&pause[1].includes(id)&&pause[2]?.id===id,name+'中途地图暂停及船位异常')
      await p.locator('#explorer [data-action=exit]').first().click()
    }
    await p.waitForFunction(()=>quanzhou.ferry?.phase==='arrived',null,{timeout:180000})
    await p.locator('#ferryLeave:visible').waitFor()
    if(!reverse)await snap(name+'靠岸')
    if(reverse)await p.keyboard.press('b')
    else await p.locator('#ferryLeave').click()
    await p.waitForFunction(()=>!quanzhou.ferry,null,{timeout:90000})
    await next(p,4)
    const end=await p.evaluate(lane=>{
      window.__record=false
      const q=quanzhou,s=q.state
      const frames=window.__sail,phases=[...new Set(frames.map(r=>r[1]))]
      const dist=(x,z,u,v)=>Math.hypot(x-u,z-v)
      let off=0,player=0,back=0,nav=0,maxStep=0,worst=0
      for(let j=0;j<frames.length;j++){
        const [ts,phase,t,x,z,a,b,u,v,d]=frames[j]
        nav=Math.max(nav,dist(x,z,u,v))
        if(j>0){
          const prev=frames[j-1]
          if(d>prev[9]+.05)back++
          maxStep=Math.max(maxStep,dist(x,z,prev[3],prev[4]))
        }
        if(phase!=='sailing')continue
        player=Math.max(player,dist(x,z,a,b))
        let best=1e10
        for(let k=1;k<lane.length;k++){
          const [i,n]=lane[k-1],[o,r]=lane[k],dx=o-i,dz=r-n
          const h=Math.max(0,Math.min(1,((a-i)*dx+(b-n)*dz)/(dx*dx+dz*dz||1)))
          best=Math.min(best,dist(a,b,i+dx*h,n+dz*h))
        }
        off=Math.max(off,best)
      }
      return {landing:[s.x,s.z],walk:q.isWalkable(s.x,s.z),god:s.god,air:s.air,navOk:s.navOk,waypoint:s.waypoint?.id,
       after:s.path?.length?q.inspectPath(s.path,.20):null,tail:s.path?.at(-1),more:s.live.route?.ferries?.length??0,frames:frames.length,
       phases,sailing:frames.filter(f=>f[1]==='sailing').length,off,player,back,nav,maxStep,samples:frames.filter((r,i)=>i%6===0||i===frames.length-1)}
    },lane)
    row.end=end
    check(gap(end.landing,to)<.17&&end.walk&&!end.god&&!end.air,name+'岸侧落脚错误')
    check(end.navOk&&end.waypoint===nav.id&&end.after?.ok&&end.more===0&&gap(end.tail,nav.entry)<.17,name+'上岸后续航失败')
    check(['boarding','sailing','arrived','leaving'].every(ph=>end.phases.includes(ph))&&end.sailing>=40&&end.off<.05&&end.player<.01&&end.nav<.01&&!end.back&&end.maxStep<100,name+'航行帧或偏移异常')
    await snap(name+'下船')
    await save(tag+'进度',{done:rep.rows.map(r=>r.name),issues:rep.issues,rows:rep.rows})
  }
 }
 rep.info={passages:rep.rows.length,frames:rep.rows.reduce((s,r)=>s+r.end.frames,0),maxError:Math.max(...rep.rows.map(r=>r.end.off))}
 if(!only)check(rep.rows.length===4,'去程或回程缺项')
})
