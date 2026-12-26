import type {Pair,Region} from './geometry'

export const westStreetId='166164157'

// The lane beside the tea shop is the end of the asphalt section. Cut the
// full carriageway normal to its centreline, even when the triangulator
// has simplified away the intermediate points of a long straight stretch.
export function westBoundary(road:Region['roads'][number]){
 const i=road.p.findIndex(([x])=>x<=-139)
 if(i<1)throw new Error('Missing West Street paving transition')
 const [x,z]=road.p[i], [u,v]=road.p[i-1]
 const len=Math.hypot(u-x,v-z),c=(u-x)/len,s=(v-z)/len
 return (px:number,pz:number)=>(px-x)*c+(pz-z)*s
}

// Each source triangle becomes two convex polygons at most. Share the cut
// vertices, preserve winding and leave the footways and original data alone.
export function pavingLayers(data:Region,west:Region['roads'][number]){
 const side=westBoundary(west)
 const [source,roads,...footways]=data.surface
 const stone:number[]=[],asphalt=roads.slice()
 function emit(target:number[],poly:Pair[]){
  for(let j=2;j<poly.length;j++)target.push(...poly[0],...poly[j-1],...poly[j])
 }
 for(let i=0;i<source.length;i+=6){
  const w:Pair[]=[],e:Pair[]=[]
  for(let j=0;j<6;j+=2){
   const a=i+j,b=i+(j+2)%6,x=source[a],z=source[a+1],u=source[b],v=source[b+1]
   const da=side(x,z),db=side(u,v)
   if(da<=0)w.push([x,z])
   if(da>=0)e.push([x,z])
   if(da*db<0){
    const t=da/(da-db),cut:Pair=[x+(u-x)*t,z+(v-z)*t]
    w.push(cut);e.push(cut)
   }
  }
  emit(stone,w);emit(asphalt,e)
 }
 return [stone,asphalt,...footways]
}
