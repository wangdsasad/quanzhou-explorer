import * as T from 'three'
import {rng,TAU,PI,cos,sin} from './geometry.js'

const r=rng(632)
export function paint(w,h,draw,rx=1,ry=rx) {
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  const c=canvas.getContext('2d')
  draw(c,w,h)
  const t=new T.CanvasTexture(canvas)
  t.colorSpace=T.SRGBColorSpace
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.repeat.set(rx,ry)
  t.anisotropy=8
  return t
}
function grain(c,w,h,level) {
  const pixels=c.getImageData(0,0,w,h)
  const d=pixels.data
  for(let i=0;i<d.length;i+=4) {
    const f=(r()+r()+r()-1.5)*level
    for(let n=0;n<3;n++)d[i+n]+=f
  }
  c.putImageData(pixels,0,0)
}
function tile(nx,ny,pitchX,pitchY,offset=.5,joint=1.4,noise=12){
  return paint(512,512,(c,w,h)=>{
    c.fillStyle='#aca5a0';c.fillRect(0,0,w,h)
    const a=w/nx,b=h/ny
    for(let j=0;j<ny;j++) for(let i=-1;i<nx;i++) {
      const x=a*(i+(j%2)*offset),y=j*b,l=Math.floor(r(222,255))
      c.fillStyle='rgb('+l+','+(l-r(0,4))+','+(l-r(0,6))+')'
      c.fillRect(x,y,a-joint,b-joint)
      c.fillStyle='#ffffff57'
      c.fillRect(x,y,a,1.1);c.fillRect(x,y,1,b)
      c.fillStyle='#35211725'
      c.fillRect(x,y+b-joint-1,a,1)
    }
    grain(c,w,h,noise)
  },1/(nx*pitchX),1/(ny*pitchY))
}
function grass(){
  return paint(512,512,(c,w,h)=>{
    c.fillStyle='#bbc5ad';c.fillRect(0,0,w,h)
    for(let i=0;i<9000;i++){
      const radius=r(.5,9),x=r(0,512),y=r(0,512)
      c.fillStyle=r()<.52?'#5a644014':'#ffffde18'
      c.beginPath();c.arc(x,y,radius,0,TAU);c.fill()
    }
    grain(c,w,h,34)
  },.086)
}
function plaque(stone){
  return paint(2048,384,(c,w,h)=>{
    c.textAlign='center';c.textBaseline='middle'
    c.font='bold 235px "KaiTi","STKaiti","FangSong","Noto Serif CJK SC","SimSun",serif'
    const label='中国闽台缘博物馆'
    for(let i=0;i<label.length;i++){
      const x=w/2+(i-3.5)*247
      c.save()
      c.translate(x,h*.51)
      c.rotate([-.045,.016,-.035,.016,.005,-.03,.026,-.047][i])
      c.strokeStyle=stone?'#652d1d':'#643319'
      c.lineWidth=7;c.lineJoin='round'
      c.shadowOffsetX=8;c.shadowOffsetY=14;c.shadowColor='rgba(35,12,7,.73)';c.shadowBlur=8
      c.strokeText(label[i],1,4)
      c.shadowColor='transparent'
      c.fillStyle='#aa5b27';c.fillText(label[i],3,6)
      const grad=c.createLinearGradient(0,-100,0,100)
      ;(stone?['#fff4c7','#dec079','#faf0b5']:['#fffedf','#ffd265','#fff3af','#edb440','#ffdd8b'])
        .forEach((color,k,colors)=>grad.addColorStop(k/(colors.length-1),color))
      c.fillStyle=grad;c.fillText(label[i],-2,-2)
      c.restore()
    }
  })
}
// Four small squares with double bars frame the central roundel in each of the eight paving panels.
function carpet(){
  return paint(1024,1024,(c,w,h)=>{
    const brick='#8d3d2e', stone='#f2dcc2',dark='#753d31'
    c.fillStyle=brick;c.fillRect(0,0,w,h)
    c.translate(512,512)
    function sq(x,z,size,color){
      c.fillStyle=color;c.fillRect(x-size/2,z-size/2,size,size)
    }
    function disk(radius,color){
      c.fillStyle=color;c.beginPath();c.arc(0,0,radius,0,TAU);c.fill()
    }
    function boxLine(size,l,col) {
      c.strokeStyle=col;c.lineWidth=l;c.strokeRect(-size/2,-size/2,size,size)
    }
    boxLine(993,18,stone);boxLine(958,4,'#d8a483')
    sq(0,0,490,stone);sq(0,0,443,dark);sq(0,0,391,'#d99077')
    boxLine(358,6,'#edb8a0')
    disk(130,stone);disk(116,'#aa493a');disk(98,'#e9c6a4')
    for(let i=0;i<4;i++){
      sq(-300,-300,203,stone);sq(-300,-300,156,dark);sq(-300,-300,110,'#edbd9c')
      c.fillStyle=stone
      for(const d of [-52,13])c.fillRect(d,-403,39,145)
      c.rotate(PI/2)
    }
    for(let i=0;i<12;i++){
      c.strokeStyle='#bb735d';c.lineWidth=2
      c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-27,44,0,86);c.quadraticCurveTo(27,44,0,0);c.stroke()
      c.rotate(TAU/12)
    }
    for(let i=0;i<64;i++) for(let j=0;j<64;j++){
      const x=i*16-512,y=j*16-512
      c.fillStyle=r()>.5?'#fff3e415':'#55110918'
      c.fillRect(x,y,16,16)
      c.strokeStyle='#46150742';c.lineWidth=.8;c.strokeRect(x,y,16,16)
    }
    grain(c,w,h,22)
  })
}
function ornament(){
  return paint(256,256,(c,w,h)=>{
    c.fillStyle='#ddd0b8';c.fillRect(0,0,w,h)
    c.translate(128,128)
    for(let i=0;i<3;i++){
      c.strokeStyle=['#a69581','#fbf6e4','#b5a48c'][i];c.lineWidth=i===0?10:6
      c.strokeRect(-112+i*9,-112+i*9,224-i*18,224-i*18)
    }
    for(let j=0;j<8;j++){
      c.rotate(PI/4)
      c.fillStyle='#fef7df';c.strokeStyle='#a7957e';c.lineWidth=5
      c.beginPath();c.moveTo(0,6);c.bezierCurveTo(-43,37,-8,75,0,85);c.bezierCurveTo(8,75,43,37,0,6);c.fill();c.stroke()
    }
    grain(c,w,h,14)
  })
}
export function makeMaterials(){
  const base={vertexColors:true,side:T.DoubleSide}
  const diffuse=(map,extra)=>new T.MeshLambertMaterial({...base,...(map?{map}:{}),...extra})
  const flat=(map,extra)=>new T.MeshBasicMaterial({...base,map,...extra})
  const shine=(color,strength,extra)=>new T.MeshPhongMaterial({...base,specular:color,shininess:strength,...extra})
  const shade=paint(128,128,c=>{
    const g=c.createRadialGradient(64,64,1,64,64,64)
    g.addColorStop(0,'rgba(255,255,255,.76)')
    g.addColorStop(.5,'rgba(255,255,255,.37)')
    g.addColorStop(1,'rgba(255,255,255,0)')
    c.fillStyle=g;c.fillRect(0,0,128,128)
  })
  const glazing=shine('#e6ffff',48,{emissive:0x0c1922})
  glazing.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',[
      'vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);',
      'float az=atan(ray.x,ray.z);',
      'float hills=.041+.022*sin(az*19.)+.015*sin(az*37.)+.011*cos(az*76.);',
      'float band=smoothstep(hills-.012,hills+.018,ray.y);',
      'vec3 skytone=mix(vec3(.59,.78,.86),vec3(.10,.39,.67),smoothstep(0.,.69,ray.y));',
      'vec3 env=mix(vec3(.06,.11,.105)+.021*sin(az*26.),skytone,band);',
      'outgoingLight=mix(outgoingLight,env,.17+.34*pow(1.-abs(dot(normal,normalize(vViewPosition))),3.));',
      '#include <opaque_fragment>'
    ].join('\n'))
  }
  return {
    plain:diffuse(), stone:diffuse(tile(8,10,1.12,.63,0,1.1)),
    brick:diffuse(tile(12,24,.4,.175,.5,2.65,15)),
    roof:diffuse(tile(16,16,.42,.42,0,1.6,16)),
    pave:diffuse(tile(8,8,1.35,1.35,0,1.55,19)),
    block:diffuse(tile(8,12,1.2,.6,.5,2.1,24)),
    lawn:diffuse(grass()), carpet:diffuse(carpet()), ornament:diffuse(ornament()),
    pond:shine(0x293e42,16,{map:grass(),emissive:0x04171c}),
    plaque:flat(plaque(false),{transparent:true,depthWrite:false}),
    monument:flat(plaque(true),{transparent:true,depthWrite:false}),
    bronze:shine('#efbe6c',48), silver:shine('#bbd5dc',36),
    window:glazing,
    lamp:flat(null), shade:flat(shade,{transparent:true,depthWrite:false,opacity:.67}),
    glass:shine('#e1f4fc',80,{transparent:true,opacity:.34,depthWrite:false})
  }
}
