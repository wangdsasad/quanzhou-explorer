"""Compile the game's transport permissions from the same frozen local OSM snapshot as the roads."""
import argparse, hashlib, json, math, os
from collections import defaultdict, Counter
from pathlib import Path
import osmium

root=Path(__file__).resolve().parents[1]
def read(name):
    return json.loads((root/(name+'.json')).read_text(encoding='utf8'))
parser=argparse.ArgumentParser()
parser.add_argument('--pbf',type=Path,default=Path(os.environ.get('TEMP','.'))/'qz-osm/fujian-latest.osm.pbf')
parser.add_argument('--check',action='store_true')
args=parser.parse_args()
digest=hashlib.sha256(args.pbf.read_bytes()).hexdigest()
assert digest==read('expansion/geo/sources')['pbf']['sha256'],'Snapshot does not match road sources'
roads=sum((read(k)['roads'] for k in ('public/region','../v0.3/expansion/geo/base','expansion/region5/base')),[])
start=read('src/roadRouterAccess')['start']
import base64
raw=read('src/roads/roadIndex')
codes=base64.b64decode(raw['data'])
def tags(i):
    if i<start:return {}
    j=2*(i-start)
    return raw['table'][codes[j]+256*codes[j+1]]
fast={'motorway','motorway_link','trunk','trunk_link'}
def xy(loc,precision):
    return (round((loc.lon-118.5865803)*101020,precision),round((24.9153194-loc.lat)*110770,precision))
def key(q):
    return f'{round(q[0]*100)},{round(q[1]*100)}'
def blocked(t):
    deny={'private','no','permit','customers','agricultural','forestry','delivery','military','destination'}
    return (any(t.get(k) in deny for k in ('access','motor_vehicle','vehicle','motorcar')) or
            any(t.get(k,'no') not in ('no','0','false','') for k in ('bridge','tunnel','covered','layer')) or
            t.get('area')=='yes' or t.get('junction')=='roundabout' or t.get('construction') is not None)
signals={}
legacy={tuple(q) for w,_,b,pts in roads[:start] if not b and 5<=w<9.5 for q in pts}
for n in osmium.FileProcessor(args.pbf,osmium.osm.NODE).with_filter(osmium.filter.TagFilter(('highway','traffic_signals'))):
    if n.tags.get('traffic_signals') not in ('blinker','stop','blink_mode'):
        for precision in (1,2):signals[xy(n.location,precision)]=n.id
signids=set(signals.values())
signalways=defaultdict(set)
ways=defaultdict(set)
incoming=defaultdict(set)
outgoing=defaultdict(set)
banned=set()
for rel in osmium.FileProcessor(args.pbf,osmium.osm.RELATION).with_filter(osmium.filter.TagFilter(('type','restriction'))):
    for m in rel.members:
        if m.role=='via' and m.type=='n':banned.add(m.ref)
types=fast|{'primary','secondary','tertiary','residential','unclassified','primary_link','secondary_link','tertiary_link'}
for w in osmium.FileProcessor(args.pbf).with_locations().with_filter(osmium.filter.EntityFilter(osmium.osm.WAY)).with_filter(osmium.filter.KeyFilter('highway')):
    hw=w.tags.get('highway')
    if hw not in types or blocked(w.tags):continue
    way=w.id
    direction={'yes':1,'1':1,'-1':-1,'true':1}.get(w.tags.get('oneway'),0)
    if hw in fast and not direction:continue
    nodes=[n for n in w.nodes if n.location.valid()]
    if len(nodes)<2:continue
    for i,n in enumerate(nodes):
        if n.ref in signids:signalways[n.ref].add(way)
        if i and direction>=0 or i+1<len(nodes) and direction<=0:incoming[n.ref].add(way)
        if i and direction<=0 or i+1<len(nodes) and direction>=0:outgoing[n.ref].add(way)
    if hw in fast or any(n.ref in signids or xy(n.location,1) in legacy for n in nodes):
        for precision in (1,2):
            points=[xy(n.location,precision) for n in nodes]
            for i,(a,b) in enumerate(zip(points,points[1:])):
                if a!=b:ways[a,b].add((way,hw,direction,nodes[i].ref,nodes[i+1].ref))
approved=[]
junctions=defaultdict(list)
directions={}
old={}
for i,(width,kind,bridge,p) in enumerate(roads):
    t=tags(i)
    if width<3.2 or len(p)<2 or bridge or t.get('separated') or t.get('restricted') or t.get('noMotor'):continue
    pts=[tuple(q) for q in p]
    possible=[q for q in pts if q in signals]
    if t.get('highway') not in fast and not possible and i>=start:continue
    # Require directed edges. A street name, nearby road or isolated vertex is insufficient.
    hits=[next(iter(s)) for a,b in zip(pts,pts[1:]) if len(s:=ways.get((a,b),()))==1]
    if not hits or len({h[0] for h in hits})!=1:continue
    way,hw,direction=hits[0][:3]
    if i<start and direction and hw not in fast and 5<=width<9.5 and len(hits)>=2:
        old[i]=(direction,len(hits),len(pts)-1,way)
    if t.get('highway') in fast:
        if hw!=t['highway'] or direction!=t['direction'] or not direction:continue
        if len(hits)!=len(pts)-1:continue
        a,b=hits[0][3],hits[-1][4]
        if direction<0:a,b=b,a
        if not (incoming[a]-{way} and outgoing[b]-{way}):continue
        if a in banned or b in banned:continue
        approved.append([i,way,a,b,hw])
    elif hw in fast:continue
    for q in possible:
        node=signals[q]
        if way not in signalways[node] or node in banned:continue
        junctions[node].append((q,i,way,direction))
used=[]
for node,parts in sorted(junctions.items()):
    if len({a[2] for a in parts})<2:continue
    q=parts[0][0]
    if sum(1 if list(q) in (roads[i][3][0],roads[i][3][-1]) else 2 for _,i,_,_ in parts)<3:continue
    used.append(dict(node=node,zone=key(q),roads=[a[1] for a in parts],ways=[a[2] for a in parts]))
    for _,i,_,direction in parts:
        if i<start and direction:directions[i]=direction
directions.update({i:d for i,(d,_,_,_) in old.items()})
doc={'sha256':digest,'attribution':'© OpenStreetMap contributors · ODbL 1.0','signals':used,
     'legacyColumns':['road','direction','matchedSegments','segments','way'],
     'legacy':[[i,*record] for i,record in sorted(old.items())],
     'expressColumns':['road','way','entryNode','exitNode','highway'],'express':approved}
def encode(obj):return json.dumps(obj,separators=(',',':'),ensure_ascii=False)
lines=['// Generated by tools/build-mobility-catalog.py from the pinned OSM input.',
       '// © OpenStreetMap contributors · ODbL 1.0. Only surveyed surface chains qualify.',
       'export const surveyOffset='+str(start),
       'export const expressRoads=new Set<number>('+encode([a[0] for a in approved])+')',
       'export const signalRoads=new Map<string,number[]>('+encode([[s['zone'],s['roads']] for s in used])+')',
       'export const signalDirections=new Map<number,number>('+encode(sorted(directions.items()))+')']
for path,data in [('src/traffic/survey.ts','\n'.join(lines)+'\n'),('验收/交通三四期/路网依据.json',encode(doc)+'\n')]:
    file=root/path
    if args.check:assert file.read_text(encoding='utf8')==data,path
    else:
        file.parent.mkdir(exist_ok=True,parents=True)
        file.write_text(data,encoding='utf8',newline='\n')
print(len(approved),Counter(a[-1] for a in approved),used,'directions',len(directions))
