// Mirror the poured apron and drive boxes in src/quanzhouMuseum.ts.
// The tangent straight extends 14 cm beyond the first curved section.
export function museumApproaches(site){
  for(const s of [-1,1]){
    const x=s*36.99
    site(1,'quanzhou-'+s,[[x,103.6-65.08/2],[x,103.6+65.08/2]],7.7)
    const curve=t=>[s*(36.99-18*t*t-3.99*t*t*t),136+42*t-21*t*t]
    for(let j=0;j<16;j++)site(1,'quanzhou-'+s,[curve(j/16),curve((j+1)/16)],7.7-1.6*(j+.5)/16)
  }
  site(1,'quanzhou-return',[[-15,157],[15,157]],6.1)
  const front=(165.4+175.82)/2
  site(1,'quanzhou-gate',[[-72.75,front],[72.75,front]],175.82-165.4)
}
