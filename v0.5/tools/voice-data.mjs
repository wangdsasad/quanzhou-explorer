import {deflateSync} from 'node:zlib'

// Keep the source library unchanged. PCM differences have long runs of equal
// high bytes. Each stop can be unpacked independently on the first ride.
export function packedVoice(id,bytes){
 if(!id.replaceAll('\\','/').endsWith('/transit/voice.json?raw'))return bytes
 const clips=JSON.parse(bytes)
 for(const [stop,text] of Object.entries(clips)){
  const pcm=Buffer.from(text,'base64'),n=pcm.length/2
  if(!Number.isInteger(n)||!n)throw Error('Invalid announcement '+stop)
  const planes=Buffer.allocUnsafe(pcm.length)
  let prev=0
  for(let i=0;i<n;i++){
   const value=pcm.readInt16LE(2*i),d=value-prev
   planes[i]=d;planes[i+n]=d>>8
   prev=value
  }
  clips[stop]='~'+deflateSync(planes).toString('base64')
 }
 return Buffer.from(JSON.stringify(clips).replaceAll('<','\\u003c'))
}
