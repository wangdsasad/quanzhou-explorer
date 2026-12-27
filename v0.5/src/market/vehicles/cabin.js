import * as THREE from 'three'

// Metres, +Z forward. The interior is one opaque draw, with no texture assets.
export function createCabin() {
  const cabin = new THREE.Group()
  cabin.name = 'Cabin'
  const points = [], colors = [], color = new THREE.Color()
  const charcoal = 0x292e34, graphite = 0x42474b, shadow = 0x131a21
  const coffee = 0x755443, leather = 0xb68a68, light = 0xd0ac89
  const edge = 0x55433b, nickel = 0xa6a7a0, screen = 0x162a36
  function triangle(a, b, c, tint) {
    points.push(...a, ...b, ...c)
    color.setHex(tint)
    for (let i = 0; i < 3; i++) colors.push(color.r, color.g, color.b)
  }

  // Each horizontal octagon is [height, depth centre, width, depth, corner].
  // Different corner radii at the shoulder and waist give the seats their rake.
  function loft(x, rows, tint) {
    let last
    for (const [y,z,width,depth,r] of rows) {
      const a = width/2, b = depth/2
      const ring = [[-a+r,-b],[a-r,-b],[a,-b+r],[a,b-r],[a-r,b],
        [-a+r,b],[-a,b-r],[-a,-b+r]].map(([u,v]) => [x+u,y,z+v])
      if (!last) {
        for (let i=1;i<7;i++) triangle(ring[0],ring[i],ring[i+1],tint)
      } else {
        for (let i=0;i<8;i++) {
          const j=(i+1)%8
          triangle(last[i],ring[i],ring[j],tint)
          triangle(last[i],ring[j],last[j],tint)
        }
      }
      last=ring
    }
    for(let i=1;i<7;i++) triangle(last[0],last[i+1],last[i],tint)
  }
  function stamp(geometry,x,y,z,tint,pitch=0,yaw=0,roll=0) {
    geometry.rotateZ(roll).rotateX(pitch).rotateY(yaw).translate(x,y,z)
    const pos=geometry.attributes.position
    const index=geometry.index
    function vertex(i) {
      const p=index?index.getX(i):i
      return [pos.getX(p),pos.getY(p),pos.getZ(p)]
    }
    for(let i=0,n=index?.count??pos.count;i<n;i+=3) {
      triangle(vertex(i),vertex(i+1),vertex(i+2),tint)
    }
    geometry.dispose()
  }
  function box(x,y,z,w,h,d,tint,pitch=0,yaw=0,roll=0) {
    stamp(new THREE.BoxGeometry(w,h,d),x,y,z,tint,pitch,yaw,roll)
  }

  // Footwells, door cards, centre armrest and parcel shelf.
  box(0,.345,-.20,1.46,.08,2.14,shadow)
  for (const side of [-1,1]) {
    box(.742*side,.681,-.15,.047,.45,1.96,charcoal)
    box(.713*side,.824,-.15,.019,.043,1.92,coffee)
    box(.701*side,.842,-.15,.008,.008,1.9,nickel)
    for(const z of [.31,-.58]) box(.683*side,.674,z,.09,.045,.41,graphite)
  }
  loft(0,[[.38,.196,.249,.99,.055],[.611,.209,.216,.95,.04]],charcoal)
  loft(0,[[.606,-.057,.219,.37,.045],[.686,-.057,.213,.357,.038],
    [.695,-.057,.189,.32,.03]],coffee)
  box(0,.618,.388,.167,.012,.33,graphite)
  box(0,.627,.38,.092,.01,.21,shadow)
  box(0,.667,.38,.028,.08,.031,nickel)
  loft(0,[[.684,.38,.059,.062,.012],[.72,.38,.07,.083,.02],
    [.732,.38,.053,.063,.012]],charcoal)
  loft(0,[[.836,-1.194,1.423,.405,.11],[.931,-1.186,1.41,.39,.09]],graphite)
  for(const side of [-1,1]) box(.453*side,.933,-1.221,.186,.007,.088,charcoal)

  // The second row sits below the sloping rear screen.
  loft(0,[[.42,-.746,1.346,.42,.051],[.568,-.73,1.379,.445,.055],
    [.594,-.723,1.302,.398,.052]],coffee)
  loft(0,[[.53,-.868,1.37,.164,.04],[.967,-.983,1.31,.146,.048],
    [1.014,-.994,1.253,.124,.038]],coffee)
  box(0,.799,-.856,.315,.381,.041,leather,-.255)
  for (const side of [-1,1]) {
    const x=side*.393
    box(x,.8,-.853,.361,.386,.04,leather,-.255)
    for (const j of [-1,1]) box(x+j*.17,.8,-.83,.007,.372,.011,light,-.255)
  }

  function headrest(x,y,z,w,h,d) {
    for(const j of [-1,1]) box(x+j*w*.264,y-h/2-.021,z+.003,.013,.076,.013,nickel)
    loft(x,[[y-h/2,z+.009,w*.86,d*.8,.023],[y-h*.34,z+.003,w,d,.032],
      [y+h*.31,z-.002,w*.96,d*.95,.032],[y+h/2,z-.004,w*.77,d*.74,.024]],leather)
    // Rolled leather seams on both sides, visible through the side glass.
    for (const j of [-1,1]) box(x+j*w*.486,y,z,.005,h*.64,.009,light,-.04)
  }
  for(const side of [-1,1]) {
    const x=.36*side
    headrest(side*.393,1.107,-1.013,.237,.126,.101)
    loft(x,[[.422,.151,.501,.482,.05],[.542,.15,.533,.506,.061],
      [.585,.155,.479,.451,.056]],coffee)
    loft(x,[[.558,.181,.362,.399,.039],[.592,.19,.329,.374,.033]],leather)
    // Slim charcoal back shell, shoulder bolsters and a recessed centre insert.
    loft(x,[[.50,-.014,.482,.162,.047],[.904,-.098,.517,.161,.046],
      [1.011,-.124,.469,.142,.044],[1.052,-.138,.344,.116,.033]],edge)
    loft(x,[[.583,.027,.46,.13,.034],[.902,-.04,.48,.123,.043],
      [1.004,-.078,.439,.116,.046],[1.039,-.096,.325,.072,.026]],coffee)
    box(x,.808,.037,.326,.415,.042,leather,-.222)
    for(const j of [-1,1]) {
      box(x+j*.16,.811,.059,.008,.405,.008,light,-.222)
      box(x+j*.201,.844,-.001,.01,.341,.009,light,-.223)
    }
    for(const y of [.742,.785,.828]) box(x,y,.06-(y-.808)*.226,.282,.005,.006,coffee,-.222)
    headrest(x,1.17,-.14,.261,.175,.137)
  }

  // Dashboard brow, centre display and vents.
  loft(0,[[.654,.813,1.324,.303,.075],[.835,.772,1.481,.373,.083],
    [.888,.793,1.452,.368,.103],[.907,.799,1.407,.329,.091]],charcoal)
  box(0,.813,.589,1.262,.019,.022,nickel)
  box(0,.792,.594,1.257,.024,.021,coffee)
  for(const side of [-1,1]) {
    box(side*.562,.855,.593,.137,.037,.014,shadow)
    box(side*.562,.855,.584,.129,.006,.005,graphite)
    box(side*.333,.907,.906,.353,.006,.024,shadow)
  }
  loft(.36,[[.881,.707,.407,.214,.058],[.965,.705,.344,.154,.051],
    [.982,.707,.244,.121,.045]],graphite)
  box(.36,.918,.618,.277,.072,.019,shadow,.25)
  box(0,.875,.597,.255,.155,.031,shadow,.194)
  box(0,.878,.579,.231,.126,.009,screen,.194)
  box(0,.756,.606,.213,.04,.023,shadow)
  box(0,.76,.592,.192,.006,.006,graphite)

  // The steering wheel tilts toward the cowl. Place the spokes in its plane.
  const pitch=.365
  box(.36,.845,.568,.088,.083,.184,shadow,pitch)
  stamp(new THREE.TorusGeometry(.164,.017,6,28),.36,.89,.48,charcoal,pitch)
  for(const side of [-1,1]) {
    box(.36+side*.102,.886,.479,.121,.044,.025,graphite,pitch,0,side*.113)
    box(.36+side*.106,.87,.455,.095,.009,.008,nickel,pitch,0,side*.113)
  }
  box(.36,.799,.445,.044,.137,.021,graphite,pitch)
  box(.36,.794,.429,.014,.103,.008,nickel,pitch)
  stamp(new THREE.CylinderGeometry(.068,.072,.057,10),.36,.889,.475,charcoal,Math.PI/2+pitch)
  // Centre mirror. Keep clear of the windscreen at the roof joint.
  box(0,1.35,.326,.034,.089,.027,charcoal,-.285)
  loft(0,[[1.272,.344,.207,.038,.009],[1.28,.344,.238,.042,.01],
    [1.328,.344,.238,.042,.01],[1.335,.344,.207,.038,.009]],charcoal)
  box(0,1.304,.322,.209,.042,.004,0x76868c)

  const geometry=new THREE.BufferGeometry()
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3))
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
  geometry.computeVertexNormals()
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8})
  material.name='Cabin · Saddle & graphite'
  const interior=new THREE.Mesh(geometry,material)
  interior.name='Seats, console and trim'
  interior.receiveShadow=true
  cabin.add(interior)
  return cabin
}
