import rows from './foodPlaces.json'
import type {House,Pair} from './geometry'
import type {Survey} from './arcadePlan'
import type {POI} from './explorerTypes'

// +u runs across the frontage, +d points into the shop. The street grid uses
// the opposite sign from a Three.js rotation about Y.
export const foodSites=rows.map(row=>{
 const {x,z,a,width,entry,id}=row,c=Math.cos(a),s=Math.sin(a),half=width/2
 const stairs=id==='qingyouyu'?6.26:0,rise=stairs?3.45:0,depth=8.36+stairs
 const at=(u:number,d:number):Pair=>[x+c*u+s*(d-depth/2),z+s*u-c*(d-depth/2)]
 const u=(px:number,pz:number)=>(px-x)*c+(pz-z)*s
 const d=(px:number,pz:number)=>depth/2+(px-x)*s-(pz-z)*c
 const inside=(px:number,pz:number)=>Math.abs(u(px,pz))<half-.12&&d(px,pz)>0&&d(px,pz)<depth-.13
 const door=at(entry,-(width>13?6.7:width>9?5.3:4.35))
 const poi:POI={id:'shop:'+id,name:row.name,category:'美食',district:row.district,town:row.town,
  x,z,kind:'place',door,searchTerms:row.alias+' '+row.address+' '+row.dish,
  description:row.address+'。'+(stairs?'从正门直上二楼，':'沿过道进店，')+'走到取餐台按 F 或点「取'+row.dish+'」。'}
 const facing=Math.PI-a
 return {...row,c,s,half,at,u,d,depth,stairs,rise,inside,poi,facing,start:{x:door[0],z:door[1],a:facing}}
})
export type FoodSite=typeof foodSites[number]
const index=new Map<number,FoodSite[]>()
for(const r of foodSites){
 for(let i=Math.floor((r.x-23)/64);i<=Math.floor((r.x+23)/64);i++)
  for(let j=Math.floor((r.z-23)/64);j<=Math.floor((r.z+23)/64);j++){
   const k=i*65536+j
   if(!index.has(k))index.set(k,[])
   index.get(k)!.push(r)
  }
}
const none:FoodSite[]=[]
function around(x:number,z:number){return index.get(Math.floor(x/64)*65536+Math.floor(z/64))??none}
export function foodAt(x:number,z:number,front=8,side=0){
 for(const r of around(x,z)){
  const d=r.d(x,z)
  if(d>=-front&&d<=r.depth+side&&Math.abs(r.u(x,z))<=r.half+side)return r
 }
}
export function touchesShop(x:number,z:number,w:number,d:number,a:number,pad=.21){
 if(x< -1050||x>3200||z< -420||z>3800)return false
 const c=Math.cos(a),s=Math.sin(a)
 for(const r of w+d>26?foodSites:around(x,z)){
  const C=Math.abs(c*r.c+s*r.s),S=Math.abs(s*r.c-c*r.s)
  const u=Math.abs(r.u(x,z)),v=Math.abs(r.d(x,z)-r.depth/2)
  if(u>=r.half+w/2*C+d/2*S+pad||v>=r.depth/2+w/2*S+d/2*C+pad)continue
  if(Math.abs((x-r.x)*c+(z-r.z)*s)<w/2+r.half*C+r.depth/2*S+pad&&
     Math.abs((z-r.z)*c-(x-r.x)*s)<d/2+r.half*S+r.depth/2*C+pad)return true
 }
 return false
}
// Retain the neighbours on the same arcade. Only trim the intersecting bays
// of the street plan, before the wall grid and storefront mesh are created.
export function reserveOldShops(data:Survey){
 const result:House[]=[],seeds:number[]=[]
 data.houses.forEach((h,i)=>{
  const [x,z,w,d,a,k]=h,seed=data.seedIds?.[i]??i
  function keep(lot:House){result.push(lot);seeds.push(seed)}
  if(!touchesShop(x,z,w,d,a,.035)){keep(h);return}
  const shop=foodSites.find(t=>Math.abs(t.u(x,z))<t.half+w*.5+1&&Math.abs(t.d(x,z)-t.depth/2)<(d+t.depth)*.5+1)
  if(!shop){keep(h);return}
  const c=Math.cos(a),s=Math.sin(a)
  const middle=(shop.x-x)*c+(shop.z-z)*s
  const span=shop.half*Math.abs(c*shop.c+s*shop.s)+shop.depth*.5*Math.abs(s*shop.c-c*shop.s)+.13
  for(const [lo,hi] of [[-w/2,middle-span],[middle+span,w/2]]){
   const width=hi-lo
   if(width<2.65||width>w)continue
   let kind=k
   const f=data.fronts?.[k-100]
   if(f){
    const n=Math.max(1,Math.round(f.signs.length*width/w))
    kind=100+data.fronts!.length
    data.fronts!.push({...f,signs:lo<0?f.signs.slice(0,n):f.signs.slice(-n)})
   }
   keep([x+(lo+hi)*.5*c,z+(lo+hi)*.5*s,width,d,a,kind])
  }
 })
 data.houses=result;data.seedIds=seeds
}

// Subtract only the new shop footprint from the old map's rectangular
// estimates. The resulting polygons feed both the renderer and the solver.
export function shopCourts(h:House,parts:Pair[][]|undefined,corners:()=>Pair[]){
 const [x,z,w,d,a]=h
 if(!touchesShop(x,z,w,d,a))return parts
 let rings=parts??[corners()]
 for(const t of foodSites){
  if(Math.hypot(t.x-x,t.z-z)>Math.hypot(w,d)/2+15)continue
  const out:Pair[][]=[]
  const limits=[(p:Pair)=>t.u(...p)-t.half-.13,(p:Pair)=>-t.u(...p)-t.half-.13,
   (p:Pair)=>t.d(...p)-t.depth-.18,(p:Pair)=>-t.d(...p)+t.d(...t.poi.door)-.52]
  for(const ring of rings){
   let poly=ring
   if(limits.some(fn=>ring.every(p=>fn(p)>=0))){out.push(ring);continue}
   for(const fn of limits){
    const rest:Pair[]=[],cut:Pair[]=[]
    for(let i=0;i<poly.length;i++){
     const p=poly[i],q=poly[(i+1)%poly.length],a=fn(p),b=fn(q)
     ;(a>=0?rest:cut).push(p)
     if((a>=0)!==(b>=0)){
      const f=a/(a-b),pt:Pair=[p[0]+f*(q[0]-p[0]),p[1]+f*(q[1]-p[1])]
      rest.push(pt);cut.push(pt)
     }
    }
    if(rest.length>=3)out.push(rest)
    poly=cut
    if(poly.length<3)break
   }
  }
  rings=out
 }
 return rings
}
export const eastShop=foodSites.find(t=>t.id==='houapo')!
export function inEastBay(x:number,z:number){
 if(Math.abs(x-eastShop.x)>16||Math.abs(z-eastShop.z)>16)return false
 const d=eastShop.d(x,z)
 return d> -3.12&&d<eastShop.depth+.17&&Math.abs(eastShop.u(x,z))<eastShop.half+.124
}

