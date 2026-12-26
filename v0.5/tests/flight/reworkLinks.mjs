import assert from 'node:assert/strict'
import {json} from './sceneSource.mjs'

const distance=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1])
const length=points=>points.reduce((sum,p,i)=>sum+(i?distance(p,points[i-1]):0),0)
// Keep exact slab/ramp endpoints from the physical model, including bends
// on a long approach. A separation is never a ground-level shortcut.
export function partition(route,layers){
  const {id,points}=route
  const stations=[0]
  for(let i=1;i<points.length;i++)stations.push(stations[i-1]+distance(points[i-1],points[i]))
  const total=stations.at(-1)
  const ground=[]
  const at=s=>{
    const i=stations.findIndex(t=>t>=s)
    if(i<0)return points.at(-1)
    if(!i)return points[0]
    const t=(s-stations[i-1])/(stations[i]-stations[i-1])
    return points[i].map((v,j)=>v*t+points[i-1][j]*(1-t))
  }
  let start=0,first=points[0]
  function cut(end,last){
    if(end-start>.000001)ground.push([first,...points.filter((p,i)=>stations[i]>start+1e-7&&stations[i]<end-1e-7),last])
  }
  for(const row of layers){
    const {deck,heights}=row
    assert.ok(row.start>=start-1e-5&&row.end<=total+.001&&row.end>row.start,'Overlapping or out-of-range layer '+id)
    assert.ok(deck.length===heights.length&&heights.every(Number.isFinite)&&deck.length>=2,id)
    assert.ok(Math.abs(length(deck)-(row.end-row.start))<.001,'Invalid layer length '+id)
    let s=row.start
    for(let i=0;i<deck.length;i++){
      if(i)s+=distance(deck[i-1],deck[i])
      assert.ok(distance(at(s),deck[i])<.001,'Different routing and physical deck '+id)
    }
    cut(row.start,deck[0])
    first=deck.at(-1);start=row.end
  }
  cut(total,points.at(-1))
  return ground
}

export function addRoute({route,rows,groups,connect,road}){
  const {id,source,width,points}=route
  if(!rows.length){
    assert.ok(!route.separated,'No physical layer for '+id)
    connect('router',id,points,width,source,true,true)
    return
  }
  const ground=partition(route,rows)
  const offset=groups.router.length
  for(const part of ground)connect('router',id,part,width,source,true,true)
  const fragments=groups.router.splice(offset)
  const result={id,roadId:source,examples:fragments.flatMap(r=>r.examples),layers:rows.length,
    raised:rows.reduce((n,r)=>n+length(r.deck),0),length:length(points),ground}
  for(const key of ['samples','blocked','uncovered','painted','parts','covered','excluded','authored'])
    result[key]=fragments.reduce((n,r)=>n+r[key],0)
  if(fragments.some(f=>f.rejected))result.rejected=true
  if(fragments.some(f=>f.gaps))result.gaps=fragments.flatMap(f=>f.gaps??[])
  for(const {deck,width,kind,heights,start,end,rise,ramp,structureId} of rows){
    road('layer',id,deck,width,true,{kind,heights,start,end,rise,ramp,structureId})
  }
  groups.router.push(result)
}

export async function checkCourtyard(buildings){
  const arcade=await json('expansion/world/arcade13.json')
  const doors=await json('tests/rework/doors13.json')
  const pieces=buildings.filter(b=>b.id===arcade.id)
  const same=(a,b)=>a.length===b.length&&a.every((p,i)=>distance(p,b[i])<.001)
  const previous=await json('expansion/world/entranceFootprints.json')
  assert.equal(pieces.length,3)
  assert.ok(arcade.parts.every(p=>pieces.some(b=>same(p,b.ring))),'different passage geometry')
  assert.ok(same(arcade.upper,previous.find(r=>'base-lot:'+r[0]===arcade.id)[3]),'altered upper level')
  assert.deepEqual(doors.map(d=>d.id).sort(),['base-lot:1542','base-lot:1543'])
  for(const {id,path,roadId} of doors){
    const wall=arcade.doorFaces.find(d=>d.id===id)
    const original=previous.find(row=>'base-lot:'+row[0]===id)[3]
    assert.ok(buildings.some(b=>b.id===id&&same(b.ring,original)),id+' moved')
    assert.ok(wall&&distance(path[0],wall.door)<.00001&&Math.abs(distance(wall.door,wall.anchor)-1.2)<.001,id)
    assert.equal(roadId,'base:571')
    assert.ok(path.some(p=>distance(p,arcade.gate)<.001),id+' entrance')
  }
  return doors
}
