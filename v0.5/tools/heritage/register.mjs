// Resolve coordinates from the same survey used for the base arcade. Only
// publish a slot after all three independent model files exist.
import {readFile,writeFile,rename,stat} from 'node:fs/promises'
const id=process.argv[2],label=process.argv[3]
if(!/^[a-z0-9-]+$/.test(id)||!label)throw Error('Specify id and name')
const path='src/heritage.json',data=JSON.parse(await readFile(path,'utf8'))
for(const suffix of ['','-mid','-far'])await stat('public/landmarks/'+id+suffix+'.glb')
let entry={id,label}
if(id.startsWith('front-')){
 const survey=JSON.parse(await readFile('public/west.json','utf8'))
 const row=survey.houses.find(h=>survey.fronts[h[5]-100]?.code===id.slice(6).toUpperCase())
 if(!row)throw Error('Unknown address '+id)
 const [x,z,,,angle,k]=row
 entry={...entry,x,z,height:survey.fronts[k-100].h,angle}
}else{
 const [x,z,height,angle]=process.argv.slice(4).map(Number)
 if(![x,z,height,angle].every(Number.isFinite))throw Error('x z height angle required')
 entry={...entry,x,z,height,angle}
 const linked=process.argv[8]
 if(linked==='@fort'){
  const data=JSON.parse(await readFile('../../workspace/泉州地标/export/'+id+'-placement.json','utf8'))
  entry.masonry=data.segments
  entry.lintels=data.lintels
  if(data.walks?.length)entry.walks=data.walks
  if(data.datum?.length===2)entry.datum=data.datum
 }else if(linked?.startsWith('@')){
  const [width,depth,gap=0]=linked.slice(1).split('x').map(Number)
  if(!(width>0&&depth>0))throw Error('Expected a footprint in metres')
  entry.footprint={width,depth,gap}
 }else if(linked?.includes('|'))entry.buildings=linked.split('|')
 else if(linked)entry.building=linked
}
const index=data.findIndex(s=>s.id===id)
if(index<0)data.push(entry)
else data[index]=entry
await writeFile(path+'.tmp','[\n '+data.map(s=>JSON.stringify(s)).join(',\n ')+'\n]\n')
await rename(path+'.tmp',path)
console.log('Mapped',entry.label,entry.x,entry.z)
