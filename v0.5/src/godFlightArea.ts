import {corridors, newTowns, type Corridor} from '../expansion/world/streets'

// An entrance is a surveyed or estimated street location, not a boundary.
// Label it as nearby. Offshore and empty parts of the bounds get no town label.
const size=1500
const cells=new Map<number,Corridor[]>()
const estimated=new Set(newTowns.filter(r=>'townBasis' in r&&r.townBasis==='place').map(r=>r.district+'/'+r.town))
function key(i:number,j:number) {return i*65536+j}
function index() {
  for (const c of corridors) {
    const [x,z]=c.entry
    if (!Number.isFinite(x)||!Number.isFinite(z)) continue
    const id=key(Math.floor(x/size),Math.floor(z/size))
    const bucket=cells.get(id)
    if (bucket) bucket.push(c)
    else cells.set(id,[c])
  }
}

export function nearbyEntrance() {
  let lastX=Infinity,lastZ=Infinity,last=''
  return (x:number,z:number)=>{
    if (Math.hypot(lastX-x,lastZ-z)<24) return last
    if (!cells.size) index()
    const i=Math.floor(x/size),j=Math.floor(z/size)
    let next:Corridor|undefined,limit=size*size
    for (let a=i-1;a<=i+1;a++) for (let b=j-1;b<=j+1;b++) {
      for (const c of cells.get(key(a,b))??[]) {
        const d=(c.entry[0]-x)**2+(c.entry[1]-z)**2
        if (d<limit) {next=c;limit=d}
      }
    }
    lastX=x;lastZ=z
    const inferred=next&&estimated.has(next.district+'/'+next.town)
    last=next?[next.district,next.town+(inferred?'（归属推估）':''),next.name].filter(Boolean).join(' · '):''
    return last
  }
}
