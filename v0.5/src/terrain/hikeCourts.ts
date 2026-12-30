import * as T from 'three'
import {terrainY} from './height'

// Qingyuan, local X across each façade and +Z out towards the visitor.
// The OSM precinct fixes the temple axis. The archway, pavilion and tower
// positions are fitted to the available ridge, not surveyed asset coordinates.
type V=[number,number,number]
type Site={x:number,z:number,c:number,s:number}
function site(x:number,z:number,bearing:number):Site{
 return {x,z,c:Math.cos(bearing),s:Math.sin(bearing)}
}
const temple=site(1270,-4291,-.274),cliff=site(1168.5,-4307.5,1.044)
const cave=site(1610,-4585,.536),crest=site(1724,-4667,0)
const court=437.72,altar=440.99,gate=470.87,sky=479.55,terrace=436.14
const wood=0x623627,dark=0x382723,red=0x963d28,grey=0x494749,clay=0xad5232
const gild=0xd9a453,rock=0x90887d,limestone=0xc4b9a8,ochre=0xcf9850,marble=0xd0c9bb
const radial=(p:Site,x:number,z:number)=>({x:p.x+x*p.c-z*p.s,z:p.z+x*p.s+z*p.c})
function level(p:Site,x:number,z:number){
 const w=radial(p,x,z)
 return terrainY(w.x,w.z)
}
const towers=[[6,-8,46],[-11,6,33],[17,9,36]]
export const courtClearings:{x:number,z:number,radius:number}[]=[]
function clear(p:Site,x:number,z:number,radius:number){
 courtClearings.push({...radial(p,x,z),radius})
}
for(const x of [-12,12])for(const z of [-21,0,19])clear(temple,x,z,17)
clear(temple,31,18,11);clear(temple,0,32,8)
for(const x of [-17,-6,5,16]){
 clear(cliff,x,2,10)
 clear(cliff,x,14,8)
}
clear(cave,0,-7,9);clear(cave,0,-16,7);clear(cave,0,-26,11)
for(const [x,z] of towers)clear(crest,x,z,6)
clear(crest,0,0,10)

const clamp=(n:number,l:number,h:number)=>Math.min(h,Math.max(l,n))
const stair=(top:number,last:number,pitch:number,count:number,rise:number,z:number)=>
 top-clamp(Math.floor((z-last)/pitch),0,count)*rise
// The flared stepped pond follows the four-armed stone crossing in A01-21.
const rim=7.2,axis=1.06
function poolWater(u:number,v:number){
 const x=Math.abs(u),z=Math.abs(v)
 if(x<axis||z<axis||Math.max(x,z)>rim)return false
 const m=Math.min(x,z),n=Math.max(x,z)
 return n>=(m<1.98?4.3:m<2.9?3.4:2.9)&&n<=(m>5.68?5.68:m>4.15?6.43:rim)
}
function courtHeight(x:number,z:number,y:number){
 const u=Math.abs(x)
 if(u<=18.95&&z>=-30&&z<=25){
  if(z<=-13.45)return Math.max(y,altar)
  if(z< -7.68)return Math.max(y,stair(altar,-13.45,.32,18,(altar-court)/18,z))
  if(u<=rim&&Math.abs(z-5)<=rim){
   if(poolWater(x,z-5))return y
   // Slight crown at the middle of each single-span stone bridge.
   const t=clamp((Math.max(u,Math.abs(z-5))-4.3)/(rim-4.3),0,1)
   return Math.max(y,court+.14*Math.sin(Math.PI*t))
  }
  return Math.max(y,court)
 }
 if(u<=8.6&&z>=25&&z<33.4)return Math.max(y,stair(court,25,.42,20,.175,z))
 if(z>=33.4&&z<34.24&&x>=-8.6&&x<=-2.5)return Math.max(y,stair(court-3.5,33.4,.42,2,.174,z))
 if(x>=24&&x<=38&&z>=11&&z<=25.2)return Math.max(y,terrace)
 if(x>=28&&x<=34&&z>25.2&&z<28.35)return Math.max(y,stair(terrace,25.2,.35,9,.181,z))
 return y
}
function caveHeight(x:number,z:number,y:number){
 if(Math.abs(x)>8||z< -31||z> -2.45)return y
 if(z<=-21.4)return Math.max(y,sky)
 if(Math.abs(x)>2.35)return y
 if(z< -18.2)return Math.max(y,stair(sky,-21.4,.32,10,.158,z))
 if(z< -6)return Math.max(y,stair(sky-1.58,-18.2,12.2/38,38,(sky-1.58-gate)/38,z))
 if(z< -3.65)return Math.max(y,gate)
 return Math.max(y,stair(gate,-3.65,.3,4,.158,z))
}
export function courtFloor(x:number,z:number,floor:number):number{
 if(z> -4235||z< -4720||x<1120||x>1765)return floor
 if(Math.abs(z-temple.z)<50&&Math.abs(x-temple.x)<55){
  const a=x-temple.x,b=z-temple.z
  return courtHeight(a*temple.c+b*temple.s,b*temple.c-a*temple.s,floor)
 }
 if(Math.abs(z-cliff.z)<37&&Math.abs(x-cliff.x)<30){
  const a=x-cliff.x,b=z-cliff.z,u=a*cliff.c+b*cliff.s,v=b*cliff.c-a*cliff.s
  if(Math.abs(u)<=21&&v>=1.65&&v<=8.7)return Math.max(floor,level(cliff,u,0)+.102)
  if(u>=8.5&&u<=15.5&&v>=-7.8&&v<=-4.98)return Math.max(floor,413.41)
  if(Math.abs(u-12)<2.64&&v> -4.98&&v< -2.1)return Math.max(floor,stair(413.41,-4.98,.32,9,.183,v))
 }
 if(Math.abs(z-cave.z)<40&&Math.abs(x-cave.x)<31){
  const a=x-cave.x,b=z-cave.z
  return caveHeight(a*cave.c+b*cave.s,b*cave.c-a*cave.s,floor)
 }
 return floor
}
// Only the additional scenery is blocked. No obstacles over the existing paths.
export function courtBlocked(x:number,z:number):boolean{
 if(z> -4235||z< -4720||x<1120||x>1765)return false
 if(Math.abs(z-temple.z)<50&&Math.abs(x-temple.x)<55){
  const a=x-temple.x,b=z-temple.z,u=a*temple.c+b*temple.s,v=b*temple.c-a*temple.s,w=Math.abs(u)
  if(w<19.15&&v>=-30.15&&v<=25.2){
   return poolWater(u,v-5)||Math.hypot(u,v-5)<.97||Math.hypot(u/1.06,(v+15.599)/.765)<1||
    (w>18.14||v< -29.38)||(w<12.2&&v<=-17.3&&v> -28.2)||
    (w>6.2&&v<24.3&&v>22.6)||(w>1.6&&w<2.18&&v<24.1&&v>21.5)||
    (v< -7.8&&v> -13.5&&w>6.5&&w<14)||
    (w>8.45&&v>24.32)||(w>8.18&&w<11&&Math.abs(Math.abs(v-5)-8)<1.6)
  }
  if(v>25&&v<33.4&&w>8.03&&w<8.72)return true
  return (u>=26&&u<=36&&v>=12.5&&v<22.35)||(u>24&&u<38&&v>11&&v<25.2&&
   (u<24.46||u>37.54||v<11.46||v>24.74&&Math.abs(u-31)>2.7))
 }
 if(Math.abs(z-cliff.z)<37&&Math.abs(x-cliff.x)<30){
  const a=x-cliff.x,b=z-cliff.z,u=a*cliff.c+b*cliff.s,v=b*cliff.c-a*cliff.s
  return Math.abs(u)<=21&&(v>=8.25&&v<=8.95||v< -3.4&&v> -12&&u<8)
 }
 if(Math.abs(z-cave.z)<40&&Math.abs(x-cave.x)<31){
  const a=x-cave.x,b=z-cave.z,w=Math.abs(a*cave.c+b*cave.s),v=b*cave.c-a*cave.s
  return w>1.04&&w<8&&v< -4&&v> -5.7||w<5.1&&v<=-24.1&&v>=-29.5
 }
 if(Math.abs(z-crest.z)<22&&Math.abs(x-crest.x)<31){
  return Math.abs(z-crest.z)<3.6&&Math.abs(x-crest.x)<6||
   towers.some(([u,v])=>Math.abs(x-crest.x-u)<2.2&&Math.abs(z-crest.z-v)<2.2)
 }
 return false
}

const pi=Math.PI
// Independent static batches allow frustum culling of the cliff, compound,
// masonry arch, summit and close trim. All vertices are in world space.
class Work {
 pos:number[]=[]
 rgb:number[]=[]
 idx:number[]=[]
 uv:number[]=[]
 site:Site
 color=new T.Color()
 constructor(s:Site){this.site=s}
 vertex(v:V,hex:number,tint=1){
  const [x,y,z]=v,{x:X,z:Z,c,s}=this.site
  this.pos.push(X+x*c-z*s,y,Z+x*s+z*c)
  const k=this.color.setHex(hex)
  this.rgb.push(k.r*tint,k.g*tint,k.b*tint)
  this.uv.push((x+.32*z+.1*y)*.32,(z+y+.2*x)*.32)
 }
 face(a:V,b:V,c:V,d:V,col:number,t=1){
  const i=this.pos.length/3
  this.vertex(a,col,t);this.vertex(b,col,t);this.vertex(c,col,t);this.vertex(d,col,t)
  this.idx.push(i,i+1,i+2,i,i+2,i+3)
 }
 box(x:number,y:number,z:number,w:number,h:number,d:number,k:number){
  const l=x-w/2,r=x+w/2,p=y-h/2,q=y+h/2,a=z-d/2,b=z+d/2
  this.face([l,q,a],[l,q,b],[r,q,b],[r,q,a],k,1.06)
  this.face([l,p,b],[l,p,a],[r,p,a],[r,p,b],k,.57)
  this.face([l,p,b],[r,p,b],[r,q,b],[l,q,b],k)
  this.face([r,p,a],[l,p,a],[l,q,a],[r,q,a],k,.86)
  this.face([l,p,a],[l,p,b],[l,q,b],[l,q,a],k,.96)
  this.face([r,p,b],[r,p,a],[r,q,a],[r,q,b],k,.94)
 }
 // Tapered, profile-turned columns, finials, vases and lanterns.
 turn(x:number,y:number,z:number,profile:number[][],k:number,n=8){
  const v=(i:number,[h,r]:number[]):V=>[x+r*Math.sin(i*2*pi/n),y+h,z+r*Math.cos(i*2*pi/n)]
  for(let j=1;j<profile.length;j++)for(let i=0;i<n;i++){
   this.face(v(i,profile[j-1]),v(i+1,profile[j-1]),v(i+1,profile[j]),v(i,profile[j]),k)
  }
 }
 beam(a:V,b:V,r:number,col:number,sides=4){
  const A=new T.Vector3(...a),B=new T.Vector3(...b),dir=B.clone().sub(A).normalize()
  const side=dir.clone().cross(Math.abs(dir.y)<.9?Y:X).normalize().multiplyScalar(r),up=dir.clone().cross(side)
  const vec=(p:T.Vector3,i:number):V=>{
   const angle=(i+.5)*2*pi/sides
   return p.clone().addScaledVector(side,Math.cos(angle)).addScaledVector(up,Math.sin(angle)).toArray()
  }
  for(let i=0;i<sides;i++)this.face(vec(A,i),vec(A,i+1),vec(B,i+1),vec(B,i),col)
 }
 stairs(x:number,top:number,last:number,w:number,pitch:number,n:number,rise:number){
  for(let i=0;i<n;i++){
   const z=last+(i+.5)*pitch,y=top-i*rise
   const depth=Math.max(.6,y+.29-Math.min(...[-.5,0,.5].map(s=>level(this.site,x+s*w,z))))
   this.box(x,y-depth*.5,z,w,depth,pitch,[0xb5ada0,0xaea89a,0xb0aa9d,0xb7b0a3][i%4])
   this.box(x,y-.04,z+pitch*.5,w,.068,.04,limestone)
  }
  for(const s of [-1,1]){
   const u=x+s*(w*.5-.16)
   this.beam([u,top+.18,last],[u,top+.18-n*rise,last+n*pitch],.23,rock)
   for(const i of [0,n]){
    this.box(u,top+.17-rise*i,last+i*pitch,.38,.69,.4,limestone)
    this.turn(u,top+.51-rise*i,last+i*pitch,[[0,.12],[.12,.19],[.30,.08],[.34,0]],limestone,6)
   }
  }
 }
 rail(x:number,z:number,y:number,u:number,v:number,t:number,stone=true){
  const n=Math.max(1,Math.round(Math.hypot(u-x,v-z)/1.6)),tone=stone?marble:dark
  for(const k of [.18,.8])this.beam([x,y+k,z],[u,t+k,v],.094,tone)
  if(stone)this.beam([x,y+.51,z],[u,t+.51,v],.084,limestone)
  for(let i=0;i<=n;i++){
   const a=x+(u-x)*i/n,b=z+(v-z)*i/n,h=y+(t-y)*i/n
   this.box(a,h+.45,b,.16,1.01,.16,tone)
   if(stone)this.turn(a,h+.9,b,[[0,.072],[.10,.125],[.24,0]],marble,6)
  }
 }
 emit(root:T.Group,material:T.Material,name:string,detail=false){
  if(!this.pos.length)return
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
  g.setIndex(this.idx);g.computeVertexNormals();g.computeBoundingSphere()
  const mesh=new T.Mesh(g,material)
  mesh.name=name;mesh.castShadow=!detail;mesh.receiveShadow=true
  mesh.userData.courtDetail=detail
  root.add(mesh)
 }
}
const X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0)
// Four curved roof fans. Each fan flares outward from the ridge, with
// uplift concentrated at the hips. Broad ceramic bands survive at distance.
function roof(m:Work,x:number,y:number,z:number,w:number,d:number,h:number,k:number,across=false){
 const a=w/2,b=d/2,r=Math.max(0,a-b*.77),lift=Math.min(.96,h*.30)
 const xy=(u:number,v:number,t:number):V=>across?[x-v,y+t,z+u]:[x+u,y+t,z+v]
 const n=w>14?48:w>8?30:20
 for(const side of [-1,1]){
  for(const end of [false,true]){
   const node=(i:number,f:number):V=>{
    const t=i/n*2-1,ext=r+f*(a-r)
    const tY=h*(1-f)**1.58+lift*f**2*Math.abs(t)**5
    return end?xy(side*ext,t*b*f,tY):xy(t*ext,b*f*side,tY)
   }
   for(let i=0;i<n;i++){
    for(let j=0;j<4;j++){
     const v=j/4,t=(j+1)/4
     m.face(node(i,v),node(i,t),node(i+1,t),node(i+1,v),k,(i%2?.91:1.08)*(1-.045*j))
    }
    const a=node(i,1),b=node(i+1,1)
    m.face(a,b,[b[0],b[1]-.23,b[2]],[a[0],a[1]-.23,a[2]],k,.69)
    m.beam(a,b,.066,k===grey?0x736e69:0xd59162)
   }
   for(let j=0;j<6;j++){
    const edge=end?n:0
    if(end)continue
    for(const index of [edge,n-edge]){
     const a=node(index,j/6),b=node(index,(j+1)/6)
     a[1]+=.07;b[1]+=.07
     m.beam(a,b,.155,k===grey?0x837e77:0xc9b5a1,5)
     if(j===5){
      const t:V=[b[0]+(b[0]-x)*.046,b[1]+lift*.76,b[2]+(b[2]-z)*.046]
      m.beam(b,t,.144,k===grey?0x766e66:marble)
     }
    }
   }
  }
  if(r>.02)m.beam(xy(side*r,0,h+.06),xy(side*(r+.36),0,h+lift*.69),.19,k===grey?0x706b66:marble)
 }
 m.beam(xy(-r,0,h),xy(r,0,h),.24,k===grey?0x615e5c:limestone)
 m.box(x,y-.26,z,across?d*.87:w*.87,.22,across?w*.87:d*.87,dark)
}
function post(m:Work,x:number,y:number,z:number,h:number,r:number,stone=false){
 m.turn(x,y,z,[[0,r*1.46],[.19,r*1.46],[.3,r*1.1],[.4,r*1.1]],rock)
 m.turn(x,y,z,[[.36,r],[h-.45,r*.92]],stone?limestone:red)
 const u=stone?rock:wood
 for(let j=0;j<3;j++){
  const a=r*(2.65+2.0*j)
  m.box(x,y+h-.73+j*.187,z,a,.196,r*1.95,u)
  m.box(x,y+h-.65+j*.187,z,r*1.8,.185,a*.9,u)
 }
}
function lantern(m:Work,x:number,y:number,z:number,r:number){
 m.turn(x,y,z,[[-r*1.8,.023],[-r*1.26,.037],[-r*1.18,r*.49],[-r,r*.5]],gild,6)
 m.turn(x,y,z,[[-r,r*.56],[-r*.51,r*.97],[r*.46,r],[r,r*.61]],0xce3221)
 m.turn(x,y,z,[[r,r*.55],[r*1.16,r*.53],[r*1.21,.021],[r*1.74,.02]],gild,6)
}
function doors(m:Work,x:number,y:number,z:number,w:number,h:number){
 m.box(x,y+h*.5,z,w,h,.21,0x3f221b)
 for(let i=0;i<8;i++)m.box(x+(i-3.5)*w/8,y+h*.58,z+.13,.05,h*.82,.072,wood)
 for(const f of [.15,.36,.84,.97])m.box(x,y+h*f,z+.14,w,.09,.075,0x74432a)
 m.box(x,y+h*.5,z+.16,.09,h,.1,wood)
}
function courtyardHall(m:Work,e:Work,x:number,z:number,y:number,w:number,d:number,h:number,k:number,entrance=false){
 const half=.39*w,front=z+d*.31
 roof(m,x,y+h,z,w,d,h*.62,k)
 m.box(x,y+h-.55,front,w*.87,.35,.32,wood)
 m.box(x,y+h-.98,front,w*.85,.12,.25,gild)
 if(!entrance){
  m.box(x,y+(h-.2)*.5,z-d*.063,w*.78,h-.2,d*.56,ochre)
  m.box(x,y+.38,z-d*.063,w*.8,.76,d*.57,rock)
  for(let j=-2;j<=2;j++)doors(e,x+j*w*.154,y+.2,z+d*.222,w*.13,h*.69)
 }else{
  for(const s of [-1,1]){
   m.box(x+half*s,y+h*.46,z,.38,h*.92,d*.61,ochre)
   m.box(x+half*s*.9,y+h*.47,front-.28,w*.095,h*.94,.44,ochre)
   // Two open leaves frame the central walkway and retain through sight.
   const u=x+half*s/3
   m.box(u,y+h*.365,z+1.37,.16,h*.73,1.97,dark)
   for(let j=0;j<8;j++)e.box(u-s*.09,y+h*.493,z+.46+j*.25,.057,h*.36,.063,wood)
   for(const f of [.18,.40,.65])e.box(u-s*.09,y+h*f,z+1.37,.091,.091,1.94,wood)
   for(const f of [.27,.58])e.box(u-s*.157,y+h*f,z+1.85,.13,.15,.16,gild)
  }
 }
 const n=entrance?3:5
 for(let j=0;j<=n;j++){
  const u=x-half+w*.78*j/n
  post(m,u,y,front,h,entrance?.205:.28)
  if(entrance||j===0||j===n)post(m,u,y,z-d*.28,h,.19)
  if(j<n){
   const ct=entrance?5:6
   for(let i=0;i<ct;i++)lantern(e,u+w*.78/n*(i+.5)/ct,y+h-1.47,front+.24,entrance?.259:.295)
  }
 }
}

function floorTiles(m:Work,l:number,r:number,a:number,b:number,h:number){
 const nx=Math.ceil((r-l)/1.8),nz=Math.ceil((b-a)/1.0)
 const w=(r-l)/nx,d=(b-a)/nz
 const tile=[0xbdb6a6,0xc2b9ac,0xb7ae9f,0xbdb3a3,0xbab2a4,0xb2ac9f]
 for(let j=0;j<nz;j++)for(let i=0;i<=nx;i++){
  const x=l+(i-.5*(j%2))*w
  if(x>=r-.001)continue
  const u=Math.max(l,x),v=Math.min(r,x+w)-.016,z=a+j*d,t=z+d-.016
  m.face([u,h,z],[u,h,t],[v,h,t],[v,h,z],tile[(i*7+j*5+i*j)%tile.length])
 }
}
function pool(m:Work,e:Work){
 // Build the inner polygon as discrete corners and retain all four
 // passages. The stair-shaped silhouette is visible at walking height.
 const k=[axis,1.98,2.9,3.4,4.3,4.15,5.68,6.43,rim].sort((a,b)=>a-b)
 const h=court
 m.box(0,h-.365,5,14.4,.12,14.4,0x225052)
 for(const i of [-1,1])for(const j of [-1,1]){
  for(let a=1;a<k.length;a++)for(let b=1;b<k.length;b++){
   const u=(k[a]+k[a-1])/2,v=(k[b]+k[b-1])/2
   if(poolWater(u,v))continue
   const x=i*u,z=5+j*v,w=k[a]-k[a-1],d=k[b]-k[b-1]
   m.box(x,h-.19,z,w,.38,d,limestone)
  }
  const edge=[[axis,4.3],[1.98,4.3],[1.98,3.4],[2.9,3.4],[2.9,2.9],[3.4,2.9],[3.4,1.98],[4.3,1.98],[4.3,axis]]
  const outer=[[axis,rim],[4.15,rim],[4.15,6.43],[5.68,6.43],[5.68,5.68],[6.43,5.68],[6.43,4.15],[rim,4.15],[rim,axis]]
  for(let q=1;q<edge.length;q++){
   const [x,z]=edge[q-1],[u,v]=edge[q],a=i*x,b=5+j*z,s=i*u,t=5+j*v
   const [ox,oz]=outer[q-1],[ou,ov]=outer[q]
   e.beam([a,h+.09,b],[s,h+.09,t],.126,rock)
   e.beam([a,h+.81,b],[s,h+.81,t],.103,marble)
   e.box(a,h+.42,b,.182,1,.182,marble)
   e.turn(a,h+.91,b,[[0,.10],[.1,.132],[.24,0]],marble,6)
   m.beam([i*ox,h+.058,5+j*oz],[i*ou,h+.058,5+j*ov],.095,rock)
  }
 }
 m.box(0,h-.195,5,2*axis,.39,2*axis,marble)
 for(let k=0;k<4;k++){
  function node(u:number,v:number,y:number):V{
   switch(k){case 0:return [u,y,v+5];case 1:return [-v,y,u+5];case 2:return [-u,y,5-v];default:return [v,y,5-u]}
  }
  const at=(t:number)=>4.3+(rim-4.3)*t/8
  const ht=(t:number)=>h+.14*Math.sin(pi*t/8)
  m.face(node(-axis,axis,h),node(-axis,4.3,h),node(axis,4.3,h),node(axis,axis,h),limestone)
  for(let j=0;j<8;j++){
   const a=at(j),b=at(j+1),y=ht(j),f=ht(j+1)
   m.face(node(-axis,a,y),node(-axis,b,f),node(axis,b,f),node(axis,a,y),limestone,j%2?1:.95)
   for(const s of [-1,1]){
    const edge=axis*s
    m.face(node(edge,a,y),node(edge,b,f),node(edge,b,f-.38),node(edge,a,y-.38),rock)
    for(const w of [.1,.78])e.beam(node(edge,a,y+w),node(edge,b,f+w),.10,marble)
    if((j+1)%4===0){
     const [x,,z]=node(edge,b,f)
     e.box(x,f+.46,z,.20,1,.20,marble)
     e.turn(x,f+.95,z,[[0,.11],[.13,.14],[.22,0]],marble,6)
    }
   }
  }
 }
}
function imageOnBridge(m:Work,e:Work){
 const h=court
 // White figure in the middle of the crossing, lotus base, drapery and halo.
 m.box(0,h+.16,5,1.56,.32,1.56,rock)
 m.turn(0,h+.32,5,[[0,.71],[.16,.59],[.34,.65],[.45,.5],[.62,.35],[.78,.42]],marble,12)
 m.turn(0,h+1.09,5,[[0,.44],[.36,.41],[.92,.29],[1.36,.385],[1.53,.32],[1.63,.115],[1.73,.11]],0xe1d9cd,16)
 e.turn(0,h+2.73,5.032,[[0,.113],[.068,.16],[.287,.198],[.384,.151],[.4,.085]],0xe1d8ce,12)
 e.turn(0,h+2.76,4.98,[[.212,.227],[.31,.211],[.426,.097],[.51,.109],[.62,0]],marble,12)
 e.turn(0,h+2.88,5.193,[[0,.024],[.032,.041],[.102,.019]],marble)
 for(const s of [-1,1]){
  e.beam([.04*s,h+2.966,5.21],[.119*s,h+2.981,5.164],.012,0x877e72)
  e.beam([.17*s,h+3,5.027],[.27*s,h+2.485,5.19],.053,marble)
  e.beam([.32*s,h+2.457,5.23],[-.26*s,h+(s>0?1.87:1.72),5.31],.039,limestone)
 }
 for(let i=0;i<12;i++){
  const a=pi*i/6
  e.turn(.476*Math.cos(a),h+.65,5+.476*Math.sin(a),[[0,.061],[.085,.16],[.23,.038]],marble,6)
 }
 for(let j=-2;j<=2;j++)e.beam([j*.085,h+2.04,5.25],[j*.16,h+1.1,5.35-.065*j*j],.031,limestone)
 for(const s of [-1,1]){
  m.beam([s*.27,h+2.48,5],[s*.40,h+2.18,5.2],.185,marble,7)
  m.beam([s*.40,h+2.18,5.2],[s*(s<0?.49:.03),h+(s<0?2.66:2.10),5.36],.132,marble,7)
 }
 e.beam([-.49,h+2.58,5.36],[-.51,h+2.97,5.36],.019,marble)
 e.turn(-.51,h+2.92,5.36,[[0,.03],[.07,.084],[.16,.01]],marble)
}
function chambers(m:Work,e:Work){
 // Walkable sill, pale stone outer paving, central water court and upper dais.
 m.box(0,court-3.43,8.66,37.9,6.15,32.68,0x79746b)
 const boxes=[[-18.95,-rim,-7.69,25],[rim,18.95,-7.69,25],[-rim,rim,-7.69,5-rim],[-rim,rim,5+rim,25]]
 for(const [a,b,c,d] of boxes){
  m.box((a+b)/2,court-.226,(c+d)/2,b-a,.4,d-c,rock)
  floorTiles(e,a,b,c,d,court)
 }
 m.stairs(0,court,25,17.2,.42,20,.175)
 for(let j=0;j<2;j++)m.box(-5.55,court-3.8-.174*j,33.61+.42*j,6.1,.6,.42,0xb0aa9d)
 // Join the stair foot to the slightly skewed end of region:1344.
 // These thin slabs follow the original terrain, leaving its height query
 // and the 3.1 m approach untouched. The low side has two extra treads.
 const sill=(x:number,f:number):V=>{
  const z=33.29+(34.82-.03892*(x+1.155)-33.29)*f
  return [x,level(temple,x,z)+.045,z]
 }
 for(let j=0;j<3;j++)for(let i=0;i<18;i++){
  const l=-8.64+i*.96,r=l+.96,a=j/3,b=a+1/3
  m.face(sill(l,a),sill(l,b),sill(r,b),sill(r,a),[0xbdb3a1,0xc9bfae,0xb7ad9a,0xbfb6a4][(i*3+j)%4])
  const A=sill(l,b),B=sill(r,b)
  e.beam(A,B,.012,0x817765)
  e.beam(A,sill(l,a),.011,0x817765)
  if(j===2)m.face(A,B,[B[0],B[1]-.19,B[2]],[A[0],A[1]-.19,A[2]],rock)
 }
 for(const s of [-1,1]){
  // Scatter bedrock and small leaf clumps beside (never on) the flight.
  for(let j=0;j<6;j++){
   const x=s*(10.32+j*1.59),v=26.8+.47*Math.sin(j*1.92+s)
   boulder(m,x,v,.84+.43*Math.cos(j*.97+s),1.12,1.28,0x897f72,j+s)
   groundCover(e,x,v+1.23,j+s)
  }
  for(let j=0;j<4;j++)groundCover(e,9.78*s,29.31+j*1.26,j+3*s)
  for(let i=0;i<9;i++)m.box(s*13.8,court-.22-i*.48,25.035,10.42,.075,.125,rock)
  m.box(s*13.8,court-.1,25,10.42,.205,.35,limestone)

 }
 // Transitional split stair at the shrine, one central and two narrow side flights.
 for(const x of [-16.46,0,16.46])m.stairs(x,altar,-13.45,x===0?13.8:4.98,.32,18,(altar-court)/18)
 for(const s of [-1,1]){
  m.box(s*10.43,altar-2.7,-10.57,7.08,5.4,5.76,rock)
  m.rail(s*7,-7.8,altar,s*13.7,-7.8,altar)
 }
 m.box(0,altar-1.92,-21.725,37.9,3.74,16.55,rock)
 floorTiles(e,-18.95,18.95,-30,-13.45,altar)
 for(const s of [-1,1]){
  for(const j of [-1,1]){
   const x=s*9.75,z=5+j*8
   m.box(x,court+.21,z,3.66,.42,3.47,rock)
   m.box(x,court+.43,z,3.83,.09,3.62,limestone)
   m.turn(x,court+.47,z,[[0,.45],[1,.32],[3.5,.25],[5,.18]],0x50473a)
   for(let i=0;i<5;i++){
    const a=i*2*pi/5+s+j*.36,u=x+1.53*Math.cos(a),v=z+1.45*Math.sin(a)
    e.beam([x,court+2.38,z],[u,court+4.8,v],.11,0x50473a)
    m.turn(u,court+5+.62*Math.sin(3*a),v,[[-1.04,.11],[-.67,1.77],[.6,2.13],[1.5,1.35],[2.03,.16]],i%2?0x52713a:0x385b36,7)
   }
  }
 }
}
function gallery(m:Work,e:Work,s:number){
  m.box(s*12.62,court+1.48,23.64,11.45,2.96,.56,ochre)
  m.box(s*12.62,court+.34,23.64,11.45,.68,.62,rock)
  roof(m,s*12.4,court+3.04,23.58,11.7,1.98,.86,clay)
  const u=s*16.83
  m.box(s*18.62,court+2,5.92,.41,4,34.18,ochre)
  m.box(s*18.62,court+.49,5.52,.54,.98,35.2,rock)
  m.box(s*15.13,court+3.19,5.5,.27,.35,34.8,wood)
  roof(m,u,court+3.54,5.5,36.18,5.45,1.74,clay,true)
  roof(m,u,court+3.62,21.61,6.21,6.10,2.21,clay)
  for(let j=0;j<=8;j++){
   const z=-7.4+3.64*j
   post(m,s*15.13,court,z,3.6,.148)
   if(j<8)lantern(e,s*15.13,court+2.73,z+1.82,.205)
  }
}

function towerPavilion(m:Work,e:Work){
 // Stone lower storey set below the lifted, double orange roofs of Kuixing.
 const x=31,z=17.12,h=terrace
 m.box(x,h-1.68,z+.98,14,3.28,14.2,rock)
 floorTiles(e,24,38,11,25.2,h)
 m.stairs(x,h,25.2,6,.35,9,.181)
}
function kuixing(m:Work,e:Work){
 const x=31,z=17.12,h=terrace
 m.box(x,h+2.08,z,9.9,4.16,9.2,0x928d84)
 for(let i=0;i<9;i++)e.box(x,h+.12+i*.449,z,9.95,.036,9.25,0x6f6d68)
 m.box(x,h+1.17,z+4.632,1.86,2.34,.11,dark)
 for(let i=0;i<14;i++){
  const a=pi*i/14,b=pi*(i+1)/14
  const v=(t:number,r:number):V=>[x+Math.cos(t)*r,h+2.34+r*Math.sin(t),z+4.70]
  e.face(v(a,.93),v(b,.93),v(b,1.15),v(a,1.15),limestone)
  e.face(v(a,.93),v(b,.93),v(b,0),v(a,0),dark)
 }
 for(const s of [-1,1]){
  e.box(x+3*s,h+1.94,z+4.651,1.32,1.35,.062,0x3b3d35)
  for(let j=-2;j<=2;j++)e.box(x+3*s+.235*j,h+1.94,z+4.735,.093,1.37,.1,rock)
  e.rail(x+s*5.14,12.45,h+4.35,x+s*5.14,21.88,h+4.35)
  e.rail(x-5.14,z+s*4.75,h+4.35,x+5.14,z+s*4.75,h+4.35)
  for(const j of [-3.91,-1.15,1.15,3.91])post(m,x+j,h+4.34,z+s*3.64,3.58,.205,true)
 }
 m.box(x,h+4.21,z,10.7,.32,9.9,limestone)
 m.box(x,h+5.7,z,6,2.95,5.1,wood)
 for(let i=-2;i<=2;i++)doors(e,x+i*1.05,h+4.5,z+2.61,.91,2.7)
 roof(m,x,h+7.92,z,11.95,10.23,2.78,clay)
 roof(m,x,h+9.76,z,8.54,7.75,2.96,clay)
 // A smaller transverse roof behind the upper terrace.
 roof(m,x-3.61,h+7.72,z-3.42,6.8,5.2,1.7,clay,true)
}
function boulder(m:Work,x:number,z:number,h:number,w:number,d:number,k:number,phase:number){
 const n=9,y=level(m.site,x,z)
 const v=(i:number,j:number):V=>{
  const a=pi*2*i/n,r=[.87,1,.83,.54,.04][j]*(1+.15*Math.cos(3*a+phase)+.095*Math.sin(4*a+j))
  return [x+Math.cos(a)*r*w-.085*j*w,y+h*([-.98,-.1,.56,.94,1][j]+.085*Math.cos(a*3+phase)),z+Math.sin(a)*r*d]
 }
 for(let i=0;i<n;i++)for(let j=0;j<4;j++)
  m.face(v(i,j),v(i,j+1),v(i+1,j+1),v(i+1,j),k,.91+.09*Math.sin(i+j+phase))
}
function groundCover(e:Work,x:number,z:number,seed:number){
 for(let i=0;i<4;i++){
  const a=seed+i*2.37,u=x+.51*Math.cos(a),v=z+.37*Math.sin(a)
  const r=.36+.12*Math.sin(i*5.12+seed*3.41)
  e.turn(u,level(e.site,u,v),v,[[-.29,.22],[r*.38,r*1.2],[r*1.07,r*.92],[r*1.37,.055]],
   [0x445b32,0x61783f,0x536b38,0x455f37][i],6)
 }
}
function overlook(m:Work,e:Work){
 const h=(x:number)=>level(cliff,x,0)+.102
 // Keep the original 3.1 m passage clear. Extend only downhill, with
 // individual skirts on each segment down to the sloped rock face.
 for(let i=0;i<28;i++){
  const a=-21+i*1.5,b=a+1.5,y=h(a),t=h(b)
  const p=(u:number,z:number,drop=0):V=>[u,h(u)-drop,z]
  m.face(p(a,1.65),p(a,8.7),p(b,8.7),p(b,1.65),0xa09a91)
  m.face(p(a,8.7),p(a,8.7,5.65),p(b,8.7,5.65),p(b,8.7),0x807566)
  for(const u of [a,b])if(Math.abs(u)===21)m.face(p(u,8.7),p(u,8.7,5.65),p(u,1.65,5.65),p(u,1.65),0x756c63)
  for(let j=0;j<9;j++){
   const z=1.65+j*.78
   e.face(p(a+.009,z,-.006),p(a+.009,z+.767,-.006),p(b-.009,z+.767,-.006),p(b-.009,z,-.006),
    [0xbcb5a9,0xb2ac9e,0xb1a89b,0xb9b2a8][(i*3+j*7)%4])
  }
  for(let j=0;j<6;j++)e.beam([a,y-.12-j*.54,8.74],[b,t-.12-j*.54,8.74],.035,0x6f695f)
  m.rail(a,8.51,y,b,8.51,t,false)
 }
 for(const x of [-21,21])m.rail(x,8.51,h(x),x,1.88,h(x),false)
 for(let i=0;i<9;i++){
  if(i===6||i===7)continue
  const x=i*5.5-21
  boulder(m,x,-9.8,5.6+3*Math.sin(i*2.1),4.6,3.7,i%2?0x857974:0x8d837a,i*1.53)
 }
 // Slope-fractured granite. Keep a central strip planar enough for the
 // incised face. Round the shoulders back into the uphill bedrock.
 const ledge=(i:number,j:number):V=>{
  const u=(i-4)*.25,v=j*.1,bend=Math.abs(u)**1.55
  const wave=Math.cos(i*6.09+j*2.32)+.67*Math.sin(j*1.38-i*2.09)
  return [u*(5.5-.7*v)+.54*Math.sin(v*5.73)+.16*wave,
   410.7+13.68*v-.89*u*v-1.35*bend*(v**3)+.35*wave,
   -4.93-.27*v-bend*(.93+.27*wave)-2.2*v**10]
 }
 for(let i=0;i<8;i++){
  for(let j=0;j<10;j++)m.face(ledge(i,j),ledge(i+1,j),ledge(i+1,j+1),ledge(i,j+1),
   0xa48e87,.95+.08*Math.sin(i*3.73+j*.25)+.037*Math.cos(i+j*1.85))
  const a=ledge(i,10),b=ledge(i+1,10)
  m.face(a,b,[b[0],418,-14],[a[0],418,-14],0x928680)
 }
 for(const i of [0,8])for(let j=0;j<10;j++){
  const a=ledge(i,j),b=ledge(i,j+1)
  m.face(a,b,[b[0],b[1]-1,-14],[a[0],a[1]-1,-14],0x80726d)
 }
 for(const i of [2,6]){
  for(let j=4;j<9;j++)e.beam(ledge(i,j),ledge(i,j+1),.058,0x68544d)
 }
 for(const j of [3,7])for(let i=1;i<7;i++)e.beam(ledge(i,j),ledge(i+1,j),.037,0x655450)
 for(const s of [-1,1]){
  boulder(m,s*6,-8.2,6.8,2.63,3.36,0x887672,s)
 }
 for(let i=0;i<58;i++){
  const u=-21+i*.73,v=-3.85+.86*Math.sin(1.4*i),r=.4+.29*Math.sin(i*1.36)
  if(u>8.5&&u<15.5)continue
  e.turn(u,level(cliff,u,v),v,[[-.36,.53],[r*.34,r*1.7],[r*1.8,.2]],i%2?0x56713b:0x405539,6)
 }
 m.box(12,412,-6.39,7,2.82,2.82,rock)
 m.stairs(12,413.41,-4.98,5.28,.32,9,.183)
}
function rest(m:Work){
 for(const x of [9.66,14.34])for(const z of [-7.1,-5.27])post(m,x,413.41,z,2.55,.12,true)
 roof(m,12,415.96,-6.07,6.18,4.76,1.52,clay)
}
function archway(m:Work,e:Work){
 const h=gate,z=-4.87
 m.box(0,h-.55,z,4.70,1.10,2.36,rock)
 m.stairs(0,h,-3.65,4.70,.3,4,.158)
 for(const s of [-1,1]){
  boulder(m,8.91*s,-5.28,2.23+.46*s,1.98,1.78,0x797268,s+.5)
  boulder(m,10.56*s,-5.42,1.20-.25*s,1.31,1.69,0x786f60,2*s)
  for(let i=0;i<5;i++){
   const x=(3.71+i*1.51)*s
   boulder(m,x,-3.89,.44+.37*Math.cos(i*1.33+s),.71,.58,0x827a6f,i+s)
   groundCover(e,x,-3.59+.13*Math.sin(i*3.81+s),i*1.41+s)
  }
 }
 m.stairs(0,sky-1.58,-18.2,4.7,12.2/38,38,(sky-1.58-gate)/38)
 m.stairs(0,sky,-21.4,4.7,.32,10,.158)
 m.box(0,sky-2.55,-26.2,16,5.1,9.60,rock)

 for(let i=0;i<5;i++){
  const s=i%2?1:-1
  boulder(m,s*(5.78+1.3*Math.sin(i)),-7.65-i*3.34,3.44+i*.2,2.28,3.2,0x767567,i)
 }
}
function skyGate(m:Work,e:Work){
 const h=gate,z=-4.87
 // Open semicircular portal, moss darkened ashlar and voussoirs with a
 // visible inner reveal. The climbing flight is visible through the arch.
 for(const s of [-1,1]){
  m.box(s*5.64,h+.84,z,4.72,3.25,.93,0x6c7152)
  // The downhill wing crosses a metre of relief. Bury a continuous
  // footing and step its visible stone courses down into the slope.
  m.box(s*4.62,h-1.39,z,6.94,1.77,1.37,0x666454)
  for(let i=0;i<6;i++){
   const x=s*(1.735+1.165*i)
   for(let j=0;j<3;j++)m.box(x,h-.704-.37*j,z+.46,1.156,.363,.54,
    [0x77705e,0x746d5c,0x6d6d56,0x686956][(i+j*3)%4])
  }
  m.box(5.67*s,h-.491,z,4.98,.105,1.49,0x847e68)
  for(let i=0;i<7;i++){
   const w=2.13+(i%2)*.07
   e.box(s*(1.15+w*.5),h-.33+i*.395,z,w,.38,1.46,i%2?0x827e68:0x888675)
   for(let j=0;j<4;j++)e.box(s*(3.87+1.17*j),h-.28+i*.393,z,1.151,.382,1.02,(i+j)%3?0x777660:0x777a61)
  }
 }
 const arc=(a:number,b:number,v:number):V=>[Math.cos(a)*1.156,h+2.19+(b?1.25:Math.sin(a)*1.156),z+v]
 for(let i=0;i<18;i++){
  const a=i*pi/18,b=(i+1)*pi/18
  m.face(arc(a,0,-.73),arc(a,0,.73),arc(b,0,.73),arc(b,0,-.73),0x6e6d58)
  for(const v of [-.73,.73])m.face(arc(a,0,v),arc(b,0,v),arc(b,1,v),arc(a,1,v),i%2?0x99937d:0x898473)
 }
 for(const s of [-1,1])m.box(2.216*s,h+2.78,z,2.12,1.32,1.46,0x81806b)
 m.box(0,h+4,z,6.65,1.13,1.55,0x87816a)
 m.box(0,h+4.62,z,6.98,.24,1.7,0x716f57)
 for(const s of [-1,1])m.beam([s*3,h+4.67,z+.68],[s*3.61,h+5.05,z+.68],.145,0x62634b)
}
function skyline(m:Work,e:Work){
 const top=level(crest,0,0)+.72
 m.box(0,top+.87,0,12,4.76,7.2,0xccc2a8)
 m.box(0,top+3.34,0,12.4,.28,7.6,0xbab2a8)
 for(let i=0;i<8;i++){
  const x=-5.6+1.58*i,z=4.41+.32*Math.cos(i*2.17)
  if(Math.abs(x)<1.5)continue
  groundCover(e,x,z,i+1.34)
  if(i%2===0)boulder(m,x,z+.46,.46,.85,.7,0x858071,i)
 }
 for(let i=-2;i<=2;i++)e.box(2.03*i,top+1.74,3.62,1.25,1.21,.12,0x4e5b5c)
 for(const [x,z,h] of towers){
  const y=level(crest,x,z)+.65,n=9
  const leg=(a:number,b:number,j:number):V=>{
   const f=j/n,r=1.8-1.42*f
   return [x+a*r,y+h*f,z+b*r]
  }
  m.box(x,y-.92,z,4.37,1.84,4.37,rock)
  for(let j=0;j<n;j++){
   const steel=j>5&&j%2?0xa44d3b:0x777776
   for(const a of [-1,1])for(const b of [-1,1]){
    const A=leg(a,b,j),B=leg(a,b,j+1)
    m.beam(A,B,.105,steel)
    const c=a===b?-a:a,d=a===b?b:-b
    m.beam(A,leg(c,d,j),.066,steel)
    m.beam(A,leg(c,d,j+1),.061,steel)
    e.beam(B,leg(c,d,j),.045,steel)
   }
   if(j===5||j===7||j===8){
    const f=y+h*j/n
    m.box(x,f,z,2.54,.19,2.54,0x94918b)
    for(const s of [-1,1])e.box(x+1.15*s,f+1.03,z,.34,1.89,.57,0xbcc0bd)
   }
  }
  m.turn(x,y+h,z,[[0,.21],[3,.13],[5,.02]],0xaaa7a0,6)
 }
}

function masonry(){
 let seed=44803
 const n=128,pixels=new Uint8Array(n*n*4)
 for(let i=0;i<n*n;i++){
  const x=i%n,z=i>>7
  seed=Math.imul(seed,1664525)+1013904223>>>0
  const v=215+25*(seed/2147483648-1)+7*Math.cos((x+2*z)*pi/32)*Math.sin((z-x)*pi/16)+
   6*Math.sin((3*x-z)*pi/16)*Math.sin(z*pi/32)
  pixels.set([v,v,v,255],i*4)
 }
 const map=new T.DataTexture(pixels,n,n)
 map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.LinearFilter
 map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true
 return new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,map})
}
function lettering(root:T.Group,origin:Site,txt:string,x:number,y:number,z:number,w:number,h:number,
 ink:string,board:string,vertical=false){
 if(typeof document==='undefined')return
 const canvas=document.createElement('canvas')
 canvas.width=vertical?128:640;canvas.height=vertical?512:192
 const ctx=canvas.getContext('2d')
 if(!ctx)return
 if(board){
  ctx.fillStyle=board;ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.lineWidth=4;ctx.strokeStyle=ink;ctx.strokeRect(9,9,canvas.width-18,canvas.height-18)
 }
 ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.font='bold '+(vertical?98:127)+'px "STKaiti","KaiTi","Songti SC",serif'
 if(vertical)Array.from(txt).forEach((v,i)=>ctx.fillText(v,64,512*(i+.5)/txt.length))
 else ctx.fillText(txt,320,99,596)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 const mat=new T.MeshLambertMaterial({map,alphaTest:.3})
 const a=radial(origin,x,z)
 const geometry=new T.PlaneGeometry(w,h)
 geometry.rotateY(-Math.atan2(origin.s,origin.c));geometry.translate(a.x,y,a.z)
 geometry.computeBoundingSphere()
 const sign=new T.Mesh(geometry,mat)
 sign.name='清源山 · '+txt;sign.userData.courtDetail=true;root.add(sign)
}
export function hikeCourts():T.Group{
 const root=new T.Group()
 root.name='清源山 · 南台与峰顶'
 const stone=masonry()
 function pair(s:Site,title:string,build:(m:Work,e:Work)=>void){
  const m=new Work(s),e=new Work(s)
  build(m,e)
  m.emit(root,stone,title);e.emit(root,stone,title+' · 近景',true)
 }
 // Keep the terrain-contact parts and trees in place while each building
 // streams on its own. Work emits world vertices, so cancel the anchor
 // translation on the fallback group before handing it to the LOD manager.
 function slot(s:Site,key:string,title:string,y:number,build:(m:Work,e:Work)=>void,mark?:(group:T.Group)=>void){
  const anchor=new T.Group(),stock=new T.Group()
  const id='nantai-'+key
  anchor.position.y=y;stock.position.y=-y
  anchor.name=title;stock.name=title+' · 原景'
  anchor.userData.placeId='qingyuan:'+id;stock.userData.heritagePart=id
  const m=new Work(s),e=new Work(s)
  build(m,e)
  m.emit(stock,stone,title);e.emit(stock,stone,title+' · 近景',true)
  mark?.(stock)
  anchor.add(stock);root.add(anchor)
 }
 pair(temple,'南台寺 · 院坪与山阶',chambers)
 slot(temple,'gate','南台寺 · 山门',court,(m,e)=>courtyardHall(m,e,0,21.72,court,15.18,9.1,4.6,grey,true),
  g=>lettering(g,temple,'巖 臺 南',0,court+3.99,24.75,3.09,.96,'#f8d589','#68431c'))
 slot(temple,'main','南台寺 · 大雄宝殿',altar,(m,e)=>courtyardHall(m,e,0,-22.6,altar,30.5,17.52,6.23,grey))
 slot(temple,'west','南台寺 · 西廊',court,(m,e)=>gallery(m,e,-1))
 slot(temple,'east','南台寺 · 东廊',court,(m,e)=>gallery(m,e,1))
 slot(temple,'pool','南台寺 · 放生池与四方桥',court,pool)
 slot(temple,'image','南台寺 · 观音石像',court,imageOnBridge)
 pair(temple,'魁星阁 · 台基',towerPavilion)
 slot(temple,'kuixing','南台寺 · 魁星阁',terrace,kuixing)
 pair(cliff,'南台岩 · 崖坪',overlook)
 slot(cliff,'rest','南台岩 · 石亭',413.41,rest)
 pair(cave,'清源洞 · 山阶',archway)
 slot(cave,'sky','清源洞 · 第一洞天',gate,skyGate,
  g=>lettering(g,cave,'天 洞 一 第',0,gate+4,-4.076,3.32,.91,'#9b281c',''))
 slot(cave,'immortal','清源洞 · 裴仙洞府',sky,(m,e)=>courtyardHall(m,e,0,-26.5,sky,12.8,8.6,4.03,clay),
  g=>lettering(g,cave,'府 洞 仙 裴',0,sky+3.45,-23.64,2.44,.69,'#f4c55e','#39251b'))
 pair(crest,'清源山 · 塔群',skyline)
 lettering(root,cliff,'南山有臺',0,418.58,-4.77,1.94,6.9,'#ac3c27','',true)
 return root
}
