// Street chainage is positive towards Kaiyuan, transverse is positive south.
export const westPoint=(m,v)=>[-m*Math.cos(.15)-v*Math.sin(.15),-m*Math.sin(.15)+v*Math.cos(.15)]
export async function westViews(shoot,page){
 const shot=(id,m,v,t,f,y,ty,fov)=>shoot(id,...westPoint(m,v),...westPoint(t,f),y,ty,fov)
 await shot('tower',96.3,.6,55,.4,2.03,5.02,62)
 await shot('lanterns',86.4,-2.4,78,8.6,1.76,4.73,53)
 await shot('garden',88.2,2.7,81.6,-10.1,1.81,4.6,55)
 await shot('arcade',104.7,3.5,102,-6.7,1.77,4.26,55)
 await shot('tea',100.5,-2.5,93.5,8.5,1.77,4.25,53)
 await shot('west',31.7,1.25,70,1.4,2.04,4.5,62)
 await shot('terrace',29.5,1.8,40.8,-11.2,1.78,4.64,47)
 await shot('colonnade',61,-3.14,53,8.15,1.88,4.23,52)
 await shot('alley',67.3,1.3,57.4,-11.52,1.8,4.56,45)
 await shot('court',76.1,-8.4,79.3,-17.6,1.78,4.17,64)
 await shot('roofs',107,18,78,-3,16,4,54)
 await page.keyboard.press('n');await page.keyboard.press('n')
 await shot('evening',93.6,-1.1,83.8,6,1.68,3.24,53)
}
