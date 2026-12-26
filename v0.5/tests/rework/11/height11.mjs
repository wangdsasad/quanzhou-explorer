import ts from 'typescript'
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
const read=k=>readFile(new URL(k,import.meta.url),'utf8')
const raw=await read('../../../expansion/world/layers5.json')
const src=(await read('../../../expansion/world/layers5.ts')).replace("import raw from './layers5.json?raw'",'const raw='+JSON.stringify(raw))
const js=ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText
const {layerFloor,layers5}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))
const official=JSON.parse(await read('../../../src/roadRouterLinks.json')).filter(r=>r.id.startsWith('network:rw11-'))
const rows=[]
for(const link of official){
 const layer=layers5.find(a=>a.id===link.id)
 for(const reverse of [false,true]){
  const path=reverse?[...link.points].reverse():link.points
  let prev=0,top=0,largest=0,steps=0,meters=0
  for(let i=1;i<path.length;i++){
   const [x,z]=path[i-1],[u,v]=path[i],d=Math.hypot(u-x,v-z),n=Math.ceil(d/.1)
   for(let j=0;j<=n;j++){
    const a=x+(u-x)*j/n,b=z+(v-z)*j/n
    const y=layerFloor(a,b,prev)??0
    assert.ok(Math.abs(y-prev)<=.54,link.id+' step')
    if(layer){
     const s=reverse?Math.hypot(u-x,v-z)-d*j/n:d*j/n
     const expected=layer.rise*Math.max(0,Math.min(1,(s-layer.start)/layer.ramp,(layer.end-s)/layer.ramp))
     assert.ok(Math.abs(y-expected)<.00001,link.id+' wrong level at '+s)
     if(expected===layer.rise)assert.equal(layerFloor(a,b,0),undefined)
    }
    top=Math.max(top,y);largest=Math.max(largest,Math.abs(y-prev));prev=y;steps++
   }
   meters+=d
  }
  assert.ok(Math.abs(top-(layer?5.8:0))<.00001&&Math.abs(prev)<.00001)
  rows.push({id:link.id,reverse,steps,meters,top,largest,endY:prev})
 }
}
await writeFile(new URL('levelCheck.json',import.meta.url),JSON.stringify(rows,null,1))
console.log('directions',rows.length,'samples',rows.reduce((n,v)=>n+v.steps,0),'max step',Math.max(...rows.map(r=>r.largest)))
