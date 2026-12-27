import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {packedVoice} from './voice-data.mjs'
import {announcement} from '../src/transit/samples.ts'

const data=await readFile('src/transit/voice.json')
const raw=JSON.parse(data),packed=JSON.parse(packedVoice('/src/transit/voice.json?raw',data))
assert.deepEqual(Object.keys(packed),Object.keys(raw))
for(const [name,text] of Object.entries(raw)){
 assert.ok(packed[name].startsWith('~'))
 const pcm=Buffer.from(text,'base64')
 for(const source of [text,packed[name]]){
  const samples=announcement(source)
  assert.equal(samples.length*2,pcm.length)
  for(let i=0;i<samples.length;i++)assert.equal(samples[i],pcm.readInt16LE(i*2),name)
 }
}
console.log('Lossless PCM verified',Object.keys(raw).length,'announcements')
