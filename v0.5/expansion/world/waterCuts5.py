"""Find unbridged centre lines submerged by OSM water, without deleting
a road ID or granting a water exception. Store exact source segments/stations."""
import json
from pathlib import Path
from shapely import STRtree, LineString, Polygon, unary_union
root=Path(__file__).resolve().parents[2]
def read(path):
    return json.loads((root/path).read_text(encoding='utf8'))
def parts(geom):
    if geom.is_empty:return
    if geom.geom_type=='LineString':yield geom
    else:
        for g in getattr(geom,'geoms',[]):yield from parts(g)
base=read('expansion/region5/base.json')
legacy=read('expansion/geo/base.json')['roads']
origin=len(legacy)
meta=read('expansion/region5/roadMeta.json')
approved=read('tests/geo/crossings.json')
original=[r for r in read('expansion/world/waterCrossings.json') if r['id'].startswith('inferred:')]
assert len(original)==32 and len(approved)==len({r['id'] for r in approved})==17
roads=legacy+base['roads']
decks={}
for span in approved:
    i=int(span['roadId'].split(':')[1])
    w,_,bridge,line=roads[i]
    assert span['id'].startswith('inferred5:') and span['kind']=='stream' and not bridge and w==span['width']
    assert span['water'] and span['nodes'] and span['streets'] and 0<span['wetMeters']<15
    if i>=origin:assert str(meta[i-origin]['wayId'])==str(span['road'])
    span['basis']='推估过水路面，结构未核'
    for p in span['parts']:
        j=p['index']
        assert line[j:j+2]==[p['a'],p['b']] and 0<=p['start']<p['end']<=LineString(line[j:j+2]).length+1e-5
        decks.setdefault((i,j),[]).append((p['start'],p['end'],span['id']))
restored={}
water=[Polygon(r[0],r[1:]) for r in base['water']]
tree=STRtree(water)
out=[]
for i,(width,_,bridge,points) in enumerate(base['roads']):
    if bridge:continue
    line=LineString(points)
    hits=tree.query(line,predicate='intersects')
    if not len(hits):continue
    wet=unary_union([water[j] for j in hits])
    cuts=[]
    for index,(a,b) in enumerate(zip(points,points[1:])):
        edge=LineString([a,b])
        if edge.length<.1 or not wet.intersects(edge):continue
        for piece in parts(wet.intersection(edge)):
            start,end=sorted(edge.project(p) for p in piece.boundary.geoms)
            if end-start<.001:continue
            # Keep other cuts on the very same road. An approved interval
            # must span a complete wet slice, including bends at vertices.
            restoredHere=False
            for lo,hi,id_ in decks.get((origin+i,index),[]):
                if hi<=start or lo>=end:continue
                assert lo<=start+1e-5 and hi>=end-1e-5 and not restoredHere
                restored[id_]=restored.get(id_,0)+end-start
                restoredHere=True
            if restoredHere:continue
            cuts.append(dict(index=index,a=a,b=b,start=round(start,7),end=round(end,7)))
    if cuts:
        assert meta[i]['baseIndex']==origin+i and not meta[i]['bridge']
        out.append(dict(roadId='base:'+str(origin+i),road=origin+i,wayId=meta[i]['wayId'],width=width,parts=sorted(cuts,key=lambda p:(p['index'],p['start']))))
for span in approved:
    if int(span['roadId'][5:])>=origin:assert abs(restored[span['id']]-span['wetMeters'])<.00001
assert len(restored)==13
(root/'expansion/world/waterCuts5.json').write_text(json.dumps(out,separators=(',',':'))+'\n',encoding='utf8')
(root/'expansion/world/waterCrossings.json').write_text(json.dumps(original+approved,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
print('crossings',len(original),'+',len(approved),'restored wet m',sum(r['wetMeters'] for r in approved))
print('unbridged roads',len(out),'cuts',sum(len(r['parts']) for r in out),'wet m',round(sum(p['end']-p['start'] for r in out for p in r['parts']),2))
