import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

// Keep local file:// viewing independent of fetch and of a web server.
export async function comparison(out='验收/道路生成/改造后'){
 const read=async dir=>JSON.parse(await readFile(resolve(dir,'report.json'),'utf8'))
 const [before,after]=await Promise.all(['验收/道路生成/改造前',out].map(read))
 const values={}
 assert.equal(before.shots.length,8)
 for(const old of before.shots){
  const shot=after.shots.find(s=>s.name===old.name)
  assert.ok(shot,old.name)
  for(const key of ['cam','camDirection'])assert.ok(shot[key].every((n,i)=>Math.abs(n-old[key][i])<.0001),old.name+' '+key)
  assert.ok(Math.abs(shot.hour-old.hour)<.01,old.name+' hour')
  const {posts,guardMetres,centreMetres,pairedMetres,sideMetres}=shot.stream.roads
  values[old.name]=[posts,Math.round(guardMetres),Math.round(centreMetres+pairedMetres+sideMetres)]
  assert.ok(values[old.name].every(v=>Number.isInteger(v)&&v>=0))
 }
 assert.deepEqual(before.errors,[])
 assert.deepEqual(after.errors,[])
 await writeFile(resolve(out,'近景统计.js'),'window.roadCounts='+JSON.stringify(values,null,1)+'\n')
 console.log('Camera positions, directions and hours matched:',Object.keys(values).length)
}
if(import.meta.url===pathToFileURL(resolve(process.argv[1])).href)await comparison()
