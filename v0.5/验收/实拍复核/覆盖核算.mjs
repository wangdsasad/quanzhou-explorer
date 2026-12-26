import {read,save,table,home,label,dir,opt,digest} from './浏览器.mjs'
import {writeFile} from 'node:fs/promises'
const proof=await read(label+'/证据核对.json')
const base=await read('首测/三地街段.json'),stock=await read('首测/三地楼体.json'),old=await read('首测/原有实拍.json')
const s=new Map(base.map(t=>[t.id,t])),b=new Map(stock.map(t=>[t.id,t]))
const oldf=new Set(old.filter(r=>r.kind==='frame').map(t=>t.id))
const current=new Set(proof.streets.map(t=>t.streetId)),prior=new Set(base.filter(t=>t.legacy.some(r=>oldf.has(r))).map(v=>v.id))
const legacy=new Set(stock.filter(t=>t.legacy.some(m=>oldf.has(m))).map(t=>t.id))
const known=new Set([...current,...prior])
const model=new Map(proof.buildings.map(t=>[t.buildingId,t]))
const isOn=street=>current.has(street)||prior.has(street)
const groups=[...new Set(base.map(s=>s.district))].sort()
const selected=(rows,k)=>rows.filter(t=>k.has(t.id)).length
const seen=(dist,town)=>{
 const within=t=>(!dist||t.district===dist)&&(!town||t.town===town)
 const raw=base.filter(within),models=stock.filter(within),extra=proof.buildings.filter(k=>within(s.get(k.streetId))&&!b.has(k.buildingId))
 const matched=proof.buildings.filter(k=>within(s.get(k.streetId))),landmark=t=>/^(old:|site:|(?:js|jn|lc|fz)-[a-z]+(?:-[a-z]+)*$)/.test(t.buildingId)
 const physical=models.filter(t=>t.basis==='footprint'),guesses=models.filter(t=>t.basis!=='footprint')
 const covered=selected(raw,known),matchedSt=new Set(matched.map(t=>t.streetId)),legacyAndNew=new Set([...legacy,...model.keys()])
 return {district:dist??'合计',town:town??'全部',towns:new Set(raw.map(x=>x.town)).size,townsWithSource:new Set(raw.filter(x=>known.has(x.id)).map(x=>x.town)).size,
  all:raw.length,previous: selected(raw,prior),batch:selected(raw,current),added:raw.filter(x=>current.has(x.id)&&!prior.has(x.id)).length,union:covered,missing:raw.length-covered,withItem:matchedSt.size,
  n:models.length,footprint:physical.length,estimated:guesses.length,fromOutline:selected(physical,model),fromEst:selected(guesses,model),existing:selected(models,model),oldModel:selected(models,legacy),
  modelUnion:selected(models,legacyAndNew),modelMissing:models.length-selected(models,legacyAndNew),
  other:extra.filter(t=>!t.buildingId.startsWith('front:')&&!landmark(t)).length,facades:extra.filter(t=>t.buildingId.startsWith('front:')).length,special:extra.filter(landmark).length,
  targets:matched.length,fields:matched.reduce((n,t)=>n+Object.keys(t.params).length,0),
  road:proof.streets.filter(t=>within(s.get(t.streetId))&&!t.attachmentOnly).length,attachment:proof.streets.filter(t=>within(s.get(t.streetId))&&t.attachmentOnly).length}
}
const totals=seen(),regions=groups.map(t=>seen(t)),towns=groups.flatMap(d=>[...new Set(base.filter(r=>r.district===d).map(t=>t.town))].sort().map(t=>seen(d,t)))
const errors=[]
for(const [file,hash] of Object.entries(proof.hashes)){
 const actual=await digest(new URL('../../expansion/footage/'+file,home))
 if(hash!==actual)errors.push('核算期间更新了 '+file)
}
if(totals.all!==7476||totals.n!==8972||totals.towns!==36||totals.union!==proof.metrics.combinedStreetIDs||totals.targets!==totals.other+totals.facades+totals.special+totals.existing)errors.push('汇总不符')
const header=['地区','镇街','镇街数','含实拍关联的镇街','总街段','旧帧关联段','本批有实拍段','新增关联段','合计有实拍段','无实拍段','本批有楼体参数的段','沿街模型数','底图轮廓数','推估位置数','本批沿街轮廓有记录','本批推估位置有记录','沿街模型本批','沿街模型原有关联','沿街模型两批关联','沿街模型尚无证据','独立底图部位','旧街立面及岗亭','其他专模','本批楼体和局部记录','本批参数']
header.push('本批拍到街段局部','本批仅楼体归属')
await save('覆盖核算',{totals,regions,towns,errors})
await table('三地分镇街核算',[header,...[totals,...regions,...towns].map(r=>Object.values(r))])
await table('待取证街段',[['区县','镇街','街段','街名','沿街参数楼数','原道路编号','入口 X','入口 Z'],...base.filter(t=>!isOn(t.id)).map(t=>[t.district,t.town,t.id,t.name,t.bodies,t.road,...t.entry])])
await table('待取证楼体',[['区县','镇街','街段','街名','模型 ID','原位置依据','中心 X','中心 Z','现状说明'],...stock.filter(t=>!model.has(t.id)&&!legacy.has(t.id)).map(t=>[t.district,t.town,t.street,s.get(t.street).name,t.id,t.basis==='footprint'?'轮廓':'推估',...t.pose.slice(0,2),t.basis==='footprint'?'尚未核清该栋正片及立面':'缺实际楼位和单栋实拍，须先对齐真实轮廓'])])
console.log(totals,errors)
if(errors.length&&!opt('dev'))process.exitCode=1
