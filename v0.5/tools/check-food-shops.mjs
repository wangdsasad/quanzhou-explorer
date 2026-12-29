// Run from v0.5 after build:web. --probe checks geometry, --shots records real gameplay.
import {withGame} from './detail-test-host.mjs'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'

const rows=JSON.parse(await readFile('src/foodPlaces.json','utf8'))
const options=new Set(process.argv.slice(2))
const probe=options.has('--probe'),pack=options.has('--pack'),west=options.has('--west100')
const offline=west||pack||options.has('--offline'),shots=options.has('--shots')
const out=resolve(process.env.QZ_SHOP_OUT||'验收/丰鲤老店取餐')
const type=west?'west100':pack?'pack':offline?'single':'web'
const selected=rows.filter(t=>options.has(t.id)),list=selected.length?selected:rows
const first=selected[0]?.id??'yafo'
await mkdir(out,{recursive:true})
await withGame(async(p,{hardware,requests,errors})=>{
 p.setDefaultTimeout(5000)
 const status=()=>p.evaluate(()=>window.quanzhou.foodShop)
 const wallet=()=>p.evaluate(()=>window.quanzhou.market.wallet)
 const initial=await wallet(),report={type,hardware,probe,initial,results:[]}
 const snap=async name=>{
  if(!shots)return
  const cover=!name.includes('-')
  if(cover)await p.keyboard.press('u')
  try{
   await p.waitForTimeout(cover?510:330)
   await p.screenshot({path:resolve(out,name+'.jpg'),quality:91})
  }finally{if(cover)await p.keyboard.press('u')}
 }
 async function walk(key){
  const fast=options.has('--run')
  if(fast)await p.keyboard.down('Shift')
  await p.keyboard.down(key)
  try{
   await p.waitForFunction(k=>{
    const s=window.quanzhou.foodShop.shop
    return s&&(k==='w'?s.depth>=s.stairs+5.55:s.depth<=-1.55)
   },key,{timeout:26000})
  }finally{
   await p.keyboard.up(key)
   if(fast)await p.keyboard.up('Shift')
  }
 }
 const boot=await status()
 assert.equal(boot.shop?.id,first,'直达门前')
 assert.equal(await p.evaluate(()=>window.quanzhou.detailBuildings.registered),rows.length+1)
 if(shots&&!probe&&!selected.length){
  await p.keyboard.press('m')
  await p.locator('.ex-search input').fill('秉正堂')
  await p.locator('[data-id="shop:lc-bingzhengtang"]').click()
  await p.locator('#explorer [data-action="walk"]').click()
  await p.waitForFunction(()=>window.quanzhou.bingzhengtang.visible&&window.quanzhou.bingzhengtang.ready)
  await snap('bingzhengtang')
 }
 for(const row of list){
  const info={id:row.id,name:row.name}
  report.results.push(info)
  try{
   await p.keyboard.press('m')
   await p.locator('.ex-search input').fill(row.name)
   await p.locator('[data-id="shop:'+row.id+'"]').click()
   await p.locator('#explorer [data-action="walk"]').click()
   await p.evaluate(()=>window.waitFrames(3))
   const entry=(await status()).shop
   info.entry=entry&&[entry.id,entry.u,entry.depth]
   const geom=await p.evaluate(r=>{
    const q=window.quanzhou,s=Math.sin(r.a),c=Math.cos(r.a),stairs=r.id==='qingyouyu'?6.26:0
    const at=(d,u=r.entry)=>[r.x+c*u+s*(d-4.18-stairs/2),r.z+s*u-c*(d-4.18-stairs/2)]
    const front=-(r.width>13?6.7:r.width>9?5.3:4.35)
    let last=q.floorAt(...at(front)),maxRise=0
    const bad=[]
    for(let i=0;i<=Math.round((5.95+stairs-front)*20);i++){
     const d=front+i/20,pos=at(d),y=q.floorAt(...pos)
     if(q.wallAt(...pos)||y==null)bad.push(+d.toFixed(2))
     maxRise=Math.max(maxRise,Math.abs(y-last));last=y
    }
    return {blocked:bad.length?[bad[0],bad.at(-1),bad.length]:[],maxRise,counter:q.wallAt(...at(stairs+6.9,0)),glass:q.wallAt(...at(.29,r.width/2-.49)),side:q.wallAt(...at(stairs+3,r.width/2-.1))}
   },row)
   Object.assign(info,geom)
   await p.waitForFunction(id=>{const t=window.quanzhou.foodShop.shop;return t?.id===id&&t.lod==='exterior'},row.id)
   await snap(row.id)
   assert.ok(Math.abs(entry.u-row.entry)<.04&&entry.depth< -4.1&&!entry.inside,'地图落点偏移')
   assert.ok(!geom.blocked.length&&geom.maxRise<.2&&geom.counter&&geom.glass&&geom.side,'过道或墙体')
   if(!probe){
    await p.keyboard.press('f')
    assert.ok(!(await status()).carrying,'隔门取餐')
    assert.ok(await p.evaluate(()=>{const s=window.quanzhou.state;return !s.ride&&!s.cruise}),'店外误触巡航')
    if(shots&&row.id==='qingyouyu'){
     await p.keyboard.down('w')
     try{await p.waitForFunction(()=>window.quanzhou.foodShop.shop.depth>=2.2,null,{timeout:20000})}
     finally{await p.keyboard.up('w')}
     await snap(row.id+'-stairs')
    }
    await walk('w')
    await p.waitForFunction(()=>{const s=window.quanzhou.foodShop.shop;return s?.atCounter&&s.ready&&s.inside&&s.onCounter})
    await p.locator('#prompt [data-action=auto]').waitFor()
    info.prompt=await p.locator('#prompt [data-action=auto]').textContent()
    assert.ok(info.prompt.includes(row.dish),'取餐提示')
    await snap(row.id+'-room')
    if(report.results.length%2)await p.keyboard.press('f')
    else await p.locator('#prompt [data-action=auto]').click()
    await p.waitForFunction(()=>window.quanzhou.foodShop.held)
    await p.keyboard.press('f')
    const picked=await status()
    assert.ok(picked.carrying&&picked.order===row.id&&picked.held&&!picked.shop.onCounter,'取餐')
    if(shots&&['guoji','yafo','qingyouyu'].includes(row.id))await snap(row.id+'-picked')
    if(row.id==='yafo'&&options.has('--stream')){
     const stages=[]
     for(const distance of [410,165,80,25,7]){
      await p.evaluate(async({x,z,d})=>{
       if(!window.quanzhou.terrain.viewSite(x,z,3,d/Math.SQRT2))throw Error('巡检相机未启动')
       await window.waitFrames(4)
      },{x:row.x,z:row.z,d:distance})
      await p.waitForFunction(()=>{const s=window.quanzhou.detailBuildings;return !s.running&&!s.queued},null,{timeout:20000})
      const now=await status()
      assert.ok(now.order===row.id&&now.carrying&&!now.shop.onCounter,'卸载或重载时餐盒状态异常')
      stages.push({distance,resident:now.shop.resident.slice().sort(),lod:now.shop.lod,carrying:now.carrying})
     }
     assert.deepEqual(stages.map(s=>s.lod),['off','proxy','street','exterior','exterior'])
     assert.deepEqual(stages[0].resident,[])
     assert.deepEqual(stages[1].resident,['proxy'])
     assert.deepEqual(stages[2].resident,['proxy','street'])
     assert.ok(!stages[3].resident.includes('interior')&&stages[4].resident.includes('interior'))
     info.stream=stages
     await p.keyboard.press('Escape')
     await p.waitForFunction(()=>!window.quanzhou.state.god&&window.quanzhou.foodShop.held)
     console.log('亚佛润饼皮 · 卸载和重访通过',stages.map(s=>s.lod))
    }
    await walk('s')
    const carried=await status()
    assert.ok(carried.held&&!carried.shop.inside,'带餐离开')
    await p.keyboard.press('x')
    await p.waitForFunction(()=>!window.quanzhou.foodShop.carrying&&window.quanzhou.foodShop.shop.onCounter)
    assert.equal(await wallet(),initial)
    info.pickup=true
   }
   info.ok=true
  }catch(e){
   info.error=String(e).slice(0,170)
   info.last=await status()
   if(info.last.carrying)await p.keyboard.press('x')
   if(await p.locator('.ex-search input').isVisible())await p.keyboard.press('Escape')
  }
  console.log(row.id,info.ok?'OK':JSON.stringify(info))
 }
 report.final=await wallet()
 report.resources=await p.evaluate(()=>window.quanzhou.detailBuildings)
 report.requests=[...new Set(requests)]
 report.errors=errors
 const name=type+(probe?'-probe':'')+(selected.length?'-'+selected.map(t=>t.id).join('-'):'')
 await writeFile(resolve(out,name+'.json'),JSON.stringify(report,null,2)+'\n')
 assert.ok(report.results.every(r=>r.ok),'失败 '+report.results.filter(r=>!r.ok).map(r=>r.id).join(','))
 console.log(type,report.results.length,'家通过',report.resources.registered,'家已注册',report.resources.active,'家活跃')
},{offline,pack,west,hash:'shop:'+first})

