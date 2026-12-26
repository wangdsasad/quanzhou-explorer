import {browser,save,table,read,old,opt,param} from './浏览器.mjs'
import {dict,norm} from '../清单.mjs'
const original=await read('../旧版/原版清单.json')
const known=new Set(original.streets.map(s=>s.id))
const spacing=Number(param('step')||.25)
const batch=param('batch')?.split('/').map(Number)??[0,1]
const focus=param('town'),suffix=(opt('new')?'新增':'')+(focus??'')+(batch[1]===1?'':batch.join('-'))
const tag='逐街通行'+suffix
await browser(tag,5233+batch[0],async({p,rep,check})=>{
 const index=await p.evaluate(()=>{const q=window.quanzhou;return q.streetIds.map(id=>{const s=q.getStreet(id);return [id,s.town,s.name]})})
 const entries=index.filter(([id,t],i)=>(!opt('new')||!known.has(id))&&(!focus||norm(t)===focus)&&i%batch[1]===batch[0])
 const rows=rep.rows=[]
 const bad=[]
 for(let i=0;i<entries.length;i+=105){
  const part=await p.evaluate(({entries,spacing})=>{
   const q=window.quanzhou
   const boxes=q.layers.map(({deck,width})=>{
     const x=deck.map(p=>p[0]),z=deck.map(p=>p[1]),r=width/2+1
     return [Math.min(...x)-r,Math.min(...z)-r,Math.max(...x)+r,Math.max(...z)+r]
   })
   return entries.map(([id,town,name])=>{
    const r={id,town,name,count:0,wall:0,void:0,body:0,rise:0,meters:0}
    const c=q.getStreet(id),line=c.points
    const xs=line.map(p=>p[0]),zs=line.map(p=>p[1])
    const left=Math.min(...xs),right=Math.max(...xs),up=Math.min(...zs),down=Math.max(...zs)
    if(boxes.some(([a,b,u,v])=>left<=u&&right>=a&&up<=v&&down>=b)){
      r.grade=[line,[...line].reverse()].map(path=>q.inspectPath(path,.10))
      const failure=r.grade.find(s=>!s.ok)
      if(failure){r.first=failure.point;r.rise++;r.error=failure.reason}
    }
    let previous=null
    const test=(x,z)=>{
     const h=q.probePoint(x,z),water=!Number.isFinite(h.floor),hit=h.blocked,body=!q.isWalkable(x,z)
     const step=!water&&Number.isFinite(previous)&&Math.abs(previous-h.floor)>.54
     r.count++;if(hit)r.wall++;if(water)r.void++;if(body)r.body++;if(step)r.rise++
     if(water||hit||body||step){r.first??=[x,z];r.last=[x,z]}
     previous=h.floor
    }
    for(let j=1;j<line.length;j++){
     const [x,z]=line[j-1],dx=line[j][0]-x,dz=line[j][1]-z,norm=Math.hypot(dx,dz)
     const n=Math.max(1,Math.ceil(norm/spacing));r.meters+=norm
     for(let k=j===1?0:1;k<=n;k++)test(x+dx*k/n,z+dz*k/n)
    }
    const landing=q.streetLanding(id)
    previous=null
    if(landing)test(landing.x,landing.z)
    r.ok=!r.first&&!!landing&&r.meters>.1
    return r
   })
  },{entries:entries.slice(i,i+105),spacing})
  for(const r of part){r.new=!known.has(r.id);rows.push(r);if(!r.ok)bad.push(r)}
  if(!(i%1050))await save(tag+'进度',{done:rows.length,total:entries.length,bad:bad.slice(0,30)})
 }
 const sum=(k,rs=rows)=>rs.reduce((n,x)=>n+x[k],0)
 const recent=rows.filter(t=>t.new)
 rep.info={input:rows.length,step:spacing,count:sum('count'),meters:sum('meters'),fresh:recent.length,addedMeters:sum('meters',recent),bad:bad.length,oldBad:bad.filter(s=>!s.new).length,wall:sum('wall'),body:sum('body'),void:sum('void'),rise:sum('rise'),layerRoads:rows.filter(r=>r.grade).length,layerProbes:rows.flatMap(r=>r.grade||[]).reduce((a,r)=>a+r.samples,0)}
 check(rows.length>0&&!bad.length,'未通过 '+bad.length+' '+bad.map(r=>r.id).slice(0,7).join(','))
 const head=['编号','镇街','路名','是否新增','总长米','测点','步行受阻','墙体余量不足','无地面','落差','首个受阻坐标','末个受阻坐标','结果']
 const rec=r=>[r.id,r.town,r.name,r.new?'是':'否',r.meters.toFixed(2),r.count,r.body,r.wall,r.void,r.rise,r.first,r.last,r.ok?'通过':'未通过']
 await table(tag,[head,...rows.map(rec)])
 await table(tag+'异常',[head,...bad.map(rec)])
})
