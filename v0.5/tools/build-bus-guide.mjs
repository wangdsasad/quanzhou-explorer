// From v0.5 run npm run bus:guide after changing the docs or network.
// The route tables are generated from game data. Keep editorial text outside
// the routes:begin / routes:end comments in the player guide.
import {readFileSync, writeFileSync, existsSync} from 'node:fs'
import {batch11Lines} from '../src/transit/batch11.ts'
import {batch10Lines} from '../src/transit/batch10.ts'
import {lines,lineGroup,routeStops} from '../src/transit/routes.ts'
import {stopNames, linesAt,trips} from '../src/transit/planner.ts'
import {nearby} from '../src/transit/stationInfo.ts'
import {stationSites} from '../src/transit/stationSites.ts'
import {villageAccess} from '../src/transit/villageAccess.ts'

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
 const title=kind==='接驳'?'游戏接驳':kind==='快线'?'游戏快线':kind==='客运'?'跨区客运选段':kind+'线路'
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
// 目录里同一镇街的同一村居可能有多篇公开记录。跨镇同名村分别保留。
function csv(file){
 return read('tests/bus/'+file+'.csv').trim().split('\n').slice(1).map(row=>
  row.slice(1,-1).split('","').map(cell=>cell.replaceAll('""','"')))
}
const villageKey=(town,village)=>town+'|'+village
const directory=new Map()
for(const [town,rows] of Object.entries(JSON.parse(read('expansion/region5/villageDirectory.json')))){
 for(const {name:village,source} of rows){
  const key=villageKey(town,village)
  if(!directory.has(key))directory.set(key,{town,village,sources:[]})
  if(source.startsWith('https://'))directory.get(key).sources.push(source)
 }
}
const positions=new Map()
for(const batch of ['第八批','第九批'])for(const [town,village,stop,basis] of csv(batch+'村居接入')){
 const key=villageKey(town,village)
 if(positions.has(key))throw Error('村居接入重复 '+town+village)
 positions.set(key,{town,stop,basis,batch})
}
// 旧表保持历史记录。入口编号既可能是街段，也可能是村道路段。
const walks=new Map(),checked=new Set()
for(const [file,recent] of [['南安村落步行复核',false],['第八批村居步行复核',true],['第九批村居步行复核',true]]){
 for(const [town,village,,,name,,first,other,scope,entry,second,back,otherBack] of csv(file)){
  const key=villageKey(town,village),record=directory.get(key),position=positions.get(key)
  if(!record||checked.has(key)||recent!==!!position||recent&&position.stop!==name||
    !stopNames.includes(name)||!villageAccess.get(name)?.some(w=>w.town===town&&w.village===village)||
    !entry||!first||!back||!!other!==!!otherBack||!!other!==!!second)
   throw Error('请复核村居、下车站和往返步行记录 '+town+village+' '+name)
  checked.add(key)
  if(!walks.has(name))walks.set(name,[])
  walks.get(name).push({...record,first,other,scope,entry,second,back,otherBack,basis:position?.basis,batch:position?.batch})
 }
}
const pending=[...directory].filter(([key])=>!checked.has(key)).map(([,record])=>record)
for(const [key] of positions)if(!checked.has(key))throw Error('缺少步行复核 '+key)
const recent=[...positions.values()].filter(p=>p.batch==='第九批')
const towns=Object.entries(Object.groupBy(recent,p=>p.town))
 .map(([town,rows])=>town+' '+rows.length+' 个').join('、')
const locations=Object.entries(Object.groupBy(recent,p=>p.basis.startsWith('OSM')?'OSM 参考点':p.basis.startsWith('资料')?'资料估位':'游戏选址'))
 .map(([type,rows])=>type+' '+rows.length+' 个').join('、')
const stops=stopNames.map(name=>({name,walks:walks.get(name)??[],hint:nearby[name]??'',sites:stationSites[name].length,
 out:journey('钟楼',name),back:journey(name,'钟楼'),
 services:linesAt(name).map(({id,stops,loop,color})=>{
  const i=stops.indexOf(name)
  return {id,color,loop,before:stops[i-1]??(loop?stops.at(-1):''),after:stops[i+1]??(loop?stops[0]:'')}
 })}))
function routeGroup(line){
 if(batch11Lines.includes(line))return '第十一批 · '+line.service
 if(line.id==='南安13路')return '第十一批 · 增停线路'
 if(batch10Lines.includes(line))return '第十批 · '+(line.service??'公交选段')
}
const parts={
 cover:image('tests/bus/钟楼站.jpg'),
 lead:escape(intro.split('\n\n')[1]),
 nav:nav.join('\n'),html,
 counts:[['线路',lines.length],['站名',stops.length],['可换线站',stops.filter(s=>s.services.length>1).length]]
  .map(([label,value])=>'<div><b>'+value+'</b>'+label+'</div>').join(''),
 villages:directory.size,checked:checked.size,unverified:pending.length,added:recent.length,
 towns:escape(towns),locations:escape(locations),
 data:JSON.stringify({stops,task,pending,lines:lines.map(line=>({id:line.id,stops:line.stops,group:routeGroup(line)}))}).replaceAll('<','\\u003c')
}
const result=template.replace(/<!--([a-z]+)-->/g,(_,key)=>{
 if(!(key in parts))throw Error('Unknown section '+key)
 return parts[key]
})
if(next!==itinerary)writeFileSync(new URL('公交线路.md',root),next)
writeFileSync(new URL('公交扩图手册.html',root),result)
console.log('公交扩图手册已更新',sections.length,'章',lines.length,'线',stops.length,'站',checked.size,'村居已接入',pending.length,'未接入')
