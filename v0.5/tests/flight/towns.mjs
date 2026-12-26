import {json} from './sceneSource.mjs'

// Keep empty towns in the report, so a missing extract cannot pass by omission.
const key=r=>r.district+'/'+r.town
export async function traceTowns(scene,buildings,newLinks,report){
  const {world,region,walls}=scene
  const ids=new Set(buildings.map(b=>b.id)),linked=new Set(newLinks.map(b=>b.id))
  const missing=new Set(report.missing.map(r=>r.id))
  const towns=new Map((await json('expansion/region5/towns.json')).map(r=>[key(r),{
    ...r,streets:0,requested:0,models:0,links:0,gaps:[],blocked:[],outside:[],skipped:[],sample:null
  }]))
  const [l,t,r,b]=region.bounds
  for(const c of world.corridors)if(c.id.startsWith('q5-')){
    const town=towns.get(key(c))
    if(!town)throw Error('Unmatched township '+key(c))
    town.streets++
    const [x,z]=c.entry
    const clear=region.floor(x,z)!==null&&!walls.obstructed(x,z,0,.65)
    if(!clear)town.blocked.push(c.id)
    if(missing.has(c.id))town.gaps.push(c.id)
    if([c.entry,...c.points].some(([x,z])=>x<l||x>r||z<t||z>b))town.outside.push(c.id)
    let nearest=Infinity
    for(const model of c.buildings){
      town.requested++
      if(!ids.has(model.id)){town.skipped.push(model.id);continue}
      town.models++
      if(!linked.has(model.id))continue
      town.links++
      const d=Math.hypot(x-model.x,z-model.z)
      if(clear&&!missing.has(c.id)&&d<nearest&&d<(town.sample?.distance??Infinity)){
        nearest=d
        town.sample={street:c.id,building:model.id,entry:c.entry,door:model.door,distance:d}
      }
    }
  }
  return [...towns.values()]
}

export async function visitTowns(page,towns){
  const results=[]
  for(const row of towns){
    if(!row.sample){results.push({town:key(row),ok:false,reason:'no verified example'});continue}
    const check=await page.evaluate(async ({street,building,entry,door,town,district})=>{
      const {cam,T}=flightCheck,m=quanzhouMap,q=quanzhou
      const button=name=>document.querySelector('#explorer [data-action="'+name+'"]')
      const next=()=>new Promise(requestAnimationFrame)
      const show=async id=>{
        if(!m.visible().open)document.querySelector(q.state.god?'#godFlight [data-gf="map"]':'#map').click()
        await next()
        if(!m.focus(id))return false
        await next()
        return true
      }
      if(!m.visible().open)document.querySelector(q.state.god?'#godFlight [data-gf="map"]':'#map').click()
      await next()
      const townRow=m.town(district,town)
      if(!townRow||!m.focusTown(district,town))return {ok:false,reason:'town directory'}
      await next()
      const inTown=m.visible().town===district+'/'+town&&townRow.streetIds.includes(street)
      const approachStreet=street
      if(townRow.entryId){
        street=townRow.entryId
        entry=q.getStreet(street).entry
      }
      const landing=q.streetLanding(street)
      const result={street,approachStreet,building,landing,inTown,entryClear:!!landing&&q.probeSurface(landing.x,landing.z).walkable}
      if(!await show(street))return {...result,ok:false,reason:'map street'}
      const displayed=m.street(street),visible=m.visible()
      result.highlight=visible.selected?.streetId===street&&displayed.displayedMeters>0&&
        displayed.currentMeters-displayed.displayedMeters<.01
      button('god').click()
      await next();await next()
      const framed=([x,z])=>{
        const p=new T.Vector3(x,7,z).project(cam)
        return q.state.god&&p.z>=-1&&p.z<=1&&Math.hypot(p.x,p.y)<.01
      }
      result.streetFlight=framed(entry)
      if(!await show(building))return {...result,ok:false,reason:'map building'}
      const map=m.visible(),item=m.building(building)
      result.footprint=!!item.rings.length&&map.buildings.includes(building)
      result.approach=map.links.includes(building)&&!!item.link&&q.inspectPath(item.link.path,.2).ok
      button('god').click()
      await next();await next();await next()
      result.doorFlight=framed(door)
      result.doorClear=q.probeSurface(...door).walkable
      // Cast inside the actual selected building after the target has streamed.
      const [x,z]=item.anchor
      result.roof=q.inspectGround(x,z).some(h=>h.roofCandidate&&h.footprintIds?.includes(building))
      if(!await show(building)||!button('walk'))return {...result,ok:false,reason:'missing walk action'}
      button('walk').click()
      for(let i=0;i<10;i++){
        await next()
        const radar=m.visible().radar
        if(radar.buildings.includes(building)&&radar.links.includes(building)){result.radar=true;break}
      }
      const state=q.state
      result.arrival=!state.god&&!state.air&&Math.hypot(state.x-door[0],state.z-door[1])<.15
      result.ok=['inTown','entryClear','highlight','streetFlight','footprint','approach','doorFlight','doorClear','roof','arrival','radar'].every(k=>result[k])
      return result
    },{...row.sample,town:row.town,district:row.district})
    results.push({town:key(row),...check})
  }
  return results
}
