// A little postcard for the station header. All art is inline for the offline game.
export const busIcon = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 19V6q0-3 7-3t7 3v13zM5 12h14M5 7h14M2 8v3m20-3v3M7 19v2m10-2v2M8 15.5h1m6 0h1"/></svg>'
const roof = (x:number,y:number,s:number)=>`<g transform="translate(${x} ${y}) scale(${s})">
  <path fill="#44867b" d="M0 0h58v35H0z"/>
  <path fill="#123f3c" d="M-6 -18Q2 -6 12 -7L22 -12H36L46 -7Q56 -6 64 -18L60 -6 66 -1Q58 2 44 -1H14Q3 2 -8 -1l6 -5z"/>
  <path stroke="#cbad79" fill="none" d="M-8 -2Q3 1 14 -2H44Q58 1 66 -2M-6 -18Q2 -6 12 -7L22 -12H36L46 -7Q56 -6 64 -18"/>
  <path fill="#1b514c" d="M4 34V10Q10 2 16 10V34M23 34V10Q29 2 35 10V34M42 34V10Q48 2 54 10V34"/>
</g>`
function pagoda(x:number,y:number,s:number){
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <path fill="#17443f" d="M0 -23l2 9v12h-4v-12z"/><path stroke="#dfc88d" d="M0 -24v10m-2 3h4m-5 4h6"/>
    ${Array.from({length:5},(_,i)=>`<g transform="translate(0 ${13*i}) scale(${.72+.09*i} 1)">
      <path fill="#77a495" d="M-12 0h24v14h-24z"/><path fill="#286459" d="M-12 0h7v14h-7zM5 0h7v14H5z"/>
      <path fill="#123f3c" d="M-2 12V5a2 2 0 0 1 4 0v7M-10 11V5h3v6m14 0V5h3v6"/>
      <path fill="#143f39" d="M-18 -4Q-13 0 -5 -6L0 -8 5 -6Q13 0 18 -4l-2 4q-16 2-32 0z"/>
      <path fill="none" stroke="#dfc88d" d="M-18 -4Q-13 0 -5 -6L0 -8 5 -6Q13 0 18 -4M-16 0q16 2 32 0"/>
    </g>`).join('')}
  </g>`
}

export const stationArt=`<svg class="bp-postcard" viewBox="0 0 440 120" aria-hidden="true" stroke="none">
  <circle fill="#efc478" cx="233" cy="48" r="33"/>
  <g stroke="#e9d79f" fill="none" opacity=".66">
    <path d="M157 32h35q-8-6 2-7 9 0 8 5h19m-46 6h34m120 1h39m-32-5h19q-1-5 6-5 8-1 8 5h15M84 53h45m-27-5h18"/>
  </g>
  <path fill="#316c62" d="M5 109Q66 77 110 73T214 63Q260 57 303 46T440 55V120H0z"/>
  <path fill="#285c52" d="M0 119Q84 94 180 74T318 69T440 82V120H0"/>
  ${pagoda(145,56,.72)}${pagoda(280,44,1)}
  <path fill="none" stroke="#164941" stroke-width="1.8" d="M217 40q5-1 8 3 1-5 7-5m-6-8q3-1 5 2 1-4 5-4"/>
  ${roof(110,93,.72)}${roof(179,86,1.03)}${roof(313,84,1.12)}${roof(393,90,.96)}
  <path fill="#123d36" d="M0 121Q90 95 162 98T440 100V120z"/>
  <path stroke="#c8b889" stroke-width="1.3" d="M104 112h141m100 0h85m-299-4h45m207 0h17"/>
  <g transform="translate(182 57)">
    <path d="M-20 30H-8m-23 5h19m-5 5h11" stroke="#f6d991"/>
    <path fill="#ce6343" stroke="#153e37" stroke-width="2" d="M4 9q0-5 7-5h106q9 0 11 9l4 31q0 7-7 7H7q-5 0-5-7z"/>
    <path fill="#e8c685" d="M3 12h124l3 21H3zM2 36h128v2H2z"/>
    ${Array.from({length:7},(_,i)=>`<path d="M${8+13*i} 31v-14q0-3 3-3h5q3 0 3 3v14z" fill="#184740"/><path d="M${9+13*i} 22h9" stroke="#61978c"/>`).join('')}
    <path fill="#153f3b" d="M102 14h8v33h-8zM113 31V14h10q3 0 3 3l1 14z"/>
    <path fill="#f8d892" d="M1 8Q8 3 20 3h90q13 0 19 5l-3 2H4z"/>
    <path fill="#9b3f2d" stroke="#153e37" d="M19 4l5-4h75l7 4z"/>
    <path fill="#f9dd97" d="M1 46h14v3H1zm28 0h54v3H29zm71 0h31v3h-31z"/>
    <circle cx="126" cy="41" r="3" fill="#fff1b5"/>
    ${[22,92].map(x=>`<circle cx="${x}" cy="49" r="8" fill="#0f312e"/><circle cx="${x}" cy="49" r="3.7" fill="#e7bf80"/><circle cx="${x}" cy="49" r="1.8" fill="#9b4c36"/>`).join('')}
  </g>
  <path d="M315 97l33-7v12l-32 0z" fill="#ffe7aa" opacity=".24"/>
</svg>`
