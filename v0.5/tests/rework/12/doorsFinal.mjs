import {readFile,writeFile} from 'node:fs/promises'
import {stripTypeScriptTypes} from 'node:module'
import assert from 'node:assert/strict'
const file=p=>new URL('../../../'+p,import.meta.url)
const text=p=>readFile(file(p),'utf8')
const json=async p=>JSON.parse(await text(p+'.json'))
const data=await json('expansion/world/layers5')
const src=(await text('expansion/world/layers5.ts')).replace("import raw from './layers5.json?raw'",'const raw='+JSON.stringify(JSON.stringify(data)))
const {layerFloor}=await import('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(src)).toString('base64'))
const doors=[...await json('expansion/world/buildingLinks'),...await json('src/sceneLinks5')]
const check={count:doors.length,samples:0,changed:[],maxY:0}
for(const row of doors)for(const path of [row.path,row.path.toReversed()]){
 let y=0,hits=0
 for(let i=1;i<path.length;i++){
  const [x,z]=path[i-1],[u,v]=path[i],n=Math.ceil(Math.hypot(x-u,z-v)/.08)
  for(let j=i===1?0:1;j<=n;j++){
   const a=x+(u-x)*j/n,b=z+(v-z)*j/n
   const h=layerFloor(a,b)??0
   if(h>.00001)hits++
   check.samples++;check.maxY=Math.max(check.maxY,h)
   assert.ok(Math.abs(h-y)<=.54,row.id)
   y=h
  }
 }
 if(hits)check.changed.push({id:row.id,hits})
}
console.log(check.count,check.samples,check.maxY,check.changed.slice(0,2))
assert.equal(check.count,37087);assert.equal(check.changed.length,0)
await writeFile(new URL('doorsFinal.json',import.meta.url),JSON.stringify(check,null,1)+'\n')
