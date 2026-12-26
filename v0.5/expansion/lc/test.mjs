import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import * as THREE from 'three'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '../../..')
const places = JSON.parse(readFileSync(join(here, 'places.json'), 'utf8'))
const legacy = JSON.parse(readFileSync(join(here, 'legacy-sources.json'), 'utf8'))
const media = JSON.parse(readFileSync(join(root, 'v0.3/expansion/media/index.json'), 'utf8'))
const broadcast = JSON.parse(readFileSync(join(root, 'v0.3/expansion/broadcast/index.json'), 'utf8'))
const jinlongSurfaceHeights = []
const ids = new Set(places.map((p) => p.id))
assert.equal(places.length, 10, 'expected eight street anchors plus the extra heritage site and high-tech place')
assert.equal(ids.size, places.length, 'place ids must be unique')
assert.equal(new Set(places.map((p) => p.town)).size, 8, 'the eight administrative street names are represented')
assert.equal(legacy.length, 2, 'existing West Street and Zhongshan sources are kept in a separate legacy index')
assert.ok(!ids.has('lc-kaiyuan-west-street-existing') && !ids.has('lc-lizhong-zhongshan-existing'), 'legacy evidence must not create new places')
for (const row of legacy) {
  assert.equal(typeof row.name, 'string')
  assert.equal(typeof row.summary, 'string')
  assert.ok(Array.isArray(row.sources) && row.sources.length > 0)
  for (const s of row.sources) {
    assert.ok(['frame', 'preview', 'photo', 'map', 'text', 'lead'].includes(s.kind))
    assert.equal(typeof s.url, 'string')
    assert.equal(typeof s.title, 'string')
    assert.equal(typeof s.time, 'string')
    assert.equal(typeof s.note, 'string')
  }
}
const westLegacy = legacy.find((row) => row.name.includes('西街'))
const cctv = media.items.find((item) => item.id === 'cctv-west-street-20190328')
assert.ok(westLegacy && cctv, 'CCTV West Street evidence is present in both source indexes')
assert.deepEqual(westLegacy.sources.filter((s) => s.kind === 'preview').map((s) => s.time), ['02:12.000', '02:49.000', '03:11.000'])
assert.deepEqual(westLegacy.sources.filter((s) => s.kind === 'preview').map((s) => s.url), cctv.sources.map((s) => s.url))
assert.ok(westLegacy.parameters[0].basisTimes.includes('02:49.000'), 'legacy evidence parameters retain traceable timecodes')
const tianhou = places.find((p) => p.id === 'lc-linjiang-tianhou')
const deji = places.find((p) => p.id === 'lc-linjiang-deji')
assert.ok(tianhou.sources.some((s) => s.kind === 'frame' && s.time === '00:01:05' && s.observation?.confidence === 'low'))
assert.ok(deji.sources.some((s) => s.kind === 'frame' && s.time === '00:00:20' && s.observation?.locationUncertainty))
for (const time of ['00:00:20', '00:01:05']) {
  const indexed = broadcast.find((s) => s.group === 'lc' && s.time === time)
  assert.ok(indexed, `broadcast index contains LC frame ${time}`)
  const attached = [...tianhou.sources, ...deji.sources].find((s) => s.time === time)
  assert.ok(attached, `LC place sources contain broadcast frame ${time}`)
  assert.equal(attached.url, indexed.url)
  assert.equal(attached.title, indexed.title)
  assert.equal(attached.kind, indexed.kind)
  assert.equal(attached.author, '李杨、黄武钢')
  assert.equal(typeof attached.note, 'string')
}
for (const p of places) {
  assert.match(p.id, /^lc-[a-z0-9-]+$/)
  assert.equal(p.district, '鲤城区')
  assert.ok(p.town.endsWith('街道'))
  assert.ok(Number.isFinite(p.lon) && Number.isFinite(p.lat))
  assert.ok(Array.isArray(p.sources) && p.sources.length > 0)
  for (const s of p.sources) {
    assert.ok(['frame', 'preview', 'photo', 'map', 'text', 'lead'].includes(s.kind))
    assert.equal(typeof s.url, 'string')
    assert.equal(typeof s.title, 'string')
    assert.equal(typeof s.time, 'string')
    assert.equal(typeof s.note, 'string')
  }
}

const tmp = mkdtempSync(join(here, '.verify-'))
try {
  execFileSync(process.execPath, [
    join(root, 'node_modules/typescript/bin/tsc'),
    '--target', 'ES2022',
    '--module', 'ESNext',
    '--moduleResolution', 'Bundler',
    '--strict',
    '--skipLibCheck',
    '--outDir', tmp,
    join(here, 'models.ts'),
  ], { cwd: root, stdio: 'inherit' })

  const modelModule = await import(pathToFileURL(join(tmp, 'models.js')).href)
  for (const p of places) {
    const meshCounts = []
    for (const lod of [0, 1, 2]) {
      const group = modelModule.build(p.id, lod)
      assert.ok(group instanceof THREE.Group, `${p.id} LOD ${lod} is a Three.js group`)
      let meshes = 0
      group.traverse((o) => { if (o instanceof THREE.Mesh) meshes++ })
      const bounds = new THREE.Box3().setFromObject(group)
      assert.equal(modelModule.blocked(p.id, p.door[0], p.door[1]), false, `${p.id} landing is clear`)
      if (p.id === 'lc-jinlong-industry') {
        group.updateMatrixWorld(true)
        for (const [label, z] of [['door', p.door[1]], ['one-meter-forward', p.door[1] + 1]]) {
          const ray = new THREE.Raycaster(new THREE.Vector3(p.door[0], 8, z), new THREE.Vector3(0, -1, 0), 0, 8)
          const hits = ray.intersectObject(group, true)
          assert.ok(hits.length > 0, `Jinlong ${label} has a walkable ground surface`)
          assert.ok(hits[0].point.y <= 0.15, `Jinlong ${label} surface stays at or below 0.15m`)
          jinlongSurfaceHeights.push(hits[0].point.y)
        }
      }
      meshCounts.push(meshes)
      assert.ok(meshes > 0, `${p.id} LOD ${lod} has visible geometry`)
      assert.ok(Number.isFinite(bounds.min.x) && Number.isFinite(bounds.max.z), `${p.id} bounds are finite`)
      assert.ok(bounds.min.y >= -1e-6, `${p.id} LOD ${lod} does not dip below ground`)
    }
    assert.ok(meshCounts[0] >= meshCounts[1] && meshCounts[1] >= meshCounts[2], `${p.id} LOD detail is monotonic`)
    const [x1, z1, x2, z2] = ({
      'lc-kaiyuan-xihu': [-22, -12, -8, 9],
      'lc-lizhong-yuanhe': [-15, -17, 15, 6],
      'lc-haibin-xinmen': [-31, -14, -18, 6],
      'lc-linjiang-tianhou': [-16, -14, 16, 6],
      'lc-linjiang-deji': [-20, -14, -11, 6],
      'lc-jiangnan-south': [-23, -14, -8, 6],
      'lc-fuqiao-community': [-26, -15, -11, 7],
      'lc-jinlong-industry': [-27, -16, -7, 6],
      'lc-changtai-xiantang': [-24, -18, -10, 4],
      'lc-hightech-nanhuan': [-32, -23, -11, 9],
    })[p.id]
    assert.equal(modelModule.blocked(p.id, (x1 + x2) / 2, (z1 + z2) / 2), true, `${p.id} contains a blocked footprint`)
  }
  assert.equal(modelModule.blocked('lc-unknown', 0, 0), false, 'unknown ids stay non-blocking')
  for (const id of ['lc-kaiyuan-west-street-existing', 'lc-lizhong-zhongshan-existing']) {
    const legacyOnly = modelModule.build(id, 0)
    assert.equal(legacyOnly.children.length, 0, `${id} remains evidence-only with no empty build branch`)
  }
  const tianhouDetail = modelModule.build('lc-linjiang-tianhou', 0)
  const colors = new Set()
  tianhouDetail.traverse((o) => {
    if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshStandardMaterial) colors.add(o.material.color.getHex())
  })
  for (const color of [0x87352f, 0x54595a, 0x8a302c, 0xb5b6b1, 0x452e28]) {
    assert.ok(colors.has(color), `Tianhou model has a visible evidence-led material ${color.toString(16)}`)
  }
  console.log(`Jinlong door and 1m-forward raycast maximum surface height ${Math.max(...jinlongSurfaceHeights).toFixed(3)}m.`)
  console.log(`LC verification passed for ${places.length} places, ${places.length * 3} model builds, and ${legacy.length} legacy-source records.`)
} finally {
  rmSync(tmp, { recursive: true, force: true })
}
