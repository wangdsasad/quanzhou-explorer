// Vite-only timing probes. The production entry stays untouched.
import assert from 'node:assert/strict'
import {legacyMap} from './explorer.mjs'
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {writeFile} from 'node:fs/promises'
const labels=['async function start(){','const area=mergeExpansionBase','const renderer=new T.WebGLRenderer','await artwork','const quarter=new T.Scene()','const daylight=sky','const region=regionWorld','const god=createGodFlight','const sections=[','installSceneLinks(scene)','const trip=new Cycling','const travelMap=rideGuide','const follow=new FollowCamera','const life=streetLife','const props=createProps','const plan=planner','const countyStreetStats=','const pois=buildPOIs','const explorer=createExplorer','const streetSearchIndex=','let last=performance.now()','frame(last)','region.update(eye,wide,flying)','weather.uniforms.skyShade.value.copy','draw()\n }',"$('loading').remove()"]
const server=await createServer({server:{host:'127.0.0.1',port:5196,strictPort:true,hmr:false},plugins:[{
 name:'timings',enforce:'pre',transform(text,file){
  if(!file.endsWith('/src/main.ts'))return
  for(const [i,label] of labels.entries()){
   const mark='if(!window.quanzhou||!window.done)performance.mark("phase'+i+'");'
   text=text.replace(label,i===0?label+mark:mark+label)
  }
  return text
 }
}]})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:1440,height:900}})
 p.on('pageerror',e=>console.error(e))
 await p.goto('http://127.0.0.1:5196/',{waitUntil:'commit'})
 await p.waitForFunction(()=>!!window.quanzhou&&!document.querySelector('#loading'),null,{timeout:60000})
 const data=await p.evaluate(labels=>{
  window.done=true
  let previous=0,name='modules'
  const list=[]
  for(const entry of performance.getEntriesByType('mark')){
   if(!entry.name.startsWith('phase'))continue
   const index=Number(entry.name.slice(5))
   list.push({name,ms:Math.round(entry.startTime-previous),at:Math.round(entry.startTime)})
   name=labels[index];previous=entry.startTime
   if(index===labels.length-1)break
  }
  return {list,summary:window.quanzhou.worldSummary}
 },labels)
 console.table(data.list)
 console.log(data.summary)
 await legacyMap(p)
 data.overview=await p.locator('#cityPlan').evaluate(c=>({names:JSON.parse(c.dataset.labelNames),font:Number(c.dataset.labelFontScreenPx)}))
 console.log('Atlas overview',data.overview)
 assert.ok(data.overview.font>=7.5&&data.overview.names.includes('安平桥')&&data.overview.names.includes('深沪港'))
 await p.keyboard.press('Escape')
 await p.setViewportSize({width:390,height:844})
 await legacyMap(p)
 data.phone=await p.locator('#cityPlan').evaluate(c=>({font:Number(c.dataset.labelFontScreenPx),width:c.clientWidth}))
 console.log('Atlas phone',data.phone)
 assert.ok(data.phone.font>=7.5&&data.phone.width>220)
 await p.keyboard.press('Escape')
 await p.setViewportSize({width:1440,height:900})
 await p.locator('#rideStop').click()
 const sample=await p.evaluate(()=>window.quanzhouMap.towns().find(t=>t.stage===3).entryId)
 await p.evaluate(id=>window.quanzhou.walkStreet(id),sample)
 await p.waitForFunction(id=>window.quanzhou.state.street===id,sample)
 const location=()=>p.evaluate(()=>{const {x,z,stage,look,ride,street}=window.quanzhou.state;return {x,z,stage,look,ride,street}})
 const before=await location()
 await p.keyboard.press('y')
 await p.locator('#soupShop[open]').waitFor()
 assert.equal(await p.locator('.food-pan b').count(),24)
 assert.equal(await p.locator('.snack-rack button').count(),10)
 await p.keyboard.press('Escape')
 await p.waitForFunction(()=>!document.querySelector('#soupShop[open]'))
 assert.deepEqual(await location(),before)
 for(const id of [1,2,3]){
  await p.keyboard.press(String(id))
  await p.waitForFunction(id=>window.quanzhou.props.id===id,id)
  await p.keyboard.press('j')
  await p.waitForTimeout(260)
 }
 await p.keyboard.press('x')
 await p.waitForFunction(()=>!window.quanzhou.props.id)
 data.remoteShopAndProps={street:sample,returned:true,props:[1,2,3]}
 console.log('Remote shop and props',data.remoteShopAndProps)
 await writeFile('tests/integration/profile.json',JSON.stringify(data,null,2))
}finally{await browser.close();await server.close()}
