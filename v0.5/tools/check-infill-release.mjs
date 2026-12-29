// Read the generated assets, including the compressed payload in both main
// HTML editions. The West Street sample must not carry the citywide index.
import {readFile,readdir,writeFile} from 'node:fs/promises'
import {createReadStream} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const dir='验收/百镇补密P1.6/'
const sha=b=>createHash('sha256').update(b).digest('hex')
const data=await readFile('src/clockreal/densityTrial/world.json')
const sha256=sha(data)
assert.equal(sha256,JSON.parse(await readFile(dir+'全图核查.json','utf8')).sha256)
const encoded=Buffer.from(gzipSync(data,{level:6}).toString('base64'))
const report={sha256,decoded:data.length,files:[]}
for(const [name,expected] of [['../网上泉州·百镇漫游.html',1],['离线分包/网上泉州·百镇漫游.html',1],['tests/integration/west100-v05.html',0]]){
 const hash=createHash('sha256')
 let bytes=0,copies=0,tail=Buffer.alloc(0)
 for await(const chunk of createReadStream(name,{highWaterMark:8*1024*1024})){
  bytes+=chunk.length;hash.update(chunk)
  const window=Buffer.concat([tail,chunk])
  for(let i=window.indexOf(encoded);i!==-1;i=window.indexOf(encoded,i+encoded.length))copies++
  tail=window.subarray(1-encoded.length)
 }
 assert.equal(copies,expected,name)
 report.files.push({name,bytes,sha256:hash.digest('hex'),copies})
}
const assets='dist/assets/',files=await readdir(assets)
const entry=files.find(f=>/^world-[^.]+\.js$/.test(f))
const i=(await readFile(assets+entry,'utf8')).match(/__qzData\.take\((\d+)\)/)[1]
const bin=files.find(f=>f.startsWith('geography-'+i+'-')&&f.endsWith('.bin'))
const bytes=await readFile(assets+bin)
assert.equal(sha(gunzipSync(bytes)),sha256)
report.web={entry,bin,bytes:bytes.length}
await writeFile(dir+'打包内容.json',JSON.stringify(report,null,1)+'\n')
console.log(report)