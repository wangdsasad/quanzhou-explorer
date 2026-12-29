import * as T from 'three'
import {createPiece,releasePiece,pieces,groupName,inCollection} from './festivalCatalog'
import {duration,firstClassic,isHand,type FestivalToy} from './festivalTypes'
import {festivalFX} from './festivalFX'
import './festivalMenu.css'

// The camera includes the actual ballistic envelope, which can be off-axis.
// [focus height, range, depth, azimuth, horizontal focus]
const framing=[
 [1.05,4.5,.42,.44,0],[.12,4.1,.4,.17,.32],[1.12,4.8,.5,.44,0],[.77,5.15,.75,.24,.72],
 [.39,4.5,1.2,.24,.32],[.86,7.4,1.5,.42,0],[.23,4.35,.51,.22,0],[.85,7.55,1.8,-1.36,0],
 [1.65,6.7,0,.24,0],[1.76,7.5,0,.24,0],[1.72,6.72,0,.24,0],[1.53,6.62,0,.24,0],
 [1.45,7.68,0,.24,0],[1.58,6.77,0,.24,0],[1.23,5.52,0,.31,0],[1.18,5,0,.08,0],
 [1.02,4.48,0,.24,0],[1.45,8.5,0,.08,0],[3,13.75,0,.21,0],[2.3,11.5,0,.23,0],
 [5.16,24.5,7.1,-.62,0],[1.95,8.8,0,.21,0],[.21,5.1,0,.23,0],
 [.32,5.35,0,.06,0],[1.15,5.27,0,.25,0],[6.25,21.6,0,.15,0],
 [.51,4.75,.19,.11,0],[.21,1.43,0,.16,0],[.27,1.83,0,.2,0],[-.35,1.84,.07,.18,-.05],
 [1.32,7.6,0,.12,0],[.054,2.04,0,.09,0],[.37,2.92,0,.19,0],[1.24,5.18,0,.31,0]
]
// Close-up distance as a fraction of the firing view, then the initial height.
const closeup=[[.49,.17],[.85,.21],[.62,.165],[.7,-.145],
 [.235,.245],[.217,.03],[.167,.114],[.203,.208]]

// Static thumbnails and live demos come from the actual models, using just one
// small secondary renderer. The city renderer stays intact while the drawer is open.
function theatre(view:HTMLCanvasElement){
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'})
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(38,1,.025,80)
 const target=new T.Vector3(),centre=new T.Vector3(),box=new T.Box3(),size=new T.Vector3()
 const sun=new T.DirectionalLight(0xffead5,2.25)
 sun.position.set(3,5,-3)
 scene.add(new T.HemisphereLight(0xfff9ff,0xc9b7d6,1.9),sun)
 const fx=festivalFX(scene,renderer.domElement,cam,()=>{},true)
 const ctx=view.getContext('2d')!
 let current:FestivalToy|undefined,id=0,angle=0,t=0,holding=false,previous=0
 view.onpointerdown=e=>{view.setPointerCapture(e.pointerId);holding=true;previous=e.clientX}
 view.onpointermove=e=>{if(holding){angle+=(e.clientX-previous)*.018;previous=e.clientX}}
 view.onlostpointercapture=()=>{holding=false}
 function render(to:HTMLCanvasElement,context:CanvasRenderingContext2D){
  if(renderer.domElement.width!==to.width||renderer.domElement.height!==to.height)
   renderer.setSize(to.width,to.height,false)
  cam.aspect=to.width/to.height;cam.updateProjectionMatrix()
  renderer.render(scene,cam)
  context.clearRect(0,0,to.width,to.height)
  context.drawImage(renderer.domElement,0,0)
 }
 function thumb(i:number,c:HTMLCanvasElement){
  const toy=createPiece(i)
  scene.add(toy.model)
  if(i===21){toy.model.rotation.set(-.52,0,.84);toy.model.rotateY(-.42)}
  if(i===27){
   // Lay the pair side by side on the shelf. In play each has its own fist.
   for(const rod of toy.model.children){
    rod.position.x*=.15
    rod.rotation.set(0,0,.51-.19*Math.sign(rod.position.x))
   }
  }
  if(i>=28&&i<=30)toy.model.rotation.z=i===30?-.68:.74
  if(current)current.model.visible=false
  box.setFromObject(toy.model,true).getCenter(target)
  box.getSize(size)
  const d=i===32?.37:i===33?.44:Math.max(size.x*.78+size.z*.24,size.y+size.z*.22,.35)*(i===21?1.59:1.91)
  const high=i===24||i===25
  const viewDir=i===32?new T.Vector3(.11,.82,-.55):i===21?new T.Vector3(-.17,.18,-.97):new T.Vector3(high?.13:.27,high?.67:.24,high?-.69:-.94)
  cam.position.copy(target).addScaledVector(viewDir,d)
  cam.lookAt(target);fx.clear();render(c,c.getContext('2d')!)
  if(current)current.model.visible=true
  releasePiece(toy)
 }
 function stop(){
  if(current)releasePiece(current)
  current=undefined;fx.clear()
 }
 function select(i:number){
  stop();id=i;t=0;current=createPiece(id);scene.add(current.model)
  angle=framing[id-1][3]
 }
 function frame(dt:number){
  if(!current)return 0
  const life=duration(id)
  const lead=id===21?1.15:.52
  if(t>=life+lead+.23)select(id)
  const {model}=current!
  // Use a small positive lead-in so each model is visible before it lights.
  const age=t-lead
  const hand=isHand(id)
  const [y,d,z,,x]=framing[id-1]
  const scale=Math.max(1,(id===18||id===20?1.09:.98)*view.height/view.width)
  const lift=id===21?T.MathUtils.smoothstep(t,.64,1.54):1
  const a=angle+.13*Math.sin(t*.57)+.17*(1-lift)
  const ease=id===21?T.MathUtils.smoothstep(age,.27,1.29):T.MathUtils.smoothstep(t,.29,1.23)
  const opening=closeup[id-27]
  const startZoom=opening?.[0]??(id===21?.086:id===26?.13:hand?.5:.77)
  const zoom=startZoom+(1-startZoom)*ease
  const fy=hand||opening?y*ease+(opening?.[1]??(id===21?.27:.32))*(1-ease):y*zoom,fz=hand?z*ease:z
  const elevation=id===32?.61:id===24||id===23?.34:id===33||id===34?.22:.135
  target.set(x,fy,fz)
  if(id===21){
   // Show the six open ends first, then tilt into the normal firing view.
   model.rotation.set(-.48+1.285*lift,0,.8*(1-lift)+.035*Math.sin(t*3))
   model.rotateY(-.26+1.01*lift)
   target.lerp(centre.set(0,.435,0).applyQuaternion(model.quaternion),1-lift)
  }else if(id===28||id===29)model.rotation.z=.27+.042*Math.sin(t*1.7)
  else if(hand&&id<27)model.rotation.set(id===6?.68:id===8?1.01+.08*Math.sin(t*2):0,0,.035*Math.sin(t*3))
  cam.position.set(Math.sin(a)*d*scale*zoom,d*elevation*zoom,-Math.cos(a)*d*scale*zoom).add(target)
  cam.lookAt(target)
  if(view.width!==renderer.domElement.width||view.height!==renderer.domElement.height)renderer.setSize(view.width,view.height,false)
  cam.aspect=view.width/view.height;cam.updateProjectionMatrix()
  fx.begin(dt)
  if(age>0&&age<life)current!.animate(age,Math.min(dt,age),fx.use(model,hand?-1.2:0),Math.max(0,1-age%2*1.5))
  fx.end();render(view,ctx);t+=dt
  return Math.min(1,Math.max(0,age/life))
 }
 return {thumb,select,frame,stop}
}

export function festivalMenu(choose:(n:number)=>void,pause:()=>void){
 const menu=document.createElement('dialog')
 menu.id='fireworkBook';menu.setAttribute('aria-labelledby','fireworkHeading')
 menu.innerHTML=`
 <div class="fw-head"><span class="seal">泉</span><h2 id="fireworkHeading">烟花工坊</h2><span>共 ${pieces.length} 款</span><button type="button" data-close aria-label="关闭烟花工坊">×</button></div>
 <div class="fw-content">
  <div class="fw-collection">
   <div class="fw-tabs" role="group" aria-label="筛选烟花"></div>
   <div class="fw-grid"></div>
  </div>
  <div class="fw-detail">
   <div class="fw-stage"><canvas aria-label="燃放预览，拖动旋转"></canvas><span class="fw-type"></span><button type="button" data-replay title="从头播放">↻ 重播</button><div class="fw-timeline"><div></div></div></div>
   <div class="fw-copy"><h3></h3><p></p><button type="button" data-equip></button></div>
  </div>
 </div>`
 document.body.append(menu)
 const get=<E extends HTMLElement=HTMLElement>(selector:string)=>menu.querySelector<E>(selector)!
 const grid=get('.fw-grid'),tabs=get('.fw-tabs'),screen=get<HTMLCanvasElement>('canvas')
 const confirm=get<HTMLButtonElement>('[data-equip]'),bar=get('.fw-timeline div')
 const cards:HTMLButtonElement[]=[],filters:HTMLButtonElement[]=[]
 const pending=new Set<number>()
 let stage:ReturnType<typeof theatre>|undefined,active=firstClassic,filter='经典'
 function select(id:number){
  active=id;stage?.select(id)
  for(const [i,card] of cards.entries())card.setAttribute('aria-pressed',String(i+1===id))
  get('h3').textContent=pieces[id-1][0]
  get('.fw-type').textContent=groupName(id)+' · '+duration(id)+' 秒'
  get('p').textContent=pieces[id-1][1]
  confirm.textContent=isHand(id)?'拿在手中　↵':'选择摆放位置　↵'
 }
 function filterBy(key:string){
  filter=key;grid.dataset.filter=key
  filters.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.group===key)))
  cards.forEach((b,i)=>b.hidden=!inCollection(i+1,key))
  if(cards[active-1].hidden)select(cards.findIndex(b=>!b.hidden)+1)
  grid.scrollTop=0
 }
 for(const key of ['全部','经典','手持','地面','景观']){
  const n=pieces.filter((_,i)=>inCollection(i+1,key)).length
  const b=document.createElement('button');b.dataset.group=key;b.innerHTML=key+' <small>'+n+'</small>'
  b.onclick=()=>filterBy(key);filters.push(b);tabs.append(b)
 }
 pieces.forEach(([name],i)=>{
  const b=document.createElement('button')
  b.dataset.piece=String(i+1)
  b.innerHTML='<canvas width="210" height="148" aria-hidden="true"></canvas><span>'+name+'</span>'
  b.onclick=()=>select(i+1);cards.push(b);grid.append(b);pending.add(i+1)
 })
 function close(){menu.close();stage?.stop()}
 get('[data-close]').onclick=close
 get('[data-replay]').onclick=()=>select(active)
 confirm.onclick=()=>{close();choose(active)}
 menu.oncancel=e=>{e.preventDefault();close()}
 menu.onclick=e=>{if(e.target===menu&&!(e.clientX>=menu.offsetLeft&&e.clientX<=menu.offsetLeft+menu.offsetWidth&&e.clientY>=menu.offsetTop&&e.clientY<=menu.offsetTop+menu.offsetHeight))close()}
 menu.onkeydown=e=>{
  if(!menu.open||e.ctrlKey||e.metaKey||e.altKey)return
  const key=e.code
  if(key==='Enter'&&!(e.target instanceof HTMLElement&&e.target.matches('[data-group],[data-close],[data-replay]'))){
   e.preventDefault();if(!e.repeat)confirm.click()
  }else if(key==='Digit4'||key==='Escape'){e.preventDefault();if(!e.repeat)close()}
  else if(key.startsWith('Arrow')||key==='KeyL'){
   e.preventDefault()
   const list=cards.filter(c=>!c.hidden),idx=list.indexOf(cards[active-1])
   const columns=getComputedStyle(grid).gridTemplateColumns.split(' ').length
   const step=key==='ArrowDown'?columns:key==='ArrowUp'?-columns:key==='ArrowLeft'?-1:1
   const next=list[(idx+step+list.length*2)%list.length]
   select(Number(next.dataset.piece));next.focus({preventScroll:true});next.scrollIntoView({block:'nearest'})
  }
  e.stopPropagation()
 }
 function open(id:number){
  if(menu.open)return
  pause();menu.showModal()
  if(!stage&&!menu.querySelector('.fw-unavailable')){
   try{stage=theatre(screen)}
   catch(error){
    // The city can still run on devices limited to one WebGL context.
    console.warn('工坊预览不可用',error)
    screen.insertAdjacentHTML('afterend','<p class="fw-unavailable">预览暂不可用，仍可选择烟花进入游戏。</p>')
    get('[data-replay]').hidden=true
   }
  }
  active=id;filterBy(inCollection(id,filter)?filter:groupName(id));select(id)
  cards[id-1].focus({preventScroll:true});cards[id-1].scrollIntoView({block:'nearest'})
 }
 function frame(dt:number){
  if(!menu.open)return false
  if(!stage)return true
  const w=Math.round(screen.clientWidth*1.5),h=Math.round(screen.clientHeight*1.5)
  if(w<1||h<1)return true
  if(screen.width!==w||screen.height!==h){screen.width=w;screen.height=h}
  let limit=4
  for(const i of pending){
   if(cards[i-1].hidden)continue
   stage.thumb(i,cards[i-1].querySelector('canvas')!);pending.delete(i)
   if(!--limit)break
  }
  bar.style.transform='scaleX('+stage.frame(Math.min(.09,dt))+')'
  return true
 }
 return {open,frame,get active(){return menu.open}}
}
