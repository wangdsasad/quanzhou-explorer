from route11 import *
import cv2
canvas=np.zeros((1560,2080,3),np.uint8)
for idx,(key,path) in enumerate(read('diagnosis').items()):
 g=int(key);a,b=path[0],path[-1];c=(np.array(a)+np.array(b))/2
 radius=max(math.dist(a,b)*.78,250)
 view=box(*(c-radius),*(c+radius))
 img=np.full((520,520,3),242,np.uint8)
 def xy(p):return np.int32(np.rint((np.array(p)-c)/radius*260+260))
 def paint(ix,col):
  for v in ix.geometries[ix.query(view)]:
   for p in parts(v):
    cv2.fillPoly(img,[xy(r.coords) for r in [p.exterior,*p.interiors]],col)
 paint(blocked,(188,184,178));paint(banned,(105,100,234))
 for r in main.geometries[main.query(view)]:cv2.polylines(img,[xy(r.coords)],False,(54,135,24),2)
 for h,x in branch.items():
  for r in x:
   if view.intersects(r):cv2.polylines(img,[xy(r.coords)],False,(219,62,10) if h==g else (108,12,150),3)
 cv2.line(img,xy(a),xy(b),(30,45,45),1)
 cv2.putText(img,f'{g} +/-{int(radius)}m',(10,24),cv2.FONT_HERSHEY_SIMPLEX,.65,(2,3,4),2)
 y,x=divmod(idx,4);canvas[y*520:y*520+520,x*520:x*520+520]=img
cv2.imwrite('zones.png',cv2.resize(canvas,(1560,1170)))
