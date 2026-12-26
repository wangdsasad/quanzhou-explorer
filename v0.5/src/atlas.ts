import {drawLayers,drawShipping,transport} from './explorerTransport'
import type {Area} from './area'
import type {Pair,Region} from './geometry'
import {sites} from './views'
import {worldBounds,type ExpansionPlace} from './expansion'
import {placesByTown,districtSpots,townSpots,type RegionSpot} from './explorerTowns'
import type {StreetCorridor} from './streets'
import {landmarkAnchors,range,sceneData,streetPaint} from './explorerScene'

type Mark={name:string,overviewName?:string,x:number,z:number,index:number,kind:'landmark'|'old'|'place'}
type DistrictBoundary={name:string,rings:Pair[][]}
type LabelRect={left:number,top:number,right:number,bottom:number}
const pi=Math.PI
export function atlas(area:Area,old:Region,go:(index:number)=>void,extra:ExpansionPlace[]=[],boundaries:DistrictBoundary[]=[],shorelines:Pair[][]=[],streetCorridors:StreetCorridor[]=[]){
 const canvas=document.getElementById('cityPlan') as HTMLCanvasElement
 canvas.dataset.projection='equal-metre'
 const towns=placesByTown(streetCorridors).rows
 const districts=districtSpots(towns),townLabels=townSpots(towns)
 const areaZones:{spot:RegionSpot,rect:LabelRect}[]=[]
 canvas.dataset.townCount=String(towns.length)
 canvas.dataset.ferryRoutes=String(transport.routes.length)
 canvas.dataset.layerCount=String(transport.layers.length)
 const [minX,minZ,maxX,maxZ]=worldBounds(area),width=2500,height=1540,pad=74
 const mapScale=Math.min((width-pad*2)/(maxX-minX),(height-pad*2)/(maxZ-minZ))
 const mapWidth=(maxX-minX)*mapScale,mapHeight=(maxZ-minZ)*mapScale
 const offsetX=(width-mapWidth)/2,offsetZ=(height-mapHeight)/2
 const sx=(x:number)=>offsetX+(x-minX)*mapScale
 const sy=(z:number)=>offsetZ+(z-minZ)*mapScale
 const map=document.createElement('canvas');map.width=width;map.height=height
 const pen=map.getContext('2d')!
 pen.fillStyle='#eae3d1';pen.fillRect(0,0,width,height)
 function polygon(rings:Pair[][],color:string){
  if(!rings.length)return
  pen.beginPath()
  for(const ring of rings){ring.forEach(([x,z],i)=>i?pen.lineTo(sx(x),sy(z)):pen.moveTo(sx(x),sy(z)));pen.closePath()}
  pen.fillStyle=color;pen.fill('evenodd')
 }
 for(const p of area.parks)polygon(p,'#b9cca8')
 for(const p of area.water)polygon(p,'#8cb9b6')
 pen.lineJoin='round';pen.lineCap='round';pen.strokeStyle='#607e73';pen.lineWidth=2.2
 for(const line of shorelines){
  if(line.length<2)continue
  pen.beginPath();line.forEach(([x,z],i)=>i?pen.lineTo(sx(x),sy(z)):pen.moveTo(sx(x),sy(z)));pen.stroke()
 }
 pen.setLineDash([10,7]);pen.lineWidth=3
 for(const boundary of boundaries){
  pen.strokeStyle=boundary.name==='晋江市'?'#826d58':boundary.name==='丰泽区'?'#687f65':'#7e6f8b'
  for(const ring of boundary.rings){
   if(ring.length<2)continue
   pen.beginPath();ring.forEach(([x,z],i)=>i?pen.lineTo(sx(x),sy(z)):pen.moveTo(sx(x),sy(z)));pen.stroke()
  }
 }
 pen.setLineDash([])
 // Draw scene vectors at the current zoom. Baking narrow paths into the
 // overview bitmap would widen them into false roads on the detailed atlas.
 const shapes=sceneData.buildings.map(b=>({ring:b.ring,bounds:range(b.ring)}))
 const roads=sceneData.roads.map(r=>({road:r,bounds:range(r.points)}))
 const major=roads.filter(s=>s.road.width>=7)
 const links=[...sceneData.links.values()].map(l=>({path:l.path,bounds:range(l.path)}))
 canvas.dataset.geometrySource='sceneGeometry.json'
 canvas.dataset.sceneRoads=String(roads.length)
 canvas.dataset.sceneBuildings=String(shapes.length)
 canvas.dataset.sceneLinks=String(links.length)
 function vectors(g:CanvasRenderingContext2D,x:number,z:number,k:number,w:number,h:number){
  const l=-x/k-20,t=-z/k-20,r=(w-x)/k+20,b=(h-z)/k+20
  const visible=([a,c,d,e]:number[])=>d>=l&&a<=r&&e>=t&&c<=b
  const trace=(line:Pair[])=>{
   g.moveTo(...line[0]);for(let i=1;i<line.length;i++)g.lineTo(...line[i])
  }
  g.save();g.translate(x,z);g.scale(k,k);g.lineCap='butt';g.lineJoin='round'
  if(k>=.075){
   g.beginPath()
   for(const shape of shapes)if(visible(shape.bounds)){trace(shape.ring);g.closePath()}
   g.fillStyle='#cbbda9';g.fill()
   if(k>.48){g.lineWidth=.85/k;g.strokeStyle='#b0a28c';g.stroke()}
  }
  const layers=new Map<number,Pair[][]>()
  for(const {road,bounds} of (k<.032?major:roads))if(visible(bounds)){
   const width=Math.max(k*road.width,road.width>=9?1.2:.65)
   if(!layers.has(width))layers.set(width,[])
   layers.get(width)!.push(road.points)
  }
  for(const [width,paths] of layers){
   g.beginPath();for(const line of paths)trace(line)
   g.lineWidth=width/k;g.strokeStyle='#fffdf3';g.stroke()
  }
  if(k>.18){
   g.beginPath();for(const link of links)if(visible(link.bounds))trace(link.path)
   g.strokeStyle='#478379';g.lineWidth=Math.max(.98,1.3/k);g.stroke()
  }
  drawLayers(g,k,[l,t,r,b],false,true)
  for(const service of transport.routes){
   drawShipping(g,service.water,service.main,service.island,false,k,false,true)
   for(const p of [service.main,service.island]){
    g.beginPath();g.arc(p[0],p[1],7/k,0,Math.PI*2);g.fillStyle='#125e75';g.fill()
    g.lineWidth=2/k;g.strokeStyle='#fffbe6';g.stroke()
   }
  }
  if(highlightedStreetId){
   if(sceneData.detours.get(highlightedStreetId)?.changed)g.setLineDash([9/k,7/k])
   g.beginPath();for(const line of streetPaint(highlightedStreetId))trace(line)
   g.lineWidth=5/k;g.strokeStyle='#bd4d2d';g.stroke()
  }
  g.restore()
 }
 const overviewNames:Record<string,string>={
  'fz-beifeng':'泉州站','fz-donghu':'东湖公园','fz-chengdong':'城东','fz-donghai':'蟳埔',
  'fz-donghai-wharf':'蟳埔码头','lc-linjiang-tianhou':'天后宫','lc-hightech-nanhuan':'南环路',
  'js-anhai-anping-bridge':'安平桥','js-shenhu-port':'深沪港','js-jingjing-tangdong':'塘东','js-dev-wuli':'五里园'
 }
 const townLabel=(town:string)=>town==='晋江经济开发区（五里园，跨镇片区）'?'五里园':town.replace(/(?:街道|镇|乡)$/,'')
 const marks:Mark[]=[
  ...area.sites.map(([x,z],i)=>({name:sites[i]?.short??`地标 ${i+1}`,x,z,index:i,kind:'landmark' as const})),
  {name:'泉州钟楼',x:0,z:0,index:4,kind:'old'},
  {name:'开元寺',x:-562,z:-109,index:5,kind:'old'},
  ...extra.map((p,i)=>({name:p.name,overviewName:overviewNames[p.id]??townLabel(p.town),x:p.x,z:p.z,index:6+i,kind:'place' as const}))
 ]
 for(const mark of marks){
  const id=mark.index<4?'site:'+mark.index:mark.index===4?'old:0':mark.index===5?'old:3':extra[mark.index-6]?.id
  const anchor=landmarkAnchors.get(id)
  if(anchor)[mark.x,mark.z]=anchor
 }
 const preferredOverviewNames=new Set(['泉州站','东湖公园','城东','蟳埔','蟳埔码头','天后宫','安平桥','深沪港','塘东','五里园'])
 const overviewLabels=new Set(marks.filter(mark=>mark.kind==='place'&&preferredOverviewNames.has(mark.overviewName??'')))
 const zones:{x:number,y:number,r:number,index:number,name:string}[]=[]
 let zoom=1,panX=0,panY=0,last={x:0,z:0,yaw:0,active:-1},layout={scale:1,ox:0,oy:0,cx:0,cy:0},highlightedStreetId:string|undefined
 let pointer:{x:number,y:number,panX:number,panY:number}|undefined,moved=false
 function dot(g:CanvasRenderingContext2D,x:number,y:number,r:number,color:string){
  g.beginPath();g.arc(x,y,r,0,pi*2);g.fillStyle=color;g.fill();g.lineWidth=2.2;g.strokeStyle='#fff8e6';g.stroke()
 }
 function label(g:CanvasRenderingContext2D,text:string,anchorX:number,anchorY:number,active:boolean,size=26,occupied:LabelRect[]=[]):boolean{
  g.font=`600 ${size}px Microsoft YaHei, sans-serif`;g.textAlign='left';g.textBaseline='middle'
  const h=size+10,w=g.measureText(text).width+16,r=Math.max(16,size*.62)
  const candidates=[
   [anchorX+r,anchorY-h/2],[anchorX-r-w,anchorY-h/2],
   [anchorX-w/2,anchorY-r-h],[anchorX-w/2,anchorY+r],
   [anchorX+r,anchorY-r-h],[anchorX+r,anchorY+r],
   [anchorX-r-w,anchorY-r-h],[anchorX-r-w,anchorY+r]
  ]
  for(const [left,top] of candidates){
   const box={left,top,right:left+w,bottom:top+h}
   if(left<8||top<8||box.right>g.canvas.width-8||box.bottom>g.canvas.height-8)continue
   if(occupied.some(other=>box.left<other.right+4&&box.right>other.left-4&&box.top<other.bottom+4&&box.bottom>other.top-4))continue
   occupied.push(box)
   g.fillStyle=active?'#99402d':'#254c45';g.beginPath();g.roundRect(left,top,w,h,5);g.fill()
   g.fillStyle='#fff9eb';g.fillText(text,left+8,top+h/2)
   return true
  }
  return false
 }
 function cursor(g:CanvasRenderingContext2D,x:number,y:number,yaw:number){
  g.save();g.translate(x,y);g.rotate(pi-yaw);g.beginPath();g.moveTo(0,-13);g.lineTo(9,9);g.lineTo(0,5);g.lineTo(-9,9);g.closePath()
  g.fillStyle='#174b45';g.strokeStyle='#fff';g.lineWidth=3;g.fill();g.stroke();g.restore()
 }
 function draw(x:number,z:number,yaw:number,active=-1){
  const g=canvas.getContext('2d')!,w=canvas.width,h=canvas.height
  g.fillStyle='#eae3d1';g.fillRect(0,0,w,h)
  const s=Math.min((w-48)/map.width,(h-64)/map.height),dw=map.width*s,dh=map.height*s,ox=(w-dw)/2,oy=(h-dh)/2,cx=w/2,cy=h/2
  layout={scale:s,ox,oy,cx,cy};last={x,z,yaw,active}
  const labelScale=Math.max(1,Math.min(1.55,720/Math.max(1,canvas.clientWidth)))
  g.save();g.translate(cx+panX,cy+panY);g.scale(zoom,zoom);g.translate(-cx,-cy);g.drawImage(map,ox,oy,dw,dh);g.restore()
  vectors(g,cx+panX+(ox+sx(0)*s-cx)*zoom,cy+panY+(oy+sy(0)*s-cy)*zoom,mapScale*s*zoom,w,h)
  zones.length=0;const markerRects:LabelRect[]=[],pendingLabels:{mark:Mark,x:number,y:number,selected:boolean,size:number,text:string}[]=[];let labelsDrawn=0
  for(const m of marks){
   const tx=cx+panX+(ox+sx(m.x)*s-cx)*zoom,tz=cy+panY+(oy+sy(m.z)*s-cy)*zoom
   if(tx<12||tz<12||tx>w-12||tz>h-12)continue
   const selected=m.index===active,place=m.kind==='place',r=place?8:11
   dot(g,tx,tz,r,selected?'#a33d2b':place?'#8f6c48':'#a9422c')
   markerRects.push({left:tx-r,top:tz-r,right:tx+r,bottom:tz+r})
   zones.push({x:tx,y:tz,r:Math.max(13,r),index:m.index,name:m.name})
   const showLabel=selected||zoom>1.35||m.kind==='old'||place&&overviewLabels.has(m)
   if(showLabel){
    const text=selected||zoom>2.35?m.name:place?(m.overviewName??m.name):m.name
    pendingLabels.push({mark:m,x:tx,y:tz,selected,size:Math.round((selected?30:26)*labelScale),text})
   }
  }
  // Draw every marker first, then place labels in a separate pass so later dots
  // cannot cover earlier text. Label boxes also avoid every visible marker.
  const occupied=[...markerRects],labelNames:string[]=[]
  const scale=mapScale*s*zoom
  areaZones.length=0
  const reserve=Math.min(3.6,w/Math.max(1,canvas.clientWidth))
  occupied.push({left:w-78*reserve,top:0,right:w,bottom:170*reserve},{left:0,top:h-75,right:225,bottom:h})
  if(scale<.16){
    const spots=scale<.03?districts:townLabels
    for(const spot of spots){
      const tx=cx+panX+(ox+sx(spot.x)*s-cx)*zoom,tz=cy+panY+(oy+sy(spot.z)*s-cy)*zoom
      if(tx<8||tx>w-8||tz<8||tz>h-8)continue
      if(occupied.some(b=>tx>b.left-10&&tx<b.right+10&&tz>b.top-10&&tz<b.bottom+10))continue
      if(label(g,spot.title,tx,tz,false,Math.round(24*labelScale),occupied)){
        const rect=occupied.at(-1)!
        dot(g,tx,tz,7,'#267269')
        occupied.push({left:tx-10,right:tx+10,top:tz-10,bottom:tz+10})
        areaZones.push({spot,rect},{spot,rect:occupied.at(-1)!})
        labelsDrawn++;labelNames.push(spot.title)
      }
    }
  }
  canvas.dataset.townLabels=JSON.stringify(labelNames)
  
  for(const item of pendingLabels)if(label(g,item.text,item.x,item.y,item.selected,item.size,occupied)){labelsDrawn++;labelNames.push(item.text)}
  canvas.dataset.labelCount=String(labelsDrawn)
  canvas.dataset.labelNames=JSON.stringify(labelNames)
  canvas.dataset.labelFontScreenPx=String(Math.round(26*labelScale*canvas.clientWidth/canvas.width*10)/10)
  canvas.dataset.streetCount=String(streetCorridors.length)
  canvas.dataset.selectedStreetId=highlightedStreetId??''
  g.fillStyle='#284740';g.font='bold 21px Arial';g.textAlign='center';g.fillText('N',w-31,31)
  g.beginPath();g.moveTo(w-31,40);g.lineTo(w-20,69);g.lineTo(w-31,62);g.lineTo(w-42,69);g.closePath();g.fill()
  const pixelsPerMeter=mapScale*s*zoom,scaleChoices=[10,20,50,100,200,500,1000,2000,5000,10000,20000]
  const scaleDistance=scaleChoices.reduce((best,value)=>Math.abs(value*pixelsPerMeter-118)<Math.abs(best*pixelsPerMeter-118)?value:best,scaleChoices[0])
  const scaleText=scaleDistance>=1000?`${scaleDistance/1000} km`:`${scaleDistance} m`
  canvas.dataset.scaleDistanceM=String(scaleDistance)
  canvas.dataset.mapZoom=String(zoom)
  g.fillStyle='#496e62';g.fillRect(30,h-35,scaleDistance*pixelsPerMeter,4);g.font='18px Arial';g.textAlign='left';g.fillText(scaleText,30,h-43)
  cursor(g,cx+panX+(ox+sx(x)*s-cx)*zoom,cy+panY+(oy+sy(z)*s-cy)*zoom,yaw)
 }
 const zone=(e:MouseEvent)=>{
  const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*canvas.width/r.width,y=(e.clientY-r.top)*canvas.height/r.height
  return zones.find(m=>Math.hypot(m.x-x,m.y-y)<m.r+13)
 }
 const townZone=(e:MouseEvent)=>{
  const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*canvas.width/r.width,y=(e.clientY-r.top)*canvas.height/r.height
  return areaZones.find(({rect:b})=>x>=b.left&&y>=b.top&&x<=b.right&&y<=b.bottom)?.spot
 }
 function openTowns(spot?:RegionSpot){
  document.getElementById('map')?.click()
  const target=document.getElementById('explorer')
  if(!target?.hasAttribute('open'))return
  const detail={district:spot?.towns[0].district,town:spot?.towns.length===1?spot.towns[0].town:undefined}
  target.dispatchEvent(new CustomEvent('browseTowns',{detail}))
 }
 const zoomAt=(next:number,x=layout.cx,y=layout.cy)=>{
  const old=zoom;zoom=Math.max(1,Math.min(240,next))
  const rx=x-layout.cx-panX,ry=y-layout.cy-panY
  panX=x-layout.cx-rx*zoom/old;panY=y-layout.cy-ry*zoom/old
  draw(last.x,last.z,last.yaw,last.active)
 }
 const zoomIn=document.getElementById('mapZoomIn'),zoomOut=document.getElementById('mapZoomOut'),zoomReset=document.getElementById('mapZoomReset')
 const browse=document.createElement('button')
 browse.id='mapTowns';browse.type='button';browse.textContent='百镇';browse.title='打开百镇总览'
 browse.style.cssText='font-size:12px;background:#254c45;color:#fff9eb'
 browse.onclick=()=>openTowns()
 zoomReset?.before(browse)
 zoomIn?.addEventListener('click',()=>zoomAt(zoom*1.35))
 zoomOut?.addEventListener('click',()=>zoomAt(zoom/1.35))
 zoomReset?.addEventListener('click',()=>{zoom=1;panX=panY=0;draw(last.x,last.z,last.yaw,last.active)})
 canvas.addEventListener('wheel',e=>{
  e.preventDefault();const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*canvas.width/r.width,y=(e.clientY-r.top)*canvas.height/r.height
  zoomAt(zoom*(e.deltaY<0?1.22:1/1.22),x,y)
 },{passive:false})
 canvas.addEventListener('pointerdown',e=>{pointer={x:e.clientX,y:e.clientY,panX,panY};moved=false;canvas.setPointerCapture(e.pointerId)})
 canvas.addEventListener('pointermove',e=>{
  if(pointer){const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;if(Math.hypot(dx,dy)>4)moved=true;if(moved){const r=canvas.getBoundingClientRect();panX=pointer.panX+dx*canvas.width/r.width;panY=pointer.panY+dy*canvas.height/r.height;draw(last.x,last.z,last.yaw,last.active)}}
  const found=zone(e)??(townZone(e)?{name:'浏览 '+townZone(e)!.title}:undefined);canvas.style.cursor=pointer?'grabbing':found?'pointer':'grab';canvas.title=found?.name??'滚轮缩放，拖动平移，点击地标进入航拍'
 })
 canvas.addEventListener('pointerup',()=>{pointer=undefined;setTimeout(()=>moved=false,0)})
 canvas.onclick=e=>{if(moved)return;const spot=townZone(e);if(spot){openTowns(spot);return}const m=zone(e);if(m)go(m.index)}
 canvas.onmousemove=e=>{canvas.style.cursor=zone(e)||townZone(e)?'pointer':'grab'}
 function highlightStreet(id?:string){highlightedStreetId=id;draw(last.x,last.z,last.yaw,last.active)}
 function focusStreet(id:string){
  const street=streetCorridors.find(row=>row.id===id)
  if(!street||street.points.length<2)return false
  let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity
  for(const [x,z] of street.points){minX=Math.min(minX,x);minZ=Math.min(minZ,z);maxX=Math.max(maxX,x);maxZ=Math.max(maxZ,z)}
  const centerX=(minX+maxX)/2,centerZ=(minZ+maxZ)/2,pixelsPerMeter=mapScale*layout.scale
  const spanX=Math.max(5,(maxX-minX)*pixelsPerMeter),spanY=Math.max(5,(maxZ-minZ)*pixelsPerMeter)
  zoom=Math.max(1.45,Math.min(145,canvas.width*.72/spanX,canvas.height*.62/spanY))
  const baseX=layout.ox+sx(centerX)*layout.scale,baseY=layout.oy+sy(centerZ)*layout.scale
  panX=-(baseX-layout.cx)*zoom;panY=-(baseY-layout.cy)*zoom
  highlightedStreetId=id;draw(last.x,last.z,last.yaw,last.active);canvas.dataset.streetFocusZoom=String(zoom)
  return true
 }
 return {draw,marks,highlightStreet,focusStreet}
}
