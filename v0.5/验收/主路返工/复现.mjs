import {browser,save,read,table} from './浏览器.mjs'
const entries=await read('基线/remaining.json')
const old=['base-lot:1542','base-lot:1543']
await browser('故障复现',5232,async({p,rep,check,snap})=>{
 check(rep.sha==='75117ab80a9ad4824fe09d679b2e387988152bf0c6ca7d65ff1d13de68823cd7','基准版本不同')
 rep.doors=[]
 for(const id of old){
  const s=await p.evaluate(id=>{
   const q=window.quanzhou,m=window.quanzhouMap
   const found=m.focus(id),r=m.building(id),btn=document.querySelector('#explorer .ex-card [data-action="route"]')
   return {id,found,body:r?.rings,link:q.getBuildingLink(id)??null,hasButton:!!btn,disabled:!!btn?.disabled,card:document.querySelector('#explorer .ex-card')?.innerText.slice(0,440)}
  },id)
  rep.doors.push(s)
  check(s.found&&s.body?.length>0&&!s.link,'基线楼前状态异常 '+id)
  await snap(id.replace(':','-'))
 }
 rep.rows=[]
 for(let i=0;i<entries.length;i+=4){
  const rows=await p.evaluate(data=>data.map(({id,entry,town,district,reason})=>{
   const q=window.quanzhou,m=window.quanzhouMap
   if(!m.focus(id))throw Error(id)
   const card=document.querySelector('#explorer .ex-card'),b=card.querySelector('[data-action="route"]')
   const selected=m.visible().selected?.id
   if(!b)throw Error('无导航按钮 '+id)
   b.click()
   const {x,z,waypoint,navOk,live}=q.state
   const delta=Math.hypot(waypoint?.door[0]-entry[0],waypoint?.door[1]-entry[1])
   const reproduced=!navOk&&waypoint?.id==='street:'+id&&selected===waypoint.id&&Math.hypot(x-16.7,z-8.06)<.05&&delta<.15&&live?.route?.reason?.includes('未找到可通行路线')
   return {id,district,town,entry,reason,selected,delta,navOk,detail:live?.route?.reason,reproduced}
  }),entries.slice(i,i+4))
  rep.rows.push(...rows)
  if(i===0)await snap('未接入')
  if(i%20===0)await save('进度',{done:rep.rows.length,bad:rep.rows.filter(r=>!r.reproduced).length})
 }
 rep.info={total:rep.rows.length,repeated:rep.rows.filter(r=>r.reproduced).length,doors:rep.doors.filter(r=>!r.link).length}
 check(rep.info.repeated===260&&new Set(rep.rows.map(r=>r.id)).size===260,'原始未通清单与实机不同')
 await table('故障复现',[['街段','区县','镇街','原入口','旧版原因','复测结果','是否重现'],...rep.rows.map(r=>[r.id,r.district,r.town,r.entry,r.reason,r.detail,r.reproduced])])
})
