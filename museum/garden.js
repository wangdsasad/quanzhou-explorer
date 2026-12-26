import * as T from 'three'
import {Batch,PI,TAU,rng,cos,sin,clamp,rand,tint,mix,choose,unitUV} from './geometry.js'
import {paint} from './surfaces.js'

const signs=[-1,1]
const stone=0xd4c6af, warm=0xf5ead9, red=0xa44532
const leaf=[0x94ac4d,0x749a40,0x54894a,0x829f4a,0x689242,0x3d7755,0x517e45,0xa69f44]
const shrub=[0x6a883b,0x697f3b,0x9fab45,0x46784b,0x7d9235,0x478047]

export function canopy(seed,compact=false){
  const rand=rng(seed)
  // Lit clusters of individual leaves. Multiple planes cross each crown to give it volume from above.
  return paint(512,512,(c,w,h)=>{
    const groups=[]
    for(let i=0;i<(compact?150:215);i++){
      const a=rand(0,TAU), q=Math.sqrt(rand()),x=q*cos(a),y=q*sin(a)
      const d=Math.sqrt(1-q*q)
      groups.push([x,y,d,rand(25,59)])
    }
    groups.sort((a,b)=>a[2]-b[2])
    for(const [x,y,z,r] of groups){
      const u=w*.5+x*199,v=h*.52+y*182
      const l=.58-.27*y-.14*x+.13*z+rand(-.14,.15)
      const k=clamp(Math.floor(l*170),28,214)
      c.fillStyle='rgb('+k+','+(k+15)+','+(k+28)+')'
      c.beginPath();c.ellipse(u,v,r*.74,r*.59,0,0,TAU);c.fill()
      for(let i=0;i<(compact?56:195);i++){
        const a=rand(0,TAU),rad=Math.sqrt(rand()),du=Math.cos(a)*rad,dv=Math.sin(a)*rad
        const f=clamp(Math.floor(224*(l-dv*.21-du*.07+rand(-.23,.25))),32,255)
        c.fillStyle='rgb('+f+','+Math.round(f*.99+8)+','+Math.round(70+f*.7)+')'
        c.beginPath()
        c.ellipse(u+r*du,v+r*.81*dv,rand(1.7,6.4),rand(1.1,3.9),rand(-PI,PI),0,TAU)
        c.fill()
      }
    }
    c.globalCompositeOperation='source-atop'
    const gradient=c.createLinearGradient(0,46,0,h)
    gradient.addColorStop(0,'#ffffde30')
    gradient.addColorStop(.48,'#ecffc000')
    gradient.addColorStop(1,'#152f47a8')
    c.fillStyle=gradient;c.fillRect(0,0,w,h)
  })
}

function plantMaterials(m,compact=false){
  for(let i=0;i<3;i++){
    const map=canopy(934+i*5,compact)
    map.wrapS=map.wrapT=T.ClampToEdgeWrapping
    map.anisotropy=2
    const Crown=compact?T.MeshLambertMaterial:T.MeshBasicMaterial
    m['tree'+i]=new Crown({map,vertexColors:true,side:T.DoubleSide,alphaTest:.32})
  }
}
function shadow(g,x,z,w,h,y=.088){
  g.floor(x,y,z,w,h,0x15231b,'shade',0,unitUV)
}

function tree(g,x,z,h=10,detailed=true,ground=0,color=choose(leaf)){
  const trunk=h*.62,w=h*rand(.82,1.39),v=h*rand(.64,.91), y=ground+h-v*.5
  const mat='tree'+Math.floor(rand(0,3))
  const a=rand(0,PI)
  if(detailed){
    g.rod([x,ground,z],[x+.14,ground+trunk,z+.26],h*.031,0x614a34,7,'plain',h*.014)
    for(let i=0;i<4;i++){
      const t=a+i*TAU/4
      g.rod([x,ground+trunk*.45,z],[x+cos(t)*w*.24,ground+trunk,z+sin(t)*w*.24],h*.017,0x604933,5,'plain',h*.006)
    }
    shadow(g,x,z,w*1.52,w*1.31,ground+.118)
  }
  const count=detailed?5:3
  for(let i=0;i<count;i++){
    const t=a+i*PI/count, tilt=(i%2?-1:1)*(i===1?1.12:rand(.12,.88))
    const p=(u,f)=>[x+cos(t)*w*u+sin(t)*f*w*sin(tilt),y+v*f*cos(tilt),z-sin(t)*w*u+cos(t)*f*w*sin(tilt)]
    g.quad(p(-.5,-.5),p(.5,-.5),p(.5,.5),p(-.5,.5),tint(color,rand(.95,1.14)),mat,unitUV)
  }
  if(detailed){
    for(let j=0;j<13;j++){
      const t=a+j*2.4,az=rand(0,TAU),incline=rand(.3,1.41)
      const size=rand(.32,.59),d=rand(.13,.37),h=rand(-.125,.19)+.17-d*.36
      const p=(u,f)=>[x+cos(t)*d*w+size*w*(cos(az)*u+sin(az)*f*sin(incline)),y+v*(h+size*f*cos(incline)),z+sin(t)*d*w+size*w*(-sin(az)*u+cos(az)*f*sin(incline))]
      g.quad(p(-.5,-.5),p(.5,-.5),p(.5,.5),p(-.5,.5),tint(color,rand(.76,1.31)+h*.98),mat,unitUV)
    }
  }
}
function hedge(g,x,z,width,depth,h,color){
  g.box(x,h*.42,z,width,h*.79,depth,tint(color,.79),'lawn')
  const n=Math.ceil(Math.max(width,depth)/1.35)
  for(let i=0;i<n;i++){
    const u=(i+.5)/n-.5
    g.blob(x+(width>depth?u*width:0),h*.81,z+(depth>width?u*depth:0),Math.min(width*.61,1.62),h*.46,Math.min(depth*.61,1.6),tint(color,rand(.87,1.19)),0,'lawn')
  }
}
function palm(g,x,z,h,y=0,scale=1) {
  const base=[x,y,z],top=[x,y+h,z]
  g.rod(base,top,.235*scale,0x836249,9,'plain',.132*scale)
  g.rod([x,y+h*.81,z],[x,y+h*.97,z],.195*scale,0x62783d,8)
  for(let i=0;i<6;i++)g.column(x,y+.06+i*h*.14,z,.229*scale-i*.011*scale,.066*scale,0x614434,8)
  g.blob(x,y+h-.18,z,.44*scale,.55*scale,.44*scale,0x605630,1)
  const start=rand(0,TAU)
  for(let j=0;j<15;j++){
    const a=j*2.4+start,s=sin(a),c=cos(a)
    const L=(j<9?rand(1.86,2.69):rand(1.32,2.17))*scale
    const d=j<6?1.47:j<12?1.04:.38
    const p=(u,v=0)=>{
      const bend=(1.13*u-d*u*u)*L
      return [x+c*L*u-s*v,y+h+bend-Math.abs(v)*.64,z+s*L*u+c*v]
    }
    const color=choose([0x467133,0x57873a,0x366734,0x7e9d41,0x487e41])
    for(let i=0;i<9;i++){
      const u=i/9,b=(i+1)/9, w=(.04+.31*sin(PI*(u+.025)))*scale
      for(const sign of signs)g.quad(p(u),p(b),p(b+.079,sign*w*.78),p(u+.125,sign*w),tint(color,rand(.76,1.23)))
    }
  }
  shadow(g,x,z,2.4*scale,2.15*scale,y+.046)
}
function potPalm(g,x,y,z){
  g.column(x,y,z,.47,.65,0x8b4630,12,'plain',.63)
  g.column(x,y+.55,z,.67,.13,0xd4a160,12)
  g.column(x,y+.68,z,.59,.028,0x3d3823,12)
  palm(g,x,z,1.89,y+.66,.56)
}
function flowerBorder(g,s,k){
  const r=rng(875)
  for(let i=0;i<77;i++){
    const a=r(.025,1.52),d=r(12.15,13.74)
    const x=s*(16.9+d*sin(a)),z=k*(80.67-d*cos(a))
    const color=[0xeb5b2b,0xffce46,0xed763d,0xffe78b][i%4]
    g.blob(x,r(.68,.92),z,.35,.19,.29,color)
    g.blob(x+.3,r(.71,.93),z+.09,.23,.16,.18,color)
  }
}
function lion(g,x,z,s){
  const c=0xeadcc7
  for(const [y,w,h] of [[.35,2.48,.35],[.67,2.22,.3],[1.16,1.98,.8],[1.66,2.34,.22]])
    g.box(x,y,z,w,h,w,c,'stone')
  g.face(x,1.17,z+1.01,.92,.79,warm,'ornament',0,unitUV)
  g.blob(x,2.53,z-.22,.74,1.04,.83,c,1)
  g.blob(x,3.61,z+.14,.83,.79,.78,c,2)
  g.blob(x,3.37,z+.83,.48,.31,.35,stone,1)
  for(const f of signs){
    g.blob(x+f*.45,2.38,z+.45,.23,.75,.29,c,1)
    g.blob(x+f*.42,1.98,z+.58,.32,.25,.44,c,1)
    g.blob(x+f*.31,3.75,z+.824,.082,.07,.098,0x706253,1)
  }
  for(let i=0;i<13;i++)g.blob(x+cos(i*.483)*.78,3.57+sin(i*.483)*.77,z+.23,.225,.237,.226,stone,1)
  g.blob(x+s*.58,1.97,z+.86,.39,.39,.39,stone,1)
}

function galleryGarden(g){
  g.floor(0,-.055,0,154.8,179.9,0xd5cebf,'pave')
  for(const k of signs)for(const s of signs){
    const x=s*29,z=k*62
    g.floor(x,.014,z,23.8,37.3,0x769247,'lawn')
    const start=s>0?(k>0?-PI/2:0):(k>0?PI:PI/2)
    for(const [a,b,c] of [[14.24,14.6,stone],[14.6,21.3,0xbab9af],[21.3,21.62,warm]])
      g.annulus(s*16.9,.082,k*80.67,a,b,c,'pave',54,start,start+PI/2)
    for(let i=0;i<18;i++){
      const a=PI*.5*(i+.5)/18
      g.blob(s*(16.9+21.82*sin(a)),.58,k*(80.67-21.82*cos(a)),.99,.66,1.06,choose(shrub),1,'lawn')
      g.blob(s*(16.9+13.67*sin(a)),.34,k*(80.67-13.67*cos(a)),.75,.54,.79,0xbaac36,1)
    }
    for(let i=0;i<6;i++){
      const tx=s*(21.8+(i%3)*6.5),tz=k*(50.15+Math.floor(i/3)*6.7)
      if(i%2)palm(g,tx,tz,rand(6,9),0,1.63)
      else tree(g,tx,tz,rand(6.6,9.8))
    }
    for(let i=0;i<23;i++){
      const a=rand(0,PI*.5),d=rand(3,13)
      g.blob(s*(17.2+d*sin(a)),.77,k*(80.8-d*cos(a)),1.45,rand(.66,1.15),1.57,choose(shrub),1,'lawn')
    }
    for(const t of [0,1,2]){
      g.column(s*23.5,1+t*1.07,k*74.3,3.7-.52*t,1.11,[0x859b27,0xaeb736,0x5c8527][t],32,'lawn',3.57-.54*t)
    }
    flowerBorder(g,s,k)
    for(const [u,v] of [[54,69],[63,75],[72,68],[71,54],[65,61]]){
      tree(g,s*u,k*v,rand(8,13.3))
    }
    g.floor(s*64,.01,k*72.5,25.64,15.5,0x799543,'lawn')
    for(let i=0;i<3;i++)hedge(g,s*(54+6*i),k*78.5,5,1.94,.83,choose(shrub))
    for(let i=0;i<6;i++){
      const step=Math.floor(i/2)*16+(i%2)*8
      potPalm(g,s*7.26,Math.max(.18,(48-step)*7.82/48),k*(57+Math.floor(i/2)*9.4+(i%2)*3.68))
    }
    for(const z of [48.4,54.51])potPalm(g,s*8.3,7.86,z*k)
    if(k>0)lion(g,s*19.35,84.33,s)
  }
}

function dragonColumn(g,x,z){
  g.box(x,.33,z,5.25,.59,5.25,warm,'stone')
  for(let i=0;i<5;i++)g.column(x,.58+i*.41,z,2.54-i*.18,.425,i%2?stone:warm,8)
  g.column(x,2.55,z,1.12,15.54,0xc4b7a1,28,'plain',.98)
  for(const t of [2.7,3.14,17.24,17.72,18.31])g.column(x,t,z,1.42,.25,warm,24)
  g.column(x,18.45,z,1.24,.47,warm,16,'plain',.72)
  g.blob(x,19.09,z,.46,.46,.46,warm,2)
  for(let i=0;i<9;i++){
    const a=i*2.399,base=3+i*1.51
    const p=(t,d=0)=>[x+cos(a+t*4.9)*(1.06+d),base+t*1.42+.21*sin(t*9),z+sin(a+t*4.9)*(1.06+d)]
    g.pipe(Array.from({length:13},(_,j)=>p(j/12)),.185,warm,7)
    g.blob(...p(.96,.16),.37,.46,.38,warm,1)
    g.blob(...p(1,.39),.36,.21,.39,stone,1)
    for(let j=1;j<11;j++)g.blob(...p(j*.077,.15),.12,.128,.14,stone)
  }
}
function plaza(g){
  g.floor(0,-.028,148.5,143,120,0xc3bcb0,'pave')
  g.floor(0,.017,144,24,104,0x914433,'roof')
  for(const s of signs){
    for(let i=0;i<4;i++){
      const z=105+i*26
      g.floor(s*26.4,.022,z,23.85,23.85,0xffffff,'carpet',0,unitUV)
      for(const x of [13.27,39.51]){
        g.floor(s*x,.028,z,2.16,25.9,0xd49074,'pave')
        for(const k of signs)g.floor(s*x+k*1.06,.038,z,.17,26,0xffebc7)
      }
      for(let t=0;t<19;t++){
        g.floor(s*45.84,.038,z-11.04+1.24*t,9.4,.052,0x77665b)
      }
    }
    for(let i=0;i<=4;i++){
      const z=92+i*26
      g.floor(s*25.88,.05,z,51.75,2.12,0xda9474,'pave')
      for(const f of signs)g.floor(s*25.9,.058,z+f*1.02,51.7,.14,0xf9e2c8)
      for(const x of [13.28,39.54]){
        if(i===4||i===0)continue
        g.box(s*x,.46,z,1.92,.91,1.92,0xe5d5c1,'stone')
        g.box(s*x,.86,z,2.04,.17,2.04,stone,'stone')
        g.floor(s*x,.956,z,1.78,1.78,0x736044,'lawn')
        g.column(s*x,.97,z,.11,2.04,0x6c4634,6)
        g.blob(s*x,2.84,z,1.68,1.08,1.68,0x637e36,2,'lawn')
        for(let j=0;j<40;j++){
          const a=j*2.4,h=j/20-1,r=Math.sqrt(1-h*h)
          g.blob(s*x+1.43*r*cos(a),2.84+h*.94,z+1.43*r*sin(a),.39,.29,.39,
            tint(0x719438,.88+.16*h+.12*sin(j*11.8)),0,'lawn')
        }
        shadow(g,s*x,z,4.8,4.6)
      }
    }
    for(let i=0;i<13;i++){
      const z=94+i*8.14
      const x=42.31*s
      g.column(x,.09,z,.32,.71,stone,10)
      g.column(x,.71,z,.16,3.48,0x945136,12)
      g.column(x,4.19,z,.17,.57,0xffd5a1,12,'lamp')
      g.column(x,4.76,z,.22,.14,red,12)
    }
    g.floor(s*60.65,.022,144,18.38,105,0x7f9a44,'lawn')
    g.box(s*64.6,.21,144,6.85,.44,93,0xe3ceac,'stone')
    g.floor(s*64.6,.446,144,5.97,92.08,0x59949b,'pond')
    for(let j=0;j<4;j++){
      for(const f of signs)hedge(g,s*(56.27+f*2.41),105+j*26,2.12,24,1.1,f===1?0xbca135:0x96a235)
      hedge(g,s*56.23,105+j*26,2,23.9,.69,0xd97946)
      tree(g,s*70,104+j*26,8.5)
      if(j<3)tree(g,s*55.8,118+j*26,6.2)
    }
    dragonColumn(g,s*13.24,195.16)
  }
  for(const k of signs){
    g.box(k*9.37,.27,144,.74,.56,74.76,warm,'stone')
    g.box(k*9.78,.168,144,.26,.33,75.44,0x9b8774,'stone')
    g.box(0,.27,144+k*37.34,19.4,.56,.68,warm,'stone')
    for(const x of [-5,5])g.floor(x,.049,144+k*44.2,7.6,7.6,0xffffff,'carpet',0,unitUV)
    for(const x of [-.83,.83])g.floor(x,.049,144+k*44.2,.68,6.9,warm,'pave')
  }
  g.floor(0,.065,203,22.78,11.36,0x964435,'roof')
  g.annulus(0,.083,202,.03,4.5,warm,'pave')
  g.annulus(0,.09,202,3.52,3.87,red,'roof')
  g.box(0,.29,206,19,.44,2.61,stone,'stone')
  g.box(0,1.63,206,17.52,2.43,1.37,0x784636,'block')
  g.face(0,1.67,206.7,13.42,2.22,0xffffff,'monument',0,unitUV)
}
function waterside(g){
  const r=rng(6161)
  // One continuous shoreline. Each cross-section spans from bank to bank.
  const bank=(i,side,margin=0)=>{
    const u=clamp(i/168,0,1),z=10+u*161
    const axis=-104-18*u-5.2*sin(u*12.5)-3.9*sin(u*21)
    const radius=(16.7+4.3*sin(u*9.2)+2.6*cos(u*14.7)+2.2*sin(u*32+side)+.61*cos(u*65+side))*Math.pow(sin(u*PI),.32)
    return [axis+side*(radius+margin),z]
  }
  for(let i=0;i<168;i++){
    const pt=(side,v,d,y)=>{const [x,z]=bank(i+v,side,d);return [x,y,z]}
    for(const s of signs){
      for(const [a,b,y,t,c,m] of [[0,1.08,.025,.28,0xb4a388,'block'],[1.08,3.7,.28,.28,0xd7caac,'pave'],[3.7,4.33,.28,.01,0x9da46a,'lawn']])
        g.quad(pt(s,0,a,y),pt(s,0,b,t),pt(s,1,b,t),pt(s,1,a,y),c,m)
      if(i%7===1){
        const [x,z]=bank(i,s,r(5,8.8))
        if(x< -88&&x> -157)tree(g,x,z,r(4.8,10.1))
      }
      if(r()<.53){
        const [x,z]=bank(i,s,r(4.34,5.71))
        g.blob(x,.53,z,r(.7,1.78),r(.58,1.21),r(.7,1.88),choose(shrub),1,'lawn')
      }
    }
    const p=(s,v)=>pt(s,v,.05,.06)
    g.quad(p(-1,0),p(1,0),p(1,1),p(-1,1),0x619c94,'pond',[0,i/21,2,i/21,2,(i+1)/21,0,(i+1)/21])
  }
  for(const u of [31,94,144]){
    const [a,z]=bank(u,-1),[b]=bank(u,1),x=(a+b)/2
    g.column(x,.06,z,3.82,.23,0x988655,24,'plain',3.36)
    g.column(x,.29,z,3.35,.19,0x83944d,24)
    for(let i=0;i<8;i++)g.blob(x+cos(i*.785)*3.25,.24,z+sin(i*.785)*3.22,.97,.53,.93,0x8f8469)
    tree(g,x,z,r(5,7.5),true,.48)
  }
}
function grounds(g){
  const r=rng(41347)
  for(const s of signs){
    for(let j=0;j<110;j++){
      const z=r(-117,100),x=s*r(85,144)
      if(s<0&&z>7)continue
      if(s>0&&x>99&&x<129&&z>-33&&z<28)continue
      tree(g,x,z,r(5.4,12))
    }
    for(let j=0;j<59;j++){
      tree(g,s*r(1.1,90),r(-121,-94),r(5.1,12.44))
    }
    for(let j=0;j<8;j++){
      const x=s*(84.5+j*8.51)
      for(const z of [-84.4,85.3])tree(g,x,z,r(6,10.5))
    }
  }
  // Small garden court on the east side, with stone paths and terraced planting.
  g.floor(113,.015,0,31,51,0xd9c9ac,'pave')
  for(const s of signs){
    g.floor(113+s*10.51,.041,0,6.02,45.7,0x8fa34f,'lawn')
    for(let i=0;i<6;i++)tree(g,113+s*10.51,-18+7.52*i,r(5.5,8.62))
    for(let i=0;i<6;i++)hedge(g,113+s*10.51,-20+7.52*i,5,1.14,.71,choose(shrub))
  }
  g.annulus(113,.091,0,.01,6.8,0xcb8064,'roof')
  g.annulus(113,.095,0,4.8,5.4,warm,'stone')
  for(let j=0;j<4;j++){
    const hx=103+r(-6,9),hz=34+j*12
    g.annulus(hx,.04,hz,.12,5,0xd4b899,'pave',40,0,TAU,.75)
    g.annulus(hx,.064,hz,.05,3.25,0x9ca652,'lawn',40,0,TAU,.75)
    for(let a=0;a<15;a++)g.blob(hx+cos(a*TAU/15)*2.9,.45,hz+sin(a*TAU/15)*2.2,.86,.77,.8,choose(shrub),1)
    palm(g,hx,hz,7.5,0,1.53)
  }
}
function park(g,f){
  g.floor(0,-.226,12,334,482,0x91aa59,'lawn')
  g.floor(0,-.055,227,588,20,0x555753,'block')
  g.floor(0,-.049,227,588,3.65,0x7a8c40,'lawn')
  g.floor(0,-.076,-127,460,15,0x5b5b58)
  for(const side of signs){
    for(let i=-31;i<=31;i++){
      g.floor(i*8,.012,227+side*6,4,.16,0xebe5cb)
      g.floor(i*8,.012,-127+side*3,4,.16,0xebe5cb)
    }
    g.floor(side*81.4,-.066,47,6.4,320,0xc6b49a,'pave')
    if(side>0)g.floor(side*96,-.023,137,21,103,0xb6987a,'pave')
    for(let i=0;i<17;i++)tree(g,side*76.2,-107+i*18,rand(7,11.9))
    for(let i=0;i<14;i++){
      const z=-80+i*13
      if(side>0||z<18)tree(g,side*rand(88,98),z,rand(7,14))
    }
    for(let i=0;i<25;i++)tree(g,side*rand(112,151),rand(-111,side>0?207:0),rand(6,15))
  }
  waterside(g)
  grounds(g)
  for(let j=-10;j<=10;j++){
    tree(g,j*10.2,rand(-112,-97),rand(8,15))
    tree(g,j*10.2,213.23,rand(6.5,10.3))
  }
  for(let i=0;i<3740;i++){
    const x=rand(-476,476),z=rand(-448,337)
    if(Math.abs(x)<153&&z>-122&&z<228)continue
    if(Math.abs(x)<338&&z>256)continue
    tree(f,x,z,rand(7.8,18.6),false,-.1)
  }
  for(let i=0;i<180;i++){
    const x=rand(-186,186),z=rand(-192,-137)
    tree(f,x,z,rand(8,16),false,-.2)
  }
  for(let i=0;i<34;i++)tree(f,-119+rand(-21,21),rand(-100,7),rand(8,14),false)
}
export function gardens(scene,mats,siteOnly=false){
  plantMaterials(mats,siteOnly)
  const g=new Batch(scene,mats,'馆前广场与庭园')
  galleryGarden(g)
  plaza(g)
  // The city already supplies the roads, water, trees and ground around this parcel.
  if(!siteOnly){
    const f=new Batch(scene,mats,'林带',false,false)
    park(g,f)
    f.flush()
  }
  const obj=g.flush()
  for(const mesh of obj.children)if(mesh.name.includes('tree'))mesh.castShadow=true
  return obj
}
