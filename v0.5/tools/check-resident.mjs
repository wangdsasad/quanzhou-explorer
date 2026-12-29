import {chromium} from 'playwright'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {playURL} from './play-files.mjs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:process.env.BROWSER||'msedge',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
const root=resolve(process.env.RESIDENT_SHOTS||'tests/resident')
await mkdir(root,{recursive:true})
async function run(west){
 const errors=[]
 const viewport={width:1460,height:908}
 const p=await browser.newPage({offline:true,viewport})
 p.on('pageerror',err=>{errors.push(err.message);console.error(err)})
 p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,200))})
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 p.setDefaultTimeout(12500)
 const el=s=>p.locator(s),click=s=>el(s).click(),key=k=>p.keyboard.press(k)
 const snap=async name=>{
  const f=resolve(root,(west?'west-':'')+name+'.png')
  await p.screenshot({path:f})
  console.log(name)
 }
 const wait=()=>p.waitForSelector('#wardrobe.welcome[open] #enterWorld',{timeout:115000})
 const get=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('quanzhou.avatar.v1')))
 const input=async(k,n)=>el('#look-'+k).evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'))},n)
 const canvas=()=>el('#castCanvas').evaluate(c=>{
  const out=document.createElement('canvas');out.width=144;out.height=144
  const ctx=out.getContext('2d');ctx.drawImage(c,0,0,144,144)
  return Array.from(ctx.getImageData(0,0,144,144).data)
 })
 const difference=(a,b)=>a.reduce((s,x,i)=>s+Math.abs(x-b[i]),0)/a.length
 const settings=()=>el('#dress').evaluate(d=>[...d.querySelectorAll('input,select,button[aria-pressed=true]')].map(el=>el.value||el.innerText))
 const tick=()=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))))
 const view=async v=>{await click('[data-view='+v+']');await tick()}
 const page=async n=>{await click('#lookPage'+n);await tick()}
 try{
  await p.goto(playURL(west,west?'#west':''),{timeout:115000})
  await wait();await tick();await snap('home')
  assert.equal(await el('#wardrobe .castTop').isVisible(),false)
  await p.setViewportSize({width:390,height:844});await tick();await snap('phone-home')
  assert.ok(await el('#enterWorld').isVisible())
  await p.setViewportSize(viewport);await tick()
  assert.equal(await get(),null)
  assert.equal(await el('#tryPeach,#tryBird,#characters,#stepCast,#lookPresets,#look-hat,#look-jacket').count(),0)
  await click('#enterWorld');await tick()
  await snap('create')
  await key('Escape');await wait()
  assert.equal(await get(),null)
  await click('#enterWorld');await tick()
  const old=await canvas(),before=await settings()
  await click('#randomLook');await tick()
  const rolled=await canvas(),after=await settings()
  assert.ok(difference(old,rolled)>.12,'visible change')
  await click('#undoLook');await tick();assert.deepEqual(await settings(),before)
  assert.ok(difference(await canvas(),old)<.1,'undo preview')
  await click('#redoLook');await tick();assert.deepEqual(await settings(),after)
  assert.ok(difference(await canvas(),rolled)<.1,'redo preview')
  if(west){
   // Each portrait comes directly from a click in the running editor.
   // Put the four WebGL captures on one proof sheet, outside the game UI.
   const shots=[]
   for(let i=0;i<4;i++){
    await click('#randomLook');await tick()
    shots.push(await el('#castCanvas').evaluate(c=>c.toDataURL()))
   }
   const sheet=await browser.newPage({offline:true})
   await sheet.setViewportSize({width:1480,height:740})
   await sheet.setContent(`<html lang="zh-CN"><style>
    body{background:#f8f5e9;color:#194e44;margin:0;padding:0 28px;font:18px "Microsoft YaHei UI",sans-serif}
    header{display:flex;align-items:center;padding:0 16px;height:94px;justify-content:space-between}
    h1{letter-spacing:3px;font:700 36px KaiTi,serif}
    main{display:flex;overflow:hidden;border-radius:12px}
    figure{width:25%;margin:0;background:linear-gradient(#deede4,#eff1dc);overflow:hidden}
    figure:nth-child(even){background:linear-gradient(#efe3cf,#f6eed9)}
    img{object-fit:cover;width:100%;height:600px}
    </style><header><h1>网上泉州 · 随机角色</h1><span>同一套母骨架　/　连续四次随机生成</span></header>
    <main>${shots.map(src=>'<figure><img src="'+src+'"></figure>').join('')}</main></html>`)
   await sheet.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())))
   await sheet.screenshot({path:resolve(root,'random.png')});await sheet.close()
  }
  await click('#resetLook');await tick()
  await page(1);await snap('eyes')
  await click('.rollSection');await tick();await click('#undoLook');await tick()
  assert.equal(await el('#look-eyeSize').inputValue(),'128')
  await input('eyeSize',147);await input('eyeSpacing',96)
  await page(2);await snap('hair')
  await click('#look-cut button:nth-child(5)');await input('hairLength',61);await tick()
  await page(3);await click('#look-expression button:nth-child(3)');await snap('mood')
  await page(4);await input('legs',110);await input('width',99);await tick()
  await snap('shape')
  await view('ride');await snap('ride')
  await view('walk');await view('run');await view('action');await view('front')
  await page(0);await view('front')
  await p.setViewportSize({width:390,height:844});await tick();await snap('phone')
  for(const id of ['#applyCast','#randomLook','#lookPage4','#castCanvas','#residentName']){
   const box=await el(id).boundingBox()
   assert.ok(box&&box.x>=0&&box.x+box.width<=391&&box.y>=0&&box.y+box.height<=845,id+JSON.stringify(box))
  }
  await el('#residentName').fill('  ');await click('#applyCast')
  assert.equal(await get(),null)
  await el('#residentName').fill('阿桐')
  await p.setViewportSize({width:844,height:390});await tick();await snap('landscape')
  const submit=await el('#applyCast').boundingBox()
  assert.ok(submit&&submit.x+submit.width<=845&&submit.y+submit.height<=391)
  await p.setViewportSize(viewport);await click('#applyCast')
  await el('#wardrobe').waitFor({state:'hidden'})
  const saved=await get()
  assert.ok(saved?.resident&&saved.nickname==='阿桐'&&saved.legs===110&&saved.eyeSize===147&&saved.cut===4&&saved.expression===2)
  assert.ok(saved.hat===0&&!saved.bag&&!saved.model)
  assert.deepEqual(await p.evaluate(()=>window.quanzhou.avatar),saved)
  await p.waitForTimeout(350);await snap('street')
  await key('c');await el('#randomLook').waitFor()
  await click('#randomLook');await click('#cancelCast')
  assert.deepEqual(await get(),saved)
  await p.reload({timeout:115000});await wait();await tick()
  assert.equal(await el('#enterWorld span').innerText(),'继续游戏')
  await snap('return')
  await click('#homeEdit');await page(1)
  assert.equal(await el('#look-eyeSize').inputValue(),'147')
  await click('#cancelCast');await wait()
  await click('#enterWorld');await el('#wardrobe').waitFor({state:'hidden'})
  assert.deepEqual(await p.evaluate(()=>window.quanzhou.avatar),saved)
  await key('c');await click('#importLook');await el('#modelFile').setInputFiles('creator/comparison/B.glb')
  await el('#modelInfo').waitFor()
  assert.match(await el('#modelMessage').innerText(),/已调比例/)
  await click('#removeModel');await click('#customize');await click('#manageTitles');await click('#cancelCast')
  assert.deepEqual(await get(),saved)
  if(west){
   const old={template:1,bag:true,hat:1,jacket:1,expression:5,eyeSize:109}
   await p.evaluate(o=>localStorage.setItem('quanzhou.avatar.v1',JSON.stringify(o)),old)
   await p.reload({timeout:100000});await wait();await click('#enterWorld')
   await page(1)
   assert.equal(await el('#look-eyeSize').inputValue(),'109')
   await click('#cancelCast');await wait()
   assert.deepEqual(await get(),old)
   await click('#enterWorld');await click('#applyCast')
   await el('#wardrobe').waitFor({state:'hidden'})
   const updated=await get()
   assert.ok(updated.resident&&updated.eyeSize===109&&updated.jacket===0&&updated.hat===0&&!updated.bag)
  }
  assert.deepEqual(errors,[])
  console.log(west?'West':'Towns','login, editor, undo, mobile, save, discard, restore and GLB passed')
 }catch(e){await snap('error');throw e}
 finally{await p.close()}
}
try{
 if(!process.argv.includes('--towns'))await run(true)
 if(!process.argv.includes('--west100'))await run(false)
}finally{await browser.close()}
