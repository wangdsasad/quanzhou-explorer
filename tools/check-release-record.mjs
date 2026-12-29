// A quick check of the documented bytes and real receipts, independent of Vite.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {access,readFile} from 'node:fs/promises'
import {basename} from 'node:path'
import {main,west,shortcuts} from './release-shortcuts.mjs'

const read=file=>readFile(new URL('../'+file,import.meta.url))
const progress=(await read('开发进度.md')).toString().replaceAll('\r\n','\n')
const table=progress.split('<!-- offline:files -->')[1]?.split('\n\n')[0]
assert.ok(table,'Missing release table in 开发进度.md')
const pages=new Map()
for(const line of table.split('\n')){
 const fields=line.split('|').map(s=>s.trim())
 const file=fields[1]?.match(/\]\(([^)]+\.html)\)/)?.[1]
 if(!file)continue
 assert.ok(!pages.has(file),'Duplicate release row: '+file)
 const bytes=await read(file),sha=createHash('sha256').update(bytes).digest('hex')
 assert.equal(fields[3],bytes.length.toLocaleString('en-US'),file+' bytes')
 assert.equal(fields[4],'`'+sha.slice(0,12)+'`',file+' SHA-256')
 pages.set(file,sha)
}
const towns=[main,west]
assert.deepEqual(new Set(pages.keys()),new Set([...towns,...shortcuts.map(x=>x.file)]))
for(const {file,game,hash,html} of shortcuts){
 const text=(await read(file)).toString()
 if(html)assert.equal(text,html,file)
 const url=new URL('../'+file,import.meta.url),href=text.match(/<a\b[^>]*\bhref="([^"]+)"/i)?.[1]
 assert.equal(new URL(href,url).href,new URL('../'+game+'#'+hash,import.meta.url).href)
}
// The published catalog and guides live one level below the standalone files.
// The v0.4 guide routes through its shortcut, v0.5 passes the hash directly.
for(const [file,link] of [
 ['v0.4/街景设计清单.html','../网上泉州·逐街漫游.html'],
 ['v0.4/公交扩图手册.html','../网上泉州·公交试玩.html'],
 ['v0.5/公交扩图手册.html','../'+towns[0]+'#bus']
]){
 const guide=(await read(file)).toString()
 const hrefs=Array.from(guide.matchAll(/<a\b[^>]*\bhref="([^"]+)"/gi),m=>m[1])
 assert.ok(hrefs.includes(link),file+' is missing '+link)
 await access(new URL(link,new URL('../'+file,import.meta.url)))
}
const {results,errors}=JSON.parse(await read('v0.5/tests/dessert/百镇整合实收.json'))
assert.deepEqual(errors,[])
assert.deepEqual([results.orders,results.heatSettings,results.savedWallet,results.payments.length],[500,3,140,2])
assert.deepEqual([results.dragAndReturn,results.noTimeLimit,results.ridePreserved],[true,true,true])
for(const file of towns){
 const row=results.payments.find(record=>record.file===basename(file))
 assert.equal(row?.sha256,pages.get(file),file+' dessert test is stale')
 assert.deepEqual([row.score,row.receipt,row.dailySales,row.wallet,row.savedWallet],[100,140,140,140,140])
 assert.deepEqual(row.records,[{label:'天后路四果汤',amount:140}])
}
console.log('Two games, '+shortcuts.length+' shortcuts, sizes, SHA-256 prefixes, guides and both 140-coin receipt records match')
