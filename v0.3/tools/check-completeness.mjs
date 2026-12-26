import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import ts from 'typescript'

const auditSource=await readFile('expansion/world/audit.ts','utf8')
const auditJs=ts.transpile(auditSource,{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext})
const audit=await import(`data:text/javascript;base64,${Buffer.from(auditJs).toString('base64')}`)
const groups={}
const parseProblems=[]
for(const group of Object.keys(audit.requiredTowns)){
 let places,source
 try{places=JSON.parse(await readFile(`expansion/${group}/places.json`,'utf8'))}
 catch(error){parseProblems.push(`expansion/${group}/places.json: ${String(error)}`)}
 try{source=await readFile(`expansion/${group}/models.ts`,'utf8')}
 catch{}
 groups[group]={
  places,
  hasBuild:/export\s+(?:function|const)\s+build\b/.test(source??''),
  hasBlocked:/export\s+(?:function|const)\s+blocked\b/.test(source??''),
  hasSurface:/export\s+(?:function|const)\s+surface\b/.test(source??'')
 }
}
let base,basePresent=true
try{base=JSON.parse(await readFile('expansion/geo/base.json','utf8'))}
catch(error){basePresent=false;parseProblems.push(`expansion/geo/base.json: ${String(error)}`)}
const report=audit.auditWorld({basePresent,base,groups,parseProblems})
console.log(`World completeness · ${report.placeCount} places · ${report.townCount}/${Object.values(audit.requiredTowns).flat().length} towns`)
if(report.placeCount<43){console.error(`- expected at least 43 places including the Xunpu pier update, found ${report.placeCount}`);process.exitCode=1}
for(const [group,stats] of Object.entries(report.groups))console.log(`${group} · ${stats.places} places · ${stats.towns} towns · missing ${stats.missing.length}`)
if(!report.ok){for(const error of report.errors)console.error(`- ${error}`);process.exitCode=1}
else assert.equal(report.townCount,Object.values(audit.requiredTowns).flat().length)
