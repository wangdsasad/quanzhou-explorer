const ts=require('typescript'),fs=require('fs'),path=require('path'),THREE=require('three')
const groups=['fz','lc','jn','js'],bad=[],audit=[]
for(const g of groups){
 const dir=path.join(__dirname,'..','expansion',g)+path.sep
 if(!fs.existsSync(dir+'models.ts')||!fs.existsSync(dir+'places.json'))throw Error('缺少文件 '+dir)
 const places=JSON.parse(fs.readFileSync(dir+'places.json','utf8'))
 const file=fs.readFileSync(dir+'models.ts','utf8')
 const js=ts.transpileModule(file,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,resolveJsonModule:true,esModuleInterop:true}}).outputText
 const load=require('module').createRequire(path.resolve(dir+'models.ts')), ex={}
 const local=(name)=>name==='three'?THREE:load(name)
 try{new Function('require','exports','module',js)(local,ex,{exports:ex})}catch(e){bad.push([g,'import',e.message]);continue}
 for(const p of places){
 try{
 const [u,v]=p.door,blocked=ex.blocked(p.id,u,v)
 const res=[0,1,2].map(l=>{
 const model=ex.build(p.id,l);model.rotation.y=0;model.updateMatrixWorld(true)
 const b=new THREE.Box3().setFromObject(model);const size=b.getSize(new THREE.Vector3()).toArray().map(t=>Math.round(t*10)/10);let meshes=0,tris=0
 model.traverse(o=>{if(o.isMesh){meshes++;tris+=Math.floor((o.geometry.index||o.geometry.attributes.position).count/3)}})
 if(!meshes||!tris||b.isEmpty()||size.some(x=>!isFinite(x)||x<=0||x>Math.max(300,3*p.radius)))bad.push([p.id,l,'尺寸',size])
 let raisedSurface=null
 if(l===0){
    const lift=model.userData.preserveGroundY?0:-b.min.y
    const floor=ex.surface?.(p.id,u,v)??0
    const ray=new THREE.Raycaster(new THREE.Vector3(u,2+floor-lift,v),new THREE.Vector3(0,-1,0))
    const hit=ray.intersectObject(model,true)[0]
    if(hit)raisedSurface=Number((hit.point.y+lift-floor).toFixed(3))
    if(raisedSurface>.18)bad.push([p.id,'落地处模型高出行走面',raisedSurface])
 }
 return {size,meshes,tris,raisedSurface}
 })
 if(blocked)bad.push([p.id,'入口阻挡'])
 if(res[0].tris<=res[2].tris)bad.push([p.id,'远景三角面未减少',res.map(v=>v.tris)])
 audit.push({id:p.id,sizeMeters:res[0].size,meshes:res.map(x=>x.meshes),triangles:res.map(x=>x.tris),entranceSurfaceDifferenceM:res[0].raisedSurface})
 }catch(e){bad.push([p.id,e.message])}
 }
}
const count=groups.map(g=>JSON.parse(fs.readFileSync(path.join(__dirname,'..','expansion',g,'places.json'),'utf8')).length).reduce((a,b)=>a+b,0)
const passed=!bad.length&&count===audit.length
fs.writeFileSync(path.join(__dirname,'模型三档.json'),JSON.stringify({passed,places:count,builds:audit.length*3,bad,stats:audit},null,2)+'\n')
console.log(JSON.stringify({passed,places:count,builds:audit.length*3,bad}))
if(!passed) process.exitCode=1
