import {Shape,ShapeGeometry} from 'three'
import type {Pen,Pair} from './geometry'

// Only these particular elevations were identified. Fractions below reproduce
// their visible proportions within the *existing* in-game envelope. Visual
// relief, reveal depth, moulding sizes and shadow colours are game estimates.
const profiles:Record<string,string>={
 'fz-r2-b-777a2c14766e7415':'tongyuan2022',
 'lc-bld-osm-way-1582797669-p01-lc':'zhuangfu',
 'lc-bld-osm-way-1509403880-p01-lc':'eastStop',
 'lc-bld-osm-way-1509435149-p01-lc':'eastArcade',
 'lc-bld-osm-way-1509435150-p01-lc':'eastSill',
 'jn-r2-building-osm-way-1217925588-p01-jn':'southCourt',
 'jn-r2-building-osm-way-1217925587-p01-jn':'northCourt',
 'jn-r2-building-osm-way-1355105535-p01-jn':'pondCourt',
 'base-lot:657':'westPavilion',
 'base-lot:658':'eastPavilion',
 'lc-bld-osm-way-1558341680-p01-lc':'schoolGym',
 'lc-bld-osm-way-1558341681-p01-lc':'schoolBlue',
 'osm-way-1558341682-p01-lc':'schoolGrey',
 'osm-way-1558341683-p01-lc':'schoolRed',
 'osm-way-1558341684-p01-lc':'schoolOrange',
 'osm-way-1558341685-p01-lc':'schoolRibbon',
 'lc-bld-osm-way-1315123275-p01-lc':'fuHouse',
 'lc-bld-osm-way-463338027-p01-lc':'prayer',
 'lc-bld-osm-way-1309514759-p01-lc':'mingshan',
 'fz-r2-b-c6b954b2a0aed6bf':'swim',
 'fz-r2-b-f349472607adf9e3':'quanxin',
 'fz-r2-b-e5f931cbda6ceba5':'taihe',
 'base-lot:29':'office',
 'base-lot:30':'office',
 'base-lot:237':'officeEnd',
 'base-lot:373':'academy',
 'base-lot:380':'southStand',
 'jn-r2-building-osm-way-1155998828-p01-jn':'westStand',
 'osm-way-1155998829-p01-jn':'eastStand',
 'jn-r2-building-osm-way-1217925579-p01-jn':'opera',
 'js-neikeng-station':'railway',
 'lc-bld-osm-way-1553601480-p01-lc':'bank',
 'fz-r2-b-63f06c04c6d820f4':'station',
 'fz-r2-b-1c7c40a41fb914d3':'yun',
 'fz-r2-b-dec216bccbfc936e':'trade',
 'lc-bld-osm-way-294973996-p01-lc':'church',
 'lc-bld-osm-way-1309514760-p01-lc':'mosque',
 'base-lot:162':'hallScience',
 'base-lot:163':'hallTheatre',
 'base-lot:164':'hallLibrary',
 'base-lot:165':'hallWorkers',
 'base-lot:262':'textile',
 'base-lot:477':'temple',
 'base-lot:236':'curtain',
 'base-lot:1996':'grey',
 'jn-r2-building-osm-way-129207259-p01-jn':'mall',
 'jn-r2-building-osm-way-1217925592-p01-jn':'east',
 'jn-r2-building-osm-way-1217925593-p01-jn':'wing',
 'jn-r2-building-osm-way-1352092086-p01-jn':'market',
 'q5-i-13b1b31ef62d5122':'arches',
 'jn-r2-building-osm-way-1355176874-p01-jn':'tower'
}
export const profileFor=(id:string)=>profiles[id]??'generic'
// Only the documented section of the edge is covered in the bus and
// on-foot shots. Endpoints are display limits, not measured shop widths.
export function retailSpan(profile:string):Pair|undefined{
 if(profile==='zhuangfu')return [.548,.963]
 if(profile==='eastStop')return [.348,.607]
 if(profile==='eastArcade')return [.389,.617]
 if(profile==='eastSill')return [.036,.964]
}
// The original short-wall placeholder was only 7.2 m high along a 127 m
// side. Estimate the visible parapet from sam-14, never infer storeys.
export const marketTop=(span:number)=>span*.222

export function drawProfile(p:Pen,profile:string,w:number,h:number,detail:boolean,color:(k:string,d:number)=>number,
 num:(k:string,d:number)=>number,arr:(k:string)=>number[]|undefined,subface?:number,wood=false,ring?:Pair[]){
 const x=(fraction:number)=>w*(fraction-.5)
 const slab=(a:number,b:number,y:number,t:number,d:number,c:number,z=d/2)=>
   p.box(x((a+b)/2),y,z,w*(b-a),t,d,c)
 const line=(a:number,b:number,u:number,v:number,z:number,r:number,c:number)=>p.line([a,b,z],[u,v,z],r,c,8)
 function panel(points:Pair[],z:number,c:number){
  const s=new Shape()
  s.moveTo(...points[0])
  for(const point of points.slice(1))s.lineTo(...point)
  s.closePath()
  const geo=new ShapeGeometry(s)
  p.primitive(geo,0,0,z,1,1,1,c)
  geo.dispose()
 }
 if(profile==='tongyuan2022'){
  // 通源街 284 号 2022 年东南历史侧面, 207.5 s. The six visible
  // horizontal bands fit the existing upper face only. No inferred storey
  // count, present-day use, door position or measured building dimensions.
  const low=h*.392,top=h-.061,pitch=(top-low)/6,open=pitch*num('windowHeightRatio',.47)
  const wall=color('wall',0x585451)
  slab(.003,.997,(top+low)/2,top-low,.176,wall)
  for(let j=0;j<6;j++){
   const y=top-(j+.5)*pitch
   slab(.003,.997,y-.427*pitch,.044,.288,0x786e68)
   for(const [a,b] of [[.024,.09],[.112,.175],[.213,.296],[.313,.396],[.424,.486],[.533,.595],[.616,.693],[.728,.798],[.821,.882],[.905,.983]]){
    // Lower-right bands disappear into foliage in both source frames.
    if((j===5&&a>.523)||(j===4&&a>.798))continue
    slab(a,b,y,open,.074,0x292a29,.211)
    const count=Math.round(w*(b-a)/.934)
    for(let k=1;k<count;k++)p.box(x(a+(b-a)*k/count),y,.258,.063,open,.043,0xa29688)
    slab(a,b,y-open/2,.032,.087,0x9e968b,.228)
   }
  }
  return ['wall','windowHeightRatio']
 }
 if(profile==='eastSill'){
  // Only the upper bay behind the shelter is known. The yellow canopy
  // belongs to the stop, and is not a part of this facade.
  const trim=color('trim',0xbebcbb),brick=color('wall',0xa0786c)
  slab(0,1,h*.732,h*.434,.187,trim)
  for(const f of [.007,.887])slab(f,f+.106,h*.734,h*.432,.242,brick)
  slab(.157,.841,h*.757,h*.276,.228,0x465154)
  for(const u of [.157,.337,.498,.665,.841])p.box(x(u),h*.757,.262,.054,h*.291,.091,trim)
  slab(.145,.861,h*.781,.061,.344,trim)
  slab(.137,.867,h*.597,.116,.401,trim)
  slab(0,1,h*.533,.117,.263,trim)
  return ['wall','trim','eave']
 }
 if(profile==='zhuangfu'||profile==='eastStop'||profile==='eastArcade'){
  const store=profile==='zhuangfu',arcade=profile==='eastArcade'
  const trim=color('trim',0x8b8a85),stone=store?0xdbd1bd:0xcfc9bf
  const count=store?3:arcade?4:5,head=arcade?2.95:2.78
  slab(0,1,head/2,head,.172,0x45454a)
  for(let j=0;j<count;j++){
   const a=j/count,b=(j+1)/count
   slab(a+.007,b-.007,head*.509,head*.937,.038,j%2?0x52646a:0x57696b,.195)
   for(let k=1;k<3;k++){
    const px=x(a+k*(b-a)/3)
    p.box(px,head*.495,.239,.065,head*.961,.074,store?0x343c40:stone)
   }
   slab(a,b,.191,.294,.223,0x8d8680,.229)
   slab(a,b,head*.859,.079,.104,0x484548,.249)
   if(store){
    const drop=j===0?.182:j===1?.873:.594,shutter=color('doorColor',0xd2caca)
    slab(a,b,head-drop/2,drop,.13,shutter,.339)
    for(let dy=.06;dy<drop;dy+=.074)slab(a,b,head-dy,.016,.023,0x978c8a,.409)
    slab(a,b,head-drop,.046,.133,0x665958,.361)
   }else if(!arcade){
    slab(a,b,1.32,.051,.041,0xa12925,.303)
    slab(a,b,1.235,.022,.047,0xb9332b,.301)
   }
  }
  for(let j=0;j<=count;j++){
   const px=x(j/count)
   p.box(px,head/2,.197,arcade?.416:store?.302:.181,head,arcade?.74:.49,store?0xd8bfb3:stone)
   if(arcade)p.box(px,head-.221,.242,.526,.368,.792,trim)
  }
  if(store){
   slab(0,1,3.151,.876,.644,stone)
   slab(.008,.992,3.154,.704,.066,trim,.682)
   slab(.008,.992,2.712,.079,.795,0xe7d2bf)
   for(const f of [.028,.971])p.box(x(f),3.155,.733,.132,.839,.127,stone)
   return ['ground','eave','trim','doorColor']
  }
  if(arcade){
   slab(0,1,5.22,3.324,.28,color('wall',0x967f7d))
   slab(0,1,3.21,.795,.895,trim)
   slab(0,1,3.68,.142,.98,0x98938a)
   for(const u of [.159,.392,.615,.836]){
    const span=w*.143
    p.box(x(u),5.093,.293,span,1.832,.163,stone)
    p.box(x(u),5.093,.422,span-.233,1.603,.124,0x3e4a4c)
    for(let j=-2;j<=2;j++)p.box(x(u)+j*span/6,5.092,.513,.039,1.596,.056,0xb6ae9c)
    p.box(x(u),4.171,.324,span+.183,.165,.538,stone)
   }
   return ['ground','eave','wall','trim']
  }
  slab(0,1,3.144,.82,.608,trim)
  slab(0,1,2.801,.112,.981,0xc3bfb3)
  slab(.005,.995,2.869,.092,.159,0xb12725,.928)
  for(let j=0;j<12;j++)p.cyl(x((j+.5)/12),2.738,.762,.055,.055,.044,0xf4e7c9,10)
  return ['ground','eave','trim']
 }
 if(profile==='northCourt'||profile==='pondCourt'){
  const pond=profile==='pondCourt',brick=color('wall',0xcc8471),lime=0xe6d9c5,stone=0xb3a593
  slab(0,1,h*.5,h,.163,brick)
  slab(0,1,.509,1.009,.218,stone)
  slab(0,1,1.044,.093,.257,lime)
  if(!pond){
   for(let j=0;j<27;j++){
    const y=1.131+j*.216
    slab(0,1,y,.016,.019,0xe6b69a,.174)
    if(detail)for(let k=0;k<36;k++)p.box(x((k+.229+(j%2)*.5)/36),y+.106,.174,.016,.205,.027,0xc8805f)
   }
  }
  const axes=pond?[.129,.274,.498,.713,.882]:[.217,.499,.79]
  for(let j=0;j<num('bays',axes.length);j++){
   const f=axes[j],mid=Math.abs(f-.5)<.01,side=pond&&(j===0||j===4)
   if(mid||side){
    const half=mid?.101:.036,top=mid?4.651:3.071
    slab(f-half,f+half,top/2,top,.236,lime)
    slab(f-half+.009,f+half-.009,(top-.218)/2,top-.218,.297,0x42271f)
    if(mid){
     slab(f-half+.026,f+half-.026,(top-.371)/2,top-.371,.32,0x241b1a)
     for(const s of [-1,1]){
      p.box(x(f+s*(half-.013)),(top-.114)/2,.391,.187,top-.114,.365,0x86503e)
      if(!pond)for(let k=0;k<19;k++)p.box(x(f+s*(half+.01)),k*.23+.121,.234,.302,.168,.105,0xc48161,0,0,s*.474)
     }
     p.box(x(f),top+.081,.388,half*w*2+.58,.364,.841,0x714536)
     p.box(x(f),top+.315,.302,half*w*2+.677,.167,.913,lime)
     for(let k=0;k<3;k++)p.box(x(f),.064+k*.117,.646-.158*k,half*w*2+.12,.116,.276,stone)
    }
   }else{
    const t=pond?.988:1.48,b=pond?1.05:1.429
    p.box(x(f),2.72,.201,b,t,.165,lime)
    p.box(x(f),2.72,.307,b-.167,t-.19,.057,0x463730)
    for(let k=-2;k<=2;k++)p.box(x(f)+k*(b-.155)/6,2.72,.371,.069,t-.15,.073,stone)
   }
  }
  const border=pond?.242:.286
  for(const [a,b] of [[.002,border],[border,1-border],[1-border,.998]]){
   const main=a===border,run=main?4.527:2.989,rise=main?1.863:.98,n=Math.ceil((b-a)*w/.161)
   const tilt=Math.atan2(rise,run)
   for(let k=0;k<n;k++){
    const t=(k+.5)/n,px=x(a+t*(b-a)),dy=(main?.676:.394)*(2*t-1)**6,step=w*(b-a)/n
    const y=h+.197+(main?.451:0)+dy
    if(main)p.box(px,h+.269+dy/2,-.227,step+.009,.775+dy,.641,0x74463a)
    for(const s of [-1,1]){
     const z=.576-run+s*run/2,d=Math.hypot(run,rise)
     p.box(px,y+rise/2,z,step+.012,.166,d+.056,pond?0xaf7564:0xc48162,s*tilt)
     p.cyl(px,y+rise/2+.085,z,.043,.065,d+.124,pond?0xc88b75:0xd9946f,7,Math.PI/2+s*tilt)
    }
    p.box(px,y+rise+.114,.576-run,step+.023,.237,.298,lime)
    p.box(px,y-.112,.445,step+.011,.127,.346,lime)
    p.box(px,y-.224,.36,step+.01,.119,.313,0x663d30)
   }
  }
  // Only the pond-side court has the short raised left-hand bay and rail.
  if(pond){
   for(const [a,b] of [[.031,.372],[.627,.967]]){
    slab(a,b,.294,.569,.422,stone)
    slab(a,b,1.067,.156,.244,lime,.396)
    for(let k=0;k<=15;k++)p.box(x(a+(b-a)*k/15),.804,.372,.109,.586,.124,lime)
   }
   p.box(x(.141),h+1.208,-5.866,3.33,2.409,2.966,brick)
   p.box(x(.141),h+1.738,-4.35,.762,.944,.134,0x50372c)
   p.box(x(.141),h+2.496,-5.885,3.737,.203,3.437,lime)
  }
  return pond?['roofType','eave','wall','bays']:['material','wall','roofType','ground','eave']
 }
 if(profile==='southCourt'){
  // culture-140/143: the lane wall, not the lantern frame on its end.
  const brick=color('wall',0xb67250),tile=color('roof',0xd2a092),stone=0xd8c8b1
  const sill=.671,low=h-.219
  slab(.002,.998,low/2,low,.152,brick)
  slab(0,1,sill/2,sill,.267,stone)
  for(let j=0;j<25;j++){
   const y=sill+.078+j*.232
   slab(.006,.994,y,.018,.034,0xca9171,.159)
   if(detail)for(let i=0;i<25;i++)p.box(x((i+.223+(j%2)*.5)/25),y+.103,.157,.012,.209,.019,0xc68766)
  }
  slab(.393,.557,1.899,3.754,.203,stone)
  slab(.407,.543,1.866,3.702,.223,0x322522)
  for(const u of [.414,.537])p.box(x(u),1.842,.259,.104,3.637,.157,0x81533c)
  p.box(x(.475),3.94,.475,3.056,.154,1.662,0xb6b6b7,.172)
  for(let i=0;i<7;i++)p.box(x(.475)+(i-3)*.433,4.016,.474,.036,.051,1.673,0xe5ded9,.172)
  p.box(x(.805),2.384,.212,.854,1.132,.187,stone)
  p.box(x(.805),2.384,.311,.655,.91,.059,0x594238)
  for(const i of [-1,0,1])p.box(x(.805)+i*.159,2.384,.366,.057,.904,.078,stone)
  // Retain the existing mass. Only the observed tiles, lower returns and
  // raised crest sit above it. No invented courtyard depth or extra storeys.
  for(const [a,b] of [[.012,.191],[.192,.788],[.789,.985]]){
   const centre=a>.19&&b<.79,n=Math.ceil(w*(b-a)/.158),run=centre?3.71:2.824,high=centre?1.722:.906
   const pitch=Math.atan2(high,run)
   for(let j=0;j<n;j++){
    const t=(j+.5)/n,px=x(a+(b-a)*t),y=h+.246+(centre?.52:.304)*(2*t-1)**6
    const length=Math.hypot(run,high),d=.297-run/2,step=w*(b-a)/n
    for(const s of [-1,1]){
     const z=d+(s-1)*run/2
     p.box(px,y+high/2,z,step+.013,.106,length+.031,tile,s*pitch)
     p.cyl(px,y+high/2+.064,z,.049,.062,length+.091,0xbd7659,7,Math.PI/2+s*pitch)
    }
    p.box(px,y+high+.136,.297-run,step+.027,.21,.259,0xebe2d3)
    p.box(px,y-.038,.224,step+.008,.131,.25,0x864b41)
   }
  }
  return ['material','wall','roofType','roof','eave']
 }
 if(profile.endsWith('Pavilion')){
  const east=profile==='eastPavilion',roof=color('roof',0x8b8173),trim=color('trim',0x875557)
  // The western pavilion is obscured below its upper eave at 39 s.
  // Limit that reconstruction to the visible ridge, tiles and soffit.
  for(const level of east?[h*.634,h-.081]:[h-.081]){
   const upper=level>h*.8
   for(let j=0;j<47;j++){
    const t=(j+.5)/47,u=x(t),lift=(upper?.932:.514)*(t*2-1)**6
    const y=level+lift,pitch=upper?.417:.229
    p.box(u,y+.242,-1.334,w/47+.007,.141,3.382,roof,pitch)
    p.cyl(u,y+.339,-1.334,.041,.064,3.44,roof,8,Math.PI/2+pitch)
    p.box(u,y+.209-Math.sin(pitch)*1.677,.224,w/47+.017,.21,.363,0x692f2a)
    p.box(u,y+.291+Math.sin(pitch)*1.677,-2.886,w/47+.014,.167,.239,roof)
   }
  }
  if(!east)return ['roof','eave']
  const wall=color('wall',0xdbc9b9),y=h*.455
  slab(0,1,h*.31,h*.62,.085,wall)
  slab(.023,.977,h*.764,h*.273,.119,0x6f3429)
  slab(.092,.908,h*.761,h*.137,.151,0x223439)
  for(let j=0;j<17;j++){
   const u=.092+.048*j
   slab(u,u+.006,h*.761,h*.136,.171,0x8c9082)
   slab(u,u+.034,h*.792,.052,.171,0x8c9082)
   slab(u+.014,u+.047,h*.732,.052,.171,0x8c9082)
  }
  for(const [a,b] of [[.019,.199],[.309,.691],[.801,.981]]){
   slab(a,b,y,2.86,.127,trim)
   const n=b-a>.2?6:3
   for(let j=0;j<n;j++)for(let k=0;k<6;k++){
    const u=x(a+(b-a)*(j+.5)/n),v=y+(k-2.5)*.438
    p.box(u,v,.143,.264,.264,.048,wall,0,0,.7854)
    for(const d of [-1,1])p.box(u,v+d*.159,.149,.06,.069,.052,wall)
   }
  }
  p.box(0,y,.214,1.32,1.466,.119,roof)
  p.cyl(0,y,.307,.571,.571,.142,0x364039,32,Math.PI/2)
  for(let j=0;j<11;j++){
   const t=Math.PI*2*j/11
   p.box(.342*Math.cos(t),y+.342*Math.sin(t),.392,.292,.071,.069,roof,0,0,t+.65)
  }
  slab(0,1,h*.593,.363,.342,roof)
  return ['wall','trim','roof','material','eave']
 }
 if(profile.startsWith('school')){
  const wall=color('wall',0xdde0e9),trim=color('trim',0xcacdd4),roof=color('roof',0x515362)
  if(profile==='schoolGym'){
   slab(0,1,h/2,h,.133,wall)
   for(let j=1;j<9;j++)slab(j/9-.008,j/9+.008,h*.49,h*.944,.18,0x4a5362)
   slab(.018,.982,h+.323,.292,33,wall,-16.5)
   slab(.026,.974,h+.532,.177,12,roof,-16.2)
   for(let i=0;i<8;i++)p.box(x(.066+i*.123),h+.625,-16.2,.062,.028,12,0x82929a)
   return ['wall','roof','eave']
  }
  if(profile==='schoolBlue'){
   slab(0,1,h/2,h,.1,wall)
   slab(.131,.869,h*.425,h*.812,.143,0x3a424e)
   slab(.354,.646,h*.321,h*.638,.277,trim)
   for(const u of [.161,.663]){
    slab(u,u+.176,h*.257,h*.51,.209,0xd4d9e5)
    for(const f of [.025,.096])slab(u+f,u+f+.049,h*.249,h*.413,.256,0x414a5a)
   }
   slab(.112,.888,h-.129,.273,.474,wall)
   return ['wall','trim','ground','roofType']
  }
  if(profile==='schoolGrey'){
   slab(.004,.996,h*.819,h*.333,.111,wall)
   slab(.039,.961,h+.241,.166,12,0x515362,-6.02)
   for(const u of [.004,.959])slab(u,u+.037,h+.589,1.031,12.43,wall,-6.223)
   for(let j=0;j<23;j++)slab(.055+j*.039,.075+j*.039,h*.82,h*.175,.204,0x3b4350)
   return ['wall','roofType']
  }
  if(profile==='schoolRed'){
   slab(0,1,h/2,h,.144,trim)
   slab(.163,.837,h/2,h,.181,wall)
   for(let j=0;j<=4;j++)p.box(x(.163+.674*j/4),h/2,.219,.176,h,.134,trim)
   for(let j=0;j<5;j++)slab(.149,.851,h*(j+.933)/5,.119,.252,trim)
   return ['wall','trim','eave']
  }
  if(profile==='schoolOrange'){
   slab(0,1,h+.103,.422,.543,roof)
   slab(0,.174,h+.476,.36,8,0xa76653,-4)
   slab(.003,.997,h-.17,.233,.423,0xab6652)
   return ['roof','eave']
  }
  for(let j=0;j<3;j++){
   const y=h*(.424+j*.208)
   slab(.006,.994,y,h*.157,.175,0x4b5260)
   for(let i=1;i<41;i++)p.box(x(i/41),y,.196,.103,h*.152,.076,trim)
   slab(.006,.994,y-h*.09,.121,.221,trim)
  }
  for(const u of [.242,.72])slab(u-.037,u+.037,h*.654,h*.692,.491,trim)
  return ['trim','eave']
 }
 if(profile==='fuHouse'){
  const trim=color('trim',0xe7eaf1),brick=color('wall',0xb77e6f),level=h/num('floors',2)
  slab(.002,.998,h/2,h,.077,brick)
  for(let y=.18;y<h;y+=.145)slab(.009,.991,y,.012,.023,0xbe9283,.088)
  for(const u of [.075,.34,.66,.925])for(const y of [level*.52,level*1.514]){
   p.box(x(u),y,.129,w*.086,2.24,.121,trim)
   p.box(x(u),y,.207,w*.074,2.041,.094,0x264942)
   p.box(x(u),y,.281,.042,2.037,.052,0x618583)
   for(let j=-11;j<=11;j++)p.box(x(u),y+j*.085,.268,w*.073,.021,.026,0x426866)
   p.box(x(u),y-1.136,.196,w*.101,.089,.326,trim)
  }
  for(const y of [level*.451,level*1.451]){
   p.box(0,y,.15,2.36,level*.846,.191,trim)
   p.box(0,y,.269,2.068,level*.751,.076,0x392621)
   p.box(0,y,.329,1.77,level*.709,.076,0x19191b)
  }
  const radius=w*.229,projection=2.134
  for(const s of [-1,1]){
   const u=s*radius*.833,depth=projection*Math.sqrt(1-.833**2)
   p.box(u,h/2,.148,.407,h,.336,trim)
   for(const bottom of [0,level]){
    p.cyl(u,bottom+level/2,depth,.185,.217,level,trim,20)
    p.box(u,bottom+.327,depth,.576,.654,.576,trim)
    p.box(u,bottom+.325,depth+.301,.392,.417,.029,0xb4b6b2)
    for(const [y,r] of [[.092,.365],[.672,.313],[level-.335,.254],[level-.225,.344]])p.cyl(u,bottom+y,depth,r,r*.9,.119,trim,20)
   }
  }
  // Curved upper balcony and soffit, above pedestrian headroom. The course
  // around the edge uses the actual ellipse tangent, not a flat sheet.
  for(const y of [level,h]){
   slab(0,1,y-.121,.192,.364,trim)
   const r=radius+(y<h?0:.095),run=projection+(y<h?0:.14)
   for(let i=0;i<64;i++){
    const t=(i+.5)/64*Math.PI,dx=r*Math.cos(t),z=.077+run*Math.sin(t)
    const width=r*Math.sin(t)*Math.PI/64+.003,turn=Math.atan2(run*Math.cos(t),r*Math.sin(t))
    const arc=Math.hypot(run*Math.cos(t),r*Math.sin(t))*Math.PI/64+.011
    p.box(dx,y-.092,z*.5,width,.238,z,0xe1e2db)
    const belt=(dy:number,height:number,thick:number,c:number)=>
     p.box(dx,y+dy,z,arc,height,thick,c,0,turn)
    belt(-.203,.114,.23,trim)
    belt(-.102,.065,.174,0x918b82)
    belt(.008,.158,.193,trim)
    if(y<h){
     belt(.378,.641,.135,0xd3d3cc)
     belt(.672,.061,.164,0xa19b8d)
     belt(.766,.127,.233,trim)
    }else{
     belt(.184,.292,.15,0xdbdbd0)
     belt(.361,.134,.274,trim)
    }
   }
   p.cyl(0,y-.218,1.091,.336,.336,.032,0x645e59,26)
   p.cyl(0,y-.237,1.091,.262,.262,.021,0x332e2a,26)
  }
  for(let j=0;j<3;j++)for(let i=0;i<32;i++){
   const f=(i+.5)/32,u=(3.86-.203*j)*(f-.5),run=.971-j*.193-.336*(2*f-1)**2
   p.box(u,.059+j*.097,run/2,(3.86-.203*j)/32+.002,.125,run,0xb5aca5)
  }
  return ['floors','material','wall','trim','ground','eave']
 }
 if(profile==='prayer'){
  const stone=color('wall',0x7f8082),trim=color('trim',0x586162),count=num('bays',5)
  const col=0xbcb7b0,step=w*.886/count
  slab(0,1,h/2,h,.15,stone)
  for(let y=.28;y<h;y+=.517)slab(0,1,y,.019,.036,trim,.164)
  for(let i=0;i<count;i++){
   const u=(i-(count-1)/2)*step,r=step*.496,base=h*.526
   const arch:Pair[]=[[u-r,.12],[u+r,.12]]
   for(let k=0;k<=36;k++){
    const a=k/18-1
    arch.push([u-r*a,base+1.77*(1-Math.pow(Math.abs(a),.62))**.55])
   }
   panel(arch,.219,0x302e30)
   for(let k=2;k<arch.length-1;k++)line(...arch[k],...arch[k+1],.257,.071,col)
   p.box(u,.784,.243,step-.242,1.294,.048,0x454045)
  }
  for(let j=0;j<=count;j++){
   const u=(j-count/2)*step
   p.cyl(u,h*.259,.382,.197,.241,h*.522,col,16)
   for(let k=0;k<3;k++)p.cyl(u,h*.493+k*.097,.382,.281+k*.042,.267+k*.042,.099,col,16)
   p.cyl(u,.224,.382,.342,.391,.419,col,12)
  }
  for(const s of [-1,1]){
   const u=s*(w*.5-1.187)
   p.cyl(u,h+.718,-1.44,.67,.734,1.81,stone,8)
   p.cyl(u,h+.349,-1.44,.813,.89,.192,col,8)
   p.cyl(u,h+1.915,-1.44,.076,.712,.895,trim,8)
   p.cyl(u,h+2.526,-1.44,.028,.046,.476,trim,8)
  }
  slab(0,1,h-.776,.52,.341,trim)
  slab(0,1,h-.423,.098,.466,col)
  slab(.014,.986,.087,.162,.727,col)
  return ['bays','ground','material','wall','trim','eave']
 }
 if(profile==='mingshan'){
  const roof=color('roof',0x674741),door=color('doorColor',0x3a2626)
  const ratios=arr('bayWidths')??[.28,.44,.28],cornice=h*.711/num('floors',1)
  let l=0
  for(let i=0;i<num('bays',3);i++){
   const r=l+ratios[i]
   slab(l,r,cornice/2,cornice,.128,door)
   if(i===1){
    slab(l+.077,r-.077,cornice*.452,cornice*.81,.164,0x221c1f)
    for(let j=0;j<3;j++)p.box(0,.061+j*.117,.687-j*.181,3.773-j*.21,.137,.298,0xa59283)
   }else for(let j=0;j<4;j++){
    const a=l+j*(r-l)/4,b=a+(r-l)/4
    slab(a+.005,b-.005,cornice*.365,cornice*.592,.087,0x713e34,.177)
    slab(a+.011,b-.011,cornice*.522,cornice*.211,.06,0x968d7e,.231)
    for(let k=1;k<5;k++)p.box(x(a+(b-a)*k/5),cornice*.522,.272,.024,cornice*.224,.044,door)
    slab(a+.012,b-.012,cornice*.224,cornice*.204,.042,0x493733,.227)
   }
   p.box(x(r),cornice/2,.279,.225,cornice,.257,0xbcaca0)
   l=r
  }
  for(let j=0;j<64;j++){
   const t=(j+.5)/64,u=x(t),lift=.751*(2*t-1)**6
   for(const s of [-1,1]){
    const z=-3.33+s*1.944,pitch=s*.358
    p.box(u,cornice+.721+lift,z,w/64+.01,.193,4.156,roof,pitch)
    p.cyl(u,cornice+.839+lift,z,.052,.076,4.183,0xad6045,8,Math.PI/2+pitch)
   }
   p.box(u,cornice+1.574+lift,-3.331,w/64+.021,.244,.297,door)
   p.box(u,cornice-.124+lift,.331,w/64+.019,.237,.496,door)
  }
  return ['floors','bays','bayWidths','ground','roofType','eave','roof','doorColor']
 }
 if(profile==='quanxin'){
  // At 348.875 s only the chamfer is unobstructed. Keep the shop level,
  // adjacent returns and roof unaltered. No inferred floor count.
  const wall=color('wall',0xa0a0a4),glass=color('glass',0x507a7f),trim=color('trim',0x4c5354)
  const low=h*.411,high=h-.06,mid=(low+high)/2,dy=high-low
  slab(0,1,mid,dy,.128,wall)
  slab(.029,.846,mid,dy,.17,glass)
  for(const [a,b] of [[.036,.084],[.339,.403],[.493,.56],[.813,.864]]){
   slab(a,b,mid,dy,.219,trim)
   for(const f of [a,b])p.box(x(f),mid,.24,.067,dy,.066,0xbbc3bf)
   for(let y=high-.374;y>low;y-=.721)slab(a,b,y,.069,.119,0x929d9c,.211)
  }
  for(const f of [.177,.653,.749])p.box(x(f),mid,.174,.021,dy,.048,0x567478)
  return ['glass','wall','trim','material']
 }
 if(profile==='taihe'){
  const frame=color('wall',0xd3d1be),glass=color('glass',0x474a4a)
  slab(.003,.997,1.927,3.813,.156,frame)
  for(let j=0;j<8;j++){
   const l=(j+.058)/8,r=(j+.942)/8
   slab(l,r,1.64,3.218,.106,glass,.212)
   slab(l,r,2.872,.546,.055,0x616362,.261)
   slab(l,r,2.55,.103,.13,frame,.274)
   for(let k=1;k<4;k++)p.box(x(l+(r-l)*k/4),1.65,.299,.064,3.221,.077,frame)
   p.box(x((l+r)/2),.872,.338,.032,.636,.086,0xbdbdb3)
  }
  slab(.003,.997,3.69,.343,.647,frame)
  return ['wall','glass','ground']
 }
 if(profile==='bank'){
  const head=Math.min(h*.491,3.513),trim=color('trim',0xcecec3)
  slab(.02,.98,head,.37,.637,trim)
  slab(.02,.98,head-.205,.118,.807,0x823a36)
  slab(.026,.974,head-.337,.14,.672,0x4c4643)
  const bay=Math.min(6.27,w*.12),sill=head-.464
  p.box(0,sill/2,.162,bay*2,sill,.16,0x29363c)
  for(let i=-4;i<4;i++){
   const u=(i+.5)*bay/4,door=i===-1||i===0
   p.box(u,sill*.398,door?.249:.344,bay/4-.05,sill*.777,.054,door?0x425357:i%2?0x597173:0x4e6267)
   p.box(u,sill*.888,.347,bay/4-.047,sill*.168,.047,0x718388)
   p.box(u-bay/8,sill/2,.41,.059,sill,.078,trim)
   if(door)p.box(Math.sign(u)*.145,1.018,.365,.042,.66,.075,trim)
  }
  for(const side of [-1,1]){
   p.box(side*(bay-.229),sill/2,.336,.479,sill,.696,trim)
   p.box(side*(bay/4+.119),sill/2,.288,.248,sill,.568,trim)
   p.box(side*(bay*.618),.22,.206,bay*.698,.349,.491,trim)
  }
  p.box(0,sill*.798,.334,bay*2,.081,.245,trim)
  p.box(0,sill-.017,.398,bay*2+.279,.171,.755,trim)
  p.box(0,.077,.298,bay*.493,.108,.546,0x9d9e95)
  return ['trim','ground','eave']
 }
 if(profile==='railway'){
  // Jinjiang's three overlapping pitches and the shallow green-blue
  // lunettes are mounted on the existing js station body, facing local +Z.
  const roof=color('roof',0xc85842),trim=color('trim',0xd7dadd),glass=color('glass',0x54747b),wall=color('wall',0xa39e96)
  const centers=arr('windowCenters')??[.154,.5,.846]
  const n=num('windowColumns',3)
  const boundaries=[0,2*centers[0],2*centers[n-1]-1,1]
  slab(.003,.997,5.61,8.97,.14,wall,.551)
  for(let i=0;i<n;i++){
   const a=boundaries[i],b=boundaries[i+1],width=(b-a)*w
   const rise=i===1?6.1:4.32,depth=7.45,pitch=Math.atan2(rise,depth),at=x(centers[i])
   const low=9.63,high=low+rise
   p.box(at,low+rise/2,.374,width+.086,.241,Math.hypot(depth,rise),roof,pitch)
   p.box(at,high,-3.37,width+.057,.41,.526,trim)
   for(let j=0;j<32;j++){
    const t=(j+.5)/32,u=at+width*(t-.5),height=.51+(i===1?1.79:1.18)*Math.sin(t*Math.PI)
    p.box(u,7.542+height/2,4.311,width/32+.009,height,.107,glass)
    p.box(u,7.542+height,4.352,width/32+.038,.145,.149,trim)
    if(j%4===0)p.box(u,7.542+height/2,4.384,.042,height,.072,trim)
   }
   p.box(at,8.55,4.145,width,2.1,.126,wall)
   p.box(at,7.457,2.202,width,.177,4.643,trim)
   for(const s of i===1?[-1,1]:i? [1]:[-1]){
    const u=at+s*(width/2-.147)
    for(const k of [-1,1])p.box(u+k*.251,low+rise/2,.375,.12,.205,Math.hypot(depth,rise)+.254,trim,pitch)
    for(let j=0;j<=12;j++)p.box(u,high-j*rise/12+.105,-3.35+j*depth/12,.568,.137,.186,trim,pitch)
   }
   slab(a+.012,b-.012,3.631,5.53,.133,glass,.784)
   for(let j=0;j<7;j++)p.box(at+width*(j-3)/7,3.558,.909,.075,5.406,.11,trim)
  }
  slab(.006,.994,6.66,.218,3.81,glass,2.159)
  slab(.008,.992,6.562,.141,.233,trim,4.092)
  for(const u of boundaries)p.box(x(u),3.953,1.014,.489,6.382,.469,trim)
  return ['wall','glass','roof','trim','windowCenters','windowColumns','ground','roofType','eave']
 }
 if(profile==='office'||profile==='officeEnd'){
  const office=profile==='office',glass=color('glass',0x45515b),trim=color('trim',0xdddcd6)
  slab(0,1,h/2,h,.13,0xc6c4bf)
  const start=office?.146:.062,end=1-start
  slab(start,end,h*.535,h*.728,.15,glass)
  for(let y=1.51;y<h-.35;y+=office?1.64:.977)slab(start,end,y,.118,.265,trim)
  const count=Math.floor(w/2.13)
  for(let j=1;j<count;j++){
   const u=j/count
   if(u<start||u>end)continue
   p.box(x(u),h*.54,.183,.118,h*.73,.114,0xcbd1d7)
  }
  slab(start-.025,end+.025,h-.134,.324,.637,trim)
  slab(start-.017,end+.017,h-.369,.115,.49,0x777c7d)
  if(!office){
   for(let i=0;i<20;i++)p.box(x((i+.5)/20),h+.623,-.13,.253,1.293,.624,trim)
   slab(0,1,h+1.263,.188,1.496,color('roof',0x848381),-.383)
  }
  return ['glass','eave','trim','roof']
 }
 if(profile==='academy'||profile==='opera'){
  const theatre=profile==='opera',roof=color('roof',0xb8715e),wall=color('wall',0x985e52),trim=color('trim',0x81776b)
  const cornice=theatre?h*.733:h*.665
  if(theatre&&wood){
   slab(.024,.976,cornice-.681,1.312,.165,trim)
   for(let j=0;j<44;j++)p.box(x(.024+.952*(j+.5)/44),cornice-.671,.181,.024,1.296,.055,0x6c3726)
   for(const u of [.03,.261,.5,.739,.97])p.box(x(u),cornice-.659,.159,.134,1.339,.208,0x793820)
   for(let j=0;j<27;j++)p.box(x((j+.5)/27),cornice-.16,.149,.126,.162,.603,trim,.137)
   slab(.018,.982,cornice-1.305,.118,.308,0xa45d39)
  }
  if(!theatre){
   slab(0,1,cornice*.5,cornice,.162,wall)
   slab(.194,.806,cornice*.51,cornice*.841,.187,0x35251e)
   const bays=num('bays',3)
   for(let i=0;i<=bays;i++)p.box(x(.192+.616*i/bays),cornice/2,.233,.205,cornice,.287,0x714636)
   for(const u of [.097,.903]){
    p.cyl(x(u),cornice*.54,.192,.854,.854,.168,0xb7917a,8,Math.PI/2)
    p.cyl(x(u),cornice*.54,.283,.716,.716,.069,0x47302a,8,Math.PI/2)
    for(let j=-2;j<=2;j++)p.box(x(u)+j*.228,cornice*.54,.349,.049,1.019,.069,wall)
   }
  }
  for(const [a,b] of theatre?[[0,1]]:[[0,.191],[.192,.808],[.809,1]]){
   const count=Math.ceil(w*(b-a)/.168),rise=theatre?1.334:b-a>.5?1.646:1.217
   const run=theatre?3.54:2.213,pitch=Math.atan2(rise,run)
   for(let i=0;i<count;i++){
    const f=(i+.5)/count,u=x(a+(b-a)*f),step=w*(b-a)/count
    const lift=(theatre?.447:.236)*Math.pow(2*f-1,6),y=cornice+lift
    for(const s of [-1,1]){
     const d=.347-run+s*run/2
     p.box(u,y+rise/2,d,step+.006,.148,Math.hypot(run,rise)+.067,roof,pitch*s)
     p.cyl(u,y+rise/2+.086,d,.043,.055,Math.hypot(run,rise)+.094,0xd59474,7,Math.PI/2+pitch*s)
    }
    p.box(u,y+rise,.347-run,step+.017,.189,.287,trim)
    p.box(u,y-.045,.33,step+.012,.112,.233,trim)
   }
  }
  return theatre?['material','trim','roof','roofType','eave']:['wall','trim','roof','bays','ground','roofType','eave']
 }
 if(profile==='mosque'){
  // Mosque gate, 00:04. Nested pointed arches in the street-facing stone
  // wall. The shaded recess is closed at the existing obstruction.
  const stone=color('wall',0x71706a),trim=color('trim',0xae9e95),joint=0x464946
  slab(0,1,h/2,h,.106,stone)
  for(let j=0;j<32;j++){
   const t=h/32,y=(j+.5)*t
   slab(0,1,t*j,.014,.047,joint,.11)
   for(let u=(j%2?.041:.126);u<1;u+=.172)p.box(x(u),y,.114,.014,t,.043,joint)
  }
  function portal(r:number,high:number,z:number,tone:number,lip:number){
   const side=(i:number,sign:number):Pair=>{
    const t=i/18
    return [sign*r*(1-t*t),high*(.79+.21*t+.039*Math.sin(t*Math.PI*1.5)*(1-t))]
   }
   const chain:Pair[]=[[-r,.027]]
   for(let j=0;j<19;j++)chain.push(side(j,-1))
   for(let j=17;j>=0;j--)chain.push(side(j,1))
   chain.push([r,.027])
   panel(chain,z,tone)
   for(let j=1;j<chain.length;j++)line(...chain[j-1],...chain[j],z+.033,.057,lip)
  }
  portal(w*.285,h*.841,.159,0x211e1d,0x908c80)
  portal(w*.251,h*.784,.183,0x352f2e,0x4f4945)
  portal(w*.182,h*.533,.204,0x1b1a19,0x706154)
  for(const s of [-1,1]){
   p.box(s*w*.192,h*.159,.277,w*.123,h*.318,.068,0x432e25)
   for(let j=0;j<5;j++)p.box(s*w*(.14+j*.026),h*.159,.331,.039,h*.316,.059,0x8d5742)
   line(s*w*.138,h*.243,0,h*.307,.322,.048,0x885339)
  }
  slab(.242,.758,h*.317,.093,.103,0x955942,.293)
  slab(.07,.93,h*.875,.209,.141,trim,.146)
  slab(0,1,h*.918,.159,.47,joint)
  slab(0,1,h*.936,.142,.332,0x716c64)
  for(let i=0;i<10;i++)p.box(x((i+.5)/10),h*.969,.116,w*.062,h*.058,.235,0x4f4c48)
  return ['wall','trim','ground','material','bays','roofType','eave']
 }
 if(profile.startsWith('hall')){
  // Four different skins measured relative to the visible face. Gold
  // sheets are relief, with their return and crown inside the existing lot.
  const theatre=profile==='hallTheatre',science=profile==='hallScience'
  const library=profile==='hallLibrary',workers=profile==='hallWorkers'
  const bronze=color('wall',0xd0af93),blue=color('glass',0x344963),dark=0x243244
  const top=hallHeight(profile,h)
  const inset=library||workers?.166:0,mirror=workers?1:-1
  const start=library?inset:0,end=workers?1-inset:1
  const bottom=(u:number)=>theatre?.62+Math.max(0,Math.min(1,(u-.221)*15,(.884-u)*10))*6.34:
   science?1.12+5.22*Math.exp(-Math.pow((u-.6)/.148,4)):
   library?1.41+1.44*Math.sin((u-.13)*Math.PI*1.24)**2:1.09+1.62*Math.exp(-Math.pow((u-.514)/.172,2))
  slab(0,1,h/2,h,.084,dark,.241)
  for(let i=1;i<Math.ceil(w/1.6);i++)p.box(x(i/Math.ceil(w/1.6)),h*.5,.309,.067,h,.069,0x526776)
  for(let j=1;j<=3;j++)slab(0,1,h*j/4,.064,.057,0x657187,.311)
  if(theatre||science){
   const red=science?color('doorColor',0xf82c2a):color('trim',0xff6f43)
   if(science){
    // A rounded red reveal beneath the perforated veil. No walkable opening.
    for(let k=0;k<51;k++){
     const a=k/51,t=6.24*Math.sqrt(1-a*a)
     slab(.467+.22*a,.467+.22*(k+1)/51,t/2,t,.104,red,.372)
    }
    slab(.477,.609,.64,1.229,.084,0x841b17,.445)
   }else{
    slab(.021,.246,1.037,1.948,.121,0xa91c12,.377)
    slab(.193,.268,3.454,6.909,.156,red,.698)
    slab(.217,.252,3.456,6.914,.188,0xff4d26,.822)
   }
  }
  const steps=Math.ceil(w*.932)
  for(let i=0;i<steps;i++){
   const a=start+(end-start)*i/steps,b=start+(end-start)*(i+1)/steps,u=(a+b)/2
   const low=bottom(u),wave=Math.sin(u*4.571),z=.485+.091*wave
   slab(a,b,(low+top)/2,top-low,.126,theatre?0x695a54:bronze,z)
   if(theatre){
    for(let j=0;j<19;j++){
     const y=top-.294-j*.774-(1+Math.sin(u*3.98-1))*j*.083
     const lower=Math.max(low,y-.356),upper=Math.min(top,y+.312)
     if(upper>lower)slab(a,b,(lower+upper)/2,upper-lower,.168,j%3?bronze:0xdab7a0,z+.114)
    }
   }else{
    const n=workers?12:15
    for(let j=0;j<n;j++){
     const y=top-.479-j*(top-1.03)/n
     if(y<low+.206)continue
     const seed=Math.abs(Math.sin((i*147+j*7.3+8.42)*4.525))
     const col=i+(j%2)*.46,place=x(start+(end-start)*(col+.29)/steps)
     if(workers){
      if((i+Math.floor(j/2))%4===1)continue
      p.box(place,y,z+.082,.212,.47,.028,dark,0,0,-.61)
     }else{
      const density=library?.73+.167*Math.sin(22*u-j*.594):.351+.202*Math.cos(u*12+j*.235)
      if(seed>density)continue
      const sz=(library?.324:.19)*(.427+seed)
      p.box(place,y,z+.078,sz,sz*.96,.029,library?0x594740:0x795445,0,0,library?.214:0)
     }
    }
   }
  }
  if(workers){
   for(let i=0;i<32;i++){
    const u=i/32,t=1.07*Math.sqrt(1-(u*2-1)**2)
    if(t>.02)slab(.024+.237*u,.024+.237*(u+1/32),3.213+.23*u,t,.094,blue,.717)
   }
  }
  // Cylindrical corner reveal. The body stays flat at pavement level.
  if(inset){
   const radius=w*inset/2-.076,c=mirror*(w/2-radius-.055)
   p.box(c,top*.5,.352,radius*2,top,.112,blue)
   for(let j=0;j<26;j++){
    const theta=(j+.5)*Math.PI/26-Math.PI/2,dx=radius*Math.sin(theta)
    const px=c+dx,dz=.401+.284*Math.cos(theta)
    p.box(px,top*.5,dz,Math.max(.056,radius*.122*Math.cos(theta)),top,.041,j%3===0?0x475d7c:blue)
    p.box(px,top*.5,dz+.041,.029,top,.054,0x8291a6)
   }
   for(let j=1;j<12;j++)p.box(c,top*j/12,.741,radius*2,.034,.047,0x24344b)
   p.cyl(c,top+.627,-radius,radius,radius,1.278,blue,48)
   p.cyl(c,top+1.317,-radius,radius,radius,.184,0xadbaca,48)
  }
  slab(start,end,top-.051,.121,.437,0xe1c5ac,.563)
  slab(start,end,h+(top-h)/2,top-h,.316,bronze,-.077)
  // Each hall has a separate upper drum. Only the two inner returns are
  // exposed from the surveyed short sides. No decorative structure on roads.
  if(science||theatre){
   const c=theatre?-w*.333:w*.332
   const height=top-h+2.317
   p.cyl(c,h+height/2,-w*.284,7.65,7.65,height,blue,48)
   for(let j=0;j<=12;j++)p.cyl(c,h+height*j/12,-w*.284,7.704,7.704,.063,0x7b8ba3,48)
   p.cyl(c,h+height,-w*.284,7.71,7.71,.131,0xbfcad3,48)
  }
  return ['wall','doorColor','trim','eave','glass','roofType']
 }
 if(profile==='station'){
  // Only the upper ribbon and five framed mounts are in the 2020 shot.
  slab(0,1,h-2.1,1.02,.172,0x384044)
  for(let j=0;j<=24;j++)p.box(x(j/24),h-2.11,.181,.055,1.09,.059,0xaea899)
  const rows=num('windowRows',2)
  for(let i=1;i<rows;i++)slab(0,1,h-2.61+1.02*i/rows,.051,.056,0xb8b2a4,.184)
  slab(0,1,h-1.426,.282,.333,0xe4dccb)
  slab(0,1,h-2.767,.278,.218,0xd9d4c6)
  const span=Math.min(w*.69,14)
  for(let i=0;i<=5;i++){
   const u=span*(i/5-.5)
   p.box(u,h-.715,.069,.043,1.38,.09,0x302d29)
   line(u,h-.13,u+.205,h-1.292,.11,.029,0x423c36)
   if(i<5)p.box(u+span/10,h-.548,.117,span*.132,.502,.075,0x822d2a)
  }
  for(const y of [h-.112,h-.837])p.box(0,y,.117,span,.05,.063,0x403634)
  return ['eave','windowRows']
 }
 if(profile==='trade'||profile==='yun'){
  const trade=profile==='trade',wall=color('wall',0x919297)
  slab(0,1,h/2,h,.047,wall)
  const n=Math.max(1,Math.round(h/3.16)),fh=h/n
  if(trade){
   slab(.635,.767,h*.536,h*.921,.111,color('glass',0x5d6e7c))
   for(let j=1;j<n;j++)slab(.635,.767,j*fh,.095,.163,0x757f83)
   for(let i=0;i<4;i++)p.box(x(.641+.04*i),h*.536,.12,.043,h*.921,.051,0xa4aaaf)
   return ['wall','glass']
  }
  for(const [a,b] of [[.045,.194],[.38,.525]])slab(a,b,h*.542,h*.916,.101,color('trim',0x542f36))
  for(let j=1;j<n;j++){
   for(const [a,b] of [[.012,.225],[.338,.558],[.663,.893]]){
    const y=fh*(j+.45)
    slab(a+.033,b-.036,y,fh*.543,.137,0x35424b)
    for(const f of [a+.032,(a+b)/2,b-.036])p.box(x(f),y,.151,.087,fh*.557,.066,0xd2c9bc)
    slab(a,b,y-fh*.283,.135,.249,0xd8d3c8)
   }
   slab(.854,.992,j*fh,.243,.411,0xebe4db)
  }
  for(const u of [.018,.201,.358,.541,.865,.987])p.box(x(u),h*.533,.153,.411,h*.925,.235,0xd7d3cb)
  for(let j=0;j<10;j++){
   slab(j/10+.006,(j+1)/10-.006,fh*.405,fh*.764,.134,0x425052)
   slab(j/10+.005,(j+1)/10-.005,fh*.874,fh*.142,.18,j%2?0x6d4240:0x8c765e)
  }
  return ['wall','ground','trim']
 }
 if(profile==='church'){
  // The steeple is a roof ornament. Its game scale is estimated, not a
  // measurement. All components are inside the existing quadrilateral.
  const red=color('roof',0x72524a),white=color('trim',0xc6c5c5)
  const depth=24,rise=3.1,centre=-13.4
  for(const side of [-1,1]){
   const z=centre+side*depth/4,pitch=side*Math.atan2(rise,depth/2)
   p.box(0,h+.22+rise/2,z,w-.99,.193,Math.hypot(depth/2,rise),red,pitch)
   for(let j=0;j<75;j++)p.box((w-1.09)*((j+.5)/75-.5),h+.325+rise/2,z,.039,.065,Math.hypot(depth/2,rise),0x956356,pitch)
  }
  for(const side of [-1,1])for(let j=0;j<48;j++){
   const t=rise*(1-Math.abs((j+.5)/24-1))
   p.box(side*(w/2-.69),h+.195+t/2,centre+(j-23.5)*.5,.223,t,.504,red)
  }
  p.box(0,h+rise+.288,centre,w-.956,.212,.261,red)
  const u=x(.715),v=-6.064
  p.box(u,h+2.725,v,4.067,5.19,4.067,0xebe9e2)
  for(const s of [-1,1])for(const t of [-1,1]){
   p.box(u+1.954*s,h+2.741,v+1.954*t,.264,5.268,.264,red)
   p.cyl(u+1.994*s,h+5.861,v+1.994*t,.02,.179,.689,white,8)
  }
  for(const s of [-1,1]){
   p.box(u,h+3.725,v+s*2.045,1.792,1.434,.081,0x424247)
   p.box(u+s*2.045,h+3.725,v,.081,1.434,1.792,0x424247)
   for(const j of [-1,0,1]){
    p.box(u+j*.447,h+3.729,v+s*2.091,.062,1.466,.095,white)
    p.box(u+s*2.091,h+3.729,v+j*.447,.095,1.466,.062,white)
   }
  }
  p.box(u,h+5.216,v,4.618,.177,4.618,red)
  p.box(u,h+5.387,v,4.715,.165,4.715,0xe9e8e2)
  p.cyl(u,h+6.999,v,.048,2.087,3.114,0xf4f3f2,4,0,Math.PI/4)
  p.box(u,h+8.854,v,.124,1.22,.124,0x9f3a25)
  p.box(u,h+9.094,v,.758,.114,.117,0x9f3a25)
  return ['roof','trim','roofType']
 }
 if(profile==='textile'){
  // West elevation from area-28. A screen above the perimeter parapet
  // conveys the projected proportions, without filling the road or the lot.
  h+=5.6
  const frame=color('wall',0xefc094),glass=color('glass',0x747f89),red=color('trim',0xab574b)
  const band=h*.633
  slab(0,1,h/2,h,.061,glass,.207)
  for(let j=0;j<=240;j++)p.box(x(j/240),h/2,.254,.095,h,.043,0x485463)
  for(let y=.17;y<h;y+=.627)slab(0,1,y,.048,.051,0x536071,.266)
  const left=subface===0,right=subface===1
  for(const [a,b] of left?[[0,.965]]:right?[[.035,1]]:[[0,.482],[.518,1]]){
   const parts=subface===undefined?27:18
   for(let j=0;j<parts;j++){
    const u=a+(b-a)*j/parts,v=a+(b-a)*(j+1)/parts
    slab(u+.002,v-.002,(h+band)/2,h-band,.129,frame,.317)
    if(j%4!==1)slab(u+.001,v-.001,band/2,band-.221,.139,j%3===0?0xc76c4b:red,.316)
   }
  }
  const la=left?.962:right?.003:.481,lb=left?.997:right?.038:.519
  for(const u of [la+.004,lb-.004])slab(u-.004,u+.004,h/2,h,.135,frame,.355)
  slab(la+.004,lb-.004,h*.184,h*.36,.039,0x3c4550,.338)
  for(let j=1;j<4;j++)p.box(x(la+j*(lb-la)/4),h*.185,.389,.214,h*.371,.153,0x9b9793)
  slab(la,lb,h-.246,.366,.353,0xd5cdc0,.418)
  for(const u of left?[.089]:right?[.91]:[.049,.951]){
   p.box(x(u),h+7.4,-9.8,w*.121,14.82,13,frame)
   for(let i=-3;i<=3;i++)p.box(x(u+i*.015),h+7.4,-3.26,w*.007,14.84,.251,glass)
  }
  slab(0,1,h-.047,.093,.148,color('roof',0x96a1b8),.367)
  if(left){
   // The open road through lot 262 remains clear. Only an upper lintel
   // connects the two sections of the facade visible in the west view.
   p.at(3748.45,7834.073,Math.PI/2)
   p.box(0,9.237,0,23.8,6.434,7.5,glass)
   p.box(0,12.536,0,24.2,.316,8.1,0xd5cdc0)
   p.box(0,6.032,0,24.03,.215,7.96,0x727882)
   for(let k=-12;k<=12;k++)p.box(k*.917,9.251,3.819,.131,6.42,.181,0x465369)
   for(const y of [7.62,9.38,11.141])p.box(0,y,3.824,23.625,.067,.121,0x475668)
  }
  return ['wall','trim','glass','roofType','roof','eave']
 }
 if(profile==='curtain'||profile==='grey'){
  const curtain=profile==='curtain',tone=color(curtain?'glass':'wall',0xb4b5bb)
  const top=h-.112,low=curtain?.25:h*.35
  slab(0,1,(top+low)/2,top-low,.099,tone,.223)
  const n=Math.ceil(w/(curtain?1.421:1.947))
  for(let j=1;j<n;j++){
   const t=j/n
   if(curtain&&j%4===0)p.box(x(t),h*.5,.287,w/n*.857,h-.521,.03,0x536878)
   p.box(x(t),(top+low)/2,.326,.057,top-low,.083,curtain?0x849299:0x858c93)
  }
  for(let y=low+.86;y<top;y+=curtain?1.88:.87)slab(0,1,y,.032,.08,curtain?0x263e51:0x848b93,.31)
  if(!curtain)slab(.02,.953,h*.625,h*.141,.079,0x484a52,.38)
  return curtain?['glass','material']:['wall','material']
 }
 if(profile==='temple'){
  // Sanli, 00:38 and 00:41. The arcade-facing lip, not the tower or a
  // conjectured full temple, is the identifiable element. Dimensions of
  // the shallow tiled slope and coloured relief are display estimates.
  const red=color('roof',0xb65f42),wall=color('wall',0x9d5744)
  const jade=0x447e75,cream=0xebdcc2,ochre=0xdd9142,oxide=0xae4234
  slab(0,1,h/2,h,.065,wall)
  const n=Math.round(w/.191),step=w/n
  const lift=(f:number)=>1.037*Math.pow(2*f-1,8)
  for(let i=0;i<n;i++){
   const f=(i+.5)/n,u=x(f),up=lift(f),y=h+.321+up
   const tilt=Math.atan((lift((i+1)/n)-lift(i/n))/step)
   const band=step/Math.cos(tilt)+.014
   // Close the gable below the kicked-up tiles; tile barrels slope
   // down to the edge. Alternating ridges continue around the curve.
   p.box(u,h-.344+(up+.533)/2,.054,step+.027,up+.791,.125,wall)
   p.box(u,y-.267,.179,band,.277,.412,0x603731,0,0,tilt)
   p.box(u,y-.159,.266,band,.116,.415,cream,0,0,tilt)
   p.box(u,y-.088,.33,band,.109,.383,jade,0,0,tilt)
   p.box(u,y+.341,-1.178,step+.026,.185,3.263,red,.216)
   p.cyl(u,y+.446,-1.169,.071,.086,3.338,i%3?0xd0774e:0xcb7242,9,Math.PI/2+.216)
   p.cyl(u,y+.097,.487,.076,.085,.095,0xe19760,10,Math.PI/2)
   p.box(u,y+.835,-2.658,band,.213,.269,0x815448,0,0,tilt)
  }
  // Low green and white border with visible, raised ceramic work at the
  // observed end only. Abstract leaves preserve the broken skyline without
  // guessing the subject of the tiny figures or repeating them at the far end.
  const crest=(f:number)=>h+1.074+lift(f)
  for(let i=0;i<48;i++){
   const a=i*.004,b=a+.004
   for(const [dy,r,c] of [[-.079,.149,jade],[.053,.064,cream],[.126,.046,oxide]]){
    line(x(a),crest(a)+dy,x(b),crest(b)+dy,-2.612,r,c)
   }
  }
  for(const [f,size,dir] of [[.024,1.09,-1],[.066,.8,1],[.114,.694,-1]]){
   const u=x(f),y=crest(f)+.111
   p.ball(u,y+.071,-2.59,.229,.146,.157,cream,1)
   p.ball(u,y+.219*size,-2.591,.157,.197*size,.144,oxide,1)
   for(const d of [-1,1]){
    const a=u+d*.18*size,b=y+.329*size
    line(u,y+.07,a,b,-2.574,.083,d===dir?jade:ochre)
    line(a,b,u+d*.297*size,y+.576*size,-2.568,.054,cream)
    p.ball(u+d*.281*size,y+.56*size,-2.56,.075,.119,.069,d===dir?oxide:jade,1)
   }
   line(u,y+.168,u+.076*dir,y+.714*size,-2.616,.069,jade)
   p.ball(u+.089*dir,y+.722*size,-2.609,.094,.143,.094,ochre,1)
   p.ball(u,y+.249*size,-2.456,.074,.076,.058,cream,1)
  }
  return ['roof','wall','eave']
 }
 if(profile==='mall'){
  slab(0,1,h/2,h,.054,color('wall',0xf4f4ef))
  const panes=num('panes',9),rows=num('windowRows',2)
  for(let i=0;i<rows;i++)slab(.04,.23,h*(.219+.23*(i+.5)/rows),h*.23/rows-.067,.098,i?color('glass',0x1e4461):0x162d42)
  for(let j=0;j<=panes;j++)p.box(x(.04+j*.19/panes),h*.334,.109,.071,h*.236,.064,0xe1ddce)
  for(let i=0;i<=rows;i++)slab(.04,.23,h*(.219+.23*i/rows),.066,.075,0xdad9ce,.123)
  for(let j=0;j<4;j++)line(x(.243+.039*j),h*.19,x(.286+.039*j),h*.868,.064,.019,0xd0cfc2)
  slab(.417,.472,h*.523,h*.819,.115,color('trim',0xd0ab87))
  slab(.48,.506,h*.523,h*.819,.115,0x28456b)
  slab(.581,.871,h*.57,h*.67,.094,0x92908d)
  const n=Math.min(72,Math.ceil(.29*w/.75)),dy=h*.132
  for(let i=0;i<n;i++){
   const a=x(.581+i*.29/n),b=x(.581+(i+1)*.29/n)
   for(let j=0;j<5;j++){
    const y=h*.24+j*dy
    panel([[a,y],[b,y+dy],[a,y+dy]],.107,[0x395472,0xc9c7c3,0x707d8b,0x1c6092][(i*7+j*3)%4])
    line(a,y,b,y+dy,.131,.045,0xf6f5f0)
    line(b,y,a,y+dy,.131,.044,0xe2e1d9)
   }
  }
  slab(0,1,h-.102,.204,.179,0xf6f3ec)
  return ['wall','glass','trim','eave','roofType','panes','windowRows']
 }
 if(profile==='market'){
  // sam-14: 3 vertical graphic blocks on each side. No copied logos,
  // advertising subjects or signs. Both faces follow their own OSM edge.
  if(!ring||ring.length<4)return []
  h=marketTop(w)
  const wall=color('wall',0xc9cfd5),base=color('trim',0x595b60)
  const cut=h*.347,deck=color('roof',0xb3b4b9)
  // The roof is modelled in the local coordinates of edge 3. All accents
  // are inside its rectangular core, away from footprint and road edges.
  p.box(0,h+.264,-101,83,.113,133,0x86815b)
  for(const [u,v] of [[-24,65],[12,65],[-24,114],[12,114],[-26,168]]){
   p.box(u,h+2.42,-v,15.43,4.27,19.16,0x969798)
   p.box(u,h+4.68,-v,16.728,.572,20.34,0xe6e5df)
   for(let j=0;j<6;j++)p.box(u-4.42+j*.522,h+2.1,-v+9.63,.256,2.36,.189,0x65696c)
  }
  for(let j=0;j<8;j++){
   p.box(-48,h+.971,-41-j*12,8.23,1.392,5.87,0xe0dedd)
   p.box(-48,h+1.735,-41-j*12,7.92,.163,5.536,deck)
  }
  for(const edge of [3,0]){
   const [a,b]=ring[edge],[c,d]=ring[(edge+1)%4],short=edge===3
   const width=Math.hypot(c-a,d-b)
   p.at((a+c)/2,(b+d)/2,-Math.atan2(b-d,c-a))
   const u=(f:number)=>width*(f-.5)
   p.box(0,h/2,.043,width,h,.084,wall)
   const f=short?.636:.113,g=short?.732:.166
   const edgeEnd=short?0:1
   const fill:Pair[]=[[u(edgeEnd),.04],[u(f),.04],[u(g),cut],[u(edgeEnd),cut]]
   panel(fill,.159,base)
   p.box((u(g)+u(edgeEnd))/2,cut,.149,Math.abs(g-edgeEnd)*width,.346,.347,0x4a5056)
   line(u(f),.095,u(g),cut,.193,.185,0x404951)
   if(short)line(u(g),cut,u(.941),h-.05,.215,.203,0x414b58)
   for(let j=0;j<Math.floor(width/.768);j++){
    const t=(j+.5)*.768/width
    const start=short?Math.min(1,Math.max(0,(g-t)/(g-f))):Math.min(1,Math.max(0,(t-f)/(g-f)))
    const low=cut*start
    p.box(u(t),(h+low)/2,.094,.087,h-low,.082,j%3?0xbac3cc:0xa0aeb7)
   }
   for(const [i,t] of (short?[.173,.313,.454]:[.386,.467,.55]).entries()){
    const height=h*.431,x=u(t),y=h*.673,span=height*.649
    p.box(x,y,.237,span,height,.186,0x243858)
    p.box(x,y-height*.076,.374,span*.876,height*.67,.107,[0x967d6f,0xa86840,0xb7a289][i])
    p.box(x,y+height*.341,.375,span*.438,.295,.088,0xc5d3df)
   }
   if(!short)for(const t of [.263,.631,.803]){
    p.box(u(t),2.23,.257,3.74,4.292,.26,0xbabbbb)
    p.box(u(t),4.361,.442,4.1,.273,.844,0x393d44)
   }
   p.box(0,h+.448,-.309,width,.794,.578,wall)
   p.box(0,h+.876,-.317,width,.146,.668,deck)
  }
  return ['wall','trim','material','roof','roofType','ground']
 }
 if(profile==='arches'){
  // 44 s, only the first upper row. Leave the physical doorway and all
  // other floors on the original model. Narrow pointed heads, not round bays.
  const plaster=color('wall',0x794940),stone=color('trim',0xd5ccb9),glass=color('glass',0x42413e)
  const bottom=h/num('floors',5),top=bottom*2
  const sill=bottom+.21,lip=top-.84
  slab(0,1,(top+bottom)/2,top-bottom,.055,plaster)
  for(const [a,b] of [[0,.46],[.54,1]]){
   slab(a,b,bottom-.095,.79,.22,0x272624)
   slab(a,b,bottom+.296,.072,.278,stone)
  }
  for(const u of [.011,.5,.989]){
   const width=u===.5?.57:.218
   p.box(x(u),bottom*1.47,.123,width,bottom*1.08,.254,stone)
   p.box(x(u),top-.3,.193,width+.169,.186,.355,stone)
  }
  const centers=arr('windowCenters')??[.099,.233,.36,.593,.733,.866]
  for(const u of centers){
   const a=x(u),r=w*.051
   const shape=(dx:number,dy:number):Pair[]=>[[a-dx,sill+dy],[a+dx,sill+dy],[a+dx,lip],
     [a+.85*dx,lip+.152],[a+.38*dx,lip+.266],[a,lip+.51-dy],[a-.38*dx,lip+.266],[a-.85*dx,lip+.152],[a-dx,lip]]
   panel(shape(r,0),.104,stone)
   panel(shape(r-.087,.095),.117,glass)
   const rim=shape(r,.015)
   for(let k=1;k<rim.length;k++)line(...rim[k-1],...rim[k],.153,.041,stone)
   p.box(a,lip,.149,2*r,.083,.065,stone)
   p.box(a,(lip+sill)/2,.156,.038,lip-sill,.059,0x71695a)
  }
  slab(0,1,top-.15,.153,.341,stone)
  slab(0,1,top-.037,.071,.417,0xe6ddca)
  return ['wall','trim','glass','windowColumns','windowCenters','ground','eave']
 }
 const wall=color('wall',0xc4ac97),stone=color('trim',0xcab69e),dark=color('glass',0x302624)
 const shade=0x796453,light=0xe1cdb6
 function rail(a:number,b:number,y:number,height:number,curve=false,offset=.209){
  const n=Math.round((b-a)*w/(detail?.265:.475)),rise=(u:number)=>y+height+(curve?.208*Math.sin(u*Math.PI):0)
  slab(a,b,y+.047,.093,offset+.075,stone)
  for(let i=0;i<=n;i++){
   const u=i/n,m=x(a+u*(b-a)),v=rise(u),t=v-y
   const r=i===0||i===n?.083:.035
   if(i>0)line(x(a+(i-1)*(b-a)/n),rise((i-1)/n),m,v,offset,.055,shade)
   p.cyl(m,y+t*.5,offset,r*.91,r*1.3,t,stone,8)
   if(detail)p.ball(m,y+t*.48,offset,r*1.53,t*.199,r*1.53,light,0)
  }
 }
 if(profile==='tower'){
  const n=num('floors',3),floor=h/n
  // 02:23 daylight wall value remains distinct from the sheltered upper
  // return. Retain the catalogued single axial window and original height.
  slab(.002,.998,h/2,h,.021,wall)
  for(let j=0;j<n;j++){
   const y=j*floor
   const xx=x(arr('windowCenters')?.[0]??.5),ww=w*num('windowWidthRatio',.15)
   p.box(xx,y+.517*floor,.047,ww+.15,1.046,.086,0xb9a596)
   p.box(xx,y+.517*floor,.104,ww,.909,.056,dark)
   p.box(xx,y+.517*floor-.51,.14,ww+.27,.111,.204,0xe0cfbc)
   for(const s of [-1,1])line(xx+s*(ww/2+.071),y+.517*floor+.52,xx,y+.517*floor+.732,.128,.046,0xb09a84)
   if(j===0)continue
   const offset=.594
   slab(.003,.997,y-.103,.183,.769,stone)
   slab(.003,.997,y+.181,.393,.118,0x807971,offset)
   slab(.002,.998,y+.396,.081,.214,0xc8bdb0,offset)
   slab(.016,.984,y+floor-.142,.161,.121,0x7d584e)
   for(let k=0;k<7;k++){
    const u=x(.064+.145*k)
    p.box(u,y+.183,offset+.087,.256,.311,.124,0xafa394)
    p.ball(u,y+.184,offset+.166,.066,.073,.032,0x827568,1)
   }
   for(const s of [-1,1]){
    const u=s*(w/2-.354)
    for(const k of [-1,1]){
     p.cyl(u+k*.127,y+floor*.489,.513,.074,.089,floor*.946,0xd8c7b6,12)
     p.cyl(u+k*.127,y+floor-.239,.513,.135,.092,.139,0xead9c4,12)
    }
   }
  }
  slab(0,1,h-.12,.163,.827,stone)
  slab(0,1,h+.024,.142,.841,0xb3a99a)
  rail(.02,.98,h+.076,.48,false,.593)
  for(let i=0;i<7;i++)p.box(x(.062+.146*i),h+.313,.582,.342,.434,.257,0xb6a99b)
  if(ring){
   // The day view also shows the adjoining return and raised corner caps.
   for(let i=0;i<4;i++){
    const [a,b]=ring[i],[c,d]=ring[(i+1)%4],span=Math.hypot(c-a,d-b)
    p.at((a+c)/2,(b+d)/2,-Math.atan2(b-d,c-a))
    p.box(-span/2,h+.327,.002,.583,.728,.583,0xcbbfae)
    p.box(-span/2,h+.689,.002,.769,.129,.769,0xe0d2ba)
    p.box(-span/2,h+.782,.002,.527,.122,.527,stone)
    if(i===1)continue
    p.box(0,h+.351,-.067,span,.423,.157,0xaba596)
    p.box(0,h+.558,-.067,span,.091,.258,stone)
    for(let j=1;j<n;j++){
     p.box(0,j*floor-.077,.328,span+1.26,.195,.726,stone)
     p.box(0,j*floor+.151,.551,span+1.21,.344,.133,0x807970)
     p.box(0,j*floor+.369,.551,span+1.32,.086,.198,0xc8bdb0)
    }
    if(i!==2)continue
    for(let j=0;j<n;j++){
     const y=(j+.52)*floor
     p.box(0,y,.079,span*.176,1.014,.151,0xc0a58d)
     p.box(0,y,.153,span*num('windowWidthRatio',.15),.851,.103,dark)
     if(j>0)for(const s of [-1,1])p.cyl(s*(span*.5-.147),y,.527,.092,.103,floor,0xd7c8b4,12)
    }
   }
  }
  return ['wall','trim','floors','windowColumns','windowCenters','windowWidthRatio','eave','glass','roofType']
 }
 // east-24: the narrow wing has two openings. Only the main block has the
 // fourth-bay door, centred vent, corbels and raised curved terrace front.
 const wing=profile==='wing',level=h*.357,ledge=h*.714,facade=wing?.98:.575
 const centers=wing?[.344,.792]:arr('windowCenters')??[.092,.278,.486,.826]
 const ww=wing?w*.132:w*num('windowWidthRatio',.23)/num('bays',5)
 function window(u:number,y:number,t:number,form:'arch'|'cornice'|'door'|'flat'){
  const a=x(u),top=y+t,door=form==='door'
  p.box(a,y+t*.5,.041,ww+.198,t+.109,.101,stone)
  p.box(a,y+t*.5,.105,ww,t,.055,dark)
  for(const s of [-1,1])p.box(a+s*(ww/2+.053),y+t*.5,.137,.09,t,.145,stone)
  if(!door){
   for(const s of [-1,0,1])p.box(a+s*ww*.264,y+t*.5,.149,.026,t,.041,0x584339)
   p.box(a,y+t*.449,.151,ww,.038,.041,shade)
   p.box(a,y-.051,.123,ww+.291,.107,.247,shade)
  }
  if(form==='arch'){
   for(let j=0;j<16;j++){
    const point=(i:number):Pair=>[a+(ww/2+.067)*Math.cos(Math.PI*i/16),top+.275*Math.sin(Math.PI*i/16)]
    line(...point(j),...point(j+1),.168,.087,stone)
   }
  }else if(form==='cornice'){
   p.box(a,top+.167,.133,ww+.47,.098,.282,stone)
   for(const s of [-1,1]){
    p.box(a+s*(ww/2+.179),top+.019,.154,.117,.29,.23,light)
    p.box(a+s*(ww/2+.259),top-.097,.122,.327,.114,.239,shade)
   }
  }else if(door){
   p.box(a,top+.323,.051,.459,.264,.104,shade)
   for(const s of [-1,0,1])p.box(a+s*.124,top+.321,.116,.034,.249,.05,light)
  }
  p.box(a,top+.046,.179,ww+.286,.081,.223,light)
 }
 for(const [i,u] of centers.entries()){
  for(let j=0;j<2;j++){
   const door=!j&&(wing?i===1:i===0)
   const form=door||wing&&i===0?'arch':wing||!i?'flat':'cornice'
   window(u,j*level+(door?.035:.65),door?1.67:1.12,form)
  }
 }
 if(!wing){
  for(let j=0;j<2;j++)window(.66,j*level+.071,1.411,'door')
  for(const u of [.011,.194,.391,.577,.728,.984])p.box(x(u),ledge/2,.049,.141,ledge,.095,stone)
  for(const u of [.627,.698])p.box(x(u),level-.18,.198,.175,.381,.395,shade)
  slab(.577,.734,level,.172,.485,stone)
 }
 for(const y of [level,ledge]){
  slab(0,1,y-.091,.121,.206,shade)
  slab(0,1,y+.015,.112,.337,light)
 }
 rail(wing?.68:.039,wing?.927:.153,level+.104,.424)
 // Keep the ridge within the inherited height. The backing above the lower
 // roof remains solid, so the shaded terrace is a relief, not a new storey.
 if(!wing){
  p.box(x(.77),ledge+.643,-3.03,w*.421,1.286,6.08,wall)
  p.box(x(.77),ledge+1.268,-3.1,w*.432,.121,6.286,stone)
 }else{
  p.box(0,h-.534,-2.123,w*.912,.136,4.243,stone)
  for(const u of [.132,.884])p.box(x(u),h*.829,-4.056,.178,h*.212,.246,stone)
 }
 rail(.019,facade-.014,ledge+.075,.399)
 if(wing){
  for(const u of [.132,.491,.884])p.box(x(u),h*.829,.167,.178,h*.212,.246,stone)
  slab(.075,.959,h-.532,.138,.382,stone)
  rail(.117,.924,h-.468,.386)
 }else{
  window(.64,ledge+.374,.917,'arch')
  window(.806,ledge+.374,.917,'flat')
  rail(.593,.72,ledge+.064,.39,false,.36)
  slab(.542,.981,h-.754,.161,.428,stone)
  rail(.559,.965,h-.683,.38,true)
 }
 return ['wall','trim','glass','eave','roofType','bays','floors','windowColumns','windowCenters','windowWidthRatio']
}

// Crown heights are visual proportions only. The original 7.2 m low-rise
// estimate and the complete corrected base remain the walk/physics volume.
export function hallHeight(profile:string,h:number){
 return profile==='hallTheatre'?h+8.477:profile==='hallScience'?h+7.65:profile==='hallLibrary'||profile==='hallWorkers'?h+6.71:h
}
