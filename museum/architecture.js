import {Batch, PI, TAU, mix, cos, sin, rand, tint, unitUV} from './geometry.js'

const ivory=0xf8ebd7, pale=0xe5d6c4, cool=0xb4b6ad, stone=0xd7c5ad
const red=0xcc482c, deep=0x873023, white=0xfff5dc, rail=0x657278
const gold=0xefae44, glass=0x264053, ink=0x253335
const signs=[-1,1]
const tileRed=0xf27148

function balustrade(g,a,b,h=1.05,glassRail=false,spacing=1.65) {
  const n=Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/spacing)
  const p=(u,y)=>[mix(a[0],b[0],u),mix(a[1],b[1],u)+y,mix(a[2],b[2],u)]
  for(let i=0;i<=n;i++) g.rod(p(i/n,0),p(i/n,h),.038,rail,6,'silver')
  g.rod(p(0,h),p(1,h),.053,0x8a948c,8,'silver')
  if(glassRail)g.quad(p(0,.1),p(1,.1),p(1,h-.08),p(0,h-.08),0x7ca9ad,'glass')
  else for(const f of [.33,.66])g.rod(p(0,h*f),p(1,h*f),.018,rail,5)
}
function windowGrid(g,x,y,z,w,h,cols,rows,a=0) {
  const p=(u,v,l)=>[x+u*cos(a)+l*sin(a),y+v,z-u*sin(a)+l*cos(a)]
  const cw=w/cols,ch=h/rows
  g.box(...p(0,0,-.12),w+.4,h+.36,.27,ink,'plain',a)
  for(let i=0;i<cols;i++){
    const u=-w/2+cw*(i+.5)
    for(let j=0;j<rows;j++){
      const v=-h/2+ch*(j+.5)
      g.face(...p(u,v,.031),cw-.08,ch-.08,tint(0x365867,rand(.66,1.33)*(1+j*.18)),'window',a)
    }
    g.box(...p(u-cw/2,0,.086),.088,h,.155,0x64757b,'silver',a)
  }
  for(let i=0;i<=rows;i++)g.box(...p(0,-h/2+i*ch,.092),w,.08,.16,0x697877,'silver',a)
}

// Four flared flights. Each tread is bounded by the inner straight wall and the curved outer parapet.
const outer=z=>29.8+42.2*Math.pow(z/64,1.65)
const inner=z=>z<22? 14.3+(z-10)*.31:18.02+(z-22)*.552
const level=z=>9.95+(64-z)*.376
function roofFlight(g,s,k) {
  const point=(z,h,x)=>[s*x,h,k*z]
  for(let i=0;i<108;i++){
    const z=64-i*.5, next=z-.5, h=level(next)
    const xl=inner(z),xr=outer(z),nl=inner(next),nr=outer(next)
    const p=(u,v,y=h)=>point(mix(z,next,v),y,mix(mix(xl,nl,v),mix(xr,nr,v),u))
    const edge=i%2===0?.184:.058
    g.quad(p(0,edge),p(1,edge),p(1,1),p(0,1),tint(i%18===0?0xc84c2c:tileRed,rand(.91,1.06)),'roof')
    g.quad(p(0,0,h-.193),p(1,0,h-.193),p(1,0),p(0,0),i%9===0?deep:i%2?0xdf4b2c:0xc54327,'brick')
    g.quad(p(0,0),p(1,0),p(1,edge),p(0,edge),i%2?0xec814d:0xffad78)
  }
  for(const edge of [0,1]){
    const f=edge?outer:inner
    const sign=edge?1:-1
    for(let i=0;i<54;i++){
      const za=64-i, zb=za-1
      const X=(z,dx=0,y=0)=>point(z,level(z)+y,f(z)+sign*dx)
      const Y=(z,y,dx=0)=>point(z,y,f(z)+sign*dx)
      const ribbon=(lo,hi,dx,c,m)=>g.quad(X(za,dx,lo),X(zb,dx,lo),X(zb,dx,hi),X(za,dx,hi),c,m)
      const cap=(lo,hi,y,c)=>g.quad(X(za,lo,y),X(zb,lo,y),X(zb,hi,y),X(za,hi,y),c,'stone')
      g.quad(Y(za,6.8),Y(zb,6.8),X(zb,0,.95),X(za,0,.95),tint(pale,rand(.97,1.02)),'stone')
      for(let h=7.8;h<level(zb)-.95;h+=1.7){
        const a=Math.min(za,64+(9.95-h-1.04)/.376)
        if(a<=zb)continue
        g.quad(Y(a,h,.03),Y(zb,h,.03),Y(zb,h+.155,.03),Y(a,h+.155,.03),red,'brick')
        g.quad(Y(a,h+.15,.035),Y(zb,h+.15,.035),Y(zb,h+.228,.035),Y(a,h+.228,.035),ivory)
      }
      ribbon(-.85,-.73,.045,deep)
      ribbon(-.73,1.07,.065,ivory,'stone')
      ribbon(.04,.79,.08,white,'ornament')
      ribbon(.1,1.11,-.78,stone,'stone')
      ribbon(.98,1.22,.17,white)
      ribbon(.98,1.22,-.86,pale)
      cap(-.86,.17,1.22,i%2?ivory:pale)
      cap(-.86,.17,.98,pale)
    }
  }
  // Fascia and recessed ground-floor colonnade at each tip.
  const lo=inner(64),hi=outer(64),width=hi-lo
  g.box(s*(lo+hi)/2,8.35,k*63.72,width,3.2,.56,pale,'stone')
  g.box(s*(lo+hi)/2,6.74,k*64,width+.22,.28,.32,ivory)
  g.box(s*(lo+hi)/2,9.92,k*64,width+.22,.23,.45,ivory)
  g.box(s*(lo+hi)/2,7.4,k*64.04,width,.14,.17,deep)
  for(let i=0;i<23;i++)g.face(s*(lo+(i+.5)*width/23),8.67,k*64.01,1.18,1.15,ivory,'ornament',k>0?0:PI,unitUV)
  const off=k>0?0:PI
  g.box(s*54.9,3.38,k*54.7,26.3,6.76,10,0x6c3c32,'brick')
  g.quad(point(60,6.75,inner(60)),point(60,6.75,outer(60)),point(64,6.75,outer(64)),point(64,6.75,inner(64)),0xb79d85,'block')
  g.quad(point(60,0,inner(60)),point(60,0,outer(60)),point(60,6.81,outer(60)),point(60,6.81,inner(60)),0x5a3a32,'brick')
  windowGrid(g,s*56,2.95,k*60.03,16,4.9,10,2,off)
  for(const x of [44.8,50.6,57.1,63.6,68.5]){
    g.column(s*x,0,k*61.9,.78,6.66,0xe2d6c3)
    for(const h of [.12,.46,6.2,6.43])g.column(s*x,h,k*61.9,.94,.19,stone)
  }
  g.box(s*46,3.05,k*60,4.35,5.75,.6,red,'brick')
  // Continuous masonry under the flights, with a stepped recess under the upper half.
  for(let i=0;i<51;i++){
    const z=60-i
    const a=x=>[s*inner(x),0,k*x],b=x=>[s*outer(x),0,k*x]
    const high=v=>[v[0],6.81,v[2]]
    g.quad(a(z),a(z-1),high(a(z-1)),high(a(z)),0x857c72,'block')
    g.quad(b(z-1),b(z),high(b(z)),high(b(z-1)),0x968678,'block')
  }
  // Mid-flight small dividing stair and handrail on the final section.
  for(let i=0;i<20;i++){
    const z=10+i*.5,x=inner(z)+2.75
    g.box(s*x,level(z)+.047,k*(z+.26),.15,.13,.51,deep)
  }
  balustrade(g,point(10,level(10),17.05),point(20,level(20),20.15),.91)
}

function core(g) {
  g.box(0,11.55,0,58.8,23.1,43.8,pale,'stone')
  g.box(0,24.36,0,59,2.7,21,red,'brick')
  g.box(0,26.99,0,29.5,2.72,20.1,red,'brick')
  g.box(0,26.28,0,60,6.87,20.05,tileRed,'roof')
  for(const k of signs){
    const a=k>0?0:PI
    g.box(0,20.92,k*20.75,36.1,7.4,2.55,pale,'stone')
    windowGrid(g,0,22.06,k*22.1,35.8,5,21,2,a)
    g.box(0,25.34,k*21.73,36.6,2.1,.98,ivory,'stone')
    for(let i=0;i<27;i++)g.face((i-13)*1.33,25.67,k*22.24,1.1,1.08,ivory,'ornament',a,unitUV)
    g.box(0,26.43,k*22,36.7,.24,1.14,white)
    for(let i=0;i<24;i++){
      const z=22-i*.5
      g.box(0,level(z)-2.27,k*(z-.25),inner(z)*2+.1,4.9,.507,i%2?0xc5482a:0xb84124,'roof')
    }
    g.box(0,29.52,k*9.65,29.6,3.32,1,0xc34327,'brick')
    g.box(0,31.12,k*9.86,29.62,.25,1.12,pale)
    for(const x of [-5.1,-3.15,0,3.15,5.1]){
      g.face(x,30,k*10.17,x===0?3.2:1.24,1.34,ivory,'ornament',a,unitUV)
    }
    g.box(0,30.45,k*8.5,29.2,1.23,2.62,cool,'stone')
    balustrade(g,[-14.1,31.1,k*10.2],[14.1,31.1,k*10.2],1.05)
    for(const s of signs){
      const x=s*10.65,z=k*7.24
      g.box(x,34.94,z,7.26,9.23,5.18,red,'brick')
      for(let i=0;i<7;i++)g.box(x,31.43+i*1.25,z,7.37,.136,5.31,white)
      g.box(x,39,z,7.45,.5,5.46,pale,'stone')
      g.box(s*21.16,30.95,k*7.02,13.96,3.94,6.04,red,'brick')
      g.box(s*21.16,32.87,k*7.02,14.31,.31,6.43,ivory)
      g.box(s*21.16,29.98,k*10.1,14,.18,.45,pale)
      g.face(s*24.83,31.4,k*10.08,1.98,1.88,pale,'ornament',a,unitUV)
      g.box(s*15.42,33.98,k*4.07,3.27,5.42,8.3,0xb64029,'brick')
    }
  }
  for(const s of signs){
    g.box(s*19,31.27,0,9.5,3.06,14.42,red,'brick')
    g.box(s*26.8,30.1,0,6.2,.96,16.61,tileRed,'roof')
    g.box(s*30.8,26.08,0,1.95,8.21,20.08,red,'brick')
    for(let h=23;h<30;h+=1.48)g.box(s*31.78,h,0,.17,.125,20.08,pale)
    g.box(s*31.31,30.63,0,1.05,1.23,20.08,pale,'stone')
    g.box(s*31.31,31.38,0,1.24,.24,20.15,ivory,'stone')
    for(let j=-7;j<=7;j++)
      g.face(s*31.85,30.71,j*1.3,.89,.83,white,'ornament',s*PI/2,unitUV)
    for(let i=0;i<20;i++){
      const h=30.82+i*.361
      g.box(s*(26.28-i*.469),(29.8+h)/2,0,.47,h-29.8,7.87,tileRed,'roof')
    }
    for(const t of signs)balustrade(g,[s*26.54,30.82,t*3.96],[s*17.21,37.89,t*3.96],1)
    g.box(s*15.63,37.95,0,3,.87,8.4,ivory,'stone')
  }
  // Open roof centre and suspended lotus.
  g.column(0,29.8,0,6.7,.98,0x274c54,64,'window')
  g.lathe(0,0,[[6.89,30.52],[6.89,30.99],[6.56,30.99],[6.56,30.52]],pale)
  for(let i=0;i<16;i++){
    const t=i*TAU/16
    g.rod([cos(t)*6.5,30.7,sin(t)*6.5],[0,30.86,0],.06,rail)
  }
  g.rod([0,35,0],[0,39.5,0],.058,gold)
  g.column(0,33,0,.29,1.75,gold,16,'bronze',.13)
  g.blob(0,35,0,1.2,1.23,1.2,gold,2,'bronze')
  for(let j=0;j<2;j++)for(let i=0;i<12;i++){
    const a=TAU*(i+j*.5)/12,x=cos(a),z=sin(a)
    const p=(dist,y,w=0)=>[x*dist-z*w,y,z*dist+x*w]
    g.quad(p(.52,34.1),p(1.17+j*.35,34.95,.39),p(1.25+j*.78,36.47-j*.82),p(1.17+j*.35,34.95,-.39),j?0xef9826:0xffcd48,'bronze')
  }
  // Radially segmented observation ring, 56 m across.
  g.lathe(0,0,[[10.22,41.88],[10.22,39.18],[15.5,39.18],[27.98,41.72],[28,42.04],[10.22,42.04]],pale)
  for(let i=0;i<96;i++){
    const a=i*TAU/96,b=(i+1)*TAU/96
    const p=(angle,r,y)=>[cos(angle)*r,y,sin(angle)*r]
    g.quad(p(a,15.5,39.15),p(b,15.5,39.15),p(b,27.99,41.7),p(a,27.99,41.7),i%2?ivory:0xdecdbb,'stone')
    g.rod(p(a,15.56,39.06),p(a,27.98,41.68),.075,stone,6)
    g.quad(p(a,10.21,42.06),p(b,10.21,42.06),p(b,23.37,42.06),p(a,23.37,42.06),i%2?0xe4b79d:0xeabfa5,'pave')
    g.quad(p(a,23.38,42.068),p(b,23.38,42.068),p(b,27.7,42.068),p(a,27.7,42.068),i%2?0x9fa9a6:ivory,'stone')
    for(const l of [10.32,23.13]){
      g.rod(p(a,l,42.1),p(a,l,43.09),.043,rail,5,'silver')
      for(const y of [42.4,42.74,43.09])g.rod(p(a,l,y),p(b,l,y),y===43.09?.051:.022,0x8b9897,6,'silver')
    }
    if(i%3===0){
      g.rod(p(a,10,39.23),p(a+TAU/32,10,41.99),.092,rail,6,'silver')
      g.rod(p(a,10,41.99),p(a+TAU/32,10,39.23),.092,rail,6,'silver')
      g.rod(p(a,10,39.23),p(a,10,41.96),.071,rail)
    }
  }
  for(const r of [10.2,23.45,27.84]){
    g.lathe(0,0,[[r-.14,42],[r-.14,42.29],[r+.15,42.29],[r+.15,41.9]],white)
  }
  for(const s of signs){
    g.column(s*14.17,42.08,0,1.55,.26,ivory,32)
    g.column(s*14.17,42.34,0,1.24,.06,0x69868a,32,'window')
  }
}


function sideHalls(g,s){
  const a=s*PI/2
  g.box(s*40.8,6.8,0,23,13.6,82,0xcdad91,'stone')
  g.box(s*40,4.12,0,30,8.23,93,0x918775,'block')
  g.box(s*45,11.4,0,17,7,49,red,'brick')
  for(const k of signs){
    g.box(s*54.5,4.35,k*46.5,19,8.7,25,0xb6a98e,'block')
    windowGrid(g,s*64.05,3.2,k*45,17,4.89,11,2,a)
    g.box(s*51.5,5.49,k*31,11.5,10.95,17,red,'brick')
    g.box(s*51.5,11.04,k*31,12,.45,17.38,pale,'stone')
    windowGrid(g,s*57.32,4.85,k*30.9,14.4,5,9,3,a)
    // A sheltered recess under the convex white parapet.
    for(let i=0;i<45;i++){
      const x=outer(i),u=outer(i+1)
      const edge=q=>q<23?53.5:q<36?52.24:58
      const y=i<23?14.88:i<36?13.61:9.08
      const p=(x,z,l)=>[s*x,l,k*z]
      g.quad(p(x,i,y),p(u,i+1,y),p(edge(i),i+1,y),p(edge(i),i,y),0xd89979,'pave')
    }
  }
  windowGrid(g,s*55.04,3.73,0,42,5.73,27,3,a)
  windowGrid(g,s*53.52,11.47,0,44,4.35,28,2,a)
  for(let i=-5;i<=5;i++){
    const z=i*4.36
    g.box(s*55.42,4.18,z,.75,8.32,.97,ivory,'stone')
    g.box(s*53.85,11.47,z,.77,6.33,.86,stone,'stone')
  }
  for(const y of [.4,7.52,8.26,14.51,14.98]){
    g.box(s*(y>10?53.97:55.54),y,0,1.18,.4,46.3,ivory,'stone')
  }
  // Small glazed gallery with a pitched roof between the external staircases.
  const point=(x,y,z)=>[s*x,y,z]
  for(const k of signs){
    g.quad(point(33,16.19,k*6.6),point(45,16.19,k*6.6),point(45,18.66,0),point(33,18.66,0),0x446772,'window')
    g.quad(point(45,15,k*6.6),point(45,16.19,k*6.6),point(45,18.66,0),point(45,15,0),0x354d58,'window')
    g.box(s*39,15.5,k*6.6,12,1.21,.21,stone,'stone')
    for(let i=0;i<5;i++)g.box(s*39,18.72-i*.499,k*(i*1.32),12.14,.17,.15,ivory)
    for(let i=0;i<=8;i++)g.rod(point(33+i*1.5,18.71,0),point(33+i*1.5,16.24,k*6.74),.08,pale,6)
    balustrade(g,point(53.68,15.1,0),point(53.68,15.1,k*22.63),.96)
  }
  // Clerestory above the lower gallery.
  g.box(s*31,18.51,0,3.9,7.16,26,red,'brick')
  windowGrid(g,s*33.02,18.79,0,22,4.45,14,2,a)
  g.box(s*31.38,22.23,0,4.31,.39,26.68,ivory,'stone')
  g.box(s*47.5,15.03,0,12,.34,46.18,0xe8b291,'pave')
}

function swallowGate(g,s,k){
  const x=s*45.7,a=k>0?0:PI,z=k*64.22
  for(const t of signs){
    const u=x+t*3.36
    g.box(u,11.83,z,.68,4.05,.94,ivory,'stone')
    g.box(u,10.29,z,.9,.74,1.14,stone,'stone')
    g.box(u,13.65,z,1.09,.29,1.22,pale)
  }
  for(let i=0;i<9;i++)
    g.box(x,10.02+i*.34,z,6.2,.21,.18,i%2?deep:0xba3f2a)
  g.box(x,13.28,z,7.72,.64,.85,red,'brick')
  g.box(x,13.69,z,8.49,.28,1.34,white)
  g.box(x,14.13,z,5.35,.67,.79,pale,'stone')
  g.face(x,14,k*64.68,1.6,1.08,pale,'ornament',a,unitUV)
  for(let i=-16;i<16;i++){
    const p=(j,dy,dz)=>[x+j*.372,14.27+Math.pow(j/16,2)*1.99+dy,z+dz]
    for(const [lo,hi,col] of [[0,.2,stone],[.2,.48,ivory],[.48,.63,red],[.63,.76,white]]){
      g.quad(p(i,lo,k*.72),p(i+1,lo,k*.72),p(i+1,hi,k*.72),p(i,hi,k*.72),col)
      g.quad(p(i,lo,-k*.72),p(i+1,lo,-k*.72),p(i+1,hi,-k*.72),p(i,hi,-k*.72),col)
    }
    for(const y of [0,.76])
      g.quad(p(i,y,-.72),p(i+1,y,-.72),p(i+1,y,.72),p(i,y,.72),i%2?ivory:pale)
  }
}

function sideSteps(g,s,k) {
  const x=s*45.7, total=48, run=.346, h=9.95/total
  for(let i=0;i<total;i++){
    const z=64.15+i*run+(i>=24?1.55:0), height=(total-i)*h
    g.box(x,height/2,k*(z+run/2),8.65,height,run+.008,i%2?0xc5b9a8:0xd9cebb,'block')
    if(i===23)g.box(x,height/2,k*(z+run+.78),8.65,height,1.56,stone,'pave')
  }
  for(const t of signs){
    const u=x+t*4.37
    for(let f=0;f<2;f++){
      const z=64.1+f*(24*run+1.55), end=z+24*run, y=9.96-f*4.98
      for(const q of signs){
        const v=u+q*.36
        g.quad([v,0,k*z],[v,0,k*end],[v,y-3.95,k*end],[v,y+1.05,k*z],pale,'stone')
      }
      g.quad([u-.43,y+1.08,k*z],[u+.43,y+1.08,k*z],[u+.43,y-3.9,k*end],[u-.43,y-3.9,k*end],ivory,'stone')
      g.box(u,(y-3.89)/2,k*end,.87,y-3.88,.75,ivory,'stone')
      if(t===1)balustrade(g,[x,y+.08,k*z],[x,y-4.91,k*end],.92)
    }
    g.box(u,3.06,k*(64.1+24*run+.8),.8,6.12,1.67,ivory,'stone')
  }
  swallowGate(g,s,k)
}

function portal(g,k){
  const a=k>0?0:PI
  g.box(0,7.92,k*28.1,42,15.84,13.03,pale,'stone')
  g.box(0,3.85,k*38.94,48,7.7,14.61,0x9c9888,'block')
  g.box(0,7.64,k*39,47.82,.29,15,ivory,'pave')
  g.box(0,11.76,k*34.59,44.8,7.98,2.44,0xab9f89,'block')
  g.box(0,15.69,k*29.34,43,.37,12.97,tileRed,'roof')
  g.box(0,15.41,k*35.83,44.75,.57,.53,white,'stone')
  for(const s of signs){
    windowGrid(g,s*16.21,3.51,k*46.3,13.5,5.5,9,2,a)
    for(let i=0;i<4;i++)g.box(s*(11+i*3.6),3.8,k*46.35,.71,7.6,.88,stone,'stone')
    g.box(s*17.86,11.79,k*35.97,9.64,5.45,.34,0x77817b,'block')
    for(let j=0;j<13;j++){
      const x=s*(13.5+j*.715)
      g.box(x,11.71,k*36.15,.086,5.47,.12,0x978e79)
      for(let i=0;i<3;i++)
        g.face(x+s*.36,9.86+i*1.84,k*36.175,.61,1.67,0xa8a48c,'ornament',a,unitUV)
    }
    g.box(s*20.74,8.09,k*46.46,6.53,.48,.37,pale)
    balustrade(g,[s*17.3,7.82,k*46.42],[s*23.81,7.82,k*46.42],1,true)
  }
  windowGrid(g,0,11.28,k*35.93,24.81,6.82,16,3,a)
  for(let i=-4;i<=4;i++){
    g.box(i*2.3,10.2,k*36.27,.125,4.7,.19,0x9ea19b,'silver')
    g.rod([i*2.3-.19,9.13,k*36.52],[i*2.3-.19,10.66,k*36.52],.044,0xf0d3a1,7,'silver')
  }
  g.box(0,12.59,k*36.17,21.4,.88,.49,0x692525)
  for(const s of signs){
    for(const u of [5.56,11.64]){
      g.box(s*u,10.85,k*38.67,.91,6.13,1.06,ivory,'stone')
      g.box(s*u,8.18,k*38.67,1.12,.74,1.29,0x48423c)
      g.box(s*u,13.6,k*38.67,1.32,.47,1.42,pale)
    }
  }
  // Suspended name wall and glazed strip skylight.
  g.box(0,17.76,k*31.26,32.4,8.17,17.4,0xba4227,'brick')
  g.box(0,13.53,k*31.4,33.4,.48,18,ivory,'stone')
  g.box(0,13.9,k*40.17,32.93,.61,.47,deep,'brick')
  g.box(0,14.36,k*40.25,33.1,.32,.74,pale)
  g.box(0,18.16,k*39.95,32.47,7.29,.44,0xd4522f,'brick')
  for(const s of signs){
    g.box(s*16.03,18.15,k*40.22,.44,7.72,.4,ivory,'stone')
    g.box(s*16.19,21.97,k*31.34,.44,.56,17.99,ivory,'stone')
    for(let i=0;i<4;i++)
      g.face(s*(7.12+i*1.71),21,k*40.187,.75,.75,white,'ornament',a,unitUV)
  }
  g.box(0,21.93,k*40.21,33.03,.42,.79,white)
  g.box(0,21.81,k*31.05,32.24,.22,17.37,0xd8b59e,'pave')
  if(k>0)g.face(0,18.03,40.247,22.34,4.87,0xffffff,'plaque',0,unitUV)
  for(const s of signs){
    g.box(s*7.58,22.01,k*30.38,.42,.42,13.62,rail,'silver')
    for(let i=0;i<9;i++){
      const za=23.7+i*1.47
      g.quad([0,23.49,k*za],[s*7.51,22.14,k*za],[s*7.51,22.14,k*(za+1.47)],[0,23.49,k*(za+1.47)],tint(0x406778,rand(.8,1.1)),'window')
      g.rod([0,23.51,k*za],[s*7.51,22.16,k*za],.073,rail,6,'silver')
    }
    for(let i=0;i<6;i++)
      g.box(s*i*1.27,23.54-i*.23,k*30.3,.093,.1,13.43,0xb9c5bf,'silver')
  }
  g.quad([-7.55,22.1,k*36.95],[7.55,22.1,k*36.95],[.05,23.46,k*36.95],[-.05,23.46,k*36.95],glass,'window')
  for(const s of signs){
    g.rod([0,23.51,k*36.96],[s*7.51,22.16,k*36.96],.087,rail,6,'silver')
    for(let i=0;i<6;i++){
      const u=s*i*1.25
      g.box(u,22.68-i*.09,k*36.98,.076,1.22-i*.19,.082,0x616e71,'silver')
    }
  }
  for(let i=-6;i<=6;i++)g.column(i*2.3,13.18,k*39.73,.135,.16,0xffda93,8,'lamp')
}

function mainStair(g,k){
  g.box(0,3.87,k*50.62,33.3,7.74,12.77,cool,'block')
  g.box(0,7.75,k*49.17,33.76,.19,15.83,ivory,'pave')
  g.floor(0,7.853,k*46.5,14.4,20.91,red,'roof')
  for(let i=0;i<4;i++){
    const z=k*(38.72+i*5.08)
    g.floor(0,7.87,z,4.71,4.4,ivory,'carpet',0,unitUV)
    for(const s of signs){
      g.floor(s*5.01,7.87,z,3.7,3.94,cool,'pave')
      g.floor(s*5.01,7.89,z,2.38,2.78,red,'roof')
      g.floor(s*5.01,7.91,z,1.36,1.53,pale,'ornament',0,unitUV)
    }
  }
  for(const s of signs){
    balustrade(g,[s*16.63,7.8,k*46.5],[s*16.63,7.8,k*58.04],1.08,true)
    g.box(s*15.3,3.84,k*57.22,3.4,7.7,2.05,stone,'stone')
  }
  const dh=7.82/48
  for(let i=0;i<48;i++){
    const h=(48-i)*dh,z=57+i*.46+Math.floor(i/16)*2.04,len=i%16===15?2.5:.46
    g.box(0,h/2,k*(z+len/2),24.56,h,len+.004,i%2?pale:ivory,'stone')
    g.box(0,h-.064,k*(z+len/2+.02),11.74,.179,len+.043,i%2?0xc24427:0xde5837,'roof')
    g.box(0,h-.024,k*(z+len+.045),11.78,.048,.056,0xf6a06a)
    for(const s of signs){
      g.box(s*6.18,h+.012,k*(z+len/2),.44,.025,len,white)
      g.box(s*15.68,h/2,k*(z+len/2),1.88,h,len+.015,0x4a5757,'silver')
      g.box(s*15.68,h-.033,k*(z+len-.019),1.82,.079,.032,0xd5a451)
    }
  }
  for(const s of signs){
    for(let j=0;j<3;j++){
      const z=57+j*9.4,y=7.84-j*dh*16
      balustrade(g,[s*12.12,y,k*z],[s*12.12,y-dh*16,k*(z+7.36)],.96)
      balustrade(g,[s*12.12,y-dh*16,k*(z+7.35)],[s*12.12,y-dh*16,k*(z+9.4)],.96)
      for(const u of [14.72,16.65]){
        const x=u*s,a=[x,y,k*z],b=[x,y-dh*16,k*(z+7.36)]
        g.quad([x,0,k*z],[x,0,k*(z+7.36)],b,a,0xc5b6a4,'stone')
        g.box(x,(y-dh*16)/2,k*(z+8.38),.43,y-dh*16,2.04,pale,'stone')
        balustrade(g,a,b,.92,true,3.8)
        balustrade(g,b,[x,y-dh*16,k*(z+9.4)],.92,true,2.4)
        g.rod([x,y+.93,k*z],[x,y-dh*16+.93,k*(z+7.36)],.083,ink)
      }
    }
  }
  g.box(0,.113,k*84.4,43,.24,4.62,ivory,'pave')
}

export function buildMuseum(scene,materials){
  const g=new Batch(scene,materials,'中国闽台缘博物馆')
  core(g)
  for(const s of signs) {
    sideHalls(g,s)
    for(const k of signs){roofFlight(g,s,k);sideSteps(g,s,k)}
  }
  for(const k of signs){portal(g,k);mainStair(g,k)}
  return g.flush()
}

