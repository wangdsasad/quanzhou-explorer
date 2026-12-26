import {stripTypeScriptTypes} from 'node:module'
import {readFile,writeFile} from 'node:fs/promises'
const file=n=>new URL(n,import.meta.url)
const read=n=>readFile(file(n),'utf8')
const get=async n=>JSON.parse(await read('../../../'+n+'.json'))
const doors=[...await get('expansion/world/buildingLinks'),...await get('src/sceneLinks5')]
const data=await get('expansion/world/layers5')
const source=(await read('../../../expansion/world/layers5.ts')).replace("import raw from './layers5.json?raw'",()=> 'const raw='+JSON.stringify(JSON.stringify(data)))
const {layerFloor}=await import('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(source)).toString('base64'))
let samples=0
function check(path){
 let y,peak=0,first
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],n=Math.max(1,Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.1))
  for(let j=i===1?0:1;j<=n;j++){
   const u=a[0]+(b[0]-a[0])*j/n,v=a[1]+(b[1]-a[1])*j/n,z=layerFloor(u,v,y)??0
   first??=z;peak=Math.max(peak,z);samples++
   if(y!==undefined&&Math.abs(z-y)>.54)return {at:[u,v],y,z,first,peak,bad:true}
   y=z
  }
 }
 return {peak,first}
}
const details=[]
for(const r of doors){
 const out=check(r.path),back=check([...r.path].reverse())
 if(out.peak||back.peak||r.id==='q5-i-292c048ddb71c742')details.push({id:r.id,out,back})
}
const issue=details.filter(r=>r.out.bad||r.back.bad)
const report={doors:doors.length,samples,details,failed:issue.map(v=>v.id)}
console.log(report.doors,report.samples,details.length,report.failed)
await writeFile(file('doorLayers.json'),JSON.stringify(report,null,1)+'\n')
if(issue.length)process.exitCode=1
