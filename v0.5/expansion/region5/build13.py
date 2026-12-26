"""Generate q5 street traces and buildable frontages, using only surveyed ways and parcels."""
from collections import Counter,defaultdict
from pathlib import Path
from math import sin,cos,atan2,hypot,pi,ceil
import csv,sys,json,hashlib,random,time,argparse
import shapely as S
from shapely import Point,Polygon,LineString,STRtree
from shapely.ops import substring
from context13 import CACHE,ROOT,HERE,read,save,extract,xy
T0=time.monotonic()
def log(*args):print(round(time.monotonic()-T0,1),*args,flush=True)
def key(r):return (r['district'],r['town'])
def ident(s):return hashlib.blake2b(str(s).encode(),digest_size=8).hexdigest()
def snap(p):return [round(v,4) for v in p]
def pt(line,d):return list(line.interpolate(d).coords[0])
def dot(a,b):return a[0]*b[0]+a[1]*b[1]
def vec(a,b):return [b[0]-a[0],b[1]-a[1]]
def tangent(line,d):
    a,b=pt(line,max(0,d-2)),pt(line,d+2)
    return atan2(b[1]-a[1],b[0]-a[0])
def rect(x,z,w,d,a):
    u,v=cos(a),sin(a)
    return Polygon([(x+u*i-v*j,z+v*i+u*j) for i,j in [(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)]])
def house(b):return rect(b['x'],b['z'],b['w'],b['d'],-b['yaw'])
def fields(rows):
    for rings in rows:
        if not rings or len(rings[0])<3:continue
        p=Polygon(rings[0],[r for r in rings[1:] if len(r)>=3])
        if not p.is_valid:p=p.buffer(0)
        if not p.is_empty:yield p
def intersects(idx,p):return idx.query(p,predicate='intersects').size>0
def walkable(w):
    if w.get('walkable') is False:return False
    if w.get('access') in ('no','private','customers','military','permit','delivery') or w.get('foot') in ('no','private'):return False
    if w.get('tunnel') not in ('no','0','',False,None) or w.get('bridge') not in ('no','0','',False,None):return False
    if w.get('layer') not in (0,None,'0',''):return False
    return w['highway'] in {'primary','secondary','tertiary','residential','living_street','unclassified','pedestrian','footway','cycleway','service','path','steps','track','road','bridleway'}
def pathparts(geom):
    if geom.geom_type=='LineString':
        if not geom.is_empty:yield geom
    elif hasattr(geom,'geoms'):
        for g in geom.geoms:yield from pathparts(g)
def label(w):
    typ={'service':'支路','footway':'步道','living_street':'生活街巷','pedestrian':'步行街','residential':'居住街巷','cycleway':'自行车道','path':'小径','steps':'台阶','track':'乡间道'}.get(w['highway'],'道路')
    return (w['ref']+' · ' if w.get('ref') else '')+'未命名'+typ+' · '+str(w['wayId'])
def mask_data(extra,release=False):
    old=read(ROOT/'public/region.json')
    base=read(HERE.parent/'geo/base.json')
    if extra:
        if release:
            # Reproduce the original candidate selection window before the
            # Donghai extension. Do not change the live water or validation.
            def area(src):
                return S.unary_union([Polygon(r).buffer(0) for b in src['boundaries']
                                      if b['adminLevel']==6 for r in b['rings']])
            source=old['water'][0]
            limit=Polygon(source[0],source[1:]).difference(area(extra).difference(area(base).buffer(350)))
            old['water'][0]=[list(r.coords) for r in [limit.exterior,*limit.interiors]]
        else:
            old['water'][0]=read(HERE.parent/'world/estuary5.json')['newRing']
    changes={item['index']:item['water'] for item in read(HERE.parent/'world/surfaceWater.json')['changes']}
    base['water']=[p for i,w in enumerate(base['water']) for p in changes.get(i,[w])]
    # Keep the previous scene independent of subsequent q5 map exports.
    frozen=ROOT.parent/'v0.4'
    geo=read(frozen/'expansion/world/sceneGeometry.json')
    old_bodies=[Polygon(b['ring']).buffer(.98,quad_segs=2,join_style='mitre') for b in geo['buildings']]
    sources=[old,base,extra]
    water=[p.buffer(1.05,quad_segs=2) for s in sources for p in fields(s.get('water',[]))]
    for district in ('fz','lc','jn','js'):
        for p in read(HERE.parent/district/'places.json'):
            x,z=xy(p['lon'],p['lat'])
            old_bodies.append(Point(x,z).buffer(p['radius']+5))
    # Do not lay new roads over v0.4 terrain buildings, custom sites or water.
    masks=STRtree(water+old_bodies)
    static=list(old_bodies)+water
    for s in sources:
        static.extend(fields(s.get('parks',[])))
        static.extend(rect(x,z,w+.4,d+.4,a) for x,z,w,d,a,*_ in s.get('lots',[]))
        static.extend(Point(x,z).buffer(2.55,quad_segs=4) for x,z,*_ in s.get('trees',[]))
    for b in read(HERE.parent/'geo/footprints.json'):static.append(Polygon(b['ring']).buffer(.3))
    for row in read(frozen/'tests/poi/全量通行清单.json'):
        if len(row['path'])>=2:static.append(LineString(row['path']).buffer(1.25,quad_segs=2))
    for group in ('fz','lc','jn','js'):
        for c in read(HERE.parent/group/'corridors.json'):
            static.extend(house(b).buffer(.3) for b in c['buildings'])
    for p in read((frozen if release else ROOT)/'src/roadRouterLinks.json'):
        static.append(LineString(p['points']).buffer(p['width']/2+1))
    streets=[(LineString(r['points']),r['width']) for r in geo['roads'] if len(r['points'])>=2]
    streets.extend((LineString(r['points']),r['width']) for r in read(HERE.parent/'geo/streets.json'))
    streets.extend((LineString(points),w) for s in sources for w,_,_,points in s.get('roads',[]) if len(points)>=2)
    return masks,static,streets

def traces(ways,masks,exclusions):
    out=[];seen=set();counts=Counter()
    for w in sorted(ways,key=lambda w:(not bool(w['name']),w['roadId'])):
        if not walkable(w):counts['restricted']+=1;continue
        src=LineString(w['points'])
        if src.length<6:counts['short']+=1;continue
        parts=src
        for j in masks.query(src,predicate='intersects'):
            parts=parts.difference(masks.geometries[j])
        if w['roadId'] in exclusions:
            for p in exclusions[w['roadId']]:
                parts=parts.difference(p)
        name=(w.get('name') or '').strip()
        if name in ('无','无名','无名路','未命名'):name=''
        for line in pathparts(parts):
            if line.length<(8 if name else 15):counts['clippedShort']+=1;continue
            points=[snap(p) for p in S.remove_repeated_points(line,.02).coords]
            line=LineString(points)
            if not line.is_simple or line.length<6:counts['invalid']+=1;continue
            signature=S.to_wkb(S.set_precision(line.simplify(.05),.1).normalize())
            if signature in seen:counts['duplicate']+=1;continue
            seen.add(signature)
            code=ident((w['roadId'],points[0],points[-1],len(points)))
            mid=line.length*.5
            a=tangent(line,mid)
            row=dict(id='q5-c-'+code,district=w['district'],town=w['town'],roadId='q5-r-'+code,
              originRoadId=w['roadId'],wayId=w['wayId'],baseIndex=w.get('baseIndex',-1),
              name=name or label(w),townBasis=w.get('townBasis','boundary'),nameBasis='OSM' if name else 'unnamed',points=points,width=min(60,max(1.2,w['width'])),
              entry=snap(pt(line,mid)),heading=round(atan2(cos(a),sin(a)),7),highway=w['highway'],bridge=False,
              summary='OSM 道路轴线。路宽、门位和立面按场景推估，非实拍。',sourceIds=[],buildings=[],
              corridorLengthM=round(line.length,2))
            if w.get('ref'):row['ref']=w['ref']
            if w.get('villageNodes'):row['villageNodes']=w['villageNodes']
            if w['wayId'] in (1189632841,770978291):
                row['island']=True
                row['summary']='离岛街段，未核实大陆步行连接。'+row['summary']
            if row['townBasis']!='boundary':row['summary']='镇街按 OSM 聚落邻近推定。'+row['summary']
            out.append(row)
    log('road selection',len(out),sum(c['corridorLengthM'] for c in out)/1000,counts)
    return sorted(out,key=lambda c:(key(c),bool(c.get('island')),c['nameBasis']!='OSM',c['id']))

def appearance(rng,kind,c,fp=None):
    waterfront=c['town'] in '东海街道 陈埭镇 深沪镇 金井镇 东园镇 百崎回族乡 洛阳镇 张坂镇 石井镇 水头镇 崇武镇 净峰镇 小岞镇 祥芝镇 鸿山镇 蚶江镇 永宁镇 锦尚镇 峰尾镇 后龙镇'.split()
    if kind=='industrial':
        h=rng.choice([7.6,8.4,9.3]);wall=rng.choice(['#b1b8b8','#d4cec2','#bab9ae']);roof=rng.choice(['#647882','#677775','#57667a'])
        form='pitched';note='浅色粉墙与低坡金属屋面';floors=1
    elif kind in ('retail','commercial'):
        floors=rng.choice([2,3,3,4,5]);h=round(3.15*floors+1,2)
        form='flat';wall=rng.choice(['#eed6bc','#e1cfad','#d9b49a','#d2ccc0','#cf9b81']);roof='#897966'
        note='沿街店面与骑楼式遮檐' if rng.random()<.45 else '沿街店面、浅色贴砖与阳台'
    elif kind=='apartments':
        floors=rng.choice([4,5,6,7,8]);h=round(3.1*floors+.45,2);form='flat'
        wall=rng.choice(['#ded0b7','#b6b5af','#ddba99','#d6c8b9']);roof='#80766c';note='中层住宅与连续阳台'
    elif waterfront and rng.random()<.57:
        floors=rng.choice([2,2,3,4]);h=3.2*floors+.3;form='flat'
        wall=rng.choice(['#c1bcb2','#a79e92','#ddd4bb','#c7c3ba']);roof='#827870';note='滨海石厝色调、石灰线脚与平屋顶'
    else:
        floors=rng.choice([1,2,2,3]);h=round(3.3*floors+.3,2);form=rng.choice(['flat','minnan','minnan','pitched'])
        wall=rng.choice(['#d5b092','#d7c4a8','#be8069','#c89c85','#d8b299']);roof=rng.choice(['#a55441','#8a4938','#ad5d42'])
        note='闽南红砖与红瓦坡顶' if form!='flat' else '浅色抹灰墙与红砖女儿墙'
    if fp:
        h=fp['h'];floors=max(1,round(h/3.3));form='flat'
        note='据 OSM 外墙轮廓生成，楼高与立面推估'
    return dict(h=round(h,2),floors=floors,kind=kind,wall=wall,roof=roof,roofType=form,
        style=note if fp else note+'，位置及外观推估',basis='footprint' if fp else 'inferred',sourceIds=[])

class Frontages:
    def __init__(self,corridors,parcels,permanent,roads):
        self.cs=corridors
        self.lines=[LineString(c['points']) for c in corridors]
        self.targets=STRtree(self.lines)
        self.footprints=[];self.counts=Counter();self.busy=defaultdict(list)
        ctx=read(CACHE/'context.json')
        self.nodes=list(ctx['nodes'])+[[f['x'],f['z'],'parcel',f['buildingId']] for f in parcels]
        self.nodes.extend([*v['placeXZ'],'place',v['osmNodeId']] for v in read(HERE/'settlements.json'))
        self.centres=STRtree([Point(x,z) for x,z,*_ in self.nodes])
        types=[];shapes=[]
        for kind,_,wkb in ctx['areas']:
            p=S.from_wkb(wkb)
            if kind in ('residential','commercial','retail','industrial'):
                types.append(kind);shapes.append(p)
            else:permanent.append(p)
        self.uses=STRtree(shapes);self.types=types
        self.static=STRtree(permanent)
        roads.extend(zip(self.lines,[c['width'] for c in corridors]))
        self.roadway=STRtree([line.buffer(w*.5+1,quad_segs=3) for line,w in roads])
        self.raw=STRtree([Polygon(f['ring']).buffer(.8) for f in parcels if len(f['ring'])>=3])
    def land(self,p):
        areas=self.uses.query(p,predicate='within')
        if areas.size:return self.types[min(areas)],'landuse'
        idx=self.centres.query(p,predicate='dwithin',distance=510)
        near=None
        for j in idx:
            x,z,kind,source=self.nodes[j]
            r=hypot(x-p.x,z-p.y)
            if r>{'place':510,'parcel':180,'industrial':130,'public':200,'shop':170}[kind]:continue
            if not near or r<near[0]:near=(r,kind)
        if near:return near[1],'settlement'
        return '',''
    @staticmethod
    def cells(g):
        x,z,u,v=g.bounds
        for i in range(int(x//40),int(u//40)+1):
            for j in range(int(z//40),int(v//40)+1):yield i,j
    def clear(self,shape):
        if intersects(self.static,shape):return False
        for cell in self.cells(shape):
            if any(s.intersects(shape) for s in self.busy.get(cell,())):return False
        return True
    def reserve(self,g):
        for cell in self.cells(g):self.busy[cell].append(g)
    def add(self,i,b,rect,p,q):
        c=self.cs[i]
        b.update(bays=max(2,min(12,round(b['w']/3.5))),door=snap(p),roadPoint=snap(q))
        c['buildings'].append(b)
        self.reserve(rect.buffer(.85,quad_segs=2,join_style='mitre'))
        self.reserve(LineString([p,q]).buffer(1.1,quad_segs=2))
        self.counts[key(c)]+=1
    def parcel(self,f):
        if f.get('innerRings') or len(f['ring'])<4 or min(f['d'],f['w'])<2 or min(f['h'],f['w'])<1.8 or max(f['d'],f['w'])>450:return
        p=Polygon(f['ring'])
        if p.is_empty or not p.is_valid:return
        shape=house(f).buffer(.35,join_style='mitre')
        if not self.clear(shape) or intersects(self.roadway,p):return
        ids=self.targets.query(p,predicate='dwithin',distance=55)
        ids=sorted((p.distance(self.lines[i]),i) for i in ids if key(self.cs[i])==key(f))
        ring=list(p.exterior.coords)
        best=None
        for lower,i in ids[:8]:
            if best and lower>best[0]+1.25:break
            line=self.lines[i]
            for a,d in zip(ring,ring[1:]):
                u,v=vec(a,d);length=hypot(u,v)
                if length<1.6:continue
                nx,nz=v/length,-u/length
                if not p.exterior.is_ccw:nx,nz=-nx,-nz
                for t in (.5,.25,.75):
                    x,z=a[0]+u*t,a[1]+v*t
                    start=[x+nx*1.2,z+nz*1.2]
                    q=pt(line,line.project(Point(start)))
                    dx,dz=vec(start,q);dist=hypot(dx,dz)
                    if dist<.8 or dist>55 or dx*nx+dz*nz<.55*dist or (best and dist>=best[0]):continue
                    link=LineString([start,q]).buffer(.82)
                    if p.intersects(link) or not self.clear(link):continue
                    best=(dist,i,start,q)
        if not best:return
        _,i,start,q=best
        code='q5-p-'+ident(f['buildingId'])
        fp={k:f[k] for k in ('district','town','x','z','w','d','yaw','h','ring','source')}
        fp.update(buildingId=code,parcelId=f['buildingId'])
        self.footprints.append(fp)
        kind={'industrial':'industrial','warehouse':'industrial','retail':'retail','commercial':'commercial','apartments':'apartments'}.get(f.get('building'),'residential')
        b={k:f[k] for k in ('x','z','w','d','yaw')}
        b.update(id=code,footprintId=code,**appearance(random.Random(code),kind,self.cs[i],fp))
        self.add(i,b,shape,start,q)

    def infer(self,i,station,side,code):
        line,c=self.lines[i],self.cs[i]
        a=tangent(line,station)
        if side>0:a+=pi
        a=round(atan2(sin(a),cos(a)),7)
        nx,nz=-sin(a),cos(a)
        q=pt(line,station)
        rng=random.Random(code)
        u=Point(q[0]-nx*12,q[1]-nz*12)
        use,basis=self.land(u)
        hwy=c['highway']
        if not use:
            if hwy not in ('residential','living_street','pedestrian','unclassified','tertiary','secondary','primary'):return
            if hwy not in ('residential','living_street'):
                if self.targets.query(u,predicate='dwithin',distance=175).size<4:return
                if rng.random()<.68:return
            use='local';basis='residential-road' if hwy in ('residential','living_street') else 'junction-cluster'
        town=c['town']
        kind='residential'
        if use=='industrial':kind='industrial'
        elif use in ('commercial','shop','retail') or (hwy in ('primary','secondary','tertiary','pedestrian') and rng.random()<.55):kind='retail'
        elif town.endswith('街道') and rng.random()<.38:kind='apartments'
        w=round(rng.uniform(8,17) if kind!='industrial' else rng.uniform(18,34),2)
        d=round(rng.uniform(7,13) if kind!='industrial' else rng.uniform(12,19),2)
        setback=round(c['width']/2+rng.uniform(3.3,6.6),2)
        x,z=snap([q[0]-nx*(setback+d/2),q[1]-nz*(setback+d/2)])
        shape=rect(x,z,w+.65,d+.65,a)
        if intersects(self.roadway,shape) or intersects(self.raw,shape) or not self.clear(shape):return
        start=[x+nx*(d/2+1.2),z+nz*(d/2+1.2)]
        link=LineString([start,q]).buffer(.85,quad_segs=2)
        if not self.clear(link) or intersects(self.raw,link):return
        b=dict(id=code,x=x,z=z,w=w,d=d,yaw=-a,locationBasis=basis,**appearance(rng,kind,c))
        self.add(i,b,shape,start,q)

    def blocks(self):
        jobs=[]
        for i,c in enumerate(self.cs):
            hwy=c['highway']
            if hwy in ('path','track','steps','cycleway','footway','bridleway'):continue
            n=self.lines[i].length
            if n<22:continue
            rng=random.Random(c['id'])
            space=94 if hwy in ('living_street','residential','pedestrian') else 148
            pieces=max(1,round(n/space))
            for j in range(pieces):jobs.append((j,rng.random(),i,pieces))
        for j,_,i,pieces in sorted(jobs):
            line,c=self.lines[i],self.cs[i]
            if len(c['buildings'])>=max(2,ceil(line.length/60)):continue
            rng=random.Random(c['id']+str(j))
            station=(j+rng.uniform(.28,.72))*line.length/pieces
            side=rng.choice([-1,1])
            for s in [side,-side]:
                self.infer(i,station,s,'q5-i-'+ident((c['id'],j,s)))
                if not rng.randrange(3) and c['buildings']:break

def export(out,towns,cs,fps,verified=False):
    out.mkdir(exist_ok=True,parents=True)
    roads=[];stats=[];used=set()
    for c in cs:
        road={k:c[k] for k in ('roadId','district','town','points','width','wayId','originRoadId','baseIndex','highway')}
        road['name']=c['name'] if c['nameBasis']=='OSM' else ''
        road['townBasis']=c.get('townBasis','boundary')
        roads.append(road)
        for b in c['buildings']:
            assert b['id'] not in used
            used.add(b['id'])
    fps=[f for f in fps if f['buildingId'] in used]
    for t in towns:
        group=[c for c in cs if key(t)==key(c)]
        bs=[b for c in group for b in c['buildings']]
        stats.append({**t,'segments':len(group),'ways':len(set(c['wayId'] for c in group)),
            'names':len(set(c['name'] for c in group if c['nameBasis']=='OSM')),
            'km':round(sum(c['corridorLengthM'] for c in group)/1000,3),'buildings':len(bs),
            'mapped':sum(b['basis']=='footprint' for b in bs),'inferred':sum(b['basis']=='inferred' for b in bs),
            'occupiedKmCells':len({(int(b['x']//1000),int(b['z']//1000)) for b in bs})})
    summary={'streets':len(cs),'towns':len(stats),'kilometres':round(sum(LineString(c['points']).length for c in cs)/1000,3),
      'buildings':len(used),'footprints':len(fps),'verified':verified,'stats':stats}
    log('summary', {k:v for k,v in summary.items() if k!='stats'})
    log('low',[(t['town'],t['segments'],t['buildings']) for t in stats if t['segments']<5 or t['buildings']<8])
    assert len(set(c['id'] for c in cs))==len(cs)==len(set(r['roadId'] for r in roads))
    for name,rows in [('streets',roads),('footprints',fps),('corridors',cs),('summary13',summary)]:
        tmp=out/(name+'.tmp13');save(tmp,rows)
        dest=out/(name+'.json')
        if dest.exists() and dest.read_bytes()==tmp.read_bytes():tmp.unlink()
        else:tmp.replace(dest)
    with (out/'towns13.csv').open('w',encoding='utf-8-sig',newline='') as fp:
        wr=csv.DictWriter(fp,fieldnames=list(dict.fromkeys(k for r in stats for k in r)));wr.writeheader();wr.writerows(stats)

def build(eight=False):
    if not (CACHE/'context.json').exists():extract()
    src=CACHE/'eight' if eight else HERE
    towns=read(src/'towns.json')
    ways=read(src/'ways.json')
    parcels=read(src/'parcels.json')
    masks,static,roads=mask_data({} if eight else read(HERE/'base.json'),'--frozen' in sys.argv)
    log('loaded',len(ways),len(parcels),len(static))
    cs=traces(ways,masks,{})
    f=Frontages(cs,parcels,static,roads)
    for p in sorted(parcels,key=lambda x:x['buildingId']):f.parcel(p)
    log('real',len(f.footprints))
    f.blocks()
    dest=sys.argv[sys.argv.index('--out')+1] if '--out' in sys.argv else ('draft8' if eight else 'draft')
    assert dest.isalnum()
    export(CACHE/dest,towns,cs,f.footprints)
if __name__=='__main__':build('--eight' in sys.argv)

