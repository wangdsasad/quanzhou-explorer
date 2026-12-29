import {displayName} from '../avatar'
import './style.css'
import {cast,template,isCustom,readLocal,saveLocal,type Avatar} from '../avatar'
import type {LiveRound} from './nearby'
import type {streetDuel} from './street'
import {handDrawing} from './props'
import {calls,opponent,legal,winner,drinkTime,revealTime,throwTime,type Pick,type Seats,type Phase,type Outcome} from './rules'

const $=<E extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as E
type AudioBus={unlock:()=>void,context?:AudioContext}
const handKeys='ASDFGH',beat=.65,preferenceKey='duel.v1'
export function createDuel(audio:AudioBus,resume:()=>void,street:ReturnType<typeof streetDuel>){
 const hud=$('duelHud')
 const mode=$<HTMLSelectElement>('duelMode'),rival=$<HTMLSelectElement>('duelRival')
 const lock=$<HTMLButtonElement>('duelLock')
 const limit=$<HTMLSelectElement>('duelLimit'),count=$('duelCount'),guide=$('duelGuide'),time=$('duelTime')
 const words=$('duelWords').querySelectorAll('strong')
 let phase:Phase='closed',me:Avatar,turn=0,show=false,credited=false
 let score=[0,0],round=1,hand=-1,call=-1,first:Pick|undefined,computer:Pick|undefined
 let moves:Seats|undefined,win:Outcome=-1
 let timer=0,clock=0,remaining=0
 let link:LiveRound|undefined,otherLocked=false
 const pair=()=>!link&&mode.value==='pair'
 const label=(i:number)=>link?(link.seat===i?'你':'对方'):pair()?(i?'右方':'左方'):i?cast[+rival.value].name:'你'
 cast.forEach(({name},i)=>rival.add(new Option(name,String(i))))
 const saved=readLocal(preferenceKey)
 let hasRival=false
 if(saved&&typeof saved==='object'){
  const prefs=saved as Record<string,unknown>
  if(prefs.mode==='pair')mode.value='pair'
  if(typeof prefs.rival==='string'&&[...rival.options].some(o=>o.value===prefs.rival)){
   rival.value=prefs.rival;hasRival=true
  }
  if([...limit.options].some(o=>o.value===prefs.limit))limit.value=String(prefs.limit)
 }
 function persist(){
  saveLocal(preferenceKey,{mode:mode.value,rival:hasRival?rival.value:undefined,limit:limit.value})
 }
 const digits=Array.from({length:6},(_,n)=>{
  const b=document.createElement('button')
  b.innerHTML=handDrawing(n)+'<span><kbd>'+handKeys[n]+'</kbd> '+n+' 指</span>'
  b.setAttribute('aria-keyshortcuts',handKeys[n]);b.dataset.n=String(n)
  b.setAttribute('aria-label',n===0?'握拳，零指':'出 '+n+' 指')
  b.onclick=()=>selectHand(n);$('duelHand').append(b);return b
 })
 const totals=Array.from({length:6},()=>{
  const b=document.createElement('button')
  b.onclick=()=>selectCall(Number(b.dataset.n))
  $('duelCall').append(b);return b
 })
 function selected(){
  for(const [n,b] of digits.entries())b.setAttribute('aria-pressed',String(n===hand))
  for(const b of totals)b.setAttribute('aria-pressed',String(Number(b.dataset.n)===call))
  lock.disabled=!legal({hand,call})
 }
 function updateTime(){
  const text=!+limit.value?'不限时':hand<0?'出手后 '+limit.value+' 秒':Math.ceil(remaining)+' 秒'
  if(time.textContent!==text)time.textContent=text
  time.classList.toggle('urgent',hand>=0&&+limit.value>0&&remaining<=3)
 }
 $('duelChange').onclick=()=>selectHand(-1)
 function handHint(){
  guide.textContent='按数字喊总数 '+hand+'–'+(hand+5)+(hand===5?'（按 0 喊十）':'')
 }
 function selectCall(n:number){
  if(phase!=='pick')return
  if(hand<0){guide.textContent='先按 A S D F G H 选手势，再按数字喊总数。';return}
  if(!legal({hand,call:n})){
   call=-1;selected()
   guide.textContent='出 '+hand+' 指只能喊 '+hand+' 到 '+(hand+5)+'，请重新选数字。';return
  }
  call=n;selected()
  guide.textContent='出 '+hand+' 指，喊 '+n+'「'+calls[n]+'」'+(+limit.value?' · 到时自动锁定':'')
 }
 function selectHand(n:number){
  if(phase!=='pick')return
  if(hand<0||n<0)remaining=+limit.value
  hand=n;call=-1;updateTime()
  const offset=Math.max(n,0)
  totals.forEach((b,i)=>{
   const v=i+offset
   b.dataset.n=String(v);b.disabled=n<0
   b.setAttribute('aria-keyshortcuts',String(v%10))
   b.innerHTML='<b>'+v+'</b><span>'+calls[v]+(v===10?' · 按 0':'')+'</span>'
  })
  $('duelHand').hidden=n>=0
  $('duelChange').hidden=$('duelCall').hidden=n<0
  $('duelChange').textContent=n<0?'':'‹ '+n+' 指'
  if(n<0)guide.textContent='按字母出指，再按数字猜总数'
  else handHint()
  selected()
 }
 function board(){
  if(link){
   const {seat,names}=link
   $('duelP1').textContent=(!seat?'我 · ':'')+names[0]
   $('duelP2').textContent=(seat?'我 · ':'')+names[1]
  }else{
   $('duelP1').textContent=(pair()?'左方':'我')+' · '+(displayName(me))
   $('duelP2').textContent=(pair()?'右方 · ':'电脑 · ')+cast[+rival.value].name
  }
  $('duelScore1').textContent=String(score[0]);$('duelScore2').textContent=String(score[1])
  $('duelRound').textContent='第 '+round+' 拳'
 }
 function panels(next:Phase){
  timer=0;phase=next
  const choosing=phase==='pick',over=phase==='result'
  hud.dataset.phase=phase
  count.hidden=phase!=='countdown'
  mode.disabled=rival.disabled=limit.disabled=!!link||!choosing||turn===1
  $('duelPick').hidden=!choosing;$('duelHandoff').hidden=phase!=='pass'
  $('duelVerdict').hidden=choosing||phase==='pass'
  $('duelAgain').hidden=!over
  $('duelReplay').hidden=!over||!!link
  $('duelAgain').innerHTML='<kbd>空格</kbd> '+(link?'收拳离开':'再来一拳')
  $('duelSkip').hidden=over||!!link
  $('duelWords').hidden=true
  board()
 }
 function startPick(side=0){
  turn=link?.seat??side
  if(!side){
   first=undefined;win=-1;moves=undefined;show=credited=false
   // Commit before the human makes either choice. Keep both picks private
   // through handoff, including in the public game state.
   computer=link||pair()?undefined:opponent()
  }
  panels('pick');selectHand(-1)
  $('duelTurn').textContent=link?(link.seat?'你在右侧':'你在左侧'):pair()?label(turn)+'暗选':'请出拳'
  lock.innerHTML='<kbd>空格</kbd> '+(pair()?'锁定'+label(turn):'锁定')
 }
 function restart(){
  score=[0,0];round=1
  startPick()
  if(link)street.begin(...link.people,link.seat)
  else street.begin(me,template(+rival.value))
 }
 mode.onchange=()=>{persist();restart()}
 rival.onchange=()=>{hasRival=true;persist();restart()}
 limit.onchange=()=>{persist();remaining=+limit.value;updateTime();if(hand>=0&&call<0)handHint()}
 function countdown(n:number){
  count.style.setProperty('--left','1')
  count.firstElementChild!.textContent=String(n)
  cue(758,405,.095,.075)
 }
 function perform(){
  show=false;panels('throw')
  $('duelResult').textContent='请学习！'
  $('duelSum').textContent='准备亮拳'
 }
 function announce(){
  if(!moves||show)return
  show=true
  if(!credited&&win!==-1)score[win]++
  credited=true;board()
  const [a,b]=moves,total=a.hand+b.hand
  const title=win===-1?(a.call===total?'都猜中了，平手':'都没猜中，平手'):label(win)+'赢了！'
  $('duelResult').textContent=title
  $('duelSum').textContent=a.hand+' + '+b.hand+' = '+total+'　·　'+label(0)+'喊 '+a.call+'，'+label(1)+'喊 '+b.call
  words.forEach((w,i)=>{
   const move=moves![i]
   w.textContent=calls[move.call]+'！'
   w.classList.toggle('hit',move.call===total)
  })
  $('duelWords').hidden=false
 }
 function finish(){
  announce();panels('result')
  if(win!==-1)$('duelResult').textContent=label(win)+'赢了 · 承让！'
  else if(!link)$('duelResult').textContent+='，再来！'
 }
 function reveal(both:Seats){
  moves=both;win=winner(both)
  selectHand(-1);panels('countdown');countdown(3)
  $('duelResult').textContent='准备亮拳！'
  $('duelSum').textContent='双方已锁定'
 }
 // Exchange the actual picks only once both players have locked in.
 function receive(move?:Pick){
  if(!link||(phase!=='pick'&&phase!=='wait'))return
  if(!move){
   if(otherLocked)return
   otherLocked=true
   if(first)link.lock(first)
   else $('duelTurn').textContent='对方已锁定'
  }else if(otherLocked&&first&&legal(move)){
   reveal(link.seat?[move,first]:[first,move])
  }
 }
 lock.onclick=()=>{
  if(phase!=='pick'||!legal({hand,call}))return
  audio.unlock()
  const move={hand,call}
  if(link){
   first=move
   selectHand(-1);panels('wait')
   $('duelResult').textContent='已锁定'
   $('duelSum').textContent='等对方出拳 · Esc 可离开'
   link.lock()
   if(otherLocked)link.lock(first)
   return
  }
  if(pair()&&!turn){
   first=move
   selectHand(-1);panels('pass');$('duelPass').focus({preventScroll:true})
   return
  }
  reveal(pair()?[first!,move]:[move,computer!])
 }
 $('duelPass').onclick=()=>{if(phase==='pass')startPick(1)}
 $('duelReplay').onclick=()=>{if(!link&&phase==='result')perform()}
 $('duelAgain').onclick=()=>{if(phase==='result'){if(link)close();else{round++;startPick()}}}
 $('duelSkip').onclick=()=>{if(link)return;if(phase==='countdown'||phase==='throw'||phase==='drink')finish()}
 // Short percussive cues, sharing the existing in-game audio switch.
 function cue(frequency:number,end:number,seconds:number,gain:number){
  const ctx=audio.context
  if(!ctx)return
  const o=ctx.createOscillator(),g=ctx.createGain(),now=ctx.currentTime
  o.frequency.setValueAtTime(frequency,now);o.frequency.exponentialRampToValueAtTime(end,now+seconds)
  g.gain.setValueAtTime(.0001,now);g.gain.linearRampToValueAtTime(gain,now+.006)
  g.gain.exponentialRampToValueAtTime(.0001,now+seconds)
  o.connect(g).connect(ctx.destination);o.start();o.stop(now+seconds)
 }
 // A filtered burst follows the rush of the pour. Use the same output
 // and mute switch as the existing synthesized footstep effects.
 function burst(from:number,to:number,length:number,volume:number){
  const ctx=audio.context
  if(!ctx)return
  const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
  const noise=ctx.createBuffer(1,Math.ceil(length*ctx.sampleRate),ctx.sampleRate)
  const values=noise.getChannelData(0),now=ctx.currentTime
  for(let i=0;i<values.length;i++)values[i]=Math.random()*2-1
  source.buffer=noise;filter.type='bandpass';filter.Q.value=.94
  filter.frequency.setValueAtTime(from,now);filter.frequency.exponentialRampToValueAtTime(to,now+length)
  gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(volume,now+.036)
  gain.gain.exponentialRampToValueAtTime(.0005,now+length)
  source.connect(filter).connect(gain).connect(ctx.destination);source.start()
 }
 function tick(dt:number,elapsed:number){
  if(hud.hidden)return
  // Keep the two live timelines close even on slower devices.
  if(link)dt=Math.min(.5,elapsed)
  clock+=dt
  const old=timer;timer+=dt
  const hit=(at:number)=>old<at&&timer>=at
  if(phase==='pick'&&hand>=0&&+limit.value){
   remaining=Math.max(0,remaining-elapsed);updateTime()
   if(!remaining){
    if(legal({hand,call}))lock.click()
    else{selectHand(-1);guide.textContent='倒计时结束，未喊数。请重新出手。'}
   }
  }else if(phase==='countdown'){
   if(hit(beat))countdown(2)
   if(hit(2*beat))countdown(1)
   if(timer>=3*beat)perform()
   else count.style.setProperty('--left',String(1-(timer%beat)/beat))
  }else if(phase==='throw'){
   if(hit(.19)||hit(.51))cue(193,56,.17,.16)
   if(hit(revealTime)){cue(270,48,.27,.24);announce()}
   if(timer>=throwTime){
    if(win===-1)finish()
    else{
     panels('drink')
     $('duelResult').textContent=label(win)+'举瓶 · '+label(1-win)+'喝啤酒！'
    }
   }
  }else if(phase==='drink'){
   if(hit(.41))cue(1680,1630,.31,.047)
   if(hit(.68))burst(380,1780,.34,.19)
   if(hit(.91))cue(157,42,.26,.23)
   if(hit(1.08)){burst(4600,630,.52,.32);cue(368,81,.22,.13)}
   if(hit(1.39)||hit(1.77)){cue(185,478,.16,.09);burst(3000,740,.27,.15)}
   if(hit(2.36))cue(146,52,.17,.13)
   if(hit(2.72)){cue(149,79,.22,.083);burst(405,220,.26,.15)}
   if(timer>=drinkTime)finish()
  }
  street.draw(dt,phase,timer,clock,win,moves)
 }
 function close(){
  if(phase==='closed')return
  const session=link,done=phase==='result'
  link=undefined;otherLocked=false
  phase='closed';street.end()
  first=computer=moves=undefined;show=false
  hud.hidden=true;document.body.classList.remove('dueling');resume()
  session?.leave(done)
 }
 function cycle(select:HTMLSelectElement){
  if(select.disabled)return
  select.selectedIndex=(select.selectedIndex+1)%select.options.length
  select.dispatchEvent(new Event('change'))
 }
 // Consume the game keys before the walk and flight handlers see them.
 window.addEventListener('keydown',e=>{
  if(hud.hidden||e.ctrlKey||e.altKey||e.metaKey)return
  const k=e.code,letter=k.startsWith('Key')?k.slice(3):''
  const digit=/^(Digit|Numpad)[0-9]$/.test(k)
  const finger=letter?handKeys.indexOf(letter):-1
  const skip=k==='Enter'&&['countdown','throw','drink'].includes(phase)
  if(!skip&&finger<0&&!digit&&!['Escape','Space','Backspace','KeyX','KeyI','KeyM','KeyR','KeyT'].includes(k))return
  e.preventDefault();e.stopImmediatePropagation()
  if(e.repeat)return
  if(k==='Escape'||k==='KeyI'||k==='KeyX'){close();return}
  if(skip){$('duelSkip').click();return}
  if(phase==='result'){
   if(k==='Space')$('duelAgain').click()
   if(k==='KeyR')$('duelReplay').click()
   return
  }
  if(phase==='pass'&&k==='Space'){$('duelPass').click();return}
  if(phase!=='pick')return
  if(k==='Backspace')selectHand(-1)
  else if(k==='KeyM')cycle(mode)
  else if(k==='KeyR')cycle(rival)
  else if(k==='KeyT')cycle(limit)
  else if(finger>=0)selectHand(finger)
  else if(digit){
   const n=Number(k.at(-1))
   selectCall(n===0&&hand===5?10:n)
  }else if(k==='Space'){
   if(!lock.disabled)lock.click()
   else guide.textContent=hand<0?'按 A S D F G H 选手势，再按数字喊拳。':'还差喊数，按 '+hand+' 到 '+(hand+5)+' 之间的数字。'
  }
 },true)
 $('duelExit').onclick=close
 function open(avatar:Avatar,session?:LiveRound){
  link=session;otherLocked=false
  me={...avatar}
  if(!hasRival)rival.value=String(me.template===4?0:4)
  hud.hidden=false;document.body.classList.add('dueling')
  clock=0;restart();tick(0,0)
 }
 return {open,tick,close,receive,get active(){return !hud.hidden},
  get state(){return {active:!hud.hidden,phase,mode:link?'nearby':mode.value,round,turn,time:timer,
   winner:show?win:-1,score:score.slice(),moves:show&&moves?structuredClone(moves):null}}}
}
