const {atan2}=Math
export const trialSites=[
 {name:'东街 · 钟楼',note:'到斑马线附近按住 D，右转进中山北路',x:45,z:11.62,a:atan2(-42.28,-9.21)},
 // The alley itself is a 3.5 m pedestrian lane. Start on the old-road junction.
 {name:'镇抚司路口',note:'按住 Z 缓行，试试直线倒车',x:59.62,z:-182.7,a:atan2(20.48,-32.73)},
 {name:'中山北路',note:'沿华侨新村北行，练习变道和刹车',x:137.75,z:-470,a:atan2(-2.91,-87.47)},
 {name:'北门街 · 朝天门',note:'靠右进环岛，短按 A 绕到第二个出口',x:97.5,z:-988,a:atan2(4.15,-51.52)},
 {name:'泉山路',note:'长直道，按 Shift + W 加速到 100 km/h',x:169.5,z:-1498,a:atan2(21.9,-100)},
 {name:'西街入口',note:'斑马线前停车，按 E 下车逛西街',x:-11.35,z:.2,a:atan2(-13.11,-2.56)}
]

export function trialMenu(pause:()=>void,drive:(index:number)=>boolean,release:()=>void){
 const dialog=document.querySelector<HTMLDialogElement>('#carMenu')!
 const places=document.getElementById('carPlaces')!
 const resume=document.querySelector<HTMLButtonElement>('#resumeTrial')!
 const drop=document.querySelector<HTMLButtonElement>('#returnTrial')!
 const close=()=>dialog.close()
 for(const [i,site] of trialSites.entries()){
  const button=document.createElement('button')
  button.dataset.site=String(i)
  button.innerHTML='<b>0'+(i+1)+'</b><span>'+site.name+'<small>'+site.note+'</small></span>'
  button.onclick=()=>{if(drive(i))close()}
  places.append(button)
 }
 document.getElementById('closeTrial')!.onclick=close
 resume.onclick=()=>{if(drive(-1))close()}
 drop.onclick=()=>{release();close()}
 dialog.onclick=e=>{if(e.target===dialog)close()}
 dialog.onkeydown=e=>{
  if(!dialog.open||e.altKey||e.ctrlKey||e.metaKey)return
  if(e.code==='Digit8'||e.code==='KeyF'){e.preventDefault();e.stopPropagation();close()}
 }
 function open(index:number,driving:boolean){
  if(dialog.open)return
  pause()
  resume.hidden=drop.hidden=index<0||driving
  for(const button of places.querySelectorAll('button'))button.setAttribute('aria-current',String(Number(button.dataset.site)===index))
  dialog.showModal()
  places.querySelectorAll('button')[Math.max(0,index)].focus({preventScroll:true})
 }
 return {open,get active(){return dialog.open}}
}
