import {actionArt} from './actionArt'
import {type BowlState,bowlPainter} from './bowl'
import {clamp} from './food'
import type {Dish,Station} from './game'
import type {CueSound} from '../activities/feedback'

type Cue={id:number,start:number,slot:number,removing:boolean,sounded:boolean}
export function kitchen(root:HTMLElement,sound:(name:CueSound)=>void){
 const get=(sel:string)=>root.querySelector<HTMLElement>(sel)!
 const art=actionArt(root),dishBowl=get('#soupBowl'),bowl=bowlPainter(get('#soupBowl canvas') as HTMLCanvasElement)
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const visual:BowlState={ages:new Map(),pumps:0,ice:0,iceAge:1,wave:0,stamp:0,flow:false}
 let time=0,cues:Cue[]=[],moves:Animation[]=[]
 function scoop(id:number){
  if(reduced.matches)return
  const start=cues.reduce((t,q)=>q.removing?t:Math.max(t,q.start+.226),time)
  cues.push({id,start,slot:0,removing:false,sounded:false})
 }
 function remove(d:Dish,id:number){
  if(id<0||reduced.matches||cues.some(q=>q.id===id&&!q.removing&&q.start+.521>time))return
  cues=cues.filter(q=>!q.removing)
  cues.push({id,start:time,slot:d.items.indexOf(id),removing:true,sounded:false})
 }
 function cancelMissing(d:Dish){cues=cues.filter(q=>q.removing||d.items.includes(q.id))}
 function reset(){
  time=0;cues=[];visual.stamp++;art.clear()
  for(const move of moves)move.cancel()
  moves=[]
 }
 function animate(node:HTMLElement,frames:Keyframe[],ms:number){
  if(reduced.matches)return
  moves=moves.filter(m=>m.playState!=='finished'&&m.effect instanceof KeyframeEffect&&m.effect.target!==node)
  for(const anim of node.getAnimations())if(anim.id==='counter-move')anim.cancel()
  moves.push(node.animate(frames,{id:'counter-move',duration:ms,easing:'cubic-bezier(.28,.67,.36,1)'}))
 }
 function resize(){
  animate(dishBowl,[{translate:'0 7%',rotate:'-5deg',scale:.89},{translate:'0 -8%',rotate:'3deg',scale:1.02},{translate:'0 0',rotate:'0deg',scale:1}],320)
 }
 function tip(){
  animate(dishBowl,[{rotate:'0deg',translate:'0 0'},{rotate:'-19deg',translate:'-5% -8%'},{rotate:'4deg',translate:'2% 0'},{rotate:'0deg',translate:'0 0'}],360)
 }
 function transfer(from:DOMRect,target:Station){
  if(reduced.matches)return
  const node=target==='cook'?get('#qs-bowl'):dishBowl
  const r=node.getBoundingClientRect(),dir=target==='cook'?1:-1
  if(!r.width||!from.width)return
  const x=from.x+from.width/2-r.x-r.width/2,y=from.y+from.height/2-r.y-r.height/2
  animate(get(target==='cook'?'#qz-frybar':'.prep-place'),[{opacity:.42},{opacity:1}],260)
  animate(node,[{translate:x+'px '+y+'px',scale:from.width/r.width},
   {translate:(x*.43)+'px '+(y*.53-r.height*.39)+'px',scale:1.07,rotate:(dir*-6)+'deg',offset:.49},
   {translate:'0 0',scale:1,rotate:'0deg'}],460)
 }
 function tick(dt:number){
  time+=dt
  cues=cues.filter(q=>{
   const age=time-q.start
   if(!q.sounded&&age>=(q.removing?.03:.521)){q.sounded=true;sound(q.removing?'tap':'pop')}
   return age<(q.removing?.34:.63)
  })
 }
 function render(d:Dish,scene:Station){
  if(scene==='cook')return
  visual.pumps=d.pumps;visual.ice=d.ice;visual.wave=time;visual.ages.clear();visual.stamp++
  if(cues.length)art.begin()
  else art.clear()
  for(const q of cues){
   const age=time-q.start
   if(q.removing)art.remove(q.id,q.slot,d.size,clamp(age/.34))
   else{
    visual.ages.set(q.id,age-.521)
    if(age>=0)art.scoopFood(d,q.id,clamp(age/.63))
   }
  }
  bowl.paint(d,scene==='result',visual)
 }
 return {tick,render,reset,transfer,resize,scoop,cancelMissing,remove,tip,get busy(){return cues.length>0},get reduced(){return reduced.matches}}
}
