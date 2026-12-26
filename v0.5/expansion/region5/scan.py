"""Read local Geofabrik extract once. Intermediate files are never loaded by the app."""
from pathlib import Path
import pickle,osmium,os,sys
from roster import *
PBF=Path(os.getenv('TEMP'))/'qz-osm/fujian-latest.osm.pbf'
def inside(p):
    return p.valid() and 117.96<p.lon<119.24 and 24.4<p.lat<25.47
def xy(p):return (round((p.lon-118.5865803)*101020,4),round((24.9153194-p.lat)*110770,4))
def relevant(t):
    return ('building' in t or t.get('natural') in ('wood','water','wetland','bay','coastline') or t.get('waterway') or t.get('landuse') in ('reservoir','basin','forest','recreation_ground','grass','village_green') or t.get('leisure') in ('park','garden','nature_reserve'))
class Relations(osmium.SimpleHandler):
    def relation(self,r):
        if r.tags.get('admin_level') not in ('6','7','8') or r.tags.get('boundary')!='administrative':return
        admin[str(r.id)]=dict(name=r.tags.get('name:zh') or r.tags.get('name',''),level=r.tags['admin_level'],members=[(m.type,m.ref,m.role) for m in r.members])
class Features(osmium.SimpleHandler):
    def way(self,w):
        if len(w.nodes)<2:return
        if w.id in boundaryWays:
            boundaries[w.id]=[xy(n.location) for n in w.nodes if n.location.valid()]
        if not (inside(w.nodes[0].location) or inside(w.nodes[-1].location)):return
        t=w.tags
        if t.get('highway') or t.get('natural')=='coastline' or t.get('waterway'):
            lines.append((w.id,dict(t),[xy(n.location) for n in w.nodes if n.location.valid()]))
        if t.get('name') and (t.get('amenity') or t.get('government') or t.get('place') or t.get('office')):
            places.append(('way',w.id,dict(t),xy(w.nodes[0].location)))
    def area(self,a):
        if not relevant(a.tags):return
        try:
            outer=next(iter(a.outer_rings()))
            if not inside(outer[0].location):return
            areas.append((('way' if a.from_way() else 'relation'),a.orig_id(),dict(a.tags),[( [xy(n.location) for n in o],[[xy(n.location) for n in h] for h in a.inner_rings(o)] ) for o in a.outer_rings()]))
        except (StopIteration,RuntimeError):return
if __name__=='__main__':
    admin={};Relations().apply_file(str(PBF));save('admin.tmp.json',admin)
    boundaryWays={i for r in admin.values() for t,i,f in r['members'] if t=='w'}
    boundaries={};lines=[];areas=[];places=[];trees=[]
    Features().apply_file(str(PBF),locations=True,idx='flex_mem')
    print('features',len(boundaries),len(lines),len(areas),flush=True)
    for n in osmium.FileProcessor(str(PBF),osmium.osm.NODE).with_filter(osmium.filter.KeyFilter('place','office','amenity','government','natural','addr:town')):
        if not inside(n.location):continue
        if n.tags.get('natural')=='tree':trees.append(xy(n.location))
        elif n.tags.get('name') or n.tags.get('name:zh'):places.append(('node',n.id,dict(n.tags),xy(n.location)))
    print('places',len(places),len(trees),flush=True)
    with (HERE/'features.tmp').open('wb') as fp:pickle.dump((boundaries,lines,areas,places,trees),fp,protocol=5)
