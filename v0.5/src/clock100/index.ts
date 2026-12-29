import * as T from 'three'
import {clamp,cos,sin,PI,type Region} from '../geometry'
import {detail,local} from './detail'
import {finishes} from './surface'

function switcher(){
 const button=document.createElement('button'),style=document.createElement('style')
 style.textContent=`
 #clock100-toggle{position:fixed;top:16px;left:50%;transform:translateX(-50%);z-index:28;
 color:#fff7e5;background:#192828ed;font:600 13px/1.4 system-ui;letter-spacing:.045em;
 border:1px solid #ffe7b854;box-shadow:0 4px 20px #11212036;padding:9px 17px;border-radius:23px;cursor:pointer}
 #clock100-toggle::before{content:"";display:inline-block;width:7px;height:7px;border-radius:50%;
 background:#dfb171;margin-right:9px;vertical-align:2px}
 #clock100-toggle[aria-pressed=false]::before{background:#b9c5cc}
 #clock100-toggle:hover{background:#284840}
 body.clean #clock100-toggle{display:none}
 @media(max-width:800px){#clock100-toggle{top:68px;padding:7px 11px;font-size:12px;white-space:nowrap}}
 `
 button.id='clock100-toggle';button.type='button'
 button.title='按键盘左上角的反引号键切换画面'
 document.head.append(style);document.body.append(button)
 let on=true
 function set(value:boolean){
  on=value
  button.setAttribute('aria-pressed',String(value))
  button.textContent=value?'东西街 100 米  ·  看原版':'原版  ·  看试验版'
 }
 set(true)
 button.onclick=()=>{set(!on);button.blur()}
 addEventListener('keydown',e=>{
  if(e.code==='Backquote'&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
   e.preventDefault();set(!on)
  }
 })
 return ()=>on
}
export function install(scene:T.Scene,quarter:T.Scene,cam:T.PerspectiveCamera,data:Region,renderer:T.WebGLRenderer){
 const enabled=switcher(),group=detail(data)
 quarter.add(group)
 const surface=finishes(quarter)
 const sun=scene.children.find((o):o is T.DirectionalLight=>o instanceof T.DirectionalLight&&o.castShadow)!
 const sky=scene.children.find((o):o is T.HemisphereLight=>o instanceof T.HemisphereLight)!
 const dome=scene.children.find(o=>o instanceof T.Mesh&&o.material.uniforms?.horizon) as T.Mesh<T.SphereGeometry,T.ShaderMaterial>
 const color=new T.Color(),point=new T.Vector3()
 // Fixed, shadowless lights at the two lamp heads, one arcade entrance and
 // the shaded clock face. No physics, replicated entities or per-player state.
 const lamps=[[-28.9,-3.66,7.42,137,0xffcf8d],[30.9,11.51,7.42,129,0xffd6a0],
  [-36.2,7.43,3.14,30,0xffa254],[-6.3,-1.86,6.34,55,0xffd598]].map(([u,v,h,power,tint])=>{
  const [x,z]=local(u,v),light=new T.PointLight(tint,0,h>4?16:9,2)
  light.position.set(x,h,z);light.visible=false;scene.add(light)
  return {power,light}
 })
 function update(hour:number,rain:number){
  const {x,y,z}=cam.position,u=x*cos(.15)+z*sin(.15),v=z*cos(.15)-x*sin(.15)
  const fade=T.MathUtils.smoothstep
  const strength=enabled()?(1-fade(Math.abs(u),45,50))*(1-fade(Math.abs(v-Math.max(u,0)*.075),15,21))*(1-fade(y,18,32)):0
  const height=sin((hour-6)*PI/12),day=clamp((height+.16)*3.6,0,1)
  const dusk=clamp(1-Math.abs(height)*3.6,0,1)
  // Keep the anchored details in view when looking back from the boundary.
  group.visible=enabled()&&Math.abs(u)<145&&Math.abs(v)<110&&y<65
  for(const {power,light} of lamps){
   light.intensity=power*strength*(1-day+dusk*.32)
   light.visible=light.intensity>.005
  }
  // sky() resets these properties before this hook on every frame.
  if(strength>0){
   const clear=strength*day*(1-rain),late=clear*dusk
   const t=sun.target.position
   sun.position.lerp(point.set(t.x+(hour<12?41:-38),t.y+69+height*31,t.z+49),clear)
   sun.intensity*=1+clear*.25+late*.35
   sky.intensity*=1-clear*.22
   sky.color.lerp(color.set(0xc0dcff),clear*(1-dusk)*.65)
   sky.groundColor.lerp(color.set(0xe9c598),clear*.5)
   sun.color.lerp(color.set(0xffe4bc),clear*(1-dusk)*.56)
   dome.material.uniforms.top.value.lerp(color.set(0x2877bc),clear*(1-dusk)*.76)
   if(scene.fog instanceof T.Fog)scene.fog.near+=clear*14
  }
  surface(renderer,scene,strength,day,rain)
 }
 return {start:{x:-37.9,z:-4.35,a:PI/2-.123},update}
}
