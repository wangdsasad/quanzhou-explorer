// Original cut-paper waterfront behind the transparent character canvas.
export function print(){
 const copies=(n:number,fn:(i:number)=>string)=>Array.from({length:n},(_,i)=>fn(i)).join('')
 const roof=(x:number,y:number,h:number)=>`<g transform="translate(${x} ${y}) scale(${h})">
  <path fill="#e7b78b" d="M-61 0H61V57H-61Z"/>
  <path fill="#aa5844" d="M-66 2Q-48-3-37-16L-60-29Q-46-28-31-21H31Q46-28 60-29L37-16Q48-3 66 2Z"/>
  <path fill="#82473c" d="M-68 1Q-60 5-45 4H45Q60 5 68 1L65 9H-65Z"/>
  <path fill="#f6d4a7" d="M-56-6H56L62-3H-62Z"/>
  ${copies(5,i=>`<path fill="#935e4a" d="M${i*23-53} 54V24q7-15 14 0V54Z"/>`)}
 </g>`
 const tower=(x:number,y:number,scale:number)=>`<g transform="translate(${x} ${y}) scale(${scale})">
  <path fill="#617e70" d="M-46 2H46L26-182H-26ZM-8-198L0-254L8-198Z"/>
  ${copies(5,i=>`<g transform="translate(0 ${-i*37}) scale(${1-i*.085} 1)">
   <path fill="#91a18a" d="M-40 2V-33H40V2Z"/><path fill="#d7c69e" d="M-14 2V-33H14V2Z"/>
   <path fill="#485f56" d="M-6 0V-17Q0-29 6-17V0ZM19 0V-15Q23-22 27-17V0ZM-19 0V-15Q-23-22-27-17V0Z"/>
   <path fill="#577469" d="M-55-29Q-40-27-22-41H22Q40-27 55-29L48-22H-48Z"/>
   <path fill="#ebd9b3" d="M-45-22H45V-19H-45Z"/>
   </g>`)}
  <path fill="#526a5c" d="M-35-184Q-12-186 0-212Q12-186 35-184L30-180H-30Z"/>
  ${copies(4,i=>`<circle r="${6-i*.8}" cy="${-212-i*8}" fill="#5f7366"/>`)}
 </g>`
 const gull=(x:number,y:number,k:number)=>`<path transform="translate(${x} ${y}) scale(${k})" fill="#427166" d="M-22-5Q-8-5 0 1Q7-9 23-9Q10-6 0 6Q-9-1-22-5Z"/>`
 return `<svg viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
 <defs>
 <linearGradient id="qzSky" x2="0" y2="1"><stop stop-color="#c2dcd1"/><stop offset=".62" stop-color="#fcf1db"/><stop offset="1" stop-color="#f2debb"/></linearGradient>
 <linearGradient id="qzBay" x2="0" y2="1"><stop stop-color="#98bcac"/><stop offset="1" stop-color="#477f78"/></linearGradient>
 <linearGradient id="qzLight" x2="0" y2="1"><stop stop-color="#ef8a54"/><stop offset="1" stop-color="#ffc78d"/></linearGradient>
 </defs>
 <path fill="url(#qzSky)" d="M0 0H1200V800H0Z"/>
 <circle cx="887" cy="237" r="109" fill="url(#qzLight)"/>
 <g fill="#fff9e7" opacity=".75">
 <path d="M0 241H396L335 236Q317 222 277 228Q250 204 212 215Q160 185 114 219L0 225ZM687 229H1160Q1100 225 1070 215Q1014 190 980 215Q951 207 937 221L766 223Z"/>
 <path d="M-20 175H213L81 169Q42 143 13 167ZM741 278H1212V264H964L898 273ZM142 328H496L382 324Q336 296 312 319L248 320Z"/>
 </g>
 ${gull(707,184,1.02)}${gull(753,142,.66)}${gull(669,136,.45)}${gull(1009,307,.58)}
 <path fill="#acc5b3" d="M0 466L110 360L153 373L219 318Q269 340 344 396L421 367L486 411L635 418L743 357L806 383L888 349L931 355L1035 295L1075 310L1122 269L1200 302V560H0Z"/>
 <path fill="#82aa97" d="M0 390L61 383L98 403L165 377L208 405L282 411L341 456L409 451L507 477L777 452L864 419L917 423L994 371L1030 385L1097 344L1159 375L1200 360V588H0Z"/>
 ${tower(202,493,.93)}${tower(1020,489,.77)}
 <path fill="#56887c" d="M0 441Q44 390 138 456T272 444Q314 418 368 470T553 491H827Q886 458 912 462Q963 405 1006 463Q1087 407 1149 421L1200 398V587H0Z"/>
 ${copies(14,i=>roof(i*95-28,510+Math.sin(i*3)*23,.73+(i%4)*.075))}
 <path fill="#507e71" d="M0 540H1200V587H0Z"/>
 <path fill="url(#qzBay)" d="M0 556H1200V800H0Z"/>
 <g fill="#f4e4bb" opacity=".49">${copies(32,i=>`<rect x="${(i*157)%1190-20}" y="${562+(i*37)%223}" width="${32+(i*131)%141}" height="${1+i%3}" rx="2"/>`)}</g>
 <g transform="translate(975 618)"><path fill="#834536" d="M-65-4Q0 2 73-9L51 8H-48Z"/><path fill="#466055" d="M-2 0V-138H2V0Z"/><path fill="#e1ab78" d="M-7-129Q-67-82-60-15L-7-21Z"/><path fill="#bb6142" d="M7-106Q48-65 45-22L7-14Z"/><path fill="none" stroke="#925849" stroke-width="2" d="M-7-43L-60-38M-7-71L-49-63M-7-97L-34-90M7-40L44-45M7-66L36-70"/></g>
 <path fill="#386b61" d="M0 651Q80 642 207 711L414 800H0ZM1200 629Q1102 654 1002 739L804 800H1200Z"/>
 ${roof(49,686,2.25)}${roof(264,761,1.86)}${roof(1175,737,2.85)}
 </svg>`
}
