import {frame as f,type Clip,type Frame,type Pose,type Vec} from './motion'

// Original gestures for the local rig. Arm coordinates follow the chest,
// while a planted foot always keeps its existing street contact.
type Key=Partial<Pose>
const closed:Vec=[1,1,0]
function loop(id:string,name:string,end:number,...keys:Frame[]):Clip{
 return {id:'jiahao-'+id,name:'嘉豪·'+name,mode:'loop',frames:[...keys,f(end,keys[0].pose)]}
}

// The hand at the ear stays put for a pair of scratches. Both hands visit
// the imaginary mixer on the offbeat before exchanging roles.
const mixer:Key={
 hip:[0,-.117,-.048],chest:[.298,0,0],head:[.23,0,0],
 right:[-.205,.185,.355],left:[.205,.185,.355],
 elbowR:[-.85,-.78,-.45],elbowL:[.85,-.78,-.45],palms:[0,0,.47]
}
function scratch(s:number,push:boolean):Key{
 const ear:Vec=[-s*.2,.645,.091]
 const deck:Vec=push?[s*.393,.287,.442]:[s*.104,.168,.27]
 return {
  hip:[s*(push?.099:.034),push?-.177:-.021,push?-.055:.006],
  chest:[push?.32:.067,-s*(push?.33:-.122),s*(push?.18:-.07)],
  head:[push?.308:-.16,s*(push?.115:-.305),s*.163],
  right:s<0?deck:ear,left:s>0?deck:ear,
  elbowR:[-1.24,-.68,-.17],elbowL:[1.24,-.68,-.17]
 }
}
// Snap the cueing arm skyward, then leave the hand in the air for a beat
// while the eyes lead the next scratch. Lift only the unweighted heel.
function drop(s:number):Key{
 const high:Vec=[-s*.5,.846,.14],low:Vec=[s*.156,.216,.426]
 return {
  hip:[s*.099,.009,0],chest:[-.095,s*.328,s*.218],head:[-.325,-s*.62,-s*.233],
  right:s>0?high:low,left:s<0?high:low,
  footR:s>0?[-.047,.107,-.101]:[0,0,0],footL:s<0?[.047,.107,-.101]:[0,0,0],
  feet:[s>0?.55:0,s<0?.55:0,0],palms:[s,0,0]
 }
}
function scratchPair(s:number,t:number){
 const peak=drop(s)
 return [
  f(t+.24,scratch(s,false)),f(t+.43,scratch(s,true)),f(t+.56,scratch(s,true)),
  f(t+.79,scratch(s,false)),f(t+.96,scratch(s,true)),
  f(t+1.15,{...scratch(s,true),hip:[s*.094,-.217,-.069],head:[-.19,-s*.327,.068]}),
  f(t+1.43,peak),f(t+1.57,{...peak,head:[-.109,s*.427,s*.091]}),
  f(t+1.78,{...mixer,chest:[.164,-s*.22,.01],head:[.047,s*.443,0]})
 ]
}
const dj=loop('dj','虚空打碟',3.84,
 f(0,mixer),...scratchPair(-1,0),f(1.92,mixer),...scratchPair(1,1.92))

const sprint:Key={
 hip:[.109,-.066,.079],chest:[.526,-.497,.118],head:[-.418,.694,-.159],
 right:[-.421,.31,-.443],left:[.209,.688,.366],
 elbowR:[-.72,-.81,-.96],elbowL:[.58,-.95,-.83],
 footR:[-.071,.448,.291],feet:[.787,0,0],fists:closed
}
const freeze:Clip={id:'jiahao-freeze',name:'嘉豪·时间定格',mode:'hold',frames:[
 f(0),f(.18,{hip:[-.068,-.072,.008],chest:[.132,.29,-.101],head:[-.082,-.558,.04],
  right:[-.186,.422,.348],left:[.34,.109,-.247],footL:[.03,.084,-.094],feet:[0,.38,0],fists:closed}),
 f(.37,{hip:[.044,-.23,-.101],chest:[.473,.238,.012],head:[-.25,-.27,0],
  right:[-.21,.33,.301],left:[.342,.133,-.327],fists:closed}),
 f(.52,{hip:[.09,-.119,.013],chest:[.377,-.124,.046],head:[-.41,.18,0],
  right:[-.392,.071,-.24],left:[.313,.392,.378],footR:[0,.236,.016],feet:[.67,0,0],fists:closed}),
 f(.68,{...sprint,hip:[.119,-.019,.088],head:[-.546,.316,.048]}),
 f(.8,{...sprint,head:[-.409,.844,-.184]}),f(.97,sprint)
]}

// Raise the imaginary ball before take-off. The shooting hand stays up
// through the landing and relaxes at the wrist as the gaze follows the arc.
const gather:Key={
 hip:[-.039,-.287,-.116],chest:[.416,.207,-.071],head:[-.631,-.203,.04],
 right:[-.124,.311,.342],left:[.115,.368,.348],
 elbowR:[-.51,-1,-.32],elbowL:[.99,-.69,-.08]
}
const aim:Key={
 hip:[-.021,-.071,-.023],chest:[.052,.104,-.045],head:[-.346,-.109,.018],
 right:[-.135,.699,.292],left:[.123,.742,.31],
 elbowR:[-.26,-1,.72],elbowL:[.91,-.54,.14]
}
const release:Key={
 chest:[-.124,.17,-.091],head:[-.391,-.113,.041],
 right:[-.11,.91,.244],left:[.412,.761,.292],
 elbowR:[-.32,-1,.55],elbowL:[.98,-.56,.043],palms:[0,0,.96]
}
const shot:Clip={id:'jiahao-shot',name:'嘉豪·空气三分',mode:'once',frames:[
 f(0),f(.31,{...gather,hip:[0,-.042,0],chest:[.07,.08,0],head:[-.203,-.096,0]}),
 f(.56,gather),f(.68,{...gather,head:[-.74,-.173,.024]}),f(.84,aim),
 f(1.09,{...release,hip:[0,.256,.013],footR:[-.029,.291,.038],footL:[.049,.407,-.166],feet:[.371,.87,0]}),
 f(1.33,{...release,hip:[0,.021,0],footR:[0,.033,0],footL:[0,.052,0],feet:[.171,.27,0]}),
 f(1.48,{...release,hip:[.018,-.194,-.079],chest:[.21,.187,.028],head:[-.637,-.161,.03],left:[.417,.394,.289]}),
 f(1.8,{...release,hip:[.057,.013,0],left:[.317,-.038,.15],palms:[0,0,.89]}),
 f(2.08,{...release,hip:[.057,.013,0],head:[-.077,-.144,.034],left:[.317,-.038,.15],palms:[0,0,.89]}),
 f(2.28,{...release,hip:[.055,-.053,0],head:[.086,.572,-.118],left:[.318,.066,.113]}),
 f(2.57,{hip:[-.084,.005,0],chest:[-.08,.357,-.212],right:[-.38,.696,.211],left:[.352,.254,-.124],
  head:[-.178,.18,.068],footL:[.049,.211,-.179],feet:[0,.689,0],fists:closed}),
 f(2.72,{hip:[-.052,-.038,0],right:[-.31,.285,.35],left:[.29,.066,.091],head:[.116,.392,.032],fists:closed}),f(3.08)
]}

// Two quick jabs, a shoulder roll and a slower rising punch on each side.
function box(s:number,reach:number,up=false):Key{
 const lead:Vec=[s*(.171+(up?.138:.096)*reach),.512+(up?.338:.028)*reach,.259+(up?.013:.242)*reach]
 const guard:Vec=[-s*.176,.584,.263]
 const step:Vec=[-s*.049,up?.182:.086,up?-.142:.079]
 const flat:Vec=[0,0,0]
 return {
  hip:[s*(.098-.189*reach),-.162+(up?.177:.099)*reach,-.035+.063*reach],
  chest:[.29-(up?.475:.093)*reach,s*(.271-.783*reach),s*(.205-.398*reach)],
  head:[-.21+(up?-.079:.113)*reach,s*(-.242+.653*reach),-s*.141],
  right:s<0?lead:guard,left:s>0?lead:guard,
  elbowR:[-.64,-1,-.137],elbowL:[.64,-1,-.137],fists:[1,1,reach*.88],
  footR:s>0&&!reach?step:flat,footL:s<0&&!reach?step:flat,
  feet:[s>0&&!reach?.39:0,s<0&&!reach?.39:0,0]
 }
}
function uppercut(s:number):Key{
 const punch=box(s,1,true)
 return {...punch,hip:[-s*.113,.011,.021],footR:s<0?[-.057,.162,-.141]:[0,0,0],
  footL:s>0?[.057,.162,-.141]:[0,0,0],feet:[s<0?.71:0,s>0?.71:0,0]}
}
const fists=loop('fists','摇摆碎拳',2.88,
 f(0,box(-1,0)),f(.16,box(-1,1)),f(.31,box(1,0)),f(.46,box(1,1)),
 f(.69,{...box(-1,0),hip:[-.092,-.247,-.073],right:[-.311,.207,.231]}),
 f(.94,uppercut(-1)),f(1.08,uppercut(-1)),f(1.26,box(-1,.48,true)),
 f(1.44,box(1,0)),f(1.6,box(1,1)),f(1.75,box(-1,0)),f(1.9,box(-1,1)),
 f(2.13,{...box(1,0),hip:[.092,-.247,-.073],left:[.311,.207,.231]}),
 f(2.38,uppercut(1)),f(2.52,uppercut(1)),f(2.7,box(1,.48,true)))

function marchStep(s:number,kick:boolean):Key{
 const lead:Vec=kick?[-s*.139,.562,.463]:[-s*.22,.17,.327]
 const trail:Vec=kick?[s*.312,.182,-.421]:[s*.291,.016,-.216]
 const shoe:Vec=kick?[s*.055,.242,.447]:[s*.028,.339,.132]
 const flat:Vec=[0,0,0]
 return {
  hip:[-s*.103,kick?.017:-.064,0],chest:[kick?-.144:.09,s*.243,-s*.071],head:[-.093,-s*.267,.054*s],
  right:s>0?lead:trail,left:s<0?lead:trail,
  footR:s<0?shoe:flat,footL:s>0?shoe:flat,
  feet:[s<0?(kick?-.29:.55):0,s>0?(kick?-.29:.55):0,0],fists:closed
 }
}
const stamp:Key={hip:[0,-.103,-.024],chest:[.121,0,0],head:[.077,0,0],fists:closed}
const march=loop('march','原地正步',1.6,
 f(0,stamp),f(.23,marchStep(-1,false)),f(.39,marchStep(-1,true)),
 f(.56,{...marchStep(-1,true),head:[-.027,.704,-.08]}),
 f(.7,{...marchStep(-1,false),footR:[-.025,.118,.179],feet:[.09,0,0]}),
 f(.8,stamp),f(1.03,marchStep(1,false)),f(1.19,marchStep(1,true)),
 f(1.36,{...marchStep(1,true),head:[-.027,-.704,.08]}),
 f(1.5,{...marchStep(1,false),footL:[.025,.118,.179],feet:[0,.09,0]}))

const rain:Clip={id:'jiahao-rain',name:'嘉豪·雨中张臂',mode:'once',frames:[
 f(0),f(.59,{head:[.21,-.46,.119],right:[-.319,.237,.343],elbowR:[-.66,-1,-.58]}),
 f(1.09,{head:[-.327,-.271,.12],chest:[-.041,-.102,.055],right:[-.355,.499,.392],left:[.379,.003,.156]}),
 f(1.42,{hip:[.074,-.197,-.078],head:[.339,-.251,.136],chest:[.353,-.341,.146],
  right:[.088,.451,.321],left:[-.118,.339,.279],elbowR:[-1,-.7,.2],elbowL:[1,-.7,.3]}),
 f(1.58,{hip:[.067,-.205,-.071],head:[-.165,-.428,.078],chest:[.339,-.301,.122],
  right:[-.083,.531,.366],left:[.081,.388,.346]}),
 f(1.97,{hip:[.093,.011,0],head:[-.562,.212,.171],chest:[-.196,-.41,.237],
  right:[-.54,.819,.108],left:[.704,.358,.047],footR:[-.072,.113,-.083],feet:[.435,0,0]}),
 f(2.23,{hip:[.07,-.007,0],head:[-.381,.441,.147],chest:[-.115,-.334,.085],right:[-.681,.544,.044],left:[.687,.417,-.034]}),
 f(2.77,{hip:[0,.068,0],head:[-.657,.156,-.045],chest:[-.246,.024,0],
  right:[-.631,.719,-.046],left:[.631,.719,-.046],footR:[0,.052,0],footL:[0,.052,0],feet:[.27,.27,0]}),
 f(3.17,{hip:[0,.049,0],head:[-.579,-.333,-.113],chest:[-.212,.062,0],
  right:[-.648,.676,-.062],left:[.648,.676,-.062],footR:[0,.031,0],footL:[0,.031,0],feet:[.16,.16,0]}),
 f(3.87,{hip:[-.092,.005,0],head:[-.354,-.102,-.216],chest:[-.102,.491,-.228],
  right:[-.701,.324,.037],left:[.558,.794,.146],footL:[.074,.118,-.046],feet:[0,.499,0]}),
 f(4.46,{hip:[-.039,-.087,-.026],head:[.147,.279,-.086],chest:[.128,.253,-.041],right:[-.531,.15,.187],left:[.517,.272,.231]}),
 f(4.76,{hip:[-.016,.006,0],head:[-.121,.172,-.059],chest:[-.063,.094,-.019],right:[-.348,.024,-.165],left:[.362,.057,-.109]}),
 f(5.23)
]}

// Keep the medley editable as ordinary keyframes, including the deliberate
// pause in the sprint pose. Short neutral beats separate the style changes.
const sequence:Frame[]=[]
function section(c:Clip,offset:number){
 for(const {at,pose} of c.frames)sequence.push(f(Math.round((offset+at)*100)/100,pose))
}
section(freeze,0)
sequence.push(f(1.73,sprint),f(2.07,{...mixer,hip:[.04,-.095,0],chest:[.205,0,0]}))
section(dj,2.35)
section(fists,6.63)
section(march,9.92)
section(shot,11.8)
section(rain,15.1)
const medley:Clip={id:'jiahao-medley',name:'嘉豪串烧',mode:'loop',frames:sequence}

export const jiahao:Clip[]=[dj,freeze,shot,fists,march,rain,medley]
