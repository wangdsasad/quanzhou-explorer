import {readFile} from 'node:fs/promises'
import {gzipSync} from 'node:zlib'

// This function runs inside the standalone page. Decode non-executable JSON
// independently of the V8 script parser. Drop both the base64 element and
// each temporary reference as soon as its consumer has taken the payload.
function reader(){
 const raw=new Map(),pending=[]
 return {
  unpack(id){
   const tag=document.getElementById(id)
   const text=tag.textContent
   tag.remove()
   pending.push((async()=>{
    let data
    if(Uint8Array.fromBase64)data=Uint8Array.fromBase64(text)
    else{
     const s=atob(text)
     data=new Uint8Array(s.length)
     for(let i=0;i<s.length;i++)data[i]=s.charCodeAt(i)
    }
    const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))
    raw.set(id,await new Response(stream).text())
   })())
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
    const bytes=await readFile(id.split('?')[0])
    if(bytes.length<131072)return
    const key='qz-data-'+blocks.size
    blocks.set(id,{key,encoded:gzipSync(bytes,{level:6}).toString('base64')})
    return 'export default globalThis.__qzData.take('+JSON.stringify(key)+')'
   }
  },
  embed(chunk){
   const parts=['<script>globalThis.__qzData=('+reader.toString()+')()</script>']
   for(const [id,{key,encoded}] of blocks){
    if(!Object.hasOwn(chunk.modules,id))continue
    parts.push('<script type="application/gzip" id="'+key+'">'+encoded+'</script>',
     '<script>globalThis.__qzData.unpack("'+key+'")</script>')
   }
   parts.push('<script>globalThis.__qzData.ready().then(()=>{\n',chunk.code.replace(/<\/script/gi,'<\\/script'),
    '\n}).catch(error=>{console.error(error);document.querySelector("#loading p").textContent="地理数据载入失败，请使用支持 gzip 解压的新版浏览器打开完整文件。"}).finally(()=>{delete globalThis.__qzData})</script>')
   return parts.join('')
  }
 }
}
