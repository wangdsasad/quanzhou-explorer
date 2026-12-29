
// Reuse the existing land-use and grass masks. The hardscape and grass share
// one depth surface, so the 100 m treatment never covers a curb or a doorway.
export const kaiyuanLand=/* glsl */`
 if(grassControl.y>0.&&ld<119.){
  vec2 station=kyRoad(land.xz);
  float mask=kyEdge(station)*(1.-smoothstep(74.,117.,ld));
  if(mask>.001){
   vec3 fibre=texture2D(grassLitter,land.xz*.52).rgb;
   vec3 fleck=texture2D(grassLitter,land.zx*.843).rgb;
   vec3 patina=texture2D(qzDirt,land.xz*.31).rgb;
   float soft=smoothstep(.012,.042,diffuseColor.g-diffuseColor.r);
   vec3 wear=texture2D(kyWear,station/5.74).rgb;
   float grain=texture2D(qzPaving,station/3.7).g;
   float stain=texture2D(qzDirt,land.xz/7.83).r;
   float macroTone=texture2D(qzDirt,land.zx/1.87).r;
   float tone=smoothstep(-.28,.53,(macroTone-.225)*3.3+(stain-.23)*2.6);
   vec3 grassBase=mix(vec3(.056,.093,.026),vec3(.237,.228,.077),tone);
   grassBase*=clamp(-.18+1.57*fibre+.77*fleck,vec3(.22),vec3(1.64));
   float closeup=1.-smoothstep(9.,29.,ld);
   grassBase*=1.+((wear.r-.5)*.76+(patina.r-.21)*1.47)*closeup;
   vec3 paver=1.14*kyStone(station,ld,wear,(grain-.268)*1.05+(patina.g-.239)*1.8+(stain-.245)*.54);
   vec3 toneBase=mix(paver,grassBase,soft);
   float occlusion=texture2D(kyCanopy,(land.xz+vec2(300.,1312.))/128.).r;
   float litter=smoothstep(.21,.64,wear.b)*closeup;
   toneBase=mix(toneBase,vec3(.379,.229,.065),litter*(.065+.65*occlusion+.235*soft));
   toneBase*=1.-min(.94,occlusion*1.17)*vec3(1.,.96,.87);
   diffuseColor.rgb=mix(diffuseColor.rgb,toneBase*(1.-.17*landWet),mask*.972);
  }
 }
`
export const kaiyuanStreets=/* glsl */`
 vec2 kyPos=kyRoad(streetPos.xz);
 float kyGain=kyEdge(kyPos)*(1.-smoothstep(42.,96.,rangeToEye));
 if(kyGain>.001&&abs(qzType)>.05){
  vec2 scaled=kyPos*.31;
  float roughPatch=texture2D(macroRoad,scaled*.17).g-.161;
  if(qzType>0.){
   float dust=1.-smoothstep(.0,.36,gutter);
   vec2 gravel=mat2(.91,-.41,.41,.91)*streetPos.xz;
   float fleck=kyHash(floor(gravel*49.));
   float mm=1.-smoothstep(.44,1.65,max(fwidth(gravel.x),fwidth(gravel.y))*34.);
   vec3 stoneGrit=vec3(mix(.48,fleck,mm),texture2D(scars,gravel/vec2(21.,10.5)).r,
                        smoothstep(.85,.99,fleck)*mm);
   float chip=texture2D(bitumen,scaled*1.63).g;
   float ripple=texture2D(bitumenNormal,gravel*.82).x-.5;
   float closeup=1.-smoothstep(12.,39.,rangeToEye);
   float mineral=dot(diffuseColor.rgb,vec3(.25,.62,.13));
   vec3 tarmac=mix(vec3(.096,.103,.115),vec3(mineral),.52);
   tarmac*=clamp(.56+1.71*chip+1.5*roughPatch+((stoneGrit.r-.48)*1.39+1.52*ripple)*closeup,.31,1.72);
   tarmac*=.89-dust*.19-.145*rut-.22*repair-.26*wetness;
   tarmac*=1.-.75*closeup*(1.-stoneGrit.g);
   tarmac+=vec3(.076,.043,.013)*dust*stoneGrit.b*closeup;
   diffuseColor.rgb=mix(diffuseColor.rgb,tarmac,kyGain);
   qzRelief+=.22*kyGain;
   qzPolish-=kyGain*.04;
  }else{
   float patches=texture2D(setts,kyPos/3.35).g;
   diffuseColor.rgb*=1.+kyGain*(.54*roughPatch+.65*(patches-.235));
  }
 }
`

export const kaiyuanCurb=/* glsl */`
 vec2 kyStrip=kyRoad(streetPos.xz);
 float kyBand=kyEdge(kyStrip)*(1.-smoothstep(.157,.23,abs(abs(kyStrip.y)-3.095)));
 if(kyBand>.002&&vColor.r>.32&&vColor.r<.68&&vColor.g>.31&&vColor.b>.24){
  float key=kyStrip.x*1.134;
  float piece=kyHash(vec2(floor(key),sign(kyStrip.y)));
  float seam=abs(fract(key+.5)-.5);
  float width=clamp(fwidth(key)*.5,.001,.041);
  float joint=1.-smoothstep(.006-width,.006+width,seam);
  float chip=texture2D(kyWear,vec2(key*.27,kyStrip.y+streetPos.y)*.75).r-.5;
  vec3 kerb=vec3(.321,.301,.272)*(.78+.28*piece+chip*.85);
  kerb*=1.-.66*joint*(1.-smoothstep(.02,.073,width));
  diffuseColor.rgb=mix(diffuseColor.rgb,kerb,kyBand);
 }
`
