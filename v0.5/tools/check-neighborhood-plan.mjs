// Audit the compressed index exactly as shipped. The producer tests polygon
// separation on the same fixed-precision coordinates before serialization.
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const report=JSON.parse(await readFile('验收/全图街区P1.6/规划核查.json','utf8'))
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const input=async path=>(await readFile(path,'utf8')).replaceAll('\r\n','\n')
const data=await input('src/clockreal/neighborhoods.json')
assert.equal(sha(data),report.sha256,'街区索引与规划核查不一致')
for(const [path,digest] of Object.entries(report.sources))
 assert.equal(sha(await input(path)),digest,path+' 已更改，请运行 npm run build:neighborhoods')
const {v,cells,zones,index}=JSON.parse(data)
assert.equal(v,1)
assert.equal(Object.keys(cells).length,report.cells)
assert.equal(report.towns,100)
assert.equal(Object.keys(report.townData).length,100)
assert.equal(report.intersections,0)
assert.equal(zones.length,report.regions+report.protectedAreas)
assert.equal(zones.filter(q=>!q[0]).length,report.protectedAreas)
const used=new Set(Object.values(index).flat())
assert.equal(used.size,zones.length)
for(const [id,[kind,...rings]] of zones.entries()){
 assert.ok(used.has(id)&&kind>=0&&kind<=10&&rings.length>0)
 assert.ok(rings.every(r=>r.length>=6&&r.length%2===0&&r.every(Number.isFinite)))
}
const layers={}
for(const [id,s] of Object.entries(cells)){
 const buf=Buffer.from(s,'base64')
 assert.equal(buf.length%14,0,id)
 for(let n=0;n<buf.length;n+=14){
  const t=buf[n]
  assert.ok(t<=11&&buf[n+1]>0&&buf[n+1]<8,id)
  for(const offset of [2,4])assert.ok(buf.readUInt16LE(n+offset)<=1920,id)
  assert.ok(buf.readUInt16LE(n+6)>0&&buf.readUInt16LE(n+8)>0,id)
  assert.ok(Math.abs(buf.readInt16LE(n+10))<=31416,id)
  layers[t]=(layers[t]??0)+1
 }
}
assert.deepEqual(layers,report.layers)
const total=key=>Object.values(report.townData).reduce((n,t)=>n+(t[key]??0),0)
assert.equal(total('addresses'),layers[0])
assert.equal(total('walks'),layers[8]+layers[9]+layers[10])
assert.equal(total('infill'),layers[1]+layers[2])
assert.equal(total('gardens'),layers[4]+layers[6]+layers[11])
assert.equal(total('fixtures'),layers[3]+layers[5]+layers[7])
assert.equal(total('infill')+total('gardens')+total('fixtures'),report.checkedPads)
console.log({towns:report.towns,regions:report.regions,protected:report.protectedAreas,cells:report.cells,
 addresses:layers[0],walks:total('walks'),infill:total('infill'),gardens:total('gardens'),fixtures:total('fixtures')})
