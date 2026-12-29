// Repeat the storefront passability checks with just the tree setting changed.
// Preserve absolute deviations as well so this does not hide arcade problems.
import {chromium} from 'playwright'
import {readFile,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {arcadePlans,hasPosts} from '../src/arcadePlan.ts'
import survey from '../public/west.json' with {type:'json'}

const rows=Array.from(arcadePlans(survey).values()),path=[],walls=[]
for(const {house,front,left,right,bays,start,sharedEnd} of rows){
 if(!hasPosts(front))continue
 const [x,z,w,d,a]=house,c=Math.cos(a),s=Math.sin(a),depth=front.inset/2
 const at=(u,v)=>({code:front.code,x:x+u*c-(d/2-v)*s,z:z+u*s+(d/2-v)*c})
 const sharedStart=rows.some(r=>r.sharedEnd&&Math.hypot(start[0]-r.end[0],start[1]-r.end[1])<.01)
 const lo=-w/2+depth*left+(sharedStart?0:.33),hi=w/2-depth*right-(sharedEnd?0:.33),n=Math.ceil((hi-lo)/.24)
 for(let j=0;j<=n;j++)path.push(at(lo+(hi-lo)*j/n,depth))
 for(const bay of bays)walls.push(at(bay.x,front.inset+.25))
}
const root='验收/全图树木P1.8/',west=JSON.parse(await readFile('tests/west100/after/checks.json','utf8'))
const coords=ps=>ps.map(({code,x,z})=>({code,x,z}))
const out={path:path.length,walls:walls.length,west:{blocked:coords(west.blocked),missing:coords(west.missing)},errors:[]}
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1024,height:640},offline:true})
 page.on('pageerror',e=>out.errors.push(e.message.slice(0,180)))
 page.on('console',m=>{if(m.type()==='error'||/GL_INVALID/.test(m.text()))out.errors.push(m.text().slice(0,230))})
 await page.addInitScript(()=>{
  const dev=window.__THREE_DEVTOOLS__=new EventTarget(),scenes=[]
  dev.addEventListener('observe',e=>{if(e.detail.isScene)scenes.push(e.detail)})
  window.mainScene=()=>scenes.find(s=>s.userData.buildingStream)
 })
 await page.goto(pathToFileURL(resolve('../网上泉州·百镇漫游.html')).href+'?terrainTest',{waitUntil:'domcontentloaded',timeout:120000})
 await page.waitForFunction(()=>!!window.quanzhou&&!document.querySelector('#loading'),null,{timeout:120000})
 assert.ok(await page.evaluate(()=>window.quanzhou.terrain.viewSite(41,21,3,4)))
 for(const mode of ['on','off','restored']){
  if(mode!=='on')await page.evaluate(()=>document.querySelector('[data-layer="trees"]').click())
  await page.evaluate(async n=>{while(n-->0)await new Promise(requestAnimationFrame)},mode==='on'?65:14)
  await page.waitForFunction(()=>!window.mainScene().userData.arbor.pending)
  out[mode]=await page.evaluate(({path,walls})=>{
   const q=window.quanzhou
   return {trees:window.mainScene().userData.arbor.active,blocked:path.filter(t=>!q.isWalkable(t.x,t.z)),missing:walls.filter(t=>!q.wallAt(t.x,t.z))}
  },{path,walls})
 }
 for(const mode of ['west','on','off','restored']){
  const r=out[mode]
  console.log(mode,r.trees,r.blocked.length,r.missing.length,[...new Set([...r.blocked,...r.missing].map(t=>t.code))])
 }
 assert.ok(out.on.trees>0&&out.restored.trees>0)
 assert.equal(out.off.trees,0)
 for(const key of ['blocked','missing']){
  assert.deepEqual(out.on[key],out.off[key])
  assert.deepEqual(out.on[key],out.restored[key])
 }
 assert.deepEqual(out.errors,[])
}finally{
 await writeFile(root+'骑楼开关复查.json',JSON.stringify(out,null,1)+'\n')
 await browser.close()
}
