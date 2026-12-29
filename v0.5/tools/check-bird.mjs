import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {playURL} from './play-files.mjs'
import {yellowBird,parseAvatar,template,showcase} from '../src/avatar.ts'

const out=process.env.BIRD_SHOTS||'dist/test-bird'
await mkdir(out,{recursive:true})
assert.deepEqual(parseAvatar(yellowBird()),yellowBird())
assert.deepEqual(parseAvatar({...template(0),bird:'true'}),template(0))
const browser=await chromium.launch({channel:process.env.BROWSER||'msedge',
 args:['--enable-gpu','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
async function check(west){
 const page=await browser.newPage({offline:true,viewport:{width:1440,height:1140}})
 const failures=[]
 page.on('pageerror',e=>failures.push(e.message))
 page.on('console',m=>{if(m.type()==='error')failures.push(m.text().slice(0,260))})
 page.on('request',r=>{if(/^https?:/.test(r.url()))failures.push(r.url())})
 const el=s=>page.locator(s),click=s=>el(s).click()
 const view=v=>click('#poses [data-view='+v+']')
 const ready=()=>page.waitForSelector('#wardrobe[open] #tryBird',{timeout:90000})
 const frame=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
 const game=()=>page.evaluate(()=>window.quanzhou.avatar)
 const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('quanzhou.avatar.v1')))
 const canvas=el('#castCanvas')
 async function snap(name){
  await frame()
  const bytes=Buffer.from(await canvas.evaluate(c=>c.toDataURL().split(',')[1]),'base64')
  if(!west)await writeFile(resolve(out,name+'.png'),bytes)
  return bytes
 }
 const main=process.env.QZ_OFFLINE_PREVIEW?playURL(false,'#looks-bird'):
  pathToFileURL(resolve('tests/yellow-bird/index.html')).href
 await page.goto(west?playURL(true,'#looks'):main,{timeout:90000})
 await ready()
 const original=west?showcase():template(0)
 assert.deepEqual(await game(),original)
 if(west)await click('#tryBird')
 assert.equal(await el('#dress h2').innerText(),'小黄鸟')
 const front=await snap('front')
 if(!west){
  await page.screenshot({path:resolve(out,'editor.png')})
  const r=await canvas.boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2
  await page.mouse.move(x,y);await page.mouse.down()
  await page.mouse.move(x+68,y);await page.mouse.up()
  assert.ok(!front.equals(await snap('turned')))
 }
 for(const name of west?['ride','run']:['detail','back','ride','walk','run','action']){
  await view(name);assert.ok(!front.equals(await snap(name)))
 }
 await view('front')
 await click('#tryBird')
 assert.equal(await el('#dress h2').innerText(),'我的造型')
 assert.equal(await el('#look-hair').inputValue(),'#'+original.hair.toString(16).padStart(6,'0'))
 await click('#tryBird')
 await el('#look-expression').selectOption('1')
 await el('#look-waist').fill('115')
 await el('#look-shirt').fill('#86d179')
 await frame();assert.ok(!front.equals(await snap('changed')))
 await click('#resetLook')
 assert.equal(await el('#look-waist').inputValue(),'100')
 await click('#cancelCast')
 assert.equal(await read(),null)
 assert.deepEqual(await game(),original)
 await page.reload({timeout:90000});await ready()
 if(west)await click('#tryBird')
 await page.setViewportSize({width:390,height:844});await frame()
 if(!west)await page.screenshot({path:resolve(out,'mobile.png')})
 for(const selector of ['#castCanvas','#tryBird','#applyCast']){
  const r=await el(selector).boundingBox()
  assert.ok(r&&r.x>=0&&r.x+r.width<=391&&r.y>=0&&r.y+r.height<=845,selector)
 }
 assert.ok(await el('#dress').evaluate(n=>n.scrollWidth<=n.clientWidth+1))
 if(west){
  await el('#look-expression').selectOption('6')
  await el('#look-waist').fill('109')
 }
 await click('#applyCast');await frame()
 const expected={...yellowBird(original.template),...(west?{expression:6,waist:109}:{})}
 assert.deepEqual(await game(),expected);assert.deepEqual(await read(),expected)
 await page.setViewportSize({width:1440,height:900})
 await page.keyboard.press('u')
 await page.keyboard.down('w');await frame();await frame();await page.keyboard.up('w')
 await frame()
 assert.ok(await page.evaluate(()=>window.quanzhou.state.visible))
 await page.screenshot({path:resolve(out,west?'west-street.png':'city-street.png')})
 await page.reload({timeout:90000});await ready()
 assert.deepEqual(await game(),expected)
 assert.equal(await el('#dress h2').innerText(),'小黄鸟')
 await click('#tryBird');await click('#cancelCast')
 assert.deepEqual(await read(),expected)
 await page.close()
 assert.deepEqual(failures,[])
 console.log((west?'West':'Towns')+' · bird fitting, animation, return, reset, cancel, narrow layout, save, street and reload OK')
}
try{await check(false);await check(true)}finally{await browser.close()}
