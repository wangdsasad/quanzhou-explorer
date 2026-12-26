// Independent offline checks. This script writes only its own report and screenshots.
import {chromium} from 'playwright'
import {readFile, mkdir, writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
const here=new URL('./',import.meta.url)
const app=new URL('../../网上泉州·逐街漫游.html',here)
const groups=['fz','lc','jn','js']
const read=async p=>JSON.parse((await readFile(new URL(p,here),'utf8')).replace(/^\uFEFF/,''))
const loadGroup=async file=>(await Promise.all(groups.map(g=>read('../expansion/'+g+'/'+file+'.json')))).flat()
const segments=await loadGroup('corridors'), old=await loadGroup('places')
const fingerprint=async()=>createHash('sha256').update(await readFile(app)).digest('hex')
const issues=[],windows=[],requests=[],errors=[]
const partial=process.argv.includes('--quick'), all=process.argv.includes('--all'),probeOnly=process.argv.includes('--probe')
const report={sha256:await fingerprint(),mode:probeOnly?'probe':partial?'quick':all?'all':'standard',count:segments.length,issues,requests,errors,windows}
const towns=[...new Set(segments.map(c=>c.town))]
const length=p=>p.slice(1).reduce((acc,v,i)=>acc+Math.hypot(v[0]-p[i][0],v[1]-p[i][1]),0)
const score=s=>(s.sourceIds?.length?10000:0)+Math.min(50,s.buildings.length)*9+Math.min(length(s.points),600)*.25
const choices=[]
for(const town of towns){
 const list=segments.filter(s=>s.town===town).sort((a,b)=>score(b)-score(a)),first=list[0]
 const picks=[first]
 if(!partial){
   const distinct=list.filter(c=>c.roadId!==first.roadId).sort((a,b)=>b.buildings.length-a.buildings.length)
   const alt=distinct.find(s=>s.name!==first.name)??distinct[0]??list[1]
   if(alt)picks.push(alt)
 }
 choices.push(...(all?list:picks))
}
const screenshots=new URL('实机/',here)
await mkdir(screenshots,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const start=Date.now()
const page=await browser.newPage({viewport:{width:1366,height:820},offline:true})
page.setDefaultTimeout(16000)
page.on('request',req=>{if(/^https?:/.test(req.url()))requests.push(req.url().slice(0,240))})
page.on('pageerror',e=>errors.push(String(e).slice(0,300)))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
const frame=async()=>page.evaluate(async()=>{
 await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
 const {x,z,air,airTarget,ride,floor,tris,draw,visible}=window.quanzhou.state
 return {x,z,air,airTarget,ride,floor,tris,draw,visible}
})
const snap=async label=>{
 const file=label.replace(/[^a-zA-Z0-9\p{Script=Han}_-]/gu,'-')+'.jpg'
 await page.screenshot({path:fileURLToPath(new URL(file,screenshots)),quality:86,timeout:30000})
 return file
}
const round=v=>Math.round(v*100)/100
function sampleRoute(s,n){
 const a=[],d=length(s.points)
 for(let j=0;j<n;j++){
  let z=d*(j+.5)/n
  for(let i=1;i<s.points.length;i++){
   const [x1,z1]=s.points[i-1],[x2,z2]=s.points[i],dist=Math.hypot(x2-x1,z2-z1)
   if(z<=dist&&dist>0){a.push([x1+(x2-x1)*z/dist,z1+(z2-z1)*z/dist]);break}
   z-=dist
  }
 }
 return a
}
const oldHash=JSON.parse(await readFile(new URL('../../v0.3/验收/离线实测.json',here),'utf8')).sha256
report.previousPreserved=oldHash===createHash('sha256').update(await readFile(new URL('../../网上泉州·三地漫游.html',here))).digest('hex')
try{
 const ready=Date.now()
 await page.goto(app.href+'#west',{timeout:90000})
 await page.waitForFunction(()=>window.quanzhou&&!document.querySelector('#loading'),null,{timeout:70000})
 await frame()
 report.readyMs=Date.now()-ready
 const inventory=await page.evaluate(()=>{
   const q=window.quanzhou
   return {ids:q.streetIds??[],api:Object.keys(q)}
 })
 report.api=inventory.api
 report.inAppCount=inventory.ids.length
 const live=new Set(inventory.ids)
 const missing=segments.filter(s=>!live.has(s.id))
 if(missing.length||live.size!==segments.length) issues.push(['街段索引',missing.length,missing.slice(0,15).map(s=>s.id)])
 if(!segments.length||towns.length!==28)issues.push(['镇街数',towns.length])
 const probes=[]
 for(let j=0;j<segments.length;j+=220){
  const pp=segments.slice(j,j+220).map(c=>[c.id,c.entry,sampleRoute(c,partial?1:5)])
  const part=await page.evaluate(items=>{
    const q=window.quanzhou
    return items.map(([id,raw,samples])=>{
       const p=q.streetLanding(id)
       if(!p||![p.x,p.z].every(Number.isFinite))return {id,invalid:true}
       const a=q.probePoint(p.x,p.z),invalid=!Number.isFinite(a.floor)||a.blocked
       const faults=[]
       for(const [index,[x,z]] of samples.entries()){
         const k=q.probePoint(x,z)
         if(!Number.isFinite(k.floor)||k.blocked)faults.push({index:index+1,x,z,noFloor:!Number.isFinite(k.floor),wall:Boolean(k.blocked)})
       }
       return {id,x:p.x,z:p.z,rawError:Math.hypot(raw[0]-p.x,raw[1]-p.z),invalid,stops:faults.length,samples:samples.length,faults}
    })
  },pp)
  probes.push(...part)
 }
 const lookup=new Map(probes.map(x=>[x.id,x]))
 const invalid=probes.filter(p=>p.invalid),moved=probes.filter(p=>p.rawError>.6)
 report.landingProbes={count:probes.length,invalid:invalid.length,invalidExamples:invalid,moved:moved.length,movedExamples:moved}
 if(invalid.length)issues.push(['入口不可用',invalid.length])
 const routeFailures=probes.filter(p=>p.stops)
 report.centerline={probes:probes.reduce((a,v)=>a+(v.samples||0),0),blocked:routeFailures.reduce((a,v)=>a+v.stops,0),problemSegments:routeFailures.length,examples:routeFailures}
 if(probeOnly){
    report.sameBuild=await fingerprint()===report.sha256
    report.passed=report.sameBuild&&report.previousPreserved&&!issues.length&&!requests.length&&!errors.length&&!routeFailures.length
 }else{
 const screensTown=new Set(),screensGroup=new Set()
 for(const c of choices){
   const id=c.id, expected=lookup.get(id),t=Date.now()
   if(!expected||!Number.isFinite(expected.x)){issues.push([id,'缺少入口']);continue}
   const problems=[]
   const test=async action=>{
      await page.evaluate(([action,id])=>window.quanzhou[action](id),[action,id])
      return frame()
   }
   const err=s=>Math.hypot(s.x-expected.x,s.z-expected.z)
   const first=!screensTown.has(c.town),group=id.split('-')[0]
   let aerialScreen,groundScreen
   if(first||all){
      const air=await test('flyStreet')
      if(!air.air||!air.airTarget)problems.push('航拍未开启')
      if(first&&!screensGroup.has(group)){
         aerialScreen=await snap(group+'-'+c.town+'-航拍')
         screensGroup.add(group)
      }
      if(air.air){
         await page.locator('#land').click()
         const landed=await frame()
         if(landed.air||!Number.isFinite(landed.floor)||err(landed)>1.0)problems.push('从街道航拍落地异常')
      }
   }
   const foot=await test('walkStreet')
   const distance=round(err(foot))
   if(foot.air||!Number.isFinite(foot.floor)||distance>.6)problems.push('直接落地偏差')
   if(first){
      await page.waitForTimeout(180)
      groundScreen=await snap(group+'-'+c.town+'-步行')
      screensTown.add(c.town)
   }
   const hud=await page.locator('#location').innerText({timeout:2500}).catch(()=>'')
   if(!foot.air){
      await page.keyboard.press('g')
      const back=await frame()
      if(!back.air||!back.airTarget||Math.hypot(back.airTarget[0]-foot.x,back.airTarget[1]-foot.z)>.75)problems.push('G 未返回当前位置')
   }
   if(problems.length)issues.push([id,...problems])
   windows.push({town:c.town,id,road:c.name,distance,triangles:foot.tris,draw:foot.draw,hud,groundScreen,aerialScreen,ms:Date.now()-t,problems})
   if(windows.length%12===0)console.log('实机街段',windows.length,'/',choices.length,'问题',issues.length)
 }
 report.streetTowns=screensTown.size
 const oldIssues=[]
 for(const p of old){
    const [u,v]=p.door,c=Math.cos(p.yaw),s=Math.sin(p.yaw)
    const target=[(p.lon-118.5865803)*101020+u*c+v*s,(24.9153194-p.lat)*110770-u*s+v*c]
    await page.evaluate(id=>window.quanzhou.walkPlace(id),p.id)
    const f=await frame()
    if(f.air||Math.hypot(f.x-target[0],f.z-target[1])>.5||!Number.isFinite(f.floor))oldIssues.push(p.id)
 }
 report.legacy={count:old.length,problems:oldIssues}
 if(old.length!==43||oldIssues.length)issues.push(['旧地点异常',oldIssues])
 await page.evaluate(()=>window.quanzhou.spawn(0))
 await frame()
 await page.keyboard.press('e')
 report.ride=(await frame()).ride
 await page.keyboard.press('e')
 const oldTown=await frame()
 report.backToOldTown=!oldTown.air&&!oldTown.ride&&Math.hypot(oldTown.x,oldTown.z)<80
 report.sameBuild=await fingerprint()===report.sha256
 report.passed=report.sameBuild&&report.previousPreserved&&report.backToOldTown&&report.ride&&!issues.length&&!requests.length&&!errors.length
 }
}catch(e){errors.push(String(e).slice(0,750));report.passed=false}
finally{
 await browser.close()
 report.durationMs=Date.now()-start
 const target=new URL(probeOnly?'全量入口与路中线.json':partial?'试验.json':'离线街景.json',here)
 await writeFile(target,JSON.stringify(report,null,2)+'\n')
 console.log(JSON.stringify({passed:report.passed,durationMs:report.durationMs,readyMs:report.readyMs,api:report.api,count:report.count,towns:report.streetTowns,windows:windows.length,issues:issues.slice(0,6),errors:errors.slice(0,3),requests:requests.length,sameBuild:report.sameBuild,centerlineBlocked:report.centerline?.blocked}))
 if(!report.passed) process.exitCode=1
}
