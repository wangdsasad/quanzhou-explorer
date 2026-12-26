import assert from 'node:assert/strict'
import {pavingLayers,westStreetId} from '../src/westPaving.ts'

function area(vertices){
 let sum=0
 for(let i=0;i<vertices.length;i+=6){
  const [x,z,u,v,a,b]=vertices.slice(i,i+6)
  const m=((v-z)*(a-x)-(u-x)*(b-z))/2
  assert.ok(m>0,'flat or inverted road triangle')
  sum+=m
 }
 return sum
}

export async function checkPaving(page,data){
 const road=data.roads.find(r=>r.id===westStreetId)
 const [stone,asphalt,lanes,footways]=pavingLayers(data,road)
 assert.deepEqual(footways,data.surface[3])
 assert.deepEqual(lanes,data.surface[2])
 assert.deepEqual(asphalt.slice(0,data.surface[1].length),data.surface[1])
 const original=area(data.surface[0]),rebuilt=area(stone)+area(asphalt.slice(data.surface[1].length))
 assert.ok(Math.abs(original-rebuilt)<1e-7,'West Street surface area changed')

 // Use the surveyed road stations independently of the clipping code. The
 // original 135 m diagonal crossed both halves of this set of sections.
 const [[u,v],[x,z]]=road.p.slice(3,5),a=Math.atan2(v-z,u-x),c=Math.cos(a),s=Math.sin(a)
 const at=(m,t)=>[x+m*c-t*s,z+m*s+t*c]
 const probes=[]
 for(const m of [70,54,37,23,12,1,.03,-.03,-1,-12,-28,-43,-55]){
  for(const t of [-3.21,-1.6,0,1.6,3.21])probes.push({point:at(m,t),want:m>0?'asphalt':'stone'})
  for(const t of [-3.78,3.78])probes.push({point:at(m,t),want:'outside'})
 }
 const result=await page.evaluate(({probes,path})=>{
  const q=window.quanzhou,errors=[]
  for(const {point,want} of probes){
   const hits=q.inspectGround(...point).filter(h=>h.flags.paving&&Math.abs(h.y)<.0001)
   const actual=hits.map(h=>h.flags.paving)
   if(actual.length!==1||!(want==='outside'?['footway','lane'].includes(actual[0]):actual[0]===want))
    errors.push({point,want,actual})
  }
  return {tested:probes.length,errors,walk:q.inspectPath(path,.1)}
 },{probes,path:road.p.slice(2,7)})
 assert.deepEqual(result.errors,[])
 assert.ok(result.walk.ok,JSON.stringify(result.walk))
 console.log('West Street',result.tested,'surface probes,',result.walk.samples,'walkable points')
 return {original,rebuilt,...result}
}
