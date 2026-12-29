type Stop={key:string,name:string,walk:[number,number,number],air:[number,number,number],aim:[number,number,number]}
export function densityNav(visit:(stop:Stop,fly:boolean)=>void){
 const stops:Stop[]=[
  {key:'chidian',name:'池店镇',walk:[-2501.48,3983.53,.76],air:[-2441,84,4052],aim:[-2498,1,3981]},
  {key:'xiaozuo',name:'小岞镇',walk:[41088.8,-4657.96,1.041],air:[41151,87,-4595],aim:[41104,1,-4690]},
  {key:'jinlong',name:'金龙街道',walk:[-3568,333,2.95],air:[-3476,98,384],aim:[-3548,1,291]}
 ]
 const el=document.createElement('nav'),style=document.createElement('style')
 el.id='density-trial-switch'
 el.setAttribute('aria-label','补密样区')
 style.textContent=`
 #density-trial-switch{position:fixed;top:15px;left:50%;transform:translateX(-50%);z-index:26;display:flex;align-items:center;
 padding:4px;border:1px solid #ffffff45;border-radius:24px;background:#102d2ee8;color:#e1f1ea;box-shadow:0 3px 18px #18322d22}
 #density-trial-switch button{font:600 13px/1.3 system-ui;color:inherit;background:none;white-space:nowrap;padding:8px 13px;border:none;border-radius:20px;cursor:pointer}
 #density-trial-switch button:hover{background:#ffffff20}
 #density-trial-switch button[aria-current=true]{background:#f0d6a3;color:#193c39}
 #density-trial-switch button:last-child{color:#aee7d9;margin-left:3px}
 body:has(dialog[open]) #density-trial-switch,body.clean #density-trial-switch{display:none}
 @media(max-width:1360px){#density-trial-switch{top:91px}#density-trial-switch button{font-size:12px;padding:7px 10px}}
 @media(max-width:1020px){#density-trial-switch{top:132px}}
 @media(max-width:610px){#density-trial-switch{top:67px;left:10px;transform-origin:left top;transform:scale(.8)}}
 @media(max-width:368px){#density-trial-switch{transform:scale(.68)}}
 @media(max-width:1360px){body:has(#godFlight:not([hidden])) #density-trial-switch{top:118px;left:50%;transform:translateX(-50%)}}
 @media(max-width:840px){body:has(#godFlight:not([hidden])) #density-trial-switch{top:178px}}`
 document.head.append(style);document.body.append(el)
 let selected=0,air=false
 const buttons=[...stops.map(s=>s.name),'飞行视角'].map((name,i)=>{
  const b=document.createElement('button')
  b.type='button';b.textContent=name
  b.onclick=()=>{b.blur();go(i===3?selected:i,i===3?!air:false,true)}
  el.append(b);return b
 })
 function go(i:number,fly:boolean,write:boolean){
  selected=i;air=fly
  buttons.forEach((b,j)=>b.setAttribute('aria-current',String(j===i)))
  buttons[3].textContent=fly?'步行视角':'飞行视角'
  const stop=stops[i]
  if(write)history.replaceState(null,'','#'+stop.key+(fly?'-air':''))
  visit(stop,fly)
 }
 function read(){
  const key=location.hash.slice(1)||'chidian'
  const i=stops.findIndex(s=>key===s.key||key===s.key+'-air')
  if(i<0)return false
  go(i,key.endsWith('-air'),false);return true
 }
 addEventListener('hashchange',read)
 return read()
}
