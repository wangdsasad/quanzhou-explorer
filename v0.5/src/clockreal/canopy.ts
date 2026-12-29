import * as T from 'three'

// All street, woodland and detail batches share these uniforms. Their shadow
// variants run the same vertex displacement, including on instanced cards.
const breeze={value:new T.Vector4()}
const sunRay={value:new T.Vector3()}
export function wind(active:boolean,day:number,rain:number,time:number,sun:T.Vector3){
 breeze.value.set(time,active?1:0,day,1+.73*rain)
 sunRay.value.copy(sun)
}
const deform=`
 #include <begin_vertex>
 mat4 treeFrame=modelMatrix;
 #ifdef USE_INSTANCING
  treeFrame=modelMatrix*instanceMatrix;
 #endif
 vec3 leafSite=(treeFrame*vec4(position,1.)).xyz;
 float high=1.;
 #ifdef QZ_TWIG
  high=smoothstep(.29,2.74,position.y);
 #endif
 float t=qzBreeze.x;
 float ripple=dot(leafSite.xz,vec2(.43,.22));
 float gust=sin(ripple-.94*t)+.49*sin(1.87*t+.7*leafSite.z+.42*leafSite.y);
 #ifdef QZ_SPRAY
  // A common wave travels through the grass first, then the branch tips.
  float wave=sin(dot(leafSite.xz,vec2(.91,.34))-t*1.47);
  gust=mix(gust,wave,.31);
  high=.35+.65*smoothstep(.5,.985,uv.y);
 #endif
 float tip=sin(3.51*t+dot(leafSite,vec3(2.7,3.1,1.5)));
 vec3 drift=vec3(.031*gust+.009*tip,.006*tip,.017*gust-.008*tip);
 vec3 localDrift=vec3(dot(drift,treeFrame[0].xyz),dot(drift,treeFrame[1].xyz),dot(drift,treeFrame[2].xyz));
 vec3 lengths=vec3(dot(treeFrame[0].xyz,treeFrame[0].xyz),dot(treeFrame[1].xyz,treeFrame[1].xyz),dot(treeFrame[2].xyz,treeFrame[2].xyz));
 transformed+=localDrift/max(lengths,vec3(.0001))*qzBreeze.y*qzBreeze.w*high;
 #ifdef QZ_TINT
  qzChlorophyll=vec2(.5+.5*sin(ripple*.73+.57*leafSite.y),.5+.5*sin(.26*leafSite.x-.39*leafSite.z+.57));
 #endif
`
const shaded=new WeakSet<T.Material>()
const depth=new WeakMap<T.Material,T.MeshDepthMaterial>()
const solidDepth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
function bend(m:T.Material,woody:boolean,lit:boolean){
 if(shaded.has(m))return
 shaded.add(m)
 const spray=m.userData.twigSprays===true
 const branch=spray?'#define QZ_SPRAY\n':woody?'#define QZ_TWIG\n':''
 const tint=lit?'#define QZ_TINT\nvarying vec2 qzChlorophyll;\n':''
 m.customProgramCacheKey=()=> 'qz-leaf-'+Number(woody)+'-'+Number(lit)+'-'+Number(spray)
 m.onBeforeCompile=s=>{
  s.uniforms.qzBreeze=breeze
  s.vertexShader=branch+tint+'uniform vec4 qzBreeze;\n'+s.vertexShader.replace('#include <begin_vertex>',deform)
  if(!lit)return
  s.uniforms.qzSun=sunRay
  s.fragmentShader=`
   #define QZ_LEAF
   uniform vec4 qzBreeze;
   uniform vec3 qzSun;
   varying vec2 qzChlorophyll;
   float qzTransmission=1.;
  `+s.fragmentShader
   .replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 leafTint=mix(vec3(.78,.88,.91),vec3(1.14,1.04,.81),qzChlorophyll.y);
    diffuseColor.rgb*=mix(vec3(1.),leafTint*(.86+.25*qzChlorophyll.x),qzBreeze.y);
   `)
   .replace('#include <opaque_fragment>',`
    vec3 rayToSun=normalize(mat3(viewMatrix)*qzSun);
    float thin=max(0.,-dot(normal,rayToSun));
    float toward=pow(max(.0,dot(normalize(-vViewPosition),rayToSun)),3.);
    float lightThrough=(.048+.25*thin+.22*toward)*(.14+.86*qzTransmission);
    outgoingLight+=diffuseColor.rgb*vec3(1.08,1.14,.54)*lightThrough*qzBreeze.y*qzBreeze.z/qzBreeze.w;
    #include <opaque_fragment>`)
 }
 m.needsUpdate=true
}

export function sway(mesh:T.Mesh,part:'cluster'|'leaf'|'branch'='cluster'){
 const m=mesh.material as T.MeshLambertMaterial|T.MeshStandardMaterial
 // The county also flags opaque building façades for casting shadows.
 if(part==='cluster'&&(!m.userData.leaves||!m.map||m.alphaTest<=0||m.side!==T.DoubleSide))return
 bend(m,part!=='cluster',part!=='branch')
 if(part==='cluster'){
  let shadow=depth.get(m)
  if(!shadow){
   shadow=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:m.map,alphaTest:m.alphaTest,side:T.DoubleSide})
   shadow.userData.twigSprays=m.userData.twigSprays
   bend(shadow,false,false);depth.set(m,shadow)
  }
  mesh.customDepthMaterial=shadow
 }else{
  bend(solidDepth,true,false);mesh.customDepthMaterial=solidDepth
 }
}
