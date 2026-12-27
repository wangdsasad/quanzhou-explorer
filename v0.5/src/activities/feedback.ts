export interface GameAudio {
 unlock():void
 toggle():boolean
 readonly context?:AudioContext
 readonly enabled:boolean
}
export type CueSound='coin'|'pop'|'pour'|'fry'|'tap'|'ceramic'|'ice'|'pump'|'sprinkle'
export function feedback(root:HTMLElement,audio:GameAudio){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const layer=root.querySelector<HTMLElement>('#coinLayer')!
 const center=(el:Element)=>{
  const r=el.getBoundingClientRect()
  return [r.left+r.width/2,r.top+r.height/2]
 }
 function sound(type:CueSound){
  const ctx=audio.context
  if(!ctx)return
  const length={coin:.2,pop:.13,tap:.07,fry:.19,pour:.23,ceramic:.18,ice:.23,pump:.14,sprinkle:.29}[type]
  const rate=ctx.sampleRate,b=ctx.createBuffer(1,Math.ceil(length*rate),rate),data=b.getChannelData(0)
  let low=0,phase=0
  const clink=(f:number,t:number)=>.081*(Math.sin(6.283*t*f)+.52*Math.sin(6.283*t*f*2.38))*Math.exp(-30*t)
  const freq=type==='coin'?2070+Math.random()*320:type==='tap'?680:420
  for(let i=0;i<data.length;i++){
   const t=i/rate,n=Math.random()*2-1
   low+=(n-low)*.18
   phase+=2*Math.PI*freq*(type==='pop'?.43+Math.exp(-36*t):1)/rate
   const wave=Math.sin(phase)+Math.sin(phase*1.53)*.46+Math.sin(phase*2.27)*.29
   const out=type==='fry'?(n-low)*.027:type==='pour'?low*.17:
    type==='ice'?clink(2560,t)+.07*Math.sin(t*20466)*Math.exp(-57*(t%.067))*(1-t/length):
    type==='ceramic'?clink(1270,t):
    type==='pump'?.1*Math.sin(6.283*t*(580-t*1660))*Math.sin(3.14*t/length)+low*.1:
    type==='sprinkle'?(n-low)*.064*Math.sin(3.14*t/length)**2*Math.cos(t*33)**4:
    (.107*wave+n*.11*Math.exp(-400*t))*Math.exp(-4.9*t/length)
   data[i]=out*Math.min(1,i/200,(data.length-i)/400)
  }
  const src=ctx.createBufferSource()
  src.buffer=b;src.connect(ctx.destination);src.start()
 }
 let cash:{started:number,amount:number,till:number,balance:number,count:number,hit:number}|undefined
 const daily=root.querySelector<HTMLElement>('#dailySales')!,wallet=root.querySelector<HTMLElement>('#cashValue')!
 function show(till:number,balance:number){
  daily.textContent=String(till);wallet.textContent=String(balance)
 }
 function reset(){
  cash=undefined;layer.replaceChildren()
 }
 function collect(amount:number,till:number,balance:number){
  reset()
  if(!amount||reduced.matches){
   show(till,balance)
   if(amount)sound('coin')
   return
  }
  const [x,y]=center(root.querySelector('#receiptCoin')!),[tx,ty]=center(wallet)
  const edge=root.querySelector('#bill')!.getBoundingClientRect().left
  const count=Math.min(7,amount)
  cash={started:performance.now(),amount,till,balance,count,hit:0}
  for(let i=0;i<count;i++){
   const coin=document.createElement('b')
   coin.className='activity-coin';coin.textContent='泉';layer.append(coin)
   const x1=Math.max(25,edge-38-(i%3)*9)
   const k=(x:number,y:number,r:number,s:number)=>'translate('+x+'px,'+y+'px) rotateY('+r+'deg) scale('+s+')'
   const anim=coin.animate([
    {transform:k(x,y,0,.4),opacity:0},
    {offset:.14,transform:k(x1+22,y-36,92,1),opacity:1},
    {offset:.43,transform:k(x1,y*.52,185,1.1)},
    {offset:.7,transform:k(x1+48,ty+53,268,1.05)},
    {offset:.95,transform:k(tx-14,ty+12,352,.81),opacity:1},
    {transform:k(tx,ty,360,.28),opacity:0}
   ],{delay:160+i*105,duration:720,easing:'ease-in-out',fill:'backwards'})
   anim.onfinish=()=>coin.remove()
  }
 }
 function tick(now:number){
  if(!cash)return
  const hit=Math.min(cash.count,1+Math.floor((now-cash.started-836)/105))
  if(hit<=cash.hit)return
  cash.hit=hit
  const left=cash.amount-Math.round(cash.amount*hit/cash.count)
  show(cash.till-left,cash.balance-left)
  sound('coin')
  for(const value of [daily,wallet])value.animate([{color:'#ffd273',transform:'scale(1.18)'},{color:'#fffdf2',transform:'scale(1)'}],{duration:180})
  if(hit===cash.count)cash=undefined
 }
 return {sound,collect,show,reset,tick,defer(ms:number){if(cash)cash.started+=ms},get collecting(){return !!cash}}
}
