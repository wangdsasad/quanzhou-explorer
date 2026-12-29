import {jiahao} from './jiahao'
import {frame as f,type Clip,type Frame,type Pose,type Vec} from './motion'

const pair=(x:number,y:number,z:number):Partial<Pose>=>({right:[-x,y,z],left:[x,y,z]})
const elbows=(x:number,y:number,z:number):Partial<Pose>=>({elbowR:[-x,y,z],elbowL:[x,y,z]})
const once=(id:string,name:string,end:number,...frames:Frame[]):Clip=>
 ({id,name,mode:'once',frames:[f(0),...frames,f(end,{feet:[0,0,frames.at(-1)?.pose.feet[2]??0]})]})
const hold=(id:string,name:string,...frames:Frame[]):Clip=>
 ({id,name,mode:'hold',frames:[f(0),...frames]})
const loop=(id:string,name:string,end:number,...frames:Frame[]):Clip=>
 ({id,name,mode:'loop',frames:[...frames,f(end,frames[0].pose)]})

const wave=(x:number,nod=0):Partial<Pose>=>({
 hip:[.046,.005,0],chest:[-.04,.16,(x+.41)*.32],head:[nod,-.22,-.1],
 right:[x,.765,.18],elbowR:[-1,-.84,-.25],left:[.26,-.085,.067],palms:[1,0,0]
})
const akimbo:Partial<Pose>={...pair(.19,.107,.094),...elbows(1,0,-.18),
 hip:[.068,.006,0],chest:[-.058,-.16,.09],head:[-.11,.2,-.065]}
const clap=(open:boolean):Partial<Pose>=>({
 ...pair(open?.295:.028,open?.397:.434,open?.38:.417),...elbows(.68,-1,-.12),
 hip:[0,open?.006:-.015,0],chest:[open?0:.068,.04,0],head:[open?-.062:.02,-.04,.03],
 palms:[0,1,0]
})
const yay=(up:number):Partial<Pose>=>({
 ...pair(.433,.888,.083),...elbows(.82,-.5,-.9),hip:[0,up,0],chest:[-.103,.02,-.047],
 head:[-.12,0,.078],footR:[-.026,up,.052],footL:[.031,up*1.37,-.104],feet:[.28,.48,0]
})
const dip:Partial<Pose>={...pair(.288,-.026,-.245),hip:[0,-.165,-.064],chest:[.37,0,0],head:[-.2,0,0]}
const stretch=(s:number):Partial<Pose>=>({
 ...pair(.134,.964,.08),...elbows(1,-.35,-.24),hip:[s*.04,.02,0],
 chest:[-.137,.105*s,s*.21],head:[-.19,-s*.093,s*.1]
})
const low:Partial<Pose>={hip:[0,-.455,-.156],chest:[.55,0,0],head:[-.48,.11,0],
 ...pair(.145,.096,.54),...elbows(.35,-1,.2)}
const shade=(s:number):Partial<Pose>=>({hip:[s*.047,.044,0],chest:[.07,.27*s,-.04*s],
 head:[-.141,.32*s,0],right:[-.1,.752,.282],elbowR:[-1,-.33,.04],left:[.212,.087,.079],
 elbowL:[1,-.2,-.42],footR:[0,.03,0],footL:[0,.03,0],feet:[.177,.177,0]})
const blush=(s:number):Partial<Pose>=>({...pair(.112,.626,.187),...elbows(.62,-1,.1),
 hip:[s*.038,-.036,0],chest:[.097,s*.22,s*.096],head:[.136,-s*.3,s*.09]})
const laugh=(v:number):Partial<Pose>=>({
 right:[-.033,.212,.269],left:[.082,.566,.234],hip:[.041,-.025-.053*v,0],
 chest:[.043+.34*v,-.12,.096],head:[-.33+.22*v,.16,.06]
})
const spin=(angle:number,lift:number):Partial<Pose>=>({
 ...pair(.704,.357,.14),hip:[-.055,-.026,0],chest:[.04,.17,.046],head:[-.08,.29,.04],
 footL:[.038,lift,-lift*.65],feet:[0,lift*1.8,angle]
})
function dance(s:number,high:boolean):Partial<Pose>{
 const up:Vec=[s*.5,.798,.174],down:Vec=[-s*.419,.142,.199]
 const toe:Vec=[-s*.077,high?.124:0,high?.056:0],flat:Vec=[0,0,0]
 return {hip:[s*(high?.105:.038),high?-.027:-.126,0],chest:[.073,s*.22,s*(high?.22:-.12)],
  head:[-.11,-s*.24,-s*.116],right:s<0?up:down,left:s<0?down:up,
  footR:s>0?toe:flat,footL:s>0?flat:toe,feet:[s>0&&high?.4:0,s<0&&high?.4:0,0]}
}
function strings(s:number):Partial<Pose>{
 const high:Vec=[s*.537,.475,.256],low:Vec=[-s*.443,.206,.327]
 const knee:Vec=[s*.073,.279,.189],flat:Vec=[0,0,0]
 return {hip:[-s*.08,-.067,0],chest:[.087,-s*.32,s*.174],head:[.19,s*.64,s*.265],
  right:s<0?high:low,left:s<0?low:high,...elbows(.47,.96,-.34),palms:[0,0,1],
  footR:s<0?knee:flat,footL:s>0?knee:flat,feet:[s<0?.65:0,s>0?.65:0,0]}
}
const hinge:Partial<Pose>={...pair(.534,.226,.222),...elbows(.67,.93,-.35),
 hip:[0,-.123,0],head:[.227,0,0],palms:[0,0,1]}

export const library:Clip[]=[
 once('wave','挥手',3.2,f(.3,{hip:[.042,0,0],chest:[0,.08,0],head:[-.037,-.2,-.07]}),
  f(.51,{right:[-.518,.337,.21],hip:[.046,-.018,0]}),
  f(.74,wave(-.54)),f(.99,wave(-.282)),f(1.24,wave(-.54)),f(1.49,wave(-.282)),
  f(1.74,wave(-.54)),f(1.99,wave(-.282)),f(2.24,wave(-.54)),f(2.48,wave(-.45,.17)),
  f(2.65,wave(-.45)),f(2.94,{right:[-.502,.28,.2]})),
 hold('hips','叉腰',f(.31,{...pair(.33,.018,.182),hip:[.035,-.016,0]}),f(.75,akimbo)),
 loop('clap','鼓掌',.68,f(0,clap(true)),f(.235,clap(false)),f(.285,clap(false))),
 once('cheer','欢呼',3,f(.38,dip),f(.58,{...pair(.427,.619,.33),hip:[0,.02,0]}),
  f(.82,yay(.222)),f(1.06,yay(.05)),f(1.21,{...dip,...pair(.54,.516,.213)}),
  f(1.65,{...yay(0),footR:[0,0,0],footL:[0,0,0],feet:[0,0,0]}),
  f(2.24,{...pair(.488,.851,.1),chest:[-.103,0,.08],head:[-.12,0,.078]}),
  f(2.62,{...pair(.66,.354,.18)})),
 once('stretch','伸懒腰',4,f(.47,{...pair(.436,.388,.293),head:[.19,0,0]}),
  f(1,stretch(0)),f(1.62,stretch(1)),f(2.65,stretch(-1)),f(3.08,stretch(0)),
  f(3.58,{...pair(.684,.39,.137)})),
 hold('fold','抱臂',f(.38,{...pair(.301,.255,.34)}),
  f(.9,{right:[.132,.359,.232],left:[-.128,.261,.298],...elbows(.87,-.82,.18),
   chest:[-.052,.23,-.067],hip:[-.062,0,0],head:[-.087,-.28,.054]})),
 hold('squat','蹲下',f(.38,{...pair(.288,.213,.345),hip:[0,-.152,-.08],chest:[.28,0,0],head:[-.19,0,0]}),f(.95,low)),
 loop('dance','踏步舞',2.16,f(0,dance(-1,false)),f(.28,dance(-1,true)),
  f(.54,dance(-1,false)),f(.81,{...pair(.254,.519,.347),hip:[0,-.062,0]}),
  f(1.08,dance(1,false)),f(1.36,dance(1,true)),f(1.62,dance(1,false)),
  f(1.89,{...pair(.393,.334,.286),hip:[0,-.062,0]})),
 once('bow','鞠躬',2,f(.35,{...pair(.213,-.067,.108),head:[.16,0,0]}),
  ...[.84,1.22].map(t=>f(t,{hip:[0,-.041,-.081],chest:[.87,0,0],head:[.158,0,0],...pair(.227,.067,.389)}))),
 hold('point','指向远方',f(.24,{head:[-.098,-.473,0],right:[-.289,.218,.319]}),
  f(.79,{hip:[-.048,0,0],chest:[.046,-.426,.048],head:[-.097,-.218,.03],right:[-.363,.535,.511],left:[.247,-.051,-.145]})),
 loop('look','遮阳远眺',4.2,f(0,shade(-1)),f(1.9,shade(1)),f(2.37,shade(1)),f(4,shade(-1))),
 hold('sit','坐下',f(.64,low),
  f(1.12,{hip:[0,-.617,-.329],chest:[.119,0,0],...pair(.405,.016,-.19),...elbows(.72,-.44,-.5)}),
  f(1.4,{hip:[0,-.715,-.38],chest:[-.19,0,0],head:[.18,.06,.02],...pair(.35,-.022,-.154),
   ...elbows(.65,.19,-1),footR:[-.04,.058,.164],footL:[.027,.034,.058],feet:[-.19,-.14,0]}),
  f(1.7,{hip:[0,-.759,-.41],chest:[-.34,0,0],head:[.29,.11,.046],...pair(.321,0,-.171),
   ...elbows(.54,.52,-1),footR:[-.058,.006,.248],footL:[.042,.004,.084],feet:[-.07,-.046,0]})),
 hold('think','思考',f(.32,{...pair(.232,.271,.322)}),
  f(.92,{hip:[-.052,0,0],chest:[.059,-.179,.05],head:[.046,.23,-.13],
   right:[-.047,.554,.192],elbowR:[-.42,-1,.65],left:[-.165,.346,.244],elbowL:[.68,-1,.24]})),
 once('shy','害羞',3,f(.41,{...pair(.272,.343,.293),head:[.12,0,0]}),
  f(.76,blush(-1)),f(1.39,blush(1)),f(2.18,blush(-1)),f(2.56,{...pair(.169,.36,.314)})),
 once('laugh','大笑',3,f(.44,laugh(0)),f(.8,laugh(1)),f(1.08,laugh(.32)),f(1.39,laugh(1)),
  f(1.66,laugh(.22)),f(1.93,laugh(.96)),f(2.21,laugh(.17)),f(2.57,laugh(.49))),
 once('twirl','转圈',3,f(.43,{...pair(.44,.166,.118),head:[0,.52,0],chest:[0,-.141,0]}),
  f(.76,spin(0,.159)),f(2.31,spin(Math.PI*2,.159)),
  f(2.6,{...pair(.563,.177,.09),feet:[0,0,Math.PI*2]})),
 loop('puppet','提线木偶舞',2.48,f(0,hinge),f(.33,strings(-1)),f(.74,strings(-1)),
  f(1.04,hinge),f(1.24,hinge),f(1.57,strings(1)),f(1.98,strings(1)),f(2.28,hinge)),
 ...jiahao
]
