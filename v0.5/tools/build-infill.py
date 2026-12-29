"""Regenerate rear blocks for the main v0.5 world. All output is inferred scenery.
Run after build-neighborhoods.py, build-density.py and the geometry checks.
"""
import base64, collections, hashlib, json, math, os, re, runpy, struct, sys, zlib
from pathlib import Path
import shapely as S
import numpy as np

os.chdir(Path(__file__).resolve().parents[1])
stage=os.getenv('QZ_INFILL_AUDIT')
out=Path(stage or '验收/百镇补密P1.6')
out.mkdir(parents=True, exist_ok=True)
destination=out/'world.json' if stage else Path('src/clockreal/densityTrial/world.json')
def digest(p):return hashlib.sha256(Path(p).read_bytes().replace(b'\r\n',b'\n')).hexdigest()
deps=['tools/build-infill.py','tools/build-districts.py','src/clockreal/neighborhoods.json',
      'src/clockreal/densityTrial/plots.json','expansion/world/sceneGeometry.json','src/sceneLinks5.json',
      'src/sceneLinksData.json','src/terrain/height.json','tests/poi/region5/context.json',
      'public/region.json','../v0.3/expansion/geo/base.json','expansion/region5/base.json',
      'src/clockreal/towerSurvey.json','expansion/world/buildingLinks.json']
groups=['fz','lc','jn','js','region5']
deps+=['expansion/'+k+'/corridors.json' for k in groups]
deps+=['expansion/'+k+'/places.json' for k in groups[:4]]
deps+=['expansion/'+k+'/footprints.json' for k in ('geo','region5')]
deps+=sorted(p.as_posix() for p in Path('expansion/footage').glob('*.json'))
fixedInputs={f:digest(f) for f in deps if f not in ('src/clockreal/neighborhoods.json','src/clockreal/densityTrial/plots.json')}
if '--refresh' in sys.argv:
    # Reuse the previous producer's exact obstacle trees and the original
    # snapped ground coordinates instead of recomputing a second map.
    g=runpy.run_path('tools/build-districts.py',run_name='__main__')
    runpy.run_path('tools/build-neighborhoods.py',init_globals={'verifiedDistricts':g})
    runpy.run_path('tools/build-density.py')
else:
    g=runpy.run_path('tools/build-districts.py')
inputs={f:digest(f) for f in deps}
assert all(inputs[f]==h for f,h in fixedInputs.items()),'Scene changed during layer generation'
read,log,rect,terrain=[g[k] for k in ('read','log','rect','terrain')]
x0,z0,x1,z1=terrain['bounds']
nx=(x1-x0)//25+1
raw=np.frombuffer(zlib.decompress(base64.b64decode(terrain['grid'])),dtype=np.uint8).reshape(2,-1,nx)
dm=(raw[0].astype('<u2')+(raw[1].astype('<u2')<<8)).view('<i2')
dm=np.cumsum(np.cumsum(dm,axis=0),axis=1).astype('<i2')*.1
cx,cz,w,h=terrain['core']
ii,jj=(cx-x0)//25,(cz-z0)//25
dm[jj:jj+h,ii:ii+w]=g['cm']
def height(x,z):
    u=np.clip((x-x0)/25,0,nx-1.0001)
    v=np.clip((z-z0)/25,0,len(dm)-1.0001)
    j,i=v.astype(int),u.astype(int)
    f,t=u-i,v-j
    return np.where(f+t<=1,dm[j,i]*(1-f-t)+dm[j,i+1]*f+dm[j+1,i]*t,
             dm[j+1,i+1]*(f+t-1)+dm[j,i+1]*(1-t)+dm[j+1,i]*(1-f))

reserved=[S.box(-1200,-615,535,615),S.Polygon([(-1071,-2550),(-1187,-2221),(-1296,-2262),(-1179,-2590)]).buffer(12)]
for group in ['fz','lc','jn','js']:
    for p in read('expansion/'+group+'/places.json'):
        reserved.append(S.Point((p['lon']-118.5865803)*101020,(24.9153194-p['lat'])*110770).buffer(p['radius']+5,quad_segs=8))
for x,z,*_ in g['region']['sites']:reserved.append(S.Point(x,z).buffer(150))

# Preserve authored samples, but allow other streets in the same town.
reserved.append(S.box(-330,-1350,-145,-1180))
for site in read('src/clockreal/densityTrial/plots.json'):
    reserved.append(S.MultiPoint([(r[2],r[3]) for r in site['plots']]).convex_hull.buffer(12))
for group in ['geo','region5']:
    for b in read('expansion/'+group+'/footprints.json'):
        if len(b['ring'])>=3:reserved.append(S.Polygon(b['ring']))
for data in (g['base'],g['extension']):
    for x,z,*_ in data.get('sites',[]):reserved.append(S.Point(x,z).buffer(150))
# Reserve existing rear sheds, vegetable patches, fixtures, walks and alleyways
# in addition to the protected road, park, terrain, POI and address polygons.
z0rows=[]
for k,v in read('src/clockreal/neighborhoods.json')['cells'].items():
    i=round(int(k)/65536);j=int(k)-i*65536
    for t,q,x,z,w,d,a,seed in struct.iter_unpack('<BBHHHHhH',base64.b64decode(v)):
        if t:z0rows.append([i*192+x/10,j*192+z/10,w/100,d/100,a/10000])
x,z,w,d,a=np.array(z0rows).T
legacy=rect(x,z,np.cos(a),np.sin(a),w,d)
del z0rows
taken=[g['protected'],S.STRtree(reserved),S.STRtree(legacy),S.STRtree(g['allShapes'])]
# Buildable land must positively contain the whole pad. Where industrial
# and housing designations overlap we never assign residential use.
land=S.STRtree(g['pzones'])
uses=np.array([6 if k in ('industrial','industry') else 3 if k in ('retail','commercial') else 2 for k in g['types']])
streets=g['street']
towns=sorted(g['townSet'])
townIds={t:i for i,t in enumerate(towns)}
zones=np.array(g['zones'])
nearby=S.STRtree(g['centres'])
shore=S.STRtree(g['shore'])
metadata={};residentialWays=set()
for group in groups:
    for c in read('expansion/'+group+'/corridors.json'):
        if c.get('highway') not in ('tertiary','secondary','residential','living_street','unclassified','service'):continue
        # In the Jinjiang export, "full geo road segment" describes how
        # the polyline was built, not an OSM road under construction.
        if c.get('construction') not in (None,False,'','no','full geo road segment'):continue
        if c.get('access')=='private' or c.get('accessTag')=='private':continue
        if re.search('公园|广场|步行街|纪念馆|学校|学院|医院|风景|隧道|高速|匝道|大桥|墓园|陵园',c['name']):continue
        metadata[c['id']]=c['highway']
        if c.get('wayId') and c.get('highway') in ('residential','living_street') and len(c['buildings'])>=2:
            residentialWays.add(c['id'])
mappedStreet=np.array([cid in residentialWays for _,_,cid in streets])
# Sample actual road station and smooth tangent, with a longitudinal phase
# per side, block and street. Preserve a transverse passage between courts.
def stations():
    for i,line in enumerate(g['axes']):
        town,width,cid=streets[i]
        kind=metadata.get(cid)
        if not kind or width>19 or line.length<26:continue
        pitch=16.8 if kind in ('residential','living_street','service') else 19.6
        for side in (-1,1):
            seed=g['keyid'](cid+str(side))
            start=11+(seed%100)*.102
            for j in range(max(0,math.ceil((line.length-start-10)/pitch))):
                yield i,start+j*pitch,side,j,width,pitch,townIds[town],seed
def noise(v):
    # The court, household and street channels have independent spatial periods.
    v=(v^(v>>16))*0x45d9f3b&0xffffffff
    v=(v^(v>>16))*0x45d9f3b&0xffffffff
    return (v^(v>>16))/4294967296.
# Do not retain hundreds of thousands of road samples as GEOS objects.
# Filter bounded batches, keeping only the numeric rows beside buildable land.
import itertools, gc
gc.collect()
def station_groups():
    source=stations()
    groups=[];count=0
    while True:
        rows=list(itertools.islice(source,24576))
        if not rows:break
        count+=len(rows)
        I,T,F,N,W,P,DT,K=np.array(rows).T
        roads=g['roads'].geometries[I.astype(int)]
        p0=S.line_interpolate_point(roads,T)
        l=S.line_interpolate_point(roads,T-5)
        r=S.line_interpolate_point(roads,T+5)
        A=np.arctan2(S.get_y(r)-S.get_y(l),S.get_x(r)-S.get_x(l))
        X,Z=S.get_x(p0),S.get_y(p0)
        U,V=np.cos(A),np.sin(A)
        test=S.points(X-V*F*(W/2+32),Z+U*F*(W/2+32))
        possible=np.zeros(len(X),bool)
        possible[land.query(test,predicate='dwithin',distance=39)[0]]=True
        possible|=mappedStreet[I.astype(int)]
        possible&=(X>x0+112)&(X<x1-112)&(Z>z0+112)&(Z<z1-112)
        groups.append(np.stack([v[possible] for v in (I,T,F,N,W,P,DT,K,A,X,Z,U,V)]))
    selected=np.concatenate(groups,axis=1)
    log('stations by mapped land',selected.shape[1],'of',count)
    return selected
I,T,F,N,W,P,DT,K,A,X,Z,U,V=station_groups()
I,N,DT,K=[v.astype(np.int64) for v in (I,N,DT,K)]
# Local cues complement land use. Both village and urban styles may occur
# on one road. Distant, isolated or civic neighbours cannot set a style.
points=S.points(X-V*F*(W/2+19),Z+U*F*(W/2+19))
nearest=nearby.nearest(points)
dist=S.distance(points,nearby.geometries[nearest])
local=np.where(dist<92,zones[nearest],0)
coast=np.zeros(len(X),bool)
if len(shore):coast[shore.query(points,predicate='dwithin',distance=1750)[0]]=True
elev=height(X,Z)
hill=(elev>82)|((elev>35)&(local==7))
urban=np.array([t.endswith('街道') for t in towns])[DT]
brick=np.array([bool(re.search('鲤中街道|海滨街道|开元街道|临江街道',t)) for t in towns])[DT]
wide=W>=9.8
style=np.where((local==1)|brick,1,np.where(hill,7,np.where(coast&((local==5)|(~urban&~wide)),5,
        np.where((local==4)|(~urban&~wide&(local!=2)),4,2))))
# A second/third row needs a plausible settlement depth, never a fabricated
# commercial strip in a remote field. Use larger industrial yards and thinner
# terraces on slopes. Keep shared breaks in each run of houses.
log('street styles',dict(collections.Counter(style.tolist())))
result=[]; courtyard=set()
# A gap without a land polygon needs a mapped residential street AND
# support on all sides from existing, pre-infill buildings. Never extend
# the outer settlement edge or extrapolate beyond the first two rows.
def enclosed(ids,x,z,pads):
    if not len(ids):return ids
    a,b=nearby.query(S.points(x[ids],z[ids]),predicate='dwithin',distance=63)
    clusters=collections.defaultdict(list)
    for i,j in zip(a,b):clusters[i].append(j)
    kept=[]
    for k,items in clusters.items():
        if len(items)<5:continue
        hull=S.MultiPoint(nearby.geometries[items]).convex_hull
        i=ids[k]
        if hull.contains(pads[i]):kept.append(i)
    return np.array(kept,dtype=int)
byTown={t:{'zones':collections.Counter(),'rows':collections.Counter(),'houses':0,'walks':0} for t in towns}
cells=collections.defaultdict(bytearray)
def emit(t,zone,x,z,w,d,a,seed,floors,row):
    i,j=math.floor(x/192),math.floor(z/192)
    cells[i*65536+j].extend(struct.pack('<BBHHHHhH',t+16*int(floors),int(zone)+16*row,
        round((x-i*192)*10),round((z-j*192)*10),round(w*100),round(d*100),round(a*10000),int(seed)))
def landuse(pads):
    which=np.zeros(len(pads),dtype=np.int8)
    ix,k=land.query(pads,predicate='within')
    np.maximum.at(which,ix,uses[k])
    return which
def reject(ids,shapes,trees):
    good=np.ones(len(ids),bool)
    for tree in trees:
        hits=tree.query(shapes[ids[good]],predicate='intersects')[0]
        good[np.flatnonzero(good)[hits]]=False
    return ids[good]
def select(ids,shapes):
    # Stable greedy packing, leaving each accepted pad with its breathing room.
    pads=shapes[ids]
    x,y=S.STRtree(pads).query(pads,predicate='intersects')
    adj=collections.defaultdict(list)
    for a,b in zip(x[x<y],y[x<y]):adj[a].append(b)
    good=np.ones(len(ids),bool)
    for a in sorted(adj):
        if good[a]:good[adj[a]]=False
    return ids[good]
def relief(x,z,w,d,a):
    c,s=np.cos(a),np.sin(a)
    y=height(x,z)
    worst=np.zeros_like(y)
    for u,v in ((-1,-1),(-1,1),(1,1),(1,-1),(-1,0),(1,0),(0,-1),(0,1)):
        worst=np.maximum(worst,np.abs(y-height(x+(w*u*c-d*v*s)*.5,z+(w*u*s+d*v*c)*.5)))
    return worst
def angle(a):return ((a+math.pi)%math.tau-math.pi).round(4)
def generate(row):
    road=K+row*97771
    court=road+(N//(3+K%3))*9127
    lot=road+N*33391
    def h(s):return noise(lot+s)
    def c(s):return noise(court+s)-.5
    # A common yard line with staggered doors and a shifted row end. Hills
    # follow the terrain with shorter runs, the coast has sheltered courts.
    shift=P*(c(3)*.65+(h(10)-.5)*.245)
    offset=W/2+11.8+row*np.where(hill,17.6,np.where(style==5,18.4,21.2)) + c(22)*6.9+(h(12)-.5)*3.3
    x=(X+U*shift-V*F*offset).round(1)
    z=(Z+V*shift+U*F*offset).round(1)
    landcode=landuse(S.points(x,z))
    factory=landcode==6
    commercial=(landcode==3)|((local==3)&(dist<55)&wide&(row==0))
    zone=np.where(factory,6,np.where(commercial&(row==0)&(landcode>0),3,np.where(landcode==3,2,style)))
    village=(zone==1)|(zone==4)|(zone==5)|(zone==7)
    # Courtyards sometimes share a facing lane. Inter-row spacing is not
    # randomised per building, so the footpath between two rows stays usable.
    facing=np.where((row%2==1)&(noise(road+437)<.41)&~factory,-F,F)
    turn=np.where(village,c(21)*.40,c(21)*.205)+(h(2)-.5)*np.where(village,.107,.079)
    cross=(h(3)<np.where(village,.19,.076))&~factory&(zone!=3)
    a=angle(A+np.where(facing>0,math.pi,0)+turn+np.where(cross,np.where(h(23)<.5,1,-1)*math.pi/2,0))
    w=np.where(factory,16+h(5)*10,np.where(zone==2,11.7+h(5)*5.7,
          np.where(zone==3,8.8+h(5)*4.3,np.where(zone==7,7.4+h(5)*3.6,8.5+h(5)*4.4)))).round(2)
    d=np.where(factory,12.6+h(6)*5.5,np.where(village,8.6+h(6)*4.15,10.3+h(6)*4.68)).round(2)
    # Height bands respond to nearby eaves. A tall tower cannot propagate
    # unboundedly through a low-rise neighbourhood.
    target=np.clip(np.rint(g['H'][nearest]/3.2),3,6)
    floors=np.where(zone==2,np.clip(np.where(dist<80,target,4)+np.floor(h(8)*3)-1-(row>=2),2,7),
           np.where(zone==3,3+np.floor(h(8)*3),np.where(factory,1+(h(8)>.67),
           np.where((zone==7)|(zone==1),1+(h(8)>.32)+(h(8)>.94),2+(h(8)>.60)+(h(8)>.94))))).astype(int)
    seed=(h(54)*65536).astype(int)
    # Keep through alleys and light wells. Hillside and industrial rows are
    # shallower. No extrapolation from roads alone over unknown ground.
    vacant=np.where(factory,.17,np.where(zone==7,.28,np.where(village,.12,.083)))+row*.048
    mosaic=(landcode==0)&mappedStreet[I]&(row<2)&(dist<56)&~np.isin(local,[6,8])&(h(58)>.42)
    floors[mosaic]=np.minimum(floors[mosaic],3)
    good=((landcode>0)|mosaic)&(h(15)>vacant)&((N+K)%7!=0)&~((local==8)&(dist<58))
    good&=~(factory&((N%2==0)|(row>=3)))
    if row>=2:good&=(dist<150)&~(hill&(row>=3))
    if row>=3:good&=(dist<86)&((local==2)|(local==3)|(local==4)|(local==5))
    ids=np.flatnonzero(good)
    pads=rect(x,z,np.cos(a),np.sin(a),w+2.06,d+2.86)
    ids=ids[landuse(pads[ids])==landcode[ids]]
    ids=ids[relief(x[ids],z[ids],w[ids],d[ids],a[ids])<.91]
    ids=reject(ids,pads,taken)
    # Require the entire pad to be enclosed, and reject all uncertain
    # land-use boundaries instead of treating them as an interior gap.
    gaps=ids[mosaic[ids]]
    ids=ids[~mosaic[ids]]
    if len(gaps):
        gaps=reject(gaps,pads,[land])
        gaps=enclosed(gaps,x,z,pads)
        if len(gaps):ids=np.concatenate([ids,gaps])
    ids=select(ids[np.argsort(h(17)[ids],kind='stable')],pads)
    taken.append(S.STRtree(pads[ids]))
    log('row',row+1,'admitted',len(ids),'by zone',dict(collections.Counter(zone[ids].tolist())))
    for i in ids:
        t=towns[DT[i]]
        if mosaic[i]:
            courtyard.add((x[i],z[i]))
            byTown[t]['enclosed']=byTown[t].get('enclosed',0)+1
        byTown[t]['houses']+=1
        byTown[t]['zones'][g['names'][zone[i]]]+=1
        byTown[t]['rows'][row+1]+=1
        emit(1,zone[i],x[i],z[i],w[i],d[i],a[i],seed[i],floors[i],row)
        result.append([DT[i],zone[i],x[i],z[i],w[i],d[i],a[i],seed[i],floors[i],row,X[i],Z[i],I[i],F[i],N[i]])
for row in range(4):generate(row)
# Link adjacent entries in the same courtyard. Recheck the *entire*
# connection against every volume, not just its midpoint. Paint only, never
# change the transport or navigation graph.
result.sort(key=lambda b:(b[12],b[13],b[9],b[14]))
B,Q,X,Z,W,D,A,K,F,R,RX,RZ,L,SIDE,N=np.array(result).T
B,Q,K,R=[v.astype(int) for v in (B,Q,K,R)]
footprints=rect(X,Z,np.cos(A),np.sin(A),W,D)
assert not any(len(tree.query(footprints,predicate='intersects')[0]) for tree in taken[:4])
p,q=S.STRtree(footprints).query(footprints,predicate='intersects')
assert not np.any(p!=q)
without=landuse(footprints)==0
assert {(x,z) for x,z in zip(X[without],Z[without])}==courtyard
assert not len(land.query(footprints[without],predicate='intersects')[0])
def paths():
    u=X-np.sin(A)*(D/2+3.44);v=Z+np.cos(A)*(D/2+3.44)
    x=((u+np.roll(u,1))*.5).round(1);z=((v+np.roll(v,1))*.5).round(1)
    dx=u-np.roll(u,1);dz=v-np.roll(v,1)
    w=(np.hypot(dx,dz)+.52).round(2);d=np.where(Q==6,3.35,np.where(Q==2,2.53,1.97))
    a=angle(np.arctan2(dz,dx))
    good=(w>=7)&(w<26)&(N-np.roll(N,1)==1)
    for col in [L,SIDE,R]:good&=col==np.roll(col,1)
    ids=np.flatnonzero(good)
    test=rect(x,z,np.cos(a),np.sin(a),w,d)
    ids=ids[landuse(test[ids])>0]
    ids=reject(ids,test,[*taken[:4],S.STRtree(footprints)])
    for i in ids:
        byTown[towns[B[i]]]['walks']+=1
        emit(8,Q[i],x[i],z[i],w[i],d[i],a[i],K[i],0,R[i])
    return len(ids)
walks=paths()
# Choose a real street point beside a representative cluster for runtime QA.
tree=S.STRtree(S.points(X,Z))
for i,t in enumerate(towns):
    ids=np.flatnonzero(B==i)
    if not len(ids):continue
    subset=ids[::max(1,len(ids)//160)]
    a,_=tree.query(S.points(RX[subset],RZ[subset]),predicate='dwithin',distance=118)
    j=subset[np.argmax(np.bincount(a,minlength=len(subset)))]
    byTown[t]['sample']=[round(RX[j],2),round(RZ[j],2),X[j],Z[j],int(Q[j])]
def encode(o):return (json.dumps(o,ensure_ascii=False,separators=(',',':'))+'\n').encode()
index=encode({'v':1,'cells':{k:base64.b64encode(v).decode() for k,v in sorted(cells.items())}})
assert all(digest(f)==s for f,s in inputs.items()),'Scene inputs changed. Regenerate.'
if not destination.exists() or destination.read_bytes()!=index:destination.write_bytes(index)
report={'houses':len(result),'walks':walks,'zones':dict(collections.Counter(g['names'][q] for q in Q)),
        'towns':len(towns),'withNewHouses':sum(v['houses']>0 for v in byTown.values()),'cells':len(cells),
        'overlap':0,'enclosed':len(courtyard),'unsupportedGaps':0,'protectedHits':0,'bytes':len(index),'sha256':digest(destination)}
log(report)
(out/'全图核查.json').write_text(json.dumps({**report,'byTown':byTown,'inputs':inputs},indent=1,ensure_ascii=False)+'\n',encoding='utf-8')