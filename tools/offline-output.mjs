import {createHash,randomUUID} from 'node:crypto'
import {readFile,rename,unlink,writeFile} from 'node:fs/promises'

const sha=data=>createHash('sha256').update(data).digest('hex')
async function digest(file){
 try{return sha(await readFile(file))}
 catch(error){if(error.code!=='ENOENT')throw error;return null}
}

// Snapshot the destination before Vite starts. Never truncate a working game
// on an interrupted build or replace a concurrent edit detected at publish.
export async function offlineOutput(file){
 const compare=process.argv.includes('--compare'),check=process.argv.includes('--check')
 const before=check||compare?null:await digest(file)
 return async(html,validate=async()=>{})=>{
  const hash=sha(html)
  if(compare){
   const current=await digest(file)
   if(current!==hash)throw Error(`Offline release mismatch: ${file}\nexpected ${hash}\nfound ${current??'no file'}`)
  }else if(!check){
   const temp=file+'.'+randomUUID()+'.tmp'
   try{
    await writeFile(temp,html,{flag:'wx'})
    if(await digest(temp)!==hash)throw Error('Staged offline bytes changed: '+file)
    await validate()
    if(await digest(file)!==before)throw Error('Destination changed during build: '+file)
    await rename(temp,file)
   }finally{await unlink(temp).catch(error=>{if(error.code!=='ENOENT')throw error})}
  }
  console.log(`${compare?'Matched':check?'Verified in memory':'Offline HTML'}: ${file} (${Buffer.byteLength(html)} bytes) SHA-256 ${hash}`)
 }
}
