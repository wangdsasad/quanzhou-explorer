from pathlib import Path
import json
from shapely import Polygon,LineString,union_all
here=Path(__file__).parent
records=json.loads((here/'enclosures.json').read_text(encoding='utf8'))
r=records[0]
assert records[0]['localWays']==records[1]['localWays']
poly={int(i):Polygon(r['localWays'][str(w)]['points']) for i,w in r['sourceIds'].items()}
out=['<svg xmlns="http://www.w3.org/2000/svg" width="1040" height="830" viewBox="0 0 1040 830"><rect width="1040" height="830" fill="#fbfaf6"/><g font-family="Microsoft YaHei, Noto Sans CJK SC, sans-serif" fill="#1d343f">']
def label(x,y,t,size=17,c='#1d343f',angle=0,anchor='middle',style=''):
 out.append(f'<text x="{x:.1f}" y="{y:.1f}" fill="{c}" text-anchor="{anchor}" transform="rotate({angle},{x:.1f},{y:.1f})" font-size="{size}" {style}>{t}</text>')
def xy(x,z):return (x+74)*10.5,94+(z-1704)*10.5
def shape(points,col,fill='none',width=1.7):
 path=' '.join('%.3f,%.3f'%xy(*p) for p in points)
 out.append(f'<polyline points="{path}" stroke="{col}" fill="{fill}" stroke-width="{width}" stroke-linejoin="round"/>')
label(34,42,'义全街与天后路之间的 14 栋建筑',27,anchor='start',style='font-weight="bold"')
label(34,72,'北向上  ·  编号为原始底图楼序号  ·  道路仅画中心线',16,'#526673',anchor='start')
out.append('<defs><clipPath id="bounds"><rect x="32" y="90" width="976" height="670"/></clipPath></defs><g clip-path="url(#bounds)">')
for d,i,t in r['roads']:
 shape(r['localWays'][str(i)]['points'],'#669393',width=5)
for hole in union_all(list(poly.values())).interiors:shape(hole.coords,'#327875','#cdeadc')
for i,p in poly.items():shape(p.exterior.coords,'#4c5862','#d56542' if i in (1542,1543) else '#e0ded4')
for line in poly[1542].boundary.difference(union_all([p for j,p in poly.items() if j!=1542])).geoms:
 shape(line.coords,'#067760',width=4.5)
for i,p in poly.items():
 x,z=p.representative_point().coords[0]
 if i==1555:x,z=-9.25,1745.2
 if i==1543:x,z=-21.8,1748
 if i==1548:x,z=-35,1748.7
 a,b=xy(x,z)
 label(a,b+5,str(i),15 if i!=1555 else 13,'#fff' if i in (1542,1543) else '#283d47',25 if i in (1542,1553) else 0)
out.append('</g>')
label(658,228,'义全街',19,'#316d6f',21)
label(164,286,'天后路',19,'#316d6f',-65)
label(698,739,'未命名住宅路  ·  way 294981692',16,'#316d6f',-1)
label(823,121,'绿色区域为围合内空地',15,'#067760')
label(823,145,'绿线为 1542 朝内的两条边',15,'#067760')
label(823,169,'1543 四周均与邻楼相接',15)
out.append('<path d="M846,603v9h105v-9" fill="none" stroke="#1d343f" stroke-width="3"/>')
label(898,596,'10 米',15)
label(34,800,'原始平面轮廓未标门洞，图中不推断穿楼通行。',16,anchor='start')
label(1008,800,'© OpenStreetMap contributors · ODbL 1.0',14,'#536973',anchor='end')
out.append('</g></svg>')
(here/'enclosures.svg').write_text(''.join(out),encoding='utf8')
