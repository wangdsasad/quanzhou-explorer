import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { build, blocked, surface } from './models.ts'

const places = JSON.parse(readFileSync(new URL('./places.json', import.meta.url), 'utf8'))
assert.equal(places.length, 10, 'nine township scenes plus one development-zone example')
assert.equal(new Set(places.filter(p => p.town !== '晋江经济开发区（五里园，跨镇片区）').map(p => p.town)).size, 9)

assert.equal(surface('js-anhai-anping-bridge', 0, 0), 1.62, 'bridge deck is walkable at slab height')
assert.equal(surface('js-anhai-anping-bridge', 0, 36), 1.215, 'bridge approach follows the ramp slope')
assert.equal(surface('js-anhai-anping-bridge', 0, -36), 1.215, 'opposite approach follows the ramp slope')
assert.equal(surface('js-anhai-anping-bridge', 0, 42), 0, 'ramp reaches ground at the bridge end')
assert.equal(surface('js-anhai-anping-bridge', 0, -42), 0, 'opposite ramp reaches ground at the bridge end')
assert.equal(surface('js-anhai-anping-bridge', 0, 44), 0, 'flat approach apron meets ground')
assert.equal(surface('js-anhai-anping-bridge', 0, -44), 0, 'opposite apron meets ground')
assert.equal(surface('js-anhai-anping-bridge', 2.25, 0), null, 'bridge railing blocks the water edge')
assert.equal(surface('js-anhai-anping-bridge', -2.25, 0), null, 'opposite bridge railing blocks the water edge')
assert.equal(surface('js-anhai-anping-bridge', 2.2, 36), null, 'ramp edge stays outside the walkable width')
assert.equal(surface('js-anhai-anping-bridge', 5, 44), null, 'approach-side water is blocked')
assert.equal(surface('js-anhai-anping-bridge', 8, 0), undefined, 'surface does not claim unrelated space')
assert.equal(surface('js-dongshi-old-street', 0, 0), undefined, 'ordinary scenes keep the base floor')
assert.equal(blocked('js-anhai-anping-bridge', 0, 36), false, 'ramp center remains open')
assert.equal(blocked('js-anhai-anping-bridge', 0, -36), false, 'opposite ramp center remains open')
assert.equal(blocked('js-anhai-anping-bridge', 2.25, 0), true, 'side railing and water are blocked')
const bridgePlace = places.find(place => place.id === 'js-anhai-anping-bridge')
assert.deepEqual(bridgePlace.door, [0, 0], 'bridge entrance lands on its flat centre deck')
assert.equal(surface(bridgePlace.id, ...bridgePlace.door), 1.62, 'bridge entry starts at deck height')
const bridgeX = (bridgePlace.lon - 118.5865803) * 101020
const bridgeZ = (24.9153194 - bridgePlace.lat) * 110770
assert.ok(Math.abs(bridgeX - -14338.942) < 0.01 && Math.abs(bridgeZ - 22710.554) < 0.01,
  'bridge anchor matches the projected OSM bridge centreline point')
assert.ok(Math.abs(bridgePlace.yaw - 1.814155178) < 1e-8,
  'bridge yaw follows the OSM segment tangent')
const bridgeModel = build(bridgePlace.id, 0)
const bridgeDeckMesh = bridgeModel.getObjectByName('bridge-flat-deck')
const bridgeRampMesh = bridgeModel.getObjectByName('bridge-approach-ramps')
const bridgePaversMesh = bridgeModel.getObjectByName('bridge-long-stone-pavers')
assert.ok(bridgeDeckMesh && bridgeRampMesh && bridgePaversMesh, 'bridge deck, ramps, and pavers are explicit meshes')
bridgeModel.updateMatrixWorld(true)
const THREE = await import('three')
const doorLandingCases = [
  { id: 'js-neikeng-station', mesh: 'neikeng-station-door-forecourt', label: 'Neikeng station' },
  { id: 'js-dongshi-old-street', mesh: 'dongshi-street-door-forecourt', label: 'Dongshi street' },
]
for (const testCase of doorLandingCases) {
  const place = places.find(candidate => candidate.id === testCase.id)
  const model = build(testCase.id, 0)
  const forecourt = model.getObjectByName(testCase.mesh)
  assert.ok(place && forecourt, `${testCase.label} has a named door forecourt`)
  model.updateMatrixWorld(true)
  const ray = new THREE.Raycaster(
    new THREE.Vector3(place.door[0], 4, place.door[1]),
    new THREE.Vector3(0, -1, 0),
  )
  const landingHit = ray.intersectObject(model, true)[0]
  assert.ok(landingHit, `${testCase.label} door has a raycast landing surface`)
  assert.equal(landingHit.object.name, testCase.mesh, `${testCase.label} door lands on its forecourt`)
  assert.ok(Math.abs(landingHit.point.y - 0.05) < 1e-5,
    `${testCase.label} forecourt is nearly flush with the ground`)
}
const deckBounds = new THREE.Box3().setFromObject(bridgeDeckMesh)
const rampBounds = new THREE.Box3().setFromObject(bridgeRampMesh)
assert.equal(deckBounds.min.z, -34, 'flat slab begins exactly where its surface query begins')
assert.equal(deckBounds.max.z, 34, 'flat slab ends exactly where the two ramps begin')
assert.equal(rampBounds.min.z, -42, 'negative ramp reaches its flat apron endpoint')
assert.equal(rampBounds.max.z, 42, 'positive ramp reaches its flat apron endpoint')
assert.ok(bridgeModel.userData.bridge.paverCount > 150, 'long slabs and staggered joints are modelled')
assert.equal(bridgeModel.userData.bridge.railing, 'square-post-single-rail')
assert.equal(bridgeModel.userData.bridge.pavilionCount, 0, 'short sampled bridge segment stays open')
for (let i = 1; i < bridgeRampMesh.geometry.attributes.normal.count; i++) {
  assert.ok(bridgeRampMesh.geometry.attributes.normal.getY(i) > 0,
    'both approach ramps have upward-facing normals')
}
const anpingSources = places.find(place => place.id === 'js-anhai-anping-bridge').sources
const cctvAnpingUrl = 'https://tv.cctv.com/2017/01/10/VIDEoL0ypOIqeEzzZDwxMr88170110.shtml'
assert.ok(anpingSources.some(source => source.url === cctvAnpingUrl && source.kind === 'preview'
  && source.time === '10:00.000' && source.title.includes('安海镇')
  && source.note.includes('央视网') && source.note.includes('不推断桥宽')),
  'Anping 10:00 close-up retains source metadata and is used only for stone material')
assert.ok(anpingSources.some(source => source.url === cctvAnpingUrl && source.kind === 'preview'
  && source.time === '29:10.000' && source.note.includes('未出现桥体')),
  'Anping 29:10 waterscape is not mislabeled as bridge evidence')
const qztvAnpingSources = anpingSources.filter(source => source.url.includes('wq95wqbDnMKyd8KiwqzChnt0w5nChcKowoXDm8KCwpzDiMOdwoLDjHFw'))
for (const time of ['00:00:01', '00:01:00', '00:01:15', '00:01:30']) {
  assert.ok(qztvAnpingSources.some(source => source.kind === 'frame' && source.time === time),
    `Anping corrected frame ${time} is retained`)
}
assert.ok(qztvAnpingSources.find(source => source.time === '00:01:15').note.includes('不是鞋履近景'),
  'corrected 01:15 description is used for axial long-slab paving')
assert.ok(qztvAnpingSources.find(source => source.time === '00:01:30').note.includes('不是林荫引桥'),
  'corrected 01:30 description does not imply a tree-lined approach')
const neikengSources = places.find(place => place.id === 'js-neikeng-station').sources
assert.ok(neikengSources.some(source => source.url === 'https://www.bilibili.com/video/BV16cx4zoEHX'
  && source.kind === 'lead' && source.title === '傍晚实拍晋江市内坑镇街景'
  && source.note.includes('周队长-') && source.note.includes('未确认')),
  'Neikeng lead is retained without visual claims')
const shenhu = places.find(place => place.id === 'js-shenhu-port')
const shenhuFrames = shenhu.sources.filter(source => source.kind === 'frame' || source.kind === 'preview')
assert.ok(shenhuFrames.some(source => source.kind === 'preview' && source.time === '10:20.000'
  && source.url.includes('VIDE5aPAZPRhGr4mLkFLjRla260513') && source.note.includes('深沪相关专题')),
  'Shenhu 10:20 corrected sample is retained')
assert.ok(shenhuFrames.some(source => source.kind === 'preview' && source.time === '10:55.000'
  && source.note.includes('不能锁定具体泊位')),
  'Shenhu 10:55 sample retains its berth limitation')
assert.ok(shenhuFrames.some(source => source.kind === 'frame' && source.time === '00:00:22'
  && source.note.includes('橙红救生圈')),
  'Shenhu port close-up contributes boat fittings')
assert.equal(shenhuFrames.some(source => source.time === '11:00.000'), false,
  'incorrect underwater 11:00 sample is excluded')
const portModel = build(shenhu.id, 0)
const boatGroups = portModel.children.filter(node => node.name === 'shenhu-blue-white-fishing-boat')
assert.equal(boatGroups.length, 6, 'near LOD has a moored boat row')
assert.equal(portModel.getObjectByName('shenhu-long-stone-breakwater')?.name, 'shenhu-long-stone-breakwater')
assert.equal(portModel.getObjectByName('shenhu-quay-white-longitudinal-marking')?.name,
  'shenhu-quay-white-longitudinal-marking')
let lifebuoys = 0
let rigging = 0
portModel.traverse(node => {
  if (node.name === 'orange-red-lifebuoy') lifebuoys++
  if (node.name === 'fishing-boat-rigging') rigging++
})
assert.equal(lifebuoys, 12, 'each detailed boat carries visible orange-red rings')
assert.ok(boatGroups.every(group => group.children.some(child => child.name === 'white-wheelhouse')
  && group.children.some(child => child.name === 'blue-painted-steel-hull')
  && group.children.some(child => child.name === 'dark-fishing-boat-chimney')
  && group.children.some(child => child.name === 'fishing-boat-mast')
  && group.children.some(child => child.name === 'fishing-boat-horizontal-rack')),
  'boats have blue hulls, white cabins, dark chimneys, masts, and rack bars')
assert.ok(rigging >= 24, 'detailed boats carry visible rigging')
const tangdong = places.find(place => place.id === 'js-jingjing-tangdong')
const tangdongTimes = tangdong.sources.filter(source => source.url.includes('VIDEJJs5wVwL7AkJXHZGKRDt160503'))
for (const time of ['12:00.000', '15:00.000', '18:00.000']) {
  assert.ok(tangdongTimes.some(source => source.kind === 'preview' && source.time === time),
    `Tangdong preview ${time} is retained`)
}
const tangdongModel = build(tangdong.id, 0)
assert.ok(tangdongModel.getObjectByName('tangdong-mixed-wall-stone-course'))
assert.ok(tangdongModel.getObjectByName('tangdong-mixed-wall-brick-course'))
assert.ok(tangdongModel.getObjectByName('tangdong-covered-corridor-dark-roof'))
assert.ok(tangdongModel.children.filter(node => node.name === 'tangdong-corridor-white-square-column').length >= 4)

const reports = []
for (const place of places) {
  assert.match(place.id, /^js-[a-z0-9-]+$/)
  assert.equal(place.district, '晋江市')
  assert.ok(Number.isFinite(place.lon) && Number.isFinite(place.lat))
  assert.equal(place.door.length, 2)
  assert.equal(blocked(place.id, place.door[0], place.door[1]), false, `${place.id} door is clear`)
  assert.ok(Array.isArray(place.sources) && place.sources.length >= 1)
  for (const source of place.sources) {
    assert.ok(source.url && source.title && source.kind && Object.hasOwn(source, 'time') && source.note)
    assert.ok(['frame', 'preview', 'photo', 'map', 'text', 'lead'].includes(source.kind))
  }

  const lodStats = []
  for (const lod of [0, 1, 2]) {
    const model = build(place.id, lod)
    assert.equal(model.name, place.id)
    assert.ok(model.children.length > 0, `${place.id} LOD ${lod} has meshes`)
    model.updateMatrixWorld(true)
    const bounds = new THREE.Box3().setFromObject(model)
    const lowerBoundTolerance = place.id === 'js-anhai-anping-bridge' ? 0.025 : 1e-4
    assert.ok(bounds.min.y >= -lowerBoundTolerance && bounds.max.y <= 25,
      `${place.id} LOD ${lod} has no meaningful below-ground mesh and remains below 25 m`)
    let triangles = 0
    model.traverse(node => {
      if (node.isMesh) triangles += (node.geometry.index?.count ?? node.geometry.attributes.position.count) / 3
    })
    lodStats.push({ lod, meshes: model.children.length, triangles: Math.round(triangles) })
  }
  assert.ok(lodStats[0].triangles >= lodStats[1].triangles, `${place.id} LOD 1 does not exceed LOD 0`)
  assert.ok(lodStats[1].triangles >= lodStats[2].triangles, `${place.id} LOD 2 does not exceed LOD 1`)
  reports.push({ id: place.id, door: place.door, doorSurface: surface(place.id, ...place.door), lodStats })
}

assert.throws(() => build('js-missing', 0), /Unknown JS model id/)
console.log(JSON.stringify({ places: places.length, reports }, null, 2))
