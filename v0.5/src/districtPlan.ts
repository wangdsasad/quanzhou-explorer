import table from './districtCodes.json'

// Seven bytes per address, sorted by unsigned key. No per-building JS objects
// at startup. The pilot launcher retains its isolated eight-building scene.
export const districtsEnabled=import.meta.env.VITE_REAL_WORLD==='on'&&import.meta.env.VITE_XINHUA!=='on'
export const districtNames=['保留','古城红砖','城市住宅','商贸街','乡镇民居','沿海石厝','厂房仓储','山地聚落','城市公建'] as const
export type District={kind:number,face:number,yards:number,variant:number,key:number,wall:number,roof:number,trim:number,stone:number}
const colors=[
 [],
 [0xb4664e,0xc68163,0xad5b42,0xd6ac8b,0x984832,0x723c2d,0xf5ddbd],
 [0xe2d7c1,0xb9c4c3,0xe1d8cf,0xcab496,0x818786,0x455967,0xf1e9d5],
 [0xd6b99b,0xd9d2bf,0xe8d6b9,0xc4ada2,0x8c8e84,0x395853,0xece0c9],
 [0xe8dbbe,0xd6c4a4,0xe0d2bd,0xc98268,0xb75d42,0x8b4b34,0xeee1cc],
 [0xbbb8a8,0xd2cdbc,0xdcd4c3,0xb5b7b2,0x7d8384,0x475c60,0xf0ead8],
 [0x97aaaf,0xcccbc2,0xabb4ae,0xb7b4aa,0x536d7e,0x385361,0xdee0dc],
 [0xd1be9f,0xd1b890,0xe1d5bc,0xbfa48c,0x655953,0x63493a,0xe5d5ba],
 [0xd7d1c0,0xdccab6,0xdad8ce,0xb9c2c6,0x6b777f,0x526574,0xf2eee4]
]
let view:DataView|undefined
function lookup(key:number){
 if(!view){
  const raw=atob(table.data),buf=new Uint8Array(raw.length)
  for(let i=0;i<raw.length;i++)buf[i]=raw.charCodeAt(i)
  view=new DataView(buf.buffer)
 }
 let lo=0,hi=view.byteLength/7
 while(lo<hi){
  const j=(lo+hi)>>>1,v=view.getUint32(j*7,true)
  if(v<key)lo=j+1
  else if(v>key)hi=j
  else return view.getUint8(j*7+4)|(view.getUint16(j*7+5,true)<<8)
 }
 return 0
}
export function addressKey(id:string,x:number,z:number){
 if(!id)return (Math.imul(Math.round(x*10),1000003)^Math.imul(Math.round(z*10),12289))>>>0
 let key=2166136261
 for(let i=0;i<id.length;i++)key=Math.imul(key^id.charCodeAt(i),16777619)
 return key>>>0
}
export function districtFor(id:string,x:number,z:number):District|undefined{
 if(!districtsEnabled)return
 const key=addressKey(id,x,z),packed=lookup(key)
 if(!packed)return
 const kind=packed&15,face=packed&16?2:0,yards=packed>>>8
 const block=(Math.imul(Math.floor(x/168),311)^Math.imul(Math.floor(z/168),233))>>>0
 const variant=((key>>>15)^block)>>>0
 const palette=colors[kind]
 // The block controls the dominant finish. A few infill plots use a
 // secondary finish while the roof and stone remain related.
 const slot=variant%5<3?block%4:(variant>>>4)%4
 const wall=palette[slot],stone=palette[6]
 const roof=kind===5&&variant%4===1?0x9b5c47:palette[4]
 const trim=kind===3?[0x2d5652,0x804337,0x364c61,0x8c6339][variant%4]:
  kind===2&&variant%3===1?0x875447:palette[5]
 return {kind,face,yards,variant,key,wall,roof,trim,stone}
}
