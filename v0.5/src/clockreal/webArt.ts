// Only included in web builds. The offline packer embeds the same files
// once, without URLs or independent network requests.
const files=import.meta.glob<string>('./art/*.{jpg,hdr,bin,glb}',{eager:true,query:'?url',import:'default'})
export async function readStreetArt(cache:Map<string,ArrayBuffer>){
 const pending=Object.entries(files)
 async function request(){
  while(pending.length){
   const [path,url]=pending.pop()!
   const response=await fetch(url)
   if(!response.ok)throw Error('写实街景素材读取失败 '+path)
   cache.set(path.slice(path.lastIndexOf('/')+1),await response.arrayBuffer())
  }
 }
 await Promise.all(Array.from({length:6},request))
}
