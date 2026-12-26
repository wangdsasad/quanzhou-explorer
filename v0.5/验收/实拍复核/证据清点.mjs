import {read,save,table,home,dir,digest,param,opt} from './浏览器.mjs'
import {readdir,mkdir,readFile,stat} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {stripTypeScriptTypes} from 'node:module'
const src=new URL('../../expansion/footage/',home)
await mkdir(dir,{recursive:true})
const base=await read('首测/三地街段.json'),models=await read('首测/三地楼体.json'),old=await read('首测/原有实拍.json')
const g=await read('../../expansion/world/sceneGeometry.json')
const catalog=await import('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(await readFile(new URL('catalog.ts',src),'utf8'),{mode:'transform'})).toString('base64'))
const keys=(await readdir(src)).filter(k=>/^1[1-7]\.json$/.test(k)).sort()
const groups={},hashes={}
for(const k of keys){const path=new URL(k,src);groups[k]=await readFile(path,'utf8');hashes[k]=await digest(path)}
const corrections=await read('../../src/footageLots.json'),d=catalog.parseFootage(groups,corrections)
const {frames,streets,buildings}=d,errors=[...d.problems],caution=[]
const streetsBy=new Map(base.map(r=>[r.id,r])),modelsBy=new Map(models.map(r=>[r.id,r]))
const geo=new Set(g.buildings.map(r=>r.id)),oldIDs=new Set(old.filter(r=>r.kind==='frame').map(r=>r.id))
function canonical(url){
 const u=new URL(url);u.hash=''
 if(u.hostname.endsWith('bilibili.com'))return (u.pathname.match(/BV\w+/)?.[0]||u.pathname)+(u.searchParams.get('p')||1)
 return u.hostname+u.pathname.replace(/\/$/,'')+u.search
}
const idFor=f=>canonical(f.video.url)+'@'+f.time.split(':').reduce((s,k)=>s*60+Number(k),0).toFixed(3)
const oldSources=new Set(old.filter(r=>r.kind==='frame').map(f=>idFor({...f,video:f})))
const oldSt=new Set(base.filter(r=>r.legacy.some(s=>oldIDs.has(s))).map(r=>r.id)),oldBl=new Set(models.filter(r=>r.legacy.some(s=>oldIDs.has(s))).map(r=>r.id))
const used=new Set([...streets.values()].flatMap(r=>r.frameIds))
const images=new Map(),mapped=new Map(),proofRows=[]
const proofHome=new URL('../../tests/',home)
for(const f of frames.values()){
 const proof=f.proof.split('#')[0].replaceAll('\\','/').replace(/^v0\.5\//,'')
 const location=new URL(proof,new URL('../../',home))
 let fileSize=0,sum
 if(!location.href.startsWith(proofHome.href))errors.push(f.id+' 的复核文件位置异常 '+proof)
 else{
   try{fileSize=(await stat(location)).size;sum=await digest(location)}catch{}
   if(!fileSize)errors.push(f.id+' 没有可读复核文件 '+proof)
   if(sum&&/\.(jpg|jpeg|png|webp)$/i.test(proof)){
     const twin=images.get(sum);if(twin&&idFor(twin)!==idFor(f))caution.push(f.id+' 与 '+twin.id+' 画面文件相同，需排除重复帧')
     images.set(sum,f)
   }
 }
 if(!used.has(f.id))caution.push('未关联 '+f.id)
 if(f.kind!=='frame'&&used.has(f.id))errors.push('预览进入实拍 '+f.id)
 const key=idFor(f),ref=mapped.get(key)||[];ref.push(f.id);mapped.set(key,ref)
 proofRows.push([f.id,f.video.platform,f.video.title,f.video.url,f.time,f.kind,used.has(f.id)?'是':'',oldSources.has(key)?'旧时间点':'新时间点',f.note,proof,sum])
}
const rows=[],units=[]
const desc=ids=>[...new Set(ids.map(s=>{const f=frames.get(s);return f.video.platform+' '+f.time+' '+f.video.url}))].join(' | ')
for(const c of streets.values()){
 const row=streetsBy.get(c.streetId)
 if(!row)errors.push('街段不在目标三地 '+c.streetId)
 rows.push([c.streetId,row?.district,row?.town,row?.name,c.anchors.join(' | '),c.note,c.buildings?.length,c.frameIds.join(' '),desc(c.frameIds),c.attachmentOnly?'仅楼体归属，路面未核':'街段局部'])
}
for(const b of buildings.values()){
 const id=b.buildingId,t=modelsBy.get(id)
 if(t&&t.street!==b.streetId)errors.push('楼体原街段不相同 '+id)
 if(!t&&!geo.has(id)&&!/^(old:|site:|(?:js|jn|lc|fz)-[a-z]+(?:-[a-z]+)*$)/.test(id))caution.push(id+' 需专模核对')
 if(new Set(b.anchors).size<2)errors.push('缺定位锚点 '+id)
 for(const [k,pr] of Object.entries(b.params)){
   if(!pr.frameIds.every(f=>b.frameIds.includes(f)&&frames.get(f)?.kind==='frame'))errors.push(id+' 参数无逐帧关联 '+k)
   if(pr.method==='scaled')caution.push(id+' '+k+' 需检查已知尺度')
   const st=streetsBy.get(b.streetId),meta=catalog.describeFootage(id,b,d.adjusted.has(id))
   units.push([id,b.streetId,t?.district??st?.district,t?.town??st?.town,t?.basis??meta.kind,k,pr.value,pr.method,pr.note,b.anchors.join(' / '),b.region,pr.frameIds.join(' '),desc(pr.frameIds),meta.name,meta.warning])
 }
}
const kept=new Set([...buildings.keys()].filter(id=>modelsBy.has(id)))
const metrics={files:keys,platforms:[...new Set([...frames.values()].filter(f=>used.has(f.id)).map(f=>f.video.platform))],videos:new Set([...frames.values()].filter(f=>used.has(f.id)).map(f=>canonical(f.video.url))).size,frames:frames.size,locations:new Set([...used].map(i=>idFor(frames.get(i)))).size,newTimes:new Set([...used].map(i=>idFor(frames.get(i))).filter(k=>!oldSources.has(k))).size,streetIDs:streets.size,priorStreetIDs:oldSt.size,combinedStreetIDs:new Set([...oldSt,...streets.keys()]).size,models:buildings.size,existing:kept.size,priorBuildingIDs:oldBl.size,combinedBuildingIDs:new Set([...oldBl,...buildings.keys()]).size,fields:units.length,problems:errors.length,notes:caution.length}
await table('逐帧核对',[['时点编号','平台','视频标题','原始页面','片内时间','类型','是否关联','与上一版对比','观察','复核材料位置','材料 SHA-256'],...proofRows])
await table('街段证据',[['街段','区县','镇街','街名','定位依据','画面描述','楼体或局部记录','帧编号','平台时间网址','影像范围'],...rows])
await table('单楼参数',[['楼体','原街段','区县','镇街','原位置依据','参数名','参数值','提取类型','可见依据','定位线索','画面范围','时码编号','平台时间网址','名称','说明'],...units])
await table('街段总表',[['区县','镇街','街段','显示名称','实装沿街模型','原有视频帧关联','本轮视频帧关联','本轮核对时点','街段实拍状态'],...base.map(t=>[t.district,t.town,t.id,t.name,t.bodies,oldSt.has(t.id)?'有':'',streets.has(t.id)?'有':'',streets.get(t.id)?.frameIds,streets.get(t.id)?.attachmentOnly?'仅楼体归属，路面未核':streets.has(t.id)?'拍到街段局部':oldSt.has(t.id)?'旧版有关联':'未核'])])
await table('楼体总表',[['区县','镇街','街段','沿街楼','原位置依据','本轮参数数','本轮实拍记录','原视频帧关联'],...models.map(t=>[t.district,t.town,t.street,t.id,t.basis,Object.keys(buildings.get(t.id)?.params||{}).length,kept.has(t.id)?'已关联':'未核',oldBl.has(t.id)?'有':''])])
await save('证据核对',{hashes,metrics,errors,caution,corrections,streets:[...streets.values()],buildings:[...buildings.values()],frames:[...frames.values()]})
console.log(metrics,errors.slice(0,4),caution.slice(0,5))
if(!opt('dev')&&(!keys.length||!buildings.size||!streets.size||errors.length))process.exitCode=1
