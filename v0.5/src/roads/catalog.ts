import index from './roadIndex.json'
import type {Tags} from './section'

const codes=atob(index.data)
export function roadTags(id:number):Tags|undefined{
 const i=(id-index.offset)*2
 if(i<0||i>=codes.length)return
 return index.table[codes.charCodeAt(i)+(codes.charCodeAt(i+1)<<8)]
}
