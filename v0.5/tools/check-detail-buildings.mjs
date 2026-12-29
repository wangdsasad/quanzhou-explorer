// Exercise real web requests, in-place LOD changes, handoff and repeated
// offline revisits through the published game and its terrain inspection mode.
import {withGame,out} from './detail-test-host.mjs'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const west=process.argv.includes('--west100'),pack=process.argv.includes('--pack')
const offline=west||pack||process.argv.includes('--offline')
const edition=west?'west100':pack?'pack':offline?'offline':'web'
const ext=pack?'.js':'.glb'
await withGame(async(p,{hardware,requests})=>{
 const records=[]
 const snapshot=async label=>{
  await p.evaluate(()=>window.waitFrames(3))
  const data=await p.evaluate(()=>{
   const q=window.quanzhou,s=q.detailBuildings
   return {shop:q.bingzhengtang,stream:s,memory:{...window.renderer.info.memory}}
  })
  records.push({label,...data,requests:requests.slice()})
  console.log(label,data.shop.lod,data.shop.resident,data.stream.bytes,'bytes',data.shop.carrying?'carrying':'')
  return data
 }
 const settle=()=>p.waitForFunction(()=>{const s=window.quanzhou.detailBuildings;return !s.queued&&!s.running})
 const room=()=>p.waitForFunction(()=>window.quanzhou.bingzhengtang.ready)
 const snap=async name=>{if(!offline)await p.screenshot({path:out+'/'+name+'.jpg',quality:92})}
 await room();await settle()
 const opening=await snapshot('开场')
 assert.equal(opening.shop.lod,'exterior');assert.ok(opening.shop.cupOnCounter)
 await snap('01-原址近景')
 await p.keyboard.down('w')
 try{await p.waitForFunction(()=>window.quanzhou.bingzhengtang.depth>6.45)}
 finally{await p.keyboard.up('w')}
 await p.keyboard.press('f')
 await p.waitForFunction(()=>window.quanzhou.bingzhengtang.held)
 await p.keyboard.down('s')
 try{await p.waitForFunction(()=>window.quanzhou.bingzhengtang.depth<3.2)}
 finally{await p.keyboard.up('s')}
 await snap('02-取餐后')
 const before=await snapshot('已取餐')
 assert.ok(before.shop.held&&!before.shop.cupOnCounter)
 const {x,z}=await p.evaluate(()=>window.quanzhou.pois.find(q=>q.id==='shop:lc-bingzhengtang'))
 async function inspect(distance){
  const ok=await p.evaluate(({x,z,distance})=>{
   const t=window.quanzhou.terrain
   return t.viewSite(x,z,3,distance/Math.SQRT2)
  },{x,z,distance})
  assert.ok(ok,'cannot move inspection camera')
  await p.evaluate(()=>window.waitFrames(2))
  await settle()
 }
 const cleared=async label=>{
  await inspect(410)
  const e=await snapshot(label)
  assert.deepEqual(e.shop.resident,[])
  assert.equal(e.stream.bytes,0);assert.equal(e.stream.templates,0)
  assert.ok(e.shop.carrying)
 }
 // Inspect with the camera while the character still has the order.
 await cleared('远离后')
 const start=requests.length
 await inspect(165)
 assert.deepEqual((await snapshot('165m')).shop.resident,['proxy'])
 assert.equal(requests.length,start)
 await inspect(80)
 assert.deepEqual((await snapshot('80m')).shop.resident.sort(),['proxy','street'])
 if(!offline||pack)assert.deepEqual(requests.slice(start),['bingzhengtang-street'+ext])
 await inspect(25)
 const facade=await snapshot('25m')
 assert.ok(facade.shop.lod==='exterior'&&!facade.shop.resident.includes('interior'))
 if(!offline||pack)assert.deepEqual(requests.slice(start),['bingzhengtang-street'+ext,'bingzhengtang-exterior'+ext])
 await inspect(7);await room()
 const inside=await snapshot('7m')
 assert.ok(!inside.shop.cupOnCounter&&inside.shop.carrying)
 if(!offline||pack)assert.equal(requests.at(-1),'bingzhengtang-interior'+ext)
 else assert.equal(requests.length,0)
 await inspect(23)
 assert.ok((await snapshot('刚离开')).shop.resident.includes('interior'))
 await p.waitForFunction(()=>!window.quanzhou.bingzhengtang.resident.includes('interior'))
 await snapshot('滞留过期')
 for(let i=0;i<3;i++){
  await cleared('回收'+i)
  await inspect(7);await room()
  const r=await snapshot('重载'+i)
  assert.equal(r.stream.bytes,opening.stream.bytes)
  assert.ok(!r.shop.cupOnCounter)
 }
 await p.keyboard.press('Escape')
 await p.waitForFunction(()=>!window.quanzhou.state.god)
 await p.waitForFunction(()=>window.quanzhou.bingzhengtang.held)
 await p.keyboard.press('x')
 await p.waitForFunction(()=>window.quanzhou.bingzhengtang.cupOnCounter)
 const final=await snapshot('收起')
 assert.ok(!final.shop.carrying)
 assert.equal(final.stream.failures,0)
 assert.ok(final.stream.peakPending<=2)
 await writeFile(out+'/'+edition+'-stream.json',JSON.stringify({hardware,records},null,2))
},{offline,west,pack,solo:true})
