import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createServer} from 'vite'

import {parseAvatar,initialAvatar,template,faceDefaults,moodDefaults,hairDefaults,expressions,
 faceRanges,hairRanges,fringes,sidelocks} from '../src/avatar.ts'
import {Locomotion} from '../src/locomotion.ts'

const defaults={...faceDefaults,...moodDefaults,...hairDefaults}
const resident=initialAvatar()
const legacy=JSON.parse(await readFile(new URL('../tests/avatar-study/avatars.json',import.meta.url),'utf8'))[0].avatar
assert.deepEqual(parseAvatar(legacy),{...legacy,...defaults})
assert.deepEqual(parseAvatar(resident),resident)
for(const [k,[min,max]] of Object.entries({...faceRanges,...hairRanges,irisColor:[0,0xffffff],
 fringe:[0,fringes.length-1],sidelocks:[0,sidelocks.length-1],expression:[0,expressions.length-1]})){
 for(const val of [min,max])assert.equal(parseAvatar({[k]:val})[k],val,k)
 for(const val of [min-1,max+1,NaN,'2',1.5])assert.equal(parseAvatar({[k]:val})[k],defaults[k],k)
}
assert.equal(parseAvatar({blink:'false'}).blink,false)
// Use a fixed clock to check the short closed-eye interval independently of frame rate.
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true}})
try{
 const {protagonist}=await server.ssrLoadModule('/src/performer.ts')
 const {roadCar}=await server.ssrLoadModule('/src/market/vehicles/models.ts')
 const {cars}=await server.ssrLoadModule('/src/market/garage.ts')
 for(const a of [resident,parseAvatar(legacy),{...template(0),headphones:1}]){
  const actor=protagonist(a.template,a)
  const find=name=>actor.root.getObjectByName(name)
  if(a.blink){
   const m=new Locomotion(()=>0)
   m.reset(0,0,0,0)
   for(const [t,open] of [[0,true],[3.98,false],[4.12,true]]){
    m.time=t;actor.perform(m)
    assert.equal(find('eyes-open').visible,open)
    assert.equal(find('eyes-shut').visible,!open)
    if(!open){
     const car=roadCar(cars.find(c=>c.id==='taohai'))
     car.sit(a,find('head'))
     assert.ok(car.driver.getObjectByName('eyes-open').visible)
     assert.equal(car.driver.getObjectByName('eyes-shut').visible,false)
     assert.equal(find('eyes-open').visible,false)
     car.clearDriver()
    }
   }
  }else assert.equal(find('eyes-shut'),undefined)
  for(const ride of [false,true,false]){
   actor.pose(0,0,0,ride)
   if(a.headphones)assert.equal(find('headphones').visible,!ride)
   if(a.fringe)assert.equal(find('front-locks').visible,!ride)
  }
  actor.dispose()
 }
 console.log('Blink timing, driver, helmet and dismount OK')
}finally{await server.close()}
