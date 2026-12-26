import {preview} from 'vite'
import {chromium} from 'playwright'
import {writeFile} from 'node:fs/promises'
const server=await preview({configFile:false,preview:{host:'127.0.0.1',port:5196,strictPort:true,open:false}})
let browser
try{
 browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
 const p=await browser.newPage({viewport:{width:1440,height:900}})
 await p.goto(server.resolvedUrls.local[0])
 await p.waitForFunction(()=>!!window.quanzhou)
 const checks=await p.evaluate(()=>{
  const q=window.quanzhou,id='network:q5-path-5c21e770b3febeda',link=q.getRoadLink(id)
  function check(points){
   const path=q.inspectPath(points,.05),blocked=[]
   for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[u,v]=points[i],n=Math.ceil(Math.hypot(u-x,v-z)/.02)
    for(let j=0;j<=n;j++){
     const a=x+(u-x)*j/n,b=z+(v-z)*j/n,r=q.probePoint(a,b)
     if(r.blocked||r.floor===null)blocked.push([a,b])
    }
   }
   return {points,path,count:blocked.length,first:blocked[0]}
  }
  const original=check(link.points),options=[]
  for(const dx of [0,-.05,.05,-.1,.1,-.2,.2,-.3,.3,-.5,.5]){
   const candidate=link.points.map(([x,z],i)=>i===2||i===3?[+(x+dx).toFixed(4),z]:[x,z])
   const result=check(candidate)
   if(result.path.ok&&!result.count)options.push(result)
  }
  return {id,original,options}
 })
 console.log(checks.original,checks.options[0])
 await writeFile('tests/integration/connector.json',JSON.stringify(checks,null,2))
}finally{await browser?.close();server.httpServer.close()}
