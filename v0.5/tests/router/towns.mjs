import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const data=async name=>JSON.parse((await readFile(new URL('../../expansion/region5/'+name+'.json',import.meta.url),'utf8')).replace(/^\uFEFF/,''))
const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const key=r=>r.district+'/'+r.town
// Choose BEFORE routing: a central street then geographically separated
// entrances on different source ways. Retain failures under their original IDs.
export async function townSample(src,survey=false,limit=3){
 const towns=await data('towns')
 assert.equal(towns.length,72)
 const candidates=new Map(towns.map(t=>[key(t),[]]))
 const rows=survey?await data('ways'):src.corridors.filter(r=>r.id.startsWith('q5-'))
 for(const row of rows){
  if(!candidates.has(key(row)))continue
  if(survey&&(!row.walkable||row.baseIndex<0||row.points.length<2))continue
  const metres=row.points.slice(1).reduce((n,p,i)=>n+length(row.points[i],p),0)
  if(!(metres>0))continue
  let entry=row.entry
  if(survey){
   let left=metres/2
   for(let i=1;i<row.points.length;i++){
    const a=row.points[i-1],b=row.points[i],d=length(a,b)
    if(left<=d&&d>0){entry=a.map((v,k)=>v+(b[k]-v)*left/d);break}
    left-=d
   }
  }
  assert(entry,row.id+' missing entry')
  candidates.get(key(row)).push({id:row.id??row.roadId,roadId:row.roadId,wayId:row.wayId??row.originRoadId??row.roadId,
    name:row.name,town:row.town,district:row.district,metres,door:entry,buildingCount:row.buildings?.length})
 }
 const sample=[]
 for(const t of towns){
  const group=candidates.get(key(t)),n=group.length
  if(!n){console.log('NO STREETS',key(t));sample.push({...t,id:'missing:'+key(t),count:0});continue}
  const centre=[0,1].map(i=>group.reduce((s,r)=>s+r.door[i],0)/n)
  const chosen=[],ways=new Set()
  const score=r=>chosen.length?Math.min(...chosen.map(c=>length(c.door,r.door))):-length(centre,r.door)
  for(let i=0;i<limit;i++){
   let pool=group.filter(r=>!chosen.includes(r)&&chosen.every(q=>length(q.door,r.door)>5))
   if(pool.some(r=>!ways.has(r.wayId)))pool=pool.filter(r=>!ways.has(r.wayId))
   if(pool.some(r=>r.metres>=60&&r.buildingCount!==0))pool=pool.filter(r=>r.metres>=60&&r.buildingCount!==0)
   if(!pool.length)break
   const next=pool.sort((a,b)=>score(b)-score(a)||a.id.localeCompare(b.id))[0]
   ways.add(next.wayId)
   chosen.push(next)
   sample.push({...next,count:n,stage:t.stage,pick:i+1})
  }
 }
 return sample
}
