import {save,read,table,dir,opt} from './浏览器.mjs'
const wanted=await read('首批822088/同街待核轮廓.json'),qa=await read('离线/证据核对.json')
const refresh=opt('pre'),models=new Set(qa.buildings.map(t=>t.buildingId))
const rows=[],mistakes=[],extra=[]
const first=await read('首批822088/证据核对.json'),original=new Set(first.buildings.map(t=>t.buildingId))
const proposed=await read('预检/证据核对.json')
for(const g of [11,12,13,14,15]){
 let list=[],more={}
 try{list=await read('../../tests/footage/'+g+'/second.json');more=await read('../../tests/footage/'+g+'/supplement.json')}catch{}
 const targeted=wanted.filter(r=>r.group===g)
 const plus=new Set((more.buildings??[]).map(r=>r.buildingId))
 for(const r of (refresh?proposed:qa).buildings)if(!original.has(r.buildingId)&&targeted.some(x=>x.id===r.buildingId))plus.add(r.buildingId)
 for(const s of targeted){
   const items=list.filter(t=>t.id===s.id)
   if(items.length!==1){mistakes.push(s.id+' 数量 '+items.length);continue}
   const r=items[0],accepted=r.verdict==='可提取'
   if(!['可提取','缺证'].includes(r.verdict)||!r.reason||!r.source||r.street!==s.street||accepted!==plus.has(s.id))mistakes.push(s.id+' 并入与记录冲突')
   if(!refresh&&models.has(r.id)!==accepted)mistakes.push(s.id+' 数据与结论不符')
   rows.push({...s,verdict:r.verdict,reason:r.reason,source:r.source,confirmed:models.has(r.id)?'有':'无'})
 }
 for(const r of list)if(!targeted.some(s=>s.id===r.id))extra.push(r.id)
 console.log(g,'要求',targeted.length,'复核',list.length,'新增',plus.size,[...plus])
}
const accepted=rows.filter(r=>r.verdict==='可提取').length
const data={total:rows.length,accepted,unknown:rows.length-accepted,mistakes,extra,rows}
const name=refresh?'逐栋返工预检':'同街逐栋复核'
await save(name,data)
await table(name,[['组','地区','镇街','街段','路名','模型','源轮廓','X','Z','实拍范围','原街段时码编号','复核结论','定位与排除依据','时码或复核路径','本轮发布有参数'],...rows.map(t=>Object.values(t))])
console.log(data.total,data.accepted,data.unknown,'冲突或缺少',mistakes.length,mistakes.slice(0,2),extra)
if(!refresh&&(mistakes.length||extra.length||rows.length!==57))process.exitCode=1
