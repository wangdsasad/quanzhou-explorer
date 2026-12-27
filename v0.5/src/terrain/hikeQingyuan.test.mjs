// From v0.5: node --test src/terrain/hikeQingyuan.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
import {Scene,Group} from 'three'
import {attachDrape,attachMain,attachLand,attachCounty,attachForest} from './hikePreview.mjs'
const here=fileURLToPath(new URL('.',import.meta.url))
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const area=JSON.parse(read('../../public/region.json'))
const roads=JSON.parse(read('../../expansion/world/sceneGeometry.json')).roads
const packed=read('height.json')
const req=createRequire(import.meta.url)
async function components(flat=false){
 const data=await build({stdin:{resolveDir:here,contents:`
  export {hikeQingyuan,hikeLaojun} from './hikeQingyuan'
  export {mountainLake,reservoirBed} from './hikeLakes'
  export {relief,terrainY} from './height'
`},
  platform:'node',format:'cjs',bundle:true,write:false,external:['three'],
  define:{'import.meta.env.VITE_WEST100':flat?'"on"':'"off"'},
  plugins:[{name:'height',setup(b){
   b.onResolve({filter:/height\.json\?raw$/},()=>({path:'height',namespace:'height'}))
   b.onLoad({filter:/.*/,namespace:'height'},()=>({loader:'text',contents:packed}))
  }}]})
 const mod={exports:{}}
 new Function('module','exports','require',data.outputFiles[0].text)(mod,mod.exports,req)
 return mod.exports
}
function each(line,interval,callback){
 for(let i=1;i<line.length;i++){
  const [a,b]=line[i-1],[u,v]=line[i],d=Math.hypot(u-a,v-b),n=Math.ceil(d/interval)
  for(let j=i===1?0:1;j<=n;j++)callback(a+(u-a)*j/n,b+(v-b)*j/n,(u-a)/d,(v-b)/d)
 }
}

test('来源、地形开关和整合入口',async()=>{
 const main=attachMain(read('../main.ts')),drape=attachDrape(read('drape.ts'))
 assert.ok(main.includes('mountain.clearings')&&main.includes('mountain.update'))
 assert.equal((main.match(/mountain\.surface\(/g)||[]).length,2)
 assert.ok(main.includes('album=createHike(')&&main.includes('album.tick('))
 assert.ok(drape.includes('hikeLaojun(item)'))
 assert.ok(attachLand(read('land.ts')).includes('landColour+landCover'))
 assert.ok(attachForest(read('forest.ts')).includes('partLeaves(foliage().near.clone())'))
 assert.ok(drape.includes('!mesh.userData.levelLake'))
 const county=attachCounty(read('../county.ts'))
 assert.ok(county.includes('!entranceParts(source)')&&county.includes('!filmedLots.has(source)'))
 assert.ok(county.includes('indexBlock({kind:\'building\',box,h:high?bh:bh+1})'))
 assert.throws(()=>attachMain('source changed'))
 const {hikeQingyuan}=await components(true)
 const scene=new Scene(),q=hikeQingyuan(scene,()=>{throw Error('flat map read')},[])
 q.update(1420,-3550);assert.equal(scene.children.length,0);assert.equal(q.surface(1400,-3600,null),null)
})
test('既有导览、山中支路、水面和模型加载',async()=>{
 const {hikeQingyuan,terrainY:y,relief:r,hikeLaojun,mountainLake,reservoirBed}=await components()
 const wet=area.water.map(b=>mountainLake(b)).filter(Boolean)
 assert.equal(wet.length,2)
 const bank=reservoirBed(1525,-4375,undefined)
 assert.ok(bank[20*26+4]<369.445)
 assert.ok(Math.abs(bank[4]-y(1529,-4375))<.001)
 assert.equal(reservoirBed(50,-300,undefined),undefined)
 for(const mesh of wet){
  const pos=mesh.geometry.attributes.position
  for(let i=0;i<pos.count;i++)assert.equal(pos.getY(i),pos.getY(0))
  mesh.geometry.dispose();mesh.material.dispose()
 }
 const scene=new Scene()
 const samples=[]
 each(r.path,.23,(x,z)=>samples.push([x,z,y(x,z)]))
 const lakes=area.water.slice(22,24).flatMap(r=>r[0]).map(([x,z])=>[x,z,y(x,z)])
 const before=r.inspectSeams()
 const q=hikeQingyuan(scene,()=>roads,area.water)
 assert.ok(q.steps>600)
 assert.equal(q.nameAt(1273,-4279),'清源山 · 南台寺')
 assert.equal(q.nameAt(0,0),undefined)
 const entries=attachMain(read('../main.ts')).split('const entries:Record<string,[number,number,number,number]>={')[1].split('}')[0]
 const starts=[...entries.matchAll(/(\w+):\[([0-9.,-]+)\]/g)]
 assert.ok(starts.length>=18)
 for(const [,name,coords] of starts){
  const [x,z]=coords.split(',').map(Number)
  assert.ok(q.nameAt(x,z),'missing label '+name)
  assert.ok(!q.blocked(x,z),'blocked starting point '+name)
  assert.ok(Number.isFinite(q.surface(x,z,y(x,z))),'no elevation '+name)
 }
 assert.ok(r.inspectSeams().worst<Math.max(.002,before.worst+.0001))
 for(const [x,z,h] of samples){
  assert.equal(q.blocked(x,z),false,'gate '+[x,z])
  assert.ok(Math.abs(q.surface(x,z,y(x,z))-h)<.012,'guide height '+[x,z,h,q.surface(x,z,y(x,z))])
 }
 for(const [x,z,h] of lakes)assert.ok(Math.abs(y(x,z)-h)<.002,'lake edge '+[x,z])
 let checked=0,peak=0
 for(const s of roads.filter(d=>/^region:13/.test(d.id)&&+d.id.split(':')[1]>=1339&&+d.id.split(':')[1]<=1379)){
  let prev
  each(s.points,.18,(x,z,dx,dz)=>{
   const h=q.surface(x,z,y(x,z))
   if(prev!==undefined)peak=Math.max(peak,Math.abs(prev-h))
   assert.ok(prev===undefined||Math.abs(prev-h)<.54,'rise '+[s.id,x,z,prev,h])
   for(const t of [-.31,0,.31])assert.ok(!q.blocked(x+dz*t,z-dx*t),'blocked '+[s.id,x,z])
   prev=h;checked++
  })
 }
 const root=new Group()
 root.name='清源山 · 近'
 hikeLaojun(root);hikeLaojun(root)
 assert.equal(root.children.filter(c=>c.name.includes('宋石造像')).length,1)
 const spots=[[819,-3565],[1062,-3757],[1268,-3564],[1421,-3547],[1518,-2994],[1278,-4257],[1540,-4274],[1819,-4205],[1713,-4640]]
 let meshes=0,tri=0
 for(const [x,z] of spots){
  q.update(x,z)
  let count=0,draws=0
  scene.traverseVisible(o=>{
   if(!o.isMesh)return
   const g=o.geometry
   if(!g.boundingSphere)g.computeBoundingSphere()
   assert.ok(Number.isFinite(g.boundingSphere.radius))
   count+=(g.index?.count??g.attributes.position.count)/3;draws++
  })
  meshes=Math.max(meshes,draws);tri=Math.max(tri,count)
  assert.ok(count>0)
 }
 console.log({guideSamples:samples.length,roadSamples:checked,largestStep:peak,extraTreads:q.steps,meshes,tri})
 q.update(0,0)
 assert.equal(scene.getObjectByName('清源山 · 山林与古迹').visible,false)
 q.dispose();q.dispose();assert.equal(scene.children.length,0)
})
