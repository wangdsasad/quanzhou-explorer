import {read,run} from './实机环境.mjs'
import {createHash} from 'node:crypto'
const quick=process.argv.includes('--quick')
await run('铺装实物',async({p,rep,check,json,table})=>{
 const strips=await read('../../src/sceneLinksData.json')
 const all=quick?strips.filter((s,i)=>i%29===0):strips,rows=rep.rows=[]
 rep.fileHash=createHash('sha256').update(JSON.stringify(strips)).digest('hex')
 const start=Date.now()
 for(let i=0;i<all.length;i+=40){
  const cur=await p.evaluate(strips=>{
   const q=window.quanzhou
   return strips.map(([id,x,z,u,v,width,kind,y=-.009])=>{
    const a=.479,x1=x+(u-x)*a,z1=z+(v-z)*a
    const layers=q.inspectGround(x1,z1)
    const top=layers.find(h=>h.link&&h.tileLinkIds?.includes(id)&&Math.abs(h.y-y)<.002)
    const probe=q.probeSurface(x1,z1)
    const buried=layers.find(h=>!h.link&&h.y>y+.003&&h.y<y+.21&&['grass','road','sidewalk','oldPaving'].includes(h.kind))
    return {id,kind,x:x1,z:z1,width,y,mesh:top?.name,visible:!!top,ground:probe.floor,walk:probe.walkable,wall:probe.clearanceWall,buried:buried&&[buried.kind,buried.y,buried.name]}
   })
  },all.slice(i,i+40))
  rows.push(...cur)
  if(i%400===0)await json('铺装实物进度',{rows:rows.length,total:all.length,elapsed:Date.now()-start})
 }
 const ids=k=>new Set(rows.filter(r=>k===r.kind).map(r=>r.id)).size
 const bad=rows.filter(r=>!r.visible||!r.walk||r.wall||!Number.isFinite(r.ground)||r.buried)
 Object.assign(rep.info,{tested:rows.length,buildings:ids('building'),streets:ids('street'),router:ids('router'),missing:rows.filter(r=>!r.visible).length,walkFail:rows.filter(r=>!r.walk).length,wall:rows.filter(r=>r.wall).length,buried:rows.filter(r=>r.buried).length,elapsed:Date.now()-start})
 check(rows.length>0&&!bad.length,'铺装需复核 '+bad.length+' '+bad.slice(0,4).map(r=>r.id))
 await table('三维铺装射线',[['所属编号','用途','X','Z','宽度','目标高度','实际网格','行走','宽裕受阻','疑似被覆盖'],...rows.map(r=>[r.id,r.kind,r.x.toFixed(4),r.z.toFixed(4),r.width,r.y,r.mesh,r.walk,r.wall,r.buried])])
},5222)
