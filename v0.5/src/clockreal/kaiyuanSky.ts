import * as T from 'three'

// Repeatable angular noise only breaks up the edge of the original HDR
// cloud layer. The sky and sun keep their coordinates when the eye moves.
export function skyDetail(){
 const side=128,noise=new Uint8Array(side*side)
 let n=1865
 for(let i=0;i<noise.length;i++){
  n=(Math.imul(1664525,n)+1013904223)>>>0
  noise[i]=n>>>24
 }
 const map=new T.DataTexture(noise,side,side,T.RedFormat)
 map.generateMipmaps=true;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
 map.wrapS=map.wrapT=T.RepeatWrapping;map.needsUpdate=true
 return map
}

export const kaiyuanSky=/* glsl */`
 if(kySun>.001&&d.y>-.013){
  vec2 kyUV=(d.xz/(.43+max(.0,d.y)))*vec2(.118,.186);
  mat2 kyTurn=mat2(.8,.6,-.6,.8);
  float wisps=texture2D(kyVapour,kyUV).r-.5;
  wisps+=.51*(texture2D(kyVapour,kyTurn*kyUV*2.138).r-.5);
  wisps+=.27*(texture2D(kyVapour,kyUV*4.76).r-.5);
  wisps+=.145*(texture2D(kyVapour,kyTurn*kyUV*10.7).r-.5);
  float sourceLuma=dot(photo,vec3(.255,.63,.115));
  float cloud=smoothstep(.268,.555,sourceLuma+.052*wisps);
  float streak=smoothstep(.205,.783,wisps+sourceLuma-.169)*.264;
  float sunAir=pow(max(0.,dot(d,realSun.xyz)),7.);
  vec3 tint=mix(vec3(.031,.141,.463),vec3(.399,.637,.94),exp(-5.19*max(0.,d.y)));
  tint+=sunAir*vec3(.037,.049,.059);
  vec3 vapor=mix(vec3(.68,.805,.99),vec3(1.61,1.63,1.66),smoothstep(.32,.69,sourceLuma+.18*wisps));
  vec3 air=mix(tint,vapor,cloud+(1.-cloud)*streak);
  sky=mix(sky,air,kySun*smoothstep(-.013,.105,d.y)*.86);
 }
`
