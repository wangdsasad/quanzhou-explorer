import * as T from 'three'
import {bike} from './bikes.js'
import {proxy} from './proxy.js'

// 大箱快送 · 车壳、箱盖及箱侧、头盔、上衣。保留原型的黑色和反光条。
export const colors=[
 ['蓝色',0x1688fc,0x1a94ff,0x36a5ff,0x117ff2],
 ['紫色',0x934bf2,0xa35bfa,0xb276ff,0x934def],
 ['绿色',0x0db967,0x13c972,0x31d988,0x0fba6a],
 ['红色',0xf93539,0xff4143,0xff5650,0xee3039],
 ['原版黄',0xffc400,0xffc600,0xffd119,0xffc202]
]
const original=colors.at(-1)
const channels=new Map(original.slice(1).map((rgb,i)=>[rgb,i+1]))
const palettes=colors.map(row=>row.map((value,i)=>i?new T.Color(value):null))
const cache=new Map()

export function scooterGeometry(shape,swatch,level){
 const source=(shape===1?delivery(swatch,true,false,level):level===2?proxy(shape):bike(shape,true,false,level===1)).geometry
 const paint=source.attributes.color
 const tmp=new T.Color(),part=new Uint8Array(paint.count)
 for(let j=0;j<paint.count;j++){
  const c=tmp.fromBufferAttribute(paint,j).getHex()
  if(c===0xbfcac6||c===0xd0d7cc)part[j]=2
  if(c===0x841d23||c===0x92202c)part[j]=3
 }
 source.setAttribute('part',new T.Uint8BufferAttribute(part,1))
 return source
}

export function delivery(swatch,person=true,night=false,level=0){
 const base=level===2?proxy(1,person,night):bike(1,person,night,level===1)
 if(swatch===colors.length-1)return base
 const key=[swatch,person,night,level].join('-')
 if(!cache.has(key)){
  // Share all immutable attributes. Only the vertex colours differ.
  const g=new T.BufferGeometry(),source=base.geometry
  for(const [attr,buffer] of Object.entries(source.attributes))g.setAttribute(attr,buffer)
  if(source.index)g.setIndex(source.index)
  const dst=source.getAttribute('color').clone(),tmp=new T.Color()
  for(let i=0;i<dst.count;i++){
   tmp.fromBufferAttribute(dst,i)
   if(tmp.r>1||tmp.g>1||tmp.b>1)continue
   const channel=channels.get(tmp.getHex())
   if(!channel)continue
   const next=palettes[swatch][channel]
   dst.setXYZ(i,next.r,next.g,next.b)
  }
  g.setAttribute('color',dst)
  g.boundingSphere=source.boundingSphere
  cache.set(key,g)
 }
 const m=new T.Mesh(cache.get(key),base.material)
 m.name='大箱快送·'+colors[swatch][0]+['','·车流','·远景'][level]
 return m
}
