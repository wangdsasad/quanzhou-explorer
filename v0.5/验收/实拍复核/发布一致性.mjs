import {read,file,home,root,digest,save} from './浏览器.mjs'
import {readFile,stat,readdir} from 'node:fs/promises'
const published=new URL('dist/',root),approved=new URL('tests/integration/footage-fix/web/',root)
async function index(dir){
 const list=[]
 for(const f of (await readdir(dir,{recursive:true})).sort()){
  const path=new URL(f.replaceAll('\\','/'),dir)
  if((await stat(path)).isFile())list.push([f.replaceAll('\\','/'),await digest(path)])
 }
 return list
}
const mark=await read('离线/桌面验收.json'),sha=await digest(file)
const [web,built]=await Promise.all([index(published),index(approved)])
const issues=[...mark.problems]
if(!web.length||JSON.stringify(web)!==JSON.stringify(built))issues.push('网页目录哈希不符')
if(sha!==mark.sha||sha!==await digest(new URL('tests/integration/footage-fix/网上泉州·百镇漫游.html',root)))issues.push('离线发布与实机核对包不同')
let links=0
for(const loc of ['实机验收.md','../实机验收.md']){
 const ref=new URL(loc,home),body=await readFile(ref,'utf8')
 for(const m of body.matchAll(/\]\(([^)]+)\)/g)){
  if(/^https?:\/\//.test(m[1])) continue
  const target=new URL(m[1],ref)
  try{const t=await stat(target);if(!t.size)issues.push(m[1]+' 为空');links++}catch{issues.push('断链 '+m[1])}
 }
}
await save('发布一致性',{sha,web,links,issues,passed:!issues.length})
console.log('离线',sha,'电脑网页文件',web.length,'报告链接',links,issues)
if(issues.length)process.exitCode=1
