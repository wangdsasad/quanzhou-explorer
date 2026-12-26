import {browser,read,save,table,next,opt,param,label} from './浏览器.mjs'
const proof=await read(label+'/证据核对.json')
const base=await read('首测/三地街段.json')
const index=new Map(base.map(t=>[t.id,t]))
const expected=[...proof.streets,...proof.buildings].map(x=>({
 id:x.buildingId??x.streetId,streetId:x.streetId,isBuilding:!!x.buildingId,district:index.get(x.streetId).district,
 frames:x.frameIds.map(i=>{const f=proof.frames.find(t=>t.id===i);return {id:i,time:f.time,url:f.video.url}}),params:x.params||{},anchors:x.anchors
}))
await browser(param('out')||'实拍实机',21583,async({p,rep,check,snap,open})=>{
 const m=await p.evaluate(()=>window.quanzhouMap.footage())
 rep.map=m
 check(!m.missing.length,'地图漏列 '+m.missing)
 check(m.streets===proof.streets.length&&m.buildings===proof.buildings.length,'数据与来源计数不同')
 const click=async sel=>p.locator(sel).first().click({timeout:5000})
 const cards='.ex-card',root='#explorer[open]'
 await click(root+' [data-action=footage]')
 await next(p)
 await snap('实拍地图')
 rep.filters=[]
 const districts=['丰泽区','鲤城区','晋江市']
 for(const district of districts)for(const isBuilding of [false,true]){
   const kind=isBuilding?'单栋':'街段',desired=expected.filter(e=>e.district===district&&e.isBuilding===isBuilding).map(e=>e.id)
   await p.locator('.ex-films select').selectOption(district)
   await click('[data-film-kind="'+kind+'"]')
   const ids=await p.locator(root+' [data-row][data-id]').evaluateAll(rows=>rows.map(n=>n.dataset.id))
   const match=ids.length===Math.min(ids.length,desired.length)&&ids.every(id=>desired.includes(id))&&(!desired.length||!!ids.length)
   rep.filters.push({district,kind,visible:ids.length,expected:desired.length,match,extra:ids.filter(id=>!desired.includes(id)),missing:desired.filter(id=>!ids.includes(id))})
   check(match,'筛选异常 '+district+kind)
 }
 rep.rows=await p.evaluate(values=>{
  const m=window.quanzhouMap,q=window.quanzhou,out=[]
  for(const r of values){
    const issues=[],ok=(cond,msg)=>{if(!cond)issues.push(msg)}
    if(!m.focusFootage(r.id)){out.push({id:r.id,issues:['无法选择该项']});continue}
    const item=m.footageItem(r.id),p=m.visible().selected,el=document.querySelector('.ex-card [data-proof]')
    const card=el?.textContent||'',f=[...el?.querySelectorAll('[data-shot]')||[]],params=[...el?.querySelectorAll('[data-param]')||[]]
    ok(item.id===r.id&&r.streetId===item.source.streetId&&item.district===r.district,'条目非指定区街')
    ok(el?.dataset.proof===r.id,'卡片 ID')
    ok(r.anchors.every(s=>card.includes(s)),'锚点')
    ok(r.frames.every(k=>f.some(el=>el.textContent.includes(k.time)&&el.querySelector('a').href.split('?')[0]===k.url.split('?')[0]))&&new Set(r.frames.map(k=>k.url+'@'+k.time)).size===f.length,'来源时码')
    ok(Object.keys(r.params).length===params.length&&Object.entries(r.params).every(([key,v])=>params.some(k=>k.dataset.param===key&&k.dataset.method===v.method)&&JSON.stringify(item.source.params[key].value)===JSON.stringify(v.value)),'逐项参数')
    const road=m.street(r.streetId),street=q.getStreet(r.streetId),diff=Math.abs(road.currentMeters-road.displayedMeters)
    ok(street&&diff<.015,'地图线长度 '+diff)
    let from,entry
    if(r.isBuilding){
     const building=m.building(r.id),link=q.getBuildingLink?.(r.id)
     ok(p.id===r.id||p.id.endsWith(r.id)||p.buildingId===r.id,'选错模型 '+p.id)
     if(!building?.rings?.length){
      const point=q.pois.find(i=>i.id===r.id)
      ok(point&&p.id===r.id&&Math.hypot(point.x-p.x,point.z-p.z)<.01,'地图没有对应轮廓或同位专模地标')
     }
     if(link?.path){const check=q.inspectPath(link.path);entry={ok:check.ok,points:link.path.length};ok(check.ok,'接路不通')}
     from=building?.rings?.length
    }else{
     ok((p.streetId??p.id)===r.id,'选错街段')
     const point=q.streetRuntimeLanding(r.id)
     if(point&&typeof point.x==='number')ok(q.isWalkable(point.x,point.z),'入口不通')
    }
    out.push({id:r.id,street:r.streetId,title:item.title,point:p.id,x:p.x,z:p.z,district:item.district,town:item.town,frames:f.length,params:params.length,rings:from,entry,issues})
  }
  return out
 },expected)
 for(const row of rep.rows)check(!row.issues.length,row.id+' '+row.issues.join('，'))
 const focus=async id=>{check(await p.evaluate(id=>window.quanzhouMap.focusFootage(id),id),'选择失败 '+id);await next(p,3)}
 for(const [id,t] of [['old:0','钟楼'],['jn-r2-building-osm-way-1217925592-p01-jn','朝东楼'],['fz-r2-b-63f06c04c6d820f4','旧站房']]){
  if(!expected.some(r=>r.id===id))continue
  await focus(id);await snap('地图-'+t)
 }
 const link=expected.find(t=>t.id==='q5-i-13b1b31ef62d5122')
 if(link){
   await focus(link.id)
   await click(cards+' [data-action=walk]')
   await next(p,6)
   const landing=await p.evaluate(id=>{
    const q=window.quanzhou,s=q.state,d=q.getBuildingLink(id).path[0]
    return {id,where:[s.x,s.z],door:d,delta:Math.hypot(s.x-d[0],s.z-d[1]),god:s.god,clear:q.isWalkable(s.x,s.z),map:s.explorer}
   },link.id)
   rep.walk=landing
   check(landing.delta<.08&&!landing.god&&landing.clear&&!landing.map,'实拍卡片步行落点异常')
   await snap('步行到安海')
   await open()
 }
 rep.info={total:rep.rows.length,errors:rep.rows.filter(k=>k.issues.length).length,filters:rep.filters.filter(t=>t.match).length,walk:rep.walk?.delta}
 await table('地图实测',[['编号','街段','显示名','区县','镇街','地图 X','地图 Z','来源数','参数数','探测异常'],...rep.rows.map(t=>[t.id,t.street,t.title,t.district,t.town,t.x,t.z,t.frames,t.params,t.issues.join('，')])])
})
