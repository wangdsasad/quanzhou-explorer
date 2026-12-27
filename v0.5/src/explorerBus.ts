import type {POI} from './explorerTypes'
import type {Pair} from './geometry'
import type {View} from './explorerMap'
import {lines,matchesLine,routeStops} from './transit/routes'
import {schematicOnly,viaPoints} from './transit/shape'

type Link={a:POI,b:POI,via:Pair[],colors:string[]}

// Cache edges by station pair, keeping the live platform objects. Boarding
// from the opposite curb can move a stop even while its route stays the same.
export function busNetwork(points:POI[],filter:string){
  const available=new Map(points.map(p=>[p.name,p]))
  const stops=new Map<string,POI>()
  const links=new Map<string,Link>()
  for(const line of lines){
    if(!matchesLine(line,filter))continue
    const names=routeStops(line)
    for(let i=1;i<names.length;i++){
      const a=available.get(names[i-1]),b=available.get(names[i])
      if(!a||!b)continue
      stops.set(a.name,a);stops.set(b.name,b)
      const key=[a.name,b.name].sort().join('>')
      if(!links.has(key))links.set(key,{a,b,via:viaPoints(a.name,b.name),colors:[]})
      const {colors}=links.get(key)!
      if(!colors.includes(line.color))colors.push(line.color)
    }
  }
  function extent():Pair[]{
    const path:Pair[]=[]
    for(const {x,z} of stops.values())path.push([x,z])
    for(const edge of links.values())path.push(...edge.via)
    return path
  }
  function paint(g:CanvasRenderingContext2D,v:View){
    const left=v.w/2-v.x*v.k,top=v.h/2-v.z*v.k
    g.save()
    g.lineCap='round'
    for(const edging of [true,false])for(const {a,b,via,colors} of links.values()){
      const dashed=schematicOnly(a.name,b.name)
      if(dashed)g.setLineDash([8,8])
      const width=Math.min(4,1.7+v.k*20,12/colors.length)
      let x=left+a.x*v.k,y=top+a.z*v.k
      for(let i=0;i<=via.length;i++){
        const u=left+(via[i]?.[0]??b.x)*v.k,w=top+(via[i]?.[1]??b.z)*v.k
        if(Math.max(x,u)>-10&&Math.min(x,u)<v.w+10&&Math.max(y,w)>-10&&Math.min(y,w)<v.h+10){
          const len=Math.hypot(u-x,w-y)||1
          const stroke=(ink:string,size:number,offset:number)=>{
            const dx=(w-y)/len*offset,dy=(x-u)/len*offset
            g.beginPath();g.moveTo(x+dx,y+dy);g.lineTo(u+dx,w+dy)
            g.strokeStyle=ink;g.lineWidth=size;g.stroke()
          }
          if(edging)stroke('#ebfff7bf',colors.length*width+1.6,0)
          else colors.forEach((ink,n)=>stroke(ink,width,(n-(colors.length-1)/2)*width))
        }
        x=u;y=w
      }
      if(dashed)g.setLineDash([])
    }
    g.fillStyle='#e5fff2';g.strokeStyle='#1b373b';g.lineWidth=1.7
    for(const p of stops.values()){
      g.beginPath()
      g.arc(left+p.x*v.k,top+p.z*v.k,v.k<.032?2.4:4.5,0,2*Math.PI)
      g.fill();g.stroke()
    }
    g.restore()
  }
  return {filter,stops,extent,paint}
}
export type BusNetwork=ReturnType<typeof busNetwork>
