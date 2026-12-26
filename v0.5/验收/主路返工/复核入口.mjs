import {browser,read,save,table,next} from './浏览器.mjs'
const priority=await read('基线/remaining.json'),current=new Set(priority.map(r=>r.id))
const layers=await read('../../expansion/world/layers5.json'),links=await read('../../src/roadRouterLinks.json')
const paths=await read('../../src/roadRouterFerries.json')
const doors=['base-lot:1542','base-lot:1543']
const group=r=>r.reason.includes('受限')?'受限路':r.reason.includes('离岛')?'渡运':/水|渠|渡槽/.test(r.reason)?'涉水':'接路'
const groups=['受限路','涉水','接路','渡运','楼前']
await browser('复核入口',5298,async({p,rep,check,snap,open})=>{
 const q=rep.snapshot.map
 check(q.streets===16012&&q.towns===100&&q.reviewedBuildings===556&&q.reviewedStreets===90,'原始目录退化')
 check(q.rework===262&&!q.missingRework.length&&!q.missingLinks.length&&q.linkCount===37087,'新增对象缺项')
 check(q.ferries===2&&q.layers===layers.length,'航线或分层数量不符')
 const known=await p.evaluate(()=>quanzhouMap.reworkIDs())
 check(known.streets.length===260&&known.streets.every((v,i)=>priority[i].id===v)&&doors.every(id=>known.buildings.includes(id)),'新旧复核 ID 或顺序不符')
 const first='#explorer [data-row="0"]',category='#explorer [data-action="rework"]'
 await p.locator(category).first().click();await next(p,3);await snap('返工复核')
 rep.groups={}
 for(const tag of groups){
  const expected=tag==='楼前'?doors:priority.filter(r=>group(r)===tag).map(r=>r.id)
  await p.locator('#explorer [data-issue="'+tag+'"]').click()
  await p.locator(first).first().click()
  await next(p,2)
  if(['受限路','楼前','渡运'].includes(tag))await snap('复核-'+tag)
  const result=await p.evaluate(n=>{
   const el=f=>document.querySelector('#explorer .ex-card '+f)
   const seen=[]
   for(let i=0;i<n;i++){
    const m=quanzhouMap,v=m.visible(),a=v.selected,id=a?.streetId??a?.id?.replace(/^building:/,'')
    const count=el('.ex-stepper span')?.innerText
    const actions=['walk','god','route'].every(ac=>!!el('[data-action='+ac+']:not([disabled])'))
    const r={id,count,actions}
    if(a?.streetId){
     const s=m.street(id)
     r.connections=s.connections?.map(l=>l.id)
     r.layers=s.layers?.map(l=>l.id)
     r.ferryId=s.ferryId
    }else r.link=!!m.building(id)?.link
    seen.push(r)
    el('[data-action=nextTarget]')?.click()
   }
   const first=mID()
   el('[data-action=prevTarget]')?.click()
   const last=mID()
   function mID(){const a=quanzhouMap.visible().selected;return a?.streetId??a?.id?.replace(/^building:/,'')}
   return {seen,first,last}
  },expected.length)
  const all=result.seen,ids=new Set(all.map(r=>r.id))
  const missing=expected.filter(id=>!ids.has(id))
  const failed=all.filter((r,i)=>!r.actions||!r.count?.includes((i+1)+' / '+expected.length))
  check(!missing.length&&!failed.length&&ids.size===expected.length,tag+' 缺失或编号不符 '+JSON.stringify({missing:missing.slice(0,3),failed:failed.slice(0,2)}))
  check(result.first===all[0].id&&result.last===all.at(-1).id,tag+' 切换首尾错误')
  for(const t of all){
   if(tag==='楼前'){check(t.link,t.id+'缺楼前接线');continue}
   for(const a of links.filter(s=>s.streetIds.includes(t.id)&&/^network:rw/.test(s.id)))check(t.connections?.includes(a.id),t.id+'缺少实物接线 '+a.id)
   const deck=layers.filter(row=>row.streetIds.includes(t.id))
   check(deck.every(x=>t.layers?.includes(x.id))&&deck.length===(t.layers?.length||0),t.id+'分层标记与实物不同')
   if(tag==='渡运')check(t.ferryId===paths.find(v=>v.streetIds.includes(t.id))?.id,t.id+'渡运关系错误')
  }
  rep.groups[tag]=all
 }
 const route=async id=>{
  await open();await p.evaluate(id=>quanzhouMap.focus(id),id)
  await p.locator('#explorer .ex-card [data-action="route"]').click();await next(p,2)
 }
 await route(paths[1].streetIds[0])
 rep.focus=await p.evaluate(()=>[document.activeElement.tagName,document.activeElement.className])
 const closeTest=async(key,test)=>{
  await p.keyboard.press(key);await next(p,2)
  const hidden=await p.locator('#explorer[open]').count()===0
  check(hidden,test+'按 '+key+' 未关闭')
  if(!hidden)await p.locator('#explorer [data-action=exit]').first().click()
 }
 await closeTest('m','设定目的地后')
 await open();await p.evaluate(()=>quanzhouMap.rework('楼前'));await p.locator(first).first().click()
 await p.locator('#explorer .ex-card [data-action=nextTarget]').click()
 await closeTest('Escape','切换后')
 await open();const search=p.locator('#explorer input[type=search]').first()
 await search.fill('');await search.press('m')
 check((await search.inputValue()).includes('m')&&await p.locator('#explorer[open]').count(),'误拦截搜索框')
 await search.fill('')
 await p.setViewportSize({width:390,height:844})
 await p.evaluate(()=>quanzhouMap.rework('渡运'));await next(p,4)
 await p.locator(first).first().click()
 await next(p,3)
 await snap('手机-渡运筛选')
 const mobile=await p.evaluate(()=>{
   const a=document.querySelector('.ex-card [data-action=walk]'),b=document.querySelector('#explorer')
   return {overflow:b.scrollWidth-innerWidth,button:!!a&&!a.disabled}
 })
 rep.mobile=mobile
 check(mobile.overflow<=2&&mobile.button,'手机入口布局异常')
 rep.info={total:Object.values(rep.groups).reduce((s,g)=>s+g.length,0),layers:layers.length,links:links.length,services:paths.length,mobile}
})
