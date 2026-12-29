"""Compile street backs, shared paths and land cover in the existing metre grid.
One producer for all towns. No changes to roads, POIs, or the physical export.
"""
import base64, collections, hashlib, json, math, os, runpy, struct, zlib
from pathlib import Path
import numpy as np
import shapely as S

os.chdir(Path(__file__).resolve().parents[1])
root=Path('验收/全图街区P1.6')
root.mkdir(parents=True,exist_ok=True)
def digest(p):
    return hashlib.sha256(Path(p).read_bytes().replace(b'\r\n',b'\n')).hexdigest()
deps=['expansion/world/sceneGeometry.json','src/sceneLinks5.json','src/sceneLinksData.json','src/terrain/height.json',
      'tests/poi/region5/context.json','tools/build-districts.py','tools/build-neighborhoods.py']
deps+=['public/region.json','../v0.3/expansion/geo/base.json','expansion/region5/base.json',
       'src/clockreal/towerSurvey.json','expansion/world/buildingLinks.json','src/districtCodes.json']
deps+=['expansion/'+k+'/corridors.json' for k in ['fz','lc','jn','js','region5']]
deps+=['expansion/'+k+'/places.json' for k in ['fz','lc','jn','js']]
deps+=sorted(p.as_posix() for p in Path('expansion/footage').glob('*.json'))
inputs={f:digest(f) for f in deps}
# Recompute all seven yard permissions in memory. The old gallery and its
# validation snapshots are immutable when called from here.
g=globals().get('verifiedDistricts') or runpy.run_path('tools/build-districts.py')
read=g['read']
scene,land,terrain=g['scene'],g['land'],g['terrain']
X,Z,W,D,U,V,A=[g[k] for k in ('X','Z','W','D','u','v','a')]
lots=g['source']
K=np.array([row[0] for row in lots],dtype=np.int64)
n=len(lots)
zone=np.array(g['zones'])
town=[r[10] for r in lots]
def write(p,content):
    p=Path(p)
    if p.exists() and p.read_bytes()==content:return
    temp=p.with_suffix(p.suffix+'.next')
    temp.write_bytes(content)
    temp.replace(p)
def encoded(d):
    return (json.dumps(d,separators=(',',':'),ensure_ascii=False)+'\n').encode()
def log(*v):print(*v,flush=True)
# Decode the outer DEM as well as the centimetre centre. The rendering
# pass rechecks metre-resolution water/bench patches and the actual floor.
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
# Tile payload. 14 bytes per oriented pad; local decimetres, centimetre
# dimensions, 1/10000 radian turn. Up-front quantisation makes tests exact.
cells=collections.defaultdict(bytearray)
counters=collections.Counter()
bytown=collections.defaultdict(collections.Counter)
def add(t,kind,x,z,w,d,a,aux):
    i,j=math.floor(x/192),math.floor(z/192)
    q=struct.pack('<BBHHHHhH',int(t),int(kind),round((x-i*192)*10),round((z-j*192)*10),
         round(w*100),round(d*100),round(math.remainder(a,math.tau)*10000),int(aux))
    cells[i*65536+j].extend(q)
    counters[int(t)]+=1
# Store each region polygon only once, including interior rings. The sector
# directory is coarser than the construction grid so very large forests cost little.
cover={'residential':1,'industrial':2,'commercial':3,'retail':3,'forest':4,'wood':4,
       'farmland':5,'orchard':6,'plant_nursery':6,'construction':7,'quarry':7,'beach':8,
       'sand':8,'bare_rock':9,'mud':10,'wetland':10}
polys=[];directory=collections.defaultdict(list)
def cover_shape(code,p):
    if p.is_empty or p.area<24:return
    lo,top,hi,bottom=p.bounds
    if hi<x0 or bottom<z0 or lo>x1 or top>z1:return
    rings=[]
    for r in (p.exterior,*p.interiors):
        pts=np.rint(S.get_coordinates(r)[:-1]*2).astype(int)
        rings.append(pts.ravel().tolist())
    idx=len(polys)
    polys.append([code,*rings])
    for i in range(math.floor(lo/768),math.floor(hi/768)+1):
        for j in range(math.floor(top/768),math.floor(bottom/768)+1):directory[i*65536+j].append(idx)
for k,_,data in sorted(land['areas'],key=lambda v:cover.get(v[0],0)):
    if k in cover:cover_shape(cover[k],S.from_wkb(data).simplify(1.25))
# Reserve authored scenes, a bypass for the existing park and all legacy sites.
reserved=[S.box(-1200,-615,535,615),S.Polygon([(-1071,-2550),(-1187,-2221),(-1296,-2262),(-1179,-2590)]).buffer(12)]
for group in ['fz','lc','jn','js']:
    for p in read('expansion/'+group+'/places.json'):
        reserved.append(S.Point((p['lon']-118.5865803)*101020,(24.9153194-p['lat'])*110770).buffer(p['radius']+5,quad_segs=8))
for x,z,*_ in g['region']['sites']:reserved.append(S.Point(x,z).buffer(150))
for p in reserved:cover_shape(0,p)
noBuild=S.STRtree(reserved)
eligible=(zone!=8)&(W<=60)&(D<=62)&(X>x0+60)&(X<x1-60)&(Z>z0+60)&(Z<z1-60)
eligible[noBuild.query(g['centres'],predicate='intersects')[0]]=False
# Find the front setback along the chosen facade normal. At oblique angles
# add a separate connecting walk to the real road projection.
ix=g['wayTree'].nearest(g['centres'])
ways=g['wayTree'].geometries[ix]
foot=S.line_interpolate_point(ways,S.line_locate_point(ways,g['centres']))
rx,rz=S.get_x(foot),S.get_y(foot)
streetEnds={l['id']:l['path'][-1] for l in read('src/sceneLinks5.json') if len(l['path'])>1}
for i,b in enumerate(lots):
    if b[1] in streetEnds:rx[i],rz[i]=streetEnds[b[1]]
setback=np.clip((rz-Z)*U-(rx-X)*V-D/2,1.6,24)
eligible_ids=np.flatnonzero(eligible)
for i in eligible_ids:
    add(0,zone[i],X[i],Z[i],W[i],D[i],A[i],round(setback[i]*100))
    bytown[town[i]]['addresses']+=1
# Street-back lanes run between neighbouring buildings on the same side
# of a road. They never become graph edges, addresses, or shortcuts across water.
blockers=[*reserved]
for data in [g['region'],g['base'],g['extension']]:
    blockers.extend(g['polygons'](q) for q in data['parks']+data['water'])
blockers.extend(S.Polygon(b['ring']) for b in scene['buildings'] if len(b['ring'])>=3)
blockers.extend(S.from_wkb(blob) for k,_,blob in land['areas'] if k not in ('residential','industrial','commercial','retail'))
noPath=S.STRtree(blockers)
back=D/2+np.where(zone==6,10.8,9.75)
bx,bz=X+V*back,Z-U*back
bpts=S.points(bx,bz)
near=S.STRtree(g['centres'])
counts=np.bincount(near.query(g['centres'],predicate='dwithin',distance=64)[0],minlength=n)
nearBack=S.STRtree(bpts)
l,r=nearBack.query(bpts,predicate='dwithin',distance=47)
dx,dz=bx[r]-bx[l],bz[r]-bz[l]
along=dx*U[l]+dz*V[l]
gap=np.abs(dx*V[l]-dz*U[l])
good=(eligible[l]&eligible[r]&(along>4)&(gap<np.minimum(along*.46,9))&
     (U[l]*U[r]+V[l]*V[r]>.864)&(along<(W[l]+W[r])*.5+22))
l,r=l[good],r[good]
rank=np.lexsort((along[good]+gap[good]*2,l))
_,starts=np.unique(l[rank],return_index=True)
j=rank[starts];l,r=l[j],r[j]
lanes=[]
def path(owners,x,z,u,v,width,kind,peers=None):
    length=np.hypot(x-u,z-v)
    verts=np.stack((np.stack((x,z),axis=1),np.stack((u,v),axis=1)),axis=1)
    ok=(length>=1.4)&(length<60)&(np.abs(height(x,z)-height(u,v))<.135*length+.3)
    segs=S.linestrings(verts)
    ok[noPath.query(segs,predicate='dwithin',distance=width/2+.16)[0]]=False
    for j in np.flatnonzero(ok):
        i=owners[j]
        add(kind,zone[i],(x[j]+u[j])/2,(z[j]+v[j])/2,length[j]+.24,width[j],
            math.atan2(v[j]-z[j],u[j]-x[j]),K[i]%65536)
        bytown[town[i]]['walks']+=1
    lanes.extend(S.buffer(segs[ok],width[ok]/2+.6,quad_segs=3))
    return owners[ok] if peers is None else np.unique(np.concatenate([owners[ok],peers[ok]]))
width=np.where(zone[l]==6,4.7,np.where(zone[l]==2,3.5,2.6))
linked=path(l,bx[l],bz[l],bx[r],bz[r],width,8,r)
# A free side passage leads from the street to the common lane. Reserve
# a clear centre, plus real door paths (already in the district survey).
i=eligible_ids
sign=np.where(K[i]%2,1,-1)
made=np.array([],dtype=int)
for attempt,side in enumerate([sign,-sign]):
    t=W[i]*.5+2.35
    xx=X[i]+side*t*U[i];zz=Z[i]+side*t*V[i]
    end=np.minimum(D[i]*.5+setback[i],D[i]*.5+18)
    sel=(setback[i]<22)&(np.isin(i,linked)|(K[i]%3==0))&~np.isin(i,made)
    accepted=path(i[sel],(xx+V[i]*back[i])[sel],(zz-U[i]*back[i])[sel],(xx-V[i]*end)[sel],(zz+U[i]*end)[sel],
           np.where(zone[i[sel]]==6,3.38,1.95),9)
    # The rear lane follows the middle of each rear frontage. A flank
    # enters at the corner. Turn the walk there, across the missing offset.
    corner=np.isin(i,accepted)
    path(i[corner],(xx+V[i]*back[i])[corner],(zz-U[i]*back[i])[corner],
         bx[i[corner]],bz[i[corner]],np.where(zone[i[corner]]==6,3.38,1.95),9)
    made=np.union1d(made,accepted)
# Short garden walks bridge the last few metres of an existing rear court.
rear=np.isin(i,np.union1d(linked,made))|(np.isin(zone[i],[1,2,3])&(g['codes'][i,4]>0))
at=i[rear]
path(at,X[at]+V[at]*(D[at]*.5+1.85),Z[at]-U[at]*(D[at]*.5+1.85),bx[at],bz[at],
     np.where(zone[at]==6,3.18,1.9),9)
# Actual front connections for legacy detached lots, including skewed setbacks.
dx=X[i]-V[i]*(D[i]/2+1.6);dz=Z[i]+U[i]*(D[i]/2+1.6)
sel=g['ordinary'][i]&(setback[i]<24)&(np.hypot(rx[i]-dx,rz[i]-dz)<29)
path(i[sel],dx[sel],dz[sel],rx[i[sel]],rz[i[sel]],np.full(sel.sum(),2.24),10)
log('footways',counters)
# Building and prop inference uses positive evidence. Unknown countryside
# gets only a small domestic yard and planting, not invented neighbourhoods.
zoned=np.isin(g['zoning'],['residential','commercial','retail','industrial'])
built=S.STRtree(g['pzones'])
treeLine=S.STRtree(lanes)
fixed=[g['protected'],noBuild,treeLine,S.STRtree(g['allShapes'])]
occupied=[]
def fit(t,subset,x,z,w,d,margin,limit,require_land=False):
    ids=np.flatnonzero(eligible&subset)
    if not len(ids):return ids
    def col(v):return np.broadcast_to(v,n)[ids]
    xx,zz=np.round(x[ids],1),np.round(z[ids],1)
    ww,dd=col(w).round(2),col(d).round(2)
    angle=np.round((A[ids]+np.pi)%(2*np.pi)-np.pi,4)
    c,s=np.cos(angle),np.sin(angle)
    pads=g['rect'](xx,zz,c,s,ww+margin,dd+margin)
    samples=[height(xx,zz)]
    for a,b in [(-1,-1),(1,-1),(-1,1),(1,1)]:
        samples.append(height(xx+(ww*c*a-dd*s*b)*.5,zz+(ww*s*a+dd*c*b)*.5))
    good=(np.ptp(samples,axis=0)<limit)&(ww>1.1)&(dd>.5)
    if require_land:
        use=np.zeros(len(xx),dtype=bool)
        use[built.query(pads,predicate='within')[0]]=True
        good&=use
    q=np.flatnonzero(good)
    for tree in [*fixed,*occupied]:
        if not len(q):break
        good[q[tree.query(pads[q],predicate='intersects')[0]]]=False
        q=np.flatnonzero(good)
    if not len(q):return ids[q]
    a,b=S.STRtree(pads[q]).query(pads[q],predicate='intersects')
    good[q[a[a>b]]]=False
    q=np.flatnonzero(good)
    if len(q):occupied.append(S.STRtree(pads[q]))
    for j in q:
        i=ids[j]
        add(t,zone[i],xx[j],zz[j],ww[j],dd[j],angle[j],K[i]%65536)
        bytown[town[i]]['infill' if t<=2 else 'gardens' if t in (4,6,11) else 'fixtures']+=1
    return ids[q]
def behind(t,ok,lateral,dist,w,d,margin,grade,land=False):
    return fit(t,ok,X+V*dist+U*lateral,Z-U*dist+V*lateral,w,d,margin,grade,land)
industrial=(zone==6)|(np.array(g['zoning'])=='industrial')
dense=(counts>=5)&np.isin(np.arange(n),linked)
depth=np.where(industrial,13.6+(K%6),7.7+(K%9)*.41)
width=np.where(industrial,np.clip(W*1.14,13,29),np.clip(W*.86,7.4,16.5))
reach=back+depth*.5+4.45
# A second row follows the parent's alignment. A third is only admitted
# wholly inside mapped built land, on a subset of well-connected plots.
first=behind(1,(zoned|dense)&(K%7!=0),0,reach,width,depth,2.9,.72)
second=behind(2,np.isin(np.arange(n),first)&(K%5<=1)&zoned,0,reach+depth+6.5,width*.89,depth*.84,3.3,.62,True)
# Reserve shared parking courts and service bays, then plant remaining
# corners in clusters. Ordering is deterministic across all streaming cells.
side=np.where(K%2,1,-1)
parking=np.isin(zone,[2,3,6])&(K%3!=1)
sheds=behind(3,parking,0,back+5.98,np.clip(W*.83,5.5,11.3),4.8,1.25,.29)
parked=behind(5,parking|(K%6==2),side*(W/2+5.55),D*.13,7.7,5.85,1,.25)
behind(3,(K%5==2)&(zone!=2),-side*(W/2+5.4),D*.13,5.2,3.18,1,.25)
behind(6,np.isin(zone,[4,5,7])&(K%3!=0),0,back+6.28,np.clip(W*.82,4.65,10.8),5.92,.8,.67)
behind(7,(K%4!=0)&(zone!=3),-side*(W/2+1.47),D*.01,np.full(n,1.54),np.minimum(D*.89,14),.48,.52)
# Residential green courts occupy a single verified envelope, including
# their bench, low planter and a clear approach from the adjoining path.
urban=np.isin(zone,[1,2,3])
behind(11,urban,0,back+6.2,8.4,4.95,1.2,.28)
for sign in [side,-side]:
    behind(11,(zone==2)&(W>10),sign*(W/2+6.9),back+6.4,8.4,4.95,1.2,.28)
for sign in [side,-side]:
    behind(4,(K%9!=3),sign*(W/2+5.8),D*.05,5.1,5.6,.8,.78)
behind(4,K%7!=3,0,back+6.7,5.7,6.56,.7,.79)
behind(4,(K%3!=0),side*(W/2+6.7),back+4,6.6,6.4,.7,.85)
# Independent collision audit over the packed, rounded envelopes.
shapes=np.concatenate([a.geometries for a in occupied])
for tree in fixed:assert not len(tree.query(shapes,predicate='intersects')[0])
a,b=S.STRtree(shapes).query(shapes,predicate='intersects')
assert np.all(a==b)
assert len(bytown)==100
log('validated',len(shapes),'footprints',counters,'tiles',len(cells),'regions',len(polys))
# Base64 of small binary cells avoids creating one JS object per fixture
# on startup. Both official packers compress this raw resource.
plan={'v':1,'zones':polys,'index':directory,'cells':{k:base64.b64encode(v).decode() for k,v in sorted(cells.items())}}
packet=encoded(plan)
assert inputs=={f:digest(f) for f in deps},'map changed while computing neighbourhoods'
district={'data':base64.b64encode(g['packed']).decode()}
if read('src/districtCodes.json')!=district:
    raise RuntimeError('入户和院地资料已改变，请先更新 build-districts.py 索引与场景导出。')
write('src/clockreal/neighborhoods.json',packet)
report={'sha256':hashlib.sha256(packet).hexdigest(),'sources':inputs,'cells':len(cells),'towns':len(bytown),
 'regions':len(polys)-len(reserved),'protectedAreas':len(reserved),'checkedPads':len(shapes),'intersections':0,
 'infillByBasis':{'mappedUse':int(zoned[first].sum()),'settlement':int((~zoned[first]).sum()),'third':len(second)},
 'layers':dict(counters),'townData':dict(sorted(bytown.items()))}
write(root/'规划核查.json',(json.dumps(report,indent=1,ensure_ascii=False)+'\n').encode())
log('locale bytes',len(packet),'zlib',len(zlib.compress(packet)))
