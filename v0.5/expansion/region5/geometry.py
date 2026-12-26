from roster import *
import pickle,math,re
from shapely.geometry import Polygon,LineString,Point,MultiPolygon
from shapely.ops import polygonize,unary_union
from shapely import STRtree,make_valid
B,L,A,P,T=pickle.load(open(HERE/'features.tmp','rb'))
admin=json.load(open(HERE/'admin.tmp.json',encoding='utf8'))
old=json.load(open(GEO/'base.json',encoding='utf8'))
def parts(geom,kind='Polygon'):
    if geom.is_empty:return []
    if geom.geom_type==kind:return [geom]
    return [p for g in getattr(geom,'geoms',[]) for p in parts(g,kind)]
def relation(k):
    r=admin[str(k)]
    def rings(inner):
        return unary_union(list(polygonize([B[i] for t,i,f in r['members'] if t=='w' and (f=='inner')==inner and i in B])))
    return rings(False).difference(rings(True))
def coords(r,dec=2):
    pts=[]
    for x,z in r.coords:
        p=[round(x,dec),round(z,dec)]
        if not pts or p!=pts[-1]:pts.append(p)
    return pts
if __name__=='__main__':
    for k,r in admin.items():
        if r['name'] in DISTRICTS or r['name'] in [v['town'] for v in towns]:
            g=relation(k)
            print(k,r['name'],round(g.area/1e6,2),[round(x) for x in g.bounds] if not g.is_empty else '-',[(i,f) for t,i,f in r['members'] if t=='w' and i not in B])
