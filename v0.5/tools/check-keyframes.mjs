import assert from 'node:assert/strict'
import {createServer} from 'vite'
const server=await createServer({configFile:false,server:{middlewareMode:true,watch:null,hmr:false},optimizeDeps:{noDiscovery:true}})
try{
 const load=file=>server.ssrLoadModule('/src/'+file+'.ts')
 const {protagonist}=await load('performer'),{Locomotion}=await load('locomotion')
 const {template,cast}=await load('avatar'),{skeleton}=await load('rig')
 const {ActionPlayer,duration}=await load('actions/motion'),{library}=await load('actions/library')
 assert.equal(new Set(library.map(c=>c.id)).size,library.length)
 const player=new ActionPlayer()
 const clip=id=>library.find(c=>c.id===id)
 for(const c of library){
  assert.equal(c.frames[0].at,0)
  for(let i=1;i<c.frames.length;i++)assert.ok(c.frames[i].at>c.frames[i-1].at)
  if(c.mode==='loop')assert.deepEqual(c.frames[0].pose,c.frames.at(-1).pose)
  player.play(c);player.tick(duration(c)+.1)
  if(c.mode==='once')assert.equal(player.clip,undefined)
  else if(c.mode==='loop')assert.ok(Math.abs(player.time-.1)<1e-6)
  else assert.equal(player.time,duration(c))
  player.stop(true)
 }
 player.play(clip('wave'));player.tick(.76)
 const held=structuredClone(player.tick(0))
 player.play(clip('clap'));assert.deepEqual(player.tick(0).pose,held.pose)
 player.seek(.24);const paused=structuredClone(player.tick(0))
 assert.deepEqual(player.tick(1),paused)
 player.stop();assert.equal(player.tick(.4),undefined)
 let count=0,clapMin=Infinity,clapMax=0
 for(let id=0;id<cast.length;id++){
  for(const changes of [{},{legs:96,arms:97,torso:106,width:108},{legs:105,arms:106,torso:94,width:92}]){
   const a={...template(id),...changes},rig=skeleton(a),model=protagonist(id,a),m=new Locomotion(()=>0)
   m.setStyle(id);m.reset(0,0,0,0)
   for(const c of library){
    player.play(c)
    for(let i=0;i<=80;i++){
     player.seek(duration(c)*i/80)
     model.root.rotation.y=0;model.perform(m,undefined,player.tick(0))
     const {shoes,wrists,hip}=model.jointState()
     const label=[id,c.id,player.time].join(' ')
     assert.ok(Number.isFinite(hip)&&hip>.08,label)
     for(const shoe of shoes){
      assert.ok(shoe.world.every(Number.isFinite)&&shoe.reach<=rig.step+.001,label+' reach '+shoe.reach)
      assert.ok(shoe.world[1]>=.078,label+' floor')
     }
     assert.ok(wrists.flat().every(Number.isFinite),label)
     if(c.id==='clap'){
      const gap=Math.hypot(...wrists[0].map((v,j)=>v-wrists[1][j]))
      if(i===0)assert.ok(gap>.48,label)
      if(i===30){clapMin=Math.min(gap,clapMin);clapMax=Math.max(gap,clapMax);assert.ok(gap>.045&&gap<.065,label)}
     }
     if(c.id==='sit'&&i===80){
      for(const wrist of wrists)assert.ok(wrist[1]>.024&&wrist[1]<.06,label+' palm '+wrist[1])
     }
     count++
    }
    player.stop(true)
   }
   model.dispose()
  }
 }
 console.log('Timeline, transitions and IK passed',{clips:library.length,models:cast.length*3,poses:count,clapMin,clapMax})
}finally{await server.close()}
