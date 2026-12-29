import * as T from 'three'
import source from './neighborhoods.json?raw'
import {tex} from './assets'

export type Plot={type:number,zone:number,x:number,z:number,w:number,d:number,a:number,seed:number}
type Region=[number,...number[][]]
type Index={v:number,zones:Region[],index:Record<number,number[]>,cells:Record<number,string>}
export const sector=(i:number,j:number)=>i*65536+j
export type Layers={surface:boolean,infill:boolean,garden:boolean,fixtures:boolean,meadow:boolean,trees:boolean}
export const layer=(t:number):keyof Layers=>t===0||t>=8&&t<=10?'surface':t<=2?'infill':t===4||t===6||t===11?'garden':'fixtures'
export function neighborhoodMap(scene:T.Scene,layers:Layers,extra?:Pick<Map<number,Plot[]>,'get'>){
 const table=JSON.parse(source) as Index
 if(table.v!==1)throw Error('街区索引版本不匹配')
 const cache=new Map<number,Plot[]>()
 function plots(i:number,j:number){
  const k=sector(i,j)
  const loaded=cache.get(k)
  if(loaded)return loaded
  const text=table.cells[k],out:Plot[]=[]
  if(text){
   const raw=atob(text),bytes=new Uint8Array(raw.length)
   for(let n=0;n<raw.length;n++)bytes[n]=raw.charCodeAt(n)
   const v=new DataView(bytes.buffer)
   for(let n=0;n<bytes.length;n+=14)out.push({type:bytes[n],zone:bytes[n+1],
    x:i*192+v.getUint16(n+2,true)*.1,z:j*192+v.getUint16(n+4,true)*.1,
    w:v.getUint16(n+6,true)*.01,d:v.getUint16(n+8,true)*.01,
    a:v.getInt16(n+10,true)*.0001,seed:v.getUint16(n+12,true)})
  }
  const addition=extra?.get(k)
  if(addition)out.push(...addition)
  if(cache.size>=56)cache.delete(cache.keys().next().value!)
  cache.set(k,out)
  return out
 }
 function visit(x:number,z:number,r:number,accept:(b:Plot)=>void){
  for(let i=Math.floor((x-r)/192);i<=Math.floor((x+r)/192);i++)
   for(let j=Math.floor((z-r)/192);j<=Math.floor((z+r)/192);j++)
    for(const p of plots(i,j))if(Math.abs(p.x-x)<=r&&Math.abs(p.z-z)<=r)accept(p)
 }
 // Paint into the land shader instead of stacking near-coplanar quads.
 // Roads, existing forecourts, all shorelines and the DEM keep their depth.
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=1024
 const ctx=canvas.getContext('2d')!,map=new T.CanvasTexture(canvas)
 map.flipY=false;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const origin=new T.Vector2(),enabled={value:0}
 const mat=scene.userData.landSurface as T.MeshLambertMaterial|undefined
 if(mat){
  const original=mat.onBeforeCompile
  mat.customProgramCacheKey=()=>'county-land-use-1'
  mat.onBeforeCompile=(s,r)=>{
   original.call(mat,s,r)
   Object.assign(s.uniforms,{qzCover:{value:map},qzCoverStart:{value:origin},qzCoverOn:enabled,
      qzPaving:{value:tex('concrete_pavers_02_Diffuse')},qzDirt:{value:tex('grey_plaster_Diffuse')}})
   s.fragmentShader='uniform vec2 qzCoverStart; uniform float qzCoverOn; uniform sampler2D qzCover,qzPaving,qzDirt;\n'+s.fragmentShader
    .replace('#include <alphamap_fragment>',`
      #include <alphamap_fragment>
      float coverZoom=max(qzCoverOn,1.);
      if(qzCoverOn>.0 && ld<161.*coverZoom){
        vec2 coord=(land.xz-qzCoverStart)/(384.*coverZoom);
        vec4 paint=texture2D(qzCover,coord);
        float edge=1.-smoothstep(120.,158.,ld/coverZoom);
        vec3 ground=paint.rgb;
        float hard=1.-smoothstep(.002,.021,ground.g-ground.r);
        float grit=texture2D(qzDirt,land.xz*.13).g;
        float paver=texture2D(qzPaving,land.xz/4.36).g;
        float patches=texture2D(qzDirt,land.xz*.024).r;
        float stone=mix(.8+grit*.56,.69+paver*.91,hard);
        float tufts=texture2D(qzDirt,land.xz*.78).r;
        // Change vegetation at the scale of verges, tufts and bare soil.
        // The paving sampler contributes only to mineral surfaces.
        float grassland=smoothstep(.001,.021,ground.g-ground.r);
        float streaks=sin(land.x*.35+sin(land.z*.12)*3.)*sin(land.z*.25+land.x*.04);
        ground*=clamp(stone*(.87+patches*.375),.64,1.29);
        ground=mix(ground,ground*vec3(.86,.92,.76)*(.84+tufts*.52+.13*streaks)+vec3(.034,.019,.006)*(streaks+1.),grassland);
        ground*=1.-landWet*.14;
        diffuseColor.rgb=mix(diffuseColor.rgb,ground,paint.a*edge);
      }
    `)
  }
  mat.needsUpdate=true
 }
 const regionColor=['','#90936f','#998f82','#b2a58e','#53734a','#93a45b','#7c9049','#b59670','#d2bf95','#998e7d','#8a916a']
 const base=['','#b99e8c','#929873','#aaa08d','#a49772','#acaa90','#99968b','#8f9069','#a69e8d']
 const paving=['','#b48a72','#bbb7a9','#c2b298','#c4b69f','#b6b2a4','#a5a39d','#b4a48b','#c1bda9']
 const edge=['','#877369','#8a8b7e','#9c8c78','#90826d','#8d8c7d','#767978','#837963','#8c887b']
 const paths=new Map<number,Path2D>()
 function boundary(id:number){
  let path=paths.get(id)
  if(path)return path
  path=new Path2D()
  const row=table.zones[id]
  for(let i=1;i<row.length;i++){
   const ring=row[i] as number[]
   path.moveTo(ring[0]/2,ring[1]/2)
   for(let k=2;k<ring.length;k+=2)path.lineTo(ring[k]/2,ring[k+1]/2)
   path.closePath()
  }
  if(paths.size>=240)paths.delete(paths.keys().next().value!)
  paths.set(id,path)
  return path
 }
 function regions(x:number,z:number,r:number,visit:(type:number,path:Path2D,id:number)=>void){
  const ids=new Set<number>()
  for(let i=Math.floor((x-r)/768);i<=Math.floor((x+r)/768);i++)
   for(let j=Math.floor((z-r)/768);j<=Math.floor((z+r)/768);j++)
    for(const id of table.index[sector(i,j)]??[])ids.add(id)
  for(const id of Array.from(ids).sort((a,b)=>a-b))visit(table.zones[id][0],boundary(id),id)
 }
 let scale=canvas.width/384
 function rect(c:string,x:number,z:number,w:number,d:number){
  ctx.fillStyle=c;ctx.fillRect(x-w/2,z-d/2,w,d)
 }
 function plot(p:Plot,under:boolean){
  const {w,d,zone:q,a,x,z,seed,type:t}=p
  if(!layers[layer(t)])return
  const c=Math.cos(a)*scale,s=Math.sin(a)*scale
  ctx.setTransform(c,s,-s,c,(x-origin.x)*scale,(z-origin.y)*scale)
  const side=q===6?5.5:q===2?4.3:q===3?2.7:1.75
  const apron=t===0?seed*.01:5
  if(t<=2){
   const back=q===6?10:q===2?7.5:5
   if(under){
    ctx.globalAlpha=.83
    rect(base[q],0,(apron-back)/2,w+side*2+3.1,d+apron+back+3)
    ctx.globalAlpha=1
    if(q===6||q===3)rect(edge[q],0,(apron-back)/2,w+side*2+.6,d+apron+back+.6)
    return
   }
   const flank=q===6?side:q===3?2.4:1.04
   rect(paving[q],0,(apron-flank)/2,w+flank*2,d+apron+flank*1.2)
   // Long setbacks have grass and shade beds on either side of a walk.
   if(q!==6&&q!==3&&apron>5){
    const strip=Math.max(1,(w-3.8)*.5)
    for(const j of [-1,1])rect(q===5?'#95996d':'#829059',j*(2.02+strip*.5),d/2+apron*.5+1.5,strip,apron-3.7)
   }
   rect(edge[q],0,-d/2-.7,w+.75,.34)
   if(t>0)rect('#b1a38e',0,d/2+2.43,2.45,5.15)
   if(q===6)for(let j=1;j<=Math.floor(w/4);j++)rect('#d1bf8c',j*4-w/2,d/2+apron*.46,.18,apron*.89)
   return
  }
  if(under)return
  if(t===11){
   rect('#8f9272',0,0,w+.68,d+.68)
   rect('#bfb9a6',0,0,w,d)
   rect('#c5bca9',0,d*.5+1.82,1.92,4.42)
   rect('#a59d86',0,-d*.5+.18,w-.24,.21)
   return
  }
  if(t>=8){
   rect(edge[q],0,0,w+.16,d+.55)
   rect(q===1?'#bc947e':q===6?'#96948c':q===7?'#b9aa8c':'#c1b9a9',0,0,w,d)
   return
  }
  if(t===4||t===6){
   rect('#888462',0,0,w+.56,d+.56)
   rect(t===4?'#78874e':'#936f4d',0,0,w,d)
   if(t===6)for(let j=-w*.5+.55;j<w*.5;j+=.93)rect('#7b9248',j,0,.57,d-.56)
  }else if(t===3||t===5){
   // Short apron between the open side of the shelter and its court.
   rect(t===5?'#a7a299':'#b2ab9c',0,d*.5+1.1,w+(t===5?1.4:.18),t===5?4.72:2.7)
   rect('#848078',0,0,w+.46,d+.46)
   rect('#a39f96',0,0,w,d)
  }else if(t===7)rect('#908871',0,0,w,d)
 }
 let lastX=Infinity,lastZ=Infinity,previousZoom=1
 function update(on:boolean,x:number,z:number,aerial=false){
  const zoom=aerial?2:1
  enabled.value=(on||aerial)&&layers.surface?zoom:0
  if(!mat||!enabled.value)return
  const u=Math.round(x/64)*64,v=Math.round(z/64)*64
  if(u===lastX&&v===lastZ&&previousZoom===zoom)return
  lastX=u;lastZ=v;previousZoom=zoom
  const radius=192*zoom
  scale=canvas.width/(radius*2)
  origin.set(u-radius,v-radius)
  ctx.resetTransform();ctx.clearRect(0,0,canvas.width,canvas.height)
  // Unclassified ground retains the DEM colour and a light, irregular
  // understory. The authored areas below erase even this texture.
  ctx.fillStyle='rgba(125,149,86,.30)';ctx.fillRect(0,0,canvas.width,canvas.height)
  function reset(){ctx.setTransform(scale,0,0,scale,-origin.x*scale,-origin.y*scale)}
  reset()
  const cuts:number[]=[]
  regions(u,v,radius,(type,path,id)=>{
   if(!type){cuts.push(id);return}
   ctx.fillStyle=regionColor[type];ctx.fill(path,'evenodd')
   if(type===5||type===6||type===7){
    ctx.save();ctx.clip(path,'evenodd')
    // Anchor bunds and orchard rows to a fixed world origin, even as
    // the local texture moves across the edge of a cell.
    const angle=(id%8-4)*.173,c=Math.cos(angle),s=Math.sin(angle)
    const a=Math.floor((u*c+v*s)/36)*36,b=Math.floor((v*c-u*s)/30)*30
    ctx.rotate(angle)
    for(let k=-9;k<=9;k++){
     rect(type===7?'#bd9e77':'#998b56',a+36*k,b,1.23,648)
     if(type!==7)for(let r=-10;r<=10;r++){
      rect(type===5?(Math.abs((r+b/30)*83+(k+a/36)*37+id)%3===1?'#a7ab61':'#889953'):'#728848',
       a+36*k+18,b+r*30,34.65,28.4)
     }
    }
    if(type!==7){
     ctx.globalAlpha=.29
     for(let k=-160;k<=160;k++)rect('#435f37',a+k*2.25,b,.4,652)
    }
    ctx.restore()
   }
  })
  const pads:Plot[]=[]
  visit(u,v,radius+60,p=>pads.push(p))
  for(const p of pads)plot(p,true)
  for(const p of pads)if(p.type<=2)plot(p,false)
  for(const p of pads)if(p.type>2&&(p.type<=7||p.type===11))plot(p,false)
  for(const p of pads)if(p.type>=8&&p.type<=10)plot(p,false)
  reset()
  ctx.globalCompositeOperation='destination-out'
  for(const id of cuts)ctx.fill(boundary(id),'evenodd')
  ctx.globalCompositeOperation='source-over'
  map.needsUpdate=true
 }
 return {visit,plots,regions,update,reset:()=>{lastX=Infinity}}
}
