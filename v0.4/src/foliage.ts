import * as T from 'three'
import {Pen,PI} from './geometry'
import {canopy} from '../../museum/garden.js'
const flat=new T.PlaneGeometry()
let pair:{near:T.MeshLambertMaterial,far:T.MeshBasicMaterial}|undefined
export function foliage(){
 if(!pair){
  const map=canopy(1593,true)
  map.wrapS=map.wrapT=T.ClampToEdgeWrapping;map.anisotropy=2
  const near=new T.MeshLambertMaterial({map,side:T.DoubleSide,vertexColors:true,alphaTest:.39})
  near.userData.leaves=true
  const far=new T.MeshBasicMaterial({map,side:T.DoubleSide,vertexColors:true,alphaTest:.42})
  pair={near,far}
 }
 return pair
}
export function bough(p:Pen,x:number,y:number,z:number,w:number,h:number,c:number,a:number){
 const mat=foliage().near
 for(let j=0;j<5;j++)p.primitive(flat,x,y,z,w*2.2,h*2.2,1,c,(j%2?-1:1)*(j===2?1.23:.22+j*.151),j*PI/5+a,0,mat)
}
