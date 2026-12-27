import {writeFile} from 'node:fs/promises'

// Optional visual regression sheet. Each tile uses the live in-game preview.
export async function gallery(page,path,classic=false){
 const url=await page.evaluate(classic=>{
  const canvas=document.createElement('canvas')
  canvas.width=classic?1097:1440;canvas.height=classic?837:1848
  const g=canvas.getContext('2d',{alpha:false})
  const ink=(text,x,y,size,color,weight=500)=>{
   g.font=weight+' '+size+'px "Microsoft YaHei", sans-serif'
   g.fillStyle=color;g.fillText(text,x,y)
  }
  g.fillStyle='#0b2329';g.fillRect(0,0,canvas.width,canvas.height)
  ink('网上泉州',43,45,21,'#a7d5c3',600)
  ink(classic?'烟花工坊 · 经典六款':'烟花工坊',41,108,48,'#ffe2a5',700)
  ink('游戏内燃放预览',canvas.width-213,105,21,'#b7ded0')
  const shot=classic?[4.66,7.4,3.5,3.72,5.17,14.48]:[5.58,4.33,3.81,9.95,5.89,5.01,8.95,6.21,8.3,9.4,9.87,9.6,8.91,7.89,9.99,5.41,8.17,8.81,9.42,9.54]
  const columns=classic?3:4
  const stage=document.querySelector('#fireworkBook .fw-stage')
  const preview=stage.querySelector('canvas')
  const original=stage.style.cssText
  stage.style.cssText='width:345px;height:292px;flex:none'
  for(const [i,t] of shot.entries()){
   const id=classic?21+i:i+1
   const card=document.querySelector('[data-piece="'+id+'"]')
   card.click()
   window.runFestivalFrames(Math.round((t+(id===21?1.15:.52))/.09)+1)
   const x=40+(i%columns)*343,y=144+Math.floor(i/columns)*333
   g.save();g.beginPath();g.roundRect(x,y,331,320,14);g.clip()
   const bg=g.createLinearGradient(x,y,x,y+280)
   bg.addColorStop(0,'#050c1c');bg.addColorStop(.83,'#142638');bg.addColorStop(1,'#1d3a40')
   g.fillStyle=bg;g.fillRect(x,y,331,280)
   g.drawImage(preview,x,y,331,280)
   g.fillStyle='#184043';g.fillRect(x,y+279,331,41)
   ink(String(id).padStart(2,'0'),x+16,y+306,17,'#f1c583',600)
   ink(card.textContent,x+53,y+306,20,'#fffae9',600)
   ink(document.querySelector('.fw-type').textContent.split(' ')[0],x+279,y+305,16,'#bcddd3')
   g.restore()
  }
  stage.style.cssText=original
  document.querySelector(classic?'[data-piece="21"]':'[data-piece="16"]').click()
  return canvas.toDataURL('image/jpeg',.96)
 },classic)
 await writeFile(path,Buffer.from(url.split(',')[1],'base64'))
}

// Two views of each actual workshop piece, before and during ignition.
export const handheld=(page,path)=>details(page,path,false)
export const ground=(page,path)=>details(page,path,true)
async function details(page,path,ground){
 const url=await page.evaluate(ground=>{
  const c=document.createElement('canvas'),g=c.getContext('2d')
  c.width=1280;c.height=846
  const ink=(text,x,y,size,color,weight=500)=>{
   g.font=weight+' '+size+'px "Microsoft YaHei",sans-serif'
   g.fillStyle=color;g.fillText(text,x,y)
  }
  g.fillStyle='#0b2629';g.fillRect(0,0,c.width,c.height)
  ink(ground?'经典地面烟花':'经典手持烟花',39,66,39,'#ffdea0',700)
  ink('网上泉州   /   烟花工坊',998,63,21,'#bbdcd2')
  const stage=document.querySelector('#fireworkBook .fw-stage')
  const preview=stage.querySelector('canvas'),original=stage.style.cssText
  const tile=(x,y,w,h)=>{
   const bg=g.createRadialGradient(x+w*.5,y+h*.5,5,x+w*.5,y+h*.5,w*.68)
   bg.addColorStop(0,'#1d3341');bg.addColorStop(1,'#070e1d')
   g.fillStyle=bg;g.fillRect(x,y,w,h);g.drawImage(preview,x,y,w,h)
  }
  const times=ground?[6.72,4.4,3.58,5.73]:[4.46,1.53,3.38,5.25]
  const notes=ground?['五束开屏','贴地旋转','低空碎响','红绿跳珠']:['双手持筒','纸杆缩短','金星分叉','火珠垂落']
  for(const [i,time] of times.entries()){
   const id=(ground?31:27)+i,card=document.querySelector('[data-piece="'+id+'"]')
   card.click()
   const x=38+(i%2)*612,y=98+Math.floor(i/2)*364
   g.save();g.beginPath();g.roundRect(x,y,592,345,14);g.clip()
   stage.style.cssText='width:238px;height:270px;flex:none'
   window.runFestivalFrames(2)
   tile(x,y,196,286)
   stage.style.cssText='width:398px;height:286px;flex:none'
   window.runFestivalFrames(Math.round((time+.52)/.09)-1)
   tile(x+196,y,396,286)
   g.fillStyle='#163c3c';g.fillRect(x,y+286,592,59)
   ink(String(id),x+20,y+323,19,'#ebbd74',600)
   ink(card.textContent,x+61,y+325,24,'#fff3d8',700)
   ink(notes[i],x+491,y+323,18,'#b4d1c7')
   g.restore()
  }
  stage.style.cssText=original
  document.querySelector('[data-piece="21"]').click()
  return c.toDataURL('image/jpeg',.97)
 },ground)
 await writeFile(path,Buffer.from(url.split(',')[1],'base64'))
}
