import * as T from 'three'

// Figure in scooter space. Each section is perpendicular to the local limb
// direction, so a bent joint only needs one shared, angled ring.
const looks = [
  // helmet, coat, sleeves, trousers, shoes, skin, hair
  [0xffcf14,0xffc704,0xffc704,0x252832,0x20252b,0xd99a69,0x352723],
  [0xffd119,0xffc202,0x303640,0x242934,0x272a30,0xd39568,0x231d20],
  [0xffdf98,0xf2e3c9,0xf9f0d9,0x69868b,0xf9eed9,0xf2bb91,0x5a372d],
  [0xf9efd5,0x294469,0x2c4a72,0xa38b6b,0x7b432e,0xe5ab83,0x302323],
  [0x272f3a,0x547391,0x374e69,0x253041,0x242933,0xce8e60,0x1e2026],
  [0xed7e29,0x285949,0x234e40,0x49443c,0x603f2c,0xd19669,0x3b3430]
]

export function rider(index) {
  return createRider(index, false)
}

export function trafficRider(index) {
  return createRider(index, true)
}

function createRider(index, traffic) {
  const [helmet,coat,sleeve,pants,shoe,skin,hair] = looks[index] ?? looks[0]
  const delivery = index === 0 || index === 1
  const slim = index === 2 || index === 3
  const dark = 0x222630, silver = 0xf4f5e8
  const positions = [], colors = [], color = new T.Color()
  const pi = Math.PI
  function tri(a,b,c,tint) {
    positions.push(...a,...b,...c)
    color.setHex(tint)
    for (let i=0;i<3;i++) colors.push(color.r,color.g,color.b)
  }
  function ring(n,x,y,z,rx,rz,rot=0,phase=0) {
    return Array.from({length:n},(_,i)=>{
      const a = i*2*pi/n+phase
      const d = Math.cos(a)*rz
      return [x+Math.sin(a)*rx,y-Math.sin(rot)*d,z+Math.cos(rot)*d]
    })
  }
  function band(lo,hi,tint) {
    lo.forEach((a,i)=>{
      const j=(i+1)%lo.length
      const c=Array.isArray(tint)?tint[i]:tint
      tri(a,lo[j],hi[j],c)
      tri(a,hi[j],hi[i],c)
    })
  }
  function cap(r,c,reverse=false) {
    for(let i=2;i<r.length;i++) {
      if(reverse) tri(r[0],r[i],r[i-1],c)
      else tri(r[0],r[i-1],r[i],c)
    }
  }

  const scale=slim ? .92 : 1
  function finish() {
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geometry.computeVertexNormals()
    const mesh=new T.Mesh(geometry,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
    mesh.name=(traffic?'TrafficRider-':'Rider-')+index
    return mesh
  }

  if(traffic) {
    // Four-sided limb sections keep the same joint centres. Omit the sole
    // undersides against the footboard, and taper each mitten to one point.
    const rect=(x,y,z,w,d,pitch=0)=>ring(4,x,y,z,w*Math.SQRT2,d*Math.SQRT2,pitch,pi/4)
    const lap=rect(0,.758,-.196,.144*scale,.106)
    const waist=rect(0,.94,-.163,.161*scale,.126)
    const chest=rect(0,1.254,-.109,.183*scale,.129)
    const collar=rect(0,1.344,-.09,.119*scale,.09)
    cap(lap,pants,true)
    band(lap,waist,coat)
    if(delivery) {
      const stripe=rect(0,.982,-.156,.165,.127)
      band(waist,stripe,silver)
      band(stripe,chest,coat)
    } else band(waist,chest,coat)
    band(chest,collar,delivery?[dark,coat,dark,coat]:coat)
    cap(collar,coat)
    for(const s of [-1,1]) {
      const x=s*.108
      const heel=rect(x,.257,.1475,.048,.1315)
      const toe=rect(x,.341,.099,.044,.072)
      band(heel,toe,shoe)
      cap(toe,shoe)
      const ankle=rect(x,.318,.086,.046,.047,.24)
      const knee=rect(s*.145,.726,.184,.061,.085,-.595)
      const hip=rect(s*.093,.844,-.19,.077,.078,-1.49)
      band(ankle,knee,pants)
      band(knee,hip,pants)
      cap(hip,pants)
      const arm=rect(s*.18*scale,1.294,-.111,.064,.070,2.33)
      const elbow=rect(s*.243,1.072,.099,.052,.058,1.99)
      const cuff=rect(s*.282,1.052,.326,.041,.044,1.62)
      cap(arm,delivery?dark:coat,true)
      band(arm,elbow,coat)
      band(elbow,cuff,sleeve)
      const hand=[s*.285,1.044,.395]
      cuff.forEach((p,i)=>tri(p,cuff[(i+1)%4],hand,delivery||index===4?dark:skin))
    }
    const neck=rect(0,1.319,-.086,.049,.046)
    const jaw=rect(0,1.405,-.047,.075,.081)
    const brow=rect(0,1.564,-.063,.08,.103)
    band(neck,jaw,skin)
    band(jaw,brow,[skin,hair,skin,skin])
    for(const s of [-1,1]){
      const x=s*.033
      tri([x-.008,1.502,.04],[x+.008,1.502,.04],[x,1.479,.04],dark)
    }
    tri([-.015,1.437,.038],[.015,1.437,.038],[.001,1.433,.038],0x93583d)
    if(slim) {
      band(rect(0,index===2?1.355:1.295,-.187,.087,.037),
        rect(0,1.493,-.15,.094,.041),hair)
    }
    const brim=ring(6,0,1.510,-.071,.161,.177,-.336)
    const crown=ring(6,0,1.639,-.073,.146,.157,-.081)
    cap(brim,dark,true)
    band(brim,crown,helmet)
    const apex=[0,1.704,-.075]
    crown.forEach((p,i)=>tri(p,crown[(i+1)%6],apex,helmet))
    const visor=[[-.107,1.565,.109],[0,1.57,.147],[.107,1.565,.109]]
    for(let i=0;i<2;i++) {
      tri(brim[(5+i)%6],visor[i],visor[i+1],helmet)
      tri(brim[(5+i)%6],visor[i+1],brim[i],helmet)
    }
    return finish()
  }

  const body=(y,z,w,d)=>ring(6,0,y,z,w*scale,d,0,pi/6)
  const base=body(.758,-.196,.159,.128)
  const waist=body(.848,-.181,.189,.153)
  const hem=body(.940,-.163,.178,.152)
  const chest=body(1.261,-.108,.224,.154)
  const collar=body(1.344,-.090,.148,.106)
  cap(base,pants,true)
  band(base,waist,pants)
  band(waist,hem,coat)
  if(delivery) {
    const stripe=body(.982,-.156,.181,.152)
    band(hem,stripe,silver)
    band(stripe,chest,coat)
  } else band(hem,chest,coat)
  band(chest,collar,delivery?[dark,dark,coat,dark,dark,coat]:coat)
  cap(collar,coat)

  for (const s of [-1,1]) {
    // Flat rubber sole, tapered heel and raised instep.
    const x=s*.108
    const sole=(y,w,toe,heel)=>[[x-w,y,toe],[x+w,y,toe],[x+w,y,heel],[x-w,y,heel]]
    const bottom=sole(.257,.048,.279,.016)
    const welt=sole(.281,.049,.279,.016)
    const top=sole(.347,.044,.164,.031)
    top[0][1]=top[1][1]=.333
    const rubber=delivery?0x667079:0xd9d2b9
    cap(bottom,rubber,true)
    band(bottom,welt,rubber)
    band(welt,top,shoe)
    cap(top,shoe)

    const ankle=ring(5,x,.315,.086,.058,.061,.24)
    const knee=ring(5,s*.145,.726,.184,.076,.101,-.595)
    const hip=ring(5,s*.093,.844,-.190,.097,.091,-1.49)
    band(ankle,knee,pants)
    band(knee,hip,pants)
    cap(hip,pants)

    const shoulder=ring(5,s*.179*scale,1.294,-.111,.077,.083,2.33)
    const elbow=ring(5,s*.243,1.072,.099,.063,.071,1.99)
    const cuff=ring(5,s*.281,1.054,.315,.047,.048,1.62)
    const fist=ring(5,s*.285,1.044,.395,.041,.037,1.57)
    cap(shoulder,delivery?dark:coat,true)
    if(delivery) {
      const patch=ring(5,s*.204,1.222,-.044,.077,.078,2.33)
      band(shoulder,patch,dark)
      band(patch,elbow,coat)
    } else band(shoulder,elbow,coat)
    band(elbow,cuff,sleeve)
    const hand=delivery||index===4?dark:skin
    band(cuff,fist,hand)
    cap(fist,hand)
  }

  // Forward-facing chin, exposed nape and a short open-face helmet.
  band(ring(5,0,1.317,-.09,.068,.062),ring(5,0,1.45,-.077,.058,.060),skin)
  const jaw=ring(6,0,1.405,-.043,.092,.089,0,pi/6)
  const brow=ring(6,0,1.564,-.059,.117,.140,0,pi/6)
  cap(jaw,skin,true)
  band(jaw,brow,[skin,hair,hair,hair,skin,skin])
  // A few embedded triangles keep faces readable at a pedestrian's distance.
  const front=(x,y)=>[x,y,.036+.19*(y-1.405)]
  for(const s of [-1,1]){
    const eye=(w,y)=>front(.033*s+w,y)
    const a=eye(-.006,1.498), b=eye(.006,1.498), c=eye(.006,1.482), d=eye(-.006,1.482)
    tri(a,b,c,dark);tri(a,c,d,dark)
    tri(eye(-.014,1.508),eye(.014,1.508),eye(.01*s,1.513),hair)
    tri(front(0,1.494),[0,1.461,.066],front(s*.011,1.458),skin)
  }
  tri(front(-.015,1.437),front(.015,1.437),front(.001,1.433),0x93583d)
  if(slim) {
    const nape=ring(5,0,1.492,-.147,.107,.046)
    const tips=ring(5,0,index===2?1.355:1.295,-.187,.108,.051,.18)
    band(tips,nape,hair)
    cap(tips,hair,true)
  }
  const brim=ring(8,0,1.505,-.071,.144,.168,-.336)
  const trim=ring(8,0,1.522,-.071,.147,.173,-.336)
  const crown=ring(8,0,1.632,-.073,.141,.155,-.081)
  cap(brim,dark,true)
  band(brim,trim,dark)
  band(trim,crown,helmet)
  const dome=ring(8,0,1.687,-.074,.082,.095)
  band(crown,dome,helmet)
  const apex=[0,1.704,-.075]
  dome.forEach((p,i)=>tri(p,dome[(i+1)%8],apex,helmet))
  const end=[[-.107,1.565,.109],[0,1.57,.147],[.107,1.565,.109]]
  for(let i=0;i<2;i++) {
    tri(trim[(7+i)%8],end[i],end[i+1],helmet)
    tri(trim[(7+i)%8],end[i+1],trim[i],helmet)
    const lip=j=>[end[j][0],end[j][1]-.008,end[j][2]]
    tri(end[i],lip(i),lip(i+1),dark)
    tri(end[i],lip(i+1),end[i+1],dark)
  }
  return finish()
}
