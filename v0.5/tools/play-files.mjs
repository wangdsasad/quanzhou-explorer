import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

export function playFile(west=false){
 const preview=process.env.QZ_OFFLINE_PREVIEW
 return resolve(preview||(west?'tests/integration':'..'),west?'west100-v05.html':'网上泉州·百镇漫游.html')
}
export const playURL=(west=false,hash='')=>pathToFileURL(playFile(west)).href+hash

// Exercise the real login buttons, including when a gameplay test reloads a save.
export async function enterGame(page){
 const home=page.locator('#wardrobe.welcome[open] #enterWorld')
 await home.waitFor({timeout:90000})
 const create=await home.locator('span').innerText()==='登录游戏'
 await home.click()
 if(create)await page.locator('#wardrobe.creating #applyCast').click()
 await page.locator('#wardrobe').waitFor({state:'hidden'})
}
