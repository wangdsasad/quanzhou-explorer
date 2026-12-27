import {villageStops} from './villageStops'
import {villageAccess,villageMatch} from './villageAccess'
import {icon} from '../explorerIcons'
import {lines,lineGroup,serviceName,type BusLine} from './routes'
import {nearby} from './stationInfo'
import {alightAt,linesAt, stopNames, trips, type Trip} from './planner'
import {busIcon, stationArt} from './panelArt'
import './panel.css'

type Actions={
  terms:ReadonlyMap<string,string>
  close:()=>void
  ride:(trip:Trip,local:boolean)=>void
  navigate:(name:string)=>void
  locate:(name:string)=>void
}
type Options={station?:string;focus?:string;transfer?:Trip;nearest?:string}
type Tab='stops'|'lines'

const highlights=['钟楼','西湖公园','闽台缘博物馆','清源山风景区','开元寺西门','蟳埔菜市','五店市东（石鼓庙）',
  '晋江动车站','泉州晋江国际机场','福厦高铁泉州南站','深沪中心渔港','塘东','金交椅山窑址',
  '福厦高铁泉州东站','泉州仙公山','洛伽寺','崇武公交站','南安客运中心站','华美村','泉港行政中心',
  '泉州行政中心','福厦高铁泉港站','峰尾诚峰一级渔港码头',
  '蔡氏古民居建筑群','南安石井泉金客运码头',
  '石狮服装城客运站','古浮村',
  '市井十洲城','梧林传统村落','衙口风景区','梅山汽车站','九都镇政府','虹山乡政府','小岞美术馆',
  '清濛唐厝村','泉州开发区管委会',
  '玉沙湾公园','龟山湾旅游区','东桥镇政府','鸿山公交站','中国水暖城','眉山乡政府','英都中学','泉港植物园',
  '崇武古城风景区','大岞惠女民俗风情园','石湖港（六胜塔公园）','石渔村（林銮渡）',
  '泉州木偶剧院','侨乡体育馆','圣墓','眉山家风记忆馆','东埔路口','龙西','福林村',
  '南安北站','一中江北校区','彭林村文化广场','天山村委会','杏田村','刘林村','沙溪村',
  '九日山','洪濑汽车站','洪梅镇政府','乐峰街','向阳乡政府','码头镇政府','东田镇政府','翔云镇政府',
  '洛阳桥（桥南）','泉州博物馆','福厦铁路泉州站','关帝庙','安平桥公园','泉州华侨历史博物馆']
const rank=(s:string)=>highlights.includes(s)?highlights.indexOf(s):highlights.length
const normalize=(s:string)=>s.toLowerCase().replace(/[\s·（）()]/g,'')
const count=(trip:Trip)=>trip.reduce((sum,leg)=>sum+1+leg.via.length,0)
const transferText=(trip:Trip)=>trip.length===1?'直达':`换乘 ${trip.length-1} 次`
const tripId=(trip:Trip)=>trip.map(leg=>leg.line.id+leg.to).join('/')
const badge=(line:BusLine)=>`<b class="bp-badge" style="--bus-color:${line.color}">${line.id}</b>`
const nameBlock=(s:string)=>`<span class="bp-name"><strong>${s}</strong>${nearby[s]?`<small>${nearby[s]}</small>`:''}</span>`
const lineRow=(line:BusLine,attr:string)=>`<button type="button" ${attr}>
    ${badge(line)}<span class="bp-name"><strong>${line.stops[0]}${line.loop?' 单向环线':' ⇄ '+line.stops.at(-1)}</strong>
    <small>${serviceName(line)} · 游戏内 ${line.stops.length} 站</small></span>${icon('arrow')}</button>`

function journey(trip:Trip){
  const compact=count(trip)+trip.length>6
  return `<div class="bp-journey">
    ${trip.map((leg,i)=>`<div class="bp-leg" style="--bus-color:${leg.line.color}">
      <div class="bp-point"><strong>${leg.from}</strong><span>${i?'换乘':'上车'}</span></div>
      <div class="bp-direction">${badge(leg.line)}<span>往 ${leg.towards}</span></div>
      ${leg.via.length?`<details ${compact?'':'open'}>
        <summary>沿途 ${leg.via.length} 站可选 ${icon('down')}</summary>
        ${leg.via.map(name=>`<button type="button" class="bp-via" data-via="${name}" data-leg="${i}"><span>${name}</span><em>在此下车</em></button>`).join('')}
      </details>`:''}</div>`).join('')}
    <div class="bp-point bp-arrival">${nameBlock(trip.at(-1)!.to)}<span>下车</span></div>
  </div>`
}

export function createBusPanel(actions:Actions){
  const stationsText=(s:string)=>normalize(s+'|'+(actions.terms.get(s)??'').replaceAll('·','|'))
  const modal=document.createElement('dialog')
  modal.id='busPanel'
  modal.setAttribute('aria-label','泉州公交')
  modal.innerHTML=`<div class="bp-hero">
      ${stationArt}
      <div class="bp-brand">${busIcon} 泉州公交 <span>QUANZHOU BUS</span></div>
      <div class="bp-title" tabindex="-1"></div>
      <button type="button" data-bus-action="close" aria-label="关闭公交面板" title="关闭 · Esc">${icon('close')}</button>
    </div>
    <div class="bp-body">
      <div class="bp-directory">
        <div class="bp-tabs">
          <button type="button" data-bus-tab="stops"></button>
          <button type="button" data-bus-tab="lines"></button>
        </div>
        <div class="bp-search">${icon('search')}<input type="search" autocomplete="off" spellcheck="false" enterkeyhint="search">
          <button type="button" data-bus-action="erase" aria-label="清空搜索" hidden>${icon('close')}</button>
        </div>
        <div class="bp-list" aria-label="查询结果"></div>
      </div>
      <div class="bp-side">
        <div class="bp-detail"></div>
        <div class="bp-actions"></div>
      </div>
    </div>`
  document.body.append(modal)
  const get=<T extends HTMLElement=HTMLElement>(s:string)=>modal.querySelector<T>(s)!
  const title=get('.bp-title'),input=get<HTMLInputElement>('input'),list=get('.bp-list')
  const detail=get('.bp-detail'),bar=get('.bp-actions')
  const tabStops=get('[data-bus-tab=stops]'),tabLines=get('[data-bus-tab=lines]')
  let station='',selected='',line:BusLine|undefined,reversed=false,tab:Tab='stops',choice=0
  let recommended:Trip|undefined,available:BusLine[]=[],names:string[]=[]
  const itineraries=new Map<string,Trip[]>()

  function open(opt:Options){
    station=opt.station??''
    available=station?linesAt(station):lines
    recommended=opt.transfer?.[0]?.from===station?opt.transfer:undefined
    names=stopNames.filter(s=>s!==station)
    itineraries.clear()
    if(station){
      for(const name of names)itineraries.set(name,trips(station,name))
      if(recommended){
        const to=recommended.at(-1)!.to
        itineraries.set(to,[recommended,...(itineraries.get(to)??[]).filter(t=>tripId(t)!==tripId(recommended!))])
      }
    }
    const changes=(name:string)=>itineraries.get(name)?.[0]?.length??Infinity
    names.sort((a,b)=>changes(a)-changes(b)||rank(a)-rank(b))
    const nearest=!station&&opt.nearest&&names.includes(opt.nearest)?opt.nearest:''
    if(nearest){names.splice(names.indexOf(nearest),1);names.unshift(nearest)}
    const target=recommended?.at(-1)?.to||opt.focus||nearest
    selected=target&&names.includes(target)?target:names[0]
    line=available[0]
    title.innerHTML=station?`<strong>${station}</strong><span>上车站</span>${villageAccess.has(station)?'<button type="button" data-bus-action="village"><span>村口步行 ↗</span></button>':''}`
      :nearest?`<button type="button" data-bus-near="${nearest}"><span>最近站</span><strong>${nearest}</strong>${icon('arrow')}</button>`
      :`<strong>全城公交</strong><span>${lines.length} 条线 · ${names.length} 站</span>`
    tabStops.textContent=station?'选择目的地':'公交站点'
    tabLines.textContent=(station?'本站线路':'全部线路')+' · '+available.length
    if(!modal.open)modal.showModal()
    title.focus({preventScroll:true})
    setTab('stops')
  }

  function setTab(next:Tab){
    tab=next
    const stops=tab==='stops'
    tabStops.setAttribute('aria-pressed',String(stops))
    tabLines.setAttribute('aria-pressed',String(!stops))
    input.value=''
    input.placeholder=stops?'搜索站名或景点':'搜索线路或沿途站'
    input.setAttribute('aria-label',input.placeholder)
    list.scrollTop=0
    renderList()
  }

  function stopRow(s:string){
    const plans=itineraries.get(s)
    const info=!plans?`${linesAt(s).length} 条线路`:plans[0]?transferText(plans[0]):'暂不可达'
    return `<button type="button" data-bus-stop="${s}">
      ${nameBlock(s)}<span class="bp-meta">${info}</span>${icon('arrow')}</button>`
  }

  function renderList(){
    const q=normalize(input.value)
    const exact=q&&available.find(l=>normalize(l.id)===q||normalize(l.id)===q+'路')
    get('[data-bus-action=erase]').hidden=!input.value
    const score=(s:string)=>normalize(s)===q?0:villageMatch(s,q)?1:2
    const matches=tab==='stops'?names.filter(s=>stationsText(s).includes(q)):[]
    if(q)matches.sort((a,b)=>score(a)-score(b))
    list.innerHTML=tab==='stops'
      ?matches.map(stopRow).join('')
      :available.filter(l=>exact?l===exact:normalize(l.id+lineGroup(l)+(l.regions??[]).join(' ')+serviceName(l)).includes(q)||l.stops.some(s=>stationsText(s).includes(q)))
        .map(l=>lineRow(l,`data-bus-line="${l.id}"`)).join('')
    if(!list.childElementCount){
      list.innerHTML='<div class="bp-empty">没有匹配的结果</div>'
      detail.innerHTML='<div class="bp-empty">请换个关键词试试</div>'
      bar.hidden=true
      return
    }
    const current=Array.from(list.children).find(b=>tab==='stops'?b.getAttribute('data-bus-stop')===selected:
      b.getAttribute('data-bus-line')===line?.id)
    choose((q&&matches.length&&score(matches[0])<2?list.firstElementChild:current??list.firstElementChild) as HTMLElement)
  }

  function choose(button:HTMLElement){
    const {busStop,busLine}=button.dataset
    if(busStop){
      selected=busStop
      choice=0
    }else{
      line=available.find(l=>l.id===busLine)
      reversed=!!station&&station===line?.stops.at(-1)
    }
    for(const b of list.children)b.setAttribute('aria-pressed',String(b===button))
    button.scrollIntoView({block:'nearest'})
    renderDetail()
  }

  function routeDiagram(l:BusLine){
    const origin=Math.max(0,l.stops.indexOf(station))
    const stops=l.loop?[...l.stops.slice(origin),...l.stops.slice(0,origin)]:reversed?[...l.stops].reverse():l.stops
    return `<div class="bp-detail-top">
        <div class="bp-direction">${badge(l)}<span>${l.loop?'单向环线':'往 '+l.towards[reversed?1:0]}</span></div>
        ${l.loop?'':'<button type="button" data-bus-action="reverse"><span>⇄</span> 换向</button>'}
      </div>
      <div class="bp-note">${l.loop?'沿站序循环，末站后回到'+stops[0]:
        l.stops.some(n=>villageStops.has(n))?'虚线段仅供乘车，村口站往返共用，回程请回原站台':
        l.id==='东田山乡接驳'?'游戏村镇接驳，西坑、格头、雪峰三村可直达南安客运中心站':
        l.service==='游戏快线'?'游戏自设快线，只停所列大站，可任选一站下车':
        l.service==='跨区客运'?'取材自跨区客运，站点按游戏地图选取':
        l.service==='游戏接驳'?'游戏内街区接驳，可在标注线路的站点换乘':
        l.service==='旅游专线'?'取材自特色专线，游戏内全天双向开放':
        l.service==='城乡客运'?'取材自南安城乡客运，沿途停靠站按游戏地图设置':
        station?'选择下车站查看乘车方案':'选择站点查看位置与换乘线路'}</div>
      <div class="bp-diagram" style="--bus-color:${l.color}">
        ${stops.map(s=>{
          const others=linesAt(s).filter(other=>other!==l)
          return `<button type="button" data-bus-node="${s}" ${s===station?'disabled':''}>
            <strong>${s}</strong>${s===station?'<em>本站</em>':''}
            ${others.length?`<span class="bp-connect" aria-label="可以换乘">${others.map(badge).join('')}</span>`:''}</button>`
        }).join('')}
      </div>`
  }

  function renderDetail(){
    detail.scrollTop=0
    bar.hidden=tab==='lines'
    if(tab==='lines'){
      detail.innerHTML=routeDiagram(line!)
      return
    }
    const locate=`<button type="button" data-bus-action="locate">${icon('map')} 地图定位</button>`
    if(!station){
      detail.innerHTML=`<div class="bp-place">${icon('pin')}${nameBlock(selected)}</div>
        <div class="bp-heading">途经线路<small>到站后可乘车</small></div>
        <div class="bp-routes">${linesAt(selected).map(l=>lineRow(l,`data-bus-open="${l.id}"`)).join('')}</div>`
      bar.innerHTML=locate+`<button type="button" data-bus-action="navigate">${icon('walk')} 步行导航</button>`
      return
    }
    const plans=itineraries.get(selected)!,trip=plans[choice]
    if(!trip){
      detail.innerHTML='<div class="bp-empty">本站暂时无法前往</div>'
      bar.innerHTML=locate
      return
    }
    const resume=trip===recommended
    detail.innerHTML=`<div class="bp-heading${trip.length>=3?' bp-multi':''}"><span>${resume?'继续行程':'乘车方案'}</span><strong>${selected}</strong><small>${transferText(trip)} · 共 ${count(trip)} 站</small></div>
      ${plans.length>1?`<div class="bp-options">
        <select aria-label="选择乘车方案">${plans.map((plan,i)=>`<option value="${i}" ${i===choice?'selected':''}>${plan.map(l=>l.line.id).join(' → ')}${plan.length>1?' · '+plan.slice(0,-1).map(l=>l.to).join('、')+'换乘':''}</option>`).join('')}</select>
        <div class="bp-choices">${plans.map((plan,i)=>`<button type="button" data-bus-choice="${i}" aria-pressed="${i===choice}"
        title="${plan.map(l=>l.line.id+'至'+l.to).join('，')}">
        <span>${plan.map(l=>badge(l.line)).join(icon('arrow'))}</span>
        ${plan.length>1?`<small>${plan.slice(0,-1).map(l=>l.to).join('、')}换乘</small>`:''}
      </button>`).join('')}</div></div>`:''}
      ${journey(trip)}`
    const local=trip[0].via.length?`<button type="button" data-bus-action="local" title="本段每站开门，等你决定是否下车">逐站停靠</button>`:''
    bar.innerHTML=locate+local+`<button type="button" data-bus-action="ride">${busIcon} ${resume?'继续乘车':'确认乘车'}</button>`
  }

  function close(){
    if(modal.open)modal.close()
    itineraries.clear()
    recommended=undefined
  }

  modal.addEventListener('cancel',e=>{e.preventDefault();actions.close()})
  modal.addEventListener('click',e=>{
    if(e.target===modal){
      const r=modal.getBoundingClientRect()
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)actions.close()
      return
    }
    const b=(e.target as Element).closest('button')
    if(!b)return
    const {busAction,busTab,busStop,busLine,busNode,busOpen,busChoice,busNear}=b.dataset
    if(busTab)setTab(busTab as Tab)
    else if(busNear){selected=busNear;setTab('stops')}
    else if(busStop||busLine)choose(b)
    else if(busOpen){
      line=available.find(l=>l.id===busOpen)
      setTab('lines')
    }else if(busNode){
      selected=busNode
      setTab('stops')
      const i=itineraries.get(selected)?.findIndex(t=>t[0].line.id===line!.id)
      if(i!==undefined&&i>0){choice=i;renderDetail()}
    }else if(b.dataset.via){
      const short=alightAt(itineraries.get(selected)![choice],Number(b.dataset.leg),b.dataset.via)
      selected=b.dataset.via
      // Keep the exact itinerary the player clicked, even if another service is shorter.
      itineraries.set(selected,[short,...trips(station,selected).filter(t=>tripId(t)!==tripId(short))])
      setTab('stops')
      get('[data-bus-action=ride]').focus({preventScroll:true})
    }else if(busChoice!==undefined){
      choice=Number(busChoice)
      renderDetail()
      get(`[data-bus-choice="${choice}"]`).focus({preventScroll:true})
    }else switch(busAction){
      case 'village':actions.locate(station);break
      case 'reverse':
        reversed=!reversed;renderDetail()
        get('[data-bus-action=reverse]').focus({preventScroll:true});break
      case 'erase':input.value='';renderList();input.focus();break
      case 'close':actions.close();break
      case 'locate':actions.locate(selected);break
      case 'navigate':actions.navigate(selected);break
      case 'local':
      case 'ride':{
        const trip=itineraries.get(selected)?.[choice]
        if(trip)actions.ride(trip,busAction==='local')
      }
    }
  })
  input.addEventListener('input',renderList)
  detail.addEventListener('change',e=>{
    if(e.target instanceof HTMLSelectElement){
      choice=Number(e.target.value)
      renderDetail()
      get('select').focus({preventScroll:true})
    }
  })

  // The game forwards keydown here while the dialog is open. Native button
  // activation, Tab order, IME composition and typing remain browser-managed.
  function key(e:KeyboardEvent){
    if(!modal.open||e.isComposing||e.keyCode===229)return
    if(e.key==='Escape'){e.preventDefault();actions.close();return}
    const active=document.activeElement
    if(active instanceof HTMLSelectElement||e.ctrlKey||e.metaKey||e.altKey)return
    const selectedButton=list.querySelector<HTMLButtonElement>('[aria-pressed=true]')
    if(!selectedButton)return
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      const down=e.key==='ArrowDown'
      const isNode=active?.hasAttribute('data-bus-node')
      const buttons=Array.from(modal.querySelectorAll<HTMLButtonElement>(isNode?'[data-bus-node]:enabled':'.bp-list button'))
      const i=buttons.indexOf((isNode?active:selectedButton) as HTMLButtonElement)
      const next=buttons[Math.min(buttons.length-1,Math.max(0,i+(down?1:-1)))]
      e.preventDefault()
      if(!isNode)choose(next)
      if(active!==input)next.focus()
    }else if(e.key==='Enter'&&(active===input||active===title||active===selectedButton)){
      e.preventDefault()
      if(e.repeat)return
      if(tab==='lines')detail.querySelector<HTMLButtonElement>('[data-bus-node]:enabled')?.focus()
      else bar.querySelector<HTMLButtonElement>('[data-bus-action=ride],[data-bus-action=navigate]')?.focus()
    }
  }
  return {open,close,key}
}
