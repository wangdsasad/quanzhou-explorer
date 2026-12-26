import {browser,read,save,next,opt,param,label} from './浏览器.mjs'
import {existsSync} from 'node:fs'
const older=opt('baseline'),evidence=await read((older?param('from')||'预检':label)+'/证据核对.json')
const ref=await read('首测/三地楼体.json')
const outlines=new Map((await read('../../expansion/world/sceneGeometry.json')).buildings.map(x=>[x.id,x.ring]))
let tuned={}
try{tuned=await read('机位.json')}catch{}
if(opt('standard'))tuned={}
if(param('match')){
 const same=await read((param('from')||'预检')+'/'+param('match')+'明细.json')
 tuned=Object.fromEntries(same.map(r=>[r.id,r.view]))
}
const name=id=>'近景-'+id.replaceAll(/[^a-zA-Z0-9_-]/g,'_')
if(!opt('flight'))throw Error('请用 --flight 固定飞行按键的持续时间')
const target=(id,b,ring)=>{
 if(tuned[id])return tuned[id]
 if(id==='old:0')return {at:[-10,11,16],target:[0,10,0]}
 const [x,z,w,d,h,y]=b.pose
 const i=ring.face?.edge??2, a=b.ring[i],c=b.ring[(i+1)%b.ring.length]
 const dx=c[0]-a[0],dz=c[1]-a[1],l=Math.hypot(dx,dz)
 const sign=Math.sign((a[0]-x)*dz-(a[1]-z)*dx),nx=dz/l*sign,nz=-dx/l*sign
 const fraction=(ring.span?(ring.span[0]+ring.span[1])/2:.5)
 const cx=a[0]+dx*fraction,cz=a[1]+dz*fraction,dist=Math.max(h*.93,Math.min(78,l*.79))
 return {at:[cx+nx*dist,Math.min(15,h*.64),cz+nz*dist],target:[cx,.49*h,cz]}
}
const shotlist=evidence.buildings.filter(r=>(!param('match')||tuned[r.buildingId])&&(!param('only')||new RegExp(param('only')).test(r.buildingId)))
// Identical camera requests can reuse the earlier flight in the frozen pre-change game.
// Current game captures are always taken anew.
const frozen=older&&opt('reuse')?await read('首批822088/基线机位明细.json'):[]
await browser(param('out')||'近景飞检',5278,async({p,rep,check,snap,open})=>{
 rep.rows=[]
 rep.reused=[]
 if(frozen.length)check(rep.sha==='d8936a05c900888faca18f4b12b8cd495b5f362bd1a568ddbe252988c180b3a7','沿用机位旧文件内容变化')
 await p.evaluate(()=>window.__clockStep(16))
 await next(p)
 for(const row of shotlist){
  const id=row.buildingId,ring=outlines.get(id)
  const earlier=frozen.find(t=>t.id===id&&t.street===row.streetId&&t.err<.03&&t.file===name(id)+'.jpg'&&JSON.stringify(t.view)===JSON.stringify(tuned[id]))
  if(earlier&&existsSync(label+'/'+earlier.file)){
   rep.rows.push(earlier);rep.reused.push(id);continue
  }
  const base=ref.find(t=>t.id===id)??(ring?{ring,pose:[0,1].map(i=>ring.reduce((s,k)=>s+k[i],0)/ring.length).concat([0,0,id==='front:P01'?3.1:9.4,0])}:undefined)
  if(opt('skip')&&existsSync(label+'/'+name(id)+'.jpg'))continue
  await open()
  const state=await p.evaluate(({id,street,older})=>{
   const q=window.quanzhou,m=window.quanzhouMap
   const ok=m.focusFootage?.(id)||older&&(m.focus(id)||m.focus('building:'+id)||m.focus(id.startsWith('front:')?'old:0':street))
   const point=m.visible().selected
   if(!ok||!point)return null
   const link=(point.id===id||point.id==='building:'+id)?q.getBuildingLink?.(id):null
   const aim=link?.path?.[0]??[point.x,point.z]
   return {aim,point,linkOk:link?q.inspectPath(link.path).ok:null}
  },{id,street:row.streetId,older})
  if(!state){check(false,'找不到地图楼体 '+id);continue}
  await p.locator('.ex-card [data-action=god]').first().click({timeout:9000})
  await next(p,4)
  const init=await p.evaluate(id=>({god:window.quanzhou.state.god,cam:window.quanzhou.state.cam,facade:window.quanzhouFootage3D?.building(id)}),id)
  check(init.god,'飞行未开启 '+id)
  let view=tuned[id]??init.facade?.view??((base||id==='old:0')?target(id,base,row):undefined)
  if(!view){check(false,'未取得机位 '+id);continue}
  const [sx,sy,sz]=init.cam,[tx,tz]=state.aim, angle=Math.atan2(tx-sx,tz-sz),d=Math.hypot(tx-sx,tz-sz)
  const pitch=Math.atan2(7-sy,d)
  check(Math.abs(d-86)<.01,'地图焦点不符 '+id+' '+d)
  const [ax,ay,az]=view.at,[bx,by,bz]=view.target
  const da=Math.atan2(bx-ax,bz-az)-angle,dp=Math.atan2(by-ay,Math.hypot(bx-ax,bz-az))-pitch
  const delta=[-Math.atan2(Math.sin(da),Math.cos(da))/.0041,-dp/.0034]
  const f=(ax-sx)*Math.sin(angle)+(az-sz)*Math.cos(angle),r=-(ax-sx)*Math.cos(angle)+(az-sz)*Math.sin(angle)
  const steps=[['KeyW','KeyS',f],['KeyD','KeyA',r],['KeyE','KeyQ',ay-sy]]
  const pos=await p.evaluate(async steps=>{
   const press=(code,active)=>window.dispatchEvent(new KeyboardEvent(active?'keydown':'keyup',{code,bubbles:true,cancelable:true}))
   const tick=()=>new Promise(r=>requestAnimationFrame(r))
   await tick()
   press('ShiftLeft',true)
   for(const [plus,minus,dist] of steps){
    const code=dist>0?plus:minus
    let remaining=Math.abs(dist)
    press(code,true)
    while(remaining>.00001){const during=Math.min(125,remaining/640*1000);window.__clockStep(during);await tick();remaining-=during*.64}
    press(code,false)
   }
   press('ShiftLeft',false)
   window.__clockStep(16)
   await tick()
   return window.quanzhou.state.cam
  },steps)
  await p.evaluate(()=>window.addEventListener('pointerdown',e=>window.__pt=[e.target,e.pointerId,e.clientX,e.clientY],{once:true,capture:true}))
  await p.mouse.move(580,380);await p.mouse.down()
  const element=await p.evaluate(([dx,dy])=>{
   const [el,pointerId,x,y]=window.__pt
   el.dispatchEvent(new PointerEvent('pointermove',{pointerId,buttons:1,clientX:x+dx,clientY:y+dy,bubbles:true}))
   return el.tagName
  },delta)
  await p.mouse.up()
  await next(p,4)
  const info=await p.evaluate(id=>({render:window.quanzhouFootage3D?.building(id),calls:window.quanzhou.state.draw,cam:window.quanzhou.state.cam}),id)
  const err=Math.hypot(...pos.map((v,i)=>v-view.at[i]))
  check(err<.03,'飞行偏差 '+id+' '+err.toFixed(3))
  if(!older){check(info.render?.status==='drawn'&&info.render?.applied?.length,'未生效 '+id+' '+info.render?.status);check(info.render?.lod===0,'非近景 '+id)}
  check(state.linkOk!==false,'入口不通 '+id)
  await snap(name(id))
  rep.rows.push({id,street:row.streetId,view,state,init,pos,err,element,...info,file:name(id)+'.jpg'})
  await save((param('out')||'近景飞检')+'明细',rep.rows)
  console.log(id,element,d.toFixed(2),err.toFixed(3),info.render?.status,info.render?.pending)
 }
 await save((param('out')||'近景飞检')+'明细',rep.rows)
 rep.info={models:rep.rows.length,reused:rep.reused.length,drawn:rep.rows.filter(t=>t.render?.applied?.length).length,applied:rep.rows.reduce((s,x)=>s+(x.render?.applied?.length??0),0)}
})
