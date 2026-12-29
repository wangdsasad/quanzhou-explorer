// Geometry-only regressions. No game scene, GPU or external assets required.
import {createServer} from 'vite'
import {writeFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const server=await createServer({configFile:false,appType:'custom',logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null}})
const report={models:[],minLeaves:Infinity,maxTriangles:[0,0,0]}
try{
 const {sapling}=await server.ssrLoadModule('/src/clockreal/treeShape.ts')
 const forms=['banyan','camphor','flame','palm','avenue','ridge']
 for(const form of forms){
  const variations=new Set()
  for(let variant=0;variant<4;variant++){
   const row={form,variant,triangles:[],heights:[]}
   for(let level=0;level<3;level++){
    const tree=sapling(form,variant,level)
    const second=sapling(form,variant,level)
    let triangles=0
    for(const k of ['wood','leaves']){
     const g=tree[k],a=g.attributes,other=second[k]
     for(const key of ['position','normal','uv','color']){
      assert.equal(a[key].count,a.position.count)
      assert.ok(a[key].array.every(Number.isFinite))
      assert.deepEqual(a[key].array,other.attributes[key].array)
     }
     assert.deepEqual(g.index.array,other.index.array)
     assert.ok(g.index.array.every(i=>i<a.position.count))
     assert.equal(g.index.count%3,0)
     triangles+=g.index.count/3
     g.computeBoundingBox()
     if(k==='wood')assert.ok(g.boundingBox.min.y<-.1&&g.boundingBox.max.y>4)
     else{
      assert.ok(g.boundingBox.min.y>1.1&&g.boundingBox.max.y<10,form+' '+g.boundingBox.min.y+' '+g.boundingBox.max.y)
      assert.ok(a.uv.array.every(t=>t>=0&&t<=1))
      report.minLeaves=Math.min(report.minLeaves,g.boundingBox.min.y)
      row.heights.push(+g.boundingBox.max.y.toFixed(3))
     }
     if(!level&&k==='wood')variations.add(a.position.array.slice(0,64).join(','))
     g.dispose();other.dispose()
    }
    row.triangles.push(triangles)
    report.maxTriangles[level]=Math.max(report.maxTriangles[level],triangles)
    if(level)assert.ok(triangles<row.triangles[level-1])
   }
   assert.ok(Math.max(...row.heights)-Math.min(...row.heights)<.01,'Tree height changes across LOD')
   report.models.push(row)
  }
  assert.equal(variations.size,4)
 }
 assert.ok(report.maxTriangles.every((n,k)=>n<=[6500,1700,900][k]))
 await mkdir('验收/全图树木P1.8',{recursive:true})
 await writeFile('验收/全图树木P1.8/树形检查.json',JSON.stringify(report,null,1)+'\n')
 console.log(report.models.length,'trees, three levels each. Peak triangles',report.maxTriangles,'lowest leaf (7 m tree)',report.minLeaves)
}finally{await server.close()}
