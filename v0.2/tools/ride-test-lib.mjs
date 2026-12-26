import {build} from 'vite'

// Use the app's loader for identical JSON, texture imports and Three.js classes.
const [{output}]=await build({configFile:false,logLevel:'error',resolve:{dedupe:['three']},
 build:{write:false,lib:{entry:'tools/ride-test-entry.ts',formats:['es']},minify:false,
  rollupOptions:{output:{inlineDynamicImports:true}}}})
const code=output.find(o=>o.type==='chunk').code
// Geometry and physics do not sample pixels. Skip painting the sign atlases
// in this Node-only test while retaining every separate solid and obstacle.
globalThis.document={createElement(kind){
 if(kind!=='canvas')throw Error('Unexpected DOM dependency: '+kind)
 const canvas={width:1,height:1,getContext(){return ctx}}
 const gradient=()=>({addColorStop(){}})
 const ctx=new Proxy({canvas,createLinearGradient:gradient,createRadialGradient:gradient,
  getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
  measureText:s=>({width:s.length*32})},{get:(o,k)=>o[k]??(()=>{})})
 return canvas
}}
export default await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))
 .catch(e=>{throw Error('Test bundle: '+e.message)})
