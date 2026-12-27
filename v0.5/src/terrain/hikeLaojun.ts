import * as T from 'three'
import {foliage} from '../foliage'

// Independent, hand-shaped reconstruction. Coordinates are local to fz-qingyuan,
// +Z south. Front silhouette and occlusion checks: P01, F05–F08 and A03-02.
// Front to back sections are estimated. No photograph is sampled at runtime.
type Point=[number,number,number]
type Section=[number,number,number,number,number] // level, centre X, half-width, front, back
type Carver=(x:number,y:number,z:number,front:number,t:number)=>[number,number,number]
const {PI,cos,sin,abs,max,min}=Math
const clamp=(x:number)=>max(0,min(1,x))
const smooth=(x:number)=>{const t=clamp(x);return t*t*(3-2*t)}
const spot=(a:number,b=0)=>Math.exp(-a*a-b*b)
const accent=(v:number,p:number)=>Math.sign(v)*abs(v)**p
const granite=0xa7a296,lichen=0x89868b
const title='老君岩 · 宋石造像与岩前庭'
// County tiles dispose geometries on eviction. Keep a single small repeatable
// mineral grain map and shared material for all reloads of the landmark.
let finish:T.MeshLambertMaterial|undefined
function stoneFinish(){
 if(finish)return finish
 const n=512,rgba=new Uint8Array(n*n*4)
 let seed=9285
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const field=(side:number)=>{
  const v=Float32Array.from({length:side*side},rand)
  return (i:number,j:number)=>{
   const x=i*side/n,y=j*side/n,u=Math.floor(x),w=Math.floor(y)
   const a=smooth(x-u),b=smooth(y-w)
   const p=(dx:number,dz:number)=>v[(w+dz)%side*side+(u+dx)%side]
   return ((1-a)*p(0,0)+a*p(1,0))*(1-b)+((1-a)*p(0,1)+a*p(1,1))*b
  }
 }
 const large=field(5),medium=field(33),fine=field(113)
 for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++){
  const v=large(i,j),f=fine(i,j),m=medium(i,j),g=rand()
  const cyst=f+.41*m+.28*v>1.18
  const c=cyst?255:Math.round(max(20,min(248,15+66*v+52*m+68*f+90*g+(g>.91?62:0))))
  rgba[k++]=c;rgba[k++]=c;rgba[k++]=c;rgba[k++]=255
 }
 const grain=new T.DataTexture(rgba,n,n,T.RGBAFormat)
 grain.wrapS=grain.wrapT=T.RepeatWrapping
 grain.magFilter=T.LinearFilter;grain.minFilter=T.LinearMipmapLinearFilter
 grain.generateMipmaps=true;grain.needsUpdate=true
 finish=new T.MeshLambertMaterial({vertexColors:true,map:grain})
 return finish
}

export function hikeLaojun(root:T.Object3D):void{
 if(root.name.endsWith('远')||root.name.endsWith('lod2')||root.children.some(c=>c.name===title))return
 const near=!root.name.endsWith('中')&&!root.name.endsWith('lod1')
 // Only retire the old sculpture and its overlapping central paving strips.
 // Preserve the local coordinate frame, collision records, trail and gate.
 for(const child of root.children){
  if(!(child instanceof T.Mesh))continue
  const {x,y,z}=child.position
  if(child.name==='老君岩 · 石雕示意'||(abs(x)<4.61&&abs(z)<3.8&&y>.1))child.visible=false
  if(child.userData.walkSurface&&x===0&&z>12)child.visible=false
  // The placeholder lintel bisects the view from the approach.
  if(x===0&&y===3&&z===21)child.visible=false
  if(abs(x)===6&&y===1.5&&z===21){child.scale.y=.375;child.position.y=.5625}
 }
 const pos:number[]=[],rgb:number[]=[],index:number[]=[],uv:number[]=[]
 const color=new T.Color(),v=new T.Vector3()
 function vertex(x:number,y:number,z:number,c:number,scale=1){
  color.setHex(c).multiplyScalar(scale)
  pos.push(x,y,z);rgb.push(color.r,color.g,color.b)
  uv.push((x+.54*z)/2.5,(y-.81*z)/2.5)
 }
 function quad(a:number,b:number,c:number,d:number){index.push(a,b,d,b,c,d)}
 function box(x:number,y:number,z:number,w:number,h:number,d:number,c:number){
  // Keep hard edges. +u cross +v points out of each face.
  for(const s of [-1,1]){
   for(const k of [0,1,2]){
    const id=pos.length/3
    for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
     const f=[0,0,0];f[k]=s;f[(k+1)%3]=s*i;f[(k+2)%3]=j
     vertex(x+w*f[0]/2,y+h*f[1]/2,z+d*f[2]/2,c)
    }
    quad(id,id+1,id+2,id+3)
   }
  }
 }
 // A parallel-transport frame keeps the taper and the flattened face of
 // fingers, pleats and whiskers continuous around bends.
 function sweep(path:Point[],radius:number,c:number,sides=6,samples=10,flatten=1,taper=.12){
  if(!near&&radius<.065)return
  const n=near?samples:max(4,Math.ceil(samples*.56)),m=near?sides:max(4,sides-2)
  const curve=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)))
  let side=new T.Vector3(0,0,1)
  const begin=pos.length/3
  for(let j=0;j<=n;j++){
   const t=j/n,centre=curve.getPoint(t),dir=curve.getTangent(t)
   if(abs(side.dot(dir))>.99)side.set(0,1,0)
   if(abs(side.dot(dir))>.99)side.set(1,0,0)
   const axis=new T.Vector3().crossVectors(side,dir).normalize()
   side.crossVectors(dir,axis).normalize()
   const r=radius*(taper+(1-taper)*Math.pow(max(0,sin(PI*t)),.42))
   for(let k=0;k<m;k++){
    const a=k*2*PI/m
    v.copy(centre).addScaledVector(axis,r*cos(a)).addScaledVector(side,r*flatten*sin(a))
    vertex(v.x,v.y,v.z,c,.94+.06*sin(a))
    if(j){const b=begin+j*m+k,l=begin+j*m+(k+1)%m;quad(b-m,l-m,l,b)}
   }
  }
  for(let k=1;k<m-1;k++){
   const top=begin+n*m
   index.push(begin,begin+k+1,begin+k,top,top+k,top+k+1)
  }
 }
 // A single stack of closed, elliptical cross sections. Signed powers allow
 // both broad chisel planes and round undercuts without separate ball meshes.
 function loft(rows:Section[],levels:number,sides:number,c:number,power=.84,carve?:Carver){
  const a=pos.length/3,n=near?levels:max(4,Math.ceil(levels*.52)),m=near?sides:max(8,Math.ceil(sides*.48))
  let i=1
  for(let j=0;j<=n;j++){
   const y=rows[0][0]+j/n*(rows[rows.length-1][0]-rows[0][0])
   while(i<rows.length-1&&y>rows[i][0])i++
   const from=rows[i-1],to=rows[i],dy=to[0]-from[0],t=clamp((y-from[0])/dy)
   const prev=rows[max(0,i-2)],next=rows[min(rows.length-1,i+1)]
   function value(k:number){
    const u=(to[k]-prev[k])*dy/(to[0]-prev[0]),w=(next[k]-from[k])*dy/(next[0]-from[0])
    return (1-smooth(t))*from[k]+smooth(t)*to[k]+t*(1-t)*(u*(1-t)-w*t)
   }
   const cx=value(1),r=max(.003,value(2)),front=value(3),back=value(4)
   for(let k=0;k<m;k++){
    const theta=2*PI*k/m,s=sin(theta),f=cos(theta)
    const x=cx+r*accent(s,power),z=(front+back+(front-back)*accent(f,power))*.5
    const [zz,hue,light]=carve?carve(x,y,z,f,theta):[z,c,1]
    vertex(x,y,zz,hue,light)
    if(j){const b=a+j*m+k,l=a+j*m+(k+1)%m;quad(b-m,l-m,l,b)}
   }
  }
  for(let j=1;j<m-1;j++){
   const b=a+n*m
   index.push(a,a+j,a+j+1,b,b+j+1,b+j)
  }
 }
 // Shoulders, cap, forehead, face, beard, breast and bedrock share a shell.
 // Narrow grooves and folds are carved into the surface, not painted lines.
 loft([
  [-.04,.15,3.82,2.31,-3.16],[.06,.11,3.97,2.48,-3.40],[.18,.08,3.83,2.46,-3.36],
  [.48,.06,3.49,2.35,-3.21],[1,.02,3.25,2.01,-3.09],[1.65,.01,3.02,1.95,-2.95],
  [2.05,-.05,2.83,1.78,-2.77],[2.78,-.02,2.6,1.74,-2.46],
  [3.25,-.04,2.32,1.82,-2.07],[3.54,-.07,1.89,1.89,-1.8],
  [3.8,-.09,1.12,1.91,-1.43],[4.06,-.09,.93,1.86,-1.18],
  [4.31,-.09,.85,1.89,-.94],[4.62,-.08,.85,1.91,-.68],
  [4.99,-.08,.84,1.95,-.45],[5.24,-.07,.76,1.87,-.27],
  [5.43,-.07,.53,1.63,.02],[5.60,-.06,.20,1.16,.48],[5.63,-.06,.03,.91,.78]
 ],124,108,granite,.99,(x,y,z,f,angle)=>{
  const u=x+.084,l=abs(u),front=smooth(f*2.4),side=x>-.084?1:-1
  const grain=sin(7*x+1.5*z)*cos(11*y+2.3*x)*.074+sin(13*z+4*y)*.051
  let shade=.91+grain,dep=.008*sin(angle*7+y)*cos(7.2*y+x),tint=lichen
  if(y>3.89){
   const arch=y-4.88+.50*(l-.32)**2+.035*l
   const brow=spot((l-.34)/.35,(arch-.1)/.082)
   const lid=spot((l-.34)/.265,(arch+.031)/.096)
   const eye=spot((l-.34)/.212,(arch+.035)/.024)
   const lowerLid=spot((l-.325)/.223,(arch+.101)/.037)
   const cheek=spot((l-.421)/.203,(y-4.529+.21*l)/.206)
   const nose=.184*spot(u/.125,(y-4.66)/.231)+.262*spot(u/.193,(y-4.563)/.09)+.117*spot((l-.143)/.082,(y-4.538)/.069)
   const lip=spot(u/.285,(y-4.245+.093*l)/.055)
   const grin=spot(u/.228,(y-4.254+.132*l)/.042)
   const crease=spot((l-.632)/.067,(y-4.64)/.4)
   const browLine=4.984-.16*l*l+.01*sin(9*u)
   const lines=spot((y-browLine-.11)/.034)+spot((y-browLine-.196)/.033)+spot((y-browLine-.288)/.029)
   dep+=front*(.149*brow-.122*lid-.031*eye+.059*lowerLid+.134*cheek+nose-.073*lip-.029*grin-.084*crease-.051*lines)
   shade-=front*(.48*lid+.21*eye-.13*lowerLid+.29*crease+.66*lines+.89*lip+.54*grin)
   if(y<4.965&&l<.6&&f>.58)tint=0xc2b9ae
  }
  if(y>1.48&&y<4.36&&f>0){
   const t=clamp((4.15-y)/1.56),hair=spot((l-.33-.285*t)/.195,(t-.36)/.57)
   const warm=spot(u/(.238+.25*t),(t-.4)/.46)
   const strand=sin(u*141+sin(y*3.1)*.6+side*t*5)
   const edge=4.14-y
   const tuft=smooth(edge*10)*smooth((1.66-edge+.1*cos(u*9))*3)*smooth((.49+.09*edge-l)*10)
   dep+=front*(.105*hair+.125*tuft+tuft*.009*strand)
   if(tuft>.13){
    tint=warm>.33?0xc3aa81:warm>.09?0xb2a087:0xb9b1a5
    shade+=tuft*.184*strand
   }
   const seam=spot((u-.348-.025*sin(y*4))/.081,(y-1.91)/.89)
   dep-=.068*seam;shade-=.58*seam
  }
  if(y<3.5&&y>1.53&&f>.03){
   const h=(y-2)/1.25
   for(let i=0;i<4;i++){
    const g=l-(1.198+i*.19)-(.21+.171*i)*sin(h*3.38+i*.015)-.18*h
    const k=spot(g/.085,(h-.408)/.314)
    dep-=.214*k;shade-=.67*k
   }
  }
  shade*=.72+.28*smooth(y/.9)
  return [z+dep,tint,max(.046,shade)]
 })
 // Ears curl out past the temple. The dark concha tucks under an overhang.
 for(const side of [-1,1]){
  const sx=(u:number)=>-.084+side*u
  loft([[3.82,sx(.9),.04,1.35,1.11],[3.93,sx(.884),.204,1.56,.561],
   [4.13,sx(.905),.267,1.41,.366],[4.39,sx(.949),.315,1.488,.429],
   [4.52,sx(.963),.323,1.55,.433],[4.698,sx(.894),.158,1.34,.523],[4.74,sx(.781),.022,1.1,.92]
  ],18,22,granite,.81,(x,y,z,f)=>{
   const bowl=spot((x-sx(1.012))/.141,(y-4.236)/.176)*smooth(f*2)
   return [z-.21*bowl,granite,1-.86*bowl]
  })
  sweep([[sx(.75),4.24,1.39],[sx(.76),4.61,1.44],[sx(1),4.607,1.49],[sx(1.22),4.473,1.394]],.101,lichen,8,10,1,.18)
  sweep([[sx(.768),4.03,1.407],[sx(.863),3.985,1.56],[sx(1.02),3.99,1.483],[sx(1.09),4.11,1.297]],.104,granite)
  // Eyes are creased shut, the eyelid under a broad arch, not black beads.
  sweep([[sx(.085),4.991,2.047],[sx(.297),4.978,2.016],[sx(.508),4.955,1.808],[sx(.677),4.822,1.46]],.074,0xa49e8e,9,14,1,.3)
  sweep([[sx(.091),4.79,1.922],[sx(.271),4.837,1.786],[sx(.396),4.815,1.691],[sx(.512),4.79,1.631]],.015,0x5e5b56,5,12,.77)
  sweep([[sx(.067),4.499,2.097],[sx(.094),4.494,2.166],[sx(.123),4.497,2.138],[sx(.158),4.52,2.083]],.025,0x4d4946,8,7,.75,.19)
  sweep([[sx(.102),4.764,1.921],[sx(.258),4.776,1.865],[sx(.423),4.745,1.752],[sx(.53),4.741,1.583]],.033,0xb7aa99,7,10,.88)
  // The moustache trails down and out, meeting the robe.
  sweep([[sx(.124),4.442,1.984],[sx(.287),4.32,1.975],[sx(.388),4.031,2.046],
    [sx(.465),3.733,2.09],[sx(.621),3.465,2.011],[sx(.99),3.142,1.622]],.113,0xbeb19b,9,20,.83)
  for(let k=0;k<4;k++){
   const d=k*.087
   sweep([[sx(.553+d*.72),4.447,1.557-d],[sx(.569+d*.85),3.99,1.681-d],
    [sx(.692+d),3.677,1.764-d*.7],[sx(.921+d*1.19),3.363,1.623-d*.44],
    [sx(1.219+d*1.41),3.149+d*.32,1.523-d*.53],[sx(1.55+d),3.082+d*.44,1.278-d*.51]],
    .053,k%2?0xb3a693:granite,6,14,1.16)
  }
 }
 sweep([[-.368,4.204,1.917],[-.273,4.232,1.941],[-.076,4.249,1.929],[.082,4.232,1.943],[.2,4.209,1.904]],.055,0x49423a,9,15,1.16,.1)
 sweep([[-.358,4.233,1.93],[-.238,4.301,1.943],[-.146,4.319,1.958],[-.077,4.308,1.972],[.006,4.316,1.965],[.145,4.275,1.935],[.181,4.235,1.892]],.031,0x9e8e79,8,16,.89)
 sweep([[-.361,4.193,1.935],[-.237,4.19,1.965],[-.085,4.176,1.969],[.111,4.189,1.954],[.196,4.204,1.892]],.036,0xad9a83,8,12,.81)
 if(near)for(let i=-7;i<=7;i++){
  const u=i/7,r=abs(u)
  sweep([[-.084+.205*u,4.089,1.91],[-.084+.217*u,4.016,2.009+.022*r],[-.084+.27*u,3.783,2.051+.03*r],
   [-.071+.316*u,3.493,2.00+.053*r],[-.053+.375*u,3.149+.11*r,1.931+.03*r],[-.055+.403*u,2.837+.132*r,1.826]],
   .014,i%2===0?0xb69f83:0xcea976,5,10,.83)
 }
 // Robe folded over the raised anatomical left knee, descending to a hem
 // that spreads into the foot of the native rock.
 loft([[-.015,2.264,1.634,2.24,-.01],[.138,2.268,1.703,2.528,-.013],
  [.279,2.2,1.463,2.503,-.038],[.61,2.086,1.127,2.422,.118],
  [1.067,2.045,.91,2.469,.451],[1.53,1.995,.739,2.476,.652],
  [1.88,1.969,.596,2.399,.908],[2.085,1.944,.397,2.209,1.18],
  [2.194,1.919,.088,1.859,1.53]
 ],32,46,lichen,.822,(x,y,z,f,t)=>{
  const r=1-.36*y,lower=1-.56*smooth(y/1.94)
  const folds=cos(t*12+.16*y+.19*sin(t*7))*lower
  const left=spot((x-1.357+.29*(1.98-y))/.053)
  return [z+.122*folds-.055*left,0x897e79,(.73+.19*r)+.236*folds-.41*left]
 })
 // The two hands have different support planes. One hooks over the edge
 // of the low stone armrest, the other sits against the knee.
 sweep([[-2.263,1.727,.49],[-2.146,1.723,1.347],[-1.847,1.735,1.926],[-1.389,1.773,2.186],[-1.022,1.803,2.229]],.437,0x726961,18,17,.943,.56)
 for(let i=0;i<5;i++){
  const d=i*.156
  sweep([[-1.792+d*.82,2.107,1.55+d*.39],[-1.876+d*.896,2.218,1.937+d*.32],
   [-1.926+d*.978,1.929,2.427+d*.442],[-1.946+d,1.654,2.474+d*.425],
   [-1.962+d,1.394,2.28+d*.443]],.086,0x9b948a,7,10,.85,.46)
 }
 sweep([[-1.553,1.88,1.937],[-1.203,1.884,2.221],[-.931,1.885,2.304],[-.612,1.807,2.408]],.282,0xb2aa98,12,12,.86,.35)
 for(let k=0;k<4;k++){
  const x=-1.091+.184*k,z=2.611-.039*abs(k-1.6)
  sweep([[x-.085,1.957,2.229],[x,1.962,2.406],[x+.097,1.863,z-.054],
   [x+.132,1.666,z+.012],[x+.18,1.371+.016*k,z+.046]],.108,0xb0a794,9,12,.916,.43)
 }
 // Forearm and shallow folds above the knee.
 sweep([[2.341,1.836,.876],[2.251,2.007,1.143],[2.14,2.017,1.553],[2.004,2.019,1.889]],.395,lichen,16,15,.9,.51)
 sweep([[1.552,2.04,1.772],[1.769,2.127,1.942],[1.972,2.16,1.989],[2.207,2.085,1.829],[2.385,1.974,1.71]],.179,0xafa799,14,13,1.2,.32)
 for(let k=0;k<4;k++){
  const x=1.663+.16*k,d=abs(k-1.7)
  sweep([[x-.02,2.149,1.87],[x,2.178-.035*d,2.045-.021*d],
   [x+.016,2.079-.036*d,2.251-.016*d],[x+.022,1.935-.028*d,2.335-.034*d],[x+.009,1.863+.011*d,2.356-.072*d]],
   .091,0xbcb3a3,9,12,.95,.51)
 }
 sweep([[1.745,2.093,1.863],[1.556,2.066,1.908],[1.42,1.963,1.918],[1.328,1.875,1.909]],.101,granite,9,9,.84,.42)
 // Folded leg, bare foot and layered robe across the lap.
 loft([[-.044,-.094,2.742,2.93,.41],[.088,-.192,2.523,3.017,.64],
  [.256,-.275,2.307,3.01,.98],[.557,-.294,1.964,2.875,1.056],
  [.763,-.491,1.572,2.702,1.32],[.911,-.749,1.127,2.435,1.507],
  [1.231,-.683,.729,2.197,1.198],[1.285,-.615,.421,2.056,1.189]
 ],22,44,granite,.866,(x,y,z,f,t)=>{
  const pleat=sin(7.7*x+2.64*y+.75*sin(4.8*x-5.2*y))*smooth(f*4.1)
  return [z+.067*pleat,0x958f87,.84+.15*pleat]
 })
 for(let i=0;i<3;i++){
  const d=i*.15
  sweep([[-2.514+d,.114,2.489],[-2.073+d,.427,2.843],[-1.799+d,.68-.126*i,2.707+.09*i],
   [-1.298+d,.708-.102*i,2.737+.113*i],[-.788+d,.716-.118*i,2.792+.095*i],[-.394+d,.823-.113*i,2.655+.086*i],[.076+d,1.01+.12*i,2.101]],
   .09,i===1?0x79736e:0xb0a89c,7,17,.64,.28)
 }
 loft([[.086,.921,.227,2.906,2.074],[.242,.928,.483,3.045,2.1],
  [.434,.889,.39,3.047,2.35],[.564,.845,.293,3.007,2.426],[.656,.778,.102,2.824,2.519]],
  10,19,0x928980,.89)
 for(let i=0;i<5;i++){
  const x=.67+.122*i
  sweep([[x,.258,2.973],[x,.317,3.087],[x,.386,3.139-.015*i],[x,.473-.017*i,3.009-.014*i]],
    .091-.007*i,0xa69b8d,8,10,.92,.19)
 }
 // Short rectangular girdle clasp with incised border and knotted cord.
 if(near){
  const buckle:Point[]=[]
  for(let i=0;i<=26;i++){
   const a=2*PI*i/26,u=.348*accent(cos(a),.727)
   buckle.push([.039+u,1.698+.175*accent(sin(a),.79),1.965-.077*u*u])
  }
  sweep(buckle,.039,0xaca397,6,26,.91,1)
  for(const side of [-1,1]){
   sweep([[.05,1.52,1.996],[.05+side*.129,1.393,2.018],[.06+side*.269,1.443,1.983],[.02+side*.085,1.53,1.956],
    [.071,1.338,2.069],[.118+side*.224,1.119,2.179]],.038,granite,6,16)
  }
 }
 // Armrest: layered lip, separate tapering supports and cloud scrolls.
 for(let i=0;i<4;i++)box(-1.893,1.27+i*.046,1.957,2.929-.022*(i%2),.041,1.294-.046*(i%2),i%2?0xaba595:0x938d7e)
 for(const x of [-3.095,-2.014]){
  loft([[-.046,x-.14,.224,2.445,1.226],[.308,x-.103,.206,2.476,1.208],
   [.687,x,.224,2.514,1.224],[.944,x+.03,.328,2.542,1.227],[1.252,x+.087,.393,2.57,1.278]],
   10,15,0x8b867d,.382)
 }
 box(-1.963,1.068,1.932,2.706,.377,1.212,0x79776b)
 if(near)for(let i=0;i<11;i++){
  const cx=-3.198+.235*i,cy=1.084+.052*sin(i*2.19),points:Point[]=[]
  for(let j=0;j<=14;j++){
   const a=j*.529*(i%2?-1:1)+i*1.37,r=.009+.0079*j
   points.push([cx+r*cos(a),cy+r*sin(a),2.57+.004*sin(a)])
  }
  sweep(points,.023,0x9c9888,5,15,.87,.85)
 }
 const bodyCount=index.length/3
 // Leave a narrow grass pocket between the toe of the carving and the
 // lower row of exposed stones. The native bedrock rises behind the fence.
 // The site's heritage inventory gives the bounding dimensions; it does
 // not establish individual profile depths. Keep the axes independent.
 const aabb=new T.Box3().setFromArray(pos),extent=aabb.getSize(new T.Vector3())
 for(let i=0;i<pos.length;i+=3){
  pos[i]*=8.01/extent.x
  pos[i+1]=.304+(pos[i+1]-aabb.min.y)*(5.63/extent.y)
  pos[i+2]=-3.71+(pos[i+2]-aabb.min.z)*(6.85/extent.z)
 }
 // The original plinth did not extend under the path. Keep the fence at
 // z=3.74, inside the existing 9.2 × 7.6 m footprint, clear of the spawn.
 let seed=716821
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 function rock(x:number,y:number,z:number,r:number,h:number,d:number,c:number,sides=11,shrub=false){
  const phase=rand()*PI*2
  const shape=shrub?.64:.46
  loft([[y-h*.47,x+.11*r,.59*r,z+.36*d,z-.35*d],[y-h*.02,x-.047*r,.95*r,z+d,z-d],
   [y+h*.358,x-.06*r,r,z+d*.968,z-.83*d],[y+h*.801,x+.057*r,.758*r,z+.67*d,z-.65*d],
   [y+h,x+.14*r,.352*r,z+.26*d,z-.46*d]],shrub?4:5,sides,c,shape,(u,v,w,f,t)=>{
    const grain=sin(t*4+phase+v*1.7)*.06+cos(t*3-phase)*.051
    return [w+d*grain,c,(.62+.43*smooth((v-y)/h))*(1+grain+.145*sin(u*12+v*17+w*27))]
  })
 }
 // Reuse the county's alpha-tested leaf clusters. Assemble all crown planes
 // in one mesh so the small garden still takes only two new draws in total.
 const browser=typeof HTMLCanvasElement!=='undefined'&&typeof document!=='undefined'
 const leaves:number[]=[],leavesColor:number[]=[],leavesUV:number[]=[],leavesIndex:number[]=[]
 function crown(x:number,y:number,z:number,w:number,h:number,c:number,n:number){
  if(!browser)return
  const phase=((abs(x)*.137+abs(z)*.39)%1)*PI
  for(let j=0;j<n;j++){
   const a=phase+j*PI/n,tilt=(j===2?1.13:(j%2?-.24:.32))
   const i=leaves.length/3
   color.setHex(c).multiplyScalar(1.24-.074*j)
   for(const [s,t] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    const u=s*w*1.27,v=t*h*1.34
    leaves.push(x+u*cos(a)-v*sin(tilt)*sin(a),y+v*cos(tilt),z+u*sin(a)+v*sin(tilt)*cos(a))
    leavesColor.push(color.r,color.g,color.b);leavesUV.push((s+1)*.5,(t+1)*.5)
   }
   leavesIndex.push(i,i+1,i+2,i,i+2,i+3)
  }
 }
 // Irregular grass strip, low recumbent stones, clipped hedge and pickets.
 box(0,.148,-.223,9.104,.346,6.572,0x6e7839)
 for(const x of [-3.8,-2.475,-.89,.447,2.864,4.03]){
  rock(x,.012,3.163,.72+.311*rand(),.48+.157*rand(),.241+.081*rand(),0x554f47)
 }
 for(let i=0;i<25;i++){
  const x=(i-12)*.357
  rock(x,.042,3.489,.35,.389+rand()*.062,.197,i%3===0?0x344e2b:0x405a35,7,true)
  crown(x,.342,3.468,.472,.234,i%3===0?0x6e9034:0x618437,3)
 }
 for(const y of [.105,.409])box(0,y,3.679,9.073,.069,.066,0x574631)
 for(let i=-27;i<=27;i++){
  const h=.464+.03*rand(),x=i*.165
  box(x,h/2,3.741,.097,h,.056,[0x82694b,0x74604b,0x907757][(i+27)%3])
  if(near)box(x,h+.017,3.741,.068,.034,.054,0x9a845d)
 }
 // Bed joints and the narrow grassy interstices are inlaid over the
 // existing flat walking surface. Route begins at (0,14), then bends east.
 const paving=[0xa09e95,0xa7a49b,0xaba8a0,0x9e9c97,0xb0aba3]
 box(0,.043,13.4,9.998,.005,19.187,0x68714a)
 for(let j=0;j<24;j++){
  const z=3.811+.799*j
  for(let x=-5;x<4.99;){
   const right=min(5,x+(x===-5&&j%2===0?.875:1.25+rand()*.605)),w=right-x
   if(w>.026)box((x+right)/2,.05,z+.392,w-.024,.012,.776,paving[Math.floor(rand()*paving.length)])
   x=right
  }
 }
 for(const side of [-1,1]){
  seed=side<0?72391:45172
  // Low outcrops break the hard line between the flagstones and the original
  // grass floor. Never extend a tall obstacle onto a guided route.
  for(let k=0;k<4;k++){
   const x=side*(5.17+.89*rand()),z=4.28+k*1.85
   rock(x,.012,z,.94+rand()*.61,.237+rand()*.219,.849+rand()*.28,0x8c8172)
  }
  for(let k=0;k<10;k++){
   const x=side*(4.932+rand()*5.63),z=-6.29+rand()*8.188
   rock(x,.018,z,.713+rand()*1.254,.53+rand()*1.033,.56+rand()*1.165,rand()<.6?0x958d7f:0x797669)
  }
  // Shrub groups grow along pockets in the granite, with the centre open
  // to the backdrop. No camera-facing panels or inserted photo backgrounds.
  for(let k=0;k<29;k++){
   const x=side*(4.815+rand()*7.35),z=-7.54+rand()*11.723
   const r=.35+rand()*.815,h=.504+rand()*1.08+.068*(abs(x)-5)
   const col=[0x42622e,0x4d6b38,0x577538,0x354c2e][Math.floor(rand()*4)]
   if(!browser)rock(x,.05,z,r,h,r*.821,col,9,true)
   else{
    crown(x,h*.494,z,r,h*.648,col,4)
    if(near&&k%2)crown(x-.473*r,h*.337,z+.656*r,r*.658,h*.517,col,3)
   }
  }
  // Offset ground cover drifts let some raw granite come through the paving.
  for(let k=0;k<14;k++){
   const a=side*(6.024+.645*rand()),b=3.41+.596*k
   crown(a,.36+.1*rand(),b,.528+rand()*.396,.41+.246*rand(),0x507232,3)
  }
  if(browser){
   // Layer boughs behind the side rocks. The centre remains clear all the
   // way to the distant ridge, and the departure path passes south of them.
   for(let i=0;i<5;i++){
    const x=side*(7.126+rand()*4.329),z=-8.2+i*2.37,h=4.26+rand()*3.54
    const bark=0x685747
    sweep([[x,-.08,z],[x-.184*side,h*.36,z+.123],[x+.251*side,h*.602,z-.22],[x+.592*side,h*.88,z-.334]],.172,bark,7,6,1,.55)
    for(let j=0;j<4;j++){
     const a=j*1.611+i*1.239,u=x+1.513*cos(a),w=z+1.629*sin(a),top=h*(.735+.105*j)
     sweep([[x,h*.406,z],[x+.613*cos(a),h*.576,z+.664*sin(a)],[u,top,w]],.087,bark,5,4,1,.48)
     const tone=[0x487245,0x567a40,0x527640,0x749d49][(j+i)%4]
     crown(u,top,w,2.172,1.559,tone,4)
    }
   }
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(index);geo.computeVertexNormals();geo.computeBoundingSphere()
 const mesh=new T.Mesh(geo,stoneFinish())
 mesh.name=title;mesh.castShadow=mesh.receiveShadow=true
 mesh.userData.sculptureTriangles=bodyCount
 root.add(mesh)
 if(leavesIndex.length){
  const leafGeo=new T.BufferGeometry()
  leafGeo.setAttribute('position',new T.Float32BufferAttribute(leaves,3))
  leafGeo.setAttribute('color',new T.Float32BufferAttribute(leavesColor,3))
  leafGeo.setAttribute('uv',new T.Float32BufferAttribute(leavesUV,2))
  leafGeo.setIndex(leavesIndex);leafGeo.computeVertexNormals();leafGeo.computeBoundingSphere()
  const clusters=new T.Mesh(leafGeo,foliage().near)
  clusters.name='老君岩 · 两侧林隙与矮篱'
  clusters.receiveShadow=clusters.castShadow=true
  root.add(clusters)
 }
}
