import * as T from 'three'
import {Pen,lit,PI,cos,sin,random} from '../geometry'

// Model origins are the closed hand. Forward is local +Z, as on the rider.
const jade=0x16877b,deep=0x105150,gold=0xf8ba52,cream=0xfff1c7,red=0xe74936,wood=0x9c4b32
const shell=new T.MeshLambertMaterial({vertexColors:true,emissive:0x241609,emissiveIntensity:.3})
const glass=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.21,depthWrite:false})
export const fruit=[0xff4653,0xffaa32,0xffe38d,0xb57bdf,0x442838,0x90d453,0xfef2da]
const skins={
 plain:{name:'四果汤',jade,deep,gold,cream,red,wood,brass:0xd6873a,fruit,drop:0x83e8ee,aim:0xffe298,pool:0x7bdcda,ripple:0x89faff,label:'#b22722'},
 berry:{name:'杨梅红',jade:0xd42658,deep:0x740f49,gold:0xffcf73,cream:0xfff1df,red:0xaee37c,wood:0x572344,brass:0xff9673,
  fruit:[0xff214e,0xfb91a6,0xabc742,0xfd5e86,0x8f174e,0xff496c,0xffdbce],drop:0xff689c,aim:0xff82ad,pool:0xf93365,ripple:0xff8aad,label:'#8d123f'},
 ice:{name:'石花冰',jade:0x36c8f4,deep:0x28579f,gold:0xebfcff,cream:0xa2e9ff,red:0xb5a3ff,wood:0x394677,brass:0x679aef,
  fruit:[0x82deff,0xe9ffff,0xcbb8ff,0x4995eb,0x755dbe,0x79f9ef,0xf0f6ff],drop:0x71baff,aim:0x66eeff,pool:0x537bed,ripple:0xba9aff,label:'#294f9d'}
}
export type SkinID=keyof typeof skins
export const skinID=(id:string):SkinID=>id==='berry'||id==='ice'?id:'plain'
export const paletteFor=(id:string)=>skins[skinID(id)]
function finish(p:Pen){
 const g=p.finish()
 g.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=false})
 return g
}
function rosette(p:Pen,x:number,y:number,z:number,s:number){
 for(let i=0;i<5;i++){
  const a=i*2*PI/5
  p.ball(x+s*.55*sin(a),y+s*.55*cos(a),z,s*.43,s*.43,s*.18,cream,1,shell)
 }
 p.ball(x,y,z-.005,s*.34,s*.34,s*.26,gold,1,shell)
}
const labels=new Map<SkinID,T.MeshBasicMaterial>()
function labelMaterial(id:SkinID){
 const cached=labels.get(id)
 if(cached)return cached
 const style=skins[id]
 const c=document.createElement('canvas')
 c.width=256;c.height=96
 const ctx=c.getContext('2d')!
 ctx.fillStyle=style.label;ctx.fillRect(0,0,256,96)
 ctx.strokeStyle='#ffd679';ctx.lineWidth=4;ctx.strokeRect(5,5,246,86)
 ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.fillStyle='#fff5d7';ctx.font='bold 68px KaiTi, serif';ctx.fillText(style.name,128,51)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
 const mat=new T.MeshBasicMaterial({map:tex})
 labels.set(id,mat)
 return mat
}
function tankLabel(id:SkinID){
 const m=new T.Mesh(new T.PlaneGeometry(.235,.089),labelMaterial(id))
 m.rotation.y=PI;m.position.set(0,.155,-.187)
 return m
}
export function displayLauncher(id:string):T.Group{return dispenser(skinID(id)).model}
export function dispenser(id:SkinID='plain'){
 const {jade,deep,gold,cream,red,wood,brass,fruit}=skins[id]
 const p=new Pen()
 // Bamboo mouth and ridged brass ferrules on a jade enamel body.
 p.box(0,-.008,0,.07,.216,.083,wood,-.18,0,0,shell)
 p.box(0,-.107,.019,.084,.023,.095,gold,0,0,0,shell)
 p.box(.109,.027,.154,.23,.055,.07,deep,0,0,0,shell)
 p.box(.222,.005,.154,.07,.103,.07,wood,0,0,0,shell)
 const barrel=(z:number,length:number,r:number,t:number,color:number)=>p.cyl(0,.154,z,r,t,length,color,22,PI/2,0,shell)
 barrel(.013,.388,.147,.153,jade)
 barrel(-.179,.013,.143,.143,red)
 barrel(-.146,.026,.156,.156,gold)
 barrel(.176,.053,.147,.148,cream)
 barrel(.306,.223,.089,.115,deep)
 barrel(.356,.21,.096,.099,brass)
 for(const z of [.253,.352,.418])barrel(z,.023,.107,.107,gold)
 barrel(.485,.134,.153,.104,jade)
 barrel(.546,.032,.162,.159,gold)
 barrel(.565,.009,.13,.13,deep)
 barrel(.572,.008,.092,.092,0x341c20)
 for(const i of [-1,1]){
  p.line([i*.13,.16,-.083],[i*.135,.16,.152],.018,gold,8,1,shell)
  p.ball(i*.15,.155,.042,.014,.06,.06,red,1,shell)
  p.ball(i*.158,.155,.042,.011,.035,.035,cream,1,shell)
  if(id==='berry'){
   for(const [y,z] of [[.17,.026],[.17,.059],[.143,.042]]){
    p.ball(i*.17,y,z,.015,.017,.017,jade,1,shell)
    p.ball(i*.183,y+.006,z,.004,.005,.005,cream,1,lit)
   }
  }else if(id==='ice'){
   for(let j=0;j<6;j++){
    const a=j*PI/3,y=.155+.04*cos(a),z=.042+.04*sin(a)
    p.line([i*.17,.155,.042],[i*.17,y,z],.005,deep,6,1,shell)
    p.ball(i*.17,y,z,.009,.009,.009,gold,0,lit)
   }
   p.ball(i*.174,.155,.042,.012,.014,.014,gold,0,lit)
  }
 }
 // Glass reservoir with real fruit inside. Only the contents spin on charge.
 const band=(y:number,r:number,h:number,c:number)=>p.cyl(0,y,.014,r,r,h,c,22,0,0,shell)
 band(.28,.141,.041,deep);band(.302,.144,.022,gold)
 p.cyl(0,.419,.014,.134,.134,.218,0x94f6ff,24,0,0,glass)
 band(.536,.147,.026,cream);band(.561,.15,.03,jade);band(.58,.124,.016,gold)
 if(id==='berry'){
  for(let j=0;j<3;j++){
   const a=j*PI*2/3
   p.ball(.038*sin(a),.603,.014+.038*cos(a),.041,.04,.041,jade,2,shell)
  }
  p.ball(.022,.638,.014,.052,.011,.022,red,1,shell)
 }else if(id==='ice'){
  p.cyl(0,.618,.014,.006,.064,.077,cream,6,0,0,shell)
  p.cyl(0,.598,.014,.037,.068,.038,brass,6,0,0,shell)
 }else p.ball(0,.593,.014,.046,.03,.046,red,2,shell)
 p.line([.073,.557,.018],[.092,.657,.021],.013,red,10,1,shell)
 p.line([.092,.657,.021],[.171,.679,.021],.013,cream,10,1,shell)
 for(const i of [-1,1])p.line([i*.105,.322,-.069],[i*.105,.51,-.069],.005,cream,5,1,lit)
 const model=finish(p);model.add(tankLabel(id))
 const rng=random(679)
 for(let i=0;i<23;i++){
  const a=i*2.4,r=.052+.04*rng(),y=-.07+Math.floor(i/7)*.048,x=r*sin(a),z=r*cos(a)
  if(i%3===0)p.box(x,y,z,.066,.057,.064,fruit[i%7],rng(),a,.25,shell)
  else p.ball(x,y,z,.043,.04,.042,fruit[i%7],1,shell)
 }
 const contents=finish(p);contents.position.set(0,.414,.014);model.add(contents)
 return {model,contents,tip:new T.Vector3(0,.154,.585),support:new T.Vector3(.222,.014,.154)}
}
export function sparkler(){
 const p=new Pen()
 p.cyl(0,.012,0,.024,.025,.264,red,10,0,0,shell)
 for(const h of [-.112,.083,.129])p.cyl(0,h,0,.029,.029,.019,gold,10,0,0,shell)
 p.cyl(0,.292,0,.006,.007,.294,0xdad4bd,8,0,0,shell)
 p.cyl(0,.497,0,.013,.013,.168,0x857966,8,0,0,shell)
 p.line([0,-.104,0],[0,-.172,0],.005,gold,5,1,shell)
 p.ball(0,-.18,0,.02,.02,.02,gold,1,shell)
 p.cyl(0,-.234,0,.013,.03,.078,red,8,0,0,shell)
 return {model:finish(p),tip:new T.Vector3(0,.58,0)}
}
export function fireTube(){
 const p=new Pen()
 const band=(y:number,r:number,h:number,c:number)=>p.cyl(0,y,0,r,r,h,c,18,0,0,shell)
 band(-.024,.034,.187,wood);band(-.126,.052,.034,gold)
 band(.231,.088,.347,0xc93227);band(.246,.089,.176,red)
 for(const h of [.068,.112,.365,.406])band(h,.094,h===.406?.03:.014,gold)
 for(const h of [.138,.34])band(h,.09,.012,jade)
 band(.424,.076,.012,0x2a1e24)
 rosette(p,0,.242,-.088,.059)
 for(const side of [-1,1])p.line([side*.062,.146,-.062],[side*.062,.325,-.062],.004,cream,6,1,shell)
 p.line([.065,.06,0],[.116,-.082,-.022],.005,gold,5,1,shell)
 p.cyl(.116,-.121,-.022,.016,.029,.088,red,9,0,0,shell)
 return {model:finish(p),tip:new T.Vector3(0,.438,0)}
}

// One fused mesh per flying scoop, independent of the number of toppings.
export function scoop(id:SkinID='plain'){
 const {drop,fruit}=skins[id]
 const p=new Pen()
 p.ball(0,0,0,.118,.104,.12,id==='plain'?0x99eff0:drop,1,shell)
 for(let j=0;j<9;j++){
  const a=j*2.4,y=(j/8-.5)*.19,r=.108-5*y*y,x=cos(a)*r,z=sin(a)*r
  if(j%3===0)p.box(x,y,z,.105,.082,.091,fruit[j%7],.4,a,.1,shell)
  else p.ball(x,y,z,.066,.059,.061,fruit[j%7],1,shell)
 }
 return (finish(p).children[0] as T.Mesh).geometry
}

// A quarter slice of watermelon, with separate rind, flesh and seeds.
export function melon(){
 const p=new Pen()
 for(const [r,c,w] of [[1,0x31864a,.33],[.88,0xcbea85,.35],[.76,0xff4243,.37]]){
  const wedge=new T.CylinderGeometry(r,r,w,12,1,false,-PI/3,2*PI/3)
  p.primitive(wedge,0,.45,0,1,1,1,c,PI/2,0,0,shell)
  wedge.dispose()
 }
 for(const i of [-1,1])for(const x of [-.26,0,.26])p.ball(x,x===0?.115:0,i*.187,.039,.063,.02,0x372025,0,shell)
 return (finish(p).children[0] as T.Mesh).geometry
}
