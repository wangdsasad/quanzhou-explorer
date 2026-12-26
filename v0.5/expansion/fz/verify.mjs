import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import * as THREE from 'three'
import * as ts from 'typescript'

const directory = path.dirname(fileURLToPath(import.meta.url))
const jsonPath = path.join(directory, 'places.json')
const modelPath = path.join(directory, 'models.ts')
const places = JSON.parse(fs.readFileSync(jsonPath, 'utf8'))
const expected = ['fz-qingyuan', 'fz-beifeng', 'fz-beifeng-core', 'fz-donghu', 'fz-fengze', 'fz-quanxiu', 'fz-huada', 'fz-chengdong', 'fz-donghai', 'fz-donghai-wharf', 'fz-linhai']
const kinds = new Set(['frame', 'preview', 'photo', 'map', 'text', 'lead'])
const failures = []
const assert = (condition, message) => { if (!condition) failures.push(message) }

assert(places.length === expected.length, `expected ${expected.length} place scenes, got ${places.length}`)
assert(new Set(places.map(p => p.id)).size === expected.length, 'place ids must be unique')
assert(JSON.stringify(places.map(p => p.id)) === JSON.stringify(expected), 'place order or ids differ from the required 9-street list')
for (const p of places) {
  assert(p.district === '丰泽区', `${p.id}: district must be 丰泽区`)
  assert(Number.isFinite(p.lon) && Number.isFinite(p.lat), `${p.id}: coordinate is not finite`)
  assert(p.lon >= 118.2 && p.lon <= 119 && p.lat >= 24.6 && p.lat <= 25.2, `${p.id}: coordinate is outside the local area`)
  assert(p.sources?.length > 0, `${p.id}: no sources`)
  for (const s of p.sources ?? []) {
    assert(kinds.has(s.kind), `${p.id}: unsupported source kind ${s.kind}`)
    assert(typeof s.time === 'string', `${p.id}: source time must be a string`)
    assert(typeof s.note === 'string' && s.note.length > 0, `${p.id}: source note is empty`)
  }
}

const tsSource = fs.readFileSync(modelPath, 'utf8')
const jsSource = ts.transpileModule(tsSource, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 }
}).outputText
const generatedPath = path.join(directory, `.fz-models-check-${process.pid}.mjs`)
fs.writeFileSync(generatedPath, jsSource, 'utf8')
let models
try {
  models = await import(`${pathToFileURL(generatedPath).href}?check=${Date.now()}`)
  const maxDims = {
    'fz-qingyuan': [70, 16, 50],
    'fz-beifeng': [190, 40, 55],
    'fz-beifeng-core': [90, 25, 80],
    'fz-donghu': [95, 20, 85],
    'fz-fengze': [100, 60, 65],
    'fz-quanxiu': [125, 85, 100],
    'fz-huada': [90, 35, 70],
    'fz-chengdong': [135, 90, 100],
    'fz-donghai': [90, 20, 75],
    'fz-donghai-wharf': [90, 35, 110],
    'fz-linhai': [90, 80, 80]
  }
  const boxes = []
  const byPlace = new Map()
  const collisionSamples = {
    'fz-qingyuan': [0, 0], 'fz-beifeng': [0, 0], 'fz-beifeng-core': [0, -7], 'fz-donghu': [10, -10],
    'fz-fengze': [0, 0], 'fz-quanxiu': [0, 0], 'fz-huada': [0, -10],
    'fz-chengdong': [0, 0], 'fz-donghai': [8, 0], 'fz-donghai-wharf': [10.5, 3], 'fz-linhai': [23, -18]
  }
  const geoBase = JSON.parse(fs.readFileSync(path.resolve(directory, '../geo/base.json'), 'utf8'))
  const legacyRegion = JSON.parse(fs.readFileSync(path.resolve(directory, '../../public/region.json'), 'utf8'))
  const insideRing = (x, z, ring) => {
    let inside = false
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, zi] = ring[i], [xj, zj] = ring[j]
      if (((zi > z) !== (zj > z)) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside
    }
    return inside
  }
  const pointInShape = (x, z, rings) => Boolean(rings?.length && insideRing(x, z, rings[0]) && !rings.slice(1).some(ring => insideRing(x, z, ring)))
  const waterShapeAt = (x, z, shapes) => shapes.findIndex(rings => pointInShape(x, z, rings))
  const distanceToRing = (x, z, ring) => {
    let distance = Infinity
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [ax, az] = ring[j], [bx, bz] = ring[i]
      const dx = bx - ax, dz = bz - az
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)))
      distance = Math.min(distance, Math.hypot(x - (ax + t * dx), z - (az + t * dz)))
    }
    return distance
  }
  const distanceToWater = (x, z, shapes) => Math.min(Infinity, ...shapes.flatMap(rings => rings.map(ring => distanceToRing(x, z, ring))))
  const doorWorld = place => {
    const c = Math.cos(place.yaw), s = Math.sin(place.yaw)
    const x0 = (place.lon - 118.5865803) * 101020
    const z0 = (24.9153194 - place.lat) * 110770
    return [x0 + place.door[0] * c + place.door[1] * s, z0 - place.door[0] * s + place.door[1] * c]
  }
  const anchorWorld = place => [(place.lon - 118.5865803) * 101020, (24.9153194 - place.lat) * 110770]
  const northPeak = geoBase.boundaries?.find(boundary => boundary.name === '北峰街道')
  assert(Boolean(northPeak), 'latest geo/base.json has no 北峰街道 boundary')
  const beifengCore = places.find(place => place.id === 'fz-beifeng-core')
  const beifengStation = places.find(place => place.id === 'fz-beifeng')
  if (northPeak && beifengCore) {
    const [x, z] = anchorWorld(beifengCore)
    assert(pointInShape(x, z, northPeak.rings), 'fz-beifeng-core anchor is outside the current 北峰街道 boundary')
  }
  if (northPeak && beifengStation) {
    const [x, z] = anchorWorld(beifengStation)
    assert(!pointInShape(x, z, northPeak.rings), 'station-front node now falls inside 北峰街道 boundary, review its affiliation note')
    assert(beifengStation.name.includes('待核') || beifengStation.summary.includes('不确定'), 'station affiliation is not marked uncertain')
  }
  for (const p of places) {
    const modelDoor = models.doorLocations?.[p.id]
    assert(Array.isArray(modelDoor) && modelDoor.length === 2, `${p.id}: model door is missing`)
    assert(JSON.stringify(p.door) === JSON.stringify(modelDoor), `${p.id}: places.json door ${JSON.stringify(p.door)} differs from model ${JSON.stringify(modelDoor)}`)
    const dimsByLod = []
    const counts = []
    for (const lod of [0, 1, 2]) {
      const group = models.build(p.id, lod)
      assert(group instanceof THREE.Group, `${p.id}/lod${lod}: build did not return THREE.Group`)
      if (p.id === 'fz-donghai-wharf') {
        assert(group.userData.preserveGroundY === true, `${p.id}/lod${lod}: preserveGroundY is missing`)
        const wharfScene = group.getObjectByName('fz-donghai-wharf-local-scene')
        assert(wharfScene instanceof THREE.Group && Math.abs(wharfScene.rotation.y - Math.PI) < 1e-9, `${p.id}/lod${lod}: child quay rotation is not π`)
        assert(Math.abs(group.rotation.y) < 1e-9, `${p.id}/lod${lod}: wrapper should be ready for county.ts to set place yaw`)
        assert(JSON.stringify(p.door) === JSON.stringify([0, 25]), `${p.id}: local +Z dry-side entry should be [0,25]`)
        assert(Math.abs(p.yaw - Math.PI) < 1e-9, `${p.id}: external place yaw is not π`)
        // Simulate county.ts overwriting the returned root rotation with place.yaw.
        group.rotation.y = p.yaw
        group.updateMatrixWorld(true)
        let deckObject, boatObject
        group.traverse(object => {
          if (object.userData.wharfDeck) deckObject = object
          if (!boatObject && object.userData.wharfBoat) boatObject = object
        })
        assert(Boolean(deckObject), `${p.id}/lod${lod}: berth deck marker is missing`)
        assert(Boolean(boatObject), `${p.id}/lod${lod}: boat marker is missing`)
        if (deckObject && boatObject) {
          const entry = group.localToWorld(new THREE.Vector3(p.door[0], 0, p.door[1]))
          const deckCenter = deckObject.getWorldPosition(new THREE.Vector3())
          const boatCenter = boatObject.getWorldPosition(new THREE.Vector3())
          const boatRootLocal = group.worldToLocal(boatCenter.clone())
          const heading = new THREE.Vector3(Math.sin(p.yaw + Math.PI), 0, Math.cos(p.yaw + Math.PI))
          assert(p.door[1] > 0 && boatRootLocal.z < 0, `${p.id}/lod${lod}: entry is not +Z with boats on local −Z`)
          assert(deckCenter.clone().sub(entry).dot(heading) > 0, `${p.id}/lod${lod}: arrival heading does not lead down the pier`)
          assert(boatCenter.clone().sub(entry).dot(heading) > 0, `${p.id}/lod${lod}: arrival heading points away from the boats`)
        }
      }
      const bounds = new THREE.Box3().setFromObject(group)
      const size = bounds.getSize(new THREE.Vector3())
      const dims = [size.x, size.y, size.z]
      const [maxW, maxH, maxD] = maxDims[p.id]
      assert(size.x > 0 && size.y > 0 && size.z > 0, `${p.id}/lod${lod}: empty or degenerate Box3 ${dims}`)
      assert(dims.every(Number.isFinite), `${p.id}/lod${lod}: non-finite Box3 ${dims}`)
      assert(size.x <= maxW && size.y <= maxH && size.z <= maxD, `${p.id}/lod${lod}: Box3 exceeds local metre envelope ${dims}`)
      let vertices = 0
      group.traverse(object => {
        if (object instanceof THREE.Mesh) {
          const position = object.geometry.getAttribute('position')
          assert(position?.count > 0, `${p.id}/lod${lod}: mesh has no positions`)
          if (position) {
            vertices += position.count
            for (let i = 0; i < position.count; i++) {
              assert(Number.isFinite(position.getX(i)) && Number.isFinite(position.getY(i)) && Number.isFinite(position.getZ(i)), `${p.id}/lod${lod}: non-finite vertex`)
            }
          }
          const materials = Array.isArray(object.material) ? object.material : [object.material]
          for (const mat of materials) {
            assert(mat instanceof THREE.Material, `${p.id}/lod${lod}: mesh material is missing or invalid`)
            if ('color' in mat) {
              assert(mat.color instanceof THREE.Color, `${p.id}/lod${lod}: material color is undefined`)
              if (mat.color instanceof THREE.Color) assert([mat.color.r, mat.color.g, mat.color.b].every(Number.isFinite), `${p.id}/lod${lod}: material color is non-finite`)
            }
          }
          if (object.userData.walkSurface) {
            const surfaceBounds = new THREE.Box3().setFromObject(object)
            assert(surfaceBounds.min.y >= -0.01 && surfaceBounds.max.y <= 0.08, `${p.id}/lod${lod}: walk surface is not near terrain y=0 (${surfaceBounds.min.y.toFixed(3)}..${surfaceBounds.max.y.toFixed(3)})`)
          }
          if (p.id === 'fz-donghai-wharf') {
            const meshBounds = new THREE.Box3().setFromObject(object)
            const meshSize = meshBounds.getSize(new THREE.Vector3())
            assert(!(meshSize.x >= 50 && meshSize.z >= 50 && meshSize.y <= 0.15), `${p.id}/lod${lod}: broad self-built water sheet is still present`)
          }
        }
      })
      assert(vertices > 0, `${p.id}/lod${lod}: no vertices`)
      dimsByLod.push(dims.map(v => +v.toFixed(2)))
      counts.push(vertices)
      boxes.push({ id: p.id, lod, width: +size.x.toFixed(2), height: +size.y.toFixed(2), depth: +size.z.toFixed(2), vertices })
    }
    byPlace.set(p.id, { dimsByLod, counts })
    assert(counts[0] >= counts[1] && counts[1] >= counts[2], `${p.id}: LOD vertex counts should not increase at distance ${counts}`)
    assert(models.blocked(p.id, ...p.door) === false, `${p.id}: configured door is blocked at ${p.door}`)
    assert(models.blocked(p.id, p.door[0], p.door[1] + 2) === false, `${p.id}: two-metre door apron is blocked`)
    const [doorX, doorZ] = doorWorld(p)
    const baseWater = waterShapeAt(doorX, doorZ, geoBase.water)
    const legacyWater = waterShapeAt(doorX, doorZ, legacyRegion.water)
    assert(baseWater === -1, `${p.id}: door lands in base.water[${baseWater}]`)
    assert(legacyWater === -1, `${p.id}: door lands in region.water[${legacyWater}]`)
    p.waterClearance = {
      baseM: distanceToWater(doorX, doorZ, geoBase.water),
      regionM: distanceToWater(doorX, doorZ, legacyRegion.water)
    }
    if (p.id === 'fz-donghu') assert(p.waterClearance.regionM >= 8, `fz-donghu: landing is too close to the legacy Donghu water edge (${p.waterClearance.regionM.toFixed(1)} m)`)
    if (p.id === 'fz-quanxiu') assert(p.waterClearance.baseM >= 50, `fz-quanxiu: north entrance is too close to base water (${p.waterClearance.baseM.toFixed(1)} m)`)
    const obstacle = collisionSamples[p.id]
    assert(models.blocked(p.id, ...obstacle) === true, `${p.id}: expected building footprint ${obstacle} is walkable`)
  }
  assert(models.blocked('unknown', 0, 0) === false, 'unknown id should not add a collision')
  const wharfSurfaceCases = [[0, 25, 0.04], [0, 0, 0.06], [0, -23, 0.06]]
  for (const [u, v, expectedHeight] of wharfSurfaceCases) {
    const height = models.surface?.('fz-donghai-wharf', u, v)
    assert(typeof height === 'number' && Math.abs(height - expectedHeight) < 1e-9, `fz-donghai-wharf: surface(${u},${v}) should be ${expectedHeight}, got ${height}`)
  }
  assert(models.surface?.('fz-donghai-wharf', 0, 50) === undefined, 'wharf surface must stop beyond the dry access road')
  for (const p of places.filter(place => place.id !== 'fz-donghai-wharf')) {
    assert(models.surface?.(p.id, 0, 0) === undefined, `${p.id}: unexpected custom walking surface`)
  }
  let unknownThrows = false
  try { models.build('unknown', 0) } catch { unknownThrows = true }
  assert(unknownThrows, 'unknown model id should throw')
  if (failures.length) {
    process.stderr.write(failures.join('\n') + '\n')
    process.exitCode = 1
  } else {
    const dimensionRanges = Object.fromEntries([...byPlace].map(([id, result]) => [id, result.dimsByLod]))
    const vertexCounts = Object.fromEntries([...byPlace].map(([id, result]) => [id, result.counts]))
    const waterClearance = Object.fromEntries(places.filter(p => ['fz-donghu', 'fz-quanxiu', 'fz-donghai-wharf'].includes(p.id)).map(p => [p.id, { base_m: +p.waterClearance.baseM.toFixed(1), legacy_region_m: +p.waterClearance.regionM.toFixed(1) }]))
    process.stdout.write(JSON.stringify({ places: places.length, modelBuilds: boxes.length, box3Checks: boxes.length, dimensionRanges, vertexCounts, collision: 'doors clear, building samples blocked', doorSync: `all ${places.length} match`, doorWater: 'all clear in base.water and region.water', waterClearance, beifengBoundary: 'new core point inside, station-front node outside and affiliation marked uncertain', walkSurfaces: 'all tagged surfaces at y≈0', wharfSurface: 'three runtime-local probes match and other places delegate to terrain', materials: 'all finite and defined', sourceSchema: 'valid' }, null, 2) + '\n')
  }
} finally {
  fs.rmSync(generatedPath, { force: true })
}
