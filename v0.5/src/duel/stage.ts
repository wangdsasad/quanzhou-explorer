import * as T from 'three'
import {protagonist} from '../performer'
import type {Avatar} from '../avatar'
import {Locomotion} from '../locomotion'
import {frame as f,rest,sample,type Clip,type Pose} from '../actions/motion'
import {beerBottle,flow,sign,spout} from './props'
import {drinkTime,revealTime,throwTime,type Outcome,type Phase,type Seats} from './rules'

export type Placement={x:number,y:number,z:number,yaw:number,rise:number}
type Actor=ReturnType<typeof protagonist>
const {sin,cos,PI}=Math,smooth=T.MathUtils.smoothstep
const beat=(t:number,start:number,peak:number,end:number)=>smooth(t,start,peak)-smooth(t,peak,end)
const gulps=(t:number)=>beat(t,1.026,1.105,1.28)+.79*beat(t,1.296,1.39,1.575)+beat(t,1.663,1.77,1.98)
const ready:Partial<Pose>={hip:[0,-.037,0],chest:[.066,0,0],head:[-.066,.38,0],
 right:[-.21,.235,.269],left:[.213,.14,.124],elbowL:[1,-.32,-.38],fists:[1,0,0]}
const raised:Partial<Pose>={...ready,hip:[.027,-.113,-.044],right:[-.33,.496,.226],chest:[.174,-.29,0],head:[-.094,.579,.09]}
const strike:Partial<Pose>={...ready,hip:[-.038,-.093,.038],chest:[.183,.149,-.086],head:[-.076,.215,0],
 right:[-.142,.411,.477],left:[.235,.198,.103],elbowR:[-.39,-1,-.06]}
const call:Clip={id:'call',name:'亮拳',mode:'hold',frames:[
 f(0,ready),f(.22,raised),f(.39,{...ready,right:[-.256,.267,.39]}),f(.57,raised),
 f(revealTime,strike),f(1.04,{...strike,hip:[-.024,-.057,.015]}),f(1.73,strike),f(throwTime,ready)]}
const offer:Partial<Pose>={...ready,hip:[0,-.034,.081],chest:[.195,.146,.032],head:[-.208,.024,-.076],
 right:[-.17,.787,.345],left:[.082,.486,.362],elbowL:[.94,-.79,-.22]}
const sip:Partial<Pose>={hip:[0,-.119,.022],chest:[-.114,.169,0],head:[-.835,.127,-.055],
 right:[-.258,.451,.283],left:[.126,.188,.239],elbowR:[-.9,-.6,-.36]}
const startled:Partial<Pose>={...sip,right:[-.379,.497,.298],left:[.462,.359,.255],elbowL:[1,-.62,-.41]}
const drinker:Clip={id:'drink',name:'仰头接酒',mode:'hold',frames:[
 f(0,ready),f(.38,{...ready,head:[.286,.291,.12],chest:[.22,0,0]}),
 f(.69,{...startled,hip:[0,-.093,-.049],head:[-.273,.244,.128],chest:[-.096,.182,0]}),
 f(.963,sip),f(1.124,{...startled,right:[-.436,.581,.208],left:[.549,.424,-.053]}),
 f(1.307,sip),f(1.53,{...sip,right:[-.236,.321,.329]}),f(1.784,startled),f(2.065,sip),
 // Swallow, step back, catch the balance and wind up for a hiccup.
 f(2.207,{hip:[-.035,-.18,-.018],chest:[.193,.36,-.062],head:[.148,.177,.06],
  right:[-.056,.593,.186],left:[.078,.18,.245]}),
 f(2.374,{hip:[-.081,-.083,-.045],chest:[-.343,.454,.227],head:[.075,.072,-.26],
  right:[-.49,.804,.137],left:[.591,.29,.16]}),
 f(2.61,{hip:[.021,-.262,.018],chest:[.395,.38,-.09],head:[.105,.095,.088],
  right:[-.048,.199,.25],left:[.126,.263,.218]}),
 f(2.722,{hip:[0,.013,-.018],chest:[-.202,.477,.105],head:[-.434,.073,-.07],
  right:[-.43,.493,.261],left:[.371,.406,.349]}),
 f(2.938,{hip:[-.012,-.124,.027],chest:[.168,.401,-.104],head:[.206,.1,.127],
  right:[-.054,.582,.18],left:[.112,.182,.253]}),
 f(3.163,{...sip,hip:[.062,-.065,0],chest:[-.04,.24,.148],head:[.17,.23,-.14],right:[-.053,.58,.172]}),
 f(drinkTime,ready)]}
const server:Clip={id:'serve',name:'翻瓶倒酒',mode:'hold',frames:[
 f(0,ready),f(.268,{...ready,hip:[-.025,-.133,.022],chest:[.29,-.132,.107],right:[-.33,.07,.185],head:[.29,.04,0]}),
 f(.423,{...ready,right:[-.365,.452,.352],left:[.086,.262,.279],chest:[.126,-.037,0]}),
 f(.675,{...ready,hip:[.017,-.096,-.058],chest:[-.167,-.298,.067],head:[.033,.606,-.14],
  right:[-.43,.822,-.059],left:[.27,.381,.397]}),
 f(.827,{...ready,hip:[.02,-.062,.038],chest:[.051,-.094,0],head:[-.132,.23,-.071],
  right:[-.441,.875,.192],left:[.302,.195,.279]}),
 f(.938,{...offer,hip:[0,-.092,.089],chest:[.271,.116,-.067],left:[.369,.188,-.157]}),
 f(1.155,offer),f(1.465,{...offer,left:[.148,.44,.364]}),f(1.87,offer),
 f(2.108,{...offer,hip:[0,-.045,.065],left:[.288,.216,.269]}),
 f(2.36,{...ready,right:[-.392,.633,.265],left:[.391,.14,.015],head:[.052,.166,.115],chest:[-.119,.12,.093]}),
 f(2.597,{...ready,hip:[0,-.136,-.016],right:[-.346,.125,.142],head:[.171,.276,0]}),
 f(2.875,{...ready,right:[-.352,.792,.139],left:[.207,.123,.1],chest:[-.107,-.204,.131],head:[-.133,.49,-.14]}),
 f(3.165,{...ready,right:[-.237,.45,.299],head:[.155,.389,-.084],chest:[.187,.06,.085]}),
 f(drinkTime,ready)]}

// Each foot advances in world space on its own beat. Translate it back into
// actor space so a planted sole stays put while the hips surge or turn.
function footwork(p:Pose,m:Locomotion,t:number,serving:boolean,yaw:number,legScale:number){
 const shift=serving?
  .348*(smooth(t,.567,.954)-smooth(t,2.195,2.966))+.032*beat(t,.786,.932,1.151)+.034*gulps(t):
  .145*smooth(t,.521,.919)-.321*smooth(t,2.097,2.47)+.176*smooth(t,2.682,3.264)
 for(let j=0;j<2;j++){
  const v=j?p.footL:p.footR,foot=m.feet[j]
  let travel=0
  function step(from:number,to:number,advance:number,height:number){
   const u=smooth(t,from,to)
   travel+=advance*u
   v[1]+=height*sin(PI*u)
  }
  if(serving){
   if(!j){step(.541,.915,.463,.126);step(2.501,2.968,-.463,.075)}
   else{step(.903,1.232,.236,.067);step(2.112,2.533,-.236,.052)}
  }else if(!j){
   step(.499,.787,.182,.069);step(2.33,2.607,-.239,.129);step(2.653,2.942,.057,.074)
  }else{
   step(.786,1.032,.076,.052);step(2.092,2.361,-.371,.116);step(2.94,3.285,.295,.061)
  }
  const angle=yaw-1.12,x=foot.lateral,z=foot.forward
  v[0]+=cos(yaw)*(travel-shift)+x*(cos(angle)-1)-z*sin(angle)
  v[2]+=(sin(yaw)*(travel-shift)+x*sin(angle)+z*(cos(angle)-1))/legScale
 }
 return shift
}

function mirror(p:Pose){
 for(const [r,l] of [['right','left'],['elbowR','elbowL'],['footR','footL']] as const){
  const a=p[r];p[r]=p[l];p[l]=a
  p[r][0]*=-1;p[l][0]*=-1
 }
 p.hip[0]*=-1
 for(const k of ['head','chest'] as const){p[k][1]*=-1;p[k][2]*=-1}
 const pitch=p.feet[0];p.feet[0]=p.feet[1];p.feet[1]=pitch
 const grip=p.fists[0];p.fists[0]=p.fists[1];p.fists[1]=grip
}
// A duel borrows the live player, including the exact pose they were in.
// Restoring the rig also covers an exit while a reveal hides the real hand.
function borrow(root:T.Group){
 const parent=root.parent,restore:(()=>void)[]=[]
 root.traverse(node=>{
  const p=node.position.clone(),r=node.rotation.clone(),s=node.scale.clone(),visible=node.visible
  restore.push(()=>{
   node.position.copy(p);node.rotation.copy(r);node.scale.copy(s);node.visible=visible
  })
 })
 return ()=>{
  root.removeFromParent()
  for(const reset of restore)reset()
  parent?.add(root)
  root.updateWorldMatrix(true,true)
 }
}

export function performanceStage(scene:T.Scene){
 const stage=new T.Group(),bottle=beerBottle(),pour=flow(stage)
 stage.name='duel';stage.add(bottle);bottle.visible=false
 const view={left:new T.Vector3(),right:new T.Vector3(),zoom:0,kick:0}
 const mouth=new T.Vector3(),tip=new T.Vector3(),grip=new T.Vector3(),axis=new T.Vector3()
 function makeFigure(a:Avatar,i:0|1,actor:Actor,floor:number,borrowed:boolean){
  const motion=new Locomotion(()=>0),hand=actor.gesture(i)
  const head=actor.root.getObjectByName('head')!,anchor=i?view.right:view.left
  const crown=[.145,.2,.161,.17,.176][a.hat]*a.torso/100
  motion.setStyle(a.gait);motion.reset(0,0,0,0)
  stage.add(actor.root);actor.root.visible=true
  const signs=Array.from({length:6},(_,n)=>sign(n,a.skin))
  const d=i===0?1:-1
  // Only the replacement fingers use the actor's silhouette material.
  const skin=hand.fist.children.find(o=>o instanceof T.Mesh)
  if(skin instanceof T.Mesh){
   for(const model of signs)model.traverse(o=>{
    if(o instanceof T.Mesh)o.material=skin.material
   })
  }
  for(const model of signs){
   stage.add(model);model.visible=false
   model.rotation.set(.08,d*.29,-d*.84,'YXZ')
   model.scale.set(d*1.15,1.15,1.15)
  }
  const pose=structuredClone(rest)
  let visible:T.Group|undefined
  function update(phase:Phase,t:number,time:number,win:Outcome,move?:Seats){
   const isDrink=phase==='drink',throwing=phase==='throw'
   const track=isDrink?(win===i?server:drinker):call
   sample(track,isDrink||throwing?t:0,pose)
   let shift=0,yaw=1.12
   if(isDrink){
    yaw+=.225*(smooth(t,.462,.91)-smooth(t,2.15,3.307))
    shift=footwork(pose,motion,t,win===i,yaw,a.legs/100)
    const gulp=gulps(t)
    if(i!==win){
     pose.chest[0]-=.132*gulp;pose.head[0]-=.155*gulp
     pose.hip[1]-=.076*gulp;pose.hip[2]-=.012*gulp
     pose.head[2]+=.085*gulp
    }else{
     pose.chest[0]+=.088*gulp;pose.hip[2]+=.04*gulp
     pose.head[0]-=.071*gulp
    }
   }else if(!throwing){
    pose.chest[0]+=.016*sin(time*2.45+i);pose.head[0]+=.03*sin(time*2.1+i)
    pose.right[1]+=.014*sin(time*3.2+i)
   }
   if(i)mirror(pose)
   actor.root.position.set(-d*(.67-shift),floor,0)
   actor.root.rotation.set(0,d*yaw,0)
   actor.perform(motion,undefined,{pose,weight:1,breath:.004*sin(time*2.56+i)})
   // Follow the centre of the moving head, with vertical space for its hat.
   head.localToWorld(anchor.set(0,.138,-.015))
   anchor.y+=crown+.18
   if(visible)visible.visible=false
   if(throwing&&move&&t>=revealTime&&t<1.87){
    hand.hand.visible=hand.fist.visible=false
    visible=signs[move[i].hand];visible.visible=true
    stage.worldToLocal(hand.palm.getWorldPosition(visible.position))
   }
  }
  function dispose(){
   if(!borrowed){actor.root.removeFromParent();actor.dispose()}
   for(const model of signs){model.removeFromParent();model.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose()})}
  }
  return {actor,hand,update,dispose}
 }
 type Figure=ReturnType<typeof makeFigure>
 const figures:Figure[]=[]
 let restore:(()=>void)|undefined
 function begin(a:Avatar,b:Avatar,player:Actor,site:Placement,seat:0|1=0){
  end()
  restore=borrow(player.root)
  stage.position.set(site.x,site.y,site.z);stage.rotation.y=site.yaw
  scene.add(stage)
  figures.push(makeFigure(a,0,seat===0?player:protagonist(a.template,a),0,seat===0))
  figures.push(makeFigure(b,1,seat===1?player:protagonist(b.template,b),site.rise,seat===1))
  draw('pick',0,0,-1)
 }
 function end(){
  stage.removeFromParent()
  for(const figure of figures)figure.dispose()
  figures.length=0
  restore?.();restore=undefined
  bottle.visible=false;pour(tip,mouth,-1)
  view.zoom=view.kick=0
 }
 function draw(phase:Phase,t:number,time:number,win:Outcome,move?:Seats){
  if(!figures.length)return view
  const serving=phase==='drink'&&win!==-1
  const direction=win===0?1:-1
  const brace=serving?beat(t,.37,.689,.955):0
  const impact=serving?beat(t,1.022,1.087,1.315):0
  const hiccup=serving?beat(t,2.607,2.72,2.94):0
  view.zoom=serving?.322*(smooth(t,.59,1.073)-smooth(t,2.02,2.418))+.073*impact+.106*hiccup:
   phase==='throw'?.15*(smooth(t,.26,.76)-smooth(t,1.76,throwTime)):0
  view.kick=direction*.014*impact*sin((t-1.022)*68)
  for(const fig of figures)fig.update(phase,t,time,win,move)
  bottle.visible=false
  let flowTime=-1
  if(serving){
   const d=direction,from=figures[win],to=figures[1-win]
   const lift=smooth(t,.723,.959)-smooth(t,2.089,2.36)
   const gulp=gulps(t)
   // Keep the fingers on the near side of the glass. Request a grip one
   // bottle length back along the pour, plus a narrow gap for the foam.
   stage.worldToLocal(to.actor.mouth(mouth))
   const dip=.464+.269*gulp+.031*sin(17*t),depth=.198
   axis.set(d*cos(dip)*cos(depth),-sin(dip),-cos(dip)*sin(depth))
   const clearance=.022-.011*gulp+.07*smooth(t,2.042,2.135)
   grip.copy(mouth).addScaledVector(axis,-spout.y-clearance)
   grip.z+=.036
   from.actor.aimGrip(win,stage.localToWorld(grip),lift)
   stage.worldToLocal(from.hand.fist.getWorldPosition(bottle.position))
   bottle.position.z-=.036
   // Aim from the actual reach-limited fist. Rotate in opposite directions
   // for the two winners without reflecting the printed label.
   axis.subVectors(mouth,bottle.position)
   const turn=smooth(t,.735,.969)-smooth(t,2.076,2.352)
   const tilt=Math.atan2(Math.hypot(axis.x,axis.z),axis.y)
   const yaw=Math.atan2(-axis.z,Math.max(.001,d*axis.x))
   const windup=.07-.694*brace-.334*beat(t,2.203,2.369,2.548)
   bottle.rotation.set(0,d*yaw*turn,-d*T.MathUtils.lerp(windup,tilt,turn),'YXZ')
   const s=smooth(t,.129,.329)-smooth(t,2.42,2.649)
   bottle.visible=s>.01;bottle.scale.setScalar(s)
   bottle.updateMatrix();tip.copy(spout).applyMatrix4(bottle.matrix)
   flowTime=(t-.97)/1.13
  }
  pour(tip,mouth,flowTime)
  return view
 }
 return {begin,end,draw}
}
