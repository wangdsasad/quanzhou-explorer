import {siteFrame} from '../../src/siteFrame'
import * as THREE from 'three'

export type Lod = 0 | 1 | 2
type Rect = readonly [x: number, z: number, width: number, depth: number, angle?: number]

const materialCache = new Map<number, THREE.MeshLambertMaterial>()
function material(color: number) {
  let value = materialCache.get(color)
  if (!value) {
    value = new THREE.MeshLambertMaterial({ color })
    materialCache.set(color, value)
  }
  return value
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

function cylinder(group: THREE.Group, x: number, y: number, z: number, top: number, bottom: number, h: number, color: number, sides = 10) {
  return mesh(group, new THREE.CylinderGeometry(top, bottom, h, sides), color, x, y, z)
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

function swallowRoof(group: THREE.Group, x: number, y: number, z: number, w: number, rise: number, depth: number, color: number) {
  const shape = new THREE.Shape()
  shape.moveTo(-w / 2, 0)
  shape.lineTo(-w / 2 + 1.15, rise * 0.24)
  shape.lineTo(-0.48, rise * 0.83)
  shape.lineTo(0, rise)
  shape.lineTo(0.48, rise * 0.83)
  shape.lineTo(w / 2 - 1.15, rise * 0.24)
  shape.lineTo(w / 2, 0)
  shape.closePath()
  const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false })
  geometry.translate(0, 0, -depth / 2)
  return mesh(group, geometry, color, x, y, z)
}

function segment(group: THREE.Group, a: [number, number, number], b: [number, number, number], radius: number, color: number) {
  const from = new THREE.Vector3(...a)
  const to = new THREE.Vector3(...b)
  const delta = to.clone().sub(from)
  const item = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, delta.length(), 6), material(color))
  item.position.copy(from.add(to).multiplyScalar(0.5))
  item.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize())
  item.castShadow = true
  group.add(item)
}

function tree(group: THREE.Group, x: number, z: number, h: number, kind = 0) {
  const bark = kind % 2 ? 0x6b5140 : 0x765943
  const leaves = [0x527843, 0x6a8b49, 0x456d4c, 0x87974f][kind % 4]
  cylinder(group, x, h * 0.31, z, 0.15, 0.2, h * 0.62, bark, 6)
  sphere(group, x, h * 0.73, z, h * 0.24, h * 0.28, h * 0.21, leaves, 1)
  sphere(group, x - h * 0.12, h * 0.64, z + h * 0.03, h * 0.18, h * 0.2, h * 0.16, leaves, 0)
  sphere(group, x + h * 0.13, h * 0.67, z - h * 0.04, h * 0.18, h * 0.2, h * 0.17, leaves, 0)
}

function oldHouse(group: THREE.Group, lod: Lod, x: number, z: number, w: number, d: number, eaves: number, brick: number, rise = 2.2, roofColor = 0x444843) {
  box(group, x, 0.34, z, w + 0.8, 0.68, d + 0.8, 0x888276)
  box(group, x, 0.72 + eaves / 2, z, w, eaves, d, brick)
  swallowRoof(group, x, 0.72 + eaves, z, w + 1.4, rise, d + 1.3, roofColor)
  box(group, x, 0.82, z + d / 2 + 0.14, w * 0.78, 0.16, 0.32, 0xb7a78b)
  box(group, x, 0.9, z - d / 2 - 0.12, w * 0.82, 0.18, 0.26, 0x9d8f78)
  if (lod === 2) return
  const front = z + d / 2 + 0.13
  box(group, x, 0.75 + eaves * 0.34, front, w * 0.22, eaves * 0.62, 0.18, 0x3e3027)
  for (const sx of [-1, 1]) {
    const wx = x + sx * w * 0.28
    box(group, wx, 1.05 + eaves * 0.56, front + 0.02, 1.25, 1.65, 0.2, 0x7d9090)
    box(group, wx, 1.05 + eaves * 0.56, front + 0.14, 1.39, 0.1, 0.12, 0xd0c4aa)
    box(group, wx, 1.05 + eaves * 0.56, front + 0.14, 0.1, 1.78, 0.12, 0xd0c4aa)
  }
  if (lod === 0) {
    for (const sx of [-1, 1]) {
      const x1 = x + sx * (w / 2 - 0.42)
      box(group, x1, 0.7 + eaves * 0.5, front + 0.1, 0.42, eaves, 0.3, 0xd2c5aa)
      box(group, x1, 1.03, front + 0.2, 0.6, 0.18, 0.35, 0x8e7358)
    }
    box(group, x, eaves + 0.92, front + 0.12, w * 0.38, 0.22, 0.18, 0xc1a879)
    for (let i = 0; i < Math.floor(w / 2.2); i++) {
      const stripeX = x - w * 0.4 + i * (w * 0.8 / Math.max(1, Math.floor(w / 2.2) - 1))
      box(group, stripeX, 0.9, z + d / 2 + 0.3, 0.09, 0.2, 0.08, 0x5f4939)
    }
  }
}

function modernBlock(group: THREE.Group, lod: Lod, x: number, z: number, w: number, d: number, h: number, base = 0xd8d5ca) {
  box(group, x, h / 2, z, w, h, d, base)
  box(group, x, h + 0.38, z, w + 0.6, 0.76, d + 0.5, 0xaaa89f)
  const floors = lod === 0 ? Math.max(2, Math.floor((h - 3) / 3.15)) : lod === 1 ? Math.max(2, Math.floor((h - 3) / 6.3)) : 0
  if (floors) {
    for (let f = 0; f < floors; f++) {
      const y = 2.4 + f * (h - 4.5) / Math.max(1, floors - 1)
      const paneW = Math.max(0.75, Math.min(2.2, w / 9))
      const count = Math.max(4, Math.floor((w - 2) / (paneW + 1.25)))
      for (let i = 0; i < count; i++) {
        const px = x - w / 2 + 1.3 + i * (w - 2.6) / Math.max(1, count - 1)
        box(group, px, y, z + d / 2 + 0.07, paneW, 1.4, 0.14, 0x7e989b)
      }
      if (lod === 0 && f % 2 === 0) box(group, x, y - 0.9, z + d / 2 + 0.13, w - 1.5, 0.12, 0.22, 0xb3b4ad)
    }
  }
  if (lod === 0) {
    for (const sx of [-1, 1]) {
      box(group, x + sx * (w / 2 + 0.12), h * 0.53, z, 0.24, 0.22, d * 0.8, 0xb9b5aa)
    }
  }
}

function shopRow(group: THREE.Group, lod: Lod, x: number, z: number, bays: number, bayWidth: number, depth: number, floors: number, colors: readonly number[]) {
  const w = bays * bayWidth
  const h = floors * 3.15
  box(group, x, h / 2, z, w, h, depth, colors[0])
  box(group, x, 0.35, z + depth / 2 + 0.08, w + 0.5, 0.45, 0.3, colors[1])
  if (lod > 0) {
    for (let i = 0; i < bays; i++) {
      const bx = x - w / 2 + bayWidth * (i + 0.5)
      box(group, bx, 1.65, z + depth / 2 + 0.17, bayWidth * 0.72, 2.7, 0.18, i % 2 ? 0x5e7475 : 0x738688)
      box(group, bx, 3.25, z + depth / 2 + 0.29, bayWidth * 0.85, 0.28, 0.14, colors[2])
    }
    return
  }
  for (let floor = 1; floor < floors; floor++) {
    const y = floor * 3.15 + 1.35
    for (let i = 0; i < bays; i++) {
      const bx = x - w / 2 + bayWidth * (i + 0.5)
      const ww = bayWidth * 0.42
      box(group, bx, y, z + depth / 2 + 0.12, ww, 1.35, 0.14, 0x81999b)
      box(group, bx, y - 0.73, z + depth / 2 + 0.2, ww + 0.25, 0.08, 0.18, 0xd4c8b0)
    }
  }
  for (let i = 0; i <= bays; i++) {
    const bx = x - w / 2 + bayWidth * i
    box(group, bx, h / 2, z + depth / 2 + 0.15, 0.16, h, 0.22, colors[1])
  }
}

function shoeDisplay(group: THREE.Group, lod: Lod, x: number, z: number) {
  const levels = lod === 0 ? [0.72, 1.4, 2.08, 2.76] : lod === 1 ? [0.88, 1.9] : [1.2]
  const productXs = lod === 0 ? [-0.95, 0, 0.95] : lod === 1 ? [-0.58, 0.58] : [0]
  box(group, x, 1.75, z, 3.3, 3.0, 0.16, 0x3b4142)
  box(group, x - 1.72, 1.75, z + 0.08, 0.14, 3.0, 0.22, 0x68645d)
  box(group, x + 1.72, 1.75, z + 0.08, 0.14, 3.0, 0.22, 0x68645d)
  for (const y of levels) {
    box(group, x, y, z + 0.25, 3.1, 0.09, 0.42, 0x918a7d)
    for (const offset of productXs) {
      const shoeX = x + offset
      box(group, shoeX, y + 0.16, z + 0.25, 0.58, 0.13, 0.22, 0xe1e2dd)
      box(group, shoeX - 0.02, y + 0.29, z + 0.25, 0.42, 0.16, 0.18, 0xd2d5d2)
      if (lod < 2) box(group, shoeX, y + 0.39, z + 0.34, 0.28, 0.055, 0.045, 0xa7cbd0)
    }
  }
}

function factory(group: THREE.Group, lod: Lod, x: number, z: number, w: number, d: number, h: number, color = 0xc6c7c2, sawtooth = false) {
  box(group, x, h / 2, z, w, h, d, color)
  box(group, x, h + 0.25, z, w + 0.4, 0.5, d + 0.5, 0x8e9696)
  const doors = Math.max(2, Math.floor(w / 11))
  for (let i = 0; i < doors; i++) {
    const dx = x - w / 2 + w * (i + 0.5) / doors
    box(group, dx, 2.15, z + d / 2 + 0.11, Math.min(5.8, w / doors * 0.62), 3.7, 0.2, 0x555d60)
    if (lod === 0) box(group, dx, 4.3, z + d / 2 + 0.2, Math.min(6.2, w / doors * 0.68), 0.16, 0.22, 0xd7d4cb)
  }
  if (lod === 2) return
  const strips = lod === 0 ? 5 : 2
  for (let i = 0; i < strips; i++) {
    const sx = x - w / 2 + (i + 0.5) * w / strips
    box(group, sx, h * 0.75, z + d / 2 + 0.12, w / strips * 0.76, Math.min(0.7, h * 0.08), 0.16, 0x71898b)
  }
  if (sawtooth && lod === 0) {
    for (let i = -1; i <= 1; i++) {
      const fx = x + i * w / 3.4
      gable(group, fx, h + 0.35, z, w / 3.2, 1.8, d, 0xaeb5b1)
      box(group, fx - w / 9, h + 1.35, z, 0.26, 1.3, d * 0.72, 0x87a2a2)
    }
  }
}

function walkway(group: THREE.Group, x: number, z: number, w: number, d: number, color = 0xaaa69a) {
  box(group, x, 0.08, z, w, 0.16, d, color)
}

function addWudian(group: THREE.Group, lod: Lod) {
  walkway(group, 0, 3.8, 40, 3.6, 0xaaa492)
  walkway(group, 0, -16.5, 42, 2.8, 0x8e887c)
  let start = group.children.length
  function part(id:string) {
    for (; start < group.children.length; start++) group.children[start].userData.heritagePart = id
  }
  oldHouse(group, lod, 0, -8, 18, 11, 5.8, 0x9f493b, 2.6, 0x704036)
  part('wudian-main')
  oldHouse(group, lod, -14, -8, 9.5, 10, 5.2, 0x954438, 2.1, 0x704036)
  part('wudian-west')
  oldHouse(group, lod, 14, -8, 9, 11, 5.4, 0xa24c3e, 2.3, 0x704036)
  part('wudian-east')
  modernBlock(group, lod, 0, -28, 25, 13, 24, 0xd3d1c8)
  modernBlock(group, lod, 18, -26, 13, 12, 29, 0xc9c8c1)
  start = group.children.length
  if (lod < 2) {
    box(group, 0, 0.12, -0.05, 16.8, 0.2, 5.0, 0xa99e8b)
    box(group, 0, 5.18, -0.15, 16.9, 0.34, 5.1, 0x79483b)
    box(group, 0, 5.34, 2.37, 17.2, 0.24, 0.34, 0x9b5744)
    const columnXs = lod === 0 ? [-7, -3.5, 3.5, 7] : [-7, 7]
    const columnZs = lod === 0 ? [-1.75, 1.65] : [1.65]
    for (const x of columnXs) {
      for (const z of columnZs) {
        box(group, x, 2.7, z, 0.34, 4.95, 0.34, 0xd0c1a7)
        if (lod === 0) {
          box(group, x, 0.48, z, 0.62, 0.32, 0.62, 0x817769)
          box(group, x, 5.12, z, 0.64, 0.28, 0.64, 0xb39e7e)
        }
      }
    }
  }
  if (lod === 0) {
    const front = -8 + 11 / 2 + 0.13
    const windowY = 1.05 + 5.8 * 0.56
    box(group, 0, 6.35, front + 0.16, 18.8, 0.22, 0.38, 0x433d36)
    for (const x of [-18 * 0.28, 18 * 0.28]) {
      box(group, x, windowY - 0.91, front + 0.25, 1.62, 0.14, 0.16, 0x77766f)
      box(group, x, windowY + 0.91, front + 0.25, 1.62, 0.14, 0.16, 0x77766f)
      for (const sx of [-0.74, 0.74]) box(group, x + sx, windowY, front + 0.25, 0.14, 1.96, 0.16, 0x77766f)
      for (const sx of [-0.42, 0, 0.42]) box(group, x + sx, windowY, front + 0.36, 0.065, 1.55, 0.12, 0x595a56)
    }
    part('wudian-main')
    box(group, -14, 4.22, front - 0.06, 5.55, 0.7, 0.16, 0x625747)
    part('wudian-west')
    for (const x of [-4.4, 4.4]) box(group, x, 2.35, front + 0.2, 0.82, 2.9, 0.16, 0x8f302c)
    for (const x of [-1.92, 1.92]) box(group, x, 2.43, front + 0.46, 0.24, 3.7, 0.2, 0x77766f)
    box(group, 0, 4.2, front + 0.46, 4.08, 0.24, 0.2, 0x77766f)
    box(group, 0, 0.64, front + 0.46, 4.08, 0.24, 0.2, 0x77766f)
    box(group, 0, 2.35, front + 0.22, 3.18, 3.12, 0.14, 0x4b352b)
    for (const x of [-1.35, -0.9, -0.45, 0, 0.45, 0.9, 1.35]) {
      box(group, x, 2.35, front + 0.32, 0.075, 2.9, 0.12, 0xb3966d)
    }
    for (const y of [0.92, 1.62, 2.32, 3.02, 3.72]) {
      box(group, 0, y, front + 0.34, 2.95, 0.075, 0.12, 0xb3966d)
    }
    for (const y of [1.25, 2.65, 3.35]) {
      for (const x of [-0.9, 0, 0.9]) {
        segment(group, [x - 0.25, y - 0.28, front + 0.41], [x + 0.25, y + 0.28, front + 0.41], 0.035, 0x9e805b)
        segment(group, [x - 0.25, y + 0.28, front + 0.41], [x + 0.25, y - 0.28, front + 0.41], 0.035, 0x9e805b)
      }
    }
    sphere(group, 0, 5.38, front + 0.32, 0.42, 0.42, 0.12, 0x9c805d, 0)
    sphere(group, 0, 5.38, front + 0.4, 0.16, 0.16, 0.08, 0x5c4938, 0)
    part('wudian-main')
    for (const x of [-13, -6, 6, 13]) {
      box(group, x, 0.34, 3.45, 1.35, 0.62, 0.88, 0x8c8375)
      box(group, x, 0.7, 3.45, 1.1, 0.16, 0.64, 0x514b3e)
      sphere(group, x, 1.05, 3.45, 0.5, 0.55, 0.5, 0x5e7947, 0)
    }
    tree(group, -23, 6.5, 8, 1)
    tree(group, 22, 6.5, 7, 2)
  } else {
    part('wudian-main')
    tree(group, -22, 6.5, 7, 1)
    tree(group, 22, 6.5, 7, 2)
  }
}

function addQingyang(group: THREE.Group, lod: Lod) {
  walkway(group, 0, 11.5, 48, 5.5, 0xb9b5a9)
  shopRow(group, lod, -11, -2, 5, 4.6, 14, 3, [0xd2cec3, 0x77736a, 0xb7aa91])
  shopRow(group, lod, 12, -4, 5, 4.4, 15, 3, [0xcac7bc, 0x77736d, 0xa7977e])
  modernBlock(group, lod, 0, -20, 22, 13, 25, 0xd3d1c8)
  villageUnit(group, lod, 25, -18, 8, 10, 12, 0xb7ada0, true)
  if (lod === 0) {
    box(group, 0, 0.32, 8.7, 42, 0.64, 3.2, 0x777971)
    box(group, 0, 0.55, 8.7, 13, 0.2, 0.45, 0xd9d3c4)
    box(group, -20, 2.35, 4.5, 5.8, 4.7, 2.5, 0xc7bfaf)
    box(group, -20, 2.45, 5.82, 4.9, 3.25, 0.18, 0x708789)
    tree(group, -26, 10, 8, 1)
    tree(group, 27, 10, 7, 2)
  } else {
    tree(group, -26, 10, 7, 1)
    tree(group, 27, 10, 7, 2)
  }
}

function addMeiling(group: THREE.Group, lod: Lod) {
  walkway(group, 0, 12.5, 50, 5, 0xb8b6aa)
  box(group, -4, 2.5, -3, 34, 5, 19, 0xc9c4b7)
  shopRow(group, lod, -4, -3, 7, 4.5, 19, 1, [0xd6d0c2, 0x696a65, 0xb4a992])
  modernBlock(group, lod, -6, -5, 22, 16, 35, 0xd8d7d0)
  modernBlock(group, lod, 19, -7, 11, 14, 17, 0xc8c6be)
  if (lod === 0) {
    for (const x of [-21, 21]) {
      box(group, x, 2.2, 8.7, 6.2, 4.4, 2.1, 0xc7bdab)
      box(group, x, 2.25, 9.85, 5.1, 3.0, 0.18, 0x748d8f)
    }
  }
  tree(group, -23, 11, 8, 1)
  tree(group, 24, 11, 7, 2)
}

function villageUnit(group: THREE.Group, lod: Lod, x: number, z: number, w: number, depth: number, h: number, color: number, balcony = true) {
  box(group, x, h / 2, z, w, h, depth, color)
  box(group, x, h + 0.2, z, w + 0.45, 0.4, depth + 0.35, 0x79756c)
  const front = z + depth / 2 + 0.12
  box(group, x, 1.55, front, w * 0.56, 2.7, 0.18, 0x4d5557)
  if (lod === 2) return
  const floors = Math.max(1, Math.floor(h / 3.1) - 1)
  for (let f = 0; f < floors; f++) {
    const y = 4 + f * 3.1
    box(group, x, y, front, w * 0.28, 1.5, 0.18, 0x7d9494)
    box(group, x, y - 0.82, front + 0.1, w * 0.34, 0.14, 0.32, balcony ? 0xb2aca0 : 0xd0c4ae)
  }
  if (lod === 0) {
    box(group, x, 1.35, front + 0.22, w * 0.68, 0.18, 1.45, 0x74634f)
    box(group, x - w * 0.27, h * 0.62, front + 0.1, 0.12, h * 0.55, 0.14, 0xb8b2a8)
  }
}

function addXiyuan(group: THREE.Group, lod: Lod) {
  walkway(group, 0, 10.5, 38, 4.5, 0xa9a496)
  for (let i = 0; i < 4; i++) villageUnit(group, lod, -13 + i * 4.9, -4 + (i % 2) * 1.2, 4.4, 10, 9 + (i % 3) * 3, i % 2 ? 0xbcb7aa : 0xa87860, true)
  for (let i = 0; i < 3; i++) villageUnit(group, lod, 8 + i * 4.8, -1 - (i % 2) * 1.4, 4.3, 9, 8 + (i % 2) * 3.2, i % 2 ? 0xc4c0b5 : 0xb76b54, false)
  factory(group, lod, 2, -18, 21, 11, 7.3, 0xc6c5bb, false)
  if (lod === 0) {
    for (const x of [-19, -7, 19]) segment(group, [x, 11, 2], [x + 4, 9.5, -12], 0.055, 0x454746)
    tree(group, -22, 9, 8, 1)
  } else tree(group, -22, 9, 7, 1)
}

function addLuoshan(group: THREE.Group, lod: Lod) {
  walkway(group, 0, 12, 46, 4.5, 0xb5b1a5)
  villageUnit(group, lod, 17, -3, 12, 12, 15, 0xcac6bb, true)
  villageUnit(group, lod, -18, -1, 10, 10, 11, 0xb77b63, false)
  factory(group, lod, -3, -10, 27, 17, 8.5, 0xbec3c0, true)
  if (lod === 0) {
    box(group, -3, 0.36, -10, 30, 0.72, 19, 0x817e75)
    box(group, -3, 0.4, 0, 27, 0.55, 0.45, 0xaaa295)
    tree(group, 25, 10, 9, 0)
    tree(group, -25, 10, 8, 2)
  } else {
    tree(group, 25, 10, 7, 0)
  }
}

function addXintang(group: THREE.Group, lod: Lod) {
  walkway(group, 0, 12, 48, 5.5, 0xb4b0a5)
  factory(group, lod, -13, -7, 24, 19, 10.5, 0xd1d1ca, true)
  factory(group, lod, 15, -5, 22, 16, 9.1, 0xc5cbc8, false)
  modernBlock(group, lod, 0, -20, 18, 11, 15, 0xdedbd0)
  if (lod === 0) {
    box(group, 0, 0.4, 5, 40, 0.8, 8, 0x89877f)
    box(group, 0, 0.56, 5, 12, 0.24, 0.5, 0xd9d5c8)
    for (const x of [-22, 22]) {
      cylinder(group, x, 4.8, -1, 0.16, 0.16, 9.6, 0x77746a, 6)
      segment(group, [x, 9, -1], [x + 2.5, 8.4, -13], 0.06, 0x4d514e)
    }
  }
  tree(group, -25, 11, 7, 3)
  tree(group, 25, 11, 8, 2)
}

function addLingyuan(group: THREE.Group, lod: Lod) {
  walkway(group, 0, 8.5, 36, 4, 0xaaa395)
  oldHouse(group, lod, -9, -2, 13, 10, 5.4, 0xa84f40, 2.2)
  oldHouse(group, lod, 9, -1, 11, 9, 5.1, 0x9a493b, 2.1)
  villageUnit(group, lod, -18, -9, 6.4, 9, 9, 0xb9b3a7, true)
  if (lod === 0) {
    box(group, 0, 1.3, 3.3, 31, 2.6, 0.8, 0x9d493d)
    box(group, 0, 2.65, 3.3, 32, 0.32, 1.0, 0xb9ae98)
    box(group, -22, 1.4, -8.8, 8, 2.8, 0.4, 0x776c5e)
    tree(group, 20, 8, 10, 0)
    tree(group, -24, 9, 7, 3)
  } else {
    tree(group, 20, 8, 8, 0)
  }
}

function addChidian(group: THREE.Group, lod: Lod) {
  walkway(group, 0, 11, 42, 4.5, 0xb1ad9f)
  shopRow(group, lod, -12, -1, 4, 5, 12, 3, [0xcac6bb, 0x938775, 0xb4a58f])
  shopRow(group, lod, 12, -4, 4, 4.7, 14, 4, [0xbcb8af, 0x80796f, 0x9ca8a5])
  villageUnit(group, lod, -22, -13, 9, 12, 10, 0xa97861, true)
  villageUnit(group, lod, 23, -13, 9, 12, 13, 0xc9c3b7, false)
  if (lod === 0) {
    box(group, 0, 0.32, 8.4, 33, 0.64, 3.1, 0x777972)
    for (const x of [-19, 19]) {
      cylinder(group, x, 5, 7.8, 0.18, 0.18, 10, 0x666b68, 6)
      box(group, x, 10, 7.8, 0.7, 0.16, 0.7, 0xf0d582)
    }
  }
  tree(group, -26, 10, 8, 1)
  tree(group, 26, 10, 8, 2)
}

// The two mapped carriageways bound this block. Turn the entire inferred
// frontage including the sidewalk, shop signs, trees and collision bounds.
const qiaonan=siteFrame(0,9.7,Math.atan2(164.43,141.11))
function addQiaonan(root: THREE.Group, lod: Lod) {
  const group=qiaonan.attach(root)
  walkway(group, 0, 13, 48, 5.5, 0xbab6ab)
  shopRow(group, lod, 0, -8, 7, 5.2, 17, 2, [0xc9c8c0, 0x777a78, 0xaca797])
  modernBlock(group, lod, -17, -8, 14, 18, 31, 0xd7d4ca)
  modernBlock(group, lod, 18, -7, 14, 17, 27, 0xc5c6c1)
  if (lod === 0) {
    box(group, 0, 0.25, 5.3, 46, 0.5, 4.1, 0x87857e)
    for (const x of [-22, 22]) {
      box(group, x, 1.1, 4.8, 3.2, 2.2, 1.5, 0xa9a79d)
      box(group, x, 2.35, 4.8, 2.8, 0.22, 1.2, 0x626865)
    }
  }
  tree(group, -27, 13, 9, 1)
  tree(group, 27, 13, 7, 2)
}

function addChendai(group: THREE.Group, lod: Lod) {
  walkway(group, 0, 12, 53, 6, 0xb8b4a9)
  factory(group, lod, -14, -8, 31, 18, 10.5, 0xc5c9c8, true)
  shopRow(group, lod, 18, -4, 6, 5.2, 15, 2, [0xcfcac0, 0x716d66, 0x9f8d73])
  shoeDisplay(group, lod, 15.4, 4.0)
  box(group, -14, 0.35, 3.1, 34, 0.7, 2.8, 0x88867d)
  if (lod === 0) {
    for (let i = 0; i < 5; i++) {
      const x = 7 + i * 4.5
      box(group, x, 4.8, 3.8, 2.3, 2.6, 0.2, i % 2 ? 0x5d6b6d : 0x738284)
      box(group, x, 6.25, 3.94, 2.7, 0.16, 0.2, 0xc5b89e)
    }
    for (const x of [-28, 28]) {
      cylinder(group, x, 4.5, 8.2, 0.18, 0.18, 9, 0x686a63, 6)
      segment(group, [x, 8.7, 8.2], [x + 3, 8.2, -11], 0.06, 0x464b48)
    }
  }
  tree(group, -27, 12, 7, 1)
}

function addXibin(group: THREE.Group, lod: Lod) {
  const water = new THREE.Mesh(new THREE.BoxGeometry(44, 0.12, 9), new THREE.MeshPhongMaterial({ color: 0x5b8f91, transparent: true, opacity: 0.83 }))
  water.position.set(0, 0.18, -17)
  group.add(water)
  box(group, 0, 0.65, -22.2, 46, 1.3, 1.4, 0x929188)
  box(group, 0, 0.65, -11.8, 46, 1.3, 1.4, 0x929188)
  for (const x of [-8, 8]) {
    box(group, x, 2.6, -17, 1.0, 5.2, 1.4, 0x85847b)
    box(group, x, 4.65, -17, 0.45, 3.1, 0.18, 0x59615f)
  }
  box(group, 0, 5.05, -17, 19, 0.5, 1.7, 0x97958a)
  if (lod !== 2) {
    segment(group, [-9, 5.45, -16.1], [9, 5.45, -16.1], 0.09, 0x565d5a)
    segment(group, [-9, 5.45, -17.9], [9, 5.45, -17.9], 0.09, 0x565d5a)
  }
  walkway(group, 0, 10, 46, 5, 0xb1ada0)
  villageUnit(group, lod, -18, 1, 10, 12, 10, 0xbab5a9, true)
  villageUnit(group, lod, -5, 0, 10, 13, 12, 0xa97860, false)
  factory(group, lod, 18, -1, 15, 15, 8.1, 0xc4c8c5, false)
  if (lod === 0) {
    tree(group, -26, 10, 8, 2)
    tree(group, 27, 10, 7, 3)
  }
}

function addZimao(group: THREE.Group, lod: Lod) {
  walkway(group, 0, 11.5, 47, 5, 0xb5b0a4)
  shopRow(group, lod, -10, -2, 4, 4.8, 13, 2, [0xbeb9ad, 0x746f66, 0xa99a82])
  shopRow(group, lod, 10, -4, 4, 4.6, 14, 2, [0xc6c1b5, 0x76726a, 0xa3947c])
  villageUnit(group, lod, 22, -18, 9, 12, 12, 0xb5aa9c, true)
  villageUnit(group, lod, -22, -16, 9, 11, 10, 0xa97861, false)
  box(group, 0, 0.32, 7.5, 42, 0.64, 3.6, 0x7c7b74)
  if (lod === 0) {
    for (const x of [-18, 18]) {
      box(group, x, 1.4, 2.9, 5, 2.8, 1.9, 0xc8bda9)
      box(group, x, 1.45, 3.91, 4, 1.8, 0.18, 0x748788)
    }
    tree(group, -27, 10, 8, 1)
    tree(group, 27, 10, 8, 2)
  } else {
    tree(group, -27, 10, 7, 1)
    tree(group, 27, 10, 7, 2)
  }
}

const doors: Record<string, readonly [number, number]> = {
  'jn-wudian': [0, 3],
  'jn-qingyang': [0, 13],
  'jn-meiling': [0, 15],
  'jn-xiyuan': [0, 13],
  'jn-luoshan': [0, 13],
  'jn-xintang': [0, 14],
  'jn-lingyuan': [0, 12],
  'jn-chidian': [0, 14],
  'jn-qiaonan': [0, 15],
  'jn-chendai': [0, 15],
  'jn-xibin': [0, 13],
  'jn-zimao': [0, 13]
}

const footprints: Record<string, readonly Rect[]> = {
  'jn-wudian': [[0, -8, 19, 12], [-14, -8, 10.5, 11], [14, -8, 10, 12], [0, -16.5, 30, 3], [0, -28, 25.6, 13.5], [18, -26, 13.6, 12.5]],
  'jn-qingyang': [[-11, -2, 23.5, 14], [12, -4, 22.5, 15], [0, -20, 23, 14], [25, -18, 9.5, 10.5]],
  'jn-meiling': [[-6, -5, 23, 17], [19, -7, 12, 15], [-4, -3, 35, 20]],
  'jn-xiyuan': [[-13, -4, 4.6, 10], [-8.1, -2.8, 4.6, 10], [-3.2, -4, 4.6, 10], [1.7, -2.8, 4.6, 10], [8, -1, 4.5, 9], [12.8, -2.4, 4.5, 9], [2, -18, 21, 12]],
  'jn-luoshan': [[17, -3, 12.5, 12.5], [-18, -1, 10.5, 10.5], [-3, -10, 28, 18]],
  'jn-xintang': [[-13, -7, 25, 20], [15, -5, 23, 17], [0, -20, 19, 12]],
  'jn-lingyuan': [[-9, -2, 14, 11], [9, -1, 12, 10], [-18, -9, 7, 10]],
  'jn-chidian': [[-12, -1, 21, 13], [12, -4, 20, 15], [-22, -13, 9.5, 12.5], [23, -13, 9.5, 12.5]],
  'jn-qiaonan': [[0, -8, 37, 18], [-17, -8, 15, 19], [18, -7, 15, 18]],
  'jn-chendai': [[-14, -8, 32, 19], [18, -4, 32, 17.5]],
  'jn-xibin': [[-18, 1, 10.5, 12.5], [-5, 0, 10.5, 13.5], [18, -1, 15.5, 15.5], [0, -17, 44, 11]],
  'jn-zimao': [[-10, -2, 20, 13], [10, -4, 19, 14], [22, -18, 9.5, 12.5], [-22, -16, 9.5, 11.5]]
}

/** Build one original, self-contained place model in local metres. */
export function build(id: string, lod: Lod): THREE.Group {
  const group = new THREE.Group()
  group.name = `${id}:lod${lod}`
  switch (id) {
    case 'jn-wudian': addWudian(group, lod); break
    case 'jn-qingyang': addQingyang(group, lod); break
    case 'jn-meiling': addMeiling(group, lod); break
    case 'jn-xiyuan': addXiyuan(group, lod); break
    case 'jn-luoshan': addLuoshan(group, lod); break
    case 'jn-xintang': addXintang(group, lod); break
    case 'jn-lingyuan': addLingyuan(group, lod); break
    case 'jn-chidian': addChidian(group, lod); break
    case 'jn-qiaonan': addQiaonan(group, lod); break
    case 'jn-chendai': addChendai(group, lod); break
    case 'jn-xibin': addXibin(group, lod); break
    case 'jn-zimao': addZimao(group, lod); break
  }
  return group
}

/** Keep narrow pedestrian approaches open while blocking modeled building footprints. */
export function blocked(id: string, u: number, v: number): boolean {
  const door = doors[id]
  if (!door || !Number.isFinite(u) || !Number.isFinite(v)) return false
  if (Math.hypot(u - door[0], v - door[1]) < 3.4) return false
  if(id==='jn-qiaonan')[u,v]=qiaonan.local(u,v)
  for (const [x, z, width, depth, angle = 0] of footprints[id] ?? []) {
    const dx = u - x
    const dz = v - z
    const c = Math.cos(angle)
    const s = Math.sin(angle)
    const localX = dx * c + dz * s
    const localZ = -dx * s + dz * c
    if (Math.abs(localX) <= width / 2 + 0.45 && Math.abs(localZ) <= depth / 2 + 0.45) return true
  }
  return false
}
