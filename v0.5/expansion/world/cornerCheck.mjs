import {createServer} from 'vite'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const root=fileURLToPath(new URL('../../../',import.meta.url)).replaceAll('\\','/')
const vite=await createServer({root,configFile:false,appType:'custom',server:{port:5192,strictPort:true,middlewareMode:true,hmr:false,ws:false,fs:{allow:[root]}},logLevel:'error'})
try{
 const {quanzhouSurface}=await vite.ssrLoadModule('/v0.4/src/quanzhouMuseum.ts')
 const {corridors,parseProblems}=await vite.ssrLoadModule('/v0.4/expansion/world/streets.ts')
 assert.deepEqual(parseProblems,[])
 const [x,z,a]=JSON.parse(await readFile(new URL('../../public/region.json',import.meta.url),'utf8')).sites[1]
 const r=corridors.find(c=>c.id.endsWith('8420bf')),c=Math.cos(a),s=Math.sin(a)
 function walk(ps,step){
  let n=0,bad=0,clearance=Infinity
  for(let j=1;j<ps.length;j++){
   const [u,v]=ps[j-1],dx=ps[j][0]-u,dz=ps[j][1]-v,len=Math.hypot(dx,dz),m=Math.ceil(len/step)
   for(let i=j===1?0:1;i<=m;i++){
    const X=u+dx*i/m-x,Z=v+dz*i/m-z,lx=X*c-Z*s,lz=X*s+Z*c
    n++
    if(quanzhouSurface(lx,lz)===null)bad++
    clearance=Math.min(clearance,Math.hypot(Math.max(0,Math.abs(lx-15)-10.22),Math.max(0,Math.abs(lz-144.3)-5.52)))
   }
  }
  return {n,bad,clearance}
 }
 for(const step of [.25,.2,.01]){
  const prior=walk(r.originalPoints,step),current=walk(r.points,step)
  console.log(step,prior,current)
  assert.equal(current.bad,0);assert.ok(current.clearance>.7)
 }
}finally{await vite.close()}
