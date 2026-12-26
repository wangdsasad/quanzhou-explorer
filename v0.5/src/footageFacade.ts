import {Pen,type Pair} from './geometry'
import {footageBuildings,footageForBuilding,type FootageBuilding} from '../expansion/footage/index'
import {profileFor,drawProfile,retailSpan} from './footageProfiles'
import {stand,pool} from './footageStands'

type Face={edge:number,x:number,z:number,yaw:number,width:number,part?:number}
type Body={id:string,x:number,z:number,w:number,d:number,h:number,yaw:number,floors?:number,bays?:number,door?:unknown}
type View={at:[number,number,number],target:[number,number,number]}
type Applied={id:string,streetId:string,frameIds:string[],applied:string[],pending:string[],face:Face,view:View,lod:number}
const drawn=new Map<string,Applied>(),rejected=new Map<string,string>()
const planned=new Map<string,{face:Face,view:View,profile:string,scope:string,alternate?:View}>()
const value=(row:FootageBuilding,key:string)=>row.params[key]?.value
export function footageColor(row:FootageBuilding,key:string,fallback:number){
  const v=value(row,key)
  return typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?parseInt(v.slice(1),16):fallback
}
function pending(id:string,reason:string){rejected.set(id,reason);return undefined}
export function recordFootage(row:FootageBuilding,keys:string[],face:Face,view:View,lod:number){
  const id=row.buildingId,old=drawn.get(id)
  if(old&&old.lod<lod)return
  const all=Object.keys(row.params),applied=all.filter(k=>keys.includes(k))
  if(!applied.length)return
  rejected.delete(id)
  drawn.set(id,{id,streetId:row.streetId,frameIds:row.frameIds,applied,pending:all.filter(k=>!applied.includes(k)),face,view,lod})
}
// Diagnostics never move the camera, request cells or force a model to LOD 0.
// A reference becomes "drawn" only after the corresponding renderer emitted it.
const snapshot=(r:FootageBuilding)=>({buildingId:r.buildingId,streetId:r.streetId,params:r.params,
  status:drawn.has(r.buildingId)?'drawn':rejected.get(r.buildingId)??'not-streamed',...planned.get(r.buildingId),...drawn.get(r.buildingId)})
if(typeof window!=='undefined')Object.assign(window,{quanzhouFootage3D:Object.freeze({
  summary:()=>({verified:footageBuildings.length,drawn:drawn.size,near:[...drawn.values()].filter(b=>b.lod===0).length,
    fields:[...drawn.values()].reduce((n,b)=>n+b.applied.length,0)}),
  rows:()=>structuredClone(footageBuildings.map(snapshot)),
  camera:(id:string)=>structuredClone(drawn.get(id)?.view??planned.get(id)?.view),
  building:(id:string)=>{const row=footageForBuilding(id);return row?structuredClone(snapshot(row)):undefined}
})})

function selectFace(row:FootageBuilding,b:Body,ring?:Pair[],suggested?:number,override?:number):Face|undefined{
  const {x,z,w,d,yaw}=b,s=Math.sin(yaw),c=Math.cos(yaw)
  if(!ring)ring=([[-1,-1],[1,-1],[1,1],[-1,1]] as Pair[]).map(([i,j])=>[x+i*w*c/2+j*d*s/2,z-i*w*s/2+j*d*c/2])
  const sign=Math.sign(ring.reduce((n,[a,b],i)=>n+(a-x)*(ring![(i+1)%ring!.length][1]-z)-(b-z)*(ring![(i+1)%ring!.length][0]-x),0))
  if(!sign)return
  const explicit=override??(row.face&&'edge'in row.face?row.face.edge:undefined)
  const toward=row.face&&'toward'in row.face?row.face.toward:Array.isArray(b.door)?b.door:undefined
  let best=Infinity,face:Face|undefined
  for(let i=0;i<ring.length;i++){
    if(explicit!==undefined&&i!==explicit)continue
    const [a,k]=ring[i],[u,v]=ring[(i+1)%ring.length],n=Math.hypot(u-a,v-k)
    if(n<1.15)continue
    const nx=sign*(v-k)/n,nz=-sign*(u-a)/n,mx=(a+u)/2,mz=(v+k)/2
    let score=0
    if(explicit===undefined){
      if(toward){
        const dx=toward[0]-mx,dz=toward[1]-mz,depth=dx*nx+dz*nz
        if(depth<.001)continue
        score=depth+Math.max(0,Math.abs(dx*nz-dz*nx)-n/2)*3
      }else if(suggested!==undefined)score=i===suggested?0:Infinity
      else score=(1-nx*s-nz*c)*1000+Math.abs(n-w)*.01
    }
    if(score<best){best=score;face={edge:i,x:mx,z:mz,yaw:Math.atan2(nx,nz),width:n}}
  }
  return face
}

export function prepareFootage(b:Body,ring?:Pair[],suggested?:number,verified?:{part:number,edge:number,i:number}){
  const row=footageForBuilding(b.id)
  if(!row)return
  const face=selectFace(row,b,ring,suggested,verified?.edge)
  if(!face)return pending(b.id,'unresolved-face')
  if(verified)face.part=verified.part
  const {x,z,width,yaw}=face,normalX=Math.sin(yaw),normalZ=Math.cos(yaw)
  const profile=profileFor(b.id),partial=retailSpan(profile)
  const [lo,hi]=row.span??partial??[0,1],span=width*(hi-lo)-.14,mid=width*((hi+lo)/2-.5)
  if(span<.92)return pending(b.id,'insufficient-width')
  const {h}=b,number=(key:string,fallback:number)=>{const v=value(row,key);return typeof v==='number'?v:fallback}
  const array=(key:string)=>{const v=value(row,key);return Array.isArray(v)?v:undefined}
  const floors=number('floors',Math.max(1,Math.round(b.floors??h/3.5)))
  const groundH=floors>1?h*number('groundRatio',1/floors):h
  const floorH=floors>1?(h-groundH)/(floors-1):h
  const ratios=array('bayWidths'),centers=array('windowCenters')
  const bays=number('bays',ratios?.length??Math.max(1,Math.round(b.bays??span/4)))
  const cols=number('windowColumns',centers?.length??bays)
  const panes=number('panes',2),rows=number('windowRows',1)
  if(Math.min(groundH,floorH)<1.65||floors>65||span/bays<.6||span/cols<.39||panes>16||rows>12||
    ratios&&ratios.length!==bays||centers&&centers.length!==cols)return pending(b.id,'conflicting-dimensions')
  const keys=Object.keys(row.params),has=(...names:string[])=>names.some(k=>keys.includes(k))
  const upper=has('floors','windowColumns','windowCenters','panes','windowRows','windowWidthRatio','windowHeightRatio','glass','groundRatio')
  const ground=has('ground','bays','bayWidths','doorColor')
  const cx=x+mid*normalZ,cz=z-mid*normalX,dist=Math.max(4,Math.min(42,Math.max(span*.85,h*.92)))
  function camera(depth:number,eye:number,height:number,offset=0,shift=0):View{
    return {at:[cx+normalX*depth+(offset+shift)*normalZ,eye,cz+normalZ*depth-(offset+shift)*normalX],
      target:[cx+offset*normalZ,height,cz-offset*normalX]}
  }
  let view=camera(dist,Math.min(h*.6,9),h*.48),alternate:View|undefined
  if(profile==='east')view=camera(14.2,3.15,3.42,0,-.95)
  if(profile==='wing')view=camera(7.7,2.9,3.35)
  if(profile==='market'){view=camera(95,55,16.38,span*.456,77);alternate=camera(37,14,11,span*.305,9)}
  if(profile==='arches')view=camera(9.4,4.9,5.13)
  if(profile==='tower')view=camera(10.87,5.428,4.149,.096,6.417)
  if(profile==='textile'){view=camera(58,10.7,3.38);alternate=camera(151,48,3.51)}
  if(profile==='grey')view=camera(21,6.2,h*.64)
  if(profile==='curtain')view=camera(89,h*.813,h*.505,0,48)
  if(profile==='temple'){
    view=camera(13.78,h+4.86,h+.667,-.067,-1.09)
    alternate=camera(6.85,h+2.57,h+1.11,-span*.413,-.79)
  }
  if(profile==='mall')view=camera(Math.min(38,span*.603),5.3,3.22,0,-4)
  if(profile==='station')view=camera(14,4.5,h-1.96)
  if(profile==='church'){view=camera(16.8,16,11.3,span*.21,-8);view.target[0]-=normalX*4;view.target[2]-=normalZ*4}
  if(profile==='trade')view=camera(5.21,32.6,27.31,span*.192,13.83)
  if(profile==='yun')view=camera(60,31,25,0,-6)
  if(profile==='mosque')view=camera(8.45,2.8,3.53)
  if(profile.startsWith('hall'))view=camera(Math.min(62,span*.66),18,8.1,0,span*.181)
  if(profile==='hallScience')view=camera(49,15,7.1,span*.031,-21)
  if(profile==='hallWorkers')view=camera(26,13,7,0,7)
  if(profile==='textile'&&verified){
    view={at:[3640,15.8,7832],target:[3744,7.45,7834]}
    alternate={at:[3516,42,7832],target:[3744,9.3,7834]}
  }
  if(profile==='railway')view=camera(33,12.27,7.94,0,8)
  if(profile==='academy')view=camera(19,6.84,4.38,0,-4)
  if(profile==='bank')view=camera(7.69,2.63,2.02,0,-1.6)
  if(profile==='zhuangfu')view=camera(3.747,1.86,2.12,.651,3.146)
  if(profile==='eastStop')view=camera(7.863,2.527,2.054,0,3.85)
  if(profile==='eastArcade')view=camera(10.55,3.571,3.226,0,-3.202)
  if(profile==='eastSill')view=camera(5.394,5.185,5.127,0,.726)
  if(profile==='tongyuan2022')view=camera(11.916,5.685,4.993,-span*.212,-2.74)
  if(profile==='southCourt')view=camera(13.14,8.31,5.107,0,-4.263)
  if(profile==='northCourt')view=camera(12.414,6.421,5.2,0,2.876)
  if(profile==='pondCourt')view=camera(16.398,8.68,4.839,0,-3.346)
  if(profile==='swim')view={at:[b.x+37,45,b.z+61],target:[b.x,h+4,b.z]}
  if(profile==='taihe')view=camera(14,3.79,2.08,0,2)
  if(profile==='quanxin')view=camera(7.42,4.2,4.31,0,1.1)
  if(profile==='fuHouse')view=camera(9.54,2.34,3.975,.459,4.48)
  if(profile==='prayer')view=camera(13.6,5.261,4.44,0,-3.59)
  if(profile==='mingshan')view=camera(9.67,3.102,3.217,0,1.447)
  if(profile==='eastPavilion')view=camera(10.34,10.27,8.131,0,1.61)
  if(profile==='westPavilion')view=camera(6.82,12.256,11.71,0,-1.42)
  if(profile.startsWith('school'))view=camera(Math.min(span*.537,31),h+10.44,h*.831,0,4.38)
  if(profile==='schoolGym')view=camera(21,h+24.4,h+2.119,0,7.6)
  if(profile==='schoolBlue')view=camera(27,h+4.23,h*.613,0,2.2)
  if(profile==='office'||profile==='officeEnd')view=camera(42,12,4.88,0,14)
  if(profile==='opera')view=camera(10.84,9.38,5.15,0,4)
  if(profile==='southStand')view=camera(22,10,4.9,0,-13)
  if(profile==='eastStand')view=camera(22.2,16.2,5.96,0,-15)
  if(profile==='westStand')view=camera(26,10.61,6.39,0,19.6)
  if(!verified?.i)planned.set(b.id,{face,view,alternate,profile,scope:row.note??''})
  const gateway=(u:number,y:number)=>{
    view=camera(5.05,1.93,y,u)
    planned.set(b.id,{face,view,profile:'gateway',scope:row.note??''})
    return view
  }
  const overlay=(p:Pen,lod:number,wall:number,trim:number,options:{upper:boolean,ground:boolean,roof?:boolean,door?:number,reserve?:number,topOnly?:number})=>{
    if(lod>1)return
    const detail=lod===0,clip=span/2,applied:string[]=[]
    const color=(key:string,c:number)=>footageColor(row,key,c)
    const frame=color('trim',trim),glass=color('glass',0x54767c),plaster=color('wall',wall)
    const material=value(row,'material'),base=value(row,'ground'),eave=value(row,'eave')
    p.at(cx,cz,-yaw)
    if(profile!=='generic'){
      if(profile.endsWith('Stand')&&verified?.i)return
      const keys=ring&&profile.endsWith('Stand')?stand(p,ring,profile,h,detail,color):
        ring&&profile==='swim'?pool(p,ring,h,color('roof',0xeeecf2)):
        drawProfile(p,profile,span,h,detail,color,number,array,verified?.i,material==='wood',ring)
      if(!verified?.i)recordFootage(row,keys,face,view,lod)
      return
    }
    const box=(u:number,y:number,d:number,w:number,t:number,depth:number,col:number)=>{
      const a=Math.max(-clip,u-w/2),b=Math.min(clip,u+w/2)
      if(b-a>.009&&y-t/2>=-.001&&y+t/2<h+.015)p.box((a+b)/2,y,d,b-a,t,depth,col)
    }
    const opening=(u:number,y:number,w:number,t:number,sub:number,sections:number)=>{
      if(w<.16||t<.24)return
      box(u,y,.046,w,t,.071,frame)
      box(u,y,.086,w-.105,t-.11,.027,glass)
      box(u,y-t/2,.086,w+.13,.071,.133,frame)
      if(!detail)return
      const line=Math.min(.044,.16*w/sub)
      for(let k=1;k<sub;k++)box(u+w*(k/sub-.5),y,.106,line,t-.06,.031,frame)
      for(let k=1;k<sections;k++)box(u,y+t*(k/sections-.5),.106,w-.04,.041,.031,frame)
    }
    if(options.roof&&!row.span)applied.push('roof')
    const top=options.topOnly??(options.ground?0:groundH)
    if(has('wall')&&top<h-.12){
      box(0,(top+h)/2,.004,span,h-top-.02,.009,plaster)
      applied.push('wall')
    }else if(!row.span&&options.roof)applied.push('wall')
    // Mortar courses and standing seams sit behind the glass and timber.
    if(material&&detail&&top<h-.2){
      const dark=(plaster&0xfefefe)>>>1
      const tint=(((dark&0xfcfcfc)>>>2)+(((plaster&0xf8f8f8)>>>3)*7))&0xffffff
      const pitch=material==='brick'?.155:material==='stone'?.47:material==='tile'?.29:material==='glass'?1.18:.84
      if(material==='glass')box(0,(top+h)/2,.014,span,h-top-.04,.009,glass)
      if(material!=='wood'&&material!=='metal'&&material!=='plaster'){
        for(let y=top+pitch,n=0;y<h-.08&&n<170;y+=pitch,n++)box(0,y,.021,span,.013,.011,tint)
      }
      if(!['plaster','brick','concrete'].includes(String(material))){
        const stride=material==='wood'?.165:material==='metal'?.28:pitch*1.72
        for(let x=-clip+stride,n=0;x<clip-.03&&n<130;x+=stride,n++)box(x,(top+h)/2,.024,.022,h-top-.04,.016,tint)
      }
      if(material==='plaster')box(0,(top+h)/2,.013,span,h-top-.04,.012,plaster)
      applied.push('material')
    }
    if(options.upper&&upper){
      const start=floors===1&&!ground&&options.ground?0:1
      const centersX=centers??Array.from({length:cols},(_,j)=>(j+.5)/cols)
      for(let f=start;f<floors;f++){
        const below=f===0?0:groundH+(f-1)*floorH
        if(f>0)box(0,below,.043,span,.082,.09,frame)
        for(let i=0;i<cols;i++){
          const at=centersX[i],step=Math.min(at-(centersX[i-1]??-at),(centersX[i+1]??2-at)-at)*span
          const ww=step*Math.min(.966,number('windowWidthRatio',Math.min(.64,1.68/step)))
          opening(span*(at-.5),below+floorH*.528,ww,floorH*Math.min(.86,number('windowHeightRatio',.52)),panes,rows)
        }
      }
      if(start<floors)applied.push('floors','windowColumns','windowCenters','windowWidthRatio','windowHeightRatio','glass','trim','groundRatio',...detail?['panes','windowRows']:[])
    }
    if(options.ground&&ground){
      const weights=ratios??Array.from({length:bays},()=>1),sum=weights.reduce((s,n)=>s+n,0)
      const post=Math.min(.24,span/bays*.11),head=Math.min(groundH*.8,3.9)
      const portal=options.door===undefined?undefined:options.door-mid
      let left=-clip
      for(const [j,weight] of weights.entries()){
        const w=span*weight/sum,u=left+w/2
        const reserve=options.reserve??.82
        const nearDoor=portal!==undefined&&Math.abs(portal-u)<w/2+reserve
        if(!nearDoor&&base!=='wall'&&base!=='columns'&&base!=='arcade'){
          if(base==='shutter'){
            box(u,head/2+.07,.052,w-post,.99*head,.072,frame)
            if(detail)for(let y=.18;y<head;y+=.152)box(u,y,.099,w-post,.028,.034,plaster)
          }else if(base==='door'||has('doorColor')){
            box(u,head/2+.046,.054,w-post,head,.072,color('doorColor',0x76513d))
            box(u,head/2,.099,.046,head-.1,.026,frame)
            for(const side of [-1,1])box(u+side*.09,head*.475,.134,.028,.29,.038,0xd7b37c)
          }else opening(u,head/2+.17,w-post-.064,head-.23,panes,rows)
        }
        for(const edge of j===0?[left,left+w]:[left+w]){
          if(portal!==undefined&&Math.abs(edge-portal)<reserve)continue
          box(edge,groundH/2,.087,post,groundH,.15,frame)
          box(edge,groundH-.185,.118,post+.13,.14,.17,plaster)
        }
        left+=w
      }
      box(0,groundH-.09,.075,span,.158,.141,frame)
      applied.push('ground','bays','bayWidths','trim')
      if(portal===undefined)applied.push('doorColor')
    }
    if(eave&&eave!=='none'){
      const wide=eave==='projecting'||eave==='tile'
      box(0,h-.134,.076,span,.149,.158,frame)
      box(0,h-.047,wide?.202:.108,span,.069,wide?.409:.212,plaster)
      if(eave==='tile'&&detail)for(let j=0;j<Math.min(120,span/.21);j++)box(-clip+.11+j*.21,h-.079,.25,.052,.074,.37,frame)
      applied.push('eave','trim')
    }
    const cap=value(row,'roofType')
    if(cap==='flat'||cap==='parapet'){
      const t=cap==='flat'?.095:Math.min(.5,h*.08)
      box(0,h-t/2,.074,span,t,.17,color('roof',frame))
      if(cap==='parapet')box(0,h-.046,.129,span,.087,.271,plaster)
      applied.push('roofType')
    }
    recordFootage(row,applied,face,view,lod)
  }
  return {row,face,profile,partial,ground,upper,floors,bays,overlay,gateway,color:(key:string,c:number)=>footageColor(row,key,c)}
}
export type SurveyFacade=NonNullable<ReturnType<typeof prepareFootage>>
