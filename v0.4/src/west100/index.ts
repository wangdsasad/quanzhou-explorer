import {PI,sin,cos} from '../geometry'
import type {Tree} from '../streetscape/trees'

export {upperStoreys,envelope} from './houses'
export {bananaBed,pot,cascading} from '../streetscape/gardens'
export type {Tree}

const a=.15,m=87.63,v=.91
export const start={x:-m*cos(a)-v*sin(a),z:-m*sin(a)+v*cos(a),a:PI/2-a}
// Each original street tree still occupies one slot in the deterministic
// planting sequence, including the three at the clock tower approaches.
const layout:Record<number,[number,number,Tree['kind'],number]>={
 '-12.4':[-12.4,-32.9,'almond',.86],
 10.6:[10.6,29,'almond',.91],
 '-19.4':[-19.4,20.55,'plumeria',.78],
 73:[73,-5.9,'almond',.987],
 79.3:[79.3,-10.41,'plumeria',.757],
 85.1:[87.15,-5.38,'banyan',1.017],
 90.5:[89.34,-13.34,'plumeria',.571],
 99.9:[99.9,-3.92,'almond',.843],
 120.8:[120.8,-3.42,'almond',.924]
}
export function sunPatch(x:number,z:number){
 const u=-x*cos(a)-z*sin(a),v=z*cos(a)-x*sin(a)
 const pilot=Math.min((u-23.55)/13,(123.55-u)/13,(21-Math.abs(v))/9)
 const corner=.55*Math.min(1,(59-Math.hypot(u,v))/22)
 const t=Math.max(0,Math.min(1,Math.max(pilot,corner)))
 return t*t*(3-2*t)
}
export function planting(distance:number):Tree|undefined{
 const spec=layout[distance]
 if(!spec)return
 const [m,v,kind,s]=spec
 return {x:-m*cos(a)-v*sin(a),z:-m*sin(a)+v*cos(a),s,kind,seed:Math.round(distance*373)}
}
