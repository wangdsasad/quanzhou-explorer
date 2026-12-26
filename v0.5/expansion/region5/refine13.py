"""Keep only proven continuous portions. Record removed intervals and physical failure causes."""
import sys
from build13 import *
from context13 import read,save
def unique(cs):
    # Town boundaries may share the same OSM centreline. Retain the complete
    # trace once and preserve both frontage origins without cloning a house.
    groups=defaultdict(list);contained=set()
    for c in sorted(cs,key=lambda c:-c['corridorLengthM']):
        trace=LineString(c['points'])
        for previous,other in groups[c['wayId']]:
            if not previous.covers(trace):continue
            log('shared alignment',c['id'],other['id'],c['town'],other['town'])
            other.setdefault('sharedTowns',[]).append(c['town'])
            other['summary']+='与'+c['town']+'共用部分街面。'
            for b in c['buildings']:
                b['frontageTown']=c['town']
                other['buildings'].append(b)
            contained.add(c['id'])
            break
        else:groups[c['wayId']].append((trace,c))
    return [c for c in cs if c['id'] not in contained]
def split(c,check,bs,delta,loss):
    spans=[]
    for run in check['runs']+check['gaps']:
        spans.append([max(0,run['from']-max(.9,delta+.5)),run['to']+max(.9,delta+.5),run.get('cause','pavement')])
    if check['entryClear'] is False:
        d=c['corridorLengthM']/2
        spans.append([d-1.5,d+1.5,'entry'])
    if not spans:return [{**c,'buildings':bs}]
    line=LineString(c['points']);length=line.length
    loss.append(dict(id=c['id'],originRoadId=c['originRoadId'],spans=spans,length=length))
    pos=0;parts=[]
    def keep(start,end):
        if end-start<8:return
        frag=substring(line,start,end)
        points=[snap(p) for p in frag.coords]
        cur=LineString(points)
        code=ident((c['originRoadId'],points[0],points[-1],len(points)))
        mid=cur.length/2
        a=tangent(cur,mid)
        bs2=[b for b in bs if cur.distance(Point(b['roadPoint']))<.001]
        parts.append({**c,'id':'q5-c-'+code,'roadId':'q5-r-'+code,'points':points,
                      'entry':snap(pt(cur,mid)),'heading':round(atan2(cos(a),sin(a)),7),
                      'buildings':bs2,'corridorLengthM':round(cur.length,2)})
    for a,b,_ in sorted(spans):
        keep(pos,a);pos=max(pos,b)
    keep(pos,length)
    return parts
def run(src,report,dest):
    report=read(CACHE/report)
    delta=report['summary']['step']
    cs=read(CACHE/src/'corridors.json')
    fps=read(CACHE/src/'footprints.json')
    checks={r['id']:r for r in report['rows'] if r['id'].startswith('q5-')}
    tested={b['id']:b for b in report['buildings'] if b['id'].startswith('q5-')}
    assert set(checks)=={c['id'] for c in cs}
    final=[];loss=[]
    for c in cs:
        check=checks[c['id']]
        assert abs(check['meters']-c['corridorLengthM'])<.02
        bs=[b for b in c['buildings'] if tested[b['id']]['ok']]
        final.extend(split(c,check,bs,delta,loss))
    final=unique(final)
    towns=read(HERE/'towns.json')
    assert all(sum(1 for c in final if key(c)==key(t))>1 for t in towns)
    assert all(sum(len(c['buildings']) for c in final if key(c)==key(t))>1 for t in towns)
    log('legacy before integration',report['summary']['counts']['missingLegacy'][:12])
    log('adjusted',len(loss),'buildings',Counter(b.get('reason') for b in tested.values() if not b['ok']))
    if dest=='publish':
        s=report['summary']
        assert not loss and len(cs)==len(final)
        assert all(b['present'] and b['ok'] for b in tested.values())
        assert not s['counts']['missingLegacy']
        assert not any(s[k] for k in ('failedDoors','missingBuildings','faults','entry','poiBlocked','linkBlocked'))
        assert s['links']==554 and s['pois']>=135 and s['towns']==100
        assert s['coverage'][0]['streets']==4979 and not s['coverage'][1]['uncovered']
        assert s['audit']['ok']
        assert delta<=.25
    out=HERE if dest=='publish' else CACHE/dest
    export(out,towns,final,fps,dest=='publish')
    save(CACHE/(dest+'-adjustments.json'),dict(streets=loss,buildings=[b for b in tested.values() if not b['ok']]))
if __name__=='__main__':run(*sys.argv[1:])
