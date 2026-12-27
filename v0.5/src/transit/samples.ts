import {unzlibSync} from 'three/addons/libs/fflate.module.js'

// Dev loads the original base64 PCM. Published builds use independent
// lossless records so a walk does not decode the entire announcement bank.
export function announcement(text:string){
 const packed=text.startsWith('~'),s=atob(packed?text.slice(1):text)
 const bytes=Uint8Array.from(s,c=>c.charCodeAt(0))
 const data=packed?unzlibSync(bytes):bytes
 const n=data.length/2,pcm=new Int16Array(n)
 for(let i=0,prev=0;i<n;i++){
  if(packed)prev=pcm[i]=((prev+data[i]+(data[i+n]<<8))<<16)>>16
  else pcm[i]=data[2*i]|data[2*i+1]<<8
 }
 return pcm
}
