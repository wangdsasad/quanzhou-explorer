"""Build the geography increment. Hydraulic geometry and coast keep ground and islands separate."""
from limits import *
from shapely.ops import split
from shapely import intersection,union_all
import hashlib
def sea(extent=mask):
    coast=linemerge([LineString(p) for i,t,p in L if t.get('natural')=='coastline'],directed=True)
    mainland=max(coast.geoms,key=lambda a:a.length)
    frame=box(-51000,-47500,52000,46000)
    ocean,=[p for p in split(frame,mainland).geoms if p.covers(Point(48000,25000))]
    assert not ocean.covers(Point(0,0))
    islands=unary_union([Polygon(l).buffer(0) for l in coast.geoms if l.is_closed and extent.intersects(l)])
    return ocean.intersection(extent).difference(islands)
def tiles(g,step=2000):
    if g.is_empty:return
    x1,z1,x2,z2=g.bounds
    if x2-x1<=step and z2-z1<=step:yield g;return
    for x in range(math.floor(x1/step)*step,math.ceil(x2/step)*step,step):
        for z in range(math.floor(z1/step)*step,math.ceil(z2/step)*step,step):
            yield from parts(g.intersection(box(x,z,x+step,z+step)))
def serialize(geoms,tol):
    out=[]
    for p in parts(union_all(geoms,grid_size=.001)):
        if p.area<.05:continue
        g=set_precision(p.simplify(tol,preserve_topology=True),.001)
        for sub in parts(g):
            for cell in tiles(sub):
                for v in parts(set_precision(cell,.001)):
                    if v.area>=.05:out.append([coords(v.exterior,3),*[coords(r,3) for r in v.interiors]])
    return out
def build_base():
    water=[];parks=[];shore=[];rivers=[];raw=Counter()
    for typ,i,t,polys in A:
        if t.get('natural')=='water' or t.get('waterway')=='riverbank' or t.get('landuse') in ('reservoir','basin'):layer=water
        elif t.get('leisure') in ('park','garden','nature_reserve','recreation_ground','playground') or t.get('landuse') in ('forest','grass','recreation_ground','village_green','meadow','orchard') or t.get('natural') in ('wood','grassland','heath'):layer=parks
        else:continue
        for o,h in polys:
            poly=Polygon(o,h)
            if not mask.intersects(poly):continue
            if not poly.is_valid:poly=make_valid(poly)
            layer.extend(parts(poly.intersection(mask)))
    ocean=sea();print('sea km2',ocean.area/1e6,'original faces',len(water),len(parks),flush=True)
    water.extend(parts(ocean))
    for i,t,pts in L:
        if len(pts)<2:continue
        if t.get('natural')=='coastline':
            for seg in cut(LineString(pts),mask):
                if seg.length>=1:shore.append(coords(seg))
        w=t.get('waterway')
        if w not in ('river','canal','stream','ditch','drain','tidal_channel'):continue
        if t.get('tunnel','') not in ('','no','false','0') or t.get('covered')=='yes' or t.get('location') in ('underground','underwater'):
            raw['covered']+=1;continue
        line=LineString(pts)
        if not mask.intersects(line):continue
        width=num(t.get('width') or t.get('est_width'))
        tagged=.2<=width<=800
        if not tagged:width={'river':18,'canal':8,'stream':3.5,'ditch':1.8,'drain':1.5,'tidal_channel':12}[w]
        for seg in cut(line,mask):
            if seg.length<.2:continue
            rivers.append(dict(wayId=i,waterway=w,width=width,widthBasis='tag' if tagged else 'estimate',points=coords(seg)))
            water.extend(parts(seg.buffer(width/2,quad_segs=3,cap_style='flat',join_style='round').intersection(mask)))
    save('streams.json',rivers)
    print('water lines',len(rivers),raw,flush=True)
    fields=serialize(water,.08);print('water areas',len(fields),flush=True)
    greenery=serialize(parks,.6)
    trees=[[round(x,2),round(z,2),7.2] for x,z in T if mask.covers(Point(x,z))]
    roads=pickle.load(open(HERE/'increment.tmp','rb'))
    b=dict(credit=old['credit'],origin=old['origin'],bounds=[math.floor(n) if j<2 else math.ceil(n) for j,n in enumerate(region.bounds)],roads=roads,water=fields,parks=greenery,lots=[],trees=trees,boundaries=boundaries,shorelines=shore,banks=[])
    save('base.json',b)
    print('base.json',[(k,len(v)) for k,v in b.items()],flush=True)
if __name__=='__main__':build_base()

