import {Euler} from 'three'
import type {TrafficGround} from '../traffic/render'
import {grade,relief,terrainY} from './height'

// Both axle and lateral slopes are measured in the road frame (+Z forward).
// Tilt the unit axes first so the wheels and scaled contact patch stay parallel.
const rotation=new Euler()
export const trafficGround:TrafficGround=relief?{
 height:terrainY,
 orient(pose,x,z,yaw){
  const pitch=-Math.atan(grade(x,z,yaw,1.1))
  const roll=Math.atan(grade(x,z,yaw+Math.PI/2,.75)*Math.cos(pitch))
  pose.makeRotationFromEuler(rotation.set(pitch,yaw,roll,'YXZ'))
 }
}:'flat'
