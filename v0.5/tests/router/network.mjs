import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../../',import.meta.url))
const server=await createServer({root,configFile:false,appType:'custom',logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:[]},
 server:{middlewareMode:true,port:5194,strictPort:true,hmr:false,ws:false}})
try{
 const {createRoadRouter}=await server.ssrLoadModule('/src/roadRouter.ts')
 const road=(p,bridge=0)=>[5,1,bridge,p]
 function make(roads,pass=()=>true,old=[],corridors=[]){
  return createRoadRouter({area:{sites:[],roads},old:{roads:old.map(p=>({p,w:5}))},
   corridors:corridors.map(points=>({width:5,points}))},pass)
 }
 function blocked(result){
  assert(!result.ok&&result.reason)
  assert.deepEqual(result.path,[])
  assert.equal(result.distance,0)
 }
 function follow(router,a,b,pass=()=>true){
  const result=router.route(a,b)
  assert(result.ok,result.reason)
  assert.deepEqual(result.path[0],a)
  assert.deepEqual(result.path.at(-1),b)
  let total=0
  for(let j=1;j<result.path.length;j++){
   const [x,z]=result.path[j-1],[u,v]=result.path[j],length=Math.hypot(x-u,z-v)
   total+=length
   const n=Math.max(1,Math.ceil(length/.05))
   for(let i=0;i<=n;i++)assert(pass(x+(u-x)*i/n,z+(v-z)*i/n),'entered obstacle')
  }
  assert(Math.abs(total-result.distance)<1e-6)
  return total
 }
 const trunk=road([[-150,0],[150,0]])
 const r=make([trunk],()=>true,[[[0,-100],[0,100]]],[[[-50,60],[50,60]]])
 assert.equal(follow(r,[-80,0],[30,60]),170)
 assert.equal(follow(r,[30,60],[-80,0]),170)
 assert.equal(follow(r,[18,0],[30,0]),12)
 assert.equal(follow(r,[18,0],[18,0]),0)
 const water=(x,z)=>Math.abs(x)>10||Math.abs(z-50)<2
 const across=make([trunk,road([[-60,0],[-60,50],[-15,50]]),
   road([[-15,50],[15,50]],1),road([[15,50],[60,50],[60,0]])],water)
 assert(follow(across,[-90,0],[90,0],water)>250)
 blocked(make([trunk],water).route([-90,0],[90,0]))
 blocked(across.route([0,0],[90,0]))
 blocked(across.route([-90,0],[0,0]))
 blocked(make([road([[-90,0],[0,0],[90,0]],1),road([[0,-90],[0,0],[0,90]])]).route([-70,0],[0,60]))
 const deck=[[-90,0],[0,0],[90,0]],under=[[0,-90],[0,0],[0,90]]
 const layered=make([road(deck,1),road(under)],()=>true,[],[[...deck].reverse()])
 blocked(layered.route([-70,0],[0,60]))
 blocked(layered.route([-70,0],[0,2]))
 blocked(layered.route([-2,0],[0,60]))
 follow(layered,[-70,0],[70,0])
 blocked(make([trunk,road([[-100,50],[100,50]])]).route([15,0],[15,50]))
 blocked(make([]).route([0,0],[50,60]))
 const gap=make([road([[-80,0],[-2,0]]),road([[0,-90],[0,90]])])
 assert.equal(follow(gap,[-70,0],[0,60]),130)
 const wall=(x,z)=>Math.abs(x)>3||Math.abs(z)>5
 const detour=make([road([[-40,0],[40,0]])],wall)
 assert(follow(detour,[-30,0],[30,0],wall)>60)
 follow(detour,[-20,0],[30,0],wall)
 console.log('Passed intersection, three sources, projections, bridge, water, gaps, blocked doors, detour and progress checks.')
}finally{await server.close()}
