import {createServer} from 'vite'
import {fileURLToPath} from 'node:url'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import * as T from 'three'
import {local,json} from './sceneSource.mjs'

const root=fileURLToPath(local(''))
const server=await createServer({root,cacheDir:fileURLToPath(local('tests/flight/.vite/structures')),
  configFile:false,logLevel:'error',optimizeDeps:{noDiscovery:true,include:[]},
  server:{middlewareMode:true,watch:null,hmr:false,ws:false,port:5197,strictPort:true}})
const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0)
function hits(group,x,z,y=10){
  ray.set(new T.Vector3(x,y,z),down)
  return ray.intersectObject(group,true).map(h=>h.point.y)
}
const near=(values,expected,delta=.0005)=>values.some(y=>Math.abs(expected-y)<delta)
const fixture={id:'demo',kind:'overpass',deck:[[20000,35000],[20010,35008],[20030,35008],[20042,35004]],
  heights:[0,3,3,0],width:1.8}
const demo={id:'demo',main:[20,20],island:[45,180],water:[[20,28],[22,100],[44,172]]}
try{
  const {createFerryFleet}=await server.ssrLoadModule('/src/sceneLinksFerry.ts')
  const {FerryTrip}=await server.ssrLoadModule('/src/ferryMotion.ts')
  const {createPassage}=await server.ssrLoadModule('/src/sceneLinksLayers.ts')
  const {createArcade,arcade}=await server.ssrLoadModule('/src/sceneLinksArcade.ts')
  const actual=await json('expansion/world/layers5.json'),routes=await json('src/roadRouterFerries.json').catch(e=>{if(e.code==='ENOENT')return [];throw e})
  const report={doors:[],layers:[],routes:[],fixtures:{layers:3,routes:1},actual:{layers:actual.length,routes:routes.length}}
  const group=createArcade()
  group.updateMatrixWorld(true)
  assert.deepEqual(arcade,await json('tests/rework/13/arcade13.json'))
  const doors=await json('tests/rework/doors13.json')
  for(const f of arcade.doorFaces){
    const [x,z]=f.door,[u,v]=f.normal,{path}=doors.find(d=>d.id===f.id)
    assert.deepEqual(path[0],f.door)
    const model=group.children.find(g=>g.userData.buildingId===f.id)
    ray.set(new T.Vector3(x,1.2,z),new T.Vector3(-u,0,-v))
    const wall=ray.intersectObject(model,true)[0]
    assert.ok(wall&&wall.distance>1&&wall.distance<1.2,f.id)
    const ceiling=hits(group,x,z,arcade.ceiling+.1)
    assert.ok(near(ceiling,-.015))
    const roof=hits(group,x,z)
    assert.ok(near(roof,arcade.top+.22))
    report.doors.push({id:f.id,distance:wall.distance,roof:roof[0],floor:ceiling.at(-1)})
  }
  const cases=[fixture,{...fixture,kind:'footbridge',heights:[0,.6,.6,0]},
    {...fixture,kind:'underAqueduct',width:8,heights:[0,0,0,0],aqueduct:{points:[[20020,34995],[20020,35020]],width:1.8,baseY:5.8,waterY:6.4}},...actual]
  for(const row of cases){
    const mesh=createPassage(row)
    mesh.updateMatrixWorld(true)
    let samples=0
    for(let i=1;i<row.deck.length;i++){
      const [x,z]=row.deck[i-1],[u,v]=row.deck[i],steps=Math.ceil(Math.hypot(u-x,v-z)/.2)
      for(let j=0;j<steps;j++){
        const f=(j+.5)/steps,h=row.heights[i-1]*(1-f)+row.heights[i]*f
        const probe=hits(mesh,x+(u-x)*f,z+(v-z)*f,h+.05)
        assert.ok(near(probe,h),[row.id,i,j,h,probe].join(' '))
        samples++
      }
    }
    if(row.aqueduct){
      const {points,waterY}=row.aqueduct
      const [x,z]=points[0],[u,v]=points[1]
      assert.ok(near(hits(mesh,(x+u)/2,(z+v)/2),waterY))
    }
    report.layers.push({id:row.id,kind:row.kind,samples})
  }
  for(const route of [demo,...routes]){
    const scene=new T.Scene(),fleet=createFerryFleet(scene,[route])
    const {id,main,island,water}=route
    fleet.update(0,null);scene.updateMatrixWorld(true)
    const boats=fleet.group.children.filter(c=>c.name==='游戏渡船')
    assert.equal(boats.filter(c=>c.visible).length,2)
    for(const [i,land] of [main,island].entries()){
      const [x,z]=water[i?water.length-1:0],boat=boats[i]
      assert.ok(near(hits(boat,x,z),.62))
      const n=Math.hypot(x-land[0],z-land[1])
      const dock=fleet.group.children[0].children[i]
      for(let j=1;j<=Math.floor(n*5);j++){
        const t=j/5/n,u=land[0]+(x-land[0])*t,v=land[1]+(z-land[1])*t
        const surfaces=[...hits(dock,u,v,1),...hits(boat,u,v,1)]
        assert.ok(surfaces.some(h=>h>=.05&&h<=.621),id+' gangway '+i+' '+j)
      }
    }
    for(const [x,z] of water){
      fleet.update(.1,{id,x,z,yaw:.3,speed:8})
      scene.updateMatrixWorld(true)
      assert.equal(boats.filter(c=>c.visible).length,1)
      const sailing=boats.find(c=>c.visible)
      assert.equal(sailing.position.x,x);assert.equal(sailing.position.z,z)
      assert.ok(near(hits(sailing,x,z),.62))
    }
    const trips=[]
    for(const reverse of [false,true]){
      const trip=new FerryTrip({route,reverse,distance:0},reverse?island:main,0,0)
      const counts={},dt=.05
      for(let step=0;step<1300&&trip.phase!=='landed';step++){
        if(trip.phase==='arrived')trip.leave()
        trip.step(dt,true)
        counts[trip.phase]=(counts[trip.phase]??0)+1
        const [x,z]=trip.vessel
        fleet.update(dt,{id,x,z,yaw:trip.yaw,speed:trip.speed})
        scene.updateMatrixWorld(true)
        const boat=boats.find(c=>c.visible)
        const [u,v]=trip.passenger
        const surface=hits(boat,u,v,1)
        if(['boarding','leaving'].includes(trip.phase))surface.push(...hits(fleet.group.children[0],u,v,1))
        if(trip.phase!=='landed')assert.ok(near(surface,trip.y,.0005),[id,reverse,step,trip.phase,trip.y,surface].join(' '))
      }
      assert.equal(trip.phase,'landed')
      assert.deepEqual(trip.passenger,trip.to)
      trips.push({reverse,counts})
    }
    fleet.update(.1,null)
    assert.equal(boats.filter(c=>c.visible).length,2)
    fleet.dispose()
    assert.equal(scene.children.length,0)
    report.routes.push({id,positions:water.length,docks:2,trips})
  }
  await writeFile(local('tests/flight/reworkMeshes.json'),JSON.stringify(report,null,1)+'\n')
  console.log(report.actual,report.fixtures,report.doors)
}finally{await server.close()}
