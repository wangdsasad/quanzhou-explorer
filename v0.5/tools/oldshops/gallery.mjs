// Run from v0.5 after tools/check-food-shops.mjs --shots and the Bingzhengtang walk.
import {access,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import rows from '../../src/foodPlaces.json' with {type:'json'}
import refs from './reference.json' with {type:'json'}
const out=resolve('验收/丰鲤老店取餐')
const existing={id:'bingzhengtang',name:'秉正堂四果汤',district:'鲤城区',address:'天后路3号',dish:'四果汤',hall:'dessert',alias:'天后宫 石花膏',town:'临江街道',x:-260.86,z:1939.98}
const places=[existing,...rows]
const types={gifts:'糕饼蜜饯',snack:'汤粉小吃',steam:'蒸点熟食',braise:'焖炖牛排',banquet:'闽菜酒家',seafood:'海鲜酒楼',dessert:'甜汤铺'}
const tour=['yafo','lanshi','houapo','bingzhengtang','jinfeng','guozai','zhengquanmao','yuanhetang','guoji','wena','yuanfang','haochengcai','ashan','jianlaifa','yuelai','aqiu','laoji','pangong','qingyouyu','xunpu']
if(tour.length!==places.length||new Set(tour).size!==places.length)throw Error('检查导览顺序')
const details=tour.map(id=>({...places.find(r=>r.id===id),...refs.find(r=>r.id===id)}))
const target=t=>t.id==='bingzhengtang'?'bingzhengtang':'shop:'+t.id
const street='../../离线分包/网上泉州·百镇漫游.html#'
const single='../../../网上泉州·百镇漫游.html#'
const escape=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')
const frame=t=>['qingyouyu','laoji'].includes(t.id)?'推定门面':t.id==='yuanfang'?'历史门面':''
const photo=t=>t.id+'.jpg'
const inside=t=>t.id==='bingzhengtang'?'秉正堂/03-柜台.jpg':t.id+'-room.jpg'
for(const t of details){
 if(!t.dish||!t.reference||!t.note)throw Error(t.id)
 for(const name of [photo(t),inside(t)])await access(resolve(out,name))
}
const cards=details.map((t,i)=>`<article data-district="${t.district}" data-search="${escape([t.name,t.alias,t.dish,t.address,t.town,t.district,types[t.hall]].join(' '))}">
<a class="play" aria-label="到${t.name}门口" href="${street+target(t)}">
<div class="pic"><img alt="${t.name}游戏实景" loading="${i<6?'eager':'lazy'}" width="1280" height="720" src="${photo(t)}">
<span class="num">${String(i+1).padStart(2,'0')}</span><span class="district">${t.district.slice(0,2)}</span></div>
<div class="title"><h2>${t.name}</h2><b aria-hidden="true">↗</b></div>
<div class="addr">${[t.address,!t.project?'街段估位':'',frame(t)].filter(Boolean).join(' · ')}</div>
</a>
<div class="foot"><span>${t.dish}</span><button data-img="${inside(t)}" data-title="${t.name} · ${t.dish}" data-note="${t.note}" data-go="${target(t)}">看店内</button>
<a class="enter" href="${street+target(t)}">到店 →</a></div>
</article>`).join('\n')
const html=`<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>老店寻味 · 网上泉州</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f6f2e8;color:#1c3e35;font:15px/1.6 'Microsoft YaHei',sans-serif}body,.paper{background-image:radial-gradient(#8d74400b .8px,transparent .9px);background-size:4px 4px}a,button{font:inherit;color:inherit;text-decoration:none;cursor:pointer}button{background:none;border:0}a:focus-visible,button:focus-visible,input:focus-visible{outline:3px solid #d69351;outline-offset:3px}
header,main,footer{width:min(1360px,92%);margin:auto}header{padding:30px 0 26px;display:flex;align-items:center;justify-content:space-between;gap:24px;border-bottom:3px double #acaa92}.brand{display:flex;align-items:center;gap:20px}.print{writing-mode:vertical-rl;color:#a82f1a;font:bold 18px KaiTi,serif;border:2px solid;padding:5px 4px;border-radius:5px;transform:rotate(-4deg);line-height:1.1;letter-spacing:2px}
h1,h2{margin:0;font-family:'STSong','SimSun',serif}h1{font-size:clamp(38px,4vw,58px);letter-spacing:.09em;line-height:1.23}small{display:block;font-size:13px;letter-spacing:.18em;margin:6px 0;color:#735331}.guide{line-height:2.25;text-align:right;color:#475c52;font-size:14px}kbd{display:inline-block;line-height:1.35;padding:1px 6px;background:#fffcf5;border:1px solid #bbb49e;border-radius:4px;box-shadow:0 1px 0 #b1a786;font:600 13px/1.4 monospace;margin:0 3px 0 9px}.guide em{color:#96391f;font-style:normal}
nav,.buttons,.foot,.title,.controls{display:flex;align-items:center}nav{justify-content:space-between;flex-wrap:wrap;gap:14px;padding:22px 0}.buttons{gap:5px}nav button{padding:6px 16px;border-radius:30px}button[aria-pressed=true]{color:#fffbef;background:#204b40}input{background:#fffdf8;border:1px solid #c8bfa8;padding:8px 14px;border-radius:8px;font:inherit;width:min(320px,72vw)}.controls{gap:16px;font-size:14px}.controls span{color:#78684e}.grid{display:grid;gap:26px 20px;grid-template-columns:repeat(auto-fit,minmax(min(100%,285px),1fr))}article{min-width:0;max-width:460px;background:#fffdf7;border:1px solid #d9d3bf;border-radius:9px;overflow:hidden;box-shadow:0 3px 7px #413b2910;transition:box-shadow .2s,transform .2s}article:hover{transform:translateY(-2px);box-shadow:0 7px 17px #4e44221f}.pic{position:relative;background:#e1dfd0;aspect-ratio:16/9}.pic img{display:block;width:100%;height:100%;object-fit:cover}.pic span{position:absolute;top:10px;font:600 13px/1.7 Georgia,'Microsoft YaHei',serif;letter-spacing:.1em;padding:1px 7px;color:#fff7dc;border-radius:4px}.district{right:11px;background:#133f36ee}.num{left:11px;background:#9f3c23ee}.title{justify-content:space-between;padding:15px 16px 0;gap:4px}h2{font-size:21px;line-height:1.35}.title b{font-size:20px;color:#aa4225}.addr{font-size:14px;padding:4px 16px 12px;color:#796b55}.foot{margin:0 16px;gap:13px;padding:10px 0 13px;border-top:1px solid #e8dfcd;font-size:14px}.foot span{margin-right:auto;color:#a2321f;font-weight:bold}.foot button{color:#596c62;padding:0}.enter{font-weight:bold}.foot button:hover,.enter:hover{color:#9c301a;text-decoration:underline}footer{margin:36px auto 48px;padding-top:20px;border-top:3px double #acaa92;color:#766950;font-size:14px;line-height:1.9}footer a{text-decoration:underline}dialog{width:min(92vw,940px);border:0;border-radius:12px;background:#fffaf1;padding:0;color:inherit}dialog::backdrop{background:#092921c9}dialog img{width:100%;display:block}dialog header{padding:12px 0;border:0}dialog p{margin:0 4% 18px}dialog button{font-size:24px}dialog .enter{margin-left:auto}#none{padding:40px 0 70px}
@media(max-width:800px){header{flex-wrap:wrap;padding:18px 0;gap:10px}.guide{text-align:left;line-height:2}.guide kbd:first-child{margin-left:0}nav{padding:16px 0}.grid{gap:18px}article{max-width:100%}.buttons button{padding:5px 12px}.controls{width:100%}input{flex:1}}
</style></head><body>
<header><div class="brand"><div class="print">网上<br>泉州</div><div><h1>老店寻味</h1><small>鲤城十五家　丰泽五家</small></div></div>
<div class="guide">点门面直达店前，<em>沿正门走到取餐台</em><br><kbd>W</kbd>进店 <kbd>F</kbd>取餐 <kbd>S</kbd>退回街上 <kbd>X</kbd>收起 <kbd>M</kbd>地图搜店</div></header>
<main><nav><div class="buttons"><button aria-pressed="true" data-filter="">全部</button><button aria-pressed="false" data-filter="鲤城区">鲤城</button><button aria-pressed="false" data-filter="丰泽区">丰泽</button></div><div class="controls"><span aria-live="polite" id="found">20 家</span><input type="search" aria-label="搜索店铺" placeholder="搜店名、菜品或街巷"></div></nav>
<div class="grid">${cards}</div><p id="none" hidden>没找到这家店，试试搜「牛排」或「东街」。</p></main>
<footer>画面取自游戏。店铺按公开资料建模，门面比例、开门位置和室内陈设做过适配。庆有余和西街老记的外观暂按同类店推定，远芳采用历史门面。<br>默认进入离线分包版。<a href="${single}shop:yafo">使用百镇单文件版</a>　·　<a href="验收说明.md">地址依据与还原说明</a></footer>
<dialog><img id="preview" alt=""><header><h2></h2><a class="enter" href="#">到店 →</a><button aria-label="关闭">×</button></header><p></p></dialog>
<script>
const all=[...document.querySelectorAll('article')],filters=[...document.querySelectorAll('[data-filter]')],search=document.querySelector('input')
let district=''
function show(){let count=0;const q=search.value.trim().replace(/\\s/g,'')
 for(const card of all){card.hidden=!!((district&&card.dataset.district!==district)||!card.dataset.search.replace(/\\s/g,'').includes(q));if(!card.hidden)count++}
 document.querySelector('#found').textContent=count+' 家';document.querySelector('#none').hidden=count>0}
filters.forEach(f=>f.onclick=()=>{district=f.dataset.filter;filters.forEach(b=>b.setAttribute('aria-pressed',b===f));show()})
search.oninput=show
const dialog=document.querySelector('dialog')
document.querySelectorAll('button[data-img]').forEach(b=>b.onclick=()=>{const d=b.dataset,img=dialog.querySelector('img');img.src=d.img;img.alt=d.title;dialog.querySelector('h2').textContent=d.title;dialog.querySelector('p').textContent=d.note;dialog.querySelector('a').href='${street}'+d.go;dialog.showModal()})
dialog.querySelector('button').onclick=()=>dialog.close()
</script></body></html>`
await writeFile(resolve(out,'老店导览.html'),html)
const root='v0.5/验收/丰鲤老店取餐/'
await writeFile(resolve('../网上泉州·老店取餐.html'),html.replace('<head>','<head><base href="'+root+'">'))
console.log('已生成门店导览',details.length)

