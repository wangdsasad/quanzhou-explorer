import * as T from 'three'
import {random,solid,clamp,type Pair} from './geometry'

/* 洛阳江河口潮滩。与 luoyang.ts 共用米制坐标，水位 -1.4 m。
 * © OpenStreetMap contributors (ODbL) — data/source/luoyang.osm。
 * 以下六片湿地以 natural=wetland 的岸线为依据，向内退让陆地、桥和中洲。
 * 曲折的潮沟、林分和潮位为参考全景后的程序化表达，不代表逐株测绘数据。
 */
type Marsh={outline:Pair[],creeks:Pair[][]}
const marshes:Marsh[]=[
 // 538427113，西北岸
 {outline:[[-480,-285],[-409,-237],[-335,-178],[-203,-132],[-81,-106],[-62,-145],[-78,-242],[-153,-328],[-264,-333],[-392,-343],[-444,-324]],
  creeks:[[[-267,-348],[-269,-295],[-247,-261],[-211,-245],[-175,-201],[-150,-119]],
          [[-375,-210],[-349,-251],[-323,-263],[-294,-300]]]},
 // 538378468，西南岸，给上游主水道和中洲留出水面
 {outline:[[-553,-46],[-476,-38],[-341,26],[-244,56],[-106,90],[-96,160],[-59,199],[-54,294],[-167,254],[-322,192],[-405,172],[-580,85]],
  creeks:[[[-168,42],[-201,84],[-244,99],[-291,144],[-310,208]],
          [[-70,237],[-105,215],[-134,164],[-168,143],[-241,127],[-258,99]],
          [[-470,-44],[-451,26],[-455,75],[-504,144]]]},
 // 538427114，东北岸与海湾相接
 {outline:[[57,-326],[154,-416],[238,-461],[318,-519],[368,-490],[503,-451],[583,-329],[557,-243],[477,-212],[379,-196],[302,-204],[218,-223],[129,-244],[62,-247]],
  creeks:[[[108,-399],[144,-353],[198,-316],[219,-287],[197,-213]],
          [[337,-206],[353,-257],[389,-286],[421,-368],[478,-388],[537,-462]],
          [[387,-284],[317,-309],[280,-306],[243,-335]]]},
 // 538427116，东侧北滩
 {outline:[[54,-109],[70,-150],[135,-157],[208,-124],[338,-88],[436,-88],[534,-128],[597,-91],[602,68],[557,122],[467,105],[431,30],[358,6],[235,-15],[91,-63]],
  creeks:[[[140,-173],[123,-120],[156,-90],[168,-32]],
          [[281,-100],[308,-78],[356,-51],[379,19]],
          [[555,-121],[487,-63],[480,-25],[501,59],[490,139]]]},
 // 538427117，东侧中滩
 {outline:[[82,45],[136,40],[252,66],[316,113],[373,198],[405,288],[298,257],[183,236],[96,206],[71,143]],
  creeks:[[[185,35],[214,96],[207,152],[165,187],[143,241]],
          [[325,92],[286,128],[270,186],[303,215],[337,284]]]},
 // 538427118，东南岸
 {outline:[[63,282],[163,325],[255,343],[340,390],[398,448],[358,466],[259,451],[164,420],[57,342]],
  creeks:[[[121,293],[135,345],[180,375],[193,429]],
          [[272,335],[258,378],[281,420],[335,477]]]},
]
const {min,max,abs,sin,cos,sqrt,PI}=Math
const sea=-1.4
const wet=new T.Color(0x796952),mud=new T.Color(0xae916d),sand=new T.Color(0xc2ab83)
const grass=new T.Color(0x848148),deep=new T.Color(0x2d563e),bright=new T.Color(0x8ea045)
const rim=new T.Color(0x2e4b31),bark=new T.Color(0x68503a)
const paint=new T.Color()

// Signed distance to the shore for polygons, unsigned distance for tidal creeks.
function distance(x:number,z:number,points:Pair[],closed:boolean){
 let inside=false,smallest=Infinity
 for(let i=closed?0:1,j=closed?points.length-1:0;i<points.length;j=i++){
  const [ax,az]=points[j],[bx,bz]=points[i],ux=bx-ax,uz=bz-az
  const dx=x-ax,dz=z-az,t=clamp((dx*ux+dz*uz)/(ux*ux+uz*uz),0,1)
  smallest=min(smallest,(dx-t*ux)**2+(dz-t*uz)**2)
  if(closed&&(bz>z)!==(az>z)&&x<ax+dz*ux/uz)inside=!inside
 }
 return (inside||!closed?1:-1)*sqrt(smallest)
}
function level(x:number,z:number,m:Marsh){
 const u=x+5.7*sin(z*.069-x*.02)+2.47*cos(z*.169+x*.049)
 const v=z+5.1*cos(x*.07+z*.023)+2.18*sin(x*.191+z*.13)
 let d=distance(u,v,m.outline,true)
 if(d< -9)return -.66
 for(const line of m.creeks)d=min(d,distance(u,v,line,false)-6.1-2.84*sin(x*.063-z*.037))
 const ripples=.083*sin(x*.26+.079*z)+.054*cos(z*.356-x*.132)+.07*sin(z*.09+x*.237)
 return clamp(.053*d+ripples,-.62,.49)+.067*cos(.075*x+.131*z)
}
function foliage(x:number,z:number){
 return .48+.257*cos(.045*x-.014*z)+.199*sin(.089*z+.033*x)+.174*cos(.103*x-.082*z)+.098*sin(.22*z+.138*x)
}

/** A pair of indexed meshes, one per side of the bridge. Neither replaces the river surface. */
export function mangrove():T.Group {
 const group=new T.Group()
 group.name='洛阳江 · 潮滩与红树林'
 for(let side=0;side<2;side++){
  const r=random(91023+side),detail=random(1996+side),pos:number[]=[],cols:number[]=[],faces:number[]=[]
  function vertex(x:number,y:number,z:number,c:T.Color,s=1){
   pos.push(x,y+sea,z)
   cols.push(Math.round(c.r*255*s),Math.round(c.g*255*s),Math.round(c.b*255*s))
   return pos.length/3-1
  }
  function roots(x:number,y:number,z:number,radius:number,h:number){
   const angle=detail()*2*PI
   for(let k=0;k<3;k++){
    const a=angle+2*PI*k/3,w=.12+.061*detail()
    const dx=cos(a)*radius,dz=sin(a)*radius,base=pos.length/3
    for(let j=0;j<3;j++){
     const ox=cos(j*2*PI/3)*w,oz=sin(j*2*PI/3)*w
     vertex(x+dx*.12+ox,y+h*.57,z+dz*.12+oz,bark)
     vertex(x+dx*.57+ox*.56,-.16,z+dz*.57+oz*.56,bark,.72)
    }
    for(let i=0;i<3;i++){
     const a=base+i*2,b=base+2*((i+1)%3)
     faces.push(a,b,a+1,a+1,b,b+1)
    }
   }
  }
  function crown(x:number,y:number,z:number,radius:number,h:number,f:number,small=false){
   // Each dome represents several overlapping tree crowns. Shift the high point and
   // vary the height of each shoulder so adjacent groups have different silhouettes.
   const rand=small?detail:r
   const raised=!small && abs(x)<138&&h>1.65&&detail()<.72
   const shade=clamp(.398+.21*sin(.061*x-.095*z)+.41*(rand()-.5)+.18*f+(small?.075:0),0,1)
   paint.copy(deep).lerp(bright,shade)
   const top=vertex(x+(rand()-.5)*radius*.57,y+h,z+(rand()-.5)*radius*.62,paint,1.1+rand()*.21)
   const n=small?4:abs(x)<140?6:5,phase=rand()*PI*2
   const aspect=.68+.4*rand()
   for(let k=0;k<n;k++){
    const a=phase+k*2*PI/n+.25*(rand()-.5)
    const dx=cos(a)*radius*(.87+.33*rand()),dz=sin(a)*radius*aspect*(.88+.37*rand())
    vertex(x+dx*.84,y+h*(.58+.25*rand()),z+dz*.84,paint,.62+.54*rand())
    const taper=raised?.62:small?.69:1
    const floor=raised?y+h*(.124+.162*detail()):small?y-.14:min(y-.24,.048)
    vertex(x+dx*taper,floor,z+dz*taper,rim,.64+.35*rand())
   }
   for(let k=0;k<n;k++){
    const a=top+1+2*k,b=top+1+2*((k+1)%n)
    faces.push(top,b,a,a,b,a+1,a+1,b,b+1)
   }
   if(raised)roots(x,y,z,radius,h)
   if(!small&&detail()<(abs(x)<173?.73:.26)){
    const a=2*PI*detail(),w=radius*(.31+.34*detail())
    crown(x+radius*.48*cos(a),y+h*.39,z+radius*.48*sin(a),w,h*(.48+.228*detail()),f,true)
   }
  }
  for(const m of side===0?marshes.slice(0,2):marshes.slice(2)){
   const xs=m.outline.map(v=>v[0]),zs=m.outline.map(v=>v[1])
   const lo=min(...xs)-13,hi=max(...xs)+13,start=min(...zs)-13,stop=max(...zs)+13
   // The very low outer rows are under water. The water plane cuts the sloping
   // mesh at a sinuous contour, avoiding a raised, uniformly coloured perimeter.
   const dx=6.25,nx=Math.ceil((hi-lo)/dx),nz=Math.ceil((stop-start)/dx)
   let prev:number[]=[]
   for(let j=0;j<=nz;j++){
    const row:number[]=[]
    for(let i=0;i<=nx;i++){
     const x=lo+(i+(r()-.5)*.45)*dx,z=start+(j+(r()-.5)*.45)*dx
     const h=level(x,z,m),f=foliage(x,z)
     paint.copy(wet).lerp(mud,clamp(h*3.53,0,1)).lerp(sand,clamp(.33-f,0,.5))
     paint.lerp(grass,clamp((f-.2)*1.37,0,.89)*clamp((h-.14)*4.9,0,1))
     const d=vertex(x,h,z,paint,.92+.12*r())
     row.push(d)
     if(!i||!j)continue
     const a=prev[i-1],b=prev[i],c=row[i-1]
     if(max(pos[a*3+1],pos[b*3+1],pos[c*3+1],pos[d*3+1])<sea-.015)continue
     if((i+j)%2)faces.push(a,c,b,b,c,d)
     else faces.push(a,c,d,d,b,a)
    }
    prev=row
   }
   // Finer clusters along the promenade side, larger coalesced stands farther away.
   for(let col=lo;col<hi;){
    const step=clamp(4.9+abs(col)*.019,5.4,13)
    for(let line=start+r()*step;line<stop;line+=step){
     const x=col+(r()-.5)*step*.81,z=line+(r()-.5)*step*.82
     const ground=level(x,z,m),f=foliage(x,z)
     if(ground<.135)continue
     if(f+.14*(r()-.5)<.335){
      if(abs(x)<112&&r()<.1)crown(x,ground,z,.81+r()*1.53,.68+.62*r(),.2)
      continue
     }
     const edge=clamp((ground-.11)*2.83,.21,1),vigor=clamp(f+.13,.28,1)
     const radius=step*(.556+r()*.324)*(.46+.54*edge)
     const h=.65+(.97+r()*2.32)*vigor*(.45+.55*edge)
     crown(x,ground,z,radius,h,f)
     if(abs(x)<143&&r()<.34){
      const a=2*PI*r(),u=x+radius*cos(a),v=z+radius*sin(a),base=level(u,v,m)
      if(base>.04)crown(u,base,v,radius*(.35+r()*.3),h*.77,f*.8)
     }
    }
    col+=step
   }
  }
  // Remove unreferenced grid samples below the waterline before uploading the banks.
  const next=new Uint32Array(pos.length/3)
  for(const i of faces)next[i]=1
  let count=0
  for(let i=0;i<next.length;i++)if(next[i]){
   for(let c=0;c<3;c++){
    pos[count*3+c]=pos[i*3+c]
    cols[count*3+c]=cols[i*3+c]
   }
   next[i]=count++
  }
  for(let i=0;i<faces.length;i++)faces[i]=next[faces[i]]
  pos.length=cols.length=count*3
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('color',new T.Uint8BufferAttribute(cols,3,true))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  const normals=geometry.getAttribute('normal').array
  geometry.setAttribute('normal',new T.Int8BufferAttribute(Int8Array.from(normals,n=>Math.round(n*127)),3,true))
  geometry.computeBoundingSphere()
  const mesh=new T.Mesh(geometry,solid)
  mesh.name=side?'东侧潮沟与海湾湿地':'西侧潮沟与河口湿地'
  mesh.receiveShadow=true
  group.add(mesh)
 }
 return group
}
