import {readFile,writeFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import {stripTypeScriptTypes} from 'node:module'
const file=n=>new URL(n,import.meta.url),read=n=>readFile(file(n),'utf8')
const test=process.argv.includes('--proposal')
const {pieces}=JSON.parse(gunzipSync(await readFile(file('current.json.gz'))))
const root='../../../expansion/world/'
const data=JSON.parse(await read(root+'layers5.json'))
for(const line of data)if(test&&/-666$|-579$|-632$/.test(line.id)){
 const [a,b]=line.points,d=Math.hypot(a[0]-b[0],a[1]-b[1])
 if(line.id.endsWith('-666')){line.end=80.4;line.ramp=19}
 if(line.id.endsWith('-579')){line.end=81;line.ramp=17}
 if(line.id.endsWith('-632'))line.deck=line.deck.map(([x,z])=>[x,z-2])
 else line.deck=[line.start,line.start+line.ramp,line.end-line.ramp,line.end].map(s=>[a[0]+(b[0]-a[0])*s/d,a[1]+(b[1]-a[1])*s/d])
}
const source=(await read(root+'layers5.ts')).replace("import raw from './layers5.json?raw'",()=> 'const raw='+JSON.stringify(JSON.stringify(data)))
const {layerFloor}=await import('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(source)).toString('base64'))
const results=[]
for(const l of data){
 const x=l.deck.map(p=>p[0]),y=l.deck.map(p=>p[1])
 const x0=Math.min(...x)-2,x1=Math.max(...x)+2,y0=Math.min(...y)-2,y1=Math.max(...y)+2
 const nearby=pieces.filter(([,a,b])=>!(Math.max(a[0],b[0])<x0||Math.min(a[0],b[0])>x1||Math.max(a[1],b[1])<y0||Math.min(a[1],b[1])>y1))
 const issues=[],edges=new Map()
 for(const [,p,q] of nearby)for(const [a,b] of [[p,q],[q,p]]){
  const k=a.join()
  if(!edges.has(k))edges.set(k,{a,next:[]})
  edges.get(k).next.push(b)
 }
 let samples=0
 for(const step of [.08,.31,.4]){
 const seen=new Set(),queue=Array.from(edges.values(),({a})=>[a,0])
 for(const [a,prior] of queue){
  const key=a.join()+'/'+prior
  if(seen.has(key))continue
  seen.add(key)
  for(const b of edges.get(a.join()).next){
  const n=Math.max(1,Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/step))
  let h=prior
  for(let j=0;j<=n;j++){
   const s=j/n,u=a[0]+(b[0]-a[0])*s,v=a[1]+(b[1]-a[1])*s
   const z=layerFloor(u,v,h)??0
   samples++
   if(Math.abs(z-h)>.54){issues.push({a,b,step,at:[u,v],h,z});break}
   h=z
   if(j===n&&h!==0)queue.push([b,h])
  }
  }
  }
 }
 if(issues.length||/-666$|-579$|-632$/.test(l.id))console.log(l.id,l.kind,l.ramp,l.end,nearby.length,issues.length,issues[0])
 results.push({id:l.id,start:l.start,end:l.end,near:nearby.length,samples,issues})
}
await writeFile(file(test?'ramp-proposal.json':'ramp.json'),JSON.stringify(results,null,1)+'\n')
