from pathlib import Path
import json, csv
import numpy as np
import shapely as s
root=Path(__file__).resolve().parent.parent
out=root/'验收/巡检'
def read(p):return json.loads((root/p).read_text(encoding='utf-8-sig'))
rd=read('public/region.json')['roads']+read('expansion/geo/base.json')['roads']
lines=[s.LineString(r[-1]) for r in rd if len(r[-1])>=2]
lines.extend(s.LineString(q['p']) for q in read('public/west.json')['roads'] if len(q['p'])>=2)
idx=s.STRtree(lines)
rows=[]
for g in ['fz','lc','jn','js']:
    for c in read('expansion/'+g+'/corridors.json'):
        line=s.LineString(c['points'])
        n=int(np.ceil(line.length/6))
        if not n:continue
        pts=s.line_interpolate_point(line,(np.arange(n)+.5)/n,normalized=True)
        _,ds=idx.query_nearest(pts,return_distance=True,all_matches=False)
        hit=ds>max(3,c['width']/2+1)
        if np.any(hit):rows.append([c['id'],c['town'],c['name'],round(line.length,2),round(float(np.mean(hit))*line.length,2),round(float(np.max(ds)),2),c.get('bridge'),c.get('tunnel'),c.get('walkRole')])
rows.sort(key=lambda x:-x[4])
with (out/'地图与路面中心线偏差.csv').open('w',encoding='utf-8-sig',newline='') as f:
    w=csv.writer(f)
    w.writerow(['街段','镇街','名称','长度','距区域与老城路面中线超半幅加一米的估算长度','最大偏差','桥','隧道','类型'])
    w.writerows(rows)
print(len(rows),round(sum(r[4] for r in rows)),len([r for r in rows if r[4]>50]),rows[:3])
