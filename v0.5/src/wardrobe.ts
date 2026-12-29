import * as T from 'three'
import {protagonist} from './performer'
import {scooter} from './actors'
import {initialAvatar,type Avatar} from './avatar'
import type {nameplate} from './titles'
import type {Sample} from './actions/motion'
import {Locomotion,gaitSpeeds} from './locomotion'
import {localModel} from './models/asset'
import {modelGuides} from './models/guides'
export type View='front'|'back'|'detail'|'ride'|'walk'|'run'|'action'|'jump'
export const directions:Record<View,number>={front:.14,back:Math.PI+.16,detail:.1,ride:-.95,walk:-.7,run:-1.04,action:.09,jump:-.39}

// Show the same geometry and inverse kinematics as in the street. The small
// studio is only allocated on first use and sleeps while the dialog is closed.
export function studio(canvas:HTMLCanvasElement){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true})
 renderer.setClearColor(0xf3f0e8,0)
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,50)
 const guides=modelGuides(scene)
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
  return {actor,base,bike,movement,distance:0,avatar:{...avatar}}
 }
 const fig=create(initialAvatar())
 function update(a:Avatar){
  if(JSON.stringify(fig.avatar)===JSON.stringify(a))return
  const {actor,base,movement}=fig
  base.remove(actor.root);actor.dispose()
  fig.avatar={...a};fig.actor=protagonist(a.template,a)
  fig.actor.root.traverse(m=>{if(m instanceof T.Mesh&&m.material instanceof T.MeshLambertMaterial)m.material=cloth})
  base.add(fig.actor.root);movement.setStyle(a.gait)
  movement.reset(0,0,0,0);fig.distance=0
 }
 let w=0,h=0,previous=0,lastView:View|undefined
 function draw(view:View,angle:number,t:number,magnify:number,sample?:Sample,plate?:ReturnType<typeof nameplate>,closeup=false,guide?:{bones:boolean,bounds:boolean,fixed:boolean}){
  const width=canvas.clientWidth,height=canvas.clientHeight
  if(!height||!width)return
  if(w!==width||h!==height){
   w=width;h=height
   renderer.setPixelRatio(Math.min(2,Math.sqrt(4400000/(w*h))))
   renderer.setSize(w,h,false)
  }
  const riding=view==='ride',walking=view==='walk'||view==='run',detail=view==='detail'
  const action=view==='action',jump=view==='jump'
  const a=fig.avatar,fit=localModel(a.model)?.stats
  const extra=.815*(a.legs/100-1)*(riding?0:1)+.581*(a.torso/100-1)
  const wide=a.cut===5?1.04+Math.max(0,a.hairSpread-92)*.008+(a.hairLayers>=3?.18:0)*a.hairVolume/100:1.03
  const reserved=plate?(h<300?59:76):0
  const close=detail&&closeup&&!fit
  let span=Math.max((close?.51:detail?.87:(action?2.55:riding?2.29:2.08)+extra)*h/(h-reserved),
   (riding?1.97:close?.44:detail?.72:walking?Math.max(1.28,wide):action?1.84:wide)*h/w)
  let y=detail?(close?1.585:plate?1.51:1.43)+extra:(riding?.91:action?1.1:.91)+extra*.5
  if(fit){
   const height=fit.height+(riding?fit.seat-fit.hips:0)+(jump?1.05:action?.53:0)
   const limits=guide?.bounds&&!detail
   y=detail?fit.head.y+(fit.height-fit.head.y)*.35:Math.max(limits?1.1:0,height*.5+.02)
   span=Math.max((detail?Math.max(.68,fit.headWidth*1.95):Math.max(limits?2.55:0,height+(riding?.47:.33)))*h/(h-reserved),
    (detail?fit.headWidth*1.75+.26:limits?2.59:action?2.28:riding?2.12:fit.width+.34)*h/w)
   if(guide?.fixed){
    y=detail?1.54:jump?1.55:riding?1.24:action||limits?1.09:1
    span=Math.max((detail?1:jump?3.51:riding?2.85:action?2.63:limits?2.55:2.35)*h/(h-reserved),
     (detail?1.07:limits?2.59:2.28)*h/w)
   }
  }
  if(!guide?.fixed){
   if(magnify>1&&!detail)y+=Math.min(.69,(magnify-1)*.44)
   span/=magnify
  }
  camera.left=-span*w/h/2;camera.right=-camera.left
  camera.top=span/2*(1+reserved/h);camera.bottom=camera.top-span
  camera.position.set(0,y+(detail?.37:riding?1.9:fit?.46:.68),10);camera.lookAt(0,y,0)
  camera.updateProjectionMatrix()
  const reset=lastView!==view||t<previous
  {
   const {actor,base,bike,movement}=fig
   if(action&&reset){movement.reset(0,0,0,0);movement.time=0}
   actor.root.rotation.y=0
   base.rotation.y=angle
   if(walking||jump){
    const speed=jump?0:view==='walk'?gaitSpeeds.walk:gaitSpeeds.run
    if(reset){movement.reset(0,0,0,0);movement.time=0;fig.distance=0}
    if(jump&&(reset||movement.time>1.62)){movement.time=0;movement.requestJump()}
    const end=movement.time+(reset?(jump?.06:.54):Math.min(.125,t-previous))
    while(end-movement.time>1e-7){
     const dt=Math.min(end-movement.time,1/120)
     movement.plan(dt,0,0,jump?0:1,speed,0)
     const dz=movement.vz*dt
     fig.distance+=dz
     movement.commit(dt,0,fig.distance,0,0,dz)
    }
    actor.perform(movement)
   }else if(action){
    actor.perform(movement,undefined,sample)
   }else actor.pose(0,0,0,riding,!riding&&!detail)
   bike.visible=riding
  }
  lastView=view;previous=t
  guides(fig.actor.root,fig.base,guide)
  renderer.render(scene,camera)
  if(plate){
   plate.place(camera,w,h,fig.base.position,fig.avatar,detail?.04:0,riding?1:0,sample)
  }
 }
 function clearModels(){
  guides()
  if(fig.avatar.model)update(initialAvatar())
 }
 return {draw,update,clearModels}
}
