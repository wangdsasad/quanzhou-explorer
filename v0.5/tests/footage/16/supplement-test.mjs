import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {additions,preserved} from '../../../tools/footage-supplement.mjs'
const raw={}
for(let i=11;i<=17;i++)raw[i+'.json']=await readFile('expansion/footage/'+i+'.json','utf8')
await preserved(raw)
const current=JSON.parse(raw['13.json'])
const tower=current.buildings.find(b=>b.buildingId.includes('1355176874'))
const south=current.buildings.find(b=>b.buildingId.includes('1217925588'))
assert.ok(south&&tower)
assert.equal(tower.params.wall.value,'#D6B29E')
assert.equal(tower.params.wall.method,'estimate')
assert.ok(tower.params.wall.note.includes('#7D584E'))
assert.deepEqual(tower.params.wall.frameIds,['g13-culture-143','g13-culture-140','g13-lantern-32'])
assert.notDeepEqual(south.region,tower.region)
for(const mutate of [
 b=>b.params.wall.value='#D6B29D',b=>b.params.wall.frameIds.pop(),b=>b.params.trim.method='visible',
 b=>b.frameIds.shift(),b=>b.note='modified',b=>b.anchors.pop(),b=>b.region[0]=0
]){
 const d=structuredClone(current)
 mutate(d.buildings.find(b=>b.buildingId===tower.buildingId))
 await assert.rejects(preserved({...raw,'13.json':JSON.stringify(d)}))
}
const obj=(kind,row)=>({...{videos:[],frames:[],streets:[],buildings:[]},[kind]:[row]})
for(const [kind,change] of [['videos',v=>v.title+='!'],['frames',v=>v.time='00:59:13'],['buildings',b=>b.params.wall.value='#333333'],['buildings',b=>b.streetId='bad'],['buildings',b=>b.face={edge:88}]]){
 const source=kind==='buildings'?south:current[kind][0]
 const duplicate=additions(current,obj(kind,source),13)
 assert.deepEqual(duplicate.merged,current)
 const altered=structuredClone(source)
 change(altered)
 assert.throws(()=>additions(current,obj(kind,altered),13))
}
const fresh=structuredClone(south)
fresh.params={trim:{method:'estimate',value:'#010203',frameIds:[south.frameIds[0]],note:'test only'}}
const {merged}=additions(current,obj('buildings',fresh),13)
assert.deepEqual(merged.buildings.slice(0,-1),current.buildings)
assert.equal(merged.buildings.at(-1).params.trim.value,'#010203')
console.log('Approved tower exception and 12 rejected modifications, duplicate handling and additive fields passed.')
