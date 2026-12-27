// From v0.4, run node tools/build-bus-guide.mjs after editing the two
// Markdown documents or the bus network. No game files are rebuilt here.
import {readFileSync, writeFileSync, existsSync} from 'node:fs'
import {lines} from '../src/transit/routes.ts'
import {stopNames, linesAt} from '../src/transit/planner.ts'
import {nearby} from '../src/transit/stationInfo.ts'
import {stationSites} from '../src/transit/stationSites.ts'

const root=new URL('../',import.meta.url)
const read=file=>readFileSync(new URL(file,root),'utf8').replaceAll('\r','')
const guide=read('公交扩图手册.md')
const task=read('公交扩图任务单.md')
const template=read('tools/bus-guide.html')
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const image=file=>'data:image/jpeg;base64,'+readFileSync(new URL(file,root)).toString('base64')
const n2=n=>String(n).padStart(2,'0')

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

const stops=stopNames.map(name=>({name,hint:nearby[name]??'',sites:stationSites[name].length,
 services:linesAt(name).map(({id,stops,loop,color})=>{
  const i=stops.indexOf(name)
  return {id,color,loop,before:stops[i-1]??(loop?stops.at(-1):''),after:stops[i+1]??(loop?stops[0]:'')}
 })}))
const parts={
 cover:image('tests/bus/关帝庙站.jpg'),
 lead:escape(intro.split('\n\n')[1]),
 nav:nav.join('\n'),html,
 counts:[['线路',lines.length],['站名',stops.length],['可换线站',stops.filter(s=>s.services.length>1).length]]
  .map(([label,value])=>'<div><b>'+value+'</b>'+label+'</div>').join(''),
 data:JSON.stringify({stops,task}).replaceAll('<','\\u003c')
}
const result=template.replace(/<!--([a-z]+)-->/g,(_,key)=>{
 if(!(key in parts))throw Error('Unknown section '+key)
 return parts[key]
})
writeFileSync(new URL('公交扩图手册.html',root),result)
console.log('公交扩图手册已更新',sections.length,'章',lines.length,'线',stops.length,'站')
