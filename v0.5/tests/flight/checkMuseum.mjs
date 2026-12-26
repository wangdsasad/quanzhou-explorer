// Isolated, read-only re-export of the museum seams; production JSON is
// untouched. Check the same finite map spans and actual Three.js top faces.
import {writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createServer} from 'vite'
import {json,local,loadScene} from './sceneSource.mjs'
import {bakeLinks,oldSurfaces,coverage} from './scenePavement.mjs'
import {museumApproaches} from './museumApproaches.mjs'

const scene=await loadScene()
if(process.argv.includes('--live'))await (await import('./checkDensity.mjs')).checkDensity(scene)
const probes=await json('expansion/world/museumSeams5.json')
const previous=await json('expansion/world/sceneGeometry.json')
const oldIDs=new Set((await json('tests/flight/link-report.json')).groups.street.map(r=>r.id))
const records=previous.roads.filter(r=>!oldIDs.has(r.id)&&!r.id.startsWith('walk:quanzhou-')&&!r.id.startsWith('network:'))
const road=(kind,id,points,width)=>records.push({id,points,width:+width.toFixed(3)})
museumApproaches((i,id,line,width)=>road('site','walk:'+id,line.map(([x,z])=>{
  const p=scene.worldPoint(scene.area.sites[i],x,0,z)
  return [p.x,p.z]
}),width))
const {patches,groups}=await bakeLinks(scene,records,[],oldSurfaces(scene.data),road,true)
const near=roads=>roads.filter(r=>r.points.some(([x,z])=>Math.abs(x+520)<1000&&Math.abs(z+2500)<1000))
const before=coverage(near(previous.roads)),after=coverage(near(records))
const server=await createServer({root:fileURLToPath(local('')),configFile:false,cacheDir:fileURLToPath(local('tests/flight/.vite/museum')),
  optimizeDeps:{noDiscovery:true,include:[]},server:{port:5197,strictPort:true,middlewareMode:true,hmr:false,ws:false,watch:null},
  plugins:[{name:'preview-museum',enforce:'pre',load(id){
    if(id.includes('sceneLinksData.json?raw'))return 'export default '+JSON.stringify(JSON.stringify(patches))
  }}]})
try{
  const {installSceneLinks}=await server.ssrLoadModule('/src/sceneLinks.ts')
  const area=new T.Scene()
  installSceneLinks(area)
  const museum=scene.sites[1].build(0),[x,z,angle]=scene.area.sites[1]
  museum.position.set(x,0,z);museum.rotation.y=angle;area.add(museum);area.updateMatrixWorld(true)
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,3)
  const results=[]
  const allSiteIds=new Set(groups.street.map(r=>r.id))
  let checkedSitePoints=0
  const regressions=[]
  for(const c of scene.world.corridors)if(allSiteIds.has(c.id)&&c.town==='北峰街道'){
    for(let i=1;i<c.points.length;i++){
      const [a,b]=c.points[i-1],[p,q]=c.points[i],n=Math.ceil(Math.hypot(p-a,q-b)/.25)
      for(let j=i===1?0:1;j<=n;j++){
        const x=a+(p-a)*j/n,z=b+(q-b)*j/n
        checkedSitePoints++
        if(before.hit(x,z)&&!after.hit(x,z))regressions.push({id:c.id,x,z})
      }
    }
  }
  for(const {id,u,v} of probes){
    ray.ray.origin.set(u,1,v)
    const hits=ray.intersectObjects(area.children,true).filter(h=>Math.abs(h.point.y)<.25)
    const c=scene.world.corridors.find(c=>c.id===id)
    let checked=0,missing=0,oldMissing=0,marginTests=0,marginGaps=0
    for(let i=1;i<c.points.length;i++){
      const [a,b]=c.points[i-1],[p,q]=c.points[i],length=Math.hypot(p-a,q-b)
      for(const step of [.25,.001]){
        const n=Math.ceil(length/step)
        for(let j=0;j<=n;j++){
          const x=a+(p-a)*j/n,z=b+(q-b)*j/n
          if(step===.25){
            checked++
            if(!after.hit(x,z))missing++
            if(!before.hit(x,z))oldMissing++
          }else if(Math.hypot(u-x,v-z)<.3){
            marginTests++
            if(!after.hit(x,z))marginGaps++
          }
        }
      }
    }
    const ends=records.filter(r=>r.id===id).flatMap(r=>r.points).sort((a,b)=>Math.hypot(a[0]-u,a[1]-v)-Math.hypot(b[0]-u,b[1]-v))
    const [px,pz]=ends[0]
    const localEnd=[(px-x)*Math.cos(angle)-(pz-z)*Math.sin(angle),(px-x)*Math.sin(angle)+(pz-z)*Math.cos(angle)]
    results.push({id,u,v,localEnd,before:before.hit(u,v)??null,after:after.hit(u,v)??null,checked,oldMissing,missing,marginTests,marginGaps,
      floor:scene.region.floor(u,v),blocked:scene.walls.obstructed(u,v,0,.65),
      hits:hits.slice(0,5).map(h=>({y:h.point.y,stone:h.object.userData.linkIds?.includes(id)??false,
        hex:h.object.geometry.attributes.color?new T.Color().fromBufferAttribute(h.object.geometry.attributes.color,h.face.a).getHexString():null})),
      spans:records.filter(r=>r.id===id),slabs:patches.filter(p=>p[0]===id)})
  }
  console.log(results.map(({spans,slabs,hits,...r})=>({...r,top:hits[0]})))
  const report={results,checkedSitePoints,regressions,streetChecks:groups.street.filter(c=>probes.some(p=>p.id===c.id))}
  await writeFile(local('tests/flight/museum-check.json'),JSON.stringify(report,null,1)+'\n')
  assert.ok(results.every(r=>r.after&&!r.missing&&!r.marginGaps&&r.marginTests>500&&!r.blocked&&r.floor!==null))
  assert.ok(results.find(r=>r.id.endsWith('0ad96')).hits.some(h=>h.hex==='d8cebb'&&!h.stone))
  assert.ok(results.find(r=>r.id.endsWith('8420bf')).hits[0]?.stone)
  assert.ok(Math.abs(results.find(r=>r.id.endsWith('0ad96')).localEnd[1]-165.4)<1e-8)
  assert.ok(Math.abs(results.find(r=>r.id.endsWith('8420bf')).localEnd[0]-40.84)<1e-8)
  assert.deepEqual(regressions,[])
}finally{await server.close()}
