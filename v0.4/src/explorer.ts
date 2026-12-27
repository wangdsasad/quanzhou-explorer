import type {ExplorerOptions,POI,PathResult} from './explorerTypes'
import type {Pair} from './geometry'
import {cartography,project,unproject,type View} from './explorerMap'
import {color,icon,isFront,symbol,type Icon} from './explorerIcons'
import {expansionPlaces} from './expansion'
import {buildingID,crossingsFor,polyLength,range,reviewed,reviewedStreets,sceneData} from './explorerScene'
import {streetChange} from './streets'
import './explorer.css'
import {lines,lineGroup,matchesLine,routeStops} from './transit/routes'
import {viaPoints} from './transit/shape'

function catalogue(o:ExplorerOptions){
  const indexed=new Set(o.pois.filter(p=>p.kind==='street').map(p=>p.streetId))
  const streets:POI[]=o.corridors.filter(c=>!indexed.has(c.id)).map(c=>({
    id:'street:'+c.id,name:c.name||c.town+'街段',kind:'street',category:'街段',
    district:c.district,town:c.town,x:c.entry[0],z:c.entry[1],door:c.entry,
    streetId:c.id,description:c.summary
  }))
  return [...o.pois,...streets]
}
const distance=(n:number)=>n<1000?Math.round(n)+' m':(n/1000).toFixed(n<10000?2:1)+' km'
const normalize=(s:string)=>s.toLowerCase().replace(/[\s·（），、。-]/g,'')
const clean=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const button=(id:string,glyph:Icon,title:string,show=false)=>`<button type="button" data-action="${id}" title="${title}" aria-label="${title}">${icon(glyph)}${show?title:''}</button>`
const badge=(p:POI)=>`<i class="ex-icon" style="--ex-color:${color(p)}">${icon(symbol(p))}</i>`
const location=(p:POI)=>[p.district,p.town].filter(Boolean).join(' · ')
const category=(p:POI)=>p.kind==='street'?'街段':isFront(p)?'立面':'地标'

export function createExplorer(options:ExplorerOptions){
  const points=catalogue(options),map=cartography({...options,pois:points})
  const records=points.concat(options.bus.points).map(p=>{
    const crossing=p.kind==='street'&&p.streetId?crossingsFor(p.streetId):undefined
    const words=normalize([p.name,p.district,p.town,p.category,category(p),p.streetId??'',p.id,
      crossing?.waterName??'',crossing?.notice??'',p.searchTerms??''].join(' '))
    return {p,words}
  })
  const streetLines=new Map(options.corridors.map(c=>[c.id,c.points]))
  const reviewRows=[...map.directory.values()].filter(p=>reviewed.has(buildingID(p)))
  const indexedStreets=new Map(points.filter(p=>p.kind==='street'&&p.streetId).map(p=>[p.streetId!,p]))
  const modal=document.createElement('dialog')
  modal.id='explorer'
  modal.setAttribute('aria-label','泉州地图')
  modal.innerHTML=`
    <canvas id="explorerMap" tabindex="0" aria-label="泉州互动地图，可用方向键平移，加减键缩放"></canvas>
    <div class="ex-rail">
      <div class="ex-header">
        <svg class="ex-emblem" aria-hidden="true"><use href="#i-city"/></svg>
        <div><strong>泉州地图</strong><small>QUANZHOU</small></div>
        ${button('fold','down','展开或收起地点列表')}
      </div>
      <div class="ex-search">${icon('search')}<input type="search" enterkeyhint="search" placeholder="搜索地标、街道或楼栋 ID" aria-label="搜索地点" autocomplete="off" spellcheck="false">${button('erase','close','清空搜索')}</div>
      <div class="ex-tabs">${['全部','地标','立面','街段','公交'].map(s=>`<button type="button" data-group="${s}">${s}</button>`).join('')}
        <label class="ex-filter" title="按类别筛选">${icon('filter')}<select aria-label="地点类别"><option value="">所有类别</option><option value="受检楼栋">受检楼栋</option><option value="复核街段">复核街段</option><option value="推估跨水路面">推估跨水路面</option>${[...new Set(points.map(p=>p.category))].map(s=>`<option>${clean(s)}</option>`).join('')}</select></label>
      </div>
      <div class="ex-transit" hidden>
        <div>${lines.length} 条线路 · ${options.bus.points.length} 站 · 示意图${button('busTable','bus','站序表',true)}</div>
        <nav aria-label="公交类型">${['全网','市区','跨区','晋江','特色','接驳'].map(n=>`<button data-network="${n}">${n}</button>`).join('')}</nav>
        <div class="ex-bus-lines">${lines.map(l=>`<button data-line="${l.id}" data-section="${lineGroup(l)}" style="--line:${l.color}">${l.id}</button>`).join('')}</div>
      </div>
      <div class="ex-card" hidden></div>
      <div class="ex-heading"><span></span><small></small></div>
      <div class="ex-list" aria-label="地点列表"></div>
      <div class="ex-links">${button('cityTab','layers','全城',true)}${button('streetTab','street','逐街',true)}${button('rideTab','bike','骑行',true)}${button('atlasTab','book','古城',true)}</div>
    </div>
    <div class="ex-gps" hidden><button data-action="routeTo">${icon('route')}<span></span></button>${button('clear','close','清除导航')}</div>
    <div class="ex-exit">${button('exit','close','关闭地图',true)}</div>
    <div class="ex-tools">
      <div class="ex-north">N<svg viewBox="0 0 24 26"><path d="M12 1 3 24l9-6 9 6Z" fill="#f9e5c5" stroke="none"/><path d="M12 1v17l9 6Z" fill="#c68660" stroke="none"/></svg></div>
      <div>${button('in','plus','放大')}${button('out','minus','缩小')}</div>
      <div>${button('fit','fit','重置全图')}${button('locate','target','回到我')}</div>
    </div>
    <div class="ex-bottom"><div class="ex-scale"><span></span><i></i></div><div class="ex-tips">拖动平移　·　滚轮缩放　·　右键或长按设路标</div><small>© OpenStreetMap contributors</small></div>`
  document.body.append(modal)
  const get=<T extends HTMLElement=HTMLElement>(s:string)=>modal.querySelector<T>(s)!
  const canvas=get<HTMLCanvasElement>('canvas'),g=canvas.getContext('2d')!
  const search=get<HTMLInputElement>('input'),select=get<HTMLSelectElement>('select')
  const rail=get('.ex-rail'),list=get('.ex-list'),card=get('.ex-card'),gps=get('.ex-gps')
  const mobile=matchMedia('(max-width: 720px) and (orientation: portrait), (max-width: 600px)')
  const view:View={x:0,z:0,w:1,h:1,k:1}
  let chosen:POI|undefined,group='全部',allowed:Set<POI>|undefined
  let results:POI[]=[],shown=0,frame=0,dpr=1,minScale=.006,error=''
  let cluster:POI[]|undefined
  let busLine='',busGroup=''
  const maxScale=12
  function draw(){
    frame=0
    if(!modal.open)return
    g.setTransform(dpr,0,0,dpr,0,0)
    const avoid=Array.from(modal.querySelectorAll<HTMLElement>('.ex-rail,.ex-exit,.ex-tools,.ex-bottom,.ex-gps:not([hidden])'),el=>{
      const b=el.getBoundingClientRect()
      return [b.left-5,b.top-5,b.right+5,b.bottom+5] as [number,number,number,number]
    })
    map.draw(g,view,options.live(),chosen,allowed,avoid,group==='公交'?busLine||busGroup:undefined)
    const max=92/view.k,unit=10**Math.floor(Math.log10(max))
    const bar=unit*(max/unit>=5?5:max/unit>=2?2:1)
    get('.ex-scale span').textContent=distance(bar)
    get('.ex-scale i').style.width=bar*view.k+'px'
  }
  function repaint(){if(!frame)frame=requestAnimationFrame(draw)}
  // Use the actual sheet and toolbar bounds. Descriptions, soft keyboards,
  // browser zoom and safe-area insets can all change the usable rectangle.
  function measureSheet(){
    if(!mobile.matches)return
    const pad=Math.ceil(modal.clientHeight-rail.getBoundingClientRect().top)+9
    modal.style.setProperty('--ex-sheet-pad',pad+'px')
    modal.classList.toggle('ex-tight',modal.clientHeight-pad<342)
  }
  function viewport(){
    const left=mobile.matches?0:rail.getBoundingClientRect().right+9
    const right=get('.ex-tools').getBoundingClientRect().left-7
    const top=get('.ex-exit').getBoundingClientRect().bottom+6
    const bottom=Math.max(top+64,get('.ex-bottom').getBoundingClientRect().top-6)
    return {left,top,right,bottom,x:(left+right)/2,y:(top+bottom)/2,width:right-left,height:bottom-top}
  }
  let previousCenter:Pair=[0,0]
  function resize(){
    if(!modal.open)return
    const [x,z]=unproject(view,...previousCenter)
    const changed=view.w!==canvas.clientWidth||view.h!==canvas.clientHeight
    dpr=Math.min(2,devicePixelRatio)
    view.w=canvas.clientWidth;view.h=canvas.clientHeight
    canvas.width=Math.round(view.w*dpr);canvas.height=Math.round(view.h*dpr)
    measureSheet()
    const a=viewport(),[l,t,r,b]=map.world
    minScale=Math.max(.0005,Math.min((a.width-52)/(r-l+100),(a.height-60)/(b-t+100))*.72)
    if(changed&&chosen){
      const live=options.live()
      if(live.waypoint?.id===chosen.id&&live.route?.ok)previewRoute(chosen,live.route)
      else if(buildingID(chosen)||chosen.streetId&&chosen.kind==='street')focusShape(chosen)
      else center(chosen.x,chosen.z,Math.min(view.k,scaleFor(chosen)))
    }else center(x,z,view.k)
  }
  function center(x:number,z:number,k:number){
    const vp=viewport()
    previousCenter=[vp.x,vp.y]
    view.k=Math.min(maxScale,Math.max(minScale,k))
    view.x=x-(vp.x-view.w/2)/view.k;view.z=z-(vp.y-view.h/2)/view.k
    repaint()
  }
  function fit(box:number[]){
    const [l,t,r,b]=box,vp=viewport()
    center((l+r)/2,(t+b)/2,Math.min(Math.max(36,vp.width-90)/(r-l+30),Math.max(36,vp.height-88)/(b-t+30)))
  }
  function locate(){
    const p=options.live(),vp=viewport()
    const old=Math.abs(p.x+300)<550&&Math.abs(p.z)<410
    center(p.x-(old?Math.min(285,vp.width*.69):0),p.z,old?Math.min(1.2,vp.width/1110):Math.min(.68,vp.width/990))
  }
  function zoom(factor:number,x=viewport().x,y=viewport().y){
    const [a,b]=unproject(view,x,y)
    view.k=Math.max(minScale,Math.min(maxScale,view.k*factor))
    view.x=a-(x-view.w/2)/view.k;view.z=b-(y-view.h/2)/view.k
    repaint()
  }
  function expand(open:boolean){modal.classList.toggle('ex-expanded',open);measureSheet();repaint()}
  function status(){
    const {waypoint:p,route}=options.live()
    gps.hidden=!p
    get('.ex-gps span').textContent=p?(route?.ok?'GPS · '+distance(route.distance):'路标')+'　'+p.name:''
    modal.classList.toggle('ex-guiding',!!p)
  }
  function showCard(){
    const p=chosen
    card.hidden=!p
    modal.classList.toggle('ex-chosen',!!p)
    if(!p){card.innerHTML='';measureSheet();return}
    const live=options.live(),active=live.waypoint?.id===p.id
    const meta=[p.category,location(p)].filter(Boolean).join(' · ')
    const id=buildingID(p),entry=sceneData.links.get(id)
    const change=p.kind==='street'&&p.streetId?sceneData.detours.get(p.streetId):undefined
    const detour=change?.changed?change:undefined
    const detail=detour?.reason||p.description
    const metres=(path:Pair[])=>Math.round(polyLength(path)).toLocaleString('zh-CN')+' 米'
    const street=p.kind==='street'&&p.streetId?p.streetId:''
    const crossing=crossingsFor(street)
    const wet=(n:number)=>Number(n.toFixed(3))+' 米'
    card.dataset.crossingCount=String(crossing?.spans.length??0)
    card.dataset.wetMeters=String(crossing?.wetMeters??0)
    const displayed=street?map.streetPaint(street):[]
    const gap=street?polyLength(streetLines.get(street)??[])-displayed.reduce((n,row)=>n+polyLength(row),0):0
    card.dataset.buildingId=id
    card.dataset.streetId=p.streetId??''
    card.dataset.linked=String(!!entry)
    card.classList.toggle('ex-detour-card',!!detour)
    const info=error||(active&&live.route?.ok?(street?'导航至入口 ':'沿路 ')+distance(live.route.distance):(street?'距入口直线 ':'直线 ')+distance(Math.hypot(p.x-live.x,p.z-live.z)))
    card.innerHTML=`<div class="ex-title">${badge(p)}<div><strong>${clean(p.name)}</strong><small>${clean(meta)}</small></div>${button('back','close','取消选择')}</div>
       <div class="ex-details">
       ${id?'<code class="ex-building-id">'+clean(id)+'</code>':''}
       ${detour?`<div class="ex-detour"><div>街段原线<strong>${metres(detour.originalPoints)}</strong></div><div>步行绕行<strong>${metres(detour.points)}</strong></div></div>
       <div class="ex-detour-key">沿已有道路与铺装步行</div>`:''}
       ${crossing?`<div class="ex-crossing"><strong>${crossing.waterName?crossing.waterName+' · ':''}跨水${crossing.spans.length>1?'合计':''} ${wet(crossing.wetMeters)}</strong>
         <div>${crossing.notice}</div>
         <div class="ex-spans">${crossing.spans.map((s,i)=>`<button type="button" data-span="${i}" title="定位跨水路面">${icon('target')}${crossing.spans.length>1?'第 '+(i+1)+' 处 · '+wet(s.wetMeters):'查看跨水位置'}</button>`).join('')}</div>
       </div>`:''}
       <p>${clean(detail||'')}</p>
       ${entry?'<div class="ex-key"><span>楼前入口</span><span>道路接点</span></div>':''}
       ${gap>.1?'<div class="ex-warning">部分路面尚待核对，已分段显示。</div>':''}
       <div class="ex-message" role="status" data-error="${!!error}">${clean(info)}</div>
       </div>
       <div class="ex-actions">${p.category==='公交站'?
        button('walk','walk','到站步行',true)+button('busTable','bus','查看公交',true)+(active?button('clear','close','清除导航',true):button('route','route','导航至站台',true))+button('fly','camera','航拍',true):
        (id&&!entry?'':(active?button('clear','close','清除导航',true):button('route','route','设为目的地',true))+button('walk','walk',id?'步行到楼前':'步行',true))+button('fly','camera','航拍',true)+button('god','plane',entry?'飞到楼前':'飞到此处',true)}</div>`
    card.scrollTop=0
    measureSheet()
  }
  function ensureVisible(p:POI){
    const [x,y]=project(view,p),a=viewport()
    if(x<a.left+42||x>a.right-42||y<a.top+42||y>a.bottom-42)center(p.x,p.z,view.k)
  }
  // An address search frames the new neighbourhood independently of the
  // previous zoom. A large complex needs room for its actual street entrance.
  function scaleFor(p:POI){
    const vp=viewport(),across=Math.min(vp.width,vp.height)
    const radius=p.kind==='place'&&p.index!==undefined?expansionPlaces[p.index]?.radius??0:0
    const entry=Math.hypot(p.door[0]-p.x,p.door[1]-p.z)
    const span=isFront(p)?145:p.kind==='site'?(p.index===3?1100:720):
      p.kind==='place'?Math.max(560,radius*4):p.kind==='street'?460:340
    const cap=isFront(p)?3.8:p.kind==='old'?1.65:p.kind==='street'?1.35:1.04
    return Math.min(cap,across/Math.max(span,entry*3.4))
  }
  function focusShape(p:POI){
    const id=buildingID(p)
    if(id){
      const b=sceneData.building(id)
      fit(range([...b.rings.flat(),...(b.link?.path??[])]))
    }else{
      const points=streetLines.get(p.streetId??'')??[]
      if(points.length)fit(range([...points,p.door]))
      else center(p.x,p.z,scaleFor(p))
    }
  }
  function inspect(p:POI|undefined,focus=true){
    chosen=p;error='';expand(false);search.blur()
    showCard()
    for(const row of list.querySelectorAll<HTMLElement>('[data-row]'))row.classList.toggle('ex-active',results[Number(row.dataset.row)]===p)
    if(p&&(buildingID(p)||focus&&p.kind==='street'&&p.streetId))focusShape(p)
    else if(focus&&p)center(p.x,p.z,scaleFor(p))
    else if(p)ensureVisible(p)
    repaint()
  }
  function appendRows(){
    const p=options.live(),end=group==='公交'?results.length:Math.min(shown+50,results.length)
    let html=''
    for(;shown<end;shown++){
      const r=results[shown]
      html+=`<button type="button" data-row="${shown}" data-id="${clean(buildingID(r)||r.streetId||r.id)}" class="${chosen===r?'ex-active':''}" title="${clean(r.name)}">${badge(r)}<div><strong>${clean(r.name)}</strong><small>${clean([r.category,r.town||r.district].filter(Boolean).join(' · '))}</small></div><span>${distance(Math.hypot(r.x-p.x,r.z-p.z))}</span>${icon('arrow')}</button>`
    }
    list.insertAdjacentHTML('beforeend',html)
  }
  function filter(){
    const q=normalize(search.value),live=options.live()
    const bus=group==='公交'
    get('.ex-transit').hidden=!bus
    if(!bus)busLine=busGroup=''
    for(const el of modal.querySelectorAll<HTMLElement>('[data-network]'))el.setAttribute('aria-pressed',String(el.dataset.network===(busGroup||'全网')))
    for(const el of modal.querySelectorAll<HTMLElement>('[data-line]')){
      el.hidden=!!busGroup&&el.dataset.section!==busGroup
      el.setAttribute('aria-pressed',String(el.dataset.line===busLine))
    }
    search.placeholder=bus?'搜索站名、景点或线路':'搜索地标、街道或楼栋 ID'
    const line=lines.find(l=>l.id===busLine)
    const filtered=bus?new Set(lines.filter(l=>matchesLine(l,busLine||busGroup)).flatMap(l=>l.stops)):undefined
    const raw=search.value.trim()
    const byId=bus?undefined:map.directory.get(raw.replace(/^building:/,''))??indexedStreets.get(raw.replace(/^street:/,''))
    const matches=select.value==='受检楼栋'?reviewRows.filter(p=>!q||normalize(p.id+p.name+p.town).includes(q)).map(p=>({p})):
      records.filter(({p,words})=>bus?p.category==='公交站'&&filtered!.has(p.name)&&words.includes(q):
       p.category!=='公交站'&&(group==='全部'||category(p)===group)&&(!select.value||p.category===select.value||
        select.value==='复核街段'&&p.kind==='street'&&reviewedStreets.has(p.streetId??'')||
        select.value==='推估跨水路面'&&p.kind==='street'&&!!crossingsFor(p.streetId??''))&&(!q||words.includes(q)))
    const order=(p:POI)=>{
      if(line)return line.stops.indexOf(p.name)
      const base=Math.hypot(p.x-live.x,p.z-live.z)
      if(q){
        const name=normalize(p.name)
        return base+(name===q?-1e7:normalize(p.name.split('·')[0])===q?-5e6:name.startsWith(q)?-2e6:name.includes(q)?-1e6:0)
      }
      return base+(group!=='全部'?0:p.kind==='street'?1e5:isFront(p)?800:0)
    }
    results=cluster??(byId?[byId]:matches.map(({p})=>({p,d:order(p)})).sort((a,b)=>a.d-b.d).map(row=>row.p))
    allowed=cluster||q||select.value||group!=='全部'?new Set(results):undefined
    get('.ex-heading span').textContent=cluster?'重叠地点':q?'搜索结果':line?line.id+(line.loop?' · 单向环线':' · 往'+line.towards[0]):select.value|| (bus?(busGroup||'全网')+'站点':group==='全部'?'附近地点':group)
    get('.ex-heading small').textContent=results.length.toLocaleString('zh-CN')+' 处'
    get('[data-action="erase"]').hidden=!search.value&&!cluster
    for(const el of modal.querySelectorAll<HTMLElement>('[data-group]'))el.setAttribute('aria-pressed',String(el.dataset.group===group))
    get('.ex-filter').classList.toggle('ex-active',!!select.value)
    list.replaceChildren();list.scrollTop=0;shown=0;appendRows()
    if(!results.length)list.innerHTML='<div class="ex-empty">没有匹配地点<br><button data-action="reset">清空筛选</button></div>'
    repaint()
  }
  function reset(){
    cluster=undefined;group='全部';select.value=search.value=''
    inspect(undefined);filter()
  }
  function showBus(name?:string,line='',section=''){
    group='公交';cluster=undefined;select.value=search.value='';busLine=line;busGroup=section
    inspect(undefined);filter()
    const point=results.find(p=>p.name===name)
    if(point){inspect(point);return}
    expand(!mobile.matches)
    const box:Pair[]=results.map(p=>[p.x,p.z])
    for(const route of lines)if(matchesLine(route,line||section)){
      const stops=routeStops(route)
      for(let j=1;j<stops.length;j++)box.push(...viaPoints(stops[j-1],stops[j]))
    }
    if(box.length)fit(range(box))
  }
  function previewRoute(p:POI,result:PathResult){
    error=result.ok?'':result.reason||'此处暂无可通行的路线'
    status();showCard()
    if(result.ok){
      const live=options.live()
      let l=Math.min(p.x,live.x),r=Math.max(p.x,live.x),t=Math.min(p.z,live.z),b=Math.max(p.z,live.z)
      const id=buildingID(p)
      const geometry=id?[...result.path,...(sceneData.rings.get(id)??[]).flat()]:result.path
      for(const [x,z] of geometry){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,z);b=Math.max(b,z)}
      fit([l,t,r,b])
    }else ensureVisible(p)
    repaint()
  }
  function hide(){
    if(modal.open)modal.close()
    clearTimeout(longPress);pointers.clear()
    if(frame)cancelAnimationFrame(frame)
    frame=0
  }
  function close(){hide();options.close()}
  function open(){
    if(modal.open)return
    modal.showModal();canvas.focus({preventScroll:true})
    reset();status();resize()
    const {waypoint,route}=options.live()
    if(waypoint){if(waypoint.category==='公交站')showBus(waypoint.name);inspect(waypoint);if(route)previewRoute(waypoint,route)}
    else locate()
  }
  function action(name:string){
    const p=chosen
    switch(name){
      case 'exit':close();break
      case 'busTable':close();options.bus.browse(p?.category==='公交站'?p.name:undefined);break
      case 'fold':expand(!modal.classList.contains('ex-expanded'));break
      case 'erase':case 'reset':reset();expand(true);break
      case 'back':inspect(undefined);if(cluster)reset();break
      case 'in':zoom(1.65);break
      case 'out':zoom(1/1.65);break
      case 'fit':reset();fit(map.world);break
      case 'locate':inspect(undefined);locate();break
      case 'routeTo':{
        const {waypoint,route}=options.live()
        if(waypoint){inspect(waypoint);if(route)previewRoute(waypoint,route)}
        break
      }
      case 'clear':options.clear();error='';status();showCard();if(p)ensureVisible(p);repaint();break
      case 'route':if(p)previewRoute(p,options.select(p));break
      case 'walk':case 'fly':case 'god':
        if(p){
          const entry=sceneData.links.get(buildingID(p))?.path[0]
          close()
          if(name==='god')options.god(entry?{...p,x:entry[0],z:entry[1]}:p)
          else options.visit(p,name)
        }
        break
      case 'cityTab':case 'streetTab':case 'rideTab':case 'atlasTab':
        close();document.getElementById(name)?.click();break
    }
  }
  modal.addEventListener('click',e=>{
    const el=(e.target as Element).closest('button')
    if(!el)return
    if(el.dataset.span!==undefined&&chosen?.streetId){
      const span=crossingsFor(chosen.streetId)?.spans[Number(el.dataset.span)]
      if(span){
        const [l,t,r,b]=range(span.points)
        fit([l-42,t-42,r+42,b+42])
      }
      return
    }
    if(el.dataset.network){
      get('.ex-bus-lines').scrollTop=0
      showBus(undefined,'',el.dataset.network==='全网'?'':el.dataset.network)
    }
    else if(el.dataset.line)showBus(undefined,busLine===el.dataset.line?'':el.dataset.line,busGroup)
    else if(el.dataset.action)action(el.dataset.action)
    else if(el.dataset.row!==undefined)inspect(results[+el.dataset.row])
    else if(el.dataset.group){
      if(el.dataset.group==='公交'){showBus();return}
      group=el.dataset.group;cluster=undefined;select.value='';inspect(undefined);expand(true);filter()
    }
  })
  list.onscroll=()=>{if(list.scrollTop+list.clientHeight>list.scrollHeight-130&&shown<results.length)appendRows()}
  search.onfocus=()=>{expand(true)}
  search.oninput=()=>{cluster=undefined;chosen=undefined;showCard();expand(true);filter()}
  select.onchange=()=>{cluster=undefined;group='全部';inspect(undefined);expand(true);filter()}
  modal.oncancel=e=>{e.preventDefault();close()}
  modal.onkeydown=e=>{
    e.stopPropagation()
    if(e.isComposing)return
    if(e.key==='Escape'){e.preventDefault();close();return}
    if(e.target===search){
      if(e.key==='Enter'&&results.length){e.preventDefault();inspect(results[0])}
      return
    }
    if(e.target===select)return
    if(e.code==='KeyM'&&!e.repeat){e.preventDefault();close();return}
    if(e.key==='+'||e.key==='=')zoom(1.55)
    if(e.key==='-')zoom(1/1.55)
    if(e.key==='Home')action('locate')
    if(e.key.startsWith('Arrow')){
      e.preventDefault()
      view.x+=(Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft'))*70/view.k
      view.z+=(Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp'))*70/view.k
      repaint()
    }
  }
  const pointers=new Map<number,Pair>()
  let origin:Pair=[0,0],drag=false,longPress=0,lastPin=-Infinity
  function pin(x:number,y:number){
    const [a,b]=unproject(view,x,y)
    const p:POI={id:'pin:'+a.toFixed(2)+','+b.toFixed(2),name:'自定义路标',category:'路标',district:'',town:'',
      x:a,z:b,kind:'street',door:[a,b],description:'已标记地图位置，可选择导航或从空中查看。'}
    drag=true;lastPin=performance.now();inspect(p,false)
    previewRoute(p,options.select(p))
  }
  canvas.oncontextmenu=e=>{
    e.preventDefault();clearTimeout(longPress)
    if(performance.now()-lastPin>400)pin(e.clientX,e.clientY)
  }
  canvas.onwheel=e=>{
    e.preventDefault();zoom(Math.exp(-Math.max(-220,Math.min(220,e.deltaY*(e.deltaMode?18:1)))*.0024),e.clientX,e.clientY)
  }
  canvas.onpointerdown=e=>{
    if(e.button!==0)return
    canvas.setPointerCapture(e.pointerId)
    origin=[e.clientX,e.clientY];pointers.set(e.pointerId,origin)
    clearTimeout(longPress);drag=pointers.size>1
    if(!drag&&e.pointerType!=='mouse')longPress=window.setTimeout(()=>pin(...origin),560)
  }
  canvas.onpointermove=e=>{
    const prev=pointers.get(e.pointerId),x=e.clientX,y=e.clientY
    if(!prev){canvas.style.cursor=map.pick(view,x,y).length?'pointer':'grab';return}
    if(!drag&&Math.hypot(x-origin[0],y-origin[1])<5)return
    drag=true;clearTimeout(longPress);canvas.style.cursor='grabbing'
    const other=[...pointers].find(([id])=>id!==e.pointerId)?.[1]
    if(other){
      const d=Math.hypot(other[0]-prev[0],other[1]-prev[1])
      if(d>1)zoom(Math.hypot(other[0]-x,other[1]-y)/d,(prev[0]+other[0])/2,(prev[1]+other[1])/2)
    }
    const scale=view.k*(other?2:1)
    view.x-=(x-prev[0])/scale;view.z-=(y-prev[1])/scale
    pointers.set(e.pointerId,[x,y]);repaint()
  }
  canvas.onpointercancel=e=>{clearTimeout(longPress);pointers.delete(e.pointerId);drag=true}
  canvas.onpointerup=e=>{
    clearTimeout(longPress);canvas.style.cursor='grab'
    if(!pointers.delete(e.pointerId)||drag)return
    const hits=map.pick(view,e.clientX,e.clientY)
    if(hits.length<2){
      const point=hits[0]
      inspect(point,false)
      return
    }
    const x=hits.reduce((sum,p)=>sum+p.x,0)/hits.length,z=hits.reduce((sum,p)=>sum+p.z,0)/hits.length
    if(hits.some(p=>buildingID(p))||view.k>=maxScale*.98||hits.every(p=>Math.hypot(p.x-x,p.z-z)<1)){
      inspect(undefined);cluster=hits;filter();expand(true)
    }else center(x,z,view.k*2.65)
  }
  new ResizeObserver(resize).observe(canvas)
  new ResizeObserver(()=>{
    if(!modal.open||!mobile.matches)return
    measureSheet()
    if(chosen&&!modal.classList.contains('ex-expanded'))ensureVisible(chosen)
    repaint()
  }).observe(rail)
  // Expose detached snapshots for in-game and offline checks. Navigation,
  // flight, and walking still require the ordinary UI actions.
  const audit={
    summary:()=>structuredClone({...sceneData.summary(),pois:options.pois.length,streets:indexedStreets.size,
      menu:points.length,missingStreets:[...reviewedStreets].filter(id=>!indexedStreets.has(id))}),
    reviewIDs:()=>({buildings:[...reviewed],streets:[...reviewedStreets]}),
    building:(id:string)=>structuredClone(sceneData.building(id)),
    street:(id:string)=>{
      const info=streetChange(id),displayed=map.streetPaint(id),crossing=crossingsFor(id)
      return structuredClone({id,...(info??{}),reviewed:reviewedStreets.has(id),displayed,
        crossings:crossing?.spans??[],wetMeters:crossing?.wetMeters??0,waterName:crossing?.waterName,notice:crossing?.notice,
        originalMeters:polyLength(info?.originalPoints??[]),overlay:info?.changed?'walking-detour':'street',
        currentMeters:polyLength(info?.points??[]),displayedMeters:displayed.reduce((n,path)=>n+polyLength(path),0)})
    },
    road:(id:string)=>structuredClone(sceneData.indexedRoads.get(id)??[]),
    visible:()=>structuredClone({...map.visibleIDs(),view:{...view},selected:chosen??null,open:modal.open}),
    toScreen:(x:number,z:number)=>project(view,{x,z}),
    atScreen:(x:number,y:number)=>structuredClone(map.pick(view,x,y)),
    focus:(id:string)=>{
      const p=map.directory.get(id)??indexedStreets.get(id)??points.find(p=>p.id===id)
      if(!p||!modal.open)return false
      if(search.value||cluster||group!=='全部'||select.value)reset()
      inspect(p)
      if(frame)cancelAnimationFrame(frame)
      draw();return true
    }
  }
  Object.assign(window,{quanzhouMap:audit})
  return {open,hide,showBus,isOpen:()=>modal.open,radar:map.radar,audit}
}
