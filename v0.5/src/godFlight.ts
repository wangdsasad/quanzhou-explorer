import {terrainY} from './terrain/height'
import {MathUtils, Vector3, type PerspectiveCamera} from 'three'
import {flightHud, type FlightEvents} from './godFlightHud'
import {nearbyEntrance} from './godFlightArea'

const {clamp, degToRad, radToDeg} = MathUtils
const minHeight = 1.5, maxHeight = 850
const speeds = [0.5, 1, 2, 4, 8, 16, 32, 50, 80, 120, 180, 260, 360, 480, 640]
const precision = 2, cruise = 80, express = 480

export function createGodFlight(
  cam: PerspectiveCamera, canvas: HTMLCanvasElement, bounds: readonly number[], events: FlightEvents
) {
  const [minX, minZ, maxX, maxZ] = bounds
  const nearby = nearbyEntrance()
  // Cross a large county in tens of seconds. Keep vertical travel controllable.
  const boostLimit = clamp(Math.max(maxX-minX,maxZ-minZ)/30,1600,3840)
  const hud = flightHud(events, changeSpeed, setSpeed, [precision, cruise, express])
  const aim = new Vector3()
  let active = false, yaw = 0, pitch = 0, originalFov = cam.fov
  let dragging: number | undefined, lastX = 0, lastY = 0
  let speed = cruise, wheelDelta = 0, lastWheel = 0
  let target: {x: number, z: number, name: string} | undefined

  function setSpeed(value: number) {
    speed = value
    hud.setting(speed, speeds[0], speeds[speeds.length - 1])
  }
  function changeSpeed(direction: number) {
    setSpeed(speeds[clamp(speeds.indexOf(speed) + direction, 0, speeds.length - 1)])
  }
  function wheel(e: WheelEvent) {
    if (!active || e.ctrlKey || !e.deltaY) return
    e.preventDefault()
    // Mouse wheels and high-resolution trackpads have very different step sizes.
    if (e.timeStamp - lastWheel > 200 || wheelDelta * e.deltaY < 0) wheelDelta = 0
    lastWheel = e.timeStamp
    wheelDelta += e.deltaMode === 0 ? e.deltaY : Math.sign(e.deltaY) * 100
    if (Math.abs(wheelDelta) >= 40) {
      changeSpeed(-Math.sign(wheelDelta))
      wheelDelta = 0
    }
  }
  function down(e: PointerEvent) {
    if (!active || dragging !== undefined || e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    dragging = e.pointerId
    lastX = e.clientX
    lastY = e.clientY
  }
  function move(e: PointerEvent) {
    if (e.pointerId !== dragging) return
    yaw -= (e.clientX - lastX) * .0041
    pitch = clamp(pitch - (e.clientY - lastY) * .0034, -1.563, 1.563)
    lastX = e.clientX
    lastY = e.clientY
    orient()
  }
  function release(e: PointerEvent) {
    if (dragging === e.pointerId) dragging = undefined
  }
  function pause() {
    if (dragging !== undefined && canvas.hasPointerCapture(dragging)) canvas.releasePointerCapture(dragging)
    dragging = undefined
    wheelDelta = 0
    hud.release()
    if (active) readout(0, '悬停')
  }
  function orient() {
    const horizontal = Math.cos(pitch)
    aim.set(Math.sin(yaw) * horizontal, Math.sin(pitch), Math.cos(yaw) * horizontal)
    cam.lookAt(aim.add(cam.position))
    cam.updateMatrixWorld()
  }
  function readout(actual: number, state: string) {
    const {x, y, z} = cam.position
    // World north is -Z. Convert to a clockwise compass bearing.
    const bearing = MathUtils.euclideanModulo(Math.round(180 - radToDeg(yaw)), 360)
    if (target && Math.hypot(x - target.x, z - target.z) > 350) target = undefined
    hud.update(x, y-terrainY(x,z), z, bearing, actual, state, target?.name, target ? '' : nearby(x,z))
  }
  function start(x: number, z: number, heading: number) {
    if (!active) {
      originalFov = cam.fov
      cam.fov = 62
      cam.updateProjectionMatrix()
      active = true
      hud.root.hidden = false
    }
    pause()
    target = undefined
    yaw = heading
    pitch = degToRad(-32)
    cam.position.set(clamp(x, minX, maxX), terrainY(x,z)+46, clamp(z, minZ, maxZ))
    orient()
    setSpeed(cruise)
    readout(0, '悬停')
  }
  function flyTo(x: number, z: number, name: string) {
    if (!active) start(x, z, Math.PI)
    if (cam.fov===56) {cam.fov=62;cam.updateProjectionMatrix();setSpeed(cruise)}
    pause()
    x = clamp(x, minX, maxX)
    z = clamp(z, minZ, maxZ)
    target = {x, z, name}
    // Preserve the viewing direction where possible. Flip the offset at the
    // boundary so even corner destinations are visible in front of the camera.
    const scale = clamp(1 / cam.aspect, 1, 1.65)
    let dx = -Math.sin(yaw) * 86 * scale, dz = -Math.cos(yaw) * 86 * scale
    if (x + dx < minX || x + dx > maxX) dx = -dx
    if (z + dz < minZ || z + dz > maxZ) dz = -dz
    cam.position.set(clamp(x + dx, minX, maxX), Math.max(terrainY(x,z)+104*scale,terrainY(x+dx,z+dz)+minHeight), clamp(z + dz, minZ, maxZ))
    dx = x - cam.position.x
    dz = z - cam.position.z
    yaw = Math.atan2(dx, dz)
    pitch = Math.atan2(terrainY(x,z)+7 - cam.position.y, Math.hypot(dx, dz))
    orient()
    readout(0, '悬停')
  }
  // Use the renderer's actual face and viewing point. The next manual movement
  // starts from this orientation, with no orbit lock or change to the avatar.
  function inspect(at: readonly number[], look: readonly number[], name: string) {
    const [x,y,z] = at, dx = look[0]-x, dy = look[1]-y, dz = look[2]-z
    if (!active || at.length!==3 || look.length!==3 || ![...at,...look].every(Number.isFinite)
        || x<minX || x>maxX || z<minZ || z>maxZ || y<minHeight || y>maxHeight || Math.hypot(dx,dy,dz)<.1) return false
    pause()
    target = {x:look[0],z:look[2],name}
    cam.position.set(x,Math.max(terrainY(look[0],look[2])+y,terrainY(x,z)+minHeight),z)
    cam.fov=56
    cam.updateProjectionMatrix()
    yaw=Math.atan2(dx,dz)
    pitch=Math.atan2(terrainY(look[0],look[2])+look[1]-cam.position.y,Math.hypot(dx,dz))
    orient()
    setSpeed(precision)
    readout(0,'精检')
    return true
  }
  function stop() {
    if (!active) return
    pause()
    active = false
    hud.root.hidden = true
    cam.fov = originalFov
    cam.updateProjectionMatrix()
  }
  function step(dt: number, keys: ReadonlySet<string>) {
    if (!active || !(dt > 0)) return
    const held = (key: string) => keys.has(key) || hud.held(key)
    const forward = Number(held('KeyW') || held('ArrowUp')) - Number(held('KeyS') || held('ArrowDown'))
    const right = Number(held('KeyD') || held('ArrowRight')) - Number(held('KeyA') || held('ArrowLeft'))
    const up = Number(held('KeyE')) - Number(held('KeyQ'))
    const magnitude = Math.hypot(forward, right, up)
    if (!magnitude) {
      readout(0, '悬停')
      return
    }
    const slow = held('Space'), fast = held('ShiftLeft') || held('ShiftRight')
    const rate = slow ? Math.min(precision, speed) : fast ? Math.min(boostLimit, speed * 8) : speed
    const distance = rate * dt / magnitude
    // Horizontal travel stays level, including while looking straight down.
    const sin = Math.sin(yaw), cos = Math.cos(yaw)
    const {x, y, z} = cam.position
    const nx = x + (forward * sin - right * cos) * distance
    const nz = z + (forward * cos + right * sin) * distance
    const ny = y + up * Math.min(distance,1600 * dt / magnitude)
    const base=terrainY(nx,nz)
    cam.position.set(clamp(nx, minX, maxX), clamp(ny, base+minHeight, base+maxHeight), clamp(nz, minZ, maxZ))
    cam.updateMatrixWorld()
    const p = cam.position
    const actual = Math.hypot(p.x - x, p.y - y, p.z - z) / dt
    const state = p.x !== nx || p.z !== nz ? '边界' : p.y !== ny ? (up > 0 ? '限高' : '最低')
      : rate <= precision ? '精检' : fast ? '加速' : '飞行'
    readout(actual, state)
  }

  canvas.addEventListener('wheel', wheel, {passive: false})
  canvas.addEventListener('pointerdown', down)
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerup', release)
  canvas.addEventListener('pointercancel', release)
  canvas.addEventListener('lostpointercapture', release)
  window.addEventListener('blur', pause)
  return {get active() { return active }, get yaw() { return yaw }, start, flyTo, inspect, stop, step, pause}
}
