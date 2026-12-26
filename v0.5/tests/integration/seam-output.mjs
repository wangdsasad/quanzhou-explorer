// Run the independent seam audit unchanged, keeping the parent QA directory
// read-only. Only route its generated CSV and JSON to this group's directory.
import {registerHooks} from 'node:module'
import assert from 'node:assert/strict'
const shared=new URL('../../验收/浏览器.mjs',import.meta.url)
const destination=new URL('./',import.meta.url)
registerHooks({load(url,context,next){
 const result=next(url,context)
 if(url!==shared.href)return result
 const source=Buffer.from(result.source).toString('utf8'),target="dir=new URL(label+'/',home)"
 assert.ok(source.includes(target),'independent audit output declaration changed')
 return {...result,source:source.replace(target,'dir=new URL('+JSON.stringify(destination.href)+')')}
}})
