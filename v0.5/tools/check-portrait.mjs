import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {playURL} from './play-files.mjs'
import {parseAvatar,showcase,template,faceDefaults,moodDefaults,hairDefaults,expressions,
 faceRanges,hairRanges,fringes,sidelocks} from '../src/avatar.ts'
import {Locomotion} from '../src/locomotion.ts'

const out=process.env.PORTRAIT_SHOTS||'dist/test-portrait'
await mkdir(out,{recursive:true})
const defaults={...faceDefaults,...moodDefaults,...hairDefaults}
const peach=showcase()
const legacy=JSON.parse(await readFile(new URL('../tests/avatar-study/avatars.json',import.meta.url),'utf8'))[0].avatar
assert.deepEqual(parseAvatar(legacy),{...legacy,...defaults})
assert.deepEqual(parseAvatar(peach),peach)
for(const [k,[min,max]] of Object.entries({...faceRanges,...hairRanges,irisColor:[0,0xffffff],
 fringe:[0,fringes.length-1],sidelocks:[0,sidelocks.length-1],expression:[0,expressions.length-1]})){
 for(const val of [min,max])assert.equal(parseAvatar({[k]:val})[k],val,k)
 for(const val of [min-1,max+1,NaN,'2',1.5])assert.equal(parseAvatar({[k]:val})[k],defaults[k],k)
}
assert.equal(parseAvatar({blink:'false'}).blink,false)
// Use a fixed clock to check the short closed-eye interval independently of frame rate.
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true}})
try{
 const {protagonist}=await server.ssrLoadModule('/src/performer.ts')
 const {roadCar}=await server.ssrLoadModule('/src/market/vehicles/models.ts')
 const {cars}=await server.ssrLoadModule('/src/market/garage.ts')
 for(const a of [peach,parseAvatar(legacy),{...template(0),headphones:1}]){
  const actor=protagonist(a.template,a)
  const find=name=>actor.root.getObjectByName(name)
  if(a.blink){
   const m=new Locomotion(()=>0)
   m.reset(0,0,0,0)
   for(const [t,open] of [[0,true],[3.05,false],[3.25,true]]){
    m.time=t;actor.perform(m)
    assert.equal(find('eyes-open').visible,open)
    assert.equal(find('eyes-shut').visible,!open)
    if(!open){
     const car=roadCar(cars.find(c=>c.id==='taohai'))
     car.sit(a,find('head'))
     assert.ok(car.driver.getObjectByName('eyes-open').visible)
     assert.equal(car.driver.getObjectByName('eyes-shut').visible,false)
     assert.equal(find('eyes-open').visible,false)
     car.clearDriver()
    }
   }
  }else assert.equal(find('eyes-shut'),undefined)
  for(const ride of [false,true,false]){
   actor.pose(0,0,0,ride)
   assert.equal(find('headphones').visible,!ride)
   if(a.fringe)assert.equal(find('front-locks').visible,!ride)
  }
  actor.dispose()
 }
 console.log('Blink timing, driver, helmet and dismount OK')
}finally{await server.close()}
if(process.argv.includes('--geometry'))process.exit(0)
const browser=await chromium.launch({channel:process.env.BROWSER||'msedge',
 args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
async function check(west){
 const page=await browser.newPage({viewport:{width:1440,height:1140},offline:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 const el=s=>page.locator(s),click=s=>el(s).click(),tab=i=>click('#lookPage'+i)
 const view=key=>click('#poses [data-view="'+key+'"]')
 const saved=()=>page.evaluate(()=>window.quanzhou.avatar)
 const ready=async()=>{
  await page.waitForSelector('#wardrobe[open] #dress',{timeout:90000})
  await frame()
 }
 const frame=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
 async function snap(name){
  await frame()
  const data=await el('#castCanvas').evaluate(c=>c.toDataURL().split(',')[1])
  const bytes=Buffer.from(data,'base64')
  if(name&&!west)await writeFile(resolve(out,name+'.png'),bytes)
  return createHash('sha256').update(bytes).digest('hex')
 }
 async function set(key,value){
  const node=el('#look-'+key)
  assert.ok(await node.isVisible(),key+' hidden')
  await node.evaluate((n,v)=>{
   if(n.type==='checkbox')n.checked=v
   else n.value=String(v)
   n.dispatchEvent(new Event(n.tagName==='SELECT'||n.type==='checkbox'?'change':'input',{bubbles:true}))
  },value)
 }
 const start=west||process.env.QZ_OFFLINE_PREVIEW?playURL(west,'#looks'):
  pathToFileURL(resolve('../网上泉州·自由造型.html')).href
 await page.goto(start,{timeout:90000})
 await ready()
 assert.deepEqual(await saved(),peach)
 const first=await snap('front')
 const front=await el('#castCanvas').evaluate(c=>c.toDataURL())
 await view('detail');await snap('detail')
 if(!west){
  await tab(5);await view('detail')
  const styles=[[5,2,2],[5,3,5],[5,6,4],[6,2,2],[2,2,2],[4,2,2]]
  const shots=new Set()
  for(const [id,[back,fringe,locks]] of styles.entries()){
   if(id===3){
    // Show the back cuts in profile, keeping one angle for all three.
    const r=await el('#castCanvas').boundingBox()
    const x=r.x+r.width/2,y=r.y+r.height/2
    await page.mouse.move(x,y);await page.mouse.down()
    await page.mouse.move(x+53,y);await page.mouse.up()
   }
   await set('cutAlt',back);await set('fringe',fringe);await set('sidelocks',locks)
   shots.add(await snap('hair-'+id))
  }
  assert.equal(shots.size,styles.length)
  await click('#tryPeach')
  await snap('restored')
  // Recreating the same geometry can change antialiasing by a single colour level.
  const diff=await el('#castCanvas').evaluate(async(c,url)=>{
   const before=new Image()
   before.src=url;await before.decode()
   if(c.width!==before.width||c.height!==before.height)return 1
   const tmp=document.createElement('canvas')
   tmp.width=c.width;tmp.height=c.height
   const ctx=tmp.getContext('2d',{willReadFrequently:true})
   function pixels(src){
    ctx.drawImage(src,0,0)
    return ctx.getImageData(0,0,c.width,c.height).data
   }
   const a=pixels(before),b=pixels(c)
   let changed=0
   for(let i=0;i<a.length;i++)if(Math.abs(a[i]-b[i])>2)changed++
   return changed/a.length
  },front)
  assert.ok(diff<.0001,'restore the complete fitting and reset the camera, difference '+diff)
 }
 await view('back');await snap('back')
 await tab(3)
 assert.equal(await el('[data-view=detail]').getAttribute('aria-pressed'),'true')
 await snap('face')
 if(!west)await page.screenshot({path:resolve(out,'editor.png'),animations:'disabled'})
 await tab(4)
 const moods=new Set()
 for(let i=0;i<expressions.length;i++){
  await click('[data-mood="'+i+'"]')
  moods.add(await snap('mood-'+i))
 }
 assert.equal(moods.size,expressions.length)
 await set('blink',false);await set('blush',29)
 await tab(3)
 await set('eyeShape',3);await set('eyeTilt',-9);await set('eyeSize',131)
 await set('faceWidth',89);await set('irisColor','#388bca');await set('earrings',3)
 await tab(5)
 await set('cutAlt',4)
 assert.equal(await el('#look-cut').inputValue(),'4')
 assert.equal(await el('#look-hairSpread').isVisible(),false)
 await set('sidelocks',5);await set('tailHeight',-15);await set('curl',62)
 await set('tipColor','#992277');await set('tipMix',98);await set('streak',76)
 await view('detail')
 const bangs=new Set()
 for(let i=0;i<fringes.length;i++){
  await set('fringe',i);bangs.add(await snap('fringe-'+i))
 }
 assert.equal(bangs.size,fringes.length)
 await set('fringeLength',83)
 await click('#applyCast')
 const edited={...peach,blink:false,blush:29,expression:7,eyeShape:3,eyeTilt:-9,eyeSize:131,faceWidth:89,
  irisColor:0x388bca,earrings:3,cut:4,sidelocks:5,tailHeight:-15,curl:62,tipColor:0x992277,tipMix:98,
  streak:76,fringe:6,fringeLength:83}
 assert.deepEqual(await saved(),edited)
 assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('quanzhou.avatar.v1'))),edited)
 await page.reload({timeout:90000});await ready()
 assert.deepEqual(await saved(),edited)
 await click('#characters button:first-child')
 await tab(3);await set('eyeSize',141);await set('eyeShape',2)
 const changed=await snap()
 await click('#lookGroup3 .resetDetail')
 assert.notEqual(await snap(),changed,'default messenger uses an uneditable head')
 await click('#tryPeach');await view('front')
 assert.equal(await el('#look-eyeSize').inputValue(),String(peach.eyeSize))
 await click('#cancelCast')
 assert.deepEqual(await saved(),edited)
 await page.evaluate(a=>localStorage.setItem('quanzhou.avatar.v1',JSON.stringify(a)),legacy)
 await page.reload({timeout:90000});await ready()
 assert.deepEqual(await saved(),{...legacy,...defaults})
 assert.notEqual(await snap('old-front'),first)
 await view('detail');await snap('old-detail')
 await click('#tryPeach');await tab(4)
 await page.setViewportSize({width:390,height:844});await frame()
 if(!west)await page.screenshot({path:resolve(out,'phone.png'),animations:'disabled'})
 for(const i of [3,4,5]){
  await tab(i)
  for(const selector of ['#castCanvas','#lookPage'+i,'#applyCast']){
   const rect=await el(selector).boundingBox()
   assert.ok(rect&&rect.x>=0&&rect.y>=0&&rect.x+rect.width<=391&&rect.y+rect.height<=845,selector)
  }
  assert.ok(await el('#dress').evaluate(n=>n.scrollWidth<=n.clientWidth+1))
 }
 await view('ride');await snap()
 await view('front')
 await click('#applyCast');await frame()
 assert.deepEqual(await saved(),peach)
 await page.setViewportSize({width:1440,height:900})
 await frame()
 assert.ok((await page.evaluate(()=>window.quanzhou.state)).visible)
 await page.keyboard.press('u')
 await frame()
 await page.screenshot({path:resolve(out,west?'west-street.png':'town-street.png')})
 await page.close()
 assert.deepEqual(errors,[])
 console.log((west?'West 100':'Towns')+' · 8 expressions, 7 fringes, face and hair controls, old and new saves, cancel, mobile, street OK')
}
try{
 for(const west of [false,true])await check(west)
 await writeFile(resolve(out,'taoyin.json'),JSON.stringify(peach,null,2)+'\n')
}finally{await browser.close()}
