import * as T from 'three'
import {random} from '../geometry'
import {sway} from './canopy'
import {treeMaterial} from './landscape'
import type {Art} from './assets'

// Keep whole six-vertex leaves, including the atlas mapping. Pick one at
// random per group to avoid stripping the same side off every branch.
function crown(g:T.BufferGeometry,stride:number){
 const {position:p,normal:n,uv}=g.attributes,idx=g.index!
 if(p.count%6||idx.count!==2*p.count)throw Error('Unexpected tree leaf layout')
 const groups=Math.ceil(p.count/6/stride),r=random(421+stride)
 const xyz=new Float32Array(groups*18),normal=new Int8Array(groups*18)
 const coords=new Float32Array(groups*12),ix=groups*6>65535?new Uint32Array(groups*12):new Uint16Array(groups*12)
 const size=Math.pow(stride,.404)
 for(let j=0;j<groups;j++){
  const base=6*(j*stride+Math.floor(r()*Math.min(stride,p.count/6-j*stride)))
  let x=0,y=0,z=0
  for(let k=base;k<base+6;k++){x+=p.getX(k)/6;y+=p.getY(k)/6;z+=p.getZ(k)/6}
  const span=size*(.89+.22*r())
  for(let k=0;k<6;k++){
   const i=j*6+k,b=base+k
   xyz[i*3]=x+(p.getX(b)-x)*span;xyz[i*3+1]=y+(p.getY(b)-y)*span;xyz[i*3+2]=z+(p.getZ(b)-z)*span
   for(let a=0;a<3;a++)normal[i*3+a]=n.array[b*3+a]
   coords[i*2]=uv.getX(b);coords[i*2+1]=uv.getY(b)
  }
  for(let a=0;a<12;a++)ix[j*12+a]=idx.getX(base*2+a)-base+j*6
 }
 const out=new T.BufferGeometry()
 out.setAttribute('position',new T.BufferAttribute(xyz,3))
 out.setAttribute('normal',new T.BufferAttribute(normal,3,true))
 out.setAttribute('uv',new T.BufferAttribute(coords,2))
 out.setIndex(new T.BufferAttribute(ix,1))
 return out
}

// The wood levels share the immutable attributes of the original meshes.
function branches(g:T.BufferGeometry,cell:number){
 const p=g.attributes.position,remap=new Uint32Array(p.count),cells=new Map<number,number>()
 for(let i=0;i<p.count;i++){
  const key=(Math.round(p.getX(i)/cell)*2048+Math.round(p.getY(i)/cell))*2048+Math.round(p.getZ(i)/cell)
  let v=cells.get(key)
  if(v===undefined){cells.set(key,i);v=i}
  remap[i]=v
 }
 const idx=g.index!.array,list:number[]=[]
 for(let j=0;j<idx.length;j+=3){
  const a=remap[idx[j]],b=remap[idx[j+1]],c=remap[idx[j+2]]
  if(a!==b&&b!==c&&a!==c)list.push(a,b,c)
 }
 const out=new T.BufferGeometry()
 for(const [key,attr] of Object.entries(g.attributes))out.setAttribute(key,attr)
 out.setIndex(list)
 return out
}
export function grove(art:Art){
 type Species=keyof Art['trees']
 const materials=new Map<string,T.Material>()
 function levels([base,boughs,leaves]:T.BufferGeometry[]){
  return [[base,boughs,leaves],...[3,9,23].map((step,i)=>
    [branches(base,[.018,.044,.085][i]),branches(boughs,[.037,.075,.15][i]),crown(leaves,step)])]
 }
 const library={bay:levels(art.trees.bay),elm:levels(art.trees.elm)}
 const bounds={bay:new T.Box3(),elm:new T.Box3()}
 for(const species of ['bay','elm'] as const){
  const leaf=library[species][0][2]
  leaf.computeBoundingBox()
  bounds[species].copy(leaf.boundingBox!)
 }
 function plant(kind:Species,x:number,z:number,y:number,a:number,w:number,h:number,color:number,overstory=0){
  const tree=new T.Group(),lods=library[kind]
  const seed=Math.abs(Math.sin(x*.713+z*.421)),low=kind==='elm'&&seed<.62
  // Broad asymmetric crowns and upright oval forms use the same buffers.
  // A previously planted verge gets only the outer twigs and leaves.
  const width=w*(low?1.21:1.045),height=h*(low?.956:1.047)
  tree.name=(overstory?'原有树冠补叶 · ':'行道树 · ')+kind
  tree.position.set(x,y,z);tree.rotation.y=a;tree.scale.set(width,height,w*(.95+seed*.197))
  if(overstory){
   const box=bounds[kind],spread=Math.max(box.max.x-box.min.x,box.max.z-box.min.z)
   const ratio=overstory/(box.max.y-box.min.y)
   tree.scale.set(1.51*overstory/spread,ratio*.92,1.26*overstory/spread)
   tree.position.y+=overstory*.74-tree.scale.y*box.min.y
  }
  const parts:{part:T.Mesh,k:number}[]=[]
  for(let k=overstory?2:0;k<3;k++){
   const key=kind+'/'+k+'/'+(k===2?color:0)
   if(!materials.has(key))materials.set(key,treeMaterial(kind,k,color))
   const part=new T.Mesh(lods[0][k],materials.get(key)!)
   if(k)sway(part,k===2?'leaf':'branch')
   part.receiveShadow=true;tree.add(part);parts.push({part,k})
  }
  let level=-1
  function choose(eye:T.Vector3,minLevel=0){
   const d=Math.hypot(eye.x-x,eye.z-z)
   const target=Math.max(minLevel,d<12?0:d<31?1:d<59?2:3)
   if(level<minLevel||target!==level&&(target<level||d>[14,35,63][level])){
    level=target
    for(const {part,k} of parts){
     part.geometry=lods[level][k]
     part.castShadow=level<2||level===2&&k!==1||level===3&&k===2
    }
   }
   return level
  }
  return {tree,choose}
 }
 return {plant}
}
