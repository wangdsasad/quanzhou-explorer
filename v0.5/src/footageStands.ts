import {BufferGeometry,Float32BufferAttribute} from 'three'
import type {Pen,Pair} from './geometry'

// The surveyed floor polygon stays solid. Tiers and roof depths are game
// estimates. Intersect each tread with the real polygon, including the two
// stair recesses in the southern stand.
export function stand(p:Pen,ring:Pair[],profile:string,h:number,detail:boolean,color:(k:string,d:number)=>number){
 const south=profile==='southStand',east=profile==='eastStand'
 const trim=color('trim',0xcac1b9),wall=color('wall',0x4e4f4f),roof=color('roof',0xd8d9d7)
 const start=south?16:east?12:7,end=south?16:east?22:15
 for(let i=start;i<=end;i++){
  const [x,z]=ring[i],[a,b]=ring[i+1],w=Math.hypot(a-x,b-z)
  const tx=(a-x)/w,tz=(b-z)/w,mx=(x+a)/2,mz=(z+b)/2
  // All three OSM rings run clockwise in the game's XZ plane.
  p.at(mx,mz,-Math.atan2(-tz,tx))
  const local=ring.map(([u,v])=>[(u-mx)*tx+(v-mz)*tz,(u-mx)*tz-(v-mz)*tx])
  function sections(depth:number){
   const cuts:number[]=[]
   for(let k=0;k<local.length;k++){
    const [l,r]=local[k],[s,t]=local[(k+1)%local.length]
    if((r>depth)!==(t>depth))cuts.push(l+(s-l)*(depth-r)/(t-r))
   }
   cuts.sort((a,b)=>a-b)
   const parts:Pair[]=[]
   for(let j=0;j+1<cuts.length;j+=2)parts.push([cuts[j],cuts[j+1]])
   return parts
  }
  function strips(near:number,far:number,paint:(l:number,r:number)=>void){
   let parts:Pair[]=south?[[-45,45]]:[[-w/2,w/2]]
   for(const d of [near,far,...local.map(p=>p[1]).filter(d=>d>near&&d<far)]){
    const slices=sections(d)
    parts=parts.flatMap(([x,y])=>slices.map(([u,v])=>[Math.max(x,u),Math.min(y,v)] as Pair).filter(([u,v])=>v-u>.09))
   }
   for(const [a,b] of parts)paint(a+.025,b-.025)
  }
  if(!east){
   const rows=south?10:16,step=south?.677:.799
   for(let j=0;j<rows;j++){
    const d=.12+j*step,y=.793+.349*j
    strips(d,d+step,(l,r)=>{
     const mid=(l+r)/2,n=Math.floor((r-l)/.505)
     p.box(mid,y/2,-d-step/2,r-l,y,step,j%2?0xaaa8a0:0xbab5ac)
     p.box(mid,y-.081,-d-.021,r-l,.084,.041,0x696967)
     for(let k=0;k<n;k++){
      if(k%16===0||k%16===15)continue
      const u=mid+(k-(n-1)/2)*.505
      const tone=[0xa5a9a9,0x334875,0x385c89,0xe5dfd2,0x4c545b][(53*j+23*k+j*k)%5]
      p.box(u,y+.313,-d-step+.146,.436,.363,.095,tone,-.115)
      if(detail)p.box(u,y+.149,-d-step+.289,.422,.082,.346,tone)
     }
    })
   }
   if(south){
    // Visible daylight below the blank scoreboard. No invented graphics.
    for(const side of [-1,1]){
     p.box(side*4.39,3.39,-8.43,.59,6.78,.71,trim)
     p.box(side*4.39,5.93,-8.43,1.34,.429,.824,0x88827e)
    }
    p.box(0,8.88,-8.43,14.86,5.54,.64,wall)
    p.box(0,8.88,-8.079,14.38,5.092,.092,0x18212c)
    continue
   }
  }else{
   p.box(0,h*.503,.033,w,h*.928,.089,wall)
   for(let y=.81;y<h-.37;y+=.154)p.box(0,y,.124,w,.067,.132,0x81492e,-.157)
   for(let j=0;j<5;j++)p.box(w*(j/5-.485),h*.493,.18,.091,h*.93,.12,trim)
  }
  const curve=(f:number)=>Math.sin(Math.PI*(i-start+f)/(end-start+1))
  const rise=east?2.578:3.146,base=east?h+.5:8.9
  const pitch=Math.atan((curve(1)-curve(0))*rise/w)
  const top=base+rise*(curve(1)+curve(0))/2
  const run=east?13.1:16.8,lip=east?.056:1.83
  strips(lip,run,(l,r)=>{
   const u=(l+r)/2,y=top+u*Math.tan(pitch)
   p.box(u,y,-(lip+run)/2,(r-l)/Math.cos(pitch),.35,run-lip,roof,0,0,pitch)
   p.box(u,y-.376,-lip-.13,(r-l)/Math.cos(pitch),.461,.258,trim,0,0,pitch)
   for(let j=0;j<4;j++){
    const v=l+(j+.5)*(r-l)/4
    p.box(v,top+v*Math.tan(pitch)+.192,-(lip+run)/2,.056,.076,run-lip,0x9b9fa3)
   }
   const d=run-.92
   p.cyl(u,y/2,-d,.271,.368,y,trim,10)
   p.line([u,y-3.13,-d],[u,y-.371,-lip-1.1],.119,trim)
   p.box(u,y-.431,-(lip+run)/2,.241,.596,run-lip,trim)
  })
 }
 return east?['wall','trim','roof','roofType','eave']:south?['wall','trim','eave']:['eave','ground','trim']
}

// A sprung shell follows the full surveyed pool perimeter. No new facade
// observations are inferred from the aerial shot.
export function pool(p:Pen,ring:Pair[],h:number,roof:number){
 const cx=ring.reduce((s,x)=>s+x[0],0)/ring.length,cz=ring.reduce((s,x)=>s+x[1],0)/ring.length
 const n=ring.length,vertices:number[]=[],triangles:number[]=[]
 for(let k=0;k<=16;k++){
  const t=k*Math.PI/32,s=Math.cos(t)
  for(let i=0;i<n;i++){
   const [x,z]=ring[i]
   vertices.push((x-cx)*s,h+.215+6.7*Math.sin(t),(z-cz)*s)
   if(k===0)continue
   const a=(k-1)*n+i,b=(k-1)*n+(i+1)%n
   triangles.push(a,b,a+n,b,b+n,a+n)
  }
 }
 const shell=new BufferGeometry()
 shell.setAttribute('position',new Float32BufferAttribute(vertices,3))
 shell.setIndex(triangles)
 shell.computeVertexNormals()
 p.at(cx,cz).primitive(shell,0,0,0,1,1,1,roof)
 shell.dispose()
 return ['roof','roofType']
}
