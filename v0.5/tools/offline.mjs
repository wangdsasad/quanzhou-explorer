import {candidate,game,checkBuildScene} from './footage-candidate.mjs'
import {terrainGate,terrainStatus} from './terrain-gate.mjs'
import {offlineData,linkProgram} from './offline-data.mjs'
import {offlineOutput} from '../../tools/offline-output.mjs'
import {build} from 'vite'
import heritage from '../src/heritage.json' with {type:'json'}
import detailCatalog from '../src/detailCatalog.json' with {type:'json'}
import {auditFootage,footageDigest} from './check-footage.mjs'
import {checkTransport} from './check-transport.mjs'
import {verifyTowns} from './check-towns.mjs'
import {readFile,readdir,mkdir} from 'node:fs/promises'
import {resolve,basename} from 'node:path'

const root=process.cwd()
if(process.argv.includes('--drive')||process.argv.includes('--looks'))throw Error('Use #drive or #looks on either v0.5 edition')
const sample=process.argv.includes('--west100')
const clockPilot=process.argv.includes('--clock100')
const clock300=process.argv.includes('--clock300')
const clockReal=clock300||process.argv.includes('--clockreal')
// Keep the two local comparisons and the West Street exhibit separate.
// The main single-file edition uses the shared citywide renderer.
const worldReal=!sample&&!candidate&&!clockPilot&&!clockReal
const useReal=clockReal||worldReal
if(clock300&&process.argv.includes('--clockreal'))throw Error('Choose one street length')
if(clockReal&&(sample||candidate||clockPilot))throw Error('Use --clockreal alone')
if(clockPilot&&(sample||candidate))throw Error('Use --clock100 by itself for the visual trial')
if(candidate&&sample)throw Error('Candidate target is the main game only')
const target=clock300?'../网上泉州·东西街300米写实版.html':clockReal?'../网上泉州·东西街100米写实版.html':clockPilot?'../网上泉州·东西街100米试验.html':sample?'tests/integration/west100-v05.html':game
// Stage a standalone preview on another volume when space is tight. Keep
// candidate builds and normal release locations unchanged by default.
const previewDir=!candidate&&process.env.QZ_OFFLINE_PREVIEW
const xinhua=process.argv.includes('--xinhua')
const densityTrial=process.argv.includes('--density-trial')
const kaiyuan=process.argv.includes('--kaiyuan100')
if(kaiyuan&&(!worldReal||xinhua||densityTrial||!previewDir||resolve(previewDir)===resolve(root,'..')))
 throw Error('Use --kaiyuan100 with an isolated QZ_OFFLINE_PREVIEW directory')
if(densityTrial&&(!worldReal||xinhua||!previewDir||resolve(previewDir)===resolve(root,'..')))
 throw Error('Use --density-trial only with a separate QZ_OFFLINE_PREVIEW directory for the main game')
if(xinhua&&(!worldReal||!previewDir||resolve(previewDir)===resolve(root,'..')))
 throw Error('Use --xinhua only with a dedicated QZ_OFFLINE_PREVIEW directory')
const pack=process.argv.includes('--detail-pack')
if(pack&&(!worldReal||previewDir))throw Error('Use --detail-pack by itself for the main game')
const alongside=process.argv.includes('--with-detail-pack')
if(alongside&&(!previewDir||!worldReal||pack||resolve(previewDir)===resolve(root,'..')))
 throw Error('Use --with-detail-pack with a dedicated main game preview directory')
const packDir=alongside?resolve(previewDir,'按需加载'):resolve(root,'离线分包')
if(pack||alongside)await mkdir(resolve(packDir,'landmarks'),{recursive:true})
const emitCompact=alongside?await offlineOutput(resolve(packDir,basename(target))):null
const outputPath=pack?resolve(packDir,basename(target)):previewDir?resolve(previewDir,basename(target)):resolve(root,target)
const emit=await offlineOutput(outputPath)
// Both editions contain the complete transport, footage and scene datasets.
const footage=await auditFootage({allowSourceIndex:!candidate})
if(footage.problems.length)throw Error('Unverified footage dependencies: '+footage.problems.join(', '))
await verifyTowns();await checkTransport();await checkBuildScene('offline')
// Reuse only placements proved by the current geometry export. Source
// hashes and all three generated scene files are checked above and again
// by validate() before publication. No placement index on trial builds.
async function streetPlacements(){
 const polygons=JSON.parse(await readFile('expansion/world/sceneGeometry.json','utf8'))
 const ids=new Set(polygons.buildings.map(b=>b.id)),seen=new Set(),accepted=[]
 for(const group of ['fz','lc','jn','js','region5']){
  const streets=JSON.parse(await readFile('expansion/'+group+'/corridors.json','utf8'))
  for(const street of streets)for(const {id} of street.buildings??[]){
   if(!id||id.includes('\n')||seen.has(id))throw Error('Non-unique street placement '+id)
   seen.add(id)
   if(ids.has(id))accepted.push(id)
  }
 }
 const {counts}=JSON.parse(await readFile('tests/flight/geometry-report.json','utf8'))
 if(accepted.length!==counts.streetExact+counts.streetBox+counts.streetCurved)throw Error('Street placements differ from exported geometry')
 return accepted.join('\n')
}
const placements=candidate||sample?'':await streetPlacements()
// The worker has its own Vite build. Do not resolve height.json there
// when terrainGate will serve the same map with a flat surface.
const terrainIssue=terrainStatus()
if(terrainIssue)console.warn('地形与地图未配对，使用同版平地图。',terrainIssue)
const data=offlineData({sample,workerSource:sample||candidate||terrainIssue?'':await linkProgram()})
const output=await build({
 plugins:[terrainGate(),data.plugin],
 configFile:false,
 root,
 logLevel:'error',
 define:{'__QZ_STREET_PLACEMENTS__':JSON.stringify(placements),'import.meta.env.VITE_WEST100':JSON.stringify(sample?'on':'off'),
  'import.meta.env.VITE_XINHUA':JSON.stringify(xinhua?'on':'off'),
  'import.meta.env.VITE_KAIYUAN100':JSON.stringify(kaiyuan?'on':'off'),
  'import.meta.env.VITE_DENSITY_TRIAL':JSON.stringify(densityTrial?'on':'off'),
  'import.meta.env.VITE_CLOCK100':JSON.stringify(clockPilot?'on':'off'),
  'import.meta.env.VITE_CLOCK300':JSON.stringify(clock300?'on':'off'),
  'import.meta.env.VITE_CLOCKREAL':JSON.stringify(useReal?'on':'off'),
  'import.meta.env.VITE_REAL_WORLD':JSON.stringify(worldReal?'on':'off'),
  'import.meta.env.VITE_REAL_WEB':JSON.stringify('off')},
 resolve:{dedupe:['three']},
 build:{write:false,cssCodeSplit:false,lib:{entry:'src/main.ts',name:'QuanzhouV05',formats:['iife']},rollupOptions:{output:{inlineDynamicImports:true}}}
})
const files=output.flatMap(bundle=>bundle.output)
const script=files.find(item=>item.type==='chunk'&&item.isEntry)
if(!script)throw new Error('Vite did not emit the application chunk')
if(script.code.includes('density-trial-switch')!==densityTrial)throw Error('Incorrect density trial build')
// Avoid publishing a partial world when a generated file is missing. Both
// Vite builds resolve the same eager imports. No second copy goes into HTML.
const bundled=Object.keys(script.modules).map(id=>id.replaceAll('\\','/').split('?')[0])
const hasInfill=bundled.some(id=>id.endsWith('/src/clockreal/densityTrial/world.json'))
if(hasInfill!==(worldReal&&!densityTrial&&!kaiyuan&&!xinhua))throw Error('Wrong city infill index for this edition')
// Both v0.5 editions go through the terrain-aware adapter. The West Street
// pilot uses its flat fallback. Both games ship the same street activities.
if(bundled.some(id=>id.includes('/v0.4/')))throw Error('Retired v0.4 dependency in the v0.5 runtime')
for(const file of ['v0.5/src/crowd/shared.ts','v0.5/src/terrain/traffic.ts','v0.5/src/traffic/render.ts','v0.5/src/car/motion.ts',
 'v0.5/src/car/trial.ts','v0.5/src/performer.ts','v0.5/src/wardrobe.ts','v0.5/src/actions/wheel.ts',
 'v0.5/src/duel/nearby.ts','v0.5/src/duel/street.ts','v0.5/src/titles/index.ts']){
 if(!bundled.some(id=>id.endsWith('/'+file)))throw Error('Missing shared street dependency: '+file)
}
if(bundled.some(file=>file.includes('/tests/footage/')||/\.(mp4|webm|m4a|mp3|m3u8|mov)$/i.test(file)))throw Error('Review media must stay outside the game')
const includesPilot=bundled.some(id=>id.includes('/src/west100/'))
if(includesPilot!==sample)throw new Error('West Street pilot was not isolated from the regular release')
if(bundled.some(id=>id.endsWith('/src/clock100/index.ts'))!==clockPilot)throw Error('Clock Tower trial must remain a separate build')
const streetModules=bundled.filter(id=>id.includes('/src/clockreal/'))
if(!!streetModules.length!==useReal)throw Error('Incorrect street rendering module for this edition: '+streetModules.map(id=>id.split('/src/')[1]).join(', '))
if(!clockPilot&&!useReal&&bundled.some(id=>id.includes('/src/clock100/')))throw Error('Clock trial geometry in regular build')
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
// Keep the asset outside the main script and decode it only on approach.
const models=[],compact=[]
const detailFiles=Object.values(detailCatalog).flatMap(entry=>Object.values(entry))
const monuments=heritage.flatMap(({id})=>[id,id+'-mid',id+'-far'])
for(const name of new Set(['belfry',...detailFiles,...monuments])){
 if(!/^[a-z0-9-]+$/.test(name))throw Error('Invalid landmark name '+name)
 const model=await readFile(resolve(root,'public/landmarks/'+name+'.glb'))
 if(model.toString('ascii',0,4)!=='glTF'||model.readUInt32LE(8)!==model.length)throw Error('Invalid '+name+'.glb')
 const header='<script id="qz-'+name+'" type="application/octet-stream"'
 const base64=model.toString('base64')
 const block=header+'>'+base64+'</script>'
 const ref=header+' data-pack></script>'
 if((pack||alongside)&&name!=='belfry'){
  const path=resolve(packDir,'landmarks',name+'.js')
  const contents='document.currentScript.qzModel="'+base64+'";\n'
  const same=alongside&&await readFile(path,'utf8').then(data=>data===contents,error=>{
   if(error.code==='ENOENT')return false
   throw error
  })
  if(!same){
   const save=await offlineOutput(path)
   await save(contents)
  }
 }
 if(alongside)compact.push(name==='belfry'?block:ref)
 models.push(Buffer.from((pack&&name!=='belfry'?ref:block)+'\n','ascii'))
}
// Insert the model blocks as bytes at the very end. Keeping them out of
// the string substitutions lets a single-file map outgrow V8's string limit.
const landmarkMarker='<!--qz:landmark-models-->'
let html=template.replace('<script type="module"',()=>landmarkMarker+'<script type="module"')
if(clockPilot)html=html.replace(/<title>.*?<\/title>/,'<title>网上泉州 · 东西街 100 米光影试验</title>')
if(useReal){
 const directory=resolve(root,'src/clockreal/art')
 const assets=[]
 for(const file of (await readdir(directory)).sort()){
  if(!/^[\w-]+\.(bin|glb|jpg|hdr)$/.test(file))continue
  const b=await readFile(resolve(directory,file))
  assets.push('<script type="application/octet-stream" id="cr-'+file+'">'+b.toString('base64')+'</script>')
 }
 if(clockReal)html=html.replace(/<title>.*?<\/title>/,clock300?'<title>网上泉州 · 东西街 300 米写实版</title>':'<title>网上泉州 · 东西街 100 米写实版</title>')
 html=html.replace('<script type="module"',()=>assets.join('\n')+'\n<script type="module"')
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
 '<!-- Three.js\n',license,'-->\n',data.embed(script)
].join(''))
if(/<script type="module" src="\/src\/main\.ts"><\/script>/.test(html))throw new Error('The Vite entry was not inlined')
for(const id of ['openDelivery','openDessert','wardrobe','customize','actionDialog','duelHud','carMenu','playMenu']){
 if(!html.includes('id="'+id+'"'))throw Error('Missing offline activity: '+id)
}
if(!html.includes('<body data-start="'+(sample?'west':'ride')+'">'))throw Error('Wrong startup mode')
async function validate(){
 if(terrainIssue!==terrainStatus())throw Error('地图或地形在构建过程中改变，请重新打包')
 await checkBuildScene('offline')
 if(footage.fingerprint!==await footageDigest())throw Error('The footage dataset changed during packaging')
}
await validate()
const mark=html.indexOf(landmarkMarker)
if(mark<0)throw Error('Missing landmark insertion point')
const before=Buffer.from(html.slice(0,mark)),after=Buffer.from(html.slice(mark+landmarkMarker.length))
if(emitCompact){
 const small=Buffer.concat([before,Buffer.from(compact.join('\n')+'\n','ascii'),after])
 await emitCompact(small,validate)
}
const payload=Buffer.concat([before,...models,after])
models.length=0
html=''
await emit(payload,validate)
if(pack)for(const entry of ['网上泉州·秉正堂取餐.html','网上泉州·外卖配送.html']){
 const save=await offlineOutput(resolve(packDir,entry))
 await save(await read('../'+entry))
}
