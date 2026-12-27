// From v0.5 run npm run bus:guide after changing the docs or network.
// The route tables are generated from game data. Keep editorial text outside
// the routes:begin / routes:end comments in the player guide.
import {readFileSync, writeFileSync, existsSync} from 'node:fs'
import {lines,lineGroup,routeStops} from '../src/transit/routes.ts'
import {stopNames, linesAt,trips} from '../src/transit/planner.ts'
import {nearby} from '../src/transit/stationInfo.ts'
import {stationSites} from '../src/transit/stationSites.ts'

const root=new URL('../',import.meta.url)
const read=file=>readFileSync(new URL(file,root),'utf8').replaceAll('\r','')
const guide=read('公交扩图手册.md')
const task=read('公交扩图任务单.md')
const itinerary=read('公交线路.md')
const template=read('tools/bus-guide.html')
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const image=file=>'data:image/jpeg;base64,'+readFileSync(new URL(file,root)).toString('base64')
const n2=n=>String(n).padStart(2,'0')

const groups=Object.entries(Object.groupBy(lines,lineGroup))
const tables=groups.map(([kind,rows])=>{
 const title=kind==='接驳'?'游戏接驳':kind+'线路'
 const entries=rows.map(line=>{
  const note=line.loop?' · 单向':line.retro?' · 铛铛车':line.service==='城乡客运'?' · 城乡客运':''
  return '| **'+line.id+'**'+note+' | '+routeStops(line).join(line.loop?' → ':' — ')+' |'
 })
 return ['### '+title+' · '+rows.length+' 条','','| 线路 | 游戏站序 |','|---|---|',...entries].join('\n')
})
const markers=/<!-- routes:begin -->[\s\S]*?<!-- routes:end -->/
if(!markers.test(itinerary))throw Error('公交线路.md 缺少站序生成标记')
const next=itinerary.replace(markers,()=>['<!-- routes:begin -->',...tables,'<!-- routes:end -->'].join('\n\n'))
for(const match of next.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)){
 const url=match[1]
 if(url.split('#')[0]==='公交扩图手册.html')continue
 if(!url.startsWith('https://')&&!existsSync(new URL(url,root)))throw Error('Missing reference '+url)
}

// Only the headings, paragraphs, lists, tables and images in this handbook.
function inline(text){
 return escape(text).replace(/\x60([^\x60]+)\x60/g,'<code>$1</code>').replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>')
  .replace(/\[([^\]]+)\]\(([^)]+)\)/g,(_,name,path)=>{
   if(!path.startsWith('https://')&&!existsSync(new URL(path,root)))throw Error('Missing reference '+path)
   return '<a href="'+path+'">'+name+'</a>'
  })
}
function table(rows){
 const cells=row=>row.slice(1,-1).split('|').map(s=>inline(s.trim()))
 const head=cells(rows[0])
 const body=rows.slice(2).map(row=>{
  const cols=cells(row)
  if(cols.length!==head.length)throw Error('Column count mismatch '+row)
  return '<tr>'+cols.map((s,i)=>'<td data-label="'+escape(head[i])+'">'+s+'</td>').join('')+'</tr>'
 })
 return '<table><thead><tr><th>'+head.join('</th><th>')+'</th></tr></thead><tbody>'+body.join('')+'</tbody></table>'
}
function block(s){
 if(s.startsWith('### '))return '<h3>'+inline(s.slice(4))+'</h3>'
 const photo=s.match(/^!\[(.*?)\]\((.*?)\)$/)
 if(photo)return '<figure><button class="zoom" aria-label="放大'+escape(photo[1])+'"><img loading="lazy" src="'+image(photo[2])+'" alt="'+escape(photo[1])+'"></button><figcaption>'+escape(photo[1])+'</figcaption></figure>'
 const rows=s.split('\n')
 if(s.startsWith('|'))return table(rows)
 if(/^(?:- |1\. )/.test(s)){
  const tag=s.startsWith('-')?'ul':'ol'
  return '<'+tag+'>'+rows.map(r=>'<li>'+inline(r.replace(/^(?:- |\d+\. )/,''))+'</li>').join('')+'</'+tag+'>'
 }
 return '<p>'+inline(s)+'</p>'
}
const [intro,...sections]=guide.trim().split('\n## ')
const nav=[]
const html=sections.map((s,i)=>{
 const [title,...chunks]=s.trim().split(/\n\n+/)
 const id='chapter'+(i+1)
 nav.push('<a href="#'+id+'"><span>'+n2(i+1)+'</span>'+escape(title)+'</a>')
 return '<section id="'+id+'"><h2><span>'+n2(i+1)+'</span>'+escape(title)+'</h2>'+chunks.map(block).join('\n')+'</section>'
}).join('\n')

function journey(from,to){
 if(from===to)return '本站即钟楼，无需乘车'
 const plan=trips(from,to)[0]
 if(!plan)throw Error('未连通 '+from+' → '+to)
 return plan.map(leg=>leg.line.id+' 到'+leg.to).join(' → ')
}
// 同一站可能服务多个村口。直接使用离线游戏步行测试导出的数据。
const walks=new Map()
for(const row of read('tests/bus/南安村落步行复核.csv').trim().split('\n').slice(1)){
 const [town,village,,,name,,first,other,scope]=row.slice(1,-1).split('","')
 if(!stopNames.includes(name)||!first)throw Error('请先刷新村落步行记录 '+town+village)
 if(!walks.has(name))walks.set(name,[])
 walks.get(name).push({town,village,first,other,scope})
}
const stops=stopNames.map(name=>({name,walks:walks.get(name)??[],hint:nearby[name]??'',sites:stationSites[name].length,
 out:journey('钟楼',name),back:journey(name,'钟楼'),
 services:linesAt(name).map(({id,stops,loop,color})=>{
  const i=stops.indexOf(name)
  return {id,color,loop,before:stops[i-1]??(loop?stops.at(-1):''),after:stops[i+1]??(loop?stops[0]:'')}
 })}))
const parts={
 cover:image('tests/bus/钟楼站.jpg'),
 lead:escape(intro.split('\n\n')[1]),
 nav:nav.join('\n'),html,
 counts:[['线路',lines.length],['站名',stops.length],['可换线站',stops.filter(s=>s.services.length>1).length]]
  .map(([label,value])=>'<div><b>'+value+'</b>'+label+'</div>').join(''),
 data:JSON.stringify({stops,task,lines:lines.map(({id,stops})=>({id,stops}))}).replaceAll('<','\\u003c')
}
const result=template.replace(/<!--([a-z]+)-->/g,(_,key)=>{
 if(!(key in parts))throw Error('Unknown section '+key)
 return parts[key]
})
if(next!==itinerary)writeFileSync(new URL('公交线路.md',root),next)
writeFileSync(new URL('公交扩图手册.html',root),result)
console.log('公交扩图手册已更新',sections.length,'章',lines.length,'线',stops.length,'站')
