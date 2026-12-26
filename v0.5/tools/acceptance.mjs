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
run('Verify three-stage town and building data',process.execPath,['tools/check-towns.mjs'])
run('Check the original targets, layered routes and ferry data',process.execPath,['tools/check-transport.mjs'])
run('Check ferry motion at multiple frame rates',process.execPath,['tests/integration/ferry-motion.mjs'])
run('Check footage sources, parameter methods and proof indexes',npm,['run','check:footage'])
run('Audit actual footage coverage separately',process.execPath,['tools/check-coverage.mjs'])
if(built){
 run('Open offline HTML with networking disabled',process.execPath,['tools/check-offline.mjs'])
 run('Offline town map, street cards and landings',process.execPath,['tests/integration/towns.mjs','--offline'])
 run('Offline public footage references and parameter cards',process.execPath,['tests/integration/footage.mjs','--offline','--render'])
 run('Offline desktop labels and dock bearings',process.execPath,['tests/integration/landing-labels.mjs','--offline'])
 run('Offline crossings, ferry controls and walking continuation',process.execPath,['tests/integration/ferry.mjs','--offline'])
 run('Desktop browser regression and smoke tests',process.execPath,['tools/test.mjs'])
}else console.error('Offline and browser checks skipped because the current build failed.')

console.log('\n=== Acceptance summary ===')
for(const row of results)console.log(`${row.passed?'PASS':'FAIL'} · ${row.label}`)
if(results.every(row=>row.passed))console.log('PASS v0.5 full acceptance suite')
else{
 console.error('NOT PASSED · Review the footage coverage report for remaining evidence gaps. Technical and browser results are reported separately above.')
 process.exitCode=1
}
