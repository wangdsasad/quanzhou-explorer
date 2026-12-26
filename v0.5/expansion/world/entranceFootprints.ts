import type {House,Pair} from '../../src/geometry'
import originals from './entranceFootprints.json'

// Each row is [base lot index, OSM source, unmodified House, projected exterior].
// Match the entire lot rather than assuming a stable order after mergeArea.
// The same ring drives both extrusion and collision via county.trimmedLots.
const shapes=new Map<string,Pair[]>()
for(const [, ,lot,ring] of originals as [number,string,House,Pair[]][])
 shapes.set(lot.join(','),ring)

export function entranceParts(lot:House):Pair[][]|undefined{
 const ring=shapes.get(lot.join(','))
 return ring?[ring]:undefined
}
