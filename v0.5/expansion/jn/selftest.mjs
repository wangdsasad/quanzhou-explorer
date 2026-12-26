import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { createServer } from 'vite'
import * as THREE from 'three'

const dir = fileURLToPath(new URL('.', import.meta.url))
const root = resolve(dir, '../../..')
const places = JSON.parse(await readFile(new URL('./places.json', import.meta.url), 'utf8'))
const geo = JSON.parse(await readFile(new URL('../geo/base.json', import.meta.url), 'utf8'))
const media = JSON.parse(await readFile(new URL('../../../v0.3/expansion/media/index.json', import.meta.url), 'utf8'))
const requiredTowns = ['青阳街道', '梅岭街道', '西园街道', '罗山街道', '新塘街道', '灵源街道', '池店镇', '陈埭镇', '西滨镇', '紫帽镇']
const towns = new Set(places.map(place => place.town))
for (const town of requiredTowns) assert.ok(towns.has(town), `missing ${town}`)
assert.equal(places.length, 12, 'expected ten required town/street records, one extra Chidian corridor, and one Wudian in Meiling')
assert.equal(new Set(places.map(place => place.id)).size, places.length, 'place ids must be unique')

function pointInRing(point, ring) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i]
    const [xj, zj] = ring[j]
    if ((zi > point[1]) !== (zj > point[1]) && point[0] < ((xj - xi) * (point[1] - zi)) / (zj - zi) + xi) inside = !inside
  }
  return inside
}

function pointInPolygon(point, rings) {
  return rings.length > 0 && pointInRing(point, rings[0]) && !rings.slice(1).some(ring => pointInRing(point, ring))
}

function inMappedWater(point) {
  return geo.water.some(rings => pointInPolygon(point, rings))
}

function pointToSegment(point, a, b) {
  const dx = b[0] - a[0]
  const dz = b[1] - a[1]
  const lengthSquared = dx * dx + dz * dz
  const t = lengthSquared ? Math.max(0, Math.min(1, ((point[0] - a[0]) * dx + (point[1] - a[1]) * dz) / lengthSquared)) : 0
  return Math.hypot(point[0] - (a[0] + t * dx), point[1] - (a[1] + t * dz))
}

function nearestRoadDistance(point) {
  let nearest = Infinity
  for (const road of geo.roads) {
    const points = road[3]
    for (let i = 1; i < points.length; i++) nearest = Math.min(nearest, pointToSegment(point, points[i - 1], points[i]))
  }
  return nearest
}

function waterEdgeDistance(point) {
  let nearest = Infinity
  for (const rings of geo.water) {
    for (const ring of rings) {
      for (let i = 0; i < ring.length; i++) nearest = Math.min(nearest, pointToSegment(point, ring[i], ring[(i + 1) % ring.length]))
    }
  }
  return nearest
}

function projected(lon, lat) {
  return [(lon - geo.origin[0]) * 101020, (geo.origin[1] - lat) * 110770]
}

function worldPoint(place, u, v) {
  const [x, z] = projected(place.lon, place.lat)
  const c = Math.cos(place.yaw)
  const s = Math.sin(place.yaw)
  return [x + u * c + v * s, z - u * s + v * c]
}

const wudian = places.find(place => place.id === 'jn-wudian')
assert.ok(wudian, 'missing Wudian scene')
const wudianAnchor = projected(wudian.lon, wudian.lat)
const wudianDoor = worldPoint(wudian, wudian.door[0], wudian.door[1])
const oldWudianCenter = projected(118.5743273, 24.8207305)
assert.ok(inMappedWater(oldWudianCenter), 'regression check expects the former Wudian centroid to be inside mapped water')
assert.equal(inMappedWater(wudianAnchor), false, 'Wudian scene center falls in mapped water')
assert.equal(inMappedWater(wudianDoor), false, 'Wudian door landing falls in mapped water')
assert.ok(waterEdgeDistance(wudianAnchor) > 20, 'Wudian scene center is too close to mapped water')
assert.ok(waterEdgeDistance(wudianDoor) > 20, 'Wudian door is too close to mapped water')
assert.ok(nearestRoadDistance(wudianAnchor) < 1, 'Wudian scene center should sit on a mapped dry-road junction')
assert.ok(nearestRoadDistance(wudianDoor) < 1, 'Wudian door should meet a mapped road edge')
for (let step = 0; step <= 10; step++) {
  assert.equal(inMappedWater(worldPoint(wudian, wudian.door[0], wudian.door[1] + step)), false, `Wudian door approach enters mapped water at ${step}m`)
}
const meilingBoundary = geo.boundaries.find(boundary => boundary.name === '梅岭街道' && boundary.adminLevel === 8)
assert.ok(meilingBoundary, 'missing Meiling Street OSM boundary')
assert.ok(meilingBoundary.rings.some(ring => pointInRing(wudianAnchor, ring)), 'Wudian anchor is outside Meiling Street')
assert.ok(meilingBoundary.rings.some(ring => pointInRing(wudianDoor, ring)), 'Wudian door is outside Meiling Street')
const chendai = places.find(place => place.id === 'jn-chendai')
assert.ok(chendai, 'missing Chendai shoe-industry scene')
const chendaiVideoTimes = new Set(chendai.sources.filter(source => source.mediaItemId === 'cctv-chendai-shoe-industry-20230729').map(source => source.time))
for (const time of ['15:00.000', '18:00.000']) assert.ok(chendaiVideoTimes.has(time), `Chendai shoe-industry source missing ${time}`)

function assertIndexedSources(place, itemId, times) {
  const indexedItem = media.items.find(item => item.id === itemId)
  assert.ok(indexedItem, `missing media index item ${itemId}`)
  for (const time of times) {
    const attached = place.sources.find(source => source.mediaItemId === itemId && source.time === time)
    const indexedSource = indexedItem.sources.find(source => source.time === time)
    assert.ok(attached && indexedSource, `${place.id} is missing indexed source ${itemId} at ${time}`)
    assert.equal(attached.title, indexedSource.title, `${place.id} source title changed at ${time}`)
    assert.equal(attached.url, indexedSource.url, `${place.id} source URL changed at ${time}`)
    assert.equal(attached.kind, indexedSource.kind, `${place.id} source kind changed at ${time}`)
    assert.equal(attached.author, indexedItem.author, `${place.id} source author changed at ${time}`)
  }
}

assertIndexedSources(wudian, 'cctv-wudian-city-20190301', ['07:30.000', '17:10.000', '18:40.000'])
assertIndexedSources(chendai, 'cctv-chendai-shoe-industry-20230729', ['15:00.000', '18:00.000'])

const server = await createServer({
  configFile: false,
  root,
  appType: 'custom',
  server: { middlewareMode: true },
  optimizeDeps: { noDiscovery: true }
})

try {
  const { build, blocked } = await server.ssrLoadModule(fileURLToPath(new URL('./models.ts', import.meta.url)))
  const report = []
  for (const place of places) {
    const triangleCounts = []
    const measuredBounds = []
    for (const lod of [0, 1, 2]) {
      const group = build(place.id, lod)
      assert.ok(group instanceof THREE.Group, `${place.id} LOD ${lod} is not a THREE.Group`)
      assert.deepEqual(group.position.toArray(), [0, 0, 0], `${place.id} LOD ${lod} should remain local to its anchor`)
      const bounds = new THREE.Box3().setFromObject(group)
      assert.ok(Number.isFinite(bounds.min.x) && Number.isFinite(bounds.max.y), `${place.id} LOD ${lod} has non-finite bounds`)
      assert.ok(bounds.min.y >= -0.05, `${place.id} LOD ${lod} extends below its ground plane`)
      assert.ok(bounds.max.y <= 60, `${place.id} LOD ${lod} is implausibly tall at ${bounds.max.y.toFixed(2)}m`)
      const width = bounds.max.x - bounds.min.x
      const height = bounds.max.y - bounds.min.y
      const depth = bounds.max.z - bounds.min.z
      assert.ok(width <= place.radius * 2.2, `${place.id} LOD ${lod} width ${width.toFixed(2)} exceeds radius budget`)
      assert.ok(depth <= place.radius * 2.2, `${place.id} LOD ${lod} depth ${depth.toFixed(2)} exceeds radius budget`)
      let triangles = 0
      let visibleMeshes = 0
      group.traverse(item => {
        if (!(item instanceof THREE.Mesh)) return
        const position = item.geometry.getAttribute('position')
        assert.ok(position && position.count >= 3, `${place.id} LOD ${lod} has an empty mesh`)
        const indexCount = item.geometry.index?.count ?? position.count
        assert.ok(indexCount >= 3, `${place.id} LOD ${lod} has no visible faces`)
        triangles += Math.floor(indexCount / 3)
        visibleMeshes++
        const materials = Array.isArray(item.material) ? item.material : [item.material]
        for (const current of materials) {
          assert.ok(current && current.color, `${place.id} LOD ${lod} has an undefined material color`)
          const channels = [current.color.r, current.color.g, current.color.b]
          assert.ok(channels.every(Number.isFinite), `${place.id} LOD ${lod} has non-finite material color`)
        }
      })
      assert.ok(visibleMeshes > 0, `${place.id} LOD ${lod} is empty`)
      assert.ok(triangles > 0, `${place.id} LOD ${lod} has no triangles`)
      triangleCounts.push(triangles)
      measuredBounds.push({ width: Number(width.toFixed(2)), height: Number(height.toFixed(2)), depth: Number(depth.toFixed(2)), minY: Number(bounds.min.y.toFixed(2)) })
    }
    assert.ok(triangleCounts[0] >= triangleCounts[1], `${place.id} near LOD should retain at least as much detail as mid LOD`)
    assert.ok(triangleCounts[1] >= triangleCounts[2], `${place.id} mid LOD should retain at least as much detail as far LOD`)
    assert.equal(blocked(place.id, place.door[0], place.door[1]), false, `${place.id} door landing is blocked`)
    for (let step = 0; step <= 10; step++) {
      assert.equal(blocked(place.id, place.door[0], place.door[1] + step), false, `${place.id} approach path is blocked at ${step}m`)
    }
    assert.equal(blocked(place.id, 1000, 1000), false, `${place.id} blocks outside its modeled footprint`)
    let hasBlockedFootprint = false
    for (let z = -30; z <= 20 && !hasBlockedFootprint; z += 2) {
      for (let x = -30; x <= 30; x += 2) {
        if (blocked(place.id, x, z)) {
          hasBlockedFootprint = true
          break
        }
      }
    }
    assert.ok(hasBlockedFootprint, `${place.id} has no modeled collision footprint`)
    report.push({ id: place.id, town: place.town, triangles: triangleCounts, boundsM: measuredBounds })
  }
  console.log(JSON.stringify({
    ok: true,
    places: places.length,
    requiredTowns: requiredTowns.length,
    lodsPerPlace: 3,
    wudianGroundCheck: {
      centerRoadDistanceM: Number(nearestRoadDistance(wudianAnchor).toFixed(2)),
      doorRoadDistanceM: Number(nearestRoadDistance(wudianDoor).toFixed(2)),
      centerWaterClearanceM: Number(waterEdgeDistance(wudianAnchor).toFixed(2)),
      doorWaterClearanceM: Number(waterEdgeDistance(wudianDoor).toFixed(2)),
      withinMeiling: true
    },
    chendaiTimecodedSources: [...chendaiVideoTimes].sort(),
    report
  }, null, 2))
} finally {
  await server.close()
}
