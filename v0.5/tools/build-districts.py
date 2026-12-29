"""Generate compact, reproducible facade and ground permissions for the v0.5 city.
Run from v0.5. The protected polygons and model footprints are read-only inputs.
Requires numpy and shapely 2. No terrain, navigation or POI files are written.
"""
import json, math, re, base64, struct, collections, time
from pathlib import Path
import numpy as np
import shapely as S

out=Path('验收/全图街区P1.5')
out.mkdir(parents=True,exist_ok=True)
def read(p):return json.loads(Path(p).read_text(encoding='utf-8-sig'))
def log(*args):print(*args,flush=True)
def keyid(name):
    x=2166136261
    for a in name:
        x=((x^ord(a))*16777619)&0xffffffff
    return x
def lotid(x,z):
    return ((math.floor(x*10+.5)*1000003)^(math.floor(z*10+.5)*12289))&0xffffffff
def polygons(rings):
    if len(rings) and len(rings[0])>=3:
        p=S.Polygon(rings[0],[r for r in rings[1:] if len(r)>=3])
        return p if p.is_valid else S.make_valid(p)
    return S.Polygon()
names=['保留','古城红砖','城市住宅','商贸街','乡镇民居','沿海石厝','厂房仓储','山地聚落','城市公建']
scene=read('expansion/world/sceneGeometry.json')
build={b['id'] for b in scene['buildings']}
region=read('public/region.json')
base=read('../v0.3/expansion/geo/base.json')
extension=read('expansion/region5/base.json')
survey=read('src/clockreal/towerSurvey.json')
records={tuple(r[0][:2]):r for r in survey['records']}
watched={b['buildingId'] for p in Path('expansion/footage').glob('*.json') for b in read(p).get('buildings',[]) if 'buildingId' in b}
def pilot(x,z):
    s=-.32943*(x+1056.8)+.94418*(z+2512.7)
    t=-.94418*(x+1056.8)-.32943*(z+2512.7)
    return -4<s<307 and -19<t<105
source=[]
townSet=set()
axes=[];street=[]
excluded=collections.Counter()
for group in ['fz','lc','jn','js','region5']:
    for c in read('expansion/'+group+'/corridors.json'):
        town=c['district']+'/'+c['town']
        townSet.add(town)
        if len(c['points'])>=2 and not c.get('bridge') and not c.get('tunnel'):
            axes.append(S.LineString(c['points']));street.append((town,c['width'],c['id']))
        for b in c['buildings']:
            if b['id'] not in build:excluded['placedElsewhere']+=1;continue
            if b.get('basis')!='inferred' or b.get('sourceIds') or b.get('observedFacade') or b.get('facadeProfile') or b.get('footprintId') or b['id'] in watched:
                excluded['observedOrMapped']+=1;continue
            if pilot(b['x'],b['z']):excluded['xinhua']+=1;continue
            source.append([keyid(b['id']),b['id'],b['x'],b['z'],b['w'],b['d'],-b['yaw'],b['h'],b['kind'],b['roofType'],town,c['width'],c['id'],0])
roads=S.STRtree(axes)
# Original boxes have no reliable addressing side. Match the nearer long face
# to the nearest real road. Keep mapped rings and special profiles untouched.
ways=[S.LineString(r['points']) for r in scene['roads'] if len(r['points'])>1 and r['id'].startswith(('base:','region:'))]
wayTree=S.STRtree(ways)
for prefix,data in [('region',region),('base',base)]:
    for i,(x,z,w,d,a,h) in enumerate(data['lots']):
        id=prefix+'-lot:'+str(i)
        if id not in build or id in watched or h<4.4 or min(w,d)<3:continue
        rec=records.get((x,z))
        if rec and rec[5]:excluded['surveyRing']+=1;continue
        if pilot(x,z) or (abs(x)<184 and abs(z)<85):excluded['pilotBuffer']+=1;continue
        if d>w:w,d=d,w;a+=math.pi*.5
        pt=S.Point(x,z)
        r=roads.nearest(pt);town,width,streetid=street[r]
        way=ways[wayTree.nearest(pt)]
        anchor=way.interpolate(way.project(pt))
        side=2 if ((anchor.y-z)*math.cos(a)-(anchor.x-x)*math.sin(a))<0 else 0
        source.append([lotid(x,z),id,x,z,w,d,a,h,str(rec[4]) if rec else '','',town,width,streetid,side])
log('towns',len(townSet),'addresses',len(source),'reserved',excluded)
# Ignore ambiguous coordinate/ID hashes instead of borrowing another record.
hist=collections.Counter(b[0] for b in source)
source=sorted((row for row in source if hist[row[0]]==1),key=lambda r:r[0])
n=len(source)
X,Z,W,D,A,H=np.array([r[2:8] for r in source]).T
centres=S.points(X,Z)
land=read('tests/poi/region5/context.json')
zoning=['']*n
avoid=[];pzones=[];types=[]
for k,i,wkb in land['areas']:
    p=S.from_wkb(wkb)
    if k in ('residential','industry','industrial','commercial','retail'):pzones.append(p);types.append(k)
    else:avoid.append(p)
for i,j in zip(*S.STRtree(pzones).query(centres,predicate='within')):
    if not zoning[i] or zoning[i]=='residential':zoning[i]=types[j]
# A coastal treatment needs both a coastal town and a nearby mapped bank.
shore=[S.LineString(r) for data in [base,extension] for r in data.get('shorelines',[]) if len(r)>1]
coastal=np.zeros(n,dtype=bool)
if shore:coastal[S.STRtree(shore).query(centres,predicate='dwithin',distance=1850)[0]]=True
# Use the measured local terrain grid to distinguish hillside settlements.
terrain=read('src/terrain/height.json')
import zlib
x0,z0,w0,h0=terrain['core']
cm=np.frombuffer(zlib.decompress(base64.b64decode(terrain['centimetres'])),dtype='<i4').reshape(h0,w0)*.01
def heights(x,z):
    u=np.clip((x-x0)/25,0,w0-1.0001);v=np.clip((z-z0)/25,0,h0-1.0001)
    i=u.astype(int);j=v.astype(int)
    f=u-i;g=v-j
    return np.where(f+g<=1,cm[j,i]*(1-f-g)+cm[j,i+1]*f+cm[j+1,i]*g,cm[j+1,i+1]*(f+g-1)+cm[j,i+1]*(1-g)+cm[j+1,i]*(1-f))
elev=heights(X,Z)
zones=[]
for i,(key,id,x,z,w,d,a,h,use,roof,town,width,cid,side) in enumerate(source):
    bounded=use.lower()
    if re.search('industrial|factory|warehouse|works|厂|工业|作坊|仓储',bounded) or (not use and zoning[i]=='industrial'):k=6
    elif re.search('school|education|civic|hospital|government|学校|办公|医院|公共|office|university|institution',bounded):k=8
    elif re.search('retail|commercial|shop|商住|店面|商铺|hotel',bounded):k=3
    elif h>=21 or 'apartments' in bounded or '现代住宅' in bounded:k=2
    elif (-955<x<510 and -880<z<980 and h<17) or re.search('鲤中街道|海滨街道|开元街道|临江街道',town) and h<16:k=1
    elif coastal[i] and re.search('崇武|小岞|净峰|东岭|秀涂|蚶江|祥芝|永宁|鸿山|锦尚|深沪|金井|围头|东石|石井|后龙|峰尾|山霞|东海|蟳埔|东桥|泉港|张坂|洛阳镇|百崎',town):k=5
    elif elev[i]>84 or (elev[i]>35 and re.search('罗溪|虹山|马甲|河市|梅山|诗山|九都|省新|仑苍|涂岭|紫山|丰州|东田',town)):k=7
    elif roof=='minnan' or roof=='pitched' or (not town.endswith('街道') and h<16 and width<10):k=4
    elif h>=13 or 'residential' in bounded or zoning[i]=='residential':k=2
    elif zoning[i] in ('commercial','retail') and width>=7:k=3
    else:k=4
    zones.append(k)
log('types',collections.Counter(zones))
# Ground rights are deliberately narrower than the facade set. Subtract
# every published footprint, road and doorway, including non-street links.
for data in [region,base,extension]:
    for q in data['parks']+data['water']:avoid.append(polygons(q))
for b in scene['buildings']:
    if len(b['ring'])>=3:avoid.append(S.Polygon(b['ring']))
for data in [region,base,extension]:
    for x,z,*_ in data['trees']:avoid.append(S.Point(x,z).buffer(1.38,quad_segs=3))
for x,z,angle in region['sites']:avoid.append(S.Point(x,z).buffer(149))
for r in scene['roads']:
    if len(r['points'])<2:continue
    radius=max(.64,r['width']/2)+(.93 if r['id'].startswith(('base:','region:')) else .46)
    avoid.append(S.LineString(r['points']).buffer(radius,quad_segs=3))
for r in read('src/sceneLinks5.json')+read('expansion/world/buildingLinks.json'):
    if len(r.get('path',[]))>1:avoid.append(S.LineString(r['path']).buffer(1.31,quad_segs=3))
for r in read('src/sceneLinksData.json'):
    if len(r)>=6:avoid.append(S.LineString([(r[1],r[2]),(r[3],r[4])]).buffer(max(1.21,r[5]/2+.51),quad_segs=3))
# Do not infer yards on named public squares or through a surveyed campus.
for m in ['fz','lc','jn','js','region5']:
    for c in read('expansion/'+m+'/corridors.json'):
        if re.search('广场|公园|步行街|纪念馆',c['name']) and len(c['points'])>=2:
            avoid.append(S.LineString(c['points']).buffer(c['width']/2+9,quad_segs=3))
log('protected shapes',len(avoid))
protected=S.STRtree(avoid)
side2=np.array([r[13]==2 for r in source])
a=A+side2*math.pi
u=np.cos(a);v=np.sin(a)
allowed=np.array([k!=8 and (k not in [4,5,7] or i%4!=0) for i,k in enumerate(zones)])
# A two metre clear strip is reserved on both sides of the doorway centre.
# Opposing fronts resolve deterministically in priority order, then address ID.
width=np.minimum(9,W*.5-2.54)
codes=np.zeros((n,7),dtype=np.uint8)
ordinary=np.array([r[1].startswith(('base-lot:','region-lot:')) for r in source])
hand=np.array([1 if r[0]&1 else -1 for r in source])
address=np.array([r[0] for r in source])
occupied=[]
def rect(cx,cz,c,s,w,d):
    rows=[]
    for x,z in [(-1,-1),(-1,1),(1,1),(1,-1)]:rows.append(np.stack([cx+x*w*c/2-z*d*s/2,cz+x*w*s/2+z*d*c/2],axis=1))
    return S.polygons(np.stack(rows,axis=1))
def accept(good,slot,grade,shapes,owners):
    test=np.flatnonzero(good)
    if not len(test):return
    for tree in [protected,*occupied]:
        if not len(test):return
        hits=tree.query(shapes[test],predicate='intersects')[0]
        good[test[hits]]=False;test=np.flatnonzero(good)
    if not len(test):return
    pairs=S.STRtree(shapes[test]).query(shapes[test],predicate='intersects')
    # Packing order is independent of runtime cell visitation.
    good[test[pairs[0][pairs[0]>pairs[1]]]]=False
    test=np.flatnonzero(good)
    if len(test):
        accepted=shapes[test]
        occupied.append(S.STRtree(accepted))
        codes[owners[test],slot]=grade
for slot in [0,1,3,6,2,5,4]:
    for tier,depth in [(3,7.2),(2,4.38),(1,2.32)]:
        if slot in (2,5) and tier==3:continue
        if slot<2:
            w=width;c=u;s=v
            shift=(-1 if slot==0 else 1)*(2.08+w/2)
            cx=X+c*shift-s*(D/2+.33+depth/2)
            cz=Z+s*shift+c*(D/2+.33+depth/2)
            valid=(w>=1.23)&(W<64)&(D<70)
        elif slot in (2,5):
            # Prefer one side. If obstructed, survey the other side as well.
            sign=hand if slot==2 else -hand
            w=np.minimum(11,D-1.2);c=-v*sign;s=u*sign
            cx=X-s*(W/2+.33+depth/2);cz=Z+c*(W/2+.33+depth/2)
            valid=(w>3.8)&(D<48)&(W<48)
            if slot==5:valid&=(codes[:,2]==0)|(address%9==0)
        elif slot==4:
            # A small shared garden or service court at the rear.
            w=np.minimum(14,W-1.26);c=-u;s=-v
            cx=X-s*(D/2+.33+depth/2);cz=Z+c*(D/2+.33+depth/2)
            valid=(w>=5.1)&(W<55)&(D<47)&(address%5!=2)
        elif slot==6:
            # An unobstructed continuation of the legacy entrance walk.
            w=np.minimum(W-.91,2.38);c=u;s=v
            start=np.array([0.,2.32,4.38,7.2])[codes[:,3]]
            cx=X-s*(D/2+.41+start+depth/2);cz=Z+c*(D/2+.41+start+depth/2)
            valid=ordinary&(codes[:,3]>0)&(w>=1.65)
        else:
            # The clear centre may take paving, never street furniture.
            w=np.minimum(W-.86,4.02);c=u;s=v
            cx=X-s*(D/2+.33+depth/2);cz=Z+c*(D/2+.33+depth/2)
            valid=(w>2.7)&ordinary
        sel=np.flatnonzero(allowed&valid&(codes[:,slot]==0))
        if not len(sel):continue
        shapes=rect(cx[sel],cz[sel],c[sel],s[sel],w[sel]+.04,depth+.04)
        levels=np.stack([heights(xx[sel],zz[sel]) for xx,zz in (
          (cx+w*c/2+depth*s/2,cz+w*s/2-depth*c/2),(cx-w*c/2+depth*s/2,cz-w*s/2-depth*c/2),
          (cx+w*c/2-depth*s/2,cz+w*s/2+depth*c/2),(cx-w*c/2-depth*s/2,cz-w*s/2+depth*c/2))])
        good=np.ptp(levels,axis=0)<min(1.15,.16*depth+.26)
        accept(good,slot,tier,shapes,sel)
    log('yard channel',slot,collections.Counter(codes[:,slot].tolist()))
# Recheck every accepted shape as an independent, concatenated spatial layer.
allShapes=np.concatenate([t.geometries for t in occupied])
assert not len(protected.query(allShapes,predicate='intersects')[0])
q,r=S.STRtree(allShapes).query(allShapes,predicate='intersects')
assert (q==r).all()
counts=collections.defaultdict(collections.Counter)
sizes=collections.Counter()
sites=[]
packed=bytearray()
for i,(key,id,x,z,w,d,angle,h,use,roof,town,road,cid,side) in enumerate(source):
    kind=zones[i]
    bits=sum(int(v)<<(2*j) for j,v in enumerate(codes[i]))
    packed.extend(struct.pack('<IBH',key,kind+(16 if side else 0),bits))
    counter=counts[town]
    counter[names[kind]]+=1
    if bits:counter['有可用院地']+=1
    if not id.startswith(('base-lot:','region-lot:')):counter['沿街楼']+=1
    if bits and w>=7:
        sites.append({'id':id,'x':x,'z':z,'w':w,'d':d,'a':angle+side*math.pi/2,'h':h,'town':town,'street':cid,'zone':kind,'yards':bits,'roof':roof,'kind':use})
    sizes[kind]+=bool(bits)
assert len(packed)==7*len(source)
summary={'sceneBuildings':len(build),'groundBuffers':len(avoid),'towns':len(townSet),'touched':len(counts),'notCovered':sorted(townSet-set(counts)),
 'addresses':n,'streetBuildings':sum(v['沿街楼'] for v in counts.values()),'reserved':dict(excluded),'hashDuplicates':len(hist)-n,
 'profiles':{label:{'buildings':zones.count(i),'yards':sizes[i]} for i,label in enumerate(names) if i},
 'yards':int(np.any(codes,axis=1).sum()),'panels':len(allShapes),'channels':[int((codes[:,j]>0).sum()) for j in range(7)],'overlaps':0,'byTown':dict(sorted(counts.items()))}
log({k:v for k,v in summary.items() if k!='byTown'})
if __name__=='__main__':
    Path('src/districtCodes.json').write_text(json.dumps({'data':base64.b64encode(packed).decode()})+'\n',encoding='utf-8')
    (out/'规划核查.json').write_text(json.dumps(summary,ensure_ascii=False,indent=1)+'\n',encoding='utf-8')
# Representative positions for the offline browser regression. Keep the
# densest usable streets and the most complete forecourt of each town.
near=S.STRtree([S.Point(b['x'],b['z']) for b in sites])
assigned={}
for k,b in enumerate(sites):
    neighbors=near.query(S.Point(b['x'],b['z']),predicate='dwithin',distance=90)
    b['near']=len(neighbors)
    score=b['near']+3*sum((b['yards']>>(2*j))&3 for j in range(3))+(b['h']>8)*5
    address=(b['town'],b['zone'],b['id'].startswith('q5-'))
    if address not in assigned or assigned[address][0]<score:assigned[address]=(score,b)
if __name__=='__main__':
    (out/'抽查点.json').write_text(json.dumps([b for score,b in assigned.values()],ensure_ascii=False,indent=1)+'\n',encoding='utf-8')
