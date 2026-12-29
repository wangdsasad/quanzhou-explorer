"""Build only the three opt-in preview corridors. Run from v0.5 with Shapely 2.1 and NumPy."""
import random,zlib,hashlib
from shapely.affinity import rotate,translate
import json,math,base64,struct,collections
from pathlib import Path
import shapely as S, numpy as np
from shapely.ops import substring
def read(f):return json.loads(Path(f).read_text(encoding='utf-8-sig'))
sites=[('chidian','jn','jn-r2-road-b6f6930e537ce972',-2498.2,3981.1),('xiaozuo','region5','q5-c-f02ecc1a7e2ddfce',41116.9,-4707.4),('jinlong','lc','lc-r2-osm-road-lc-27b9ff915ad63b0c',-3568,333)]
def street(site):
 name,folder,key,x,z=site
 p=next(r for r in read(f'expansion/{folder}/corridors.json') if r['id']==key)
 line=S.LineString(p['points'])
 s=line.project(S.Point(x,z))
 return p, line if name=='jinlong' else substring(line,s-250,s+250)
def plots(line,dist):
 region=line.buffer(dist+300)
 for k,v in plan['cells'].items():
  i=round(int(k)/65536);j=int(k)-i*65536
  if not region.contains(S.Point(i*192+96,j*192+96)):continue
  for t,q,x,z,w,d,a,seed in struct.iter_unpack('<BBHHHHhH',base64.b64decode(v)):
   x,z=i*192+x/10,j*192+z/10
   if S.Point(x,z).distance(line)<dist:yield t,q,x,z,w/100,d/100,a/10000,seed
plan=read('src/clockreal/neighborhoods.json')
scene=read('expansion/world/sceneGeometry.json')

target=Path('验收/百镇补密P1.6/优化样区')
target.mkdir(exist_ok=True,parents=True)
terrain=read('src/terrain/height.json')
x0,z0,x1,z1=terrain['bounds']
nx=(x1-x0)//25+1
raw=np.frombuffer(zlib.decompress(base64.b64decode(terrain['grid'])),dtype=np.uint8).reshape(2,-1,nx)
dm=(raw[0].astype('<u2')+(raw[1].astype('<u2')<<8)).view('<i2')
dm=np.cumsum(np.cumsum(dm,axis=0),axis=1).astype('<i2')*.1
cx,cz,w,h=terrain['core']
ii,jj=(cx-x0)//25,(cz-z0)//25
dm[jj:jj+h,ii:ii+w]=np.frombuffer(zlib.decompress(base64.b64decode(terrain['centimetres'])),dtype='<i4').reshape(h,w)*.01
def height(x,z):
    u=np.clip((x-x0)/25,0,nx-1.0001)
    v=np.clip((z-z0)/25,0,len(dm)-1.0001)
    j,i=v.astype(int),u.astype(int)
    f,t=u-i,v-j
    return np.where(f+t<=1,dm[j,i]*(1-f-t)+dm[j,i+1]*f+dm[j+1,i]*t,
             dm[j+1,i+1]*(f+t-1)+dm[j,i+1]*(1-t)+dm[j+1,i]*(1-f))
def shape(x,z,w,d,a):
    c,s=math.cos(a),math.sin(a)
    return S.Polygon([(x+c*u*w-s*v*d,z+s*u*w+c*v*d) for u,v in [(-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5)]])
def components(geom,kind):
    if geom.is_empty:return
    if geom.geom_type==kind:yield geom
    elif hasattr(geom,'geoms'):
        for q in geom.geoms:yield from components(q,kind)
def altitude(q):
    uv=S.get_coordinates(q)
    return np.round(height(uv[:,0],uv[:,1]),3)
def unit(a):return np.array([math.cos(a),math.sin(a)])
def at(path,s):
    p=path.interpolate(max(0,min(path.length,s)))
    return np.array([p.x,p.y])
def heading(path,s,r=4):
    dx,dz=at(path,s+r)-at(path,s-r)
    return math.atan2(dz,dx)
def pad(x,z,w,d,a,margin=0):return shape(x,z,w+margin*2,d+margin*2,a)
def xy(points):return [[round(float(x),3),round(float(z),3)] for x,z in points]
def ring(p):return xy(list(p.exterior.coords)[:-1])
def solids(rows):return [shape(*r[2:7]) for r in rows if r[0] in (1,2)]
def road_cut(lines,extra):
    return S.union_all([line.buffer(w/2+extra,quad_segs=8) for line,w,_ in lines])
streets=[street(s) for s in sites]
bounds=[l.buffer(165) for _,l in streets]
union=S.union_all(bounds)
S.prepare(union)
def close(p):return union.intersects(p)
def near(points):
    return any(abs(x-cx)<730 and abs(z-cz)<730 for x,z in points for _,_,_,cx,cz in sites)
def lookup(data,kind):
    for r in data:
        pts=r['points' if kind=='line' else 'ring']
        if len(pts)<(2 if kind=='line' else 3):continue
        if not near(pts) and not any(math.dist(a,b)>390 for a,b in zip(pts,pts[1:])):continue
        q=S.LineString(pts) if kind=='line' else S.Polygon(pts)
        if close(q):yield q,r
roads=[(p,r['width'],r['id']) for p,r in lookup(scene['roads'],'line')]
buildings=[p for p,r in lookup(scene['buildings'],'poly')]
land=[(k,i,S.from_wkb(blob)) for k,i,blob in read('tests/poi/region5/context.json')['areas']]
land=[(k,i,p) for k,i,p in land if close(p)]
restricted=[p for k,i,p in land if k!='residential']
trees=[];links=[];protected=[]
for fn in ['public/region.json','../v0.3/expansion/geo/base.json','expansion/region5/base.json']:
    data=read(fn)
    for rings in data['water']+data['parks']:
        if not rings or len(rings[0])<3:continue
        p=S.Polygon(rings[0],[r for r in rings[1:] if len(r)>2])
        if close(p):protected.append(S.make_valid(p).intersection(union))
    for x,z,*_ in data['trees']:
        if near([(x,z)]) and close(S.Point(x,z)):trees.append(S.Point(x,z).buffer(1.65))
    for x,z,*_ in data.get('sites',[]):
        p=S.Point(x,z).buffer(150)
        if close(p):protected.append(p)
for group in ['fz','lc','jn','js']:
    for place in read('expansion/'+group+'/places.json'):
        p=S.Point((place['lon']-118.5865803)*101020,(24.9153194-place['lat'])*110770).buffer(place['radius']+5)
        if close(p):protected.append(p)
for fn in ['src/sceneLinks5.json','expansion/world/buildingLinks.json','src/sceneLinksData.json']:
    for e in read(fn):
        pts=e.get('path',[]) if isinstance(e,dict) else [(e[1],e[2]),(e[3],e[4])]
        if len(pts)>1 and (near(pts) or any(math.dist(a,b)>390 for a,b in zip(pts,pts[1:]))):
            way=S.LineString(pts)
            if close(way):links.append((way,1.5 if isinstance(e,dict) else max(1.4,e[5]/2+.6)))
# Keep mapped buildings even if their street placement was rejected at run time.
survey=[r for r in read('expansion/geo/footprints.json') if near([(r['x'],r['z'])]) and len(r.get('ring',[]))>=3]
kept=next(r for r in survey if r['buildingId']=='osm-way-1562677690-p01-lc')
mapped=S.Polygon(kept['ring'])
surveys=[S.Polygon(r['ring']) for r in survey if r!=kept]
def local(rows):return [p for p in rows if p.intersects(area)]
def packed_plot(t,zone,x,z,w,d,a,seed):
    return [int(t),int(zone),round(float(x),2),round(float(z),2),round(float(w),2),round(float(d),2),round(math.remainder(a,math.tau),5),int(seed)]
def actual_base(outer,lines):
    # Keep the source roof. Two aligned rectangles fit inside the L at
    # ground level. Pull the west wall in far enough to leave the sidewalk.
    (x,z),(u,v),*_=outer.exterior.coords
    a=math.atan2(v-z,u-x)-math.pi/2
    uv=rotate(translate(outer,-x,-z),-a,origin=(0,0),use_radians=True)
    co=list(uv.exterior.coords)
    right,bottom=co[2];end,top=co[4]
    right-=.05;bottom-=.1;top-=.1
    lower=[];walk=road_cut(lines,2.48)
    for x0,z0,x1,z1 in [(0,.38,right,bottom),(right,.38,end,top)]:
        for step in range(40):
            lo=.12+step*.1 if not x0 else x0
            hi=x1 if not x0 else x1-.15
            cx,cz=np.array([x,z])+unit(a)*((lo+hi)/2)+unit(a+math.pi/2)*((z1+z0)/2)
            p=[round(cx,4),round(cz,4),round(hi-lo,4),round(z1-z0-.32,4),round(a,7)]
            if outer.contains(shape(*p)) and not walk.intersects(shape(*p)):
                lower.append(p);break
        else:raise ValueError(('footprint',co))
    return lower
def asset_digest(file):return hashlib.sha256(Path(file).read_bytes()).hexdigest()
print('local data',len(roads),len(buildings),len(links),len(surveys),len(protected),len(trees),flush=True)
data=[];audit={};tests={}
for idx,((name,group,key,cx,cz),(streetInfo,line),landId) in enumerate(zip(sites,streets,[1173657972,483025196,3105230424])):
    area=bounds[idx];rng=random.Random(16231+idx)
    zone=[2,5,1][idx];village=idx==1
    extent=line.buffer([99,107,84][idx],cap_style=2,quad_segs=10)
    landMask=next(p for k,i,p in land if i==landId and k=='residential')
    site=extent.intersection(landMask)
    ways=[(q,w,i) for q,w,i in roads if area.intersects(q)]
    fixed=local([*protected,*restricted,*trees,*surveys])
    walks=local([l.buffer(r) for l,r in links])
    old=list(plots(line,150))
    existing=local(buildings)+solids(old)
    saved=[pad(*r[2:7],.62 if r[0] in (8,9,10) else 1.1) for r in old if r[0]>2]
    for t,q,x,z,w,d,a,seed in old:
        if t==0:saved.append(pad(x,z,w,d,a,7.93))
    fixed.extend(saved)
    ground=existing+fixed+walks
    avoid=S.union_all(ground).buffer(.08)
    basis=site.difference(avoid)
    reduced=road_cut(ways,2.7)
    blocked=ground+[reduced]
    result={'name':name,'plots':[]}
    if idx==2:
        print('Jinlong mapped',mapped.area,'terrain',altitude(mapped),'within land',site.intersection(mapped).area,'collisions',[(n,round(mapped.intersection(S.union_all(g)).area,1)) for n,g in [('fixed',fixed),('walks',walks),('existing',existing),('protected',local(protected))]])
        lower=actual_base(mapped,ways)
        print('base',lower)
        assert mapped.disjoint(avoid)
        assert mapped.disjoint(road_cut(ways,0))
        result['mapped']={'ring':ring(mapped),'base':lower,'h':kept['h'],'id':kept['buildingId']}
        blocked.append(mapped.buffer(2.2))
    print(name,'area',round(site.area),'ways',len(ways),'available',round(site.difference(S.union_all(blocked)).area),'old',len(existing),'slope',np.ptp(altitude(extent)),flush=True)
    # Separate lane reserves from the building parcels. Follow offset curves,
    # so outside bends receive more plots than the inside of a tight turn.
    rowDepths=[[14.35,36.5,60.8,85.3],[36.2,49.4,66.4,84.7,100],[14.1,34.6,55.9,75.1]][idx]
    alleys=[[25.5,48.6,73.2],[58,75.65,92.8],[24.2,45.3,65.9]][idx]
    spine=line.simplify(1.1)
    new=[];paths=[];out=result['plots']
    def path(segment,width):
        # Trim the walk itself at obstacles, not just its centre line.
        for chain in components(segment.intersection(walkable.buffer(-width*.54)),'LineString'):
            q=chain.simplify(.22)
            for a,b in zip(q.coords,q.coords[1:]):
                dist=math.dist(a,b)
                if dist<.7:continue
                n=math.ceil(dist/26)
                for j in range(n):
                    x,z=np.array(a)+(np.array(b)-a)*(j+.5)/n
                    row=packed_plot(8,zone,x,z,dist/n+.12,width,math.atan2(b[1]-a[1],b[0]-a[0]),1)
                    p=shape(*row[2:7])
                    if not walkable.contains(p):continue
                    paths.append(p);out.append(row)
    # Preserve the existing first-row yards. A new walk can join an old
    # lane but must stop short of a wall, a tree or a protected clearing.
    noWalk=S.union_all([*existing,*local(protected+restricted+trees+surveys),*walks,
        *[pad(*r[2:7],.3) for r in old if r[0] in (3,4,5,6,7,11)],road_cut(ways,.07)])
    if idx==2:noWalk=S.union_all([noWalk,mapped])
    walkable=site.difference(noWalk)
    walkable=S.set_precision(walkable,.01)
    def course(side,depth):
        q=spine.offset_curve(side*depth,join_style='round',quad_segs=6)
        if depth<(48 if village else 23):return q
        # Rear village alleys bend around each court. Adjacent rows use
        # the same projected station so the lane and its doorways stay close.
        pieces=[]
        for part in components(q,'LineString'):
            pts=[]
            for s in np.linspace(0,part.length,2+int(part.length/7)):
                v=at(part,s)
                station=spine.project(S.Point(v))
                if village:
                    offset=(math.sin(station*.061+side)*2.85+math.sin(station*.148)*1.4)*min(1,(depth-38)/40)
                else:
                    # Related bends for a court and both of its neighbouring rows.
                    phase=station*.032+side+idx*.64
                    offset=(math.sin(phase)*3.1+math.sin(phase*1.83)*1.43)*min(1,(depth-20)/48)
                    if idx==2:offset*=.48
                pts.append(v+unit(heading(part,s)+math.pi/2)*offset)
            pieces.append(S.LineString(pts).simplify(.34))
        return S.MultiLineString(pieces)
    for side in [-1,1]:
        for depth in alleys:
            path(course(side,depth),2.35 if village else 3.85 if not idx else 2.94)
        for s in np.arange(29+11*side,line.length-4,58 if village else 73):
            a=heading(spine,s);start=at(spine,s)
            along=unit(a);outward=unit(a+math.pi/2)*side
            t=24 if village else 2.9
            mid=53 if village else 48
            kink=rng.uniform(-7,7) if village else rng.uniform(-2,2)
            road=S.LineString([start+outward*t,start+mid*outward,start+outward*mid+along*kink+outward*9,
                               start+outward*(alleys[-1]+1)+along*kink])
            path(road,2.13 if village else 3.24)
    clear=site.difference(S.union_all([*blocked,*[p.buffer(.4) for p in paths]]))
    S.prepare(clear)
    # Existing rows in the new towns start at the street itself. Use their
    # actual right of way and allow the village grid to turn from one
    # group of houses to the next. Links and daylight gaps stay open.
    def fits(row,margin,relief):
        q=pad(*row[2:7],margin)
        if not clear.contains(q) or any(q.intersects(p) for p in around(q)):return False
        if np.ptp(altitude(q))>relief:return False
        occupy(q)
        out.append(row)
        return True
    cells=collections.defaultdict(list)
    def buckets(p):
        a,b,c,d=p.bounds
        for i in range(math.floor(a/32),math.floor(c/32)+1):
            for j in range(math.floor(b/32),math.floor(d/32)+1):yield i,j
    def around(p):
        for k in buckets(p):yield from cells[k]
    def occupy(p):
        for k in buckets(p):cells[k].append(p)
    yards=[]
    for side in [-1,1]:
        for ri,depth in enumerate(rowDepths):
            for chain in components(course(side,depth),'LineString'):
                cursor=rng.uniform(0,6)
                while cursor<chain.length-5:
                    w=rng.uniform(7.1,12.3) if village else rng.uniform(10.5,18.8) if idx or ri==0 else rng.uniform(13.7,25.7)
                    d=rng.uniform(7.65,10.65) if village else rng.uniform(11.4,14.65) if not idx else rng.uniform(10.2,13.15)
                    s=cursor+w/2
                    if s>chain.length-2:break
                    a=heading(chain,s,w*.49)
                    normal=unit(a+math.pi/2)*side
                    origin=at(chain,s)
                    seed=rng.randrange(1,65535)
                    # Assign orientation and roof height by small blocks.
                    cluster=int((s+ri*15)/56)
                    variant=(cluster*7+side+ri*2)%5
                    spin=(variant-2)*.043 if village else 0
                    spin+=rng.uniform(-.04,.04) if ri else 0
                    back=(ri==2 or village and ri%2==1) and seed%4!=0
                    direction=a+spin+(math.pi if (side==1)!=back else 0)
                    delta=rng.uniform(-.85,.85)
                    if village:
                        if variant==2 or seed%7==3:direction+=math.pi/2*(1 if seed%2 else -1)
                        delta*=1.68
                    else:
                        # A shared eave line at the road, staggered stairs and
                        # cross-facing pairs in the interior of each block.
                        delta+=.36 if not ri else (variant-2)*.49
                        direction+=((seed>>5)%5-2)*(.027 if ri else .008)
                        if ri and (seed%6==1 or variant==1 and seed%2):
                            direction+=math.pi/2*(1 if seed%2 else -1)
                            w,d=d,w
                        elif ri and variant==1 and not idx:direction+=math.pi
                    floors=(2+(seed%4==1)-(seed%7==1) if village else
                        (3+(seed%3)+(variant==2) if idx else 4+variant%3+seed%2+(ri==2 and variant==1)*2))
                    use=5 if village else 1 if idx and seed%5<3 else 3 if not idx and ri==0 and seed%5<2 else 2
                    if not village and ri and seed%5==1:floors=max(2,floors-2)
                    placed=False
                    if ri and (seed%13==0 or village and variant==4 and seed%3==1):
                        yards.append((origin,direction,seed));cursor+=w*.79;continue
                    for shrink,shift,bump in [(1,0,0),(.9,1.4,.3),(.9,-1.7,-.55),(.76,0,0),(.72,2.3,-.44),(.72,-2.4,.5)]:
                        x,z=origin+normal*(delta+bump)+unit(a)*(shift+(0 if village else (seed%5-2)*.335))
                        row=packed_plot(1,use,x,z,w*shrink,d*max(.83,shrink),direction,seed)+[int(floors),ri+1]
                        if fits(row,.84 if village else 1,1.15 if village else 1.48):
                            placed=True;new.append(shape(*row[2:7]));break
                    if not placed:yards.append((origin,direction,seed))
                    span=d if abs(math.sin(direction-a))>.7 else w
                    cursor+=span+rng.uniform(2.2,3.85) if placed else (span*.44 if not village else span*.66)
    # The turn can leave an isolated but usable pocket outside a bend.
    # Fit shorter buildings facing the nearest lane there, never through it.
    laneShape=S.union_all(paths)
    infillRng=random.Random(139+idx)
    if not village:
        a0,b0,a1,b1=site.bounds
        sub=[]
        for x in np.arange(a0+5,a1,8.8):
            for z in np.arange(b0+5,b1,8.8):
                pt=S.Point(x,z)
                if not clear.contains(pt) or line.distance(pt)<10:continue
                if laneShape.distance(pt)>17:continue
                ang=heading(spine,spine.project(pt))
                sub.append((x,z,ang))
        infillRng.shuffle(sub)
        for x,z,a in sub:
            pt=S.Point(x,z)
            if any(p.distance(pt)<4.8 for p in around(pt)):continue
            seed=infillRng.randrange(1,65535)
            w,d=9.15+(seed%5)*.55,8.5+(seed%3)*.66
            row=packed_plot(1,1 if idx or seed%3==0 else 2,x,z,w,d,a+(seed%4)*math.pi/2,seed)+[2+seed%3,4]
            if fits(row,1.15,1.28):new.append(shape(*row[2:7]))
            elif idx==2:
                row=packed_plot(1,1,x,z,8.2,7.85,a+(seed%2)*math.pi,seed)+[2+seed%2,4]
                if fits(row,.96,1.05):new.append(shape(*row[2:7]))
    # Small collective courts occur at missed lots and at lane ends.
    # Reuse the existing near-field parking, gardens, shelter and seating.
    for side in [1,-1]:
        for depth in rowDepths:
            for chain in components(spine.offset_curve(side*depth),'LineString'):
                for s in np.arange(6,chain.length,9.5):
                    a=heading(chain,s,3)
                    yards.append((at(chain,s),a+(math.pi if side==1 else 0),rng.randrange(1,65535)))
    # At shaded breaks reserve pockets beside, not across, a pedestrian lane.
    for p in paths:
        x,z=p.centroid.coords[0];angle=heading(line,line.project(p.centroid))
        for sign in [-1,1]:
            u,v=np.array([x,z])+unit(angle+math.pi/2)*sign*6.53
            yards.append((np.array([u,v]),angle+(math.pi if sign==1 else 0),rng.randrange(1,65535)))
    rng.shuffle(yards)
    for origin,a,seed in yards:
        if seed%6==0:continue
        choices=[4,6,4,6,4,7] if village else [4,11,5,3,4,11,4,5]
        t=choices[seed%len(choices)]
        w,d={4:(5.15,5.32),6:(5.9,5.76),7:(1.54,7.6),11:(8.4,4.95),3:(7.65,4.8),5:(7.7,5.85)}[t]
        row=packed_plot(t,zone,*origin,w,d,a,seed)
        fits(row,.72 if t==4 else 1.12,.69 if t in (4,6,7) else .29)
    if not village:
        # Where a full-size parking court cannot be safely fitted, only
        # allocate trees or a compact sheltered sitting area.
        for origin,a,seed in yards:
            for t,w,d,limit in [(11,8.4,4.95,.3),(4,5.4,5.4,.73)]:
                if fits(packed_plot(t,zone,*origin,w,d,a,seed),.71,limit):break
    # Validate the serialized dimensions, not the continuous input points.
    items=[shape(*r[2:7]) for r in out if r[0]!=8]
    for p in items:
        assert p.within(site) and p.disjoint(reduced) and p.disjoint(avoid) and clear.contains(p)
    pairs=S.STRtree(items).query(items,predicate='intersects')
    assert np.all(pairs[0]==pairs[1])
    before=S.union_all(existing).intersection(site)
    after=S.union_all([before,*new]+([mapped] if idx==2 else []))
    band=site.difference(line.buffer(30))
    def cover(p,zone):return round(100*p.intersection(zone).area/zone.area,2)
    # Separated existing records may remain visible above the street LOD.
    result['retain']=[packed_plot(*r) for r in old if r[0] in (1,2) and site.contains(S.Point(r[2],r[3]))]
    info={'street':key,'landuse':landId,'length':round(line.length,1),'area':round(site.area),
          'oldRearCandidates':len(result['retain']),'added':len(new),'addedBeyond30':sum(line.distance(p.centroid)>30 for p in new),
          'mapped':0 if idx!=2 else 1,'coverage':[cover(before,site),cover(after,site)],
          'rearCoverage':[cover(before,band),cover(after,band)],'layers':dict(collections.Counter(r[0] for r in out)),
          'minRoadMargin':round(min(p.distance(l)-w/2 for p in items for l,w,_ in ways),3),
          'overlaps':0}
    if idx==2:
        lo=S.union_all([shape(*r) for r in lower])
        info.update({'outlineArea':round(mapped.area,2),'baseArea':round(lo.area,2),
                     'minRoofRoadMargin':round(min(mapped.distance(l)-w/2 for l,w,_ in ways),3),
                     'minBaseRoadMargin':round(min(lo.distance(l)-w/2 for l,w,_ in ways),3)})
    print('plan',name,info,flush=True)
    assert len(new)>20
    audit[name]=info;data.append(result)
    # Sample the original carriageway and both outer walking strips,
    # plus every door link inside the residential part of the corridor.
    probes=[]
    for q,w,_ in ways:
        for part in components(q.intersection(site.buffer(6)),'LineString'):
            for s in np.arange(0,part.length,.9):
                a=heading(part,s,1)
                for v in (0,-w/2-1.02,w/2+1.02):
                    probes.append(at(part,s)+unit(a+math.pi/2)*v)
    for link,r in links:
        for part in components(link.intersection(site),'LineString'):
            for s in np.arange(0,part.length,.75):probes.append(at(part,s))
    tests[name]={'routes':xy(probes),'houses':xy([p.centroid.coords[0] for p in new]+([p[:2] for p in lower] if idx==2 else []))}
output=Path('src/clockreal/densityTrial/plots.json')
output.write_text(json.dumps(data,separators=(',',':'))+'\n',encoding='utf8')
audit['sha256']=asset_digest(output)
(target/'空间核查.json').write_text(json.dumps(audit,indent=1,ensure_ascii=False)+'\n',encoding='utf8')
(target/'通行抽查点.json').write_text(json.dumps(tests,separators=(',',':'))+'\n',encoding='utf8')
