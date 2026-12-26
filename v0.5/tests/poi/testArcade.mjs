import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import * as T from 'three'

const data=JSON.parse(await readFile(new URL('./arcade.json',import.meta.url),'utf8'))
const doorWidth=1.65
export function installTestArcade(source){
 const add=(a,b)=>{
  assert(source.includes(a),a)
  source=source.replace(a,b)
 }
 add('stream,blocked,stats:', 'extrudedFootprint,stream,blocked,stats:')
 add('const parts=entranceParts(lot)??','const parts=lot[0]===-34.84&&lot[1]===1751.32?testPassage.parts:entranceParts(lot)??')
 add('const ring=collisionRings.get(house)','const ring=house[0]===-34.84&&house[1]===1751.32&&y>=testPassage.ceiling?testPassage.upper:collisionRings.get(house)')
 return "import testPassage from '../tests/poi/arcade.json'\n"+source
}

export async function verifyArcade({audit,walls,region,load}){
 const {Pen}=await load('src/geometry'),{extrudedFootprint}=region.terrain
 const lot=audit.actual.get(data.id)
 assert.deepEqual(lot.parts,data.parts)
 const pen=new Pen()
 const volume=(ring,h,col,y=0)=>extrudedFootprint(pen,{x:-34.84,z:1751.32,yaw:1.92977,ring},h,col,y)
 for(const ring of lot.parts)volume(ring,data.ceiling,0xf3dbc5)
 volume(data.upper,data.top-data.ceiling,0xe0c09e,data.ceiling)
 volume(data.upper,.22,0x963d28,data.top)
 const rows=audit.details.filter(r=>r.id==='base-lot:1542'||r.id==='base-lot:1543')
 assert.equal(rows.length,2)
 for(const row of rows){
  const [x,z]=data.doors[Number(row.id.slice(-1))-2]
  const [[a,b],[u,v]]=row.wall
  pen.at(x,z,Math.atan2(v-b,u-a))
  pen.box(0,1.14,0,doorWidth,2.28,.08,0x68311d)
  for(const side of [-1,1])pen.box(side*(doorWidth+.09)/2,1.17,0,.09,2.34,.14,0x49311b)
  pen.box(0,2.36,0,doorWidth+.28,.17,.2,0x49311b)
 }
 const scene=pen.finish()
 scene.updateMatrixWorld(true)
 const ray=new T.Raycaster(),up=new T.Vector3(0,1,0)
 for(const child of scene.children)child.material.side=T.DoubleSide
 const map={buildings:[...audit.actual.values()].filter(r=>['base-lot:1542','base-lot:1543',data.id].includes(r.id))
   .flatMap(r=>r.parts.map(ring=>({id:r.id,ring}))),roads:[],links:[]}
 let checks=0,covered=0
 for(const row of rows){
  assert(row.path,row.reason)
  const [x,z]=data.doors[Number(row.id.slice(-1))-2]
  assert(Math.hypot(row.door.anchor[0]-x,row.door.anchor[1]-z)<doorWidth/2,JSON.stringify(row.door))
  const [px,pz]=row.door.p
  ray.set(new T.Vector3(px,1, pz),new T.Vector3(x-px,0,z-pz).normalize())
  assert(ray.intersectObject(scene)[0]?.distance<1.35)
  map.links.push({id:row.id,path:row.path,roadId:row.roadId})
  map.roads.push({id:row.roadId,points:row.road,width:row.width})
  let under=0
  for(let n=1;n<row.path.length;n++){
   const a=row.path[n-1],b=row.path[n],num=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.05)
   for(let i=0;i<=num;i++){
    const x=a[0]+(b[0]-a[0])*i/num,z=a[1]+(b[1]-a[1])*i/num
    checks++
    assert.equal(region.floor(x,z),0)
    assert(!walls.obstructed(x,z,0,.65))
    ray.set(new T.Vector3(x,1,z),up)
    const hit=ray.intersectObject(scene)[0]
    if(hit){
     assert(Math.abs(hit.point.y-data.ceiling)<.001)
     assert(walls.obstructed(x,z,3.2,0))
     under++;covered++
    }
   }
  }
  assert(under>100)
 }
 await writeFile(new URL('./arcade/平面对照.json',import.meta.url),JSON.stringify({inferred:true,checks,covered,map},null,1))
 console.log('Test arcade only',checks,'samples',covered,'under roof',rows.map(r=>[r.id,r.meters,r.roadId]))
}
