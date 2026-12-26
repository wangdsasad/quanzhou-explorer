import {footageForBuilding,footageInfo} from '../expansion/footage'
export const station='fz-r2-b-63f06c04c6d820f4'
const values:Record<string,string>={flat:'平顶',pitched:'坡顶',minnan:'闽南式',band:'水平檐带',projecting:'外挑檐',parapet:'女儿墙',metal:'金属',wall:'实墙',shop:'商铺',brick:'砖',stone:'石材',tile:'瓦或贴砖',glass:'玻璃',paint:'涂料',arcade:'骑楼',wood:'木材',plaster:'抹灰',concrete:'混凝土',shutter:'卷帘',door:'单门',columns:'柱列',arc:'弧形',none:'无'}
export const footageName=(id:string,fallback?:string)=>footageForBuilding(id)?footageInfo(id).name:fallback??id
export const footageValue=(value:string):string=>values[value]??value
