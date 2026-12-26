import {chromium} from 'playwright'
import {fileURLToPath} from 'node:url'
import {writeFile} from 'node:fs/promises'
const cards=[['阿蕊','簪花师'],['小屿','街拍青年'],['阿晴','骑行爱好者'],['泉叔','茶铺掌柜']]
const file=name=>new URL('人物设计/'+name,import.meta.url)
const markup=`<!DOCTYPE html><html lang="zh-CN"><meta charset="UTF-8"><title>西街见 · 角色实机对照</title>
<style>
*{box-sizing:border-box}
body{margin:0;padding:26px;background:#f5f1e7;color:#233f39;font:16px "Microsoft YaHei UI",sans-serif}
header,footer,h1{display:flex;align-items:center}
header,footer{justify-content:space-between}
h1{font:bold 36px KaiTi;margin:0}
h1 b{background:#b5452c;color:#ffedd4;font-size:28px;line-height:38px;width:38px;text-align:center;border-radius:5px;transform:rotate(-5deg);margin-right:16px}
h1 span{font:500 19px "Microsoft YaHei UI";margin-left:23px;border-left:1px solid #a3a899;padding-left:23px;letter-spacing:.15em}
main{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:16px 0}
section{background:#e8e7da;border-radius:10px;overflow:hidden}
a{display:block;overflow:hidden;position:relative;background:#eee;height:342px}
a+a{margin-top:3px;height:304px}
img{position:absolute;top:-341px;left:50%;transform:translateX(-50%);width:1660px;height:980px}
a+a img{top:-373px}
h2{text-align:center;margin:0;line-height:56px;font:bold 28px/56px KaiTi}
small{font:14px "Microsoft YaHei UI";margin-left:12px;color:#56675e}
header>span,footer{font-size:14px;color:#5a685f}
footer{font-size:13px}
</style>
<header><h1><b>泉</b>西街见<span>角色实机对照</span></h1><span>泉州西街　 /　步行与骑行</span></header>
<main>${cards.map(([name,title])=>'<section><h2>'+name+'<small>'+title+'</small></h2>'+['西街','骑行'].map(view=>'<a href="'+name+'-'+view+'.jpg"><img src="'+name+'-'+view+'.jpg" alt="'+name+view+'"></a>').join('')+'</section>').join('')}</main>
<footer><span>同一地点与机位，保留画面中央区域</span><span>© OpenStreetMap contributors　·　ODbL 1.0</span></footer>
</html>`
await writeFile(file('西街对照.html'),markup)
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage({viewport:{width:1360,height:840},offline:true})
 await p.goto(file('西街对照.html').href)
 await p.screenshot({path:fileURLToPath(file('06-西街同机位.jpg')),fullPage:true,quality:97})
}finally{await browser.close()}