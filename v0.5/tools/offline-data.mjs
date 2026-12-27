import {readFile} from 'node:fs/promises'
import {gzipSync} from 'node:zlib'
import {packedVoice} from './voice-data.mjs'

// This function runs inside the standalone page. Decode non-executable JSON
// independently of the V8 script parser. Drop both the base64 element and
// each temporary reference as soon as its consumer has taken the payload.
function reader(){
 const raw=new Map(),pending=[],images=[]
 let grid
 function bytes(text){
  if(Uint8Array.fromBase64)return Uint8Array.fromBase64(text)
  const s=atob(text),b=new Uint8Array(s.length)
  for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i)
  return b
 }
 return {
  preload(type,data){
   // A shared object URL keeps the image decoder busy during map loading.
   // The original image bytes are neither re-encoded nor duplicated.
   const img=new Image()
   img.src=URL.createObjectURL(new Blob([bytes(data)],{type:'image/'+type}))
   images.push(img)
   img.decode().catch(()=>{}) // the actual material loader reports errors
  },
  texture(i){return images[i].src},
  unpack(id){
   const tag=document.getElementById(id)
   const text=tag.textContent
   tag.remove()
   if(id==='qz-audio'){raw.set(id,text);return}
   pending.push((async()=>{
    const data=bytes(text)
    const terrain=id==='qz-land-grid'
    const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream(terrain?'deflate':'gzip'))
    if(terrain)grid=new Uint8Array(await new Response(stream).arrayBuffer())
    else raw.set(id,await new Response(stream).text())
   })())
  },
  takeGrid(){
   const result=grid
   grid=undefined
   return result
  },
  take(id){
   if(!raw.has(id))throw Error('Missing local data '+id)
   const value=raw.get(id)
   raw.delete(id)
   return value
  },
  async ready(){await Promise.all(pending)}
 }
}

export function offlineData(){
 const blocks=new Map()
 return {
  plugin:{
   name:'qz-standalone-data',enforce:'pre',
   async load(id){
    if(!/\.json\?raw(?:&|$)/.test(id))return
    let bytes=await readFile(id.split('?')[0])
    if(bytes.length<131072)return
    // The predictive height grid already has a zlib stream. Decode it
    // concurrently with the map files, instead of compressing it twice and
    // inflating 28 MB synchronously on the game thread.
    if(id.replaceAll('\\','/').endsWith('/terrain/height.json?raw')){
     const data=JSON.parse(bytes)
     blocks.set(id+'#grid',{key:'qz-land-grid',encoded:data.grid})
     data.grid=''
     bytes=Buffer.from(JSON.stringify(data))
    }
    const voice=packedVoice(id,bytes)
    if(voice!==bytes){
     blocks.set(id,{key:'qz-audio',encoded:voice.toString()})
     return 'export default globalThis.__qzData.take("qz-audio")'
    }
    const key='qz-data-'+blocks.size
    blocks.set(id,{key,encoded:gzipSync(bytes,{level:6}).toString('base64')})
    return 'export default globalThis.__qzData.take('+JSON.stringify(key)+')'
   }
  },
  embed(chunk){
   const parts=['<script>globalThis.__qzData=('+reader.toString()+')()</script>']
   let textures=0
   const code=chunk.code.replace(/(["'])data:image\/(png|webp|jpeg);base64,([A-Za-z0-9+/=]{120000,})\1/g,
    (_,quote,type,data)=>{
     parts.push('<script>globalThis.__qzData.preload("'+type+'","'+data+'")</script>')
     return 'globalThis.__qzData.texture('+(textures++)+')'
    })
   // Start the largest decompressions while the parser consumes the
   // remaining elements. Module lookup still uses each original key.
   const ordered=[...blocks].sort((a,b)=>b[1].encoded.length-a[1].encoded.length)
   for(const [id,{key,encoded}] of ordered){
    if(!Object.hasOwn(chunk.modules,id.replace(/#grid$/,'')))continue
    const mime=key==='qz-audio'?'application/json':'application/gzip'
    parts.push('<script type="'+mime+'" id="'+key+'">'+encoded+'</script>',
     '<script>globalThis.__qzData.unpack("'+key+'")</script>')
   }
   parts.push('<script>globalThis.__qzData.ready().then(()=>{\n',code.replace(/<\/script/gi,'<\\/script'),
    '\n}).catch(error=>{console.error(error);document.querySelector("#loading p").textContent="地理数据载入失败，请使用支持 gzip 解压的新版浏览器打开完整文件。"}).finally(()=>{delete globalThis.__qzData})</script>')
   return parts.join('')
  }
 }
}
