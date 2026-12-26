import * as T from 'three'
import {protagonist,scooter} from './actors'
import {cast} from './costumes'
import {Locomotion,gaitSpeeds} from './locomotion'
const $=<A extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as A
type View='front'|'back'|'detail'|'ride'|'walk'|'run'
const directions:Record<View,number>={front:.14,back:Math.PI+.16,detail:.1,ride:-.95,walk:-.7,run:-1.04}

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
 const figures=cast.map((_,i)=>{
  const actor=protagonist(i),base=new T.Group(),bike=scooter(0x68a89e)
  bike.userData.mounted(true);bike.position.y=.009
  base.add(actor.root,bike)
  base.traverse(m=>{if(m instanceof T.Mesh&&m.material instanceof T.MeshLambertMaterial)m.material=cloth})
  scene.add(base)
  const movement=new Locomotion(()=>0)
  movement.setStyle(i)
  return {actor,base,bike,movement,distance:0}
 })
 let w=0,h=0,previous=0,lastView:View|undefined
 function draw(view:View,angle:number,t:number){
  const width=canvas.clientWidth,height=canvas.clientHeight
  if(!height||!width)return
  if(w!==width||h!==height){
   w=width;h=height
   renderer.setPixelRatio(Math.min(2,Math.sqrt(4400000/(w*h))))
   renderer.setSize(w,h,false)
  }
  const riding=view==='ride',walking=view==='walk'||view==='run',detail=view==='detail'
  const span=Math.max(detail?.93:2.05,(riding?1.94:detail?.72:walking?1.28:.94)*figures.length*h/w)
  const column=span*w/(figures.length*h),y=detail?1.873-span/2:riding?.86:.91
  camera.left=-span*w/h/2;camera.right=-camera.left
  camera.top=span/2;camera.bottom=-camera.top
  camera.position.set(0,y+(detail?.37:riding?1.9:1.21),10);camera.lookAt(0,y,0)
  camera.updateProjectionMatrix()
  const reset=lastView!==view||t<previous
  for(const [i,{actor,base,bike,movement}] of figures.entries()){
   base.position.x=(i-(figures.length-1)/2)*column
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
   }else actor.pose(0,0,0,riding,!riding&&!detail)
   bike.visible=riding
  }
  lastView=view;previous=t
  renderer.render(scene,camera)
 }
 return draw
}
export function wardrobe(apply:(id:number)=>void){
 const dialog=$<HTMLDialogElement>('wardrobe'),canvas=$<HTMLCanvasElement>('castCanvas')
 const poses=[...dialog.querySelectorAll<HTMLButtonElement>('[data-view]')]
 let id=0,view:View='front',angle=0,start=0,frame=0,draw:ReturnType<typeof studio>|undefined
 let x0=0,angle0=0,dragging=false,moved=false
 const choices=cast.map(({name,role},i)=>{
  const b=document.createElement('button')
  b.innerHTML='<b><i>'+(i+1)+'</i>'+name+'</b><small>'+role+'</small>'
  b.onclick=()=>select(i);$('characters').appendChild(b)
  return b
 })
 function select(i:number){
  id=i
  choices.forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)))
  choices[i].scrollIntoView({block:'nearest',inline:'center'})
  $('castCount').textContent=(i+1)+' / '+cast.length
  $('applyCast').textContent='以'+cast[i].name+'的身份出发'
 }
 function render(){
  if(dialog.open)draw?.(view,angle,(performance.now()-start)*.001)
 }
 function animate(){
  if(!dialog.open||view!=='walk'&&view!=='run')return
  render();frame=requestAnimationFrame(animate)
 }
 function change(v:View){
  cancelAnimationFrame(frame)
  view=v;angle=directions[v];start=performance.now()
  poses.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===v)))
  if(view==='walk'||view==='run')animate()
  else render()
 }
 function open(i:number){
  dialog.showModal()
  draw??=studio(canvas)
  select(i);change('front')
  choices[i].focus({preventScroll:true})
 }
 for(const b of poses)b.onclick=()=>change(b.dataset.view as View)
 $('applyCast').onclick=()=>{apply(id);dialog.close()}
 $('cancelCast').onclick=()=>dialog.close()
 $('prevCast').onclick=()=>select((id+cast.length-1)%cast.length)
 $('nextCast').onclick=()=>select((id+1)%cast.length)
 dialog.onclose=()=>{cancelAnimationFrame(frame);dragging=false}
 dialog.onkeydown=e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return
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
  if(dragging&&!moved){
   const i=Math.floor((e.clientX-canvas.getBoundingClientRect().left)*cast.length/canvas.clientWidth)
   if(i>=0&&i<cast.length)select(i)
  }
  dragging=false
 }
 canvas.onlostpointercapture=()=>{dragging=false}
 new ResizeObserver(render).observe(canvas)
 return {open,get active(){return dialog.open}}
}
