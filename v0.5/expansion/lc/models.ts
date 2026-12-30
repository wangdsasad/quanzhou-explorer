import {siteFrame} from '../../src/siteFrame'
import * as THREE from 'three'

type Lod = 0 | 1 | 2
type Rect = [number, number, number, number]

const C = {
  asphalt: 0x777a77,
  curb: 0xc2b8a5,
  concrete: 0xc9c5ba,
  oldWall: 0xb6aaa0,
  limewash: 0xe6dfd1,
  redBrick: 0x9c5140,
  darkBrick: 0x753f36,
  paleStone: 0xd3c7ad,
  roofGray: 0x54595a,
  roofTile: 0x765143,
  roofRed: 0x9b4b3d,
  glass: 0x41616a,
  darkGlass: 0x283d43,
  metal: 0x65747a,
  green: 0x536d48,
  lightGreen: 0x718858,
  bark: 0x6c5140,
  gold: 0xb79b58,
  shrineRed: 0x8a302c,
  stone: 0x928c7d,
}

function material(color: number, roughness = 0.82) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.02 })
}

function addBox(
  g: THREE.Group,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: number,
  ry = 0,
) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material(color))
  m.position.set(x, y + h / 2, z)
  m.rotation.y = ry
  m.castShadow = true
  m.receiveShadow = true
  g.add(m)
  return m
}

function addPlane(g: THREE.Group, x: number, z: number, w: number, d: number, color: number, y = 0.025) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), material(color))
  m.rotation.x = -Math.PI / 2
  m.position.set(x, y, z)
  m.receiveShadow = true
  g.add(m)
  return m
}

function addBeam(g: THREE.Group, a: THREE.Vector3, b: THREE.Vector3, radius: number, color: number, sides = 8) {
  const dir = new THREE.Vector3().subVectors(b, a)
  const len = dir.length()
  if (len < 0.01) return
  const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, sides), material(color))
  m.position.copy(a).add(b).multiplyScalar(0.5)
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize())
  m.castShadow = true
  g.add(m)
}

function addGableRoof(g: THREE.Group, x: number, y: number, z: number, w: number, d: number, rise: number, color: number) {
  const l = x - w / 2, r = x + w / 2, f = z + d / 2, b = z - d / 2
  const ridgeF = new THREE.Vector3(x, y + rise, f)
  const ridgeB = new THREE.Vector3(x, y + rise, b)
  const verts = [
    l, y, f, l, y, b, x, y + rise, b,
    l, y, f, x, y + rise, b, x, y + rise, f,
    r, y, f, x, y + rise, f, x, y + rise, b,
    r, y, f, x, y + rise, b, r, y, b,
    l, y, f, r, y, f, x, y + rise, f,
    l, y, b, x, y + rise, b, r, y, b,
  ]
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3))
  geo.computeVertexNormals()
  const roof = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.92, side: THREE.DoubleSide }))
  roof.castShadow = true
  g.add(roof)
  addBeam(g, new THREE.Vector3(l, y, f), new THREE.Vector3(r, y, f), 0.13, C.roofGray)
  addBeam(g, new THREE.Vector3(l, y, b), new THREE.Vector3(r, y, b), 0.13, C.roofGray)
  addBeam(g, ridgeF, ridgeB, 0.1, C.roofRed)
  addBeam(g, new THREE.Vector3(l, y, f), ridgeF, 0.09, C.roofRed)
  addBeam(g, new THREE.Vector3(r, y, f), ridgeF, 0.09, C.roofRed)
  addBeam(g, new THREE.Vector3(l, y, b), ridgeB, 0.09, C.roofRed)
  addBeam(g, new THREE.Vector3(r, y, b), ridgeB, 0.09, C.roofRed)
}

function addHipRoof(g: THREE.Group, x: number, y: number, z: number, w: number, d: number, rise: number, color: number, upturn = 0) {
  const l = x - w / 2, r = x + w / 2, f = z + d / 2, b = z - d / 2
  const rx = w * 0.22
  const rf = new THREE.Vector3(x + rx, y + rise, z)
  const rb = new THREE.Vector3(x - rx, y + rise, z)
  const points = [
    new THREE.Vector3(l, y, f), new THREE.Vector3(r, y, f), rf, rb,
    new THREE.Vector3(r, y, b), new THREE.Vector3(l, y, b),
  ]
  const faces = [
    [points[0], points[1], rf, rb],
    [points[1], points[4], rf],
    [points[4], points[5], rb, rf],
    [points[5], points[0], rb],
  ]
  const verts: number[] = []
  for (const face of faces) {
    for (let i = 1; i < face.length - 1; i++) {
      for (const p of [face[0], face[i], face[i + 1]]) verts.push(p.x, p.y, p.z)
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3))
  geo.computeVertexNormals()
  g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.92, side: THREE.DoubleSide })))
  for (const p of [points[0], points[1], points[4], points[5]]) {
    const sx = Math.sign(p.x - x), sz = Math.sign(p.z - z)
    const bend = new THREE.Vector3(p.x + sx * 0.38, p.y + upturn * 0.4, p.z + sz * 0.38)
    const tip = new THREE.Vector3(p.x + sx * 0.78, p.y + upturn, p.z + sz * 0.72)
    addBeam(g, p, bend, 0.12, C.roofRed)
    addBeam(g, bend, tip, 0.11, C.roofRed)
  }
  addBeam(g, rf, rb, 0.12, C.roofRed)
  addBeam(g, points[0], points[1], 0.12, C.roofGray)
  addBeam(g, points[4], points[5], 0.12, C.roofGray)
}

function addWindow(g: THREE.Group, x: number, y: number, z: number, w: number, h: number, front = true, frame = C.paleStone) {
  const depth = 0.12
  const pane = addBox(g, x, y, z, w, h, depth, C.glass)
  if (!front) pane.rotation.y = Math.PI
  addBox(g, x - w / 2, y, z + (front ? 0.08 : -0.08), 0.07, h + 0.12, 0.1, frame)
  addBox(g, x + w / 2, y, z + (front ? 0.08 : -0.08), 0.07, h + 0.12, 0.1, frame)
  addBox(g, x, y + h / 2, z + (front ? 0.08 : -0.08), w + 0.1, 0.07, 0.1, frame)
  addBox(g, x, y - h / 2, z + (front ? 0.08 : -0.08), w + 0.1, 0.07, 0.1, frame)
  addBox(g, x, y, z + (front ? 0.14 : -0.14), 0.045, h, 0.08, frame)
}

function addFlatStroke(g: THREE.Group, x1: number, y1: number, x2: number, y2: number, z: number, thickness: number, color: number) {
  const dx = x2 - x1, dy = y2 - y1
  const m = new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(dx, dy), thickness, 0.08), material(color, 0.58))
  m.position.set((x1 + x2) / 2, (y1 + y2) / 2, z)
  m.rotation.z = Math.atan2(dy, dx)
  m.castShadow = true
  g.add(m)
}

function addSign(g: THREE.Group, text: string, x: number, y: number, z: number, w: number, h: number) {
  addBox(g, x, y, z, w, h, 0.28, 0x452e28)
  addBox(g, x, y + h - 0.16, z + 0.16, w + 0.34, 0.16, 0.22, C.gold)
  addBox(g, x, y, z + 0.16, w + 0.34, 0.16, 0.22, C.gold)
  const glyphs: Record<string, number[][]> = {
    '天': [[0.12, 0.78, 0.88, 0.78], [0.23, 0.48, 0.77, 0.48], [0.5, 0.48, 0.19, 0.12], [0.5, 0.48, 0.81, 0.12]],
    '后': [[0.16, 0.88, 0.16, 0.17], [0.16, 0.85, 0.84, 0.85], [0.18, 0.52, 0.71, 0.52], [0.71, 0.52, 0.71, 0.2], [0.4, 0.2, 0.83, 0.2]],
    '宫': [[0.12, 0.82, 0.88, 0.82], [0.18, 0.78, 0.3, 0.55], [0.3, 0.55, 0.7, 0.55], [0.7, 0.55, 0.82, 0.78], [0.26, 0.48, 0.26, 0.16], [0.74, 0.48, 0.74, 0.16], [0.26, 0.48, 0.74, 0.48], [0.26, 0.16, 0.74, 0.16], [0.34, 0.34, 0.66, 0.34]],
    '殿': [[0.16, 0.88, 0.16, 0.15], [0.16, 0.83, 0.46, 0.83], [0.22, 0.58, 0.44, 0.58], [0.22, 0.58, 0.22, 0.2], [0.44, 0.58, 0.44, 0.2], [0.55, 0.83, 0.84, 0.83], [0.55, 0.58, 0.84, 0.58], [0.58, 0.48, 0.82, 0.17], [0.82, 0.48, 0.58, 0.17]],
  }
  const cellW = (w - 0.5) / text.length
  const cellH = h - 0.4
  for (let i = 0; i < text.length; i++) {
    const strokes = glyphs[text[i]] ?? glyphs['宫']
    const left = x - w / 2 + 0.25 + i * cellW
    for (const [a, b, c, d] of strokes) {
      addFlatStroke(g, left + a * cellW, y + 0.2 + b * cellH, left + c * cellW, y + 0.2 + d * cellH, z + 0.2, Math.max(0.09, cellW * 0.045), C.gold)
    }
  }
}

function addTraditionalDoor(g: THREE.Group, x: number, bottom: number, z: number, w: number, h: number) {
  addBox(g, x, bottom, z, w + 0.85, h + 0.38, 0.3, C.paleStone)
  addBox(g, x, bottom + 0.2, z + 0.18, w, h, 0.18, 0x452820)
  for (const side of [-1, 1]) {
    const px = x + side * w * 0.25
    addBox(g, px, bottom + 0.25, z + 0.3, 0.11, h - 0.1, 0.1, C.gold)
    for (let row = 1; row <= 3; row++) addBox(g, px, bottom + row * (h / 4), z + 0.31, w * 0.42, 0.075, 0.1, C.gold)
  }
  addBox(g, x, bottom + h * 0.52, z + 0.31, 0.14, 0.34, 0.12, C.gold)
  addBox(g, x, bottom + h + 0.28, z + 0.16, w + 1.2, 0.22, 0.42, C.shrineRed)
}

function addRoundLantern(g: THREE.Group, x: number, anchorY: number, z: number, scale = 1) {
  const dark = 0x3d302b
  addBeam(g, new THREE.Vector3(x, anchorY, z), new THREE.Vector3(x, anchorY - 0.42 * scale, z), 0.035 * scale, dark, 6)
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42 * scale, 0.42 * scale, 0.7 * scale, 12), material(C.shrineRed, 0.58))
  body.position.set(x, anchorY - 0.82 * scale, z)
  body.scale.x = 0.82
  body.castShadow = true
  g.add(body)
  addBox(g, x, anchorY - 0.48 * scale, z, 0.42 * scale, 0.12 * scale, 0.42 * scale, C.gold)
  addBox(g, x, anchorY - 1.17 * scale, z, 0.42 * scale, 0.12 * scale, 0.42 * scale, C.gold)
  addBox(g, x, anchorY - 1.31 * scale, z, 0.2 * scale, 0.2 * scale, 0.2 * scale, C.shrineRed)
}

function addLattice(g: THREE.Group, x: number, y: number, z: number, w: number, h: number, frameColor = C.gold, paneColor = C.darkGlass) {
  addBox(g, x, y, z, w, h, 0.12, paneColor)
  for (const side of [-1, 1]) addBox(g, x + side * w / 2, y, z + 0.1, 0.13, h + 0.2, 0.13, frameColor)
  addBox(g, x, y + h / 2, z + 0.1, w + 0.16, 0.13, 0.13, frameColor)
  addBox(g, x, y - h / 2, z + 0.1, w + 0.16, 0.13, 0.13, frameColor)
  const columns = Math.max(2, Math.floor(w / 0.72))
  for (let i = 1; i < columns; i++) {
    const xx = x - w / 2 + (w * i) / columns
    addBox(g, xx, y, z + 0.14, 0.075, h, 0.1, frameColor)
  }
  for (let i = 1; i <= 2; i++) addBox(g, x, y - h / 2 + (h * i) / 3, z + 0.14, w, 0.075, 0.1, frameColor)
}

function addStoneRail(g: THREE.Group, x1: number, z1: number, x2: number, z2: number, posts = 4) {
  const left = new THREE.Vector3(x1, 0.95, z1), right = new THREE.Vector3(x2, 0.95, z2)
  addBeam(g, left, right, 0.14, C.paleStone, 6)
  const lowLeft = new THREE.Vector3(x1, 0.42, z1), lowRight = new THREE.Vector3(x2, 0.42, z2)
  addBeam(g, lowLeft, lowRight, 0.11, C.paleStone, 6)
  for (let i = 0; i <= posts; i++) {
    const f = i / posts
    const x = x1 + (x2 - x1) * f, z = z1 + (z2 - z1) * f
    addBox(g, x, 0.15, z, 0.28, 0.95, 0.28, C.paleStone)
    addBox(g, x, 1.07, z, 0.42, 0.16, 0.42, C.paleStone)
  }
}

function addMetalRail(g: THREE.Group, x1: number, z1: number, x2: number, z2: number, posts = 5) {
  const color = 0x282b2a
  const angle = Math.atan2(-(z2 - z1), x2 - x1)
  const length = Math.hypot(x2 - x1, z2 - z1)
  addBox(g, (x1 + x2) / 2, 0.78, (z1 + z2) / 2, length, 0.09, 0.09, color, angle)
  addBox(g, (x1 + x2) / 2, 0.3, (z1 + z2) / 2, length, 0.07, 0.07, color, angle)
  for (let i = 0; i <= posts; i++) {
    const t = i / posts
    addBox(g, x1 + (x2 - x1) * t, 0.12, z1 + (z2 - z1) * t, 0.1, 0.82, 0.1, color)
  }
}

function addStonePaving(g: THREE.Group, x: number, z: number, w: number, d: number, lod: Lod, color = 0xb1b0a8) {
  addPlane(g, x, z, w, d, color, 0.055)
  if (lod !== 0) return
  const seamColor = 0x8f918d
  const tileW = 0.8, tileD = 0.65
  for (let px = x - w / 2 + tileW; px < x + w / 2; px += tileW) {
    addBox(g, px, 0.055, z, 0.035, 0.025, d, seamColor)
  }
  for (let pz = z - d / 2 + tileD; pz < z + d / 2; pz += tileD) {
    addBox(g, x, 0.055, pz, w, 0.025, 0.035, seamColor)
  }
}

function addTree(g: THREE.Group, x: number, z: number, scale = 1, lod: Lod = 0) {
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * scale, 0.34 * scale, 2.8 * scale, 7), material(C.bark))
  trunk.position.set(x, 1.4 * scale, z)
  trunk.castShadow = true
  g.add(trunk)
  const count = lod === 0 ? 3 : lod === 1 ? 2 : 1
  for (let i = 0; i < count; i++) {
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry((1.35 + (i % 2) * 0.25) * scale, lod === 0 ? 1 : 0), material(i % 2 ? C.green : C.lightGreen))
    crown.position.set(x + (i - (count - 1) / 2) * 0.7 * scale, (3.1 + (i % 2) * 0.62) * scale, z + ((i % 2) - 0.5) * 0.45 * scale)
    crown.scale.set(1, 0.92, 0.9)
    crown.castShadow = true
    g.add(crown)
  }
}

function addWalkup(g: THREE.Group, x: number, z: number, w: number, d: number, floors: number, color: number, lod: Lod) {
  const h = floors * 3.15
  addBox(g, x, 0, z, w, h, d, color)
  addBox(g, x, h - 0.18, z, w + 0.3, 0.24, d + 0.3, C.paleStone)
  if (lod === 2) {
    addGableRoof(g, x, h, z, w + 0.7, d + 0.7, 2.0, C.roofTile)
    return
  }
  for (let floor = 1; floor < floors; floor++) {
    const yy = floor * 3.15 + 0.55
    addBox(g, x, yy - 0.18, z + d / 2 + 0.28, w * 0.76, 0.18, 0.48, C.paleStone)
    for (let win = -1; win <= 1; win++) {
      const xx = x + win * w * 0.25
      addWindow(g, xx, yy + 0.25, z + d / 2 + 0.11, w * 0.17, 1.25, true, C.paleStone)
    }
    if (lod === 0 && floor % 2 === 1) {
      for (let ac = -1; ac <= 1; ac += 2) {
        addBox(g, x + ac * w * 0.34, yy - 0.7, z + d / 2 + 0.29, 0.62, 0.42, 0.28, C.metal)
      }
    }
  }
  addBox(g, x, 0.7, z + d / 2 + 0.2, w * 0.62, 1.4, 0.28, C.darkGlass)
  addBox(g, x, 2.05, z + d / 2 + 0.34, w * 0.78, 0.2, 0.26, C.roofRed)
  if (floors <= 3) addGableRoof(g, x, h, z, w + 0.8, d + 0.75, 1.65, C.roofTile)
}

function addRedBrickHouse(g: THREE.Group, x: number, z: number, w: number, d: number, floors: number, lod: Lod) {
  const h = floors * 3.2
  addBox(g, x, 0, z, w, h, d, C.redBrick)
  addBox(g, x, 0, z + d / 2 + 0.08, w + 0.25, 0.65, 0.2, C.paleStone)
  if (lod < 2) {
    for (let floor = 0; floor < floors; floor++) {
      const y = floor * 3.2 + 1.35
      const n = Math.max(2, Math.floor(w / 3.2))
      for (let i = 0; i < n; i++) {
        const xx = x - w / 2 + (i + 0.5) * w / n
        addWindow(g, xx, y, z + d / 2 + 0.08, Math.min(1.25, w / n * 0.46), 1.62, true, C.paleStone)
      }
    }
    if (lod === 0) {
      const awning = addBox(g, x, 3.0, z + d / 2 + 0.9, w * 0.92, 0.16, 1.55, C.roofGray)
      awning.rotation.x = -0.06
      for (let i = 0; i <= nFloorPosts(w); i++) {
        const px = x - w * 0.43 + (i * w * 0.86) / nFloorPosts(w)
        addBox(g, px, 0, z + d / 2 + 1.46, 0.22, 3.0, 0.22, C.paleStone)
      }
    }
  }
  addGableRoof(g, x, h, z, w + 0.85, d + 0.7, 2.0, C.roofTile)
}

function nFloorPosts(w: number) { return Math.max(2, Math.floor(w / 4.2)) }

function addStreet(g: THREE.Group, length = 70, width = 16) {
  addPlane(g, 0, 0, width, length, C.asphalt, 0.012)
  addBox(g, -width / 2 - 1.0, 0.02, 0, 2.0, 0.13, length, C.curb)
  addBox(g, width / 2 + 1.0, 0.02, 0, 2.0, 0.13, length, C.curb)
  addPlane(g, 0, 0, 0.16, length * 0.88, 0xc6b88f, 0.035)
  for (const z of [-length * 0.37, -length * 0.12, length * 0.12, length * 0.37]) {
    addBox(g, 0, 0.05, z, 0.14, 0.025, 1.8, 0xe4ded0)
  }
}

function buildXihu(lod: Lod) {
  const g = new THREE.Group()
  addStreet(g, 54, 10)
  addWalkup(g, -16, -7, 15, 20, 4, C.limewash, lod)
  addWalkup(g, 15, -12, 16, 19, 3, 0xd6d0c2, lod)
  addRedBrickHouse(g, -17, -28, 12, 13, 2, lod)
  if (lod < 2) {
    addTree(g, -10, 20, 0.86, lod)
    addTree(g, 10, 17, 0.92, lod)
    addBox(g, 3, 0, -5, 5, 0.9, 2.2, C.paleStone)
    addBox(g, 3, 0.9, -5, 4.3, 0.12, 1.8, C.roofRed)
  }
  return g
}

function buildYuanhe(lod: Lod) {
  const g = new THREE.Group()
  addPlane(g, 0, 0, 56, 48, 0xaaa598)
  addPlane(g, 0, 16, 48, 11, 0xc8c0b0, 0.04)
  let built = g.children.length
  function unit(id:string) {
    for (;built<g.children.length;built++)g.children[built].userData.heritagePart=id
  }
  // Former factory hall with a sawtooth clerestory rhythm.
  addBox(g, 0, 0, -5, 31, 8.2, 22, 0x918b82)
  addBox(g, 0, 0, 6.25, 30, 2.2, 0.34, C.darkBrick)
  if (lod < 2) {
    for (let i = 0; i < 9; i++) {
      const x = -13.2 + i * 3.3
      addWindow(g, x, 5.0, 6.28, 1.65, 2.2, true, C.paleStone)
      if (lod === 0) addBox(g, x, 1.7, 6.52, 2.15, 0.22, 0.12, C.roofRed)
    }
    for (let i = 0; i < 5; i++) {
      const z = -13 + i * 4.0
      addBox(g, -15.75, 4.0, z, 0.28, 7.7, 0.32, C.darkBrick)
    }
  }
  unit('yuanhe-mill')
  // Two narrower converted workshops frame a small public yard.
  for (const side of [-1, 1]) {
    const x = side * 20
    addBox(g, x, 0, -5, 9.5, 5.5, 20, side < 0 ? 0xb7a99b : 0xa69a8d)
    addGableRoof(g, x, 5.5, -5, 10.4, 21, 2.2, C.roofGray)
    if (lod < 2) {
      for (const z of [-11, -6, -1, 4]) addBox(g, x, 2.2, z, 8.0, 2.1, 0.15, C.darkGlass)
    }
    unit(side < 0 ? 'yuanhe-west' : 'yuanhe-east')
  }
  // Brick chimney and capped remnant silo are strong vertical industrial forms.
  addBox(g, -13.4, 0, -10, 3.1, 17.0, 3.1, C.darkBrick)
  addBox(g, -13.4, 15.7, -10, 4.3, 0.85, 4.3, C.redBrick)
  if (lod === 0) {
    for (let y = 3.2; y < 15; y += 3.0) addBox(g, -13.4, y, -8.37, 3.2, 0.28, 0.2, C.paleStone)
  }
  unit('yuanhe-stack')
  if (lod === 0) {
    const silo = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.2, 9, 16), material(0xaaa59b))
    silo.position.set(13.5, 4.5, -13)
    g.add(silo)
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.1, 0.45, 16), material(C.roofGray))
    cap.position.set(13.5, 9.15, -13)
    g.add(cap)
    unit('yuanhe-silo')
    addTree(g, 16, 15, 0.72, lod)
  } else {
    const silo = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.2, 9, 8), material(0xaaa59b))
    silo.position.set(13.5, 4.5, -13)
    g.add(silo)
    unit('yuanhe-silo')
  }
  return g
}

// Six separate shops formerly occupied the same local row. Both shop
// fronts now face the measured direction of 新门街, leaving the road clear.
const xinmen=siteFrame(-4.32,5.46,Math.atan2(77.05,97.34))
const shopOffsets=[-15,0,15]
// The original area also draws the opposite carriageway (region:1)
// about seven metres to the north of the traced southbound axis.
const northSetback=7.35,southSetback=.75
function buildHaibin(lod: Lod) {
  const g=new THREE.Group(),street=xinmen.attach(g)
  const colors=[C.limewash,0xd1c6b8,0xbca99a]
  for(const side of [-1,1]){
    const row=siteFrame(0,side===1?-southSetback:-northSetback,side===1?Math.PI:0).attach(street)
    addPlane(row,0,-6.85,47,3.6,C.curb,.078)
    shopOffsets.forEach((x,i)=>{
      if(side<0)addWalkup(row,x,-18,12.7,18,i===1?5:4,colors[i],lod)
      else addWalkup(row,x,-17.6,12.2,17.2,i===2?5:4,colors[(i+1)%3],lod)
    })
    if(lod<2)addTree(row,-23,-7.65,.83,lod)
  }
  if(lod<2){
    addBox(street,0,0,30,9.5,3.5,3.2,0xb7a58d)
    addBox(street,0,3.35,30,10.2,.28,3.8,C.roofGray)
  }
  return g
}

function addTempleHall(g: THREE.Group, x: number, z: number, w: number, d: number, wallH: number, roofRise: number, lod: Lod, tier = 1) {
  addBox(g, x, 0, z, w + 3.4, 0.9, d + 3.4, C.paleStone)
  addBox(g, x, 0.9, z, w + 0.4, 0.65, d + 0.4, 0xa89a87)
  addBox(g, x, 1.55, z, w, wallH - 1.55, d, tier === 2 ? 0x87352f : 0xd6c9b7)
  addBox(g, x, wallH - 0.44, z, w + 0.6, 0.3, d + 0.6, C.shrineRed)
  const colCount = Math.max(5, Math.round(w / 4.4))
  const front = z + d / 2 + 0.18
  for (let i = 0; i < colCount; i++) {
    const px = x - w / 2 + 1.2 + (i * (w - 2.4)) / (colCount - 1)
    for (const side of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, wallH - 0.7, lod === 0 ? 10 : 6), material(C.shrineRed))
      p.position.set(px, (wallH + 0.75) / 2, z + side * (d / 2 + 0.14))
      p.castShadow = true
      g.add(p)
    }
    if (i > 0 && i < colCount - 1) {
      const central = i === Math.floor(colCount / 2)
      if (tier === 2 && central) continue
      const winW = tier === 2 ? 2.3 : 1.5
      const winH = tier === 2 ? 2.2 : 1.8
      const winY = tier === 2 ? 5.4 : 4.2
      if (lod < 2) addLattice(g, px, winY, front, winW, winH, C.paleStone, C.darkGlass)
      else addBox(g, px, winY, front, winW, winH, 0.15, C.darkGlass)
      if (lod === 0) {
        addBox(g, px, wallH - 0.9, front + 0.12, 1.25, 0.25, 0.42, C.gold)
        addBox(g, px, 3.2, front + 0.12, 0.62, 0.18, 0.2, C.shrineRed)
      }
    }
  }
  if (tier === 2) {
    addTraditionalDoor(g, x, 1.58, front + 0.02, 4.8, 3.5)
    addSign(g, '天后殿', x, wallH - 2.45, front + 0.42, 8.2, 1.65)
  }
  addBox(g, x, wallH - 0.2, z + d / 2 + 0.62, w + 4.6, 0.3, 0.9, C.roofGray)
  addBox(g, x, wallH - 0.2, z - d / 2 - 0.62, w + 4.6, 0.3, 0.9, C.roofGray)
  addBox(g, x - w / 2 - 0.62, wallH - 0.2, z, 0.9, 0.3, d + 4.6, C.roofGray)
  addBox(g, x + w / 2 + 0.62, wallH - 0.2, z, 0.9, 0.3, d + 4.6, C.roofGray)
  // Exposed bracket rhythm and fascia bands distinguish the timber hall from a plain wall box.
  for (let i = 0; i < colCount; i++) {
    const px = x - w / 2 + 1.2 + (i * (w - 2.4)) / (colCount - 1)
    addBox(g, px, wallH - 0.8, front + 0.36, 0.92, 0.24, 0.8, C.shrineRed)
    addBox(g, px, wallH - 0.55, front + 0.54, 0.58, 0.2, 0.44, C.gold)
  }
  addHipRoof(g, x, wallH, z, w + 5.2, d + 5.0, roofRise, C.roofTile, tier === 2 ? 1.0 : 0.55)
  if (tier === 2) {
    const upperY = wallH + roofRise * 0.42
    addBox(g, x, wallH + 0.3, z, w * 0.42, 1.2, d * 0.36, C.shrineRed)
    addHipRoof(g, x, upperY, z, w * 0.76, d * 0.72, roofRise * 0.72, C.roofTile, 0.65)
    for (const side of [-1, 1]) {
      addBeam(g, new THREE.Vector3(x - w * 0.44, wallH + roofRise * 0.12, z + side * (d / 2 + 1.2)), new THREE.Vector3(x + w * 0.44, wallH + roofRise * 0.12, z + side * (d / 2 + 1.2)), 0.11, C.gold)
    }
    if (lod === 0) {
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.48, 8, 6), material(C.gold, 0.52))
      finial.position.set(x, upperY + roofRise * 0.72 + 0.38, z)
      g.add(finial)
      for (const side of [-1, 1]) {
        const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 0.45, 8), material(C.gold, 0.54))
        bell.position.set(x + side * w * 0.3, wallH + roofRise + 0.8, z)
        g.add(bell)
      }
    }
  }
}

function buildTianhou(lod: Lod) {
  const g = new THREE.Group()
  addPlane(g, 0, 0, 66, 78, 0xb7ad98)
  addStonePaving(g, 0, 12.4, 22, 12, lod, 0xb5b6b1)
  addPlane(g, 0, 1, 8.4, 63, 0xb8b8b2, 0.045)
  for (let z = 28; z > -28; z -= 5.4) addBox(g, 0, 0.05, z, 6.6, 0.06, 2.6, 0xacaea9)
  // Yard walls preserve an open south-facing entrance and longitudinal court.
  addBox(g, -25, 0, -9, 1.0, 2.1, 48, C.paleStone)
  addBox(g, 25, 0, -9, 1.0, 2.1, 48, C.paleStone)
  addBox(g, 0, 0, -33, 51, 2.3, 1.0, C.paleStone)
  addBox(g, -15.5, 0, 12, 20, 2.4, 0.9, C.paleStone)
  addBox(g, 15.5, 0, 12, 20, 2.4, 0.9, C.paleStone)
  // Keep paths, paving, landscaping and the collision survey independent.
  // Tag the original renderables so one building can stream in at a time.
  let start = g.children.length
  function part(id:string) {
    for (; start < g.children.length; start++) g.children[start].userData.heritagePart = id
  }
  // Entrance gate, open between the two red piers.
  addBox(g, -8.2, 0, 12, 0.7, 4.6, 0.7, C.shrineRed)
  addBox(g, 8.2, 0, 12, 0.7, 4.6, 0.7, C.shrineRed)
  addBox(g, 0, 4.35, 12, 18.0, 0.7, 2.0, C.shrineRed)
  addHipRoof(g, 0, 4.9, 12, 20.5, 5.0, 2.2, C.roofTile, 0.7)
  addSign(g, '天后宫', 0, 4.9, 13.16, 6.7, 1.45)
  part('tianhou-gate')
  addBox(g, 0, 0, 15.0, 15.5, 0.28, 4.0, C.paleStone)
  addBox(g, 0, 0.28, 13.7, 13.5, 0.24, 2.2, 0xe2d8c4)
  addStoneRail(g, -8.8, 16.9, -8.8, 12.2, 4)
  addStoneRail(g, 8.8, 16.9, 8.8, 12.2, 4)
  start = g.children.length
  addTempleHall(g, 0, -3.8, 31, 19, 8.1, 4.7, lod, 2)
  part('tianhou-main')
  addTempleHall(g, 0, -22.0, 27, 15, 7.2, 3.8, lod, 1)
  part('tianhou-rear')
  if (lod < 2) {
    for (const x of [-10, 10]) addRoundLantern(g, x, 7.7, 6.45, 0.82)
    part('tianhou-main')
    for (const side of [-1, 1]) {
      start = g.children.length
      const wing = side < 0 ? 'tianhou-west' : 'tianhou-east'
      addTempleHall(g, side * 18.5, -9, 10, 25, 5.5, 2.8, lod, 1)
      part(wing)
      addBox(g, side * 12.5, 0, 17.5, 0.7, 1.0, 7.8, C.paleStone)
      addBox(g, side * 12.5, 1.0, 17.5, 0.3, 1.2, 0.32, C.shrineRed)
      start = g.children.length
      addRoundLantern(g, side * 18.5, 5.05, 3.65, 0.65)
      part(wing)
    }
    // A small stone incense vessel and lotus-shaped base make the court readable at walking scale.
    start = g.children.length
    const burner = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 1.0, 1.15, 10), material(0x82776a))
    burner.position.set(0, 0.62, 9.2)
    g.add(burner)
    const burnerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.72, 0.3, 10), material(C.paleStone))
    burnerCap.position.set(0, 1.35, 9.2)
    g.add(burnerCap)
    part('tianhou-burner')
    if (lod === 0) {
      for (const x of [-21, 21]) addTree(g, x, 20, 0.78, lod)
      for (const x of [-19, 19]) {
        addBox(g, x, 0.85, 1, 3.0, 0.12, 0.85, C.roofRed)
        addBox(g, x, 1.0, 1, 0.18, 2.1, 0.18, C.gold)
      }
    }
  }
  return g
}

function addStoneWall(g: THREE.Group, pts: Array<[number, number]>, h = 1.2, depth = 1.2, color = C.stone) {
  for (let i = 1; i < pts.length; i++) {
    const [x1, z1] = pts[i - 1], [x2, z2] = pts[i]
    const dx = x2 - x1, dz = z2 - z1
    const len = Math.hypot(dx, dz)
    const m = addBox(g, (x1 + x2) / 2, 0, (z1 + z2) / 2, len, h, depth, color, Math.atan2(-dz, dx))
    m.receiveShadow = true
  }
}

function buildDeji(lod: Lod) {
  const g = new THREE.Group()
  addPlane(g, 0, 0, 50, 44, 0xb9b8b1)
  addStonePaving(g, 0, 17.1, 34, 8, lod, 0xb2b1aa)
  const archaeology = g.children.length
  // Excavated enclosure traces. The passage stays clear from the south landing.
  addPlane(g, -3, -1, 30, 15, 0x9a927f, 0.055)
  addPlane(g, -3, -1, 23, 8, 0x766f63, 0.082)
  addStoneWall(g, [[-19, 7], [-17, 2], [-16, -10], [-8, -13]], 1.25, 1.3)
  addStoneWall(g, [[-8, -13], [9, -13], [18, -9], [19, 5]], 1.25, 1.3)
  addStoneWall(g, [[-18, 5], [-11, 5]], 1.5, 1.5)
  addStoneWall(g, [[-5, 5], [5, 5], [11, 9]], 1.5, 1.5)
  // Two low gate piers and a bridge of stone slabs imply the old passage.
  for (const x of [-6.2, 6.2]) {
    addBox(g, x, 0, 5, 3.0, 2.1, 3.5, 0x8f8879)
    addBox(g, x, 2.05, 5, 3.7, 0.35, 4.0, C.paleStone)
  }
  addBox(g, 0, 0.16, 8.1, 10.8, 0.28, 5.1, 0xa39b8e)
  if (lod < 2) {
    // Surrounding plaza rail context from a frame with an uncertain exact position.
    addMetalRail(g, 21.5, -10, 21.5, 8, 5)
    for (let i = 0; i < 7; i++) {
      const x = -9 + i * 3
      addBox(g, x, 1.38, -13, 2.7, 0.16, 1.5, C.paleStone)
    }
    for (const x of [-19.0, 19.0]) {
      addBox(g, x, 1.35, -1.0, 0.55, 2.7, 0.55, C.paleStone)
      addBox(g, x, 2.8, -1.0, 0.8, 0.18, 0.8, C.stone)
    }
    addBox(g, 0, 0.65, 15.5, 9, 1.3, 0.24, 0xaaa18f)
    for (const child of g.children.slice(archaeology)) child.userData.heritagePart = 'deji'
    if (lod === 0) {
      for (const x of [-20, 20]) addTree(g, x, 18, 0.7, lod)
      for (const x of [-4, 0, 4]) addBox(g, x, 0.2, 8.0, 0.18, 0.12, 5.3, 0xb9ae97)
      for (const child of g.children.slice(-3)) child.userData.heritagePart = 'deji'
    }
  } else for (const child of g.children.slice(archaeology)) child.userData.heritagePart = 'deji'
  return g
}

function buildJiangnan(lod: Lod) {
  const g = new THREE.Group()
  addStreet(g, 56, 11)
  addRedBrickHouse(g, -15, -3, 12, 15, 2, lod)
  addRedBrickHouse(g, 15, -4, 13, 16, 2, lod)
  addWalkup(g, -14, -25, 13, 15, 4, 0xd8d1c5, lod)
  addBox(g, 0, 0, -21, 7, 2.4, 11, 0x9d9385)
  addGableRoof(g, 0, 2.4, -21, 8, 12, 2.4, C.roofTile)
  if (lod < 2) {
    addBox(g, 0, 2.0, -12, 8.5, 0.25, 0.22, C.paleStone)
    addBox(g, 0, 0, 17, 13, 0.7, 3.4, 0xc0b29a)
    for (const x of [-23, 23]) addTree(g, x, 19, 0.9, lod)
    if (lod === 0) {
      for (const x of [-19, 19]) addBox(g, x, 0, -3, 0.5, 1.8, 5, C.paleStone)
      addBox(g, -15, 1.5, 4.65, 8.0, 0.18, 0.35, C.gold)
    }
  }
  return g
}

function buildFuqiao(lod: Lod) {
  const g = new THREE.Group()
  addStreet(g, 62, 16)
  addRedBrickHouse(g, -19, -5, 13, 17, 2, lod)
  addWalkup(g, 17, -4, 16, 18, 4, 0xd5cfc3, lod)
  addBox(g, 0, 0, -23, 8, 4.5, 9, 0xb8ad9c)
  addBox(g, 0, 4.4, -23, 9, 0.25, 9.8, C.roofGray)
  if (lod < 2) {
    addPlane(g, -24, 16, 14, 10, 0x789169, 0.05)
    addPlane(g, 23, 16, 14, 10, 0x789169, 0.05)
    for (const x of [-26, -22, 21, 25]) addTree(g, x, 17, 0.76, lod)
    for (let i = 0; i < 6; i++) {
      const x = -3 + i * 1.2
      addBox(g, x, 4.3, -18.4, 0.45, 0.85, 0.45, C.paleStone)
    }
    addBox(g, -10, 0, 20, 8, 0.85, 3, 0xa69b89)
  }
  return g
}

function buildJinlong(lod: Lod) {
  const g = new THREE.Group()
  addStreet(g, 58, 14)
  // Two low workshop bays use broad roof spans and high-set light openings.
  for (const side of [-1, 1]) {
    const x = side * 17
    addBox(g, x, 0, -5, 18, 7.0, 20, side < 0 ? 0xa5988b : 0xb8a79a)
    addGableRoof(g, x, 7, -5, 19.0, 21.5, 3.0, C.roofGray)
    addBox(g, x, 0.2, 5.05, 12.5, 3.6, 0.28, C.darkGlass)
    if (lod < 2) {
      for (let i = 0; i < 5; i++) {
        const xx = x - 7.2 + i * 3.6
        addWindow(g, xx, 5.2, 5.18, 2.1, 1.25, true, C.paleStone)
      }
      addBox(g, x, 0, 6.2, 14.2, 0.3, 2.7, C.metal)
    }
  }
  addWalkup(g, 0, -17, 12, 11, 4, 0xd8d0c3, lod)
  if (lod < 2) {
    addBox(g, 0, 0, 14, 13, 0.65, 3.0, C.paleStone)
    addTree(g, 27, 16, 0.76, lod)
    addTree(g, -27, 17, 0.82, lod)
  }
  return g
}

function buildChangtai(lod: Lod) {
  const g = new THREE.Group()
  const lane=siteFrame(2.81,0,-.0628).attach(g)
  addStreet(lane,44,6)
  const workshop=siteFrame(-18,20,0).attach(g)
  addRedBrickHouse(g, -17, -8, 13, 16, 2, lod)
  addRedBrickHouse(g, 17, -12, 11, 14, 2, lod)
  addBox(workshop, 0, 0, -7, 15, 5.6, 15, 0xa69f94)
  addGableRoof(workshop, 0, 5.6, -7, 16.5, 16.3, 2.2, 0x777b7a)
  addBox(workshop, 0, 0, 0.8, 10.5, 3.5, 0.35, C.darkGlass)
  if (lod < 2) {
    addPlane(g, -26, -20, 15, 11, 0x7e9865, 0.04)
    addPlane(g, 26, -20, 15, 11, 0x7e9865, 0.04)
    for (const x of [-30, 23]) addTree(g, x, 18, 0.77, lod)
    if (lod === 0) {
      for (let i = 0; i < 4; i++) addBox(workshop, -5.3 + i * 3.5, 1.3, 0.99, 0.15, 2.6, 0.2, C.paleStone)
      addBox(workshop, 0, 3.6, 1.1, 12.0, 0.2, 0.25, C.roofRed)
    }
  }
  return g
}

function buildHightech(lod: Lod) {
  const g = new THREE.Group()
  addPlane(g, 0, 0, 78, 74, 0xb8b9ad)
  addPlane(g, 0, 19, 62, 12, C.asphalt, 0.035)
  addPlane(g, 0, -16, 49, 13, 0x87937b, 0.04)
  // Three separate wings and a service pavilion create a small campus rather than a single tower.
  const blocks = [
    { x: -21, z: -5, w: 20, d: 29, h: 19, col: 0xd5d7d1 },
    { x: 0, z: -7, w: 17, d: 25, h: 22, col: 0xe2e1da },
    { x: 21, z: -4, w: 20, d: 31, h: 18, col: 0xc8cfcc },
  ]
  for (const b of blocks) {
    addBox(g, b.x, 0, b.z, b.w, b.h, b.d, b.col)
    addBox(g, b.x, b.h - 0.25, b.z, b.w + 0.5, 0.35, b.d + 0.5, C.roofGray)
    if (lod < 2) {
      const floors = Math.round(b.h / 3.2)
      for (let floor = 0; floor < floors; floor++) {
        const yy = floor * (b.h / floors) + 0.62
        addBox(g, b.x, yy, b.z + b.d / 2 + 0.1, b.w * 0.88, 1.48, 0.16, C.glass)
        addBox(g, b.x, yy + 0.78, b.z + b.d / 2 + 0.2, b.w * 0.92, 0.12, 0.18, C.paleStone)
      }
      for (const side of [-1, 1]) {
        addBox(g, b.x + side * (b.w / 2 - 0.7), b.h / 2, b.z + b.d / 2 + 0.23, 0.2, b.h - 1.6, 0.18, 0xaeb8b5)
      }
    }
  }
  addBox(g, 0, 0, 15, 20, 5.2, 8, 0xe4e1d8)
  addBox(g, 0, 5.0, 15, 21, 0.42, 8.8, C.roofGray)
  if (lod < 2) {
    addPlane(g, -8, -16, 12, 9, 0x91a17d, 0.075)
    addPlane(g, 8, -16, 12, 9, 0x91a17d, 0.075)
    for (const x of [-28, -9, 10, 29]) addTree(g, x, 20, 0.83, lod)
    if (lod === 0) {
      for (let i = 0; i < 8; i++) addBox(g, -23 + i * 6.5, 0.18, -16, 4.8, 0.14, 1.8, 0x5e696b)
      addBox(g, 0, 4.5, 19.2, 7.2, 0.3, 0.2, C.glass)
    }
  }
  return g
}

const blockers: Record<string, Rect[]> = {
  'lc-kaiyuan-xihu': [[-23.5,-17,-8.5,3.5],[7,-21.5,23,-1.5],[-23,-35,-11,-20],[.5,-6.1,5.5,-3.9]],
  'lc-lizhong-yuanhe': [[-15, -17, 15, 6], [-25, -15, -15, 5], [15, -15, 25, 5], [-16, 7, -4, 14], [4, 7, 16, 14]],
  'lc-haibin-xinmen': [...shopOffsets.flatMap((x):Rect[]=>[
    [x-6.35,-27-northSetback,x+6.35,-8.55-northSetback],
    [x-6.1,8.55-southSetback,x+6.1,26.2-southSetback]
  ]),[-4.75,28.4,4.75,31.6]],
  'lc-linjiang-tianhou': [[-16, -14, 16, 6], [-24, -20, -14, 4], [14, -20, 24, 4], [-24, -33, 24, -27], [-24, 6, -9, 7], [9, 6, 24, 7], [-9.1, 12.0, -8.5, 17.2], [8.5, 12.0, 9.1, 17.2]],
  'lc-linjiang-deji': [[-20, -14, -11, 6], [-8, -14, 8, -12], [11, -12, 20, 5], [-8, 4, -4, 6], [4, 4, 8, 6], [21.0, -10.5, 22.0, 8.5]],
  'lc-jiangnan-south': [[-23, -14, -8, 6], [8, -14, 23, 6], [-21, -33, -8, -18], [-7, -27, 7, -17]],
  'lc-fuqiao-community': [[-26, -15, -11, 7], [9, -15, 25, 7], [-4, -28, 4, -17]],
  'lc-jinlong-industry': [[-27, -16, -7, 6], [7, -16, 27, 6], [-7, -24, 7, -20]],
  'lc-changtai-xiantang': [[-24,-18,-10,4],[10,-20,23,-3],[-26,5,-10,21.3]],
  'lc-hightech-nanhuan': [[-32, -23, -11, 9], [-9, -23, 9, 8], [11, -23, 32, 9], [-9, 10, 9, 19]],
}

export function build(id: string, lod: Lod): THREE.Group {
  switch (id) {
    case 'lc-kaiyuan-xihu': return buildXihu(lod)
    case 'lc-lizhong-yuanhe': return buildYuanhe(lod)
    case 'lc-haibin-xinmen': return buildHaibin(lod)
    case 'lc-linjiang-tianhou': return buildTianhou(lod)
    case 'lc-linjiang-deji': return buildDeji(lod)
    case 'lc-jiangnan-south': return buildJiangnan(lod)
    case 'lc-fuqiao-community': return buildFuqiao(lod)
    case 'lc-jinlong-industry': return buildJinlong(lod)
    case 'lc-changtai-xiantang': return buildChangtai(lod)
    case 'lc-hightech-nanhuan': return buildHightech(lod)
    default: {
      const g = new THREE.Group()
      g.name = `lc-missing:${id}`
      return g
    }
  }
}

export function blocked(id: string, u: number, v: number): boolean {
  if(id==='lc-haibin-xinmen')[u,v]=xinmen.local(u,v)
  const rects = blockers[id]
  if (!rects) return false
  return rects.some(([x1, z1, x2, z2]) => u >= x1 && u <= x2 && v >= z1 && v <= z2)
}

