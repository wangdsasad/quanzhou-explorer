import {type Brush,line} from './food'

export function board(el:HTMLElement,w:number,h:number,r=2){
 const canvas=el instanceof HTMLCanvasElement?el:el.querySelector('canvas')!
 if(canvas.width!==w*r||canvas.height!==h*r){canvas.width=w*r;canvas.height=h*r}
 const c=canvas.getContext('2d')!
 c.setTransform(r,0,0,r,0,0);c.clearRect(0,0,w,h)
 return c
}
export function rect(c:Brush,col:string|CanvasGradient,x:number,y:number,w:number,h:number,r=0){c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=col;c.fill()}
export function shade(c:Brush,x:number,w:number,colors:string[],y=false){const g=y?c.createLinearGradient(0,x,0,x+w):c.createLinearGradient(x,0,x+w,0);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
export const metal=['#716a62','#f9f5e4','#c2bfb4','#e8e5d8','#b5afa3','#837d75','#e6deca']
export function steel(c:Brush,x:number,y:number,w:number,h:number,r:number){rect(c,'#655f59',x,y+2,w,h,r);rect(c,shade(c,x,w,metal),x,y,w,h,r);line(c,'#fff9eca3',1.6,x+r,y+1,x+w-r,y+1)}
export function local(c:Brush,x:number,y:number,a:number,k:number,draw:()=>void){c.save();c.translate(x,y);c.rotate(a);c.scale(k,k);draw();c.restore()}
