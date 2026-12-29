// Road 166 in public/region.json. The junction is station 32. Each side
// uses its actual tangent so the street stays aligned past the bend.
export const kaiyuan=import.meta.env.VITE_KAIYUAN100==='on'
const angle1=Math.atan2(32.9,-97.4),angle2=Math.atan2(156.8,-448.1)
const c1=Math.cos(angle1),s1=Math.sin(angle1),c2=Math.cos(angle2),s2=Math.sin(angle2)
export function inKaiyuan(x:number,z:number,half=28){
 if(!kaiyuan||x< -294||x> -176||z< -1308||z> -1216)return false
 const dx=x+217.7,dz=z+1266.6
 const first=dx*c1+dz*s1<0,c=first?c1:c2,s=first?s1:s2
 const length=32+dx*c+dz*s
 return length>=0&&length<=100&&Math.abs(c*dz-s*dx)<half
}
export function kaiyuanWeight(x:number,z:number){
 if(!kaiyuan)return 0
 const dx=x+217.7,dz=z+1266.6
 const c=dx*c1+dz*s1<0?c1:c2,s=c===c1?s1:s2
 const d=Math.max(Math.abs(dx*c+dz*s-18)-50,Math.abs(c*dz-s*dx)-18,0)
 const f=1-Math.min(1,d/24)
 return f*f*(3-2*f)
}
export const kaiyuanGL=/* glsl */`
 vec2 kyRoad(vec2 pos){
   vec2 d=pos+vec2(217.7,1266.6);
   vec2 a=normalize(vec2(-97.4,32.9));
   if(dot(d,a)>0.)a=normalize(vec2(-448.1,156.8));
   return vec2(dot(d,a)+32.,dot(d,vec2(-a.y,a.x)));
 }
 float kyEdge(vec2 q){
   return (1.-smoothstep(46.,50.,abs(q.x-50.)))*(1.-smoothstep(22.,28.,abs(q.y)));
 }
 float kyHash(vec2 p){
   vec3 a=fract(p.xyx*vec3(.1031,.1177,.0937));
   a+=dot(a,a.yzx+31.32);
   return fract((a.x+a.y)*a.z);
 }
`
