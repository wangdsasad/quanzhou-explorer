// Public controls only. The selected street, its model parameters, and evidence must agree with the data.
import {chromium} from 'playwright'
import {readFile, writeFile, mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
const here=new URL('./',import.meta.url)
const file=new URL('../../网上泉州·逐街漫游.html',here)
const hash=async()=>createHash('sha256').update(await readFile(file)).digest('hex')
const get=async(g,f)=>JSON.parse((await readFile(new URL('../expansion/'+g+'/'+f+'.json',here),'utf8')).replace(/^\uFEFF/,''))
const gs=['fz','lc','jn','js']
const rows=(await Promise.all(gs.map(g=>get(g,'corridors')))).flat()
const absentCatalogs=[]
const source=new Map((await Promise.all([...gs,'media','broadcast'].map(g=>get(g,'evidence').catch(e=>{if(e.code!=='ENOENT')throw e;absentCatalogs.push(g);return []})))).flat().map(e=>[e.id,e]))
const towns=[...new Set(rows.map(r=>r.town))]
const ids=r=>new Set([...(r.sourceIds||[]),...r.buildings.flatMap(b=>b.sourceIds||[])].filter(x=>source.has(x)))
const referencedIds=new Set(rows.flatMap(r=>[...ids(r)]))
const frames=r=>[...ids(r)].some(k=>source.get(k).kind==='frame')
const score=r=>100000*Number(frames(r))+1000*ids(r).size+100*Number(r.buildings.some(b=>b.basis==='observed'))+Math.min(75,r.buildings.length)
const pick=towns.map(t=>rows.filter(r=>r.town===t).sort((a,b)=>score(b)-score(a))[0])
const errors=[],checks=[],requests=[],results={}
const indexedTowns=new Set()
results.catalog={towns:0,rows:0,frame:0,preview:0,unbound:0,missing:[]}
const report={sha256:await hash(),towns:towns.length,rows:rows.length,checks,results,errors,requests,absentCatalogs}
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const page=await browser.newPage({viewport:{width:1440,height:900},offline:true})
page.setDefaultTimeout(15000)
page.on('pageerror',e=>errors.push(String(e).slice(0,220)))
page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url().slice(0,140))})
const loc=s=>page.locator(s)
const set=async(id,v)=>loc('#'+id).selectOption(v)
const check=(ok,msg)=>{if(!ok)errors.push(msg)}
const screen=async name=>{
 await mkdir(new URL('实机/',here),{recursive:true})
 await page.screenshot({path:fileURLToPath(new URL('实机/'+name+'.png',here))})
}
const readable=async mode=>{
 const c=loc('#streetDetails .streetBuilding').first()
 await c.evaluate(el=>el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}))
 await page.waitForTimeout(380)
 const result=await c.evaluate(el=>new Promise(resolve=>{
   const monitor=new IntersectionObserver(([entry])=>{
     monitor.disconnect()
     const b=entry.intersectionRect,hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)
     resolve({width:Math.round(b.width),height:Math.round(b.height),cardHeight:Math.round(entry.boundingClientRect.height),visible:entry.isIntersecting&&!!hit&&el.contains(hit)})
   })
   monitor.observe(el)
 }))
 results[mode+'Card']=result
 check(result.visible&&result.height>=Math.min(90,result.cardHeight-2)&&result.width>=140,mode+' 单栋详情在容器内不可见')
}
const start=Date.now()
try{
 await page.goto(file.href+'#west',{timeout:150000})
 await page.waitForFunction(()=>window.quanzhou&&!document.querySelector('#loading'),null,{timeout:110000})
 report.readyMs=Date.now()-start
 check(!await loc('#close').isVisible(),'未开地图时已有遮挡')
 await page.keyboard.press('m')
 await loc('#explorer[open] [data-action="streetTab"]').click()
 await loc('#streetPane').waitFor({state:'visible'})
 const townOptions=await loc('#streetTown option').allTextContents()
 check(townOptions.length===29&&towns.every(x=>townOptions.includes(x)),'镇街下拉选项异常')
 check(await page.evaluate(()=>window.quanzhou.streetIds.length)===rows.length,'离线包与清册版本不一致')
 const rowLoc=loc('#streetRows .streetRow')
 const first=await rowLoc.count()
 results.firstCount=first
 const sum=await loc('#streetSummary').innerText()
 const count=sum.match(/保留\s*([\d,]+)(?:\/[\d,]+)?\s*栋[\s\S]*?避让\s*([\d,]+)\s*栋/)
 if(count){
   const n=count.slice(1).map(x=>Number(x.replaceAll(',',''))),input=rows.reduce((x,r)=>x+r.buildings.length,0)
   results.renderedCount={input,retained:n[0],rejected:n[1]}
   check(n[0]+n[1]===input,'保留加避让的数量与清册不符')
 }
 if(first<rows.length){
    await loc('#streetMore').click()
    results.nextCount=await rowLoc.count()
    check(results.nextCount>first,'分页没有增量')
 }
 const filter=loc('#streetEvidenceFilter')
 for(const mode of ['linked','frame']){
    const target=new Set(rows.filter(r=>mode==='linked'?ids(r).size:frames(r)).map(r=>r.id))
    await filter.selectOption(mode)
    const listed=await rowLoc.evaluateAll(rr=>rr.map(r=>r.dataset.streetId))
    results[mode]={expected:target.size,firstPage:listed.length,summary:await loc('#streetSummary').innerText()}
    check(listed.length===Math.min(target.size,first)&&listed.every(id=>target.has(id)),mode+' 筛选不符')
 }
 await filter.selectOption('all')
 const inspect=async c=>{
   await loc('#streetSearch').fill('')
   await set('streetDistrict',c.district)
   await set('streetTown',c.town)
   await loc('#streetSearch').fill(c.id)
   const r=loc('#streetRows [data-street-id="'+c.id+'"]')
   if(!await r.count()){errors.push(c.town+'无法按编号定位');return}
   await r.locator('button').first().click()
   if(!indexedTowns.has(c.town)){
     for(const kind of ['frame','preview']){
      const perTown=[...source.values()].filter(x=>x.town===c.town&&x.kind===kind)
      const block=loc('#streetDetails .townEvidenceIndex-'+kind)
      if(await block.count()){
        await block.evaluate(el=>el.open=true)
        await page.waitForFunction(k=>document.querySelector('#streetDetails .townEvidenceIndex-'+k)?.dataset.loaded==='true',kind,{timeout:4000})
        const entries=await block.locator('.townEvidenceRecord').evaluateAll(list=>list.map(e=>({url:e.querySelector('a')?.getAttribute('href'),text:e.textContent})))
        for(const item of perTown){
          const ok=entries.some(e=>e.url===item.url&&e.text.includes(item.time)&&e.text.includes(item.note)&&e.text.includes(item.locate)&&e.text.includes('待定位，未绑定')===!referencedIds.has(item.id))
          if(!ok)results.catalog.missing.push(item.id)
        }
        results.catalog[kind]+=entries.length
        results.catalog.rows+=entries.length
        results.catalog.unbound+=entries.filter(e=>e.text.includes('待定位，未绑定')).length
        check(entries.length===perTown.length,c.town+kind+'资料索引计数')
        await block.evaluate(el=>el.open=false)
      }else errors.push(c.town+'缺资料索引 '+kind)
     }
     indexedTowns.add(c.town)
     results.catalog.towns++
   }
   const d=await loc('#streetDetails').evaluate(el=>({
      name:el.querySelector('h4')?.textContent,source:[...el.querySelectorAll('.streetEvidence')].map(x=>x.innerText),
      blocks:[...el.querySelectorAll('.streetBuilding')].map(x=>({text:x.textContent,basis:x.querySelector('.basisTag')?.className})),
      overflow:el.scrollWidth-el.clientWidth
   }))
   const miss=[]
   for(const b of c.buildings){
      const item=d.blocks.find(x=>x.text.includes(b.id))
      if(!item||!item.basis?.includes('basis-'+b.basis)||![b.wall,b.roof,b.roofType,String(b.bays),Number(b.h).toFixed(1)].every(s=>item.text.includes(s)))miss.push(b.id)
   }
   const absent=[...ids(c)].filter(id=>!d.source.some(text=>text.includes(source.get(id).time)))
   checks.push({town:c.town,street:c.name,id:c.id,blocks:d.blocks.length,missing:miss.length,sources:d.source.length,absent,overflow:d.overflow})
   check(d.name?.includes(c.name)&&d.name.includes(c.town),c.id+'标题错误')
   check(!miss.length&&d.blocks.length===c.buildings.length,c.id+'参数缺项 '+miss.slice(0,4))
   check(!absent.length,c.id+'缺时码 '+absent.slice(0,3))
 }
 for(const c of pick)await inspect(c)
 const harbour=rows.find(c=>c.roadId==='osm-road-js-c984f57dfca55922')
 await inspect(harbour)
 check(checks.at(-1)?.id===harbour.id&&checks.at(-1)?.sources===0,'白沙渔港资料不应出现在居民路直接影像里')
 results.scope=await page.evaluate(()=>{
   const q=window.quanzhou
   const coast=q.getStreet('js-r2-9fbf32c16c3c80'),village=q.getStreet('js-r2-a5f6bbe3e5e185')
   return {coast:coast.sourceIds,village:village.sourceIds,manor:village.buildings.find(x=>x.id==='js-r2-e-5aa03c6f391de373')?.sourceIds}
 })
 check(!results.scope.coast.length&&results.scope.village.includes('jn-longhu-20231124-0120')&&JSON.stringify(results.scope.manor)==='["jn-longhu-20231124-0100"]','白沙或福林画面绑定与审校结果不符')
 check(results.catalog.missing.length===0,'实际资料索引缺项')
 const best=[...rows].filter(c=>c.buildings.length).sort((a,b)=>score(b)-score(a))[0]
 if(best){
   await inspect(best)
   await readable('桌面')
   await screen('街段与参数')
   await page.setViewportSize({width:390,height:844})
   await page.waitForTimeout(400)
   await readable('手机')
   await screen('手机街段与参数')
   results.mobile=await page.evaluate(()=>['body','#streetPane','#streetDetails','.streetBuilding'].map(sel=>{
       const el=document.querySelector(sel),b=el?.getBoundingClientRect()
       return el?{sel,left:b.left,right:b.right,overflow:el.scrollWidth-el.clientWidth}:null
   }))
   check(results.mobile.every(x=>x&&x.left>=-1&&x.right<=391&&x.overflow<=2),'手机布局溢出')
 }
 await page.keyboard.press('Escape')
 await page.waitForTimeout(120)
 check(!await loc('#close').isVisible(),'按 Esc 后面板仍然遮挡')
 report.sameBuild=report.sha256===await hash()
 report.passed=report.sameBuild&&!errors.length&&!requests.length&&towns.length===28
}catch(e){errors.push(String(e).slice(0,360));report.passed=false}
finally{
 await browser.close()
 report.durationMs=Date.now()-start
 await writeFile(new URL('地图面板复核.json',here),JSON.stringify(report,null,2)+'\n')
 console.log(JSON.stringify({passed:report.passed,readyMs:report.readyMs,checks:checks.length,errors:errors.slice(0,5),requests:requests.length,results}))
 if(!report.passed)process.exitCode=1
}
