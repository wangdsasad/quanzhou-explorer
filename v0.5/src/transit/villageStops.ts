import {batch9Courts} from './batch9.ts'
import type {Pair} from '../geometry'
import type {Site} from './stationSites'

// 原有13个聚落参考点和第九批未接通公路的村居。只在本地生成
// 一处往返共用站和一段通向门楼的步道，不往道路图中接入未经核实的村际公路。
const references:[string,string,number,number,string?][]=[
 ['云山村','翔云镇',-42723.4794,-4130.1481],
 ['文山村','金淘镇',-24629.8175,-18892.8869],
 ['艺林村','金淘镇',-23118.0532,-18410.262],
 ['社二村','诗山镇',-33303.4957,-28191.6961],
 ['西上村','诗山镇',-29493.9305,-34367.0128],
 ['宫占村','码头镇',-25612.6411,-32443.6025],
 ['杏东村','码头镇',-26038.2384,-30881.3025],
 ['大坝村','码头镇',-23184.2213,-32930.1044],
 ['坑内村','码头镇',-24157.9531,-28052.3474],
 ['高塘村','罗东镇',-10374.3802,-29832.5321],
 ['水口村','梅山镇',-17949.0619,-23266.0865],
 ['南湖村','眉山乡',-24610.8258,-16321.5829],
 ['旗星村','向阳乡',-9754.5215,-41445.8804],
 ...batch9Courts
]
export const villageStops=new Map(references.map(([name,town,u,v,village=name],index)=>{
 const x=u-13,z=v-9,gate:Pair=[u,v]
 const path:Pair[]=[[x+2,z-2],[u,z-2],gate,[u,z+23]]
 return [name,{town,village,index,x,z,gate,path}] as const
}))

export const courtSites:Record<string,Site[]>=Object.fromEntries(
 [...villageStops].map(([name,{x,z}]):[string,Site[]]=>[name,[[x,z-5.25,0,5.25]]])
)
