import {spawnSync} from 'node:child_process'
import {writeFile,readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {trialDir,trialGame,releaseTrial,fixTrial} from '../../tools/footage-candidate.mjs'
const sha=async()=>createHash('sha256').update(await readFile(trialGame)).digest('hex')
const sourceHash=await sha()
const report={candidate:true,scope:'desktop',mobile:'not-run',sha:sourceHash,started:new Date().toISOString(),checks:[]}
const cases=[
 ['offline','tools/check-offline.mjs'],
 ['footage','tests/integration/footage.mjs','--offline',...(releaseTrial?['--render']:[])],
 ['web','tools/test.mjs'],
 ...(fixTrial?[['temple','tests/integration/footage-temple.mjs']]:[]),
 ['towns','tests/integration/towns.mjs','--offline'],
 ['labels','tests/integration/landing-labels.mjs','--offline'],
 ['ferry','tests/integration/ferry.mjs','--offline'],
 ['world','tools/check-completeness.mjs'],
 ['townData','tools/check-towns.mjs'],
 ...(releaseTrial?[['transport','tools/check-transport.mjs']]:[]),
 ['motion','tests/integration/ferry-motion.mjs'],
 ['coverage','tools/check-coverage.mjs']
]
if(fixTrial){
 const reuse=['towns','labels','ferry','world','townData','motion']
 report.reusedFrom='822088fc'
 report.notRepeated=reuse
 for(const id of reuse)cases.splice(cases.findIndex(c=>c[0]===id),1)
 cases.push(['supplement','tests/footage/16/supplement-test.mjs'])
}
if(releaseTrial){
 // Keep cold-start runs together, after the functional regression and the
 // parallel geometry/export audits have had time to exit.
 const last=new Set(['offline','web'])
 cases.sort(([a],[b])=>Number(last.has(a))-Number(last.has(b)))
}
const only=process.argv.slice(2).filter(x=>x!=='--candidate')
for(const id of only)if(!cases.some(([name])=>name===id))throw Error('Unknown test '+id)
const name=trialDir+'/'+(only.length?'retry-'+only.join('-'):'trial')+'.json'
for(const [id,file,...args] of cases){
 if(only.length&&!only.includes(id))continue
 if(await sha()!==sourceHash)throw Error('Candidate bytes changed during review')
 const start=Date.now()
 const task=spawnSync(process.execPath,[file,...args,'--candidate'],{encoding:'utf8',maxBuffer:10000000})
 await writeFile(trialDir+'/'+(only.length?'retry-':'')+id+'.log',task.stdout+'\n'+task.stderr)
 const row={id,started:new Date(start).toISOString(),elapsedMs:Date.now()-start,passed:task.status===0,exitCode:task.status}
 report.checks.push(row)
 await writeFile(name,JSON.stringify(report,null,2))
 console.log(row)
}
report.finished=new Date().toISOString()
report.technicalPassed=report.checks.filter(t=>t.id!=='coverage').every(t=>t.passed)
report.coveragePassed=report.checks.find(t=>t.id==='coverage')?.passed
await writeFile(name,JSON.stringify(report,null,2))
if(!report.technicalPassed||report.coveragePassed===false)process.exitCode=1
