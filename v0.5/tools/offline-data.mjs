import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {relative} from 'node:path'
import {gzipSync} from 'node:zlib'
import {build} from 'vite'

// Inline only the solver. Reuse the page's decoded blocks, without a
// duplicate height field, a second copy of the export or a network fetch.
export async function linkProgram(){
 const result=await build({
  root:process.cwd(),configFile:false,logLevel:'error',
  define:{'import.meta.env.VITE_WEST100':'"off"'},
  build:{write:false,lib:{entry:'src/terrain/linkWorker.ts',name:'linkWorker',formats:['iife']}},
  plugins:[{name:'link-survey',enforce:'pre',load(id){
   const path=id.replaceAll('\\','/')
   if(path.endsWith('/terrain/height.json?raw'))return 'export default input.height'
   if(path.endsWith('/src/sceneLinksData.json?raw'))return 'export default input.strips'
  }}]
 })
 const entry=result.flatMap(r=>r.output).find(item=>item.type==='chunk'&&item.isEntry)
 if(!entry)throw Error('Missing pavement worker')
 return 'self.onmessage=({data:input})=>{self.__qzData={takeGrid:()=>input.grid,takePatch:()=>input.patch};\n'+entry.code+'\n}'
}

// This function runs inside the standalone page. Decode non-executable JSON
// independently of the V8 script parser. Drop both the base64 element and
// each temporary reference as soon as its consumer has taken the payload.
function reader(workerSource,keys){
 const raw=new Map(),pending=[],images=[]
 function payload(id){
  const tag=document.getElementById(id)
  const text=tag.textContent
  tag.remove()
  return text
 }
 function bytes(text){
  if(Uint8Array.fromBase64)return Uint8Array.fromBase64(text)
  const s=atob(text),b=new Uint8Array(s.length)
  for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i)
  return b
 }
 return {
  preload(type,id){
   // A shared object URL keeps the image decoder busy during map loading.
   // The original image bytes are neither re-encoded nor duplicated.
   const img=new Image()
   img.src=URL.createObjectURL(new Blob([bytes(payload(id))],{type:'image/'+type}))
   images.push(img)
   img.decode().catch(()=>{}) // the actual material loader reports errors
  },
  texture(i){return images[i].src},
  unpack(id){
   const text=payload(id)
   pending.push((async()=>{
    const data=bytes(text)
    const terrain=id==='qz-land-grid'||id==='qz-land-patch'
    const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream(terrain?'deflate':'gzip'))
    if(terrain)raw.set(id,new Uint8Array(await new Response(stream).arrayBuffer()))
    else raw.set(id,await new Response(stream).text())
    if(workerSource&&!this.links&&raw.has(keys.height)&&raw.has(keys.strips)&&
       raw.has('qz-land-grid')&&raw.has('qz-land-patch'))this.prepareLinks()
   })())
  },
  takeGrid(){return this.take('qz-land-grid')},
  takePatch(){return this.take('qz-land-patch')},
  take(id){
   if(!raw.has(id))throw Error('Missing local data '+id)
   const value=raw.get(id)
   raw.delete(id)
   return value
  },
  async ready(){await Promise.all(pending)},
  prepareLinks(){
   if(location.hash==='#west100'||new URLSearchParams(location.search).get('terrain')==='0'||typeof Worker==='undefined')return
   // The worker is an optimisation. Keep the original blocks in the page
   // and attach recovery immediately, even if construction fails before the
   // application has started. Never retry on each subsequent unpack().
   let worker,timer
   this.links=new Promise((resolve,reject)=>{
    const url=URL.createObjectURL(new Blob([workerSource],{type:'text/javascript'}))
    try{worker=new Worker(url)}finally{URL.revokeObjectURL(url)}
    worker.onmessage=e=>e.data?resolve(e.data):reject(Error('Empty reply'))
    worker.onerror=e=>{
     e.preventDefault()
     reject(Error(e.message||'Worker runtime error'))
    }
    // Edge can dispatch messageerror without an onmessageerror property.
    worker.addEventListener('messageerror',()=>reject(Error('Cannot decode reply')))
    timer=setTimeout(()=>reject(Error('No reply within 5 seconds')),5000)
    worker.postMessage({height:raw.get(keys.height),strips:raw.get(keys.strips),
     grid:raw.get('qz-land-grid'),patch:raw.get('qz-land-patch')})
   }).finally(()=>{
    clearTimeout(timer)
    worker?.terminate()
   }).catch(error=>{
    console.warn('Pavement worker failed, using the main thread.',String(error))
   })
  }
 }
}

export function offlineData({root=process.cwd(),sample=false,workerSource=''}={}){
 const blocks=new Map(),keys={}
 return {
  plugin:{
   name:'qz-standalone-data',enforce:'pre',
   async load(id){
    if(!/\.json\?raw(?:&|$)/.test(id))return
    const terrain=id.replaceAll('\\','/').endsWith('/terrain/height.json?raw')
    // height.ts disables relief in the dedicated West Street pilot.
    if(sample&&terrain)return "export default ''"
    let bytes=await readFile(id.split('?')[0])
    if(bytes.length<131072)return
    // Grid and local corrections are already zlib streams. Let the browser
    // inflate both concurrently while it reads the rest of the document.
    if(terrain){
     const data=JSON.parse(bytes)
     blocks.set(id+'#grid',{key:'qz-land-grid',encoded:data.grid})
     blocks.set(id+'#patch',{key:'qz-land-patch',encoded:data.patches.delta})
     data.grid=''
     data.patches.delta=''
     bytes=Buffer.from(JSON.stringify(data))
    }
    // load() finishes in disk-dependent order. Derive the DOM id from the
    // module path, including its query but excluding the checkout location.
    // A junction in an isolated build may resolve to the original v0.3
    // tree several levels higher. Keep the shared module's logical path.
    const path=relative(root,id).replaceAll('\\','/').replace(/^(?:\.\.\/)+(v0\.3\/)/,'../$1')
    const key='qz-data-'+createHash('sha256').update(path).digest('hex').slice(0,16)
    if(terrain)keys.height=key
    if(path==='src/sceneLinksData.json?raw')keys.strips=key
    blocks.set(id,{key,encoded:gzipSync(bytes,{level:6}).toString('base64')})
    return 'export default globalThis.__qzData.take('+JSON.stringify(key)+')'
   }
  },
  embed(chunk){
   if(workerSource&&(!keys.height||!keys.strips))throw Error('Pavement blocks were not included')
   const parts=['<script>globalThis.__qzData=('+reader.toString()+')('+JSON.stringify(workerSource).replace(/<\/script/gi,'<\\/script')+','+JSON.stringify(keys)+')</script>']
   let textures=0
   const code=chunk.code.replace(/(["'])data:image\/(png|webp|jpeg);base64,([A-Za-z0-9+/=]{120000,})\1/g,
    (_,quote,type,data)=>{
     const id='qz-texture-'+textures
     parts.push('<script type="image/'+type+'" id="'+id+'">'+data+'</script>',
      '<script>globalThis.__qzData.preload("'+type+'","'+id+'")</script>')
     return 'globalThis.__qzData.texture('+(textures++)+')'
    })
   const ordered=[...blocks].sort(([,a],[,b])=>b.encoded.length-a.encoded.length||(a.key<b.key?-1:a.key>b.key?1:0))
   const used=new Set()
   for(const [id,{key,encoded}] of ordered){
    if(!Object.hasOwn(chunk.modules,id.replace(/#(grid|patch)$/,'')))continue
    if(used.has(key))throw Error('Duplicate offline block: '+key)
    used.add(key)
    const mime=key.startsWith('qz-land-')?'application/zlib':'application/gzip'
    parts.push('<script type="'+mime+'" id="'+key+'">'+encoded+'</script>',
     '<script>globalThis.__qzData.unpack("'+key+'")</script>')
   }
   parts.push('<script>globalThis.__qzData.ready().then(()=>{\n',code.replace(/<\/script/gi,'<\\/script'),
    '\n}).catch(error=>{console.error(error);document.querySelector("#loading p").textContent="地理数据载入失败，请使用支持 gzip 解压的新版浏览器打开完整文件。"}).finally(()=>{delete globalThis.__qzData})</script>')
   return parts.join('')
  }
 }
}
