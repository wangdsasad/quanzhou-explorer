import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.dirname(fileURLToPath(import.meta.url))
const geo = path.resolve(root, '../geo')
const towns = ['开元街道', '鲤中街道', '海滨街道', '江南街道', '浮桥街道', '金龙街道', '常泰街道']
const allowedLocal = new Set(['residential', 'living_street', 'service', 'unclassified', 'pedestrian', 'footway', 'path', 'track', 'cycleway'])
const arterials = new Set(['primary', 'secondary', 'tertiary'])
const roads = JSON.parse(fs.readFileSync(path.join(geo, 'streets.json'), 'utf8'))
const roadAttrs = JSON.parse(fs.readFileSync(path.join(geo, 'street_attributes.json'), 'utf8'))
const footprints = JSON.parse(fs.readFileSync(path.join(geo, 'footprints.json'), 'utf8'))
const footprintAttrs = JSON.parse(fs.readFileSync(path.join(geo, 'footprint_attributes.json'), 'utf8'))
const base = JSON.parse(fs.readFileSync(path.join(geo, 'base.json'), 'utf8'))
const runtimeArea = JSON.parse(fs.readFileSync(path.resolve(root, '../../public/region.json'), 'utf8'))
const localEvidence = JSON.parse(fs.readFileSync(path.join(root, 'evidence.json'), 'utf8'))
const mediaEvidence = JSON.parse(fs.readFileSync(path.resolve(root, '../media/evidence.json'), 'utf8'))
const westRoadIds = ['osm-road-lc-0bc4a611091a815f', 'osm-road-lc-2c0352f6f0647b4d']
const xilanAccessRoadIds = ['osm-road-lc-9ab0364d6f8e4429', 'osm-road-lc-5e07e7650479b52a']
const evidence = [
  ...localEvidence,
  ...mediaEvidence.map(row => ({
    ...row,
    roadIds: row.town === '开元街道' && /西街/.test(row.street || '')
      ? westRoadIds
      : row.id === 'media-lizhong-tumen-xilan-cctv-0001'
        ? ['osm-road-lc-85750f303ee70d76']
        : [],
    buildingIds: row.id === 'media-lizhong-tumen-xilan-cctv-0001'
      ? ['osm-way-1315123272-p01-lc']
      : (row.buildingIds || [])
  }))
]
const attrByRoad = new Map(roadAttrs.map(row => [row.roadId, row]))
const attrByFootprint = new Map(footprintAttrs.map(row => [row.buildingId, row]))
const evidenceIds = new Set(evidence.map(row => row.id))
const townBounds = new Map(base.boundaries.filter(row => towns.includes(row.name)).map(row => [row.name, row.rings || []]))

const finite = n => Number.isFinite(n)
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n))
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
const bounds = points => ({
  minX: Math.min(...points.map(p => p[0])), maxX: Math.max(...points.map(p => p[0])),
  minZ: Math.min(...points.map(p => p[1])), maxZ: Math.max(...points.map(p => p[1]))
})
const waterPatches = [...(base.water || []), ...(runtimeArea.water || [])].map(shape => {
  const rings = Array.isArray(shape[0]?.[0]) ? shape : [shape]
  return { outer: rings[0], holes: rings.slice(1), box: bounds(rings[0]) }
})
const parkPatches = [...(base.parks || []), ...(runtimeArea.parks || [])].map(shape => {
  const rings = Array.isArray(shape[0]?.[0]) ? shape : [shape]
  return { outer: rings[0], holes: rings.slice(1), box: bounds(rings[0]) }
})
const boxGap = (a, b) => Math.hypot(Math.max(0, a.minX - b.maxX, b.minX - a.maxX), Math.max(0, a.minZ - b.maxZ, b.minZ - a.maxZ))
function pointSegmentDistance(p, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1]
  const den = dx * dx + dz * dz
  const t = den ? clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / den, 0, 1) : 0
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dz))
}
function orientation(a, b, c) { return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) }
function onSegment(a, b, p) {
  return Math.min(a[0], b[0]) - 1e-7 <= p[0] && p[0] <= Math.max(a[0], b[0]) + 1e-7 &&
    Math.min(a[1], b[1]) - 1e-7 <= p[1] && p[1] <= Math.max(a[1], b[1]) + 1e-7
}
function segmentsIntersect(a, b, c, d) {
  const o1 = orientation(a, b, c), o2 = orientation(a, b, d), o3 = orientation(c, d, a), o4 = orientation(c, d, b)
  if (((o1 > 0 && o2 < 0) || (o1 < 0 && o2 > 0)) && ((o3 > 0 && o4 < 0) || (o3 < 0 && o4 > 0))) return true
  return (Math.abs(o1) < 1e-7 && onSegment(a, b, c)) || (Math.abs(o2) < 1e-7 && onSegment(a, b, d)) ||
    (Math.abs(o3) < 1e-7 && onSegment(c, d, a)) || (Math.abs(o4) < 1e-7 && onSegment(c, d, b))
}
function pointInRing(p, ring) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], b = ring[j]
    if (pointSegmentDistance(p, a, b) < 1e-7) return true
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside
  }
  return inside
}
function pointInRingRay(p, ring) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], b = ring[j]
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside
  }
  return inside
}
function lineRingDistance(line, ring) {
  let best = Infinity
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i]
    if (pointInRing(a, ring) || pointInRing(b, ring)) return 0
    for (let j = 1; j < ring.length; j++) {
      const c = ring[j - 1], d = ring[j]
      if (segmentsIntersect(a, b, c, d)) return 0
      best = Math.min(best, pointSegmentDistance(a, c, d), pointSegmentDistance(b, c, d), pointSegmentDistance(c, a, b), pointSegmentDistance(d, a, b))
    }
  }
  return best
}
function ringBoundsOverlap(a, b, padding = 0) {
  const x = Array.isArray(a) ? bounds(a) : a
  const y = Array.isArray(b) ? bounds(b) : b
  return !(x.maxX + padding < y.minX || y.maxX + padding < x.minX || x.maxZ + padding < y.minZ || y.maxZ + padding < x.minZ)
}
function ringsOverlap(a, b) {
  if (!ringBoundsOverlap(a, b)) return false
  for (const p of a) if (pointInRing(p, b)) return true
  for (const p of b) if (pointInRing(p, a)) return true
  for (let i = 1; i < a.length; i++) for (let j = 1; j < b.length; j++) if (segmentsIntersect(a[i - 1], a[i], b[j - 1], b[j])) return true
  return false
}
function insideTown(town, p) {
  return (townBounds.get(town) || []).some(ring => pointInRing(p, ring))
}
function polygonTouchesRing(poly, ring) {
  if (!ringBoundsOverlap(poly, ring)) return false
  return ringsOverlap(poly, ring)
}
function inWater(p) {
  return waterPatches.some(shape => ringBoundsOverlap({ minX: p[0], maxX: p[0], minZ: p[1], maxZ: p[1] }, shape.box) &&
    pointInRingRay(p, shape.outer) && !shape.holes.some(hole => pointInRingRay(p, hole)))
}
function polygonTouchesWater(poly) {
  const polyBox = bounds(poly)
  for (const shape of waterPatches) {
    if (!ringBoundsOverlap(polyBox, shape.box)) continue
    if (ringsOverlap(poly, shape.outer) || shape.outer.some(p => pointInRing(p, poly))) {
      if (!shape.holes.some(hole => poly.every(p => pointInRing(p, hole)))) return true
    }
  }
  return false
}
function polygonTouchesParks(poly) {
  const polyBox = bounds(poly)
  for (const patch of parkPatches) {
    if (!ringBoundsOverlap(polyBox, patch.box)) continue
    if (ringsOverlap(poly, patch.ring) || patch.ring.some(p => pointInRing(p, poly))) return true
  }
  return false
}
function featureTouchesModelBox(box, feature) {
  const boxAabb = modelBounds(box)
  if (!ringBoundsOverlap(boxAabb, feature.box)) return false
  const corners = engineBoxCorners(box)
  const inside = p => pointInRingRay(p, feature.outer) && !feature.holes.some(hole => pointInRingRay(p, hole))
  if (inside([box.x, box.z]) || corners.some(inside)) return true
  for (const ring of [feature.outer, ...feature.holes]) {
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length]
      if (pointInModelBox(a, box)) return true
      for (let j = 0; j < corners.length; j++) if (segmentsIntersect(a, b, corners[j], corners[(j + 1) % corners.length])) return true
    }
  }
  return false
}
function polyLength(points) {
  let sum = 0
  for (let i = 1; i < points.length; i++) sum += dist(points[i - 1], points[i])
  return sum
}
function midpointHeading(points) {
  const lengths = points.slice(1).map((p, i) => dist(points[i], p))
  const total = lengths.reduce((a, b) => a + b, 0)
  let target = total / 2, walked = 0
  for (let i = 0; i < lengths.length; i++) {
    const length = lengths[i]
    if (walked + length >= target && length > 0) {
      const t = clamp((target - walked) / length, 0, 1)
      const a = points[i], b = points[i + 1]
      return { entry: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], heading: Math.atan2(b[0] - a[0], b[1] - a[1]) }
    }
    walked += length
  }
  const a = points[0], b = points[1]
  return { entry: [...a], heading: Math.atan2(b[0] - a[0], b[1] - a[1]) }
}
function hash(value) {
  let n = 2166136261
  for (const ch of value) n = Math.imul(n ^ ch.charCodeAt(0), 16777619)
  return n >>> 0
}
const buildingNames = {
  yes: '未标注用途建筑', residential: '住宅建筑', house: '独立住宅', detached: '独立住宅', apartments: '公寓住宅', dormitory: '宿舍',
  commercial: '商业建筑', retail: '零售店铺', supermarket: '超市', office: '办公楼', industrial: '工业厂房', warehouse: '仓库', factory: '厂房',
  school: '学校建筑', college: '高校建筑', university: '高校建筑', kindergarten: '幼儿园', hospital: '医疗建筑', fire_station: '消防站',
  temple: '寺庙与祠堂', church: '宗教建筑', mosque: '清真寺', hotel: '旅馆', stadium: '体育场馆', transportation: '交通设施建筑',
  civic: '公共服务建筑', hut: '简易小屋', train_station: '铁路车站', garage: '车库', shed: '附属棚屋', station: '交通站点'
}
const roadNames = {
  residential: '居住道路', living_street: '生活街巷', service: '支路', unclassified: '未分类道路', pedestrian: '步行街', footway: '人行路径',
  path: '步道', track: '乡村道路', cycleway: '骑行道路', primary: '主干道路', secondary: '次干道路', tertiary: '支干道路'
}
function styleFor(fp, attr) {
  const tag = attr?.building || 'yes'
  const use = String(tag).toLowerCase()
  const seed = hash(fp.buildingId)
  const domestic = ['house', 'detached', 'residential', 'apartments', 'dormitory'].includes(use)
  const temple = ['temple', 'church', 'mosque'].includes(use)
  const industrial = ['industrial', 'warehouse', 'factory', 'service'].includes(use) || !!attr?.meaningTags?.industrial
  const palettes = domestic
    ? [['#d7c8b5', '#66584d'], ['#d2d1c6', '#595852'], ['#c6d0cc', '#625b52'], ['#dfd2c0', '#6a5a4b']]
    : industrial
      ? [['#b7bdbb', '#667176'], ['#c5c6c1', '#697277'], ['#d0c8b8', '#74716c']]
      : [['#ded7ca', '#66645f'], ['#d1d2cc', '#5e6668'], ['#e1d2c0', '#675f55'], ['#d4c9bb', '#5b6060']]
  const palette = palettes[seed % palettes.length]
  const minnanRoof = temple || domestic
  return {
    wall: temple ? (seed % 2 ? '#a94435' : '#b64d3b') : palette[0],
    roof: temple ? '#40302a' : minnanRoof ? palette[1] : palette[1],
    roofType: temple ? 'minnan' : domestic ? (seed % 3 ? 'pitched' : 'minnan') : 'flat',
    description: temple
      ? '闽南宗教建筑推估，红墙与深瓦；未实拍核验。'
      : domestic
        ? '闽南住宅推估，瓦顶与浅色墙；未逐栋核验。'
        : industrial
          ? '厂房形制推估，金属顶与高窗；未实拍核验。'
          : '按建筑轮廓及用途推估，墙面与平屋顶未实拍核验。'
  }
}

function roadDescription(highway) { return roadNames[highway] || '道路' }
function buildingKind(tag) { return buildingNames[String(tag || 'yes').toLowerCase()] || '其它用途建筑' }
function localizedHeightSource(value) {
  if (/OSM height tag/i.test(String(value || ''))) return '地图高度标签'
  if (/building:levels/i.test(String(value || ''))) return '按地图层数估算高度'
  if (/estimated by building use/i.test(String(value || ''))) return '按建筑用途估算（缺少层数和高度标签）'
  return '地图轮廓估算'
}
function nearestRoadDistance(point, townRoads) {
  let best = Infinity
  for (const row of townRoads) {
    if (boxGap({ minX: point[0], maxX: point[0], minZ: point[1], maxZ: point[1] }, row.box) >= best) continue
    const pts = row.road.points
    for (let i = 1; i < pts.length; i++) best = Math.min(best, pointSegmentDistance(point, pts[i - 1], pts[i]))
  }
  return best
}
function localFrameAt(points, along) {
  let walked = 0
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], length = dist(a, b)
    if (walked + length >= along && length > 0) {
      const t = clamp((along - walked) / length, 0, 1), dx = (b[0] - a[0]) / length, dz = (b[1] - a[1]) / length
      return { point: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], dx, dz, yaw: -Math.atan2(dz, dx) }
    }
    walked += length
  }
  const a = points[0], b = points[1], length = dist(a, b) || 1
  const dx = (b[0] - a[0]) / length, dz = (b[1] - a[1]) / length
  return { point: [...a], dx, dz, yaw: -Math.atan2(dz, dx) }
}
function rectRing(x, z, w, d, yaw) {
  const c = Math.cos(yaw), s = Math.sin(yaw)
  return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2], [-w / 2, -d / 2]]
    .map(([u, v]) => [x + u * c + v * s, z - u * s + v * c])
}
function modelBox(value) { return { x: value.x, z: value.z, w: value.w, d: value.d, yaw: value.yaw } }
function modelBounds(box) {
  const c = Math.abs(Math.cos(box.yaw)), s = Math.abs(Math.sin(box.yaw))
  const rx = c * box.w / 2 + s * box.d / 2, rz = s * box.w / 2 + c * box.d / 2
  return { minX: box.x - rx, maxX: box.x + rx, minZ: box.z - rz, maxZ: box.z + rz }
}
function boxesOverlap(a, b, pad = 0) {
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
function pointInModelBox(point, box, pad = 0) {
  const dx = point[0] - box.x, dz = point[1] - box.z, c = Math.cos(box.yaw), s = Math.sin(box.yaw)
  // Match county.ts local([x,z,yaw], x, z), which is the runtime
  // streetBuildingBlockedAt transform used for player movement.
  return Math.abs(dx * c - dz * s) <= box.w / 2 + pad && Math.abs(dx * s + dz * c) <= box.d / 2 + pad
}
function engineBoxCorners(box) {
  const c = Math.cos(box.yaw), s = Math.sin(box.yaw)
  return [[-box.w / 2, -box.d / 2], [box.w / 2, -box.d / 2], [box.w / 2, box.d / 2], [-box.w / 2, box.d / 2]]
    .map(([u, v]) => [box.x + u * c - v * s, box.z + u * s + v * c])
}
function ringTouchesEngineBox(ring, box) {
  if (!Array.isArray(ring) || ring.length < 3) return false
  const corners = engineBoxCorners(box)
  if (corners.some(point => pointInRing(point, ring))) return true
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length]
    if (pointInModelBox(a, box)) return true
    for (let j = 0; j < corners.length; j++) {
      if (segmentsIntersect(a, b, corners[j], corners[(j + 1) % corners.length])) return true
    }
  }
  return false
}
const allFootprintBoxes = footprints.filter(fp => [fp.x, fp.z, fp.w, fp.d, fp.yaw].every(finite)).map(fp => ({
  buildingId: fp.buildingId, ring: fp.ring, model: modelBox(fp), bounds: modelBounds(fp)
}))
function conflictsWithFootprintBox(box, excludeId) {
  const boxBounds = modelBounds(box)
  const ownRing = excludeId ? allFootprintBoxes.find(other => other.buildingId === excludeId)?.ring : undefined
  return allFootprintBoxes.some(other => {
    if (other.buildingId === excludeId || boxGap(boxBounds, other.bounds) > Math.hypot(box.w, box.d) / 2 + 4) return false
    if (ownRing && Array.isArray(other.ring)) return ringsOverlap(ownRing, other.ring)
    return ringTouchesEngineBox(other.ring, box)
  })
}
function pointRingDistance(point, ring) {
  let best = Infinity
  for (let i = 1; i < ring.length; i++) best = Math.min(best, pointSegmentDistance(point, ring[i - 1], ring[i]))
  return best
}
function closestAlong(points, target) {
  let walked = 0, best = { gap: Infinity, along: 0 }
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], length = dist(a, b)
    if (length > 0) {
      const dx = b[0] - a[0], dz = b[1] - a[1]
      const t = clamp(((target[0] - a[0]) * dx + (target[1] - a[1]) * dz) / (length * length), 0, 1)
      const p = [a[0] + dx * t, a[1] + dz * t]
      const gap = dist(p, target)
      if (gap < best.gap) best = { gap, along: walked + length * t }
    }
    walked += length
  }
  return best
}
function closestAlongToRing(points, ring) {
  const total = polyLength(points), step = 3
  let best = { gap: Infinity, along: total / 2 }
  for (let along = 4; along < total - 4; along += step) {
    const point = localFrameAt(points, along).point
    const gap = pointRingDistance(point, ring)
    if (gap < best.gap) best = { gap, along }
  }
  return best
}
function chooseEntry(points, town, obstacles, preferredPoints = [], preferredRings = []) {
  const total = polyLength(points), step = 8
  const preferredAlong = preferredPoints.map(point => closestAlong(points, point)).filter(row => row.gap <= 3).sort((a, b) => a.gap - b.gap).map(row => row.along)
  const ringAlong = preferredRings.map(ring => closestAlongToRing(points, ring)).filter(row => row.gap <= 22).sort((a, b) => a.gap - b.gap).map(row => row.along)
  const candidates = [...preferredAlong]
  for (const along of ringAlong) candidates.push(along, along - step, along + step, along - 2 * step, along + 2 * step)
  candidates.push(total / 2)
  for (let offset = step; offset < total / 2; offset += step) candidates.push(total / 2 - offset, total / 2 + offset)
  for (const along of candidates) {
    if (along <= 4 || along >= total - 4) continue
    const frame = localFrameAt(points, along), p = frame.point
    if (!insideTown(town, p) || inWater(p)) continue
    const pointBox = { minX: p[0], maxX: p[0], minZ: p[1], maxZ: p[1] }
    let insideModel = false
    for (const obstacle of obstacles) {
      const ring = Array.isArray(obstacle) ? obstacle : obstacle.ring
      const box = Array.isArray(obstacle) ? bounds(obstacle) : obstacle.box
      if (boxGap(pointBox, box) > 0.05) continue
      if (pointInRing(p, ring) || (obstacle.model && pointInModelBox(p, obstacle.model, 0.7))) { insideModel = true; break }
    }
    if (!insideModel && allFootprintBoxes.some(obstacle => boxGap(pointBox, obstacle.bounds) <= 0.7 && pointInModelBox(p, obstacle.model, 0.7))) insideModel = true
    if (insideModel) continue
    return { entry: p, heading: Math.atan2(frame.dx, frame.dz) }
  }
  return null
}

function roadEligible(road, attr) {
  if (!attr || !Array.isArray(road.points) || road.points.length < 2) return false
  if (['no', 'private'].includes(attr.access) || attr.foot === 'no') return false
  if (xilanAccessRoadIds.includes(road.roadId)) return true
  if (attr.lengthM < 100) return false
  const highway = attr.highway || ''
  if (/^(motorway|trunk|motorway_link|trunk_link|primary_link|secondary_link|tertiary_link|busway|steps)$/.test(highway)) return false
  if (allowedLocal.has(highway)) return attr.lengthM >= 125
  if (arterials.has(highway)) return !!road.name && attr.lengthM >= 200
  return false
}

const output = []
const report = {
  towns: {},
  totals: { corridors: 0, buildings: 0, observedBuildings: 0, footprintBuildings: 0, inferredBuildings: 0, corridorsWithoutBuildings: 0 },
  excludedFootprints: [], unassignedFootprints: [], unmodelledRoads: [],
  inference: { requested: 0, placed: 0, rejected: {} }
}
for (const town of towns) {
  const allTownRoads = roads.filter(road => road.town === town)
    .map(road => ({ road, attr: attrByRoad.get(road.roadId), box: bounds(road.points) }))
    .filter(({ road }) => Array.isArray(road.points) && road.points.length >= 2)
  const candidates = allTownRoads.filter(({ road, attr }) => roadEligible(road, attr)).map(({ road, attr }) => ({
    road, attr, box: bounds(road.points), length: polyLength(road.points), assigned: []
  }))
  const rows = footprints.filter(fp => fp.town === town).sort((a, b) =>
    Number(b.buildingId === 'osm-way-1315123272-p01-lc') - Number(a.buildingId === 'osm-way-1315123272-p01-lc'))
  const townPending = []
  const townModelRings = []
  const acceptedFootprintBoxes = []
  const footprintObstacles = rows.filter(fp => Array.isArray(fp.ring) && fp.ring.length >= 4).map(fp => ({ ring: fp.ring, box: bounds(fp.ring) }))

  for (const fp of rows) {
    const fpAttr = attrByFootprint.get(fp.buildingId) || {}
    if (![fp.x, fp.z, fp.w, fp.d, fp.yaw, fp.h].every(finite) || !Array.isArray(fp.ring) || fp.ring.length < 4) {
      report.excludedFootprints.push({ town, buildingId: fp.buildingId, reason: '轮廓几何字段无效' })
      continue
    }
    if (fp.w > 100 || fp.d > 100 || fp.h > 120) {
      report.excludedFootprints.push({ town, buildingId: fp.buildingId, reason: `尺寸超出街景接口上限（${fp.w.toFixed(1)}×${fp.d.toFixed(1)}×${fp.h.toFixed(1)} 米）` })
      continue
    }
    if (!insideTown(town, [fp.x, fp.z])) {
      report.excludedFootprints.push({ town, buildingId: fp.buildingId, reason: '轮廓中心不在对应街道行政边界内' })
      continue
    }
    const runtimeBox = modelBox(fp)
    if (inWater([fp.x, fp.z]) || waterPatches.some(shape => featureTouchesModelBox(runtimeBox, shape))) {
      report.excludedFootprints.push({ town, buildingId: fp.buildingId, reason: '引擎矩形与底图水面相交' })
      continue
    }
    if (parkPatches.some(shape => featureTouchesModelBox(runtimeBox, shape))) {
      report.excludedFootprints.push({ town, buildingId: fp.buildingId, reason: '引擎矩形与底图公园相交' })
      continue
    }
    if (conflictsWithFootprintBox(runtimeBox, fp.buildingId)) {
      report.excludedFootprints.push({ town, buildingId: fp.buildingId, reason: '引擎矩形与另一底图轮廓重合' })
      continue
    }
    const overlap = acceptedFootprintBoxes.find(other => boxGap(modelBounds(runtimeBox), modelBounds(other.model)) <= 0.1 && boxesOverlap(runtimeBox, other.model, 0.1))
    if (overlap) {
      report.excludedFootprints.push({ town, buildingId: fp.buildingId, reason: '运行时模型矩形与已保留底图建筑重叠', conflictsWith: overlap.buildingId })
      continue
    }
    if (nearestRoadDistance([fp.x, fp.z], allTownRoads) < 1.5) {
      report.excludedFootprints.push({ town, buildingId: fp.buildingId, reason: '轮廓中心距道路中心线不足 1.5 米' })
      continue
    }
    const fpBox = bounds(fp.ring)
    let best = null
    const preferredRoadId = fp.buildingId === 'osm-way-1315123272-p01-lc' ? 'osm-road-lc-85750f303ee70d76' : undefined
    const assignmentCandidates = preferredRoadId ? candidates.filter(candidate => candidate.road.roadId === preferredRoadId) : candidates
    for (const candidate of assignmentCandidates) {
      // This mapped footway is level -1 and its complete trace lies inside
      // runtime building rectangles. Keep nearby buildings on the surface paths.
      if (candidate.road.roadId === 'osm-road-lc-73b7cc8c028ea212') continue
      if (boxGap(fpBox, candidate.box) > 25) continue
      const gap = lineRingDistance(candidate.road.points, fp.ring)
      const maxGap = preferredRoadId && candidate.road.roadId === preferredRoadId ? 32 : ['footway', 'path'].includes(candidate.attr.highway) ? 26 : 22
      if (gap <= maxGap && (!best || gap < best.gap || (gap === best.gap && candidate.length < best.length))) best = { candidate, gap }
    }
    if (!best) {
      report.unassignedFootprints.push({ town, buildingId: fp.buildingId, reason: '距已选局部道路轮廓超过 22 米，保留为未分配轮廓' })
      continue
    }
    best.candidate.assigned.push({ fp, attr: fpAttr, gap: best.gap })
    acceptedFootprintBoxes.push({ buildingId: fp.buildingId, model: runtimeBox })
  }

  for (const candidate of candidates) for (const { fp } of candidate.assigned) {
    townModelRings.push({ ring: fp.ring, box: bounds(fp.ring), model: modelBox(fp) })
  }

  for (const candidate of candidates) {
    const { road, attr } = candidate
    const len = candidate.length
    const evidenceForRoad = evidence.filter(row => Array.isArray(row.roadIds) && row.roadIds.includes(road.roadId)).map(row => row.id).filter(id => evidenceIds.has(id))
    const streetName = road.name || `未标名街段 ${road.roadId.slice(-8)}`
    const buildings = candidate.assigned.map(({ fp, attr: fpAttr, gap }) => {
      const floors = fpAttr.levels && /^\d+(?:\.\d+)?$/.test(String(fpAttr.levels))
        ? Math.round(Number(fpAttr.levels)) : Math.max(1, Math.round(fp.h / 3.2))
      const palette = styleFor(fp, fpAttr)
      const bays = clamp(Math.round(fp.w / 3.4), 1, 30)
      const buildingEvidence = evidence.filter(row => Array.isArray(row.buildingIds) && row.buildingIds.includes(fp.buildingId)).map(row => row.id).filter(id => evidenceIds.has(id))
      const isXilanResidence = fp.buildingId === 'osm-way-1315123272-p01-lc'
      return {
        id: `lc-bld-${fp.buildingId.replace(/[^a-z0-9-]/gi, '-')}`,
        x: fp.x, z: fp.z, w: fp.w, d: fp.d, yaw: fp.yaw, h: fp.h,
        floors: clamp(floors, 1, 45), kind: isXilanResidence ? '历史旧居' : buildingKind(fpAttr.building),
        wall: palette.wall, roof: palette.roof, roofType: palette.roofType,
        bays, style: isXilanResidence
          ? `主体按底图轮廓作简化估算，估高 ${fp.h.toFixed(1)} 米、约 ${clamp(floors, 1, 45)} 层、${bays} 个开间；实拍仅支持近景朱红匾额“锡兰世家”、深色木门和两枚圆饰，完整墙面、门宽及屋顶未观察。`
          : `${palette.description} 开间约 ${bays} 间。`,
        basis: 'footprint', sourceIds: buildingEvidence, footprintId: fp.buildingId,
        ...(isXilanResidence ? { observedFacade: {
          scope: '门头近景；主体尺寸和其余立面按轮廓推估', sourceIds: buildingEvidence,
          front: 'positive-local-z', doorMaterial: 'dark-timber', fasciaColor: '#241710',
          sign: { text: '锡兰世家', readingDirection: 'rtl', boardColor: '#a42a24', textColor: '#d6b35c' },
          roundTimberOrnaments: { count: 2, color: '#4a2d1e' }
        } } : {}),
        ring: fp.ring, renderGeometry: 'footprint-ring', footprintSource: fp.source, osmObject: fpAttr.osmObject || '',
        levelsTag: fpAttr.levels || '', heightSource: localizedHeightSource(fpAttr.heightSource),
        meaningTags: fpAttr.meaningTags || {}, streetId: road.roadId,
        streetEdgeDistanceM: Number(gap.toFixed(2)), visualEvidenceScope: isXilanResidence
          ? '该栋由具名底图轮廓定位；门头局部有公开实拍，主体立面与屋面仍为简化估算'
          : '此轮廓可定位；该栋立面与屋面未通过画面逐栋核验'
      }
    })

    const inferableRoad = ['residential', 'living_street', 'service', 'unclassified', 'pedestrian', 'primary', 'secondary', 'tertiary'].includes(attr.highway)
    const changtaiResidential = town === '常泰街道' && ['residential', 'living_street'].includes(attr.highway)
    const targetCount = changtaiResidential && len >= 100
      ? Math.min(18, Math.max(3, Math.round(len / 80)))
      : road.name && inferableRoad ? (len >= 250 ? 6 : len >= 125 ? 3 : 0) : 0
    let required = Math.max(0, targetCount - buildings.length)
    if (required) report.inference.requested += required
    const inferredRings = []
    const positions = []
    if (required > 0 && len > 80) {
      for (let fraction = 0.1; fraction <= 0.9; fraction += 0.035) for (const side of [-1, 1]) positions.push({ along: len * fraction, side })
      positions.sort((a, b) => Math.abs(a.along / len - 0.5) - Math.abs(b.along / len - 0.5) || a.side - b.side)
    }
    const rejected = {}
    for (let attempt = 0; attempt < positions.length && required > 0; attempt++) {
      const slot = positions[attempt]
      const seed = hash(`${road.roadId}:${attempt}`)
      const frame = localFrameAt(road.points, slot.along)
      const isHistoricTown = ['开元街道', '鲤中街道', '海滨街道'].includes(town)
      const industrialContext = ['工业', '产业', '科创', '高新'].some(word => streetName.includes(word)) ||
        candidate.assigned.some(item => ['industrial', 'warehouse', 'factory'].includes(String(item.attr.building || '').toLowerCase()))
      const useTag = industrialContext ? 'industrial' : ['primary', 'secondary', 'tertiary'].includes(attr.highway) ? 'commercial' : 'residential'
      const kind = industrialContext ? '小型工业厂房' : ['primary', 'secondary', 'tertiary'].includes(attr.highway) ? '沿街商住楼' : changtaiResidential ? ['社区住宅', '临街店面', '社区住宅', '低层住宅'][seed % 4] : ['沿街商住楼', '社区住宅', '临街店面', '小型作坊建筑', '现代住宅楼', '社区配套建筑'][seed % 6]
      const w = industrialContext ? 16 + (seed % 4) * 2 : 10 + (seed % 6) * 1.5
      const d = industrialContext ? 14 + (seed % 3) * 2 : 8 + (seed % 5) * 1.2
      const floors = industrialContext ? 1 + (seed % 3) : isHistoricTown ? 2 + (seed % 3) : changtaiResidential ? 1 + (seed % 3) : 2 + (seed % 5)
      const h = Number((floors * 3.15 + (seed % 2) * 0.4).toFixed(1))
      const yaw = frame.yaw
      const normal = [-frame.dz * slot.side, frame.dx * slot.side]
      const roadWidth = clamp(Number(road.width) || 4, 1.2, 60)
      const offset = roadWidth / 2 + d / 2 + 2.2
      const x = frame.point[0] + normal[0] * offset
      const z = frame.point[1] + normal[1] * offset
      const ring = rectRing(x, z, w, d, yaw)
      const ringBox = bounds(ring)
      const model = { x, z, w, d, yaw }
      const nearbyRoadConflict = allTownRoads.some(other => {
        if (boxGap(ringBox, other.box) > 20) return false
        const gap = lineRingDistance(other.road.points, ring)
        return gap < clamp(Number(other.road.width) || 4, 1.2, 60) / 2 + 0.8
      })
      const insideBoundary = ring.slice(0, -1).every(point => insideTown(town, point))
      const overlapsFootprint = footprintObstacles.some(other => ringBoundsOverlap(ringBox, other.box) && ringsOverlap(ring, other.ring))
      const overlapsModel = townModelRings.some(other => (ringBoundsOverlap(ringBox, other.box) && ringsOverlap(ring, other.ring)) || (other.model && boxGap(modelBounds(model), modelBounds(other.model)) <= 0.1 && boxesOverlap(model, other.model, 0.1)))
      const overlapsInference = inferredRings.some(other => (ringBoundsOverlap(ringBox, other.box) && ringsOverlap(ring, other.ring)) || (other.model && boxGap(modelBounds(model), modelBounds(other.model)) <= 0.1 && boxesOverlap(model, other.model, 0.1)))
      const badWater = inWater([x, z]) || waterPatches.some(shape => featureTouchesModelBox(model, shape))
      const badPark = parkPatches.some(shape => featureTouchesModelBox(model, shape))
      const centerOnRoad = nearestRoadDistance([x, z], allTownRoads) < 1.5
      const overlapsAnyGeoBox = conflictsWithFootprintBox(model, undefined)
      if (!insideBoundary || badWater || badPark || nearbyRoadConflict || centerOnRoad || overlapsFootprint || overlapsModel || overlapsInference || overlapsAnyGeoBox) {
        const reason = !insideBoundary ? '边界避让' : badWater ? '水面避让' : badPark ? '公园避让' : nearbyRoadConflict || centerOnRoad ? '道路避让' : '建筑轮廓避让'
        rejected[reason] = (rejected[reason] || 0) + 1
        continue
      }
      const wallPalette = industrialContext ? ['#b7bdbb', '#c5c6c1', '#d0c8b8'] : isHistoricTown ? ['#c9b7a2', '#d4c7b7', '#cdb4a3', '#d7cec3'] : changtaiResidential ? ['#d7cbbb', '#c7c5bc', '#d1c8bb', '#cbb7a8'] : ['#d7d5cb', '#c7cfce', '#d1c7b9', '#bbc9c3']
      const roofPalette = industrialContext ? ['#667176', '#697277', '#74716c'] : isHistoricTown ? ['#534840', '#62564b', '#756457', '#403732'] : changtaiResidential ? ['#655b51', '#77746c', '#5c5752', '#6a6259'] : ['#697174', '#5e6668', '#675f55', '#5b6060']
      const wall = wallPalette[seed % wallPalette.length], roof = roofPalette[(seed >>> 3) % roofPalette.length]
      const roofType = changtaiResidential ? (seed % 3 === 0 ? 'pitched' : seed % 7 === 0 ? 'minnan' : 'flat') : industrialContext || !isHistoricTown ? (useTag === 'residential' && seed % 4 === 0 ? 'pitched' : 'flat') : (seed % 3 ? 'minnan' : 'pitched')
      const bays = clamp(Math.round(w / 3.2), 2, 8)
      const style = industrialContext
        ? '低层厂房推估，金属顶与高窗为示意；未实拍核验。'
        : changtaiResidential
          ? '常泰街道居住道路上的低层住宅或店面推估；墙面、门窗、层数和屋顶均未逐栋实拍核验。'
        : isHistoricTown
          ? '闽南街屋推估，窄开间、遮雨檐与瓦顶为示意；未实拍核验。'
          : '新区住宅或商铺推估，门窗与阳台为示意；未实拍核验。'
      const id = `lc-inferred-${road.roadId}-${String(inferredRings.length + 1).padStart(2, '0')}`
      const inferred = {
        id, x: Number(x.toFixed(2)), z: Number(z.toFixed(2)), w: Number(w.toFixed(2)), d: Number(d.toFixed(2)), yaw: Number(yaw.toFixed(6)), h,
        floors, kind, wall, roof, roofType, bays, style, basis: 'inferred', sourceIds: [],
        ring: ring.map(point => point.map(value => Number(value.toFixed(2)))), renderGeometry: 'inferred-ring',
        inferenceBasis: `无对应实拍帧；根据${roadDescription(attr.highway)}线位、道路宽度和街道片区类型推估，不能视作已定位单栋。`,
        visualEvidenceScope: '未实拍；仅作片区连续街墙示意', inferredUse: useTag, localSide: slot.side < 0 ? '道路一侧' : '道路另一侧'
      }
      buildings.push(inferred)
      inferredRings.push({ ring: inferred.ring, box: bounds(inferred.ring), model })
      townModelRings.push({ ring: inferred.ring, box: bounds(inferred.ring), model })
      required--
      report.inference.placed++
    }
    for (const [reason, count] of Object.entries(rejected)) report.inference.rejected[reason] = (report.inference.rejected[reason] || 0) + count

    const xilanAccess = xilanAccessRoadIds.includes(road.roadId)
    if (!buildings.length && !evidenceForRoad.length && !xilanAccess) {
      const reason = road.roadId === 'osm-road-lc-73b7cc8c028ea212'
        ? 'OSM 标记为负一层的步行线整体落在运行时建筑矩形内，没有安全入口；保留为未渲染缺口'
        : '无对应建筑轮廓或逐时画面；保留在街段缺口清册，不进入渲染街景'
      report.unmodelledRoads.push({ town, roadId: road.roadId, name: streetName, lengthM: Number(len.toFixed(2)), highway: attr.highway || '', reason })
      continue
    }
    townPending.push({
      id: `lc-r2-${road.roadId}`, district: '鲤城区', town, name: streetName, roadId: road.roadId,
      points: road.points, width: clamp(Number(road.width) || 4, 1.2, 60), entry: [0, 0], heading: 0,
      summary: `${roadDescription(attr.highway)}，约 ${len.toFixed(0)} 米；通行情况${attr.walkRole === 'road-walkability-not-guaranteed' ? '未核实' : '按道路清册标注'}${attr.bridge ? '，有桥梁标记' : ''}${changtaiResidential ? '。社区归属待核，沿线楼体为推估。' : '。'}`,
      sourceIds: evidenceForRoad, buildings,
      highway: attr.highway || '', walkRole: attr.walkRole || '', footTag: attr.foot || '', accessTag: attr.access || '',
      serviceTag: attr.service || '', surfaceTag: attr.surface || '', bridge: !!attr.bridge, tunnel: attr.tunnel || '',
      mappedLengthM: Number(len.toFixed(2)), evidenceScope: evidenceForRoad.length ? '该路段观察' : '该路段没有可核验的逐时画面'
    })
  }

  for (const corridor of townPending) {
    const preferredPoints = corridor.roadId === 'osm-road-lc-85750f303ee70d76' ? [[103.89, 1162.56]] : []
    const preferredRings = corridor.buildings.map(building => building.ring).filter(ring => Array.isArray(ring) && ring.length >= 4)
    const selected = chooseEntry(corridor.points, town, townModelRings, preferredPoints, preferredRings)
    if (!selected) {
      report.unmodelledRoads.push({ town, roadId: corridor.roadId, name: corridor.name, lengthM: corridor.mappedLengthM, reason: '找不到在行政边界内且不落入水面或建筑轮廓的入口点' })
      continue
    }
    corridor.entry = selected.entry.map(value => Number(value.toFixed(2)))
    corridor.heading = Number(selected.heading.toFixed(6))
    if (xilanAccessRoadIds.includes(corridor.roadId)) corridor.accessNote = '涂门街176号锡兰侨民旧居的底图步行连接段；几何来自OSM，画面未显示该整段路径。'
    if (corridor.roadId === 'osm-road-lc-85750f303ee70d76') {
      corridor.accessNote = '锡兰侨民旧居按涂门街地址与具名底图轮廓关联；入口设在涂门街与已标注人行路径的交点，沿相连步行路段可接近建筑边界。门牌近景未提供精确门点。'
      const residence = corridor.buildings.find(building => building.footprintId === 'osm-way-1315123272-p01-lc')
      if (residence) residence.approach = {
        roadId: corridor.roadId,
        connectorRoadIds: ['osm-road-lc-9ab0364d6f8e4429', 'osm-road-lc-5e07e7650479b52a'],
        entry: [...corridor.entry], frontageGapM: 5.99,
        basis: 'OSM涂门街与两段步行路径连通；路径距轮廓最近约 6 米；门点未实测'
      }
    }
    output.push(corridor)
  }
  const renderedTown = output.filter(c => c.town === town)
  report.towns[town] = {
    corridors: renderedTown.length,
    namedCorridors: renderedTown.filter(c => !c.name.startsWith('未标名')).length,
    unnamedCorridors: renderedTown.filter(c => c.name.startsWith('未标名')).length,
    footprints: rows.length,
    assignedBuildings: renderedTown.reduce((n, c) => n + c.buildings.filter(b => b.basis === 'footprint').length, 0),
    observedBuildings: 0,
    footprintBuildings: renderedTown.reduce((n, c) => n + c.buildings.filter(b => b.basis === 'footprint').length, 0),
    inferredBuildings: renderedTown.reduce((n, c) => n + c.buildings.filter(b => b.basis === 'inferred').length, 0),
    longWithFiveBuildings: renderedTown.filter(c => c.mappedLengthM >= 100 && c.buildings.length >= 5).length
  }
  report.towns[town].entryCount = renderedTown.length
}
output.sort((a, b) => a.town.localeCompare(b.town, 'zh-Hans-CN') || a.name.localeCompare(b.name, 'zh-Hans-CN') || a.id.localeCompare(b.id))
report.totals.corridors = output.length
report.totals.buildings = output.reduce((n, c) => n + c.buildings.length, 0)
report.totals.observedBuildings = 0
report.totals.footprintBuildings = output.reduce((n, c) => n + c.buildings.filter(b => b.basis === 'footprint').length, 0)
report.totals.inferredBuildings = output.reduce((n, c) => n + c.buildings.filter(b => b.basis === 'inferred').length, 0)
report.totals.corridorsWithoutBuildings = output.filter(c => !c.buildings.length).length
fs.writeFileSync(path.join(root, 'corridors.json'), JSON.stringify(output, null, 2) + '\n', 'utf8')
fs.writeFileSync(path.join(root, 'unmodelled-streets.json'), JSON.stringify(report.unmodelledRoads, null, 2) + '\n', 'utf8')
fs.writeFileSync(path.join(root, 'build-report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8')
console.log(JSON.stringify({ totals: report.totals, towns: report.towns, excluded: report.excludedFootprints.length, unassigned: report.unassignedFootprints.length, unmodelledRoads: report.unmodelledRoads.length, inference: report.inference }, null, 2))
