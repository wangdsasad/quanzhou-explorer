// Replay the fixed phase-seven list even when a corridor leaves the new survey's bad array.
// The old "at" is the end of the largest vertical step, not necessarily the steepest grade.
import assert from 'node:assert/strict'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {join,resolve,sep} from 'node:path'
import {fileURLToPath} from 'node:url'

const refs=fileURLToPath(new URL('../验收/山地地形/七期/',import.meta.url))
const labels={footway:'步道',path:'小径',steps:'台阶'}
const spurs=new Map([['q5-c-8bff6cf8ce6ae2fd',1065150635],['q5-c-a22778b3cb335a1d',1557723771]])

function measure(baseline){
 const q=window.quanzhou,t=q.terrain,layers=q.layers
 if(!t.enabled||!Array.isArray(t.flights)||layers.length!==39)throw Error('Expected terrainTest and all 39 passages')
 function distanceToDeck([x,z]){
  let distance=Infinity,id
  for(const layer of layers){
   for(let i=1;i<layer.deck.length;i++){
    const [a,b]=layer.deck[i-1],[u,v]=layer.deck[i],dx=u-a,dz=v-b
    const s=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
    const d=Math.hypot(x-a-dx*s,z-b-dz*s)-layer.width/2
    if(d<distance){distance=d;id=layer.id}
   }
  }
  return {id,distance}
 }
 return baseline.map(old=>{
  const c=q.getStreet(old.id)
  if(!c||!c.points?.length)throw Error('Missing corridor '+old.id)
  const {id,points,highway,roadId,bridge,tunnel,layer}=c
  const wayIds=[...new Set([c.wayId,...(c.sourceWayIds??[])].filter(Number.isFinite))]
  const deckIds=layers.filter(d=>d.streetIds?.includes(id)).map(d=>d.id)
  let at=null,pitchAt=null,peak=-1,pitch=-1,over=0,longest=0,run=0,dl=0,n=0
  let low=Infinity,high=-Infinity,treads=0,deckSamples=0
  const original=[]
  // floorAt includes local surface features. inspectPath also tracks the previous
  // level, so always run it independently in each direction.
  function walk(path,forward){
   let [a,b]=path[0],prior=q.floorAt(a,b),base=t.at(a,b),floorPeak=-1,floorAt=null
   if(!Number.isFinite(prior)||!Number.isFinite(base))throw Error('Invalid first point '+id)
   if(forward){
    low=high=base
    if(q.layerFloorAt(a,b)!=null)deckSamples++
   }
   for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1],[u,v]=path[i],len=Math.hypot(u-x,v-z),count=Math.ceil(len/.2)
    if(!count)continue
    for(let j=1;j<=count;j++){
     const X=x+(u-x)*j/count,Z=z+(v-z)*j/count,floor=q.floorAt(X,Z)
     if(!Number.isFinite(floor))throw Error('No floor at '+[id,X,Z])
     const rise=Math.abs(floor-prior)
     if(rise>floorPeak){floorPeak=rise;floorAt=[X,Z]}
     if(forward){
      const y=t.at(X,Z),delta=Math.abs(y-base),grade=delta*count/len
      if(!Number.isFinite(y))throw Error('Invalid terrain at '+[id,X,Z])
      if(delta>peak){peak=delta;at=[X,Z]}
      if(len>.1&&grade>pitch){pitch=grade;pitchAt=[X,Z]}
      if(len>.1&&grade>.35){over+=len/count;run+=len/count;longest=Math.max(longest,run)}
      else run=0
      if(Math.hypot(X-old.at[0],Z-old.at[1])<1e-6){
       original.push({from:[a,b],to:[X,Z],station:dl+len*j/count,spacing:len/count,
        fromY:base,toY:y,step:delta,grade,floorStep:rise,floor,deck:q.layerFloorAt(X,Z)??null})
      }
      if(q.layerFloorAt(X,Z)!=null)deckSamples++
      // Only count a model tread where its actual level is the walking surface.
      if(floor>y&&t.flights.some(f=>{
       const dx=X-f.x,dz=Z-f.z,k=Math.floor((dx*f.dx+dz*f.dz)/f.pitch)
       return Math.abs(dx*f.dz-dz*f.dx)<=1.48&&f.levels[k]===floor
      }))treads++
      low=Math.min(low,y);high=Math.max(high,y);n++;base=y
     }
     prior=floor;a=X;b=Z
    }
    if(forward)dl+=len
   }
   return {...q.inspectPath(path,.2),floorPeak,floorAt}
  }
  const up=walk(points,true),down=walk(points.slice().reverse(),false)
  return {id,type:highway,roadId,wayIds,bridge:bridge??null,tunnel:tunnel??null,layer:layer??null,
   deckIds,deckSamples,nearestDeck:distanceToDeck(old.at),treads,up,down,original,
   at,peak,pitch,pitchAt,n,dl,low,high,over,longest,rise:t.at(...points.at(-1))-t.at(...points[0])}
 })
}

function csv(rows){
 const lines=[['七期bad序号','街段编号','镇街','道路编号','OSM源路','highway','分类','桥标记','隧道标记','图层',
  '原X','原Z','原峰值纵坡%','现峰值纵坡%','现坡峰X','现坡峰Z','原最大相邻差m','现原位相邻差m',
  '现最大相邻差m','现差峰X','现差峰Z','原位里程m','原位当前纵坡%','原位当前脚下相邻差m',
  '总长m','间隔数','现超35%长度m','最长连续超35%长度m','原全段起伏m','现全段起伏m',
  '现全段净升m','原位最近跨层编号','到跨层轴线减半宽m','跨层关联数','跨层命中点','示意踏面命中点',
  '正向','逆向','正向脚下最大相邻差m','逆向脚下最大相邻差m','复核结论']]
 for(const {number,before:b,after:a,kind,decision} of rows){
  const p=a.original[0]
  lines.push([number,a.id,b.town,a.roadId,a.wayIds.join('/'),a.type,kind,a.bridge,a.tunnel,a.layer,
   ...b.at,100*b.pitch,100*a.pitch,...a.pitchAt,b.peak,p?.step,a.peak,...a.at,p?.station,
   p&&100*p.grade,p?.floorStep,a.dl,a.n,a.over,a.longest,b.high-b.low,a.high-a.low,a.rise,a.nearestDeck.id,
   a.nearestDeck.distance,a.deckIds.length,a.deckSamples,a.treads,a.up.ok,a.down.ok,
   a.up.floorPeak,a.down.floorPeak,decision])
 }
 return '\ufeff'+lines.map(line=>line.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n'
}

export async function reviewRoads(page,out){
 assert.ok(out,'--review requires --out=<directory>')
 assert.ok(!(resolve(out)+sep).startsWith(refs),'Do not write to the historical survey directory')
 const archive=async name=>JSON.parse(await readFile(join(refs,'交付',name+'-survey.json'),'utf8'))
 const {bad}=await archive('web')
 assert.deepEqual(bad,(await archive('offline')).bad)
 assert.equal(bad.length,64)
 assert.equal(new Set(bad.map(v=>v.id)).size,64)
 assert.ok(bad.every(v=>v.pitch>.35&&v.peak<=.54&&labels[v.type]))
 const current=await page.evaluate(measure,bad)
 assert.equal(current.length,bad.length)
 const rows=current.map((a,i)=>{
  const b=bad[i],issues=[]
  const kind=a.deckSamples||a.deckIds.length||a.bridge||a.tunnel||Number(a.layer)?'跨层':labels[a.type]??'普通道路'
  if(a.id!==b.id||a.type!==b.type||a.n!==b.n||Math.abs(a.dl-b.dl)>1e-6||!a.wayIds.length)issues.push('轴线或图源不符')
  if(a.original.length!==1)issues.push('原坐标未唯一匹配')
  if(kind!==labels[b.type]||!(a.nearestDeck.distance>0))issues.push('复核道路层级')
  if(!a.up.ok||!a.down.ok||a.up.samples!==a.n+1||a.down.samples!==a.n+1)issues.push('双向通行不完整')
  if(![a.peak,a.up.floorPeak,a.down.floorPeak].every(v=>Number.isFinite(v)&&v>=0&&v<=.54))issues.push('相邻高差异常')
  if(!Number.isFinite(a.pitch)||a.pitch<0||a.pitch>b.pitch+1e-9)issues.push('复核纵坡恶化')
  if(spurs.has(a.id)){
   if(!a.wayIds.includes(spurs.get(a.id))||!(a.rise>0)||a.pitch>.35)issues.push('山脊方向或坡度回退')
  }else if(Math.abs(a.pitch-b.pitch)>1e-9||Math.abs(a.peak-b.peak)>1e-9||Math.abs(a.original[0]?.step-b.peak)>1e-9){
   issues.push('其他道路纵坡或高差变化')
  }
  const decision=issues.length?issues.join('、'):a.pitch>.35?
   kind+'仍触发纵坡提示，双向通行及相邻高差通过':'低于或等于纵坡提示线，双向通行及相邻高差通过'
  return {number:i+1,before:b,after:a,kind,decision,issues}
 })
 const summary={total:rows.length,types:Object.fromEntries(Object.keys(labels).map(k=>[k,current.filter(a=>a.type===k).length])),
  intervals:current.reduce((n,a)=>n+a.n,0),steep:current.filter(a=>a.pitch>.35).length,
  crossed:current.filter(a=>a.deckSamples||a.deckIds.length).length,withModelTreads:current.filter(a=>a.treads).length,
  terrainPeak:Math.max(...current.map(a=>a.peak)),floorPeak:Math.max(...current.flatMap(a=>[a.up.floorPeak,a.down.floorPeak])),
  failed:rows.filter(r=>r.issues.length).map(r=>r.after.id)}
 const name=page.url().startsWith('file:')?'offline':'web'
 const stem=join(out,name+'-64段纵坡复核')
 await mkdir(out,{recursive:true})
 await writeFile(stem+'.json',JSON.stringify({name,summary,rows},null,2)+'\n')
 await writeFile(stem+'.csv',csv(rows))
 console.log('Reviewed phase-seven grades',summary)
 assert.deepEqual(summary.failed,[])
 return summary
}
