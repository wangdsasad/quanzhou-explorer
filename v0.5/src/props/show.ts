import * as T from 'three'
import {Pen,PI,sin,cos,lit} from '../geometry'
import {Burn} from './festivalBurn'
import {createPiece} from './festivalCatalog'
import {duration,type FestivalToy,type FX} from './festivalTypes'

type Member=[id:number,x:number,z:number,delay:number]
type Cue=[at:number,x:number,height:number,radius:number]
export type ShowPlan={
 id:string,name:string,width:number,depth:number,range:number,snap:number,
 members:Member[],cues:Cue[]
}
export type ShowTicket={plan:ShowPlan,onStart:()=>boolean,onFinish:()=>void}

// All members share a single placement and fuse. Times exclude the fuse.
const plans:ShowPlan[]=[
 {id:'portrait',name:'刺桐留影小秀',width:.8,depth:.62,range:3.6,snap:8.3,
  members:[[9,0,0,0]],
  cues:[[1.25,0,2.75,1.34],[4,-.85,2.4,.91],[4.4,.85,2.4,.91],[7.45,0,2.9,1.64],[10.1,0,2.6,1.36]]},
 {id:'brick',name:'红砖厝主题秀',width:2.14,depth:.87,range:4.9,snap:10.25,
  members:[[12,0,.21,0],[11,-1.52,-.21,1.5],[11,1.52,-.21,3]],
  cues:[[2,0,3,1.6],[4.1,-1.52,2.9,1.4],[5.6,1.52,2.9,1.4],[7.1,0,3.35,1.8],
   [9.25,-1.55,3.22,1.56],[9.25,1.55,3.22,1.56],[9.61,0,4,1.66],[13,0,3.3,2.2]]},
 {id:'lotus',name:'海丝金莲景观秀',width:3.2,depth:1.48,range:6.4,snap:13.85,
  members:[[20,0,-.56,3],[18,0,1,0]],
  cues:[[1.94,-2.4,3.91,1.36],[2.46,2.4,3.91,1.36],[4.7,0,4.2,2.6],
   [7.24,-2,3.9,1.94],[7.65,2,3.9,1.94],[10.1,0,4.33,2.64],
   [12.78,-2.46,4.1,1.66],[12.78,2.46,4.1,1.66],[13.12,0,4.7,2.4],
   [15.52,-1.85,3.92,1.65],[15.96,1.85,3.92,1.65],[17.32,0,4.32,2.7]]}
]
export const showPlan=(id:string)=>plans.find(p=>p.id===id)
export const showDuration=(p:ShowPlan)=>Math.max(...p.members.map(([id,,,delay])=>duration(id)+delay))

function assemble(plan:ShowPlan){
 const model=new T.Group()
 model.name=plan.name
 const members=plan.members.map(([id,x,z,delay])=>{
  const toy=createPiece(id)
  toy.model.position.set(x,0,z)
  model.add(toy.model)
  return {toy,delay,life:duration(id)}
 })
 if(plan.id==='portrait'){
  // The two flower mortars flank the camera and fire on its shutter beats.
  const p=new Pen()
  for(const x of [-.65,.65]){
   p.cyl(x,.15,0,.066,.108,.3,0x176562,12)
   for(const y of [.034,.26])p.cyl(x,y,0,.106,.112,.038,0xffb448,12)
   for(let j=0;j<5;j++){
    const a=2*PI*j/5
    p.ball(x+.078*sin(a),.33+.078*cos(a),-.068,.065,.068,.044,0xd72148,1)
   }
   p.ball(x,.33,-.102,.058,.058,.039,0xffd66f,1,lit)
  }
  model.add(p.finish())
 }
 return {model,members}
}
export function displayShow(id:string):T.Group{
 const plan=showPlan(id)
 return plan?assemble(plan).model:new T.Group()
}

// Launch from the ground, then cast a five-petal flower or two inclined sea
// rings. Once lit the stars fall in world space, independent of camera motion.
function salute(f:FX,t:number,dt:number,[at,x,h,r]:Cue,rings:boolean){
 const u=t-at
 if(u<-.66||u>=dt)return
 const color=rings?0x42ddff:0xff264b,z=.4
 if(u-dt<-.66)f.sound('lift')
 if(u<0){
  const k=1+u/.66,y=.42+(h-.42)*k*(1.65-.65*k)
  f.line(x,y,z,x,y-.27,z,0xffcf67,.026)
  f.dot(x,y,z,0xffffed,.18)
  f.dot(x,y,z,color,.43,.36)
  f.spark(x,y,z,.15*cos(71*t),-.55,.13*sin(93*t),color,.084,.38,3.2,.93,4,Burn.Bead)
  return
 }
 f.sound('bloom')
 f.dot(x,h,z,0xfff9de,1.1)
 for(let i=0;i<160;i++){
  const a=PI*2*(i%80)/80,inner=i>=80
  const speed=r*(rings?1.62:1.09+.52*cos(5*a))*(inner&&!rings?.62:1)
  const vx=speed*sin(a),vy=speed*cos(a),twist=inner?1:-1
  const tint=inner?0xffd057:color
  f.spark(x,h,z,vx,.76+vy*(rings?.62:1)+(rings?.28*twist*vx:0),rings?.72*vy*twist:.25*sin(a*7),
   tint,inner?.128:.17,1.34+.12*cos(9*a),2.36,.74,4.7,Burn.Bead,u)
 }
}

export function createShowToy(plan:ShowPlan,bind:(m:T.Group)=>FX):FestivalToy{
 const {model,members}=assemble(plan)
 return {model,animate(t,dt,fx){
  // bind() repoints the shared particle emitter, so run the parent cues first.
  for(const cue of plan.cues)salute(fx,t,dt,cue,plan.id==='lotus')
  for(const {toy,delay,life} of members){
   const age=t-delay
   if(age>=0&&age<life)toy.animate(age,Math.min(age,dt),bind(toy.model),0)
  }
 }}
}
