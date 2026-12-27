import {villageStops} from './transit/villageStops'
import {courtHouses} from './transit/villageCourt'
import {transport,drawLayers,drawShipping,waterColor} from './explorerTransport'
import type {RegionSpot} from './explorerTowns'
import type {Pair} from './geometry'
import type {ExplorerOptions,Live,POI} from './explorerTypes'
import type {BusNetwork} from './explorerBus'
import {footageName} from './explorerFootageNames'
import {pavementPaint,crossingAnchor,streamNotice,compactName,buildingDirectory,buildingID,inside,landmarkAnchors,sceneData,streetPaint,type BuildingLink} from './explorerScene'
import {aqua,color,glyph,gold,gps,isFront,symbol} from './explorerIcons'

type Pen=CanvasRenderingContext2D
type Rect=[number,number,number,number]
type Point={x:number,z:number}
export type View={x:number,z:number,k:number,w:number,h:number}
export const project=(v:View,p:Point):Pair=>[v.w/2+(p.x-v.x)*v.k,v.h/2+(p.z-v.z)*v.k]
export const unproject=(v:View,x:number,y:number):Pair=>[v.x+(x-v.w/2)/v.k,v.z+(y-v.h/2)/v.k]
const bounds=(v:View,pad=0):Rect=>[...unproject(v,-pad,-pad),...unproject(v,v.w+pad,v.h+pad)]
const overlaps=(a:Rect,b:Rect)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1]
const box=(x:number,y:number,r:number):Rect=>[x-r,y-r,x+r,y+r]
const extent=(line:Pair[]):Rect=>{
  let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity
  for(const [x,y] of line){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}
  return [l,t,r,b]
}
const tau=2*Math.PI
const font='"Microsoft YaHei UI","PingFang SC",sans-serif'
// Local courtyards remain visible when the player leaves the bus layer to walk.
function drawCourts(g:Pen,v:View){
  if(v.k<.5)return
  for(const {x,z,gate,path} of villageStops.values()){
    const [u,w]=project(v,{x,z}),k=v.k
    if(u<-32*k||w<-32*k||u>v.w+32*k||w>v.h+32*k)continue
    g.save()
    g.translate(u,w);g.scale(k,k)
    g.fillStyle='#314843'
    g.beginPath();g.roundRect(-20,-17,52,50,7);g.fill()
    g.fillStyle='#526267'
    g.beginPath();g.roundRect(-17.7,-16.4,39.4,15.4,7.7);g.fill()
    g.fillStyle='#a87158'
    for(const [a,b,width,depth] of courtHouses)g.fillRect(a-width/2,b-depth/2,width,depth)
    g.lineWidth=3;g.lineJoin='round';g.strokeStyle='#c7c4a7'
    g.beginPath()
    for(const [a,b] of path)g.lineTo(a-x,b-z)
    g.stroke()
    g.fillStyle=gold
    g.fillRect(gate[0]-x-3,gate[1]-z-.6,6,1.2)
    g.restore()
    if(k>=3){
      const [a,b]=project(v,{x:gate[0],z:gate[1]})
      g.save()
      g.font='bold 12px "Microsoft YaHei", sans-serif';g.textAlign='left'
      g.lineWidth=3;g.strokeStyle='#182b2d';g.fillStyle='#ffdf9b'
      g.strokeText('门楼',a+8,b-6);g.fillText('门楼',a+8,b-6)
      g.restore()
    }
  }
}
function circle(g:Pen,x:number,y:number,r:number,fill:string,stroke='',width=1){
  g.beginPath();g.arc(x,y,r,0,tau);g.fillStyle=fill;g.fill()
  if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}
}
function text(g:Pen,s:string,x:number,y:number,ink:string,size:number,weight=600){
  g.font=`${weight} ${size}px ${font}`;g.textAlign='center';g.textBaseline='middle'
  g.lineWidth=4;g.strokeStyle='#152025ef';g.strokeText(s,x,y);g.fillStyle=ink;g.fillText(s,x,y)
}
function trace(g:Pen,line:Pair[]){
  g.moveTo(...line[0])
  for(let i=1;i<line.length;i++)g.lineTo(...line[i])
}
function path(line:Pair[]){
  const p=new Path2D()
  if(line.length){p.moveTo(...line[0]);for(let i=1;i<line.length;i++)p.lineTo(...line[i])}
  return p
}
// Index by world metres. Very long waterways stay in a separate short list.
type Entry<T>={value:T,box:Rect,stamp:number}
class Index<T>{
  private rows=new Map<number,Entry<T>[]>()
  private large:Entry<T>[]=[]
  private all:Entry<T>[]=[]
  private stamp=0
  private cells(b:Rect,fn:(key:number)=>void){
    for(let i=Math.floor(b[0]/512);i<=Math.floor(b[2]/512);i++)
      for(let j=Math.floor(b[1]/512);j<=Math.floor(b[3]/512);j++)fn(i*65536+j)
  }
  add(value:T,b:Rect){
    const item={value,box:b,stamp:0}
    this.all.push(item)
    if(b[2]-b[0]>4000||b[3]-b[1]>4000){this.large.push(item);return}
    this.cells(b,k=>{
      let row=this.rows.get(k)
      if(!row)this.rows.set(k,row=[])
      row.push(item)
    })
  }
  near(b:Rect){
    const results:T[]=[],stamp=++this.stamp
    const visit=(list:Entry<T>[])=>{
      for(const e of list){
        if(e.stamp===stamp)continue
        e.stamp=stamp
        if(overlaps(e.box,b))results.push(e.value)
      }
    }
    if((b[2]-b[0])*(b[3]-b[1])>1.5e8)visit(this.all)
    else {visit(this.large);this.cells(b,k=>{const row=this.rows.get(k);if(row)visit(row)})}
    return results
  }
}

type Road={id:string,line:Pair[],width:number,level:number,name:string,street?:POI}
type Hit={x:number,y:number,r:number,points:POI[],label?:Rect,anchor?:Pair}
export function cartography(o:ExplorerOptions){
  const roads=new Index<Road>(),arteries=new Index<Road>(),land=new Index<{path:Path2D,water:boolean}>()
  const buildings=new Index<{id:string,ring:Pair[],special:boolean}>(),marks=new Index<POI>()
  const approaches=new Index<BuildingLink>(),streetLines=new Index<Road>()
  const directory=buildingDirectory(o.corridors)
  const corridors=new Map(o.corridors.map(c=>[c.id,c]))
  const streetPois=new Map<string,POI>()
  const landmarks:POI[]=[]
  const custom=new Set<string>()
  const world:Rect=[Infinity,Infinity,-Infinity,-Infinity]
  for(const p of o.pois){
    marks.add(p,box(p.x,p.z,.1))
    if(p.kind==='place'||p.kind==='site'||p.kind==='old')landmarkAnchors.set(p.id,[p.x,p.z])
    if(p.kind==='street'&&p.streetId)streetPois.set(p.streetId,p)
    else if(isFront(p))custom.add(p.id)
    else landmarks.push(p)
    world[0]=Math.min(world[0],p.x);world[1]=Math.min(world[1],p.z)
    world[2]=Math.max(world[2],p.x);world[3]=Math.max(world[3],p.z)
  }
  if(!Number.isFinite(world[0]))world.splice(0,4,-1000,-1000,1000,1000)
  const names=new Map(o.old.roads.map(r=>['west:'+r.id,r.n]))
  const streetIds=new Map<string,string>()
  for(const c of o.corridors){
    for(const key of [c.id,c.roadId,'geo:'+c.roadId]){
      if(!c.originalPoints){streetIds.set(key,c.id);names.set(key,c.name)}
    }
    // The survey centreline is used to look up names and clicks only.
    // Its coordinates never enter the road drawing pass.
    // A walking detour may use kilometres of other streets. Never transfer
    // the original street's name or hit area to those borrowed alignments.
    const survey=c.originalPoints??c.points
    for(const [x,z] of survey){
      world[0]=Math.min(world[0],x);world[1]=Math.min(world[1],z)
      world[2]=Math.max(world[2],x);world[3]=Math.max(world[3],z)
    }
    if(survey.length>=2)streetLines.add({id:c.id,line:survey,width:c.width,level:1,name:c.name,street:streetPois.get(c.id)},extent(survey))
  }
  const docks:POI[]=transport.routes.flatMap(r=>{
    const town=streetPois.get(r.streetIds[0])
    return [r.main,r.island].map((door,i)=>({
      id:'dock:'+r.id+':'+i,district:town?.district??'',town:town?.town??'',kind:'street' as const,category:'渡口',
      name:r.name+' · '+(i?'岛侧':'大陆侧'),x:door[0],z:door[1],door,
      description:'游戏渡运，航线与码头为推估。抵达岸边后按 B 或点「登船」。'
    }))
  })
  for(const row of sceneData.roads){
    const {id,points:line,width}=row
    const level=width>=12?3:width>=7?2:width>=4?1:0
    const road={id,line,width,level,name:names.get(id)??'',street:streetPois.get(streetIds.get(id)??'')},rect=extent(line)
    roads.add(road,rect)
    if(level>=2)arteries.add(road,rect)
  }
  for(const link of sceneData.links.values())approaches.add(link,extent(link.path))
  function polygon(rings:Pair[][],water:boolean){
    if(!rings[0]?.length)return
    const p=new Path2D()
    for(const ring of rings){p.addPath(path(ring));p.closePath()}
    land.add({path:p,water},extent(rings[0]))
  }
  for(const shape of o.area.parks)polygon(shape,false)
  polygon([o.old.temple],false)
  for(const shape of o.area.water)polygon(shape,true)
  for(const {id,ring} of sceneData.buildings)buildings.add({id,ring,special:custom.has(id)},extent(ring))
  let drawnLayers:string[]=[],radarLayers:string[]=[],drawnFerries:string[]=[],radarFerries:string[]=[]
  let drawnBuildings:string[]=[],drawnRoads:string[]=[],drawnLinks:string[]=[]
  let radarBuildings:string[]=[],radarRoads:string[]=[],radarLinks:string[]=[]
  function baseLayer(v:View){
    const visible=bounds(v,26)
    return {shapes:v.k>=.13?buildings.near(visible):[],local:(v.k<.033?arteries:roads).near(visible),paths:v.k>=.32?approaches.near(visible):[]}
  }

  function base(g:Pen,v:View,mini=false){
    g.save()
    const {w,h,k}=v,visible=bounds(v,22)
    g.fillStyle='#1d292e';g.fillRect(0,0,w,h)
    g.translate(w/2,h/2);g.scale(k,k);g.translate(-v.x,-v.z)
    g.lineJoin='round';g.lineCap='round'
    const patches=land.near(visible)
    for(const water of [false,true]){
      g.fillStyle=water?'#154859':'#29493e';g.strokeStyle=water?'#154859':'#365a49';g.lineWidth=.9/k
      for(const shape of patches)if(shape.water===water){g.fill(shape.path,'evenodd');g.stroke(shape.path)}
    }
    const {shapes,local,paths}=baseLayer(v)
    if(k>=.13){
      for(const special of [false,true]){
        g.beginPath()
        for(const h of shapes)if(h.special===special){trace(g,h.ring);g.closePath()}
        g.fillStyle=special?'#665840':'#344148';g.fill()
        if(k>.42){g.strokeStyle=special?'#ac9160':'#48545a';g.lineWidth=.65/k;g.stroke()}
      }
    }

    // A round cap could extend a clipped road back onto water.
    g.lineCap='butt'
    const groups:Road[][]=Array.from({length:4},()=>[])
    for(const r of local)groups[r.level].push(r)
    const floor=k<.033?2:k<.09?1:0
    for(let layer=0;layer<2;layer++){
      if(!layer&&k<.13)continue
      for(let i=floor;i<4;i++){
        const widths=new Map<number,Road[]>()
        for(const r of groups[i]){
          const width=k>.38?r.width:[2.5,4.8,8,13][i]
          if(!widths.has(width))widths.set(width,[])
          widths.get(width)!.push(r)
        }
        g.strokeStyle=layer?['#526269','#64747b','#849199','#a9b2b2'][i]:'#142024'
        for(const [metres,rows] of widths){
          const width=Math.max([.9,1.45,2.1,3.4][i]*(k<.014?.25:k<.033?.36:k<.07?.48:mini?1.55:1),metres*k)
          g.lineWidth=(width+(layer?0:Math.min(3,width*.64)))/k
          g.beginPath()
          for(const r of rows)trace(g,r.line)
          g.stroke()
        }
      }
    }
    if(k>=.35&&!mini){
      g.strokeStyle='#4250588c';g.lineWidth=.85/k;g.setLineDash([6/k,5/k]);g.beginPath()
      for(const r of groups[3])if(r.width*k>9)trace(g,r.line)
      g.stroke()
    }
    g.setLineDash([]);g.lineCap='round'
    if(paths.length){
      g.strokeStyle='#66908d';g.lineWidth=Math.max(.95/k,.98);g.beginPath()
      for(const link of paths)trace(g,link.path)
      g.stroke()
    }
    const decks=drawLayers(g,k,visible,mini).map(s=>s.id)
    if(mini)radarLayers=decks
    else drawnLayers=decks
    if(k>=1.25&&!mini){
      g.lineWidth=1.4/k
      for(const b of shapes)if(directory.has(b.id)){
        g.beginPath();trace(g,b.ring);g.closePath()
        g.fillStyle=sceneData.links.has(b.id)?'#4bbcaf28':'#ffbd5821'
        g.strokeStyle=sceneData.links.has(b.id)?'#6eb8ad':'#e9b777'
        g.fill();g.stroke()
      }
    }
    const shapeIds=shapes.map(h=>h.id),roadIds=local.filter(r=>r.level>=floor).map(r=>r.id),pathIds=paths.map(p=>p.id)
    if(mini){radarBuildings=shapeIds;radarRoads=roadIds;radarLinks=pathIds}
    else {drawnBuildings=shapeIds;drawnRoads=roadIds;drawnLinks=pathIds}
    g.restore()
    return local
  }

  const routes=new WeakMap<Pair[],Path2D>()
  function line(g:Pen,v:View,points:Pair[],ink:string,width:number){
    if(points.length<2)return
    let p=routes.get(points)
    if(!p){p=path(points);routes.set(points,p)}
    g.save();g.translate(v.w/2,v.h/2);g.scale(v.k,v.k);g.translate(-v.x,-v.z)
    g.lineJoin=g.lineCap='round'
    g.strokeStyle='#151327c9';g.lineWidth=(width+3)/v.k;g.stroke(p)
    g.strokeStyle=ink;g.lineWidth=width/v.k;g.stroke(p)
    g.restore()
  }
  const seaBoxes=new Map(transport.routes.map(r=>[r.id,extent([r.main,...r.water,r.island])]))
  function guidance(g:Pen,v:View,live:Live,mini=false){
    const legs=live.route?.ok?live.route.ferries??[]:[],visible=bounds(v,32),services:string[]=[]
    g.save();g.translate(v.w/2,v.h/2);g.scale(v.k,v.k);g.translate(-v.x,-v.z)
    for(const r of transport.routes){
      if(!overlaps(seaBoxes.get(r.id)!,visible))continue
      services.push(r.id)
      if(!legs.some(l=>l.id===r.id))drawShipping(g,r.water,r.main,r.island,live.ferry?.id===r.id,v.k,mini)
    }
    for(const leg of legs)drawShipping(g,leg.water,leg.from,leg.to,true,v.k,mini)
    g.restore()
    if(mini){
      radarFerries=services
      for(const p of docks){
        const [x,y]=project(v,p)
        if(x>=-15&&x<=v.w+15&&y>=-15&&y<=v.h+15)badge(g,x,y,p,16)
      }
    }else drawnFerries=services
    if(live.route?.ok){
      line(g,v,live.route.path,gps,mini?9:5)
      for(const leg of legs)line(g,v,leg.after,gps,mini?9:5)
      const last=legs.length?legs.at(-1)!.after.at(-1)??legs.at(-1)!.to:live.route.path.at(-1)
      if(last)circle(g,...project(v,{x:last[0],z:last[1]}),mini?8:5,'#412d68','#f1e4ff',2)
    }
    if(!live.waypoint)return
    const id=buildingID(live.waypoint)
    if(id&&!mini&&v.k>=.35)return
    const next=mini&&legs.length?(live.ferry?legs[0].to:legs[0].from):undefined
    const [x,y]=next?project(v,{x:next[0],z:next[1]}):id?project(v,{x:live.waypoint.door[0],z:live.waypoint.door[1]}):project(v,live.waypoint)
    if(mini){
      const a=v.w/2,b=v.h/2,dx=x-a,dy=y-b
      const f=Math.max(1,Math.abs(dx)/(a*.79),Math.abs(dy)/(dy>0?b*.53:b*.76))
      g.save();g.translate(a+dx/f,b+dy/f);g.rotate(Math.PI/4)
      g.fillStyle=next?waterColor:gps;g.strokeStyle='#fff';g.lineWidth=3;g.fillRect(-10,-10,20,20);g.strokeRect(-10,-10,20,20);g.restore()
    }else circle(g,x,y,24,'#bc91ff30',gps,2.5)
  }
  function cursor(g:Pen,v:View,live:Live,mini=false){
    const [x,y]=project(v,live)
    g.save();g.translate(x,y);g.rotate(Math.PI-live.yaw)
    if(mini)g.scale(1.8,1.8)
    const grad=g.createRadialGradient(0,0,0,0,0,69)
    grad.addColorStop(0,'#39e5e6a6');grad.addColorStop(1,'#39e5e600')
    g.beginPath();g.moveTo(0,0);g.arc(0,0,69,-2.22,-.92);g.fillStyle=grad;g.fill()
    circle(g,0,0,18,'#3cdcdc32','#67f8f685')
    if(live.ferry){
      g.beginPath();g.moveTo(0,-15);g.lineTo(8,-4);g.lineTo(7,11);g.lineTo(-7,11);g.lineTo(-8,-4);g.closePath()
      g.fillStyle=waterColor;g.strokeStyle='#092834';g.lineWidth=4;g.stroke();g.fill()
      g.fillStyle='#12536c';g.fillRect(-4,-3,8,8);g.restore();return
    }
    g.beginPath();g.moveTo(0,-13);g.lineTo(8.8,8.8);g.lineTo(0,5);g.lineTo(-8.8,8.8);g.closePath()
    g.lineJoin='round';g.strokeStyle='#0b2f39';g.lineWidth=5;g.stroke()
    g.fillStyle='#33dedf';g.fill();g.strokeStyle='#efffff';g.lineWidth=2;g.stroke();g.restore()
  }
  function badge(g:Pen,x:number,y:number,p:POI,r:number,active=false){
    const ink=active?gold:color(p)
    circle(g,x,y,r+2,'#101a20cf')
    circle(g,x,y,r,active?ink:'#17242b',ink,active?2.5:1.6)
    g.save();g.translate(x,y);g.scale(r/16,r/16);g.translate(-12,-12)
    g.strokeStyle=active?'#182329':ink;g.lineWidth=2;g.lineCap='round';g.lineJoin='round';g.stroke(glyph(symbol(p)));g.restore()
  }

  function highlightBuilding(g:Pen,v:View,id:string,mini=false){
    if(!id)return
    const {rings,link}=sceneData.building(id)
    g.save();g.translate(v.w/2,v.h/2);g.scale(v.k,v.k);g.translate(-v.x,-v.z)
    g.beginPath()
    for(const ring of rings){trace(g,ring);g.closePath()}
    g.fillStyle='#745d3bf2';g.strokeStyle=gold;g.lineWidth=(mini?4:2.5)/v.k;g.fill();g.stroke();g.restore()
    if(!link)return
    if(!mini&&!drawnLinks.includes(id)&&overlaps(bounds(v,12),extent(link.path)))drawnLinks.push(id)
    line(g,v,link.path,aqua,mini?6:Math.max(4,v.k*.98))
    for(const [i,p] of [link.path[0],link.path.at(-1)!].entries()){
      const [x,y]=project(v,{x:p[0],z:p[1]})
      circle(g,x,y,mini?6:Math.max(5,2+v.k*.49),i?aqua:gold,'#0c282c',2)
    }
  }

  const streamPoints=sceneData.streamSpans.map(s=>{
    const [x,z]=crossingAnchor(s)
    return {id:s.id,x,z,streets:s.streets.map(id=>streetPois.get(id)).filter((p):p is POI=>!!p)}
  })
  type CrossingHit={id:string,x:number,y:number,street:POI,label?:Rect}
  let streamHits:CrossingHit[]=[]
  const crossingAt=(x:number,y:number)=>streamHits.find(c=>Math.hypot(c.x-x,c.y-y)<12||c.label&&overlaps(c.label,box(x,y,1)))
  // An annotation identifies the estimated crossing. Only base() supplies
  // the pavement, from the same clipped scene geometry as the minimap.
  function drawStreams(g:Pen,v:View,chosen:POI|undefined,allowed:Set<POI>|undefined,filtered:boolean,occupied:Rect[],vacant:(b:Rect)=>boolean){
    streamHits=[]
    g.save();g.lineJoin='round'
    for(const point of streamPoints){
      const current=point.streets.find(p=>p.streetId===chosen?.streetId)
      const street=current??point.streets.find(p=>!allowed||allowed.has(p))
      if(!street||(!current&&!filtered&&v.k<.28))continue
      const [x,y]=project(v,point)
      if(!vacant(box(x,y,8)))continue
      const hit:CrossingHit={id:point.id,x,y,street}
      streamHits.push(hit)
      occupied.push(box(x,y,12))
      const ink=current?gold:'#97eafa'
      circle(g,x,y,8,'#12232c95',ink,2)
      circle(g,x,y,2.2,ink)
      const title=v.k>=.56||current?streamNotice:'推估过水'
      g.font=`600 12px ${font}`
      const half=g.measureText(title).width/2+9
      for(const [u,w] of [[0,-33],[0,33],[-half-15,0],[half+15,0],[-half,-33],[half,-33],[-half,33],[half,33]]){
        const tx=x+u,ty=y+w,rect:Rect=[tx-half,ty-13,tx+half,ty+13]
        if(!vacant(rect))continue
        g.strokeStyle=ink;g.lineWidth=1.3;g.beginPath()
        const radius=Math.hypot(u,w)
        g.moveTo(x+u*8/radius,y+w*8/radius);g.lineTo(tx,ty);g.stroke()
        g.fillStyle='#112731f5';g.strokeStyle=current?'#caa86b':'#4d93a6'
        g.beginPath();g.roundRect(rect[0],rect[1],half*2,26,7);g.fill();g.stroke()
        text(g,title,tx,ty+1,ink,12)
        hit.label=rect;occupied.push(rect);break
      }
    }
    g.restore()
  }
  let hits:Hit[]=[],visibleRoads:Road[]=[],rendered:Road[]=[],selectedBuilding=''
  let busMode=false
  function distanceTo(r:Road,x:number,z:number){
    let best=Infinity
    for(let i=1;i<r.line.length;i++){
      const [a,b]=r.line[i-1],dx=r.line[i][0]-a,dz=r.line[i][1]-b
      const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
      best=Math.min(best,Math.hypot(x-a-t*dx,z-b-t*dz))
    }
    return best
  }
  function pick(v:View,x:number,y:number){
    const hit=hits.find(h=>Math.hypot(h.x-x,h.y-y)<h.r+5||h.label&&overlaps(h.label,box(x,y,1)))
    if(busMode||hit?.points[0].category==='公交站')return hit?.points??[]
    const [wx,wz]=unproject(v,x,y)
    if(v.k>=1.25||selectedBuilding){
      const found=buildings.near(box(wx,wz,.01)).filter(b=>directory.has(b.id)&&inside(b.ring,wx,wz))
      if(found.length){
        const options=[...new Set(found.map(b=>directory.get(b.id)!))]
        return hit?[...options,...hit.points]:options
      }
    }
    if(hit)return hit.points
    if(v.k<.1)return []
    let nearest:POI|undefined,dist=8
    if(!rendered.some(r=>distanceTo(r,wx,wz)<r.width/2+3/v.k))return []
    for(const r of visibleRoads)if(r.street){
      const d=distanceTo(r,wx,wz)*v.k
      if(d<dist){nearest=r.street;dist=d}
    }
    return nearest?[nearest]:[]
  }
  type RegionHit={spot:RegionSpot,rect:Rect}
  let regions:RegionHit[]=[]
  const regionAt=(x:number,y:number)=>regions.find(({rect})=>overlaps(rect,box(x,y,2)))?.spot
  function drawRegions(g:Pen,v:View,spots:RegionSpot[],occupied:Rect[],vacant:(b:Rect)=>boolean){
    const district=spots.some(s=>s.towns.length>1)
    const small=v.w<620,size=small?12:district?15:13
    g.save();g.lineJoin='round'
    g.font=`600 ${size}px ${font}`;g.textAlign='left';g.textBaseline='middle'
    for(const spot of spots){
      const anchor=[spot,...spot.towns].map(t=>project(v,t)).find(([x,y])=>vacant(box(x,y,4)))
      if(!anchor)continue
      const [x,y]=anchor
      const count=String(spot.count),width=g.measureText(spot.title).width+g.measureText(count).width+29
      const h=size+13,dx=width/2+9,dy=h/2+9
      const offsets=[[0,-dy],[0,dy],[dx,0],[-dx,0],[dx-9,-dy],[9-dx,-dy],[dx-9,dy],[9-dx,dy]]
      if(district)offsets.push([0,-dy*2],[0,dy*2],[dx,-dy*2],[-dx,dy*2])
      let placed=false
      for(const [u,w] of offsets){
        const l=x+u-width/2,t=y+w-h/2,rect:Rect=[l-2,t-2,l+width+2,t+h+2]
        if(!vacant(rect))continue
        const ink=district?gold:aqua
        g.beginPath();g.moveTo(x,y);g.lineTo(x+u,y+w);g.strokeStyle=ink;g.lineWidth=1.2;g.stroke()
        g.beginPath();g.roundRect(l,t,width,h,7);g.fillStyle='#102127f5';g.fill()
        g.strokeStyle=district?'#b29464':'#47857e';g.lineWidth=1;g.stroke()
        g.fillStyle='#f1f3e9';g.fillText(spot.title,l+9,t+h/2+1)
        g.fillStyle=ink;g.fillText(count,l+width-9-g.measureText(count).width,t+h/2+1)
        regions.push({spot,rect});occupied.push(rect);placed=true;break
      }
      circle(g,x,y,placed?3.8:2.8,placed&&district?gold:aqua,'#0d242d',1.6)
      regions.push({spot,rect:box(x,y,6)});occupied.push(box(x,y,5))
    }
    g.restore()
  }
  function draw(g:Pen,v:View,live:Live,chosen:POI|undefined,allowed:Set<POI>|undefined,avoid:Rect[],spots?:RegionSpot[],featured?:POI,streamFilter=false,filmFilter=false,filmName?:(p:POI)=>string|undefined,network?:BusNetwork){
    const {k,w,h}=v
    busMode=!!network
    rendered=base(g,v)
    visibleRoads=k<.085?[]:streetLines.near(bounds(v,22)).filter(r=>!allowed||!!r.street&&allowed.has(r.street))
    const selected=chosen?.streetId&&corridors.get(chosen.streetId)
    if(selected){
      if(!live.route?.ok||live.waypoint?.id!==chosen?.id){
        for(const link of transport.linksFor(selected.id)){
          for(const path of pavementPaint(link)){
            if(overlaps(bounds(v,8),extent(path)))line(g,v,path,aqua,Math.min(5,Math.max(2,k*link.width)))
          }
        }
      }
      const detour=sceneData.detours.get(selected.id)?.changed
      g.save()
      if(detour)g.setLineDash([8/k,7/k])
      for(const segment of streetPaint(selected.id))line(g,v,segment,detour?'#ffb765':chosen?.kind==='street'?gold:aqua,detour?3.8:Math.max(3,Math.min(8,k*selected.width)))
      g.restore()
      if(detour)for(const [x,z] of [selected.points[0],selected.points.at(-1)!]){
        circle(g,...project(v,{x,z}),5,'#17252b','#ffbf78',2)
      }
    }
    drawCourts(g,v)
    network?.paint(g,v)
    guidance(g,v,live)
    selectedBuilding=buildingID(chosen)||buildingID(live.waypoint)
    highlightBuilding(g,v,selectedBuilding)
    const [px,py]=project(v,live),occupied:Rect[]=[box(px,py,21),...avoid]
    const vacant=(b:Rect)=>b[0]>2&&b[1]>2&&b[2]<w-2&&b[3]<h-2&&!occupied.some(other=>overlaps(b,other))
    hits=[];regions=[]
    // Reserve the gold entry halo before choosing a side for the stream
    // caption. It can sit just above a short street on a portrait screen.
    const reserved=[chosen,live.waypoint,featured].filter((p):p is POI=>!!p).map(p=>box(...project(v,p),28))
    if(filmFilter||network)streamHits=[]
    else drawStreams(g,v,chosen,allowed,streamFilter,occupied,b=>vacant(b)&&(b[2]-b[0]<=16||!reserved.some(r=>overlaps(b,r))))
    const houseView=allowed&&buildingID(allowed.values().next().value)
    const overview=network&&k<.032
    const visible=network?o.bus.points:streamFilter||spots||k<.2&&chosen&&live.route?.ok&&live.waypoint?.id===chosen.id?[]:
      filmFilter&&allowed?[...allowed].filter(p=>Math.abs(p.x-v.x)*k<w/2+35&&Math.abs(p.z-v.z)*k<h/2+35):
      houseView&&allowed?k>=1.25?[]:[...allowed].filter(p=>Math.abs(p.x-v.x)*k<w/2+35&&Math.abs(p.z-v.z)*k<h/2+35):
      k<.09&&!allowed?landmarks:allowed&&allowed.size<500?[...allowed]:marks.near(bounds(v,38))
    const candidates=visible.filter(p=>(!allowed||allowed.has(p))&&p.id!==chosen?.id&&p.id!==live.waypoint?.id&&p.id!==featured?.id)
    const rank=(p:POI)=>p.kind==='street'?2:isFront(p)?1:0
    const primary=(p:POI)=>p.kind==='site'||p.kind==='old'&&p.index!==undefined
    candidates.sort((a,b)=>rank(a)-rank(b)||Number(primary(b))-Number(primary(a))||a.id.localeCompare(b.id))
    const ports=filmFilter||network?[]:docks.filter(p=>(k>.018||live.route?.ferries?.some(f=>p.id.startsWith('dock:'+f.id+':'))||p.id.startsWith('dock:'+live.ferry?.id+':'))&&p.id!==chosen?.id&&p.id!==live.waypoint?.id)
    const waypoint=network&&(live.waypoint?.category!=='公交站'||!network.stops.has(live.waypoint.name))?undefined:live.waypoint
    const priority=[chosen,waypoint,featured,...ports].filter((p,i,arr):p is POI=>!!p&&arr.findIndex(r=>r?.id===p.id)===i)
    const bins=new Map<number,Hit[]>()
    for(const p of [...priority,...candidates]){
      if(buildingID(p)&&(priority.includes(p)?v.k>=.35:v.k>=1.25))continue
      let [x,y]=project(v,p)
      if(x< -30||y< -30||x>w+30||y>h+30)continue
      const active=priority.includes(p),level=rank(p)
      if(!active&&!allowed&&(level===2&&k<.42||level===1&&k<1.35))continue
      const r=p.category==='渡口'?13:active?17:p.category==='公交站'&&k<.14?8:level===0?14:level===1?11:9
      let anchor:Pair|undefined
      const d=Math.hypot(x-px,y-py)
      if(p.category==='渡口'){
        if(x<0||x>w||y<0||y>h)continue
        const free=(u:number,w:number)=>vacant(box(u,w,r+6))
        if(!free(x,y)){
          const offset=[[48,0],[-48,0],[0,-48],[0,48],[38,38],[-38,-38],[38,-38],[-38,38]].find(([a,b])=>free(x+a,y+b))
          if(!offset)continue
          anchor=[x,y];x+=offset[0];y+=offset[1]
        }
      }else if(d<r+23){
        if(!active&&(level>0||!primary(p))&&!allowed)continue
        anchor=[x,y]
        const angle=d>1?Math.atan2(y-py,x-px):-Math.PI/2
        x=px+Math.cos(angle)*(r+36);y=py+Math.sin(angle)*(r+36)
      }
      if(avoid.some(b=>overlaps(box(x,y,active&&p.category!=='渡口'?26:r+2),b)))continue
      if(!active&&streamHits.some(p=>Math.hypot(p.x-x,p.y-y)<r+14||p.label&&overlaps(p.label,box(x,y,r+4))))continue
      const i=Math.floor(x/42),j=Math.floor(y/42)
      let close:Hit|undefined
      if(!active)for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
        for(const other of bins.get(a*10000+b)??[]){
          if(Math.hypot(x-other.x,y-other.y)<r+other.r+7)close=other
        }
      }
      if(p.category==='渡口'&&hits.some(h=>Math.hypot(h.x-x,h.y-y)<h.r+r+5))continue
      if(close){
        if(!priority.includes(close.points[0])&&rank(close.points[0])===level)close.points.push(p)
        continue
      }
      const item={x,y,r,points:[p],anchor},key=i*10000+j
      hits.push(item);occupied.push(box(x,y,r+4))
      if(!bins.has(key))bins.set(key,[])
      bins.get(key)!.push(item)
    }
    g.lineJoin='round'
    for(const hit of [...hits].reverse()){
      const {x,y,r,points}=hit,p=points[0],active=chosen===p||p===featured
      if(hit.anchor){
        g.beginPath();g.moveTo(...hit.anchor);g.lineTo(x,y)
        g.strokeStyle=color(p);g.lineWidth=1.6;g.stroke()
        circle(g,...hit.anchor,3,color(p),'#142028',1)
      }
      if(active)circle(g,x,y,25,'#ffd18b24',gold,1.5)
      if(points.length>1){
        circle(g,x,y,overview?10:15,'#17242b',color(p),2)
        circle(g,x,y,overview?7:11,color(p)+'22')
        text(g,String(points.length),x,y+1,color(p),overview?10:12)
      }else if(p.category==='公交站'&&r===8){
        circle(g,x,y,overview?4:6,aqua,'#192d32',1.8)
      }else if(rank(p)===2&&!active&&!allowed&&p!==live.waypoint&&p.category!=='渡口'){
        circle(g,x,y,4,'#9cbfd7','#202d36',1.6)
      }else badge(g,x,y,p,r,active)
    }
    for(const hit of hits){
      const {x,y,r,points}=hit,p=points[0],active=priority.includes(p)
      if(!active&&(points.length>1&&!primary(p)||!allowed&&(rank(p)===2||rank(p)===1&&k<1.75)))continue
      if(!active&&(buildingID(p)||p.kind==='street'&&p.name.startsWith('未命名')))continue
      const sourceTitle=(filmFilter||active)?filmName?.(p):undefined
      const title=sourceTitle??(p.category==='渡口'?(p.id.endsWith(':1')?'岛侧码头':'大陆码头'):p===featured?'入口 · '+compactName(p.name).split(' · ')[0]:!active&&k<.12?p.name.split(/[（(·]/)[0].trim():footageName(buildingID(p)||p.id,compactName(p.name)))
      const name=title.length>16?title.slice(0,15)+'…':title,size=active?15:rank(p)?12:14
      g.font=`600 ${size}px ${font}`
      const half=g.measureText(name).width/2+5,off=r+9
      for(const [tx,ty] of [[x,y-off-10],[x,y+off+10],[x+off+half,y],[x-off-half,y],[x+off+half,y-24],[x-off-half,y-24]]){
        const b:Rect=[tx-half,ty-11,tx+half,ty+11]
        if(!vacant(b))continue
        occupied.push(b);hit.label=b
        text(g,name,tx,ty,active?gold:'#f4f4ed',size);break
      }
    }
    if(spots)drawRegions(g,v,spots,occupied,vacant)
    for(const s of transport.layers){
      if(!drawnLayers.includes(s.id))continue
      const mid=s.path[Math.floor((s.path.length-1)/2)],end=s.path[Math.floor(s.path.length/2)]
      const [x,y]=project(v,{x:(mid[0]+end[0])/2,z:(mid[1]+end[1])/2})
      const label=s.title+' · 推估',w=label.length*6+6
      for(const offset of [-19,19]){
        const rect:Rect=[x-w,y+offset-9,x+w,y+offset+9]
        if(vacant(rect)){occupied.push(rect);text(g,label,x,y+offset,'#ffdca6',12);break}
      }
    }
    if(k>.085){
      const seen=new Set<string>()
      for(const r of [...rendered,...visibleRoads].sort((a,b)=>b.level-a.level)){
        if(!r.name||/^(无$|无名|未命名|未标名)/.test(r.name)||r.name.includes('未命名')||r.name.length>14||seen.has(r.name))continue
        const size=r.level>=2?12:11,len=r.name.length*size+12
        for(let i=1;i<r.line.length;i++){
          const [ax,ay]=r.line[i-1],[bx,by]=r.line[i],dx=(bx-ax)*k,dy=(by-ay)*k
          if(Math.hypot(dx,dy)<len*.86)continue
          const [tx,ty]=project(v,{x:(ax+bx)/2,z:(ay+by)/2})
          const a=Math.atan2(dy,dx)+(dx<0?Math.PI:0)
          const ex=Math.abs(Math.cos(a))*len/2+12,ey=Math.abs(Math.sin(a))*len/2+12
          const b:Rect=[tx-ex,ty-ey,tx+ex,ty+ey]
          if(!vacant(b))continue
          if(r.street&&!rendered.some(rd=>distanceTo(rd,(ax+bx)/2,(ay+by)/2)<rd.width*.55))continue
          occupied.push(b);seen.add(r.name);g.save();g.translate(tx,ty);g.rotate(a)
          text(g,r.name,0,0,'#c7d2d4',size,500);g.restore();break
        }
      }
    }
    cursor(g,v,live)
  }

  // A larger north-up backing canvas allows smooth movement without re-tracing the city.
  const backing=document.createElement('canvas'),buffer=backing.getContext('2d')!
  let previous:View|undefined,lastFrame='',lastRoute:Pair[]|undefined
  function radar(canvas:HTMLCanvasElement){
    const live=o.live(),{width:w,height:h}=canvas
    const k=w/(live.air?1050:470)
    const key=[Math.round(live.x*k*2),Math.round(live.z*k*2),Math.round(live.yaw*140),w,h,k,live.waypoint?.id,live.ferry?.id].join(',')
    if(lastFrame===key&&lastRoute===live.route?.path)return
    lastFrame=key;lastRoute=live.route?.path
    const g=canvas.getContext('2d')!,v={x:live.x,z:live.z,k,w,h}
    if(!previous||previous.k!==k||previous.h!==h*2||Math.abs(live.x-previous.x)*k>w*.44||Math.abs(live.z-previous.z)*k>h*.44){
      previous={...v,w:w*2,h:h*2};backing.width=w*2;backing.height=h*2
      canvas.dataset.extentMeters=String(Math.round(w/k))
      base(buffer,previous,true)
      const done:Rect[]=[]
      const points=[...o.bus.points,...marks.near(bounds(previous)).filter(p=>p.kind!=='street')]
      for(const p of points.sort((a,b)=>Number(isFront(a))-Number(isFront(b)))){
        const [x,y]=project(previous,p),r=isFront(p)?6:21
        if(x<0||y<0||x>previous.w||y>previous.h)continue
        const b=box(x,y,r+4)
        if(done.some(rect=>overlaps(b,rect)))continue
        done.push(b)
        if(r===6)circle(buffer,x,y,r,aqua,'#1c282e',3)
        else badge(buffer,x,y,p,r)
      }
    }
    g.save();g.setTransform(1,0,0,1,0,0)
    const [u,t]=project(previous,live)
    g.drawImage(backing,u-w/2,t-h/2,w,h,0,0,w,h)
    guidance(g,v,live,true);highlightBuilding(g,v,buildingID(live.waypoint),true);cursor(g,v,live,true);g.restore()
  }
  const visibleIDs=()=>({ferries:drawnFerries,layers:drawnLayers,docks:hits.filter(h=>h.points[0].category==='渡口').map(h=>({id:h.points[0].id,x:h.x,y:h.y})),crossings:streamHits.map(({id,x,y,street,label})=>({id,x,y,streetId:street.streetId,label})),labels:regions.filter(r=>r.rect[2]-r.rect[0]>12).map(({spot,rect})=>({title:spot.title,rect,keys:spot.towns.map(t=>t.key)})),buildings:drawnBuildings,roads:drawnRoads,links:drawnLinks,radar:{ferries:radarFerries,layers:radarLayers,buildings:radarBuildings,roads:radarRoads,links:radarLinks}})
  return {world,draw,pick,docks,regionAt,crossingAt,radar,directory,visibleIDs,streetPaint}
}
