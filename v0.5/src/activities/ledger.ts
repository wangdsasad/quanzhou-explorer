import {products,productById} from '../market/catalog.ts'
import {cars,carSpec} from '../market/garage.ts'

export type Entry={name:string,revenue:number,served:number}
type Receipt={label:string,amount:number,time:number}
type Account={
 version:2,wallet:number,name:string,boards:Record<string,Entry[]>,items:Record<string,number>,
 bike:string,skin:string,goal:string,history:Receipt[],claims:string[],milestones:number[],
 shows:Record<string,string>,carBadges:Record<string,number[]>
}
const key='qz-activities-v2',oldKey='qz-activities-v1',historyLimit=50
const valid=(n:unknown):n is number=>Number.isSafeInteger(n)&&Number(n)>=0
const nickname=(v:unknown)=>typeof v==='string'?v.trim().slice(0,12):''
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)
const initial=(id:string)=>id==='bike'||id==='plain'
const empty=():Account=>({
 version:2,wallet:0,name:'',boards:Object.create(null),items:Object.create(null),
 bike:'bike',skin:'plain',goal:'',history:[],claims:[],milestones:[],shows:Object.create(null),carBadges:Object.create(null)
})
export function rank(board:Entry[],entry:Entry){
 if(entry.revenue<=0)return board
 const other=board.find(x=>x.name===entry.name)
 if(other&&other.revenue>=entry.revenue)return board
 return [...board.filter(x=>x.name!==entry.name),entry].sort((a,b)=>b.revenue-a.revenue).slice(0,10)
}

// All activities on this page share the same account, even when storage is blocked.
let account=empty(),local=true,raw:string|undefined
const listeners=new Set<()=>void>()
const notify=()=>listeners.forEach(fn=>queueMicrotask(fn))
const count=(id:string)=>initial(id)?1:account.items[id]??0
const reserved=(id:string)=>Object.values(account.shows).filter(item=>item===id).length
function updateMilestones(data:Account){
 for(const {id,price} of cars){
  const old=data.carBadges[id]??(id==='s1'?data.milestones:[])
  data.carBadges[id]=[25,50,75].filter(p=>data.items[id]||data.wallet>=price*p/100||old.includes(p))
 }
 // Keep old S1-only readers compatible with existing version 2 saves.
 data.milestones=data.carBadges.s1
}
function decode(text:string,legacy:boolean){
 const saved=JSON.parse(text),data=empty(),unit=legacy?10:1
 if(!record(saved)||(!legacy&&saved.version!==2)||!valid(saved.wallet)||!valid(saved.wallet*unit))
  throw Error('钱包存档无效')
 data.wallet=saved.wallet*unit;data.name=nickname(saved.name)
 if(record(saved.boards))for(const [id,rows] of Object.entries(saved.boards)){
  if(!Array.isArray(rows))continue
  let board:Entry[]=[]
  for(const row of rows){
   const name=nickname(row?.name)
   if(name&&valid(row.revenue)&&valid(row.revenue*unit)&&valid(row.served))
    board=rank(board,{name,revenue:row.revenue*unit,served:row.served})
  }
  data.boards[id]=board
 }
 if(!legacy){
  if(record(saved.items))for(const p of products){
   const qty=saved.items[p.id]
   if(!initial(p.id)&&valid(qty)&&qty>0&&qty<=(p.kind==='show'?99:1))data.items[p.id]=qty
  }
  for(const p of products){
   if(saved.bike===p.id&&data.items[p.id]&&p.kind==='bike')data.bike=p.id
   if(saved.skin===p.id&&data.items[p.id]&&p.kind==='skin')data.skin=p.id
   if(saved.goal===p.id&&p.price>0&&(p.kind==='show'||!data.items[p.id]))data.goal=p.id
  }
  if(Array.isArray(saved.history))data.history=saved.history.filter(r=>
   typeof r?.label==='string'&&Number.isSafeInteger(r.amount)&&valid(r.time)).slice(0,historyLimit)
  if(Array.isArray(saved.claims))data.claims=saved.claims.filter(id=>typeof id==='string')
  if(Array.isArray(saved.milestones))data.milestones=saved.milestones
  if(record(saved.carBadges))for(const {id} of cars){
   if(Array.isArray(saved.carBadges[id]))data.carBadges[id]=saved.carBadges[id]
  }
  if(record(saved.shows))for(const [token,id] of Object.entries(saved.shows)){
   if(token&&typeof id==='string'&&productById(id)?.kind==='show')data.shows[token]=id
  }
 }
 updateMilestones(data)
 return data
}
function save(){
 // A purchase commits its debit, delivery and receipt in the same storage write.
 if(local)try{
  raw=JSON.stringify(account)
  localStorage.setItem(key,raw)
 }catch{local=false}
 notify()
}
function refresh(){
 if(!local)return
 try{
  const text=localStorage.getItem(key)
  if(text===raw)return
  if(text!==null){account=decode(text,false);raw=text;notify();return}
  const legacy=localStorage.getItem(oldKey)
  account=legacy===null?empty():decode(legacy,true)
  save() // Never overwrite the original v1 wallet or multiply a v2 balance again.
 }catch{local=false;notify()}
}
if(typeof window!=='undefined')window.addEventListener('storage',event=>{
 if(event.key===key||event.key===null)refresh()
})

// The browser lock covers the entire read/check/write cycle across tabs.
function locks(){
 try{return globalThis.navigator?.locks}catch{return undefined}
}
async function exclusive<T>(work:()=>T):Promise<T>{
 const manager=local&&locks()
 const run=()=>{refresh();return work()}
 if(!manager)return run()
 let entered=false
 try{return await manager.request(key,()=>{entered=true;return run()})}
 catch(e){if(entered)throw e;return run()}
}

// A live show owns its token even while paused. If the tab crashes, its lock is
// released and a later page can return the unused ticket without a wall timer.
const release=new Map<string,()=>void>()
const showKey=(token:string)=>key+'/show/'+token
function closeShow(token:string,refund:boolean){
 refresh()
 const id=account.shows[token]
 if(id){
  if(refund)account.items[id]=Math.min(99,count(id)+1)
  delete account.shows[token];save()
 }
 release.get(token)?.();release.delete(token)
}
function recoverShows(){
 const manager=locks()
 if(!manager||!local)return
 for(const token of Object.keys(account.shows)){
  void manager.request(showKey(token),{ifAvailable:true},lock=>{
   if(lock)return exclusive(()=>closeShow(token,true))
  }).catch(()=>{}) // Storage permissions may change while the page is open.
 }
}

let initialized=false
export function ledger(game:string){
 let error=''
 const fail=(message:string)=>{error=message;return false}
 const begin=()=>{error='';refresh()}
 const top=()=>(account.boards[game]??[]).map(entry=>({...entry}))
 function post(amount:number,label:string){
  account.wallet+=amount
  account.history.unshift({label,amount,time:Date.now()})
  account.history.length=Math.min(historyLimit,account.history.length)
  updateMilestones(account);save()
 }
 function income(amount:number,label:string,id?:string){
  begin()
  if(!valid(amount)||!valid(account.wallet+amount))return fail('金币金额有误')
  if(typeof label!=='string'||!label.trim())return fail('请填写收入来源')
  if(id!==undefined){
   if(!amount)return fail('奖励有误')
   if(account.claims.includes(id))return fail('已领取过这份奖励')
   account.claims.push(id)
  }
  if(amount)post(amount,label)
  return true
 }
 function take(id:string){
  begin()
  if(productById(id)?.kind!=='show'||!count(id))return fail('背包里没有这张烟花券')
  account.items[id]--
  return true
 }
 refresh()
 if(!initialized){initialized=true;recoverShows()}
 return {
  refresh,exclusive,top,count,
  watch(fn:()=>void){listeners.add(fn);return ()=>{listeners.delete(fn)}},
  get wallet(){return account.wallet},get name(){return account.name},get local(){return local},
  get bike(){return account.bike},get skin(){return account.skin},get goal(){return account.goal},
  get history(){return account.history.map(r=>({...r}))},get error(){return error},
  get milestones(){return [...account.milestones]},
  badges(id:string){return carSpec(id)?[...(account.carBadges[id]??[])]:[]},
  claimed(id:string){return account.claims.includes(id)},
  credit(amount:number,label='活动收入'){if(!income(amount,label))throw Error(error)},
  creditOnce(id:string,amount:number,label:string){
   if(typeof id!=='string'||!id.trim())return fail('缺少奖励标识')
   return income(amount,label,id)
  },
  buy(id:string,qty=1){
   begin()
   const item=productById(id)
   if(!item||initial(id)||!valid(item.price)||!item.price)return fail('商品不可购买')
   if(!valid(qty)||!qty||item.kind!=='show'&&qty!==1)return fail('购买数量有误')
   if(item.kind==='show'){
    if(qty+count(id)+reserved(id)>99)return fail('每种烟花券最多持有 99 张')
   }else if(count(id))return fail('你已经拥有这件商品')
   const total=item.price*qty
   if(!valid(total))return fail('金币金额有误')
   if(total>account.wallet)return fail('还差 '+(total-account.wallet)+' 金币')
   account.items[id]=count(id)+qty
   if(account.goal===id)account.goal=''
   post(-total,item.name+(qty>1?' × '+qty:''))
   return true
  },
  consume(id:string){if(!take(id))return false;save();return true},
  startShow(id:string){
   if(!take(id))return ''
   const token=globalThis.crypto?.randomUUID?.()??Date.now()+'-'+Math.random()
   const manager=local&&locks()
   if(manager){
    const live=new Promise<void>(resolve=>release.set(token,resolve))
    void manager.request(showKey(token),()=>live).catch(()=>{})
   }
   account.shows[token]=id;save()
   return token
  },
  finishShow(token:string){closeShow(token,false)},
  cancelShow(token:string){closeShow(token,true)},
  equip(id:string){
   begin()
   const item=productById(id)
   if(!item||!count(id)||item.kind==='show'||item.kind==='car')return fail('只能装备已拥有的电动车或发射器')
   if(item.kind==='skin')account.skin=id
   else account.bike=id
   save();return true
  },
  setGoal(id:string){
   begin()
   const item=productById(id)
   if(id&&(!item||!item.price||item.kind!=='show'&&count(id))){fail('请选一件可购买的商品');return}
   account.goal=id;save()
  },
  finish(entry:Entry){
   begin()
   if(!valid(entry.revenue)||!valid(entry.served))throw Error('成绩有误')
   account.name=nickname(entry.name)||'无名摊主'
   account.boards[game]=rank(top(),{...entry,name:account.name})
   save()
   return account.boards[game].findIndex(row=>row.name===account.name)+1
  }
 }
}
