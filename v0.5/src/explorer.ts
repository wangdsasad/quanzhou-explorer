import {villageAccess,villageMatch} from './transit/villageAccess'
import {villageStops} from './transit/villageStops'
import {streetById} from './streets'
import type {ExplorerOptions,POI,PathResult} from './explorerTypes'
import type {Pair} from './geometry'
import {cartography,project,unproject,type View} from './explorerMap'
import {color,icon,isFront,symbol,type Icon} from './explorerIcons'
import {expansionPlaces} from './expansion'
import {pavementPaint,crossingCoverage,crossingAnchor,isStreamSpan,streamNotice,compactName,buildingID,crossingsFor,polyLength,range,reviewed,reviewedStreets,sceneData} from './explorerScene'
import {streetChange} from './streets'
import {placesByTown,envelope,districtSpots,townSpots,shortDistrict,stageNames,unnamed,norm as normalize,terms,townKey,type Town,type RegionSpot} from './explorerTowns'
import {journey,ferryExtent,transport} from './explorerTransport'
import {islandStreet,reworkByID,reworkBuildings,reworkCategories,reworkStreets,type ReviewCategory} from './explorerRework'
import './explorer.css'
import {footageBuildings,footageView} from '../expansion/footage'
import {footageDirectory} from './explorerFootage'
import {lines,lineGroups,matchesLine} from './transit/routes'
import {busNetwork,type BusNetwork} from './explorerBus'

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
const clean=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const button=(id:string,glyph:Icon,title:string,show=false)=>`<button type="button" data-action="${id}" title="${title}" aria-label="${title}">${icon(glyph)}${show?title:''}</button>`
const badge=(p:POI)=>`<i class="ex-icon" style="--ex-color:${color(p)}">${icon(symbol(p))}</i>`
const location=(p:POI)=>[p.district,p.town].filter(Boolean).join(' · ')
const category=(p:POI)=>p.kind==='street'?'街段':isFront(p)?'立面':'地标'

export function createExplorer(options:ExplorerOptions){
  const points=catalogue(options),map=cartography({...options,pois:points})
  const places=placesByTown(options.corridors)
  // Stops share the walking UI with streets, but must not affect town counts.
  const busRecords=options.bus.points.map(p=>({p,words:normalize([p.name,p.town,p.district,p.searchTerms,p.category].join('|').replaceAll('·','|'))}))
  const busGroups=['全网',...lineGroups]
  const records=points.map(p=>{
    const crossing=p.kind==='street'&&p.streetId?crossingsFor(p.streetId):undefined
    const words=normalize([p.district,p.town,p.name,p.searchTerms??'',shortDistrict(p.district),p.category,category(p),p.streetId??'',p.id,
      p.streetId&&islandStreet(p.streetId)?'离岛 渡运 游戏渡船 '+(transport.routeFor(p.streetId)?.name??''):'',crossing?.waterName??'',crossing?.notice??'',crossing?.spans.map(s=>[s.id,s.roadId,s.water,s.road].join(' ')).join(' ')??''].join(' '))
    return {p,words,town:places.byKey.get(townKey(p))}
  })
  const streetLines=new Map(options.corridors.map(c=>[c.id,c.points]))
  const reviewRows=[...reviewed].map(id=>map.directory.get(id)).filter((p):p is POI=>!!p)
  const indexedStreets=new Map(points.filter(p=>p.kind==='street'&&p.streetId).map(p=>[p.streetId!,p]))
  const streetHints=new Map<string,string>()
  const groupsByName=new Map<string,POI[]>()
  for(const p of indexedStreets.values()){
    if(unnamed(p.name))continue
    const key=townKey(p)+'/'+p.name
    const rows=groupsByName.get(key)??[]
    rows.push(p);groupsByName.set(key,rows)
  }
  for(const rows of groupsByName.values()){
    if(rows.length<2)continue
    const xs=rows.map(p=>p.x),zs=rows.map(p=>p.z)
    const horizontal=Math.max(...xs)-Math.min(...xs)>=Math.max(...zs)-Math.min(...zs)
    rows.sort((a,b)=>horizontal?a.x-b.x:a.z-b.z)
    rows.forEach((r,i)=>streetHints.set(r.streetId!,rows.length===2?(horizontal?['西侧入口','东侧入口']:['北侧入口','南侧入口'])[i]:(horizontal?'西起':'北起')+'第 '+(i+1)+' 处入口'))
  }
  groupsByName.clear()
  const basis=new Map<string,string>()
  const proofIDs=new Set(footageBuildings.map(b=>b.buildingId))
  for(const c of options.corridors)for(const b of c.buildings)if(proofIDs.has(b.id))basis.set(b.id,b.basis)
  const evidence=footageDirectory(points,indexedStreets,map.directory.get,basis)
  const verified=evidence.summary()
  const filming=()=>select.value==='实拍复核'
  let filmKind='',filmArea=''
  const rework=[...reworkByID].flatMap(([id,tag],index)=>{
    const p=map.directory.get(id)??indexedStreets.get(id)
    if(!p)return []
    return [{id,p,index,tag,words:normalize([tag,townKey(p),p.name,shortDistrict(p.district),id,tag==='渡运'?'离岛 渡船':''].join(' '))}]
  })
  const reworkByPoint=new Map(rework.map(r=>[r.p.id,r]))
  let issue:ReviewCategory='全部'
  const checking=()=>select.value==='返工复核'
  const modal=document.createElement('dialog')
  modal.id='explorer'
  modal.setAttribute('aria-label','泉州地图')
  modal.innerHTML=`
    <canvas id="explorerMap" tabindex="0" aria-label="泉州互动地图，可用方向键平移，加减键缩放"></canvas>
    <div class="ex-rail">
      <div class="ex-header">
        <svg class="ex-emblem" viewBox="0 0 42 42" aria-hidden="true"><path d="M3 33h36M7 29h28M11 25v-5m5 5v-5m10 5v-5m5 5v-5M4 18q9 0 17-8 8 8 17 8H4ZM12 12l9-6 9 6M21 3v4M5 24l5-3m27 3-5-3M18 29v-6h6v6M12 37h18"/></svg>
        <div><strong>泉州地图</strong><small>QUANZHOU</small></div>
        ${button('towns','map','百镇总览',true)}
        ${button('fold','down','展开或收起地点列表')}
      </div>
      <div class="ex-search">${icon('search')}<input type="search" enterkeyhint="search" placeholder="搜索区县、镇街、路名或地标" aria-label="搜索地点" autocomplete="off" spellcheck="false">${button('erase','close','清空搜索')}</div>
      <div class="ex-tabs">${['全部','地标','立面','街段','公交'].map(s=>`<button type="button" data-group="${s}">${s}</button>`).join('')}
        <label class="ex-filter" title="按类别筛选">${icon('filter')}<select aria-label="地点类别"><option value="">所有类别</option><option value="实拍复核">实拍复核</option><option value="返工复核">返工复核</option><option value="受检楼栋">受检楼栋</option><option value="复核街段">复核街段</option><option value="推估跨水路面">推估跨水路面</option>${sceneData.streamSpans.length?'<option value="推估过水路面">窄溪 · 推估过水路面</option>':''}${[...new Set(points.map(p=>p.category))].map(s=>`<option>${clean(s)}</option>`).join('')}</select></label>
      </div>
      <div class="ex-transit" hidden>
        <div>${lines.length} 条线路 · ${busRecords.length} 站 · 示意图${button('busTable','bus','站序表',true)}</div>
        <nav aria-label="公交类型">${busGroups.map(n=>`<button data-network="${clean(n)}">${clean(n)}</button>`).join('')}</nav>
        <div class="ex-bus-lines">${lines.map(l=>`<button data-line="${clean(l.id)}" title="${clean(l.id+' · '+l.stops[0]+' → '+l.stops.at(-1))}" style="--line:${l.color}">${clean(l.id)}</button>`).join('')}</div>
      </div>
      <div class="ex-films" hidden><select aria-label="实拍地区">${['','丰泽区','鲤城区','晋江市'].map(a=>`<option value="${a}">${a||'三地全部'}</option>`).join('')}</select>
        ${['','街段','单栋'].map(k=>`<button data-film-kind="${k}">${k==='单栋'?'楼体/局部':k||'全部'}</button>`).join('')}${button('reset','close','退出实拍复核')}</div>
      <div class="ex-review" hidden>${reworkCategories.map(t=>`<button data-issue="${t}">${t}</button>`).join('')}${button('reset','close','退出复核')}</div>
      <div class="ex-stages" hidden>${['全部',...stageNames].map((name,i)=>`<button type="button" data-stage="${i-1}">${name}</button>`).join('')}</div>
      <div class="ex-local" hidden></div>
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
  const films=get('.ex-films'),filmSelect=get<HTMLSelectElement>('.ex-films select')
  const rail=get('.ex-rail'),list=get('.ex-list'),card=get('.ex-card'),gps=get('.ex-gps')
  const mobile=matchMedia('(max-width: 720px) and (orientation: portrait), (max-width: 600px)')
  const view:View={x:0,z:0,w:1,h:1,k:1}
  let chosen:POI|undefined,group='全部',allowed:Set<POI>|undefined
  const transit=get('.ex-transit')
  let network:BusNetwork|undefined,busLine='',busGroup=''
  let results:POI[]=[],shown=0,frame=0,dpr=1,minScale=.006,error=''
  let cluster:POI[]|undefined,framedSpan='',focusedPart:Pair[]|undefined
  const maxScale=12
  const stages=get('.ex-stages'),local=get('.ex-local'),tabs=get('.ex-tabs')
  let browse=false,stage=-1,district='',town:Town|undefined,houses=false
  let towns=places.rows,matchesTown:Town[]=[]
  const allDistricts=districtSpots(places.rows),allTowns=townSpots(places.rows)
  let districts=allDistricts,pins=allTowns
  function spots(){
    if(network||chosen||cluster||town||filming()||view.k>.085)return
    if(browse)return !district&&view.k<.013&&towns.length>12&&districts.length>1?districts:pins
    if(allowed&&buildingID(allowed.values().next().value))return
    if(!allowed||allowed.size>500)return view.k<.013?allDistricts:view.k<.045?allTowns:undefined
  }
  function draw(){
    frame=0
    if(!modal.open)return
    g.setTransform(dpr,0,0,dpr,0,0)
    const avoid=Array.from(modal.querySelectorAll<HTMLElement>('.ex-rail,.ex-exit,.ex-tools,.ex-bottom,.ex-gps:not([hidden])'),el=>{
      const b=el.getBoundingClientRect()
      return [b.left-5,b.top-5,b.right+5,b.bottom+5] as [number,number,number,number]
    })
    const featured=town&&!chosen&&!houses&&!search.value&&!cluster?indexedStreets.get(town.entryId):undefined
    map.draw(g,view,options.live(),chosen,allowed,avoid,spots(),featured,select.value==='推估过水路面',filming(),p=>evidence.get(p)?.title,network)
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
    if(changed&&chosen&&focusedPart){showPart(focusedPart);return}
    if(changed&&chosen&&framedSpan&&frameCrossing(framedSpan))return
    if(changed&&chosen){
      const live=options.live()
      if(live.waypoint?.id===chosen.id&&live.route?.ok)previewRoute(chosen,live.route)
      else if(buildingID(chosen)||chosen.streetId&&chosen.kind==='street')focusShape(chosen)
      else center(chosen.x,chosen.z,Math.min(view.k,scaleFor(chosen)))
    }else if(changed&&network)fitBus()
    else if(changed&&(town||browse)&&!chosen)fit(town?.bounds??(towns.length?envelope(towns):map.world))
    else center(x,z,view.k)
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
    const {waypoint:p,route,ferry}=options.live()
    gps.hidden=!p&&!ferry
    get('.ex-gps span').textContent=ferry?(ferry.phase==='arrived'?'已靠岸':ferry.phase==='boarding'?'登船中':ferry.phase==='leaving'?'下船中':'渡运中')+' · '+(transport.byID(ferry.id)?.name??ferry.id)+(ferry.progress===undefined?'':' '+Math.round(ferry.progress*100)+'%'):p?(route?.ok?(route.ferries?.length?'步行 + 渡运 · ':'GPS · ')+distance(route.distance):'路标')+'　'+(unnamed(p.name)&&p.town?p.town+' · ':'')+compactName(p.name):''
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
    const roadID=p.streetId??entry?.streetId??''
    const service=transport.routeFor(roadID)??(p.category==='渡口'?transport.byID(p.id.split(':')[1]):undefined)
    const island=islandStreet(roadID)||(places.streets.get(roadID) as {island?:boolean}|undefined)?.island
    const legs=active&&live.route?.ok&&live.route.ferries?.length?journey(live.route):[]
    const layers=transport.layersFor(roadID),links=transport.linksFor(roadID)
    const review=checking()?reworkByPoint.get(p.id):undefined
    const film=evidence.get(p)
    const at=review||filming()&&film?results.findIndex(r=>r.id===p.id):-1
    card.dataset.onboard=String(!!live.ferry)
    card.dataset.ferries=String(legs.filter(l=>l.mode==='ferry').length)
    card.dataset.review=review?.id??''
    card.dataset.layers=layers.map(s=>s.id).join(' ')
    const note=detour?.reason||p.description||''
    const detail=island?'离岛街段，与大陆陆路不通。'+(service?'请通过游戏渡运接续。':'')+note.replace(/^离岛街段，未核实大陆步行连接。/,''):
      (town&&town.entryId===p.streetId?(town.verified?'钟楼至入口已在游戏内核验。':'钟楼至入口陆路待核。'):'')+note
    const metres=(path:Pair[])=>Math.round(polyLength(path)).toLocaleString('zh-CN')+' 米'
    const street=p.kind==='street'&&p.streetId?p.streetId:''
    const station=p.category==='公交站'
    const villages=station&&Math.hypot(live.x-p.x,live.z-p.z)<80?villageAccess.get(p.name)??[]:[]
    const crossing=crossingsFor(street)
    const wet=(n:number)=>Number(n.toFixed(3))+' 米'
    card.dataset.stream=String(!!crossing?.stream)
    card.dataset.crossingCount=String(crossing?.spans.length??0)
    card.dataset.wetMeters=String(crossing?.wetMeters??0)
    const displayed=street?map.streetPaint(street):[]
    const gap=street?polyLength(streetLines.get(street)??[])-displayed.reduce((n,row)=>n+polyLength(row),0):0
    card.dataset.buildingId=id
    card.dataset.streetId=p.streetId??''
    card.dataset.linked=String(!!entry)
    card.classList.toggle('ex-detour-card',!!detour)
    const ferryHelp=live.ferry?(live.ferry.phase==='arrived'?'停靠完成，按 B 或点「下船」继续步行。':'正在渡运，靠岸后按 B 或点「下船」。'):'步行至码头，按 B 或点「登船」。青色虚线为游戏渡运，含上下船距离。'
    const info=error||(active&&live.route?.ok?(street?'导航至入口 ':'沿路 ')+distance(live.route.distance):(street?'距入口直线 ':'直线 ')+distance(Math.hypot(p.x-live.x,p.z-live.z)))
    const sourceName=compactName(p.name)!==p.name?p.name.split(/·|\s/).at(-1):''
    card.innerHTML=`<div class="ex-title">${badge(p)}<div><strong>${clean(film?.title??compactName(p.name))}</strong><small>${clean(film?film.scope+' · '+[film.district,film.town].filter(Boolean).join(' · '):meta)}</small></div>${button('back','close','取消选择')}</div>
       ${at>=0?`<div class="ex-stepper">${button('prevTarget','back','上一处')}<span>${clean(review?.tag??film?.scope??'')} · ${at+1} / ${results.length}</span>${button('nextTarget','arrow','下一处')}</div>`:''}
       <div class="ex-details">
       ${legs.length?`<section class="ex-journey">
        <div><b>步行 + 游戏渡运</b>${button('routeTo','fit','全程',true)}</div>
        ${legs.map((leg,i)=>`<button data-leg="${i}" data-mode="${leg.mode}">${icon(leg.mode==='walk'?'walk':'ferry')}<span>${clean(leg.label)}</span><b>${distance(leg.distance)}</b>${icon('arrow')}</button>`).join('')}
        <small>${ferryHelp}</small>
       </section>`:service?`<button data-service="${clean(service.id)}">${icon('ferry')}<span>${clean(service.name)}<small>查看双向航线 · 游戏推估</small></span>${icon('arrow')}</button>`:''}
       ${legs.length?'<details class="ex-more"><summary>地点与接路信息</summary>':''}
       ${film?.kind==='单栋'&&!live.ferry&&footageView(film.id)?`<button class="ex-view-facade" data-action="viewFootage" data-facade="${clean(film.id)}">${icon('camera')}看立面<small>M 回地图 · V / Esc 退出</small></button>`:''}
       ${film?evidence.card(film,filming()&&!legs.length):''}
       ${layers.map((s,i)=>`<button data-layer="${i}">${icon('bridge')}${clean(s.title)} · 游戏推估 · ${distance(polyLength(s.path))}${icon('target')}</button>`).join('')}
       ${links.length&&reworkByID.has(roadID)?'<button data-action="connections">'+icon('street')+'查看接路步道 · 游戏推估'+icon('target')+'</button>':''}
       ${id?'<code class="ex-building-id">'+clean(id)+'</code>':sourceName?'<code class="ex-building-id">道路编号 '+clean(sourceName)+'</code>':''}
       ${detour?`<div class="ex-detour"><div>街段原线<strong>${metres(detour.originalPoints)}</strong></div><div>步行绕行<strong>${metres(detour.points)}</strong></div></div>
       <div class="ex-detour-key">沿已有道路与铺装步行</div>`:''}
       ${crossing?`<div class="ex-crossing"><strong>${crossing.waterName?crossing.waterName+' · ':''}跨水${crossing.spans.length>1?'合计':''} ${wet(crossing.wetMeters)}</strong>
         <div>${crossing.notice}</div>
         <div class="ex-spans">${crossing.spans.map((s,i)=>`<button type="button" data-span="${i}" data-crossing="${clean(s.id)}" title="定位跨水路面">${icon('target')}${crossing.spans.length>1?'第 '+(i+1)+' 处 · '+wet(s.wetMeters):'查看跨水位置'}</button>`).join('')}</div>
         ${crossing.stream?crossing.spans.flatMap(s=>s.streets.filter(id=>id!==street&&indexedStreets.has(id)).map(id=>`<button type="button" data-bank="${clean(id)}">查看对岸街段${icon('arrow')}</button>`)).join(''):''}
       </div>`:''}
       <p>${clean(film?detail.replace('非实拍。','未核部分为示意。'):detail||'')}</p>
       ${entry?'<div class="ex-key"><span>楼前入口</span><span>道路接点</span></div>':''}
       ${gap>.1?'<div class="ex-warning">部分路面尚待核对，已分段显示。</div>':''}
       ${legs.length?'</details>':''}
       <div class="ex-message" role="status" data-error="${!!error}">${clean(info)}</div>
       </div>
       ${active&&live.route?.ok?'<div class="ex-route-note">游戏导航含推估步道，仅供漫游。</div>':''}
       <div class="ex-actions">${station?
        villages.map(({village},i)=>button('village'+i,'route','步行去'+village,true)).join('')+
        button('walk','walk','到站步行',true)+button('busTable','bus','查看公交',true)+(active?button('clear','close','清除导航',true):button('route','route','导航至站台',true))+button('fly','camera','航拍',true):
        (id&&!entry?'':(active?button('clear','close','清除导航',true):button('route','route',service&&island?'步行 + 渡运':'设为目的地',true))+button('walk','walk',id?'步行到楼前':island?'直接到入口':'步行',true))+button('fly','camera','航拍',true)+button('god','plane',entry?'飞到楼前':'飞到此处',true)}</div>`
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
    if(p.category==='公交站'&&villageStops.has(p.name)||p.category==='村口'&&[...villageStops.values()].some(c=>c.gate[0]===p.x&&c.gate[1]===p.z))
      return Math.min(8,across/68)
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
    if(p&&browse){browse=false;reset()}
    focusedPart=undefined;framedSpan='';chosen=p;error='';expand(false);search.blur()
    showCard()
    for(const row of list.querySelectorAll<HTMLElement>('[data-row]'))row.classList.toggle('ex-active',results[Number(row.dataset.row)]===p)
    if(p&&(buildingID(p)||focus&&p.kind==='street'&&p.streetId))focusShape(p)
    else if(focus&&p)center(p.x,p.z,scaleFor(p))
    else if(p)ensureVisible(p)
    repaint()
  }
  function appendRows(){
    const p=options.live(),end=network?results.length:Math.min(shown+50,results.length)
    let html=''
    for(;shown<end;shown++){
      const r=results[shown]
      const id=r.streetId??'',metres=places.lengths.get(id)
      const film=filming()?evidence.get(r):undefined
      const hint=r.kind==='street'&&streetHints.get(id)
      const name=film?.title??compactName(r.name)
      const road=id||sceneData.links.get(buildingID(r))?.streetId
      const island=road&&(islandStreet(road)||(places.streets.get(road) as {island?:boolean}|undefined)?.island)
      const review=checking()?reworkByPoint.get(r.id):undefined
      const wet=id&&crossingsFor(id)?.stream
      const sub=[island?(transport.routeFor(road!)?'离岛 · 游戏渡运':'离岛 · 陆路不通'):r.town||r.district,metres!=null?distance(metres):r.category].filter(Boolean)
      if(wet)sub.splice(1,sub.length-1,'窄溪 · 推估过水')
      if(r.kind==='street'&&town&&!wet){
        const c=places.streets.get(id)
        if(c?.buildings.length)sub.push(c.buildings.length+' 栋')
      }
      if(review){
        sub.splice(0,sub.length,...[r.town,review.tag,id?distance(metres??0):buildingID(r)].filter(Boolean))
      }
      if(film)sub.splice(0,sub.length,film.district,film.town,film.scope)
      if(hint&&(!film||name===r.name))sub.unshift(hint)
      const bearing=town?Math.atan2(r.x-town.x,town.z-r.z)*4/Math.PI:0
      const localDistance=town?Math.hypot(r.x-town.x,r.z-town.z):0
      const relative=localDistance<1?(town?.verified?'推荐入口':'街段入口'):['北','东北','东','东南','南','西南','西','西北'][(Math.round(bearing)+8)%8]+' '+distance(localDistance)
      html+=`<button type="button" data-row="${shown}" data-id="${clean(film?.id||buildingID(r)||r.streetId||r.id)}" class="${chosen===r?'ex-active':''}" title="${clean(film?.title??r.name)}">${badge(r)}<div><strong>${clean(name)}</strong><small>${clean(sub.join(' · '))}</small></div><span>${film?film.frames.length+' 帧':review?'#'+String(review.index+1).padStart(3,'0'):town?relative:distance(Math.hypot(r.x-p.x,r.z-p.z))}</span>${icon('arrow')}</button>`
    }
    list.insertAdjacentHTML('beforeend',html)
  }
  const townButton=(t:Town)=>`<button data-town="${clean(t.key)}" title="${clean(t.key)} · ${t.streets} 段${t.estimated?' · 归属推估':''}"><b>${clean(t.town)}${t.estimated?'<sup>＊</sup>':''}</b><small>${t.streets}</small></button>`
  const empty='<div class="ex-empty">没有匹配地点<br><button data-action="reset">清空筛选</button></div>'
  function fitBus(){
    if(!network)return
    const path:Pair[]=search.value&&results.length&&results.length<network.stops.size?results.map(p=>[p.x,p.z]):network.extent()
    if(path.length===1)center(...path[0],.8)
    else if(path.length)fit(range(path))
  }
  function showBus(name?:string,line='',section='',query=''){
    town=undefined;browse=houses=false;stage=-1;district=''
    cluster=undefined;group='公交';select.value='';search.value=query
    busLine=line;busGroup=section
    inspect(undefined);filter()
    const point=name&&results.find(p=>p.name===name)
    if(point){inspect(point);return}
    expand(!mobile.matches||!line||!!query);fitBus()
  }
  function showBrowser(filter:string){
    transit.hidden=group!=='公交'
    modal.classList.toggle('ex-bus',!transit.hidden)
    if(transit.hidden){network=undefined;busLine=busGroup=''}
    else{
      if(network?.filter!==filter)network=busNetwork(options.bus.points,filter)
      for(const el of transit.querySelectorAll<HTMLElement>('[data-network]'))el.setAttribute('aria-pressed',String(el.dataset.network===(busGroup||'全网')))
      transit.querySelectorAll<HTMLElement>('[data-line]').forEach((el,i)=>{
        el.hidden=!matchesLine(lines[i],busGroup)
        el.setAttribute('aria-pressed',String(el.dataset.line===filter))
      })
    }
    const reviewBar=get('.ex-review')
    reviewBar.hidden=!checking()
    modal.classList.toggle('ex-checking',checking())
    for(const b of reviewBar.querySelectorAll<HTMLElement>('[data-issue]'))b.setAttribute('aria-pressed',String(b.dataset.issue===issue))
    films.hidden=!filming()
    modal.classList.toggle('ex-filming',filming())
    filmSelect.value=filmArea
    for(const b of films.querySelectorAll<HTMLElement>('[data-film-kind]'))b.setAttribute('aria-pressed',String(b.dataset.filmKind===filmKind))
    tabs.hidden=browse||!!town||checking()||filming();stages.hidden=!browse;local.hidden=!town
    modal.classList.toggle('ex-browse',browse)
    modal.classList.toggle('ex-in-town',!!town)
    get('[data-action="towns"]').setAttribute('aria-pressed',String(browse))
    search.placeholder=network?'搜索站名、景点或线路':filming()?'搜索镇街、路名、楼栋或片名':town?'在本镇街搜路名或楼栋 ID':browse?'搜索区县、镇街或路名':'搜索区县、镇街、路名或地标'
    if(town){
      const entry=places.streets.get(town.entryId)!
      const title=compactName(entry.name)
      local.innerHTML=`<div><button data-action="recenter">${icon('target')}<strong>${clean(town.town)}</strong><small>${shortDistrict(town.district)}</small></button>${button('reset','close','取消镇街筛选')}</div>
        <div><button data-action="roads" aria-pressed="${!houses}">街段 ${town.streets}</button>
        ${town.buildings?`<button data-action="houses" aria-pressed="${houses}">楼前 ${town.buildings}</button>`:''}
        </div>
        <div class="ex-start" data-verified="${town.verified}" data-entry="${clean(entry.id)}">
          <button data-action="entry" title="查看街段入口 · ${clean(entry.name)}">${icon('pin')}<span><small>${town.verified?'推荐入口 · 游戏可达':'街段入口 · 陆路待核'}</small><b>${clean(title)}</b></span></button>
          ${button('entryRoute','route','导航',true)}${button('entryGod','plane','飞行',true)}
        </div>`
    }
  }
  function listTowns(terms:string[]){
    const has=(s:string)=>terms.every(word=>s.includes(word))
    const roadTowns=new Set<Town>()
    if(terms.length)for(const r of records)if(r.town&&has(r.words))roadTowns.add(r.town)
    towns=places.rows.filter(t=>(stage<0||t.stage===stage)&&(!district||district===t.district)&&
      (has(normalize(t.key+shortDistrict(t.district)))||roadTowns.has(t)))
    districts=districtSpots(towns);pins=townSpots(towns)
    for(const el of stages.querySelectorAll<HTMLElement>('[data-stage]'))el.setAttribute('aria-pressed',String(Number(el.dataset.stage)===stage))
    const count=towns.reduce((n,t)=>n+t.streets,0)
    get('.ex-road-audit')?.remove()
    get('.ex-heading span').textContent=district?shortDistrict(district):'选择镇街'
    get('.ex-heading small').textContent=towns.length+' 镇街 · '+count.toLocaleString('zh-CN')+' 段'
    get('[data-action="erase"]').hidden=!search.value&&!district
    let html=`<div class="ex-note">${district?'<button data-action="allDistricts">← 所有区县</button>':''}数字为街段数，楼体含推估。${towns.some(t=>t.estimated)?'＊按聚落推定归属。':''}</div>`
    for(const spot of districts){
      html+=`<section class="ex-district"><button data-district="${clean(spot.towns[0].district)}">${clean(spot.towns[0].district)}<small>${spot.count} 镇街</small>${icon('arrow')}</button><div class="ex-grid">${spot.towns.map(townButton).join('')}</div></section>`
    }
    list.innerHTML=towns.length?html:empty
    results=[];shown=0;allowed=undefined
    if(stage>=0||district||terms.length){
      allowed=new Set()
      for(const t of towns)for(const id of t.streetIds){
        const p=indexedStreets.get(id)
        if(p)allowed.add(p)
      }
    }
    measureSheet();repaint()
  }
  function overview(step=-1,area=''){
    if(!modal.open||!Number.isInteger(step)||step< -1||step>3)return false
    stage=step;district=area;browse=true;town=undefined;houses=false
    cluster=undefined;group='全部';select.value=search.value=''
    inspect(undefined);expand(true);filter()
    if(towns.length)fit(envelope(towns))
    return !!towns.length
  }
  function focusTown(t:Town|undefined){
    if(!t||!modal.open)return false
    const query=search.value,parts=terms(query)
    const streetQuery=parts.filter(w=>!normalize(t.key+shortDistrict(t.district)).includes(w))
    const keep=browse&&streetQuery.length&&t.streetIds.some(id=>streetQuery.every(w=>normalize(places.streets.get(id)!.name).includes(w)))
    town=t;browse=false;houses=false;cluster=undefined;group='全部';select.value=''
    search.value=keep?streetQuery.join(' '):''
    inspect(undefined);filter();measureSheet();fit(t.bounds)
    return true
  }
  function visitSpot(spot:RegionSpot){
    if(spot.towns.length===1)focusTown(spot.towns[0])
    else overview(browse?stage:-1,spot.towns[0].district)
  }
  function filter(){
    const raw=search.value.trim(),q=normalize(raw),parts=terms(raw),live=options.live()
    const has=(s:string)=>parts.every(w=>s.includes(w))
    const byId=group==='公交'?undefined:map.directory.get(raw.replace(/^building:/,''))??indexedStreets.get(raw.replace(/^street:/,''))
    list.replaceChildren();list.scrollTop=0;shown=0;matchesTown=[]
    // Exact route searches show travel order. "4路" must not include "14路".
    const searched=q&&lines.find(l=>normalize(l.id)===q||normalize(l.id)===q+'路')
    const typedLine=searched&&matchesLine(searched,busGroup)?searched:undefined
    showBrowser(busLine||typedLine?.id||busGroup)
    if(browse){listTowns(parts);return}
    const line=network&&lines.find(l=>l.id===network?.filter)
    const stops=network?.stops
    const matches=stops?busRecords.filter(({p,words})=>stops.has(p.name)&&has(words)):
      filming()?evidence.items.filter(i=>(!filmArea||i.district===filmArea)&&(!filmKind||i.kind===filmKind)&&has(i.words)):checking()?rework.filter(r=>(issue==='全部'||r.tag===issue)&&has(r.words)):town&&houses?town.buildingIds.flatMap(id=>{
        const p=map.directory.get(id)
        return p&&has(normalize(id+p.name+p.town+p.district))?[{p}]:[]
      }):select.value==='受检楼栋'?reviewRows.filter(p=>!q||has(normalize(p.id+p.name+p.town))).map(p=>({p})):
      records.filter(({p,words,town:localTown})=>(!town||localTown===town&&p.kind==='street')&&
        (group==='全部'||category(p)===group)&&(!select.value||p.category===select.value||
        select.value==='复核街段'&&p.kind==='street'&&reviewedStreets.has(p.streetId??'')||
        select.value==='推估跨水路面'&&p.kind==='street'&&!!crossingsFor(p.streetId??'')||
        select.value==='推估过水路面'&&p.kind==='street'&&!!crossingsFor(p.streetId??'')?.stream)&&(!q||has(words)))
    const order=(p:POI)=>{
      if(line)return line.stops.indexOf(p.name)
      if(town&&!q&&!houses&&p.streetId===town.entryId)return -Infinity
      const base=Math.hypot(p.x-(town?.x??live.x),p.z-(town?.z??live.z))
      const street=p.kind==='street'
      const nameBias=street&&unnamed(p.name)?3e5:0
      if(q){
        const name=normalize(p.name)
        return base+nameBias+(name===q?-1e7:p.category==='公交站'&&villageMatch(p.name,q)?-8e6:normalize(p.name.split('·')[0])===q?-5e6:name.startsWith(q)?-2e6:name.includes(q)?-1e6:0)
      }
      return base+nameBias+(group!=='全部'?0:street?2e5:isFront(p)?800:0)
    }
    results=cluster??(checking()||filming()?matches.map(r=>r.p):byId&&(!town||townKey(byId)===town.key)?[byId]:matches.map(({p})=>({p,d:order(p)})).sort((a,b)=>a.d-b.d).map(row=>row.p))
    allowed=cluster||q||select.value||group!=='全部'||town?new Set(results):undefined
    get('.ex-road-audit')?.remove()
    get('.ex-heading span').textContent=cluster?'重叠地点':q?'搜索结果':town?houses?'楼前接路 · 推估':town.named+' 段有路名':select.value|| (group==='全部'?'附近地点':group)
    get('.ex-heading small').textContent=results.length.toLocaleString('zh-CN')+(town&&!houses?' 段':' 处')
    if(network){
      get('.ex-heading span').textContent=cluster?'重叠站点':line?line.id+(line.loop?' · 单向环线':' · 往'+line.towards[0]):(busGroup||'全网')+(q?' · 搜索结果':'站点')
      get('.ex-heading small').textContent=results.length+' 站'
    }
    if(filming()){
      const roads=results.filter(p=>evidence.get(p)?.kind==='街段')
      const attached=roads.filter(p=>evidence.get(p)?.scope==='仅楼体归属').length
      get('.ex-heading span').textContent=cluster?'重叠地点':'实拍复核'
      get('.ex-heading small').textContent='楼体/局部 '+(results.length-roads.length)+' 项'
      if(roads.length)get('.ex-heading').insertAdjacentHTML('beforeend',`<div class="ex-road-audit"><span>总关联 ${roads.length}</span><span>实见街段 ${roads.length-attached}</span><span>仅楼体归属 ${attached}</span></div>`)
    }
    if(select.value==='推估过水路面'){
      const spans=new Set(results.flatMap(p=>crossingsFor(p.streetId??'')?.spans.map(s=>s.id)??[]))
      get('.ex-heading span').textContent='窄溪过水'
      get('.ex-heading small').textContent=spans.size+' 处 · '+results.length+' 条关联街段'
      if(spans.size&&!q)fit(range([...spans].flatMap(id=>sceneData.spans.get(id)!.points)))
    }
    get('[data-action="erase"]').hidden=!search.value&&!cluster
    for(const el of modal.querySelectorAll<HTMLElement>('[data-group]'))el.setAttribute('aria-pressed',String(el.dataset.group===group))
    get('.ex-filter').classList.toggle('ex-active',!!select.value)
    if(q&&!town&&!cluster&&!select.value&&group==='全部'&&!byId){
      matchesTown=places.rows.filter(t=>has(normalize(t.key+shortDistrict(t.district))))
      if(matchesTown.length)list.innerHTML=`<div class="ex-grid ex-suggest">${matchesTown.slice(0,4).map(townButton).join('')}</div>${matchesTown.length>4?`<button data-action="moreTowns">查看 ${matchesTown.length} 个镇街 ${icon('arrow')}</button>`:''}`
    }
    const filmHits=q&&!town&&!cluster&&!select.value&&group==='全部'?evidence.items.filter(i=>has(i.words)):[]
    if(filmHits.length)list.insertAdjacentHTML('afterbegin',`<button class="ex-rework-link ex-film-entry" data-action="searchFootage">${icon('camera')}查看相关实拍<small>${filmHits.length} 项</small>${icon('arrow')}</button>`)
    const busHits=q&&!town&&!cluster&&!select.value&&group==='全部'?busRecords.filter(r=>typedLine?typedLine.stops.includes(r.p.name):has(r.words)):[]
    if(busHits.length)list.insertAdjacentHTML('afterbegin',`<button class="ex-rework-link" data-action="searchBus">${icon('bus')}查看相关公交<small>${busHits.length} 站</small>${icon('arrow')}</button>`)
    if(!town&&!q&&!cluster&&!select.value&&group==='全部')list.insertAdjacentHTML('beforeend',`<button class="ex-rework-link" data-action="rework">${icon('route')}返工复核<small>${reworkStreets.length} 段 · ${reworkBuildings.length} 栋</small>${icon('arrow')}</button><button class="ex-rework-link ex-film-entry" data-action="footage">${icon('camera')}实拍复核<small>实见 ${verified.visibleStreets} 段 · 楼体/局部 ${verified.buildings} 项</small>${icon('arrow')}</button>`)
    if(town&&!q&&!cluster)list.insertAdjacentHTML('beforeend',`<div class="ex-note">${town.estimated?'镇街按聚落位置推估。':''}${houses?'方位相对街段入口，楼前门位为推估。':'方位与距离以街段入口为准。'}</div>`)
    appendRows()
    if(!results.length&&!matchesTown.length&&!filmHits.length&&!busHits.length)list.innerHTML=network?'<div class="ex-empty">当前范围内未找到车站<br><button data-network="全网">查看全部公交</button></div>':filming()?'<div class="ex-empty">当前条件下暂无已核实拍<br><button data-action="footage">查看全部实拍</button></div>':empty
    measureSheet();repaint()
  }
  function reset(){
    town=undefined;issue='全部';browse=houses=false;district='';stage=-1
    cluster=undefined;group='全部';select.value=search.value=''
    inspect(undefined);filter()
  }
  function previewRoute(p:POI,result:PathResult){
    focusedPart=undefined;framedSpan=''
    error=result.ok?'':result.reason||'此处暂无可通行的路线'
    status();showCard()
    if(result.ok){
      const live=options.live()
      let l=Math.min(p.x,live.x),r=Math.max(p.x,live.x),t=Math.min(p.z,live.z),b=Math.max(p.z,live.z)
      const id=buildingID(p)
      const geometry=id?[...result.path,...(sceneData.rings.get(id)??[]).flat()]:result.path
      const include=([x,z]:Pair)=>{l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,z);b=Math.max(b,z)}
      geometry.forEach(include)
      for(const leg of result.ferries??[]){
        include(leg.from);include(leg.to);leg.water.forEach(include);leg.after.forEach(include)
      }
      fit([l,t,r,b])
    }else ensureVisible(p)
    repaint()
  }
  // Replacing the active card or list drops keyboard focus to document.body
  // in Chrome. Listen through that gap, only during this dialog's lifetime.
  function closeOnKey(e:KeyboardEvent){
    if(!modal.open||e.defaultPrevented||e.isComposing||e.keyCode===229)return
    if(e.key!=='Escape'){
      if(e.code!=='KeyM'||e.altKey||e.metaKey||e.ctrlKey)return
      if(e.target instanceof HTMLElement&&(e.target.isContentEditable||e.target.closest('input,textarea,select')))return
    }
    e.preventDefault()
    e.stopPropagation()
    if(!e.repeat)close()
  }
  function hide(){
    window.removeEventListener('keydown',closeOnKey,true)
    if(modal.open)modal.close()
    clearTimeout(longPress);pointers.clear()
    if(frame)cancelAnimationFrame(frame)
    frame=0
  }
  function close(){hide();options.close()}
  function open(){
    if(modal.open)return
    modal.showModal()
    window.addEventListener('keydown',closeOnKey,true)
    canvas.focus({preventScroll:true})
    reset();status();resize()
    const {waypoint,route}=options.live()
    if(waypoint){if(waypoint.category==='公交站')showBus(waypoint.name);inspect(waypoint);if(route)previewRoute(waypoint,route)}
    else if(options.live().ferry){
      const service=transport.byID(options.live().ferry!.id)
      if(service)showPart(ferryExtent(service))
      else locate()
    }else locate()
  }
  function showPart(path:Pair[]){
    if(!path.length)return
    framedSpan='';focusedPart=path
    const [l,t,r,b]=range(path)
    const pad=Math.max(32,Math.min(140,Math.max(r-l,b-t)*.08))
    fit([l-pad,t-pad,r+pad,b+pad])
  }
  function reviewTargets(tag:ReviewCategory='全部'){
    if(!modal.open||!reworkCategories.includes(tag))return false
    town=undefined;browse=houses=false;district='';stage=-1
    issue=tag;cluster=undefined;group='全部';search.value='';select.value='返工复核'
    inspect(undefined);expand(true);filter()
    if(results.length)fit(range(results.map(p=>p.door)))
    return true
  }
  function browseFootage(area='',kind='',query=''){
    if(!modal.open)return false
    town=undefined;browse=houses=false;district='';stage=-1
    cluster=undefined;group='全部';search.value=query;select.value='实拍复核'
    filmArea=area;filmKind=kind==='楼体/局部'?'单栋':kind
    inspect(undefined);expand(true);filter()
    if(results.length)fit(range(results.map(p=>[p.x,p.z] as Pair)))
    return true
  }
  function focusFootage(id:string){
    const item=evidence.byID.get(id)
    if(!item||!modal.open)return false
    if(!filming()||!results.includes(item.p))browseFootage(item.district,item.kind)
    const n=results.indexOf(item.p)
    if(n<0)return false
    while(shown<=n)appendRows()
    inspect(item.p)
    list.querySelector<HTMLElement>(`[data-row="${n}"]`)?.scrollIntoView({block:'nearest'})
    return true
  }
  function action(name:string){
    const p=chosen
    if(p?.category==='公交站'&&name.startsWith('village')){
      const target=villageAccess.get(p.name)?.[Number(name.slice(7))]
      if(!target)return
      const {ids,town,village}=target
      const entries=target.entrances?target.entrances.map(e=>typeof e==='string'?streetById(e)?.entry:e):
        ids.length?ids.map(id=>streetById(id)?.entry):[villageStops.get(p.name)?.gate]
      if(target.entrances&&entries.length>1){
        const {x,z}=options.live()
        entries.sort((a,b)=>Math.hypot(a![0]-x,a![1]-z)-Math.hypot(b![0]-x,b![1]-z))
      }
      for(const door of entries){
        if(!door)continue
        const result=options.select({id:'village:'+town+village,name:village+'入口',kind:'street',
          category:'村口',district:'南安市',town,x:door[0],z:door[1],door,description:'游戏内村居步行入口'})
        if(result.ok&&!result.ferries?.length&&result.distance<=800){close();return}
      }
      options.clear()
      error='此处到村口步行较远，请靠近下车站台后重试'
      showCard()
      return
    }
    switch(name){
      case 'exit':close();break
      case 'busTable':close();options.bus.browse(p?.category==='公交站'?p.name:undefined);break
      case 'searchBus':showBus(undefined,'','',search.value);break
      case 'rework':reviewTargets();break
      case 'footage':browseFootage();break
      case 'viewFootage':{
        const id=p&&evidence.get(p)?.id
        if(!id||options.live().ferry||!footageView(id))break
        close()
        document.dispatchEvent(new CustomEvent('viewFootage',{detail:{id,from:'map'}}))
        break
      }
      case 'searchFootage':browseFootage('','',search.value);break
      case 'nextTarget':case 'prevTarget':{
        const at=results.findIndex(row=>row.id===p?.id)
        if(at<0)return
        const next=(at+(name==='nextTarget'?1:-1)+results.length)%results.length
        while(shown<=next)appendRows()
        inspect(results[next])
        list.querySelector<HTMLElement>(`[data-row="${next}"]`)?.scrollIntoView({block:'nearest'})
        break
      }
      case 'connections':{
        const id=p?.streetId??''
        showPart(transport.linksFor(id).flatMap(s=>s.points))
        break
      }
      case 'fold':
        expand(!modal.classList.contains('ex-expanded'))
        if(!chosen&&network)fitBus()
        if(!chosen&&(town||browse)&&towns.length)fit(town?.bounds??envelope(towns))
        break
      case 'towns':if(browse){reset();locate()}else overview();break
      case 'moreTowns':{
        const query=search.value
        overview();search.value=query;filter()
        if(towns.length)fit(envelope(towns))
        break
      }
      case 'allDistricts':overview(stage);break
      case 'entry':case 'entryRoute':case 'entryGod':
        if(town){
          inspect(indexedStreets.get(town.entryId))
          if(name!=='entry')action(name==='entryRoute'?'route':'god')
        }
        break
      case 'recenter':if(town){inspect(undefined);fit(town.bounds)}break
      case 'roads':case 'houses':
        houses=name==='houses';cluster=undefined;search.value='';inspect(undefined);expand(true);filter()
        if(town)fit(town.bounds)
        break
      case 'erase':
        if(network){showBus(undefined,busLine,busGroup);break}
        if(filming()){browseFootage(filmArea,filmKind);break}
        if(checking()){reviewTargets(issue);break}
        if(browse){overview(stage);break}
        if(town){cluster=undefined;search.value='';inspect(undefined);expand(true);filter();break}
        reset();expand(true);break
      case 'reset':reset();expand(true);break
      case 'back':inspect(undefined);if(checking()||filming())expand(true);if(cluster){cluster=undefined;filter()}if(town)fit(town.bounds);if(network)fitBus();break
      case 'in':zoom(1.65);break
      case 'out':zoom(1/1.65);break
      case 'fit':if(network)showBus(undefined,busLine,busGroup);else{reset();fit(map.world)}break
      case 'locate':reset();locate();break
      case 'routeTo':{
        const {waypoint,route}=options.live()
        if(waypoint){if(waypoint.category==='公交站')showBus(waypoint.name);else if(network)reset();inspect(waypoint);if(route)previewRoute(waypoint,route)}
        else {
          const service=transport.byID(options.live().ferry?.id??'')
          if(service)showPart(ferryExtent(service))
        }
        break
      }
      case 'clear':options.clear();error='';status();showCard();if(p)ensureVisible(p);repaint();break
      case 'route':if(p)previewRoute(p,options.select(p));break
      case 'walk':case 'fly':case 'god':
        if(p){
          const entry=sceneData.links.get(buildingID(p))?.path[0]
          const film=evidence.get(p)
          const target=film?{...p,name:film.title}:p
          close()
          if(name==='god')options.god(entry?{...target,x:entry[0],z:entry[1]}:target)
          else options.visit(target,name)
        }
        break
      case 'cityTab':case 'streetTab':case 'rideTab':case 'atlasTab':
        close();document.getElementById(name)?.click();break
    }
  }
  function frameCrossing(id:string){
    const span=sceneData.spans.get(id)
    if(!span)return false
    focusedPart=undefined;framedSpan=id
    const [l,t,r,b]=range(span.points)
    fit([l-42,t-42,r+42,b+42])
    return true
  }
  function focusCrossing(id:string,streetId?:string){
    const span=sceneData.spans.get(id)
    if(!modal.open||!span||streetId&&!span.streets.includes(streetId))return false
    const p=indexedStreets.get(streetId??span.streets[0])
    if(!p)return false
    inspect(p)
    return frameCrossing(id)
  }
  modal.addEventListener('browseTowns',event=>{
    const {district,town}=(event as CustomEvent).detail
    if(town)focusTown(places.byKey.get(townKey({district,town})))
    else overview(-1,district)
  })
  modal.addEventListener('browseFootage',e=>{
    const detail=(e as CustomEvent).detail
    if(!detail?.id||!focusFootage(detail.id))browseFootage(detail?.district,detail?.kind)
  })
  filmSelect.onchange=()=>browseFootage(filmSelect.value,filmKind,search.value)
  modal.addEventListener('click',e=>{
    const el=(e.target as Element).closest('button')
    if(!el)return
    if(el.dataset.sourceId){focusFootage(el.dataset.sourceId);return}
    if(el.dataset.filmKind!==undefined){browseFootage(filmArea,el.dataset.filmKind,search.value);return}
    if(el.dataset.issue){reviewTargets(el.dataset.issue as ReviewCategory);return}
    if(el.dataset.service){
      const route=transport.byID(el.dataset.service)
      if(route)showPart(ferryExtent(route))
      return
    }
    if(el.dataset.leg!==undefined){
      const leg=journey(options.live().route)[Number(el.dataset.leg)]
      if(leg)showPart(leg.from&&leg.to?[leg.from,...leg.path,leg.to]:leg.path)
      return
    }
    if(el.dataset.layer!==undefined){
      const layer=transport.layersFor(chosen?.streetId??sceneData.links.get(buildingID(chosen))?.streetId??'')[Number(el.dataset.layer)]
      if(layer)showPart(layer.path)
      return
    }
    if(el.dataset.crossing){frameCrossing(el.dataset.crossing);return}
    if(el.dataset.bank){
      const point=indexedStreets.get(el.dataset.bank)
      if(point)inspect(point)
      return
    }
    if(el.dataset.network){
      get('.ex-bus-lines').scrollTop=0
      showBus(undefined,'',el.dataset.network==='全网'?'':el.dataset.network)
    }
    else if(el.dataset.line)showBus(undefined,busLine===el.dataset.line?'':el.dataset.line,busGroup)
    else if(el.dataset.action)action(el.dataset.action)
    else if(el.dataset.stage!==undefined)overview(+el.dataset.stage)
    else if(el.dataset.district)overview(stage,el.dataset.district)
    else if(el.dataset.town)focusTown(places.byKey.get(el.dataset.town))
    else if(el.dataset.row!==undefined)inspect(results[+el.dataset.row])
    else if(el.dataset.group){
      if(el.dataset.group==='公交'){showBus();return}
      group=el.dataset.group;cluster=undefined;select.value='';inspect(undefined);expand(true);filter()
    }
  })
  list.onscroll=()=>{if(list.scrollTop+list.clientHeight>list.scrollHeight-130&&shown<results.length)appendRows()}
  search.onfocus=()=>{expand(true)}
  search.oninput=()=>{
    cluster=undefined;chosen=undefined;showCard();expand(true);filter()
    if(network)fitBus()
    if(browse&&towns.length)fit(envelope(towns))
  }
  select.onchange=()=>{if(filming()){browseFootage();return}if(checking()){reviewTargets();return}cluster=undefined;group='全部';inspect(undefined);expand(true);filter()}
  modal.oncancel=e=>{e.preventDefault();close()}
  modal.onkeydown=e=>{
    // The next key may still target an outgoing map button in Chromium.
    if(!modal.open)return
    e.stopPropagation()
    if(e.isComposing)return
    if(e.target===search){
      if(e.key==='Enter'){
        e.preventDefault()
        if(!results.length&&list.querySelector('[data-action="searchFootage"]')){action('searchFootage');return}
        if(!results.length&&list.querySelector('[data-action="searchBus"]')){action('searchBus');return}
        if(browse&&towns.length)focusTown(towns[0])
        else if(matchesTown.length===1&&!results.some(p=>p.name===search.value))focusTown(matchesTown[0])
        else if(results.length)inspect(results[0])
      }
      return
    }
    if(e.target===select||e.target===filmSelect)return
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
    if(!prev){canvas.style.cursor=map.crossingAt(x,y)||map.regionAt(x,y)||map.pick(view,x,y).length?'pointer':'grab';return}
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
    const crossing=map.crossingAt(e.clientX,e.clientY)
    if(crossing){focusCrossing(crossing.id,crossing.street.streetId);return}
    const spot=map.regionAt(e.clientX,e.clientY)
    if(spot){visitSpot(spot);return}
    const picked=map.pick(view,e.clientX,e.clientY)
    const hits=filming()?[...new Set(picked.flatMap(p=>{
      const item=evidence.get(p)
      return item&&allowed?.has(item.p)?[item.p]:[]
    }))]:picked
    if(hits.length<2){
      const point=hits[0]
      inspect(point,false)
      return
    }
    const x=hits.reduce((sum,p)=>sum+p.x,0)/hits.length,z=hits.reduce((sum,p)=>sum+p.z,0)/hits.length
    if(hits.some(p=>buildingID(p))&&view.k>=1.25||view.k>=maxScale*.98||hits.every(p=>Math.hypot(p.x-x,p.z-z)<1)){
      if(browse)reset()
      inspect(undefined);cluster=hits;filter();expand(true)
    }else center(x,z,view.k*2.65)
  }
  new ResizeObserver(resize).observe(canvas)
  new ResizeObserver(()=>{
    if(!modal.open||!mobile.matches)return
    measureSheet()
    if(chosen&&!focusedPart&&!framedSpan&&!modal.classList.contains('ex-expanded'))ensureVisible(chosen)
    repaint()
  }).observe(rail)
  // Expose detached snapshots for in-game and offline checks. Navigation,
  // flight, and walking still require the ordinary UI actions.
  const audit={
    towns:()=>structuredClone(places.rows),
    town:(district:string,town:string)=>structuredClone(places.byKey.get(townKey({district,town}))??null),
    focusTown:(district:string,town:string)=>focusTown(places.byKey.get(townKey({district,town}))),
    overview:(stage=-1)=>overview(stage),
    summary:()=>structuredClone({...sceneData.summary(),rework:rework.length,missingRework:[...reworkByID.keys()].filter(id=>!map.directory.has(id)&&!indexedStreets.has(id)),ferries:transport.routes.length,layers:transport.layers.length,towns:places.rows.length,stages:[0,1,2,3].map(stage=>places.rows.filter(t=>t.stage===stage).length),pois:options.pois.length,streets:indexedStreets.size,
      menu:points.length,missingStreets:[...reviewedStreets].filter(id=>!indexedStreets.has(id))}),
    crossings:()=>structuredClone([...sceneData.spans.values()].map(s=>({...s,anchor:crossingAnchor(s),coverage:crossingCoverage(s),notice:isStreamSpan(s)?streamNotice:crossingsFor(s.streets[0])?.notice}))),
    focusCrossing,
    footage:()=>evidence.summary(),browseFootage,focusFootage,
    footageItem:(id:string)=>{const i=evidence.byID.get(id);return i&&structuredClone({id:i.id,kind:i.kind==='单栋'?'楼体/局部':'街段',scope:i.scope,view:footageView(id),applied:[...evidence.renderStatus(id)],district:i.district,town:i.town,title:i.title,source:i.source,frames:i.frames})},
    reworkIDs:()=>({streets:[...reworkStreets],buildings:[...reworkBuildings]}),
    rework:reviewTargets,
    connections:()=>transport.connections.map(r=>{
      const paths=pavementPaint(r)
      return {id:r.id,streets:r.streetIds.slice(),metres:polyLength(r.points),shown:paths.reduce((n,row)=>n+polyLength(row),0)}
    }),
    transport:()=>structuredClone({routes:transport.routes,layers:transport.layers,journey:journey(options.live().route),ferry:options.live().ferry??null}),
    reviewIDs:()=>({buildings:[...reviewed],streets:[...reviewedStreets]}),
    building:(id:string)=>structuredClone(sceneData.building(id)),
    street:(id:string)=>{
      const info=streetChange(id),displayed=map.streetPaint(id),crossing=crossingsFor(id)
      return structuredClone({id,...(info??{}),rework:reworkByID.get(id),connections:transport.linksFor(id),layers:transport.layersFor(id),ferryId:transport.routeFor(id)?.id,reviewed:reviewedStreets.has(id),displayed,
        crossings:crossing?.spans??[],wetMeters:crossing?.wetMeters??0,waterName:crossing?.waterName,notice:crossing?.notice,
        originalMeters:polyLength(info?.originalPoints??[]),overlay:info?.changed?'walking-detour':'street',
        currentMeters:polyLength(info?.points??[]),displayedMeters:displayed.reduce((n,path)=>n+polyLength(path),0)})
    },
    road:(id:string)=>structuredClone(sceneData.indexedRoads.get(id)??[]),
    visible:()=>structuredClone({...map.visibleIDs(),framedSpan,town:town?.key??null,browse,stage,district,view:{...view},selected:chosen??null,open:modal.open}),
    toScreen:(x:number,z:number)=>project(view,{x,z}),
    atScreen:(x:number,y:number)=>structuredClone(map.pick(view,x,y)),
    focus:(id:string)=>{
      const p=id.startsWith('bus:')?options.bus.points.find(p=>p.id===id):map.directory.get(id)??indexedStreets.get(id)??map.docks.find(d=>d.id===id)??points.find(p=>p.id===id)
      if(!p||!modal.open)return false
      if(p.category==='公交站')showBus(p.name)
      else{
        if(search.value||cluster||group!=='全部'||select.value||town||browse)reset()
        inspect(p)
      }
      if(frame)cancelAnimationFrame(frame)
      draw();return true
    }
  }
  Object.assign(window,{quanzhouMap:audit})
  return {open,hide,showBus,isOpen:()=>modal.open,radar:map.radar,audit}
}
