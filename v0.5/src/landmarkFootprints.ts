/**
 * These survey outlines are already represented by the hand-built models in
 * views.ts and landmarks.ts. Keep the rings for maps, source links and lot
 * deduplication. Only the fallback extrusions and their box colliders yield.
 * The two render paths (plain footprint and corridor facade) share these IDs.
 */
const owners = new Map([
 ['osm-way-294978293-p01-fz','泉州博物馆'],
 ['osm-way-294978292-p01-fz','中国闽台缘博物馆'],
 ['osm-way-329620573-p01-lc','开元寺 · 大雄宝殿'],
 ['osm-way-329620574-p01-lc','开元寺 · 甘露戒坛'],
 ['osm-way-329620575-p01-lc','开元寺 · 山门'],
 ['osm-way-904695151-p01-lc','开元寺 · 镇国塔'],
 ['osm-way-904695152-p01-lc','开元寺 · 仁寿塔']
])

export function landmarkForFootprint(id:string|undefined){
 return id ? owners.get(id) : undefined
}
