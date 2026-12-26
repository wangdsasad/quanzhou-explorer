from geometry import *
from collections import Counter,defaultdict
from shapely import prepare
from shapely.ops import linemerge
from shapely.geometry import MultiLineString
from itertools import pairwise
import sys
sys.dont_write_bytecode=True
sys.path.insert(0,str(GEO))
from build_features import ROAD_CLASS_DEFAULTS,EXCLUDED_HIGHWAY,BUILDING_DEFAULTS
def names(d):
    return {admin[str(i)]['name']:i for t,i,f in admin[str(d)]['members'] if t=='r' and str(i) in admin}
districtId={v['name']:int(k) for k,v in admin.items() if v['name'] in DISTRICTS}
baseTown={v['name']:v for v in old['boundaries'] if v['adminLevel']==8}
def merge(rings):
    return unary_union([Polygon(r).buffer(0) for r in rings])
def townRel(v):
    d=v['district'];t=v['town']
    if v['stage']==1:return baseTown[t]['osmRelationId'],merge(baseTown[t]['rings'])
    k=names(districtId[d if d!='泉州台商投资区' else '惠安县']).get(t)
    if k:return k,relation(k)
    return None,None
def num(x):
    m=re.search(r'[0-9]+(?:[.,][0-9]+)?',x or '')
    if m:return float(m.group().replace(',','.'))*(0.3048 if 'ft' in x else 1)
    return 0
def road(i,t):
    hw=t.get('highway')
    if hw not in ROAD_CLASS_DEFAULTS or t.get('area')=='yes':return
    width=num(t.get('width') or t.get('est_width'))
    if 1<=width<=60:src='width' if t.get('width') else 'est_width'
    elif num(t.get('lanes')):width=max(2.5,min(55,num(t['lanes'])*3.25));src='lanes'
    else:width=ROAD_CLASS_DEFAULTS[hw];src='highway'
    foot=t.get('foot','');access=t.get('access','')
    restricted={'private','no','customers','military','agricultural','forestry','delivery','permit','use_sidepath'}
    walk=foot not in restricted and (foot in ('yes','permissive','designated') or (access not in restricted and hw not in ('motorway','motorway_link','trunk','trunk_link','cycleway','bridleway') and t.get('motorroad')!='yes'))
    bridge=t.get('bridge','') not in ('','no','0','false') or t.get('man_made')=='bridge'
    tunnel=t.get('tunnel','') not in ('','no','0','false')
    return dict(wayId=i,name=t.get('name:zh') or t.get('name',''),highway=hw,width=round(width,1),widthBasis=src,bridge=bridge,tunnel=tunnel,layer=t.get('layer','0'),foot=foot,access=access,walkable=walk,**{k:t[k] for k in ('surface','oneway','service','ref','junction','motorroad') if k in t})
def cut(line,poly):
    if poly.covers(line):return [line]
    g=line.intersection(poly)
    ls=parts(g,'LineString')
    if len(ls)>1:ls=parts(linemerge(ls,directed=True),'LineString')
    return [l for l in ls if l.length>=.05]
def output(r,line,v,n,idx):
    return dict(**r,roadId=f"w{r['wayId']}-{towns.index(v)+1}-{n}",town=v['town'],district=v['district'],points=coords(line),baseIndex=idx)
