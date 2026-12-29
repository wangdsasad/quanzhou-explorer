import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {registerHooks} from 'node:module'
import {lanes,section} from '../src/roads/section.ts'
import {openings,pairedMedian,stations} from '../src/roads/layout.ts'
const hook=registerHooks({resolve(name,ctx,next){
 return next(name.startsWith('.')&&!/\.\w+$/.test(name)?name+'.ts':name,ctx)
}})
const {markings}=await import('../src/roads/markings.ts')
const {townLanes}=await import('../src/traffic/towns.ts')
hook.deregister()

const tags={highway:'primary',direction:0,urban:true,surface:'asphalt',separated:false,unlit:false}
const axis={roadId:1,x:0,z:0,c:1,s:0,length:100,half:6.5,from:100}
const cross={roadId:2,a:[0,-30],b:[0,30],bridge:0,width:8}
const parallel={...cross,a:[-65,12],b:[65,12]}
assert.deepEqual(openings(axis,[cross],()=>false),[[100,142.5],[157.5,200]])
assert.deepEqual(openings(axis,[parallel,{...cross,bridge:1},{...cross,roadId:1},
 {...cross,roadId:-2}],()=>false),[[100,200]])
assert.deepEqual(openings(axis,[cross],()=>true),[[100,200]])
assert.equal(openings(axis,[{...cross,b:[0,-5]}],()=>false).length,2)
const diagonal=openings(axis,[{...cross,a:[-30,-30],b:[30,30]}],()=>false)
assert.ok(diagonal[0][1]<140&&diagonal[1][0]>160)
assert.deepEqual(openings(axis,[{...cross,a:[0,17]}],()=>false),[[100,200]])
const here={...axis,direction:1},there={...here,c:-1,z:-16,roadId:7}
assert.deepEqual(pairedMedian(here,0,[there]),{owner:true,offset:-8,width:1.46})
assert.equal(pairedMedian(there,0,[here]).owner,false)
assert.equal(pairedMedian({...here,c:-1,direction:-1},0,[there]).offset,8)
for(const peer of [{...there,z:-13.5},{...there,z:-24},{...there,c:1},{...there,x:70},{...there,z:16}])
 assert.equal(pairedMedian(here,0,[peer]),undefined)
function samples(splits){
 const out=[]
 for(let j=1;j<splits.length;j++)stations(splits[j-1],splits[j],30,12,d=>out.push(d))
 return out
}
assert.deepEqual(samples([0,12,13.3,42,64.1,90,156,192,277]),samples([0,277]))
assert.deepEqual(samples([0,12,42,72,102]),[12,42,72])
assert.equal(section(13,2,tags).median,'garden')
assert.equal(section(10,1,tags).median,'rail')
assert.equal(section(13,2,{...tags,unlit:true}).lamps,0)
assert.equal(section(10,2,{...tags,highway:'motorway'}).side,'rail')
for(const info of [{...tags,highway:'footway'},{...tags,surface:'gravel'},{...tags,separated:true}]){
 const q=section(13,2,info)
 assert.ok(q.walk&&!q.lamps&&q.side==='none'&&q.median==='none')
}
for(const direction of [0,-1,1]){
 const q=section(13,2,{...tags,direction})
 const pens=[]
 markings({primitive:(_,x,y,z,w,h,depth,color)=>pens.push({x,z,w,color})},
  {...axis,open:openings(axis,[cross],()=>false),top:.014,section:q})
 assert.ok(pens.length>10)
 assert.equal(pens.some(p=>p.color===0xeab74f),!direction)
 assert.ok(pens.every(p=>Math.abs(p.x)-p.w/2>5&&Math.abs(p.z)<6.5))
 // The moving car and the painted lane use the same offset and orientation.
 const map={roads:[[13,2,0,[[-110,0],[110,0]]]],offset:0,corridors:[],cuts:new Map(),
  directions:Int8Array.of(direction),floor:()=>0}
 const build=townLanes(map,{obstructed:()=>false})(0,0)
 let result
 do{result=build.next()}while(!result.done)
 const cars=result.value.filter(l=>l.kind==='car')
 assert.equal(cars.length,4)
 const line=lanes(13,direction)
 assert.equal(new Set(cars.map(c=>c.points[0][1])).size,4)
 for(const car of cars){
  const sign=Math.sign(car.points.at(-1)[0]-car.points[0][0])
  if(direction)assert.equal(sign,direction)
  const centre=(direction?-line.edge:line.inside)+(car.slot+.5)*line.pitch
  assert.ok(car.points.every(p=>Math.abs(p[1]-sign*centre)<1e-5))
 }
}
const read=p=>JSON.parse(readFileSync(p+'.json','utf8'))
const roads=['public/region','../v0.3/expansion/geo/base','expansion/region5/base'].flatMap(f=>read(f).roads)
const {offset,table,data}=read('src/roads/roadIndex'),bytes=Buffer.from(data,'base64')
assert.equal(bytes.length/2+offset,roads.length)
const summary={roads:roads.length,tagged:0,oneWay:0,families:{},candidates:{median:0,rail:0,side:0,lamps:0}}
for(const [id,[width,k,b]] of roads.entries()){
 const info=id<offset?undefined:table[bytes.readUInt16LE((id-offset)*2)]
 const q=section(width,k,info)
 if(info?.highway)summary.tagged++
 if(q.direction){summary.oneWay++;assert.equal(q.median,'none')}
 summary.families[q.family]=(summary.families[q.family]??0)+1
 if(b||q.walk)continue
 const line=lanes(width,q.direction)
 assert.ok(line.edge<width*.5&&line.pitch>0)
 if(q.median!=='none')assert.ok(!q.direction&&line.pitch*.5>.96)
 if(q.median==='garden')summary.candidates.median++
 if(q.median==='rail'||q.side==='rail')summary.candidates.rail++
 if(q.side==='garden')summary.candidates.side++
 if(q.lamps)summary.candidates.lamps++
}
assert.equal(Object.keys(summary.families).length,7)
assert.ok(Object.values(summary.candidates).every(n=>n>0))
console.log('Source profiles before junction / access / slope checks',summary)
