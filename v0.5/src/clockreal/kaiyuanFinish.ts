import type {Pen} from '../geometry'
import {face,windowCount,type Tower} from './towerPlan'

// Primitive coordinates are metres along the wall, before terrain fitting.
// Analytically filter joints once they become narrower than a screen pixel.
export const localFinish=/* glsl */`
 if(detail>.001){
  bool brickWall=family==3;
  bool plinth=entry&&!brickWall;
  vec2 moduleSize=plinth?vec2(.93,.548):brickWall?vec2(.272,.085):vec2(.151,.105);
  vec2 course=p/moduleSize;
  if(brickWall)course.x+=.5*mod(floor(course.y),2.);
  vec2 phase=fract(course);
  vec2 joint=min(phase,1.-phase)*moduleSize;
  float gap=plinth?.007:brickWall?.0046:.0037;
  vec2 widthAA=max(du*.55,vec2(.0016));
  vec2 lines=clamp((gap+widthAA-joint)/(2.*widthAA),0.,1.)-
    clamp((widthAA-gap-joint)/(2.*widthAA),0.,1.);
  float joints=max(lines.x,lines.y)*(1.-smoothstep(.049,.163,px));
  float randomTile=qzRand(floor(course)+vec2(seed,17.))-.5;
  vec3 grains=texture2D(qzPlaster,p*.753).rgb;
  vec3 chip=texture2D(qzMineral,p*vec2(.765,.923)).rgb;
  float grit=dot(chip,vec3(.27,.63,.10));
  float mottle=clamp(5.3*(grit-.145),-.68,.81);
  // A fine, mip-filtered mineral pattern. A single world-grid hash gives
  // conspicuous square blocks at walking distance and shimmers in flight.
  vec2 fleckUV=mat2(.817,.576,-.576,.817)*p;
  vec2 relief=texture2D(qzRelief,p*.74).xy-.5;
  float salt=0.;
  if(plinth&&px<.055){
   float mineral=texture2D(qzMineral,fleckUV*1.54).g;
   float mica=texture2D(qzRelief,fleckUV*.467).x-.5;
   salt=clamp((mineral-grit)*2.6+mica*2.1+dot(relief,vec2(1.1,-.75)),-.53,.664);
  }
  float smear=texture2D(qzPlaster,p*vec2(1.17,.106)).g;
  float age=.38+clamp((smear-.18)*3.3,-.24,.43);
  float falloff=1.-smoothstep(.035,.14,px);
  // In wall metres. The local slope of a sill determines which corner
  // leaves a trail. Do not repeat a painted streak on every window.
  vec2 offset=vec2(fract(seed*.071),fract(wallSide*.71));
  vec3 pits=texture2D(kyScrub,fleckUV/10.21+offset).rgb;
  float pepper=(pits.r-.495)*falloff;
  float runoff=texture2D(qzPlaster,p*vec2(3.1,.34)+offset).r;
  float patches=texture2D(qzPlaster,p*vec2(.24,.17)+offset).r;
  float mottling=clamp(3.7*(patches-.22)+.94*(smear-.22),-.45,.56);
  float streak=clamp(.58+3.4*(runoff-.23)+.88*pepper,.065,1.);
  float down=-center.y-halfPane.y-.085;
  float corner=abs(center.x)-halfPane.x-.042+(runoff-.214)*.09;
  float trace=exp(-abs(corner)*14.)*(center.x<0.?rng:1.-rng);
  float beneath=1.-smoothstep(0.,.076,abs(center.x)-halfPane.x);
  float drip=smoothstep(-.035,.045,down)*(trace*1.63+.24*beneath)*
             exp(-max(0.,down)*(1.25+1.7*glazing))*streak*allowed;
  float apron=.32+.33*age+.36*mottling+.12*pepper;
  float baseWet=1.-smoothstep(.026,max(.1,apron),p.y);
  float crust=1.-smoothstep(.022,.099,abs(p.y-apron*.83));
  float ledge=exp(-max(0.,unitH-y)*4.6)*streak;
  float seamWear=clamp(joints*(.7+1.8*pepper+.64*mottling),0.,1.);
  float oxide=clamp((.23*ledge+.51*drip+.13*age*seamWear)*falloff+.37*baseWet,0.,.66);
  vec3 finish=plinth?vec3(.198,.164,.128):brickWall?
   mix(paint,vec3(.438,.109,.057),.52):mix(paint,vec3(.96,.799,.623),.69);
  float slab=(plinth?.31:brickWall?.41:.16)*randomTile*falloff;
  finish*=max(.28,1.+slab+(grains.r-.247)*.83+dirt*.85+mottle*(plinth?.91:.14)
    +salt*1.68*(1.-smoothstep(.019,.054,px)));
  if(brickWall)finish.g*=1.+randomTile*.176;
  finish=mix(finish,plinth?vec3(.027,.026,.022):brickWall?vec3(.55,.348,.236):vec3(.223,.191,.142),joints*.97);
  if(!entry){
   float lintel=(1.-smoothstep(.032,.11,wallLine))*.44;
   finish=mix(finish,brickWall?paint*.76:vec3(.836,.767,.665),lintel);
   finish*=1.-.18*exp(-14.*wallLine);
  }
  // A darker wet line, pale efflorescence above it and chips in stone.
  // Keep the mineral highlights off the glass and opaque metal doors.
  finish*=clamp(1.+mottling*.26+pepper*(plinth?1.03:brickWall?.67:.31),.47,1.65);
  if(plinth){
   float mica=smoothstep(.51,.79,pits.r)*falloff;
   finish+=vec3(.062,.053,.038)*mica;
   finish*=1.-.41*(1.-pits.g)*falloff;
  }
  finish*=1.-vec3(.89,1.,1.13)*oxide-.062*rain;
  finish=mix(finish,vec3(.483,.411,.304),.19*crust*streak*falloff);
  finish*=1.-.164*(1.-smoothstep(.01,.15,edge));
  vec2 outside=abs(center)-halfPane;
  float ao=(1.-smoothstep(.06,.249,max(outside.x,outside.y)));
  finish*=1.-.35*ao;
  float rimMask=surround*allowed;
  vec3 casing=plinth?vec3(.286,.253,.213):brickWall?vec3(.63,.507,.39):vec3(.528,.454,.369);
  finish=mix(finish,casing*(1.+dirt+.39*pepper-.49*oxide)*(.86+.13*sign(center.y)),rimMask);
  vec3 metalPaint=door?vec3(.089,.068,.053):vec3(.046,.045,.043);
  if(shutter){
   // Corrugated steel remains opaque. Only the sheet has flutes.
   float t=fract(p.y/.124);
   float ridge=(.39*smoothstep(.0,.26,t)-.92*smoothstep(.41,1.,t))*(1.-smoothstep(.032,.088,px));
   float patina=smoothstep(.51,.84,age+pepper*.54)*(.54*outer+.43*baseWet);
   metalPaint=mix(vec3(.18,.154,.125),vec3(.171,.079,.042),patina)*
    (1.+ridge+.17*mottle+.56*pepper-.3*outer-.31*ledge);
  }
  finish=mix(finish,metalPaint,opening*allowed);
  q.albedo=mix(q.albedo,mix(finish,vec3(.011,.017,.022),glass),detail);
  q.rough=mix(q.rough,mix((plinth?.775:.492)+.122*mottle+.165*oxide+.19*pepper,.186,glass)-.14*rain,detail);
  q.rough=clamp(q.rough,.12,.98);
  q.metal=mix(q.metal,mix(.024,.22,opening),detail);
  vec2 bevelGrain=relief*vec2(.38,-.38);
  q.bump+=(1.-surround)*detail*(bevelGrain*(plinth?1.14:.55)
   +sign(.5-phase)*lines*vec2(.146,.19)*falloff);
  // Look into dark rooms at normal incidence, catch reflected trees/sky
  // at grazing angles. The local probe is only read after six valid faces.
  float curtainShade=.85+.32*glazing;
  float grazing=pow(1.-clamp(facing,.0,1.),3.);
  float skyRatio=(.19+.59*grazing+.09*rng)*(entry?.67:1.);
  vec3 lowIron=mix(vec3(.732,.886,1.047),vec3(.889,.963,1.017),glazing);
  vec3 glassDay=reflection*skyRatio*lowIron
    +inside*(.141+.61*daylight)*curtainShade*(1.-.62*grazing);
  vec2 toEdge=halfPane-abs(center);
  float transmitted=smoothstep(.03,.21,min(toEdge.x,toEdge.y));
  glassDay*=mix(.58,1.,transmitted);
  glassDay+=vec3(.046,.055,.06)*qzLine(toEdge.y-.084,.013,aa);
  glassDay*=1.-.54*outer;
  glassDay*=1.-.24*exp(-abs(center.y-halfPane.y)*2.2);
  q.paneLight=mix(q.paneLight,glassDay*q.pane,day*detail);
 }
`

// Geometry follows the same family, taper, sill datum and bay count as
// towerMaterial. No extra planes in front of the glass or within doorways.
export function kaiyuanReveals(p:Pen,b:Tower){
 if(!b.district||b.existing||b.outline||![1,2,3].includes(b.finish??0))return
 const brick=b.finish===3,horizontal=b.finish===2
 for(let side=0;side<4;side++){
  const front=!(side%2)
  // Beyond the street-facing elevations, use the relief and reveals
  // already in the facade shader. Don't extrude a second frame on the rear.
  const a=b.a+side*Math.PI*.5
  const lateral=-.325*(b.x+217.7)-.946*(b.z+1266.6)
  const outward=.325*Math.sin(a)-.946*Math.cos(a)
  const rear=lateral*outward>0&&Math.abs(outward)>.63
  for(let row=0;row<Math.min(rear?1:front?8:6,b.rows);row++){
   const entry=row===0
   const y=entry?0:b.base+(row-1)*b.step,unit=entry?b.base:b.step
   const cut=y<b.shoulder-.01?0:y<b.top-.01?b.inset:b.inset*1.93
   const f=face(b,side,cut),n=windowCount(f.w,b.style),dx=f.w/n
   p.at(f.x,f.z,f.a)
   if(entry){
    p.box(0,.139,.031,f.w+.042,.274,.102,0x514d47)
    p.box(0,b.base-.097,.065,f.w+.147,.146,.19,0x70695d)
   }
   for(let i=0;i<n;i++){
    const x=(i+.5)*dx-f.w*.5
    if(entry&&front&&Math.abs(x)<Math.min(2.36,f.w*.29))continue
    const small=!front&&i%3===0
    const w=dx*(front?(brick?.46:horizontal?.847:.70):.39)*(small?.63:1)*(entry?.76:1)
    const h=unit*(brick?.524:horizontal?.64:.67)*(small?.48:1)*(entry?.78:1)
    const cy=y+unit*.531+(small?.26:0)
    const trim=entry?0x8a8175:brick?0xd6b496:0xddd1bc
    const metal=entry?0x4d4841:0x554d42
    for(const s of [-1,1]){
     p.box(x+s*(w*.5+.039),cy,.046,.078,h+.135,.116,trim)
     if(!rear&&row<4)p.box(x+s*(w*.5-.021),cy,.028,.046,h,.063,metal)
    }
    p.box(x,cy-h*.5-.047,.091,w+.217,.097,.235,trim)
    p.box(x,cy+h*.5+.044,.056,w+.194,.088,.143,trim)
    if(entry||!front||row>=6)continue
    p.box(x,cy,.032,.048,h,.076,metal)
    p.box(x,cy+h*.237,.041,w,.045,.08,metal)
    if(w>2.66)for(const s of [-1,1])p.box(x+s*w*.269,cy,.025,.032,h,.056,0x453e37)
   }
  }
 }
}
