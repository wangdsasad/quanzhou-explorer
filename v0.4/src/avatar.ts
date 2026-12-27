export const cast=[
 {name:'阿远',role:'西街信使',shirt:0x28675e,accent:0xc38b51,denim:0x344451,boot:0xeee7d7,skin:0xd99c76,hair:0x211d1c,helmet:0xe6d6ae,shoulder:.211},
 {name:'阿蕊',role:'簪花师',shirt:0x275089,accent:0xd94136,denim:0xe3d4b4,boot:0xaa3235,skin:0xe9a37a,hair:0x211b23,helmet:0xf6dda9,shoulder:.182},
 {name:'小屿',role:'街拍青年',shirt:0xe9d7b2,accent:0x24514e,denim:0x5d694e,boot:0x814e32,skin:0xd49469,hair:0x30251e,helmet:0x25635c,shoulder:.216},
 {name:'阿晴',role:'骑行爱好者',shirt:0xd9422c,accent:0xffe3a5,denim:0x293949,boot:0xf9edd9,skin:0xe6a77b,hair:0x50281d,helmet:0xe44d31,shoulder:.188},
 {name:'泉叔',role:'茶铺掌柜',shirt:0x533648,accent:0xd7a360,denim:0x696963,boot:0x292a2c,skin:0xc58155,hair:0x514843,helmet:0x663b31,shoulder:.226}
]

export const wardrobeColors=['skin','hair','shirt','accent','denim','boot','helmet'] as const
export const accessoryColors=['sleeveColor','tieColor','earColor'] as const
const paletteKeys=[...wardrobeColors,...accessoryColors] as const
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
const ranges={...proportions,...sizes,cut:[0,cuts.length-1],trousers:[0,bottoms.length-1],
 sleeveLeft:[0,sleeveStyles.length-1],sleeveRight:[0,sleeveStyles.length-1],
 neckwear:[0,neckStyles.length-1],headphones:[0,earStyles.length-1]}
const extras={hairLayers:3,hairVolume:100,hairSpread:100,sleeveLeft:0,sleeveRight:0,cuffWidth:100,
 sleeveColor:0x34344e,neckwear:0,tieColor:0xe68139,headphones:0,earColor:0x423953}
export type Shape=Record<keyof typeof proportions,number>
export type Avatar=Record<typeof paletteKeys[number] | keyof typeof sizes,number> & Shape & {
 template:number; face:number; cut:number; hat:number; glasses:boolean
 jacket:number; trousers:number; bag:boolean; gait:number
 sleeveLeft:number; sleeveRight:number; neckwear:number; headphones:number
}
export function template(id:number):Avatar{
 const {skin,hair,shirt,accent,denim,boot,helmet}=cast[id]
 return {template:id,face:id,cut:id===3?2:id===1?1:id===0?0:3,
  hat:[0,1,2,3,4][id],glasses:id===2||id===4,jacket:id,trousers:id,bag:true,gait:id,
  skin,hair,shirt,accent,denim,boot,helmet,...defaultBody,...extras,hairLength:70,skirtLength:48}
}
// Apply just the outfit. The player's face, skin, proportions and gait stay intact.
export const lookPresets=[
 {name:'刺桐红',style:{...extras,cut:5,hairLength:84,hat:0,jacket:1,trousers:5,skirtLength:42,bag:false,
  hair:0x482238,shirt:0xc63b32,accent:0xffbc54,denim:0x165957,boot:0xb8342c}},
 {name:'海风蓝',style:{...extras,cut:4,hairLength:62,hat:0,jacket:3,trousers:6,skirtLength:36,bag:false,
  hair:0x1d3854,shirt:0x317caa,accent:0xffbf61,denim:0xffefcc,boot:0x205984}},
 {name:'簪花巷',style:{...extras,cut:6,hairLength:54,hat:1,jacket:1,trousers:5,skirtLength:70,bag:false,
  hair:0x241e22,shirt:0x25478a,accent:0xcc3926,denim:0xf2d7a8,boot:0xb33524}},
 {name:'落霞紫',style:{...extras,cut:5,hairLength:105,hairLayers:4,hairVolume:108,hairSpread:109,
  hat:0,jacket:0,trousers:6,skirtLength:43,bag:false,sleeveLeft:5,sleeveRight:5,cuffWidth:110,
  hair:0x734494,shirt:0xffdfab,accent:0xff9952,denim:0x403359,boot:0x3c304f,
  sleeveColor:0x543c77,neckwear:1,tieColor:0xbd3052,headphones:2,earColor:0x492e5c}}
] satisfies {name:string,style:Partial<Avatar>}[]
export function showcase(){
 return {...template(3),...lookPresets[3].style,width:84,waist:82,hips:94,legWidth:85,armWidth:86,legs:108}
}
export function readLocal(key:string):unknown{
 try{return JSON.parse(localStorage.getItem('quanzhou.'+key)??'null')}catch{return null}
}
export function saveLocal(key:string,value:unknown){
 try{localStorage.setItem('quanzhou.'+key,JSON.stringify(value));return true}catch{return false}
}
export function loadAvatar(fallback?:Avatar):Avatar{
 const saved=readLocal('avatar.v1')
 return saved==null&&fallback?fallback:parseAvatar(saved)
}
export function parseAvatar(value:unknown):Avatar{
 if(!value||typeof value!=='object')return template(0)
 const a=template(0)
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
 return a
}
export function isCustom(a:Avatar){
 const base=template(a.template)
 return (Object.keys(base) as (keyof Avatar)[]).some(k=>a[k]!==base[k])
}
