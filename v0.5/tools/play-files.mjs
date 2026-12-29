import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

export function playFile(west=false){
 const preview=process.env.QZ_OFFLINE_PREVIEW
 return resolve(preview||(west?'tests/integration':'..'),west?'west100-v05.html':'网上泉州·百镇漫游.html')
}
export const playURL=(west=false,hash='')=>pathToFileURL(playFile(west)).href+hash
