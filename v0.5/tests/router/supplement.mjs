import {withScene} from './scene.mjs'
import {readFile,writeFile} from 'node:fs/promises'
const read=async n=>JSON.parse(await readFile(new URL(n+'.json',import.meta.url),'utf8'))
const save=(n,data)=>writeFile(new URL(n+'.json',import.meta.url),JSON.stringify(data,null,1)+'\n')
const exceptions=await read('isolation'),groups=await read('notLinked')
const proposed=await read('chendai')
for(const g of [387,554,693]){
 const {targets,towns}=groups.find(r=>r.g===g)
 const {wet,restricted,points,d}=exceptions.find(r=>r.g===g)
 if(wet||restricted||d>135)continue
 const note=g===693?'沿南惠高速已标注双高架下方地面连接成功大道与住宅街，不切换楼层。':
  g===554?'接 OSM 980742805 与 980742811 住宅街。':'接两段既有街巷。'
 proposed.push({id:'network:q5-path-'+targets[0].replace(/^q5-c-/,''),width:1.2,points,
   source:towns.join('、')+' · '+note+'游戏接路步道为推估，现实通行待核。',streetIds:targets})
}
await withScene(async({region,pass,load})=>{
 const out=[],{mix,distance}=await load('roadRouterGraph')
 outer:for(const r of proposed){
  for(let i=1;i<r.points.length;i++){
   const a=r.points[i-1],b=r.points[i],n=Math.max(1,Math.ceil(distance(a,b)/.2))
   for(let k=0;k<=n;k++){
    const p=mix(a,b,k/n)
    if(region.terrain.inspect.waterAt(...p)||!pass(...p,.65)||region.floor(...p)!==0){
     console.log('rejected',r.id,p);continue outer
    }
   }
  }
  console.log('acceptable',r.source,r.streetIds.length)
  out.push(r)
 }
 await save('supplement',out)
 await save('combined',[...await read('staged'),...out])
})
