import {dir,read,save,digest,file} from './浏览器.mjs'
import {readFile,writeFile} from 'node:fs/promises'
const load=name=>read('离线/'+name+'.json')
const [S,B,L,F,ev,ac,m,old,ray]=await Promise.all(['三地街段','三地楼体','街线','全量轮廓','证据核对','实拍实机','覆盖核算','../首测/原有实拍','实装街线'].map(load))
const real=new Set(old.filter(t=>t.kind==='frame').map(t=>t.id)), ids=new Map(ev.streets.map(t=>[t.streetId,t]))
const actual=new Map(ac.rows.map(t=>[t.id,t])),verified=new Map(ev.buildings.map(t=>[t.buildingId,t]))
let reviews=[]
try{reviews=(await load('同街逐栋复核')).rows}catch{}
const second=new Map(reviews.filter(t=>t.verdict==='缺证').map(t=>[t.id,t.reason]))
const streets=new Map(S.map(t=>{const r=ids.get(t.id);return [t.id,{i:t.id,d:t.district,t:t.town,n:t.name,p:L[t.id],a:t.entry,k:r?r.attachmentOnly?2:1:t.legacy.some(x=>real.has(x))?3:0,u:r?actual.get(t.id).title:'',c:r?.note??'',v:r?.anchors??[],b:[]}]}))
for(const b of B){
 const target=streets.get(b.street)
 target.b.push({i:b.id,r:[b.ring],z:b.basis==='footprint'?1:0,o:b.legacy.some(i=>real.has(i)),note:second.get(b.id)})
}
for(const [id,x] of verified){
 const s=streets.get(x.streetId),a=actual.get(id)
 let b=s.b.find(t=>t.i===id)
 if(!b){b={i:id,r:F.ids[id]||[],z:2};s.b.push(b)}
 Object.assign(b,{n:a.title,x:a.x,y:a.z,w:Object.keys(x.params).length,note:x.note})
}
const list=[...streets.values()]
const stats={street:list.length,points:list.flatMap(t=>t.p).length,models:list.flatMap(t=>t.b).filter(t=>t.z<2).length,marked:list.filter(t=>t.k).length,withModel:list.filter(t=>t.b.some(q=>q.n)).length,units:list.flatMap(t=>t.b).filter(t=>t.n).length}
const sha=await digest(file)
if(sha!==ac.sha||sha!==ray.sha||!ray.passed||!ac.passed||stats.marked!==m.totals.union||stats.units!==m.totals.targets||stats.street!==m.totals.all||stats.models!==m.totals.n||stats.withModel!==m.totals.withItem)throw Error('地图前置核验未通过')
const content=await readFile(new URL('./核查地图模板.html',import.meta.url),'utf8')
await writeFile(new URL('三地实拍核查地图.html',dir),content.replace('/*SOURCES*/',()=>JSON.stringify(list).replaceAll('<','\\u003c')))
await save('核查地图清点',{sha,stats})
console.log(sha,stats)
