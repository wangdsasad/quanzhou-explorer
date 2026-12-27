const icons={
 all:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 car:'M2 12l2-3 2-4a2 2 0 0 1 1.8-1h8.4A2 2 0 0 1 18 5l2 4 2 3v6h-2v2h-3v-2H7v2H4v-2H2zM2 8l2 1h16l2-1M5 13h2m10 0h2m-9 2h4',
 skin:'M3 9h12l2-2h4v10h-4l-2-2H6l-1 5H2l1-6zm5 0V6h5v3M6 12h3m6-3v6m3-7v8',
 show:'M12 9v2m0 4v3M7 13h2m6 0h2M5 6l4 4m6 6 4 4M5 20l4-4m6-6 4-4M3 3h.1M12 3h.1M21 3h.1M21 13h.1M3 13h.1M12 22h.1',
 prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',
 sort:'M8 5h13m-10 5h10m-7 5h7M5 5v15m-3-3 3 3 3-3',
 chevron:'M6 9l6 6 6-6',
 flag:'M5 21V4m0 1c6-5 9 4 16-1v10c-7 5-10-4-16 1',
 ticket:'M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4zM15 5v2m0 4v2m0 4v2',
 shop:'M4 11v9h16v-9M3 8l2-5h14l2 5v1a3 3 0 01-6 0 3 3 0 01-6 0 3 3 0 01-6 0zM9 20v-5h6v5M9 8l1-5m5 5-1-5',
 bag:'M9 6V5a3 3 0 016 0v1M5 18H3v-5h2m14 0h2v5h-2M10 6h4a5 5 0 015 5v9a1 1 0 01-1 1H6a1 1 0 01-1-1v-9a5 5 0 015-5zM8 18v-4h8v4M10 10h4',
 history:'M5 3h14v18l-3.5-2-3.5 2-3.5-2L5 21zM9 8h6m-6 4h6',
 close:'M5 5l14 14M5 19L19 5',
 star:'M12 2l3 6 6.8 1-5 4.9 1.2 6.9-6-3.3-6 3.3 1.2-6.9-5-4.9L9 8z',
 go:'M5 12h14m-6-6 6 6-6 6',
 done:'M4 13l5 5L20 6',
 money:'M3 6h15a2 2 0 012 2v12H5a2 2 0 01-2-2V6zm0 0a2 2 0 012-2l11-2v4m5 6h-6v4h6z',
 rotate:'M4 14a8 8 0 101-7L3 10m0-6v6h6',
 bike:'M5 19a4 4 0 110-8 4 4 0 010 8zm14 0a4 4 0 110-8 4 4 0 010 8zM5 15l4-7h6l-4 7H5m6 0L7 5H5m14 10L14 4h3',
 spark:'M12 3v4m0 10v4M3 12h4m10 0h4M6 6l3 3m6 6 3 3M6 18l3-3m6-6 3-3',
 soup:'M3 10h18M4 10q1 9 8 9t8-9M9 20h6m-4-13-1-2m5 3 4-6M6 7a3 3 0 016 0',
 plus:'M5 12h14M12 5v14',minus:'M5 12h14'
}
export const icon=(name:keyof typeof icons)=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[name]+'"/></svg>'
export const coin='<i class="qz-coin" aria-hidden="true"></i>'
// Interlocking C and wing, shaped like the upturned eaves of a local roof.
export const emblem=`<svg viewBox="0 0 64 48" aria-hidden="true" class="qz-mark">
 <g fill="currentColor" stroke="none"><path d="M5 9c14 3 20 2 28-3h25l-6 9H30L17 32h26l-7 9H8l-5-9 11-14z"/>
 <path d="M33 19h19l10-8-8 14H41l-3 4H25zM46 29h7L42 41h-4z"/></g></svg>`

// Decorative night sky on the three show tickets. The foreground is the game's model.
export function sky(id:string){
 const colors=id==='lotus'?['#ffe69a','#74ebff','#ffd482']:id==='portrait'?['#ffb89a','#fff4ae','#f2798f']:['#ffe387','#ff8469','#fff2b3']
 let rays=''
 for(const [cx,cy,r,i] of [[66,61,53,0],[311,48,47,1],[244,21,23,2],[366,95,20,0]]){
  for(let j=0;j<43;j++){
   const a=j*2.39996,d=r*(.52+.48*Math.sin(j*32.1)**2),x=Math.cos(a)*d,y=Math.sin(a)*d
   const line='M'+(cx+x*.22).toFixed(1)+' '+(cy+y*.22).toFixed(1)+'q'+(x*.51).toFixed(1)+' '+(y*.37-5).toFixed(1)+' '+(x*.78).toFixed(1)+' '+(y*.78+6).toFixed(1)
   rays+='<path d="'+line+'" stroke="'+colors[i]+'" opacity="'+(.39+j%6*.1)+'" stroke-dasharray="1 2 5 1 8 3 1 3"/>'
  }
 }
 return '<svg class="qz-rays" viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'+rays+'</svg>'
}
