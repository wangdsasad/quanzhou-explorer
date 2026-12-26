// Offline, read-only independent test of the actual world collision probe. Results are point samples, not proof of routability.
import {chromium} from 'playwright'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
const phase=process.argv[2]??'修后'
const file=new URL('../../网上泉州·逐街漫游.html',import.meta.url),out=new URL('./巡检/',import.meta.url)
await mkdir(out,{recursive:true})
const sha=async()=>createHash('sha256').update(await readFile(file)).digest('hex')
const report={sha:await sha(),errors:[],step:1,streets:0,meters:0,samples:0,faults:0,blocked:0,noFloor:0,noSide:0,details:[]}
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const page=await b.newPage({viewport:{width:800,height:520},offline:true})
page.on('pageerror',e=>report.errors.push(e.message))
try{
 await page.goto(file.href+'#west',{timeout:110000})
 await page.waitForFunction(()=>window.quanzhou&&!document.querySelector('#loading'),null,{timeout:90000})
 await page.keyboard.press('h')
 const n=await page.evaluate(()=>window.quanzhou.streetIds.length)
 for(let start=0;start<n;start+=192){
  const batch=await page.evaluate(start=>{
   let q=window.quanzhou
   return q.streetIds.slice(start,start+192).map(id=>{
    let {district,town,name,width,points}=q.getStreet(id),meters=0,samples=0,faults=0,blocked=0,noFloor=0,noSide=0,runs=[],run=null
    const valid=p=>Number.isFinite(p.floor)&&!p.blocked
    for(let j=1;j<points.length;j++){
     let [x0,z0]=points[j-1],dx=points[j][0]-x0,dz=points[j][1]-z0,l=Math.hypot(dx,dz),steps=Math.ceil(l)
     if(l<1e-6)continue
     for(let i=samples===0?0:1;i<=steps;i++){
      let x=x0+dx*i/steps,z=z0+dz*i/steps,p=q.probePoint(x,z)
      samples++
      if(valid(p)){run=null;continue}
      faults++;if(p.blocked)blocked++;if(!Number.isFinite(p.floor))noFloor++
      let side=false
      for(let d=.65;!side&&d<=Math.min(10,width/2-.25);d+=.65){
       for(let u of [d,-d])if(valid(q.probePoint(x-dz*u/l,z+dx*u/l))){side=true;break}
      }
      if(!side)noSide++
      let at=+(meters+l*i/steps).toFixed(2)
      if(!run){run={x:+x.toFixed(2),z:+z.toFixed(2),from:at,to:at,wall:0,void:0,noSide:0};runs.push(run)}
      run.to=at;run.wall+=+p.blocked;run.void+=+!Number.isFinite(p.floor);run.noSide+=+!side
     }
     meters+=l
    }
    return {id,district,town,name,width,meters,samples,faults,blocked,noFloor,noSide,runs}
   })
  },start)
  for(const row of batch){
   for(const k of ['meters','samples','faults','blocked','noFloor','noSide'])report[k]+=row[k]
   report.streets++
   if(row.faults)report.details.push(row)
  }
  if(start%960===0)console.log(report.streets,report.samples,report.faults)
 }
 report.problemSegments=report.details.length
 report.noSideSegments=report.details.filter(r=>r.noSide>0).length
 report.stable=report.sha===await sha()
 if(!report.stable||report.errors.length||report.streets!==4979)process.exitCode=1
}finally{
 await b.close()
 await writeFile(new URL(phase+'-全街一米.json',out),JSON.stringify(report,null,2))
 const csv=['行政区,镇街,街段,编号,起点X,起点Z,起米,止米,碰撞,无地面,两侧未见候选点']
 for(const r of report.details)for(const s of r.runs)csv.push([r.district,r.town,r.name.replaceAll(',','，'),r.id,s.x,s.z,s.from,s.to,s.wall,s.void,s.noSide].join(','))
 await writeFile(new URL(phase+'-全街一米.csv',out),'\ufeff'+csv.join('\r\n'))
 console.log({...report,details:report.details.length})
}
