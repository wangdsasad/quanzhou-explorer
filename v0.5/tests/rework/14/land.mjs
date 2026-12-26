import {withRework} from './shared.mjs'
import {readFile,writeFile} from 'node:fs/promises'
const read=async n=>JSON.parse(await readFile(new URL(n+'.json',import.meta.url),'utf8'))
const save=async(n,data)=>writeFile(new URL(n+'.json',import.meta.url),JSON.stringify(data,null,1)+'\n')
const choices=await read('docks')
const islands=await read('../../router/coastline')
await withRework(async({region,walk,router,origin,pass,load})=>{
 const {mix,distance}=await load('roadRouterGraph')
 const I=region.terrain.inspect
 const clear=(p,r=.74)=>pass(...p,r)&&!I.waterAt(...p)&&region.floor(...p)===0&&
  !I.featureIntersects(I.waterIndex,{x:p[0],z:p[1],w:1.5,d:1.5,a:0})
 function dry(a,b,r=.74){
  const n=Math.ceil(distance(a,b)/.08)
  for(let j=0;j<=n;j++)if(!clear(mix(a,b,j/(n||1)),r))return false
  return true
 }
 const original=(await read('../../../src/roadRouterLinks')).find(r=>r.id.endsWith('d0a1927b6e842540'))
 const [a,b,c,d]=original.points
 let fitted
 outer:for(let radius=.75;radius>=.67;radius-=.02)for(let r=0;r<10;r+=.15)for(let k=0;k<32;k++){
  const shift=p=>[p[0]+r*Math.cos(k*Math.PI/16),p[1]+r*Math.sin(k*Math.PI/16)]
  const p=shift(b),q=shift(c)
  if(clear(p,radius)&&dry(p,q,radius)&&dry(a,p,radius)&&dry(q,d,radius)){
   fitted={...original,points:[a,p,q,d]}
   console.log('Donghai',r,radius,fitted.points)
   break outer
  }
 }
 if(fitted)await save('donghai',[fitted])
 for(const route of choices){
  const sites=islands.filter(r=>r.coast===(route.id==='shijing'?578:1033))
  for(const side of ['main','island']){
   const accepted=[]
   for(const q of route[side]){
    if(!dry(q.start,q.land)||!pass(...q.land,1)||!I.waterAt(...q.boat)||region.floor(...q.boat)!==null)continue
    const targets=side==='main'?[origin]:sites.map(r=>r.entry)
    let ok=true
    for(const target of targets){
     const r=router.route(target,q.start)
     if(!r.ok||!walk(r.path).ok){ok=false;break}
    }
    if(!ok)continue
    accepted.push(q)
    if(accepted.length>=7)break
   }
   console.log(route.id,side,accepted.length,accepted[0])
   route[side]=accepted
  }
 }
 await save('accepted',choices)
})

