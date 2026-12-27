import * as T from 'three'
import {makeHand} from './festivalHands'
import {makeToy} from './festivalToys'
import {makeShow} from './festivalShows'
import {makeGatling} from './festivalGatling'
import {makeSpinner} from './festivalSpinners'
import {makeTraditional} from './festivalTraditional'
import {makeDuo} from './festivalDuo'
import {makeWhip} from './festivalWhip'
import {makeWire} from './festivalWire'
import {makeSenko} from './festivalSenko'
import {makePeacock} from './festivalPeacock'
import {makeDaisy} from './festivalDaisy'
import {makeDragonEgg} from './festivalDragonEgg'
import {makeThreeMinutes} from './festivalThreeMinutes'
import {isHand,isLandscape,firstClassic,type FestivalToy} from './festivalTypes'

export const pieces=[
 ['玫瑰花束','八朵花蕊先后喷出玫红色焰，细金屑从花束四周飘落。','举花'],
 ['黄金拨浪鼓','左右鼓轮先后反向转动，金色火星从鼓边甩出。','摇鼓'],
 ['星球棒棒糖','糖球中心吐出银花，转环两侧轮流喷出变色火珠。','转动'],
 ['摇滚烟花吉他','琴头喷出长长的金银火束，音孔用橘红短焰应和，末段一起喷发。','扫弦'],
 ['双龙戏珠','两只龙口先后点燃，两束火流交叉，从金红烧到银白。','抬手'],
 ['如来神掌','五个指尖逐个点燃，金色喷花从三股展成一片扇面。','抬掌'],
 ['彩虹螺旋糖','三股彩珠沿糖盘边缘旋转，越转越快，最后爆出碎金。','旋转'],
 ['金雨花剑','剑尖先冒白烟、喷银花，护手两侧随后点亮，三股金雨向前洒落。','抬高'],
 ['星光拍立得','两次快门闪光伴着银金花雨，第二次为你留下一张游戏快照。',''],
 ['梦幻独角兽','独角先喷出一柱银花，双翼交替斜喷，最后三束齐放。',''],
 ['簪花精灵','簪花轮流喷出红焰和金丝，亮珠在高处裂成一朵朵小花。',''],
 ['燕尾红砖厝','四角屋檐向外喷金，燕尾脊中央升起红珠和银花。',''],
 ['旋转木马','木马在灯下起伏，底盘先贴地扫出旋花，再从篷顶喷出火泉。',''],
 ['泡泡小恐龙','头顶喷银白爆花，双爪洒金雨。嘴边的泡泡可以点击或走近戳破。',''],
 ['动感足球','球壳贴地旋转喷花，弹跳几次后喷出一阵白亮的爆花。',''],
 ['黄金向日葵','花盘竖直旋转，火星沿花瓣边缘向外甩出，落地后逐渐熄灭。',''],
 ['打怪兽大冒险','两边的怪兽靶轮流弹起，点中靶子会炸开一簇金花。',''],
 ['银河瀑布','两段横索依次点亮，细密的银丝垂落成帘，落地溅起点点余火。',''],
 ['彩虹星空森林','七管喷泉依次点燃，彩色火珠升到高处，散开如树冠。',''],
 ['海上金莲','莲花底座逐层打开，花瓣斜喷金红火束，花心升起一柱金雨。',''],
 ['加特林','六筒转动，银白火线接连冲出，红绿亮珠照亮沿途的烟气，在远处噼啪散成碎银。','抬高'],
 ['金银喷泉','金色火雨从红纸锥顶涌起，渐渐转成一蓬银白的碎花。',''],
 ['地老鼠','小纸筒贴着地面打转，忽左忽右地窜动，身后甩出一串金火星。',''],
 ['大地红','一长串红鞭炮从一头噼啪响到另一头，白烟散去，地上落满红纸屑。',''],
 ['小蜜蜂','黄纸翅膀在地上越转越快，带着一束细火旋上夜空。',''],
 ['锦绣牡丹','九发礼花接连升空，红、金色的星点向四面绽开，圆圆一朵，转瞬隐去。',''],
 ['双手大呲花','两支纸筒一前一后亮起。一侧是暖金碎火，另一侧泛起红光，银星落下后留下两缕烟。','展臂'],
 ['小神鞭','三根细纸鞭错开噼啪作响，橙金碎火一阵阵迸开，纸杆从顶端逐渐烧短。','轻摆'],
 ['金色电光花','亮点沿铁丝慢慢往下走，飞出去的金星在半空里又分出几根细针。','画圈'],
 ['线香花火','纸捻下悬着一颗橘红火珠。几根细针渐渐分成一簇簇松叶，最后火珠坠落，余光熄灭。','轻提'],
 ['孔雀开屏','正中先亮起一柱银花，左右两对金花依次斜喷，金丝在扇面两侧弯弯垂下。',''],
 ['小彩菊','小纸饼贴着地面飞转。火星从红转绿，转慢时又甩出一圈细金砂。',''],
 ['龙蛋','一颗红箔小球先冒出细细的火苗，紧接着几阵碎星在离地不高的地方噼啪迸开。',''],
 ['三分钟喷花','方盒先喷银花，火势稍低时跳出红绿亮珠，末段转成金雨和碎响。游戏里浓缩为 16 秒。','']
] as const
const handheld=[makeDuo,makeWhip,makeWire,makeSenko]
const ground=[makePeacock,makeDaisy,makeDragonEgg,makeThreeMinutes]
export const groupName=(i:number)=>isHand(i)?'手持':isLandscape(i)?'景观':'地面'
export const inCollection=(i:number,key:string)=>key==='全部'||(key==='经典'?i>=firstClassic:groupName(i)===key)
export function createPiece(id:number):FestivalToy{
 const toy=id>=31?ground[id-31]():id>=27?handheld[id-27]():id<=8?makeHand(id):id<=14?makeToy(id):id<=20?makeShow(id):
  id===21?makeGatling():id===23||id===25?makeSpinner(id):makeTraditional(id)
 toy.model.name=pieces[id-1][0]
 toy.model.traverse(o=>{o.castShadow=false;o.receiveShadow=false})
 return toy
}
// Geometry is per build; Pen paint materials are shared across models and scenes.
export function releasePiece(toy:FestivalToy){
 toy.model.removeFromParent()
 const seen=new Set<T.BufferGeometry>()
 toy.model.traverse(o=>{
  if(o instanceof T.InstancedMesh)o.dispose()
  if(o instanceof T.Mesh&&!seen.has(o.geometry)){
   seen.add(o.geometry);o.geometry.dispose()
  }
 })
}
