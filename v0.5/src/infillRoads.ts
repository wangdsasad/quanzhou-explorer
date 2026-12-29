// A streaming cell owns stations in a half-open square. A road segment
// can be in several smaller buckets, including across the zero axes.
export function roadsInCell<K,L>(grid:ReadonlyMap<K,L[]>,key:(x:number,z:number)=>K,
 i:number,j:number,size:number,bucket:number){
 const hits=new Set<L>()
 const endX=Math.ceil((i+1)*size/bucket),endZ=Math.ceil((j+1)*size/bucket)
 for(let x=Math.floor(i*size/bucket);x<endX;x++)
  for(let z=Math.floor(j*size/bucket);z<endZ;z++)
   for(const line of grid.get(key(x,z))??[])hits.add(line)
 return hits
}

// Chainage follows public/region.json road 0, including its kink at 222.5 m.
// +t points to the residential side. Keep the opposite park out of infill.
const span=Math.hypot(73.3,210.1)
export function xinhuaPoint(s:number,t:number){
 const second=s>span,a=second?Math.atan2(85.7,-27):Math.atan2(210.1,-73.3)
 const u=second?s-span:s,c=Math.cos(a),v=Math.sin(a)
 return {x:(second?-1130.1:-1056.8)+c*u-v*t,z:(second?-2302.6:-2512.7)+v*u+c*t,a}
}
export function inXinhua(x:number,z:number,pad=0){
 for(const [start,end] of [[0,span],[span,300]]){
  const p=xinhuaPoint((start+end)*.5,0),c=Math.cos(p.a),v=Math.sin(p.a)
  const s=(x-p.x)*c+(z-p.z)*v+(start+end)*.5,t=(z-p.z)*c-(x-p.x)*v
  if(s>=Math.max(start,pad)&&s<=Math.min(end,300-pad)&&t>=pad&&t<=60-pad)return true
 }
 return false
}