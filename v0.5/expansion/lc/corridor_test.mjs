import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.dirname(fileURLToPath(import.meta.url))
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'))
const corridors = read(path.join(root, 'corridors.json'))
const geoRoads = read(path.resolve(root, '../geo/streets.json'))
const footprints = read(path.resolve(root, '../geo/footprints.json'))
const unmodelled = read(path.join(root, 'unmodelled-streets.json'))
const base = read(path.resolve(root, '../geo/base.json'))
const runtimeArea = read(path.resolve(root, '../../public/region.json'))
const localEvidence = read(path.join(root, 'evidence.json'))
const mediaEvidence = read(path.resolve(root, '../media/evidence.json'))
const broadcastEvidence = read(path.resolve(root, '../broadcast/evidence.json'))
const evidenceIds = new Set([...localEvidence, ...mediaEvidence, ...broadcastEvidence].map(row => row.id))
const towns = ['开元街道', '鲤中街道', '海滨街道', '江南街道', '浮桥街道', '金龙街道', '常泰街道']
const geoById = new Map(footprints.map(row => [row.buildingId, row]))
const geoRoadById = new Map(geoRoads.map(row => [row.roadId, row]))

const pointInRing = (p, ring) => {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], b = ring[j]
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside
  }
  return inside
}
const segmentsIntersect = (a, b, c, d) => {
  const orient = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])
  const on = (p, q, r) => r[0] >= Math.min(p[0], q[0]) - 1e-8 && r[0] <= Math.max(p[0], q[0]) + 1e-8 &&
    r[1] >= Math.min(p[1], q[1]) - 1e-8 && r[1] <= Math.max(p[1], q[1]) + 1e-8
  const o1 = orient(a, b, c), o2 = orient(a, b, d), o3 = orient(c, d, a), o4 = orient(c, d, b)
  if (((o1 > 0 && o2 < 0) || (o1 < 0 && o2 > 0)) && ((o3 > 0 && o4 < 0) || (o3 < 0 && o4 > 0))) return true
  return (Math.abs(o1) < 1e-8 && on(a, b, c)) || (Math.abs(o2) < 1e-8 && on(a, b, d)) ||
    (Math.abs(o3) < 1e-8 && on(c, d, a)) || (Math.abs(o4) < 1e-8 && on(c, d, b))
}
const polygonsOverlap = (a, b) => a.some(p => pointInRing(p, b)) || b.some(p => pointInRing(p, a)) ||
  a.slice(1).some((p, i) => b.slice(1).some((q, j) => segmentsIntersect(a[i], p, b[j], q)))
const boxRing = box => {
  const c = Math.cos(box.yaw), s = Math.sin(box.yaw)
  return [[-box.w / 2, -box.d / 2], [box.w / 2, -box.d / 2], [box.w / 2, box.d / 2], [-box.w / 2, box.d / 2]]
    .map(([u, v]) => [box.x + u * c - v * s, box.z + u * s + v * c])
}
const ringTouchesBox = (ring, box) => {
  const corners = boxRing(box)
  if (corners.some(p => pointInRing(p, ring)) || ring.some(p => pointInBox(p, box))) return true
  return ring.some((p, i) => corners.some((q, j) => segmentsIntersect(p, ring[(i + 1) % ring.length], q, corners[(j + 1) % corners.length])))
}
const boxBounds = box => {
  const c = Math.abs(Math.cos(box.yaw)), s = Math.abs(Math.sin(box.yaw))
  const rx = c * box.w / 2 + s * box.d / 2, rz = s * box.w / 2 + c * box.d / 2
  return { minX: box.x - rx, maxX: box.x + rx, minZ: box.z - rz, maxZ: box.z + rz }
}
const boundsGap = (a, b) => Math.hypot(Math.max(0, a.minX - b.maxX, b.minX - a.maxX), Math.max(0, a.minZ - b.maxZ, b.minZ - a.maxZ))
const pointSegmentDistance = (p, a, b) => {
  const dx = b[0] - a[0], dz = b[1] - a[1], den = dx * dx + dz * dz
  const t = den ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / den)) : 0
  return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dz * t)
}
const pointRingDistance = (p, ring) => Math.min(...ring.slice(1).map((q, i) => pointSegmentDistance(p, ring[i], q)))
const boxesOverlap = (a, b, pad = 0) => {
  const dx = b.x - a.x, dz = b.z - a.z
  for (const angle of [a.yaw, b.yaw]) {
    const c = Math.cos(angle), s = Math.sin(angle), u = Math.abs(dx * c + dz * s), v = Math.abs(dz * c - dx * s)
    const ra = a.w / 2 * Math.abs(Math.cos(a.yaw - angle)) + a.d / 2 * Math.abs(Math.sin(a.yaw - angle))
    const rb = b.w / 2 * Math.abs(Math.cos(b.yaw - angle)) + b.d / 2 * Math.abs(Math.sin(b.yaw - angle))
    if (u > ra + rb + pad) return false
    const ua = a.w / 2 * Math.abs(Math.sin(a.yaw - angle)) + a.d / 2 * Math.abs(Math.cos(a.yaw - angle))
    const ub = b.w / 2 * Math.abs(Math.sin(b.yaw - angle)) + b.d / 2 * Math.abs(Math.cos(b.yaw - angle))
    if (v > ua + ub + pad) return false
  }
  return true
}
const pointInBox = (p, box, pad = 0) => {
  const dx = p[0] - box.x, dz = p[1] - box.z, c = Math.cos(box.yaw), s = Math.sin(box.yaw)
  // This mirrors county.ts local() and streetBuildingBlockedAt().
  return Math.abs(dx * c - dz * s) <= box.w / 2 + pad && Math.abs(dx * s + dz * c) <= box.d / 2 + pad
}
const water = [...base.water, ...runtimeArea.water]
const parks = [...base.parks, ...runtimeArea.parks]
function touchesFeature(box, shape) {
  const outer = shape[0]
  if (!outer || outer.length < 4) return false
  const polygon = boxRing(box)
  const touchesOuter = polygonsOverlap(polygon, outer) || outer.some(p => pointInRing(p, polygon))
  return touchesOuter && !shape.slice(1).some(hole => polygon.every(p => pointInRing(p, hole)))
}

const routeIds = new Set(), buildingIds = new Set()
const allModels = []
const runtimeBuildingBoxes = corridors.flatMap(row => (row.buildings || []).map(building => {
  const source = building.footprintId ? geoById.get(building.footprintId) : building
  assert.ok(source, `${building.id} has no runtime collision box source`)
  return { id: building.id, town: row.town, box: { x: source.x, z: source.z, w: source.w, d: source.d, yaw: source.yaw } }
}))
for (const corridor of corridors) {
  assert.ok(towns.includes(corridor.town), `unexpected LC town ${corridor.town}`)
  assert.ok(!routeIds.has(corridor.id), `duplicate corridor id ${corridor.id}`)
  routeIds.add(corridor.id)
  assert.ok(corridor.roadId, `${corridor.id} lost its source roadId`)
  const mappedRoad = geoRoadById.get(corridor.roadId)
  assert.ok(mappedRoad && mappedRoad.town === corridor.town, `${corridor.id} must use a matching geo street`)
  assert.deepEqual(corridor.points, mappedRoad.points, `${corridor.id} must preserve its source road geometry`)
  assert.ok(Array.isArray(corridor.points) && corridor.points.length >= 2, `${corridor.id} has no street geometry`)
  assert.ok(Array.isArray(corridor.entry) && corridor.entry.length === 2, `${corridor.id} has no entry`)
  assert.ok(!/[A-Za-z]{3,}/.test(corridor.summary), `${corridor.id} has untranslated user-facing summary text`)
  for (const sourceId of corridor.sourceIds) assert.ok(evidenceIds.has(sourceId), `${corridor.id} references unknown evidence ${sourceId}`)
  const entryBox = { x: corridor.entry[0], z: corridor.entry[1], w: 0, d: 0, yaw: 0 }
  for (const footprint of footprints) {
    const box = { x: footprint.x, z: footprint.z, w: footprint.w, d: footprint.d, yaw: footprint.yaw }
    if (boundsGap(boxBounds(entryBox), boxBounds(box)) <= 0.7) assert.ok(!pointInBox(corridor.entry, box, 0.7), `${corridor.id} entry enters mapped building rectangle ${footprint.buildingId}`)
  }
  for (const model of runtimeBuildingBoxes) {
    if (model.town === corridor.town) assert.ok(!pointInBox(corridor.entry, model.box, 0.7), `${corridor.id} entry enters runtime building rectangle ${model.id}`)
  }
  for (const building of corridor.buildings) {
    assert.ok(!buildingIds.has(building.id), `duplicate building id ${building.id}`)
    buildingIds.add(building.id)
    assert.ok(['observed', 'footprint', 'inferred'].includes(building.basis), `${building.id} has invalid evidence basis`)
    assert.ok(!/[A-Za-z]{3,}/.test(building.kind), `${building.id} has untranslated kind`)
    assert.ok(!/[A-Za-z]{3,}/.test(building.style), `${building.id} has untranslated style`)
    for (const sourceId of building.sourceIds) assert.ok(evidenceIds.has(sourceId), `${building.id} references unknown evidence ${sourceId}`)
    const box = building.footprintId ? (() => {
      const exact = geoById.get(building.footprintId)
      assert.ok(exact, `${building.id} references a missing footprint`)
      return { x: exact.x, z: exact.z, w: exact.w, d: exact.d, yaw: exact.yaw }
    })() : { x: building.x, z: building.z, w: building.w, d: building.d, yaw: building.yaw }
    assert.ok(!water.some(shape => touchesFeature(box, shape)), `${building.id} overlaps mapped water in the runtime box`)
    assert.ok(!parks.some(shape => touchesFeature(box, shape)), `${building.id} overlaps mapped park in the runtime box`)
    if (building.footprintId) {
      const ownRing = geoById.get(building.footprintId).ring
      for (const other of footprints) {
        if (other.buildingId === building.footprintId || boundsGap(boxBounds(box), boxBounds(other)) > 0.1) continue
        assert.ok(!polygonsOverlap(ownRing, other.ring), `${building.id} conflicts with mapped footprint polygon ${other.buildingId}`)
      }
    } else {
      for (const other of footprints) {
        if (boundsGap(boxBounds(box), boxBounds(other)) > 0.1) continue
        assert.ok(!ringTouchesBox(other.ring, box), `${building.id} conflicts with mapped footprint polygon ${other.buildingId}`)
      }
    }
    allModels.push({ corridor, building, box })
  }
}
for (let i = 0; i < allModels.length; i++) for (let j = i + 1; j < allModels.length; j++) {
  const a = allModels[i], b = allModels[j]
  if (a.corridor.town !== b.corridor.town || boundsGap(boxBounds(a.box), boxBounds(b.box)) > 0.1) continue
  assert.ok(!boxesOverlap(a.box, b.box, 0.1), `${a.building.id} overlaps model ${b.building.id}`)
}
for (const id of ['osm-road-lc-fdc599c77e1dc7dc', 'osm-road-lc-2a467251be8e2f32', 'osm-road-lc-e1caf9d032211796']) {
  const corridor = corridors.find(row => row.roadId === id)
  assert.ok(corridor && corridor.buildings.length > 0, `${id} must retain at least one visible model`)
  assert.ok(Math.min(...corridor.buildings.filter(building => Array.isArray(building.ring)).map(building => pointRingDistance(corridor.entry, building.ring))) < 30, `${id} entry must be near at least one modeled street frontage`)
}
const xilanId = 'media-lizhong-tumen-xilan-cctv-0001'
const xilanRoad = corridors.find(row => row.roadId === 'osm-road-lc-85750f303ee70d76')
const xilanBuilding = allModels.find(({ building }) => building.footprintId === 'osm-way-1315123272-p01-lc')?.building
assert.ok(xilanRoad?.sourceIds.includes(xilanId), 'the verified Xilan frame must be linked to the Tu Men Street corridor')
assert.ok(xilanBuilding?.sourceIds.includes(xilanId), 'the verified Xilan frame must be linked to the named residence footprint')
assert.equal(xilanBuilding?.basis, 'footprint', 'a doorway close-up must not promote the mapped building to an observed facade')
assert.equal(xilanBuilding?.observedFacade?.sign?.text, '锡兰世家', 'the readable doorway plaque must be rendered as a local façade detail')
assert.deepEqual(xilanBuilding?.observedFacade?.sourceIds, [xilanId], 'the plaque detail must cite only the verified close-up')
assert.ok(!xilanRoad?.sourceIds.includes('lc-r2-silan-oldresidence-cctv-0001') && !xilanBuilding?.sourceIds.includes('lc-r2-silan-oldresidence-cctv-0001'), 'the duplicate local frame ID must be omitted from this corridor and building')
assert.deepEqual(xilanRoad?.entry, [103.89, 1162.56], 'the Tu Men Street entry must use the mapped walking-path junction near the residence')
assert.deepEqual(xilanBuilding?.approach?.connectorRoadIds, ['osm-road-lc-9ab0364d6f8e4429', 'osm-road-lc-5e07e7650479b52a'], 'the named residence must retain its connected mapped footway approach')
assert.equal(xilanBuilding?.approach?.frontageGapM, 5.99, 'the modeled access path must approach within about 6m of the mapped building outline')
const xilanConnectorA = corridors.find(row => row.roadId === 'osm-road-lc-9ab0364d6f8e4429')
const xilanConnectorB = corridors.find(row => row.roadId === 'osm-road-lc-5e07e7650479b52a')
assert.ok(xilanConnectorA && xilanConnectorB, 'both short mapped footway segments to the residence must remain traversable corridors')
assert.deepEqual(xilanConnectorA.points[0], xilanRoad.points[8], 'the first mapped footway must join the Tu Men Street corridor at its entry')
assert.deepEqual(xilanConnectorA.points[1], xilanConnectorB.points[0], 'the two mapped footway segments must connect continuously')
assert.ok(geoRoads.find(row => row.roadId === xilanConnectorA.roadId) && geoRoads.find(row => row.roadId === xilanConnectorB.roadId), 'the approach connectors must cite actual geo street IDs')
assert.equal(localEvidence.length, 0, 'the same CCTV frame must not be duplicated in the LC evidence file')
assert.ok(!corridors.some(row => row.sourceIds.includes('media-lizhong-tumen-guanyue-cctv-0001') || row.buildings.some(building => building.sourceIds.includes('media-lizhong-tumen-guanyue-cctv-0001'))), 'the retracted Guanyue frame ID must not be linked')
for (const id of ['broadcast-qzwb-jinlong-20250312-0030', 'broadcast-qzwb-jinlong-20250312-0045']) {
  assert.ok(broadcastEvidence.some(row => row.id === id), `${id} must remain available for location review`)
  assert.ok(!corridors.some(row => row.sourceIds.includes(id) || row.buildings.some(building => building.sourceIds.includes(id))), `${id} must not be assigned to an unverified community or building`)
}
const changtai = corridors.filter(row => row.town === '常泰街道')
assert.ok(changtai.length >= 50, 'Changtai must retain its expanded real-road coverage')
assert.ok(changtai.filter(row => row.name.startsWith('未标名')).length >= 40, 'Changtai must include distributed local residential roads')
assert.ok(changtai.flatMap(row => row.buildings).filter(building => building.basis === 'inferred').length >= 300, 'Changtai must keep a multi-street inferred frontage while its mapped building evidence remains sparse')
const blockedBelowGradeRoad = unmodelled.find(row => row.roadId === 'osm-road-lc-73b7cc8c028ea212')
assert.ok(blockedBelowGradeRoad && /安全入口/.test(blockedBelowGradeRoad.reason), 'the below-grade footway with no safe runtime entry must remain documented as a gap')
const waterModelId = 'osm-way-905026229-p01-lc'
assert.ok(!allModels.some(({ building }) => building.footprintId === waterModelId), `${waterModelId} must not be rendered over water`)
for (const town of towns) assert.ok(corridors.some(row => row.town === town && row.buildings.length > 0), `${town} has no renderable modeled corridor`)

console.log(`LC corridor verification passed: ${corridors.length} street segments, ${allModels.length} buildings, ${towns.length} towns. Runtime-box water, park, footprint overlap, entries, and localized copy checks passed.`)
