import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFile,writeFile,stat} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const root=resolve('验收/全图街区P1.5')
const json=async path=>JSON.parse(await readFile(resolve(root,path,'report.json'),'utf8'))
const check={pairs:[],errors:[]}
for(const folder of ['街区','楼间','']){
 const pre=await json(folder?'P1/'+folder:'../新华路P1.5/P1')
 const post=await json('全图/'+folder)
 assert.deepEqual(post.errors,[])
 assert.deepEqual(pre.errors,[])
 for(const shot of post.shots){
  const id=shot.id??shot.key
  const before=pre.shots.find(x=>(x.id??x.key)===id)
  const delta=k=>Math.hypot(...before[k].map((x,i)=>x-shot[k][i]))
  const distance=delta('cam'),direction=delta('camDirection')
  assert.ok(distance<.002&&direction<.002&&before.camFov===shot.camFov,id)
  check.pairs.push({id,distance,direction,fov:shot.camFov})
 }
}
const url=pathToFileURL(resolve(root,'实机对比.html')).href
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({offline:true,viewport:{width:1490,height:890}})
 p.on('pageerror',e=>check.errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')check.errors.push(m.text())})
 await p.goto(url)
 const items=[]
 for(const id of ['feet','flight']){
  await p.locator('#'+id).click()
  const n=await p.locator('#strip button').count()
  for(let i=0;i<n;i++){
   const key=await p.evaluate(async()=>{
    const imgs=[document.querySelector('#before'),document.querySelector('#after')]
    await Promise.all(imgs.map(img=>img.decode()))
    if(!imgs.every(img=>img.naturalWidth===1440&&img.naturalHeight===810))throw Error('size')
    return decodeURI(imgs[1].src).split('/').at(-1).split('.')[0]
   })
   items.push(key)
   await p.keyboard.press('ArrowRight')
  }
 }
 assert.deepEqual(items.sort(),check.pairs.map(q=>q.id).sort())
 await p.locator('#swipe').click();await p.locator('#slide').press('ArrowRight')
 assert.equal(await p.locator('#slide').inputValue(),'50.1')
 await p.setViewportSize({width:390,height:850})
 assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
 await p.setViewportSize({width:1540,height:840})
 await p.goto(url+'#sheet');await p.reload()
 await p.evaluate(()=>Promise.all([...document.images].map(m=>m.decode())))
 await p.locator('#sheet').screenshot({path:resolve(root,'三组实机对比.jpg'),quality:96})
 assert.deepEqual(check.errors,[])
 console.log('Matched poses and images',items.length,'slider and mobile width OK')
 await writeFile(resolve(root,'机位核查.json'),JSON.stringify(check,null,1)+'\n')
}finally{await browser.close()}