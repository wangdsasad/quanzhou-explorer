import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {PI,clamp} from './geometry.js'
import {makeMaterials} from './surfaces.js'
import {buildMuseum} from './architecture.js'
import {atmosphere,reflectingPool,town} from './world.js'
import {gardens} from './garden.js'

const $=s=>document.querySelector(s),canvas=$('#model'),loading=$('#loading')
const vec=(...args)=>new T.Vector3(...args)
const presets=[
  [[0,61,168],[0,15.9,30],53.4],
  [[0,130,226],[0,5,75],54.8],
  [[0,3.65,179],[0,12.1,34],46],
  [[53,86,67],[0,31,1],46]
]
const touch=matchMedia('(pointer:coarse)').matches
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
const tips=$('#tips')
const orbitTips=touch?'<span>单指旋转</span><span>双指缩放与平移</span><span>双击聚焦</span>':tips.innerHTML
const flightTips=touch?'<span>单指环顾</span><span>双指捏合前进或后退</span>':'<span>拖动环顾</span><span>W A S D 移动</span><span>Q / E 升降</span><span>Shift 加速</span>'
tips.innerHTML=orbitTips
let msgTimer
function toast(msg){
  const el=$('#message')
  el.textContent=msg
  el.classList.add('visible')
  clearTimeout(msgTimer)
  msgTimer=setTimeout(()=>el.classList.remove('visible'),2150)
}
function init(){
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(51.8,1,.18,3200)
  const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:true,powerPreference:'high-performance'})
  renderer.outputColorSpace=T.SRGBColorSpace
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.needsUpdate=true
  atmosphere(scene,Math.min(renderer.capabilities.maxTextureSize,touch?2048:4096))
  const mats=makeMaterials()
  const museum=buildMuseum(scene,mats)
  gardens(scene,mats)
  town(scene,mats)
  const water=reflectingPool(scene)
  const poolBounds=new T.Box3().setFromObject(water)
  const view=new T.Frustum(),viewProjection=new T.Matrix4()
  const controls=new OrbitControls(camera,canvas)
  controls.minDistance=1.1
  controls.maxDistance=520
  controls.enableDamping=true
  controls.dampingFactor=.122
  controls.panSpeed=.86
  controls.rotateSpeed=.55
  controls.zoomSpeed=1.03
  controls.maxPolarAngle=PI-.08
  controls.autoRotateSpeed=.83
  const buttons=[...document.querySelectorAll('[data-view]')]
  const flight=$('#flight'),spin=$('#spin'),guide=$('#guide')
  const pressed=(btn,on)=>btn.setAttribute('aria-pressed',String(on))
  const keys=new Set(),dragPoints=new Map()
  const ray=new T.Raycaster(),pointer=new T.Vector2()
  const pickable=[...museum.children,...scene.getObjectByName('馆前广场与庭园').children.filter(m=>!m.material.transparent&&!m.name.includes('tree')),water]
  let fov=53.4,free=false,transition=null,invalid=true
  let flyDistance=100,oldTime=performance.now(),startTouch=null,lastTap=null
  const orientation=new T.Euler(0,0,0,'YXZ')
  const previous=vec(),sweep=new T.Raycaster()
  const walls=museum.children.filter(m=>!m.material.transparent)
  // Sweep the camera movement rather than testing only the final point, so a fast dolly
  // cannot jump through the thin outer shell. Preset changes can travel over the roof.
  function preventClipping(pos){
    if(previous.lengthSq()===0||Math.min(previous.y,pos.y)>45)return
    if((Math.sign(pos.x)===Math.sign(previous.x)&&Math.min(Math.abs(pos.x),Math.abs(previous.x))>74)||
       (Math.sign(pos.z)===Math.sign(previous.z)&&Math.min(Math.abs(pos.z),Math.abs(previous.z))>87))return
    const move=pos.clone().sub(previous),distance=move.length()
    if(distance<.0001)return
    sweep.far=distance+.64
    sweep.set(previous,move.normalize())
    const hit=sweep.intersectObjects(walls,false)[0]
    if(hit)pos.copy(previous).addScaledVector(move,Math.max(0,hit.distance-.64))
  }
  function projection(){
    camera.aspect=innerWidth/Math.max(innerHeight,1)
    // Keep a horizontal field wide enough for the flared roof tips on tall screens.
    camera.fov=Math.min(119,2*Math.atan(Math.tan(fov*PI/360)*Math.max(1,1.54/camera.aspect))*180/PI)
    camera.updateProjectionMatrix()
    invalid=true
  }
  function resize(){
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.8,Math.sqrt(3200000/(innerWidth*innerHeight))))
    renderer.setSize(innerWidth,innerHeight,false)
    projection()
  }
  function setSelected(view){
    buttons.forEach((btn,i)=>pressed(btn,i===view&&!free))
  }
  function stopSpin(){
    controls.autoRotate=false
    pressed(spin,false)
    spin.title='自动环绕 (空格)'
    spin.setAttribute('aria-label','自动环绕')
  }
  function setFlight(enabled){
    if(free===enabled)return
    stopSpin()
    transition=null
    free=enabled
    controls.enabled=!enabled
    pressed(flight,enabled)
    tips.innerHTML=free?flightTips:orbitTips
    setSelected(-1)
    dragPoints.clear()
    if(free){
      flyDistance=clamp(camera.position.distanceTo(controls.target),2,180)
      orientation.setFromQuaternion(camera.quaternion,'YXZ')
    }else{
      const dir=camera.getWorldDirection(vec())
      ray.set(camera.position,dir)
      const hit=ray.intersectObjects(pickable,false)[0]
      controls.target.copy(camera.position).addScaledVector(dir,clamp(hit?.distance??flyDistance,1.5,190))
      controls.update()
    }
    invalid=true
  }
  function stopInertia(){
    controls.enableDamping=false
    controls.update()
    controls.enableDamping=true
  }
  function moveTo(p,t,lens,duration){
    stopSpin()
    setFlight(false)
    stopInertia()
    if(!duration||reduce){
      controls.target.copy(t);camera.position.copy(p);fov=lens
      projection();controls.update();transition=null;previous.copy(p)
    }else{
      const from=new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target))
      const to=new T.Spherical().setFromVector3(p.clone().sub(t))
      to.theta=from.theta+Math.atan2(Math.sin(to.theta-from.theta),Math.cos(to.theta-from.theta))
      const lift=Math.abs(to.theta-from.theta)>1.23&&camera.position.y<46?44:0
      transition={from,to,start:performance.now(),duration,initialTarget:controls.target.clone(),t,initialFov:fov,lens,lift}
    }
    invalid=true
  }
  function preset(n,now=false){
    const [p,t,f]=presets[n]
    moveTo(vec(...p),vec(...t),f,now?0:1000)
    setSelected(n)
  }
  function focus(x,y){
    pointer.set(2*x/innerWidth-1,1-2*y/innerHeight)
    ray.setFromCamera(pointer,camera)
    const pick=ray.intersectObjects(pickable,false)[0]
    if(!pick||pick.distance>450)return
    const v=camera.position.clone().sub(pick.point).normalize()
    const p=pick.point.clone().addScaledVector(v,clamp(pick.distance*.42,3.2,79))
    p.y=Math.max(p.y,1.1)
    moveTo(p,pick.point,48,790)
    setSelected(-1)
  }
  function manual(){
    transition=null;stopSpin()
    setSelected(-1);invalid=true
  }
  function nudge(n){
    manual()
    if(free)camera.position.addScaledVector(camera.getWorldDirection(vec()),n*clamp(camera.position.y*.23,2.6,35))
    else{
      const d=camera.position.clone().sub(controls.target)
      const radius=clamp(d.length()*Math.pow(.78,n),1.12,518)
      camera.position.copy(controls.target).add(d.setLength(radius))
      controls.update()
    }
  }
  function toggleOrbit(){
    if(controls.autoRotate){stopSpin();return}
    if(free)setFlight(false)
    transition=null
    controls.autoRotate=true
    pressed(spin,true)
    spin.title='暂停环绕 (空格)'
    spin.setAttribute('aria-label','暂停环绕')
    setSelected(-1)
    invalid=true
  }
  function capture(){
    renderer.render(scene,camera)
    canvas.toBlob(blob=>{
      if(!blob){toast('当前浏览器暂时无法保存画面');return}
      const url=URL.createObjectURL(blob)
      const a=document.createElement('a')
      a.download='中国闽台缘博物馆-'+Math.round(camera.position.y)+'米.png'
      a.href=url;a.click()
      setTimeout(()=>URL.revokeObjectURL(url),15000)
    },'image/png')
  }
  async function fullscreen(){
    try{
      if(document.fullscreenElement)await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    }catch{toast('当前窗口不支持全屏，可用浏览器全屏功能')}
  }
  function hideControls(){
    const off=$('#hud').classList.toggle('off')
    $('#show').hidden=!off
    if(off)canvas.focus()
  }
  function showHelp(){
    keys.clear();stopSpin()
    guide.showModal()
  }
  addEventListener('resize',resize)
  document.addEventListener('fullscreenchange',()=>{
    const b=$('#fullscreen'),on=!!document.fullscreenElement
    b.querySelector('use').setAttribute('href',on?'#shrink':'#expand')
    b.title=on?'退出全屏 (F)':'全屏 (F)'
    b.setAttribute('aria-label',on?'退出全屏':'全屏')
    resize()
  })
  buttons.forEach((b,i)=>b.onclick=()=>preset(i))
  $('#reset').onclick=()=>preset(0)
  $('#out').onclick=()=>nudge(-1)
  $('#in').onclick=()=>nudge(1)
  flight.onclick=()=>setFlight(!free)
  spin.onclick=toggleOrbit
  $('#fullscreen').onclick=fullscreen
  $('#capture').onclick=capture
  $('#show').onclick=hideControls
  $('#instructions').onclick=showHelp
  $('#dismiss').onclick=()=>guide.close()
  guide.addEventListener('click',e=>{
    if(e.target===guide){
      const b=guide.getBoundingClientRect()
      if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)guide.close()
    }
  })
  document.querySelectorAll('button').forEach(el=>el.addEventListener('click',e=>{if(e.detail)el.blur()}))
  controls.addEventListener('start',manual)
  controls.addEventListener('change',()=>{invalid=true})
  canvas.addEventListener('dblclick',e=>{if(e.pointerType!=='touch'&&!touch)focus(e.clientX,e.clientY)})
  canvas.addEventListener('contextmenu',e=>e.preventDefault())
  canvas.addEventListener('wheel',e=>{
    if(free){e.preventDefault();nudge(-Math.sign(e.deltaY)*.52)}
  },{passive:false})
  canvas.addEventListener('pointerdown',e=>{
    if(e.pointerType==='touch')startTouch=[e.clientX,e.clientY,performance.now()]
    if(!free)return
    canvas.setPointerCapture(e.pointerId)
    dragPoints.set(e.pointerId,[e.clientX,e.clientY])
  })
  const separation=()=>{
    const [p,q]=[...dragPoints.values()]
    return Math.hypot(q[0]-p[0],q[1]-p[1])
  }
  canvas.addEventListener('pointermove',e=>{
    if(!free||!dragPoints.has(e.pointerId))return
    const prev=dragPoints.get(e.pointerId),two=dragPoints.size===2,dist=two?separation():0
    const dx=e.clientX-prev[0],dy=e.clientY-prev[1]
    dragPoints.set(e.pointerId,[e.clientX,e.clientY])
    if(two)nudge((separation()-dist)*.024)
    else if(e.buttons===2){
      camera.translateX(-dx*.065);camera.translateY(dy*.065)
    }else{
      orientation.y-=dx*.004
      orientation.x=clamp(orientation.x-dy*.004,-PI/2+.018,PI/2-.018)
      camera.quaternion.setFromEuler(orientation)
    }
    invalid=true
  })
  canvas.addEventListener('pointerup',e=>{
    dragPoints.delete(e.pointerId)
    if(e.pointerType!=='touch'||!startTouch)return
    const [x,y,t]=startTouch,now=performance.now()
    if(now-t<280&&Math.hypot(e.clientX-x,e.clientY-y)<9){
      if(lastTap&&now-lastTap[2]<335&&Math.hypot(lastTap[0]-x,lastTap[1]-y)<26){
        focus(x,y);lastTap=null
      }else lastTap=[x,y,now]
    }
    startTouch=null
  })
  canvas.addEventListener('pointercancel',e=>dragPoints.delete(e.pointerId))
  const motion=['KeyW','KeyS','KeyA','KeyD','KeyQ','KeyE','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']
  addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||guide.open)return
    const k=e.code
    if(motion.includes(k)){manual();keys.add(k);e.preventDefault();return}
    if(k.startsWith('Shift')){keys.add(k);return}
    if(e.repeat)return
    if(k==='Space'&&e.target.tagName==='BUTTON')return
    if(/^Digit[1-4]$/.test(k))preset(+k.slice(-1)-1)
    else if(k==='Digit5')setFlight(!free)
    else if(k==='KeyH')showHelp()
    else if(k==='KeyP')capture()
    else if(k==='KeyF')fullscreen()
    else if(k==='KeyR'||k==='Home')preset(0)
    else if(k==='Space')toggleOrbit()
    else if(k==='KeyI')hideControls()
    else if(k==='Escape'){
      if($('#hud').classList.contains('off'))hideControls()
      else if(free)setFlight(false)
      else stopSpin()
    }else if(k==='Equal'||k==='NumpadAdd')nudge(1)
    else if(k==='Minus'||k==='NumpadSubtract')nudge(-1)
    else return
    e.preventDefault()
  })
  addEventListener('keyup',e=>keys.delete(e.code))
  addEventListener('blur',()=>{keys.clear();dragPoints.clear()})
  function keyboard(dt){
    const held=(k,alt)=>Number(keys.has(k)||keys.has(alt))
    const dx=held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')
    const dz=held('KeyW','ArrowUp')-held('KeyS','ArrowDown')
    const dy=held('KeyE')-held('KeyQ')
    if(!dx&&!dy&&!dz)return
    const forward=camera.getWorldDirection(vec())
    if(!free)forward.setY(0).normalize()
    const right=vec().crossVectors(forward,camera.up).normalize()
    const v=forward.multiplyScalar(dz).addScaledVector(right,dx).addScaledVector(camera.up,dy)
    const speed=clamp(8+camera.position.y*.41,8,62)*(held('ShiftLeft','ShiftRight')?3:1)
    v.normalize().multiplyScalar(dt*speed)
    camera.position.add(v)
    if(!free)controls.target.add(v)
    invalid=true
  }
  function frame(time){
    const dt=Math.min(Math.max(0,time-oldTime)*.001,.095)
    oldTime=time
    const animating=!!transition
    if(transition){
      const {from,to,start,duration,initialTarget,t,initialFov,lens}=transition
      let u=clamp((time-start)/duration,0,1)
      u=u*u*(3-2*u)
      const sph=new T.Spherical(T.MathUtils.lerp(from.radius,to.radius,u),
        T.MathUtils.lerp(from.phi,to.phi,u),T.MathUtils.lerp(from.theta,to.theta,u))
      controls.target.lerpVectors(initialTarget,t,u)
      camera.position.setFromSpherical(sph).add(controls.target)
      camera.position.y+=transition.lift*Math.sin(u*PI)
      fov=T.MathUtils.lerp(initialFov,lens,u);projection()
      if(u>=1)transition=null
    }
    if(keys.size)keyboard(dt)
    if(!free)controls.update(dt)
    if(invalid){
      const pos=camera.position
      if(!free)controls.target.clamp(vec(-175,.04,-164),vec(175,154,236))
      pos.clamp(vec(-410,.72,-390),vec(410,365,520))
      if(!animating)preventClipping(pos)
      previous.copy(pos)
      if(!free)camera.lookAt(controls.target)
      // A wider near plane at altitude keeps the paving lines stable in the distance.
      const near=clamp(pos.y*.007,.18,1.6)
      if(Math.abs(near-camera.near)>.01){camera.near=near;camera.updateProjectionMatrix()}
      const direction=camera.getWorldDirection(vec())
      view.setFromProjectionMatrix(viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
      water.visible=view.intersectsBox(poolBounds)
      $('#altitude').textContent=String(Math.round(pos.y))
      $('#dial').style.transform='rotate('+(-Math.atan2(direction.x,-direction.z))+'rad)'
      renderer.render(scene,camera)
      invalid=false
    }
    requestAnimationFrame(frame)
  }
  resize()
  preset(0,true)
  frame(performance.now())
  canvas.focus({preventScroll:true})
  loading.style.opacity='0';loading.style.pointerEvents='none'
  setTimeout(()=>loading.remove(),300)
}
requestAnimationFrame(()=>requestAnimationFrame(()=>{
  try{init()}catch(e){
    console.error(e)
    loading.className='error'
    loading.querySelector('p').textContent='三维场景未能启动。请用支持 WebGL 2 的 Chrome 或 Edge 浏览器打开，并启用硬件加速。'
  }
}))
