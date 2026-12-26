import {readFileSync} from 'node:fs'
export const json=file=>JSON.parse(readFileSync(new URL('../../'+file,import.meta.url),'utf8'))
export const baseline=json('验收/通行返工/基线/逐街通行.json').streets.filter(s=>s.runs.some(r=>r.causes.some(c=>c[0]!=='water')))
const groups=['fz','jn','js','lc']
export const roads=groups.flatMap(g=>json('expansion/'+g+'/corridors.json'))
export const places=groups.flatMap(g=>json('expansion/'+g+'/places.json')).map(p=>({...p,x:(p.lon-118.5865803)*101020,z:(24.9153194-p.lat)*110770}))
export const sites=json('public/region.json').sites.map(([x,z,yaw],i)=>({x,z,yaw,id:['mintai','quanzhouMuseum'][i],radius:i?180:130}))
export const siteFor=s=>places.find(p=>p.id===s.runs.at(-1).causes[0][1])??sites[+(s.id.endsWith('d0ad96'))]
export const local=(p,[x,z])=>[(x-p.x)*Math.cos(p.yaw)-(z-p.z)*Math.sin(p.yaw),(x-p.x)*Math.sin(p.yaw)+(z-p.z)*Math.cos(p.yaw)]
export const world=(p,[u,v])=>[p.x+u*Math.cos(p.yaw)+v*Math.sin(p.yaw),p.z-u*Math.sin(p.yaw)+v*Math.cos(p.yaw)]
export const round=v=>+v.toFixed(2)
export function nearby(p,d=p.radius) {
 return roads.flatMap(r=>{
  const pts=r.points.map(pt=>local(p,pt)),localPts=new Map()
  for(let i=1;i<pts.length;i++){
   const [x,z]=pts[i-1],[u,v]=pts[i],t=Math.max(0,Math.min(1,(-x*(u-x)-z*(v-z))/((u-x)**2+(v-z)**2)))
   if(Math.hypot(x+t*(u-x),z+t*(v-z))<=d+r.width/2)for(const k of [i-1,i])localPts.set(k,pts[k].map(round))
  }
  return localPts.size?[{id:r.id.slice(-6),width:r.width,entry:local(p,r.entry).map(round),points:[...localPts.values()]}]:[]
 })
}
if(process.argv.includes('--list'))for(const p of new Set(baseline.map(siteFor)))console.log(p.id,p.x,p.z,p.yaw,p.radius,JSON.stringify(nearby(p)))
