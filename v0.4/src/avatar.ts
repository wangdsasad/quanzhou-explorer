export const cast=[
 {name:'阿远',role:'西街信使',shirt:0x28675e,accent:0xc38b51,denim:0x344451,boot:0xeee7d7,skin:0xd99c76,hair:0x211d1c,helmet:0xe6d6ae,shoulder:.211},
 {name:'阿蕊',role:'簪花师',shirt:0x275089,accent:0xd94136,denim:0xe3d4b4,boot:0xaa3235,skin:0xe9a37a,hair:0x211b23,helmet:0xf6dda9,shoulder:.182},
 {name:'小屿',role:'街拍青年',shirt:0xe9d7b2,accent:0x24514e,denim:0x5d694e,boot:0x814e32,skin:0xd49469,hair:0x30251e,helmet:0x25635c,shoulder:.216},
 {name:'阿晴',role:'骑行爱好者',shirt:0xd9422c,accent:0xffe3a5,denim:0x293949,boot:0xf9edd9,skin:0xe6a77b,hair:0x50281d,helmet:0xe44d31,shoulder:.188},
 {name:'泉叔',role:'茶铺掌柜',shirt:0x533648,accent:0xd7a360,denim:0x696963,boot:0x292a2c,skin:0xc58155,hair:0x514843,helmet:0x663b31,shoulder:.226}
]

export const paletteKeys=['skin','hair','shirt','accent','denim','boot','helmet'] as const
export const proportions={
 torso:[94,106], legs:[96,105], arms:[97,106], width:[92,108]
} as const
export type Shape=Record<keyof typeof proportions,number>
export type Avatar=Record<typeof paletteKeys[number],number> & Shape & {
 template:number; face:number; cut:number; hat:number; glasses:boolean
 jacket:number; trousers:number; bag:boolean; gait:number
}
export function template(id:number):Avatar{
 const {skin,hair,shirt,accent,denim,boot,helmet}=cast[id]
 return {template:id,face:id,cut:id===3?2:id===1?1:id===0?0:3,
  hat:[0,1,2,3,4][id],glasses:id===2||id===4,jacket:id,trousers:id,bag:true,gait:id,
  skin,hair,shirt,accent,denim,boot,helmet,torso:100,width:100,arms:100,legs:100}
}
export function readLocal(key:string):unknown{
 try{return JSON.parse(localStorage.getItem('quanzhou.'+key)??'null')}catch{return null}
}
export function saveLocal(key:string,value:unknown){
 try{localStorage.setItem('quanzhou.'+key,JSON.stringify(value));return true}catch{return false}
}
export function loadAvatar():Avatar{
 return parseAvatar(readLocal('avatar.v1'))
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
  const [lo,hi]=k in proportions?proportions[k as keyof Shape]:
    [0,k==='cut'?3:paletteKeys.some(p=>p===k)?0xffffff:cast.length-1]
  if(Number.isInteger(v)&&v>=lo&&v<=hi)Reflect.set(a,k,v)
 }
 return a
}
export function isCustom(a:Avatar){
 const base=template(a.template)
 return (Object.keys(base) as (keyof Avatar)[]).some(k=>a[k]!==base[k])
}
