import * as T from 'three'

// Projection on the underside of the two tensile roofs. Reconstruct metres in
// the host building's axes so quantization, batching and LOD do not slide it.
export function canopyLights(mat:T.MeshStandardMaterial,model:T.Group,night:{value:number},seconds:{value:number}){
 const local=new T.Matrix4()
 model.updateWorldMatrix(true,false)
 local.copy(model.matrixWorld).invert()
 mat.onBeforeCompile=shader=>{
  shader.uniforms.qzArcLocal={value:local}
  shader.uniforms.qzDusk=night
  shader.uniforms.qzSkyTime=seconds
  shader.vertexShader='uniform mat4 qzArcLocal; varying vec2 qzUV;\n'+shader.vertexShader.replace(
   '#include <project_vertex>','#include <project_vertex>\n qzUV=(qzArcLocal*modelMatrix*vec4(transformed,1.)).xz;')
  shader.fragmentShader=projection+shader.fragmentShader.replace('#include <emissivemap_fragment>',
   '#include <emissivemap_fragment>\n diffuseColor.rgb*=.156; totalEmissiveRadiance+=seaLights(qzUV)*(.77+.69*qzDusk);')
 }
 mat.customProgramCacheKey=()=> 'qz-shishi-canopy'
}

const projection=`
uniform float qzDusk,qzSkyTime;
varying vec2 qzUV;
float seaHash(vec2 p){
 vec3 r=fract(vec3(p.xyx)*vec3(.1031,.0871,.1793));
 r+=dot(r,r.yzx+33.33);
 return fract((r.x+r.y)*r.z);
}
vec3 seaLights(vec2 uv){
 float t=qzSkyTime;
 float a=uv.y*.112+t*.37;
 float shore=uv.x+3.7*sin(a)+1.22*cos(.23*uv.y-t*.26);
 vec3 c=mix(vec3(.015,.018,.113),vec3(.007,.284,.39),.5+.5*cos(.238*shore-.26*t));
 c+=vec3(.226,.026,.297)*(.52+.48*sin(.33*shore-.103*uv.y));
 float foam=abs(shore-1.77*sin(a*1.43-.18*t));
 c+=vec3(.033,.386,.478)*exp(-.32*foam*foam);
 c+=vec3(.3,.719,.762)*exp(-3.61*foam);
 float silk=abs(shore-4.53-.77*cos(.094*uv.y+.395*t));
 c+=vec3(.738,.161,.113)*exp(-.94*silk);
 c+=vec3(.928,.756,.537)*exp(-8.77*silk);
 vec2 grid=vec2(uv.x*.612,(uv.y-1.08*t)*.618);
 float seed=seaHash(floor(grid));
 float spot=distance(fract(grid),vec2(.2+.581*seed,.32+.33*seed));
 c+=vec3(.638,.842,1.)*step(.645,seed)*(1.-smoothstep(.008,.078,spot))*(.67+.33*sin(1.13*t+seed*27.));
 return c;
}
`
