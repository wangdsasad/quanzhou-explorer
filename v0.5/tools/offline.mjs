import {candidate,game,checkBuildScene} from './footage-candidate.mjs'
import {terrainGate} from './terrain-gate.mjs'
import {offlineData} from './offline-data.mjs'
import {createHash} from 'node:crypto'
import {build} from 'vite'
import {auditFootage,footageDigest} from './check-footage.mjs'
import {checkTransport} from './check-transport.mjs'
import {verifyTowns} from './check-towns.mjs'
import {readFile,writeFile,rename,unlink,readdir} from 'node:fs/promises'
import {resolve,basename,dirname} from 'node:path'

const root=process.cwd()
const sample=process.argv.includes('--west100')
if(candidate&&sample)throw Error('Candidate target is the main game only')
const target=sample?'tests/integration/west100-v05.html':game
// Stage a standalone preview on another volume when space is tight. Keep
// candidate builds and normal release locations unchanged by default.
const previewDir=!candidate&&process.env.QZ_OFFLINE_PREVIEW
const outputPath=previewDir?resolve(previewDir,basename(target)):resolve(root,target)
let footage
if(!sample){
 footage=await auditFootage({allowSourceIndex:!candidate})
 if(footage.problems.length)throw Error('Unverified footage dependencies: '+footage.problems.join(', '))
 await verifyTowns();await checkTransport();await checkBuildScene('offline')}
const data=offlineData()
const output=await build({
 plugins:[terrainGate(),data.plugin],
 configFile:false,
 root,
 logLevel:'error',
 define:{'import.meta.env.VITE_WEST100':JSON.stringify(sample?'on':'off')},
 resolve:{dedupe:['three']},
 build:{write:false,cssCodeSplit:false,lib:{entry:'src/main.ts',name:'QuanzhouV05',formats:['iife']},rollupOptions:{output:{inlineDynamicImports:true}}}
})
const files=output.flatMap(bundle=>bundle.output)
const script=files.find(item=>item.type==='chunk'&&item.isEntry)
if(!script)throw new Error('Vite did not emit the application chunk')
// Avoid publishing a partial world when a generated file is missing. Both
// Vite builds resolve the same eager imports. No second copy goes into HTML.
const bundled=Object.keys(script.modules).map(id=>id.replaceAll('\\','/').split('?')[0])
if(bundled.some(file=>file.includes('/tests/footage/')||/\.(mp4|webm|m4a|mp3|m3u8|mov)$/i.test(file)))throw Error('Review media must stay outside the game')
const includesPilot=bundled.some(id=>id.includes('/src/west100/'))
if(includesPilot!==sample)throw new Error('West Street pilot was not isolated from the regular release')
const reviewFiles=(await readdir('expansion/footage')).filter(n=>/^1[1-7]\.json$/.test(n)).map(n=>'expansion/footage/'+n)
for(const file of [...reviewFiles,'src/footageStands.ts','src/footageLots.json','src/footageFacade.ts','src/footageProfiles.ts','src/footagePanel.ts','expansion/footage/index.ts','expansion/footage/catalog.ts','src/sceneLinks.ts','src/sceneLinksLayers.ts','src/sceneLinksArcade.ts','src/sceneLinksFerry.ts','src/ferryMotion.ts','src/ferryView.ts','src/roadRouterFerry.ts','src/roadRouterFerries.json','expansion/world/layers5.ts','expansion/world/layers5.json','expansion/world/arcade13.json','src/roadRouterAccess.json','src/roadRouterTowns.json','src/roadRouterLinks.json','src/sceneLinksData.json','src/sceneLinks5.json',...['towns','base','roadMeta','corridors','streets','footprints'].map(name=>'expansion/region5/'+name+'.json'),...['siteDetours','waterDetours','cornerDetours','estuary5','surfaceWater','waterCrossings','waterCuts','waterCuts5','buildingLinks','sceneGeometry'].map(name=>'expansion/world/'+name+'.json')]){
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
if(!css.includes('.fp-review')||!css.includes('.ex-proof'))throw Error('Missing styles for footage cards')
if(!css.includes('#ferryConsole'))throw Error('Missing styles for offline ferry controls')
let html=template
if(sample){
 html=html.replace('<body data-start="ride">','<body data-start="west">')
  .replace(/<title>.*?<\/title>/,'<title>网上泉州 · 西街 100 米样板</title>')
}
html=html.replace('</head>',()=>'<style>'+css+'</style>\n</head>')
if(!html.includes('<style>')||/<link\b[^>]*rel=["']stylesheet/i.test(html))throw new Error('The stylesheet was not inlined')
html=html.replace('<script type="module" src="/src/main.ts"></script>',()=>[
 '<script id="district" type="application/json">',west.replaceAll('<','\\u003c'),'</script>',
 '<script id="area" type="application/json">',region.replaceAll('<','\\u003c'),'</script>',
 '<!-- Three.js\n',license,'-->\n',data.embed(script)
].join(''))
if(/<script type="module" src="\/src\/main\.ts"><\/script>/.test(html))throw new Error('The Vite entry was not inlined')
const check=process.argv.includes('--check')
if(!sample)await checkBuildScene('offline')
if(!check){
 // Publish only a fully written, verified file. Leave an existing playable
 // release intact if validation or writing the replacement fails.
 const pending=resolve(previewDir?dirname(outputPath):resolve(root,'tests/integration'),'.offline-'+process.pid+'.tmp')
 try{
  await writeFile(pending,html,{encoding:'utf8',flag:'wx'})
  const sha=createHash('sha256').update(html).digest('hex')
  if(createHash('sha256').update(await readFile(pending)).digest('hex')!==sha)throw Error('Staged offline bytes changed')
  if(!sample)await checkBuildScene('offline')
  if(!sample&&footage.fingerprint!==await footageDigest())throw Error('The footage dataset changed during packaging')
  await rename(pending,outputPath)
  console.log('SHA-256',sha)
 }finally{await unlink(pending).catch(error=>{if(error.code!=='ENOENT')throw error})}
}
console.log(`${check?'Verified in memory':'Offline HTML'}: ${outputPath} (${Buffer.byteLength(html)} bytes)`)
