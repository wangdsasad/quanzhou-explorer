import type {Pair} from './geometry'
import type {ExplorerOptions,Live,POI} from './explorerTypes'
import {buildingDirectory,buildingID,inside,landmarkAnchors,reviewed,sceneData,streetPaint,type BuildingLink} from './explorerScene'
import {aqua,color,glyph,gold,gps,isFront,symbol} from './explorerIcons'
import {lines,matchesLine,routeStops} from './transit/routes'
import {viaPoints} from './transit/shape'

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
const cityInks={
  ground:'#1d292e',water:['#154859','#286073'],park:['#29493e','#365a49'],
  block:['#344148','#48545a'],front:['#665840','#ac9160'],lane:'#66908d',
  roads:['#526269','#64747b','#849199','#a9b2b2'],curb:'#142024'
}
const radarInks={
  ground:'#211d38',water:['#16465f','#216582'],park:['#284758','#396174'],
  block:['#40385c','#51486c'],front:['#604466','#8c6480'],lane:'#706595',
  roads:['#6b628b','#887da5','#aa9fca','#cdc3ea'],curb:'#171329',
  route:'#ff6595',cursor:'#62f4dd'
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
  const roads=new Index<Road>(),land=new Index<{path:Path2D,water:boolean}>()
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
    if(survey.length>=2)streetLines.add({id:c.id,line:survey,width:c.width,level:1,name:c.name,street:streetPois.get(c.id)},extent(survey))
  }
  for(const row of sceneData.roads){
    const {id,points:line,width}=row
    const level=width>=12?3:width>=7?2:width>=4?1:0
    roads.add({id,line,width,level,name:names.get(id)??'',street:streetPois.get(streetIds.get(id)??'')},extent(line))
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
  let drawnBuildings:string[]=[],drawnRoads:string[]=[],drawnLinks:string[]=[]
  let radarBuildings:string[]=[],radarRoads:string[]=[],radarLinks:string[]=[]
  function baseLayer(v:View){
    const visible=bounds(v,26)
    return {shapes:v.k>=.13?buildings.near(visible):[],local:roads.near(visible),paths:v.k>=.32?approaches.near(visible):[]}
  }

  function base(g:Pen,v:View,mini=false){
    g.save()
    const {w,h,k}=v,visible=bounds(v,22),inks=mini?radarInks:cityInks
    g.fillStyle=inks.ground;g.fillRect(0,0,w,h)
    g.translate(w/2,h/2);g.scale(k,k);g.translate(-v.x,-v.z)
    g.lineJoin='round';g.lineCap='round'
    const patches=land.near(visible)
    for(const water of [false,true]){
      const [fill,stroke]=water?inks.water:inks.park
      g.fillStyle=fill;g.strokeStyle=stroke;g.lineWidth=.9/k
      for(const shape of patches)if(shape.water===water){g.fill(shape.path,'evenodd');g.stroke(shape.path)}
    }
    const {shapes,local,paths}=baseLayer(v)
    if(k>=.13){
      for(const special of [false,true]){
        const [fill,stroke]=special?inks.front:inks.block
        g.beginPath()
        for(const h of shapes)if(h.special===special){trace(g,h.ring);g.closePath()}
        g.fillStyle=fill;g.fill()
        if(k>.42){g.strokeStyle=stroke;g.lineWidth=.65/k;g.stroke()}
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
        g.strokeStyle=layer?inks.roads[i]:inks.curb
        for(const [metres,rows] of widths){
          const width=Math.max([.9,1.45,2.1,3.4][i]*(k<.07?.48:mini?2.3:1),metres*k)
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
      g.strokeStyle=inks.lane;g.lineWidth=Math.max(.95/k,.98);g.beginPath()
      for(const link of paths)trace(g,link.path)
      g.stroke()
    }
    if(k>=1.25&&!mini){
      g.lineWidth=1.4/k
      for(const b of shapes)if(reviewed.has(b.id)){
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
  function guidance(g:Pen,v:View,live:Live,mini=false){
    if(live.route?.ok){
      line(g,v,live.route.path,mini?radarInks.route:gps,mini?9:5)
      const last=live.route.path.at(-1)
      if(last)circle(g,...project(v,{x:last[0],z:last[1]}),mini?8:5,mini?radarInks.route:'#412d68','#f1e4ff',2)
    }
    if(!live.waypoint)return
    const id=buildingID(live.waypoint)
    if(id&&!mini&&v.k>=.35)return
    const [x,y]=id?project(v,{x:live.waypoint.door[0],z:live.waypoint.door[1]}):project(v,live.waypoint)
    if(mini){
      const a=v.w/2,b=v.h/2,dx=x-a,dy=y-b
      // Clamp along the bearing, leaving room for the diamond and compass rim.
      const f=Math.max(1,Math.hypot(dx,dy)/(Math.min(a,b)*.82))
      g.save();g.translate(a+dx/f,b+dy/f);g.rotate(Math.PI/4)
      g.fillStyle=radarInks.route;g.strokeStyle=radarInks.curb;g.lineWidth=8;g.strokeRect(-10,-10,20,20)
      g.strokeStyle='#fff';g.lineWidth=3;g.fillRect(-10,-10,20,20);g.strokeRect(-10,-10,20,20);g.restore()
    }else circle(g,x,y,24,'#bc91ff30',gps,2.5)
  }
  function cursor(g:Pen,v:View,live:Live,mini=false){
    const [x,y]=project(v,live)
    g.save();g.translate(x,y);g.rotate(Math.PI-live.yaw)
    if(mini)g.scale(2,2)
    const grad=g.createRadialGradient(0,0,0,0,0,69)
    const glow=mini?radarInks.cursor:'#39e5e6'
    grad.addColorStop(0,glow+(mini?'dc':'a6'));grad.addColorStop(1,glow+'00')
    g.beginPath();g.moveTo(0,0);g.arc(0,0,69,-2.22,-.92);g.fillStyle=grad;g.fill()
    if(mini)circle(g,0,0,18,'#211d3866',glow+'80')
    else circle(g,0,0,18,'#3cdcdc32','#67f8f685')
    g.beginPath();g.moveTo(0,-13);g.lineTo(8.8,8.8);g.lineTo(0,5);g.lineTo(-8.8,8.8);g.closePath()
    g.lineJoin='round';g.strokeStyle=mini?radarInks.curb:'#0b2f39';g.lineWidth=mini?6:5;g.stroke()
    g.fillStyle=mini?radarInks.cursor:'#33dedf';g.fill();g.strokeStyle='#efffff';g.lineWidth=2;g.stroke();g.restore()
  }
  function badge(g:Pen,x:number,y:number,p:POI,r:number,active=false,ink=active?gold:color(p)){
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

  let hits:Hit[]=[],visibleRoads:Road[]=[],rendered:Road[]=[],selectedBuilding=''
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
    if(hit?.points[0].category==='公交站')return hit.points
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
  // These are schematic connections between stops, never walking directions.
  // Keep parallel services distinct on common segments, even in reverse order.
  function transitLayer(g:Pen,v:View,lineId:string){
    const stops=new Map(o.bus.points.map(p=>[p.name,project(v,p)]))
    const links=new Map<string,{a:Pair;b:Pair;colors:string[]}>()
    const active=new Set<string>()
    for(const row of lines){
      if(!matchesLine(row,lineId))continue
      const path=routeStops(row)
      for(const name of path)active.add(name)
      for(let i=1;i<path.length;i++){
        const u=path[i-1],w=path[i],a=stops.get(u),b=stops.get(w)
        if(!a||!b)continue
        const route=[a,...viaPoints(u,w).map(([x,z])=>project(v,{x,z})),b]
        for(let j=1;j<route.length;j++){
          const a=route[j-1],b=route[j]
          const key=[a.join(','),b.join(',')].sort().join('|')
          if(!links.has(key))links.set(key,{a,b,colors:[]})
          const palette=links.get(key)!.colors
          if(!palette.includes(row.color))palette.push(row.color)
        }
      }
    }
    g.save();g.lineCap='round'
    for(const edging of [true,false])for(const {a,b,colors} of links.values()){
      const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1
      const stroke=(offset:number,ink:string,width:number)=>{
        const x=dy/d*offset,y=-dx/d*offset
        g.beginPath();g.moveTo(a[0]+x,a[1]+y);g.lineTo(b[0]+x,b[1]+y)
        g.strokeStyle=ink;g.lineWidth=width;g.stroke()
      }
      const width=Math.min(4,1.7+v.k*20,12/colors.length)
      if(edging)stroke(0,'#ebfff7bf',colors.length*width+1.6)
      else colors.forEach((ink,i)=>stroke((i-(colors.length-1)/2)*width,ink,width))
    }
    for(const [name,p] of stops){
      if(!active.has(name))continue
      circle(g,...p,v.k<.032?2.4:4.5,'#e5fff2','#1b373b',1.7)
    }
    g.restore()
  }
  function draw(g:Pen,v:View,live:Live,chosen:POI|undefined,allowed:Set<POI>|undefined,avoid:Rect[],busLine?:string){
    const {k,w,h}=v
    rendered=base(g,v)
    visibleRoads=streetLines.near(bounds(v,22)).filter(r=>!allowed||!!r.street&&allowed.has(r.street))
    const selected=chosen?.streetId&&corridors.get(chosen.streetId)
    if(selected){
      const detour=sceneData.detours.get(selected.id)?.changed
      g.save()
      if(detour)g.setLineDash([8/k,7/k])
      for(const segment of streetPaint(selected.id))line(g,v,segment,detour?'#ffb765':chosen?.kind==='street'?gold:aqua,detour?3.8:Math.max(3,Math.min(8,k*selected.width)))
      g.restore()
      if(detour)for(const [x,z] of [selected.points[0],selected.points.at(-1)!]){
        circle(g,...project(v,{x,z}),5,'#17252b','#ffbf78',2)
      }
    }
    if(busLine!==undefined)transitLayer(g,v,busLine)
    guidance(g,v,live)
    selectedBuilding=buildingID(chosen)||buildingID(live.waypoint)
    highlightBuilding(g,v,selectedBuilding)
    const [px,py]=project(v,live),occupied:Rect[]=[box(px,py,21),...avoid]
    const vacant=(b:Rect)=>b[0]>2&&b[1]>2&&b[2]<w-2&&b[3]<h-2&&!occupied.some(other=>overlaps(b,other))
    hits=[]
    const overview=busLine!==undefined&&k<.032
    const visible=busLine!==undefined?o.bus.points:k<.09&&!allowed?landmarks:marks.near(bounds(v,38))
    const candidates=visible.filter(p=>(!allowed||allowed.has(p))&&p.id!==chosen?.id&&p.id!==live.waypoint?.id)
    const rank=(p:POI)=>p.kind==='street'?2:isFront(p)?1:0
    const primary=(p:POI)=>p.kind==='site'||p.kind==='old'&&p.index!==undefined
    candidates.sort((a,b)=>rank(a)-rank(b)||Number(primary(b))-Number(primary(a))||a.id.localeCompare(b.id))
    const priority=[chosen,live.waypoint].filter((p,i):p is POI=>!!p&&(i===0||p.id!==chosen?.id))
    const bins=new Map<number,Hit[]>()
    for(const p of [...priority,...candidates]){
      if(buildingID(p)&&v.k>=.35)continue
      let [x,y]=project(v,p)
      if(x< -30||y< -30||x>w+30||y>h+30)continue
      const active=priority.includes(p),level=rank(p)
      if(!active&&!allowed&&(level===2&&k<.42||level===1&&k<1.35))continue
      const r=active?17:p.category==='公交站'&&k<.14?8:level===0?14:level===1?11:9
      let anchor:Pair|undefined
      const d=Math.hypot(x-px,y-py)
      if(d<r+23){
        if(!active&&(level>0||!primary(p))&&!allowed)continue
        anchor=[x,y]
        const angle=d>1?Math.atan2(y-py,x-px):-Math.PI/2
        x=px+Math.cos(angle)*(r+36);y=py+Math.sin(angle)*(r+36)
      }
      if(avoid.some(b=>overlaps(box(x,y,active?26:r+2),b)))continue
      const i=Math.floor(x/42),j=Math.floor(y/42)
      let close:Hit|undefined
      if(!active)for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
        for(const other of bins.get(a*10000+b)??[]){
          if(Math.hypot(x-other.x,y-other.y)<r+other.r+7)close=other
        }
      }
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
      const {x,y,r,points}=hit,p=points[0],active=chosen===p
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
      }else if(rank(p)===2&&!active&&!allowed&&p!==live.waypoint){
        circle(g,x,y,4,'#9cbfd7','#202d36',1.6)
      }else badge(g,x,y,p,r,active)
    }
    for(const hit of hits){
      const {x,y,r,points}=hit,p=points[0],active=priority.includes(p)
      if(!active&&(points.length>1&&!primary(p)||!allowed&&(rank(p)===2||rank(p)===1&&k<1.75)))continue
      const title=!active&&k<.12?p.name.split(/[（(·]/)[0].trim():p.name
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
    if(k>.085){
      const seen=new Set<string>()
      for(const r of [...rendered,...visibleRoads].sort((a,b)=>b.level-a.level)){
        if(!r.name||/^(无$|无名|未命名|未标名)/.test(r.name)||r.name.length>14||seen.has(r.name))continue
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
  const radarMarks:{x:number,y:number,r:number,p:POI}[]=[]
  let previous:View|undefined,lastFrame='',lastRoute:Pair[]|undefined
  function radar(canvas:HTMLCanvasElement){
    const live=o.live(),{width:w,height:h}=canvas
    const k=w/(live.air?1050:470)
    const key=[Math.round(live.x*k*2),Math.round(live.z*k*2),Math.round(live.yaw*140),w,h,k,live.waypoint?.id].join(',')
    if(lastFrame===key&&lastRoute===live.route?.path)return
    lastFrame=key;lastRoute=live.route?.path
    const g=canvas.getContext('2d')!,v={x:live.x,z:live.z,k,w,h}
    if(!previous||previous.k!==k||previous.h!==h*2||Math.abs(live.x-previous.x)*k>w*.44||Math.abs(live.z-previous.z)*k>h*.44){
      previous={...v,w:w*2,h:h*2};backing.width=w*2;backing.height=h*2
      canvas.dataset.extentMeters=String(Math.round(w/k))
      base(buffer,previous,true)
      radarMarks.length=0
      const done:Rect[]=[]
      const points=[...o.bus.points,...marks.near(bounds(previous)).filter(p=>p.kind!=='street')]
      for(const p of points.sort((a,b)=>Number(isFront(a))-Number(isFront(b)))){
        const [x,y]=project(previous,p),r=isFront(p)?6:21
        if(x<0||y<0||x>previous.w||y>previous.h)continue
        const b=box(x,y,r+4)
        if(done.some(rect=>overlaps(b,rect)))continue
        done.push(b)
        radarMarks.push({x,y,r,p})
      }
    }
    g.save();g.setTransform(1,0,0,1,0,0)
    const [u,t]=project(previous,live)
    g.drawImage(backing,u-w/2,t-h/2,w,h,0,0,w,h)
    // Keep symbols whole at the moving circular edge and clear of the player.
    const radius=Math.min(w,h)/2
    for(const {x,y,r,p} of radarMarks){
      const dx=x-u,dy=y-t,d=Math.hypot(dx,dy)
      const room=Math.min(d-32,radius-d-4)-r
      if(room<=0||p.id===live.waypoint?.id)continue
      g.globalAlpha=Math.min(1,room/12)
      if(r===6)circle(g,w/2+dx,h/2+dy,r,aqua,radarInks.curb,3)
      else badge(g,w/2+dx,h/2+dy,p,r,true,color(p))
    }
    g.globalAlpha=1
    guidance(g,v,live,true);highlightBuilding(g,v,buildingID(live.waypoint),true);cursor(g,v,live,true);g.restore()
  }
  const visibleIDs=()=>({buildings:drawnBuildings,roads:drawnRoads,links:drawnLinks,radar:{buildings:radarBuildings,roads:radarRoads,links:radarLinks}})
  return {world,draw,pick,radar,directory,visibleIDs,streetPaint}
}
