import type {Area} from './area'
import type {Pair,Region} from './geometry'
import {sites} from './views'
import {worldBounds,type ExpansionPlace} from './expansion'

type Mark={name:string,overviewName?:string,x:number,z:number,index:number,kind:'landmark'|'old'|'place'}
type DistrictBoundary={name:string,rings:Pair[][]}
type RadarRoad={a:Pair,b:Pair,width:number,major:boolean}
type RadarArea={rings:Pair[][],bounds:[number,number,number,number],color:string}
type LabelRect={left:number,top:number,right:number,bottom:number}
const pi=Math.PI
export function atlas(area:Area,old:Region,go:(index:number)=>void,extra:ExpansionPlace[]=[],boundaries:DistrictBoundary[]=[],shorelines:Pair[][]=[]){
 const canvas=document.getElementById('cityPlan') as HTMLCanvasElement
 const mini=document.getElementById('radar') as HTMLCanvasElement
 canvas.dataset.projection='equal-metre'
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
 pen.fillStyle='#d1c4ae'
 for(const [x,z,w,d,a] of [...area.lots,...old.houses]){
  const u=sx(x),v=sy(z);pen.save();pen.translate(u,v);pen.rotate(-a)
  pen.fillRect(-Math.max(1,w*mapScale/2),-Math.max(1,d*mapScale/2),Math.max(1,w*mapScale),Math.max(1,d*mapScale));pen.restore()
 }
 pen.lineJoin='round';pen.lineCap='round'
 for(const [w,k,,line] of area.roads){
  if(line.length<2)continue
  pen.beginPath();line.forEach(([x,z],i)=>i?pen.lineTo(sx(x),sy(z)):pen.moveTo(sx(x),sy(z)))
  pen.lineWidth=Math.max(.8,w*mapScale+(k===2?1.1:0));pen.strokeStyle=k===2?'#fbf4e4':'#f9f6ed';pen.stroke()
 }
 for(const r of old.roads){
  pen.beginPath();r.p.forEach(([x,z],i)=>i?pen.lineTo(sx(x),sy(z)):pen.moveTo(sx(x),sy(z)))
  pen.lineWidth=Math.max(.7,r.w*mapScale);pen.strokeStyle='#fffdf3';pen.stroke()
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
 const preferredOverviewNames=new Set(['泉州站','东湖公园','城东','蟳埔','蟳埔码头','天后宫','安平桥','深沪港','塘东','五里园'])
 const overviewLabels=new Set(marks.filter(mark=>mark.kind==='place'&&preferredOverviewNames.has(mark.overviewName??'')))
 const zones:{x:number,y:number,r:number,index:number,name:string}[]=[]
 let zoom=1,panX=0,panY=0,last={x:0,z:0,yaw:0,active:-1},layout={scale:1,ox:0,oy:0,cx:0,cy:0}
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
 const radarExtent=900
 mini.dataset.extentMeters=String(radarExtent)
 const radarCell=450,radarRoads=new Map<string,RadarRoad[]>()
 const cellKey=(i:number,j:number)=>`${i},${j}`
 function indexRoad(a:Pair,b:Pair,width:number,major:boolean){
  const length=Math.hypot(b[0]-a[0],b[1]-a[1]),steps=Math.max(1,Math.ceil(length/320))
  for(let n=0;n<steps;n++){
   const t0=n/steps,t1=(n+1)/steps
   const segment:RadarRoad={a:[a[0]+(b[0]-a[0])*t0,a[1]+(b[1]-a[1])*t0],b:[a[0]+(b[0]-a[0])*t1,a[1]+(b[1]-a[1])*t1],width,major}
   const margin=width/2+2,i1=Math.floor((Math.min(segment.a[0],segment.b[0])-margin)/radarCell),i2=Math.floor((Math.max(segment.a[0],segment.b[0])+margin)/radarCell)
   const j1=Math.floor((Math.min(segment.a[1],segment.b[1])-margin)/radarCell),j2=Math.floor((Math.max(segment.a[1],segment.b[1])+margin)/radarCell)
   for(let i=i1;i<=i2;i++)for(let j=j1;j<=j2;j++){
    const key=cellKey(i,j),list=radarRoads.get(key)??[];list.push(segment);radarRoads.set(key,list)
   }
  }
 }
 for(const [roadWidth,kind,,line] of area.roads)for(let i=1;i<line.length;i++)indexRoad(line[i-1],line[i],roadWidth,kind===2)
 for(const road of old.roads)for(let i=1;i<road.p.length;i++)indexRoad(road.p[i-1],road.p[i],road.w,false)
 const radarAreas:RadarArea[]=[]
 function addRadarAreas(shapes:Pair[][][],color:string){
  for(const rings of shapes){
   let x1=Infinity,z1=Infinity,x2=-Infinity,z2=-Infinity
   const simplified=rings.map(ring=>{
    let step=Math.max(1,Math.ceil(ring.length/1000))
    const points=ring.filter((_,i)=>i%step===0)
    if(ring.length>1&&points.at(-1)!==ring[ring.length-1])points.push(ring[ring.length-1])
    for(const [x,z] of points){x1=Math.min(x1,x);z1=Math.min(z1,z);x2=Math.max(x2,x);z2=Math.max(z2,z)}
    return points
   })
   radarAreas.push({rings:simplified,bounds:[x1,z1,x2,z2],color})
  }
 }
 addRadarAreas(area.parks,'#b9cca8');addRadarAreas(area.water,'#8cb9b6')
 function radar(x:number,z:number,yaw:number){
  const c=mini.getContext('2d')!,localScale=mini.width/radarExtent,half=radarExtent/2
  c.fillStyle='#eae3d1';c.fillRect(0,0,mini.width,mini.height)
  for(const shape of radarAreas){
   const [x1,z1,x2,z2]=shape.bounds
   if(x2<x-half||x1>x+half||z2<z-half||z1>z+half)continue
   c.beginPath()
   for(const ring of shape.rings){
    if(!ring.length)continue
    ring.forEach(([px,pz],i)=>i?c.lineTo(mini.width/2+(px-x)*localScale,mini.height/2+(pz-z)*localScale):c.moveTo(mini.width/2+(px-x)*localScale,mini.height/2+(pz-z)*localScale))
    c.closePath()
   }
   c.fillStyle=shape.color;c.fill('evenodd')
  }
  const nearby=new Set<RadarRoad>()
  for(let i=Math.floor((x-half)/radarCell);i<=Math.floor((x+half)/radarCell);i++)for(let j=Math.floor((z-half)/radarCell);j<=Math.floor((z+half)/radarCell);j++)for(const road of radarRoads.get(cellKey(i,j))??[])nearby.add(road)
  c.lineCap='round';c.lineJoin='round'
  for(const road of nearby){
   const ax=mini.width/2+(road.a[0]-x)*localScale,az=mini.height/2+(road.a[1]-z)*localScale,bx=mini.width/2+(road.b[0]-x)*localScale,bz=mini.height/2+(road.b[1]-z)*localScale
   c.beginPath();c.moveTo(ax,az);c.lineTo(bx,bz);c.lineWidth=Math.max(.8,Math.min(7,road.width*localScale));c.strokeStyle=road.major?'#fbf4e4':'#f9f6ed';c.stroke()
  }
  for(const m of marks){
   const px=mini.width/2+(m.x-x)*localScale,py=mini.height/2+(m.z-z)*localScale
   if(px< -40||py< -20||px>mini.width+40||py>mini.height+20)continue
   dot(c,px,py,m.kind==='place'?5:8,m.kind==='place'?'#7d6045':'#a9422c')
  }
  cursor(c,mini.width/2,mini.height/2,yaw)
 }
 function draw(x:number,z:number,yaw:number,active=-1){
  const g=canvas.getContext('2d')!,w=canvas.width,h=canvas.height
  g.fillStyle='#eae3d1';g.fillRect(0,0,w,h)
  const s=Math.min((w-48)/map.width,(h-64)/map.height),dw=map.width*s,dh=map.height*s,ox=(w-dw)/2,oy=(h-dh)/2,cx=w/2,cy=h/2
  layout={scale:s,ox,oy,cx,cy};last={x,z,yaw,active}
  const labelScale=Math.max(1,Math.min(1.55,720/Math.max(1,canvas.clientWidth)))
  g.save();g.translate(cx+panX,cy+panY);g.scale(zoom,zoom);g.translate(-cx,-cy);g.drawImage(map,ox,oy,dw,dh);g.restore()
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
  for(const item of pendingLabels)if(label(g,item.text,item.x,item.y,item.selected,item.size,occupied)){labelsDrawn++;labelNames.push(item.text)}
  canvas.dataset.labelCount=String(labelsDrawn)
  canvas.dataset.labelNames=JSON.stringify(labelNames)
  canvas.dataset.labelFontScreenPx=String(Math.round(26*labelScale*canvas.clientWidth/canvas.width*10)/10)
  g.fillStyle='#284740';g.font='bold 21px Arial';g.textAlign='center';g.fillText('N',w-31,31)
  g.beginPath();g.moveTo(w-31,40);g.lineTo(w-20,69);g.lineTo(w-31,62);g.lineTo(w-42,69);g.closePath();g.fill()
  const pixelsPerMeter=mapScale*s*zoom,scaleChoices=[10,20,50,100,200,500,1000,2000,5000,10000,20000]
  const scaleDistance=scaleChoices.reduce((best,value)=>Math.abs(value*pixelsPerMeter-118)<Math.abs(best*pixelsPerMeter-118)?value:best,scaleChoices[0])
  const scaleText=scaleDistance>=1000?`${scaleDistance/1000} km`:`${scaleDistance} m`
  canvas.dataset.scaleDistanceM=String(scaleDistance)
  g.fillStyle='#496e62';g.fillRect(30,h-35,scaleDistance*pixelsPerMeter,4);g.font='18px Arial';g.textAlign='left';g.fillText(scaleText,30,h-43)
  cursor(g,cx+panX+(ox+sx(x)*s-cx)*zoom,cy+panY+(oy+sy(z)*s-cy)*zoom,yaw)
 }
 const zone=(e:MouseEvent)=>{
  const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*canvas.width/r.width,y=(e.clientY-r.top)*canvas.height/r.height
  return zones.find(m=>Math.hypot(m.x-x,m.y-y)<m.r+13)
 }
 const zoomAt=(next:number,x=layout.cx,y=layout.cy)=>{
  const old=zoom;zoom=Math.max(1,Math.min(9,next))
  const rx=x-layout.cx-panX,ry=y-layout.cy-panY
  panX=x-layout.cx-rx*zoom/old;panY=y-layout.cy-ry*zoom/old
  draw(last.x,last.z,last.yaw,last.active)
 }
 const zoomIn=document.getElementById('mapZoomIn'),zoomOut=document.getElementById('mapZoomOut'),zoomReset=document.getElementById('mapZoomReset')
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
  const found=zone(e);canvas.style.cursor=pointer?'grabbing':found?'pointer':'grab';canvas.title=found?.name??'滚轮缩放，拖动平移，点击地标进入航拍'
 })
 canvas.addEventListener('pointerup',()=>{pointer=undefined;setTimeout(()=>moved=false,0)})
 canvas.onclick=e=>{if(moved)return;const m=zone(e);if(m)go(m.index)}
 canvas.onmousemove=e=>{canvas.style.cursor=zone(e)?'pointer':'grab'}
 return {draw,radar,marks}
}

