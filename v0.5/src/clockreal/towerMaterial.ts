import * as T from 'three'
import {tex} from './assets'
import {interiors,roomProjection} from './interiors'
import {bays} from './towerPlan'
import {localFinish} from './kaiyuanFinish'
import {kaiyuanRooms} from './kaiyuanRooms'
import {grainAtlas} from './kaiyuanGrain'

const vary=`
 varying vec4 vQzFace;
 varying vec4 vQzPlan;
 varying vec3 vQzWorld;
 varying vec3 vQzOut;
`
const shader=`
 uniform vec4 qzWeather;
 uniform sampler2D qzRooms,qzPlaster,qzSky;
 uniform samplerCube qzProbe;
 uniform vec3 qzProbeOrigin;
 struct QzWall{
  vec3 albedo;
  vec3 paneLight;
  vec2 bump;
  float pane;
  float metal;
  float rough;
 };
 float qzRand(vec2 p){
  vec3 a=fract(p.xyx*vec3(.1031,.11369,.13787));
  a+=dot(a,a.yzx+19.19);
  return fract((a.x+a.y)*a.z);
 }
 float qzLine(float dist,float halfWidth,float aa){
  return 1.-smoothstep(halfWidth-aa,halfWidth+aa,abs(dist));
 }
`+roomProjection+`
 vec3 qzReflection(vec3 eye,vec3 outward,float seed,float detail){
  vec3 r=reflect(-eye,outward);
  r.y+=.008*(seed-.5);
  vec2 pano=vec2(atan(r.z,r.x)*.159154943+.5,asin(clamp(r.y,-1.,1.))*.318309886+.5);
  vec3 sky=texture2D(qzSky,pano).rgb;
  sky=sky/(.82+sky);
  float day=qzWeather.x;
  sky*=mix(vec3(.033,.052,.096),vec3(.77,.91,1.04),day)*(1.-.28*qzWeather.y);
  sky*=.47+.53*smoothstep(-.21,.14,r.y);
  #ifdef KY_FACADE
   // Approximate the opposite wall and the ground plane in world space.
   // The reflection moves with the eye, while the probe itself stays put.
   vec3 off=vQzWorld-qzProbeOrigin;
   float high=smoothstep(-.03,.48,r.y);
   vec3 air=mix(vec3(.41,.55,.71),vec3(.107,.277,.598),high);
   float white=smoothstep(.36,.69,dot(sky,vec3(.23,.65,.12)));
   sky=mix(sky,mix(air,vec3(.892,.907,.949),white),day*(1.-qzWeather.y)*.55);
   float prox=qzWeather.w*detail*(1.-smoothstep(19.,53.,length(off)));
   if(prox>.01){
    float span=clamp((11.8-dot(off,outward))/max(.18,dot(r,outward)),10.,56.);
    if(r.y<-.022)span=min(span,max(2.,(off.y+3.)/(-r.y)));
    vec3 projected=normalize(off+r*span);
    vec3 local=textureLod(qzProbe,normalize(mix(projected,r,high*.74)),.43+smoothstep(8.,45.,length(off))*.98).rgb;
    local*=vec3(.95,1.,1.07);
    sky=mix(sky,local,prox*(.92-.4*high));
   }
  #else
  if(qzWeather.w>.5&&detail>.035){
   vec3 off=vQzWorld-qzProbeOrigin;
   float prox=1.-smoothstep(11.,46.,length(off));
   if(prox>.01){
    vec3 local=textureCube(qzProbe,normalize(r*34.+off),.75).rgb;
    sky=mix(sky,local*vec3(.87,.93,1.),prox*detail*.74);
   }
  }
  #endif
  return sky;
 }
 void qzFinish(vec3 paint,out QzWall q){
  // Initialize every field before the distant facade and roof fast paths.
  q=QzWall(paint,vec3(0.),vec2(0.),0.,0.,.79);
  vec2 p=vQzFace.xy;
  vec2 du=fwidth(p);
  float px=max(.002,max(du.x,du.y));
  float width=vQzFace.z;
  float h=abs(vQzFace.w);
  vec3 toEye=cameraPosition-vQzWorld;
  float distanceEye=max(.1,length(toEye));
  vec3 eye=toEye/distanceEye;
  float day=qzWeather.x;
  float rain=qzWeather.y;
  float farFade=1.-smoothstep(.49,1.72,px);
  float detail=(1.-smoothstep(.08,.35,px))*(1.-smoothstep(84.,222.-64.*qzWeather.z,distanceEye));
  float aa=clamp(px*.57,.007,.38);
  float seed=floor(vQzPlan.y+.5),base=vQzPlan.z,floorH=vQzPlan.w;
  int code=int(vQzPlan.x+.5),kind=code%8,family=code/8;
  bool tower=kind==3,retail=kind==4,hotel=kind==5,civic=kind==6,works=kind==7;
  bool house=kind<=2;
  vec2 uv=width<.1?vQzWorld.xz:p;
  // Resolve distant repeating bays as areas, without fetching room maps.
  if(width>.1&&(px>.79||distanceEye>525.-qzWeather.z*133.)){
   float cellWidth=width/max(1.,floor(width/qzBays[kind]+.5));
   vec2 phase=fract(vec2(p.x/cellWidth,(p.y-base)/floorH));
   vec2 extent=tower?vec2(.45,.386):vec2(.319,.277);
   float coverage=4.*extent.x*extent.y;
   float mask=qzBox(phase-.5,extent,clamp(px*.18,.045,.35));
   float pane=mix(coverage,mask,farFade);
   float groupId=mod(floor(p.x/cellWidth)+mod(seed,7.),4.);
   float trim=groupId<1.?.893:1.;
   q.albedo=mix(paint*trim,vec3(.079,.103,.117),pane);
   vec3 skyline=mix(vec3(.16,.093,.048),vec3(.074,.115,.149),day);
   float glow=step(.68,qzRand(floor(vec2(p.x/cellWidth,(p.y-base)/floorH))+seed*.121));
   q.paneLight=skyline*pane*mix(1.,mix(.31,2.36,glow),farFade*(1.-day));
   return;
  }
  float dirt=.0;
  if(detail>.001){
   vec3 grain=texture2D(qzPlaster,uv*vec2(.274,.245)).rgb;
   dirt=clamp((dot(grain,vec3(.31,.55,.14))-.2)*.64,-.13,.155)*detail;
  }
  if(width<.1){
   vec2 seams=abs(fract(uv/3.)-.5);
   float panel=smoothstep(.478,.498,max(seams.x,seams.y))*detail;
   q.albedo=paint*(.82+dirt-.146*panel);q.rough=.83-.22*rain;
   return;
  }
  bool entry=p.y<base;
  float floorId=entry?0.:1.+floor((p.y-base)/floorH);
  float unitH=entry?base:floorH;
  float y=entry?p.y:mod(p.y-base,floorH);
  float rhythm=qzBays[kind];
  float count=max(1.,floor(width/rhythm+.5));
  float stepX=width/count;
  float col=min(count-1.,floor(p.x/stepX));
  vec2 center=vec2(p.x-(col+.5)*stepX,y-unitH*.531);
  float wallSide=floor(dot(vQzOut.xz,vec2(31.8,54.3))+.5)*.1;
  vec2 roomNo=vec2(col+seed*.153+wallSide,floorId+mod(seed,87.));
  float rng=qzRand(roomNo),glazing=qzRand(roomNo+37.1);
  float edge=min(p.x,width-p.x);
  float across=p.x-width*.5;
  bool front=vQzFace.w>0.;
  bool stair=house&&!front&&mod(col+floor(mod(seed,5.)),4.)<1.;
  bool fin=house&&count>=4.&&mod(col+mod(seed,3.),4.)<1.;
  float wallLine=min(y,unitH-y);
  float rib=min(center.x+stepX*.5,stepX*.5-center.x);
  float rise=clamp(p.y/max(h,1.),0.,1.);
  vec3 stone=paint*(.94+dirt+.046*rise);
  vec3 trim=mix(vec3(.105,.093,.083),paint,.22);
  vec3 cream=mix(paint,vec3(.91,.87,.78),.43);
  if(tower)trim=vec3(.054,.078,.093);
  if(entry)stone=mix(stone,trim,house?.43:.55);
  else if(fin)stone=mix(stone,trim,.48);
  if(retail||civic||hotel||entry){
   vec2 grid=abs(fract(p/vec2(civic?1.66:1.22,.722))-.5);
   stone*=1.-.24*detail*smoothstep(.472,.497,max(grid.x,grid.y));
  }
  if(works)stone*=.89+.085*detail*cos(p.x*36.);
  float band=qzLine(wallLine,entry?.152:tower?.092:.083,aa);
  float pillar=qzLine(rib,civic?.31:hotel?.175:tower?.043:.105,aa);
  float bevel=qzLine(edge,tower?.122:.245,aa);
  float spandrel=qzLine(wallLine,tower?.38:.246,aa);
  stone=mix(stone,trim,spandrel*(tower?.79:.29));
  stone=mix(stone,cream,band*.69);
  stone=mix(stone,tower?vec3(.275,.324,.356):cream,max(bevel,pillar)*.78);
  stone*=1.-.28*qzLine(unitH-y,.239,aa)*farFade;
  stone*=1.-.18*(1.-smoothstep(.02,.74,p.y))-.083*rain;
  float winW=stepX*(tower?.914:hotel?.59:civic?.55:works?.73:retail?.72:kind==1?.681:.545);
  float winH=unitH*(tower?.768:hotel?.656:civic?.662:works?.338:retail?.51:kind==1?.594:.536);
  if(stair){winW*=.51;winH*=1.12;}
  if(family>0){
   // The same opening datum drives the projecting slabs and the window reveals.
   bool brick=family==3, horizontal=family==2;
   stone=paint*(.94+dirt+.035*rise);
   if(brick||family==5){
    vec2 course=p/(brick?vec2(.394,.122):vec2(.892,.316));
    course.x+=.5*mod(floor(course.y),2.);
    vec2 edgeMortar=abs(fract(course)-.5);
    float joint=max(smoothstep(.46,.50,edgeMortar.x),smoothstep(.426,.50,edgeMortar.y));
    stone*=1.+detail*(joint*(brick?.29:-.31)+.15*(qzRand(floor(course))-.5));
   }else if(family==6){
    float rib=smoothstep(.31,.5,abs(fract(p.x/.329)-.5));
    stone*=1.-.28*detail*rib;
    stone=mix(stone,trim,.42*qzLine(wallLine,.22,aa));
   }else if(family==7){
    stone=mix(stone,trim,.81*qzLine(wallLine,.134,aa));
    stone=mix(stone,cream,.58*qzLine(wallLine-.201,.083,aa));
   }else{
    float belt=qzLine(wallLine,horizontal?.345:.14,aa);
    stone=mix(stone,cream,belt*.72);
    if(!front)stone=mix(stone,trim,.29);
    if(horizontal&&front)stone=mix(stone,vec3(.065,.103,.12),qzLine(center.y,unitH*.338,aa)*.84);
   }
   if(entry){
    vec2 tile=abs(fract(p/vec2(1.12,.52))-.5);
    stone=mix(stone,vec3(.09,.078,.065),brick?.36:.62);
    stone*=1.-.27*smoothstep(.47,.50,max(tile.x,tile.y))*detail;
   }
   winW=stepX*(front?(brick?.46:horizontal?.847:.70):.39);
   winH=unitH*(brick?.524:horizontal?.64:.67);
   if(family==5){winW*=.628;winH*=.787;}
   if(family==6){winW=stepX*.786;winH=unitH*.334;}
   if(family==7){winW*=.781;winH*=.892;}
   if(!front&&mod(col,3.)<1.){winW*=.63;winH*=.48;center.y-=.26;}
  }
  if(works)center.y-=unitH*.155;
  bool door=entry&&front&&abs(across)<min(2.36,width*.29);
  #ifdef KY_FACADE
   // Reserve whole bays at the entrance, using the same centres as the
   // physical surrounds. Cutting a shutter at the door edge leaves a strip.
   if(family>=1&&family<=3&&entry&&front)
    door=abs((col+.5)*stepX-width*.5)<min(2.36,width*.29);
  #endif
  if(entry){
   winW*=house?.76:.83;
   winH*=house?.78:.89;
   if(door){
    winW=min(width*.47,works?4.2:3.26);winH=min(3.64,base*.787);
    center=vec2(across,p.y-winH*.5-.068);
   }
  }
  vec2 halfPane=vec2(winW,winH)*.5;
  float opening=qzBox(center,halfPane,aa);
  float surround=qzBox(center,halfPane+vec2(.101,.112),aa);
  float glass=qzBox(center,halfPane-vec2(.055,.064),aa);
  float reveal=qzBox(center-vec2(.061,-.105),halfPane+vec2(.13,.134),aa);
  float bars=qzLine(center.x,door?.047:.027,aa);
  if(!tower)bars=max(bars,qzLine(center.y-winH*.237,.024,aa));
  if(door&&house)bars=max(bars,qzLine(center.y+winH*.28,winH*.225,aa));
  bool shutter=entry&&house&&!door&&rng<.48;
  #ifdef KY_FACADE
   if(entry&&house&&front&&!door&&family==2)shutter=true;
  #endif
  if(shutter){
   // Opaque louvres / timber at street level. Never reflect the entire bay.
   glass=0.;
   trim*=.795+.152*detail*cos(y*53.);
  }
  if(works&&door)glass=0.;
  float allowed=smoothstep(.075,.21,edge)*smoothstep(.022,.12,h-p.y);
  glass*=allowed*(1.-bars);
  stone*=1.-.22*reveal*farFade;
  stone=mix(stone,mix(cream,trim,.38),surround*allowed*farFade);
  stone=mix(stone,trim,opening*allowed*farFade);
  float outer=1.-smoothstep(.0,.145,min(halfPane.x-abs(center.x),halfPane.y-abs(center.y)));
  float litRoom=smoothstep(hotel?.52:tower?.69:.61,hotel?.59:tower?.76:.685,rng);
  float curtain=step(.767,glazing);
  vec3 inside=mix(vec3(.085,.091,.095),vec3(.47,.416,.312),curtain);
  vec3 reflection=mix(vec3(.035,.048,.081),vec3(.31,.437,.54),day)*(.49+.31*rise);
  float facing=max(.0,dot(vQzOut,eye));
  if(glass>.001&&farFade>.004){
   if(detail>.004){
    vec3 tangent=vec3(vQzOut.z,0.,-vQzOut.x);
    vec3 viewLocal=vec3(dot(eye,tangent),eye.y,facing);
    vec2 coord=clamp(center/(2.*halfPane)+.5,vec2(.0),vec2(1.));
    float tile=floor(glazing*8.)+((tower||retail||civic||works)?8.:0.);
    vec3 room;
    #ifdef KY_FACADE
    if(distanceEye<72.&&px<.115){
     room=kyInterior(2.*halfPane,center,viewLocal,tile,glazing,rng,entry||retail||works,px);
     float fade=max(smoothstep(50.,72.,distanceEye),smoothstep(.082,.115,px));
     if(fade>.001)room=mix(room,qzRoom(coord,viewLocal,2.*halfPane,tile,glazing,tower||retail||civic||works),fade);
    }else
    #endif
     room=qzRoom(coord,viewLocal,2.*halfPane,tile,glazing,tower||retail||civic||works);
    inside=mix(inside,room,detail);
   }
   if(distanceEye<425.&&px<.68){
    vec3 env=qzReflection(eye,vQzOut,glazing,detail);
    reflection=mix(reflection,env,1.-smoothstep(260.,425.,distanceEye));
   }
  }
  vec3 lamp=mix(vec3(1.16,.704,.392),vec3(.79,.922,1.08),step(tower?.36:.815,glazing));
  float fresnel=pow(1.-clamp(facing,0.,1.),3.);
  float shine=(tower?.57:.261)+.31*fresnel+.066*rain;
  float lights=(1.-smoothstep(.08,.858,day))*(door?.89:litRoom)*(.64+.49*glazing);
  vec3 windowColor=reflection*shine*mix(vec3(.86,.953,1.),vec3(.625,.813,.922),glazing);
  float daylight=house&&!entry?mix(.124,.41,fract(glazing*12.37)):.163;
  windowColor+=inside*(.014+day*(tower?.079:daylight))+lamp*lights*(.146+.955*inside);
  windowColor*=1.-outer*.38*detail;
  // Integrate subpixel bays into their facade average at skyline distance.
  float area=clamp(winW*winH/(stepX*unitH),.0,.88);
  q.pane=mix(area,glass,farFade);
  vec3 avg=reflection*.336+vec3(.053,.041,.03)*(1.-day);
  q.paneLight=mix(avg,windowColor,farFade)*q.pane;
  q.albedo=mix(mix(paint*.86,stone,farFade),vec3(.024,.032,.037),q.pane);
  q.rough=mix(tower?.52:.813,tower?.169:.261,q.pane)-.061*rain;
  q.metal=clamp((tower?.32:.081)*pillar+.19*q.pane,.0,.62);
  vec2 lip=abs(abs(center)-halfPane);
  q.bump=sign(center)*vec2(qzLine(lip.x,.053,aa),qzLine(lip.y,.058,aa))*surround*.22*detail;
  // KY_FINISH
 }
`
export function towerMaterial(sky:T.Texture,probe:{value:T.CubeTexture|null},origin:{value:T.Vector3},local=false){
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.81,envMapIntensity:.28})
 const state=new T.Vector4(1,0,0,0),rooms=interiors()
 mat.name='城市建筑 · 立面、窗洞与室内'
 mat.customProgramCacheKey=()=>local?'qz-kaiyuan-weathering-2':'qz-tower-facade-v1'
 if(local)mat.name='开元 · 釉面砖与花岗岩'
 mat.onBeforeCompile=s=>{
  s.uniforms.qzWeather={value:state}
  s.uniforms.qzRooms={value:rooms};s.uniforms.qzSky={value:sky}
  s.uniforms.qzPlaster={value:tex('grey_plaster_Diffuse')}
  s.uniforms.qzProbe=probe;s.uniforms.qzProbeOrigin=origin
  if(local){
   s.uniforms.qzMineral={value:tex('asphalt_02_Diffuse')}
   s.uniforms.qzRelief={value:tex('grey_plaster_nor_gl')}
   s.uniforms.kyScrub={value:grainAtlas()}
  }
  s.vertexShader='attribute vec4 qzFace,qzPlan;\n'+vary+s.vertexShader
   .replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vQzFace=qzFace;vQzPlan=qzPlan;
    vQzWorld=(modelMatrix*vec4(position,1.)).xyz;
    vQzOut=normalize(mat3(modelMatrix)*normal);
   `)
  const rhythms='const float qzBays[8]=float[8]('+bays.map(v=>v.toFixed(3)).join(',')+');\n'
  const surface=local?'#define KY_FACADE\nuniform sampler2D qzMineral,qzRelief,kyScrub;\n'+
   shader.replace(' void qzFinish(',kaiyuanRooms+' void qzFinish(').replace('// KY_FINISH',localFinish):shader
  s.fragmentShader=vary+rhythms+surface+s.fragmentShader
   .replace('#include <color_fragment>',`
    #include <color_fragment>
    QzWall cladding;
    qzFinish(diffuseColor.rgb,cladding);
    diffuseColor.rgb=cladding.albedo;
   `)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=cladding.rough;')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=cladding.metal;')
   .replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    vec3 qzTangent=vec3(vQzOut.z,0.,-vQzOut.x);
    normal=normalize(normal+mat3(viewMatrix)*(qzTangent*cladding.bump.x+vec3(0.,cladding.bump.y,0.)));
   `)
   .replace('#include <opaque_fragment>',`
    outgoingLight+=cladding.paneLight;
    #include <opaque_fragment>`)
 }
 return {mat,state}
}
