import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import * as T from 'three'
const load=async f=>JSON.parse(await readFile(f,'utf8'))
const region=await load('public/region.json'),base=await load('expansion/geo/base.json')
const data=await load('src/clockreal/towerSurvey.json')
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true}})
try{
 const {Pen}=await server.ssrLoadModule('/src/geometry.ts')
 const {towerSurvey}=await server.ssrLoadModule('/src/clockreal/towerSurvey.ts')
 const {Envelopes,legacyTrim}=await server.ssrLoadModule('/src/clockreal/towerMesh.ts')
 const survey=towerSurvey([...region.lots,...base.lots],region.lots.length)
 const result={tag:0,levels:0,outline:0,pitched:0,synthetic:0,originalHeights:[],heights:[],storeys:[],min:0,max:0}
 const heights=[],storeys=[],sourceHeights=[],errors=[]
 const material=new T.MeshStandardMaterial()
 function check(lot,record){
  const [x,z,w,d,a,h]=lot
  // Match the exact single precision coordinates in the merged county mesh.
  const p=new Pen().at(x,z,a)
  p.box(0,h*.5-.06,0,w,h+.13,d,0xffffff)
  const g=p.finish().children[0].geometry.attributes.position
  const x0=g.getX(16),z0=g.getZ(16),x1=g.getX(17),z1=g.getZ(17),x2=g.getX(20),z2=g.getZ(20)
  const box={x:(x0+x2)/2,z:(z0+z2)/2,w:Math.hypot(x1-x0,z1-z0),d:Math.hypot(x1-x2,z1-z2),h}
  const args=[box.x,box.z,box.w,box.d,Math.atan2(z1-z0,x1-x0),h]
  const hit=survey.plan(...args)
  if(!hit){errors.push(['lookup',lot]);return}
  const {b,ring}=hit
  assert.equal(survey.plan(...args).b.h,b.h)
  if(!record){
   assert.equal(hit.basis,'synthetic')
   heights.push(b.h);sourceHeights.push(h);storeys.push(b.rows)
   result.synthetic++
  }else{
   const [,source,tag,levels]=record
   assert.equal(hit.source,source)
   if(tag){assert.equal(b.h,tag);result.tag++}
   else if(levels){assert.equal(b.h,levels*3.2);result.levels++}
   else assert.equal(b.h,h)
   if(levels>1)assert.equal(b.rows,levels)
  }
  if(ring?.length){
   const e=new Envelopes()
   e.mapped(b,ring)
   const mesh=e.finish(material),geo=mesh.geometry
   assert.ok(geo.attributes.position.array.every(Number.isFinite))
   assert.equal(geo.attributes.position.count,geo.attributes.qzPlan.count)
   assert.equal(geo.attributes.position.count,geo.attributes.qzFace.count)
   const pos=geo.attributes.position
   let area=0,top=0
   for(let i=0;i<ring.length;i++){
    const [u,v]=ring[i],[s,t]=ring[(i+1)%ring.length]
    area+=u*t-v*s
    assert.ok(Math.abs((u-x)*Math.cos(a)+(v-z)*Math.sin(a))<w/2+.003)
    assert.ok(Math.abs((v-z)*Math.cos(a)-(u-x)*Math.sin(a))<d/2+.003)
   }
   for(let i=0;i<geo.index.count;i+=3){
    const [u,v,t]=geo.index.array.subarray(i,i+3)
    if(geo.attributes.normal.getY(u)<.9||Math.abs(pos.getY(u)-b.h)>.01)continue
    top+=(pos.getZ(v)-pos.getZ(u))*(pos.getX(t)-pos.getX(u))-(pos.getX(v)-pos.getX(u))*(pos.getZ(t)-pos.getZ(u))
   }
   assert.ok(Math.abs(top-Math.abs(area))<Math.max(1,Math.abs(area)*.002),hit.source+' roof')
   geo.dispose();result.outline++
  }
  if(h<16&&!ring?.length&&b.h===h)return
  const roof=new Pen().at(x,z,a)
  if(h<16&&w<43&&d<39){
   for(const sign of [-1,1])roof.box(0,h+d*.064,sign*d*.25,w+.92,.28,d*.528+.48,0xffffff,.27*sign)
   roof.box(0,h+d*.135,0,w+1.04,.26,.4,0xffffff)
   result.pitched++
  }else{
   roof.box(0,h+.18,0,w+.42,.47,d+.42,0xffffff)
   roof.box(w*.16,h+1.24,0,w*.29,2.18,d*.45,0xffffff)
   roof.box(0,1.3,0,w+.24,2.67,d+.24,0xffffff)
   for(let i=4.2;i<h;i+=3.2)roof.box(0,i,0,w+.32,.14,d+.32,0xffffff)
  }
  roof.box(0,0,0,w,.07,d,0xffffff)
  const old=roof.finish().children[0]
  legacyTrim(old,[box])
  if(old.geometry.index.count!==36)errors.push(['trim',lot,old.geometry.index.count/36-1])
 }
 for(const row of data.records)check(row[0],row)
 for(const [i] of data.synthetic)check(region.lots[i])
 result.heights=new Set(heights).size;result.storeys=new Set(storeys).size
 result.originalHeights=Array.from(new Set(sourceHeights)).sort()
 result.min=Math.min(...heights);result.max=Math.max(...heights)
 console.log(result,'errors',errors.length,errors.slice(0,4))
 assert.equal(errors.length,0)
 assert.ok(result.heights>2&&result.outline>0&&result.levels>0&&result.tag>0)
 await mkdir('验收/全图建筑P1',{recursive:true})
 await writeFile('验收/全图建筑P1/数据核对.json',JSON.stringify(result,null,2)+'\n')
}finally{await server.close()}
