import {siteFrame} from '../../src/siteFrame'
import * as THREE from 'three'

export type LOD = 0 | 1 | 2
type Rect = [number, number, number, number]
type SceneBuilder = (root: THREE.Group, lod: LOD) => void

const mat = (color: number, roughness = 0.9, metalness = 0): THREE.MeshStandardMaterial =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness })

const C = {
  asphalt: mat(0x626765), paving: mat(0xa5a49a), concrete: mat(0xb4b6b2),
  stone: mat(0xaaa99d), darkStone: mat(0x686f70), redBrick: mat(0xa94f3d),
  paleWall: mat(0xe7ded0), whiteStone: mat(0xd8d4c9), tile: mat(0x555a5b),
  oldTile: mat(0x454d50), timber: mat(0x65483b), water: mat(0x4d9298, 0.45),
  deepWater: mat(0x387986, 0.42), green: mat(0x59725c), grass: mat(0x73835e),
  glass: mat(0x8eb9bb, 0.25, 0.06), steel: mat(0x677a80, 0.62, 0.24),
  roofGrey: mat(0x8b8880), blue: mat(0x4c707d), white: mat(0xf0ece1),
  black: mat(0x292e30), yellow: mat(0xd7b85d), sand: mat(0xe5d29d),
  portRed: mat(0x9e4436), orange: mat(0xd66c36, 0.78), warehouse: mat(0xc8c5bb),
}

function addMesh(root: THREE.Group, geometry: THREE.BufferGeometry, material: THREE.Material,
  x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.set(x, y, z)
  mesh.rotation.set(rx, ry, rz)
  mesh.castShadow = true
  mesh.receiveShadow = true
  root.add(mesh)
  return mesh
}

function box(root: THREE.Group, x: number, y: number, z: number,
  w: number, h: number, d: number, material: THREE.Material,
  rx = 0, ry = 0, rz = 0): THREE.Mesh {
  return addMesh(root, new THREE.BoxGeometry(w, h, d), material, x, y, z, rx, ry, rz)
}

function cylinder(root: THREE.Group, x: number, y: number, z: number,
  top: number, bottom: number, height: number, material: THREE.Material,
  sides = 8, rx = 0, ry = 0): THREE.Mesh {
  return addMesh(root, new THREE.CylinderGeometry(top, bottom, height, sides), material,
    x, y, z, rx, ry)
}

function plane(root: THREE.Group, x: number, z: number, w: number, d: number,
  material: THREE.Material, y = 0): THREE.Mesh {
  return addMesh(root, new THREE.PlaneGeometry(w, d), material, x, y, z, -Math.PI / 2)
}

function polygonXZ(root: THREE.Group, points: Array<[number, number]>, y: number,
  material: THREE.Material): THREE.Mesh {
  const shape = new THREE.Shape()
  points.forEach(([x, z], i) => i === 0 ? shape.moveTo(x, -z) : shape.lineTo(x, -z))
  shape.closePath()
  const geometry = new THREE.ShapeGeometry(shape)
  return addMesh(root, geometry, material, 0, y, 0, -Math.PI / 2)
}

function bridgePavers(root: THREE.Group, lod: LOD, width = 4.4, length = 68): number {
  if (lod === 2) return 0
  const positions: number[] = []
  const colors: number[] = []
  const startX = -width / 2
  const endX = width / 2
  const startZ = -length / 2
  const endZ = length / 2
  const lengthMin = lod === 0 ? 1.15 : 2.1
  const lengthRange = lod === 0 ? 0.95 : 1.45
  const widthMin = lod === 0 ? 0.45 : 0.7
  const widthRange = lod === 0 ? 0.38 : 0.5
  const gap = lod === 0 ? 0.025 : 0.045
  const palette = [0xb6b7b1, 0xc0c0b9, 0xadafaa, 0xbabbb5]
  let blockCount = 0
  const random01 = (a: number, b: number, salt: number): number => {
    const value = Math.sin((a + 1) * 127.1 + (b + 3) * 311.7 + salt * 74.7) * 43758.5453
    return value - Math.floor(value)
  }
  let column = 0
  let x = startX
  while (x < endX - 1e-5) {
    const tileWidth = Math.min(endX - x, widthMin + random01(column, 0, 2) * widthRange)
    let z = startZ
    let row = 0
    const firstCourse = random01(column, 0, 5) * lengthRange
    while (z < endZ - 1e-5) {
      const tileLength = lengthMin + (row === 0 ? firstCourse : random01(column, row, 1) * lengthRange)
      const x0 = x + gap * 0.5
      const x1 = Math.min(endX, x + tileWidth) - gap * 0.5
      const z0 = z + gap * 0.5
      const z1 = Math.min(endZ, z + tileLength) - gap * 0.5
      if (x1 > x0 && z1 > z0) {
        const color = new THREE.Color(palette[Math.floor(random01(column, row, 3) * palette.length)])
        const vertex = (vx: number, vz: number): void => {
          positions.push(vx, 1.6205, vz)
          colors.push(color.r, color.g, color.b)
        }
        vertex(x0, z0); vertex(x0, z1); vertex(x1, z1)
        vertex(x0, z0); vertex(x1, z1); vertex(x1, z0)
        blockCount++
      }
      z += tileLength
      row++
    }
    x += tileWidth
    column++
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  const mesh = addMesh(root, geometry,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.98 }))
  mesh.name = 'bridge-long-stone-pavers'
  mesh.userData.blockCount = blockCount
  return blockCount
}

function beam(root: THREE.Group, a: [number, number, number], b: [number, number, number],
  width: number, material: THREE.Material): THREE.Mesh {
  const start = new THREE.Vector3(...a)
  const end = new THREE.Vector3(...b)
  const delta = new THREE.Vector3().subVectors(end, start)
  const mesh = addMesh(root, new THREE.BoxGeometry(width, delta.length(), width), material,
    (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize())
  return mesh
}

function shoreSegment(root: THREE.Group, a: [number, number], b: [number, number],
  width: number, height: number, y: number, material: THREE.Material): THREE.Mesh {
  const dx = b[0] - a[0]
  const dz = b[1] - a[1]
  const length = Math.hypot(dx, dz)
  const angle = Math.atan2(-dz, dx)
  return box(root, (a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2,
    length, height, width, material, 0, angle)
}

function gableHouse(root: THREE.Group, x: number, z: number, w: number, d: number,
  wallH: number, ridgeH: number, wallMat: THREE.Material, roofMat: THREE.Material,
  detail = true, angle = 0): void {
  const house = new THREE.Group()
  house.position.set(x, 0, z)
  house.rotation.y = angle
  root.add(house)
  box(house, 0, 0.34, 0, w + 1, 0.68, d + 1, C.darkStone)
  box(house, 0, 0.34 + wallH / 2, 0, w, wallH, d, wallMat)
  const tri = new THREE.Shape()
  tri.moveTo(-w / 2, wallH)
  tri.lineTo(w / 2, wallH)
  tri.lineTo(0, wallH + ridgeH)
  tri.closePath()
  const gable = new THREE.ShapeGeometry(tri)
  addMesh(house, gable, wallMat, 0, 0.34, d / 2 + 0.006)
  addMesh(house, gable, wallMat, 0, 0.34, -d / 2 - 0.006, 0, Math.PI, 0)
  const slopeLen = Math.hypot(w / 2 + 0.65, ridgeH)
  const pitch = Math.atan2(ridgeH, w / 2 + 0.65)
  box(house, -w / 4 - 0.23, 0.34 + wallH + ridgeH / 2, 0,
    slopeLen, 0.42, d + 1.5, roofMat, 0, 0, -pitch)
  box(house, w / 4 + 0.23, 0.34 + wallH + ridgeH / 2, 0,
    slopeLen, 0.42, d + 1.5, roofMat, 0, 0, pitch)
  cylinder(house, 0, 0.34 + wallH + ridgeH + 0.12, 0, 0.16, 0.16,
    d + 1.5, C.tile, 6, Math.PI / 2)
  if (!detail) return
  const floors = Math.max(1, Math.floor(wallH / 3.2))
  for (let floor = 0; floor < floors; floor++) {
    const yy = 0.78 + floor * 3.1
    const count = Math.max(2, Math.floor(w / 2.5))
    for (let j = 0; j < count; j++) {
      const xx = -w / 2 + (j + 0.5) * w / count
      if (floor === 0 && Math.abs(xx) < 1.1) {
        box(house, xx, yy + 0.7, d / 2 + 0.03, 1.65, 1.8, 0.09, C.timber)
        continue
      }
      box(house, xx, yy + 0.7, d / 2 + 0.035, 0.72, 1.1, 0.1, C.black)
      box(house, xx, yy + 0.7, d / 2 + 0.095, 0.94, 0.12, 0.08, C.whiteStone)
    }
  }
  for (const side of [-1, 1]) {
    box(house, side * (w / 2 + 0.12), 0.8, 0, 0.22, 0.95, d + 0.2, C.whiteStone)
  }
}

function shed(root: THREE.Group, x: number, z: number, w: number, d: number,
  wallH: number, eaveH: number, wallMat: THREE.Material, roofMat: THREE.Material,
  bays = 3, skylights = true): void {
  box(root, x, 0.25, z, w + 1.4, 0.5, d + 1.4, C.concrete)
  box(root, x, 0.4 + wallH / 2, z, w, wallH, d, wallMat)
  const pitch = Math.atan2(eaveH, w / 2)
  const slope = Math.hypot(w / 2 + 0.4, eaveH)
  box(root, x - w / 4, 0.4 + wallH + eaveH / 2, z,
    slope, 0.38, d + 0.8, roofMat, 0, 0, -pitch)
  box(root, x + w / 4, 0.4 + wallH + eaveH / 2, z,
    slope, 0.38, d + 0.8, roofMat, 0, 0, pitch)
  for (let i = 0; i <= bays; i++) {
    const xx = x - w / 2 + i * w / bays
    box(root, xx, 0.4 + wallH / 2, z + d / 2 + 0.08,
      0.24, wallH, 0.18, C.steel)
  }
  if (skylights) {
    for (let i = 0; i < bays; i++) {
      const xx = x - w / 2 + (i + 0.5) * w / bays
      box(root, xx, 0.4 + wallH + eaveH * 0.8, z,
        0.7, 0.13, d * 0.72, C.glass)
    }
  }
  box(root, x, 1.1, z + d / 2 + 0.12, w * 0.66, 1.8, 0.2, C.black)
}

function tree(root: THREE.Group, x: number, z: number, scale = 1): void {
  cylinder(root, x, 1.4 * scale, z, 0.22 * scale, 0.32 * scale,
    2.8 * scale, C.timber, 7)
  const crown = addMesh(root, new THREE.IcosahedronGeometry(1, 1), C.green,
    x, 3.5 * scale, z)
  crown.scale.set(1.6 * scale, 1.45 * scale, 1.55 * scale)
}

function placeSceneBase(root: THREE.Group, width: number, depth: number,
  ground = C.paving): void {
  plane(root, 0, 0, width, depth, ground, 0)
}

function kiln(root: THREE.Group, lod: LOD): void {
  plane(root, 0, 0, 72, 60, C.green, 0)
  // The rising cut-earth slope is an explicit quadrilateral, so its incline reads at every LOD.
  const slopeGeo = new THREE.BufferGeometry()
  slopeGeo.setAttribute('position', new THREE.Float32BufferAttribute([
    -34, 0, 29, 34, 0, 29, 34, 13, -27, -34, 13, -27,
  ], 3))
  slopeGeo.setIndex([0, 1, 2, 0, 2, 3])
  slopeGeo.computeVertexNormals()
  addMesh(root, slopeGeo, mat(0x897957))
  const kilnStart = root.children.length
  const runs = lod === 0 ? 4 : lod === 1 ? 3 : 2
  for (let r = 0; r < runs; r++) {
    const x = -22 + r * 14.5
    const zLow = 22 - (r % 2) * 3
    const zHigh = -20 + (r % 2) * 2
    const yLow = (29 - zLow) * 13 / 56 + 0.5
    const yHigh = (29 - zHigh) * 13 / 56 + 0.5
    beam(root, [x, yLow + 0.8, zLow], [x + (r % 2 ? 2.5 : -2), yHigh + 1.2, zHigh], 2.7, C.redBrick)
    beam(root, [x - 1.7, yLow + 0.5, zLow], [x - 1.7 + (r % 2 ? 2.5 : -2), yHigh + 0.8, zHigh], 0.45, C.darkStone)
    beam(root, [x + 1.7, yLow + 0.5, zLow], [x + 1.7 + (r % 2 ? 2.5 : -2), yHigh + 0.8, zHigh], 0.45, C.darkStone)
    const openings = lod === 0 ? 9 : lod === 1 ? 5 : 3
    for (let i = 0; i < openings; i++) {
      const t = (i + 0.5) / openings
      const px = x + (r % 2 ? 2.5 : -2) * t
      const pz = zLow + (zHigh - zLow) * t
      const py = yLow + (yHigh - yLow) * t
      box(root, px, py + 0.8, pz, 1.4, 1.4, 0.18, C.black)
      if (lod === 0) cylinder(root, px, py + 0.9, pz + 0.18,
        0.12, 0.2, 0.22, C.tile, 6, Math.PI / 2)
    }
  }
  for (const child of root.children.slice(kilnStart)) child.userData.heritagePart = 'cizao-kilns'
  const galleryStart = root.children.length
  const canopyCount = lod === 0 ? 9 : lod === 1 ? 5 : 3
  for (let i = 0; i < canopyCount; i++) {
    const z = 20 - i * (39 / Math.max(1, canopyCount - 1))
    const y = (29 - z) * 13 / 56 + 1.0
    box(root, -30, y + 2.2, z, 3.8, 0.35, 5.1, C.portRed, -0.23)
    box(root, -31.45, y + 1.2, z, 0.24, 2.4, 0.24, C.timber)
    box(root, -28.55, y + 1.2, z, 0.24, 2.4, 0.24, C.timber)
  }
  for (const child of root.children.slice(galleryStart)) child.userData.heritagePart = 'cizao-gallery'
  box(root, 0, 0.22, 27, 13, 0.38, 6, C.paving)
  if (lod === 0) {
    for (const [x, z] of [[-29, -25], [-26, 17], [28, 21], [30, -14]] as Array<[number, number]>) tree(root, x, z, 0.75)
    for (const [x, z] of [[-23, 10], [20, -12], [9, 18]]) {
      cylinder(root, x, 0.7, z, 0.52, 0.7, 1.4, C.redBrick, 10)
      cylinder(root, x, 1.42, z, 0.6, 0.6, 0.08, C.whiteStone, 10)
    }
  }
}

function station(root: THREE.Group, lod: LOD): void {
  placeSceneBase(root, 78, 60, C.concrete)
  plane(root, 0, -21, 80, 12, C.asphalt, 0.01)
  // Twin platform tracks remain aligned and unobstructed as a railway reading.
  for (const z of [-24, -18]) {
    box(root, 0, 0.1, z, 77, 0.18, 0.12, C.darkStone)
    box(root, 0, 0.08, z + 0.75, 77, 0.12, 0.09, C.darkStone)
    const sleepers = lod === 0 ? 24 : lod === 1 ? 12 : 6
    for (let i = 0; i < sleepers; i++) box(root, -35 + i * (70 / (sleepers - 1)), 0.1, z + 0.37,
      0.28, 0.12, 1.0, C.roofGrey)
  }
  box(root, 0, 0.36, 7, 45, 0.72, 13, C.paving)
  const stationStart = root.children.length
  box(root, 0, 5.4, 1, 42, 9.2, 8, C.glass)
  box(root, 0, 9.95, 1, 46, 0.75, 13, C.steel)
  box(root, 0, 10.4, 1, 48, 0.25, 14, C.white)
  for (const x of [-18, -9, 0, 9, 18]) box(root, x, 5.1, 5.25, 0.32, 8.5, 0.28, C.whiteStone)
  for (const child of root.children.slice(stationStart)) child.userData.heritagePart = 'jinjiang-station'
  const canopyStart = root.children.length
  const canopies = lod === 0 ? 7 : lod === 1 ? 4 : 2
  for (let i = 0; i < canopies; i++) {
    const z = -23 + i * (9 / Math.max(1, canopies - 1))
    box(root, 0, 6.9, z, 64, 0.35, 5.8, C.steel)
    for (const x of [-29, -15, 0, 15, 29]) box(root, x, 3.4, z, 0.25, 6.8, 0.25, C.whiteStone)
    if (lod === 0) box(root, 0, 7.13, z, 53, 0.12, 4.1, C.glass)
  }
  for (const child of root.children.slice(canopyStart)) child.userData.heritagePart = 'jinjiang-platform'
  const stationForecourt = box(root, 0, 0.025, 24, 36, 0.05, 7, C.paving)
  stationForecourt.name = 'neikeng-station-door-forecourt'
  for (const x of [-25, -18, -11, 11, 18, 25]) tree(root, x, 24, 0.7)
  for (const x of [-31, 31]) {
    cylinder(root, x, 2.5, 9, 0.35, 0.5, 5, C.whiteStone)
    box(root, x, 5.15, 9, 1.2, 0.4, 1.2, C.steel)
  }
}

function bridge(root: THREE.Group, lod: LOD): void {
  // The waterfront sample supports atmosphere only, not bridge structure or shoreline placement.
  const bridgeWater = mat(0x687f80, 0.68)
  const bridgeDeck = mat(0xb9bab4, 0.98)
  plane(root, 0, 0, 15, 82, bridgeWater, 0)
  const firstSlab = root.children.length
  const slabBody = box(root, 0, 1.15, 0, 6.5, 0.62, 68, C.stone)
  slabBody.name = 'bridge-slab-body'
  const slabTop = box(root, 0, 1.55, 0, 4.4, 0.14, 68, bridgeDeck)
  slabTop.name = 'bridge-flat-deck'
  const paverCount = bridgePavers(root, lod)
  const piers = lod === 0 ? 13 : lod === 1 ? 9 : 5
  for (let i = 0; i < piers; i++) {
    const z = -32 + i * (64 / (piers - 1))
    // Open spans are carried by visibly layered, square-set stone piers.
    box(root, 0, 0.25, z, 3.45, 0.4, 1.75, C.darkStone)
    box(root, 0, 0.59, z + 0.025, 3.08, 0.28, 1.5, C.stone)
    box(root, 0, 0.94, z - 0.02, 2.78, 0.42, 1.28, bridgeDeck)
  }
  const posts = lod === 0 ? 22 : lod === 1 ? 12 : 6
  for (const side of [-1, 1]) {
    // Each side has square posts and one low horizontal bar, with no solid parapet panel.
    const rail = box(root, side * 2.25, 2.23, 0, 0.2, 0.14, 66, bridgeDeck)
    rail.name = 'bridge-single-horizontal-rail'
    for (let i = 0; i < posts; i++) {
      const z = -33 + i * (66 / (posts - 1))
      const post = box(root, side * 2.25, 1.96, z, 0.3, 0.68, 0.3, bridgeDeck)
      post.name = 'bridge-square-railing-post'
    }
  }
  for (const child of root.children.slice(firstSlab)) child.userData.heritagePart = 'anping-east'
  // Flat 4.4 m aprons meet the narrower stone deck and both approach slopes at ground level.
  plane(root, 0, 44, 4.4, 4, C.paving, 0.012)
  plane(root, 0, -44, 4.4, 4, C.paving, 0.012)
  const ramp = new THREE.BufferGeometry()
  ramp.setAttribute('position', new THREE.Float32BufferAttribute([
    -2.2, 1.62, 34, 2.2, 1.62, 34, 2.2, 0, 42, -2.2, 0, 42,
    -2.2, 1.62, -34, 2.2, 1.62, -34, 2.2, 0, -42, -2.2, 0, -42,
  ], 3))
  ramp.setIndex([0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7])
  ramp.computeVertexNormals()
  const rampMesh = addMesh(root, ramp, C.stone)
  rampMesh.name = 'bridge-approach-ramps'
  // One park apron with sparse trees and an abstract sculpture group, not a tree-lined bridge.
  if (lod <= 1) {
    plane(root, -10, 54, 14, 16, C.grass, 0.006)
    plane(root, 10, 54, 16, 16, C.grass, 0.006)
    if (lod === 0) {
      tree(root, -13, 54, 0.68)
      tree(root, 15, 58, 0.62)
      const sculpture = mat(0x989c98, 0.8)
      for (const [x, z, sx, sy, sz] of [
        [7, 52, 0.62, 1.05, 0.5], [9, 55, 0.48, 0.75, 0.52], [11, 52, 0.58, 0.92, 0.48],
      ] as Array<[number, number, number, number, number]>) {
        const base = box(root, x, 0.16, z, sx * 1.35, 0.32, sz * 1.35, C.stone)
        base.name = 'bridgehead-sculpture-plinth'
        const form = addMesh(root, new THREE.IcosahedronGeometry(1, 1), sculpture, x, 0.42 + sy * 0.58, z)
        form.name = 'bridgehead-landscape-sculpture'
        form.scale.set(sx, sy, sz)
      }
    }
  }
  root.userData.bridge = {
    centerline: 'OSM bridge-tagged line fragment 3310, projected anchor at its segment 4',
    yawRadians: 1.814155178,
    pierCount: piers,
    paverCount,
    railing: 'square-post-single-rail',
    pavilionCount: 0,
  }
}

function oldStreet(root: THREE.Group, lod: LOD): void {
  placeSceneBase(root, 64, 52, C.paving)
  plane(root, 0, 0, 9, 54, C.asphalt, 0.02)
  const houses: Array<[number, number, number, number, number]> = [
    [-20, -15, 13, 10, 6.5], [-20, 1, 11, 9, 5.4], [-20, 16, 13, 11, 6.1],
    [20, -16, 12, 10, 5.8], [20, 0, 14, 10, 6.3], [20, 16, 12, 10, 5.5],
  ]
  houses.forEach(([x, z, w, d, h], i) => gableHouse(root, x, z, w, d, h, h * 0.43,
    i % 2 ? C.paleWall : C.redBrick, i % 2 ? C.tile : C.oldTile, lod === 0, i % 2 ? 0.04 : -0.03))
  const hallStart = root.children.length
  // Small ancestral hall terminates the lane with a taller roofline and paired entry wings.
  gableHouse(root, 0, -19, 16, 9, 6.3, 4.3, C.redBrick, C.oldTile, lod === 0)
  box(root, 0, 3.4, -14.2, 4.2, 5.3, 0.8, C.timber)
  box(root, 0, 6.2, -14.2, 6.4, 0.44, 1.1, C.whiteStone)
  for (const child of root.children.slice(hallStart)) child.userData.heritagePart = 'dongshi-hall'
  const laneForecourt = box(root, 0, 0.025, 23, 13, 0.05, 7, C.stone)
  laneForecourt.name = 'dongshi-street-door-forecourt'
  if (lod === 0) {
    for (let i = 0; i < 5; i++) tree(root, -28 + i * 14, 22, 0.62)
    for (const x of [-5.2, 5.2]) cylinder(root, x, 2.2, 17, 0.16, 0.23, 4.4, C.timber, 8)
  }
}

function stoneworks(root: THREE.Group, lod: LOD): void {
  placeSceneBase(root, 76, 60, C.concrete)
  plane(root, 0, 23, 70, 8, C.asphalt, 0.015)
  shed(root, -19, -5, 31, 30, 7.6, 3.7, C.warehouse, C.steel, lod === 0 ? 5 : 3, lod !== 2)
  // A-frame stone displays are thin slabs with visible feet and retaining crossbars.
  const rackCount = lod === 0 ? 7 : lod === 1 ? 4 : 2
  for (let i = 0; i < rackCount; i++) {
    const x = -31 + i * (62 / Math.max(1, rackCount - 1))
    for (const side of [-1, 1]) beam(root, [x, 0.6, side * 0.9], [x, 7.3, side * 2.2], 0.36, C.steel)
    box(root, x, 0.55, 0, 0.55, 0.4, 5.2, C.darkStone)
    const slabs = lod === 0 ? 4 : lod === 1 ? 3 : 2
    for (let j = 0; j < slabs; j++) {
      const col = [0xd8d2c3, 0x8c9290, 0xb2a898, 0x5e6568][(i + j) % 4]
      box(root, x + (j - 1.5) * 0.28, 3.8, 0, 0.24, 6.2 - j * 0.18, 4.3,
        mat(col), 0, 0, (j % 2 ? 1 : -1) * 0.08)
    }
  }
  for (const x of [-30, 27]) {
    box(root, x, 1.05, 17, 11, 2.1, 7, C.whiteStone)
    for (let i = 0; i < 4; i++) box(root, x - 3.5 + i * 2.3, 2.2, 17, 1.7, 0.16, 7.4, C.stone)
  }
  // The gantry reads as an industrial saw frame without implying a specific machine model.
  box(root, 20, 7.4, -4, 26, 0.55, 2.5, C.steel)
  for (const x of [9, 31]) box(root, x, 3.8, -4, 0.55, 7.6, 0.55, C.steel)
  if (lod === 0) {
    cylinder(root, 20, 4.4, -4, 0.8, 0.8, 6, C.black, 16, Math.PI / 2)
    for (const z of [-25, 20]) tree(root, 34, z, 0.62)
  }
}

function apparel(root: THREE.Group, lod: LOD): void {
  placeSceneBase(root, 74, 56, C.paving)
  plane(root, 0, 22, 72, 8, C.asphalt, 0.015)
  shed(root, 0, -6, 42, 28, 8.7, 3.8, C.paleWall, C.steel,
    lod === 0 ? 6 : lod === 1 ? 4 : 2, true)
  // A low-rise street-facing garment shop makes the industrial frontage legible from the landing.
  gableHouse(root, -22, 13, 16, 12, 6.3, 2.4, C.paleWall, C.tile, lod === 0)
  gableHouse(root, 22, 13, 16, 12, 6.3, 2.4, C.redBrick, C.tile, lod === 0)
  box(root, -22, 3.35, 19.1, 12, 0.35, 1.1, C.portRed)
  box(root, 22, 3.35, 19.1, 12, 0.35, 1.1, C.blue)
  const spools = lod === 0 ? 9 : lod === 1 ? 5 : 2
  for (let i = 0; i < spools; i++) {
    const x = -17 + i * (34 / Math.max(1, spools - 1))
    cylinder(root, x, 1.15, -24, 0.85, 0.85, 1.8, i % 2 ? C.portRed : C.blue, 12, Math.PI / 2)
    if (lod === 0) cylinder(root, x, 1.15, -24, 0.18, 0.18, 2.05, C.whiteStone, 10, Math.PI / 2)
  }
  for (const x of [-31, 31]) {
    box(root, x, 5.8, -6, 0.35, 11.6, 0.35, C.steel)
    box(root, x, 11.65, -6, 0.35, 0.35, 28, C.steel)
  }
  if (lod === 0) for (const x of [-31, 31]) tree(root, x, 20, 0.65)
}

const weavingYard=siteFrame(0,-6,0)
function weaving(parent: THREE.Group, lod: LOD): void {
  const root=weavingYard.attach(parent)
  placeSceneBase(root, 76, 60, C.paving)
  plane(root, 0, 22, 72, 8, C.asphalt, 0.015)
  shed(root, -15, -8, 34, 30, 8.6, 4.1, C.warehouse, C.steel,
    lod === 0 ? 5 : lod === 1 ? 3 : 2, true)
  shed(root, 22, -11, 19, 24, 6.5, 3.2, C.paleWall, C.tile,
    lod === 0 ? 3 : 2, lod !== 2)
  // Thread reels on an open loading edge distinguish this textile cluster from a generic shed.
  const reelCount = lod === 0 ? 8 : lod === 1 ? 4 : 2
  for (let i = 0; i < reelCount; i++) {
    const x = -29 + i * (58 / Math.max(1, reelCount - 1))
    cylinder(root, x, 1.2, 16, 0.75, 0.75, 2.3,
      i % 3 === 0 ? C.yellow : i % 3 === 1 ? C.blue : C.portRed, 10, Math.PI / 2)
    box(root, x, 2.65, 16, 0.2, 0.25, 2.1, C.whiteStone)
  }
  for (const x of [-33, 33]) {
    box(root, x, 2.1, 0, 0.3, 4.2, 30, C.steel)
    for (let i = 0; i < (lod === 0 ? 4 : 2); i++) box(root, x, 4.3, -11 + i * 7.4,
      0.45, 0.3, 0.45, C.yellow)
  }
  if (lod === 0) {
    for (const x of [-32, 32]) tree(root, x, 22, 0.7)
    cylinder(root, 21, 8.6, -20, 0.9, 0.9, 1.4, C.darkStone, 12)
  }
}

function boat(root: THREE.Group, x: number, z: number, scale: number, color: THREE.Material,
  heading = 0, detail = false): void {
  const hull = new THREE.Group()
  hull.name = 'shenhu-blue-white-fishing-boat'
  hull.position.set(x, 0, z)
  hull.rotation.y = heading
  root.add(hull)
  const shape = new THREE.Shape()
  shape.moveTo(-1.5 * scale, -2.9 * scale)
  shape.lineTo(1.5 * scale, -2.9 * scale)
  shape.lineTo(1.15 * scale, 2.2 * scale)
  shape.lineTo(0, 3.1 * scale)
  shape.lineTo(-1.15 * scale, 2.2 * scale)
  shape.closePath()
  const hullGeom = new THREE.ExtrudeGeometry(shape, { depth: 1.25 * scale, bevelEnabled: false })
  const hullMesh = addMesh(hull, hullGeom, color, 0, 1.35 * scale, -0.62 * scale, Math.PI / 2)
  hullMesh.name = 'blue-painted-steel-hull'
  const cabin = box(hull, 0, 1.75 * scale, -0.1 * scale,
    1.7 * scale, 1.4 * scale, 1.5 * scale, C.white)
  cabin.name = 'white-wheelhouse'
  const blueCabinBand = box(hull, 0, 1.28 * scale, -0.1 * scale,
    1.74 * scale, 0.22 * scale, 1.54 * scale, color)
  blueCabinBand.name = 'blue-wheelhouse-band'
  for (const side of [-1, 1]) {
    const window = box(hull, side * 0.86 * scale, 1.95 * scale, -0.1 * scale,
      0.035 * scale, 0.42 * scale, 0.74 * scale, C.glass)
    window.name = 'wheelhouse-side-window'
  }
  const mast = beam(hull, [0, 1.3 * scale, 0], [0, 5.7 * scale, 0], 0.16 * scale, C.timber)
  mast.name = 'fishing-boat-mast'
  const chimney = box(hull, -0.52 * scale, 2.82 * scale, -0.12 * scale,
    0.3 * scale, 0.72 * scale, 0.32 * scale, C.black)
  chimney.name = 'dark-fishing-boat-chimney'
  if (scale > 0.68) {
    const crossbar = beam(hull, [-1.9 * scale, 5.4 * scale, 0], [1.9 * scale, 5.4 * scale, 0],
      0.12 * scale, C.whiteStone)
    crossbar.name = 'fishing-boat-horizontal-rack'
    box(hull, 0, 3.8 * scale, 0, 3.2 * scale, 0.18 * scale, 0.16 * scale, C.white)
  }
  if (detail) {
    // Fine dark rigging stays schematic because no complete mast or boat scale is visible.
    for (const side of [-1, 1]) {
      const bowRope = beam(hull, [0, 5.45 * scale, 0], [side * 1.35 * scale, 1.55 * scale, 2.4 * scale],
        0.035 * scale, C.darkStone)
      bowRope.name = 'fishing-boat-rigging'
      const sternRope = beam(hull, [0, 5.45 * scale, 0], [side * 1.35 * scale, 1.55 * scale, -2.35 * scale],
        0.035 * scale, C.darkStone)
      sternRope.name = 'fishing-boat-rigging'
      const lifebuoy = addMesh(hull, new THREE.TorusGeometry(0.18 * scale, 0.045 * scale, 6, 10),
        C.orange, side * 0.92 * scale, 1.88 * scale, 0.75 * scale, 0, Math.PI / 2)
      lifebuoy.name = 'orange-red-lifebuoy'
    }
  }
}

function port(root: THREE.Group, lod: LOD): void {
  plane(root, 0, 0, 88, 75, C.deepWater, 0)
  polygonXZ(root, [
    [-43, -31], [43, -31], [40, -17], [26, -14], [21, -4], [9, -1],
    [7, 34], [-4, 34], [-7, 2], [-21, 2], [-25, -6], [-40, -9],
  ], 0.02, C.concrete)
  plane(root, 18, 16, 39, 21, C.concrete, 0.01)
  // A narrower hardstand beside the moored row is kept distinct from the larger quay polygon.
  plane(root, -11.7, 15, 11, 34, C.concrete, 0.03)
  if (lod <= 1) {
    const marking = box(root, -7.05, 0.062, 15, 0.14, 0.04, 29, C.whiteStone)
    marking.name = 'shenhu-quay-white-longitudinal-marking'
  }
  // Angular breakwaters and short finger piers give the harbor its working basin geometry.
  shoreSegment(root, [-39, -11], [-27, -29], 3.2, 0.9, 0.45, C.darkStone)
  shoreSegment(root, [-27, -29], [16, -35], 3.2, 0.9, 0.45, C.darkStone)
  shoreSegment(root, [25, -25], [39, -13], 3.2, 0.9, 0.45, C.darkStone)
  // A straight block-stone breakwater and pale top reflect the aerial harbor sample.
  const breakwater = box(root, -33, 0.48, 0, 3.4, 0.86, 60, C.darkStone)
  breakwater.name = 'shenhu-long-stone-breakwater'
  const breakwaterCap = box(root, -33, 0.96, 0, 3.55, 0.1, 60, C.concrete)
  breakwaterCap.name = 'shenhu-breakwater-pale-cap'
  const blockSeams = lod === 0 ? 20 : lod === 1 ? 10 : 0
  for (let i = 1; i < blockSeams; i++) {
    const z = -30 + i * (60 / blockSeams)
    const seam = box(root, -31.27, 0.48, z, 0.035, 0.72, 0.06, C.stone)
    seam.name = 'shenhu-breakwater-block-joint'
  }
  const piers = lod === 0 ? 4 : lod === 1 ? 2 : 1
  for (let i = 0; i < piers; i++) {
    const z = -10 + i * 11
    box(root, 2 + i * 5, 0.26, z, 4.2, 0.5, 27, C.stone)
    for (const dz of [-9, 0, 9]) cylinder(root, 2 + i * 5, 0.95, z + dz,
      0.35, 0.45, 1.4, C.timber, 8)
  }
  shed(root, 26, 18, 23, 18, 6.2, 2.8, C.white, C.steel,
    lod === 0 ? 3 : 2, lod !== 2)
  const boats = lod === 0 ? 6 : lod === 1 ? 3 : 1
  for (let i = 0; i < boats; i++) {
    const z = -9 + i * 5.1
    boat(root, -20.5 + (i % 2) * 0.8, z, lod === 0 ? 0.8 : lod === 1 ? 0.85 : 1,
      i % 2 ? mat(0x426a7d, 0.72) : C.blue, i % 2 ? 0.1 : -0.15, lod === 0)
  }
  if (lod <= 1) {
    // The harbor-head hut and distant urban massing are schematic and are not assigned to exact lots.
    gableHouse(root, -33, 33, 6, 5, 3.2, 1.3, C.paleWall, C.portRed, lod === 0)
    const skylineCount = lod === 0 ? 4 : 2
    const skylineHeights = [12, 18, 14, 20]
    for (let i = 0; i < skylineCount; i++) {
      const x = 12 + i * 8
      const height = skylineHeights[i]
      const block = box(root, x, height / 2, 34, 6.5, height, 5.5,
        i % 2 ? C.warehouse : C.paleWall)
      block.name = 'shenhu-distant-urban-massing'
      if (lod === 0) {
        for (let floor = 0; floor < Math.floor(height / 4); floor++) {
          box(root, x - 1.55, 2.2 + floor * 3.8, 36.82, 0.82, 1.15, 0.08, C.glass)
          box(root, x + 0.75, 2.2 + floor * 3.8, 36.82, 0.82, 1.15, 0.08, C.glass)
        }
      }
    }
  }
  box(root, 24, 8.4, 5, 0.45, 16.8, 0.45, C.steel)
  box(root, 34, 8.4, 5, 0.45, 16.8, 0.45, C.steel)
  box(root, 29, 16.9, 5, 11, 0.45, 0.45, C.steel)
  beam(root, [29, 16, 5], [29, 7.2, 5], 0.18, C.yellow)
  box(root, 0, 0.24, 34, 14, 0.48, 8, C.paving)
  if (lod === 0) {
    for (const x of [-37, 37]) tree(root, x, 26, 0.65)
    for (const x of [-34, -29, 34, 39]) cylinder(root, x, 2.4, 17,
      0.08, 0.12, 4.8, C.white, 8)
  }
}

function tangdong(root: THREE.Group, lod: LOD): void {
  placeSceneBase(root, 92, 82, C.sand)
  // The model is rotated toward the west coast by the place anchor. The blue area and spit are schematic.
  polygonXZ(root, [[-47, 18], [-12, 18], [-7, 36], [13, 49], [11, 57], [-5, 51], [-20, 41], [-47, 41]],
    0, C.water)
  polygonXZ(root, [[-15, 23], [-8, 23], [-1, 34], [7, 44], [19, 57], [16, 60],
    [3, 49], [-8, 39]], 0.04, C.sand)
  plane(root, 0, 2, 48, 13, C.asphalt, 0.025)
  const houses: Array<[number, number, number, number, number]> = [
    [-29, -20, 13, 10, 6.1], [-14, -21, 12, 9, 6.6], [2, -22, 13, 10, 6.3], [18, -20, 13, 10, 6.8],
    [-28, -5, 12, 10, 5.8], [-13, -6, 14, 10, 6.2], [4, -6, 12, 10, 5.7], [20, -4, 12, 11, 6.4],
  ]
  houses.slice(0, lod === 0 ? 8 : lod === 1 ? 5 : 3).forEach(([x, z, w, d, h], i) =>
    gableHouse(root, x, z, w, d, h, h * 0.42, i % 3 === 0 ? C.paleWall : C.redBrick,
      i % 2 ? C.oldTile : C.tile, lod === 0, (i % 2) * 0.05))
  gableHouse(root, 0, -35, 15, 11, 7, 4.2, C.redBrick, C.oldTile, lod === 0)
  if (lod <= 1) {
    // Mixed masonry and one separate covered corridor stay local details, not a village-wide template.
    const wallBase = box(root, -32, 0.78, 11, 12, 0.5, 0.7, C.darkStone)
    wallBase.name = 'tangdong-mixed-wall-stone-course'
    const brickCourse = box(root, -32, 1.65, 11, 12, 1.3, 0.62, C.redBrick)
    brickCourse.name = 'tangdong-mixed-wall-brick-course'
    if (lod === 0) {
      for (let i = 0; i < 8; i++) {
        const x = -37.1 + i * 1.45
        box(root, x, 1.15 + (i % 2) * 0.24, 10.62, 1.2, 0.5 + (i % 2) * 0.12, 0.09,
          i % 3 === 0 ? C.stone : C.darkStone)
      }
      box(root, -29.5, 1.38, 10.59, 1.45, 1.75, 0.08, C.black)
      box(root, -30.35, 1.42, 10.48, 0.16, 1.95, 0.24, C.whiteStone)
      box(root, -28.65, 1.42, 10.48, 0.16, 1.95, 0.24, C.whiteStone)
    }
    const corridorX = 26
    const corridorZ = 18
    const corridorFloor = box(root, corridorX, 0.14, corridorZ, 16, 0.28, 4.8, C.paving)
    corridorFloor.name = 'tangdong-covered-corridor-floor'
    const corridorRoof = box(root, corridorX, 3.48, corridorZ, 16.6, 0.26, 5.2, C.oldTile)
    corridorRoof.name = 'tangdong-covered-corridor-dark-roof'
    const columns = lod === 0 ? 6 : 4
    for (let i = 0; i < columns; i++) {
      const x = corridorX - 7.2 + i * (14.4 / (columns - 1))
      const column = box(root, x, 1.82, corridorZ - 2.05, 0.38, 3.36, 0.38, C.white)
      column.name = 'tangdong-corridor-white-square-column'
    }
    const corridorWall = box(root, corridorX, 1.78, corridorZ + 2.15, 16, 3.2, 0.22, C.paleWall)
    corridorWall.name = 'tangdong-corridor-pale-wall'
  }
  if (lod === 0) {
    box(root, -21, 3.5, 8.5, 7, 0.32, 1.2, C.timber)
    for (const x of [-39, 37]) tree(root, x, -30, 0.75)
    for (const x of [-35, 32]) cylinder(root, x, 2.4, 3, 0.08, 0.12, 4.8, C.white, 8)
  }
}

function development(root: THREE.Group, lod: LOD): void {
  placeSceneBase(root, 92, 78, C.concrete)
  plane(root, 0, 29, 88, 10, C.asphalt, 0.012)
  plane(root, 0, -30, 88, 8, C.asphalt, 0.012)
  plane(root, -42, 0, 8, 56, C.asphalt, 0.012)
  plane(root, 42, 0, 8, 56, C.asphalt, 0.012)
  shed(root, -22, -10, 29, 30, 9, 4.2, C.warehouse, C.steel,
    lod === 0 ? 5 : lod === 1 ? 3 : 2, true)
  shed(root, 19, -10, 31, 30, 10.5, 4.5, C.white, C.steel,
    lod === 0 ? 5 : lod === 1 ? 3 : 2, true)
  box(root, 0, 4.5, 7, 18, 9, 18, C.paleWall)
  box(root, 0, 9.2, 7, 20, 0.8, 20, C.tile)
  for (const x of [-5, 0, 5]) box(root, x, 4.2, 16.1, 2.5, 6.7, 0.15, C.glass)
  for (let i = 0; i < (lod === 0 ? 8 : lod === 1 ? 4 : 2); i++) {
    const x = -37 + i * (74 / (lod === 0 ? 7 : lod === 1 ? 3 : 1))
    tree(root, x, 29, 0.62)
  }
  // Drainage swale separates the street from the freight yard and adds an actual ground feature.
  box(root, 0, 0.04, 20, 70, 0.07, 1.1, C.water)
  if (lod === 0) {
    for (const x of [-34, 34]) {
      box(root, x, 2.5, 7, 0.25, 5, 0.25, C.steel)
      box(root, x, 5, 7, 0.25, 0.25, 21, C.steel)
    }
  }
}

const builders: Record<string, SceneBuilder> = {
  'js-cizao-kiln': kiln,
  'js-neikeng-station': station,
  'js-anhai-anping-bridge': bridge,
  'js-dongshi-old-street': oldStreet,
  'js-yonghe-stoneworks': stoneworks,
  'js-yinglin-apparel': apparel,
  'js-longhu-weaving': weaving,
  'js-shenhu-port': port,
  'js-jingjing-tangdong': tangdong,
  'js-dev-wuli': development,
}

/** Build a local-metre scene. Local +Z is the front and the world group applies place yaw. */
export function build(id: string, lod: LOD): THREE.Group {
  if (lod !== 0 && lod !== 1 && lod !== 2) throw new Error(`Unsupported JS model LOD: ${lod}`)
  const builder = builders[id]
  if (!builder) throw new Error(`Unknown JS model id: ${id}`)
  const group = new THREE.Group()
  group.name = id
  group.userData.lod = lod
  builder(group, lod)
  return group
}

const blockedRects: Record<string, Rect[]> = {
  'js-cizao-kiln': [[-29, -18, -12, 16], [-16, -18, 1, 14], [0, -17, 15, 13], [17, -15, 29, 12]],
  'js-neikeng-station': [[-23, -4, 23, 12], [-32, -28, 32, -25], [-32, -17, 32, -14]],
  'js-anhai-anping-bridge': [[-8, -34, -3.3, 34], [3.3, -34, 8, 34]],
  'js-dongshi-old-street': [[-28, -22, -13, 19], [13, -22, 28, 19], [-8, -24, 8, -15]],
  'js-yonghe-stoneworks': [[-35, -22, -3, 11], [-30, 10, -7, 21], [9, -23, 34, 11]],
  'js-yinglin-apparel': [[-22, -24, 22, 6], [-32, 5, -14, 20], [14, 5, 32, 20]],
  'js-longhu-weaving': [[-34, -25, 2, 10], [10, -24, 32, 2], [-30, 9, 30, 20]],
  'js-shenhu-port': [[-43, -31, 43, -15], [-39, -14, -27, 32], [13, 10, 40, 28]],
  'js-jingjing-tangdong': [[-36, -27, -21, -10], [-19, -28, -7, -10], [-5, -29, 9, -11],
    [11, -27, 26, -9], [-36, -12, -21, -1], [-20, -13, -5, -1], [0, -12, 15, -1], [16, -10, 28, 1]],
  'js-dev-wuli': [[-39, -27, -7, 8], [5, -27, 36, 8], [-10, -1, 10, 17]],
}

/** Return true when a local point intersects a model footprint. Door approaches remain open. */
export function blocked(id: string, u: number, v: number): boolean {
  if (id === 'js-anhai-anping-bridge') return surface(id, u, v) === null
  const rects = blockedRects[id]
  if(id==='js-longhu-weaving')[u,v]=weavingYard.local(u,v)
  if (!rects) return false
  // Keep the central approach clear from the front edge of the model to each main entrance.
  if (Math.abs(u) < 3.4 && v > 8 && v < 40) return false
  return rects.some(([minU, minV, maxU, maxV]) => u >= minU && u <= maxU && v >= minV && v <= maxV)
}

/** Height over the local ground for elevated walkable surfaces. Null marks water and rails. */
export function surface(id: string, u: number, v: number): number | null | undefined {
  if (id !== 'js-anhai-anping-bridge') return undefined
  const side = Math.abs(v)
  const across = Math.abs(u)
  if (side <= 34) {
    if (across <= 2.12) return 1.62
    if (across <= 7.5) return null
    return undefined
  }
  if (side <= 42) {
    if (across <= 2.12) return 1.62 * (42 - side) / 8
    if (across <= 7.5) return null
    return undefined
  }
  if (side <= 46) {
    if (across <= 2.12) return 0
    if (across <= 7.5) return null
    return undefined
  }
  return undefined
}
