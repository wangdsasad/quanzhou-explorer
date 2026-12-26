import {browser,read,save,next,opt,param,label} from './浏览器.mjs'
const data=await read(label+'/证据核对.json')
await browser('直达',21595,async({p,rep,check,snap,open})=>{
 const focusId=()=>document.querySelector('.ex-card [data-proof]')?.dataset.proof
 const before=await p.evaluate(focusId)
 if(param('hash'))check(before==='old:0','冷启动深链接未到钟楼')
 const result=await p.evaluate(async ({records,ref})=>{
    const failures=[],unmatched=[]
    let matched=0
    const q=window.quanzhou,m=window.quanzhouMap
    for(const r of records){
     const id=r.buildingId??r.streetId
     await new Promise((resolve,reject)=>{
      const timeout=setTimeout(()=>reject(Error(id+' hashchange 未响应')),2300)
      const finish=()=>{clearTimeout(timeout);resolve()}
      const hash='#footage='+encodeURIComponent(id)
      if(location.hash===hash)return finish()
      window.addEventListener('hashchange',finish,{once:true})
      location.hash=hash
     })
     const root=document.querySelector('.ex-card [data-proof]')
     if(root?.dataset.proof!==id)failures.push(id)
     if(typeof q.evidenceForStreet==='function'){
      const entries=q.evidenceForStreet(r.streetId)
      const ids=new Set(Array.isArray(entries)?entries.map(b=>b.id):[])
      for(const k of r.frameIds){
       if(entries.some(x=>x.kind==='frame'&&x.url===ref[k].url&&x.time===ref[k].time))ids.add(k)
      }
      if(r.frameIds.some(t=>!ids.has(t)))unmatched.push([id,r.frameIds.filter(t=>!ids.has(t)),Object.keys(entries??{}).slice(0,3)])
      else matched++
     }
    }
    return {failures,unmatched,matched,ids:records.length}
 },{records:[...data.streets.map(({streetId,frameIds})=>({streetId,frameIds})),...data.buildings],ref:Object.fromEntries(data.frames.map(t=>[t.id,{time:t.time,url:t.video.url}]))})
 rep.links=result
 check(result.failures.length===0,'未能直达 '+result.failures.slice(0,4).join(' '))
 check(!result.unmatched.length,'应用证据索引缺帧 '+JSON.stringify(result.unmatched.slice(0,1)))
 await p.evaluate(()=>location.hash='#footage=%XY')
 await next(p)
 check(await p.locator('#explorer[open]').count()&&!await p.evaluate(focusId),'非法编号没有回地图')
 rep.info={total:result.ids,ok:result.ids-result.failures.length,matched:result.matched}
})
