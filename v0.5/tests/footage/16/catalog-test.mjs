import {parseFootage,frameKey} from '../../../expansion/footage/catalog.ts'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const data=JSON.parse(await readFile('expansion/footage/16.json','utf8'))
const run=fn=>{
 const copy=structuredClone(data)
 fn(copy,copy.buildings[0],copy.frames.find(f=>f.id==='g16-opera-88'))
 return parseFootage({'16.json':JSON.stringify(copy)})
}
const reject=fn=>{const result=run(fn);assert.ok(result.problems.length);assert.equal(result.buildings.size,0)}
reject((_,b,f)=>{f.kind='preview'})
reject((_,b,f)=>{f.kind='poster'})
reject((_,b,f)=>{f.time='00:72:00'})
reject((_,b,f)=>{f.proof=''})
reject((file,b)=>{file.videos.find(v=>v.id==='g16-opera').url='javascript:0'})
reject((_,b)=>{b.params.roof.method='guessed'})
reject((_,b)=>{b.params.roof.value='#12'})
reject((_,b)=>{b.params.roof.frameIds=['g16-jj-20250118-0215']})
reject((_,b)=>{b.anchors=b.anchors.slice(0,1)})
reject((_,b)=>{b.region=[0,1,1,0]})
reject((file,b)=>{file.buildings.push({...b,buildingId:'bad duplicate'})})
reject((file,b)=>{const c=structuredClone(b);c.params.roof.value='#777777';file.buildings.push(c)})
const plain=run(()=>{})
assert.deepEqual(plain.problems,[])
assert.ok([...plain.streets.values()][0].attachmentOnly)
const merged=run((file,b)=>file.streets.push({...file.streets[0],attachmentOnly:false,frameIds:[b.frameIds[0]]}))
const street=[...merged.streets.values()][0]
assert.deepEqual(merged.problems,[])
assert.equal(street.attachmentOnly,false)
assert.deepEqual(street.roadFrameIds,['g16-opera-86'])
const frame=plain.frames.get('g16-opera-88')
assert.equal(frameKey(frame),frameKey({...frame,time:'00:01:28.000',video:{...frame.video,url:frame.video.url+'?utm_source=one#two'}}))
console.log('Rejected 12 invalid fixtures. Street context, independent road references and precision-normalized timestamps passed.')

