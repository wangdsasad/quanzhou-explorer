import ts from 'typescript'
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const file=k=>new URL(k,import.meta.url)
const read=k=>readFile(file(k),'utf8')
const json=async k=>JSON.parse(await read(k+'.json'))
const official=await json('../../../expansion/world/layers5')
const luoyang=process.argv.includes('--579')
const key=luoyang?'network:rw11-579':'network:rw11-666'
const snapshot=official.find(r=>r.id===key)
const old=luoyang?{id:'Luoyang ground segment',points:[[14389.16142857143,-4343.048571428571],[14377.85,-4425.13]]}:(await json('../../../expansion/region5/corridors')).find(r=>r.id==='q5-c-db571c290dd916d2')
const link=(await json('../layers11')).find(v=>v.id===snapshot.id)
const source=await read('../../../expansion/world/layers5.ts')
const {start,end,ramp,rise}=link,points=link.points
const len=Math.hypot(points[1][0]-points[0][0],points[1][1]-points[0][1])
const staged=process.argv.includes('--staged')
const current=staged?{...link,deck:[start,start+ramp,end-ramp,end].map(d=>points[0].map((x,j)=>x+(points[1][j]-x)*d/len)),heights:[0,rise,rise,0]}:snapshot
assert.deepEqual([current.start,current.end,current.ramp,current.rise],luoyang?[3.2,81,17,5.8]:[3.2,80.4,19,5.8])
assert.deepEqual(link.points,current.points)
const [a,b]=current.points,dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz)
const point=s=>[a[0]+dx*s/L,a[1]+dz*s/L]
async function floors(profile){
 const raw=JSON.stringify(official.map(v=>v.id===profile.id?profile:v))
 const src=source.replace("import raw from './layers5.json?raw'",'const raw='+JSON.stringify(raw))
 const js=ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText
 return (await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))).layerFloor
}
const priorEnd=luoyang?89.2:85.4
const before=await floors({...current,ramp:24,end:priorEnd,deck:[3.2,27.2,priorEnd-24,priorEnd].map(point),heights:[0,5.8,5.8,0]})
const after=await floors(current)
function test(f,path,step,reverse){
 const q=reverse?[...path].reverse():path
 let y=0,max=0,peak=0,untracked=0,n=0,at
 for(let i=1;i<q.length;i++){
  const [x,z]=q[i-1],[u,v]=q[i],len=Math.hypot(u-x,v-z),m=Math.ceil(len/step)
  for(let j=0;j<=m;j++){
   const a=x+(u-x)*j/m,b=z+(v-z)*j/m
   const h=f(a,b,y)??0
   if(Math.abs(h-y)>max){max=Math.abs(h-y);at=[a,b,y,h]}
   peak=Math.max(peak,h);untracked=Math.max(untracked,f(a,b)??0);y=h;n++
  }
 }
 return {step,reverse,n,max,peak,untracked,at,endY:y}
}
const rows=[]
for(const step of [.01,.05,.2,.31,.4,.48])for(const reverse of [false,true]){
 const prev=test(before,old.points,step,reverse),ground=test(after,old.points,step,reverse),upper=test(after,link.points,step,reverse)
 assert.equal(ground.peak,0);assert.equal(ground.untracked,0)
 assert.ok(upper.max<.54&&Math.abs(upper.peak-5.8)<1e-6&&upper.endY<1e-7)
 rows.push({prev,ground,upper})
}
const problem=luoyang?[14381.463979591837,-4398.905142029785]:[21382.708605,-12394.485814]
const profile={staged,oldId:old.id,entry:old.entry,bridge:link.id,problem,priorSample:before(...problem)??0,afterSample:after(...problem)??0,
 maxBefore:Math.max(...rows.map(r=>r.prev.max)),maxAfter:Math.max(...rows.map(r=>r.ground.max)),upperMaxStep:Math.max(...rows.map(r=>r.upper.max)),rows}
assert.ok(profile.maxBefore>.54&&profile.maxAfter===0)
for(let s=29.2;s<=(luoyang?63.201:59.401);s+=.01){
 assert.ok(Math.abs(after(...point(s))-5.8)<1e-6)
 assert.equal(after(...point(s),0),undefined)
}
console.log(profile.maxBefore,profile.maxAfter,profile.upperMaxStep,profile.priorSample,profile.afterSample)
await writeFile(file(luoyang?'regression579.json':'regression666.json'),JSON.stringify(profile,null,1))
