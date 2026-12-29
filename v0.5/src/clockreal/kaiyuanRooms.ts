// Use the measured opening as a portal. The plaster returns, curtain rods,
// furniture and outer room shell are at different metric depths. All room
// parameters are stable per bay, including when viewed from across the street.
export const kaiyuanRooms=/* glsl */`
 vec3 kyInterior(vec2 aperture,vec2 centre,vec3 eye,float id,float seed,float rng,
                 bool shop,float px){
  vec2 halfSize=aperture*.5;
  vec2 slope=-eye.xy/max(.16,eye.z);
  float aa=clamp(.67*px,.004,.075);
  float side=.65+.53*fract(seed*31.1);
  vec2 lo=-halfSize-vec2(side,shop?.065:.64);
  vec2 hi=halfSize+vec2(side,.39);
  float depth=shop?4.2:2.62+1.08*rng;
  vec2 distances=(mix(hi-centre,centre-lo,step(slope,vec2(0.))))/max(vec2(.001),abs(slope));
  float travel=min(depth,min(distances.x,distances.y));
  vec2 point=clamp((centre+travel*slope-lo)/(hi-lo),vec2(0.),vec2(1.));
  float fog=travel/depth;
  float light=1.-.52*fog;
  vec2 tile=vec2(mod(id,4.),3.-floor(id*.25));
  vec3 interior=texture2D(qzRooms,(tile+.04+.92*point)*.25).rgb;
  if(travel<depth){
   if(distances.y<distances.x){
    vec2 roof=vec2(point.x,fog);
    interior=slope.y>0.?vec3(.32,.295,.254):vec3(.113,.076,.054);
    float trim=1.-smoothstep(.014,.044,min(point.x,1.-point.x));
    interior*=1.-.54*trim;
    if(slope.y>0.){
     float panel=qzBox(roof-vec2(.52,.54),vec2(.105,.077),.015);
     interior+=panel*vec3(.53,.5,.39);
     interior*=.61+.39*smoothstep(.01,.1,fog);
    }
   }else{
    vec2 wallUV=vec2(slope.x<0.?fog:1.-fog,point.y);
    interior=vec3(.271,.239,.208)*(.48+.52*smoothstep(.0,.26,min(point.y,1.-point.y)));
    // Picture frame and recess at the far edge of the side wall.
    vec2 picture=wallUV-vec2(.47,.62);
    interior=mix(interior,vec3(.054,.044,.033),qzBox(picture,vec2(.163,.116),.009));
    interior=mix(interior,vec3(.19,.224,.203),qzBox(picture,vec2(.147,.10),.008));
    interior*=1.-.49*qzBox(wallUV-vec2(.79,.379),vec2(.108,.37),.014);
   }
  }
  interior*=light*vec3(.92,.97,1.06);
  // Sill, low cabinet and a little foliage move against the back wall.
  float cut=.62+.81*fract(seed*13.6);
  if(travel>cut){
   vec2 q=centre+cut*slope;
   q.y+=halfSize.y;q.x+=aperture.x*(fract(seed*3.49)-.5);
   float chest=qzBox(q-vec2(.0,.028),vec2(.63,.217),aa);
   interior=mix(interior,vec3(.102,.078,.053),chest);
   interior+=vec3(.091,.083,.073)*qzBox(q-vec2(0.,.235),vec2(.66,.021),aa);
   if(rng>.39){
    float pot=qzBox(q-vec2(.26,.316),vec2(.091,.102),aa);
    float leaves=1.-smoothstep(.9,1.15,length((q-vec2(.272,.516))*vec2(5.7,6.4)));
    interior=mix(interior,vec3(.193,.104,.068),pot);
    interior=mix(interior,vec3(.043,.099,.036),leaves);
   }
  }
  vec2 uv=(centre+slope*.222)/aperture+.5;
  float roll=fract(seed*7.76);
  if(!shop){
   float left=.076+.32*fract(seed*6.07),right=.911-.26*fract(seed*24.4);
   if(roll<.18){left=.024;right=.98;}
   else if(roll>.838){left=.47;right=.51;}
   float fold=uv.x+.016*sin(uv.y*5.+rng*11.);
   float edge=min(fold-left,right-fold);
   float cloth=1.-smoothstep(-.013,.013,edge);
   float pleats=.83+.144*sin(fold*89.+seed*25.)+.093*sin(fold*143.);
   vec3 linen=rng<.16?vec3(.491,.291,.201):rng>.77?vec3(.479,.53,.542):vec3(.879,.762,.592);
   interior=mix(interior,linen*pleats*1.31,cloth*.93);
   interior*=.8+.2*smoothstep(.0,.155,1.-uv.y);
  }
  vec2 recess=halfSize-abs(centre+slope*.121);
  float lip=min(recess.x,recess.y);
  vec3 reveal=(recess.y<recess.x&&slope.y<0.?vec3(.49,.442,.357):vec3(.128,.118,.107));
  return mix(reveal,interior,smoothstep(-aa,aa,lip));
 }
`
