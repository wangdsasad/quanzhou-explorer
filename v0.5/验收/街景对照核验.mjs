import {file,home,dir,read,save,digest} from './浏览器.mjs'
import {fileURLToPath} from 'node:url'
import {chromium} from 'playwright'
const cat=await read('离线/地图入口.json')
const b=await chromium.launch({channel:'chrome',headless:true})
try{
 const p=await b.newPage({offline:true,viewport:{width:1440,height:1020}})
 await p.goto(new URL('街景对照.html',home).href)
 const rows=await p.evaluate(async()=>{
  const rows=[]
  for(const b of document.querySelectorAll('nav button')){
   b.click()
   const images=Array.from(document.querySelectorAll('#compare img'))
   await Promise.all(images.map(i=>i.decode()))
   const id=decodeURIComponent(new URL(document.querySelector('#game').href).hash.slice(8))
   for(const pos of [100,0,48]){
    document.querySelector('[data-x="'+pos+'"]').click()
    if(getComputedStyle(document.querySelector('#compare')).getPropertyValue('--p').trim()!==pos+'%')throw Error('分隔切换失败')
   }
   rows.push({town:b.textContent,id,images:images.map(i=>[i.naturalWidth,i.naturalHeight])})
  }
  return rows
 })
 for(const r of rows){
  const t=cat.find(v=>v.town===r.town)
  if(t.entryId!==r.id||r.images.some(a=>a[0]!==1280||a[1]!==800))throw Error('入口不同 '+r.town)
 }
 await p.locator('nav button').first().click()
 await p.waitForTimeout(350)
 await p.screenshot({path:fileURLToPath(new URL('街景对照.jpg',dir)),quality:91})
 const rep={passed:rows.length===8,rows,sha:await digest(file)}
 await save('街景对照核验',rep)
 console.log(rep.passed,rows.length)
}finally{await b.close()}
