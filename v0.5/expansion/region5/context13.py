"""Local settlement evidence used to constrain inferred shopfronts. No OSM user data."""
from pathlib import Path
import os,sys,json,hashlib,osmium
import shapely as S
import numpy as np
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
CACHE=ROOT/'tests/poi/region5'
PBF=Path(os.environ['TEMP'])/'qz-osm/fujian-latest.osm.pbf'
def read(path):return json.loads(path.read_text(encoding='utf-8-sig'))
def save(path,rows):
    path.write_text(json.dumps(rows,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
def xy(x,y):return [round((x-118.5865803)*101020,2),round((24.9153194-y)*110770,2)]

def extract():
    assert hashlib.sha256(PBF.read_bytes()).hexdigest()==read(HERE.parent/'geo/sources.json')['pbf']['sha256']
    nodes=[];areas=[]
    for n in osmium.FileProcessor(PBF,osmium.osm.NODE).with_filter(osmium.filter.KeyFilter('place','shop','amenity','tourism','office','craft','industrial')):
        if not n.location.valid():continue
        x,z=xy(n.location.lon,n.location.lat)
        if not (-105000<x<65000 and -80000<z<48000):continue
        place=n.tags.get('place','')
        if place in ('village','hamlet','neighbourhood','suburb','town','quarter','city','residential'):kind='place'
        elif n.tags.get('shop') or n.tags.get('amenity') in ('restaurant','cafe','marketplace','pharmacy','fast_food','bank'):kind='shop'
        elif n.tags.get('craft') or n.tags.get('industrial'):kind='industrial'
        elif n.tags.get('amenity') in ('school','kindergarten','college','hospital','clinic','post_office','community_centre','library') or n.tags.get('office'):kind='public'
        else:continue
        nodes.append([x,z,kind,n.id])
    factory=osmium.geom.WKBFactory()
    class Land(osmium.SimpleHandler):
        def area(self,a):
            kind=a.tags.get('landuse','')
            if kind not in ('residential','commercial','retail','industrial','construction','farmland','forest','quarry','cemetery','orchard','reservoir','military','railway','plant_nursery'):
                kind=a.tags.get('natural','')
                if kind not in ('beach','wetland','wood','cliff','bare_rock','sand','mud'):return
            try:mp=S.from_wkb(bytes.fromhex(factory.create_multipolygon(a)))
            except Exception:return
            for p in mp.geoms:
                x,y=p.centroid.coords[0]
                if not 117.5<x<119.25 or not 24.45<y<25.65:continue
                p=S.transform(p,lambda pts:(pts-[118.5865803,24.9153194])*[101020,-110770])
                if p.area<30:continue
                areas.append([kind,a.id,S.to_wkb(S.set_precision(p.buffer(0),.05),hex=True)])
    Land().apply_file(str(PBF),locations=True,idx='flex_mem')
    save(CACHE/'context.json',dict(nodes=nodes,areas=areas))
    print(len(nodes),'settlement anchors',len(areas),'landuse areas')

def first_eight():
    # Early local verification only. Production uses group 11's clipped sources.
    sys.path.insert(0,str(HERE.parent/'geo'))
    import build_features as geo
    geo.TARGET_GROUPS=dict.fromkeys('清源街道 东海街道 临江街道 梅岭街道 陈埭镇 安海镇 深沪镇 金井镇'.split(),'q5')
    names,geoms,_=geo.group_boundary_rings(read(HERE.parent/'geo/base.json'))
    handler=geo.PbfHandler(names,geoms,S.STRtree(geoms))
    handler.apply_file(str(PBF),locations=True,idx='flex_mem')
    def dist(i):return ['丰泽区','丰泽区','鲤城区'][i] if i<3 else '晋江市'
    preview=CACHE/'eight'
    preview.mkdir(exist_ok=True)
    save(preview/'towns.json',[dict(district=dist(i),town=name,stage=1) for i,name in enumerate(names)])
    for filename,fn,records in [('ways',geo.serialise_roads,handler.road_records),('parcels',geo.serialise_buildings,handler.building_records)]:
        rows,attrs,_=fn(records)
        for r,info in zip(rows,attrs):
            r.update(info);r['district']=dist(names.index(r['town']))
            if 'sourceWayIds' in r:r['wayId']=r['sourceWayIds'][0]
        save(preview/(filename+'.json'),rows)
        print(filename,len(rows))
if __name__=='__main__':
    CACHE.mkdir(exist_ok=True,parents=True)
    if '--eight' in sys.argv:first_eight()
    else:extract()
