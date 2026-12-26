import {browser,read,save,table,opt,param,label,next} from './浏览器.mjs'
const rows=await read(label+'/'+(opt('candidate')?'候选地块':'地块复测')+'.json')
const source=await read(label+'/证据核对.json')
const ids=new Set(source.corrections.map(t=>t.id))
await browser('地块射线',21593,async({p,rep,check,open,snap})=>{
 rep.rows=[]
 for(const k of rows){
  if(!ids.has(k.id))continue
  await open()
  const focus=await p.evaluate(id=>window.quanzhouMap.focusFootage(id),k.id)
  if(!focus||!await p.locator('.ex-card [data-action=viewFootage]').count()){check(false,k.id+' 未找到看立面');continue}
  await p.locator('.ex-card [data-action=viewFootage]').first().click({timeout:6000})
  await next(p,5)
  const result=await p.evaluate(t=>{
   const q=window.quanzhou,m=window.quanzhouMap,s=q.state,h=window.quanzhouFootage3D.building(t.id)
   const sample=([x,z])=>{
    const shots=q.inspectGround(x,z),roof=shots.filter(l=>l.roofCandidate&&l.footprintIds.includes(t.id))
    return {x,z,floor:q.floorAt(x,z),clear:q.isWalkable(x,z),wall:q.wallAt(x,z,.2),roof:roof.length,ys:roof.map(t=>t.y).slice(0,6),notable:shots.filter(l=>l.y>.1).slice(0,5).map(t=>({kind:t.kind,h:t.y,name:t.name}))}
   }
   let stand
   if(t.id==='base-lot:380'){
    // South stand is open. Probe the stepped seats, the gap behind them, and the scoreboard independently.
    const r=m.building(t.id).rings[0],a=r[16],b=r[17],len=Math.hypot(b[0]-a[0],b[1]-a[1])
    const probe=d=>sample([(a[0]+b[0])/2+(b[1]-a[1])*d/len,(a[1]+b[1])/2-(b[0]-a[0])*d/len])
    stand=[1.6,3.71,5.65,7.32,8.43].map(probe)
   }
   return {id:t.id,active:s.god&&!s.explorer,ringCount:m.building(t.id)?.rings?.length,profile:h?.profile,status:h?.status,face:h?.face,probes:t.inner.map(sample),stand,outside:t.freed?sample(t.freed):null}
  },k)
  rep.rows.push(result)
  const c=source.corrections.find(t=>t.id===k.id)
  check(result.active&&result.status==='drawn','未绘制 '+k.id)
  check(result.ringCount===k.inner.length,'分片数错 '+k.id)
  check(c.fronts.some(x=>x.edge===result.face?.edge&&x.part===result.face?.part),'贴附面不一致 '+k.id)
  if(result.stand){
   const top=t=>Math.max(0,...t.notable.filter(f=>f.kind==='mesh').map(f=>f.h))
   const [bottom,mid,high,gap,board]=result.stand.map(top)
   check(result.profile==='southStand'&&result.stand.every(t=>!t.clear&&t.wall),'露天看台阻挡失效')
   const expected=[.793+.349*2,.793+.349*5,.793+.349*8,.388+.22,8.88+5.54/2]
   check([bottom,mid,high,gap,board].every((v,i)=>Math.abs(expected[i]-v)<.005)&&result.stand[4].roof,'前后三排座椅、露天空隙或计分板未命中 '+[bottom,mid,high,gap,board])
   for(const t of result.probes)check(Math.abs(top(t)-expected[3])<.005&&t.notable.some(k=>Math.abs(k.h-.388)<.005)&&!t.clear&&t.wall,'看台中心无实心台基或阻挡失效')
  }else for(const t of result.probes)check(t.roof&&!t.clear,'楼体无实体或阻挡失效 '+k.id+' '+JSON.stringify(t).slice(0,104))
  if(result.outside)check(!result.outside.roof&&!result.outside.wall&&result.outside.clear,'旧碰撞待核 '+k.id+' '+JSON.stringify(result.outside).slice(0,102))
 }
 check(rep.rows.length===ids.size&&ids.size>=13,'独立地块漏项')
 rep.info={lots:rep.rows.length,parts:rep.rows.reduce((s,t)=>s+t.probes.length,0),release:rep.rows.filter(r=>r.outside).length}
 await table('地块射线',[['标识','模型局部','贴附边','分片','内部落点','2 米以上候选命中数','楼内不可通行','原轮廓腾出点','原轮廓是否腾空','实体顶面高度 m','南看台三排座席、平台和大屏 m'],...rep.rows.map(t=>[t.id,t.profile,t.face?.edge,t.face?.part,JSON.stringify(t.probes.map(o=>[o.x,o.z])),t.probes.map(o=>o.roof),t.probes.map(o=>!o.clear),t.outside?[t.outside.x,t.outside.z]:'无独立点',t.outside?.clear,t.probes.map(k=>k.notable[0]?.h.toFixed(3)),t.stand?.map(k=>k.notable[0]?.h.toFixed(3))])])
})
