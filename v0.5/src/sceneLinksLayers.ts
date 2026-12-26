import * as T from 'three'
import {Pen,type Pair,type V} from './geometry'
import {layers5,type Passage5} from '../expansion/world/layers5'

const green=0x276463,stone=0xccbca2,light=0xffebbe,steel=0x405358
// Set the upper face (not the box centre) to the exact grade of the walk.
function slab(p:Pen,y:number,run:number,rise:number,width:number,depth:number,col:number,x=0){
  const pitch=Math.atan2(rise,run)
  p.box(x,y+rise/2-depth*Math.cos(pitch)/2,run/2+depth*Math.sin(pitch)/2,
    width,depth,Math.hypot(run,rise),col,-pitch)
}
function channel(p:Pen,[x,z]:Pair,canal:NonNullable<Passage5['aqueduct']>){
  const {points,width,baseY,waterY}=canal
  for(let i=1;i<points.length;i++){
    const [a,b]=points[i-1],[c,d]=points[i],n=Math.hypot(c-a,d-b)
    p.at(a-x,b-z,-Math.atan2(c-a,d-b))
    slab(p,baseY+.23,n,0,width+.42,.23,0x847e70)
    slab(p,waterY,n,0,width,.065,0x439899)
    for(const s of [-1,1]){
      slab(p,waterY+.21,n,0,.21,waterY+.21-baseY,0xb7ad97,s*(width+.21)/2)
      slab(p,waterY+.27,n,0,.255,.07,0xdbceb9,s*(width+.21)/2)
    }
    // The channel spans the lane. Do not add guessed piers on the road.
    const spans=Math.max(1,Math.round(n/2.85))
    for(let k=0;k<=spans;k++)p.box(0,baseY+.08,n*k/spans,width+.5,.33,.19,0x877d6d)
  }
}

export function createPassage(layer:Passage5){
  const {id,kind,deck,heights,width,aqueduct}=layer
  const [x,z]=deck[0],p=new Pen(),r=width/2
  const road=kind==='underAqueduct',bridge=kind==='footbridge'
  let last:V[]|undefined
  for(let i=1;i<deck.length;i++){
    const [a,b]=deck[i-1],[c,d]=deck[i],n=Math.hypot(c-a,d-b)
    const lift=heights[i]-heights[i-1],y=heights[i-1],end=heights[i]
    const yaw=Math.atan2(c-a,d-b)
    p.at(a-x,b-z,-yaw)
    slab(p,y,n,lift,width,road?.1:.163,road?0x929697:bridge?stone:0xd8cdb7)
    if(road){
      for(const s of [-1,1])slab(p,y+.006,n,lift,.1,.012,light,s*(r-.26))
      continue
    }
    const tips:V[]=[],posts=Math.max(1,Math.ceil(n/2.35))
    for(const s of [-1,1]){
      const u=s*(r-.049),tone=bridge?green:steel
      slab(p,y+.074,n,lift,.095,.268,tone,u)
      for(const h of [.48,1.02])p.line([u,y+h,0],[u,end+h,n],h>.9?.044:.022,h>.9?light:tone,7)
      for(let j=0;j<=posts;j++){
        const at=j*n/posts,h=y+lift*j/posts
        p.cyl(u,h+.54,at,.029,.038,1,tone,6)
        if(j&&!bridge){
          const v=h-lift/posts
          p.line([u,v+(j%2?.12:.96),at-n/posts],[u,h+(j%2?.96:.12),at],.023,tone,5)
        }
      }
      // A bevel joins consecutive rail posts at a change in heading.
      const side:Pair=[Math.cos(yaw)*u,-Math.sin(yaw)*u]
      const start:V=[a-x+side[0],y+1.02,b-z+side[1]],prev=last?.[tips.length]
      if(prev&&Math.hypot(prev[0]-start[0],prev[2]-start[2])>.005){
        p.at().line(prev,start,.044,light,7)
        p.at(a-x,b-z,-yaw)
      }
      tips.push([c-x+side[0],end+1.02,d-z+side[1]])
    }
    last=tips
    const panels=Math.max(1,Math.round(n/(bridge?.87:2.2)))
    for(let j=1;j<panels;j++){
      const t=j/panels
      p.box(0,y+lift*t+.001,n*t,width-.19,.006,.021,0x9b8b76,-Math.atan2(lift,n))
    }
  }
  if(aqueduct)channel(p,deck[0],aqueduct)
  const group=p.finish()
  group.position.set(x,0,z)
  group.name=(road?'渠下道路':bridge?'游戏推估过水步桥':'游戏推估人行天桥')+' · '+id
  group.userData={layerId:id,kind,structureId:layer.structureId,start:layer.start,end:layer.end}
  group.traverse(obj=>{if(obj instanceof T.Mesh){obj.name=group.name;obj.userData.layerId=id}})
  return group
}
export function installPassages(scene:T.Scene,rows:readonly Passage5[]=layers5){
  const group=new T.Group()
  group.name='分层步道与过水设施'
  for(const layer of rows)group.add(createPassage(layer))
  if(group.children.length)scene.add(group)
  return group
}
