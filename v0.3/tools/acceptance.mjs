import {spawnSync} from 'node:child_process'

const windows=process.platform==='win32'
function run(label,command,args){
 console.log(`\n=== ${label} ===`)
 const result=spawnSync(command,args,{stdio:'inherit',shell:windows,env:process.env})
 if(result.error)throw result.error
 if(result.status!==0)throw new Error(`${label} failed with exit code ${result.status}`)
}
const npm=windows?'npm.cmd':'npm'
run('Build web and offline entry',npm,['run','build'])
run('Validate full town and base coverage',process.execPath,['tools/check-completeness.mjs'])
run('Open offline HTML with networking disabled',process.execPath,['tools/check-offline.mjs'])
run('Browser regression and responsive smoke tests',process.execPath,['tools/test.mjs'])
console.log('\nPASS v0.3 acceptance suite')
