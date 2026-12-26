"""Check serialized outputs against OSM geometry, not merely the JSON schema."""
from settlements import *
from scan import PBF
import hashlib,osmium
from shapely import distance,points
def load(f):return json.loads((HERE/f).read_text('utf8'))
def digest(f):return hashlib.sha256(f.read_bytes()).hexdigest()
def check():
    m=load('roadMeta.json');w=load('ways.json');b=load('base.json');p=load('parcels.json')
    ts=load('towns.json');vl=load('settlements.json')
    tmap={r['town']:r for r in ts}
    oldTowns={r['town'] for r in json.loads((GEO/'streets.json').read_text('utf8'))}
    assert not oldTowns.intersection(tmap) and len(oldTowns)+len(tmap)==100 and len(ts)==72
    assert Counter(t['stage'] for t in ts)=={1:8,2:19,3:45}
    assert all(v['district'] in DISTRICTS and v['town'] in DISTRICTS[v['district']].split() for v in ts+w+p)
    assert all(Polygon(a[0],a[1:]).is_valid for k in ('water','parks') for a in b[k])
    assert all(Polygon(a).is_valid for v in b['boundaries'] for a in v['rings'])
    assert all(Polygon(a['ring'],a.get('innerRings',[])).is_valid and min(a['w'],a['d'],a['h'])>0 for a in p)
    assert len({a['buildingId'] for a in p})==len(p) and len(set(a['roadId'] for a in w))==len(w)
    assert len(m)==len(b['roads']) and b['origin']==old['origin'] and not b['lots']
    assert all(v['adminLevel']==6 or v['name'] in townIds for v in b['boundaries'])
    assert all(v['townBasis']!='place' or v.get('estimated') for v in ts)
    assert all(Polygon(a['ring']).area>0 for a in p)
    labels={t['town']:townPolys[j] for j,t in enumerate(ts)}
    rows,extra=windows()
    assert rows==vl
    for name,g in extra.items():labels[name]=labels[name].union(g)
    labels={k:v.buffer(.03) for k,v in labels.items()}
    for g in labels.values():prepare(g)
    original={i:(t,LineString(ps)) for i,t,ps in L if t.get('highway') and len(ps)>=2}
    perTown=[];subset=defaultdict(list);evidence=[];byId={v['osmNodeId']:v for v in vl}
    checks=Counter();total=0
    for n,r in enumerate(w):
        src,g=original[r['wayId']]
        track=LineString(r['points'])
        assert r['name']==(src.get('name:zh') or src.get('name','')) and track.length>0
        assert labels[r['town']].covers(track),(r['town'],r['roadId'])
        # Verify each supplied bend and the midpoint of every edge.
        mid=[((a[0]+b[0])/2,(a[1]+b[1])/2) for a,b in pairwise(r['points'])]
        err=max(distance(points(r['points']+mid),g))
        assert err<.025,(r['roadId'],err)
        checks['samples']+=len(r['points']+mid)
        total+=track.length
        idx=r['baseIndex']
        if idx>=len(oldLines):assert m[idx-len(oldLines)]['wayId']==r['wayId']
        if idx<0:checks['legacyWithoutBaseIndex']+=1
        if r['walkable'] and not r['bridge'] and not r['tunnel']:subset[r['town']].append(r)
        if r['town'] in ('向阳乡','九都镇','洪梅镇','码头镇'):
            evidence.append(dict(roadId=r['roadId'],osm='https://www.openstreetmap.org/way/'+str(r['wayId']),town=r['town'],name=r['name'],ref=r.get('ref',''),highway=r['highway'],bridge=r['bridge'],walkable=r['walkable'],meters=round(track.length,2),nearestPlaceIds=r.get('villageNodes') or [tmap[r['town']]['osmNodeId']],villages=[byId[i]['name'] for i in r.get('villageNodes',[])],estimatedTown=True))
    for row in ts:
        name=row['town'];rs=subset[name]
        ids={r['wayId'] for r in rs}
        assert len(ids)>=2,(name,ids)
        perTown.append(dict(**row,surfaceCandidateFragments=len(rs),surfaceUniqueWays=len(ids),surfaceMeters=round(sum(LineString(r['points']).length for r in rs),2),osmParcels=sum(r['town']==name for r in p)))
    for n,(r,a) in enumerate(zip(m,b['roads'])):
        assert r['baseIndex']==n+len(oldLines) and a[0]==r['width'] and a[2]==int(r['bridge'])
        assert max(distance(points(a[3]),original[r['wayId']][1]))<.01
    sources={'attribution':b['credit'],'license':'https://www.openstreetmap.org/copyright','pbf':'https://download.geofabrik.de/asia/china/fujian-latest.osm.pbf','sha256':digest(PBF),'size':PBF.stat().st_size,'snapshot':osmium.io.Reader(str(PBF)).header().get('osmosis_replication_timestamp'),'projection':'x=(lon-118.5865803)*101020, z=(24.9153194-lat)*110770','oldBaseSha256':digest(GEO/'base.json'),'officialRoster':'https://tjj.quanzhou.gov.cn/zwgk/zfxxgk/fdzdgknr/tjxx/ndsj/202612/P020261218357626985669.pdf#page=26','villageTitles':sum(map(len,gov.values())),'publishedOutputSHA256':{k:digest(HERE/(k+'.json')) for k in ('towns','base','ways','roadMeta','parcels','streams','settlements','villageDirectory','coastalWater')}}
    summary=dict(status='verified GIS source geometry only',oldTownCount=len(oldTowns),newTownCount=len(ts),boundaryTowns=len(townIds),estimatedTowns=len(ts)-len(townIds),villageNodes=len(vl),osmParcels=len(p),townsWithParcels=len({r['town'] for r in p}),fragments=len(w),sourceWays=len({v['wayId'] for v in w}),km=round(total/1000,3),incrementRoads=len(m),bridges=sum(a['bridge'] for a in m),tunnels=sum(a['tunnel'] for a in m),water=len(b['water']),parks=len(b['parks']),coastlines=len(b['shorelines']),widthBasis=Counter(a['widthBasis'] for a in m),heightBasis=Counter(a['heightBasis'] for a in p),**checks)
    save('sources11.json',sources);save('coverage11.json',dict(summary=summary,coverage=perTown));save('ruralEvidence.json',evidence)
    print(summary)
if __name__=='__main__':check()
