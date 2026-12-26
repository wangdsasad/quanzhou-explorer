// Read-only acceptance of the shipped file. Only the sibling report and screenshots are written.
import { chromium } from 'playwright'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'

const root = new URL('../', import.meta.url)
const output = new URL('./', import.meta.url)
const artifact = new URL('../网上泉州·三地漫游.html', root)
const json = async path => JSON.parse(await readFile(new URL(path, root), 'utf8'))
const places = (await Promise.all(['fz','lc','jn','js'].map(group => json('expansion/'+group+'/places.json')))).flat()
const hash = async () => createHash('sha256').update(await readFile(artifact)).digest('hex')
const report = {sha256:await hash(),locations:[],issues:[],network:[],errors:[]}
const browser = await chromium.launch({channel:process.env.BROWSER || 'chrome', headless:true,
  args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const round = x=>Math.round(100*x)/100
const snaps = /^(fz-donghai|fz-donghai-wharf|lc-linjiang-tianhou|lc-jinlong-industry|jn-wudian|jn-chendai|js-anhai-anping-bridge|js-neikeng-station|js-dongshi-old-street|js-shenhu-port|js-jingjing-tangdong)$/
const preview = new URL('实机/',output)
await mkdir(preview,{recursive:true})
try {
  const page = await browser.newPage({viewport:{width:1366,height:820}, offline:true})
  page.on('pageerror',e=>report.errors.push(String(e)))
  page.on('console',m=>{if(m.type()==='error') report.errors.push(m.text().slice(0,300))})
  page.on('request',r=>{if(/^https?:/.test(r.url()))report.network.push(r.url().slice(0,300))})
  page.setDefaultTimeout(18000)
  const snap = async name=>page.screenshot({path:fileURLToPath(new URL(name+'.jpg',preview)),quality:89})
  const status = async()=>page.evaluate(async()=>{
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
    const {x,z,floor,air,airTarget,draw,tris,ride}=window.quanzhou.state
    return {x,z,floor,air,airTarget,draw,tris,ride}
  })
  const opened=Date.now()
  await page.goto(artifact.href+'#west',{timeout:60000})
  await page.waitForFunction(()=>window.quanzhou&&!document.querySelector('#loading'),null,{timeout:40000})
  await status()
  report.firstSceneMs=Date.now()-opened
  await page.keyboard.press('m')
  await page.locator('#cityTab').click()
  const rows=page.locator('#cityGo > div')
  const names=await rows.locator('button:first-child').allTextContents()
  report.listCount=names.length
  await snap('全城地图')
  await page.keyboard.press('Escape')
  for(const p of places){
    const notes=[]
    if(!names.includes(p.name))notes.push('列表缺少地点')
    const [u,v]=p.door,c=Math.cos(p.yaw),s=Math.sin(p.yaw)
    const x=(p.lon-118.5865803)*101020,z=(24.9153194-p.lat)*110770
    const target=[x+u*c+v*s,z-u*s+v*c]
    const distance=t=>round(Math.hypot(t.x-target[0],t.z-target[1]))
    await page.evaluate(id=>window.quanzhou.flyPlace(id),p.id)
    const air=await status()
    if(!air.air || !air.airTarget || Math.hypot(air.airTarget[0]-x,air.airTarget[1]-z)>.5)notes.push('航拍未对准锚点')
    if(snaps.test(p.id))await snap(p.id+'-航拍')
    await page.locator('#land').click()
    const foot=await status()
    if(foot.air||distance(foot)>.5||!Number.isFinite(foot.floor))notes.push('落点偏移或地面无效')
    if(p.id==='fz-donghai-wharf'||p.id==='js-anhai-anping-bridge'){
      const [from,to]=p.id==='fz-donghai-wharf'?[-28,39]:[-30,30]
      const path=await page.evaluate(({x,z,s,c,from,to})=>{
        const q=window.quanzhou,bad=[]
        for(let i=from;i<=to;i++){
          const a=q.probePoint(x+i*s,z+i*c)
          if(!Number.isFinite(a.floor)||a.blocked)bad.push(i)
        }
        return {from,to,stepMeters:1,failed:bad}
      },{x,z,s,c,from,to})
      report.centerlines??={}
      report.centerlines[p.id]=path
      if(path.failed.length)notes.push('栈桥或桥面中线存在障碍或缺少可走面')
    }
    if(snaps.test(p.id)){
      await page.waitForTimeout(180)
      const district=await page.locator('#location small').textContent()
      if(district?.includes('洛阳江')&&p.district==='晋江市')notes.push('地区栏误写洛阳江')
      await snap(p.id+'-步行')
    }
    if(!foot.air)await page.keyboard.press('g')
    const back=await status()
    const returnM=back.airTarget?round(Math.hypot(back.airTarget[0]-foot.x,back.airTarget[1]-foot.z)):null
    if(!back.air||returnM===null||returnM>.5)notes.push('航拍未回到落地位置')
    await page.evaluate(id=>window.quanzhou.walkPlace(id),p.id)
    const direct=await status()
    if(direct.air||distance(direct)>.5)notes.push('直接步行落点偏移')
    report.locations.push({id:p.id,name:p.name,town:p.town,airToWalkM:distance(foot),directWalkM:distance(direct),returnM,floor:round(foot.floor),draw:foot.draw,triangles:foot.tris,notes})
    if(notes.length)report.issues.push([p.id,notes])
  }
  await page.evaluate(()=>window.quanzhou.spawn(0))
  await status()
  await page.keyboard.press('e')
  report.canRide=(await status()).ride
  await page.keyboard.press('e')
  const old=await status()
  report.backToOldTown=!old.air&&!old.ride&&Math.hypot(old.x,old.z)<80
  report.sameBuild=await hash()===report.sha256
  report.totalMs=Date.now()-opened
  report.passed=report.sameBuild&&report.canRide&&report.backToOldTown&&!report.issues.length&&!report.network.length&&!report.errors.length
} catch(error) {
  report.errors.push(String(error).slice(0,800));report.passed=false
} finally {
  await browser.close()
  await writeFile(new URL('离线实测.json',output),JSON.stringify(report,null,2)+'\n')
  const {locations,...summary}=report
  console.log(JSON.stringify({...summary,count:locations.length}))
  if(!report.passed) process.exitCode=1
}
