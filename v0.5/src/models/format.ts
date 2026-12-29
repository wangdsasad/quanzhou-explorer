// This is a local subset of glTF. Inspect counts and embedded resources
// before GLTFLoader can allocate typed arrays or attempt to resolve URLs.
export const maxBytes=15*1024*1024
export function check(ok:unknown,why:string):asserts ok{
 if(!ok)throw Error(why)
}
const natural=(n:number,max:number)=>Number.isSafeInteger(n)&&n>=0&&n<=max
function pixels(data:DataView,mime:string){
 let w=0,h=0
 if(mime==='image/png'&&data.byteLength>=24&&data.getUint32(0)===0x89504e47&&data.getUint32(12)===0x49484452){
  w=data.getUint32(16);h=data.getUint32(20)
 }else if(mime==='image/jpeg'&&data.getUint16(0)===0xffd8){
  for(let i=2;i+9<=data.byteLength&&data.getUint8(i)===255;){
   const code=data.getUint8(i+1)
   if([192,193,194].includes(code)){h=data.getUint16(i+5);w=data.getUint16(i+7);break}
   const n=data.getUint16(i+2)
   if(n<2)break
   i+=2+n
  }
 }
 check(w&&h&&w<=2048&&h<=2048,'仅接受内嵌 PNG 或 JPEG，单边不超过 2048 像素')
 return w*h
}
type Primitive={indices?:number,attributes:Record<string,number>,targets?:unknown[],mode?:number}
type Manifest={
 asset:{version:string},extensionsUsed?:string[],scenes:{nodes:number[]}[],nodes:{children?:number[],mesh?:number,skin?:number}[],
 buffers:{byteLength:number}[],bufferViews:{buffer:number,byteLength:number,byteOffset?:number}[],
 accessors:{count:number,bufferView:number,sparse?:unknown}[],meshes:{primitives:Primitive[]}[],
 images?:{bufferView:number,mimeType:string}[],textures?:unknown[],materials?:unknown[],skins:{joints:number[]}[],
 animations?:unknown[],cameras?:unknown[]
}
export function inspectFile(buf:ArrayBuffer){
 check(buf.byteLength<=maxBytes,'文件超过 15 MB，请精简模型和贴图')
 const v=new DataView(buf),u=(i:number)=>v.getUint32(i,true)
 check(buf.byteLength>=32&&u(0)===0x46546c67&&u(4)===2&&u(8)===buf.byteLength&&u(16)===0x4e4f534a,'需要完整的二进制 glTF 2.0 文件（.glb）')
 const n=u(12),start=28+n
 check(n<=2*1024*1024&&start<buf.byteLength&&u(start-4)===0x004e4942&&u(start-8)+start===buf.byteLength,'请仅导出一个内嵌数据块，模型描述不超过 2 MB')
 const allowed=['KHR_materials_specular','KHR_materials_ior','KHR_texture_transform','KHR_materials_emissive_strength']
 const j:Manifest=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,n)),(key,value)=>{
  check(key!=='uri','发现外部文件或数据链接，请把图片和网格嵌入 GLB')
  if(key==='extensions')for(const ext of Object.keys(value))check(allowed.includes(ext),'不支持扩展 '+ext+'，请关闭压缩和附加特效')
  return value
 })
 check(j.asset?.version==='2.0'&&j.buffers?.length===1&&j.buffers[0].byteLength<=buf.byteLength-start,'需要单文件 glTF 2.0')
 check(!j.animations?.length&&!j.cameras?.length,'请关闭动画、灯光和摄像机导出，游戏会提供动作')
 check(j.scenes?.length===1&&j.nodes?.length<=256&&j.meshes?.length<=96,'仅支持一个场景、256 个节点和 96 个网格')
 check(j.skins?.length===1&&j.skins[0].joints.length<=100,'请使用一个骨架，最多 100 根骨骼')
 check((j.materials?.length??0)<=8&&(j.textures?.length??0)<=16&&(j.images?.length??0)<=16,'最多 8 种材质、16 张内嵌贴图')
 check(j.bufferViews.length<=2048&&j.accessors.length<=2048,'数据段过多，请合并网格')
 for(const b of j.bufferViews){
  check(b.buffer===0&&natural(b.byteOffset??0,buf.byteLength-start)&&natural(b.byteLength,buf.byteLength-start-(b.byteOffset??0)),'网格数据超出文件范围')
 }
 let total=0
 for(const img of j.images??[]){
  const b=j.bufferViews[img.bufferView]
  check(b,'贴图没有嵌入数据')
  total+=pixels(new DataView(buf,start+(b.byteOffset??0),b.byteLength),img.mimeType)
 }
 check(total<=8*1024*1024,'贴图总像素超过 8 兆，请降低分辨率')
 for(const a of j.accessors)check(!a.sparse&&j.bufferViews[a.bufferView]&&natural(a.count,240000),'网格数据缺失、过大或使用了稀疏存储')
 // Repeated instances count separately. A scene must be a tree.
 const seen=new Set<number>()
 let tris=0,draws=0,verts=0
 function visit(id:number,depth:number){
  check(depth<=64&&!seen.has(id)&&j.nodes[id],'场景层级重复、过深或缺少节点')
  seen.add(id)
  const node=j.nodes[id]
  if(node.mesh!==undefined){
   check(node.skin===0&&j.meshes[node.mesh],'每个网格都要绑定到同一个骨架')
   for(const p of j.meshes[node.mesh].primitives){
    check((p.mode??4)===4&&!p.targets?.length,'仅支持三角面，导出时请关闭形态键')
    const a=p.attributes,count=j.accessors[a.POSITION]?.count
    check(count&&a.JOINTS_0!==undefined&&a.WEIGHTS_0!==undefined&&!Object.keys(a).some(k=>/^(JOINTS|WEIGHTS)_(?!0$)/.test(k)),'每个顶点必须蒙皮，最多受 4 根骨骼影响')
    for(const index of Object.values(a))check(j.accessors[index]?.count===count,'顶点属性数量不一致')
    tris+=(p.indices===undefined?count:j.accessors[p.indices]?.count)/3
    verts+=count;draws++
   }
  }
  for(const child of node.children??[])visit(child,depth+1)
 }
 for(const id of j.scenes[0].nodes)visit(id,0)
 check(seen.size===j.nodes.length&&j.skins[0].joints.every(k=>seen.has(k)),'骨架和网格必须都在当前场景中')
 check(draws<=96&&verts<=240000&&natural(tris,80000)&&tris>0,'上限为 8 万三角面、24 万顶点和 96 个绘制批次')
 return {tris,draws,materials:j.materials?.length??0,pixels:total}
}
