// Palette and identities for shop guests, street NPCs and duel rivals only.
export const cast=[
 {name:'阿远',role:'西街信使',shirt:0x28675e,accent:0xc38b51,denim:0x344451,boot:0xeee7d7,skin:0xd99c76,hair:0x211d1c,helmet:0xe6d6ae,shoulder:.211},
 {name:'阿蕊',role:'簪花师',shirt:0x275089,accent:0xd94136,denim:0xe3d4b4,boot:0xaa3235,skin:0xe9a37a,hair:0x211b23,helmet:0xf6dda9,shoulder:.182},
 {name:'小屿',role:'街拍青年',shirt:0xe9d7b2,accent:0x24514e,denim:0x5d694e,boot:0x814e32,skin:0xd49469,hair:0x30251e,helmet:0x25635c,shoulder:.216},
 {name:'阿晴',role:'骑行爱好者',shirt:0xd9422c,accent:0xffe3a5,denim:0x293949,boot:0xf9edd9,skin:0xe6a77b,hair:0x50281d,helmet:0xe44d31,shoulder:.188},
 {name:'泉叔',role:'茶铺掌柜',shirt:0x533648,accent:0xd7a360,denim:0x696963,boot:0x292a2c,skin:0xc58155,hair:0x514843,helmet:0x663b31,shoulder:.226}
]

export const wardrobeColors=['skin','hair','shirt','accent','denim','boot','helmet'] as const
export const accessoryColors=['sleeveColor','tieColor','earColor'] as const
const paletteKeys=[...wardrobeColors,...accessoryColors,'irisColor','tipColor','streakColor'] as const
export const expressions=['自然','微笑','开怀','冷淡','生气','害羞','眨眼','惊讶']
export const eyeShapes=['随脸型','杏眼','圆眼','上挑眼','垂眼']
export const browShapes=['随脸型','细弯眉','平眉','剑眉','短眉']
export const earrings=['随脸型','无','金耳钉','翡翠坠']
export const beards=['随脸型','无','短髭','络腮胡']
export const fringes=['跟随后发','露额','碎刘海','齐刘海','左侧遮眼','右侧遮眼','中分']
export const sidelocks=['跟随后发','无','短鬓','及肩','长鬓','卷鬓']
export const faceRanges={
 faceWidth:[85,115],jawWidth:[65,125],chin:[-10,10],eyeSize:[70,175],eyeHeight:[60,180],
 eyeSpacing:[80,120],eyeTilt:[-20,20],browTilt:[-22,22],noseSize:[35,135],
 mouthWidth:[65,145],mouthCurve:[-100,100],blush:[0,100]
} as const
export const hairRanges={curl:[0,100],tailHeight:[-32,32],fringeLength:[70,128],
 tipMix:[0,100],streak:[0,100]} as const
// An untouched v1 record keeps the original face, accessories and hair meshes.
export const faceDefaults={faceWidth:100,jawWidth:100,chin:0,eyeSize:100,eyeHeight:100,
 eyeSpacing:100,eyeTilt:0,eyeShape:0,irisColor:0x342020,browShape:0,browTilt:0,
 noseSize:100,mouthWidth:100,mouthCurve:0,earrings:0,beard:0}
export const moodDefaults={expression:0,blush:0,blink:false}
export const hairDefaults={fringe:0,sidelocks:0,fringeLength:100,tailHeight:0,curl:0,
 tipColor:0xffaa93,tipMix:0,streakColor:0xffd4bd,streak:0}
const portraitDefaults={...faceDefaults,...moodDefaults}
const faceKeys=Object.keys(portraitDefaults) as (keyof typeof portraitDefaults)[]
const hairKeys=Object.keys(hairDefaults) as (keyof typeof hairDefaults)[]
export const customFace=(a:Avatar)=>faceKeys.some(k=>a[k]!==portraitDefaults[k])
export const customHair=(a:Avatar)=>hairKeys.some(k=>a[k]!==hairDefaults[k])
export const proportions={
 width:[68,135],waist:[60,140],hips:[70,135],torso:[80,125],
 legs:[80,130],legWidth:[60,140],arms:[78,125],armWidth:[60,140]
} as const
export const defaultBody={width:100,waist:100,hips:100,torso:100,legs:100,legWidth:100,arms:100,armWidth:100}
export const cuts=['短卷发','挽发','短发','利落短发','高马尾','双束发','披肩长发']
export const bottoms=['直筒裤','阔腿裤','工装裤','运动裤','宽脚裤','百褶裙','伞裙']
export const sleeveStyles=['随上衣','无袖','短袖','长袖','直筒袖套','喇叭袖套']
export const neckStyles=['无','领带','蝴蝶结','方巾']
export const earStyles=['无','头戴耳机','带麦耳机']
export const sizes={hairLength:[30,145],hairLayers:[1,4],hairVolume:[60,155],hairSpread:[60,140],
 skirtLength:[30,75],cuffWidth:[70,150]} as const
const ranges={...proportions,...sizes,...faceRanges,...hairRanges,
 eyeShape:[0,eyeShapes.length-1],browShape:[0,browShapes.length-1],expression:[0,expressions.length-1],
 earrings:[0,earrings.length-1],beard:[0,beards.length-1],
 fringe:[0,fringes.length-1],sidelocks:[0,sidelocks.length-1],
 cut:[0,cuts.length-1],trousers:[0,bottoms.length-1],
 sleeveLeft:[0,sleeveStyles.length-1],sleeveRight:[0,sleeveStyles.length-1],
 neckwear:[0,neckStyles.length-1],headphones:[0,earStyles.length-1]}
const extras={hairLayers:3,hairVolume:100,hairSpread:100,sleeveLeft:0,sleeveRight:0,cuffWidth:100,
 sleeveColor:0x34344e,neckwear:0,tieColor:0xe68139,headphones:0,earColor:0x423953}
export type Shape=Record<keyof typeof proportions,number>
export type Avatar=Record<typeof paletteKeys[number] | keyof typeof sizes,number> & Shape &
 typeof portraitDefaults & typeof hairDefaults & {
 resident?:true
 nickname?:string
 model?:string
 template:number; face:number; cut:number; hat:number; glasses:boolean
 jacket:number; trousers:number; bag:boolean; gait:number
 sleeveLeft:number; sleeveRight:number; neckwear:number; headphones:number
}
export function template(id:number):Avatar{
 const {skin,hair,shirt,accent,denim,boot,helmet}=cast[id]
 return {template:id,face:id,cut:id===3?2:id===1?1:id===0?0:3,
  hat:[0,0,2,3,4][id],glasses:id===2||id===4,jacket:id,trousers:id,bag:true,gait:id,
  skin,hair,shirt,accent,denim,boot,helmet,...defaultBody,...extras,hairLength:70,skirtLength:48,
  ...portraitDefaults,...hairDefaults}
}
export function readLocal(key:string):unknown{
 try{return JSON.parse(localStorage.getItem('quanzhou.'+key)??'null')}catch{return null}
}
export function saveLocal(key:string,value:unknown){
 try{localStorage.setItem('quanzhou.'+key,JSON.stringify(value));return true}catch{return false}
}
export const cleanName=(value:unknown)=>typeof value==='string'?Array.from(value.trim().replace(/[^\p{L}\p{N}·_-]/gu,'')).slice(0,12).join(''):''
export const displayName=(a:Avatar)=>cleanName(a.nickname)||(a.resident?'泉州旅人':cast[a.template].name)
export function initialAvatar():Avatar{
 return {...template(0),resident:true,nickname:'泉州旅人',bag:false,hat:0,glasses:false,
  shirt:0xf5e6c7,denim:0x254e50,boot:0xf8efe1,accent:0xb3442c,helmet:0x29675d,
  width:94,waist:92,hips:99,torso:98,legs:101,legWidth:94,armWidth:93,
  skin:0xf2b98d,hair:0x30222a,face:3,faceWidth:103,jawWidth:84,chin:1,
  irisColor:0x64432d,eyeShape:1,eyeSize:128,eyeHeight:123,eyeSpacing:103,
  noseSize:74,browShape:2,browTilt:-4,mouthCurve:16,earrings:1,beard:1,
  expression:0,blink:true,blush:24,cut:2,fringe:2,fringeLength:99,sidelocks:2,
  hairLayers:3,hairLength:58,hairVolume:102,curl:30,tipMix:12,tipColor:0x9a5539}
}
// Upgrade the editable base while leaving the stored record untouched until confirmation.
export function asResident(a:Avatar):Avatar{
 const result=initialAvatar()
 for(const k of [...faceKeys,...hairKeys,...Object.keys(defaultBody) as (keyof Shape)[],
  'face','cut','skin','hair','hairLength','hairVolume','hairLayers','hairSpread','gait'] as const)
   Reflect.set(result,k,a[k])
 result.earrings=1
 result.nickname=cleanName(a.nickname)||'泉州旅人'
 return result
}
export function hasResident(avatar:Avatar){
 // A validated model from an older local save is already a playable character.
 // Entering the new creation flow must never silently unload that file.
 if(avatar.model)return true
 const stored=readLocal('avatar.v1')
 return !!stored&&typeof stored==='object'&&Reflect.get(stored,'resident')===true&&
  Reflect.get(stored,'template')===0&&!!cleanName(Reflect.get(stored,'nickname'))
}
export function loadAvatar():Avatar{
 const stored=readLocal('avatar.v1')
 if(!stored||typeof stored!=='object'||Reflect.get(stored,'bird')===true)return initialAvatar()
 const saved=parseAvatar(stored)
 if(!saved.resident&&!isCustom(saved))return initialAvatar()
 return asResident(saved)
}
export function parseAvatar(value:unknown):Avatar{
 if(!value||typeof value!=='object')return template(0)
 const a=template(0)
 if(Reflect.get(value,'bird')===true)return initialAvatar()
 for(const k of Object.keys(a) as (keyof Avatar)[]){
  const v=Reflect.get(value,k)
  if(typeof a[k]==='boolean'){
   if(typeof v==='boolean')Reflect.set(a,k,v)
   continue
  }
  const [lo,hi]=k in ranges?ranges[k as keyof typeof ranges]:
    [0,paletteKeys.some(p=>p===k)?0xffffff:cast.length-1]
  if(Number.isInteger(v)&&v>=lo&&v<=hi)Reflect.set(a,k,v)
 }
 if(Reflect.get(value,'resident')===true)return asResident({...a,nickname:cleanName(Reflect.get(value,'nickname'))})
 if(a.hat===1)a.hat=0
 return a
}
export function isCustom(a:Avatar){
 if(a.model||a.resident)return true
 const base=template(a.template)
 return (Object.keys(base) as (keyof Avatar)[]).some(k=>a[k]!==base[k])
}
