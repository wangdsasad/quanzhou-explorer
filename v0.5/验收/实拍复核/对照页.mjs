import {read,save,home,dir,label,opt,param} from './浏览器.mjs'
import {readFile,writeFile} from 'node:fs/promises'
const e=await read(label+'/证据核对.json'),f=await read(label+'/'+(param('source')||'看立面')+'明细.json'),m=await read(label+'/覆盖核算.json')
const before=await read('首测/'+(param('control')||'近景飞检')+'明细.json')
const after=opt('dev')?f:await read(label+'/近景飞检明细.json')
const rows=[],problems=[],map=new Map((await read('首测/三地街段.json')).map(t=>[t.id,t]))
const names={floors:'楼层',bays:'首层开间',windowColumns:'窗列',panes:'竖向分格',windowRows:'横向分格',windowCenters:'窗心位置',bayWidths:'开间相对宽度',windowWidthRatio:'窗宽比',windowHeightRatio:'窗高比',groundRatio:'首层高度占比',wall:'墙面',trim:'饰边',glass:'玻璃',roof:'屋面',doorColor:'门色',material:'材质',ground:'首层',eave:'檐口',roofType:'屋顶形式'}
const terms={ground:'首层',flat:'平顶',pitched:'坡顶',minnan:'闽南式',band:'水平檐带',projecting:'外挑檐',parapet:'女儿墙',metal:'金属',wall:'实墙',shop:'商铺',brick:'砖',stone:'石材',tile:'瓦或贴砖',glass:'玻璃',paint:'涂料',arcade:'骑楼',wood:'木材',plaster:'抹灰',concrete:'混凝土',shutter:'卷帘',door:'单门',columns:'柱列',arc:'弧形',none:'无'}
for(const r of f){
 const x=e.buildings.find(t=>t.buildingId===r.id),pre=before.find(t=>t.id===r.id),post=after.find(t=>t.id===r.id)
 if(!x||!pre||!post||!r.file||!r.view||!post.file||!pre.file){problems.push(r.id+' 缺图');continue}
 const delta=Math.max(...post.pos?.map((v,i)=>Math.abs(pre.pos[i]-v))??[0])
 if(delta>.02||JSON.stringify(post.view)!==JSON.stringify(pre.view)||JSON.stringify(r.view)!==JSON.stringify(post.view))problems.push(r.id+' 机位变化')
 const frames=x.frameIds.map(k=>e.frames.find(t=>t.id===k))
 const fields=Object.entries(x.params).map(([k,t])=>[names[k]||k,terms[t.value]||String(t.value),t.method==='visible'?'可见':t.method==='scaled'?'有比例尺':'图像估算',t.note,t.frameIds.map(i=>frames.find(t=>t.id===i)?.time).join('、'),!!r.render?.applied?.includes(k)])
 rows.push({id:r.id,name:r.name,town:r.town,district:r.district,kind:r.scope,old:'../首测/'+pre.file,now:post.file,button:r.file,note:x.note,anchors:x.anchors,
 street:r.street,road:map.get(x.streetId)?.name,area:x.region,scope:x.span,fields,cam:r.view.at.map(n=>n.toFixed(1)),checks:r.issues,
 frames:frames.map(t=>({title:t.video.title,url:t.video.url,time:t.time,platform:t.video.platform,date:t.video.date,note:t.note}))})
}
rows.sort((a,b)=>{const rank=k=>['jn-r2-building-osm-way-1217925592-p01-jn','front:S02','old:0','q5-i-13b1b31ef62d5122','fz-r2-b-63f06c04c6d820f4'].indexOf(k.id);return (rank(a)<0?100:rank(a))-(rank(b)<0?100:rank(b))})
const json=JSON.stringify({rows,stats:m.totals,videos:e.metrics.videos}).replaceAll('<','\\u003c')
if(!opt('dev')&&rows.length!==e.buildings.length)problems.push('缺少记录')
await save('对照页校验',{rows:rows.length,problems})
const template=await readFile(new URL('对照模板.html',home),'utf8')
await writeFile(new URL('立面实机对照.html',dir),template.replace('/*DATA*/',()=>json))
console.log(rows.length,problems.slice(0,5))
if(problems.length&&!opt('dev'))process.exitCode=1
