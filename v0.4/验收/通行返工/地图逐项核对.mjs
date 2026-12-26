import {run,baseline as base} from './实机环境.mjs'
await run('图面核对',async({p,rep,check,table,json,snap})=>{
 const quick=process.argv.includes('--quick')
 await p.waitForFunction(()=>!!window.quanzhouMap)
 const s=await p.evaluate(({all,streets,ids,focus})=>{
  const m=window.quanzhouMap,q=window.quanzhou,g=q.sceneGeometry,s=m.summary()
  const lineLength=p=>p.reduce((a,pt,i)=>i?a+Math.hypot(pt[0]-p[i-1][0],pt[1]-p[i-1][1]):a,0)
  const same=(x,y)=>JSON.stringify(x)===JSON.stringify(y)
  const byId=(items,fn)=>{let index=new Map();for(let r of items){if(!index.has(r.id))index.set(r.id,[]);index.get(r.id).push(fn(r))}return index}
  const buildings=byId(g.buildings,b=>b.ring),roads=byId(g.roads,r=>r)
  const mapIds=m.reviewIDs(),menuMissing=ids.filter(id=>!mapIds.buildings.includes(id)),streetMissing=focus.filter(id=>!mapIds.streets.includes(id))
  const ringDrift=[],roadDrift=[]
  for(const [id,rings] of buildings)if(!same(rings,m.building(id).rings))ringDrift.push(id)
  for(const [id,parts] of roads)if(!same(parts,m.road(id)))roadDrift.push(id)
  const linkDrift=q.buildingLinks.filter(({id,path})=>!same(path,m.building(id).link?.path)).map(l=>l.id)
  const mismatched=[],off=[],gaps=[]
  for(const id of all){
   const r=m.street(id),c=q.getStreet(id)
   if(!same(r.points,c.points)||!same(r.originalPoints,streets[id].points)||!same(r.originalEntry,streets[id].entry))mismatched.push(id)
   const length=lineLength(c.points),drawn=r.displayed.reduce((n,pt)=>n+lineLength(pt),0)
   const delta=length-drawn
   if(delta>.05)gaps.push({id,length,drawn,delta,percent:100*drawn/length})
   const gap=Math.hypot(r.entry[0]-c.entry[0],r.entry[1]-c.entry[1])
   if(gap>.05)off.push({id,gap})
  }
  return {s,menuMissing,streetMissing,buildingIds:buildings.size,roadIds:roads.size,ringDrift,roadDrift,linkDrift,mismatched,off,gaps}
 },{all:base.all,streets:base.streets,ids:base.buildings.map(r=>r.id),focus:base.blocked})
 rep.data=s
 const focusGaps=s.gaps.filter(r=>base.blocked.includes(r.id))
 Object.assign(rep.info,{rings:s.buildingIds,roadIds:s.roadIds,links:s.s.linkCount,differentRings:s.ringDrift.length,differentRoads:s.roadDrift.length,pointMismatch:s.mismatched.length,doorDelta:s.off.length,strokeGaps:s.gaps.length,reviewGaps:focusGaps.length,gapMeters:Math.round(s.gaps.reduce((n,r)=>n+r.delta,0))})
 check(!s.menuMissing.length&&!s.streetMissing.length,'待查专栏丢失')
 check(!s.ringDrift.length&&!s.roadDrift.length&&!s.linkDrift.length,'场景几何与地图数据不符')
 check(!s.mismatched.length,'改线和地图不符')
 await table('三维路面与街段差异',[['街道编号','镇街','道路名','是否上轮受阻','现长','有道路背景的高亮长度','未覆盖米数','百分比'],...s.gaps.sort((a,b)=>b.delta-a.delta).map(r=>[r.id,base.streets[r.id].town,base.streets[r.id].name,base.blocked.includes(r.id)?'是':'否',r.length.toFixed(2),r.drawn.toFixed(2),r.delta.toFixed(2),r.percent.toFixed(3)])])
 const all=base.buildings.map(r=>r.id),ids=quick?[...all.slice(0,5),...all.slice(-5),...base.blocked.slice(0,3)]:[...all,...base.blocked]
 const rows=[]
 for(let i=0;i<ids.length;i+=22){
  const batch=await p.evaluate(async ids=>{
   const m=window.quanzhouMap,q=window.quanzhou
   const results=[]
   for(const id of ids){
    const street=q.streetIds.includes(id)
    const ok=m.focus(id)
    const v=m.visible(),selected=v.selected
    const b=street?null:m.building(id),coord=street?m.street(id).entry:b.anchor
    const px=coord&&m.toScreen(...coord),hits=px?m.atScreen(...px):[]
    const onMap=px&&px[0]>0&&px[1]>0&&px[0]<innerWidth&&px[1]<innerHeight
    const isSelected=selected?.id===(street?'street:':'building:')+id||selected?.id===id
    const isDrawn=street?v.roads.length>0:v.buildings.includes(id)
    const hasLine=street||!b.link||v.links.includes(id)
    const hit=hits.some(h=>h.id===selected?.id)
    const dx=coord&&selected?Math.hypot(selected.x-coord[0],selected.z-coord[1]):1e5
    results.push({id,ok:!!ok&&isSelected&&isDrawn&&!!onMap&&dx<.25&&hasLine,found:ok,onMap:!!onMap,hit,isSelected,isDrawn,hasLine,dx,screen:px})
   }
   return results
  },ids.slice(i,i+22))
  rows.push(...batch)
  if(!i)await snap('普通建筑选中')
 }
 rep.rows=rows
 const bad=rows.filter(r=>!r.ok)
 rep.info.focused=rows.length;rep.info.inconsistent=bad.length;rep.info.hitMiss=rows.filter(r=>!r.hit).length
 check(!bad.length,'逐项选择未通过 '+bad.length+' '+bad.slice(0,3).map(r=>r.id))
 await table('地图逐项选择',[['编号','聚焦成功','可见','选中匹配','地图已绘制','接路线显示','标注误差米','中心点命中','合格'],...rows.map(r=>[r.id,r.found,r.onMap,r.isSelected,r.isDrawn,r.hasLine,r.dx,r.hit,r.ok])])
},5188)
