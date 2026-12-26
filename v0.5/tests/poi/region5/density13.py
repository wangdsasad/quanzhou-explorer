"""Append inferred local frontage rows to the locked q5 catalogue in a test folder only."""
from pathlib import Path
import sys,copy,shutil
sys.path.insert(0,str(Path(__file__).resolve().parents[3]/'expansion/region5'))
from build13 import *

LOCK=read(CACHE/'selection13.json')['release']
def base():
    src=HERE
    if hashlib.sha256((HERE/'corridors.json').read_bytes()).hexdigest()!=LOCK['corridors.json']:
        src=CACHE/'reconstructed'
    for name,digest in LOCK.items():
        assert hashlib.sha256((src/name).read_bytes()).hexdigest()==digest,name
    cs=read(src/'corridors.json')
    assert len(cs)==11033 and sum(len(c['buildings']) for c in cs)==32649
    return cs
def compare(cs,original):
    ids=set()
    for before,after in zip(original,cs,strict=True):
        bs=before['buildings']
        assert before=={**after,'buildings':after['buildings'][:len(bs)]}
        for b in after['buildings'][len(bs):]:
            assert b['id'].startswith('q5-d-') and b['id'] not in ids and b['basis']=='inferred'
            ids.add(b['id'])
    return ids
def write_draft(cs,name):
    assert name.isalnum()
    ids=compare(cs,base())
    assert 0<len(ids)<=4000
    out=CACHE/name
    export(out,read(HERE/'towns.json'),cs,read(HERE/'footprints.json'))
    for f in ('streets.json','footprints.json'):
        assert (out/f).read_bytes()==(HERE/f).read_bytes()
    shutil.copyfile(HERE/'towns.json',out/'towns.json')
    save(out/'sources13.json',dict(locked=LOCK,doorTargets=read(ROOT/'src/roadRouterTowns.json'),count=len(ids)))

class Rows(Frontages):
    def __init__(self,cs):
        _,static,roads=mask_data(read(HERE/'base.json'))
        # Protect existing landings, the actual surface of all current paths,
        # and pending game footpaths even before their release export.
        for f in [ROOT/'tests/router/staged.json',ROOT/'tests/router/combined.json',ROOT/'src/roadRouterLinks.json']:
            if f.exists():
                static.extend(LineString(r['points']).buffer(r['width']/2+1.6) for r in read(f))
        static.extend(Point(c['entry']).buffer(3.5) for c in cs)
        static.extend(house(b).buffer(1,quad_segs=2,join_style='mitre') for c in cs for b in c['buildings'])
        static.extend(LineString(b.get('doorPath',[b['door'],b['roadPoint']])).buffer(1.25,quad_segs=2)
                      for c in cs for b in c['buildings'])
        self.homes=STRtree([Point(b['x'],b['z']) for c in cs for b in c['buildings']
                           if b.get('locationBasis') in ('settlement','landuse') or b['basis']=='footprint'])
        super().__init__(cs,read(HERE/'parcels.json'),static,roads)
        self.residential=STRtree([line for c,line in zip(cs,self.lines) if c['highway'] in ('residential','living_street')])
        self.housing=STRtree([self.uses.geometries[i] for i,t in enumerate(self.types) if t in ('residential','retail','commercial')])
        self.ids={c['id']:i for i,c in enumerate(cs)}
        self.starts=[]
        for town,target in read(ROOT/'src/roadRouterTowns.json').items():
            if target in self.ids:
                i=self.ids[target]
                assert '/'.join(key(cs[i]))==town
                self.starts.append(i)
        assert len(self.starts)==72
    def nearby(self,p,c):
        use,basis=self.land(p)
        if use:return use,basis
        if self.housing.query(p,predicate='dwithin',distance=85).size:return 'residential','near-landuse'
        if c['highway'] in ('residential','living_street'):return 'residential','residential-road'
        if self.residential.query(p,predicate='dwithin',distance=100).size:return 'residential','near-residential-road'
        if self.homes.query(p,predicate='dwithin',distance=150).size>=2:return 'residential','near-settlement'
        return None,None
    def add_home(self,i,u,side):
        line,c=self.lines[i],self.cs[i]
        hwy=c['highway']
        code='q5-d-'+ident((c['id'],round(u,3),side))
        rng=random.Random(code)
        q=pt(line,u)
        a=tangent(line,u)+(pi if side>0 else 0)
        a=round(atan2(sin(a),cos(a)),7)
        nx,nz=-sin(a),cos(a)
        use,basis=self.nearby(Point(q[0]-nx*13,q[1]-nz*13),c)
        if not use:return False
        # Keep view triangles open at a perpendicular road crossing.
        for j in self.targets.query(Point(q),predicate='dwithin',distance=21):
            if j==i:continue
            other=self.lines[j]
            if other.distance(Point(q))>self.cs[j]['width']/2+5:continue
            if abs(sin(a-tangent(other,other.project(Point(q)))))>.43:return False
        block=random.Random(c['id']+str(side)+'-'+str(int(u//60)))
        urban=c['town'].endswith('街道')
        if use=='industrial':kind='industrial'
        elif use in ('shop','commercial','retail') or rng.random() < (
            .65 if hwy in ('tertiary','secondary','primary','pedestrian') else .24):kind='retail'
        elif urban and rng.random()<.42:kind='apartments'
        else:kind='residential'
        w=round(rng.uniform(7.2,9.5),2)
        d=round(rng.uniform(8,13),2)
        if kind=='industrial':w=round(w*1.38,2);d+=4
        setback=round(c['width']/2+block.uniform(2.75,4.3)+rng.uniform(-.35,.35),2)
        for tryw,tryd,extra in [(w,d,0),(6.5,7.6,.45),(7.2,8.4,3.7),(7.8,9.2,8.4)]:
            x,z=snap([q[0]-nx*(setback+extra+tryd/2),q[1]-nz*(setback+extra+tryd/2)])
            shape=rect(x,z,tryw+.5,tryd+.5,a)
            if intersects(self.roadway,shape) or intersects(self.raw,shape) or not self.clear(shape):continue
            start=[x+nx*(tryd/2+1.2),z+nz*(tryd/2+1.2)]
            link=LineString([start,q]).buffer(.87,quad_segs=2)
            if not self.clear(link) or intersects(self.raw,link):continue
            b=dict(id=code,x=x,z=z,w=tryw,d=tryd,yaw=-a,locationBasis=basis,**appearance(rng,kind,c))
            self.add(i,b,shape,start,q)
            return True
        return False
    def jobs(self,home,radius=425):
        origin=self.cs[home]
        ax,az=origin['entry'];hx,hz=sin(origin['heading']),cos(origin['heading'])
        p=Point(ax,az)
        jobs=[]
        for i in self.targets.query(p,predicate='dwithin',distance=radius):
            c=self.cs[i]
            if key(c)!=key(origin) or c.get('island') or c['highway'] in ('path','track','cycleway','steps','bridleway','footway'):continue
            line=self.lines[i]
            if line.length<14:continue
            mid=line.project(p)
            for side in [-1,1]:
                # Shared building line with two staggered, varied frontage rows.
                start=max(mid-radius,6)
                u=start+random.Random(c['id']+str(side)).uniform(0,9)
                while u<min(line.length-5,mid+radius):
                    x,z=pt(line,u);dx=x-ax;dz=z-az
                    dist=hypot(dx,dz);forward=dx*hx+dz*hz;lat=abs(dx*hz-dz*hx)
                    if dist<=radius:
                        score=dist+.26*lat+.44*max(0,-forward)+(0 if i==home else 35)
                        if forward>0 and lat<forward*.58:score*=.8
                        jobs.append((score,int(i),u,side))
                    u+=11.55
        return sorted(jobs)
    def fill(self):
        options=[]
        for i in self.starts:
            c=self.cs[i]
            jobs=self.jobs(i)
            for score,j,u,side in jobs:
                if score>235 or self.counts[key(c)]>=53:options.append((score,i,j,u,side));continue
                self.add_home(j,u,side)
            log(c['town'],self.counts[key(c)])
        log('core',sum(self.counts.values()))
        # Where the entrance is in open country, follow the same street
        # to a real settlement or nearby residential way. No inferred
        # junction by itself is evidence for adding a neighbourhood.
        for i in self.starts:
            k=key(self.cs[i])
            if self.counts[k]>=32:continue
            for score,j,u,side in self.jobs(i,1450):
                if self.counts[k]>=32:break
                self.add_home(j,u,side)
            log('sparse',self.cs[i]['town'],self.counts[k])
        for score,i,j,u,side in sorted(options,key=lambda e:(e[0]+6*self.counts[key(self.cs[e[1]])],e[1:])):
            if sum(self.counts.values())>=3890:break
            self.add_home(j,u,side)
        log('total',sum(self.counts.values()))

if __name__=='__main__':
    if not (CACHE/'context.json').exists():extract()
    cs=base()
    model=Rows(cs)
    log('reserved all old buildings and paths')
    model.fill()
    write_draft(cs,sys.argv[1] if len(sys.argv)>1 else 'density')
