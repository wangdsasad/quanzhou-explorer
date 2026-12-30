import * as T from 'three'
import { Batch, PI, TAU, sin, cos, unitUV, type XYZ, type Catalog } from '../../museum/geometry.js'
import { paint } from '../../museum/surfaces.js'

const signs=[-1,1]
const ivory=0xf8ebd7, pale=0xe5d6c4, stone=0xd7c5ad, red=0xcc482c
const roof=0xe86641, deep=0x873023, glass=0x345767, white=0xfff5dc
const outer=(z:number)=>29.8+42.2*(z/64)**1.65
const inner=(z:number)=>z<22?14.3+(z-10)*.31:18.02+(z-22)*.552
const height=(z:number)=>9.95+(64-z)*.376

function palette():Catalog{
  const options={vertexColors:true,side:T.DoubleSide}
  const plaque=paint(512,96,(ctx,w,h)=>{
    ctx.fillStyle='#ffdd8c'
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    ctx.font='bold 60px KaiTi, STKaiti, SimSun, serif'
    ctx.shadowColor='#662619'
    ctx.shadowBlur=3
    ctx.shadowOffsetY=2
    ctx.fillText('中国闽台缘博物馆',w/2,h/2,500)
  })
  const carpet=paint(192,192,(ctx,w,h)=>{
    ctx.fillStyle='#8d3d2e'
    ctx.fillRect(0,0,w,h)
    ctx.translate(w/2,h/2)
    ctx.strokeStyle='#f2dcc2'
    const frame=(x:number,y:number,d:number,weight:number)=>{
      ctx.lineWidth=weight
      ctx.strokeRect(x-d/2,y-d/2,d,d)
    }
    frame(0,0,186,4)
    frame(0,0,166,1)
    for(const s of signs)for(const k of signs){
      frame(s*66,k*66,32,5)
      frame(s*66,k*66,12,3)
    }
    for(let i=0;i<4;i++){
      ctx.rotate(PI/2)
      frame(0,69,18,5)
      frame(0,43,13,2)
    }
    ctx.lineWidth=6
    for(const r of [58,31,19]){
      ctx.beginPath()
      ctx.arc(0,0,r,0,TAU)
      ctx.stroke()
    }
    ctx.rotate(PI/4)
    frame(0,0,70,4)
    frame(0,0,16,4)
  })
  return {
    plain:new T.MeshLambertMaterial(options),
    carpet:new T.MeshLambertMaterial({...options,map:carpet}),
    plaque:new T.MeshBasicMaterial({...options,map:plaque,transparent:true,depthWrite:false}),
  }
}

// A single pass keeps the cost independent of the rest of the city. The
// reflected facade is projected onto the water in museum-local coordinates.
export function reflectingBasin(root:T.Group){
  const geo=new T.PlaneGeometry(18,74).rotateX(-PI/2).translate(0,.415,144)
  const mat=new T.MeshPhongMaterial({color:0x4d888e,specular:0x779092,shininess:22})
  mat.onBeforeCompile=shader=>{
    const vary='varying vec3 mEye; varying vec3 mPos;\n'
    shader.vertexShader=vary+shader.vertexShader.replace('#include <begin_vertex>',[
      '#include <begin_vertex>','mPos=position;',
      'mEye=(cameraPosition-modelMatrix[3].xyz)*mat3(modelMatrix);'
    ].join('\n'))
    shader.fragmentShader=vary+shader.fragmentShader.replace('#include <color_fragment>',String.raw`
      #include <color_fragment>
      vec3 ray=normalize(mPos-mEye);
      float wave=sin(mPos.x*7.7+mPos.z*16.1)+sin(mPos.z*31.0-mPos.x*2.6);
      float t=(26.0-mPos.z)/min(-0.001,ray.z);
      vec2 q=vec2(abs(mPos.x+ray.x*t),mPos.y-ray.y*t)+wave*vec2(.22,.51);
      vec3 sky=vec3(.45,.64,.72);
      vec3 refl=sky;
      if(ray.z<-.01){
        if(q.x<66.0&&q.y<33.0-q.x*.33)refl=vec3(.52,.16,.08);
        if(q.x<14.0&&q.y<39.2)refl=vec3(.37,.09,.052);
        if(q.x<28.0&&q.y>39.1+max(0.,q.x-15.)*.19&&q.y<42.7)refl=vec3(.84,.77,.62);
        if(q.x<15.0&&q.y<13.5)refl=vec3(.06,.105,.12);
      }
      diffuseColor.rgb=mix(diffuseColor.rgb,refl,.45*pow(1.-abs(ray.y),2.))+.012*wave;
    `)
  }
  const water=new T.Mesh(geo,mat)
  water.name='倒影池'
  root.add(water)
}

function crown(g:Batch,mid:boolean){
  const n=mid?96:32
  g.lathe(0,0,[[10.22,42.04],[10.22,39.18],[15.5,39.18],[28,41.72],[28,42.04],[10.22,42.04]],pale,'plain',n)
  g.annulus(0,42.09,0,10.22,23.38,0xeabfa5,'plain',n)
  for(let i=0;i<n;i++)g.annulus(0,42.09,0,23.38,27.81,i%2?0x9fa9a6:ivory,'plain',1,i*TAU/n,(i+1)*TAU/n)
  for(const r of [10.32,23.13]){
    g.lathe(0,0,[[r,42.94],[r,43.09]],0x89969a,'plain',n)
    if(mid){
      g.lathe(0,0,[[r-.11,42.05],[r-.11,42.29],[r+.11,42.29],[r+.11,42.05]],white,'plain',n)
      for(let i=0;i<48;i++){
        const a=TAU*i/48
        g.face(r*cos(a),42.6,r*sin(a),.09,1,0x87998e,'plain',PI/2-a)
      }
    }
  }
  g.column(0,30,0,.48,5,0xbe8e43,8)
  g.blob(0,35,0,1.48,1.2,1.48,0xffbe44,mid?1:0)
  if(mid)for(let i=0;i<12;i++){
    const a=TAU*i/12
    const p=(r:number,v:number,d=0):XYZ=>[r*cos(a)-d*sin(a),v,r*sin(a)+d*cos(a)]
    g.quad(p(.52,34.1),p(1.17,34.95,.39),p(1.25,36.47),p(1.17,34.95,-.39),0xffcd48)
  }
}

function core(g:Batch,mid:boolean){
  g.box(0,11.55,0,58.8,23.1,43.8,pale)
  g.box(0,26.6,0,61.7,7.75,20.05,red)
  g.box(0,30.45,0,29.6,1.23,20.26,0xb4b6ad)
  for(const k of signs){
    g.face(0,22.06,k*22.1,35.8,5,glass)
    g.box(0,25.34,k*21.73,36.6,2.1,.98,ivory)
    g.quad([-18,25.77,k*22],[18,25.77,k*22],[14.3,30.25,k*10],[-14.3,30.25,k*10],red)
    if(mid)for(let i=-10;i<=10;i++)g.face(i*1.67,22,k*22.15,.1,4.4,stone)
    for(const s of signs){
      const x=s*10.65,z=k*7.24
      g.box(x,34.94,z,7.26,9.23,5.18,red)
      if(mid)for(let i=0;i<7;i++)g.box(x,31.43+i*1.25,z,7.37,.136,5.31,white)
      g.box(s*21.16,30.95,k*7.02,13.96,3.94,6.04,red)
      g.floor(s*21.16,32.98,k*7.02,14.31,6.43,ivory)
      g.box(s*15.42,33.98,k*4.07,3.27,5.42,8.3,0xb64029)
    }
  }
  for(const s of signs){
    const a=s*PI/2
    g.box(s*40.8,6.8,0,23,13.6,82,0xcdad91)
    g.box(s*40,4.12,0,30,8.23,93,0x918775)
    g.box(s*45,11.4,0,17,7,49,red)
    g.floor(s*47.5,15.03,0,12,46.18,0xe8b291)
    for(const k of signs){
      g.box(s*54.5,4.35,k*46.5,19,8.7,25,0xb6a98e)
      g.face(s*64.05,3.2,k*45,17,4.89,glass,'plain',a)
      g.box(s*51.5,5.49,k*31,11.5,10.95,17,red)
      g.face(s*57.32,4.85,k*30.9,14.4,5,glass,'plain',a)
      g.quad([s*33,16.19,k*6.6],[s*45,16.19,k*6.6],[s*45,18.66,0],[s*33,18.66,0],glass)
      if(mid){
        g.box(s*39,15.5,k*6.6,12,1.21,.21,stone)
        g.box(s*51.5,11.04,k*31,12,.45,17.38,pale)
        for(let j=0;j<9;j++){
          g.face(s*64.1,3.2,k*(37+j*2),.1,4.89,stone,'plain',a)
          g.face(s*57.38,4.85,k*(24.3+j*1.65),.1,5,stone,'plain',a)
        }
      }
    }
    g.face(s*55.04,3.73,0,42,5.73,glass,'plain',a)
    g.face(s*53.52,11.47,0,44,4.35,glass,'plain',a)
    g.box(s*31,18.51,0,3.9,7.16,26,red)
    g.face(s*33.02,18.79,0,22,4.45,glass,'plain',a)
    if(mid){
      for(let i=-5;i<=5;i++){
        g.box(s*55.42,4.18,i*4.36,.75,8.32,.97,ivory)
        g.box(s*53.85,11.47,i*4.36,.77,6.33,.86,stone)
      }
      for(const y of [.4,7.52,8.26,14.51])g.box(s*(y>10?53.97:55.54),y,0,1.18,.4,46.3,ivory)
    }
  }
  crown(g,mid)
}

function wing(g:Batch,s:number,k:number,mid:boolean){
  const p=(x:number,y:number,z:number):XYZ=>[s*x,y,k*z]
  const slices=mid?108:9
  for(let i=0;i<slices;i++){
    const z=64-54*i/slices,next=64-54*(i+1)/slices
    const y=height(next),h=mid?y:height(z)
    g.quad(p(inner(z),h,z),p(outer(z),h,z),p(outer(next),y,next),p(inner(next),y,next),mid&&i%2?0xef7748:roof)
    if(mid)g.quad(p(inner(z),height(z),z),p(outer(z),height(z),z),p(outer(z),h,z),p(inner(z),h,z),i%2?red:0xc54327)
  }
  const count=mid?18:6
  for(const f of [inner,outer]){
    const sign=f===outer?1:-1
    const edge=(z:number,h:number,d=0)=>p(f(z)+sign*d,h,z)
    for(let i=0;i<count;i++){
      const a=64-54*i/count,b=64-54*(i+1)/count,h=height(a),y=height(b)
      const x=(z:number,dy:number,d=0)=>edge(z,height(z)+dy,d)
      g.quad(edge(a,6.8),edge(b,6.8),edge(b,y+1.12),edge(a,h+1.12),pale)
      g.quad(edge(a,0),edge(b,0),edge(b,6.8),edge(a,6.8),0x958574)
      g.quad(x(a,1.12,.15),x(b,1.12,.15),x(b,1.12,-.84),x(a,1.12,-.84),ivory)
      g.quad(x(a,1.12,-.84),x(b,1.12,-.84),x(b,0,-.84),x(a,0,-.84),stone)
      if(mid){
        g.quad(x(a,-.74,.05),x(b,-.74,.05),x(b,1.12,.05),x(a,1.12,.05),ivory)
        g.quad(x(a,-.9,.05),x(b,-.9,.05),x(b,-.74,.05),x(a,-.74,.05),deep)
        for(let u=7.8;u<y-.95;u+=1.7){
          const z=Math.min(a,64+(9.95-u-1.04)/.376)
          if(z>b)g.quad(edge(z,u,.04),edge(b,u,.04),edge(b,u+.18,.04),edge(z,u+.18,.04),red)
        }
      }
    }
  }
  const lo=inner(64),hi=outer(64),w=hi-lo
  g.face(s*(lo+hi)/2,8.35,k*64,w,3.2,pale)
  g.face(s*(lo+hi)/2,7.4,k*64.12,w,.19,deep)
  g.box(s*54.9,3.38,k*54.7,26.3,6.76,10,0x6c3c32)
  g.quad(p(inner(60),6.75,60),p(outer(60),6.75,60),p(hi,6.75,64),p(lo,6.75,64),0xb79d85)
  g.face(s*56,2.95,k*60.03,16,4.9,glass)
  for(const x of [44.8,50.6,57.1,63.6,68.5]){
    if(mid)g.column(s*x,0,k*61.9,.78,6.76,pale,8)
    else g.face(s*x,3.38,k*61.9,1.55,6.76,pale)
  }
}

function corner(g:Batch,s:number,k:number,mid:boolean){
  const x=s*45.7, z=k*64.22
  const p=(dx:number,y:number,w:number):XYZ=>[x+dx,y,k*w]
  if(mid){
    for(let i=0;i<48;i++){
      const a=64.15+i*.346+(i>=24?1.55:0),run=i===23?1.896:.346,h=(48-i)*9.95/48
      g.floor(x,h,k*(a+run/2),8.65,run,i%2?0xc5b9a8:0xd9cebb)
      g.face(x,h-.104,k*(a+run),8.65,.208,stone)
    }
    g.rod(p(0,10.88,64.1),p(0,.93,82.31),.07,0x657278,5)
  }else g.quad(p(-4.33,9.95,64.1),p(4.33,9.95,64.1),p(4.33,.1,82.31),p(-4.33,.1,82.31),stone)
  for(const u of signs){
    const dx=u*4.37
    g.quad(p(dx,0,64.1),p(dx,0,82.31),p(dx,1.08,82.31),p(dx,11.03,64.1),pale)
    g.quad(p(dx-.43,11.03,64.1),p(dx+.43,11.03,64.1),p(dx+.43,1.08,82.31),p(dx-.43,1.08,82.31),ivory)
    g.box(x+u*3.36,11.83,z,.68,4.05,.94,ivory)
  }
  g.face(x,11.5,z,6.2,3.17,red)
  g.box(x,13.64,z,8.49,1.05,1.34,pale)
  const n=mid?16:6
  const tip=(i:number,dy:number,d:number):XYZ=>[x+(i/n-.5)*11.9,14.27+(2*i/n-1)**2*1.99+dy,z+d]
  for(let i=0;i<n;i++){
    for(const u of signs){
      g.quad(tip(i,0,u*.72),tip(i+1,0,u*.72),tip(i+1,.76,u*.72),tip(i,.76,u*.72),ivory)
      if(mid)g.quad(tip(i,.48,u*.75),tip(i+1,.48,u*.75),tip(i+1,.63,u*.75),tip(i,.63,u*.75),red)
    }
    g.quad(tip(i,.76,-.72),tip(i+1,.76,-.72),tip(i+1,.76,.72),tip(i,.76,.72),white)
  }
}

function entrance(g:Batch,k:number,mid:boolean){
  const p=(x:number,y:number,z:number):XYZ=>[x,y,k*z]
  g.box(0,7.92,k*28.1,42,15.84,13.03,pale)
  g.box(0,3.85,k*38.94,48,7.7,14.61,0x9c9888)
  g.floor(0,7.79,k*39,47.82,15,ivory)
  g.box(0,11.76,k*34.59,44.8,7.98,2.44,0xab9f89)
  g.face(0,11.28,k*35.93,24.81,6.82,glass)
  if(mid)for(let i=-4;i<=4;i++)g.face(i*2.3,10.2,k*36.27,.125,4.7,0x9ea19b)
  for(const s of signs){
    g.face(s*16.21,3.51,k*46.3,13.5,5.5,glass)
    g.face(s*17.86,11.79,k*35.97,9.64,5.45,0x77817b)
    for(const u of [5.56,11.64])g.box(s*u,10.85,k*38.67,.91,6.13,1.06,ivory)
    g.quad(p(0,23.49,23.7),p(s*7.51,22.14,23.7),p(s*7.51,22.14,36.95),p(0,23.49,36.95),glass)
    if(mid)for(let i=0;i<=9;i++){
      const z=23.7+i*1.47
      g.rod(p(0,23.51,z),p(s*7.51,22.16,z),.073,pale,5)
    }
  }
  g.box(0,17.76,k*31.26,32.4,8.17,17.4,0xc4482b)
  g.box(0,13.53,k*31.4,33.4,.48,18,ivory)
  g.box(0,21.93,k*31.34,33.2,.42,18.03,pale)
  g.face(0,14.36,k*40.25,33.1,.32,pale)
  for(const s of signs)g.face(s*16.03,18.15,k*40.22,.44,7.72,ivory)
  if(k>0)g.face(0,18.03,40.26,22.34,4.87,0xffffff,'plaque',0,unitUV)
  g.box(0,3.87,k*50.62,33.3,7.74,12.77,0xb4b6ad)
  g.floor(0,7.845,k*49.17,33.76,15.83,ivory)
  g.floor(0,7.895,k*46.5,14.4,20.91,red)
  if(mid){
    for(let i=0;i<48;i++){
      const h=(48-i)*7.82/48,z=57+i*.46+Math.floor(i/16)*2.04,len=i%16===15?2.5:.46
      g.floor(0,h,k*(z+len/2),24.56,len,i%2?pale:ivory)
      g.face(0,h-.082,k*(z+len),24.56,.164,stone)
      g.floor(0,h+.026,k*(z+len/2),11.74,len,i%2?0xc24427:0xde5837)
      g.face(0,h-.056,k*(z+len+.018),11.74,.164,red)
    }
  }else{
    g.quad(p(-12.28,7.82,57),p(12.28,7.82,57),p(12.28,.21,85.2),p(-12.28,.21,85.2),ivory)
    g.quad(p(-5.87,7.9,57),p(5.87,7.9,57),p(5.87,.29,85.2),p(-5.87,.29,85.2),red)
  }
  for(const s of signs){
    for(const dx of [12.28,16.65]){
      const x=dx*s
      g.quad(p(x,0,57),p(x,0,85.2),p(x,.2,85.2),p(x,7.82,57),stone)
      if(mid)g.rod(p(x,8.8,57),p(x,1,85.2),.08,0x657278,6)
    }
    g.quad(p(14.72*s,7.82,57),p(16.65*s,7.82,57),p(16.65*s,.21,85.2),p(14.72*s,.21,85.2),0x4a5757)
  }
  g.box(0,.113,k*84.4,43,.24,4.62,ivory)
}

function grounds(g:Batch,mid:boolean){
  g.floor(0,.045,0,154.8,179.9,0xd5cebf)
  g.floor(0,.072,148.5,143,120,0xc3bcb0)
  g.floor(0,.117,144,24,104,0x914433)
  const tree=(x:number,z:number,h:number)=>{
    if(mid)g.column(x,.1,z,.27,h*.66,0x7c5234,5)
    g.blob(x,h*.65,z,h*.4,h*.46,h*.41,0x678c45,mid?1:0)
    if(mid)g.blob(x+h*.17,h*.8,z,h*.31,h*.32,h*.33,0x8da04a)
  }
  for(const s of signs){
    for(const k of signs){
      g.floor(s*29,.114,k*62,23.8,37.3,0x769247)
      const a=s>0?(k>0?-PI/2:0):(k>0?PI:PI/2)
      g.annulus(s*16.9,.182,k*80.67,14.6,21.3,0xbab9af,'plain',mid?24:7,a,a+PI/2)
      g.floor(s*64,.11,k*72.5,25.64,15.5,0x799543)
      if(mid){
        for(const [x,z] of [[54,69],[63,75],[72,68],[71,54],[65,61],[21.8,50.15],[28.3,50.15],[34.8,50.15],[25,56.3],[33,56.3]])tree(s*x,k*z,x>38?10:8)
        for(let i=0;i<12;i++){
          const u=PI*(i+.5)/24
          g.blob(s*(16.9+21.82*sin(u)),.72,k*(80.67-21.82*cos(u)),1.55,.78,1.42,0x618140)
        }
        for(let i=0;i<6;i++){
          const t=Math.floor(i/2),z=57+t*9.4+(i%2)*3.68,h=(48-t*16-(i%2)*8)*7.82/48
          g.column(s*7.26,h,k*z,.54,.84,0xab6243,6,'plain',.79)
          g.blob(s*7.26,h+1.67,k*z,1.22,1.11,1.25,0x648542)
        }
      }else{
        tree(s*26,k*54,9)
        tree(s*56,k*71,10)
        tree(s*69,k*69,12)
      }
      g.blob(s*23.5,1.8,k*74.3,3.9,2.65,3.9,0x95a439)
    }
    for(let i=0;i<4;i++){
      const z=105+i*26
      g.floor(s*26.4,.122,z,23.85,23.85,0xffffff,'carpet',0,unitUV)
      if(mid){
        tree(s*70,104+i*26,8.5)
        for(const x of [13.27,39.51])g.floor(s*x,.128,z,2.16,25.9,0xd49074)
        if(i<3)for(const x of [13.28,39.54]){
          g.box(s*x,.56,z+13,1.92,.91,1.92,pale)
          g.column(s*x,1,z+13,.13,1.88,0x6c4634,5)
          g.blob(s*x,2.94,z+13,1.68,1.08,1.68,0x75923d,1)
        }
      }
    }
    for(let i=0;i<=4;i++)g.floor(s*25.88,.15,92+i*26,51.75,2.12,0xda9474)
    g.floor(s*60.65,.122,144,18.38,105,0x7f9a44)
    g.box(s*64.6,.31,144,6.85,.44,93,0xe3ceac)
    g.floor(s*64.6,.56,144,5.97,92.08,0x59949b)
    if(mid){
      for(let i=0;i<13;i++){
        const z=94+i*8.14
        g.column(s*42.31,.1,z,.16,4.2,0x945136,5)
        g.column(s*42.31,4.3,z,.21,.57,0xffd5a1,5)
      }
      for(let i=0;i<4;i++)for(const t of signs)g.box(s*(56.27+t*2.41),.65,105+i*26,2.12,1.1,24,t===1?0xbca135:0x96a235)
    }
    const x=s*13.24
    g.box(x,.43,195.16,5.25,.59,5.25,ivory)
    g.column(x,.68,195.16,2.54,2.08,stone,8,'plain',1.72)
    g.column(x,2.65,195.16,1.12,15.54,0xc4b7a1,mid?14:6,'plain',.98)
    g.column(x,18.1,195.16,1.44,.91,ivory,8,'plain',.72)
    if(mid){
      g.blob(x,19.19,195.16,.46,.46,.46,ivory)
      const coil:XYZ[]=[]
      for(let i=0;i<=60;i++)coil.push([x+1.1*cos(i*.85),2.97+i*.24,195.16+1.1*sin(i*.85)])
      g.pipe(coil,.19,ivory,5,'plain',false,60)
    }
    g.box(s*9.37,.37,144,.74,.56,74.76,ivory)
    g.box(0,.37,144+s*37.34,19.4,.56,.68,ivory)
    for(const j of signs)g.floor(j*5,.149,144+s*44.2,7.6,7.6,0xffffff,'carpet',0,unitUV)
  }
  g.floor(0,.165,203,22.78,11.36,0x964435)
  g.box(0,.39,206,19,.44,2.61,stone)
  g.box(0,1.73,206,17.52,2.43,1.37,0x784636)
  g.face(0,1.77,206.72,13.42,2.22,0xffffff,'plaque',0,unitUV)
}

export function reducedMuseum(root:T.Group,level:1|2){
  const mid=level===1
  const materials=palette()
  const g=new Batch(root,materials,'主体',false,false)
  core(g,mid)
  for(const k of signs){
    entrance(g,k,mid)
    for(const s of signs){
      wing(g,s,k,mid)
      corner(g,s,k,mid)
    }
  }
  const building=g.flush()
  building.userData.heritagePart='mintai-body'
  const garden=new Batch(root,materials,'广场',false,false)
  grounds(garden,mid)
  garden.flush()
  reflectingBasin(root)
}
