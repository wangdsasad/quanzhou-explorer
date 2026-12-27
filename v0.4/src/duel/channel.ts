type Channel = {send(message:unknown):void;close():void}

// Only a page served by a room joins its network. The standalone HTML and
// the normal game share messages within the same browser and origin.
export function openChannel(receive:(message:unknown)=>void,lost:()=>void):Channel{
 let closed=false
 let disconnect=()=>{}
 function close(){
  if(closed)return
  closed=true
  disconnect()
 }
 function fail(){
  if(closed)return
  close()
  lost()
 }
 try{
  if(!/^https?:$/.test(location.protocol)||!/^\/duel-room\/[\w-]+\/$/.test(location.pathname)){
   const local=new BroadcastChannel('quanzhou.v0.4.duel.v1')
   disconnect=()=>local.close()
   local.onmessage=event=>{if(!closed)receive(event.data)}
   local.onmessageerror=fail
   return {close,send(message){
    if(!closed)try{local.postMessage(message)}catch{fail()}
   }}
  }

  const room=location.origin+location.pathname
  const events=new EventSource(room+'events')
  disconnect=()=>events.close()
  // Wait for our own stream before announcing presence. Serial POSTs keep
  // choices behind the invitation even on connections with variable latency.
  const queue:string[]=[]
  let ready=false,sending=false
  async function flush(){
   if(!ready||sending)return
   sending=true
   try{
    while(queue.length){
     const res=await fetch(room+'send',{
      method:'POST',mode:'same-origin',redirect:'error',credentials:'omit',
      headers:{'Content-Type':'application/json'},body:queue.shift(),
      keepalive:true,signal:AbortSignal.timeout(5000)
     })
     if(!res.ok)throw new Error('Room closed')
    }
   }catch{fail()}
   finally{sending=false}
  }
  events.onopen=()=>{ready=true;void flush()}
  events.onerror=fail
  events.onmessage=event=>{
   if(closed)return
   let message:unknown
   try{message=JSON.parse(event.data)}catch{fail();return}
   receive(message)
  }
  return {close,send(message){
   if(closed)return
   if(queue.length>=64){fail();return}
   try{queue.push(JSON.stringify(message))}catch{fail();return}
   void flush()
  }}
 }catch{
  queueMicrotask(fail)
  return {close,send(){}}
 }
}
