// Export the project's own section profiles, before the hike renderer creates
// vegetation, terrain and materials. No DOM, camera or game session is needed.
import * as T from 'three'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {transform} from 'esbuild'
const source=await readFile('src/terrain/hikeLaojun.ts','utf8')
const between=(from,to)=>{
 const start=source.indexOf(from),end=source.indexOf(to,start)
 if(start<0||end<0)throw Error('Missing carving section '+from)
 return source.slice(start,end)
}
let body=between(' const pos:number[]',' // The original plinth')
const groups=['Ears curl out','Robe folded','The two hands','Forearm and','Folded leg','Short rectangular','Armrest:']
for(const marker of groups) body=body.replace(' // '+marker,' cuts.push([pos.length/3,index.length/3])\n // '+marker)
body=body.replace('near?levels:','near?Math.ceil(levels*1.5):')
         .replace('near?sides:max(8','near?Math.ceil(sides*1.4):max(8')
         .replace('levels*.52','levels*scale').replace('sides*.48','sides*scale')
         .replace('samples*.56','samples*scale')
const code=between('const {PI,cos','// County tiles')+
 '\nexport function profile(T,near,scale){const cuts=[[0,0]];\n'+body+
 '\ncuts.push([pos.length/3,index.length/3]);return {pos,index,rgb,cuts}}'
const built=await transform(code,{loader:'ts',format:'esm',target:'es2022'})
const {profile}=await import('data:text/javascript;base64,'+Buffer.from(built.code).toString('base64'))
const folder='../../workspace/泉州地标/export'
await mkdir(folder,{recursive:true})
for(const level of [0,1,2]){
 const {pos,index,rgb,cuts}=profile(T,level===0,level===2?.2:.59)
 const header=new Uint32Array([cuts.length,...cuts.flat()])
 const geometry=[header,new Float32Array(pos),new Float32Array(rgb),new Uint32Array(index)]
 await writeFile(folder+'/carving-'+level+'.bin',Buffer.concat(geometry.map(arr=>Buffer.from(arr.buffer))))
 console.log('石刻剖面',level,index.length/3,'triangles',cuts.length-1,'sections')
}
