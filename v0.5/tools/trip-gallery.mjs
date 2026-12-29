// Rebuild an offline comparison from captured frames. No web server or file:// fetch required.
import {readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
const root=resolve('验收/交通三四期'),path=resolve(root,'实机对照.html')
const report=JSON.parse(await readFile(resolve(root,'改造后/实测.json'),'utf8'))
const find=name=>report.sites.find(s=>s.name===name)
const options=[['金淘商街','金淘镇 · S307 商街'],['香蜜湖路','涂岭镇 · 香蜜湖路']]
const panels=options.map(([road,name])=>({name,items:[8,12,23.5].map((h,i)=>{
 const row=find(road+'-'+h),s=row.stats
 return {image:row.name,title:['08:00 早高峰','12:00 午间','23:30 深夜'][i],
  data:[[s.cars,'汽车'],[s.riders,'骑手'],[s.people,'行人'],[s.withGoal,'有目的地的行人']]}
}),note:'同一地点、朝向和随机种子。数值为 220 帧内玩家附近的平均活动数，包含镜头之外的人车。'}))
const signal=find('体育街信号口'),end=signal.watch.end
panels.push({name:'体育街 · 信号口',items:['red','green','amber'].map((s,i)=>({
 image:signal.name+'-'+s,title:['红灯','绿灯','黄灯'][i],
 data:[[end.passes,'车辆通过次数'],[end.walked,'行人过街次数'],[end.holds,'遇灯让行次数'],[signal.watch.peak,'车辆峰值']]})),
 note:'下方为同一轮连续观察的合计。截图取自不同时间。每轴绿灯 20 秒、黄灯 3 秒，全红 2 秒。'})
panels.push({name:'双幅路与匝道',items:['双幅路','双进口匝道合流'].map(name=>{
 const row=find(name),s=row.stats
 return {image:name,title:name,data:[[s.cars,'平均汽车'],[s.riders,'平均骑手'],[s.people,'平均行人'],[s.maxActors,'车辆峰值']]}
}),note:'双幅路各自保留方向，共用冲突区。匝道按底图共同端点连接，仅生成已核准的汽车路线。'})
for(const p of panels)for(const item of p.items){
 const img=await readFile(resolve(root,'改造后',item.image+'.jpg'))
 assert.ok(img.length>10000)
}
const html=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>网上泉州 · 出行实机对照</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f5f3eb;color:#1b3432;font:16px/1.6 system-ui,"Microsoft YaHei",sans-serif}
main{max-width:1150px;margin:0 auto;padding:clamp(14px,3vw,40px)}
header,nav,#times{display:flex;align-items:center;gap:8px;flex-wrap:wrap}header{justify-content:space-between;margin-bottom:18px}
h1{font:700 clamp(26px,3vw,38px)/1.25 "Songti SC",SimSun,serif;margin:4px 0}small{font-size:13px;letter-spacing:.09em;color:#7d5236}a{color:#1a665d}
button{cursor:pointer;border:1px solid #b8c6bc;color:inherit;background:transparent;padding:9px 15px;border-radius:7px;font:inherit;font-size:15px}
button[aria-pressed=true]{background:#164d46;color:white;border-color:#164d46}button:hover{box-shadow:inset 0 0 0 1px #327d70}
section{display:grid;grid-template-columns:2.65fr 1fr;gap:clamp(18px,3vw,34px);align-items:center;margin-top:22px}
img{display:block;width:100%;height:auto;border-radius:8px}aside{min-width:0}
#times button{font-size:14px;padding:7px 11px}#times [aria-pressed=true]{background:#954329;border-color:#954329}
dl{margin:18px 0}dl div{display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #ccd3c8;padding:9px 0;gap:8px}
dt,p,footer{color:#4b625c;font-size:14px}dd{margin:0;font-size:28px;font-weight:600;font-variant-numeric:tabular-nums}footer{margin-top:20px}
@media(max-width:800px){section{grid-template-columns:1fr}dl{display:grid;grid-template-columns:1fr 1fr;gap:0 16px}button{padding:7px 9px}dd{font-size:22px}}
</style><main><header><div><small>网上泉州　/　v0.5　/　第三、四期</small><h1>百镇出行实机对照</h1></div><a href="改造后/实测.json">原始记录 ↗</a></header>
<nav id="sites" aria-label="机位"></nav><section><a id="full" target="_blank"><img id="photo" width="1120" height="700"></a>
<aside><div id="times" role="group" aria-label="时段或交通场景"></div><dl id="counts" aria-live="polite"></dl><p id="info"></p></aside></section>
<footer>本机 Chrome · GeForce RTX 3060 · 1120 × 700　　点击照片可查看原图。模拟流量和配时仅用于游戏。</footer></main>
<script>
const panels=${JSON.stringify(panels)}
const el=id=>document.getElementById(id)
let site=0,item=0
function tabs(id,items,index,select){
 const bar=el(id)
 if(bar.children.length!==items.length)bar.replaceChildren(...items.map(()=>document.createElement('button')))
 items.forEach((name,i)=>{
  const b=bar.children[i];b.textContent=name;b.setAttribute('aria-pressed',i===index);b.onclick=()=>{select(i);draw()}
 })
}
function draw(){
 const p=panels[site],row=p.items[item]
 tabs('sites',panels.map(q=>q.name),site,i=>{site=i;item=0})
 tabs('times',p.items.map(q=>q.title),item,i=>item=i)
 el('photo').alt=p.name+'　'+row.title
 el('full').href=el('photo').src='改造后/'+row.image+'.jpg'
 el('counts').replaceChildren(...row.data.map(([value,name])=>{
  const d=document.createElement('div'),a=document.createElement('dt'),b=document.createElement('dd')
  a.textContent=name;b.textContent=value;d.append(a,b);return d
 }))
 el('info').textContent=p.note
}
draw()
</script></html>`
await writeFile(path,html)
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
try{
 const page=await browser.newPage({offline:true})
 for(const size of [{width:1280,height:800},{width:390,height:844}]){
  await page.setViewportSize(size)
  await page.goto(pathToFileURL(path).href)
  for(const p of panels){
   await page.locator('#sites').getByText(p.name,{exact:true}).click()
   for(const item of p.items){
    await page.locator('#times').getByText(item.title,{exact:true}).click()
    await page.locator('img').evaluate(img=>img.decode())
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.querySelector('img').naturalWidth===1120))
   }
  }
 }
 console.log('Verified gallery on desktop and phone widths.')
}finally{await browser.close()}
