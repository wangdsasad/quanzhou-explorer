import * as T from 'three'
import {Pen} from './geometry'
import original from '../expansion/world/arcade13.json'

type Arcade=typeof original
type DoorFace=Arcade['doorFaces'][number]
export const arcade=original

function door({id,anchor,normal}:DoorFace,second:boolean){
  const p=new Pen(),wood=second?0x805036:0x954937,edge=0x59392f,brass=0xddad62
  // The local front faces into the arcade. Do not build through the shared wall.
  p.box(0,1.195,.023,1.61,2.39,.046,edge)
  p.box(0,2.404,.086,1.84,.144,.173,0x9f8a74)
  p.box(0,2.111,.054,1.34,.304,.047,0x33484a)
  for(let i=-3;i<=3;i++)p.box(i*.184,2.111,.085,.029,.304,.038,brass)
  for(const s of [-1,1]){
    p.box(s*.742,1.19,.066,.128,2.38,.132,0xbca388)
    p.box(s*.331,1,.066,.643,1.887,.064,wood)
    for(const y of [.549,1.432]){
      p.box(s*.331,y,.103,.505,.749,.022,edge)
      p.box(s*.331,y,.121,.43,.672,.029,wood)
    }
    p.ball(s*.094,1.046,.156,.041,.053,.034,brass)
    p.box(s*.094,.969,.171,.025,.121,.025,brass)
  }
  p.box(0,.032,.155,1.58,.064,.31,0xc5b9a6)
  p.box(0,2.651,.06,.54,.253,.107,0x21575b)
  for(const x of second?[-.082,.082]:[0])p.box(x,2.651,.116,.056,.155,.022,0xffe6a7)
  const g=p.finish()
  g.name='游戏推估门面 · '+id
  g.position.set(anchor[0],0,anchor[1]);g.rotation.y=Math.atan2(normal[0],normal[1])
  g.userData={buildingId:id,inferred:true}
  return g
}

export function createArcade(data:Arcade=arcade){
  const group=new T.Group(),p=new Pen(),[x,z]=data.gate
  const extrude=(ring:Arcade['upper'],base:number,depth:number,col:number)=>{
    const shape=new T.Shape(ring.map(([u,v])=>new T.Vector2(u-x,z-v)))
    const g=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false,steps:1,curveSegments:1})
    g.rotateX(-Math.PI/2)
    p.at().primitive(g,0,base,0,1,1,1,col)
    g.dispose()
  }
  // Retain the entire surveyed exterior above the proposed opening. The
  // three fragments at street level are extruded by the county lot renderer.
  extrude(data.upper,data.ceiling,data.top-data.ceiling,0xdac3a5)
  extrude(data.upper,data.top,.22,0x995442)
  extrude(data.arch,-.077,.062,0xa59987)
  const [a,b]=data.upper[1],[c,d]=data.upper[2],angle=Math.atan2(d-b,c-a)
  p.at(0,0,angle)
  p.box(0,3.274,.062,2.96,.283,.123,0x7b4132)
  p.box(0,3.443,.102,3.09,.063,.208,0xd9c3a0)
  for(const s of [-1,1]){
    p.box(s*1.25,1.543,.064,.157,3.086,.13,0xaf9373)
    p.box(s*1.25,.241,.093,.223,.482,.186,0x887a6b)
    p.box(s*1.25,3.02,.102,.244,.16,.21,0x927259)
  }
  for(const k of [-1,1,3]){
    p.box(k,5.166,.034,1.218,1.719,.068,0x7b5844)
    p.box(k,5.166,.079,1.063,1.567,.032,0x526c71)
    p.box(k,5.166,.11,.067,1.579,.037,0xa77951)
    p.box(k,5.498,.11,1.063,.062,.037,0xa77951)
    p.box(k,4.27,.118,1.387,.123,.237,0xe2d3b5)
  }
  for(const [u,v] of [[-39.091,1756.13],[-37.25,1747.95],[-30.5,1748.12]]){
    p.at(u-x,v-z)
    p.cyl(0,data.ceiling-.057,0,.226,.21,.107,0x715341)
    p.cyl(0,data.ceiling-.122,0,.185,.15,.054,0xffdb8f)
  }
  const body=p.finish()
  body.name='游戏推估共墙门廊 · '+data.id
  body.userData={buildingId:data.id,inferred:true}
  body.position.set(x,0,z)
  group.add(body,...data.doorFaces.map((face,i)=>door(face,i===1)))
  group.name='共墙过厅与两户门面'
  return group
}
