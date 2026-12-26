import {run,read,baseline as base} from './实机环境.mjs'
const trimmed=process.argv.includes('--quick')
await run('楼街画面',async({p,rep,check,snap,table})=>{
 const strips=await read('../../src/sceneLinksData.json')
 const names=['丰泽街景楼','鲤城独立楼','底图楼','鲤城街景楼','博物馆支路']
 const list=['fz-r2-i-6e95c36a1e7cf3c2','osm-way-1521980958-p01-lc','region-lot:43','lc-inferred-osm-road-lc-9d8017826f0173af-03','fz-r2-981575f21e7f72']
 const open=async()=>{if(!await p.locator('#explorer[open]').count())await p.keyboard.press('m');await p.locator('#explorer[open]').waitFor()}
 const pick=async id=>{
   await open()
   await p.locator('#explorer input[type=search]').fill(id)
   await p.locator('#explorer [data-row][data-id="'+id+'"]').first().click({timeout:4500})
   await p.waitForTimeout(220)
   return p.evaluate(()=>{const v=window.quanzhouMap.visible(),s=v.selected;return {selected:s?.id,drawn:v.buildings.includes(s?.id.replace('building:','')),drawnLink:v.links.includes(s?.id.replace('building:',''))}})
 }
 const settle=async()=>{await p.waitForFunction(()=>!window.quanzhou.state.explorer);await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))))}
 rep.rows=[]
 for(const [i,id]of list.entries()){
  if(trimmed&&i>0&&i<4)continue
  const street=base.all.includes(id),name=names[i]
  const row={id,name};rep.rows.push(row)
  try{
   row.ui=await pick(id)
   const own=strips.filter(a=>a[0]===id).sort((a,b)=>Math.hypot(b[3]-b[1],b[4]-b[2])-Math.hypot(a[3]-a[1],a[4]-a[2]))[0]
   if(!i||street)await snap(name+'地图')
   await p.locator('#explorer .ex-card [data-action=walk]').click()
   await settle()
   if(!street)await p.waitForFunction(id=>{const r=window.quanzhouMap.visible().radar;return r.buildings.includes(id)&&r.links.includes(id)},id,{timeout:2200}).catch(()=>{})
   const result=await p.evaluate(({id,street,own})=>{
    const q=window.quanzhou,m=window.quanzhouMap,v=m.visible(),s=q.state
    const path=q.getBuildingLink(id)?.path
    const entry=street?q.getStreet(id).entry:path?.[0]
    const gap=entry?Math.hypot(entry[0]-s.x,entry[1]-s.z):1e7
    const rays=[]
    if(own){
     const [,a,b,c,d,width,kind,y]=own
     for(const t of [.27,.55,.81]){
      const x=a+(c-a)*t,z=b+(d-b)*t
      const layers=q.inspectGround(x,z).filter(h=>Math.abs(h.y-(y??-.009))<.8)
      rays.push({x,z,layers:layers.slice(0,4).map(h=>[h.kind,h.y,h.name]),mesh:layers.some(h=>h.link&&Math.abs(h.y-(y??-.009))<.005)})
     }
    }
    return {x:s.x,z:s.z,gap,entry,stairs:q.probePoint(s.x,s.z),walk:q.isWalkable(s.x,s.z),path:path?.slice(0,2),mini:v.radar.buildings.includes(id),miniLink:v.radar.links.includes(id),rays}
   },{id,street,own})
   Object.assign(row,result)
   check(row.ui.selected===(street?'street:':'building:')+id||row.ui.selected===id,id+' 选中错误')
   check(row.walk&&!row.stairs.blocked&&Number.isFinite(row.stairs.floor)&&row.gap<(street?18:.2),id+' 落点或净空有误')
   check(street||row.ui.drawn&&row.ui.drawnLink&&row.mini&&row.miniLink,id+' 大小地图图层缺失')
   check(!own||row.rays.every(h=>h.mesh),id+' 铺装网格漏绘')
   if(!i||street||i===2)await snap(name+'实景')
   if(!i&&row.path&&row.gap<.1){
    const [start,end]=row.path
    const angle=Math.atan2(end[0]-start[0],end[1]-start[1])
    const yaw=await p.evaluate(()=>window.quanzhou.state.yaw)
    const dx=Math.round(Math.atan2(Math.sin(yaw-angle),Math.cos(yaw-angle))/.0041)
    await p.mouse.move(600-dx/2,336);await p.mouse.down();await p.mouse.move(600+dx/2,336,{steps:3});await p.mouse.up()
    await p.keyboard.down('Shift');await p.keyboard.down('w')
    const goal=Math.min(5,Math.hypot(end[0]-start[0],end[1]-start[1])*.69)
    try{await p.waitForFunction(({start,goal})=>{const s=window.quanzhou.state;return Math.hypot(s.x-start[0],s.z-start[1])>goal},{start,goal},{timeout:17500})}catch{}finally{await p.keyboard.up('w');await p.keyboard.up('Shift')}
    const cur=await p.evaluate(()=>{const {x,z,yaw}=window.quanzhou.state;return {x,z,yaw}})
    const forward=(cur.x-start[0])*Math.sin(angle)+(cur.z-start[1])*Math.cos(angle)
    const side=(cur.x-start[0])*Math.cos(angle)-(cur.z-start[1])*Math.sin(angle)
    row.keys={goal,forward,side,angle,cur}
    check(forward>=goal-.1&&Math.abs(side)<.5,id+' 键盘行进测试')
    await snap('楼前步行')
   }
  }catch(e){check(false,id+' '+String(e).slice(0,210));await snap(name+'异常')}
 }
 await p.setViewportSize({width:412,height:844})
 await pick(list[0]);await snap('窄屏楼栋定位')
 await p.locator('#explorer .ex-card [data-action=god]').click()
 await settle();await snap('楼前快速飞行')
 const air=await p.evaluate(()=>{const {god,cam}=window.quanzhou.state;return {god,cam}})
 rep.air=air;check(air.god,'飞行未启动')
 await p.keyboard.press('v')
 await p.waitForFunction(()=>!window.quanzhou.state.god)
 rep.info={checked:rep.rows.length,rayMatch:rep.rows.flatMap(a=>a.rays??[]).filter(a=>a.mesh).length,rayTotal:rep.rows.flatMap(a=>a.rays??[]).length,walk:rep.rows[0]?.keys?.forward,flight:air.god}
},5221)
