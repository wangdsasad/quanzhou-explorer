// Test the production build through its normal HTTP entry and emulated touch events.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {preview} from 'vite'

const serve=await preview({preview:{port:5196,host:'127.0.0.1',strictPort:true},logLevel:'error'})
const b=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
try{
 const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1})
 const errors=[]
 p.on('pageerror',e=>errors.push(String(e)))
 await p.goto(serve.resolvedUrls.local[0]+'#west100')
 await p.waitForFunction(()=>!!window.quanzhou)
 const dims=[[320,568],[360,780],[375,667],[390,844],[768,1024],[568,320],[667,375],[844,390],[914,412],[820,1180],[1280,720],[1366,768],[1440,900],[1024,768],[1920,1080],[2560,1080]]
 const layout=async (tag)=>{
 for(const [width,height] of dims){
  await p.setViewportSize({width,height})
  await p.waitForTimeout(225)
  const {buttons,tooBig,collide}=await p.evaluate(()=>{
    const $=s=>document.querySelector(s)
    const buttons=[],tooBig=[],collide=[]
    for(const b of document.querySelectorAll('#soupShop button')){
     const r=b.getBoundingClientRect()
     if(!r.width||b.disabled||!r.height)continue
     const c=document.elementFromPoint(r.x+.5*r.width,r.y+.5*r.height)
     if(c?.closest('button')!==b) buttons.push([b.dataset.do,b.dataset.val,c?.className,c?.id])
    }
    for (const b of document.querySelectorAll('#orderSlip, .food-pan b, .qs-head, .qs-order, .qs-rack button span, #bill,#confirmOrder, .qs-icekeys button,.activity-stats, #soupBowl, #shopSheet, .qs-heatbuttons button, .qs-front, .qs-drinkline, .qs-cash, .qs-fried, #qs-tip, .bill-grade')){
     const r=b.getBoundingClientRect()
     if(!r.width)continue
     if(r.left<-1||r.right>innerWidth+1||r.bottom>innerHeight+1||r.top<0||b.clientWidth+3<b.scrollWidth&&b.clientWidth)tooBig.push([b.textContent.trim().slice(0,10),b.clientWidth,b.scrollWidth,Math.ceil(r.right)])
    }
    for(const [a,b] of [['.activity-stats','.activity-place'],['.activity-stations','#orderSlip'],['#orderSlip','.portion'],['#orderSlip','.soup-pans'],['.qs-head','.qs-work'],['.qs-rack','.qs-order'],['.qs-firepanel','.qs-front'],['.qs-icekeys','.qs-front'],['.qs-hot','.qs-cold'],['.qs-rack','.qs-stove'],['.qs-brand','.qs-order'],['.qs-order','.qs-cash'],['#qs-drinkinfo','#qs-remix'],['#qs-heatstate','.qs-progress'],['.qs-tray','#qs-serve'],['#editTools','#confirmOrder'],['.bill-grade','.bill-points'],['#qs-tip','#qs-serve']]){
      if(!$(a)||!$(b))continue
      const s=$(a).getBoundingClientRect(),t=$(b).getBoundingClientRect();let x=Math.min(s.right,t.right)-Math.max(s.left,t.left),y=Math.min(s.bottom,t.bottom)-Math.max(s.top,t.top)
      if(x>3&&y>3)collide.push([a,b,Math.round(x),Math.round(y)])
    }
    return {buttons,tooBig,collide}
  })
  if(buttons.length||tooBig.length||collide.length)errors.push({tag,width,height,buttons,tooBig,collide})
 }
 await p.setViewportSize({width:390,height:844})
 await p.waitForTimeout(350)
 }
 const touch=(act,n)=>p.locator('[data-do="'+act+'"]'+(n==null?'':'[data-val="'+n+'"]')).first().tap({timeout:4900})
 await p.locator('#openDessert').tap()
 for(const i of [8,4,18,23])await touch('item',i)
 // Verify the widest legal topping names on compact landscape screens.
 const longOrder=()=>p.evaluate(()=>{
  const names=['带馅芋圆','花生阿达子','火龙果丁','马蹄爆珠','石花膏','彩色椰果']
  for(const id of ['ticketItems','qs-items'])document.getElementById(id).replaceChildren(...names.map(x=>{
   const span=document.createElement('span');span.textContent=x;return span
  }))
  document.getElementById('ticketSide').textContent='海蛎饼 1 份 · 香辣'
  document.getElementById('ticketDrink').textContent='大碗 · 蜂蜜水'
  document.getElementById('ticketIce').textContent='全糖 · 正常冰'
  document.getElementById('qs-request').textContent='大碗 · 全糖蜂蜜水 · 正常冰'
  document.getElementById('qs-side').textContent='海蛎饼 1 份'
 })
 await layout('prep');await longOrder();await layout('six toppings')
 await touch('primary')
 await touch('urn',1);await touch('ice',1)
 await p.waitForFunction(()=>document.querySelector('#qs-drinkinfo').textContent.includes('奶茶 · 少冰'))
 await layout('cook')
 await longOrder();await layout('six toppings, cook')
 // Re-enter with the untouched order state for the actual touch playthrough.
 await p.locator('.qs-brand').tap()
 await p.locator('#soupShop[data-station="prep"]').waitFor()
 await touch('primary');await p.locator('#soupShop[data-station="cook"]').waitFor()
 const cdp=await p.context().newCDPSession(p)
 const drag=async selector=>{
  const a=await p.locator(selector).boundingBox(),z=await p.locator('.qs-tray').boundingBox()
  for(let i=0;i<=10;i++){
   const t=i/10
   const x=(a.x+a.width/2)*(1-t)+(z.x+.5*z.width)*t,y=(a.y+a.height/2)*(1-t)+(z.y+z.height/2)*t
   await cdp.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x,y,id:1}]})
  }
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await p.waitForTimeout(360)
  assert.ok(await p.locator(selector).isHidden(),selector+' should be on the tray')
 }
 await touch('snack',0);await touch('spice',1)
 await drag('#qs-bowl')
 await p.waitForFunction(()=>document.getElementById('qs-heatstate').textContent.startsWith('金黄'))
 await touch('take')
 await p.waitForFunction(()=>!document.querySelector('#qs-boat').disabled)
 await drag('#qs-boat')
 await touch('serve')
 await p.locator('#soupShop[data-present="paid"]').waitFor({timeout:6500})
 await layout('result')
 assert.equal(await p.locator('#cashValue').innerText(),'¥14')
 await touch('back');await touch('leave')
 await p.waitForTimeout(300)
 if(errors.length)console.error(JSON.stringify(errors))
 assert.deepEqual(errors,[])
 console.log('Touch playthrough OK, checked',dims.length,'viewports in each station')
}finally{await b.close();await serve.close()}
