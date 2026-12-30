import {siteFrame} from '../../src/siteFrame'
import * as THREE from 'three'

export type Lod = 0 | 1 | 2

const mats = new Map<number, THREE.MeshLambertMaterial>()
function material(color: number) {
  if (!mats.has(color)) mats.set(color, new THREE.MeshLambertMaterial({ color }))
  return mats.get(color)!
}

function mesh(group: THREE.Group, geometry: THREE.BufferGeometry, color: number, x: number, y: number, z: number, rz = 0) {
  const item = new THREE.Mesh(geometry, material(color))
  item.position.set(x, y, z)
  item.rotation.z = rz
  item.castShadow = true
  item.receiveShadow = true
  group.add(item)
  return item
}

function box(group: THREE.Group, x: number, y: number, z: number, w: number, h: number, d: number, color: number, rz = 0) {
  return mesh(group, new THREE.BoxGeometry(w, h, d), color, x, y, z, rz)
}

function paving(group: THREE.Group, x: number, z: number, w: number, d: number, color = 0x9a9486) {
  const item = box(group, x, 0.02, z, w, 0.04, d, color)
  item.userData.walkSurface = true
  return item
}

function cylinder(group: THREE.Group, x: number, y: number, z: number, rt: number, rb: number, h: number, color: number, sides = 10) {
  return mesh(group, new THREE.CylinderGeometry(rt, rb, h, sides), color, x, y, z)
}

function sphere(group: THREE.Group, x: number, y: number, z: number, w: number, h: number, d: number, color: number, detail = 1) {
  const item = mesh(group, new THREE.IcosahedronGeometry(1, detail), color, x, y, z)
  item.scale.set(w, h, d)
  return item
}

function gable(group: THREE.Group, x: number, y: number, z: number, w: number, rise: number, depth: number, color: number) {
  const shape = new THREE.Shape()
  shape.moveTo(-w / 2, 0)
  shape.lineTo(w / 2, 0)
  shape.lineTo(0, rise)
  shape.closePath()
  const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false })
  geometry.translate(0, 0, -depth / 2)
  return mesh(group, geometry, color, x, y, z)
}

function window(group: THREE.Group, x: number, y: number, z: number, w: number, h: number, color = 0x6d8890) {
  box(group, x, y, z, w, h, 0.18, color)
  box(group, x, y, z + 0.11, 0.09, h + 0.1, 0.08, 0xd8d0bc)
  box(group, x, y, z + 0.11, w + 0.1, 0.08, 0.08, 0xd8d0bc)
}

function tree(group: THREE.Group, x: number, z: number, h: number, variety = 0) {
  const rawVariety = Math.abs(variety)
  const index = Number.isFinite(rawVariety) ? Math.floor(rawVariety) : 0
  const trunk = index % 2 ? 0x715842 : 0x66513e
  const leaves = [0x557b43, 0x6b8d4b, 0x4f7650, 0x879750][index % 4]
  cylinder(group, x, h * 0.32, z, 0.13, 0.2, h * 0.64, trunk, 6)
  sphere(group, x, h * 0.78, z, h * 0.25, h * 0.3, h * 0.22, leaves, 1)
  sphere(group, x - h * 0.12, h * 0.68, z + 0.08, h * 0.18, h * 0.22, h * 0.18, leaves, 0)
  sphere(group, x + h * 0.12, h * 0.7, z - 0.07, h * 0.19, h * 0.23, h * 0.18, leaves, 0)
}

function glassTower(group: THREE.Group, x: number, z: number, w: number, d: number, h: number, lod: Lod, color = 0xe2d8c5) {
  box(group, x, h / 2, z, w, h, d, color)
  const floors = lod === 0 ? Math.floor(h / 3.2) : lod === 1 ? Math.floor(h / 6) : 0
  for (let f = 0; f < floors; f++) {
    const y = 2 + f * (h - 3) / floors
    box(group, x, y, z + d / 2 + 0.09, w - 1.2, 1.05, 0.16, 0x879ca0)
    box(group, x, y, z - d / 2 - 0.09, w - 1.2, 1.05, 0.16, 0x879ca0)
    box(group, x + w / 2 + 0.09, y, z, 0.16, 1.05, d - 1.1, 0x9eb0ae)
  }
  if (lod === 0) {
    box(group, x, h - 1.2, z, w + 1, 1.8, d + 1, 0xc1b5a1)
    for (const sx of [-1, 1]) box(group, x + sx * w * 0.2, h + 0.35, z, 0.7, 0.7, d * 0.35, 0x796e62)
  }
}

function addLaojun(group: THREE.Group, lod: Lod) {
  // A sculptural mass with a seated outline, robe folds, head and beard rather than a box stand-in.
  sphere(group, 0, 1.6, 0, 4.15, 1.6, 3.3, 0x827f72, 2)
  sphere(group, 0, 3.55, 0.65, 2.05, 1.95, 1.55, 0x9a9381, 2)
  sphere(group, 0, 5.2, 0.72, 0.82, 0.52, 0.78, 0xa69d89, 2)
  sphere(group, 0, 4.82, 1.31, 0.46, 0.44, 0.32, 0x948b78, 1)
  sphere(group, -0.62, 5.2, 1.32, 0.14, 0.12, 0.1, 0x342e28, 0)
  sphere(group, 0.62, 5.2, 1.32, 0.14, 0.12, 0.1, 0x342e28, 0)
  sphere(group, 0, 4.35, 1.3, 0.6, 0.68, 0.35, 0x827b6d, 1)
  for (const s of [-1, 1]) {
    sphere(group, s * 0.82, 3.5, 1.05, 0.68, 1.35, 0.78, 0x898374, 1)
    sphere(group, s * 1.12, 3.7, 1.1, 0.33, 0.95, 0.42, 0xa9a08c, 1)
  }
  if (lod < 2) {
    for (let i = 0; i < 4; i++) {
      const f = i / 4
      box(group, 0, 2.45 + i * 0.4, 1.48 - f * 0.17, 2.7 - i * 0.25, 0.08, 0.14, 0x6f6a5f)
    }
    for (const x of [-1.8, 1.8]) {
      box(group, x, 2.05, 1.74, 0.23, 1.2, 0.2, 0x6c675d, x * 0.12)
      sphere(group, x * 0.75, 4.35, 1.12, 0.35, 0.7, 0.31, 0x9b927e, 1)
    }
  }
}

function addStation(group: THREE.Group, lod: Lod) {
  const first = group.children.length
  box(group, 0, 12, -2, 154, 24, 34, 0xc9c8bf)
  box(group, 0, 17, 16, 126, 14, 0.5, 0x6c8387)
  box(group, 0, 25, -2, 164, 2.2, 39, 0x778189)
  box(group, 0, 26.3, -2, 148, 0.5, 28, 0xb9b9b1)
  for (const x of [-70, -52, -34, -16, 2, 20, 38, 56, 70]) {
    box(group, x, 12, 16.3, 0.3, 18, 0.4, 0xe5dfd0)
    box(group, x, 3, -21, 0.35, 6, 1.2, 0x8c908d)
  }
  if (lod === 0) {
    box(group, 0, 6.5, 15.8, 142, 1.2, 0.8, 0xd8d4c9)
    box(group, -40, 2.5, 20.5, 18, 0.35, 7, 0x807e75)
    box(group, 42, 2.5, 20.5, 18, 0.35, 7, 0x807e75)
    // Broad translucent-feeling bays and repeated roof ribs give the station a measured long-span rhythm.
    for (let x = -67; x <= 67; x += 11) box(group, x, 25.1, -2, 0.22, 1.6, 31, 0x9ca4a2)
  }
  for (const child of group.children.slice(first)) child.userData.heritagePart = 'quanzhou-station'
  if (lod === 0) for (const x of [-70, -35, 35, 70]) tree(group, x, 30, 5.8, Math.abs(x / 35))
}

function addPavilion(group: THREE.Group, lod: Lod) {
  box(group, 0, 0.25, 0, 4.5, 0.5, 18, 0x9c9686)
  for (const x of [-4.2, 4.2]) for (const z of [-2.7, 2.7]) {
    cylinder(group, x, 2.1, z, 0.18, 0.22, 4.2, 0x7d6650, 8)
    if (lod === 0) box(group, x, 0.55, z, 0.7, 0.35, 0.7, 0x777a71)
  }
  box(group, 0, 4.15, 0, 10.4, 0.7, 8.0, 0xb8aa8e)
  const roof = new THREE.ConeGeometry(6.8, 3.1, 4)
  const cap = mesh(group, roof, 0x424c4b, 0, 6.05, 0)
  cap.rotation.y = Math.PI / 4
  cylinder(group, 0, 7.78, 0, 0.12, 0.12, 0.5, 0xa7804e, 8)
  for (const z of [-1.2, 1.2]) box(group, 0, 4.4, z, 7.2, 0.22, 0.32, 0x745a44)
  if (lod === 0) {
    box(group, 0, 1.1, 3.3, 6.5, 0.25, 0.65, 0x856b51)
    for (const x of [-2.7, 2.7]) box(group, x, 1.8, 1.3, 0.22, 2.2, 0.15, 0xbba987)
  }
}

function addDonghu(group: THREE.Group, lod: Lod) {
  // The origin is a mapped shoreline footway. The nearby OSM pavilion is 10.5 m east and 10 m north.
  box(group, -25, -0.03, 29, 42, 0.12, 40, 0x71958f)
  const pavilionSite = new THREE.Group()
  pavilionSite.position.set(10.5, 0, -10.1)
  group.add(pavilionSite)
  pavilionSite.userData.heritagePart = 'donghu-pavilion'
  addPavilion(pavilionSite, lod)
  const connector = paving(group, 5.2, -5.0, 3.2, 17.0, 0xb0a891)
  connector.rotation.y = Math.PI * 0.75
  paving(group, 0, 0, 4.2, 5.5, 0xb0a891)
  for (const [x, z, h, variety] of [[-34, 20, 7.0, 0], [-29, 42, 6.2, 1], [-12, 48, 6.7, 2], [20, -26, 7.0, 3], [35, -12, 6.3, 0], [12, 7, 7.1, 1]]) {
    tree(group, x, z, h, variety)
  }
  if (lod === 0) {
    for (const [x, z, w, d] of [[-15, 13, 0.18, 12], [-22, 23, 0.18, 10], [16, -23, 0.18, 9], [23, -18, 0.18, 12]]) {
      paving(group, x, z, w, d, 0x897f6f)
    }
  }
}

// Keep the office and both pairs of sheds on the inside of 段湖路's bend.
const beifeng=siteFrame(0,-3,Math.atan2(54.67,82.12))
function addBeifengCore(root: THREE.Group, lod: Lod) {
  const group=beifeng.attach(root)
  // North Peak office and light-industrial neighborhood, a street-core scene rather than a parcel survey.
  paving(group, 0, 12, 7, 52, 0x8c887f)
  paving(group, -18, 4, 31, 5.5, 0x9a9488)
  box(group, 0, 6.5, -7, 28, 13, 18, 0xd2cbbb)
  box(group, 0, 13.25, -7, 29, 0.5, 19, 0x89847b)
  box(group, 0, 7.8, 2.12, 7, 3.2, 0.22, 0x788b8c)
  for (const x of [-10, -5, 5, 10]) box(group, x, 7.0, 2.15, 0.25, 12, 0.32, 0xebe1ce)
  box(group, 0, 2.1, 2.2, 5.5, 4.2, 0.34, 0x9b4d3e)
  for (const [x, z, w, d, h, color] of [
    [-30, -16, 24, 24, 9, 0xc8c1b1],
    [-30, 9, 23, 18, 8.5, 0xd1c7b7],
    [29, -14, 22, 19, 14, 0xe0d8c8],
    [28, 10, 20, 16, 10, 0xd5cbbb]
  ] as const) {
    box(group, x, h / 2, z, w, h, d, color)
    box(group, x, h + 0.2, z, w + 0.5, 0.4, d + 0.5, 0x77766f)
    if (lod < 2) {
      const windows = lod === 0 ? 5 : 3
      for (let i = 0; i < windows; i++) box(group, x - w / 2 + 3 + i * ((w - 6) / Math.max(1, windows - 1)), h * 0.56, z + d / 2 + 0.12, 1.6, 1.7, 0.14, 0x70868a)
    }
  }
  if (lod === 0) {
    for (const x of [-16, 16]) tree(group, x, 17, 6.5, x > 0 ? 1 : 2)
    for (let i = 0; i < 7; i++) box(group, -31 + i * 4.2, 0.1, 18.5, 0.2, 0.2, 0.2, 0xb49e77)
  }
}

function addCivicBlock(group: THREE.Group, lod: Lod) {
  box(group, 0, 9, -2, 32, 18, 18, 0xd3ccbb)
  box(group, 0, 19, 7.2, 27, 5, 0.18, 0x87999b)
  box(group, 0, 22, -2, 34, 1.3, 20, 0xaba391)
  box(group, 0, 2.2, 8, 6, 4.4, 0.32, 0xd5c8a8)
  for (const x of [-11, -5.5, 5.5, 11]) box(group, x, 9.5, 7.2, 0.42, 16, 0.3, 0xe8dfca)
  for (const side of [-1, 1]) glassTower(group, side * 28, -9, 18, 16, 48, lod, side < 0 ? 0xd8cfbf : 0xcfcabb)
  if (lod === 0) {
    for (let f = 0; f < 5; f++) box(group, 0, 4 + f * 3, 8.24, 28, 0.22, 0.15, 0xe0d8c8)
    paving(group, 0, 16, 30, 15, 0x807c70)
    for (const x of [-39, 39]) tree(group, x, 15, 7, x > 0 ? 2 : 0)
  }
}

// The mapped path crosses the inferred shopping centre. Keep all three
// towers and 94 × 66 m of podium floor area, arranged as two facing wings.
// The pedestrian axis remains at ground level between their shopfronts.
const puxi=siteFrame(0,14.61,Math.atan2(109.33,239.89))
// Base-water polygon 83 starts at local v ≈ -26. Keep the south wall on
// land, and spread that floor area along the measured path instead. The
// north apron stays outside the configured entrance at (15.5,34.0).
const bankDepth=21.25,bankWidth=140,streetDepth=26
const streetWidth=(94*66-bankDepth*bankWidth)/streetDepth
const puxiTrees=[-50,-33,-17,7,34,48]
function addPuxi(root: THREE.Group, lod: Lod) {
  const court=puxi.attach(root)
  for(const side of [-1,1]){
    const wing=siteFrame(-6,0,side===1?Math.PI:0).attach(court)
    const [width,depth]=side===1?[streetWidth,streetDepth]:[bankWidth,bankDepth]
    box(wing,0,10,-4-depth/2,width,20,depth,0xc9c0b0)
    box(wing,0,21,-5,width-9,2,4.2,0xb4a793)
    box(wing,0,5.4,-3.87,width-4,7.8,.18,0x667e82)
    for(let x=6-width/2;x<width/2-3;x+=7)box(wing,x,5.4,-3.77,.3,7.7,.18,0xd5c5aa)
    if(side===1)glassTower(wing,0,-17,25,20,49,lod,0xdad1c2)
    else {
      glassTower(wing,-26,-14.625,23,21,57,lod,0xdad1c2)
      glassTower(wing,22,-14.625,24,21,64,lod,0xdad1c2)
    }
    paving(wing,0,-2.68,width,2.6,0xb5afa0)
    paving(wing,74,side===1?-4:4,5,54,0x777b79)
    if(lod===0)for(const z of [-17,-5,7,19])box(wing,74,.06,z,3.2,.02,1.1,0xe7d8ad)
  }
  if(lod===0)for(const x of puxiTrees)tree(court,x,35,6.3,x<0?1:2)
}

function addCommercial(group: THREE.Group, lod: Lod) {
  const podiumW = 104, podiumD = 68
  box(group, 0, 10, 0, podiumW, 20, podiumD, 0xd1c9b8)
  box(group, 0, 21, podiumD * 0.48, podiumW - 9, 2, 4.2, 0xb4a793)
  box(group, 0, 5.4, podiumD / 2 + 0.13, podiumW - 4, 7.8, 0.18, 0x667e82)
  for (let x = -podiumW / 2 + 8; x < podiumW / 2; x += 7) box(group, x, 5.4, podiumD / 2 + 0.23, 0.3, 7.7, 0.18, 0xd5c5aa)
  const positions = [[-29, -12, 24, 23, 73], [25, -13, 25, 22, 67], [0, 14, 27, 22, 59]]
  for (const [x, z, w, d, h] of positions) glassTower(group, x, z, w, d, h, lod, 0xe0d6c7)
  if (lod === 0) {
    for (const x of [-52, -36, -18, 18, 36, 52]) tree(group, x, podiumD / 2 + 14, 6.3, x < 0 ? 1 : 2)
    paving(group, -podiumW / 2 - 6, 0, 5, podiumD + 12, 0x777b79)
    paving(group, podiumW / 2 + 6, 0, 5, podiumD + 12, 0x777b79)
    for (const z of [-17, -5, 7, 19]) box(group, -podiumW / 2 - 6, 0.06, z, 3.2, 0.02, 1.1, 0xe7d8ad)
  }
}

const campus=siteFrame(-.5,-13,.42)
function addCampus(group: THREE.Group, lod: Lod) {
  // Gate leaves a broad walking opening. The deep academic building behind it has arcaded bays.
  for (const x of [-15, 15]) {
    box(group, x, 3.3, 18, 2.4, 6.6, 2.2, 0x9c8c70)
    box(group, x, 6.8, 18, 4.4, 0.9, 3.0, 0xb6a47f)
  }
  box(group, 0, 7.2, 18, 27, 0.9, 2.4, 0xb6a47f)
  box(group, 0, 0.07, 18, 29, 0.14, 3.5, 0x8c7c68)
  box(group, 0, 8.8, 18, 25, 0.35, 1.8, 0x665b4e)
  const hall=campus.attach(group)
  box(hall, 0, 12, 0, 66, 24, 23, 0xe0d9c9)
  box(hall, 0, 24.5, 0, 68, 1.2, 26, 0xa69d8d)
  for (let x = -28; x <= 28; x += lod === 0 ? 5.2 : 9) {
    box(hall, x, 5, 12, 0.5, 10, 0.55, 0xc9beaa)
    if (lod < 2) window(hall, x, 15, 11.57, 3.3, 4.2, 0x71888a)
  }
  if (lod === 0) {
    paving(group, 0, 2, 5, 37, 0xaea68f)
    for (const x of [-38, -30, 24, 33]) tree(group, x, 14, 7.3, Math.abs(x / 15) % 4)
    for (const z of [-26, -22]) paving(group, 0, z, 45, 0.38, 0xb2a98f)
    box(hall, 0, 4, 12.3, 12, 0.25, 0.15, 0x746d61)
  }
}

function tiledGableRoof(group: THREE.Group, x: number, z: number, width: number, depth: number, eaveY: number, rise: number, tileColor: number, lod: Lod) {
  const half = width / 2
  const span = Math.hypot(half, rise)
  const angle = Math.atan2(rise, half)
  for (const side of [-1, 1]) {
    const roof = box(group, x + side * half / 2, eaveY + rise / 2, z, span + 0.2, 0.22, depth, tileColor, side < 0 ? angle : -angle)
    roof.castShadow = true
  }
  box(group, x, eaveY + rise, z, 0.42, 0.34, depth + 0.35, 0x5c5148)
  for (const side of [-1, 1]) box(group, x + side * half, eaveY + 0.08, z, 0.32, 0.32, depth + 0.55, 0x6d5548)
  if (lod === 0) {
    for (const side of [-1, 1]) {
      for (let i = 1; i < 6; i++) {
        const t = i / 6
        box(group, x + side * half * t, eaveY + rise * t + 0.12, z, 0.09, 0.07, depth - 0.3, 0x756456, side < 0 ? angle : -angle)
      }
      for (const end of [-1, 1]) {
        sphere(group, x + side * half, eaveY + 0.28, z + end * depth * 0.48, 0.26, 0.28, 0.26, 0xa9483b, 0)
      }
    }
  }
}

function addShellCladding(group: THREE.Group, x: number, z: number, w: number, d: number, h: number) {
  const rows = Math.max(2, Math.floor((h - 1.15) / 0.38))
  const frontCols = Math.max(3, Math.ceil((w - 1.2) / 0.48))
  const sideCols = Math.max(3, Math.ceil((d - 1.0) / 0.48))
  const fragments = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, 0),
    new THREE.MeshLambertMaterial({ color: 0xffffff }),
    rows * (frontCols + sideCols * 2) + 4
  )
  const palette = [0xe3e0d7, 0xd6d4cb, 0xf0ede5, 0xc9c9c0, 0xeae6dd]
  const matrix = new THREE.Matrix4()
  const point = new THREE.Vector3()
  const scale = new THREE.Vector3()
  let count = 0
  const placeShell = (px: number, py: number, pz: number, side: 'front' | 'side', key: number) => {
    point.set(px, py, pz)
    scale.set(side === 'front' ? 0.29 : 0.055, 0.17, side === 'front' ? 0.055 : 0.29)
    matrix.compose(point, new THREE.Quaternion(), scale)
    fragments.setMatrixAt(count, matrix)
    fragments.setColorAt(count, new THREE.Color(palette[key % palette.length]))
    count++
  }
  for (let row = 0; row < rows; row++) {
    const py = 0.88 + row * 0.38
    for (let col = 0; col < frontCols; col++) {
      const px = x - w / 2 + 0.72 + col * 0.48 + (row % 2) * 0.23
      const doorOpening = Math.abs(px - x) < 1.15 && py < 2.8
      const windowOpening = [-1, 1].some(side => Math.abs(px - (x + side * w * 0.26)) < 0.82 && Math.abs(py - Math.min(h - 2.2, 3.6)) < 1.1)
      if (!doorOpening && !windowOpening) placeShell(px, py, z + d / 2 + 0.22, 'front', row * 3 + col)
    }
    for (let col = 0; col < sideCols; col++) {
      const pz = z - d / 2 + 0.62 + col * 0.48 + (row % 2) * 0.21
      placeShell(x - w / 2 - 0.03, py, pz, 'side', row + col * 2)
      placeShell(x + w / 2 + 0.03, py, pz, 'side', row * 2 + col)
    }
  }
  fragments.count = count
  fragments.instanceMatrix.needsUpdate = true
  if (fragments.instanceColor) fragments.instanceColor.needsUpdate = true
  fragments.castShadow = false
  fragments.receiveShadow = true
  group.add(fragments)
}

function addShellHouse(group: THREE.Group, x: number, z: number, w: number, d: number, h: number, lod: Lod, index: number) {
  const wall = [0xd6d1c4, 0xc9c7bd, 0xdfd8c9][index % 3]
  box(group, x, h / 2, z, w, h, d, wall)
  box(group, x, 0.22, z, w + 0.45, 0.44, d + 0.38, 0x81786b)
  if (lod === 0) addShellCladding(group, x, z, w, d, h)
  box(group, x, h - 0.14, z + d / 2 + 0.12, w + 0.35, 0.22, 0.22, 0xe6e0d2)
  for (const side of [-1, 1]) {
    const edgeX = x + side * (w / 2 - 0.28)
    box(group, edgeX, h / 2, z + d / 2 + 0.18, 0.5, h - 0.45, 0.32, 0x9e4f3f)
    const wx = x + side * w * 0.26
    const wy = Math.min(h - 2.2, 3.6)
    box(group, wx, wy, z + d / 2 + 0.27, 1.52, 1.9, 0.26, 0x8d4d3c)
    window(group, wx, wy, z + d / 2 + 0.43, 1.12, 1.44, 0x526e70)
    box(group, wx, wy + 0.86, z + d / 2 + 0.58, 1.54, 0.14, 0.14, 0xe4dbca)
    box(group, wx, wy - 0.86, z + d / 2 + 0.58, 1.54, 0.14, 0.14, 0xe4dbca)
  }
  box(group, x, 1.3, z + d / 2 + 0.34, 1.25, 2.6, 0.28, 0x684437)
  for (const sx of [-1, 1]) box(group, x + sx * 0.76, 1.35, z + d / 2 + 0.36, 0.14, 2.85, 0.14, 0x9e4f3f)
  gable(group, x, h, z, w + 1.7, 2.1, d + 1.4, index % 2 ? 0x4f4e48 : 0x62564c)
  tiledGableRoof(group, x, z, w + 1.9, d + 1.6, h, 2.1, index % 2 ? 0x4f4e48 : 0x62564c, lod)
}

function addTempleFront(group: THREE.Group, lod: Lod) {
  const x = -0.5
  const z = -4
  const hallW = 20
  const hallD = 18
  const eaveY = 8.2
  // The two side halls leave a full-height central entrance passage.
  box(group, -6.2, eaveY / 2, z, 7.6, eaveY, hallD, 0xd3c7ae)
  box(group, 5.2, eaveY / 2, z, 9.6, eaveY, hallD, 0xcbbca3)
  box(group, x, 0.04, z, hallW + 1.4, 0.08, hallD + 1.1, 0x999080)
  gable(group, x, eaveY, z, hallW + 1.7, 3.35, hallD + 1.8, 0xa1473d)
  tiledGableRoof(group, x, z, hallW + 2.0, hallD + 2.0, eaveY, 3.35, 0x7b3f37, lod)
  // Timber lintel and carved stone piers frame the open doorway.
  box(group, x, 6.65, hallD / 2 - 4, 4.2, 1.05, 0.35, 0x774238)
  box(group, x, 6.12, hallD / 2 - 3.82, 4.8, 0.16, 0.1, 0xe0b75e)
  box(group, x - 2.12, 6.65, hallD / 2 - 3.82, 0.14, 1.2, 0.1, 0xe0b75e)
  box(group, x + 2.12, 6.65, hallD / 2 - 3.82, 0.14, 1.2, 0.1, 0xe0b75e)
  // A dark plaque with gilded edge and three simple raised character strokes.
  for (const px of [x - 1.35, x, x + 1.35]) {
    box(group, px, 6.66, hallD / 2 - 3.74, 0.1, 0.65, 0.1, 0xe7c36c)
    box(group, px - 0.22, 6.76, hallD / 2 - 3.74, 0.36, 0.08, 0.1, 0xe7c36c)
    box(group, px + 0.12, 6.53, hallD / 2 - 3.74, 0.28, 0.08, 0.1, 0xe7c36c)
  }
  const columnXs = [-8.2, -5.6, 4.6, 7.2]
  for (const cx of columnXs) {
    cylinder(group, cx, 3.9, 5.3, 0.34, 0.48, 7.8, 0x9f493d, 10)
    cylinder(group, cx, 0.34, 5.3, 0.7, 0.72, 0.68, 0xbcb29f, 10)
    for (const yy of [1.0, 2.4, 5.2, 6.5]) cylinder(group, cx, yy, 5.3, 0.39, 0.39, 0.12, 0xd4ae64, 10)
  }
  // Open bai-ting porch and the low forecourt keep the walking surface flush with the terrain.
  tiledGableRoof(group, x, 8.1, 18, 7.2, 6.1, 2.0, 0x6e3933, lod)
  for (const cx of [-7.3, -4.8, 3.8, 6.3]) {
    cylinder(group, cx, 2.95, 8.0, 0.24, 0.32, 5.9, 0xa04c3e, 9)
    cylinder(group, cx, 0.26, 8.0, 0.48, 0.5, 0.52, 0xb7ac98, 9)
  }
  paving(group, x, 8.5, 19.5, 8.0, 0x958a78)
  if (lod === 0) {
    for (let i = 0; i < 5; i++) box(group, x, 7.2 + i * 0.22, hallD / 2 + 1.8, 1.6, 0.05, 0.12, 0xd7ad5e)
    for (const end of [-1, 1]) {
      sphere(group, x + end * 10.7, 11.9, z - 0.2, 0.7, 0.48, 1.0, 0xb94d3b, 1)
      sphere(group, x + end * 10.7, 11.8, z + 0.7, 0.48, 0.62, 0.52, 0xd7b15e, 1)
    }
  }
  void hallW
}

function addXunpu(group: THREE.Group, lod: Lod) {
  // The local origin is the OSM temple building. Its southern gate opens to a mapped village lane.
  let start = group.children.length
  function part(id:string) {
    for (; start < group.children.length; start++) group.children[start].userData.heritagePart = id
  }
  addShellHouse(group, -27, -16, 8.8, 8.2, 6.5, lod, 0)
  part('xunpu-nw')
  addShellHouse(group, -27, 16, 8.6, 8.8, 7.1, lod, 1)
  part('xunpu-sw')
  addShellHouse(group, 27, -16, 8.8, 8.2, 6.2, lod, 2)
  part('xunpu-ne')
  addShellHouse(group, 27, 16, 8.9, 8.7, 6.8, lod, 0)
  part('xunpu-se')
  addTempleFront(group, lod)
  part('xunpu-shunji')
  paving(group, 0, 18, 34, 17, 0x918b7f)
  paving(group, -0.5, 29, 4.2, 24, 0x77766e)
  paving(group, 0, -17, 4.2, 15, 0x918b7f)
  for (const z of [11, 14, 17, 20, 23, 26, 29, 32]) box(group, -0.5, 0.05, z, 4.3, 0.02, 0.16, 0xb6aa96)
  if (lod === 0) {
    for (const [x, z, h, variety] of [[-38, 29, 7.5, 0], [38, 29, 7.0, 1], [-38, -23, 6.6, 2], [38, -23, 7.2, 3]]) tree(group, x, z, h, variety)
    for (const x of [-17, 17]) {
      box(group, x, 0.85, 17, 0.3, 1.7, 18, 0x8a8172)
      for (const z of [9, 25]) box(group, x, 1.8, z, 0.34, 0.16, 0.34, 0xb7aa91)
    }
  }
}

function addPalm(group: THREE.Group, x: number, z: number, height: number) {
  const palm = new THREE.Group()
  palm.position.set(x, 0, z)
  group.add(palm)
  cylinder(palm, 0, height * 0.46, 0, 0.18, 0.28, height * 0.92, 0x806147, 8)
  for (let i = 0; i < 8; i++) {
    const frond = new THREE.Group()
    frond.position.set(0, height * 0.9, 0)
    frond.rotation.y = i * Math.PI / 4
    palm.add(frond)
    box(frond, height * 0.32, -height * 0.12, 0, height * 0.66, 0.14, 0.32, i % 2 ? 0x53794a : 0x64814a, -0.24)
  }
}

function fishingBoat(group: THREE.Group, x: number, z: number, length: number, width: number, hullColor: number, lod: Lod, yaw = 0) {
  const vessel = new THREE.Group()
  vessel.userData.wharfBoat = true
  vessel.position.set(x, 0, z)
  vessel.rotation.y = yaw
  group.add(vessel)
  const hull = new THREE.Shape()
  hull.moveTo(-width / 2, -length / 2 + 1.1)
  hull.lineTo(width / 2, -length / 2 + 1.1)
  hull.lineTo(width / 2, length / 2 - 1.8)
  hull.lineTo(width * 0.28, length / 2)
  hull.lineTo(-width * 0.28, length / 2)
  hull.lineTo(-width / 2, length / 2 - 1.8)
  hull.closePath()
  const hullGeometry = new THREE.ExtrudeGeometry(hull, { depth: 0.9, bevelEnabled: false })
  hullGeometry.rotateX(Math.PI / 2)
  mesh(vessel, hullGeometry, hullColor, 0, 0.02, 0)
  box(vessel, 0, 0.14, -0.4, width * 0.76, 0.24, length * 0.69, 0xdddcd3)
  box(vessel, 0, 1.0, -length * 0.08, width * 0.68, 1.55, length * 0.32, 0xe6e5dd)
  box(vessel, 0, 1.82, -length * 0.08, width * 0.72, 0.16, length * 0.35, 0x24475c)
  box(vessel, 0, 1.05, length * 0.1, width * 0.7, 0.56, 0.12, 0x456c7a)
  if (lod < 2) {
    for (const side of [-1, 1]) {
      box(vessel, side * width * 0.34, 1.04, -length * 0.08, 0.12, 0.42, length * 0.23, 0x5e8290)
      cylinder(vessel, side * width * 0.34, 0.53, length * 0.34, 0.07, 0.07, 1.3, 0x7f7561, 6)
    }
    cylinder(vessel, -width * 0.22, 2.8, -length * 0.25, 0.07, 0.07, 2.1, 0x5d5548, 6)
    box(vessel, -width * 0.22, 3.35, -length * 0.25, 2.1, 0.05, 0.05, 0xd7d3c5)
  }
  if (lod === 0) {
    for (const side of [-1, 1]) for (const zOffset of [-length * 0.15, length * 0.05]) {
      box(vessel, side * width * 0.34, 1.06, zOffset, 0.16, 0.28, 0.32, 0x233d48)
    }
    for (const side of [-1, 1]) box(vessel, side * width * 0.48, 0.62, -length * 0.05, 0.08, 0.11, length * 0.42, 0xd0c9b8)
  }
}

function berthMarker(group: THREE.Group, x: number, z: number, number: 35 | 36) {
  cylinder(group, x, 1.45, z, 0.09, 0.11, 2.9, 0x777164, 8)
  box(group, x, 3.03, z, 2.2, 0.95, 0.18, 0xe9e6dc)
  const digits = String(number).split('').map(Number)
  const segmentMap: Record<number, string[]> = {
    0: ['a', 'b', 'c', 'd', 'e', 'f'],
    1: ['b', 'c'], 2: ['a', 'b', 'g', 'e', 'd'], 3: ['a', 'b', 'g', 'c', 'd'],
    4: ['f', 'g', 'b', 'c'], 5: ['a', 'f', 'g', 'c', 'd'], 6: ['a', 'f', 'g', 'e', 'c', 'd'],
    7: ['a', 'b', 'c'], 8: ['a', 'b', 'c', 'd', 'e', 'f', 'g'], 9: ['a', 'b', 'c', 'd', 'f', 'g']
  }
  digits.forEach((digit, index) => {
    const dx = x + (index === 0 ? -0.42 : 0.42)
    const zFace = z + 0.1
    const segments: Record<string, [number, number, number, number]> = {
      a: [dx, 3.34, 0.28, 0.07], g: [dx, 3.03, 0.28, 0.07], d: [dx, 2.72, 0.28, 0.07],
      f: [dx - 0.15, 3.19, 0.07, 0.25], b: [dx + 0.15, 3.19, 0.07, 0.25],
      e: [dx - 0.15, 2.87, 0.07, 0.25], c: [dx + 0.15, 2.87, 0.07, 0.25]
    }
    for (const segment of segmentMap[digit] ?? []) {
      const [sx, sy, sw, sh] = segments[segment]
      box(group, sx, sy, zFace, sw, sh, 0.04, 0x26343a)
    }
  })
}

function addWorkVan(group: THREE.Group, x: number, z: number) {
  box(group, x, 1.0, z, 2.4, 1.7, 4.9, 0xd5d6cf)
  box(group, x, 1.8, z - 0.15, 2.05, 0.95, 2.3, 0xe2e1d9)
  box(group, x, 1.8, z + 0.98, 1.86, 0.7, 1.7, 0x56717b)
  for (const sx of [-1, 1]) for (const sz of [-1.55, 1.55]) {
    const wheel = cylinder(group, x + sx * 1.13, 0.43, z + sz, 0.36, 0.36, 0.22, 0x252a2a, 10)
    wheel.rotation.z = Math.PI / 2
  }
  box(group, x, 0.58, z + 2.48, 0.52, 0.18, 0.1, 0xe3e0cf)
}

function addWharf(group: THREE.Group, lod: Lod) {
  // The named OSM point marks a quay segment. The approach stays on the north/land side.
  const workApron = paving(group, 0, -20, 50, 40, 0x858781)
  workApron.userData.wharfWorkApron = true
  paving(group, 0, -43, 12, 8, 0x858781)
  const approach = paving(group, 0, -18, 9, 22, 0x858781)
  approach.userData.walkSurface = true
  const deck = box(group, 0, 0.03, 13, 10.5, 0.06, 42, 0x929087)
  deck.userData.walkSurface = true
  deck.userData.wharfDeck = true
  box(group, 0, -0.22, 13, 11.1, 0.36, 39.5, 0x76766e)
  for (const x of [-4.55, 4.55]) for (const z of [-2, 7, 16, 25, 34]) {
    cylinder(group, x, -0.52, z, 0.46, 0.52, 1.15, 0x777873, 10)
  }
  for (const x of [-4.85, 4.85]) {
    for (let z = -5; z <= 33; z += 3.8) cylinder(group, x, 0.58, z, 0.075, 0.09, 1.1, 0x716754, 8)
    box(group, x, 1.1, 14, 0.14, 0.13, 38, 0x81513e)
  }
  // A short raised-side beam shows the concrete high-pile edge visible at berth level.
  box(group, 5.4, -0.16, 15, 0.48, 0.44, 39, 0xa8a59b)
  berthMarker(group, 4.95, 2.5, 35)
  berthMarker(group, 4.95, 18.0, 36)
  addWorkVan(group, 10.5, -3.0)
  addPalm(group, 17.5, -10, 6.2)
  addPalm(group, -17, -14, 5.8)
  fishingBoat(group, -12.5, 23, 12, 3.8, 0x28566b, lod, -0.08)
  if (lod < 2) fishingBoat(group, 13, 27, 10.5, 3.5, 0x315e73, lod, 0.12)
  if (lod === 0) {
    for (const z of [7, 12, 20, 28]) {
      cylinder(group, -5.55, 0.56, z, 0.16, 0.18, 1.0, 0x625c52, 8)
      cylinder(group, 5.55, 0.56, z, 0.16, 0.18, 1.0, 0x625c52, 8)
    }
  }
}

function addMinnanHouse(group: THREE.Group, x: number, z: number, w: number, d: number, h: number, lod: Lod, index: number) {
  const wall = [0xd9d0bd, 0xcfc6b6, 0xe0d8c8][index % 3]
  box(group, x, h / 2, z, w, h, d, wall)
  box(group, x, 0.7, z + d / 2 + 0.13, w + 0.3, 1.4, 0.35, 0x877a66)
  box(group, x - w / 2 + 0.25, h / 2, z + d / 2 + 0.16, 0.45, h - 0.5, 0.32, 0xa3483c)
  box(group, x + w / 2 - 0.25, h / 2, z + d / 2 + 0.16, 0.45, h - 0.5, 0.32, 0xa3483c)
  gable(group, x, h, z, w + 1.2, 1.8, d + 1, index % 2 ? 0x4f4e48 : 0x62564c)
  box(group, x, 1.2, z + d / 2 + 0.24, 1.25, 2.4, 0.2, 0x684437)
  for (const side of [-1, 1]) window(group, x + side * w * 0.27, Math.min(h - 2, 3.4), z + d / 2 + 0.26, 1.05, 1.35, 0x596f70)
  if (lod === 0) {
    box(group, x, h + 0.15, z, w + 1.5, 0.18, d + 1.2, 0x9f4639)
    for (const sx of [-1, 1]) box(group, x + sx * w * 0.27, 2.3, z + d / 2 + 0.38, 1.28, 0.14, 0.15, 0xe3d5bd)
  }
}

function addLinhai(group: THREE.Group, lod: Lod) {
  paving(group, 0, 0, 5.2, 46, 0x8f8b80)
  paving(group, 0, 0, 2.0, 40, 0xb2a68e)
  addMinnanHouse(group, -10, 2, 8.6, 8.4, 6.4, lod, 1)
  addMinnanHouse(group, 10, 10, 8.8, 8.4, 6.8, lod, 2)
  box(group, -0.6, 7, -25, 17, 14, 12, 0xd0c7b6)
  gable(group, -0.6, 14, -25, 18, 2.6, 13, 0x55554e)
  for (const x of [-6, 5]) box(group, x, 3, -18.7, 0.35, 6, 0.3, 0x9d8058)
  glassTower(group, 23, -18, 22, 21, 60, lod, 0xd8d1c4)
  glassTower(group, -24, -18, 20, 20, 47, lod, 0xd0c9bc)
  box(group, 0, 1.1, -19, 26, 2.2, 10, 0xbab09c)
  if (lod === 0) {
    for (let i = 0; i < 5; i++) box(group, -8 + i * 4, 1.3, -13.8, 2.7, 1.9, 0.18, 0x6f807d)
    for (const x of [-15, 15]) tree(group, x, 18, 6.8, x > 0 ? 3 : 0)
    paving(group, 0, 20, 26, 5, 0xa59d8a)
  }
}

export function build(id: string, lod: Lod): THREE.Group {
  const group = new THREE.Group()
  group.name = `fz-${id}-lod${lod}`
  switch (id) {
    case 'fz-qingyuan':
      {
        const carving = new THREE.Group()
        carving.userData.heritagePart = 'laojun'
        addLaojun(carving, lod)
        group.add(carving)
      }
      paving(group, 0, 10, 10, 26, 0x938d7e)
      for (const x of [-24, -18, 18, 24]) tree(group, x, -1 + Math.abs(x) * 0.3, 6.3 + (Math.abs(x) % 3), Math.abs(x) % 4)
      if (lod === 0) {
        for (let i = 0; i < 6; i++) paving(group, 0, 13 + i * 2, 9 - i * 0.35, 1.1, 0x6f6d64)
        for (const x of [-6, 6]) cylinder(group, x, 1.5, 21, 0.15, 0.19, 3, 0x826a4c, 8)
        box(group, 0, 3, 21, 14, 0.55, 3.2, 0x484a45)
      }
      // The broadcast frame is a separate, unlocated mid-mountain trail detail.
      paving(group, 20, -5, 2.2, 25, 0x898a84)
      for (const side of [-1, 1]) {
        const railX = 20 + side * 1.35
        for (let z = -16; z <= 6; z += 2.75) {
          box(group, railX, 0.52, z, 0.11, 1.04, 0.13, 0x8b4b3c)
        }
        box(group, railX, 1.0, -5, 0.14, 0.14, 24, 0x914e3d)
        box(group, railX, 0.42, -5, 0.1, 0.1, 24, 0x8b4b3c)
      }
      box(group, 22.5, 0.52, 1.0, 0.76, 1.04, 0.72, 0x858984)
      box(group, 22.5, 1.09, 1.0, 0.84, 0.12, 0.8, 0x6e736f)
      if (lod === 0) {
        for (const [x, z, h, variety] of [[13.2, -13, 6.2, 0], [26.4, -9, 5.8, 1], [13.0, 5, 6.7, 2], [27.0, 4, 6.0, 3]]) {
          tree(group, x, z, h, variety)
        }
      }
      break
    case 'fz-beifeng': addStation(group, lod); break
    case 'fz-beifeng-core': addBeifengCore(group, lod); break
    case 'fz-donghu': addDonghu(group, lod); break
    case 'fz-fengze': addCivicBlock(group, lod); break
    case 'fz-quanxiu': addPuxi(group, lod); break
    case 'fz-huada': addCampus(group, lod); break
    case 'fz-chengdong': addCommercial(group, lod); break
    case 'fz-donghai': addXunpu(group, lod); break
    case 'fz-donghai-wharf': {
      const wharfScene = new THREE.Group()
      wharfScene.name = 'fz-donghai-wharf-local-scene'
      wharfScene.rotation.y = Math.PI
      group.add(wharfScene)
      addWharf(wharfScene, lod)
      break
    }
    case 'fz-linhai': addLinhai(group, lod); break
    default: throw new Error(`Unknown Fengze place id: ${id}`)
  }
  if (id === 'fz-donghai-wharf') {
    // World replaces the returned root rotation with the place yaw. Keep this wrapper clear
    // and put the model's compensating π on its child scene instead.
    group.userData.preserveGroundY = true
  }
  return group
}

type Rect = [number, number, number, number]
export const doorLocations: Readonly<Record<string, readonly [number, number]>> = {
  'fz-qingyuan': [0, 14], 'fz-beifeng': [0, 31], 'fz-beifeng-core': [0, 12], 'fz-donghu': [0, 0],
  'fz-fengze': [0, 26], 'fz-quanxiu': [0, 52], 'fz-huada': [0, 6],
  'fz-chengdong': [0, 50], 'fz-donghai': [-0.5, 29], 'fz-donghai-wharf': [0, 25], 'fz-linhai': [0, 22]
}
const footprints: Record<string, Rect[]> = {
  'fz-qingyuan': [[-4.6, -3.8, 9.2, 7.6], [-6.5, 19.5, 1, 3], [5.5, 19.5, 1, 3], [-24.8, 5.8, 1.6, 1.6], [-18.8, 4.4, 1.6, 1.6], [17.2, 4.4, 1.6, 1.6], [23.2, 5.8, 1.6, 1.6], [18.58, -18, 0.14, 26], [21.28, -18, 0.14, 26], [22.1, 0.5, 0.9, 1.0]],
  'fz-beifeng': [[-77, -19, 154, 34], [-74, -35, 148, 8], [-71, 28.5, 2, 2], [-36, 28.5, 2, 2], [34, 28.5, 2, 2], [69, 28.5, 2, 2]],
  'fz-beifeng-core': [[-14, -16, 28, 18], [-42, -28, 24, 24], [-41.5, 0, 23, 18], [18, -23.5, 22, 19], [18, 2, 20, 16]],
  'fz-donghu': [[5.3, -14.1, 10.4, 8], [-37.5, 13, 7, 14], [-32.1, 35, 6.2, 6.2], [-15.4, 41.3, 6.7, 6.7], [16.5, -29.5, 7, 7], [31.9, -15.2, 6.3, 6.3], [8.5, 2, 7.1, 7.1]],
  'fz-fengze': [[-16, -11, 32, 18], [-37, -17, 18, 16], [19, -17, 18, 16], [-40.5, 11.5, 3, 3], [37.5, 11.5, 3, 3]],
  'fz-quanxiu': [[-6-bankWidth/2,-4-bankDepth,bankWidth,bankDepth],[-6-streetWidth/2,4,streetWidth,streetDepth], ...puxiTrees.map((x):Rect=>[x-3.5,31.5,7,7])],
  'fz-huada': [[-17, 15, 4, 6], [13, 15, 4, 6], ...[-38,-30,24,33].map((x):Rect=>[x-1,13,2,2])],
  'fz-chengdong': [[-52, -34, 104, 68], [-41, -23, 24, 23], [12.5, -24.5, 25, 22], [-13.5, 3, 27, 22], [-55.5, 44.5, 7, 7], [-39.5, 44.5, 7, 7], [-21.5, 44.5, 7, 7], [14.5, 44.5, 7, 7], [32.5, 44.5, 7, 7], [48.5, 44.5, 7, 7]],
  'fz-donghai': [[-10, -13, 7.5, 18], [1.5, -13, 8.5, 18], [-31.4, -20.1, 8.8, 8.2], [-31.3, 11.6, 8.6, 8.8], [22.6, -20.1, 8.8, 8.2], [22.55, 11.65, 8.9, 8.7], [-41, 25.5, 2, 2], [39, 25.5, 2, 2], [-41, -26.5, 2, 2], [39, -26.5, 2, 2]],
  'fz-donghai-wharf': [[9.2, -5.1, 2.6, 4.4], [-16.5, 17, 8.0, 12.0], [9, 21, 8.0, 12.0], [4.45, -4, 1.0, 39], [-5.35, -4, 1.0, 39]],
  'fz-linhai': [[-14.3, -2.2, 8.6, 8.4], [5.6, 5.8, 8.8, 8.4], [-9.1, -31, 17, 12], [-13, -24, 26, 10], [12, -28.5, 22, 21], [-34, -28, 20, 20], [-18.5, 14.5, 7, 7], [11.5, 14.5, 7, 7]]
}

function inRect(u: number, v: number, rect: Rect) {
  const [x, z, w, d] = rect
  return u >= x && u <= x + w && v >= z && v <= z + d
}

export function blocked(id: string, u: number, v: number): boolean {
  const blocks = footprints[id]
  if (!blocks) return false
  if(id==='fz-huada'&&inRect(...campus.local(u,v),[-33,-11.5,66,23.85]))return true
  if(id==='fz-quanxiu'||id==='fz-beifeng-core'){
    const [x,z]=(id==='fz-quanxiu'?puxi:beifeng).local(u,v)
    return blocks.some(rect=>inRect(x,z,rect))
  }
  const queryV = id === 'fz-donghai-wharf' ? -v : v
  // Keep a walking-width clear apron around the configured approach point.
  const door = doorLocations[id]
  if (id === 'fz-donghai' && Math.abs(u + 0.5) < 2.2 && v > -14 && v < door[1] + 7.5) return false
  const modelDoorV = id === 'fz-donghai-wharf' && door ? -door[1] : door?.[1]
  if (door && modelDoorV !== undefined && Math.abs(u - door[0]) < 2.2 && queryV > modelDoorV - 1.5 && queryV < modelDoorV + 7.5) return false
  return blocks.some(rect => inRect(u, queryV, rect))
}

/** Custom near-zero walking surface for the wharf after its child scene's π rotation. */
export function surface(id: string, u: number, v: number): number | null | undefined {
  if (id !== 'fz-donghai-wharf') return undefined
  // The quay deck is in local −Z, while the dry work apron and road continue along +Z.
  if (u >= -5.25 && u <= 5.25 && v >= -34 && v <= 8) return 0.06
  if (u >= -25 && u <= 25 && v >= 0 && v <= 40) return 0.04
  if (u >= -6 && u <= 6 && v >= 39 && v <= 47) return 0.04
  return undefined
}
