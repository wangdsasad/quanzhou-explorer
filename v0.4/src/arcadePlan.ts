import type {House,Pair,Region} from './geometry'

export type Elevation={code:string,style:string,h:number,inset:number,signs:number[]}
export type Survey=Region & {fronts?:Elevation[],seedIds?:number[]}
export type ArcadePlan={
 house:House,front:Elevation,start:Pair,end:Pair,
 left:number,right:number,sharedEnd:boolean,
 bays:{x:number,width:number,sign:number}[]
}
export const hasPosts=(f:Elevation)=>f.inset>=1.5

// Reserve the existing buildings when the county layer adds infill. Include
// the plaza in front of the recessed N10 row (see v0.2/tools/frontage.py).
// These are siting limits only. The walkable arcade still uses streetBounds.
export function arcadeLots(survey:Survey):House[]{
 const lots=survey.houses.filter(h=>survey.fronts?.[h[5]-100])
 const court=lots.find(h=>survey.fronts?.[h[5]-100].style==='court')
 if(court){
  const [x,z,w,d,a]=court,plazaDepth=15.6
  const offset=(d+plazaDepth)/2
  lots.push([x-offset*Math.sin(a),z+offset*Math.cos(a),w,plazaDepth,a,0])
 }
 return lots
}

// The survey measures the line of columns, not the row of doors behind it.
// A positive slope moves that end inwards for every metre of setback.
export function arcadePlans(survey:Survey){
 const plans=new Map<House,ArcadePlan>()
 for(const house of survey.houses){
  const [x,z,w,d,a,k]=house,f=survey.fronts?.[k-100]
  if(!f)continue
  const c=Math.cos(a),s=Math.sin(a)
  const tip=(u:number):Pair=>[x+u*c-d*s/2,z+u*s+d*c/2]
  plans.set(house,{house,front:f,start:tip(-w/2),end:tip(w/2),left:0,right:0,sharedEnd:false,bays:[]})
 }
 for(const a of plans.values())for(const b of plans.values()){
  // Endpoints are rounded to millimetres in west.json. Leave alleys open.
  if(a===b||Math.hypot(a.end[0]-b.start[0],a.end[1]-b.start[1])>.01)continue
  const turn=a.house[4]-b.house[4]
  const slope=Math.tan(turn/2)
  // Both trims follow the same angle bisector even where the two recesses
  // differ. Intersecting near-parallel offset lines would lose whole shops.
  a.right=b.left=Math.abs(slope)<1e-5?0:slope
  a.sharedEnd=hasPosts(a.front)&&hasPosts(b.front)
 }
 for(const row of plans.values()){
  const {house,front,left,right}=row,w=house[2],n=front.signs.length
  for(let i=0;i<n;i++){
   // Keep the intermediate mullions opposite their original columns.
   const lo=-w/2+i*w/n+(i===0?front.inset*left:0)
   const hi=-w/2+(i+1)*w/n-(i===n-1?front.inset*right:0)
   row.bays.push({x:(lo+hi)/2,width:hi-lo,sign:front.signs[i]})
  }
 }
 return plans
}

export function innerWall({house,front,left,right}:ArcadePlan){
 return {x:(left-right)*front.inset/2,width:house[2]-(left+right)*front.inset}
}
