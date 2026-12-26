import {browser,read,save,table} from './浏览器.mjs'
const {gaps}=await read('../tests/router/connectivity.json')
const prior=[...await read('../tests/router/residual.json'),...await read('../tests/router/detached.json')]
const before=new Map(prior.map(r=>[r.id,r.walk.ok]))
await browser('主路疑点实机',5271,async({p,rep,check})=>{
 rep.rows=[]
 for(let i=0;i<gaps.length;i+=4){
  const results=await p.evaluate(entries=>{
   const m=quanzhouMap,q=quanzhou
   return entries.map(({id,town,entry})=>{
    if(!m.focus(id))throw Error('missing '+id)
    const b=document.querySelector('#explorer .ex-card [data-action="route"]')
    if(!b)throw Error('route button '+id)
    b.click()
    const {x,z,waypoint,path,navOk,live,navDistance}=q.state
    if(Math.hypot(x-16.7,z-8.06)>.05)throw Error('起点不是钟楼')
    if(waypoint?.id!=='street:'+id||Math.hypot(waypoint.door[0]-entry[0],waypoint.door[1]-entry[1])>.15)throw Error('终点不一致 '+id)
    if(!navOk)return {id,town,ok:false,reason:live.route?.reason,entry}
    const walk=q.inspectPath(path,.31)
    if(!walk.ok||Math.hypot(path.at(-1)[0]-entry[0],path.at(-1)[1]-entry[1])>.15)throw Error('路径有误 '+id)
    return {id,town,entry,ok:true,meters:navDistance}
   })
  },gaps.slice(i,i+4))
  rep.rows.push(...results)
  if(i%16===0)await save('主路疑点实机进度',{done:rep.rows.length,total:gaps.length,ok:rep.rows.filter(r=>r.ok).length})
 }
 const diff=rep.rows.filter(t=>before.get(t.id)!==t.ok)
 rep.info={tested:rep.rows.length,reached:rep.rows.filter(t=>t.ok).length,different:diff.length}
 check(!diff.length,'与路网验收结果差异 '+JSON.stringify(diff.slice(0,3)))
 check(rep.rows.every(t=>t.ok||t.reason?.includes('未找到可通行路线')),'异常提示待核')
 await table('主路疑点实机',[['编号','镇街','入口米坐标','从钟楼导航','实走长度米','结果'],...rep.rows.map(r=>[r.id,r.town,r.entry,r.ok,r.meters,r.reason||'通过'])])
})
