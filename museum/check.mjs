import * as T from 'three'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Script } from 'node:vm'
import { buildMuseum } from './architecture.js'

const html=await readFile(new URL('../闽台缘博物馆.html',import.meta.url),'utf8')
const scripts=Array.from(html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi))
assert.equal(scripts.length,1)
assert.equal(scripts[0][1].trim(),'')
new Script(scripts[0][2])
const content=html.replace(scripts[0][0],'')
assert.doesNotMatch(content,/\b(?:src|srcset|poster)=|@import|url\s*\(|rel="stylesheet"/i)
for(const ref of content.matchAll(/\bhref="([^"]*)"/gi)){
  if(!ref[1].startsWith('#')&&!ref[1].startsWith('data:'))
    assert.ok(content.includes('<a target="_blank" rel="noreferrer" href="'+ref[1]+'"'))
}
assert.doesNotMatch(scripts[0][2],/\bimport\s*\(|https?:\/\/(?!www.w3.org\/)/)
console.log('Standalone HTML, one inline script and no external asset references.')

const materials=new Proxy({},{get:()=>new T.MeshLambertMaterial({side:T.DoubleSide})})
const building=buildMuseum(new T.Scene(),materials)
let triangles=0
for(const mesh of building.children){
  const {geometry:g}=mesh
  for(const a of Object.values(g.attributes)){
    assert.equal(a.count,g.attributes.position.count)
    assert.ok(a.array.every(Number.isFinite))
  }
  assert.ok(g.index.array.every(index=>index<g.attributes.position.count))
  triangles+=g.index.count/3
}
const bounds=new T.Box3().setFromObject(building)
assert.ok(bounds.max.y>43&&bounds.max.y<43.2)
const ring=building.children.find(m=>m.name.endsWith(' / stone')).geometry.attributes.position
let radius=0
for(let i=0;i<ring.count;i++){
  if(ring.getY(i)>41)radius=Math.max(radius,Math.hypot(ring.getX(i),ring.getZ(i)))
}
assert.ok(Math.abs(radius-28)<.025)
const roof=building.children.find(m=>m.name.endsWith(' / roof')).geometry.attributes.position
for (const sx of [-1,1]) for(const sz of [-1,1]){
  const treads=new Set()
  for(let i=0;i<roof.count;i++){
    const x=roof.getX(i)*sx,z=roof.getZ(i)*sz,y=roof.getY(i)
    if(z<10||z>64||x<29.8||y<10||y>30.3)continue
    const target=9.95+(64-z)*.376
    if(Math.abs(target-y)<.001)treads.add(z)
  }
  assert.equal(treads.size,108)
}
console.log('Verified geometry, 4 × 108 treads, 56 m ring, '+triangles+' triangles on the building.')
