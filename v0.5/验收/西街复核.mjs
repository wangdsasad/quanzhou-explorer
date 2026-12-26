import {browser,read,old} from './浏览器.mjs'
const before=await read('旧版/原版清单.json')
await browser('西街复核',5262,async({p,rep,check})=>{
 const raw=await p.evaluate(()=>{
  const q=quanzhou,m=quanzhouMap
  const ids=['01','02'].map(s=>'lc-inferred-osm-road-lc-2c0352f6f0647b4d-'+s)
  const rows=[]
  for(const id of q.streetIds){
   if(!id.includes('2c0352f6f0647b4d'))continue
   const c=q.getStreet(id),stats=q.getStreetRenderStatus(id)
   for(const b of c.buildings.filter(b=>ids.includes(b.id))){
    const skip=stats.skippedItems.find(s=>s.id===b.id)
    rows.push({id:b.id,c:id,skip,parts:m.building(b.id)?.rings?.length??0,streetRendered:stats.rendered})
   }
  }
  return rows
 })
 rep.rows=raw;rep.info={count:raw.length}
 check(raw.length===2&&raw.every(r=>r.skip&&r.parts===(old?1:0)),'未确认骑楼占位或图层异常')
 if(old)rep.comparison={baseline:before.sha,laterRebuild:rep.sha!==before.sha}
})
