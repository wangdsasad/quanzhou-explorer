from common import *
from shapely.ops import substring
def assemble():
    out=[]
    for group in [11,12,13,14]:
        path=here.parent/f'layers{group}.json'
        if not path.exists():continue
        rows=json.loads(path.read_text(encoding='utf-8-sig'))
        for row in rows:
            r=dict(row)
            line=LineString(r['points']);L=line.length
            a,b,h,t=(float(r[k]) for k in ('start','end','rise','ramp'))
            assert -.00001<=a<b<=L+.00001 and 0<=2*t<=b-a+.00001 and 0<=h<=.35*t+.000001,(r['id'],a,b,h,t,L)
            a=max(0,a);b=min(b,L)
            s=[a,a+t,b-t,b]
            d=0
            for p,q in zip(r['points'],r['points'][1:]):
                d+=math.dist(p,q)
                if a<d<b:s.append(d)
            stations=[]
            for x in sorted(s):
                if not stations or x-stations[-1]>.00001:stations.append(x)
            r['deck']=[list(line.interpolate(x).coords[0]) for x in stations]
            r['heights']=[max(0,h*min(1,(x-a)/t,(b-x)/t)) if t else 0 for x in stations]
            r['heights'][0]=r['heights'][-1]=0
            assert r['kind'] in ['footbridge','overpass','underAqueduct'] and len(r['deck'])>=2
            if r['kind']=='underAqueduct':assert 'aqueduct' in r and h==0
            r.setdefault('structureId',r['id'])
            out.append(r)
    for i,r in enumerate(out):
        for q in out[:i]:
            if q['id']==r['id']:assert q['points']==r['points'] and max(q['start'],r['start'])>=min(q['end'],r['end'])-.0001
    path=root/'expansion/world/layers5.json'
    path.write_text(json.dumps(out,separators=(',',':'),ensure_ascii=False)+'\n',encoding='utf8')
    print('compiled',len(out),collections.Counter(r['kind'] for r in out))
if __name__=='__main__':assemble()
