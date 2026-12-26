import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {build} from 'esbuild'
const root=new URL('../../../expansion/world/',import.meta.url)
const layers=JSON.parse(await readFile(new URL('layers5.json',root),'utf8'))
const current=layers.find(r=>r.id==='network:rw11-666')
const supplied=JSON.parse((await readFile(new URL('../layers11.json',import.meta.url),'utf8')).replace(/^\uFEFF/,'')).find(r=>r.id===current.id)
for(const key of Object.keys(supplied))assert.deepEqual(current[key],supplied[key])
const source=await readFile(new URL('layers5.ts',root),'utf8')
const {outputFiles}=await build({stdin:{contents:source.replace("import raw from './layers5.json?raw'",'const raw='+JSON.stringify(JSON.stringify(layers))),loader:'ts'},format:'esm',write:false})
const {layerFloor}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
const old=[[21381.49,-12394.31],[21394.59,-12396.2]]
function test(line,spacing){
 const [[x,z],[u,v]]=line,n=Math.ceil(Math.hypot(u-x,v-z)/spacing)
 let h=0,maxY=0,jump=0,hits=0
 for(let i=0;i<=n;i++){
  const p=[x+(u-x)*i/n,z+(v-z)*i/n]
  const floor=layerFloor(...p,h),height=floor??0
  if(floor!==undefined)hits++
  jump=Math.max(jump,Math.abs(h-height))
  h=height;maxY=Math.max(maxY,height)
 }
 return {n:n+1,hits,maxY,jump}
}
const pairs=p=>[p,[...p].reverse()].flatMap(row=>[.01,.31,.4].map(step=>({step,...test(row,step)})))
const result={id:current.id,profile:[current.start,current.end,current.ramp,current.rise],lower:pairs(old),upper:pairs(current.points),count:layers.length}
console.log(result)
assert.equal(result.count,39)
assert.ok(result.lower.every(r=>!r.hits)&&result.upper.every(r=>r.maxY===5.8&&r.jump<=.54))
assert.ok(current.start+current.ramp<29.2&&current.end-current.ramp>59.4)
await writeFile(new URL('grade666.json',import.meta.url),JSON.stringify(result,null,1)+'\n')
