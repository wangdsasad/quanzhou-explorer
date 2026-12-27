import {build} from 'vite'
import {readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'

const root=process.cwd()
const sample=process.argv.includes('--west100')
const car=process.argv.includes('--drive')
const looks=process.argv.includes('--looks')
if([looks,car,sample].filter(Boolean).length>1)throw new Error('Choose one offline edition')
const edition=looks?'自由造型':car?'轿车试驾':sample?'西街100米样板':'逐街漫游'
const outputPath=resolve(root,looks&&process.env.LOOK_FILE||'../网上泉州·'+edition+'.html')
const output=await build({
 configFile:false,
 root,
 logLevel:'error',
 define:{'import.meta.env.VITE_WEST100':JSON.stringify(sample?'on':'off')},
 resolve:{dedupe:['three']},
 build:{write:false,cssCodeSplit:false,lib:{entry:'src/main.ts',name:'QuanzhouV04',formats:['iife']},rollupOptions:{output:{inlineDynamicImports:true}}}
})
const files=output.flatMap(bundle=>bundle.output)
const script=files.find(item=>item.type==='chunk'&&item.isEntry)
if(!script)throw new Error('Vite did not emit the application chunk')
// Avoid publishing a partial world when a generated file is missing. Both
// Vite builds resolve the same eager imports. No second copy goes into HTML.
const bundled=Object.keys(script.modules).map(id=>id.replaceAll('\\','/').split('?')[0])
const includesPilot=bundled.some(id=>id.includes('/src/west100/'))
if(includesPilot!==sample)throw new Error('West Street pilot was not isolated from the regular release')
for(const file of ['src/sceneLinks.ts','src/sceneLinksData.json',...['siteDetours','waterDetours','cornerDetours','surfaceWater','waterCrossings','waterCuts','buildingLinks','sceneGeometry'].map(name=>'expansion/world/'+name+'.json')]){
 if(!bundled.some(id=>id.endsWith('/'+file)))throw new Error('Offline scene dependency missing: '+file)
}
// CSS imported by the entry and its dependencies is emitted as Vite assets.
// A module using ?inline already carries its CSS in the script.
const styles=new Map()
for(const file of files){
 if(file.type==='asset'&&file.fileName.endsWith('.css'))styles.set(file.fileName,Buffer.from(file.source).toString('utf8'))
}
if(!styles.size)throw new Error('Vite did not emit the application styles')
const css=[...styles.values()].join('\n').replace(/<\/style/gi,'<\\/style')
const read=path=>readFile(resolve(root,path),'utf8')
const [west,region,license,template]=await Promise.all([
 read('public/west.json'),read('public/region.json'),
 read('../node_modules/three/LICENSE').catch(()=>read('node_modules/three/LICENSE')),
 read('index.html')
])
let html=template
if(looks){
 html=html.replace('<body data-start="ride">','<body data-start="looks">')
  .replace(/<title>.*?<\/title>/,'<title>网上泉州 · 自由造型</title>')
}
if(car){
 html=html.replace('<body data-start="ride">','<body data-start="drive">')
  .replace(/<title>.*?<\/title>/,'<title>网上泉州 · 轿车试驾</title>')
}
if(sample){
 html=html.replace('<body data-start="ride">','<body data-start="west">')
  .replace(/<title>.*?<\/title>/,'<title>网上泉州 · 西街 100 米样板</title>')
}
html=html.replace('</head>',()=>'<style>'+css+'</style>\n</head>')
if(!html.includes('<style>')||/<link\b[^>]*rel=["']stylesheet/i.test(html))throw new Error('The stylesheet was not inlined')
html=html.replace('<script type="module" src="/src/main.ts"></script>',()=>[
 '<script id="district" type="application/json">',west.replaceAll('<','\\u003c'),'</script>',
 '<script id="area" type="application/json">',region.replaceAll('<','\\u003c'),'</script>',
 '<!-- Three.js\n',license,'-->\n<script>',script.code.replace(/<\/script/gi,'<\\/script'),'</script>'
].join(''))
if(/<script type="module" src="\/src\/main\.ts"><\/script>/.test(html))throw new Error('The Vite entry was not inlined')
const check=process.argv.includes('--check')
if(!check)await writeFile(outputPath,html,'utf8')
console.log(`${check?'Verified in memory':'Offline HTML'}: ${outputPath} (${Buffer.byteLength(html)} bytes)`)
