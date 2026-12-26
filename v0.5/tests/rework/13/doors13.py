"""Fit an explicitly inferred covered passage to the original common walls."""
import json,math
from pathlib import Path
from shapely import Polygon,Point,LineString,union_all
out=Path(__file__).resolve().parent
root=out.parents[2]
read=lambda f:json.loads(f.read_text(encoding='utf8'))
def save(f,obj):f.write_text(json.dumps(obj,ensure_ascii=False,indent=1)+'\n',encoding='utf8')
def xy(p):return [round(v,7) for v in p.coords[0]]
source=read(root/'expansion/world/entranceFootprints.json')
rings={i:Polygon(r) for i,_,_,r in source}
ways={i:way for i,way,_,r in source}
data=read(root/'tests/poi/arcade.json')
shape=rings[1548]
assert shape.equals(Polygon(data['upper']))
assert ways[1548]==data['source']
parts=[Polygon(p) for p in data['parts']]
cut=Polygon(data['arch'])
assert abs(sum(p.area for p in parts)+cut.area-shape.area)<1e-4
road=next(r for r in read(root/'expansion/world/sceneGeometry.json')['roads'] if r['id']=='base:571')
axis=LineString(road['points'])
gate=Point(data['gate'])
assert shape.boundary.distance(gate)<.00001
common=[xy(gate),[-39.517,1759.158],xy(axis.interpolate(axis.project(Point(-39.477,1762.731))))]
data['doorFaces']=[]
rows=[]
for j,k in enumerate([1542,1543]):
    wall=rings[k].boundary.intersection(shape.boundary)
    assert wall.geom_type=='LineString' and wall.length>6
    anchor=wall.interpolate(.5,normalized=True)
    assert anchor.distance(Point(data['doors'][j]))<.00001
    (x,z),(u,v)=wall.coords
    nx,nz=(v-z)/wall.length,(x-u)/wall.length
    if not cut.contains(Point(anchor.x+nx,anchor.y+nz)):nx,nz=-nx,-nz
    start=Point(anchor.x+1.2*nx,anchor.y+1.2*nz)
    assert abs(start.distance(rings[k])-1.2)<.00001
    path=[xy(start),*data['lines'][j+1][-2::-1],*common]
    line=LineString(path)
    solids=union_all(parts+[p for i,p in rings.items() if i!=1548])
    clearance=line.distance(solids)
    assert clearance>1 and axis.distance(Point(path[-1]))<1e-5
    face=dict(id='base-lot:'+str(k),source=ways[k],wall=[list(pt) for pt in wall.coords],
              anchor=xy(anchor),normal=[nx,nz],door=xy(start),sharedMetres=wall.length,
              pathMetres=line.length,clearance=clearance)
    data['doorFaces'].append(face)
    print(face)
    rows.append(dict(id=face['id'],path=path,roadId=road['id'],inferred=True,
                     source='依据独立 OSM 共墙轮廓推估的游戏门廊，现实入口和通行权待核'))
data['basis']='共墙关系来自 OSM，首层门廊、出入口与通道为游戏推估'
data['gate']=xy(gate)
save(out/'arcade13.json',data)
save(out.parent/'doors13.json',rows)
