import {readFile} from 'node:fs/promises'
import {withScene} from './scene.mjs'
const json=async path=>JSON.parse(await readFile(new URL(path,import.meta.url),'utf8'))
await withScene(async({src,pass,region,load})=>{
 const gaps=await json('gaps-existing.json'),geo=await json('../../expansion/geo/streets.json')
 const attr=new Map((await json('../../expansion/geo/street_attributes.json')).map(a=>[a.roadId,a]))
 const have=new Set(src.corridors.map(c=>c.roadId))
 const {distance,mix,project}=await load('roadRouterGraph')
 for(const g of gaps){
  const {a,b,d}=g.candidates[0]
  let bad=0,wet=0
  for(let j=0;j<=d*5;j++){
   const p=mix(a,b,j/(d*5))
   if(!pass(...p,.65))bad++
   if(region.terrain.inspect.waterAt(...p))wet++
  }
  const more=[]
  for(const c of geo){
   if(have.has(c.roadId))continue
   let near=1e6
   for(let j=1;j<c.points.length;j++){
    const u=c.points[j-1],v=c.points[j]
    for(const p of [a,b,mix(a,b,.5)])near=Math.min(near,distance(mix(u,v,project(p,u,v)),p))
   }
   if(near<Math.max(12,d*.35)){
    const m=attr.get(c.roadId)
    more.push([Math.round(near),c.roadId.slice(-6),m.highway,m.walkRole.startsWith('grade')?'grade':'',m.access,c.name].filter(a=>a!==undefined&&a!=='').join('/'))
   }
  }
  console.log(g.ids[0].slice(-6),d.toFixed(1),'bad',bad,'wet',wet,more.slice(0,15).join(' '))
 }
})
