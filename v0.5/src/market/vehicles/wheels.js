import * as THREE from 'three'

// Metres. The axle is X, Y is up, and the bonnet points towards +Z.
// Keep the brake carrier stationary when spinning the three rolling surfaces.
const tau = Math.PI * 2
const rubber = new THREE.MeshStandardMaterial({name:'Tyre rubber', vertexColors:true, roughness:.81, metalness:.03})
const alloy = new THREE.MeshStandardMaterial({name:'Machined two-tone alloy', vertexColors:true, roughness:.32, metalness:.48})
const steel = new THREE.MeshStandardMaterial({name:'Brake steel', vertexColors:true, roughness:.59, metalness:.32})

function surface() {
  const points=[], normals=[], colors=[], triangles=[], tint=new THREE.Color()
  function vertex(x,y,z,nx,ny,nz,hex){
    points.push(x,y,z)
    const n=Math.hypot(nx,ny,nz)
    normals.push(nx/n,ny/n,nz/n)
    tint.setHex(hex)
    colors.push(tint.r,tint.g,tint.b)
    return points.length/3-1
  }
  function quad(a,b,c,d) { triangles.push(a,b,c,a,c,d) }
  function mesh(name,mat){
    const geo=new THREE.BufferGeometry()
    geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3))
    geo.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3))
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
    geo.setIndex(triangles)
    const result=new THREE.Mesh(geo,mat)
    result.name=name
    result.castShadow=result.receiveShadow=true
    return result
  }
  return {vertex,quad,triangles,mesh}
}

// Ring rows are [axial position, radius, colour of the following band].
// Use radial normals around the circumference, keeping the turned edges crisp.
function turn(out,rows,n,cy=0,cz=0,phase=0,facets=false){
  for(let i=0;i+1<rows.length;i++){
    const [u,r,col]=rows[i], [v,s]=rows[i+1]
    const nx=s-r, nr=u-v
    function end(j,normalAngle){
      const a=phase+tau*j/n, c=Math.cos(a), d=Math.sin(a)
      const ny=nr*Math.cos(normalAngle), nz=nr*Math.sin(normalAngle)
      const p=out.vertex(u,cy+r*c,cz+r*d,nx,ny,nz,col)
      out.vertex(v,cy+s*c,cz+s*d,nx,ny,nz,col)
      return p
    }
    const first=facets?0:end(0,phase)
    for(let j=0;j<n;j++){
      const mid=phase+tau*(j+.5)/n
      const p=facets?end(j,mid):first+j*2
      const q=facets?end(j+1,mid):j===n-1?first:end(j+1,phase+tau*(j+1)/n)
      if(r===0)out.triangles.push(p,p+1,q+1)
      else if(s===0)out.triangles.push(p,p+1,q)
      else out.quad(p,p+1,q+1,q)
    }
  }
}

function tyreSurface(){
  const tyre=surface()
  const wall=0x292e34, shoulder=0x21262c, tread=0x191e24, slot=0x0d1116
  turn(tyre,[
    [.089,.212,0x161a20],[.098,.224,wall],[.104,.25,0x353940],
    [.1045,.253,wall],[.103,.276,0x383c41],[.1025,.279,wall],
    [.097,.296,shoulder],[.086,.31,shoulder],[.067,.317,tread],
    [.039,.318,slot],[.035,.310,slot],[.031,.318,tread],
    [-.031,.318,slot],[-.035,.310,slot],[-.039,.318,tread],
    [-.067,.317,shoulder],[-.09,.308,wall],[-.1045,.275,wall],
    [-.098,.224,slot],[-.089,.212]
  ],36)
  return tyre.mesh('tyre',rubber)
}

function rimSurface(){
  const rim=surface()
  const face=0xe0e4e5, pale=0xb6c0c7, grey=0x737d87, dark=0x39434e, recess=0x222a32
  turn(rim,[
    [-.089,.216,grey],[-.089,.193,recess],[.071,.193,dark],
    [.093,.196,grey],[.102,.203,face],[.102,.212,pale],[.093,.217]
  ],40)
  // The two branches share a root under the centre cap. Each section is
  // [depth of polished face, radial station, half separation, half width].
  function spoke(angle,branch){
    const c=Math.cos(angle),d=Math.sin(angle)
    const stations=[[.093,.052,.011,.013],[.099,.093,.019,.013],
      [.106,.164,.045,.0125],[.098,.193,.059,.016]]
    const sections=stations.map(([x,r,l,w])=>{
      const z=branch*l
      return [[x,r,z-w*.63],[x,r,z+w*.63],[x-.007,r,z+w],
        [.072,r,z+w],[.072,r,z-w],[x-.007,r,z-w*.98]]
    })
    const palette=[face,grey,dark,recess,dark,pale]
    for(let j=0;j<6;j++){
      const k=(j+1)%6
      let previous
      for(let i=0;i<sections.length;i++){
        const row=sections[i], a=row[j], b=row[k]
        const lo=sections[Math.max(0,i-1)][j], hi=sections[Math.min(sections.length-1,i+1)][j]
        const dx=hi[0]-lo[0], dy=hi[1]-lo[1], dz=hi[2]-lo[2]
        const ex=b[0]-a[0], ez=b[2]-a[2]
        const nx=dy*ez, ny=dz*ex-dx*ez, nz=-dy*ex
        const pt=([x,y,z])=>rim.vertex(x,y*c-z*d,y*d+z*c,nx,ny*c-nz*d,ny*d+nz*c,palette[j])
        const p=pt(a)
        pt(b)
        if(i)rim.quad(previous,p,p+1,previous+1)
        previous=p
      }
    }
  }
  turn(rim,[
    [.1075,0,dark],[.1075,.021,pale],[.109,.024,face],[.109,.027,grey],
    [.104,.031,grey],[.104,.058,pale],[.101,.064,dark],[.072,.067]
  ],20)
  for(let i=0;i<5;i++){
    const a=tau*i/5, y=.044*Math.cos(a), z=.044*Math.sin(a)
    spoke(a,1)
    spoke(a,-1)
    turn(rim,[[.109,0,pale],[.109,.0065,grey],[.105,.008,recess],[.105,.0115]],6,y,z,a,true)
  }
  return rim.mesh('rim',alloy)
}

function discSurface(){
  const rotor=surface()
  turn(rotor,[
    [.071,0,0x51565d],[.071,.068,0x353d42],[.044,.076,0x888e90],
    [.044,.147,0x484f55],[.028,.147,0x505960],[.028,0]
  ],28)
  return rotor.mesh('rotor',steel)
}

function carrierSurface(side){
  const part=surface()
  const row=[[.052,.109],[.063,.119],[.063,.148],[.053,.158],[.015,.158],[.015,.109]]
  const shades=[0x454952,0x383e47,0x5f656b,0x30373c,0x242930,0x242930]
  const start=-side*Math.PI/2-.41, step=.82/4
  for(let j=0;j<row.length;j++){
    const a=row[j],b=row[(j+1)%row.length]
    let last
    for(let i=0;i<=4;i++){
      const t=start+i*step, c=Math.cos(t), s=Math.sin(t)
      const pt=([x,r])=>part.vertex(x,r*c,r*s,b[1]-a[1],(a[0]-b[0])*c,(a[0]-b[0])*s,shades[j])
      const p=pt(a)
      pt(b)
      if(i)part.quad(last,last+1,p+1,p)
      last=p
    }
  }
  for(const sign of [-1,1]){
    const angle=start+(sign===1?4:0)*step, c=Math.cos(angle),s=Math.sin(angle)
    const indices=row.map(([x,r])=>part.vertex(x,r*c,r*s,0,-s*sign,c*sign,0x373b40))
    if(sign<0)indices.reverse()
    for(let j=2;j<row.length;j++)part.triangles.push(indices[0],indices[j-1],indices[j])
  }
  return part.mesh('caliper',steel)
}

// Share immutable buffers between all four corners.
let rolling, carriers
export function createWheel(side){
  rolling??=[tyreSurface(),rimSurface(),discSurface()]
  carriers??=[carrierSurface(1),carrierSurface(-1)]
  const wheel=new THREE.Group(),spin=new THREE.Group()
  wheel.name=side<0?'wheel-negative-x':'wheel-positive-x'
  spin.name='spin'
  const carrier=carriers[side<0?1:0].clone()
  for(const source of rolling)spin.add(source.clone())
  if(side<0){
    for(const child of spin.children)child.rotation.y=Math.PI
    carrier.rotation.y=Math.PI
  }
  wheel.add(spin,carrier)
  return wheel
}
