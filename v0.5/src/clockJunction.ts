import type {Pair,Region} from './geometry'

const {abs,atan2,cos,hypot,max,min,sin,sqrt}=Math

// The 3.44 m square cornice overhangs the four piers. Keep the whole
// shoulder-to-camera segment outside its corners, even with the lens below
// the cornice. This is a camera clearance, never a pedestrian collider.
export const corniceWidth=3.44,spireHeight=14.41
const clearRadius=corniceWidth/Math.SQRT2+.28,feather=1.1
export function towerArmFraction(x:number,z:number,dx:number,dz:number){
 const length=hypot(dx,dz)
 if(length<.001||hypot(x,z)>length+clearRadius+feather)return 1
 const along=-(x*dx+z*dz)/length
 if(along<=0)return 1
 const across=abs(x*dz-z*dx)/length
 if(across>=clearRadius+feather)return 1
 // Bound the slope of the circle intersection near a tangent. Ease out
 // when looking past the tower, including turns right beside the base.
 const q=max(0,clearRadius**2-across**2)
 const entry=along-(q<1?(1+q)/2:sqrt(q))
 const t=max(0,(across-clearRadius)/feather,1-along/1.45)
 const hit=max(0,min(1,entry/length))
 return hit+(1-hit)*t*t*(3-2*t)
}

// Follow both surveyed segments at the bend. The footway, the crossing
// and the gap in the stones all have the same carriageway centreline.
export function westEntrance(road:Region['roads'][number]){
 const [[x,z],[u,v],[ex,ez]]=road.p
 const a=atan2(v-z,u-x),b=atan2(ez-v,ex-u),half=road.w/2
 const point=(m:number,side:number):Pair=>[x+m*cos(a)-side*sin(a),z+m*sin(a)+side*cos(a)]
 const crossing={centre:point(9.4,0),angle:a,half}
 const gate:Pair=[u+cos(b),v+sin(b)]
 const stones:Pair[]=[]
 for(const side of [-1,1])for(const offset of [1.86,half-.65,half+.7,half+2.01]){
  stones.push([gate[0]-side*offset*sin(b),gate[1]+side*offset*cos(b)])
 }
 // The 14 m asphalt apron meets each edge at a different station.
 function kerbStart(side:number){
  const [px,pz]=point(0,side*half)
  const lateral=pz*cos(a)-px*sin(a)
  return sqrt(max(0,14**2-lateral**2))-px*cos(a)-pz*sin(a)
 }
 return {crossing,gate,stones,angle:b,kerbStart,point}
}
