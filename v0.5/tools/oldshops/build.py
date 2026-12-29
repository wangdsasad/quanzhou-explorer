"""Rebuild the Quanzhou street shops in Blender 5.2. Metres. +Y into each doorway."""
import bpy, math, os, sys, json, random, struct, array
from pathlib import Path
from math import pi, sin, cos, tau
from mathutils import Vector as V, Euler
from collections import defaultdict
home=Path(__file__).resolve().parents[2]
out=Path(sys.argv[sys.argv.index('--')+1])
out.mkdir(parents=True,exist_ok=True)
shops=json.loads((home/'src/foodPlaces.json').read_text('utf8'))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
fonts=[bpy.data.fonts.load('C:/Windows/Fonts/'+name+'.ttf') for name in ('simkai','simhei')]
cache={}
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
sun=V((-.43,-.63,.71)).normalized()
W='f6e9cf';ivory='ffefd0';gold='ffd270';brass='cc8c3e';silk='f1d298';paper='fff6e2'
red='cc2023';wine='8c201a';rust='ac4930';tea='895138';oak='b67540';elm='673820';wood='442721';ink='292524';ebony='20191a'
steel='a3aaab';stone='c7b9a7';sand='dccbb3';grey='706966';black='191a1a';tile='9d4027';glass='94ceda';leaf='42674a';neon='ffda82'
terra=['9f462d','ad502e','b95431','be5834','c46945']
choice=random.choice
def rgb(h):
 if h not in cache:
  cache[h]=[pow((int(h[i:i+2],16)/255+.055)/1.055,2.4) for i in [0,2,4]]
 return cache[h]
def start(name):
 global batch,tag
 batch=defaultdict(lambda:[[],[],[]]);tag=name
 random.seed(name)
def geo(v,f,col,layer='Body'):
 a,b,c=batch[layer];off=len(a);a.extend(v);b.extend([tuple(i+off for i in face) for face in f]);c.extend([col]*len(f))
def box(x,y,z,w,d,h,col,rot=None,L='Body'):
 pts=[(i*w*.5,j*d*.5,k*h*.5) for k in (-1,1) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
 if rot:
  m=Euler(rot).to_matrix()if isinstance(rot,tuple) else rot
  pts=[m@V(p)for p in pts]
 geo([(x+i,y+j,z+k)for i,j,k in pts],[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],col,L)
def beam(p,q,w,d,col,L='Body'):
 a,b=V(p),V(q);v=b-a
 if v.length>.0001:box(*((a+b)*.5),w,d,v.length,col,v.to_track_quat('Z','Y').to_matrix(),L)
def tube(p,q,r,col,n=10,r2=None,L='Body'):
 a,b=V(p),V(q);v=(b-a).normalized();u=v.cross(V((0,1,0)if abs(v.z)>.8 else (0,0,1))).normalized();t=v.cross(u)
 ring=[u*cos(i*tau/n)+t*sin(i*tau/n) for i in range(n)]
 geo([a+r*s for s in ring]+[b+(r if r2==None else r2)*s for s in ring],[(i,(i+1)%n,n+(i+1)%n,n+i)for i in range(n)]+[tuple(reversed(range(n))),tuple(range(n,2*n))],col,L)
def disc(x,y,z,r,col,d=.02,n=24,L='Body'):tube((x,y+d/2,z),(x,y-d/2,z),r,col,n,L=L)
def cyl(x,y,z,r,h,col,n=12,r2=None,L='Body'):tube((x,y,z-h/2),(x,y,z+h/2),r,col,n,r2,L)
def oval(x,y,z,rx,ry,rz,col,n=8,L='Body'):
 rings=[(-.98,.18),(-.65,.77),(0,1),(.65,.77),(.98,.18)]
 pts=[(x+rx*r*cos(i*tau/n),y+ry*r*sin(i*tau/n),z+rz*h)for h,r in rings for i in range(n)]
 geo(pts,[(j+i,j+(i+1)%n,j+(i+1)%n+n,j+i+n)for i in range(n)for j in range(0,4*n,n)]+[tuple(reversed(range(n))),tuple(range(n*4,n*5))],col,L)
def frame(x,y,z,w,h,t,d,col,L='Body'):
 for s in (-1,1):
  box(x+s*(w-t)/2,y,z,t,d,h,col,L=L)
  box(x,y,z+s*(h-t)/2,w-2*t,d,t,col,L=L)
def panel(x,y,z,w,h,bg,border=None):
 box(x,y,z,w,.094,h,bg)
 if border:frame(x,y-.054,z,w-.07,h-.07,.024,.018,border)
def label(body,x,y,z,w,h,col,font=0,relief=False,L='Letters'):
 # Convert actual Chinese glyph outlines to capped, shallow lettering.
 key=(body,font,relief)
 if key not in textcache:
  cu=bpy.data.curves.new(body,'FONT');cu.body=body;cu.font=fonts[font];cu.resolution_u=2 if h>.37 else 1;cu.extrude=.016 if relief else 0
  ob=bpy.data.objects.new('glyph',cu);scene.collection.objects.link(ob)
  me=ob.to_mesh()
  vs=[tuple(p.co) for p in me.vertices];fs=[tuple(p.vertices)for p in me.polygons]
  ob.to_mesh_clear();bpy.data.objects.remove(ob,do_unlink=True);bpy.data.curves.remove(cu)
  if not vs:raise ValueError(body)
  a,b,c=zip(*vs);mw=max(a)-min(a);mh=max(b)-min(b)
  u,v=min(a),min(b)
  textcache[key]=([((i-u)/mw-.5,(j-v)/mh-.5,k)for i,j,k in vs],fs,mw/mh)
 vs,fs,ratio=textcache[key]
 hh=min(h,w/ratio*1.15);ww=min(w,ratio*hh*1.18)
 geo([(x+i*ww,y-k*hh,z+j*hh)for i,j,k in vs],fs,col,L)
textcache={}
assets={}
def finish():
 idx=len(assets)
 group=bpy.data.collections.new(tag);scene.collection.children.link(group)
 result={};assets[tag]=result
 for layer,(verts,faces,cols)in batch.items():
  if not verts:continue
  me=bpy.data.meshes.new(tag+'-'+layer);me.from_pydata(verts,[],faces);me.update();me.calc_loop_triangles()
  ob=bpy.data.objects.new(me.name,me);group.objects.link(ob);ob.location=((idx%6)*22,(idx//6)*15,0)
  attr=me.color_attributes.new('tint','BYTE_COLOR','CORNER')
  linear=[]
  for p,col in zip(me.polygons,cols):
   shade=1 if layer!='Body' else .83+.25*max(0,p.normal.dot(sun))+.10*p.normal.z
   color=tuple(min(1,v*shade)for v in rgb(col))
   linear.append(color);p.use_smooth=False
   for i in p.loop_indices:attr.data[i].color=(*color,1)
  ob.data.materials.append(materials[layer])
  lines=array.array('f')
  for t in me.loop_triangles:
   for i in t.vertices:
    x,y,z=verts[i];lines.extend((x,z,-y,*linear[t.polygon_index]))
  (out/(tag+'-'+layer+'.bin')).write_bytes(lines.tobytes())
  result[layer]=len(lines)//18
 print(tag,result,flush=True)
materials={}
for key in ['Body','Letters','Glass','Light','Parcel','Display']:
 m=bpy.data.materials.new(key);m.use_nodes=True
 t=m.node_tree;bs=t.nodes.get('Principled BSDF');v=t.nodes.new('ShaderNodeVertexColor');v.layer_name='tint'
 t.links.new(v.outputs['Color'],bs.inputs['Base Color'])
 if key=='Glass':bs.inputs['Alpha'].default_value=.18;bs.inputs['Roughness'].default_value=.1
 if key=='Light':t.links.new(v.outputs['Color'],bs.inputs['Emission Color']);bs.inputs['Emission Strength'].default_value=1.5
 materials[key]=m

def lantern(x,y,z,r=.215):
 cyl(x,y,z+r*1.39,.015,r*.92,black,6)
 oval(x,y,z,r,r,r*1.17,'ef3020',12,'Light')
 for s in (-1,1):
  cyl(x,y,z+s*r*.92,r*.55,.047,gold)
  cyl(x,y,z+s*r*.68,r*.76,.015,brass)
 for i in range(6):
  ang=tau*i/6
  cyl(x+.044*sin(ang),y+.044*cos(ang),z-r*1.49,.009,.16,red,5)
def plaque(x,y,z,w=.46,h=.29):
 panel(x,y,z,w,h,brass,gold)
 for k in range(3): box(x,y-.054,z+.054-k*.055,w*(.39 if k==0 else .65),.008,.014,elm)
def pot(x,y,z,scale=1):
 r=.184*scale
 cyl(x,y,z+.16*scale,r*.72,.32*scale,'a94b31',10,r)
 cyl(x,y,z+.314*scale,r+.015,.052*scale,'da744b',10)
 cyl(x,y,z+.346*scale,r*.91,.019,wood,10)
 for i in range(12):
  a=i*2.399;h=scale*(.32+.035*i);u,v=cos(a),sin(a)
  p=(x+r*1.22*u,y+r*1.22*v,z+.27*scale+h)
  beam((x,y,z+.32*scale),p,.018,.02,'4e6e38')
  for s in [-1,1]:
   X,Y,Z=p
   geo([(X,Y,Z),(X+.045*v,Y-.057*u,Z+.079),(X+.15*u*s,Y+.15*v*s,Z+.12),(X-.045*v,Y+.057*u,Z+.065)],[(0,1,2,3)],choice(['447b3b','52813c','89a43e','376441']))
def gift(x,y,z,w=.24,h=.22,co=red,L='Body'):
 box(x,y,z+h*.5,w,.225,h,co,L=L)
 box(x,y-.117,z+h*.48,w*.76,.012,h*.5,ivory,L=L)
 box(x,y-.126,z+h*.48,w*.28,.008,h*.19,wine,L=L)
 box(x,y,z+h*.93,w+.016,.238,h*.16,brass,L=L)
def display(x,y,w,mode):
 box(x,y,.54,w,.69,.75,wine if mode=='cake' else elm)
 frame(x,y-.355,.57,w-.09,.57,.028,.022,brass)
 for i in [-1,1]:cyl(x+i*(w/2-.12),y,.145,.055,.20,steel,6)
 for h in [.91,1.2,1.49]:box(x,y,h,w+.03,.71,.035,steel)
 for s in [-1,1]:
  for v in [-1,1]:box(x+s*(w-.036)/2,y+.32*v,1.19,.033,.035,.64,steel)
 box(x,y-.33,1.196,w-.052,.012,.55,glass,L='Glass')
 n=max(3,int(w/.245))
 for j in range(2):
  for k in range(n):
   X=x+w*((k+.5)/n-.5)
   if mode=='cake':
    tube((X,y-.23,.995+j*.287),(X,y+.17,1.045+j*.287),.084,paper,8)
    tube((X,y-.202,1+j*.287),(X,y-.172,1.004+j*.287),.086,red,8)
   else:gift(X,y-.16,.935+j*.287,w/n*.91,.203,choice([red,'ce8934',wine,'988232','cd4221']))
def steamer(x,y,z,r=.27,n=3):
 for j in range(n):
  cyl(x,y,z+.065+j*.134,r,.13,'c38d50',14)
  for k in [.014,.116]:cyl(x,y,z+k+j*.134,r+.007,.017,'916034',14)
 for j in range(5):
  a=tau*j/5;oval(x+r*.61*cos(a),y+r*.61*sin(a),z+.134*n+.029,.066,.066,.048,paper,6)
def stove(x,y,z):
 cyl(x,y,z+.08,.225,.17,black,12,.257);cyl(x,y,z+.20,.266,.078,'4d3b35',14,.08)
 cyl(x,y,z+.26,.057,.052,black)
 for s in [-1,1]:box(x+.255*s,y,z+.14,.109,.086,.046,black)
def window(x,y,z,w,h,c):
 if w<=.15:return
 frame(x,y,z,w,h,.064,.14,c)
 box(x,y,z,w-.112,.016,h-.112,glass,L='Glass')
 box(x,y-.077,z-.24,w-.079,.019,.036,c)

# Each row describes a specific photographed storefront, not a random skin.
faces={
 'zhengquanmao':('林記正泉茂綠豆餅','b62520','ffd765','bdb3a1','8e3b2b'),
 'guoji':('郭記塗門貢糖','f4b92f','702221','bfad92','49372d'),
 'wena':('文阿水丸','744228','ffcf36','c9bfaa','954426'),
 'yafo':('亚佛润饼皮','542727','ffce81','ac5137','552823'),
 'haochengcai':('好成财  牛排馆','c61e23','fff2cd','9d9382','777574'),
 'yuanhetang':('源和堂','c46c46','ffda89','cf7552','c1975a'),
 'houapo':('侯阿婆','4d2b24','f7cf86','957359','30221e'),
 'jianlaifa':('建来发','60473a','fff6db','ad8a63','3c2925'),
 'yuelai':('悦来酒家','646778','ecb985','dfcdb1','937952'),
 'guozai':('水门国仔老店','e6dfca','f5edd4','b35335','8c492f'),
 'yuanfang':('泉州名吃 远芳小笼包','e9b53c','362923','e3c7b2','a6752d'),
 'lanshi':('藍氏鐘樓肉粽總店','5c3725','f6ecce','cdbca4','6f371f'),
 'ashan':('阿山姜母鸭','db2027','fff6eb','bd191c','2a2623'),
 'jinfeng':('海丝金凤','3e221d','f4c47a','aa4d34','632f21'),
 'aqiu':('阿秋牛排店','12374a','fff1d1','c3ad90','6b5342'),
 'laoji':('西街老记面线糊','882721','ffe3ac','d9c0a1','722926'),
 'xunpu':('新浔埔海鲜酒楼','783727','f9cf7c','a5482e','632d21'),
 'qingyouyu':('庆有余','253939','f2d4a3','716254','80603b'),
 'pangong':('原 泮 宫 卤 面','343734','ffd12e','b66a45','362a25')
}
def stripes(x,y,z,w,h,n,c,vertical=True):
 for i in range(n):
  t=(i+.5)/n-.5
  if vertical:box(x+w*t,y,z,.021,.018,h,c)
  else:box(x,y,z+h*t,w,.021,.019,c)
def awning(x,w,y,z,colors):
 n=round(w/.28)
 for j in range(n):
  X=x+((j+.5)/n-.5)*w;co=colors[j%len(colors)]
  box(X,y,z,w/n+.002,.87,.043,co,(.176,0,0))
  box(X,y-.432,z-.163,w/n+.001,.038,.192,co)
  disc(X,y-.433,z-.25,w/n*.499,co,.039,9)
def medallion(x,y,z,r,c,a,word):
 disc(x,y,z,r,a,.055,28);disc(x,y-.038,z,r*.89,c,.035,28)
 label(word,x,y-.065,z,r*1.42,r*1.35,a)
def address(x,z,no):
 panel(x,-.204,z,.39,.275,'17498a',paper)
 label(no,x,-.267,z,.30,.147,paper,1)
def windowband(w,y,h,n,col,decor=True):
 span=(w-.56)/n
 for i in range(n):
  x=(i+.5)*span-(w-.56)/2
  box(x,y+.073,h,span-.16,.12,1.72,'445456')
  frame(x,y-.026,h,span-.12,1.81,.067,.117,col)
  if decor:
   box(x,y-.034,h-.02,.046,.098,1.64,col)
   box(x,y-.046,h+.5,span-.19,.09,.047,col)
   box(x,y-.053,h-.99,span+.012,.38,.118,col)
   box(x-.114,y-.011,h+.19,span*.28,.019,1.44,'607070')
def upper(k,w,wall,bg,far):
 if k in ['guozai','xunpu','yafo','jinfeng','zhengquanmao']:
  roofw=w+.16
  box(0,3.87,4.31,w,8.46,.23,tile)
  for s in (-1,1):
   box(0,3.9+s*2.26,5.156,roofw,4.78,.171,'ae5235',(-s*.314,0,0))
  box(0,3.9,5.956,w+.38,.38,.26,tile)
  if not far:
   for i in range(round(roofw/.212)):
    x=-roofw/2+.10+i*.212
    tube((x,-.69,4.537),(x,3.93,6.035),.067,choice(terra),6)
   for j in range(4):box(0,-.4+.42*j,4.626+.136*j,roofw,.038,.037,'93402c')
   for side in [-1,1]:
    for i in range(6):
     x=side*(roofw*.5-.48+i*.115)
     box(x,-.57+.045*i,4.41+.021*i*i,.128,.36,.152,terra[i%4])
  if k in ['guozai','xunpu']:
   box(w*.27,4.2,5.42,w*.395,6.5,2.62,'ad5940')
   box(w*.27,4.22,6.81,w*.415,6.68,.18,stone)
   for i in range(6):
    x=w*.1+i*w*.068;box(x,.904,6.12,w*.048,.11,.85,'512a20')
    if not far:frame(x,.828,6.12,w*.051,.89,.034,.05,orange)
  if k=='xunpu':
   for i in range(-12,13):
    X=i*.25
    box(X,-.88,5.58-abs(i)*.086,.26,1.18,.15,terra[3])
   panel(0,-.975,5.27,4.57,.83,wood,brass)
   if not far:label('新浔埔海鲜酒楼',0,-1.04,5.27,4.3,.55,gold,0,True)
  return
 if k=='qingyouyu':return
 # Match the road's upper storey, reserving the street floor for the original shop.
 age=k in ['houapo','lanshi','ashan','yuelai','jianlaifa','pangong']
 color={'yuelai':'d2c3ac','houapo':'d5c6aa','lanshi':'d8cbad','ashan':'c7c0ab','pangong':'cc9683','jianlaifa':'b39b83','wena':'dbb999'}.get(k,'c9bdae')
 if k=='yuelai':
  box(0,4.2,5.86,w,8.3,3.7,'4d5558')
  for i in range(9):
   X=(i-4)*(w-.5)/8
   box(X,-.056,5.9 if i in (3,4,5) else 3.85,.48 if i not in(2,6)else .83,.56,3.64 if i in (3,4,5) else 7.72,color)
  box(0,3.95,7.87,w+.13,8.48,.31,stone)
  box(0,2.64,8.42,w*.46,5.8,1.92,bg)
  if not far:
   label('悦 来 酒 家',.6,-.355,8.42,5.4,.91,gold,0,True)
   medallion(-2.91,-.376,8.42,.63,bg,gold,'悦')
  for z in [5.37,6.71]:box(0,.025,z,w,.125,.108,steel)
  return
 box(0,4.31,5.82,w-.055,8.18,3.29,color)
 box(0,4.12,7.55,w+.063,8.68,.22,'aa9c88')
 box(0,-.057,7.27,w+.035,.63,.12,stone)
 windowband(w,.145,5.84,max(2,round(w/(1.74 if age else 2.45))),'655443' if age else stone,not far)
 if not far and k in ['lanshi','houapo','pangong','ashan','aqiu','jianlaifa']:
  for side in [-1,1]:
   for i in range(8):
    box(side*(w/2-.14),.133,4.59+i*.33,.243,.24,.292,'a75438'if k in ['houapo','lanshi']else 'b2a694')
  if k in ['pangong','ashan','aqiu']:
   X=-w*.34
   box(X,-.187,6.89,1.03,.41,.62,'d2d1be')
   disc(X-.15,-.405,6.89,.23,grey,.06)
   stripes(X-.15,-.445,6.89,.41,.4,8,steel)
orange='cb7b43'
def facade(row,far):
 k=row['id'];w=row['width'];e=row['entry'];h=w/2
 title,bg,fg,wall,c=faces[k];gap=1.024 if w>=7 else .887
 if k=='yuanfang':gap=.89
 # Ground-floor vestibule and staircase of the upstairs Puxi dining room.
 Q=k=='qingyouyu'
 delta=3.45 if Q else 0
 offset=6.26 if Q else 0
 D=8.36+offset
 if far:
  box(0,D/2,1.98+delta*.5,w,D,4.62+delta,wall)
  box(0,-.04,1.67,w-.47,.14,2.87,'694838')
  box(e,-.125,1.63,gap*2,.055,2.93,ebony)
  for s in [-1,1]:
   x=(e+s*(gap+h))/2
   box(x,-.14,1.92,h-s*e-gap-.32,.066,2.12,'b58e62')
  box(0,-.24,3.68,w-.08,.54,1.025,bg)
  for i in range(len(title.replace(' ',''))):
   n=len(title.replace(' ',''));box(((i+.5)/n-.5)*w*.84,-.521,3.67,min(.43,w*.49/n),.022,.437,fg)
  upper(k,w,wall,bg,True)
  return
 box(0,D/2,-.187,w,D,.725,'827a70')
 box(0,D-.071,2.13+delta*.5,w,.144,4.44+delta,wall)
 box(0,D/2,3.917+delta,w,D,.76,'ccbfa7')
 box(0,D/2,3.519+delta,w-.176,D-.02,.064,'ddc8a5')
 for s in [-1,1]:
  box(s*(h-.085),D/2,2+delta*.5,.17,D,4.32+delta,wall)
  box(s*(h-.192),.028,1.864,.389,.356,3.635,wall)
  box(s*(h-.194),-.016,.331,.402,.414,.385,c)
  box(s*(h-.194),-.032,3.16,.446,.451,.15,c)
  low=e+s*gap;high=s*(h-.332);x=(low+high)/2;wd=abs(high-low)
  if k in ['zhengquanmao','yafo','guoji','yuanfang','jinfeng','guozai']:
   if k in ['zhengquanmao','yafo','guoji','jinfeng']:
    box(s*(h-.199),.92,1.68,.077,1.97,2.84,'984932')
    for j in range(6):
     for m in range(3):
      X=s*(h-.248);y=.22+m*.56;z=.58+j*.39
      for du,dv in [(-1,1),(1,1)]:
       beam((X,y-du*.22,z-dv*.189),(X,y+du*.22,z+dv*.189),.022,.024,ivory)
   if k=='yuanfang' and s<0:
    box(-.371,.086,1.74,.27,.28,3.22,'e6a633');address(-.371,2.44,'381')
   if k=='guozai':
    box(s*1.41,.044,1.69,.45,.46,3.17,'9e422c')
    for v in range(22):
     box(s*1.41,-.201,.292+v*.128,.42,.04,.10,choice(terra),(0,.16*(-1)**v,0))
    for j in range(6):box(e+s*(1.0+j*.101),.073,1.705,.089,.136,3.064,choice([oak,tea]))
   if k in ['zhengquanmao','guoji','jinfeng'] and s>0:
    display(x,.355,wd-.145,'cake'if k=='zhengquanmao'else'candy')
    label({'zhengquanmao':'正泉茂绿豆饼','guoji':'涂门贡糖','jinfeng':'海丝金凤'}[k],x,-.098,.555,wd-.3,.201,gold)
   elif k=='guoji' or k=='guozai':
    display(x,.49,wd-.12,'candy')
   elif k in ['yafo','yuanfang','jinfeng','zhengquanmao']:
    box(x,.457,.616,wd-.09,.658,.862,tea if k!='yuanfang'else 'd79e87')
    box(x,.457,1.06,wd,.695,.07,steel)
    if k=='yafo':
     for j in range(3):
      a=x+(.23*(j-1))*wd
      cyl(a,.367,1.122,.146,.064,black,12);cyl(a,.367,1.159,.134,.013,silk,12)
     cyl(x,.632,1.199,.152,.21,ivory,12)
    elif k in ['yuanfang','jinfeng']:steamer(x,.45,1.097,.222,3)
    elif wd>.54:cyl(x,.42,1.264,.189,.32,steel,9)
  else:
   window(x,.076,1.651,wd,2.906,c)
   box(low,.064,1.664,.12,.221,3.087,c)
   if k in ['yuanhetang','jianlaifa'] and ((k=='yuanhetang'and s<0)or(k=='jianlaifa'and s>0)):
    box(x,-.065,1.72,wd-.056,.113,3.13,wall)
    stripes(x,-.13,1.71,wd-.132,3.06,round(wd*7),c)
   if k in ['ashan','aqiu','wena','lanshi','haochengcai','pangong']:
    box(x,.488,.598,wd-.134,.78,.85,tea if k not in ['ashan','aqiu'] else steel)
    box(x,.461,1.045,wd-.083,.82,.077,'e2d5c7')
    if k=='ashan':
     for j in range(4):stove(x+(j-1.5)*.81,.482,1.1)
    elif k=='lanshi':steamer(x,.408,1.086,.226,3)
    elif k in ['aqiu','haochengcai','pangong']:
     for dx in [-.24,.24]:cyl(x+dx,.406,1.258,.204,.33,steel);cyl(x+dx,.406,1.44,.213,.03,grey)
  if k not in ['xunpu','yuelai']:box(s*(h-.211),-.156,3.407,.413,.428,.282,c)
 box(0,-.061,3.22,w,.43,.15,c)
 box(0,-.252,4.16,w+.075,.825,.146,c)
 box(0,-.235,3.697,w-.064,.375,.852,bg)
 box(0,-.428,3.282,w-.138,.074,.057,brass)
 for u in range(int(w)):
  cyl(((u+.5)/int(w)-.5)*w,-.147,3.126,.072,.018,neon,9,L='Light')
 upper(k,w,wall,bg,False)
 if k in ['guoji','pangong']:awning(0,w-.075,-.65,3.026,[ivory,'235237','dfad3c']if k=='pangong'else ['d7bd83',paper])
 if k in ['lanshi','jianlaifa','wena','houapo','aqiu']:
  for i in range(int(w*5.4)):box((i+.5)*w/int(w*5.4)-h,-.56,3.213,.112,1.34,.062,elm)
  for j in [-1,0,1]:box(w*.36*j,-.56,3.167,.057,1.18,.031,ivory,L='Light')
 if k=='zhengquanmao':
  frame(0,-.448,3.687,w-.16,.787,.031,.02,gold)
  label(title,0,-.479,3.717,w-.51,.465,fg,0,True)
  label('天后路二幢十号',-1.79,-.479,3.41,1.425,.116,fg)
  address(-h+.187,2.12,'2-10')
 elif k in ['guoji','haochengcai','lanshi','aqiu','houapo','jianlaifa','ashan']:
  x=-w*.397;y=-.493
  if k=='guoji':
   box(x,y,3.694,.55,.103,.55,brass,(0,pi/4,0));box(x,y-.057,3.694,.47,.028,.47,gold,(0,pi/4,0))
   label('郭',x,y-.082,3.688,.37,.335,fg)
   label('百源路23号',x,-.58,3.348,.815,.105,fg)
  elif k=='jianlaifa':
   for j in range(6):
    t=tau*j/6
    beam((-2.02+.377*sin(t),-.49,3.7+.377*cos(t)),(-2.02+.377*sin(t+pi/3),-.49,3.7+.377*cos(t+pi/3)),.042,.038,fg,'Light')
   label('發',-2.02,-.514,3.694,.514,.535,fg,L='Light')
   label('JIAN LAI FA',.176,-.487,3.419,1.72,.14,fg,1)
   lantern(-h+.751,-.46,2.68,.27)
   for j in range(2):box(h-1.3-1.3*j,-.175,2.22,.395,.128,.084,'ffe29b',L='Light')
  else:medallion(x,y,3.70,.341,bg if k!='ashan'else paper,fg if k!='ashan'else red,{'houapo':'侯','lanshi':'藍','aqiu':'牛','haochengcai':'好','ashan':'山'}[k])
  if k=='houapo':
   disc(x,-.572,3.724,.179,sand);disc(x,-.58,3.729,.128,ivory);disc(x-.092,-.596,3.823,.059,grey)
   for j in [-1,1]:disc(x+.063*j,-.602,3.735,.027,wood)
   panel(0,-.491,4.62,4.95,.88,ivory,brass)
   label('泉州名吃   烧肉粽',0,-.559,4.632,4.42,.491,wood,0,True)
   for s in [-1,1]:
    for i in range(4):box(s*(1.044+i*.164),-.059,1.792,.136,.025,2.591,glass,L='Glass')
   address(-h+.184,2.036,'59')
  elif k=='lanshi':
   for s,t in [(-1,'泉州伴手礼'),(1,'面线糊  猪血汤')]:
    panel(2.453*s,-.093,2.824,2.695,.597,ivory,brass)
    label(t,2.453*s,-.149,2.831,2.38,.29,wine)
  elif k=='haochengcai':
   box(0,-.454,3.343,w-.074,.042,.117,gold)
   for j in range(4):plaque((j-1.5)*1.359,-.11,2.882,1.279,.457)
   address(-h+.184,2.03,'221')
  elif k=='ashan':
   address(-h+.196,2.047,'65-7')
   for j in [-2,-1,1,2]:lantern(j*1.96,-.355,2.752,.223)
   label('张 林   阿 山   姜 母 鸭',0,-.303,3.183,4.93,.108,neon)
  elif k=='aqiu':
   for s in [-1,1]:
    panel(2.596*s,-.063,2.827,2.627,.538,bg)
    label('阿秋牛排',2.596*s,-.128,2.827,2.35,.325,ivory,1)
    for j in range(3):plaque((h-.196)*s,-.229,1.78+j*.28,.37,.247)
  label(title,.18 if k=='jianlaifa'else .343,-.532,3.822 if k=='jianlaifa'else 3.731,2.812 if k=='jianlaifa' else w*.733,.54 if k=='jianlaifa'else .586,fg,1 if k in ['guoji','aqiu']else 0,True,'Light'if k=='jianlaifa'else'Letters')

 elif k=='wena':
  stripes(0,-.437,3.69,w-.15,.813,46,'64301a')
  panel(e,-.512,3.666,2.03,.446,'f6af2f',gold)
  label(title,e,-.565,3.671,1.73,.333,wood)
  medallion(1.727,-.032,1.889,.544,'763e23',gold,'文')
  for i in range(17):
   t=tau*i/17
   disc(1.727+.571*cos(t),-.071,1.889+.571*sin(t),.082,choice([gold,'e78b31','cb5730']),.015,7)
  for s in [-1,1]:
   bx=s*(h-.191)
   box(bx,-.33,2.424,.205,.302,.385,black)
   box(bx,-.479,2.405,.146,.019,.264,gold,L='Light')
   box(bx,-.35,2.661,.32,.387,.104,black)
   for j in range(5):box(bx,-.193,.667+j*.109,.353,.079,.084,choice(terra))
 elif k=='yafo':
  panel(0,-.426,4.37,w-.10,.711,red,brass)
  label('亚佛润饼皮',0,-.51,4.43,w-.53,.452,paper,1,True)
  label('传统手工制作',0,-.51,4.12,2.136,.128,gold)
  frame(0,-.463,3.673,w-.316,.743,.02,.013,brass)
  label('亞 佛 潤 餅 皮',0,-.493,3.682,w-.62,.491,fg,0,True)
  address(-h+.17,2.07,'165')
 elif k=='yuanhetang':
  for s in [-1,1]:
   X=s*(h-.335)
   cyl(X,-.518,1.668,.272,3.091,'cd7043',16)
   for j in range(18):cyl(X,-.518,.313+j*.167,.275,.008,'99412a',16)
  panel(e,-.48,3.68,2.597,.773,'352923',brass)
  label(title,e,-.543,3.708,2.241,.493,fg,0,True)
  panel(-2.189,-.188,1.873,2.097,2.458,'367c87',gold)
  disc(-1.944,-.253,2.34,.41,'efa943')
  for j in range(18):
   X=-3+j*.093;hh=.345+.166*sin(j*.77)
   box(X,-.258,1.14+hh/2,.087,.025,hh,choice(terra))
  for j in range(3):
   X=-2.85+j*.59
   geo([(X,-.288,1.62),(X+.413,-.288,1.624),(X,-.288,2.18)],[(0,1,2)],choice([ivory,silk,red]))
  for s in [-1,1]:
   panel(e+s*1.594,-.47,1.035,.86,1.726,paper,brass)
   label('源和堂',e+s*1.594,-.536,1.612,.68,.206,wine)
   stripes(e+s*1.594,-.541,1.076,.63,.615,9,grey,False)
 elif k=='guozai':
  for i,letter in enumerate(title):
   X=(i-2.5)*1.178+.593
   medallion(X,-.51,3.673,.398,'d91024','feefdc',letter)
  panel(-3.852,-.518,3.676,1.393,.552,red)
  label('国仔',-3.852,-.593,3.68,1.093,.395,paper)
  for j in range(3):
   box(2.907,-.043,2.66+j*.131,2.86,.076,.117,ivory,L='Light')
   stripes(2.907,-.09,2.662+j*.131,2.695,.071,23,wine)
 elif k=='yuelai':
  box(0,-.997,3.737,6.294,2.953,.257,'7c6a51')
  for s in [-1,1]:
   box(s*2.994,-1.588,1.925,.341,.532,3.533,stone)
   box(s*5.187,-.021,3.68,4.08,.858,1.18,'525357')
  for i in range(4):lantern((i-1.5)*1.398,-1.946,3.074,.298)
 elif k=='xunpu':
  for j,q in enumerate('浔埔海鲜'):
   X=(j-1.5)*4.45
   box(X,-.191,1.65,.837,.661,3.193,'9b3522')
   label(q,X,-.557,2.018,.726,.86,paper,0,True)
  label('真武庙美食城   二十号楼',0,-.445,3.686,6.547,.316,ivory)
 elif k=='pangong':
  for i in range(18):
   X=(i-8.5)*.366
   for t in [1,-1]:beam((X-.171,-.445,3.673-.36*t),(X+.171,-.445,3.673+.36*t),.026,.03,'b3aca0')
  label(title,0,-.525,3.682,w-.774,.587,fg,0,True)
  address(h-.203,2.18,'115')
 elif k=='jinfeng':
  panel(0,-.468,3.673,3.85,.716,ink,brass)
  label('海 丝 金 凤',0,-.533,3.66,3.472,.428,gold,0,True)
  for s,word in [(-1,'缘结千家客'),(1,'圆迎四海宾')]:
   panel(s*(h-.207),-.254,1.686,.391,2.738,wood)
   for j,ch in enumerate(word):label(ch,s*(h-.207),-.318,2.593-j*.449,.326,.32,gold)
  label('手工元宵圆',1.622,-.094,.555,1.438,.14,paper)
 elif k=='qingyouyu':
  box(0,-.01,5.608,w-.039,.119,2.938,'1b3334')
  for i in range(7):
   X=(i-3)*1.395
   window(X,-.149,5.696,1.385,2.365,brass)
   box(X,-.045,5.721,1.25,.036,2.14,'3a5553')
   cyl(X,-.078,5.962,.255,.335,'e2b470',12,.166,'Light')
  panel(0,-.255,7.145,w,.713,'273937',brass)
  label('庆 有 余',0,-.334,7.155,3.64,.532,gold,0,True)
  label('庆有余    二楼',0,-.496,3.667,4.674,.54,gold,0,True)
  for s in [-1,1]:
   box(s*1.22,3.04,2.635,.174,6.038,5.41,'937458')
   beam((s*1.026,0,1.069),(s*1.026,5.856,4.52),.075,.083,brass)
   for i in range(9):box(s*1.057,.357+i*.64,1.025+i*.376,.038,.038,.839,brass)
  for j in range(24):
   H=(j+1)*delta/24
   box(0,.122+j*.244,.178+H*.5,2.23,.246,H,'997453')
   box(0,.019+j*.244,.18+H,2.21,.039,.016,gold)
  box(0,6.054,delta+.081,2.23,.407,.194,'957654')
  box(0,10.422,delta+.079,w,8.36,.194,'b3a48a')
  box(0,2.938,7.006,w,6.661,.192,bg)
  for i in [-1,1]:box(i*(w/4+.599),3.141,3.38,w/2-1.256,6.199,.141,stone)
 else:
  label(title,0,-.483,3.707,w-.338,.523,fg,1,True)
  if k=='laoji':
   label('六灌路店',0,-.476,3.362,1.677,.139,silk)
   for s in [-1,1]:
    lantern(s*2.78,-.374,2.818,.184)
    display(2.095*s,.482,1.903,'candy')
 if k in ['xunpu','yuelai','jianlaifa','jinfeng','houapo','qingyouyu','yuanhetang']:
  for s in [-1,1]:pot(s*(h-.649),-.511,.091,1.11 if w>8 else .83)
 # A dish on the side of the entrance. Keep all handoff elements with the hall.
 if k in ['houapo','guozai','wena','jianlaifa','pangong','haochengcai','jinfeng','lanshi','yafo','aqiu','laoji']:
  sx=h-.852 if k not in ['wena','guozai']else -h+.871
  panel(sx,-.284,1.087,.779,1.624,wood if k in ['houapo','yafo','wena']else red,brass)
  label(row['dish'],sx,-.356,1.637,.642,.209,paper)
  disc(sx,-.357,1.028,.303,ivory)
  disc(sx,-.375,1.034,.246,'cd973c')
  for j in range(12):
   t=j*2.4;r=.053*math.sqrt(j)
   disc(sx+r*cos(t),-.401-.001*j,1.04+r*sin(t),.059,choice([oak,red,elm,silk,leaf,paper]),.012,7)
  label('招 牌',sx,-.359,.523,.476,.124,gold)

def chair(x,y,rot,col):
 for j in [-1,1]:
  for t in [-1,1]:box(x+.17*j,y+.166*t,.414,.036,.46*.079,.489,elm)
 box(x,y,.636,.41,.394,.071,col)
 X,Y=cos(rot),sin(rot)
 for j in [-1,0,1]:
  box(x+.19*X-.149*j*Y,y+.19*Y+.149*j*X,.851,.034,.034,.432,elm)
 box(x+.19*X,y+.19*Y,1.079,.059,.42,.094,col,(0,0,rot))
def dish(x,y,z,hall):
 cyl(x,y,z+.04,.079,.076,ivory,12,.141)
 cyl(x,y,z+.085,.13,.009,elm if hall=='braise' else 'd3a058',12)
 for j in range(7):
  X,Y=x+.028*math.sqrt(j)*sin(j*2.4),y+.028*math.sqrt(j)*cos(j*2.4)
  if hall=='snack':oval(X,Y,z+.107,.031,.031,.03,paper if j%4 else leaf,5)
  elif hall=='braise':box(X,Y,z+.115,.062,.038,.043,choice([wood,tea,oak]),(.44,.22,j))
  else:oval(X,Y,z+.11,.042,.034,.026,choice([red,'bf7445','488144',silk]),5)
 beam((x+.024,y,z+.093),(x+.142,y+.026,z+.181),.012,.014,steel)
def room(hall):
 shop=hall=='gifts';fancy=hall in ['banquet','seafood']
 color={'snack':'984936','gifts':'a03421','steam':'994c26','braise':'6c3621','seafood':'285752','banquet':'86512b'}[hall]
 back=7.986
 # 8 metres wide before fitting to the actual lot.
 box(0,4.166,.157,7.96,8.342,.055,'938477')
 for i in range(10):
  for j in range(11):
   co=choice(['c2ad8e','c5b193','cbb99c','c8b295']) if fancy else choice(['b59076','bd9476','b29076','c29c7c'])if hall=='steam'else choice(['c7bcab','c9bead','cec3b0','d4c3ac'])
   box((i-4.5)*.79,(j+.5)*.754,.1851,.784,.748,.008,co)
 for s in [-1,1]:
  X=3.743*s
  box(X,4.381,1.831,.081,7.676,3.324,'e6d2ad')
  box(X-.055*s,4.381,.643,.049,7.67,.923,color)
  for i in range(29):
   box(X-.095*s,.718+i*.245,.673,.021,.028,.84,brass if fancy else oak)
  for v in [.282,1.136,3.291]:box(X-.083*s,4.237,v,.089,7.38,.072,elm)
  for i in range(3):
   Y=1.711+i*1.583
   box(X-.078*s,Y,2.223,.088,1.338,1.611,elm)
   box(X-.128*s,Y,2.223,.026,1.253,1.524,ivory)
   for j in range(7):
    Z=1.777+random.random()*.687
    box(X-.15*s,Y-.438+.146*j,Z,.025,.078,random.uniform(.223,.69),choice([wine,brass,tea,leaf]))
   for j in [-1,1]:box(X-.131*s,Y+j*.609,2.213,.043,.035,1.47,brass)
 box(0,back,1.84,7.718,.142,3.337,color)
 box(0,back-.109,2.113,6.87,.081,2.146,wood)
 for j in range(5):
  X=(j-2)*1.21
  panel(X,7.775,2.60,1.16,.99,'ffe3a1',brass)
  if j==1:continue # Per-shop illustrated menu placard is mounted at runtime.
  words=['手信','','取餐处','收银台','礼盒'] if shop else ['堂食','','取餐处','点单处','外带']
  label(words[j],X,7.715,2.771,1.017,.275,wine)
  for s in (-1,1):
   box(X+s*.296,7.713,2.427,.35,.02,.018,brass)
   box(X+s*.302,7.713,2.387,.285,.02,.012,tea)
  box(X,7.712,2.417,.106,.02,.106,wine,(0,pi/4,0))
 for i in range(7):
  X=(i-3)*.96
  box(X,7.708,1.642,.869,.266,.767,'ded2b7')
  for z in [1.511,1.874]:
   box(X,7.514,z,.882,.391,.042,elm)
   for n in [-1,0,1]:
    if shop:gift(X+.273*n,7.445,z+.027,.201,.201,choice([red,wine,orange,leaf]))
    else:cyl(X+.253*n,7.381,z+.112,.082,.186,choice([red,tea,ivory,oak]),8)
 # Hand-off counter top is 1.21 m above the venue datum.
 box(0,6.887,.639,7.49,.947,.911,color)
 for i in range(33):box((i-16)*.22,6.401,.689,.057,.04,.851,oak if not fancy else brass)
 box(0,6.86,1.151,7.63,1.105,.118,'e1d6c2')
 box(0,6.318,1.066,7.599,.042,.035,gold,L='Light')
 panel(0,6.347,.75,1.71,.451,wine if not fancy else ink,brass)
 label('取 餐',0,6.288,.754,1.16,.291,gold)
 # Brass register and ordering light.
 box(.946,6.615,1.339,.31,.089,.233,ebony,(.199,0,0));box(.946,6.561,1.339,.245,.019,.176,'b7d0be',(.199,0,0))
 for n in range(5):
  box(0,.564+1.598*n,3.43,7.541,.141,.118,elm)
 for X in [-2.42,0,2.42]:
  for Y in [1.55,4.777,6.353]:
   cyl(X,Y,3.316,.016,.322,ink,6);cyl(X,Y,3.042,.19,.267,ink if not fancy else brass,10,.125)
   cyl(X,Y,2.897,.176,.066,neon,12,L='Light')
 if shop:
  for s in [-1,1]:
   for col in range(4):
    y=1.477+col*1.21
    box(3.341*s,y,1.295,.615,1.17,2.233,elm)
    for level in range(5):
     z=.39+level*.446
     box(3.232*s,y,z,.822,1.184,.058,oak)
     for j in range(4):
      C=choice([red,wine,brass,orange,leaf])
      box(2.991*s,y+(j-1.5)*.276,z+.189,.311,.237,.298,C)
      box(2.829*s,y+(j-1.5)*.276,z+.191,.01,.152,.116,silk)
   for j in range(2):
    y=2.039+j*2.216
    box(1.875*s,y,.577,1.024,1.42,.779,color)
    box(1.875*s,y,.986,1.086,1.464,.078,gold)
    for u in [-1,0,1]:
     for v in range(4):
      gift(1.875*s+.309*u,y+v*.292-.44,1.027,.289,.213,choice([red,wine,orange]))
      if u==0:gift(1.875*s,y+v*.292-.44,1.266,.283,.203,wine)
   for j in range(6):gift(s*(1.575+j*.317),6.721,1.213,.293,.27,choice([wine,red,orange]))
 else:
  for side in [-1,1]:
   X=2.28*side
   for i in range(2 if fancy else 3):
    Y=1.818+2.668*i if fancy else 1.55+1.714*i
    if fancy:
     cyl(X,Y,.545,.24,.721,elm);cyl(X,Y,.92,.782,.106,paper,20)
     cyl(X,Y,.993,.491,.041,'9aa196',18)
     for j in range(5):
      t=j*tau/5
      chair(X+.97*cos(t),Y+.97*sin(t),t,wood)
      cyl(X+.593*cos(t),Y+.593*sin(t),.989,.11,.025,ivory,9)
     for j in range(3):dish(X+.226*cos(j*2.094),Y+.226*sin(j*2.094),1.021,hall)
    else:
     box(X,Y,.923,1.185,.844,.101,tea)
     for dx in [-.487,.487]:
      for dy in [-.314,.314]:box(X+dx,Y+dy,.536,.079,.692*.11,.686,wood)
     for dy in [-.624,.624]:
      box(X,Y+dy,.62,.887,.296,.079,red if hall=='snack' else elm)
      for j in [-1,1]:box(X+j*.36,Y+dy,.406,.084,.18,.451,elm)
     if hall=='steam' and i==0:steamer(X,Y,.976,.211,2)
     else:dish(X,Y,.976,hall)
     box(X+.28,Y+.185,1.069,.135,.122,.191,red)
     for j in range(6):cyl(X+.246+j*.015,Y+.186,1.225,.007,.19,oak,5)
   if hall=='braise':
    for i in range(3):stove(side*(1.517+i*.697),6.831,1.214)
   elif hall=='steam':
    for i in range(3):steamer(side*(1.517+i*.697),6.831,1.214,.246,2+i)
   elif hall=='snack':
    for i in range(5):
     for j in range(2):
      x=side*(1.507+i*.39);y=6.617+j*.435
      box(x,y,1.26,.365,.397,.111,steel)
      box(x,y,1.319,.302,.334,.012,choice([tea,oak,leaf,ivory,rust]))
      for l in range(4):oval(x+random.uniform(-.103,.103),y+random.uniform(-.09,.09),1.356,.043,.042,.032,choice([elm,ivory,orange,leaf]),5)
    box(side*2.333,6.445,1.547,2.18,.02,.633,glass,L='Glass')
    box(side*2.333,6.721,1.87,2.19,.56,.057,steel)
   elif hall=='seafood':
    x=side*2.401
    box(x,6.807,1.274,2.032,.705,.122,ink)
    box(x,6.795,1.651,2.008,.683,.642,'227b83',L='Glass')
    for j in range(5):
     X=x+random.uniform(-.773,.691);z=1.412+random.random()*.359
     oval(X,6.67,z,.16,.068,.09,choice(['b4c3ae','e58843','aac4c6']),6)
     geo([(X+.098,6.68,z),(X+.232,6.68,z+.09),(X+.232,6.68,z-.08)],[(0,1,2)],orange)
    box(x,6.795,1.968,2.036,.699,.041,'8adbc8',L='Light')
   else:
    for i in range(4):dish(side*(1.55+i*.486),6.677,1.215,hall)
 # A self-contained takeaway mesh, cloned independently when carried.
 if hall in ['snack','seafood','braise']:
  cyl(0,0,.065,.092,.13,paper if hall=='snack'else color,20,.118,'Parcel')
  cyl(0,0,.074,.111,.047,color if hall=='snack'else gold,20,.115,'Parcel')
  cyl(0,0,.144,.125,.027,ivory,20,.117,'Parcel')
  cyl(0,0,.16,.081,.012,red,18,L='Parcel')
  box(0,0,.171,.031,.24,.013,gold,L='Parcel')
 elif hall=='steam':
  box(0,0,.049,.232,.187,.098,'a1763f',L='Parcel')
  box(0,0,.107,.251,.201,.039,'ead195',L='Parcel')
  for i in [-1,1]:box(.065*i,0,.072,.019,.204,.143,'7a2c1d',L='Parcel')
  disc(0,-.099,.049,.038,red,.01,9,'Parcel')
 else:
  gift(0,0,0,.256,.148,color,'Parcel')
  for i in [-1,1]:
   beam((i*.096,0,.14),(i*.042,0,.248),.015,.015,brass,'Parcel')
  box(0,0,.249,.098,.015,.014,wood,L='Parcel')
for r in shops:
 for lite in [True,False]:
  start(r['id']+('-street'if lite else'-exterior'));facade(r,lite);finish()
for h in sorted(set(q['hall']for q in shops)):
 start('qz-hall-'+h);room(h);finish()
(out/'parts.json').write_text(json.dumps(assets,indent=1))
scene.render.engine='BLENDER_EEVEE'
bpy.ops.wm.save_as_mainfile(filepath=str(home/'assets/source/泉州老店.blend'),compress=True)

