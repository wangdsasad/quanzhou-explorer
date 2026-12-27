import type {mountainRoute} from './route'

type Guide=Pick<ReturnType<typeof mountainRoute>,'stops'|'at'|'nearest'>&{index:number,names:readonly string[]}
type Point={x:number,z:number}
type View={glyph:string,hint:string,look:Point}
type Mark=Point&View&{s:number,other?:View}
export type HikePlan={
 id:'peak'|'steps'|'entry'|'rock',route:number,title:string,place:string,
 start:number,at:Guide['at'],nearest:Guide['nearest'],marks:Mark[],lines:[string,string]
}

// The two approaches share the steps and the summit, but their station numbers
// differ. Bind plans to named stops on the current guide, never change selection.
export function hikePlans(guide:Guide){
 const plans:HikePlan[]=[]
 const {at,nearest,index:route,names,stops}=guide
 function section(id:HikePlan['id'],title:string,place:string,offsets:number[],
                  first:[string,string,number|Point],middle:[string,string],
                  last:[string,string,number|Point],lines:[string,string]){
  const start=stops[names.indexOf(place)]
  if(!Number.isFinite(start)||offsets.some((d,i)=>!Number.isFinite(d)||d-(offsets[i-1]??0)<4||start+d>stops.at(-1)!+.01))return
  const marks:Mark[]=offsets.map((d,i)=>{
   const s=start+d,{x,z}=at(s)
   const view=(glyph:string,hint:string,aim:number|Point):View=>{
    const p=typeof aim==='number'?at(s+aim):aim
    return {glyph,hint,look:{x:p.x,z:p.z}}
   }
   if(i===1)return {x,z,s,...view(middle[0],'前望',10),other:view(middle[1],'回望',-10)}
   return {x,z,s,...view(...(i?last:first))}
  })
  plans.push({id,route,title,place,start,at,nearest,marks,lines})
 }
 if(!stops.length)return plans
 const peak=stops[names.indexOf('峰旁公路')],end=stops.at(-1)!
 if(end>peak+50){
  // The side sign and summit plaque are game scenery on extended guides.
  const sign=at(peak+12),top=at(end)
  section('peak','峰顶寻碑','峰旁公路',[8,42,end-peak],
   ['径','找山径牌',{x:sign.x+2.02,z:sign.z-1.45}],['云','弯'],
   ['峰','看峰点石牌',{x:top.x+2.82,z:top.z+2.62}],
   ['循石径，云过肩头，山名落在石上。','来路弯了两弯，转身已到峰顶。'])
 }
 if(route===1){
  // The first station is the authored doorway 14 m in front of the relief.
  const door=at(0)
  section('rock','老君留影','老君岩像前',[5.5,31,stops[1]],
   ['岩','回望石像',{x:door.x,z:door.z-14}],['林','石'],['幽','沿山路看',12],
   ['走过石像，树影一层深过一层。','再回头，石径把山门藏进了弯里。'])
 }else{
  section('entry','泉山入径','步道入口',[14,68,126],
   ['入','望向坡上',12],['翠','远'],['折','找弯后小路',12],
   ['拐过坡脚，一路新绿迎面来。','回望长坡，来时的路细如一线。'])
 }
 section('steps','石阶问高','山腰岔口',[12,46,98],
  ['岔','回看岔口',-12],['登','叠'],['岭','望向上坡',12],
  ['石阶接着石阶，抬头又见一重岭。','一层层石阶，叠起脚下的山腰。'])
 return plans
}

export type HikeRecord={index:number,choice:0|1,seen:number}
export type HikeBook=Partial<Record<HikePlan['id'],HikeRecord>>
const empty=():HikeRecord=>({index:0,choice:0,seen:0})
export function readBook(raw:string|null):HikeBook{
 const book:HikeBook={}
 try{
  const parsed=JSON.parse(raw??'{}')
  for(const key of ['peak','rock','entry','steps'] as const){
   const r=parsed?.[key]
   if(r&&[0,1,2].includes(r.index)&&[0,1].includes(r.choice)&&[0,1,2,3].includes(r.seen))
    book[key]={index:r.index,choice:r.choice,seen:r.seen}
  }
 }catch{ /* A damaged local entry must not prevent starting a walk. */ }
 return book
}

const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z)
const angle=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a))
const bearing=(p:Point,q:Point)=>Math.atan2(q.x-p.x,q.z-p.z)
export const focusSeconds=.95
export type HikeCue='walk'|'return'|'look'|'hold'|'done'|'away'|'pause'
export type HikeFrame={
 cue:HikeCue,s:number,turn:number,metres:number,focus:number,view:View,stamp?:string
}

// A high-water mark, not accumulated mileage. Loops, idle input, travelling
// under guidance and arriving at a target by other means cannot earn an imprint.
export function hikeRun(plan:HikePlan,record=empty()){
 const {marks,at,nearest}=plan
 let {index,choice,seen}=record
 const start=index?marks[index-1].s:plan.start
 let verified=start,prev=at(start) as Point,lastYaw:number|undefined,hold=0,looking:View|undefined
 const done=()=>index===marks.length
 const checkpoint=():HikeRecord=>({index:done()?0:index,choice,seen})
 function tick(dt:number,x:number,z:number,yaw:number,onFoot:boolean,manual:boolean):HikeFrame{
  const mark=marks[Math.min(index,marks.length-1)]
  const p={x,z},step=distance(prev,p),elapsed=Math.min(.125,Math.max(0,dt))
  const before=prev,turned=lastYaw===undefined?0:Math.abs(angle(yaw-lastYaw))
  prev=p;lastYaw=yaw
  const {s,offset}=nearest(x,z)
  const result=(cue:HikeCue,aim:Point,metres:number,view:View=mark):HikeFrame=>
   ({cue,s,turn:angle(bearing(p,aim)-yaw),metres,focus:hold/focusSeconds,view})
  if(done())return result('done',p,0)
  const far=offset>24||s<plan.start-24||s>marks.at(-1)!.s+24
  if(!onFoot||!elapsed||far||step>elapsed*5.4+.045){
   hold=0
   return result(far?'away':'pause',p,0)
  }
  if(manual&&step>1e-5&&offset<4&&s>verified){
   const from=at(verified),advance=s-verified,priorOffset=distance(before,from)
   let continuous=advance<=step*1.5+.85&&priorOffset<4.2
   // At a tight inside turn the nearest projection can switch from one
   // leg to the next in a single small step. Require a verified approach,
   // two close projections, a real bend and forward motion on the new leg.
   if(!continuous&&advance<=3.6&&offset<=1.8&&priorOffset<=1.8){
    const next=at(s)
    continuous=from.dx*next.dx+from.dz*next.dz<.65&&
     Math.abs(nearest(before.x,before.z).s-verified)<.2&&
     (x-before.x)*next.dx+(z-before.z)*next.dz>0
   }
   if(continuous)verified=Math.min(s,mark.s)
  }
  const gap=s-verified>.85&&verified<mark.s-1.8
  const away=gap||offset>=4
  if(away||distance(mark,p)>1.8||verified<mark.s-1.8){
   hold=0
   const goal=away?verified:mark.s
   const aim=away?at(verified):at(s+Math.max(-4,Math.min(4,goal-s)))
   return result(away?'return':'walk',aim,away?distance(p,aim):Math.max(Math.abs(goal-s),distance(p,mark)))
  }
  const diff=(v:View)=>Math.abs(angle(bearing(p,v.look)-yaw))
  const view=mark.other&&diff(mark.other)<diff(mark)?mark.other:mark
  if(view!==looking){hold=0;looking=view}
  if(diff(view)>.42||manual||step>elapsed*.14||turned>elapsed*.65){
   hold=0
   return result('look',view.look,0,view)
  }
  hold+=elapsed
  if(hold<focusSeconds)return result('hold',view.look,0,view)
  if(mark.other)choice=view===mark.other?1:0
  verified=mark.s;index++;hold=0
  if(done())seen|=1<<choice
  const next=marks[index]??mark
  return {...result(done()?'done':'walk',next,next.s-mark.s,next),stamp:view.glyph}
 }
 return {start,checkpoint,tick,get index(){return index},get choice(){return choice},get verified(){return verified},get complete(){return done()}}
}
