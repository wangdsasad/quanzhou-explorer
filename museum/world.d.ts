import type { Object3D, Scene } from 'three'
import type { Reflector } from 'three/addons/objects/Reflector.js'
import type { Catalog } from './geometry.js'

export function atmosphere(scene:Scene,shadowSize?:number):void
export function town(parent:Object3D,materials:Catalog):void
export function reflectingPool(parent:Object3D):Reflector
