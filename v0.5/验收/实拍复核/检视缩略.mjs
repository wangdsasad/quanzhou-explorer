import {chromium} from 'playwright'
import {read,dir,label,param,opt,home} from './浏览器.mjs'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {writeFile} from 'node:fs/promises'
const b=await chromium.launch({channel:'chrome',headless:true})
const p=await b.newPage({viewport:{width:1520,height:1020},offline:true})
const path=param('source')??'近景飞检',f=param('sheet')??'验收对照'
const results=await read(label+'/'+path+'明细.json'),list=[]
for(const t of results){
 if(!t.file)continue
 if(param('only')&&!new RegExp(param('only')).test(t.id))continue
 const site=t.render?.profile??''
 list.push('<figure><img src="'+t.file+'"><figcaption>'+t.id+' '+site+' '+(t.render?.lod??'')+'</figcaption></figure>')
}
if(opt('proof')){
 list.length=0
 const evidence=await read(label+'/证据核对.json'),frames=new Map(evidence.frames.map(t=>[t.id,t]))
 for(const row of evidence.buildings){
  const r=row.frameIds.map(k=>frames.get(k)).find(t=>/[.](png|jpg|webp)$/i.test(t.proof))
  if(!r||param('only')&&!new RegExp(param('only')).test(row.buildingId))continue
  list.push('<figure><img src="../../../'+r.proof+'"><figcaption>'+row.buildingId+' '+r.time+'</figcaption></figure>')
 }
}
const n=Number(param('rows')||3),m=Number(param('cols')||3)
for(let i=0;i<list.length;i+=n*m){
 const url=new URL(f+Math.floor(i/(n*m))+'.html',dir)
 const html='<!doctype html><meta charset="utf-8"><style>*{box-sizing:border-box;margin:0;background:#122024;color:#eee}body{display:grid;grid-template-columns:repeat('+m+',1fr);gap:3px}figure{min-width:0;overflow:hidden}img{width:100%;height:'+Math.floor(940/n)+'px;object-fit:contain;display:block}figcaption{font:14px system-ui;white-space:nowrap;text-align:center;height:22px}</style>'+list.slice(i,i+n*m).join('')
 await writeFile(url,html)
 await p.goto(url.href);await p.evaluate(()=>Promise.all([...document.images].map(im=>im.decode())))
 await p.screenshot({path:fileURLToPath(new URL(f+Math.floor(i/(n*m))+'.jpg',dir)),quality:89,fullPage:true})
}
await b.close()
