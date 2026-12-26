import {spawnSync} from 'node:child_process'

const windows=process.platform==='win32'
const npm=windows?'npm.cmd':'npm'
const results=[]
function run(label,command,args){
 console.log(`\n=== ${label} ===`)
 const result=spawnSync(command,args,{stdio:'inherit',shell:windows,env:process.env})
 const passed=!result.error&&result.status===0
 if(result.error)console.error(result.error)
 results.push({label,passed,exitCode:result.status??1})
 return passed
}

const built=run('Build web and offline entry',npm,['run','build'])
run('Validate technical world and evidence-link structure',process.execPath,['tools/check-completeness.mjs'])
run('Audit actual footage coverage separately',process.execPath,['tools/check-coverage.mjs'])
if(built){
 run('Open offline HTML with networking disabled',process.execPath,['tools/check-offline.mjs'])
 run('Browser regression and responsive smoke tests',process.execPath,['tools/test.mjs'])
}else console.error('Offline and browser checks skipped because the current build failed.')

console.log('\n=== Acceptance summary ===')
for(const row of results)console.log(`${row.passed?'PASS':'FAIL'} · ${row.label}`)
if(results.every(row=>row.passed))console.log('PASS v0.4 full acceptance suite')
else{
 console.error('NOT PASSED · Review the footage coverage report for remaining evidence gaps. Technical and browser results are reported separately above.')
 process.exitCode=1
}
