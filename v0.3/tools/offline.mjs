import {build} from 'vite'
import {readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'

const root=process.cwd()
const outputPath=resolve(root,'../网上泉州·三地漫游.html')
const output=await build({
 configFile:false,
 root,
 logLevel:'error',
 resolve:{dedupe:['three']},
 build:{write:false,lib:{entry:'src/main.ts',name:'QuanzhouV03',formats:['iife']},rollupOptions:{output:{inlineDynamicImports:true}}}
})
const script=output[0].output.find(item=>item.type==='chunk')
if(!script)throw new Error('Vite did not emit the application chunk')
const read=path=>readFile(resolve(root,path),'utf8')
const [css,west,region,license,template]=await Promise.all([
 read('src/style.css'),read('public/west.json'),read('public/region.json'),
 read('../node_modules/three/LICENSE').catch(()=>read('node_modules/three/LICENSE')),
 read('index.html')
])
let html=template
html=html.replace('<link href="/src/style.css" rel="stylesheet">',()=>'<style>'+css+'</style>')
html=html.replace('<script type="module" src="/src/main.ts"></script>',()=>[
 '<script id="district" type="application/json">',west.replaceAll('<','\\u003c'),'</script>',
 '<script id="area" type="application/json">',region.replaceAll('<','\\u003c'),'</script>',
 '<!-- Three.js\n',license,'-->\n<script>',script.code.replace(/<\/script/gi,'<\\/script'),'</script>'
].join(''))
if(/<script type="module" src="\/src\/main\.ts"><\/script>/.test(html))throw new Error('The Vite entry was not inlined')
await writeFile(outputPath,html,'utf8')
console.log(`Offline HTML: ${outputPath} (${Buffer.byteLength(html)} bytes)`)
