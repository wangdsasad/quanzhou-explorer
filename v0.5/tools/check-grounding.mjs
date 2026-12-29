// After offline builds: node v0.5/tools/check-grounding.mjs [--out=dir]
// QZ_OFFLINE_PREVIEW selects an isolated directory containing the rebuilt pages.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {chromium} from 'playwright'

const args=process.argv.slice(2),out=args.find(a=>a.startsWith('--out='))?.slice(6)
const root=process.env.QZ_OFFLINE_PREVIEW||fileURLToPath(new URL('../../',import.meta.url))
const west05=process.env.QZ_OFFLINE_PREVIEW?'west100-v05.html':'v0.5/tests/integration/west100-v05.html'
const sites=[
 ['钟楼',null],
 ['城北路','lc-r2-osm-road-lc-bf05911b738b9ee9'],
 ['学府街','lc-r2-osm-road-lc-fdc599c77e1dc7dc'],
 ['清源街道','fz-r2-2dc62e266e75fb'],
 ['坡地 3a0ac0','fz-r2-c9bf8e3d3a0ac0'],
 ['朋山路辅路','fz-r2-9118c8681cfb6c']
]
const editions=[
 ['百镇漫游','ride',true],['百镇漫游','ride',false],['西街 v0.5','west',false]
]
if(out)await mkdir(out,{recursive:true})

// Observe the unmodified offline scene through Three's devtools events. Intercept
// only the main RAF to make five frames and the camera sweeps reproducible.
function observe(){
 const scenes=[],native=requestAnimationFrame.bind(window)
 let loop,now
 window.__THREE_DEVTOOLS__=new EventTarget()
 window.__THREE_DEVTOOLS__.addEventListener('observe',({detail:s})=>{
  if(!s.isScene)return
  scenes.push(s)
  const after=s.onAfterRender
  s.onAfterRender=function(...args){after.apply(this,args);s.renderCamera=args[2]}
 })
 window.requestAnimationFrame=fn=>{
  if(window.quanzhou&&(!loop||fn===loop)){loop=fn;return -1}
  return native(fn)
 }
 window.stepGround=n=>{
  now??=performance.now()
  while(n-->0)loop(now+=1000/60)
  window.groundScene??=scenes.find(s=>s.getObjectByName('街头车流'))
 }
}

function measure(){
 const scene=window.groundScene,cam=scene.renderCamera,q=window.quanzhou
 const {state:s,crowd,traffic}=q,{x,z,floor,street}=s
 const failures=[],check=(ok,msg)=>{if(!ok)failures.push(msg)}
 const base=(x,z)=>q.terrain?.at(x,z)??0
 const level=(x,z)=>{
  const h=q.floorAt(x,z)
  check(Number.isFinite(h),'无路面 '+[x,z])
  return h
 }
 const eye=cam.position.toArray(),clearance=eye[1]-base(eye[0],eye[2])
 check(s.draw>0&&s.tris>0&&eye.every((v,i)=>v===s.cam[i]),'未绘制主相机')
 check(Math.abs(floor-level(x,z))<.001&&Math.abs(q.motion.y-floor)<.001,'玩家落地')
 check(clearance>.2&&clearance<6&&Math.abs(eye[1]-floor)<6,'相机离地 '+clearance)
 const people=crowd.people.map(p=>{
  const gap=p.y-level(p.x,p.z)
  check(gap>=0&&gap<=.12&&Math.abs(p.y-p.level-base(p.x,p.z))<1e-6,'行人 '+p.id+' 高差 '+gap)
  return {id:p.id,x:p.x,y:p.y,z:p.z,gap}
 })
 check(people.length>0&&traffic.vehicles.length>0,'附近人车为空')
 // Use only the currently indexed vertices, never stale slots from the pool.
 const mesh=scene.getObjectByName('街头行人'),feet=new Map()
 if(mesh.visible){
  const {index,attributes,drawRange}=mesh.geometry,p=cam.position.clone()
  for(let j=drawRange.start;j<drawRange.start+drawRange.count;j++){
   p.fromBufferAttribute(attributes.position,index.getX(j)).applyMatrix4(mesh.matrixWorld)
   let nearest,d=Infinity
   for(const a of people){
    const r=(a.x-p.x)**2+(a.z-p.z)**2
    if(r<d){d=r;nearest=a}
   }
   if(nearest&&p.y<(feet.get(nearest.id)??Infinity))feet.set(nearest.id,p.y)
  }
 }
 for(const a of people)if(feet.has(a.id)){
  a.footY=feet.get(a.id)
  check(Math.abs(a.footY-a.y)<.04,'行人脚底 '+a.id+' 高差 '+(a.footY-a.y))
 }
 check(feet.size===crowd.visible,'可见行人数 '+feet.size+'/'+crowd.visible)
 const cars=scene.getObjectByName('街头车流'),shadows=scene.getObjectByName('车底接触影')
 const pose=cam.matrixWorld.clone(),shadow=pose.clone(),point=cam.position.clone()
 // Independently check which simulation spheres intersect the rendered camera.
 const clip=cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse).elements
 function inView(x,y,z,radius){
  for(const i of [0,1,2])for(const sign of [-1,1]){
   const a=clip[3]+sign*clip[i],b=clip[7]+sign*clip[i+4],c=clip[11]+sign*clip[i+8]
   if(a*x+b*y+c*z+clip[15]+sign*clip[i+12]<-radius*Math.hypot(a,b,c))return false
  }
  return true
 }
 const expected=traffic.vehicles.filter(v=>inView(v.x,v.y+base(v.x,v.z)+.85,v.z,v.kind==='car'?2.75:1.48))
 const rendered=[]
 let count=0
 if(cars.visible)for(let i=0;i<cars.instanceCount;i++){
  if(!cars.getVisibleAt(i))continue
  cars.getMatrixAt(i,pose);pose.premultiply(cars.matrixWorld)
  const e=pose.elements,X=e[12],Y=e[13],Z=e[14],v=expected[rendered.length]
  check(v&&Math.hypot(v.x-X,v.z-Z)<.001,'车辆裁剪或平面位置 '+i)
  if(!v)continue
  const gap=Y-level(X,Z),tilt=Math.hypot(e[1],e[9])
  check(Math.abs(Y-v.y-base(v.x,v.z))<.0001&&gap>=0&&gap<=.12,'车身 '+v.id+' 高差 '+gap)
  if(!q.terrain?.enabled)check(tilt===0,'平地车身倾斜 '+tilt)
  // Each LOD has a tyre touching local y=0 in each axle/side quadrant.
  // Transform that vertex with the actual batch matrix and sample its own road.
  const car=v.kind==='car',wheels=Array(car?4:2).fill(null)
  const {vertexStart,vertexCount}=cars.getGeometryRangeAt(cars.getGeometryIdAt(i))
  const pos=cars.geometry.attributes.position
  for(let j=vertexStart;j<vertexStart+vertexCount;j++){
   if(pos.getY(j)!==0)continue
   const k=Number(pos.getZ(j)>0)+(car&&pos.getX(j)>0?2:0)
   if(wheels[k])continue
   point.fromBufferAttribute(pos,j).applyMatrix4(pose)
   const h=point.y-level(point.x,point.z)
   wheels[k]={x:point.x,y:point.y,z:point.z,gap:h}
   // Rigid axles can straddle differently sloped terrain triangles.
   const tolerance=q.terrain?.enabled ? .08 : .0001
   check(Math.abs(h-v.y)<tolerance,'轮胎 '+v.id+' 高差 '+h+' 车道 '+v.y)
  }
  check(wheels.every(Boolean),'缺少轮胎 '+v.id)
  const item={id:v.id,kind:v.kind,x:X,y:Y,z:Z,gap,tilt,wheels}
  rendered.push(item)
  if(v.lod>=2)continue
  shadows.getMatrixAt(count++,shadow);shadow.premultiply(shadows.matrixWorld)
  const f=shadow.elements
  item.shadowY=f[13];item.shadowGap=f[13]-level(f[12],f[14])
  check(Math.hypot(f[12]-X,f[13]-Y-.031,f[14]-Z)<.0001,'车影中心 '+v.id)
  for(const k of [0,8]){
   const scale=Math.hypot(f[k],f[k+1],f[k+2])
   check([0,1,2].every(j=>Math.abs(f[k+j]/scale-e[k+j])<1e-6),'车影倾角 '+v.id)
  }
 }
 check(rendered.length===traffic.visible&&rendered.length===expected.length,'车辆数 '+[rendered.length,traffic.visible,expected.length])
 check(count===(shadows.visible?shadows.count:0),'车影数 '+count)
 return {x,z,floor,street,eye,clearance,people,vehicles:traffic.vehicles.length,rendered,failures}
}

// Measure the loan car in the rendered scene. The driver shares the purchased
// S1 model, whose suspension follows all four pavement samples on a slope.
function measureLoan(){
 const scene=window.groundScene,{car,floorAt}=window.quanzhou
 const root=scene.children.find(o=>o.name==='清源 S1')
 if(!car.trial||!car.active||!root?.visible)throw Error('未绘制清源 S1 试驾车')
 const point=root.position.clone(),wheels=[],failures=[]
 const check=(ok,msg)=>{if(!ok)failures.push(msg)}
 const c=Math.cos(car.a),s=Math.sin(car.a)
 let sum=0
 for(const wheel of root.children.filter(o=>/^[前后]轮[左右]$/.test(o.name))){
  const tyre=wheel.getObjectByName('tyre'),pos=tyre.geometry.attributes.position
  let bottom=Infinity,gap=Infinity
  for(let i=0;i<pos.count;i++){
   point.fromBufferAttribute(pos,i).applyMatrix4(tyre.matrixWorld)
   if(point.y<bottom){
    bottom=point.y
    const floor=floorAt(point.x,point.z)
    check(Number.isFinite(floor),'轮下无路面 '+wheel.name)
    gap=bottom-floor
   }
  }
  const {x,z}=wheel.position
  check(Math.abs(x)===.775&&Math.abs(z)===1.34,'试驾车轮位置错误')
  const ground=floorAt(car.x+x*c+z*s,car.z-x*s+z*c)
  check(Number.isFinite(ground),'无试驾轮轴路面')
  sum+=ground
  wheels.push({name:wheel.name,ground,bottom,gap})
  check(Math.abs(gap-.025)<.002,'试驾轮胎 '+wheel.name+' '+gap)
 }
 check(new Set(wheels.map(o=>o.name)).size===4,'试驾车轮数 '+wheels.length)
 const y=root.matrixWorld.elements[13],shadow=root.children.at(-2).children[0]
 const vertices=shadow.geometry.attributes.position
 check(vertices.count===4&&shadow.visible&&shadow.material.transparent,'缺少试驾车影')
 let shadowY=0
 for(let i=0;i<vertices.count;i++){
  point.fromBufferAttribute(vertices,i).applyMatrix4(shadow.matrixWorld)
  shadowY+=point.y/vertices.count
 }
 check(Math.abs(y-sum/4-.025)<1e-6,'试驾车身 '+y)
 check(Math.abs(shadowY-y-.012*root.matrixWorld.elements[5])<1e-6,'试驾车影 '+shadowY)
 check(Math.abs(car.y-floorAt(car.x,car.z))<.001,'试驾落点 '+car.y)
 return {index:car.index,y,shadowY,wheels,failures}
}

const browser=await chromium.launch({channel:process.env.BROWSER||'msedge',args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
const errors=[]
try{
 for(const [name,start,terrain] of editions){
  const flat=name==='百镇漫游'&&!terrain,label=flat?name+'平地':name
  const file=resolve(root,start==='west'?west05:'网上泉州·'+name+'.html')
  const url=pathToFileURL(file)
  if(flat)url.searchParams.set('terrain','0')
  const page=await browser.newPage({offline:true,viewport:{width:928,height:566}})
  const report={label,sha256:createHash('sha256').update(await readFile(file)).digest('hex'),samples:{},errors:[]}
  const fail=msg=>report.errors.push(String(msg))
  page.on('pageerror',fail)
  page.on('console',m=>{if(m.type()==='error')fail(m.text())})
  page.on('request',r=>{if(/^https?:/.test(r.url()))fail(r.url())})
  await page.addInitScript(observe)
  page.setDefaultTimeout(120000)
  const step=n=>page.evaluate(n=>window.stepGround(n),n)
  const shot=()=>page.screenshot({type:'jpeg',quality:88})
  try{
   await page.goto(url.href)
   await page.waitForFunction(()=>window.quanzhou&&!document.querySelector('#loading'),null,{polling:100})
   report.entry=await page.evaluate(()=>({
    mode:document.body.dataset.start,driving:window.quanzhou.car.active,
    terrain:window.quanzhou.terrain?.enabled,wardrobe:document.querySelector('#wardrobe')?.open
   }))
   assert.equal(report.entry.mode,start)
   assert.equal(report.entry.terrain,terrain)
   assert.equal(report.entry.driving,false)
   assert.equal(report.entry.wardrobe,false)
   await step(5)
   report.initial=await page.evaluate(measure)
   report.initial.failures.forEach(e=>fail('入口 '+e))
   for(const [site,id] of sites){
    await page.evaluate(id=>{
     const q=window.quanzhou
     if(id)q.walkStreet(id)
     else q.spawn(0)
     window.stepGround(5)
    },id)
    const frames=report.samples[site]=[await page.evaluate(measure)]
    if((frames[0].street??null)!==id)fail(site+' 落点错误')
    if(!terrain&&frames[0].floor!==0)fail(site+' 平地额外高程')
    if(terrain&&site==='坡地 3a0ac0'&&frames[0].floor<60)fail(site+' 未加载坡地')
    // Retain the landing view even where the lanes are behind the player.
    // Sweep a full turn through the same pointer handler the player uses.
    let image,most=-1
    await page.mouse.move(464,283);await page.mouse.down()
    for(let i=0;i<5;i++){
     if(i>0)await page.evaluate(()=>{
      document.querySelector('#world').dispatchEvent(new PointerEvent('pointermove',{movementX:-306,buttons:1}))
      window.stepGround(1)
     })
     if(i>0)frames.push(await page.evaluate(measure))
     // Save one illustrative shot, but validate and record all five views.
     const score=frames[i].people.filter(p=>p.footY!==undefined).length+frames[i].rendered.length
     if(out&&score>most){most=score;image=await shot()}
    }
    await page.mouse.up()
    if(out)await writeFile(resolve(out,label+'-'+site+'.jpg'),image)
    frames.forEach((f,i)=>f.failures.forEach(e=>fail(site+' #'+i+' '+e)))
    const cars=frames.flatMap(f=>f.rendered),shadows=cars.filter(c=>c.shadowY!==undefined)
    const feet=frames.flatMap(f=>f.people).filter(p=>p.footY!==undefined)
    const gaps=frames[0].people.map(p=>p.gap)
    console.log(label,site,frames[0].floor.toFixed(3),'m',gaps.length,'人',Math.min(...gaps).toFixed(3),Math.max(...gaps).toFixed(3),
     '脚/车/影',feet.length,cars.length,shadows.length)
    if(!feet.length||!cars.some(c=>c.kind==='car')||!cars.some(c=>c.kind!=='car'))fail(site+' 可见人车样本不足')
    if(site==='坡地 3a0ac0'){
     if(!shadows.length)fail(site+' 无接触影')
     if(terrain&&!shadows.some(c=>c.tilt>.03))fail(site+' 缺少随坡倾斜的车身与车影')
    }
   }
   report.loans=[]
   for(let i=0;i<6;i++){
    await page.keyboard.press('8')
    await page.locator('#carMenu[open] [data-site="'+i+'"]').click()
    await step(5)
    const sample=await page.evaluate(measureLoan)
    assert.equal(sample.index,i)
    report.loans.push(sample)
    for(const msg of sample.failures)fail('试驾 '+i+' '+msg)
   }
   if(terrain&&!report.loans.some(o=>o.y>12))fail('未覆盖高处试驾')
   console.log(label,'试驾',report.loans.length,'处',report.loans.flatMap(o=>o.wheels).length,'个车轮')
  }catch(e){fail(e.stack)}
  finally{
   await page.close()
   if(out)await writeFile(resolve(out,label+'.json'),JSON.stringify(report,null,2))
   for(const msg of report.errors)errors.push(label+' '+msg)
  }
 }
}finally{await browser.close()}
assert.deepEqual(errors,[])
console.log('PASS grounding')
