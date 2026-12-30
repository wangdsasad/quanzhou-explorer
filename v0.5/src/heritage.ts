import * as T from 'three'
import inventory from './heritage.json'
import {loadLandmark} from './landmarkModel'
import {disposeDetail} from './detailBuildings'
import {Pen,type Bounds,type House} from './geometry'
import {terrainY} from './terrain/height'
import {animateWheel,wheelOutline} from './shishiWheel'
import {canopyLights} from './shishiCanopy'

type Site={
 id:string,label:string,x:number,z:number,height:number,angle:number,building?:string,buildings?:string[],
 footprint?:{width:number,depth:number,gap?:number},masonry?:number[][],lintels?:number[][],walks?:number[][],datum?:number[]
}
const catalogue:Site[]=inventory
export const eastStationSite=catalogue.find(p=>p.id==='quanzhoudong-hall')
function monumentBase(p:Site){
 return p.datum?terrainY(p.datum[0],p.datum[1]):terrainY(p.x,p.z)
}

// Each deck is [rear u, rear v, front v, width, rear height, front height, optional front u].
// Use a continuous ramp under the stair treads and preserve the base terrain
// at its foot. The offset is relative to the terrain under the visitor.
export function withMonumentFloors(floor:(x:number,z:number)=>number|null){
 const panels=catalogue.filter(p=>p.walks?.length).map(p=>({
  p,c:Math.cos(p.angle),s:Math.sin(p.angle),
  reach:Math.max(...p.walks!.map(([u,a,b,w,,,next=u])=>Math.hypot(Math.max(Math.abs(u),Math.abs(next))+w*.5,Math.max(Math.abs(a),Math.abs(b)))))+1
 }))
 return (x:number,z:number)=>{
  let result=floor(x,z)
  for(const {p,c,s,reach} of panels){
   const dx=x-p.x,dz=z-p.z
   if(Math.abs(dx)>reach||Math.abs(dz)>reach)continue
   const u=dx*c+dz*s,v=dz*c-dx*s
   for(const [centre,a,b,w,h,end,next=centre] of p.walks!){
    if(v<a||v>b)continue
    const t=(v-a)/(b-a)
    if(Math.abs(u-centre-(next-centre)*t)>w*.5)continue
    const level=monumentBase(p)+h+(end-h)*t-terrainY(x,z)
    result=result===null?level:Math.max(result,level)
   }
  }
  return result
 }
}

// Each parsed GLB owns its image buffer. dispose() frees WebGL textures but
// an ImageBitmap also has CPU storage that survives until garbage collection.
function releaseModel(root:T.Group){
 const images=new Set<ImageBitmap>()
 if(typeof ImageBitmap!=='undefined'&&!T.Cache.enabled){
  root.traverse(node=>{
   if(!(node instanceof T.Mesh))return
   for(const m of Array.isArray(node.material)?node.material:[node.material]){
    for(const t of Object.values(m)){
     if(t instanceof T.Texture&&t.image instanceof ImageBitmap)images.add(t.image)
    }
   }
  })
 }
 disposeDetail(root)
 for(const image of images)image.close()
}

// Registered before the city is built. The streaming street renderer refreshes
// each slot in place when the original cell changes its own detail level.
export function heritageSlots(scene:T.Scene){
 const streets=new Map<string,string>()
 for(const p of catalogue){
  if(p.building)streets.set(p.building,p.id)
  for(const id of p.buildings??[])streets.set(id,p.id)
 }
 // County geometry is built from the same source with or without this visual layer.
 scene.userData.heritageStreets=streets
 return new Map<string,T.Mesh[]>(catalogue.map(p=>[p.id,[]]))
}
// Surveys omitted from the low-detail world need a simple persistent silhouette,
// a ground footprint and a reservation against future procedural infill.
function isBanyan(p:Site){return p.id.startsWith('ziyun-fig-')||p.id==='jieguan-ficus'}
export function reserveMonuments(scene:T.Scene,slots:Map<string,T.Mesh[]>,bounds:Bounds){
 const lots:House[]=[]
 for(const p of catalogue){
  if(p.masonry){
   const q=new Pen(),datum=monumentBase(p),c=Math.cos(p.angle),s=Math.sin(p.angle)
   for(const [u,v,w,d,a,h] of p.masonry){
    const x=p.x+u*c-v*s,z=p.z+u*s+v*c,angle=p.angle+a
    lots.push([x,z,w,d,angle,h])
    bounds.add(x,z,w,d,angle,h)
    q.at(x,z,angle,datum)
    if(isBanyan(p)){
     q.cyl(0,h*.62,0,w*.17,w*.38,h*1.3,0x6a5340,7)
     continue
    }
    const spiral=p.id==='donghai-spiral'
    q.box(0,h*.46,0,w,h*.96,d,spiral?0xbe2a24:0xa39b8c)
    q.box(0,h*.952,0,w+.1,.52,d+.07,spiral?0xe13827:0xb7ae9c)
   }
   if(p.id==='motian-wheel'){
    q.at(p.x,p.z,p.angle,datum)
    wheelOutline(q)
   }else for(const [u,v,w,d,a,h] of p.lintels??[]){
    q.at(p.x+u*c-v*s,p.z+u*s+v*c,p.angle+a,datum)
    if(isBanyan(p)){
     const r=p.height
     q.ball(0,r*.688,0,r*.446,r*.31,r*.44,0x486237,1)
     for(let i=0;i<5;i++){
      const t=i*Math.PI*.4+s
      q.ball(Math.cos(t)*r*.283,r*(.515+i*.045),Math.sin(t)*r*.283,r*.242,r*.193,r*.26,i%2?0x547340:0x375531,1)
     }
     continue
    }
    const underside=p.id==='seamuseum-sails'?10.31:h-1.337
    q.box(0,(h+underside)*.5,0,w,h-underside,d,0xb9ae99)
   }
   for(const [centre,a,b,w,h,end,next=centre] of p.walks??[]){
    const parts=Math.max(1,Math.ceil(Math.abs(h-end)*3),Math.ceil(Math.abs(centre-next)))
    for(let j=0;j<parts;j++){
     const u=centre+(next-centre)*(j+.5)/parts
     const v=a+(b-a)*(j+.5)/parts
     const t=h+(end-h)*(j+.5)/parts
     q.at(p.x+u*c-v*s,p.z+u*s+v*c,p.angle,datum)
     q.box(0,t-.193,0,w,.377,(b-a)/parts+.013,0xbeb4a0)
    }
   }
   const original=q.finish()
   original.name=p.label+' · 轮廓'
   slots.get(p.id)?.push(...original.children as T.Mesh[])
   scene.add(original)
   continue
  }
  if(!p.footprint)continue
  const {width:w,depth:d}=p.footprint
  const h=p.height,a=p.angle
  lots.push([p.x,p.z,w,d,a,h])
  const gap=p.footprint.gap??0
  const q=new Pen()
  q.at(p.x,p.z,a,monumentBase(p))
  const width=gap?(w-gap)*.5:w
  for(const offset of gap?[-(w+gap)*.25,(w+gap)*.25]:[0]){
   bounds.add(p.x+Math.cos(a)*offset,p.z+Math.sin(a)*offset,width,d,a,h)
   if(p.id==='liusheng'){
    q.cyl(0,.66,0,9.76,10.33,2.69,0xa99584,8)
    for(let i=0;i<5;i++){
     const r=7.76-.599*i
     q.cyl(0,4.422+5.31*i,0,r-.08,r,4.91,0x9b907c,8)
     q.cyl(0,6.938+5.31*i,0,r-.61,r+1.65,1.187,0x807569,8)
    }
    q.cyl(0,29.39,0,1.39,6.17,2.87,0x746960,8)
    q.cyl(0,33.324,0,.129,1.418,5.449,0x897966,8)
    continue
   }
   if(p.id==='wanshou'){
    q.cyl(0,1.72,0,7.87,8.84,4.14,0xa39887,8)
    q.cyl(0,4.33,0,5.07,9.1,1.42,0x817b70,8)
    for(let i=0;i<4;i++){
     const r=5.28-.645*i
     q.cyl(0,6.39+i*3.536,0,r-.09,r,3.17,0xa69b88,8)
     q.cyl(0,8.17+i*3.536,0,r-.77,r+.84,1.02,0x897d72,8)
    }
    q.cyl(0,20.25,0,.66,3.4,1.51,0x817b70,8)
    q.cyl(0,21.74,0,.089,.825,2.27,0xaca08f,8)
    continue
   }
   if(p.id==='ruiguang'){
    q.cyl(0,.33,0,3.17,3.71,.763,0xb3aaa0,6)
    for(let i=0;i<5;i++){
     const r=2.98-i*.283
     q.cyl(0,2.394+i*3.425,0,r-.14,r,3.442,0xe4dfd2,6)
     q.cyl(0,3.893+i*3.425,0,r-.31,r+.55,.557,0xc5c5bd,6)
    }
    q.cyl(0,18.186,0,.409,1.452,1.225,0xe2dfcd,6)
    q.ball(0,19.129,0,.681,.696,.681,0xe2dfcd)
    q.ball(0,20.024,0,.39,.514,.39,0xe2dfcd)
    continue
   }
   if(w<3){
    q.cyl(0,.39,0,w*.42,w*.5,.794,0xb6ab98,8)
    q.cyl(0,h*.478,0,w*.124,w*.19,h*.751,0xa09481,8)
    q.cyl(0,h*.843,0,.052,w*.302,h*.29,0xbcb29e,8)
    continue
   }
   q.box(offset,.47,0,width,.96,d,0xb6ab98)
   q.box(offset,h*.248,0,width*.93,h*.481,d*.82,0x984335)
  }
  if(['wanshou','liusheng','ruiguang'].includes(p.id))continue
  if(w>=3)for(const sign of [-1,1]){
   q.box(0,h*.51,d*.223*sign,w+1.72,.48,d*.59,0xac552f,.296*sign)
   q.box(0,h*.777,d*.19*sign,w*.869,.44,d*.493,0xab4a28,.47*sign)
  }
  if(w>=3)q.box(0,h*.61,0,w*.731,h*.285,d*.588,0x8e3729)
  const base=q.finish()
  base.name=p.label+' · 轮廓'
  slots.get(p.id)?.push(...base.children as T.Mesh[])
  scene.add(base)
 }
 return lots
}
// The authored dials are set to 10:10. Reparent the eight individual hand
// meshes around the dial axes after GLB decompression, keeping their original
// transform, including any scale introduced by position quantization.
function bindDials(model:T.Group,center:number){
 const hands:{node:T.Mesh,normal:T.Vector3,minute:boolean}[]=[]
 model.traverse(node=>{
  if(!(node instanceof T.Mesh)||Array.isArray(node.material))return
  const match=/^clockArm([HM])([0-3])/.exec(node.material.name)
  if(!match)return
  const a=Number(match[2])*Math.PI/2
  hands.push({node,normal:new T.Vector3(Math.sin(a),0,Math.cos(a)),minute:match[1]==='M'})
 })
 const pivots=hands.map(({node,normal,minute})=>{
  const pivot=new T.Group()
  pivot.position.y=center
  model.add(pivot)
  pivot.attach(node)
  return {pivot,normal,minute}
 })
 return (hour:number)=>{
  for(const {pivot,normal,minute} of pivots){
   const angle=minute?Math.PI/3-2*Math.PI*(hour%1):-11*Math.PI/36-Math.PI*hour/6
   pivot.quaternion.setFromAxisAngle(normal,angle)
  }
 }
}
type State={site:Site,wheel?:ReturnType<typeof animateWheel>,dials?:(hour:number)=>void,datum:number,base:T.Object3D[],regional:boolean,legacy?:boolean,anchor?:T.Object3D,object?:T.Group,level:number,job?:AbortController,goal:number,retry:number}
const suffix=['','-mid','-far']
function elevation(s:State){
 return s.anchor?.position.y??(s.regional&&!s.legacy?s.datum:0)
}
function distance(p:Site,eye:T.Vector3,datum:number){
 const x=eye.x-p.x,z=eye.z-p.z
 const c=Math.cos(p.angle),s=Math.sin(p.angle)
 let u=x*c+z*s,v=z*c-x*s
 if(p.id==='motian-mall'){
  u-=T.MathUtils.clamp(u,-86,86)
  v-=T.MathUtils.clamp(v,-52,56)
 }else if(p.id.startsWith('motian-screen-')||p.id.startsWith('motian-walk-')){
  v-=T.MathUtils.clamp(v,-133,133)
  u-=T.MathUtils.clamp(u,-12,12)
 }
 const dy=eye.y-datum
 // The visitor can already be standing on a ramp or span hundreds of
 // metres away from the centre of the same model.
 if(p.masonry&&p.id.startsWith('chongwu-wall')){
  let closest=Infinity
  for(const [a,b,w,d,rotation] of p.masonry){
   const dx=x-a,dz=z-b,c=Math.cos(rotation),s=Math.sin(rotation)
   const du=Math.max(0,Math.abs(dx*c+dz*s)-w*.5)
   const dv=Math.max(0,Math.abs(dz*c-dx*s)-d*.5)
   closest=Math.min(closest,du*du+dv*dv)
  }
  return Math.sqrt(closest+(dy-T.MathUtils.clamp(dy,0,p.height))**2)
 }
 if(p.id.startsWith('donghai-')&&!p.masonry){
  const long=p.id==='donghai-science'||p.id==='donghai-theatre'
  const w=long?64:33,h=long?30:56
  u-=T.MathUtils.clamp(u,-w,w)
  v-=T.MathUtils.clamp(v,-h,h)
 }
 if(p.id.startsWith('quanzhoudong-')||p.id.startsWith('quangang-')){
  const hall=p.id.endsWith('-hall'),bridge=p.id.endsWith('-bridge')
  const half=hall?89:bridge?24:226
  const depth=hall?40:bridge?27:p.id.endsWith('-deck')?33:7
  u-=T.MathUtils.clamp(u,-half,half)
  v-=T.MathUtils.clamp(v,-depth,depth)
 }
 if(p.id.startsWith('quanzhounan-')){
  const hall=p.id==='quanzhounan-hall'
  u-=T.MathUtils.clamp(u,hall?-114:-225,hall?114:225)
  const halfDepth=hall?42:p.id.endsWith('deck')?38:6
  v-=T.MathUtils.clamp(v,-halfDepth,halfDepth)
 }
 if(p.id==='quanzhou-station'){
  u-=T.MathUtils.clamp(u,-76,76)
  v-=T.MathUtils.clamp(v,-17,17)
 }
 if(p.id.startsWith('jjsport-')){
  const [rx,rz]=p.id==='jjsport-arena'?[75,98]:p.id==='jjsport-swim'?[65,80]:p.id==='jjsport-podium'?[136,251]:p.id.startsWith('jjsport-lodge')?[20,119]:[43,53]
  u-=T.MathUtils.clamp(u,-rx,rx)
  v-=T.MathUtils.clamp(v,-rz,rz)
 }
 if(p.id.startsWith('qingyang-')){
  const [w,d]=p.id==='qingyang-pitch'?[50,94]:p.id.endsWith('stand')?[43,22]:p.id.endsWith('-end')?[77,44]:[40,42]
  u-=T.MathUtils.clamp(u,-w,w)
  v-=T.MathUtils.clamp(v,-d,d)
 }
 if(p.id==='strait-field'){
  u-=T.MathUtils.clamp(u,-50,50)
  v-=T.MathUtils.clamp(v,-93,93)
 }
 if(p.id.startsWith('arena-')){
  const deck=p.id==='arena-field',end=p.id==='arena-north'||p.id==='arena-south'
  u-=T.MathUtils.clamp(u,deck?-50:end?-65:-18,deck?50:end?65:18)
  v-=T.MathUtils.clamp(v,deck?-91:end?-28:-53,deck?91:end?28:53)
 }
 if(p.id.startsWith('shihu-')&&p.walks){
  let nearest=Infinity
  for(const [x,a,b,w,start,end,next=x] of p.walks){
   const q=T.MathUtils.clamp(v,a,b),t=(q-a)/(b-a)
   nearest=Math.min(nearest,Math.hypot(Math.max(0,Math.abs(u-x-(next-x)*t)-w*.5),v-q,dy-start-(end-start)*t))
  }
  return nearest
 }
 if(p.id==='luoyang-bridge')v-=T.MathUtils.clamp(v,-365.77,365.77)
 if(p.id==='mintai-body'){
  u-=T.MathUtils.clamp(u,-55,55)
  v-=T.MathUtils.clamp(v,-68,68)
 }
 if(p.id==='qzm-main'||p.id==='qzm-rear'){
  u-=T.MathUtils.clamp(u,-52,52)
  v-=p.id==='qzm-main'?T.MathUtils.clamp(v,5,61):T.MathUtils.clamp(v,-54,-11)
 }
 return Math.hypot(u,v,dy-T.MathUtils.clamp(dy,0,p.height))
}
function desired(d:number,last:number){
 if(d<(last===0?90:80))return 0
 if(d<(last===1?268:250))return 1
 if(d<(last===2?930:850))return 2
 return -1
}
export function heritage(scene:T.Scene,quarter:T.Scene,parts:Map<string,T.Mesh[]>,invalidate:()=>void){
 const night={value:0},skySeconds={value:0}
 let dialHour=0
 const active:State[]=catalogue.flatMap(site=>{
  const base=parts.get(site.id)
  if(!base)return []
  return [{site,base,datum:monumentBase(site),regional:!!(site.footprint||site.masonry),level:-1,goal:-1,retry:0}]
 })
 // County cells are swapped as complete groups, including all their place
 // models. Subscribe once to cell changes instead of searching the scene per frame.
 const byId=new Map(active.map(s=>[s.site.id,s]))
 const bindings=new WeakMap<T.Object3D,Array<{s:State,node:T.Object3D}>>()
 function attach({child,target}: {child:T.Object3D,target?:T.Object3D}){
  for(const place of child.children){
   if(!place.userData.placeId&&!place.userData.heritagePart)continue
   for(const node of place.userData.heritagePart?[place]:place.children){
    const s=byId.get(node.userData.heritagePart)
    if(!s)continue
    if(target!==quarter)s.regional=true
    s.legacy=target===scene||target===quarter
    if(place.userData.placeId)s.anchor=place
    s.base.push(node)
    if(s.object)node.visible=false
    if(!bindings.has(child))bindings.set(child,[])
    bindings.get(child)!.push({s,node})
   }
  }
 }
 function detach({child}: {child:T.Object3D}){
  for(const {s,node} of bindings.get(child)??[]){
   const index=s.base.indexOf(node)
   if(index>=0)s.base.splice(index,1)
   if(!s.base.length)s.anchor=undefined
   node.visible=true
  }
  bindings.delete(child)
 }
 scene.addEventListener('childadded',attach)
 scene.addEventListener('childremoved',detach)
 quarter.addEventListener('childadded',attach)
 quarter.addEventListener('childremoved',detach)
 for(const child of quarter.children)attach({child,target:quarter})
 const mountain=scene.children.find(g=>g.name==='清源山 · 山林与古迹')
 mountain?.addEventListener('childadded',attach)
 mountain?.addEventListener('childremoved',detach)
 for(const child of mountain?.children??[])attach({child})
 const county=scene.children.find(g=>g.name==='泉州 · 百镇漫游')
 county?.addEventListener('childadded',attach)
 county?.addEventListener('childremoved',detach)
 for(const child of county?.children??[])attach({child})
 let loading=0
 function release(s:State){
  if(s.object){
   s.wheel?.dispose()
   s.wheel=undefined
   s.object.removeFromParent()
   releaseModel(s.object)
   s.object=undefined
   s.dials=undefined
  }
  s.level=-1
  for(const node of s.base)node.visible=true
 }
 async function prepare(s:State,goal:number){
  const task=new AbortController()
  s.job=task
  loading++
  try{
   const model=await loadLandmark(s.site.id+suffix[goal],task.signal)
   if(task.signal.aborted||s.goal!==goal){releaseModel(model);return}
   model.position.set(s.site.x,elevation(s),s.site.z)
   model.rotation.y=-s.site.angle
   model.name=s.site.label+' · LOD'+goal
   const materials=new Set<T.MeshStandardMaterial>()
   model.traverse(child=>{
    if(child instanceof T.Mesh){
     child.castShadow=goal!==2
     child.receiveShadow=goal!==2
     const mat=child.material
     if(mat instanceof T.MeshStandardMaterial&&!materials.has(mat)){
      materials.add(mat)
      if(/^qzCeiling/.test(mat.name)){
       canopyLights(mat,model,night,skySeconds)
       return
      }
      // A warm grazing light at the base and cornice of each storey.
      mat.onBeforeCompile=shader=>{
       shader.uniforms.qzDusk=night
       shader.uniforms.qzOrigin={get value(){return model.position.y}}
       shader.uniforms.qzBand={value:s.site.height>35?s.site.height*.1545:3.63}
       shader.uniforms.qzGlow={value:/lantern|opal/i.test(mat.name)?1.22:/gold|glasslit/i.test(mat.name) ? .34 : 0}
       shader.vertexShader='uniform float qzOrigin; varying float qzY;\n'+shader.vertexShader.replace('#include <project_vertex>',
        '#include <project_vertex>\nqzY=(modelMatrix*vec4(transformed,1.)).y-qzOrigin;')
       shader.fragmentShader='varying float qzY; uniform float qzDusk, qzBand, qzGlow;\n'+
        shader.fragmentShader.replace('#include <emissivemap_fragment>',`
         #include <emissivemap_fragment>
         float lampBand=fract((qzY-.86)/qzBand);
         float lampWash=.065+.192*pow(.5+.5*cos(lampBand*6.2831853),4.);
         totalEmissiveRadiance+=qzDusk*vec3(1.,.608,.326)*diffuseColor.rgb*(lampWash+qzGlow);
        `)
      }
      mat.customProgramCacheKey=()=> 'qz-heritage-evening'
     }
    }
   })
   release(s)
   if(s.site.id==='motian-wheel')s.wheel=animateWheel(model)
   const center=s.site.id==='bagua-clock'?4.672:s.site.id==='xinhu-dial'?13.724:undefined
   if(center!==undefined){
    s.dials=bindDials(model,center)
    s.dials(dialHour)
   }
   scene.add(model)
   s.object=model
   s.level=goal
   for(const node of s.base)node.visible=false
  }catch(error){
   if(!task.signal.aborted){
    s.retry=performance.now()+15000
    console.warn(s.site.label+' 保留现有建筑',error)
   }
  }finally{
   if(s.job===task)s.job=undefined
   loading--
   invalidate()
  }
 }
 function update(eye:T.Vector3,hour:number){
  skySeconds.value=performance.now()*.001
  dialHour=hour
  night.value=T.MathUtils.clamp(.44-3.4*Math.sin((hour-6)*Math.PI/12),0,1)
  const queue:{s:State,d:number}[]=[]
  for(const s of active){
   const p=s.site
   if(!s.base.length&&!s.object&&!s.job&&s.goal<0)continue
   const d=distance(p,eye,elevation(s))
   const street=p.id.startsWith('front-')
   const small=p.id==='xiaoxicheng'||p.id==='tianhou-burner'||(p.id.startsWith('xunpu-')&&p.id!=='xunpu-shunji')||p.id==='chengtian-pillar'
   // A city block has many small facades. Keep the stock silhouettes
   // beyond the next intersection instead of decoding the whole street.
   const goal=!(quarter.visible||s.regional)||!s.base.length ? -1 :
    p.id==='motian-wheel'||p.id==='motian-support'?desired(d*.44,s.level):
    street ? (d<(s.level===0?35:30)?0:d<(s.level===1?66:58)?1:d<(s.level===2?111:96)?2:-1) :
    desired(isBanyan(p)?d*3.8:small||p.id.startsWith('ziyun-pillar-')||p.id.startsWith('ziyun-stupa-')||p.id.startsWith('ziyun-box-')?d*2.2:d,s.level)
   if(s.object){
    if(s.anchor)s.object.position.y=s.anchor.position.y
    s.dials?.(hour)
    s.wheel?.step(performance.now())
    for(const node of s.base)node.visible=false
   }
   if(s.goal!==goal){
    s.job?.abort()
    s.goal=goal
    s.retry=0
   }
   if(goal<0){if(s.object)release(s)}
   else if(s.level!==goal&&!s.job&&performance.now()>=s.retry)queue.push({s,d})
  }
  for(const {s} of queue.sort((a,b)=>a.d-b.d)){
   if(loading>=2)break
   void prepare(s,s.goal)
  }
 }
 return {update,dispose(){
  scene.removeEventListener('childadded',attach)
  scene.removeEventListener('childremoved',detach)
  quarter.removeEventListener('childadded',attach)
  quarter.removeEventListener('childremoved',detach)
  mountain?.removeEventListener('childadded',attach)
  mountain?.removeEventListener('childremoved',detach)
  county?.removeEventListener('childadded',attach)
  county?.removeEventListener('childremoved',detach)
  for(const s of active){s.job?.abort();release(s)}
 }}
}
