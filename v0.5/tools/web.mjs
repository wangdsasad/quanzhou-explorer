import {build} from 'vite'
import {terrainGate} from './terrain-gate.mjs'
import {auditFootage,footageDigest} from './check-footage.mjs'
import {webDir,checkBuildScene,candidate} from './footage-candidate.mjs'
import {readFile} from 'node:fs/promises'
import {gzipSync} from 'node:zlib'

// Use independent compressed responses so the browser can download, unzip
// and decode geographic layers in parallel with the executable module.
const assets=new Map()
const geo={
 name:'qz-parallel-geodata',enforce:'pre',
 async load(id){
  if(!/\.json\?raw(?:&|$)/.test(id))return
  const bytes=await readFile(id.split('?')[0])
  if(bytes.length<131072)return
  const key=assets.size
  const ref=this.emitFile({type:'asset',name:'geography-'+key+'.bin',source:gzipSync(bytes)})
  assets.set(key,ref)
  return 'export default globalThis.__qzData.take('+key+')'
 },
 generateBundle(){
  for(const [key,ref] of assets)assets.set(key,this.getFileName(ref))
 },
 transformIndexHtml:{order:'post',handler(html,ctx){
  const entry=html.match(/<script type="module" crossorigin src="([^"]+)"><\/script>/)
  if(!entry||!assets.size)throw Error('Missing web entry or geographic layers')
  const images=Object.keys(ctx.bundle).filter(name=>/\.(?:webp|png)$/.test(name))
  const preloads=['west','region'].map(name=>'<link rel="preload" as="fetch" href="/'+name+'.json" crossorigin>').join('')
  const files=Array.from(assets.values(),file=>'/'+file)
  const head='<link rel="modulepreload" href="'+entry[1]+'">'+preloads+
   '<script>globalThis.__qzData=('+webReader.toString()+')('+JSON.stringify(files)+','+JSON.stringify(images)+')</script>'
  const boot='<script type="module">globalThis.__qzData.ready.then(()=>import('+JSON.stringify(entry[1])+')).catch(error=>{console.error(error);document.querySelector("#loading p").textContent="地理数据加载失败，请刷新页面并检查网络。"}).finally(()=>globalThis.__qzData.finish())</script>'
  return html.replace(entry[0],()=>head).replace('</body>',()=>boot+'</body>')
 }}
}
function webReader(files,images){
 const layers=[],textures=[]
 for(const path of images){
  const image=new Image()
  image.src='/'+path
  image.decode().catch(()=>{})
  textures.push(image)
 }
 const ready=Promise.all(files.map(async(file,index)=>{
  const r=await fetch(file)
  if(!r.ok)throw Error('Cannot load '+file)
  const stream=r.body.pipeThrough(new DecompressionStream('gzip'))
  layers[index]=await new Response(stream).text()
 }))
 // The entry module starts an async game. Its import can resolve before the
 // clockreal chunk evaluates its own geographic imports. Release the reader
 // only after both the entry and the last consumer have finished.
 let started=false
 function release(){
  if(started&&!layers.some(Boolean))delete globalThis.__qzData
 }
 return {ready,textures,finish(){
  started=true
  textures.length=0
  release()
 },take(index){
  if(!layers[index])throw Error('Missing geographic layer '+index)
  const value=layers[index]
  layers[index]=undefined
  release()
  return value
 }}
}
const footage=await auditFootage({allowSourceIndex:!candidate})
if(footage.problems.length)throw Error('Unverified footage dependencies: '+footage.problems.join(', '))
await checkBuildScene('web')
const real=JSON.stringify(candidate?'off':'on')
await build({configFile:false,resolve:{dedupe:['three']},plugins:[terrainGate(),geo],
 define:{'import.meta.env.VITE_CLOCKREAL':real,'import.meta.env.VITE_REAL_WORLD':real,'import.meta.env.VITE_REAL_WEB':real},
 build:{outDir:webDir}})
await checkBuildScene('web')
if(footage.fingerprint!==await footageDigest())throw Error('The footage dataset changed during packaging')
