import lib from './ride-test-lib.mjs'
import {readFile} from 'node:fs/promises'
import {Script} from 'node:vm'
import assert from 'node:assert/strict'

// Check the actual browser entry, its inline assets and the two project map layers.
const html=await readFile('../网上泉州.html','utf8')
const street=await readFile('西街见.html','utf8')
assert.equal(html.replace('data-start="ride"','data-start="clock"'),street)
assert.equal(/<(?:script|img|iframe)[^>]*\ssrc=|<link[^>]*href=["'](?!data:)/i.test(html),false)
const json=id=>JSON.parse(html.match(new RegExp('<script id="'+id+'" type="application/json">([^<]+)</script>'))[1])
const area=json('area')
for(const [id,file] of [['district','west'],['area','region']]){
 assert.deepEqual(json(id),JSON.parse(await readFile('public/'+file+'.json','utf8')))
}
new Script(html.match(/<script>([\s\S]+?)<\/script>/)[1])
assert.ok(html.includes('data:image/png;base64,'))
const {sites,local,worldPoint,chooseLOD,distanceAt}=lib
const close=(a,b)=>assert.ok(Math.abs(a-b)<.03,a+' != '+b)
const geo=[[118.5854834,24.9383904],[118.5814452,24.9391517],[118.58213165,24.9309553]]
for(const [i,s] of sites.entries()){
 const p=area.sites[i]
 if(i<3){
  close(p[0],(geo[i][0]-area.origin[0])*101020)
  close(p[1],(area.origin[1]-geo[i][1])*110770)
 }
 const [u,v]=s.door
 const pos=worldPoint(p,u,0,v),back=local(p,pos.x,pos.z)
 close(u,back[0]);close(v,back[1])
 assert.notEqual(s.floor(...back),null,s.name+' landing')
 const ds=[s.eye,s.mid,s.far].map(v=>distanceAt(i,p,worldPoint(p,...v)))
 for(let j=0;j<3;j++)for(const last of [-1,0,1,2])assert.equal(chooseLOD(i,ds[j],last),j,s.name+' camera '+j)
 for(const [j,cut] of s.threshold.entries()){
  assert.equal(chooseLOD(i,cut*1.03,j),j)
  assert.equal(chooseLOD(i,cut*.97,j+1),j+1)
 }
 console.log(s.name, 'x / z',p.slice(0,2),'camera distances',ds.map(Math.round))
}
const surface=(i,x,z)=>sites[i].floor(x,z)
function checkPath(i,x,start,end){
 let prev=surface(i,x,start)
 for(let v=start;v>end;v-=.06){
  const h=surface(i,x,v)
  assert.ok(h!==null&&Math.abs(h-prev)<.54,sites[i].name+' at '+v)
  prev=h
 }
}
checkPath(0,0,100,37)
checkPath(1,0,92,43)
checkPath(2,0,53,11)
assert.equal(surface(0,0,140),null)
assert.equal(surface(1,0,105),null)
assert.equal(surface(2,0,0),null)
const north=worldPoint(area.sites[3],0,0,-365.77),south=worldPoint(area.sites[3],0,0,365.77)
assert.ok(Math.hypot(north.x-9245.52,north.z+4628.71)<.6)
assert.ok(Math.hypot(south.x-8855.30,south.z+4009.93)<.6)
const path=[[0,-365.77],[-8.53,-222.41],[-8.98,-214.31],[-12.98,-133.83],[-16.03,98.41],[-15.29,145.2],[-8.97,159.89],[-5.87,197.15],[0,365.77]]
for(let i=1;i<path.length;i++){
 const [a,b]=path[i-1],[c,d]=path[i]
 for(let z=b;z<d;z+=.04){
  const h=surface(3,a+(c-a)*(z-b)/(d-b),z)
  assert.ok(h!==null&&h>=0&&h<3)
 }
}
console.log('PASS: offline entry, 2 embedded maps, placement, near/middle/far, stairs, water and bridge')
