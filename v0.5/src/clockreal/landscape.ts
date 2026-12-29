import * as T from 'three'
import {Pen,random,PI,type Region,cos,sin} from '../geometry'
import {arcadePlans} from '../arcadePlan'
import {local,detail} from '../clock100/detail'
import {tex,type Art} from './assets'
import {spray} from '../streetscape/materials'
import {panel} from '../junction/materials'

 // Start from the surveyed planters. The four additional street trees are
 // art direction for this preview, kept to the outer edge of the kerb.
export type Plant=[number,number,'elm'|'bay',number,number,number,number,boolean?]
export const locations:Plant[]=[
  [-34.85,-8.91,'elm',.07,2.65,2.16,0xc2ce84],
  [-29.4,7.52,'elm',3.19,2.72,2.22,0xe8e88e],
  [-21.74,-7.69,'bay',2.05,1.53,1.57,0xe7ecc4],
  [-19.22,6.92,'elm',3.52,1.84,1.64,0xe8edb8],
  [40,-5.71,'elm',-.21,2.7,2.24,0xd9e5b8],
  [49.75,-5.13,'bay',.38,1.91,1.89,0xffe093],
  [19.4,20.55,'elm',3.63,2.26,2.14,0xe6e58e],
  [-42.92,6.62,'elm',3.09,2.96,2.49,0xf1e698,true],
  [-36.49,6.57,'elm',3.72,2.49,2.08,0xc3d987,true],
  [36.5,15.26,'elm',3.53,2.72,2.36,0xe4d078,true],
  [32.22,-4.07,'elm',.15,2.69,2.19,0xe2eb9d,true]
 ]

export function treeMaterial(kind:'elm'|'bay',k:number,tint:number){
  const leaf=k===2,map=tex(kind+k+'_diff')
  const mat=new T.MeshStandardMaterial({map,side:leaf?T.DoubleSide:T.FrontSide,color:leaf?tint:0xd7cebd,
   roughness:leaf?.82:.93,normalMap:k===0?tex(kind+'0_nor_gl'):null,envMapIntensity:.29})
  if(leaf){
   mat.shadowSide=T.DoubleSide
   // Leaves are closed geometric silhouettes, not alpha rectangles.
   // Forward-scattered sunlight softens the underside of the crown.
   mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',
     '#include <normal_fragment_begin>\n if(!gl_FrontFacing) normal=-normal;')
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight+=diffuseColor.rgb*vec3(.092,.106,.045);
      #include <opaque_fragment>`)
   }
  }
  return mat
}
export function landscape(art:Art,data:Region,shared?:T.MeshBasicMaterial){
 const root=new T.Group(),p=new Pen(),randomAt=random(674789)
 const warm=shared??new T.MeshBasicMaterial({color:0xffd7a4})
 root.add(detail(data))
 for(const [u,v,kind,yaw,s,sy,tint,planter] of locations){
  const [x,z]=local(u,v)
  if(!shared){
   const tree=new T.Group()
   tree.position.set(x,u<0?.205:.08,z);tree.rotation.y=yaw;tree.scale.set(s,sy,s)
   art.trees[kind].forEach((geo,k)=>{
    const m=new T.Mesh(geo,treeMaterial(kind,k,tint))
    m.castShadow=m.receiveShadow=true;tree.add(m)
   })
   root.add(tree)
  }
  p.at(x,z,.15);p.shade(0,0,3.4,2.2,.042)
  if(planter){
   const w=u<0?2.63:2.12,d=u<0?.79:1.47
   p.box(0,.215,0,w,.42,d,0x978e7c)
   p.box(0,.055,0,w+.03,.075,d+.03,0x776c5a)
   p.box(0,.431,0,w+.035,.073,d+.035,0xb4ab96)
   p.box(0,.472,0,w-.14,.021,d-.14,0x362922)
   for(let j=0;j<7;j++)for(const s of [-1,1])p.box((j-3)*w/7,.205,s*d/2,.012,.38,.012,0x655e50)
  }
  for(let j=0;j<68;j++){
   const a=j*2.393,rad=randomAt()*.49+.37
   const cx=cos(a)*rad*(u<0?1.42:.78),cz=sin(a)*rad*(u<0?.31:.74)
   spray(p,j%9===0?3:1,cx,.56+randomAt()*.27,cz,.58,.49+randomAt()*.36,a,-.49-randomAt()*.8,randomAt()*3,j%2?0xcdd497:0xb6c494)
  }
 }
 // Reverse sides of the junction signs seen by riders arriving from the west.
 p.at(...local(-28.9,-5.25),.15+PI/2)
 p.box(0,3.39,.132,2.19,.62,.063,0x374f4a)
 p.sign(0,3.39,.166,2.16,.59,103)
 for(const y of [3.19,3.57])p.cyl(0,y,0,.089,.089,.04,0x979890,14)
 p.at(...local(-22.35,-5.22),.15+PI/2)
 for(const s of [-1,1]){
  p.cyl(s*.465,4.408,.084,.423,.423,.055,0x878d8c,40,PI/2)
  for(const y of [4.26,4.555])p.box(s*.465,y,.123,.633,.039,.041,0x696e6b)
 }
 // Hand-laid curb blocks, chamfer strips and tactile paving outside the
 // bollard gaps. The two east-side gutters follow the mapped carriageways.
 function edging(x:number,z:number,a:number,length:number,side:number,off:number){
  p.at(x,z,a)
  const count=Math.ceil(length/.91),w=length/count
  for(let m=0;m<count;m++){
   const u=(m+.5)*w,c=[0xa79e91,0x978f82,0xb5ac9f,0xaca697][Math.floor(randomAt()*4)]
   p.box(u,.035,off,w-.009,.08,.245,c)
   p.box(u,.071,off-side*.119,w-.011,.021,.026,c,.79)
   p.box(u,.021,off+side*.222,w-.009,.043,.207,0x9a9185)
   for(let j=0;j<3;j++){
    const d=.544+j*.293
    p.box(u,.019,off+side*d,w-.007,.039,.29,j===1?0xbaa47a:0xb5a995)
    if(j===1)for(let n=-1;n<=1;n++)p.box(u,.042,off+side*(d+n*.069),w-.058,.01,.027,0xc1ad80)
   }
  }
 }
 for(const s of [-1,1]){
  edging(-22.79,-2.03,Math.atan2(6.61,42.33)+PI,26,s,3.52*s)
  const start=s>0?21.45:29.55
  edging(start,3.56+start*.224,.22,46.7-start,s,s*5.92)
 }
 // Retain the surveyed sign faces. Add the hidden light, support and drip
 // strip which give a glazed shop a shadow line even in straight-on views.
 for(const {house:[x,z,w,d,a],front:f,bays} of arcadePlans(data).values()){
  const [fx,fz]=p.at(x,z,a).point(0,d/2)
  p.at(fx,fz,a)
  if(['E01','E02','E03'].includes(f.code)){
   const tower=f.code==='E02',east=f.code==='E03'
   const n=f.signs.length,span=w/n,ww=span*(tower?.91:east?.57:.69)
   for(let l=0;l<(tower||east?4:3);l++){
    const y=6.23+l*3.626
    for(let j=0;j<n;j++){
     if(tower&&j!==2)continue
     const cx=-w/2+(j+.5)*span+(tower?-.24:.04),panes=tower?3:2
     for(let k=0;k<panes;k++){
      const bx=cx+ww*((k+.5)/panes-.5)
      const style=(l*13+k*3+4*j)%9
      panel(p,[4,11,5,17][style%4],bx,y,.198,ww/panes-.052,1.917,style===3?0xafa390:0xc0d2d6,0,0,true)
      p.box(bx,y+.603,.226,ww/panes-.028,.046,.048,0xb9ac94)
      p.box(bx-ww/panes/2,y,.225,.062,1.97,.104,0xc7bbac)
     }
     p.box(cx,y-.991,.187,ww+.176,.101,.312,0xc0af97)
     p.box(cx,y-1.043,.309,ww+.198,.039,.074,0x92836e)
    }
   }
  }
  if(f.inset<1.5||Math.abs(fx)>56||Math.abs(fz)>24)continue
  for(const {x:cx,width} of bays){
   const [xx]=p.point(cx,0)
   if(Math.abs(xx)>49)continue
   p.box(cx,2.861,-f.inset+.48,width*.84,.09,.47,0x453a30)
   p.box(cx,2.809,-f.inset+.64,width*.69,.031,.075,0xffffff,0,0,0,warm)
   p.box(cx,3.919,.212,width-.024,.053,.21,0x78644a)
   if(f.style!=='eastWing'&&f.style!=='hotel'){
    p.box(cx,4.32,.232,width*.72,.059,.271,0xae9b80)
    for(const side of [-1,1])p.line([cx+side*width*.32,4.096,.032],[cx+side*width*.32,4.29,.305],.024,0x594a39)
   }
  }
 }
 root.add(p.finish());root.name='东西街 · 近景乔木、路缘和檐下灯带'
 return {root,warm}
}
