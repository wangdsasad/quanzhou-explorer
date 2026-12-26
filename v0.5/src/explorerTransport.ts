import type {Pair} from './geometry'
import type {PathResult} from './explorerTypes'
import {layers5,type Passage5} from '../expansion/world/layers5'
import {roadLinks} from './roadRouterData'
import {ferryRoutes,type FerryRoute} from './roadRouterFerry'
import {polyLength,sceneData} from './explorerScene'

type Surface=Passage5&{path:Pair[],title:string,underground:boolean}
type Link=(typeof roadLinks)[number]&{separated?:boolean,structureId?:string}
type Transport={mode:'walk'|'ferry',path:Pair[],distance:number,label:string,id?:string,from?:Pair,to?:Pair}
const labels={overpass:'人行天桥',footbridge:'过水步桥',underAqueduct:'渡槽下层'}
const layers:Surface[]=layers5.map(s=>({...s,path:s.deck,title:labels[s.kind],underground:s.kind==='underAqueduct'}))
const byStreet=new Map<string,Link[]>()
for(const link of roadLinks)for(const id of link.streetIds??[]){
  const row=byStreet.get(id)??[]
  row.push(link);byStreet.set(id,row)
}
const linksFor=(id:string)=>byStreet.get(id)??[]
function layersFor(id:string){
  const list=linksFor(id)
  return layers.filter(s=>s.streetIds?.includes(id)||list.some(l=>l.id===s.id||l.structureId===s.id))
}
const routes=ferryRoutes.filter(r=>r.water.length>=2)
const routeFor=(id:string)=>routes.find(r=>r.streetIds.includes(id))
const byID=(id:string)=>routes.find(r=>r.id===id)
export const waterColor='#65e4ff',boardingColor='#ffc87a'
// Every leg owns a separate polyline. Neither the navigation stroke nor the
// mini-map joins the last point of a walk to the first point of another one.
export function journey(route?:PathResult):Transport[]{
  if(!route?.ok)return []
  const legs=route.ferries??[]
  const parts:Transport[]=legs.length&&!route.path.length?[]:[{mode:'walk',path:route.path,distance:legs.length?polyLength(route.path):route.distance,label:legs.length?'步行至码头':'步行'}]
  for(const [i,leg] of legs.entries()){
    parts.push({mode:'ferry',id:leg.id,label:leg.name,path:leg.water,from:leg.from,to:leg.to,distance:leg.distance})
    parts.push({mode:'walk',label:i===legs.length-1?'下船后步行':'步行换乘',path:leg.after,distance:polyLength(leg.after)})
  }
  return parts
}
export function drawShipping(g:CanvasRenderingContext2D,water:Pair[],from:Pair,to:Pair,active:boolean,k:number,mini=false,atlas=false){
  if(!water.length)return
  g.save()
  g.lineCap='round';g.lineJoin='round'
  const width=mini?5:active?3.6:atlas?2.8:2.2
  g.beginPath()
  g.moveTo(...from);g.lineTo(...water[0])
  g.moveTo(...water[water.length-1]);g.lineTo(...to)
  g.strokeStyle=atlas?'#b87944':boardingColor;g.lineWidth=Math.max(width/k,1.35);g.stroke()
  g.beginPath();g.moveTo(...water[0])
  for(let i=1;i<water.length;i++)g.lineTo(...water[i])
  g.setLineDash([width*2.6/k,width*2/k])
  if(active){
    g.strokeStyle='#06262e';g.lineWidth=(width+3)/k;g.stroke()
  }
  g.strokeStyle=atlas?'#1e6b88':active?waterColor:'#6acadebb';g.lineWidth=width/k;g.stroke()
  g.restore()
}
export function drawLayers(g:CanvasRenderingContext2D,k:number,box:number[],mini=false,atlas=false){
  if(k<.22)return []
  const drawn:Surface[]=[]
  for(const s of layers){
    if(!s.path.some(([x,z])=>x>=box[0]-300&&x<=box[2]+300&&z>=box[1]-300&&z<=box[3]+300))continue
    // Only emphasize structures for which the scene exporter has installed
    // the actual deck. Missing scene geometry must stay visible to QA.
    const deck=sceneData.indexedRoads.get(s.id)?.find(row=>row.kind===s.kind&&row.points.length&&
      Math.hypot(row.points[0][0]-s.deck[0][0],row.points[0][1]-s.deck[0][1])<.02)
    if(!deck)continue
    drawn.push(s)
    const width=Math.max(s.width,(mini?4:2.4)/k)
    g.save();g.lineCap='butt';g.lineJoin='round'
    g.beginPath();g.moveTo(...deck.points[0])
    for(let j=1;j<deck.points.length;j++)g.lineTo(...deck.points[j])
    if(s.underground)g.setLineDash([6/k,4/k])
    g.lineWidth=width+2.6/k;g.strokeStyle=atlas?'#736453':'#192229';g.stroke()
    g.lineWidth=width;g.strokeStyle=atlas?'#fff5d7':s.underground?'#a5a5c4':'#cebd98';g.stroke()
    if(s.aqueduct){
      const {points,width}=s.aqueduct
      g.setLineDash([]);g.beginPath();g.moveTo(...points[0])
      for(let j=1;j<points.length;j++)g.lineTo(...points[j])
      g.strokeStyle=atlas?'#857761':'#ad9f83';g.lineWidth=Math.max(width+.42,4/k);g.stroke()
      g.strokeStyle=atlas?'#478790':'#367f8a';g.lineWidth=Math.max(width,2/k);g.stroke()
    }
    g.restore()
  }
  return drawn
}
export function ferryExtent(r:FerryRoute){return [r.main,...r.water,r.island]}
export const transport={connections:roadLinks,routes,byID,routeFor,linksFor,layersFor,layers}
