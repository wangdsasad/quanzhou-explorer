import * as T from 'three'
import {protagonist,scooter} from './actors'
import {cast,isCustom,template,type Avatar} from './avatar'
import {dressForm} from './dress'
import {nameplate,titlePicker,type Title} from './titles'
import {library} from './actions/library'
import {editor} from './actions/editor'
import {ActionPlayer,duration,modeNames,type Clip,type Sample} from './actions/motion'
import {Locomotion,gaitSpeeds} from './locomotion'
const $=<A extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as A
type View='front'|'back'|'detail'|'ride'|'walk'|'run'|'action'
const directions:Record<View,number>={front:.14,back:Math.PI+.16,detail:.1,ride:-.95,walk:-.7,run:-1.04,action:.09}

// Show the same geometry and inverse kinematics as in the street. The small
// studio is only allocated on first use and sleeps while the dialog is closed.
function studio(canvas:HTMLCanvasElement){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:true})
 renderer.setClearColor(0xf3f0e8)
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,50)
 const key=new T.DirectionalLight(0xfff3da,2.08),rim=new T.DirectionalLight(0xffedcc,1.58)
 key.position.set(-3,6,5);key.castShadow=true;rim.position.set(1,3,-4)
 Object.assign(key.shadow.camera,{left:-6,right:6,top:5,bottom:-5,near:.1,far:20})
 key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.00025;key.shadow.normalBias=.009
 scene.add(key,rim,new T.HemisphereLight(0xfffcfc,0xe7e2df,1.84))
 const floor=new T.Mesh(new T.PlaneGeometry(80,80),new T.ShadowMaterial({opacity:.105,color:0x3c342b}))
 floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor)
 // In the game, actor alpha is reserved for the outline pass. In the
 // transparent browser compositor the preview needs opaque vertex colours.
 const cloth=new T.MeshLambertMaterial({vertexColors:true})
 function create(avatar:Avatar){
  const actor=protagonist(avatar.template,avatar),base=new T.Group(),bike=scooter(0x68a89e)
  bike.userData.mounted(true);bike.position.y=.009
  base.add(actor.root,bike)
  base.traverse(m=>{if(m instanceof T.Mesh&&m.material instanceof T.MeshLambertMaterial)m.material=cloth})
  scene.add(base)
  const movement=new Locomotion(()=>0)
  movement.setStyle(avatar.gait);movement.reset(0,0,0,0)
  return {actor,base,bike,movement,distance:0,avatar}
 }
 const figures=cast.map((_,i)=>create(template(i)))
 function update(i:number,a:Avatar){
  const fig=figures[i]
  if(JSON.stringify(fig.avatar)===JSON.stringify(a))return
  const {actor,base,movement}=fig
  base.remove(actor.root);actor.dispose()
  fig.avatar={...a};fig.actor=protagonist(i,a)
  fig.actor.root.traverse(m=>{if(m instanceof T.Mesh&&m.material instanceof T.MeshLambertMaterial)m.material=cloth})
  base.add(fig.actor.root);movement.setStyle(a.gait)
  movement.reset(0,0,0,0);fig.distance=0
 }
 let w=0,h=0,previous=0,lastView:View|undefined
 function draw(view:View,angle:number,t:number,focus:number,sample?:Sample,plate?:ReturnType<typeof nameplate>){
  const width=canvas.clientWidth,height=canvas.clientHeight
  if(!height||!width)return
  if(w!==width||h!==height){
   w=width;h=height
   renderer.setPixelRatio(Math.min(2,Math.sqrt(4400000/(w*h))))
   renderer.setSize(w,h,false)
  }
  const riding=view==='ride',walking=view==='walk'||view==='run',detail=view==='detail'
  const action=view==='action',count=focus<0?figures.length:1
  const rise=({avatar:a}:typeof figures[number])=>.79*(a.legs/100-1)*(riding?0:1)+.581*(a.torso/100-1)
  const extra=focus<0?Math.max(0,...figures.map(rise)):rise(figures[focus])
  const breadth=({avatar:a}:typeof figures[number])=>a.cut===5?1.04+Math.max(0,a.hairSpread-92)*.008+
   (a.hairLayers>=3?.18:0)*a.hairVolume/100:1.03
  const wide=focus<0?Math.max(...figures.map(breadth)):breadth(figures[focus])
  // Keep the framing identical while trying a title on and taking it off.
  const reserved=plate?(h<300?59:76):0
  const span=Math.max((detail?.96:(action?2.55:2.09)+Math.max(0,extra))*h/(h-reserved),
   (riding?1.94:detail?.72:walking?Math.max(1.28,wide):action?1.78:wide)*count*h/w)
  const column=span*w/(count*h),y=detail?(plate?1.51:1.44)+extra:(riding?.86:action?1.1:.91)+extra*.5
  camera.left=-span*w/h/2;camera.right=-camera.left
  camera.top=span/2*(1+reserved/h);camera.bottom=camera.top-span
  camera.position.set(0,y+(detail?.37:riding?1.9:1.21),10);camera.lookAt(0,y,0)
  camera.updateProjectionMatrix()
  const reset=lastView!==view||t<previous
  for(const [i,{actor,base,bike,movement}] of figures.entries()){
   base.visible=focus<0||i===focus
   if(action&&reset){movement.reset(0,0,0,0);movement.time=0}
   if(!base.visible)continue
   actor.root.rotation.y=0
   base.position.x=focus<0?(i-(figures.length-1)/2)*column:0
   base.rotation.y=angle
   if(walking){
    const speed=view==='walk'?gaitSpeeds.walk:gaitSpeeds.run
    if(reset){movement.reset(0,0,0,0);movement.time=0;figures[i].distance=0}
    const end=movement.time+(reset?.54:Math.min(.125,t-previous))
    while(end-movement.time>1e-7){
     const dt=Math.min(end-movement.time,1/120)
     movement.plan(dt,0,0,1,speed,0)
     const dz=movement.vz*dt
     figures[i].distance+=dz
     movement.commit(dt,0,figures[i].distance,0,0,dz)
    }
    actor.perform(movement)
   }else if(action){
    actor.perform(movement,undefined,sample)
   }else actor.pose(0,0,0,riding,!riding&&!detail)
   bike.visible=riding
  }
  lastView=view;previous=t
  renderer.render(scene,camera)
  if(plate){
   const fig=figures[focus]
   plate.place(camera,w,h,fig.base.position,fig.avatar,detail?.04:0,riding?1:0,sample)
  }
 }
 return {draw,update}
}
export function wardrobe(apply:(avatar:Avatar,title:Title)=>void){
 const dialog=$<HTMLDialogElement>('wardrobe'),canvas=$<HTMLCanvasElement>('castCanvas')
 const views=[...dialog.querySelectorAll<HTMLButtonElement>('[data-view]')]
 const timeline=$<HTMLInputElement>('previewTime'),clips=$<HTMLSelectElement>('previewClip')
 const speed=$<HTMLSelectElement>('previewSpeed'),preview=new ActionPlayer()
 const dress=$('dress'),keys=$('keyframes'),titles=$('titlePanel')
 const plate=nameplate($('titlePreview')),picker=titlePicker(titles,()=>{label();render()})
 let id=0,view:View='front',angle=0,start=0,frame=0,last=0,scene:ReturnType<typeof studio>|undefined
 let x0=0,angle0=0,dragging=false,moved=false,syncEditor:(()=>void)|undefined
 let drafts:Avatar[]=[]
 const focused=()=>!dress.hidden||!keys.hidden||!titles.hidden
 const choices=cast.map(({name,role},i)=>{
  const b=document.createElement('button')
  b.innerHTML='<b><i>'+(i+1)+'</i>'+name+'</b><small>'+role+'</small>'
  b.onclick=()=>select(i);$('characters').appendChild(b)
  return b
 })
 function label(){
  plate.set(titles.hidden?undefined:picker.value,drafts[id])
  $('applyCast').textContent=picker.changed?(picker.value?'佩戴并出发':'卸下并出发'):
   isCustom(drafts[id])?'保存造型并出发':'以'+cast[id].name+'的身份出发'
 }
 let dressPage=0
 function select(i:number){
  id=i
  choices.forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)))
  choices[i].scrollIntoView({block:'nearest',inline:'center'})
  $('castCount').textContent=(i+1)+' / '+cast.length
  label()
  if(!dress.hidden)dressForm(dress,drafts[i],a=>{
   drafts[i]=a;scene!.update(i,a);label();render()
  },dressPage,index=>{dressPage=index})
  render()
 }
 function render(dt=0){
  if(!dialog.open||!scene)return
  const action=view==='action'
  const pose=action?preview.tick(dt*+speed.value,true):undefined
  if(action&&preview.clip){
   timeline.max=String(duration(preview.clip));timeline.value=String(preview.time)
   $('previewClock').textContent=preview.time.toFixed(2)+' s'
   $('previewPlay').textContent=preview.paused?'播放':'暂停'
  }
  scene.draw(view,angle,(performance.now()-start)*.001,focused()?id:-1,pose,titles.hidden?undefined:plate)
 }
 function animate(now:number){
  if(!dialog.open||!['walk','run','action'].includes(view))return
  if(view!=='action'||!preview.paused)render(Math.max(0,Math.min(.125,(now-last)*.001)))
  last=now;frame=requestAnimationFrame(animate)
 }
 function populate(clip:Clip){
  clips.replaceChildren()
  library.forEach(c=>clips.add(new Option(c.name+' · '+modeNames[c.mode],c.id)))
  clips.value=clip.id
 }
 function panels(panel:'dress'|'edit'|'titles'|'none'){
  dress.hidden=panel!=='dress';keys.hidden=panel!=='edit';titles.hidden=panel!=='titles'
  $('manageTitles').setAttribute('aria-pressed',String(!titles.hidden))
  dialog.classList.toggle('single',focused())
  $('customize').textContent=dress.hidden?'自由造型':'查看全部'
  $('editClip').textContent=keys.hidden?'编辑动作':'结束编辑'
  $('customize').setAttribute('aria-pressed',String(!dress.hidden))
  if(!keys.hidden){
   syncEditor=editor(keys,preview,()=>render(),populate)
  }else syncEditor=undefined
  select(id)
 }
 function change(v:View){
  cancelAnimationFrame(frame)
  view=v;angle=directions[v];start=last=performance.now()
  views.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===v)))
  $('previewBar').hidden=v!=='action'
  if(!keys.hidden)panels('none')
  if(v==='action')preview.play(library.find(c=>c.id===clips.value)??library[0])
  render();frame=requestAnimationFrame(animate)
 }
 function open(a:Avatar,title:Title,showDress=false){
  dressPage=0
  picker.reset(title)
  drafts=cast.map((_,i)=>i===a.template?{...a}:template(i))
  dialog.showModal();scene??=studio(canvas)
  drafts.forEach((v,i)=>scene!.update(i,v))
  id=a.template;populate(library[0]);panels(showDress||isCustom(a)?'dress':'none');change('front')
  choices[id].focus({preventScroll:true})
 }
 for(const b of views)b.onclick=()=>change(b.dataset.view as View)
 $('customize').onclick=()=>panels(dress.hidden?'dress':'none')
 $('manageTitles').onclick=()=>panels(titles.hidden?'titles':'none')
 $('editClip').onclick=()=>{
  if(keys.hidden)panels('edit')
  else{panels('none');change('action')}
 }
 clips.onchange=()=>change('action')
 timeline.oninput=()=>{preview.seek(+timeline.value);syncEditor?.();render()}
 $('previewPlay').onclick=()=>{
  if(preview.paused&&preview.clip&&preview.time>=duration(preview.clip))preview.seek(0)
  preview.paused=!preview.paused;syncEditor?.();render()
 }
 $('applyCast').onclick=()=>{apply({...drafts[id]},picker.value);dialog.close()}
 $('cancelCast').onclick=()=>dialog.close()
 $('prevCast').onclick=()=>select((id+cast.length-1)%cast.length)
 $('nextCast').onclick=()=>select((id+1)%cast.length)
 dialog.onclose=()=>{cancelAnimationFrame(frame);dragging=false}
 dialog.onkeydown=e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement)return
  if(e.code==='KeyC'&&!e.repeat)dialog.close()
  else if(/^Digit[1-5]$/.test(e.code))select(Number(e.code.at(-1))-1)
  else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
   e.preventDefault()
   select((id+(e.key==='ArrowRight'?1:-1)+cast.length)%cast.length)
   choices[id].focus({preventScroll:true})
  }else if(e.key==='Enter'&&!e.repeat&&(e.target===dialog||choices.includes(e.target as HTMLButtonElement))){
   e.preventDefault();$('applyCast').click()
  }
 }
 canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);x0=e.clientX;angle0=angle;dragging=true;moved=false
 }
 canvas.onpointermove=e=>{
  if(!dragging)return
  moved=moved||Math.abs(e.clientX-x0)>4
  if(moved){angle=angle0+(e.clientX-x0)*.018;render()}
 }
 canvas.onpointerup=e=>{
  if(dragging&&!moved&&!focused()){
   const i=Math.floor((e.clientX-canvas.getBoundingClientRect().left)*cast.length/canvas.clientWidth)
   if(i>=0&&i<cast.length)select(i)
  }
  dragging=false
 }
 canvas.onlostpointercapture=()=>{dragging=false}
 new ResizeObserver(()=>render()).observe(canvas)
 return {open,get active(){return dialog.open}}
}
