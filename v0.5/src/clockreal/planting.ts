import type {Bounds} from '../geometry'
import type {TreeSite} from '../treeSites'

// A tile's soil, planters and collision blocks stay in the existing Pen.
// Its tree points are consumed once when the owning group is attached.
export const plantings=new WeakMap<Bounds,TreeSite[]>()
export function plantingList(solids:Bounds){
 const sites:TreeSite[]=[]
 plantings.set(solids,sites)
 return sites
}
