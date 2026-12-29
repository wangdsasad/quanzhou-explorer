import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'

// A classic, local script works in file:// builds without an HTTP server.
// Store the payload on its own script instead of a shared global callback.
function readLocalLayer(name:string,signal?:AbortSignal){
 return new Promise<string>((resolve,reject)=>{
  const script=document.createElement('script') as HTMLScriptElement&{qzModel?:string}
  const clean=()=>{
   signal?.removeEventListener('abort',cancel)
   script.onload=script.onerror=null
   delete script.qzModel
   script.remove()
  }
  const cancel=()=>{clean();reject(signal!.reason)}
  const fail=()=>{clean();reject(Error('模型分包读取失败 '+name))}
  script.onload=()=>{
   const data=script.qzModel
   if(!data){fail();return}
   clean();resolve(data)
  }
  script.onerror=fail
  signal?.addEventListener('abort',cancel,{once:true})
  script.src='./landmarks/'+name+'.js'
  document.head.appendChild(script)
 })
}

// The single-file build embeds each model separately. Decode only on approach.
export async function loadLandmark(name:string,signal?:AbortSignal){
 signal?.throwIfAborted()
 if(!/^[a-z0-9-]+$/.test(name))throw Error('Invalid landmark name')
 const embedded=document.getElementById('qz-'+name)
 let buffer:ArrayBuffer
 if(embedded){
  const raw=atob(embedded.hasAttribute('data-pack')?await readLocalLayer(name,signal):embedded.textContent!.trim())
  const bytes=new Uint8Array(raw.length)
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
  buffer=bytes.buffer
 }else{
  if(location.protocol==='file:')throw Error('缺少内嵌模型 '+name)
  const response=await fetch(import.meta.env.BASE_URL+'landmarks/'+name+'.glb',{signal})
  if(!response.ok)throw Error(name+' HTTP '+response.status)
  buffer=await response.arrayBuffer()
 }
 signal?.throwIfAborted()
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 const {scene}=await loader.parseAsync(buffer,'')
 // Streamed meshes are disposable. Offline revisits need the original encoded bytes.
 if(name==='belfry')embedded?.remove()
 return scene
}
