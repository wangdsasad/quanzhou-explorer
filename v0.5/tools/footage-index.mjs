// Local evidence viewer. Never imported by the game or published in dist.
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export function indexHTML(data,summary,bindings,legacy) {
 const frames=[...data.frames.values()]
 const subjects=new Map(bindings.map(b=>[b.id,b]))
 const row=(id,kind,title,meta,details)=>'<details><summary><span>'+esc(kind)+'</span> '+esc(title)+'</summary><small>'+esc(id)+' · '+esc(meta)+'</small>'+details+'</details>'
 const link=(url,title)=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(title)+'</a>'
 const text=(t)=>'<p>'+esc(t)+'</p>'
 const proof=f=>{
  const ok=/^tests\/footage\/1[1-7]\//.test(f.proof)&&!f.proof.includes('..')
  const target='../../../'+f.proof
  const image=ok&&/\.(jpe?g|png|webp)$/i.test(target)
  return '<section>'+link(f.video.url,f.video.title)+' · <strong>'+esc(f.time)+'</strong>'+
   (ok?' · '+link(target,image?'查看检验图':'复查索引'):'')+
   text([f.video.platform,f.video.date||'来源日期待核',f.video.access].join(' · '))+text(f.note)+
   (image?'<img loading="lazy" alt="该时码的本地检验图" src="'+esc(target)+'">':'')+'</section>'
 }
 const people=bindings.map(b=>row(b.id,b.kind,b.name,b.streetId,
   text(b.note)+text(b.anchors.join(' / '))+'<ul>'+Object.entries(b.params).map(([k,p])=>'<li>'+esc(k+' · '+p.value+' · '+({visible:'直接可见',estimate:'图像估计',scaled:'比例尺量取'})[p.method]+' · '+p.frameIds.map(id=>data.frames.get(id).time).join('、')+' · '+p.note)+'</li>').join('')+'</ul>'+b.frameIds.map(id=>proof(data.frames.get(id))).join(''))).join('')
 const shots=frames.map(f=>{
  const seen=[...data.streets.values()].filter(s=>s.frameIds.includes(f.id))
  const houses=bindings.filter(b=>b.frameIds.includes(f.id))
  const kind=f.kind==='preview'?'预览':seen.some(s=>s.roadFrameIds.includes(f.id))?'见街段':houses.length?'楼体归属':'未定位'
  return row(f.id,kind,f.video.title+' / '+f.time,seen.map(s=>s.streetId).join('、'),text(houses.map(b=>subjects.get(b.id).name).join('、'))+proof(f))
 }).join('')
 const old=legacy.map(f=>row(f.id,f.status,f.title+' / '+f.time,[f.street,...f.streetIds,...f.modelIds].join(' · '),text(f.review)+link(f.url,'原记录网页'))).join('')
 return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
 <title>三地实拍复核 · 本地索引</title>
 <style>body{margin:auto;max-width:900px;padding:4vw 5vw;background:#f9f5eb;color:#183832;font:15px/1.7 system-ui}header{position:sticky;top:0;padding:12px 0;background:#f9f5eb}input,select{border:1px solid #a5bdb4;border-radius:6px;padding:10px;font:inherit;color:inherit}input{width:min(50%,410px)}small{color:#486961;overflow-wrap:anywhere}a{color:#9d3c1a}details{border-top:1px solid #c1cabc;padding:10px 0}summary{font-weight:650;cursor:pointer;padding:7px 0}span{color:#9d3c1a;margin-right:.6em}section{background:white;border-radius:6px;padding:12px;margin:10px 0}img{display:block;width:auto;max-width:100%;height:auto}p,li{overflow-wrap:anywhere}</style>
 <h1>三地实拍复核</h1>
 <p>本轮 ${summary.sources} 个来源，${summary.frames} 个去重正片时码。街段关联 ${summary.associatedStreets}，实见路面局部 ${summary.verifiedStreets}，仅楼体归属 ${summary.attachmentOnly}。沿街模型 ${summary.verifiedStreetModels} / ${summary.streetModelsTarget}。全部类别共 ${summary.reviewedRecords} 项，按楼体、专模与局部 ID 记录，未折算为整栋实楼。详细缺口见 <a href="status.json">统计</a> 和 <a href="buildings.json">逐栋清册</a>。</p>
 <p>展开查看本地复查图或索引。部分来源只保留逐帧索引。原网页需联网，节目日期与拍摄日期可能不同。<a href="wudian.md">五店市</a> · <a href="opera.md">梧林戏台</a> · <a href="legacy.csv">旧库逐项表</a></p>
 <header><select aria-label="类型"><option>楼体与局部</option><option>全部新时码</option><option>旧记录</option></select> <input type="search" placeholder="楼名、原编号、来源或时码" aria-label="搜索"> <output></output></header>
 <main>${people}</main><main hidden>${shots}</main><main hidden>${old}</main>
 <script>const pages=[...document.querySelectorAll('main')],q=document.querySelector('input'),type=document.querySelector('select')
 function update(){let count=0;for(const [i,p] of pages.entries()){p.hidden=type.selectedIndex!==i;if(!p.hidden)for(const e of p.children){e.hidden=!e.textContent.toLowerCase().includes(q.value.toLowerCase().trim());if(!e.hidden)count++}}document.querySelector('output').textContent=count+' 项'}
 q.oninput=type.onchange=update;update()</script></html>`
}
