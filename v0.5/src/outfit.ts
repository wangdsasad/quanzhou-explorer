import * as T from 'three'
import {Pen,PI,sin,cos,V} from './geometry'

import {cast,customFace,customHair,type Avatar} from './avatar'
import {longHair,hairModules} from './hair'
import {sculpt} from './portrait'
import {attachHeadphones} from './accessories'

export type Shell=(levels:number[][],color:number,x?:number,z?:number,n?:number)=>void
const ecru=0xffeccc,gold=0xe9b457,red=0xb32225,moss=0x2b673f,ink=0x26232a
const petal=new T.IcosahedronGeometry(1,1)
function cord(p:Pen,points:V[],radius:number,color:number){
 const path=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)))
 p.primitive(new T.TubeGeometry(path,points.length*3,radius,7),0,0,0,1,1,1,color)
}
function blossom(p:Pen,x:number,y:number,z:number,r:number,angle:number,color:number){
 for(let i=0;i<6;i++){
  const a=i*PI/3
  p.primitive(petal,x+.55*r*cos(a)*cos(angle),y+.55*r*sin(a),z-.55*r*cos(a)*sin(angle),
   r*.52,r*.33,r*.31,color,0,angle,a)
 }
 p.ball(x+r*.23*sin(angle),y,z+r*.23*cos(angle),r*.37,r*.37,r*.37,gold,1)
}
function head(p:Pen,shell:Shell,a:Avatar){
 const {skin,hair,face:id}=a,slim=id===1||id===3,old=id===4
 const cheek=[.091,.088,.098,.094,.103][id]
 const jaw=[.062,.046,.074,.061,.066][id]
 p.cyl(0,.579,0,slim?.055:.064,slim?.061:.074,.138,skin,16)
 shell([[.58,.027,.034,.058],[.59,jaw,.069,.044],[.623,cheek*.9,.09,.029],[.657,cheek,.101,.023],[.703,cheek,.104,.014],[.76,cheek*.94,.099,.01],[.814,.046,.062]],skin,0,0,24)
 p.ball(0,.759,-.021,cheek+.012,.104,.112,hair,3)
 p.ball(0,.704,-.059,cheek+.006,.095,.077,hair,2)
 for(const s of [-1,1]){
  const x=cheek*s
  p.ball(x,.674,.003,.014,.033,.022,skin,2)
  p.ball(x*.97,.716,.02,.014,.048,.038,hair,2)
  p.ball(x*.99,.668,.019,.007,.014,.008,0xbc6f4e,1)
  if(slim){
   p.ball(x*1.055,.645,.013,.009,.01,.009,gold,1)
   if(id===1)p.ball(x*1.06,.625,.014,.011,.017,.01,0x4da689,2)
  }
  if(old){
   p.ball(x*.97,.693,.028,.012,.045,.024,0xaca296,2)
   cord(p,[[x*.98,.65,.036],[s*.071,.61,.072],[s*.032,.589,.094],[0,.588,.1]],.012,0x685d55)
  }
  const z=slim?.113:.114
  p.ball(s*.036,.682,z,.0165,slim?.009:.007,.006,0xffe9ce,2,undefined,s*.3)
  p.ball(s*.035,.682,z+.005,.0077,slim?.0092:.007,.004,0x342020,2)
  p.ball(s*.033,.685,z+.009,.0024,.0024,.001,ecru,1)
  cord(p,[[s*.019,.684,.118],[s*.04,.691,.118],[s*.058,.688,.107]],slim?.0033:.0027,hair)
  cord(p,[[s*.017,old?.706:.711,.119],[s*.045,old?.715:.713,.109],[s*.064,.704,.091]],slim?.004:.0055,old?0x695a50:hair)
  if(a.glasses){
   p.primitive(new T.TorusGeometry(.031,.0036,6,24),s*.039,.682,.133,1,old?.7:.95,1,old?gold:ink,0,s*.2)
   cord(p,[[s*.069,.685,.127],[s*.09,.686,.092],[s*.104,.692,.001]],.0036,ink)
  }
  if(old)p.primitive(petal,s*.018,.627,.126,.023,.01,.008,0x6e6054,0,s*.24,-s*.35)
 }
 if(a.glasses)p.line([-.01,.687,.139],[.01,.687,.139],.0036,ink)
 p.ball(0,.658,.122,slim?.011:.016,.021,.014,skin,2)
 cord(p,[[-.022,.629,.12],[0,.621,.122],[.022,.629,.12]],slim?.0048:.0034,slim?0xa03a37:0x823e2c)
}
function baseCut(p:Pen,shell:Shell,a:Avatar){
 const hair=a.hair
 if(a.cut===0){
  for(let k=0;k<35;k++){
   const t=k*2.4,h=.08*(k%9)/9,r=Math.sqrt(1-(h/.123)**2)
   if(a.fringe&&sin(t)>.08)continue
   p.ball(.086*cos(t)*r,.75+h,.103*sin(t)*r-.01,.034,.032,.031,hair,1,undefined,t)
  }
 }else if(a.cut===1){
  p.ball(0,.755,-.113,.104,.104,.097,hair,3)
  if(!a.fringe)p.ball(0,.757,.082,.095,.041,.038,hair,2)
 }else if(a.cut===2){
  // The low bob and loose locks stay clear of the open-face helmet.
  if(a.resident){
   shell([[.542,.036,.036],[.548,.075,.051],[.564,.099,.063],[.594,.113,.074],
    [.648,.113,.079],[.711,.105,.076],[.776,.086,.056],[.805,.036,.035]],hair,0,-.066,32)
   for(const s of [-1,1])for(let j=0;j<3;j++){
    const x=s*(.098-j*.014)
    p.primitive(petal,x,.633+j*.004,-.047-j*.019,.019,.092+j*.006,.043,hair,-.21,0,-s*(.05+j*.045))
   }
  }else shell([[.535,.064,.038],[.55,.122,.071],[.589,.119,.078],[.666,.109,.076],[.728,.101,.069]],hair,0,-.073)
  if(!a.sidelocks)for(const s of [-1,1]){
   p.primitive(petal,s*.092,.624,.001,.026,.106,.06,hair,0,0,-s*.12)
   p.primitive(petal,s*.089,.647,.042,.013,.083,.031,hair,0,0,s*.02)
  }
 }else if(a.cut>=4)longHair(p,a)
}
function headwear(p:Pen,shell:Shell,{hat:id,hair,fringe}:Avatar){
 if(!id)return
 if(id===1){
  p.ball(0,.783,-.11,.124,.136,.12,hair,3)
  for(const s of [-1,1]){
   if(!fringe)p.primitive(petal,s*.047,.769,.072,.07,.043,.045,hair,0,0,s*-.42)
   p.line([s*.046,.84,-.147],[s*.106,.905,-.148],.005,gold)
   p.ball(s*.106,.905,-.148,.012,.012,.012,red,1)
   cord(p,[[s*.035,.753,-.183],[s*.075,.688,-.169],[s*.057,.613,-.16],[s*.085,.546,-.163]],.011,red)
  }
  for(let j=0;j<16;j++){
   const a=j*PI/8,x=.142*sin(a),z=.164*cos(a)-.041,y=.777+.043*cos(a)
   p.primitive(petal,x*.98,y+.012,z*.98,.043,.021,.019,moss,0,a,.58)
   blossom(p,x,y,z,j%2?.045:.053,a,[0xf44939,0xffefc3,0xff9c21,0xff9e9a][j%4])
   if(j%2===0)blossom(p,x*.93,y+.041,z*.93,.028,a,ecru)
  }
 }else if(id===2){
  shell([[.732,.11,.129],[.777,.113,.13],[.829,.101,.116],[.858,.066,.083],[.87,.001,.001]],0x204946,0,0,24)
  p.ball(0,.739,.123,.126,.013,.091,0x183738,3)
  p.ball(0,.87,0,.014,.009,.014,0x204946,2)
  for(const s of [-1,1]){
   cord(p,[[s*.098,.749,.068],[s*.09,.812,.068],[s*.061,.849,.05],[0,.869,0]],.0025,0x46736a)
   cord(p,[[s*.038,.806,.119],[s*.023,.793,.127],[0,.79,.13]],.0045,gold)
  }
  p.box(0,.78,.13,.04,.007,.006,ecru)
  p.box(0,.75,-.126,.067,.026,.009,0xd09a57)
 }else if(id===3){
  if(!fringe){
   p.primitive(petal,.031,.766,.083,.088,.043,.047,hair,0,0,-.34)
   p.primitive(petal,-.062,.755,.069,.054,.036,.042,hair,0,0,.6)
   p.primitive(petal,.045,.79,.087,.062,.017,.04,hair,0,0,-.34)
  }
  for(let j=0;j<2;j++)p.box(-.078,.739+j*.014,fringe?.115:.093,.038,.007,.009,j?ecru:gold,0,-.63,.45)
  p.ball(0,.814,-.115,.069,.074,.072,hair,2)
  p.cyl(0,.8,-.108,.059,.056,.024,0xffb740,16)
 }else{
  // Woven brim, concentric cane ribs and a cloth band.
  shell([[.739,.257,.251],[.757,.251,.245],[.789,.143,.14],[.857,.099,.098],[.891,.033,.032],[.895,.001,.001]],0xd6a258,0,0,36)
  shell([[.736,.257,.251],[.748,.259,.253]],0x9e622c,0,0,36)
  shell([[.788,.149,.145],[.818,.13,.127]],0x69392b,0,0,36)
  for(let i=0;i<3;i++){
   const r=.176+.03*i
   p.primitive(new T.TorusGeometry(r,.0028,5,48),0,.784-i*.008,0,1,.98,1,0xe9b868,PI/2)
  }
  for(let i=0;i<24;i++){
   const a=i*PI/12
   p.line([.256*sin(a),.749,.25*cos(a)],[.149*sin(a),.789,.145*cos(a)],.0019,0xa87035)
  }
  p.primitive(new T.CircleGeometry(1,36),0,.74,0,.257,.251,1,0xb47e3f,PI/2)
 }
}

// One low-poly skirt around the waist. Sample the same folds for fabric and
// piping so changing the length always keeps the hem and both stripes aligned.
export function skirt(p:Pen,a:Avatar){
 const pleated=a.trousers===5,n=pleated?48:24,length=a.skirtLength/100
 const waist=.068,flare=pleated?.129:.154
 function ring(drop:number):V[]{
  const t=drop/length,bell=Math.pow(t,pleated?1:1.45)
  return Array.from({length:n},(_,i)=>{
   const theta=i*2*PI/n,fold=pleated&&i%3===0?.027*t:0
   return [(.18+flare*bell-fold)*cos(theta),waist-drop,(.142+flare*bell-fold)*sin(theta)+.027*t]
  })
 }
 const fabric:number[]=[],trim:number[]=[]
 let prev=ring(0)
 function band(drop:number,vertices:number[]){
  const row=ring(drop)
  for(let i=0;i<n;i++){
   const j=(i+1)%n
   vertices.push(...row[i],...prev[i],...row[j],...row[j],...prev[i],...prev[j])
  }
  prev=row
 }
 band(.023,trim)
 band(length*.48,fabric)
 band(length-.046,fabric)
 band(length-.038,trim)
 band(length-.023,fabric)
 band(length-.006,trim)
 band(length,fabric)
 function draw(vertices:number[],color:number){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.computeVertexNormals()
  p.primitive(geo,0,0,0,1,1,1,color)
 }
 draw(fabric,a.denim);draw(trim,a.accent)
}

function clothes(p:Pen,shell:Shell,a:Avatar){
 const {shirt,accent,denim,jacket:id}=a,w=cast[id].shoulder,slim=id===1||id===3
 const hem=id===4?-.034:id===3?.068:.002,mid=id===4?.203:id===1?.141:id===3?.183:.17
 const depth=id===4?.151:id===3?.134:.116
 shell([[-.081,.061,.055],[-.058,.136,.09],[.05,.17,.109],[.123,.15,.094]],denim)
 const levels=[[hem,.194,depth+.02],[hem+.024,.197,depth+.018],[.127,mid+.015,depth+.005],[.157,mid+.007,depth],[.189,mid+.012,depth+.006],[.217,mid,depth],[.36,w-.014,depth+.021,.007],[.458,w,depth+.004],[.493,w-.014,.1],[.534,.087,.079],[.54,.06,.07]]
 shell(levels,shirt,0,0,28)
 // Sample the same profile to lay piping, straps and lapels onto the garment.
 function fit(x:number,y:number,lift=.005){
  const k=Math.max(1,levels.findIndex(v=>v[0]>=y)),a=levels[k-1],b=levels[k]
  const u=Math.max(0,Math.min(1,(y-a[0])/(b[0]-a[0])))
  const mix=(i:number)=>(a[i]||0)*(1-u)+(b[i]||0)*u
  return mix(3)+mix(2)*Math.sqrt(Math.max(0,1-(x/mix(1))**2))+lift
 }
 p.cyl(0,.539,0,slim?.073:.082,slim?.088:.096,.051,shirt,20)
 p.cyl(0,.565,0,slim?.073:.082,slim?.075:.084,.008,accent,20)
 if(id===1){
  shell([[.009,.199,.138],[.027,.199,.138]],0x96c3cf,0,0,28)
  shell([[.033,.196,.136],[.039,.194,.136]],ecru,0,0,28)
  cord(p,[[-.029,.559,.072],[0,.512,.094],[.073,.458,.12],[.133,.399,.098],[.152,.3,.052],[.15,.216,.051],[.156,.123,.069],[.17,.036,.069]],.006,ecru)
  for(const [x,y,z] of [[.006,.509,.097],[.076,.457,.121],[.13,.4,.103]]){
   p.line([x-.016,y-.016,z],[x+.016,y+.016,z],.005,gold)
   p.ball(x,y,z+.006,.008,.008,.008,accent,1)
  }
  blossom(p,-.061,.433,.123,.021,-.33,0xe6e5be)
  blossom(p,-.038,.407,.132,.014,-.24,0xed7b61)
  cord(p,[[-.061,.433,.123],[-.042,.397,.137],[-.05,.37,.143]],.003,0x8bc9b6)
 }else if(id===2){
  const v:number[]=[],index:number[]=[]
  for(let k=0;k<=16;k++){
   const y=.336+.012*k,r=.005+.075*k/16
   for(let i=0;i<9;i++){
    const x=r*(i/4-1),j=v.length/3
    v.push(x,y,fit(x,y,.004))
    if(i&&k)index.push(j-10,j-9,j,j-10,j,j-1)
   }
  }
  const lining=new T.BufferGeometry()
  lining.setAttribute('position',new T.Float32BufferAttribute(v,3))
  lining.setIndex(index);lining.computeVertexNormals()
  p.primitive(lining,0,0,0,1,1,1,accent)
  for(const s of [-1,1]){
   const lapel:V[]=[]
   for(let k=0;k<=7;k++){
    const y=.337+.027*k,x=s*(.006+.011*k)
    lapel.push([x,y,fit(x,y,.009)])
   }
   cord(p,lapel,.009,0xffeac3)
   p.primitive(petal,s*.076,.492,.09,.036,.07,.021,0xffeac3,.46,s*.48,s*.48)
   p.box(s*.12,.352,.117,.083,.071,.018,0xd5bc92,.04,s*.41)
   p.box(s*.12,.386,.124,.088,.026,.025,shirt,.04,s*.41)
   p.ball(s*.12,.382,.139,.007,.007,.005,0x8d693d,1)
   cord(p,[[s*.074,.517,.087],[s*.087,.455,.134],[s*.082,.362,.16],[s*.075,.283,.176]],.008,0x874224)
  }
  p.box(0,.259,.17,.184,.112,.066,0x232729)
  p.box(0,.296,.17,.19,.036,.071,0xafa895)
  p.box(-.022,.317,.169,.064,.021,.057,0x353839)
  p.box(.057,.296,.207,.032,.019,.005,0x27393a)
  p.cyl(-.006,.255,.218,.048,.049,.049,0x14191d,22,PI/2)
  p.cyl(-.006,.255,.244,.044,.044,.009,0xb0a898,22,PI/2)
  p.cyl(-.006,.255,.25,.038,.038,.006,0x233541,22,PI/2)
  p.ball(-.018,.268,.254,.01,.008,.003,0x79afbc,1)
 }else if(id===3){
  for(let j=0;j<3;j++)shell([[.068+j*.013,.2,.157],[.081+j*.013,.2,.157]],j===1?0xe26034:accent,0,0,28)
  for(const s of [-1,1]){
   p.primitive(petal,s*.095,.526,-.023,.081,.057,.147,0xf6d69a,0,s*-.4)
   cord(p,[[s*.043,.534,.093],[s*.057,.479,.132],[s*.057,.397,.157]],.006,ecru)
   p.ball(s*.057,.398,.157,.008,.016,.008,0x704235,1)
  }
  p.ball(0,.456,-.134,.166,.11,.072,0xffe0ac,2)
  p.ball(0,.48,-.163,.128,.075,.049,0xe7bb80,2)
  cord(p,[[0,.533,.093],[0,.442,.155],[0,.363,.163],[0,.21,.14],[0,.094,.15]],.006,0x822a24)
  for(const s of [-1,1])p.line([s*.108,.213,.112],[s*.134,.145,.094],.009,0x922920)
  p.primitive(petal,.108,.401,.132,.032,.033,.006,0xffe3a5,0,.56)
  p.primitive(petal,.11,.401,.136,.019,.02,.006,shirt,0,.56)
 }else{
  cord(p,[[0,.56,.085],[0,.497,.115],[0,.395,.176],[0,.217,.156],[0,.064,.171],[0,-.063,.167]],.01,0x372b33)
  for(const y of [.532,.45,.366,.274,.181,.092,.004]){
   const z=fit(0,y,.012)
   p.line([-.039,y,z],[.039,y,z],.0055,accent)
   p.ball(-.004,y,z+.006,.011,.009,.009,gold,1)
  }
  p.box(.12,.346,.147,.11,.084,.014,0x472e41,.07,.37)
  p.box(.12,.387,.15,.11,.009,.015,accent,.07,.37)
 }
 return fit
}
function pack(p:Pen,shell:Shell,id:number,fit:ReturnType<typeof clothes>){
 const color=[0,0xc3342c,0x385852,0x4aa5bd,0xb56a33][id]
 const trim=[0,0x7f1c23,0x233733,0x194660,0x753d23][id]
 const strap=id===1?red:id===3?0x243a46:0x633d28
 const x=id===2?-.056:.046,y=id===3?.224:id===2?.148:.129,z=id===3||id===4?-.216:-.18
 const w=id===4?.175:id===2?.16:.14,h=id===2?.149:id===4?.134:.104,s=id===2?-1:1
 const path:V[]=[[-s*.123,.469,-.092],[-s*.123,.514,-.04],[-s*.119,.515,.039]]
 for(const [a,y0] of [[-.116,.49],[-.105,.43],[-.073,.38],[-.029,.335],[.022,.284],[.096,.208],[.151,.159]]){
  path.push([s*a,y0,fit(a,y0,id===2&&y0>.204?.026:.017)])
 }
 const r=id===4?.224:id===1?.181:.207
 path.push([s*r*.99,.129,.033],[s*r,.128,-.039],[s*.16,y,-.147],[s*.115,y,z])
 cord(p,path,.016,strap)
 cord(p,[[-s*.123,.469,-.092],[-s*.11,.437,id===4?-.148:-.127],[-s*.089,.398,id===3?-.214:id===4?-.173:-.15],[x-.033,y+.069,z]],.019,strap)
 shell([[y-h,.08,.032],[y-h+.019,w-.013,.053],[y-h+.042,w,.056],[y+h-.032,w,.058],[y+h-.011,w-.008,.054],[y+h,.081,.038]],color,x,z)
 for(const j of [-1,1])p.ball(x+j*(w-.015),y,z,.022,h-.026,.05,trim,1)
 if(id===1){
  cord(p,[[x-w+.014,y+.025,z-.028],[x-.075,y-.028,z-.052],[x,y-.05,z-.059],[x+.075,y-.028,z-.052],[x+w-.014,y+.025,z-.028]],.006,gold)
  blossom(p,x,y+.018,z-.059,.041,PI,0xffe4b0)
  for(const j of [-1,1])p.primitive(petal,x+j*.052,y+.012,z-.058,.025,.01,.005,0x91b88a,0,0,j*.56)
  p.line([x+w-.02,y-.037,z],[x+w-.031,y-.143,z],.005,red)
  p.cyl(x+w-.031,y-.124,z,.008,.022,.064,red,9)
  p.ball(x+w-.029,y-.088,z,.015,.017,.015,gold,1)
 }else if(id===3){
  p.box(x,y+.032,z-.059,w*1.58,.012,.012,trim)
  p.box(x+.088,y+.017,z-.067,.014,.043,.012,gold,0,0,-.39)
  for(let i=0;i<3;i++)p.box(x-.038+i*.027,y-.018,z-.058,.014,.039,.009,ecru,0,0,-.5)
 }else{
  shell([[y-.014,w*.74,.052],[y+.005,w*.99,.069],[y+h-.029,w*.981,.071],[y+h,w*.56,.048]],id===2?0x567969:0xd68b49,x,z-.008)
  for(const j of [-1,1]){
   p.box(x+j*w*.54,y-.004,z-.072,.028,h*1.42,.016,trim)
   p.box(x+j*w*.54,y-.025,z-.08,.037,.031,.008,gold)
   p.box(x+j*w*.54,y-.023,z-.085,.024,.015,.004,trim)
  }
  p.box(x,y+.063,z-.088,.071,.037,.007,id===2?0xe5c88a:0x8c4622)
 }
 // Centres of the mission envelope and seal, on the outside face of each bag.
 return {x,y,z:z-(id===2||id===4?.092:.07)}
}
export function costume(p:Pen,shell:Shell,a:Avatar){
 const fit=clothes(p,shell,a)
 const pocket=a.bag?pack(p,shell,a.jacket,fit):{x:0,y:.25,z:a.jacket===3?-.218:-.17}
 const body=p.finish()
 const {hat,pivot}=makeHead(p,shell,a)
 body.add(pivot)
 return {body,pocket,hat,pivot}
}
export function makeHead(p:Pen,shell:Shell,a:Avatar){
 const pivot=new T.Group()
 pivot.position.y=.581
 const sculpted=customFace(a),styled=customHair(a)
 const blink=sculpted?sculpt(p,shell,a):undefined
 if(!sculpted)head(p,shell,a)
 if(!styled)baseCut(p,shell,a)
 const face=p.finish()
 if(blink)face.add(blink.open,blink.shut)
 if(styled){
  baseCut(p,shell,a)
  face.add(hairModules(p,a))
 }
 attachHeadphones(p,a,face)
 headwear(p,shell,a)
 const hat=p.finish()
 if(a.hat===2&&styled)hat.scale.set(1.07,1,1.07)
 face.position.y=hat.position.y=-pivot.position.y
 pivot.add(face,hat)
 return {hat,pivot}
}

export function sleeve(p:Pen,{shirt,skin,accent,jacket:id}:Avatar,side:number){
 const color=id===3?0xffe1b4:shirt
 const r=[0,.07,.083,.077,.086][id]
 p.ball(0,-.019,0,r,r,r*1.1,color,2)
 p.cyl(0,-.139,0,r*.99,r*.85,.262,color,16)
 p.ball(0,-.273,0,r*.87,r*.89,r*.87,color,2)
 p.cyl(0,-.285,0,.045,.044,.034,skin,12)
 if(id===3){
  for(const j of [0,1])p.cyl(0,-.11-j*.026,0,.079,.077,.014,shirt,16)
  p.ball(side*.072,-.169,0,.006,.034,.036,accent,1)
  p.ball(side*.078,-.168,0,.004,.023,.024,gold,1)
 }else{
  p.cyl(0,-.257,0,r*.96,r*.95,.066,id===2?0xd1b98c:color,14)
  p.cyl(0,-.277,0,r*.97,r*.97,.011,id===1?ecru:accent,14)
 }
}
export function forearm(p:Pen,{jacket:id,shirt,accent}:Avatar){
 if(id===3){
  p.cyl(0,-.105,0,.071,.054,.222,0xffe1b4,16)
  p.cyl(0,-.228,0,.048,.045,.043,0xbc3026,16)
  p.cyl(0,-.23,0,.048,.047,.009,ecru,16)
 }else if(id===1||id===4){
  p.cyl(0,-.06,0,.063,.068,.139,shirt,16)
  p.cyl(0,-.121,0,.07,.07,.021,id===1?ecru:0xc59363,16)
  p.cyl(0,-.097,0,.07,.07,.009,accent,16)
 }
}
