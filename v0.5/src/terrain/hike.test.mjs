// 在 v0.5 下运行 node --experimental-strip-types --test src/terrain/hike.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { registerHooks } from 'node:module'
import { Group, Scene } from 'three'
import { focusSeconds, hikePlans, hikeRun, readBook } from './hikeCore.ts'
import { hikeMarkers } from './hikeMarkers.ts'
import { Locomotion, gaitSpeeds } from '../locomotion.ts'

// 仅在载入真实山线时补全 Vite 的导入行为。地形解码、投影、插值都走生产代码。
const hooks = registerHooks({
  resolve(specifier, context, next) {
    return next(specifier === './height' ? './height.ts' : specifier, context)
  },
  load(url, context, next) {
    if (url.endsWith('/height.json?raw')) {
      const text = readFileSync(new URL(url), 'utf8')
      return { shortCircuit: true, format: 'module', source: 'export default ' + JSON.stringify(text) }
    }
    const mod = next(url, context)
    if (!url.endsWith('/height.ts')) return mod
    return { ...mod, source: String(mod.source).replace('import.meta.env.VITE_WEST100', 'undefined') }
  }
})
const { mountainRoute, names } = await import('./route.ts')
const { terrainY } = await import('./height.ts')
hooks.deregister()

const guide = mountainRoute()
const available = hikePlans({ ...guide, names, index: 0 })
assert.deepEqual(available.map(p=>p.id), ['entry'])
assert.equal(guide.direction, 0)

// The base map stops 220 m up the path. Keep the two-guide, shared-station
// and inside-corner regressions on a synthetic right angle, separate from map data.
function extra(index) {
  const shift = index ? 0 : 24
  const bend = 2 + shift
  const at = s => s < bend
    ? { x: 0, z: s-bend, dx: 0, dz: 1 }
    : { x: s-bend, z: 0, dx: 1, dz: 0 }
  const nearest = (x,z) => {
    const s = Math.max(0,x) > Math.max(0,-z) ? bend + Math.max(0,x) : bend + Math.min(z,0)
    const p=at(s)
    return {s,offset:Math.hypot(p.x-x,p.z-z)}
  }
  return hikePlans({index,at,nearest,stops:[0,60+shift,90+shift,205+shift,290+shift],
    names:['老君岩像前','转角','山腰岔口','峰旁公路','终点']})
}
const rock = extra(1), town = extra(0)
town.splice(1,0,available[0])
const peak = town[0]
const bearing = (p, q) => Math.atan2(q.x - p.x, q.z - p.z)
const close = (x, y) => assert.ok(Math.abs(x - y) < .001, x + ' ≠ ' + y)

function travel(run, plan, from, to, { manual = true, foot = true, dt = .05, speed = 2.95 } = {}) {
  const n = Math.max(1, Math.ceil(Math.abs(to - from) / (speed * dt)))
  let frame
  for (let i = 1; i <= n; i++) {
    const { x, z, dx, dz } = plan.at(from + (to - from) * i / n)
    frame = run.tick(dt, x, z, Math.atan2(dx, dz), foot, manual)
    assert.equal(frame.stamp, undefined, '移动中不可盖印')
  }
  return frame
}

function observe(run, mark, view = mark) {
  const yaw = bearing(mark, view.look)
  let held = false
  for (let i = 0; i < Math.ceil(focusSeconds / .05) + 3; i++) {
    const f = run.tick(.05, mark.x, mark.z, yaw, true, false)
    if (f.stamp) {
      assert.ok(held)
      assert.equal(f.stamp, view.glyph)
      return f
    }
    if (f.cue === 'hold') {
      held = true
      assert.ok(f.focus > 0 && f.focus < 1)
    } else assert.equal(f.cue, 'look')
  }
  assert.fail('持续对准后仍未获得「' + view.glyph + '」')
}

test('两条山线共用石阶和峰点，站距各自独立，关闭地形时不生成章节', () => {
  assert.deepEqual(hikePlans({ stops: [], names: [], index: 0 }), [])
  for (const index of [0, 2]) {
    const a = town[index], b = rock[index]
    assert.notEqual(a.start, b.start)
    for (const [i, p] of a.marks.entries()) {
      close(p.x, b.marks[i].x)
      close(p.z, b.marks[i].z)
    }
  }
  const top = peak.marks.at(-1)
  close(top.s - peak.start, 85)
  const [entry]=available, start=entry.at(entry.start), end=entry.marks.at(-1)
  assert.ok(terrainY(end.x,end.z)>terrainY(start.x,start.z),'泉山路应加载真实游戏高程包')
  close(top.look.x - top.x, 2.82)
  close(top.look.z - top.z, 2.62)
})

for (const plan of [...town, ...rock]) {
  test((plan.id==='entry'?'泉山路线':plan.route?'模拟支线':'模拟共线') + ' · ' + plan.title + ' · 前望和回望各走一次', () => {
    let record
    for (const choice of [0, 1]) {
      const run = hikeRun(plan, record)
      let from = run.start
      for (const [i, mark] of plan.marks.entries()) {
        travel(run, plan, from, mark.s, { dt: choice ? 1 / 30 : 1 / 60, speed: choice ? 4.65 : 1.56 })
        close(run.verified, mark.s)
        const f = observe(run, mark, i === 1 && choice ? mark.other : mark)
        assert.equal(f.cue, i === 2 ? 'done' : 'walk')
        assert.equal(run.index, i + 1)
        if (i < 2) assert.equal(run.checkpoint().seen, record?.seen ?? 0)
        from = mark.s
      }
      assert.equal(run.complete, true)
      record = run.checkpoint()
      assert.deepEqual(record, { index: 0, choice, seen: choice ? 3 : 1 })
      const p = plan.marks.at(-1)
      const after = run.tick(.1, p.x, p.z, 0, true, false)
      assert.equal(after.cue, 'done')
      assert.equal(after.stamp, undefined)
    }
  })
}

test('转向、移动、暂停会打断凝视，跨过整圈角度仍可对准', () => {
  const run = hikeRun(peak), p = peak.marks[0], yaw = bearing(p, p.look)
  travel(run, peak, run.start, p.s)
  const tick = (angle = yaw, manual = false, dt = .1) => run.tick(dt, p.x, p.z, angle, true, manual)
  for (let i = 0; i < 15; i++) assert.equal(tick(yaw + Math.PI).cue, 'look')
  assert.equal(tick().cue, 'look')
  assert.equal(tick(yaw + Math.PI * 2).cue, 'hold')
  assert.equal(tick(yaw, true).focus, 0)
  assert.equal(tick().cue, 'hold')
  assert.equal(tick(yaw, false, 0).cue, 'pause')
  assert.equal(tick(yaw, false, 60).cue, 'hold')
  assert.equal(tick(yaw + .3).focus, 0)
  assert.equal(run.index, 0)
  observe(run, p)
})

test('跟着屏幕箭头走，原有行走加减速和转弯后仍可在圈内停步取景', () => {
  // 30 Hz view, 120 Hz body. Model a player correcting their direction every
  // 0.2 s. This simulates input for tests only, never feeds a game controller.
  for (const plan of [...town, rock[1]]) {
    const run = hikeRun(plan), motion = new Locomotion(terrainY)
    let { x, z, dx, dz } = plan.at(run.start)
    let yaw = Math.atan2(dx, dz)
    motion.reset(x, z, terrainY(x, z), yaw)
    let cue = run.tick(1 / 30, x, z, yaw, true, false)
    for (let i = 0; !run.complete && i < 4200; i++) {
      if (i % 6 === 0) yaw += Math.max(-.65, Math.min(.65, cue.turn))
      const moving = cue.cue === 'walk' || cue.cue === 'return'
      for (let j = 0; j < 4; j++) {
        motion.plan(1 / 120, motion.heading, moving ? Math.sin(yaw) : 0, moving ? Math.cos(yaw) : 0, gaitSpeeds.walk, terrainY(x, z))
        const u = motion.vx / 120, v = motion.vz / 120
        x += u
        z += v
        motion.commit(1 / 120, x, z, terrainY(x, z), u, v)
      }
      cue = run.tick(1 / 30, x, z, yaw, true, moving)
    }
    assert.ok(run.complete, plan.title + ' 卡在第 ' + (run.index + 1) + ' 处，' + JSON.stringify(cue))
  }
})

test('模拟支线走内弯时投影切换仍可前进，瞬移到转角后不能补领', () => {
  const plan=rock[1], start=plan.at(0), mark=plan.marks[0]
  for(const hz of [24,60,144]){
    const run=hikeRun(plan)
    let from=start
    for(const target of [{x:start.x+1,z:start.z+2},mark]){
      const count=Math.ceil(hz*Math.hypot(target.x-from.x,target.z-from.z)/2.7)
      for(let k=1;k<=count;k++){
        const x=from.x+(target.x-from.x)*k/count,z=from.z+(target.z-from.z)*k/count
        const f=run.tick(1/hz,x,z,bearing(from,target),true,true)
        assert.notEqual(f.cue,'return')
      }
      from=target
    }
    close(run.verified,mark.s)
    observe(run,mark)
    const skip=hikeRun(plan)
    skip.tick(1/hz,mark.x,mark.z,0,true,true)
    skip.tick(1/hz,mark.x+.01,mark.z,0,true,true)
    close(skip.verified,0)
  }
})

test('撞墙原地按键、往返刷步数、走过头都不能跳站，回到目标可以继续', () => {
  const run = hikeRun(peak), s = run.start, p = peak.marks[0], a = peak.at(s)
  for (let i = 0; i < 100; i++) run.tick(.1, a.x, a.z, 0, true, true)
  close(run.verified, s)
  for (let i = 0; i < 4; i++) {
    travel(run, peak, s, s + 3)
    travel(run, peak, s + 3, s)
  }
  close(run.verified, s + 3)
  travel(run, peak, s, p.s + 5)
  close(run.verified, p.s)
  assert.equal(run.index, 0)
  travel(run, peak, p.s + 5, p.s)
  observe(run, p)
  assert.equal(run.index, 1)
})

test('松手滑行后的原地按键不会补记步数，跳段折返的路标落在已走位置', () => {
  const run = hikeRun(peak), s = run.start, p = peak.at(s + .6)
  travel(run, peak, s, s + .6, { manual: false })
  run.tick(.05, p.x, p.z, 0, true, true)
  close(run.verified, s)
  const scene = new Scene(), markers = hikeMarkers(scene, terrainY)
  markers.show(peak, 0, peak.marks[0].s, 0, run.verified)
  const pos = scene.children[0].geometry.attributes.position
  const a = peak.at(s)
  const radius = Math.hypot(pos.getX(0) - a.x, pos.getZ(0) - a.z)
  assert.ok(radius > 1.2 && radius < 1.5)
  markers.dispose()
})

test('代走、非步行、超速、瞬移后原地凝视均无奖励，补走有效', () => {
  const p = peak.marks[0], yaw = bearing(p, p.look)
  for (const mode of [{ manual: false }, { foot: false }, { speed: 12 }, { speed: 1000 }]) {
    const run = hikeRun(peak)
    travel(run, peak, run.start, p.s, mode)
    for (let i = 0; i < 20; i++) {
      const frame = run.tick(.1, p.x, p.z, yaw, true, false)
      assert.equal(frame.cue, 'return')
      assert.equal(frame.stamp, undefined)
    }
    close(run.verified, run.start)
    assert.deepEqual(run.checkpoint(), { index: 0, choice: 0, seen: 0 })
    travel(run, peak, p.s, run.start)
    travel(run, peak, run.start, p.s)
    observe(run, p)
  }
})

test('偏离山线给出折返方向，远离后暂停且保留已走位置', () => {
  const run = hikeRun(peak), s = run.start + 2
  travel(run, peak, run.start, s)
  const p = peak.at(s)
  const aside = d => run.tick(.1, p.x + p.dz * d, p.z - p.dx * d, 0, true, true)
  aside(9)
  const back = aside(9)
  assert.equal(back.cue, 'return')
  assert.ok(Number.isFinite(back.turn))
  assert.ok(back.metres > 4)
  assert.equal(aside(200).cue, 'away')
  close(run.verified, s)
})

test('断点仅保存已盖印的站，切换共线山线后可接续回望结局', () => {
  const run = hikeRun(peak)
  const [first, middle] = peak.marks
  travel(run, peak, run.start, first.s)
  observe(run, first)
  travel(run, peak, first.s, middle.s)
  observe(run, middle, middle.other)
  travel(run, peak, middle.s, middle.s + 10)
  const book = readBook(JSON.stringify({ peak: run.checkpoint() }))
  assert.deepEqual(book.peak, { index: 2, choice: 1, seen: 0 })
  const plan = rock[0], resumed = hikeRun(plan, book.peak), end = plan.marks[2]
  close(resumed.start, plan.marks[1].s)
  travel(resumed, plan, resumed.start, end.s)
  observe(resumed, end)
  assert.deepEqual(resumed.checkpoint(), { index: 0, choice: 1, seen: 2 })
})

test('损坏、未知或越界的存档不会污染可用章节', () => {
  for (const raw of [null, 'null', '{', '[]']) assert.deepEqual(readBook(raw), {})
  const valid = { index: 1, choice: 0, seen: 2 }
  const raw = JSON.stringify({
    peak: { ...valid, extra: true }, steps: { ...valid, index: 3 },
    entry: { ...valid, choice: '1' }, rock: { ...valid, seen: 4 }, fake: valid
  })
  assert.deepEqual(readBook(raw), { peak: valid })
})

test('场景标记沿地形绘制，凝视仅刷新颜色，隐藏和重复释放不会影响其他对象', () => {
  const scene = new Scene(), other = new Group()
  scene.add(other)
  const markers = hikeMarkers(scene, terrainY), mesh = scene.children[1]
  assert.equal(mesh.visible, false)
  const geo = mesh.geometry, { position, color } = geo.attributes
  let geometries = 0, materials = 0
  geo.addEventListener('dispose', () => geometries++)
  mesh.material.addEventListener('dispose', () => materials++)
  markers.show(peak, 0, peak.start, 0)
  assert.equal(mesh.visible, true)
  assert.ok(geo.drawRange.count > 0 && geo.drawRange.count <= position.count)
  for (let i = 0; i < geo.drawRange.count; i++) {
    const h = terrainY(position.getX(i), position.getZ(i))
    assert.ok(Math.abs(position.getY(i) - h - .12) < .04)
  }
  const version = position.version, initial = color.array.slice()
  markers.show(peak, 0, peak.start, .5)
  assert.equal(position.version, version)
  assert.notDeepEqual(color.array, initial)
  markers.show(peak, 0, peak.marks[0].s + 5, 0)
  assert.ok(position.version > version)
  markers.hide()
  assert.equal(mesh.visible, false)
  markers.show(peak, 1, peak.start, 0)
  assert.equal(mesh.visible, true)
  markers.dispose()
  markers.dispose()
  markers.show(peak, 0, peak.start, 0)
  assert.equal(mesh.visible, false)
  assert.deepEqual(scene.children, [other])
  assert.deepEqual([geometries, materials], [1, 1])
})

test('无可通行地面、无效站点或站距时不显示标记', () => {
  const scene = new Scene(), markers = hikeMarkers(scene, () => null)
  for (const [index, s] of [[0, peak.start], [3, peak.start], [0, NaN]]) {
    markers.show(peak, index, s, 0)
    assert.equal(scene.children[0].visible, false)
  }
  markers.dispose()
  assert.equal(scene.children.length, 0)
})
