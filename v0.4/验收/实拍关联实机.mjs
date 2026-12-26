// Inspect the actual offline map at every corridor that cites a timed source.
import {chromium} from 'playwright'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
const here=new URL('./',import.meta.url),target=new URL('../../网上泉州·逐街漫游.html',here)
const fingerprint=async()=>createHash('sha256').update(await readFile(target)).digest('hex')
const folder=new URL('实拍关联抽检/',here)
await mkdir(folder,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const page=await browser.newPage({viewport:{width:1280,height:780},offline:true})
const checks=[],errors=[],report={sha256:await fingerprint(),checks,errors}
page.on('pageerror',e=>errors.push(String(e).slice(0,210)))
try{
 await page.goto(target.href+'#west',{timeout:90000})
 await page.waitForFunction(()=>window.quanzhou&&!document.querySelector('#loading'),null,{timeout:70000})
 if(await page.locator('#close').isVisible())await page.locator('#close').click()
 await page.waitForTimeout(330)
 const data=await page.evaluate(()=>{
    const q=window.quanzhou
    return q.streetIds.flatMap(id=>{
      const s=q.getStreet(id),ids=[...new Set([...(s.sourceIds||[]),...s.buildings.flatMap(r=>r.sourceIds||[])])]
      if(!ids.length)return []
      const status=q.getStreetRenderStatus(id),missing=Object.fromEntries(status.skippedItems.map(o=>[o.id,o.reason]))
      const p=q.streetLanding(id)
      const sight=[]
      if(p){
        const candidates=s.buildings.filter(b=>!(b.id in missing))
        const distance=b=>Math.hypot(b.x-p.x,b.z-p.z)
        const shops=candidates.filter(b=>s.name==='通源街'&&b.kind==='retail-shopfront').sort((a,b)=>distance(a)-distance(b))
        const targets=candidates.filter(b=>b.basis==='inferred'&&b.sourceIds?.length)
        if(shops.length)targets.push(shops[0])
        for(const b of targets){
          const c=Math.cos(b.yaw),sn=Math.sin(b.yaw)
          const x=b.x+sn*b.d/2,z=b.z+c*b.d/2
          const steps=Math.ceil(Math.hypot(x-p.x,z-p.z)/.15),obstacles=[]
          for(const other of candidates){
            if(other.id===b.id)continue
            const ca=Math.cos(other.yaw),sa=Math.sin(other.yaw)
            for(let n=1;n<=steps;n++){
              const dx=p.x+(x-p.x)*n/steps-other.x,dz=p.z+(z-p.z)*n/steps-other.z
              if(Math.abs(dx*ca-dz*sa)<other.w/2&&Math.abs(dx*sa+dz*ca)<other.d/2){
                obstacles.push(other.id);break
              }
            }
          }
          sight.push({id:b.id,distance:distance(b),frontSide:(p.x-x)*sn+(p.z-z)*c>0,obstacles})
        }
      }
      return [{id,town:s.town,name:s.name,sourceIds:ids,missingSource:ids.filter(i=>!q.streetEvidence.some(s=>s.id===i)),requested:s.buildings.length,accepted:status.rendered,entry:p?{x:p.x,z:p.z}:null,
             sight,
             linkedBuildings:s.buildings.filter(b=>b.sourceIds?.length).map(b=>({id:b.id,basis:b.basis,reason:missing[b.id]||null,distance:p?Math.round(Math.hypot(b.x-p.x,b.z-p.z)):null}))}]
    })
 })
 for(const c of data){
   checks.push(c)
   if(!c.entry){errors.push([c.id,'没有安全入口']);continue}
   for(const line of c.sight){
      if(!line.frontSide||line.obstacles.length)errors.push([c.id,'入口到立面正中视线有异常',line])
   }
   const snapshot=await page.evaluate(async id=>{
      const frame=async()=>await new Promise(r=>requestAnimationFrame(r))
      const q=window.quanzhou
      q.walkStreet(id)
      await frame();await frame();await new Promise(r=>setTimeout(r,250))
      const btn=document.querySelector('[aria-label="切换程序化示意街景补景"]')
      if(btn&&btn.textContent.includes('点击隐藏'))btn.click()
      await frame();await frame()
      const {x,z,air,floor,tris}=q.state
      return {x,z,air,floor,tris,blocked:q.probePoint(x,z).blocked,infill:btn?.textContent||'无补景控制'}
   },c.id)
   c.snapshot=snapshot
   if(await page.locator('#close').isVisible())errors.push([c.id,'面板遮挡'])
   c.landingError=Math.hypot(snapshot.x-c.entry.x,snapshot.z-c.entry.z)
   if(snapshot.air||!Number.isFinite(snapshot.floor)||snapshot.blocked||c.landingError>.65)errors.push([c.id,'落地状态异常'])
   c.screen=c.town+'-'+c.id+'.jpg'
   await page.screenshot({path:fileURLToPath(new URL(c.screen,folder)),quality:86,timeout:30000})
 }
 report.sameBuild=await fingerprint()===report.sha256
}catch(e){errors.push(String(e).slice(0,440))}
finally{
 await browser.close()
 const linked=checks.flatMap(c=>c.linkedBuildings),rejected=linked.filter(b=>b.reason)
 report.summary={streets:checks.length,towns:new Set(checks.map(c=>c.town)).size,linked:linked.length,rejected:rejected.length,sightTests:checks.flatMap(c=>c.sight).length,
    unbound:checks.flatMap(c=>c.missingSource).length,noVisibleBuildings:checks.filter(c=>!c.accepted).map(c=>c.id),errors:errors.length,sameBuild:report.sameBuild}
 await writeFile(new URL('实拍关联实机.json',here),JSON.stringify(report,null,2)+'\n')
 console.log(JSON.stringify(report.summary))
 if(errors.length||!report.sameBuild||rejected.length||report.summary.unbound)process.exitCode=1
}
