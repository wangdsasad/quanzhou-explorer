// One wallet for street activities. Each timed activity owns a separate local board.
export type Entry={name:string,revenue:number,served:number}
const key='qz-activities-v1'
export function rank(board:Entry[],entry:Entry){
 if(entry.revenue<=0)return board
 const other=board.find(x=>x.name===entry.name)
 if(other&&other.revenue>=entry.revenue)return board
 return [...board.filter(x=>x.name!==entry.name),entry].sort((a,b)=>b.revenue-a.revenue).slice(0,10)
}
const valid=(n:unknown):n is number=>Number.isSafeInteger(n)&&Number(n)>=0
const nickname=(v:unknown)=>typeof v==='string'?v.trim().slice(0,12):''
export function ledger(game:string){
 let wallet=0,name='',boards:Record<string,Entry[]>={},local=true
 function refresh(){
  if(!local)return
  try{
   const saved=JSON.parse(localStorage.getItem(key)||'{}')
   if(valid(saved?.wallet))wallet=saved.wallet
   name=nickname(saved?.name)
   if(saved?.boards&&typeof saved.boards==='object'&&!Array.isArray(saved.boards))boards=saved.boards
  }catch{local=false}
 }
 function save(){
  if(local)try{localStorage.setItem(key,JSON.stringify({wallet,name,boards}))}catch{local=false}
 }
 function top(){
  const rows=Array.isArray(boards[game])?boards[game]:[]
  return rows.filter(r=>r&&nickname(r.name)&&valid(r.revenue)&&valid(r.served))
   .reduce<Entry[]>((list,r)=>rank(list,r),[])
 }
 refresh()
 return {refresh,get wallet(){return wallet},get name(){return name},get local(){return local},top,
  credit(amount:number){if(!valid(amount))throw Error('金额有误');refresh();wallet+=amount;save()},
  finish(entry:Entry){
   refresh()
   name=nickname(entry.name)||'无名摊主'
   boards[game]=rank(top(),{...entry,name})
   save()
   return boards[game].findIndex(row=>row.name===name)+1
  }}
}
