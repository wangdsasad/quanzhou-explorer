import {readFile,writeFile,stat} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const root=process.env.QZ_TRIAL_STAGE==='fix'?'tests/integration/footage-fix/':'tests/integration/footage-release/',read=async file=>JSON.parse(await readFile(file,'utf8'))
const qa=await read(root+'views.json'),snapshot=await read(root+'release.json')
const rows=await read('tests/footage/16/bindings.json'),status=await read('tests/footage/16/status.json')
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
assert.equal(snapshot.inputs.footage,status.fingerprint)
assert.equal(createHash('sha256').update(await readFile(root+'网上泉州·百镇漫游.html')).digest('hex'),snapshot.sha)
assert.ok(qa.render&&qa.offline&&qa.passed&&qa.views.length===rows.length)
const entries=[]
for(const b of rows){
 const view=qa.views.find(v=>v.id===b.id)
 assert.deepEqual(view.applied.slice().sort(),Object.keys(b.params).sort())
 const file='views-facades/'+b.id.replaceAll(':','_')+'.jpg'
 assert.ok((await stat(root+file)).size>8000)
 const keys=Object.entries(b.params).map(([k,p])=>'<tr><th>'+esc(k)+'</th><td>'+esc(p.value)+'</td><td>'+({estimate:'图像估计',visible:'可见',scaled:'量取'})[p.method]+'</td></tr>').join('')
 entries.push('<article id="'+esc(b.id)+'"><a href="'+file+'"><img loading="lazy" width="1360" height="765" src="'+file+'" alt="'+esc(b.name)+'"></a><section><h2>'+esc(b.name)+'</h2><p>'+esc(b.kind)+' · 已绘制 '+view.applied.length+' 项</p><p>'+esc(b.note)+'</p><p>'+esc(b.warning)+'</p><details><summary>实机字段 · '+esc(b.id)+'</summary><table>'+keys+'</table></details><a href="网上泉州·百镇漫游.html#footage='+encodeURIComponent(b.id)+'">进入游戏看立面</a></section></article>')
}
const html='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>百镇漫游 · 立面实机检查</title><style>body{background:#f4f1eb;color:#173b36;font:16px/1.6 system-ui;margin:4vw}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(400px,100%),1fr));gap:22px}article{background:#fff;border-radius:14px;overflow:hidden}section{padding:16px 22px}img{width:100%;height:auto;display:block}h2{font-size:20px;margin:0}a{color:#026959;font-weight:bold}summary{cursor:pointer}details{margin:12px 0}code,td{overflow-wrap:anywhere}table{width:100%;font-size:14px}th{text-align:left}p{margin:.4em 0}header{margin-bottom:24px}</style><header><h1>立面实机检查</h1><p>断网运行 · '+entries.length+' 个楼体或局部 · '+qa.parameters+' 个已生效字段 · '+qa.corrections.length+' 个底图纠偏对象</p><p>点击画面查看原尺寸游戏截图。来源时码、可核范围和未核部位见游戏内卡片。分面和楼翼单列，不代表独立实楼数量。</p><code>SHA-256 '+snapshot.sha+'</code></header><main>'+entries.join('')+'</main></html>'
await writeFile(root+'review.html',html)
console.log('Reviewed',entries.length,'views',snapshot.sha)
