import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {home,dir,digest,file,read,param} from './浏览器.mjs'
const prior=await read('首测/故障复现.json')
const sha=await digest(file)
if(prior.sha===sha)throw Error('旧包不进入验收')
const groups=[
 ['原点导航','复核入口','双向渡运','水路边界','逐处落地','地标楼前'],
 ['全城连通','原点导航 --supp','百镇对账','楼前实走','逐街通行','联络段','接缝复测','分层物理','坡道交叉','镇街实机'],
 ['百镇导航','百镇导航 --extra','百镇导航 --review','百镇导航 --poi','百镇导航 --buildings','百镇导航 --linked']
]
await mkdir(dir,{recursive:true})
const folder=fileURLToPath(home)
async function runGroup(items,index){
 const entries=[]
 async function log(){await writeFile(new URL('任务'+index+'.json',dir),JSON.stringify({sha,entries}))}
 for(const item of items){
   if(await digest(file)!==sha)throw Error('中途换包')
   const [task,...params]=item.split(' ')
   const record={item,start:new Date()}
   entries.push(record);await log()
   const job=spawn(process.execPath,[task+'.mjs',...params],{cwd:folder,windowsHide:true})
   let result=''
   for(const stream of [job.stdout,job.stderr]){
    stream.setEncoding('utf8');stream.on('data',t=>result+=t)
   }
   record.exit=await new Promise(r=>job.on('close',r))
   record.end=new Date();record.output=result.slice(-1200)
   console.log(index,item,record.exit,record.exit?record.output:'')
   if(record.exit)process.exitCode=1
   await log()
 }
}
const group=param('group')
if(group===undefined)await Promise.all(groups.map(runGroup))
else await runGroup(groups[Number(group)],Number(group))
