import {readLocal,saveLocal,type Avatar} from '../avatar'
import {decodeModel,localModel} from './asset'

type RecordFile={id:string,name:string,data:ArrayBuffer}
const store='models'
function storedID(){
 const a=readLocal('avatar.v1') as Partial<Avatar>|null
 return typeof a?.model==='string'?a.model:undefined
}
async function access(id:string,action:'read'|'write'|'delete',record?:RecordFile){
 const db=await new Promise<IDBDatabase>((resolve,reject)=>{
  const req=indexedDB.open('quanzhou.wardrobe',1)
  req.onupgradeneeded=()=>req.result.createObjectStore(store)
  req.onsuccess=()=>resolve(req.result)
  req.onerror=req.onblocked=()=>reject(Error('本地模型库不可用'))
 })
 try{
  return await new Promise<RecordFile|undefined>((resolve,reject)=>{
   const tx=db.transaction(store,action==='read'?'readonly':'readwrite')
   const table=tx.objectStore(store)
   const req=action==='read'?table.get(id):action==='write'?table.put(record,id):table.delete(id)
   tx.oncomplete=()=>resolve(action==='read'?req.result:undefined)
   tx.onabort=tx.onerror=()=>reject(tx.error)
  })
 }finally{db.close()}
}
// The avatar JSON is also used by nearby players. Only this local load path
// may turn an ID into a Model. Never load a peer-supplied ID or file path.
export async function restoreModel(a:Avatar){
 const id=storedID()
 if(!id)return true
 try{
  const record=await access(id,'read')
  if(!record||record.id!==id)return false
  await decodeModel(record.name,record.data,id)
  a.model=id
  return true
 }catch{return false}
}
export async function saveOutfit(avatar:Avatar){
 const old=storedID(),model=localModel(avatar.model)
 if(avatar.model&&!model)return false
 if(model&&old!==model.id){
  const {id,name,data}=model
  try{await access(id,'write',{id,name,data})}catch{return false}
 }
 const saved=saveLocal('avatar.v1',avatar)
 // Commit the pointer only after the binary is durable. A quota failure
 // must not destroy the last usable outfit.
 const unused=saved?old:model?.id
 if(unused&&old!==model?.id)void access(unused,'delete').catch(()=>{})
 return saved
}
