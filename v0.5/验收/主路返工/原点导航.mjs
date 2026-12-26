import {browser,read,save,table,param,opt,label,next} from './浏览器.mjs'
const original=await read('基线/remaining.json'),listed=await read('基线/街段.json')
const stuck=await read('基线/connectivity.json')
const islands=new Set((await read('基线/coastline.json')).map(r=>r.id))
const old=await read('首测/故障复现.json')
const byId=new Map(listed.map(r=>[r.id,r]))
const bldg=old.doors.map(r=>({id:r.id,body:r.body,building:true,town:'旧建筑',reason:'原楼前入口待核'}))
const ids=new Set(original.map(r=>r.id)),former=stuck.gaps.filter(r=>!ids.has(r.id))
const only=param('only')?.split(','),supp=opt('supp'),tag=supp?'余项导航':only?'抽点导航':'原点导航'
const ramp=byId.get('q5-c-db571c290dd916d2')
let targets=[...bldg,...original,...former,{...ramp,reason:'螺城坡脚旧街道回归'}]
if(supp){
 const rest=await read(label+'/全城连通.json')
 targets=rest.gaps.map(t=>byId.get(t.id))
}
if(only)targets=targets.filter(r=>only.includes(r.id)||only.includes(r.town)||only.includes('海')&&islands.has(r.id))
targets=targets.map(t=>({...t,building:t.building===true,entry:byId.get(t.id)?.entry??null,island:islands.has(t.id),fixed:ids.has(t.id)}))
await browser(tag,5270,async({p,rep,check,snap})=>{
 rep.rows=[]
 if(!only&&!supp)check(original.length===260&&former.length===17&&targets.length===280,'漏项')
 for(let i=0;i<targets.length;i+=3){
  const results=await p.evaluate(data=>data.map(t=>{
   const q=quanzhou,m=quanzhouMap,id=t.id
   const r={id,town:t.town,district:t.district,reason:t.reason,building:!!t.building,island:t.island,fixed:t.fixed,notes:[],walk:0,boat:0,probes:0,legs:[],blocked:null,ok:false}
   const check=(b,s)=>{if(!b)r.notes.push(s)}
   const dist=(a,b)=>a&&b?Math.hypot(a[0]-b[0],a[1]-b[1]):Infinity
   const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
   const len=path=>path.slice(1).reduce((s,b,i)=>s+dist(path[i],b),0)
   const origin=[16.7,8.06]
   try{
    if(!m.focus(id))throw Error('地图无法定位')
    const v=m.visible(),info=v.selected,selected=info?.id
    r.name=info?.name
    const link=t.building?q.getBuildingLink(id):null
    const expected=t.building?link?.path[0]:t.entry
    if(t.building){
     const b=m.building(id)
     check(eq(b.rings,t.body),'旧楼轮廓不一致')
     check(!!link&&eq(link.path,b.link?.path),'地图与楼前接线不一致')
     check(v.links.includes(id)&&v.buildings.includes(id),'大地图未显示楼前线或建筑')
     r.doorPath=link?.path
    }else{
     const mStreet=m.street(id),street=q.getStreet(id)
     r.overlay=Math.abs(mStreet.displayedMeters-mStreet.currentMeters)
     check(r.overlay<.06&&mStreet.currentMeters>.01&&dist(street.entry,t.entry)<.0001,'高亮或入口变化')
    }
    r.expected=expected
    const card=document.querySelector('#explorer .ex-card'),button=card?.querySelector('[data-action=route]')
    if(!button||button.disabled)throw Error('无可用导航按钮')
    const started=performance.now();button.click()
    r.ms=Math.round(performance.now()-started)
    const s=q.state,route=s.live.route,w=s.waypoint
    check(!(s.god||s.air)&&dist(origin,[s.x,s.z])<.05,'起点已变')
    check(selected===(t.building?'building:':'street:')+id&&selected===w?.id,'目的地编号不一致')
    check(dist(expected,w?.door)<.015,'标记不在原点')
    if(!s.navOk||!route?.ok)throw Error(route?.reason||'无可达路径')
    const legs=route.ferries||[]
    r.meters=s.navDistance
    check(legs.length===(t.island?1:0),'陆路或渡运分段数错误')
    const land=(p,a,b)=>{
     check(p?.length>=2&&dist(a,p[0])<.05&&dist(b,p.at(-1))<.05,'陆段未接上')
     if(!p?.length)return
     const w=q.inspectPath(p,.2)
     r.probes+=w.samples;r.walk+=len(p)
     if(!w.ok){r.blocked??=w;check(false,'陆段'+w.reason+' '+w.point)}
    }
    land(route.path,origin,legs[0]?.from||expected)
    for(let j=0;j<legs.length;j++){
     const l=legs[j],line=[l.from,...l.water,l.to],meters=len(line)
     check(l.water.length>=2&&meters>5&&Math.abs(l.distance-meters)<.25&&!l.reverse,'航线方向或长度异常')
     const transfer=[dist(l.from,l.water[0]),dist(l.water.at(-1),l.to)]
     const foot=q.inspectPath(l.water,.5)
     check(!foot.ok,'水上整段被当成陆路')
     r.legs.push({id:l.id,from:l.from,to:l.to,water:l.water,meters,transfer,after:len(l.after),onFootBlocked:!foot.ok})
     r.boat+=meters
     land(l.after,l.to,legs[j+1]?.from||expected)
    }
    if(t.building){
     const tail=route.path.slice(-link.path.length).reverse()
     check(tail.length===link.path.length&&tail.every((p,i)=>dist(p,link.path[i])<.01),'未到指定路面或楼前路走向不符')
    }
    r.delta=Math.abs(r.walk+r.boat-s.navDistance)
    check(r.delta<.25,'实际距离差 '+r.delta)
    r.ok=!r.notes.length
   }catch(e){r.notes.push(String(e))}
   return r
  }),targets.slice(i,i+3))
  rep.rows.push(...results)
  if(i===0||results.at(-1)?.island||results.at(-1)?.building||results.some(r=>!r.ok)&&!rep.errorShot){
   if(results.some(r=>!r.ok))rep.errorShot=true
   await next(p,1);await snap(tag+'-'+results.at(-1)?.id.replaceAll(':','-'))
  }
  if(i%12===0||i+3>=targets.length)await save(tag+'进度',{done:rep.rows.length,total:targets.length,errors:rep.rows.filter(r=>!r.ok).map(r=>[r.id,r.notes])})
 }
 const n=fn=>rep.rows.filter(fn).length,bad=rep.rows.filter(t=>!t.ok),sum=k=>rep.rows.reduce((s,r)=>s+(r[k]||0),0)
 rep.info={total:rep.rows.length,ok:n(t=>t.ok),land:n(t=>t.ok&&t.fixed&&!t.island),island:n(t=>t.ok&&t.island),building:n(t=>t.ok&&t.building),other:n(t=>t.ok&&!t.fixed&&!t.building),probes:sum('probes'),landMeters:Math.round(sum('walk')),boatMeters:Math.round(sum('boat')),longest:Math.round(Math.max(0,...rep.rows.map(r=>r.meters||0)))}
 check(!bad.length,'未通过 '+bad.length+' '+JSON.stringify(bad.slice(0,3).map(t=>[t.id,t.notes])))
 check(rep.rows.length===targets.length&&new Set(rep.rows.map(r=>r.id)).size===targets.length,'检查缺项或重复')
 await table(tag,[['编号','区县','镇街','对象','原问题','方式','目标坐标','全程米','陆路米','渡运米','航线','地面探点','导航计算毫秒','结果','异常'],...rep.rows.map(r=>[r.id,r.district,r.town,r.name,r.reason,r.island?'陆路＋游戏渡运':'陆路',r.expected,r.meters?.toFixed(2),r.walk.toFixed(2),r.boat.toFixed(2),r.legs.map(l=>l.id),r.probes,r.ms,r.ok?'通过':'待复核',r.notes])])
})
