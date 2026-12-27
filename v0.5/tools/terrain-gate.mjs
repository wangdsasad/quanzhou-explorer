import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'

const root=fileURLToPath(new URL('../',import.meta.url))
const hash=data=>createHash('sha256').update(data).digest('hex')
const read=path=>readFileSync(resolve(root,path),'utf8').replace(/\r\n/g,'\n')
export function terrainStatus(){
 try{
  const m=JSON.parse(read('src/terrain/manifest.json'))
  if(hash(read('src/terrain/height.json').trimEnd())!==m.sha256)return 'height.json'
  for(const [file,digest] of Object.entries(m.files))
   if(hash(read('../'+file))!==digest)return file
  return ''
 }catch(e){return e.message}
}

// Never pair another map revision with stale terrain. A map-only build remains
// available, even for a checkout without generated terrain. Both launchers
// follow the same decision. Keep the existing scene checks independent.
export function terrainGate(){
 const id='\0qz-flat-surface'
 let reason=''
 return {
  name:'qz-terrain-pair',enforce:'pre',
  buildStart(){
   reason=terrainStatus()
   if(reason)this.warn('地形与地图未配对，使用同版平地图。请重新生成地形包。'+reason)
  },
  resolveId(source){if(reason&&source==='./height.json?raw')return id},
  load(source){if(source===id)return "export default ''"},
  generateBundle(){
   if(reason!==terrainStatus())this.error('地图或地形在构建过程中改变，请重新打包')
  }
 }
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
 const issue=terrainStatus()
 if(issue)throw Error('Terrain/map mismatch: '+issue)
 console.log('Terrain + map OK')
}
