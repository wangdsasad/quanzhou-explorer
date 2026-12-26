from pathlib import Path
import osmium, json, hashlib, math, sys
from shapely import Point,LineString,Polygon,union_all,get_parts
sys.stdout.reconfigure(encoding='utf8')
here=Path(__file__).resolve().parent
root=here.parents[1]
raw=lambda p:json.loads((root/p).read_text(encoding='utf8'))
pbf=Path.home()/'AppData/Local/Temp/qz-osm/fujian-latest.osm.pbf'
assert hashlib.sha256(pbf.read_bytes()).hexdigest()==raw('expansion/geo/sources.json')['pbf']['sha256']
orig=Path('../data/source/quanzhou-old-town.osm')
p=lambda n:((n.lon-118.5865803)*101020,(24.9153194-n.lat)*110770)
center=Point(-27,1744)
class Scan(osmium.SimpleHandler):
 def __init__(self):
  super().__init__()
  self.nodes={};self.ways={};self.relations={}
 def node(self,n):
  v=p(n.location)
  if math.hypot(v[0]+27,v[1]-1744)<250:self.nodes[n.id]=(v,dict(n.tags))
 def way(self,w):
  pts=[p(n.location) for n in w.nodes if n.location.valid()]
  if len(pts)<2:return
  bounds=[min(q[i] for q in pts) for i in (0,1)]+[max(q[i] for q in pts) for i in (0,1)]
  if bounds[0]>103 or bounds[1]>1874 or bounds[2]<-157 or bounds[3]<1614:return
  if LineString(pts).distance(center)<130:self.ways[w.id]=dict(points=pts,tags=dict(w.tags),refs=[n.ref for n in w.nodes])
 def relation(self,r):
  m=[(v.type,v.ref,v.role) for v in r.members if (v.type=='w' and v.ref in self.ways) or (v.type=='n' and v.ref in self.nodes)]
  if m:self.relations[r.id]=dict(tags=dict(r.tags),members=m)
ids={i:1562019504+i-1542 for i in range(1542,1556)}
def analyse(source):
 scan=Scan();scan.apply_file(str(source),locations=True,idx='flex_mem')
 shapes={i:Polygon(scan.ways[v]['points']) for i,v in ids.items()}
 compound=union_all(list(shapes.values()))
 target=shapes[1542].union(shapes[1543])
 ways=scan.ways
 def candidates(tags):
  return any(k in tags for k in ('entrance','door','tunnel','covered','passage','access','indoor','level','building:part','min_height','building:min_level','layer','foot')) or tags.get('barrier') in ('gate','lift_gate','swing_gate','entrance')
 local={v:dict(tags=w['tags'],dist=round(LineString(w['points']).distance(compound),3),points=w['points']) for v,w in ways.items() if LineString(w['points']).distance(compound)<40}
 roads=sorted([(w['dist'],v,w['tags']) for v,w in local.items() if 'highway' in w['tags']])
 features={v:w['tags'] for v,w in local.items() if candidates(w['tags'])}
 tagged={k:dict(tags=tags,dist=round(compound.distance(Point(q)),4),xz=q) for k,(q,tags) in scan.nodes.items() if tags and (compound.distance(Point(q))<40 or candidates(tags))}
 check={}
 for i in (1542,1543):
  a=shapes[i]
  occupied=union_all([b for j,b in shapes.items() if i!=j])
  shells=union_all([Polygon(q.exterior) for q in get_parts(occupied)])
  shared={j:round(a.boundary.intersection(b.boundary).length,4) for j,b in shapes.items() if i!=j and a.boundary.intersection(b.boundary).length>.0001}
  check[i]=dict(tags=ways[ids[i]]['tags'],centroid=list(a.centroid.coords[0]),perimeter=a.length,shared=shared,open=a.boundary.difference(occupied).length,enclosed=shells.contains(a),outerDistance=a.distance(shells.boundary))
 lots=raw('expansion/geo/base.json')['lots']
 for i,shape in shapes.items():
  rect=shape.minimum_rotated_rectangle
  assert math.dist(rect.centroid.coords[0],lots[i][:2])<.01
 related={k:r for k,r in scan.relations.items() if any((v=='w' and n in local) or (v=='n' and n in tagged) for v,n,role in r['members'])}
 print(source.name,check,flush=True)
 print('roads',roads[:8],'features',features,'tagged',tagged,'related',related,flush=True)
 return dict(file=source.name,sha256=hashlib.sha256(source.read_bytes()).hexdigest(),check=check,localWays=local,roads=roads,possibleWays=features,taggedNodes=tagged,relations=related,sourceIds=ids)
results=[analyse(orig),analyse(pbf)]
(here/'enclosures.json').write_text(json.dumps(results,indent=2,ensure_ascii=False),encoding='utf8')

