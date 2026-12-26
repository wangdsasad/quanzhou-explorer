import {browser,read,save,next,opt,param,label,table} from './浏览器.mjs'
const data=await read(label+'/证据核对.json')
const list=data.buildings.filter(t=>!param('only')||new RegExp(param('only')).test(t.buildingId))
const title=param('out')||'看立面'
await browser(title,21612,async({p,rep,check,snap,open})=>{
 const root='#explorer[open]',select='.ex-card [data-action=viewFootage]'
 if(param('size')){const [width,height]=param('size').split('x').map(Number);await p.setViewportSize({width,height});await next(p)}
 rep.rows=[]
 const api=await p.evaluate(()=>window.quanzhouMap.footage())
 rep.index=api
 check(api.buildings===data.buildings.length&&!api.missing.length,'地图条目计数')
 const before=await p.evaluate(()=>{const s=window.quanzhou.state;return [s.x,s.z]})
 for(const entry of list){
  const id=entry.buildingId,fields=Object.keys(entry.params),issues=[]
  const remember=(ok,msg)=>{if(!ok)issues.push(msg)}
  const file=(param('size')?'实测-'+param('size')+'-':'实测-')+id.replaceAll(/[^a-zA-Z0-9_-]/g,'_')
  await open()
  const actual=await p.evaluate(id=>{
    const m=window.quanzhouMap,a=window.quanzhouFootage3D
    if(!m.focusFootage(id))return {error:'定位失败'}
    const f=m.footageItem(id),view=a?.camera(id)
    return {name:f.title,scope:f.scope,district:f.district,town:f.town,view,proof:document.querySelector('.ex-card [data-proof]')?.dataset.proof,focus:m.visible().selected?.id}
  },id)
  remember(actual.proof===id,'卡片不符')
  const ready=await p.locator(select).count()
  const r={id,street:entry.streetId,fields,...actual,ready,issues}
  if(!ready)issues.push('无看立面按钮')
  else{
   try{
    await p.locator(select).first().click({timeout:4800})
    await next(p,5)
    Object.assign(r,await p.evaluate(id=>{
     const a=window.quanzhouFootage3D,s=window.quanzhou.state,render=a?.building(id),cam=s.cam,view=a?.camera(id),m=window.quanzhouMap
     return {cam,god:s.god,map:s.explorer,at:[s.x,s.z],err:view?Math.hypot(...cam.map((v,i)=>v-view.at[i])):null,view,render,draw:s.draw}
    },id))
    remember(r.god&&!r.map,'未开启上帝视角')
    remember(r.err!==null&&r.err<.03,'取景点不匹配')
    remember(r.render?.status==='drawn'&&r.render?.applied?.length,'未绘制')
    remember(r.render?.lod===0,'非近景 '+r.render?.lod)
    remember(r.render?.frameIds?.length===entry.frameIds.length&&entry.frameIds.every(k=>r.render.frameIds.includes(k)),'帧关联变化')
    remember(r.render?.streetId===entry.streetId&&r.render?.id===id,'绘制对象错误')
    const correct=data.corrections.find(t=>t.id===id)
    if(correct)remember(correct.fronts.some(e=>e.edge===r.render?.face?.edge&&e.part===r.render?.face?.part),'改正后的贴附面不同')
    else remember(r.render?.face?.edge===entry.face?.edge||entry.face?.edge===undefined||id.startsWith('front:'),'贴附面不同')
    remember(!r.render?.pending?.length,'尚未应用 '+r.render?.pending?.join(','))
    remember(Math.hypot(r.at[0]-before[0],r.at[1]-before[1])<.01,'擅自移动玩家')
    if(!r.map){await snap(file);r.file=file+'.jpg';await open()}
    await next(p,2)
    r.return=await p.evaluate(()=>{const doc=document.querySelector('.ex-card [data-proof]');return {id:doc?.dataset.proof,applied:[...doc?.querySelectorAll('[data-applied=true]')||[]].map(k=>k.dataset.param)}})
    remember(r.return.id===id,'M 返回卡片错位')
    remember(r.return.applied.length===r.render?.applied?.length,'已绘制数不匹配')
   }catch(e){issues.push(e.message.slice(0,160))}
  }
  rep.rows.push(r)
  if(issues.length){check(false,id+' '+issues.join(' '));console.log(id,issues)}
  await save(title+'明细',rep.rows)
 }
 rep.info={items:rep.rows.length,shots:rep.rows.filter(t=>t.file).length,pass:rep.rows.filter(t=>!t.issues.length).length,applied:rep.rows.reduce((s,t)=>s+(t.render?.applied?.length||0),0)}
 const last=rep.rows.filter(x=>x.file).at(-1)
 if(last){
  await p.evaluate(id=>window.quanzhouMap.focusFootage(id),last.id)
  await p.locator(select).first().click({timeout:5500})
  await next(p)
  await p.keyboard.press('v');await next(p)
  const after=await p.evaluate(()=>{const s=window.quanzhou.state;return [s.x,s.z,s.god]})
  rep.restore={before,after}
  check(!after[2]&&Math.hypot(after[0]-before[0],after[1]-before[1])<.12,'V 返回玩家或位置错误')
 }
 await table(title+'逐项',[['对象','区县','镇街','楼名','范围','屏幕截图','近景层级','参数数','已绘制','挂起','检查问题'],...rep.rows.map(t=>[t.id,t.district,t.town,t.name,t.scope,t.file,t.render?.lod,t.fields.length,t.render?.applied,t.render?.pending,t.issues.join('，')])])
})
