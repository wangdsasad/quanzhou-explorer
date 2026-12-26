import * as T from 'three'
import {Bounds,Region,Pair,hypot,atan2} from './geometry'

export const length=(a:Pair,b:Pair)=>hypot(a[0]-b[0],a[1]-b[1])
export function along(path:Pair[],m:number):Pair {
 for(let j=1;j<path.length;j++){
  const a=path[j-1],b=path[j],d=length(a,b)
  if(d>m)return [a[0]+(b[0]-a[0])*m/d,a[1]+(b[1]-a[1])*m/d]
  m-=d
 }
 return path[path.length-1]
}

// Metre grid shared by all destinations. Prefer the surveyed road axes, but
// use the actual collision volumes for shortcuts in squares and the temple.
export function planner(data:Region,walls:Bounds,track:Pair[]){
 const [left,top,right,bottom]=data.limits,w=right-left+1,h=bottom-top+1
 const road=new Uint8Array(w*h),cell=new Int8Array(w*h)
 const id=(x:number,z:number)=>Math.round(x-left)+Math.round(z-top)*w
 const point=(i:number):Pair=>[left+i%w,top+Math.floor(i/w)]
 function mark(line:Pair[]){
  for(let i=1;i<line.length;i++){
   const [x,z]=line[i-1],[u,v]=line[i],n=Math.ceil(hypot(u-x,v-z)*2)
   for(let j=0;j<n;j++){
    const a=x+(u-x)*j/n,b=z+(v-z)*j/n
    if(a>=left&&a<=right&&b>=top&&b<=bottom)road[id(a,b)]=1
   }
  }
 }
 for(const r of data.roads)mark(r.p)
 mark(track)
 mark([[-563,-87],[-562,-147],[-565,-197]])
 mark([[-664,-148],[-562,-147],[-481,-147]])
 const pass=(i:number)=>{
  if(!cell[i]){
   const [x,z]=point(i)
   cell[i]=walls.obstructed(x,z,0,.344)?-1:1
  }
  return cell[i]>0
 }
 function clear([x,z]:Pair,[u,v]:Pair){
  const n=Math.ceil(hypot(u-x,v-z)*2.5)
  for(let i=1;i<n;i++)if(walls.obstructed(x+(u-x)*i/n,z+(v-z)*i/n,0,.33))return false
  return true
 }
 function nearest(p:Pair){
  const base=id(...p)
  for(let r=0;r<4;r++)for(let j=-r;j<=r;j++)for(let k=-r;k<=r;k++){
   const i=base+k+j*w
   if(i>=0&&i<w*h&&pass(i)&&clear(p,point(i)))return i
  }
  return -1
 }
 const offsets=[1,-1,w,-w,w+1,w-1,-w+1,-w-1]
 function solve(origin:Pair,end:Pair):Pair[]{
  const from=nearest(origin),to=nearest(end)
  if(from<0||to<0)return []
  const [ex,ez]=point(to)
  const seen=new Map<number,{cost:number,prev:number}>()
  const queue:{id:number,f:number}[]=[]
  function push(i:number,prev:number,cost:number){
   seen.set(i,{cost,prev})
   const [x,z]=point(i)
   const item={id:i,f:cost+1.08*hypot(x-ex,z-ez)}
   let n=queue.length
   while(n>0){
    const parent=(n-1)>>1
    if(queue[parent].f<=item.f)break
    queue[n]=queue[parent];n=parent
   }
   queue[n]=item
  }
  function pop(){
   const first=queue[0],last=queue.pop()!
   if(queue.length){
    let n=0
    while(2*n+1<queue.length){
     let child=2*n+1
     if(child+1<queue.length&&queue[child+1].f<queue[child].f)child++
     if(last.f<=queue[child].f)break
     queue[n]=queue[child];n=child
    }
    queue[n]=last
   }
   return first.id
  }
  push(from,-1,0)
  const closed=new Set<number>()
  while(queue.length&&closed.size<90000){
   const i=pop()
   if(closed.has(i))continue
   if(i===to){
    const raw=[end]
    for(let k=i;k!==-1;k=seen.get(k)!.prev)raw.push(point(k))
    raw.push(origin)
    raw.reverse()
    const path=[origin]
    for(let j=0;j<raw.length-1;){
     let k=Math.min(raw.length-1,j+25)
     while(k>j+1&&!clear(raw[j],raw[k]))k--
     if(length(raw[j],raw[k])>.001)path.push(raw[k])
     j=k
    }
    return path
   }
   closed.add(i)
   const cost=seen.get(i)!.cost
   for(let k=0;k<8;k++){
    const next=i+offsets[k]
    if(next<0||next>=w*h||Math.abs(next%w-i%w)>1||closed.has(next)||!pass(next))continue
    const step=(k>=4?Math.SQRT2:1)*(road[next]?1:1.68)
    if((seen.get(next)?.cost??Infinity)<=cost+step)continue
    if(!clear(point(i),point(next)))continue
    push(next,i,cost+step)
   }
  }
  return []
 }
 let path:Pair[]=[],before:Pair=[Infinity,Infinity],dest:Pair|undefined
 return (here:Pair,end?:Pair)=>{
  if(!end){path=[];dest=undefined;return {path,distance:0}}
  if(dest!==end||length(here,before)>4.5){
   if(length(here,end)<10&&clear(here,end))path=[here,end]
   else path=solve(here,end)
   before=here;dest=end
  }else if(path.length>1){
   while(path.length>2&&length(here,path[1])<2.5&&clear(here,path[2]))path.shift()
   if(!clear(here,path[1])){path=solve(here,end);before=here}
   if(path.length)path[0]=here
  }
  let distance=0
  for(let i=1;i<path.length;i++)distance+=length(path[i-1],path[i])
  return {path,distance}
 }
}

// Paint pairs of short, grounded chevrons. Anchor them to the destination
// so that they stay on the paving as the player passes over them.
export function directions(scene:T.Scene){
 const group=new T.Group()
 scene.add(group)
 const shape=new T.Shape()
 shape.moveTo(-.51,-.18);shape.lineTo(0,.24);shape.lineTo(.51,-.18)
 shape.lineTo(.51,-.39);shape.lineTo(0,.02);shape.lineTo(-.51,-.39);shape.closePath()
 const geo=new T.ShapeGeometry(shape).rotateX(Math.PI/2)
 const rim=new T.MeshBasicMaterial({color:0x163d38,transparent:true,opacity:.68,side:T.DoubleSide,depthWrite:false})
 const fill=new T.MeshBasicMaterial({color:0x83f1cf,transparent:true,opacity:.95,side:T.DoubleSide,depthWrite:false})
 const arrows=Array.from({length:4},()=>{
  const arrow=new T.Group()
  for(let i=0;i<2;i++)for(const mat of [rim,fill]){
   const part=new T.Mesh(geo,mat)
   part.position.set(0,mat===rim?.047:.051,i*.69)
   if(mat===rim)part.scale.set(1.105,1,1.3)
   part.renderOrder=mat===rim?3:4
   arrow.add(part)
  }
  group.add(arrow)
  return arrow
 })
 const ring=new T.Mesh(new T.RingGeometry(1.19,1.25,56,1,0,Math.PI*2),fill)
 ring.rotation.x=-Math.PI/2
 group.add(ring)
 return (path:Pair[],distance:number,show:boolean)=>{
  group.visible=show&&path.length>1
  if(!group.visible)return
  const end=path.at(-1)!
  ring.position.set(end[0],.059,end[1])
  for(let i=0;i<arrows.length;i++){
   const arrow=arrows[i],m=3.4+((distance+1.6)%10)+i*10
   arrow.visible=m<distance-2.3
   if(!arrow.visible)continue
   const [x,z]=along(path,m),[u,v]=along(path,m+1.65)
   arrow.position.set(x,0,z);arrow.rotation.y=atan2(u-x,v-z)
  }
 }
}
