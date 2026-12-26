import assert from 'node:assert/strict'
import {arcadePlans,innerWall} from '../src/arcadePlan.ts'
import {planShops,sheets,shops,ShopPicker,districtChoices} from '../src/shopPlan.ts'
import survey from '../public/west.json' with {type:'json'}

const rows=arcadePlans(survey),stores=planShops(rows,new Map())
const panels=new Set(sheets.flat()),positions=[]
assert.equal(panels.size,53)
assert.equal(rows.size,survey.fronts.length)
assert.deepEqual(stores,planShops(arcadePlans(survey),new Map()))

// Clip the whole sign / window segment against another ground floor in its
// local coordinates. Even a sliver entering a neighbour's wall is a failure.
function cutsWall([x,z],[u,v],row){
 const [ox,oz,,depth,a]=row.house,c=Math.cos(a),s=Math.sin(a),wall=innerWall(row)
 const axis=(x,z)=>[c*(x-ox)+s*(z-oz)-wall.x,s*(ox-x)+c*(z-oz)+row.front.inset/2]
 const start=axis(x,z),end=axis(u,v),size=[wall.width,depth-row.front.inset]
 let lo=0,hi=1
 for(let i=0;i<2;i++){
  const r=size[i]/2,delta=end[i]-start[i]
  if(Math.abs(delta)<1e-9){if(Math.abs(start[i])>r)return false;continue}
  const a=(-r-start[i])/delta,b=(r-start[i])/delta
  lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b))
 }
 return lo<=hi
}
let joins=0
for(const [h,row] of rows){
 const [x,z,w,d,a]=h,c=Math.cos(a),s=Math.sin(a),{front,bays}=row,wall=innerWall(row)
 const world=(u,v)=>[x+c*u-s*v,z+s*u+c*v]
 const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,front.code)
 near(bays[0].x-bays[0].width/2,wall.x-wall.width/2)
 near(bays.at(-1).x+bays.at(-1).width/2,wall.x+wall.width/2)
 near(bays.reduce((n,b)=>n+b.width,0),wall.width)
 if(row.sharedEnd){
  const next=[...rows.values()].find(r=>r!==row&&Math.hypot(r.start[0]-row.end[0],r.start[1]-row.end[1])<.01)
  assert.ok(next)
  near(row.right,next.left)
  joins++
 }
 const list=stores.get(h)
 if(!list.length)continue
 assert.equal(list.length,bays.length)
 for(const [i,{tile,sign}] of list.entries()){
  const bay=bays[i],name=front.code+'-'+i
  assert.ok(bay.width>2.5&&bay.width<=w+.2,name)
  assert.ok(panels.has(tile),name)
  if(bay.sign>=104||bay.sign===0)assert.equal(sign,bay.sign,name)
  const [px,pz]=world(bay.x,d/2-front.inset)
  for(const n of positions)if(Math.hypot(n.px-px,n.pz-pz)<24){
   assert.notEqual(n.sign,sign,name+' repeats sign at '+n.name)
   assert.notEqual(n.tile,tile,name+' repeats window at '+n.name)
  }
  positions.push({name,tile,sign,px,pz})
  for(const offset of [.085,.237]){
   const v=d/2-front.inset+offset,r=bay.width/2-.108
   const from=world(bay.x-r,v),to=world(bay.x+r,v)
   for(const other of rows.values())if(other!==row){
    assert.ok(!cutsWall(from,to,other),name+' cuts through '+other.front.code)
   }
  }
 }
}
assert.ok(joins>=10)
assert.equal(positions.length,85)
const byName=Object.fromEntries(positions.map(p=>[p.name,shops[p.sign]]))
assert.equal(byName['E05-6'],'闽南茶庄')
assert.equal(byName['E06-0'],'老巷咖啡')
assert.equal(byName['N12-0'],'西街茶铺')

// Two independent loads of a long road, crossing cell boundaries.
function district(){
 const picker=new ShopPicker(districtChoices)
 return Array.from({length:40},(_,i)=>picker.row(-100+16*i,350,0,16,4,350+i,4)).flat()
}
const sample=district()
assert.deepEqual(sample,district())
for(const [i,p] of sample.entries()){
 assert.ok(panels.has(p.tile))
 for(const other of sample.slice(Math.max(0,i-5),i)){
  assert.notEqual(p.tile,other.tile)
  assert.notEqual(p.sign,other.sign)
 }
}
console.log({fronts:rows.size,sharedCorners:joins,shops:positions.length,panels:panels.size,neighbourDuplicates:0,clippedFaces:0,districtSample:sample.length})
