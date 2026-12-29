// Validate the package bytes (including negative coordinates and row bits).
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const input=async path=>(await readFile(path,'utf8')).replaceAll('\r\n','\n')
const sha=text=>createHash('sha256').update(text).digest('hex')
const report=JSON.parse(await input('验收/百镇补密P1.6/全图核查.json'))
const data=await input('src/clockreal/densityTrial/world.json')
assert.equal(sha(data),report.sha256)
for(const [path,digest] of Object.entries(report.inputs))assert.equal(sha(await input(path)),digest,path)
const {v,cells}=JSON.parse(data)
assert.equal(v,1)
assert.equal(Object.keys(cells).length,report.cells)
const dims=[0,0,0,0],zones=Array(8).fill(0),spots=new Set()
let walks=0
for(const [key,text] of Object.entries(cells)){
 const i=Math.round(+key/65536),j=+key-i*65536
 const bytes=Buffer.from(text,'base64')
 assert.equal(bytes.length%14,0)
 for(let k=0;k<bytes.length;k+=14){
  const t=bytes[k]&15,q=bytes[k+1]&15,row=bytes[k+1]>>4,h=bytes[k]>>4
  assert.ok(q>0&&q<8&&row<4)
  const x=bytes.readUInt16LE(k+2),z=bytes.readUInt16LE(k+4)
  assert.ok(x<1920&&z<1920)
  assert.ok(bytes.readUInt16LE(k+6)>0&&bytes.readUInt16LE(k+8)>0)
  assert.ok(Math.abs(bytes.readInt16LE(k+10))<=31416)
  if(t===8){assert.equal(h,0);walks++;continue}
  assert.ok(h>=1&&h<=7&&t===1)
  const id=(i*1920+x)+','+(j*1920+z)
  assert.ok(!spots.has(id),id)
  spots.add(id);dims[row]++;zones[q]++
 }
}
for(const key of ['overlap','unsupportedGaps','protectedHits'])assert.equal(report[key],0)
assert.equal(report.towns,100)
assert.equal(Object.keys(report.byTown).length,100)
const townData=Object.values(report.byTown)
assert.equal(spots.size,report.houses)
assert.equal(walks,report.walks)
assert.equal(report.enclosed,townData.reduce((a,v)=>a+(v.enclosed??0),0))
assert.equal(report.houses,townData.reduce((a,v)=>a+v.houses,0))
assert.equal(walks,townData.reduce((a,v)=>a+v.walks,0))
for(const town of townData)if(town.houses){
 const [,,x,z]=town.sample
 assert.ok(spots.has(Math.round(x*10)+','+Math.round(z*10)))
}
assert.ok(zones.slice(1).every(Boolean))
console.log({houses:spots.size,walks,dims,zones,towns:townData.filter(v=>v.houses).length,bytes:Buffer.byteLength(data)})