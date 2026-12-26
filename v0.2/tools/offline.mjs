import { build } from 'vite'
import { readFile, writeFile } from 'node:fs/promises'

// Bundle the same entry for file:// use. Keep the map recoverable as ODbL JSON.
const outputs=await build({
 configFile:false,logLevel:'error',resolve:{dedupe:['three']},
 build:{write:false,lib:{entry:'src/main.ts',name:'WestStreet',formats:['iife']},
  rollupOptions:{output:{inlineDynamicImports:true}}}
})
const code=outputs[0].output.find(o=>o.type==='chunk').code
const read=path=>readFile(path,'utf8')
const css=await read('src/style.css'), json=await read('public/west.json'),region=await read('public/region.json')
const license=await read('node_modules/three/LICENSE').catch(()=>read('../node_modules/three/LICENSE'))
const html=(await read('index.html'))
 .replace('<link href="/src/style.css" rel="stylesheet">',()=>'<style>'+css+'</style>')
 .replace('<script type="module" src="/src/main.ts"></script>',()=>
  '<script id="district" type="application/json">'+json.replaceAll('<','\\u003c')+'</script>'+
  '<script id="area" type="application/json">'+region.replaceAll('<','\\u003c')+'</script>'+
  '<!-- Three.js\n'+license+'-->\n<script>'+code.replace(/<\/script/gi,'<\\/script')+'</script>')
if (process.argv[2] === 'base') await writeFile('验证/基础/基础预览.html',html)
if (process.argv[2] === 'city') await writeFile('验证/古城/古城预览.html',html)
await writeFile('西街见.html',html.replace('data-start="ride"','data-start="clock"'))
await writeFile('../网上泉州.html',html)
console.log('Offline HTML:',Buffer.byteLength(html),'bytes')
