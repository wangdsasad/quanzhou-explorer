// Small gesture silhouettes read in the wheel even when the street is busy.
const icons:Record<string,string>={
 'jiahao-dj':'M16 11L8 14 11 5M16 11L23 16 19 19M2 22H12M21 22H30',
 'jiahao-freeze':'M16 11L10 8 6 4M16 11L22 14 25 9M1 10H6M3 16H8',
 'jiahao-shot':'M16 11L9 9 11 3M16 11L21 8 24 4M25 5a2.7 2.7 0 1 0 .1 0',
 'jiahao-fists':'M16 11L9 16 7 9M16 11L22 15 25 8M5 8H8M24 7H27',
 'jiahao-march':'M16 11L6 16M16 11L22 12 29 9',
 'jiahao-rain':'M16 11L9 10 3 5M16 11L24 10 29 5M5 16L4 20M28 16L27 20',
 'jiahao-medley':'M16 11L10 16 5 8M16 11L20 16 27 5M3 19H6M26 18H29',
 wave:'M16 11L9 14 5 7M16 11L22 15 25 20',
 hips:'M16 11L7 14 12 19M16 11L25 14 20 19',
 clap:'M16 11L9 16 16 14 23 16 16 11',
 cheer:'M16 11L9 9 5 3M16 11L23 9 27 3',
 stretch:'M16 11L10 7 12 2M16 11L22 7 20 2',
 fold:'M16 11L9 15 20 16M16 11L23 17 13 18',
 squat:'M16 11L8 17 14 19M16 11L24 17 19 19',
 dance:'M16 11L10 14 5 10M16 11L23 9 24 3',
 puppet:'M16 11L7 9 5 14M16 11L22 6 28 10',
 point:'M16 11L5 18M16 11H29',look:'M16 11L7 15 11 20M16 11L25 8 19 4'
}
export function icon(id:string){
 if(id==='duel')return '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 13V8a2 2 0 0 1 4 0v3-6a2 2 0 0 1 4 0v6-7a2 2 0 0 1 4 0v7-5a2 2 0 0 1 4 0v9l3-3q4-3 5 1l-8 11v5H8v-6l-4-6zm5 4 6-3m-2 9 3-5m9-13 2-2m0 5h3"/></svg>'
 const legs=id==='squat'||id==='sit'?'M16 21L9 20 8 28M16 21L23 20 24 28':
  ['dance','jiahao-march','jiahao-medley','jiahao-freeze','puppet','cheer'].includes(id)?'M16 20L13 29M16 20L23 22 27 18':'M16 20L10 29M16 20L22 29'
 return '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="5" r="3" stroke="none" fill="currentColor"/><path d="M16 11V20'+legs+(icons[id]??'M7 18L16 11 25 18')+'"/></svg>'
}
