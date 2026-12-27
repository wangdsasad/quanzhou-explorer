import * as T from 'three'
import {Pen,PI,clamp,cos,sin,random} from '../geometry'
import {Burn} from './festivalBurn'
import type {FestivalToy} from './festivalTypes'

const steel=new T.MeshPhongMaterial({vertexColors:true,specular:0xb8b7b1,shininess:31})
const grain=new T.MeshLambertMaterial({vertexColors:true,emissive:0x15110b})
const base=.113,top=.438,rows=112,sides=12

// The grey coating retreats one ring at a time, leaving the full length
// of bare blackened wire in place. The granules never slide down the wire.
function coating(){
 const rng=random(5129),g=new T.CylinderGeometry(.009,.01,top-base,sides,rows,true)
 const v=g.attributes.position,c=new T.Color(),colors=new Float32Array(v.count*3)
 for(let i=0;i<v.count;i++){
  const scale=i%(sides+1)===0||i%(sides+1)===sides?1:.91+.18*rng()
  v.setXYZ(i,v.getX(i)*scale,v.getY(i)+(base+top)*.5,v.getZ(i)*scale)
  c.setHex(rng()>.93?0xd3bc8c:0x89877e).multiplyScalar(.45+.95*rng()).toArray(colors,i*3)
 }
 g.setAttribute('color',new T.BufferAttribute(colors,3))
 g.computeVertexNormals()
 return new T.Mesh(g,grain)
}

export function makeWire():FestivalToy{
 const p=new Pen(),rng=random(2937)
 p.cyl(0,.001,0,.0034,.0036,.226,0xb6ada0,10,0,0,steel)
 p.cyl(0,(top+base)*.5,0,.004,.0046,top-base,0x443933,10,0,0,steel)
 const model=p.finish(),shell=coating()
 p.cyl(0,0,0,.008,.009,.008,0x45382b,12,0,0,grain)
 for(let i=0;i<9;i++)p.ball(.006*sin(i*2.4),.003,.006*cos(i*2.4),.003,.003,.003,0x696258,0,grain)
 const edge=p.finish()
 edge.position.y=top
 model.add(shell,edge)
 const fraction=(t:number)=>clamp((t-.24)/11.13,0,1)
 const tip=(t:number)=>top-(top-base)*fraction(t)
 return {model,animate(t,dt,f){
  const n=Math.floor(fraction(t)*rows)
  shell.geometry.setDrawRange(n*sides*6,(rows-n)*sides*6)
  const y=edge.position.y=tip(t)
  const strength=clamp(t*5,0,1)*clamp((11.65-t)*2.3,0,1)
  if(!strength)return
  const power=strength*(.81+.11*sin(43*t)+.08*cos(t*76))
  f.nozzle?.(0,y,0,42*power,0xffc384)
  f.dot(0,y,0,0xff9f49,.33,.65*power,Burn.Hot)
  f.dot(0,y,0,0xfff0bb,.128,1.43*power,1)
  // The brightest flecks split in free flight, some distance from the wire.
  const rate=141
  for(let i=Math.floor((t-dt)*rate)+1;i<=Math.floor(t*rate);i++){
   const at=i/rate,lag=t-at
   if(rng()>strength*(.83+.12*sin(9*at)))continue
   const a=2*PI*rng(),u=rng()*2-1,v=.56+2.59*rng(),r=Math.sqrt(1-u*u)*v
   const split=rng()<.44
   f.spark(0,tip(at),0,r*cos(a),u*v+.39,r*sin(a),rng()<.5?0xffbf65:0xffe4af,
    split?.034:.022,.15+.19*rng(),6.6,2.47,2.6+rng()*1.45,split?Burn.Glitter:Burn.Hot,lag)
   if(i%22===0)f.spark(0,tip(at),0,-.1,.35,0,0xffcf93,.19,.93,-.32,1.5,0,Burn.Smoke,lag)
  }
 }}
}
