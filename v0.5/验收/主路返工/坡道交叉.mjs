import {browser,read,save,table,opt,next} from './浏览器.mjs'
const target='q5-i-292c048ddb71c742'
const sample=opt('candidate')?'候选坡道交叉':'坡道交叉'
await browser(sample,5296,async({p,rep,snap,check,open})=>{
 const data=await p.evaluate(target=>{
   const m=quanzhouMap,q=quanzhou
   if(!m.focus(target))throw Error('辋川旧楼缺失')
   const link=q.getBuildingLink(target),building=m.building(target)
   const {path}=link
   const forward=q.inspectPath(path,.08),back=q.inspectPath([...path].reverse(),.08)
   const layers=q.layers.filter(l=>l.kind==='overpass')
   const contact=layers.map(l=>{
    const x=l.deck.map(p=>p[0]),z=l.deck.map(p=>p[1]),r=l.width/2+2
    return [Math.min(...x)-r,Math.min(...z)-r,Math.max(...x)+r,Math.max(...z)+r]
   })
   const links=q.buildingLinks.filter(l=>{
     const x=l.path.map(p=>p[0]),z=l.path.map(p=>p[1]),a=Math.min(...x),b=Math.min(...z),c=Math.max(...x),d=Math.max(...z)
     return contact.some(([u,v,k,t])=>a<=k&&c>=u&&b<=t&&d>=v)
   })
   const checks=links.map(l=>{
     const {path}=l
     const a=q.inspectPath(path,.05),b=q.inspectPath([...path].reverse(),.05)
     return {id:l.id,a,b,ok:a.ok&&b.ok}
   })
   const floor=q.floorAt(...path[0]),deck=q.layerFloorAt(...path[0]),foot=q.layerFloorAt(...path[0],0)??floor
   return {path,match:JSON.stringify(path)===JSON.stringify(building.link?.path),forward,back,floor,deck,foot,checks}
 },target)
 rep.data=data
 await snap(sample+'楼前地图')
 const route=await p.evaluate(id=>{
  const q=quanzhou,m=quanzhouMap,btn=document.querySelector('.ex-card [data-action=route]')
  if(!btn||btn.disabled)return {ok:false,reason:'无导航按钮'}
  btn.click()
  const s=q.state,r=s.live.route
  return {id:s.waypoint?.id,ok:s.navOk&&s.waypoint?.id==='building:'+id&&q.inspectPath(r.path,.2).ok,reason:r?.reason,meters:s.navDistance}
 },target)
 rep.route=route
 await next(p,2);await snap(sample+'楼前导航')
 const failed=data.checks.filter(x=>!x.ok)
 rep.info={near: data.checks.length,bad:failed.length,forward:data.forward.ok,back:data.back.ok,route:route.ok}
 check(data.forward.ok&&data.back.ok&&data.match&&data.floor===data.foot,'辋川楼前误吸坡道')
 check(route.ok,'辋川导航不可用 '+route.reason)
 check(!failed.length,'邻近天桥的楼前接线断开 '+failed.map(x=>x.id))
 const walk=p.locator('#explorer .ex-card [data-action=walk]')
 if(await walk.count()&&await walk.isEnabled()){
  await walk.click();await next(p,8)
  rep.landing=await p.evaluate(target=>{
    const q=quanzhou,s=q.state,link=q.getBuildingLink(target)
    const ray=q.inspectGround(s.x,s.z).slice(0,25).map(r=>[r.name,r.y,r.kind])
    return {x:s.x,z:s.z,y:s.floor,delta:Math.hypot(s.x-link.path[0][0],s.z-link.path[0][1]),explorer:s.explorer,ray}
  },target)
  check(!rep.landing.explorer&&rep.landing.delta<.18&&Math.abs(rep.landing.y-data.floor)<.15,'落脚点或高度错误')
  await snap(sample+'门外')
 }else check(false,'楼前没有可用步行按钮')
})
