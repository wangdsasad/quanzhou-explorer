import './fieldGuide.css'
import {icon} from './explorerIcons'

type EntryMode='street'|'ride'|'car'|'air'|'photo'|'props'|'actions'
type Group=[heading:string,...bindings:[action:string,keys:string][]]
type Chapter={
  id:EntryMode|'bus'|'duel'
  label:string
  symbol:string
  title:string
  tip:string
  groups:[Group,Group]
}

const symbol=(path:string)=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${path}"/></svg>`
const chapters:Chapter[]=[
  {
    id:'street',label:'步行漫游',symbol:icon('walk'),title:'漫步古城',
    tip:'接到西街来信后，先去茶铺取信，再送到开元寺山门。右上角菜单可换装、拿道具或试驾。',
    groups:[
      ['步行与视角',['移动，也可用方向键','W A S D'],['缓步 / 慢跑 / 奔跑','Z / Q / Shift'],['跳跃或跨过低栏','空格'],['骑车或下车','E'],['环顾 / 回正','拖动 / 双击'],['切换 / 微调镜头距离','T / 滚轮']],
      ['地图与环境',['搜索地点、导航或直达','M'],['在地图上设路标','右键 / 长按'],['切换时段 / 晴雨','N / B'],['开关游戏音效','K'],['隐藏或恢复界面','U'],['无骑行导航时回钟楼','R']]
    ]
  },
  {
    id:'ride',label:'骑行导航',symbol:icon('bike'),title:'骑往闽台缘博物馆',
    tip:'从钟楼沿箭头出发。巡航时可转向或刹车接管车辆。实地骑行请遵守现场规定。',
    groups:[
      ['骑行操作',['加速','W'],['左转 / 右转','A / D'],['刹车，按住倒车','S'],['手刹','空格'],['骑车或停车下车','E'],['切换跟随距离','T']],
      ['路线与巡航',['查看分段里程','M → 骑行'],['沿路线或西街开关巡航','F'],['骑行导航中回正镜头','R'],['结束骑行导航','导航栏 ×'],['自设路标后手动骑行','W A S D'],['到馆后切换航拍','G']]
    ]
  },
  {
    id:'car',label:'轿车试驾',symbol:symbol('M4 10 6 5h12l2 5M4 10h16l2 3v5H2v-5zM5 18v2m14-2v2M5 14h2m10 0h2'),
    title:'开车逛东街',tip:'W 可到 60 km/h，Shift + W 可到 100 km/h。前进和倒车直接切换，按住反方向键即可。地图路线按步行规划。',
    groups:[
      ['行驶与转向',['前进 / 深踩油门','W / Shift + W'],['左转 / 右转','A / D'],['刹车，按住倒车','S'],['急刹','空格'],['低速挪车','Z + W 或 S'],['切换跟随距离','T']],
      ['停车与试驾',['停车下车，再按取消','E'],['站在车门旁上车','E'],['切换试驾点','F'],['回到附近安全位置','R'],['环顾 / 回正','拖动 / 双击'],['地图 / 拍照','M / P']]
    ]
  },
  {
    id:'bus',label:'泉州公交',symbol:icon('bus'),title:'从钟楼坐到五店市',
    tip:'在钟楼站搜“五店市”，按乘车方案到关帝庙、晋江酒厂换乘。',
    groups:[
      ['找站与上车',['查询站点和线路','O'],['按区域或线路找站','M → 公交'],['从地图直达站台','到站步行'],['骑车时先下车','E'],['在站牌旁选择目的站','Enter'],['切换候选站','↑ / ↓']],
      ['车厢与换乘',['跳到本段下车站','空格'],['直达途中改选中间站','X'],['逐站停靠时下车','Enter'],['逐站停靠时继续','空格'],['换乘站打开续乘选项','Enter'],['开关报站和音效','K']]
    ]
  },
  {
    id:'air',label:'航拍飞行',symbol:icon('plane'),title:'空中看泉州',
    tip:'两种模式都能拖动环顾。用 WASD 平移，Q 下降，E 升高，按住 Shift 加速。',
    groups:[
      ['地标航拍',['进入航拍或落地','G'],['平移 / 缩放','右键拖动 / 滚轮'],['近景 / 中景 / 远景','1 / 2 / 3'],['平视 / 复位','4 / R'],['开关自动环绕','空格'],['直接保存照片','P']],
      ['自由飞行',['进入飞行或回原位','V'],['调整飞行速度','滚轮'],['按住慢飞','空格'],['在附近安全落地','Enter'],['返回原位','Esc'],['直接保存照片','P']]
    ]
  },
  {
    id:'photo',label:'拍照合影',symbol:icon('camera'),title:'定格街景',
    tip:'直接拍空景，或先做动作再按 P 定格。拖动时间轴选一帧，点“看镜头”合影。',
    groups:[
      ['取景与保存',['进入或退出拍照','P'],['环顾 / 变焦','拖动 / 滚轮'],['移动镜头','W A S D'],['下降 / 升高','Q / E'],['按住加速','Shift'],['保存带署名的 PNG','Enter']],
      ['人物与氛围',['步行时选合影姿势','P → Y'],['合影时显隐人物','C'],['装备烟花后取景燃放','3 → P → J'],['切换时段 / 晴雨','N / B'],['隐藏或恢复界面','U'],['航拍或划拳时抓拍','P']]
    ]
  },
  {
    id:'actions',label:'角色动作',symbol:symbol('M3 6l8 4 5-1 5-5m-10 6 1 5-6 6m6-6 5 1 1 5M14 4a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z'),
    title:'换装与动作',tip:'下车站稳后，依次按 Y、1、空格试试挥手。也可以按住 Y，指向动作后松开。',
    groups:[
      ['角色与造型',['打开选角界面','C'],['选择初始角色','1–5'],['换装、调整身材','自由造型'],['佩戴或卸下称号','我的称号'],['预览和编辑动作','动作展示'],['放弃修改并返回','Esc']],
      ['动作轮盘',['打开或关闭轮盘','Y'],['选位并确认','1–8 → 空格'],['切换嘉豪系列','J'],['查看全部动作','L'],['选中格子后替换动作','F'],['收势','X']]
    ]
  },
  {
    id:'props',label:'随身道具',symbol:symbol('M4 20 14 10m-1-5 1.5-3L16 5l3 1.5L16 8l-1.5 3L13 8l-3-1.5L13 5ZM5 4v4M3 6h4m12 7v6m-3-3h6'),
    title:'四果汤与烟花',tip:'步行时用数字键拿出道具，按 X 收起。选一块开阔地，切到夜晚再放烟花。',
    groups:[
      ['四果汤发射器',['拿出发射器','1'],['调整方向','拖动'],['蓄力看落点，松开发射','按住 J'],['切换单发或连发','L'],['连发时持续发射','按住 J']],
      ['仙女棒与烟花',['拿出仙女棒','2'],['点燃，再按挥舞续燃','J'],['拿出升空烟花','3'],['切换烟花花型','L'],['燃放烟花','J'],['取景后燃放','P → J']]
    ]
  },
  {
    id:'duel',label:'闽南划拳',symbol:symbol('M5 12V6a1.5 1.5 0 0 1 3 0v4-6a1.5 1.5 0 0 1 3 0v6-7a1.5 1.5 0 0 1 3 0v7-5a1.5 1.5 0 0 1 3 0v8l2-2a1.6 1.6 0 0 1 2 2l-5 8H8l-3-5z'),
    title:'出指，喊拳',tip:'猜双方手指总数，只有一人猜中时得分。试试 D → 5 → 空格，出两指、喊五魁。',
    groups:[
      ['出拳与喊数',['本地开局 / 退出','I'],['依次对应 0 到 5 指','A S D F G H'],['喊总数，五指时 0 喊十','0–9'],['重新出指','退格'],['锁定、交接或再来一拳','空格'],['跳过倒数或演出','Enter']],
      ['对手与约拳',['切换电脑或同屏双人','M'],['选拳时换对手 / 换时限','R / T'],['街头约拳（默认）','Y → 8 → 空格'],['同房间 4 米内加入','空格'],['多人招呼时切换对手','7'],['收起招呼或结束划拳','Esc']]
    ]
  }
]

// Twin pagodas of Kaiyuan Temple against a striped sunset, drawn in local SVG.
const skyline=`<svg class="fg-skyline" viewBox="0 0 200 88" aria-hidden="true">
  <defs>
    <linearGradient id="fg-sun" x2="0" y2="1"><stop stop-color="#ffd088"/><stop offset="1" stop-color="#ff548d"/></linearGradient>
    <g id="fg-pagoda">
      <path d="M0 0v9m-2-3h4" stroke="currentColor" stroke-width="1.8"/>
      <path d="M0 7q-4 6-10 5l3 3v5l-2 1h18l-2-1v-5l3-3Q4 13 0 7ZM-7 18q-3 2-5 1l4 4v7H8v-7l4-4q-2 1-5-1ZM-8 26q-4 2-6 1l5 5v8H9v-8l5-5q-2 1-6-1ZM-9 35q-3 2-6 1l5 5v8h20v-8l5-5q-3 1-6-1ZM-10 44q-3 2-7 1l6 5v11h22V50l6-5q-4 1-7-1Z"/>
      <path d="M-2 15h4m-4 9h4m-5 9h6m-6 9h6m-6 10h6" stroke="#ec8391" stroke-width="1.5"/>
    </g>
  </defs>
  <circle cx="115" cy="49" r="41" fill="url(#fg-sun)"/>
  <path d="M71 40h88m-88 6h88m-88 6h88m-88 6h88m-88 6h88" stroke="#632b61" stroke-width="1.5"/>
  <path d="M0 83l36-13 17 3 24-16 39 15 43-25 41 15v26H0Z" fill="#69356d"/>
  <use href="#fg-pagoda" transform="translate(79 26) scale(.82)"/>
  <use href="#fg-pagoda" transform="translate(146 16)"/>
  <path d="M0 88q20-3 29-15 3 6 16 5l6-6h35q9 0 13-9 1 6-3 10 16 2 23-7 4 6 16 5h26q14 0 19-12 1 9-5 14l25-4v19Z"/>
</svg>`

function groupMarkup([heading,...rows]:Group){
  const row=([action,keys]:[string,string])=>`<div><dt>${action}</dt><dd>${
    keys.split(' → ').map(key=>`<kbd>${key}</kbd>`).join(' → ')
  }</dd></div>`
  return `<section><h4>${heading}</h4><dl>${rows.map(row).join('')}</dl></section>`
}

export function createFieldGuide(host:HTMLElement){
  host.innerHTML=`<div role="tablist" aria-label="操作分类" aria-orientation="vertical">
    ${chapters.map(c=>`<button type="button" role="tab" id="fg-${c.id}" aria-controls="fg-page">
      ${c.symbol}${c.label}${icon('arrow')}
    </button>`).join('')}
  </div>
  <div id="fg-page" role="tabpanel" tabindex="0">
    <div class="fg-intro"><h3></h3><p></p>${skyline}</div>
    <div class="fg-groups"></div>
  </div>`
  const tabs=Array.from(host.querySelectorAll<HTMLButtonElement>('[role=tab]'))
  const page=host.querySelector<HTMLElement>('#fg-page')!
  const list=host.querySelector<HTMLElement>('[role=tablist]')!
  const narrow=matchMedia('(max-width:680px)')
  const orient=()=>list.setAttribute('aria-orientation',narrow.matches?'horizontal':'vertical')
  narrow.addEventListener('change',orient)
  orient()
  function show(index:number,focus=true){
    const current=tabs[index],chapter=chapters[index]
    tabs.forEach((tab,i)=>{
      tab.setAttribute('aria-selected',String(i===index))
      tab.tabIndex=i===index?0:-1
    })
    page.setAttribute('aria-labelledby',current.id)
    page.querySelector('h3')!.textContent=chapter.title
    page.querySelector('p')!.textContent=chapter.tip
    page.querySelector('.fg-groups')!.innerHTML=chapter.groups.map(groupMarkup).join('')
    page.scrollTop=0
    if(focus){
      current.focus({preventScroll:true})
      current.scrollIntoView({block:'nearest',inline:'nearest'})
    }
  }
  tabs.forEach((tab,i)=>{
    tab.onclick=()=>show(i)
    tab.onkeydown=e=>{
      if(e.altKey||e.ctrlKey||e.metaKey)return
      const step=narrow.matches&&tabs[0].offsetTop!==tabs[3].offsetTop?3:1
      const next=({Home:0,End:tabs.length-1,ArrowUp:i-step,ArrowLeft:i-1,ArrowDown:i+step,ArrowRight:i+1} as Record<string,number>)[e.key]
      if(next===undefined)return
      e.preventDefault()
      show((next+tabs.length)%tabs.length)
    }
  })
  show(0,false)
  return (category:EntryMode)=>show(chapters.findIndex(c=>c.id===category))
}
