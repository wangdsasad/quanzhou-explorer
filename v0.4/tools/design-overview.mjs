// A compact visual index for readers who only want a first look.
export async function overview(browser,url){
 const p=await browser.newPage({viewport:{width:1400,height:920},offline:true})
 await p.goto(url)
 const groups=[
  ['普通房型',['kind-1','kind-2','kind-3','kind-4','kind-5'],['传统街屋','沿街骑楼','普通商住楼','普通住宅','混合层数民居']],
  ['钟楼周边',['N03','S00','E02','E04','P01'],['茶空间','糖业烟酒公司钟楼商店','钟楼百货大楼主体','东街南侧骑楼','警务亭']],
  ['树木花台',['banyan','almond','plumeria','bed','banana'],['老榕树 · 样板','小叶榄仁','鸡蛋花','长条花池','芭蕉花池 · 样板']]
 ]
 const html=groups.map(([title,ids,labels],i)=>'<section><h2><em>0'+(i+1)+'</em>'+title+'</h2>'+ids.map((id,j)=>'<figure><img alt="'+labels[j]+'" src="tests/design/models/'+id+'.jpg"><figcaption>'+labels[j]+'</figcaption></figure>').join('')+'</section>').join('')
 await p.setContent(`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><style>
 *{box-sizing:border-box}body{margin:0;color:#23493d;background:#fbfaf5;font-family:"Microsoft YaHei UI",sans-serif}
 main{padding:29px 37px 22px}header{display:flex;align-items:center;gap:20px;margin-bottom:20px}
 h1,h2,figure{margin:0}h1{font:bold 36px SimSun,serif;letter-spacing:.08em}
 b{color:#a2432c;letter-spacing:.15em;font-size:19px;border-right:1px solid #cdcfc4;padding-right:19px}
 small{margin-left:auto;color:#5b6b61;font-size:16px}
 section{display:grid;grid-template-columns:120px repeat(5,1fr);gap:12px;align-items:center;border-top:1px solid #d6dad0;padding:16px 0 13px}
 h2{font:700 22px SimSun,serif}em{display:block;font:italic 24px Georgia;color:#aa4c36;margin-bottom:12px}
 img{width:100%;display:block;border-radius:7px;aspect-ratio:1.6}
 figcaption{text-align:center;margin-top:10px;font-size:17px;color:#31423b}
 </style><main><header><b>网上泉州</b><h1>街景设计选览</h1><small>节选自 108 张模型图　／　各图比例尺不同</small></header>${html}</main></html>`)
 await p.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())))
 await p.locator('main').screenshot({path:'tests/design/街景设计选览.jpg',quality:96})
 await p.close()
}
