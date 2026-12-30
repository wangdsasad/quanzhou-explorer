import * as T from 'three'

// Static, stylised granite relief over the authored silhouette. No route,
// collision box or historically unverified stairs are added to the monument.
export function carvedStone(root:T.Object3D){
 if(root.name.endsWith('远'))return
 const vertices:number[]=[],rgb:number[]=[],indices:number[]=[]
 const col=new T.Color()
 function add(geo:T.BufferGeometry,stone:number,transform?:T.Matrix4){
  if(transform)geo.applyMatrix4(transform)
  const p=geo.getAttribute('position'),offset=vertices.length/3
  col.setHex(stone)
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   const grain=.94+.044*Math.sin(40*x+22*y)*Math.sin(61*z+8*x)+.044*Math.sin(7*z+4*x+y)
   vertices.push(x,y,z)
   rgb.push(col.r*grain,col.g*grain,col.b*grain)
  }
  const idx=geo.index
  for(let i=0;i<(idx?.count??p.count);i++)indices.push(offset+(idx?idx.getX(i):i))
  geo.dispose()
 }
 const granite=0xaaa18b,shade=0x797369,light=0xbcb29a
 function mass(x:number,y:number,z:number,w:number,h:number,d:number,color=granite,rz=0){
  const m=new T.Matrix4().makeRotationZ(rz).scale(new T.Vector3(w,h,d))
  m.setPosition(x,y,z)
  add(new T.SphereGeometry(1,20,14),color,m)
 }
 function fold(points:number[][],radius:number,color:number){
  const line=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z)))
  add(new T.TubeGeometry(line,14,radius,7,false),color)
 }
 // A plinth recessed inside the existing footprint, knees and robe.
 mass(0,.41,0,4.4,.83,3.54,0x746f61)
 mass(-.15,.82,.28,4.08,.93,3.2,0x918974)
 mass(-2.03,1.55,1.46,1.7,1.05,1.47,0x918977,.28)
 mass(2.35,1.92,1,1.33,1.57,1.44,0x9d947d,-.24)
 mass(-.22,3.09,.23,2.34,1.81,1.84,0x958e7b)
 for(const s of [-1,1]){
  mass(1.75*s,3.07,1.37,.85,1.38,.77,0xa09781,.5*s)
  mass(1.95*s,2.48,2.11,.88,.48,.62,granite,-.11*s)
  for(let k=0;k<4;k++)mass(s*(1.55+.19*k),2.29+.1*s,2.65,.126,.39,.13,0xa69f8b,.2*s)
  for(let i=0;i<3;i++)fold([[s*(1+i*.13),4.22,1.66],[s*(1.37+i*.12),3.52,2.07],
   [s*(1.19+i*.11),2.52,2.41],[s*(1.82+i*.14),1.84,2.94]],.075,shade)
 }
 for(let k=0;k<4;k++)fold([[-2.7+k*.2,1.94-k*.16,2.56],[-1,1.57-k*.16,3.18],
  [.7,1.68-k*.16,3.24],[2.26-k*.09,2.1-k*.16,2.56]],.10,0xa29a87)
 // The source low-detail head sits inside the chest from the front.
 // Carve the brow, eyes and moustache forward of that plane.
 mass(-.08,4.54,1.58,1.13,1.08,1.08,granite)
 mass(-.1,5.09,1.4,.95,.65,.87,light)
 mass(-.12,5.63,1.29,.46,.25,.42,0x978d74)
 for(const s of [-1,1]){
  mass(s*.99-.08,4.43,1.93,.24,.46,.24,0xb0a690)
  mass(s*.52-.1,4.32,2.36,.45,.39,.26,granite)
  mass(s*.42-.09,4.71,2.53,.43,.16,.19,light,.13*s)
  mass(s*.4-.09,4.55,2.592,.225,.044,.064,0x584f41,.07*s)
  fold([[-.1,4.15,2.72],[s*.34-.1,4.12,2.76],[s*.62-.1,4.02,2.56],[s*.75-.1,3.81,2.42]],.115,light)
 }
 mass(-.09,4.43,2.63,.17,.37,.18,granite)
 mass(-.09,4.28,2.73,.25,.16,.19,light)
 mass(-.08,3.55,2.36,.75,.75,.44,0x8f8674)
 fold([[-.43,4.03,2.79],[-.09,3.96,2.82],[.24,4.04,2.79]],.034,0x675e50)
 for(let i=-4;i<=4;i++)fold([[-.09+i*.149,3.86,2.79-.017*i*i],[-.08+i*.138,3.43,2.86-.012*i*i],
  [i*.122,2.92+.012*i*i,2.97-.015*i*i],[i*.081+.17,2.48+.027*i*i,3.02-.014*i*i]],.086,i%2?0xa9a18e:0xb7ae96)
 // The original paving occupies the same plane as the decorative strips.
 // Use a single joint pattern to avoid flicker, retaining the walk surface.
 for(const item of root.children)if(item.userData.walkSurface&&item.position.x===0&&item.position.z>12)
  item.visible=false
 const slabs=[0x9d9686,0x928c7f,0xaba38f,0x948e84,0x9c9583]
 for(let j=0;j<25;j++){
  const z=3.4+j*.8
  for(let k=0;k<8;k++){
   const x=(k-3.5)*1.25
   add(new T.BoxGeometry(1.229,.015,.777),slabs[(j*13+k*7+(k%2)*j)%5],new T.Matrix4().makeTranslation(x,.042,z))
  }
 }
 for(const s of [-1,1]){
  for(let k=0;k<12;k++){
   const a=k*.56
   mass(s*(6.2+k*.28),.39+.33*Math.sin(a),1+.32*k,1.48,.74+.42*Math.sin(a),1.17,0x817964,a*.28)
   for(let j=0;j<3;j++){
    const b=k*2+j,c=Math.cos(b)
    add(new T.DodecahedronGeometry(.61+.16*c,0),[0x576c36,0x637743,0x405536][j],
     new T.Matrix4().makeTranslation(s*(6.12+.31*k+.55*c),.79+.38*Math.sin(a)+.26*c,1.51+.36*k+.56*j))
   }
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 geo.setIndex(indices);geo.computeVertexNormals()
 const relief=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true}))
 relief.castShadow=relief.receiveShadow=true
 relief.name='老君岩 · 石雕示意'
 const original=root.children.find(child=>child.userData.heritagePart==='laojun')
 ;(original??root).add(relief)
}
