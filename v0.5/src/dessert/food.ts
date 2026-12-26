// One set of small, flat-lit solids for the bins, moving utensils and finished dessert.
// Only the food uses a coarse drawing grid. Text and controls stay at device resolution.
export type Brush=CanvasRenderingContext2D
export const tau=Math.PI*2
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t
export const clamp=(t:number,a=0,b=1)=>Math.max(a,Math.min(b,t))
export function randomFor(seed:number){
 let x=(seed+117)*137
 return ()=>((x=Math.imul(1664525,x)+1013904223>>>0)/4294967296)
}
export function poly(c:Brush,fill:string,...points:number[]){
 c.fillStyle=fill;c.beginPath()
 for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
 c.closePath();c.fill()
}
export function oval(c:Brush,fill:string,x:number,y:number,w:number,h:number,angle=0){
 c.fillStyle=fill;c.beginPath();c.ellipse(x,y,w,h,angle,0,tau);c.fill()
}
export function line(c:Brush,color:string,width:number,...points:number[]){
 c.strokeStyle=color;c.lineWidth=width;c.lineCap=c.lineJoin='round';c.beginPath()
 for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
 c.stroke()
}
export function panel(c:Brush,color:string,x:number,y:number,w:number,h:number,r:number){
 c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
}
export function tint(color:string,light:number){
 const n=parseInt(color.slice(1),16)
 const f=(v:number)=>Math.round(mix(v,light>0?255:0,Math.abs(light)))
 return 'rgb('+f(n>>16)+','+f((n>>8)&255)+','+f(n&255)+')'
}
type Shape='pearl'|'block'|'shred'|'bean'|'wedge'|'mash'|'taro'
// Widths in the tray grid, colors, shape, depth of layer in a bin.
type Food=[number,string,Shape,number]
const menu:Food[]=[
 [21,'#eca648 #fab652','pearl',.81],[32,'#ff983f #ffb357','block',.71],[11,'#e4dcd3 #f6ecdc','pearl',.9],
 [26,'#fff0cf #fff6e5','pearl',.86],[50,'#eeeade #d6e7df','shred',.41],[38,'#ffbd15 #ffcf29','block',.73],
 [19,'#a28e39 #b18c37 #887133','bean',.69],[33,'#fc4946 #ee3c3d #ff6451','block',.72],
 [32,'#b777b3 #f4d8b4 #cc93c7','pearl',.87],[21,'#592e27 #442734','pearl',.88],
 [29,'#eaf9f3 #d6eff1','block',.62],[34,'#292538 #392d42','block',.73],
 [34,'#ffc51a #ffd64b','wedge',.75],[33,'#f77722 #ff8935','block',.72],[29,'#9953b1 #f99c39 #f7ddba','taro',.78],
 [28,'#eec797 #fff0d1','pearl',.8],[15,'#f9ebcb #e8d7b4','bean',.74],[14,'#d6a05d #f4c77f','bean',.7],
 [35,'#ffad07 #ffbe16','block',.75],[32,'#e72676 #fc3c88','block',.73],
 [28,'#ee5053 #6ac388 #fff8dc #ffbe25','block',.74],[60,'#bf83b8 #d59fc5','mash',.54],
 [17,'#93a63b #8b932e #abb64e','bean',.71],[18,'#a03c42 #8e3443 #b75146','bean',.7],
 [27,'#abdaef #cfedfa','block',.73]
]
export const granular=(i:number)=>menu[i][0]<22
export const widthOf=(i:number)=>menu[i][0]
export const foodColor=(i:number)=>menu[i][1].split(' ')[0]
export const ICE=24
// A low polygon ellipsoid with four lit bands. Facets share edges and a base color.
export function roundPiece(c:Brush,col:string,w:number,h:number,shine:boolean){
 c.save();c.scale(w/40,h/36)
 const shade=(t:number)=>tint(col,t)
 poly(c,shade(-.34),-39,-5,-30,-24,-12,-34,10,-35,31,-23,40,-2,36,17,20,31,-6,36,-28,27,-39,10)
 poly(c,shade(-.13),-39,-5,-30,-24,-12,-34,10,-35,31,-23,38,-3,26,17,4,28,-19,22,-36,9)
 poly(c,col,-39,-5,-30,-24,-12,-34,10,-35,31,-23,29,-6,13,13,-11,16,-32,6)
 poly(c,shade(.19),-37,-10,-30,-24,-12,-34,10,-35,27,-25,13,-10,-7,-4,-23,-5)
 poly(c,shade(.32),-30,-24,-12,-34,10,-35,2,-23,-17,-17)
 if(shine)poly(c,'#fffdebaf',-22,-17,-11,-25,-6,-20,-13,-13,-23,-10)
 c.restore()
}
function facet(c:Brush,col:string,id:number,v:number){
 // Isometric cut with a few different yaw angles and thicknesses.
 const l=12+(v*7%19),h=id===10?15:id===5?18:21
 const a=21*(l/20-1),top=-h+2
 c.save()
 if(v%2)c.scale(-1,1)
 if(id===24||id===10)c.globalAlpha=.88
 poly(c,tint(col,-.31),-40,top-a/2,-a,top-17,40,top+a/2,38,h-3+a/2,a,h+14,-39,h-3-a/2)
 poly(c,tint(col,-.07),-40,top-a/2,a,top+17,a,h+14,-39,h-3-a/2)
 poly(c,tint(col,-.21),a,top+17,40,top+a/2,38,h-3+a/2,a,h+14)
 poly(c,tint(col,.2),-40,top-a/2,-a,top-17,40,top+a/2,a,top+17)
 poly(c,tint(col,.4),-40,top-a/2,-a,top-17,7-a,top-14,-26,top+3-a/2)
 if([5,10,11,20,24].includes(id)){
  poly(c,'#ffffeb80',-32,top+8-a/2,-14,top+14,-16,top+18,-32,top+13-a/2)
  poly(c,'#ffffff4a',a+3,top+17,30,top+6,7,top+18,4+a,h+6)
 }
 if(id===7&&v%3!==1||id===19){
  for(let j=0;j<(id===7?1:8);j++){
   const x=((v*3+j*31)%45)-22,y=j%2===0?top+((j*9)%14)-6:(j*11)%19
   oval(c,id===7?'#722537':'#572343',x,y,id===7?3.7:2.4,id===7?5.6:2.5,.8)
  }
 }
 if(id===24)line(c,'#f9ffff',3,-35,top-a/2,a,top+16,33,top+a/2)
 c.restore()
}
function piece(id:number,v:number){
 const tile=document.createElement('canvas');tile.width=112;tile.height=96
 const c=tile.getContext('2d')!,[,palette,shape]=menu[id],cols=palette.split(' '),col=cols[v%cols.length]
 c.translate(56,48)
 if(shape==='shred'){
  // Individual long strips of 石花膏, not a solid scoop of clear jelly.
  c.rotate((v%5-2)*.13)
  for(let j=0;j<4;j++){
   const y=(j-1.5)*8,phase=v*4+j*2
   const points:number[]=[]
   for(let k=0;k<=10;k++)points.push(k*8-40,y+Math.sin(k*.64+phase)*9)
   line(c,'#71696380',9,...points);c.translate(0,-1.5)
   line(c,j%2?'#eee9d5':'#d4e7e4',7,...points);c.translate(0,-1)
   line(c,'#ffffffdb',2.5,...points);c.translate(0,2.5)
  }
 }else if(shape==='block')facet(c,col,id,v)
 else if(shape==='wedge'){
  poly(c,tint(col,-.19),-41,-13,18,-33,43,-10,13,29,-36,20)
  poly(c,col,-41,-13,14,6,13,29,-36,20)
  poly(c,tint(col,.26),-41,-13,18,-33,43,-10,14,6)
  line(c,'#fff2a0',3,-32,-13,14,-28)
 }else if(shape==='mash'){
  roundPiece(c,col,42,27,false)
  for(let j=0;j<3;j++){
   const x=-31+j*7,y=-2+j*4
   line(c,tint(col,.32),5,x,y,x+15,y-8,x+32,y-10,x+47,y-7)
  }
 }else if(shape==='taro'){
  panel(c,tint(col,-.25),-36,-24,69,53,16)
  panel(c,col,-35,-29,55,51,13)
  panel(c,tint(col,.18),-30,-29,58,18,9)
  oval(c,tint(col,-.12),20,-1,16,24)
  oval(c,tint(col,.02),19,-3,13,19)
 }else if(shape==='bean'){
  roundPiece(c,col,41,26,false)
  if(id===6)line(c,tint(col,-.24),5,-24,0,-9,6,4,1,25,3)
  else line(c,id===16?'#bb8657':'#ffdaa77a',6,-11,2,1,5,12,2)
 }else{
  roundPiece(c,col,39,36,id!==3&&id!==15)
  if(id===8&&v%3!==1){
   // Show a cross-section so filled taro balls read differently from plain 芋圆.
   oval(c,'#754264',1,1,31,27,.4)
   oval(c,'#ffdabb',1,-1,29,25,.4)
   oval(c,'#853527',1,-2,18,15,.4)
   oval(c,'#b45032',-2,-5,13,9,.4)
   oval(c,'#ec9b63',-6,-10,6,3,-.3)
  }
  if(id===15){oval(c,'#cd8f54',-3,-9,14,9,-.5);oval(c,'#ffe0a1',-6,-12,11,7,-.5)}
  if(id===0)oval(c,'#ffdf8bbf',3,4,16,13)
 }
 return tile
}
const tiles=new Map<number,HTMLCanvasElement>()
export function morsel(c:Brush,id:number,x:number,y:number,w:number,angle:number,variant:number){
 const v=variant%12,k=id*12+v
 let sprite=tiles.get(k)
 if(!sprite){sprite=piece(id,v);tiles.set(k,sprite)}
 c.save();c.translate(x,y);c.rotate(angle)
 c.drawImage(sprite,-w*.7,-w*.6,w*1.4,w*1.2);c.restore()
}
export function paintBins(root:HTMLElement){
 root.querySelectorAll<HTMLCanvasElement>('.food-pan canvas').forEach((canvas,id)=>{
  const w=canvas.width=152,h=canvas.height=84,c=canvas.getContext('2d')!
  const [size,,shape,spacing]=menu[id],rng=randomFor(id)
  c.fillStyle=id===4?'#a19886':tint(foodColor(id),-.4);c.fillRect(0,0,w,h)
  const dx=size*(shape==='shred'?.67:.86),dy=size*spacing*.85
  for(let row=0;row*dy<h+size*.6;row++){
   for(let col=0;col*dx<w+size;col++){
    const x=(col-(row%2)*.52+(rng()-.5)*.38)*dx,y=(row+(rng()-.5)*.48)*dy
    const s=size*(.88+rng()*.33),a=(rng()-.5)*(shape==='bean'||shape==='taro'?2.4:shape==='shred'?1.4:.67)
    oval(c,'#250d123d',x+1,y+3,s*.54,s*.39,a)
    morsel(c,id,x,y,s,a,Math.floor(rng()*12))
   }
  }
 })
}
