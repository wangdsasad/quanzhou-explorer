import {read,save,table} from './浏览器.mjs'
const model=await read('离线/三地楼体.json'),e=await read('离线/证据核对.json'),s=new Map((await read('离线/三地街段.json')).map(r=>[r.id,r]))
const linked=new Map(e.streets.map(t=>[t.streetId,t])),taken=new Set(e.buildings.map(t=>t.buildingId))
const missing=model.filter(t=>t.basis==='footprint'&&!taken.has(t.id)&&linked.has(t.street))
const rows=missing.map(r=>{
 const st=s.get(r.street),c=linked.get(r.street)
 const group=r.district==='鲤城区'?12:r.district==='晋江市'?r.town==='磁灶镇'?14:13:r.street==='fz-r2-1ca947f24b05c7'?15:11
 return {group,district:r.district,town:r.town,street:r.street,road:st.name,id:r.id,geo:r.geo,x:r.pose[0],z:r.pose[1],seen:c.attachmentOnly?'仅楼体归属':'实见路面局部',frames:c.frameIds.join(' ')}
}).sort((a,b)=>a.group-b.group||a.street.localeCompare(b.street)||a.x-b.x)
await save('同街待核轮廓',rows)
await table('同街待核轮廓',[['组','地区','镇街','街段','路名','模型','源轮廓','X','Z','实拍范围','街段时码编号'],...rows.map(r=>Object.values(r))])
for(const g of [11,12,13,14,15])console.log(g,rows.filter(r=>r.group===g).length)
