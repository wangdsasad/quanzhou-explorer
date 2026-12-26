const el=id=>document.getElementById(id)
const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const key='quanzhou-streetscape-04'
let picks={},custom=[],filter='',view='all',timer
try{
 const stored=JSON.parse(localStorage.getItem(key)||'{}')
 picks=stored.picks||{}
 custom=stored.custom||[]
}catch{el('storage').textContent='当前浏览器未开启本地保存，请在关闭前导出。'}
const all=()=>data.rows.concat(custom)
const selected=()=>all().filter(v=>picks[v.id]?.checked)
const pad=i=>String(i).padStart(2,'0')
const getModel=id=>data.models.find(m=>m.id===id)
const category=id=>data.sections.find(s=>s.id===id)
function toast(message){
 clearTimeout(timer)
 el('notice').hidden=false
 el('notice').textContent=message
 timer=setTimeout(()=>el('notice').hidden=true,2700)
}
function counts(){
 const size=selected().length
 el('count').textContent=size
 el('save').disabled=!size
 el('mine').setAttribute('aria-pressed',view==='mine')
}
function persist(){
 counts()
 try{localStorage.setItem(key,JSON.stringify({picks,custom}))}
 catch{toast('浏览器未允许保存，关闭清单前请导出。')}
}
el('stats').innerHTML=data.stats.map(([n,k])=>`<div><b>${n}</b><span>${k}</span></div>`).join('')
el('sources').textContent=data.summary+data.scope
el('topic').innerHTML=data.sections.filter(s=>s.id!=='ideas').map(s=>`<option value="${s.id}">${s.title}</option>`).join('')
function renderNav(){
 const items=[['all','全部现有设计',data.rows.filter(v=>v.type!=='待补').length],['models','模型图册',data.models.length],...data.sections.map(s=>[s.id,s.title,all().filter(v=>v.category===s.id).length])]
 el('menu').innerHTML=items.map(([id,title,n],i)=>`<button data-cat="${id}" class="${view===id?'current':''}" aria-pressed="${view===id}"><small>${i>1?pad(i-1):i?'▦':'◎'}</small>${title}<b>${n}</b></button>`).join('')
}
function details(v){
 const p=picks[v.id]
 if(!p?.checked)return ''
 return `<div class="memo"><select class="priority" aria-label="补充优先级">${['优先','其次','可选'].map(s=>`<option ${s===p.priority?'selected':''}>${s}</option>`).join('')}</select>
 <textarea class="notes" aria-label="想补充的细节" rows="2" maxlength="1200" placeholder="写下位置、要改的地方或想参考的样式…">${esc(p.note||'')}</textarea></div>`
}
function cards(v){
 if(!v.tiles)return ''
 const rows=v.tiles.length/v.cols
 return '<div class="grid">'+v.tiles.map((name,i)=>{
  const x=i%v.cols/(v.cols-1)*100,y=Math.floor(i/v.cols)/(rows-1)*100
  return `<figure><div class="tile" role="img" aria-label="${name}" style="background-image:url('${v.source}');background-position:${x}% ${y}%;background-size:${v.cols*100}% ${rows*100}%"></div><figcaption>${name}</figcaption></figure>`
 }).join('')+'</div>'
}
function miniature(m,large=false){
 return '<button class="'+(large?'modelcard':'')+'" data-model="'+m.id+'" aria-label="放大查看'+esc(m.title)+'"><img width="960" height="600" loading="lazy" alt="'+esc(m.title)+'" src="'+m.image+'">'+(m.id.startsWith('pilot-')?'<span>样板</span>':'')+(large?'<strong>'+esc(m.title)+'</strong>':'')+'</button>'
}
function entry(v){
 const checked=!!picks[v.id]?.checked,uid='item-'+all().findIndex(row=>row.id===v.id)
 const title=v.level?'建议 · '+v.level:v.type==='本轮'?'本轮升级':v.type
 return `<article data-id="${esc(v.id)}" class="entry ${v.models?'illustrated':''} ${checked?'active':''}">
 <input type="checkbox" id="${uid}" ${checked?'checked':''}>
 <div><div class="title"><label for="${uid}">${esc(v.name)}</label><span class="tag" data-type="${v.type}">${title}</span>
 ${v.shot?`<button class="detail-btn" data-shot="${v.shot}">实机对比</button>`:''}
 ${v.type==='自填'?'<button class="detail-btn" data-remove>删除自填项</button>':''}
 </div><p class="desc">${esc(v.detail)}</p>${cards(v)}<div class="edit">${details(v)}</div></div>${v.models?'<div class="modelthumbs">'+v.models.map(id=>miniature(getModel(id))).join('')+'</div>':''}</article>`
}
function render(){
 counts()
 renderNav()
 if(view==='models'){
  el('summary').innerHTML='<span>模型图册 · '+data.models.length+' 张　独立取景，比例尺不同。点击可放大。</span><button id="clear">返回清单</button>'
  el('items').innerHTML=data.sections.map(s=>{
   const illustrated=data.models.filter(m=>m.category===s.id)
   return illustrated.length?'<section><div class="lead"><h2>'+s.title+'</h2><span>'+illustrated.length+' 张</span></div><div class="gallery-grid">'+illustrated.map(m=>miniature(m,true)).join('')+'</div></section>':''
  }).join('')
  return
 }
 const search=el('query').value.trim().toLowerCase()
 const visible=all().filter(v=>{
  if(view==='mine'&&!picks[v.id]?.checked)return false
  if(view==='all'&&['待补','自填'].includes(v.type)&&!search&&!filter)return false
  if(!['all','mine'].includes(view)&&v.category!==view)return false
  if(filter&&v.type!==filter)return false
  return [v.name,v.detail,v.type,v.level,category(v.category).title,picks[v.id]?.note].join(' ').toLowerCase().includes(search)
 })
 const title=search?'搜索结果':view==='mine'?'我的补充单':filter||category(view)?.title||'全部现有设计'
 el('summary').innerHTML=`<span>${title} · ${visible.length} 项　${view==='mine'?'可修改优先级和备注':'勾选后可写备注'}</span>${view!=='all'||search||filter?'<button id="clear">查看全部现有设计</button>':''}`
 el('items').innerHTML=data.sections.map((s,i)=>{
  const subset=visible.filter(v=>v.category===s.id)
  if(!subset.length)return ''
  return `<section><div class="lead"><div><h2><em>${pad(i+1)}</em>${s.title}</h2><p>${s.desc}</p></div>
  <button class="thumb" data-image="${s.id}" aria-label="查看${s.title}配图"><img loading="lazy" src="${s.img}" alt="${s.caption}"></button></div>${subset.map(entry).join('')}</section>`
 }).join('')||`<section class="empty">${view==='mine'?'还没选择项目。勾选想调整的设计，或点「自己补充」写下新想法。':'未找到匹配项。换个关键词或选择其他范围试试。'}</section>`
}
function choose(dest,scroll=true){
 view=dest
 filter=el('scope').value=''
 el('query').value=''
 render()
 if(scroll)el('inventory').scrollIntoView({block:'start'})
}
el('menu').onclick=e=>{
 const button=e.target.closest('[data-cat]')
 if(button)choose(button.dataset.cat)
}
el('summary').onclick=e=>{if(e.target.id==='clear')choose('all')}
el('mine').onclick=()=>choose(view==='mine'?'all':'mine')
el('suggest').onclick=e=>{e.preventDefault();choose('ideas')}
el('query').oninput=()=>{view='all';filter=el('scope').value='';render()}
el('scope').onchange=e=>{
 filter=e.target.value
 view='all'
 el('query').value=''
 render()
}
el('items').onchange=e=>{
 const control=e.target,row=control.closest('article')
 if(!row)return
 const v=all().find(v=>v.id===row.dataset.id)
 const p=picks[v.id]??={priority:v.level||'其次',note:''}
 if(control.type==='checkbox'){
  p.checked=control.checked
  row.classList.toggle('active',p.checked)
  row.querySelector('.edit').innerHTML=details(v)
  if(view==='mine'&&!p.checked)render()
 }
 if(control.matches('.priority'))p.priority=control.value
 persist()
}
el('items').oninput=e=>{
 if(!e.target.matches('.notes'))return
 picks[e.target.closest('article').dataset.id].note=e.target.value
 persist()
}
el('items').onclick=e=>{
 const b=e.target.closest('button')
 if(!b)return
 if(b.dataset.model)openModel(b.dataset.model)
 if(b.dataset.shot)showPhoto(data.photos.findIndex(v=>v[0]===b.dataset.shot))
 if(b.dataset.image){
  const s=category(b.dataset.image)
  el('screen').className='single'
  el('picname').textContent=s.caption
  el('now').src=s.img
  el('picnote').textContent=s.desc
  el('pager').innerHTML=''
  el('viewer').showModal()
 }
 if(b.hasAttribute('data-remove')&&confirm('删除这条自填项目和备注？')){
  const id=b.closest('article').dataset.id
  custom=custom.filter(v=>v.id!==id)
  delete picks[id]
  persist();render()
 }
}
el('new').onclick=()=>{
 el('custom').reset()
 el('topic').value=category(view)&&view!=='ideas'?view:'base'
 el('editor').showModal()
 el('label').focus()
}
el('cancel').onclick=()=>el('editor').close()
el('custom').onsubmit=e=>{
 e.preventDefault()
 const name=el('label').value.trim(),id='custom-'+Date.now()
 if(!name){el('label').focus();return}
 custom.push({id,name,category:el('topic').value,detail:'自行添加的设计需求',type:'自填'})
 picks[id]={checked:true,priority:'其次',note:el('note').value.trim()}
 persist()
 el('editor').close()
 choose('mine')
 el('items').querySelector('[data-id="'+id+'"]').scrollIntoView({block:'center'})
}
el('save').onclick=()=>{
 const lines=['# 网上泉州 · 街景补充单','']
 for(const priority of ['优先','其次','可选']){
  const group=selected().filter(v=>picks[v.id].priority===priority)
  if(!group.length)continue
  lines.push('## '+priority,'')
  for(const v of group){
   lines.push('- [ ] '+category(v.category).title+' / '+v.name+'（'+v.type+'）')
   if(v.type!=='自填')lines.push('  '+(v.type==='待补'?'建议':'现有设计')+'　'+v.detail)
   if(picks[v.id].note)lines.push('  补充　'+picks[v.id].note.replaceAll('\n','\n  '))
   lines.push('')
  }
 }
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob(['\ufeff',lines.join('\r\n')],{type:'text/markdown;charset=utf-8'}))
 a.download='网上泉州·街景补充单.md'
 document.body.append(a)
 a.click()
 a.remove()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 toast('已导出 '+selected().length+' 项，选择和备注已保留。')
}
let modelIndex=0
function openModel(id){
 const m=getModel(id),v=data.rows.find(v=>v.id===m.parent)
 modelIndex=data.models.indexOf(m)
 el('screen').className='single model'
 el('picname').textContent=m.title
 el('now').src=m.image
 el('picnote').textContent=v.detail
 el('pager').innerHTML='<button class="outline" data-step="-1">上一张</button><button class="outline" data-step="1">下一张</button><button class="primary" data-parent>查看清单并补充</button>'
 if(!el('viewer').open)el('viewer').showModal()
}
function moveModel(step){
 const m=data.models[(modelIndex+step+data.models.length)%data.models.length]
 openModel(m.id)
}
let photoIndex=0
function showPhoto(n){
 photoIndex=(n+data.photos.length)%data.photos.length
 const [file,title,caption]=data.photos[photoIndex]
 el('picname').textContent=pad(photoIndex+1)+'　'+title
 el('screen').className=''
 el('now').src='tests/design/after/'+file+'.png'
 el('past').src='tests/design/before/'+file+'.png'
 el('picnote').textContent='左右拖动分隔线。'+caption
 el('pager').innerHTML=data.photos.map(([file,name],i)=>`<button data-index="${i}" class="${photoIndex===i?'current':''}">${pad(i+1)} ${name.split(' · ')[1]}</button>`).join('')
 if(!el('viewer').open)el('viewer').showModal()
}
el('pager').onclick=e=>{
 const b=e.target
 if(b.matches('[data-index]'))showPhoto(+b.dataset.index)
 if(b.matches('[data-step]'))moveModel(+b.dataset.step)
 if(b.matches('[data-parent]')){
  const m=data.models[modelIndex]
  el('viewer').close()
  choose(m.category,false)
  el('items').querySelector('[data-id="'+m.parent+'"]').scrollIntoView({block:'center'})
 }
}
el('look').onclick=()=>showPhoto(0)
el('cover').onclick=()=>showPhoto(2)
el('close').onclick=()=>el('viewer').close()
el('split').oninput=e=>el('screen').style.setProperty('--cut',e.target.value+'%')
el('viewer').onkeydown=e=>{
 if(el('screen').classList.contains('model')){
  if(e.key==='ArrowRight')moveModel(1)
  if(e.key==='ArrowLeft')moveModel(-1)
  return
 }
 if(e.target===el('split')||el('screen').classList.contains('single'))return
 if(e.key==='ArrowRight')showPhoto(photoIndex+1)
 if(e.key==='ArrowLeft')showPhoto(photoIndex-1)
}
const start=location.hash.slice(1)
if(category(start)||start==='models')choose(start)
else{render();if(start==='compare')showPhoto(0)}
