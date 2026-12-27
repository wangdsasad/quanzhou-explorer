// Wide waterfront print for the shop. The foreground product is a separate canvas.
const light={
 car:{top:'#c02d56',mid:'#ff6747',low:'#ffca60',sun:'#fff7ac',rim:'#ffbb54',glare:'#ffec8c',
  cloud:'#ff9e58',haze:'#e66046',far:'#bb4056',hill:'#843553',water:'#ed634a',edge:'#fc7751',
  face:'#633051',stone:'#362345',ink:'#201a36',black:'#100f23'},
 bike:{top:'#10618a',mid:'#27bad0',low:'#aaf3db',sun:'#fffad3',rim:'#ffdd8e',glare:'#fffac0',
  cloud:'#99f3eb',haze:'#62c9cb',far:'#288fab',hill:'#186281',water:'#2bc0cf',edge:'#69f3db',
  face:'#166279',stone:'#193f5f',ink:'#0d253c',black:'#081527'},
 skin:{top:'#6b186d',mid:'#e74092',low:'#ff998d',sun:'#fff3c9',rim:'#ffba91',glare:'#ffbfc4',
  cloud:'#ff86b7',haze:'#c94990',far:'#982d77',hill:'#63296a',water:'#ed609e',edge:'#ff79ba',
  face:'#692967',stone:'#422058',ink:'#271642',black:'#130f29'},
 show:{top:'#090e35',mid:'#36216a',low:'#ad4c9a',sun:'#fffadc',rim:'#ffb968',glare:'#e58de6',
  cloud:'#74519d',haze:'#633687',far:'#472669',hill:'#36205b',water:'#7048a0',edge:'#fd7fad',
  face:'#492863',stone:'#2e1f54',ink:'#171839',black:'#080c23'}
}
type Kind=keyof typeof light
type Palette=(typeof light)[Kind]
const repeat=(n:number,draw:(i:number)=>string)=>Array.from({length:n},(_,i)=>draw(i)).join('')
const round=(x:number)=>Math.round(x*10)/10

// Five octagonal storeys, projecting eaves, arched niches and a ringed finial.
function pagoda(c:Palette){
 return `<g fill="${c.ink}">
 <path d="M-5 24L0 0 5 24H10L17 30H-17L-10 24Z"/>
 <path fill="${c.rim}" d="M0 0L5 24H10L17 30H12L8 26H2Z"/>
 ${repeat(5,i=>`<ellipse cy="${8+i*3.2}" rx="${3+i*.65}" ry="1.35"/>`)}
 ${repeat(5,i=>`<g transform="translate(0 ${29+i*27}) scale(${1+i*.069} 1)">
 <path d="M-18 12L-16 36H17L19 11Z"/>
 <path fill="${c.stone}" d="M-6 13H7V35H-6Z"/>
 <path fill="${c.face}" d="M7 13H17L16 33H7Z"/>
 <path fill="${c.rim}" d="M16 14L18 13 17 34H15Z"/>
 <path fill="${c.black}" d="M-2 28V22Q0 18 2 22V28ZM10 27V21Q11.5 17 13 21V26Z"/>
 <path d="M-26 13Q-12 11 -6 -2H6Q13 10 26 13L21 17H-21Z"/>
 <path fill="${c.face}" d="M3 -2H6Q13 10 26 13L12 12Z"/>
 <path fill="${c.stone}" d="M-20 12L-4 -2H2L7 13Z"/>
 <path fill="${c.black}" d="M-28 8Q-23 14 -10 11Q0 15 10 11Q22 14 28 8L22 17 0 19 -22 17Z"/>
 <path fill="${c.rim}" d="M5 -2H8Q20 14 28 8Q22 15 10 12L1 14 10 10 17 11Z"/>
 <path d="M-22 28H22L17 32H-17Z"/>
 <path fill="${c.edge}" d="M-3 28H22L19 30Z"/>
 </g>`)}
 <path d="M-24 169H24L31 180H-31Z"/>
 </g>`
}

// A southern Fujian swallowtail roof with glazed ridge tiles and pendant lanterns.
function roof(c:Palette){
 return `<g>
 <path fill="${c.ink}" d="M-74 52H76V125H-74Z"/>
 <path fill="${c.face}" d="M-69 67H38V117H-69Z"/>
 ${repeat(7,i=>`<path fill="${c.black}" d="M${-65+i*15} 71h11v45h-11z"/>`)}
 <path fill="${c.ink}" d="M-101 52Q-76 54 -58 22L-73 3Q-48 23 -19 21H26Q57 20 74 0L57 26Q78 51 98 46L80 65H-79Z"/>
 <path fill="${c.face}" d="M-58 21Q-13 32 53 23L72 51H-80Z"/>
 ${repeat(16,i=>`<path fill="${c.stone}" d="M${-55+7*i} 25l${-22+3*i} 29h-5z"/>`)}
 <path fill="${c.edge}" d="M-71 8Q-27 32 55 15L48 20Q-27 34 -63 16Z"/>
 <path fill="${c.ink}" d="M-108 40Q-80 63 -14 53H43Q85 55 102 35Q94 58 75 66H-83Z"/>
 <path fill="${c.rim}" d="M-108 40Q-78 59 4 53Q-80 63 -102 48ZM-71 8L-80 -8Q-55 21 -25 20Q-52 19 -68 10L-60 23L-78 11Z"/>
 <path fill="${c.ink}" d="M-74 15L-77 0Q-58 20 -25 21L-58 25 -85 9Z M37 21Q62 18 81 -9L74 12 87 5 59 28Z"/>
 ${[-58,49].map(x=>`<g transform="translate(${x} 65)"><path fill="${c.rim}" d="M-1 0H1V31H-1ZM-5 5H5V23H-5Z"/>
 <ellipse cy="14" rx="8" ry="8.8" fill="${c.edge}"/><ellipse cx="-2" cy="14" rx="3.7" ry="8" fill="${c.rim}"/></g>`).join('')}
 </g>`
}

// Tapered curved streaks, separated from their glowing tips. No SVG filters.
function bloom(cx:number,cy:number,r:number,outer:string,inner:string){
 const shower=(n:number,size:number,rotation:number)=>repeat(n,i=>{
  const a=(i+rotation)*2*Math.PI/n,d=size*(.75+.25*Math.sin(i*3.81)**2)
  const x=Math.cos(a)*d,y=Math.sin(a)*d,drop=d*.18
  const p=(t:number,s=0)=>round(x*t-s*Math.sin(a))+' '+round(y*t+drop*t*t+s*Math.cos(a))
  return `M${p(.14)}Q${p(.43,.94)} ${p(.82)}Q${p(.43,-.5)} ${p(.14)}M${p(.9)}L${p(.99,1)} ${p(1.05)} ${p(.99,-1)}Z`
 })
 return `<g transform="translate(${cx} ${cy})">
 <path fill="${outer}" d="${shower(53,r,0)}"/><path fill="${inner}" d="${shower(32,r*.67,.4)}"/>
 <path fill="#fff6c5" d="M-13 0L-2 -2 0 -12 2 -2 13 0 2 2 0 10 -2 2Z"/>
 </g>`
}

let sequence=0
export function panorama(kind:Kind):string{
 const c=light[kind],night=kind==='show',ns='qz-harbor-'+(++sequence)+'-'
 const paint=(id:string)=>`url(#${ns}${id})`
 const place=(id:string,x:number,y:number,scale:number)=>`<use href="#${ns}${id}" transform="translate(${x} ${y}) scale(${scale})"/>`
 const sunset=`<circle cx="807" cy="113" r="86" fill="${paint('sun')}"/>
 <path fill="${c.cloud}" d="M706 119H882L720 122ZM700 130H899L717 134ZM724 144H904L732 150Z" opacity=".57"/>`
 const sparks=night?
  `<path fill="#fff7d4" opacity=".9" d="${repeat(70,i=>{
   const x=458+Math.round(632*Math.sin(i*23.94)**2),y=5+(i*47)%125
   return `M${x} ${y}l1 2 -1 1 -1 -1Z`
  })}"/>
  ${bloom(666,58,75,'#ffd584','#fff9ca')}
  ${bloom(803,103,52,'#e59bff','#ffede5')}
  ${bloom(947,73,88,'#ff718d','#ffe197')}
  ${bloom(1065,27,35,'#7aefff','#fff9d6')}`:
  place('bird',667,56,.95)+place('bird',698,41,.66)+place('bird',649,74,.49)+
   place('bird',900,90,.68)+place('bird',928,75,.5)+place('bird',878,99,.41)

 return `<svg class="qz-panorama" viewBox="0 0 1100 340" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">
 <defs>
 <linearGradient id="${ns}sky" x2="0" y2="1">
 <stop stop-color="${c.top}"/><stop offset=".59" stop-color="${c.mid}"/><stop offset="1" stop-color="${c.low}"/>
 </linearGradient>
 <linearGradient id="${ns}sun" x2="0" y2="1">
 <stop stop-color="${c.sun}"/><stop offset="1" stop-color="${c.rim}"/>
 </linearGradient>
 <radialGradient id="${ns}halo">
 <stop stop-color="${c.glare}" stop-opacity="${night?.28:.95}"/><stop offset="1" stop-color="${c.glare}" stop-opacity="0"/>
 </radialGradient>
 <linearGradient id="${ns}tide" x2="0" y2="1">
 <stop stop-color="${c.water}"/><stop offset="1" stop-color="${c.stone}"/>
 </linearGradient>
 <linearGradient id="${ns}shade" gradientUnits="userSpaceOnUse" x1="195" y1="0" x2="587" y2="70">
 <stop stop-color="${c.black}"/><stop offset=".49" stop-color="${c.ink}" stop-opacity=".94"/>
 <stop offset=".72" stop-color="${c.ink}" stop-opacity=".52"/><stop offset="1" stop-color="${c.ink}" stop-opacity="0"/>
 </linearGradient>
 <g stroke="none" id="${ns}tower">${pagoda(c)}</g>
 <g stroke="none" id="${ns}roof">${roof(c)}</g>
 <path stroke="none" id="${ns}bird" fill="${c.ink}" d="M-17 -5Q-5 -7 1 0Q9 -9 19 -8Q8 -5 1 5Q-6 -3 -17 -5Z"/>
 </defs>
 <g stroke="none">
 <path fill="${paint('sky')}" d="M0 0H1100V220H0Z"/>
 <ellipse cx="807" cy="120" rx="310" ry="193" fill="${paint('halo')}"/>
 ${night?'':sunset}
 <g fill="${c.cloud}" opacity="${night?.21:.72}">
 <path d="M312 12L527 38 583 52 661 79 601 72 620 83 521 67 554 78 381 65ZM411 89L562 96 696 113 523 108Z"/>
 <path d="M1141 -10L913 39 972 34 912 53 977 46 862 76 1038 58 914 88 1100 61 1121 52Z"/>
 <path d="M828 106L1014 72 993 84 1100 69V96ZM475 19L573 26 653 44 584 34Z"/>
 </g>
 <path fill="${c.glare}" opacity=".68" d="M440 51L540 64 610 77 543 68ZM851 79L1019 45 972 59ZM599 102L745 106 671 111ZM893 42L1051 3 973 27Z"/>
 ${sparks}
 <path fill="${c.haze}" d="M260 104L362 122 420 109 482 126 525 118 566 137 601 142 667 116 701 128 717 127 743 144 789 150 845 130 882 133 930 101 966 110 1033 71 1100 86V213H260Z"/>
 <path fill="${c.far}" d="M290 102L396 119 428 141 479 126 548 172 591 150 653 142 675 153 707 157 758 177 815 162 837 151 879 150 914 140 962 120 1014 96 1100 119V211H290Z"/>
 <path fill="${c.hill}" d="M300 143L445 116 509 146 555 152 602 175 667 157 695 173 731 179 744 187 823 185 864 161 885 164 942 135 970 145 1016 121 1100 112V208H300Z"/>
 <path fill="${c.glare}" opacity=".49" d="M660 137L920 130 849 139ZM717 151L880 154 766 160ZM607 163H803L766 168Z"/>
 <path fill="${c.stone}" d="M358 201${repeat(64,i=>{
  const h=round(3+12*Math.sin(i*2.48)**4),w=7+i%5
  return `M${390+11*i} 204v-${h}h${w}v${h}Z`
 })}"/>
 <path fill="${paint('tide')}" d="M0 202H1100V290H0Z"/>
 <path fill="${c.rim}" d="M440 202H1100V204H440Z"/>
 <path fill="${c.glare}" opacity=".8" d="${repeat(27,i=>{
  const x=809+Math.sin(i*51)*(44+i*2.6),w=14+Math.sin(i*7.7)**2*62
  return `M${round(x-w/2)} ${206+i*2.8}h${round(w)}l-12 ${i%3+1}Z`
 })}"/>
 <path fill="${c.edge}" opacity=".67" d="M491 217H717L598 221ZM650 250H781L703 253ZM893 259H1000L919 262ZM836 267H968L854 272ZM576 274H768L661 278Z"/>
 <path fill="${c.stone}" d="M517 209H1100V214H517Z${repeat(17,i=>`M${532+i*35} 212h12l-2 5 -2 13h-5l-1 -13Z`)}"/>
 <path fill="${c.rim}" d="M524 207H1100V209H524Z"/>
 <path fill="${c.ink}" d="M0 139L298 114 392 151 462 150 517 174 563 177 624 188 692 204 726 217 652 226 548 227 602 279H0Z"/>
 ${place('tower',614,68,.79)}
 ${place('tower',513,20,1.08)}
 ${place('roof',580,149,.6)}
 ${place('roof',427,104,.97)}
 ${place('roof',989,138,.71)}
 ${place('roof',1073,77,1.14)}
 <path fill="${c.ink}" d="M0 188L494 193 526 210 542 214 587 225 618 232 648 270 696 282H0ZM912 244L958 222 972 194 1100 182V292H966L992 251Z"/>
 <path fill="${c.black}" d="M0 241L440 212 481 223 519 234 589 236 650 282H0ZM1008 247L1069 213 1100 211V292H965Z"/>
 <path fill="${c.black}" d="M0 280H1100V340H0Z"/>
 <path fill="${c.stone}" d="M0 283H1100V296L801 292 582 310 460 306 0 338ZM421 340L862 301 631 330ZM836 337L1100 310V325Z"/>
 <path fill="${c.edge}" d="M333 281H1100V284H333ZM346 316L589 298 476 310ZM828 332L1100 310V312Z"/>
 <path fill="${c.rim}" d="M430 331L697 302 514 326ZM442 292L668 285 539 291ZM952 299L1100 292V295Z"/>
 <path fill="${paint('shade')}" d="M0 0H1100V340H0Z"/>
 </g></svg>`
}
