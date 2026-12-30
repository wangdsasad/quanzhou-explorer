// Convert the repository's existing parameterised architectural survey into
// editable Blender components. No photographs or web textures are needed.
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {transform} from 'esbuild'
import * as G from '../../../museum/geometry.js'
import {buildMuseum} from '../../../museum/architecture.js'
const src=await readFile('src/mintaiReduced.ts','utf8')
const start=src.indexOf('const signs='),end=src.indexOf('function palette(')
const body=src.indexOf('function crown('),stop=src.indexOf('function grounds(')
if(start<0||end<=start||body<0||stop<=body)throw Error('Missing architectural section')
const code='export function reduced(G,mid){const {Batch,PI,TAU,sin,cos,unitUV}=G;\n'+src.slice(start,end)+src.slice(body,stop)+
 '\n const g=new Batch({add(){}},{}, "Museum");core(g,mid); for(const k of signs){entrance(g,k,mid); for (const s of signs){wing(g,s,k,mid);corner(g,s,k,mid)}}return g.buffers}'
const mod=await transform(code,{loader:'ts',format:'esm',target:'es2022'})
const {reduced}=await import('data:text/javascript;base64,'+Buffer.from(mod.code).toString('base64'))
const folder='../../workspace/泉州地标/export'
await mkdir(folder,{recursive:true})
const library={}
for(const name of ['carpet','plain','stone','brick','roof','pave','block','ornament','plaque','bronze','silver','window','lamp','metal','glass','tinted','light','paint','shadow'])library[name]={}
const source=buildMuseum({add(){}},library)
for(let level=0;level<3;level++){
 const batches=level?reduced(G,level===1):Object.fromEntries(source.children.map(mesh=>{
   const g=mesh.geometry
   return [mesh.name.split(' / ').at(-1),{p:g.attributes.position.array,rgb:g.attributes.color.array,i:g.index.array}]
 }))
 const meta=[],data=[]
 for(const [name,part] of Object.entries(batches)){
  if(!part.i.length||name==='plaque')continue
  meta.push({name,points:part.p.length/3,faces:part.i.length/3})
  data.push(new Float32Array(part.p),new Float32Array(part.rgb),new Uint32Array(part.i))
 }
 await writeFile(folder+'/mintai-'+level+'.json',JSON.stringify(meta))
 await writeFile(folder+'/mintai-'+level+'.bin',Buffer.concat(data.map(x=>Buffer.from(x.buffer))))
 console.log('主楼',level,meta.map(m=>m.name+'='+m.faces).join(' '))
}
