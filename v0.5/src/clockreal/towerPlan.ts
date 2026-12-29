import {clamp,cos,sin,PI,type Pair,type V} from '../geometry'
import {mixSeed} from '../shopPlan'
import type {District} from '../districtPlan'

// The numbers are shared with the façade shader. Keep style, storeys and
// bay widths independent of the streaming level and the order of admission.
export const Home=0,Apartments=1,Shophouse=2,Office=3,Commercial=4,Hotel=5,Civic=6,Works=7
export type Tower={
 x:number,z:number,a:number,w:number,d:number,h:number,seed:number,style:number,
 base:number,step:number,rows:number,shoulder:number,inset:number,top:number,
 color:number,trim:number,frame:number,roof:number,plain:boolean,existing:boolean,outline?:Pair[],roofPad?:V,
 frontage?:{family:number,datum:number,foot:number,unit:number},district?:District,finish?:number,pitched?:boolean,frontLevel?:number
}
export type Front={x:number,z:number,a:number,w:number}
const facings=[
 [0xdbc8ae,0xbab9b0,0xcebcab,0xe0d5bc],
 [0xd6d0bf,0xc6b6a4,0xbdc4c1,0xe1d9ce],
 [0xc89d7a,0xd4c6ac,0xb98a73,0xddc7ad],
 [0x9aa8ab,0xa9b8be,0xc0c7c4,0x75858d],
 [0xcab5a0,0xa59786,0xd8cdbb,0xb9b3a9],
 [0xd2b896,0xe2d6c3,0xcabca6,0xb4ab9f],
 [0xc6bcac,0xe1d7c4,0xc4b4a1,0xd4ccc1],
 [0x9ca9aa,0xb1b5b3,0xbcb7a7,0x91a5ad]
]
const accents=[0x785c4e,0x685c52,0x805142,0x344853,0x544941,0x866e50,0x6d6256,0x475b60]
const surrounds=[0xe2d8c7,0xede6d7,0xe8d6bf,0xbac5c6,0xe1dcd0,0xe7d8bc,0xece3d4,0xb6bebe]
const spacing=[3.25,3.16,3.34,3.68,4.28,3.45,4.06,4.9]
const ground=[3.48,4.12,3.87,5.37,5.12,4.82,5.46,4.87]
export const bays=[3.35,3.56,3.16,1.61,4.37,3.45,4.42,5.05]

function infer(h:number,w:number,d:number,seed:number,use:string){
 if(/industrial|factory|warehouse|workshop|厂房|工业|仓库/.test(use))return Works
 if(/hotel|inn|酒店|宾馆/.test(use))return Hotel
 if(/public|school|civic|hospital|museum|university|college|government|library|图书馆|学校|医院|政务/.test(use))return Civic
 if(/office|business|办公|写字楼/.test(use))return Office
 if(/retail|mall|shopping|commercial|商场|商业综合体/.test(use))return Commercial
 if(/shop|mixed|商住|店面/.test(use))return Shophouse
 if(/residential|apartment|house|住宅|民居/.test(use))return h>=20?Apartments:Home
 // For generic boxes without usage tags, size and neighbourhood determine
 // a small family of plausible treatments, without relabelling map data.
 if(h<13&&w>36&&d>14)return seed%4===0?Commercial:Works
 if(h<16)return seed%5<2?Shophouse:Home
 if(h<26&&w>35)return seed%3===0?Commercial:Civic
 if(h<26)return seed%4===1?Shophouse:Home
 if(d<11||w<14)return Apartments
 if(w>36&&d>21&&seed%3===0)return Commercial
 return [Apartments,Apartments,Office,Hotel,Apartments,Office,Home,Office,Hotel,Apartments][seed%10]
}

export function tower(x:number,z:number,w:number,d:number,a:number,h:number,use='',floors=0,existing=false,styleHint?:number):Tower{
 const seed=mixSeed(Math.imul(Math.round(x*10),60493)^Math.imul(Math.round(z*10),17807))
 if(!existing&&d>w){const q=w;w=d;d=q;a+=PI*.5}
 const style=styleHint??infer(h,w,d,seed,use.toLowerCase())
 const base=Math.min(ground[style],h*.53)
 const n=Math.max(1,floors>=2?floors-1:Math.round((h-base)/spacing[style]))
 const step=(h-base)/n
 const plain=existing||h<16||d<7.5
 const shoulder=plain?0:base+((style===Office||style===Commercial||style===Hotel)&&n>=5?step:0)
 const inset=plain?0:Math.min(d*.083,(style===Commercial?1.48:style===Office?1.04:.54)+(seed%5)*.096)
 const top=plain||n<7||style===Home||seed%5===1?h:h-step*(n>11&&seed%3===0?2:1)
 return {x,z,w,d,a,h,seed,style,base,rows:n+1,step,shoulder,inset,top,plain,existing,
   color:facings[style][(seed>>>6)%4],trim:accents[style],frame:surrounds[style],
   roof:[0x918f86,0x858d8c,0x9c998e,0x878b88][(seed>>>10)%4]}
}

export function face(b:Tower,side:number,inset=0):Front{
 const a=b.a+side*PI*.5,d=(side%2?b.w:b.d)*.5-inset
 return {a,x:b.x-sin(a)*d,z:b.z+cos(a)*d,w:(side%2?b.d:b.w)-2*inset}
}

export function offset(f:Front,u:number,v:number){
 return {x:f.x+cos(f.a)*u-sin(f.a)*v,z:f.z+sin(f.a)*u+cos(f.a)*v}
}

export function windowCount(w:number,style:number){
 return Math.max(1,Math.floor(w/bays[style]+.5))
}
