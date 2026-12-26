import {read,home,label,opt,digest,file} from './浏览器.mjs'
import {readFile,writeFile} from 'node:fs/promises'
import {norm} from '../清单.mjs'
const dev=opt('dev'),folder=label+'/'
const json=f=>read(folder+f+'.json')
const [towns,cat,rows,source,old,nav]=await Promise.all([json('百镇'),json('地图入口'),json('街段'),read('../../expansion/region5/corridors.json'),read('../旧版/原版清单.json'),json('百镇入口导航'+(dev?'速测':''))])
const route=new Map(nav.rows.map(r=>[r.id,r])),byId=new Map([...source,...old.streets].map(r=>[r.id,r]))
const sha=dev?'联调':await digest(file)
const network=dev?null:await json('主路核对')
if(!dev&&(network.sha!==sha||network.summary.unproven||network.rows.length!==rows.length))throw Error('需核验主路后再生成')
const fixed=Object.fromEntries((await json('原点导航')).rows.filter(r=>r.fixed&&r.ok).map(r=>[r.id,{meters:Math.round(r.meters),boat:Math.round(r.boat)}]))
if(Object.keys(fixed).length!==260)throw Error('缺少原点核验记录')
const rank=new Map(network?.rows||[])
const coastal=new Set(network?.coastal??[])
if(!dev){
 for(const name of ['百镇入口导航','地图实走','逐栋接路','百镇对账','逐街通行']){
   const r=await json(name)
   if(r.sha!==sha||!r.passed)throw Error('未完成正式核验 '+name)
 }
}
const packed=towns.map(t=>{
 const ui=cat.find(c=>norm(c.town)===t.town),path=route.get(ui.entryId)
 const lines=rows.filter(r=>norm(r.town)===t.town).map(r=>{
  const c=byId.get(r.id)
  const points=c.points.flatMap(p=>p.map(x=>Math.round(x*10)))
  return [r.id,r.name,Math.round(r.length),r.retained,r.linked,points,!!c.island||coastal.has(r.id),rank.get(r.id)??0,!!fixed[r.id]]
 })
 lines.sort((a,b)=>a[0]===ui.entryId?-1:b[0]===ui.entryId?1:Number(a[6])-Number(b[6])||b[3]-a[3]||b[2]-a[2])
 if(!lines.length||(!dev&&(!path?.ok||lines[0][0]!==path.id||t.streets!==ui.streets)))throw Error('目录与可走入口不符 '+t.town)
 return {...t,x:ui.x,z:ui.z,estimated:ui.estimated,meters:path?.ok?Math.round(path.meters):null,lines}
})
const data={sha,fixed,rows:packed,network:network?.summary,why:network?.why||{}}
const template=await readFile(new URL('复核模板.htm',home),'utf8')
const html=template.replace('/*数据*/null',()=>JSON.stringify(data).replaceAll('<','\\u003c'))
await writeFile(new URL(dev?'预检导览.html':'../百镇验收地图.html',home),html)
console.log(packed.length,rows.length,Buffer.byteLength(html))
