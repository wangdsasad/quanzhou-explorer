// Verify the terrain actually shipped in v0.5. Do not execute the HTML, rely
// on a filename alone, or confuse the relief-free West Street pilot with it.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile,writeFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {gunzipSync} from 'node:zlib'
import {terrainStatus} from './terrain-gate.mjs'

const arg=name=>process.argv.find(v=>v.startsWith('--'+name+'='))?.slice(name.length+3)
const file=arg('offline')||process.env.QZ_TEST_APP||'../网上泉州·百镇漫游.html'
const dist=arg('web')||'dist',out=arg('out')
const digest=bytes=>createHash('sha256').update(bytes).digest('hex')
assert.equal(terrainStatus(),'')
const source=(await readFile('src/terrain/height.json','utf8')).trimEnd()
const manifest=JSON.parse(await readFile('src/terrain/manifest.json','utf8'))
assert.equal(digest(source),manifest.sha256)
const data=JSON.parse(source),html=await readFile(file)
function block(id,mime){
 const tag='<script type="application/'+mime+'" id="'+id+'">'
 const start=html.indexOf(tag)
 assert.ok(start>=0&&html.indexOf(tag,start+tag.length)<0,'Expected one embedded '+id)
 const end=html.indexOf('</script>',start+tag.length)
 assert.ok(end>start+tag.length)
 return html.toString('ascii',start+tag.length,end)
}
const key='qz-data-'+digest('src/terrain/height.json?raw').slice(0,16)
const offline=JSON.parse(gunzipSync(Buffer.from(block(key,'gzip'),'base64')))
assert.equal(offline.grid,'')
assert.equal(offline.patches.delta,'')
offline.grid=block('qz-land-grid','zlib')
offline.patches.delta=block('qz-land-patch','zlib')
// No rounding of floating point controls or substitution of alternate streams.
assert.equal(digest(JSON.stringify(offline)),digest(JSON.stringify(data)),'Offline terrain mismatch')
const index=await readFile(join(dist,'index.html'),'utf8')
const assets=[...index.matchAll(/"(\/assets\/geography-[\w-]+\.bin)"/g)].map(m=>m[1])
assert.ok(assets.length>0&&new Set(assets).size===assets.length)
const matched=[]
for(const path of assets){
 const gz=await readFile(join(dist,path.slice(1)))
 const length=gz.readUInt32LE(gz.length-4)
 if(length<Buffer.byteLength(source)||length>Buffer.byteLength(source)+2)continue
 if(gunzipSync(gz).toString('utf8').trimEnd()===source)matched.push(path)
}
assert.equal(matched.length,1,'Expected one matching terrain asset in the web entry')
const result={heightSHA256:manifest.sha256,pairedInputs:Object.keys(manifest.files).length,
 offlineSHA256:digest(html),offlineBytes:html.length,block:key,webIndexSHA256:digest(index),asset:matched[0],
 cells:data.cells,ground:data.patches.origins.length,water:data.patches.sheets.origins.length,
 gridSHA256:digest(Buffer.from(offline.grid,'base64')),
 patchSHA256:digest(Buffer.from(offline.patches.delta,'base64')),
 waterSHA256:digest(Buffer.from(offline.patches.sheets.delta,'base64'))}
if(out){
 assert.ok(!resolve(out).startsWith(resolve('验收/山地地形/七期')))
 await writeFile(join(out,'预览包核对.json'),JSON.stringify(result,null,2)+'\n')
}
console.log('Terrain bundle matched',result)
