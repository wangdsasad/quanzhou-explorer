import {wetPaving,rain} from './rain'
import * as T from 'three'

// Keep the scene fully dynamic. The depth pass adds contact shadows around
// feet, arches and eaves using only geometry visible to the current camera.
export function viewPass(renderer:T.WebGLRenderer,scene:T.Scene,cam:T.PerspectiveCamera,weather?:ReturnType<typeof rain>){
 const res=new T.Vector2()
 const target=new T.WebGLRenderTarget(2,2,{
  depthTexture:new T.DepthTexture(2,2,T.UnsignedIntType),samples:4,
  type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType
 })
 const screen=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const focal=new T.Vector2()
 const mat=new T.ShaderMaterial({
  depthTest:false,depthWrite:false,uniforms:{...weather?.uniforms,cameraWorld:{value:cam.matrixWorld},pic:{value:target.texture},depth:{value:target.depthTexture},
   res:{value:res},focal:{value:focal},clipRange:{value:new T.Vector2(cam.near,cam.far)}},
  vertexShader:`varying vec2 st;
    void main(){st=uv;gl_Position=vec4(position.xy,0.0,1.0);}`,
  fragmentShader:`
  varying vec2 st;uniform sampler2D pic,depth;uniform vec2 clipRange,res,focal;
  vec3 vp(vec2 uv){
   float d=textureLod(depth,uv,0.).r;
   float z=clipRange.x*clipRange.y/(clipRange.y-d*(clipRange.y-clipRange.x));
   return vec3((uv*2.-1.)*z/focal,-z);
  }
  ${weather?wetPaving:'vec3 wet(vec3 p,vec3 rgb){return rgb;}'}
  vec3 delta(vec3 p,vec2 stepUv){
   vec3 a=vp(st+stepUv)-p,b=p-vp(st-stepUv);
   return abs(a.z)<abs(b.z)?a:b;
  }
  float contact(vec3 p){
   if(p.z< -73.)return 1.;
   vec3 n=normalize(cross(delta(p,vec2(1./res.x,0.)),delta(p,vec2(0.,1./res.y))));
   float angle=6.2831853*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   vec2 dir=vec2(cos(angle),sin(angle));
   float radius=clamp(-p.z*.042,.22,1.6);
   float pixels=clamp(res.y*.52*focal.y*radius/(-p.z),3.,75.);
   float sum=0.;
   for(int i=0;i<18;i++){
    float t=(float(i)+.7)/18.;
    vec3 d=vp(st+dir*(1.9+t*t*pixels)/res)-p;
    float len=length(d);
    float occ=max(0.,dot(d,n)/(len+.0001)-.10);
    sum+=occ*(1.-smoothstep(radius*.22,radius*1.7,len));
    dir=mat2(-.737369,-.67549,.67549,-.737369)*dir;
   }
   return 1.-clamp(sum*.101,.0,.51)*(1.-smoothstep(43.,73.,-p.z));
  }
  void main(){
   vec4 sampleColor=texture2D(pic,st);
   vec3 rgb=sampleColor.rgb;
   vec3 p=vp(st);
   rgb=wet(p,rgb)*contact(p);
   float lightness=dot(rgb,vec3(.2126,.7152,.0722));
   rgb=mix(vec3(lightness),rgb,.938);
   rgb*=1.066;
   rgb+=vec3(.003,.004,.006);
   vec2 v=st-.5;
   rgb*=1.-.24*dot(v,v);
   // Gently roll off highlights on whitewashed masonry.
   vec3 bright=max(vec3(0.),rgb-.79);
   rgb=min(rgb,vec3(.79))+.21*bright/(.21+bright);
   // Only ring the outside of the actor mask. No lines at the elbows or clothing seams.
   vec2 r=vec2(clamp(res.y/830.,.95,2.))/res;
   float edge=min(min(texture2D(pic,st+vec2(r.x,0.)).a,texture2D(pic,st-vec2(r.x,0.)).a),
                  min(texture2D(pic,st+vec2(0.,r.y)).a,texture2D(pic,st-vec2(0.,r.y)).a));
   float ink=clamp(sampleColor.a-edge,0.,1.);
   rgb=mix(rgb,vec3(.021,.014,.012),ink*.78);
   gl_FragColor=vec4(rgb,1.);
   #include <colorspace_fragment>
  }`
 })
 if(import.meta.env.VITE_CLOCKREAL==='on')scene.userData.streetPass=mat
 const quad=new T.PlaneGeometry(2,2)
 screen.add(new T.Mesh(quad,mat))
 // WebGL programs depend on the output colour space. Link both passes
 // against their real targets while the county is being indexed.
 renderer.compile(screen,ortho)
 function prepare(){
  const previous=renderer.getRenderTarget()
  renderer.setRenderTarget(target)
  try{renderer.compile(scene,cam)}finally{renderer.setRenderTarget(previous)}
  renderer.getContext().flush()
 }
 // Three normally performs its link diagnostics and uniform reflection at
 // the first draw of each program. Do this together after CPU scene work
 // so those reads do not flush a partially submitted frame for each mesh.
 function finishPrograms(){
  for(const program of renderer.info.programs??[])program.getUniforms()
 }
 function draw(){
  renderer.info.autoReset=false;renderer.info.reset()
  renderer.getDrawingBufferSize(res)
  mat.uniforms.clipRange.value.set(cam.near,cam.far)
  if(target.width!==res.x||target.height!==res.y)target.setSize(res.x,res.y)
  focal.set(cam.projectionMatrix.elements[0],cam.projectionMatrix.elements[5])
  renderer.setRenderTarget(target);renderer.render(scene,cam)
  renderer.setRenderTarget(null);renderer.render(screen,ortho)
 }
 function dispose(){target.dispose();quad.dispose();mat.dispose()}
 return Object.assign(draw,{prepare,finishPrograms,dispose})
}
