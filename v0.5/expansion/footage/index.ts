import lots from '../../src/footageLots.json'
import type {LotCorrection} from './catalog'
import {parseFootage,describeFootage} from './catalog'
export type {FootageVideo,FootageFrame,FootageStreet,FootageBuilding,FootageParam,FootageFile} from './catalog'
const files=import.meta.glob<string>('./[1][1-7].json',{eager:true,query:'?raw',import:'default'})
const data=parseFootage(files,lots as unknown as LotCorrection[])
export const footageVideos=[...data.videos.values()]
export const footageFrames=[...data.frames.values()]
export const footageStreets=[...data.streets.values()]
export const footageBuildings=[...data.buildings.values()]
export const footageProblems=data.problems
export const footageForBuilding=(id:string)=>data.buildings.get(id)
export const footageForStreet=(id:string)=>data.streets.get(id)
export const footageFrame=(id:string)=>data.frames.get(id)

export const footageInfo=(id:string)=>describeFootage(id,data.buildings.get(id),data.adjusted.get(id))
type DrawInfo={status:string,applied?:string[]}
export function footageFieldState(id:string,key:string){
 const api=(globalThis as typeof globalThis&{quanzhouFootage3D?:{building:(id:string)=>DrawInfo|undefined}}).quanzhouFootage3D
 const record=api?.building(id)
 if(record?.status==='drawn'&&record.applied?.includes(key))return '已绘制'
 if(record?.status==='not-streamed')return '近景尚未载入'
 return '待核 · 未应用'
}

type View={at:[number,number,number],target:[number,number,number]}
export function footageView(id:string){
 const api=(globalThis as typeof globalThis&{quanzhouFootage3D?:{camera:(id:string)=>View|undefined}}).quanzhouFootage3D
 const view=data.buildings.has(id)?api?.camera(id):undefined
 if(view&&[view.at,view.target].every(v=>v?.length===3&&v.every(Number.isFinite))&&view.at[1]>=1.5&&view.at[1]<=850)return view
}

export const footageCorrections=()=>structuredClone([...data.adjusted.values()])
