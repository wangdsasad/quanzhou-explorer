"""对第二轮实际交付数据做独立检查。只向验收目录写结果。"""
from pathlib import Path
from collections import Counter, defaultdict
from math import cos, sin, hypot, isfinite
from urllib.parse import urlsplit
import json, sys, re, hashlib, csv
import shapely as shp
from shapely.geometry import Point, LineString, Polygon
from shapely.ops import unary_union

qa = Path(__file__).resolve().parent
root = qa.parent
prev = root.parent / 'v0.3'
exp = root / 'expansion'
strict = '--strict' in sys.argv
def read(path, default=None):
    if path.exists():
        return json.loads(path.read_text(encoding='utf-8-sig'))
    if default is not None:
        return default
    raise FileNotFoundError(path)

def save(filename, obj):
    (qa / filename).write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n', encoding='utf-8')

prior = read(prev/'验收/空间与素材.json')
scope = {d['town']:d['district'] for d in prior['townChecks'] if not d['timedLinks']}
assert len(scope)==28
groups = ['fz','lc','jn','js']
meta = read(prev/'expansion/geo/base.json')
areas = {a['name']:unary_union([Polygon(ring).buffer(0) for ring in a['rings']])
         for a in meta['boundaries'] if a.get('group') in groups and a['name'] in scope}
assert set(areas)==set(scope)
for a in areas.values():
    shp.prepare(a)
legacy = read(prev/'public/region.json')
water = [Polygon(poly[0],poly[1:]) for poly in meta['water']+legacy['water']]
water_idx = shp.STRtree(water)
road_rows = read(exp/'geo/streets.json', [])
fp_rows = read(exp/'geo/footprints.json', [])
ref_roads, ref_fps = {}, {}
road_names, road_ids, fp_ids = (defaultdict(set) for _ in range(3))
road_lengths, linkage = Counter(), defaultdict(set)
for data in road_rows:
    if data.get('town') not in scope or len(data.get('points',[]))<2: continue
    rid = str(data['roadId'])
    town = data['town']
    ln = LineString(data['points'])
    name = (data.get('name','') or '').strip()
    if name in {'无','未命名','无名','无名路'}: name=''
    ref_roads[rid]=(town,ln,name)
    road_ids[town].add(rid)
    if name: road_names[town].add(name)
    road_lengths[town]+=ln.length
for data in fp_rows:
    if data.get('town') not in scope:continue
    fid=str(data['buildingId'])
    fp_ids[data['town']].add(fid)
    ref_fps[fid]=data
map_roads = list(ref_roads.values())
if map_roads:
    rd = shp.STRtree([s[1] for s in map_roads])
else:
    rd = shp.STRtree([LineString(r[3]) for r in meta['roads']+legacy['roads']])

details = defaultdict(list)
issues = Counter()
def mark(reason, ref, detail=''):
    issues[reason]+=1
    if len(details[reason])<40:
        details[reason].append([ref,detail])
def number(n):
    return type(n) in (int,float) and isfinite(n)
def pair(p):
    return isinstance(p,(list,tuple)) and len(p)==2 and all(number(n) for n in p)
def source_ids(ob):
    return set(str(x) for x in (ob.get('sourceIds') or []))
def stamp(s):
    bits=s.split(':')
    if len(bits) not in (2,3): return -1
    try:
        if any(not (0<=float(n)<60) for n in bits[1:]):return -1
        return round(sum(float(n)*60**i for i,n in enumerate(reversed(bits))),3)
    except ValueError:
        return -1
refs, usable, catalog, seen_frames = {}, {}, defaultdict(set), defaultdict(list)
street_links,street_refs,fp_links=defaultdict(set),defaultdict(list),{}
exact_shape={}
rejected_ids={'media-lizhong-tumen-guanyue-cctv-0001':'复看 00:45 为锡兰世家，并非通淮关岳庙'}
for g in [*groups, 'media','broadcast']:
    for s in read(exp/g/'evidence.json', []):
        idx=str(s.get('id',''))
        if not idx or idx in refs:
            mark('重复或缺失来源ID',idx,g)
            continue
        refs[idx]=s
        if idx in rejected_ids:
            mark('验收退回的错误画面关联',idx,rejected_ids[idx])
            continue
        tm=stamp(str(s.get('time') or ''))
        town=s.get('town')
        link=urlsplit(s.get('url') or '')
        if (not link.netloc or link.scheme not in ('http','https') or town not in scope
            or tm<0 or s.get('kind') not in ('frame','preview') or not s.get('params')
            or not all(s.get(f) for f in ['street','note','title','locate','platform'])):
            mark('画面记录要素待核',idx,g)
            continue
        page=s['url'].split('#')[0]
        # A programme page may contain several independent news clips.
        ix=s.get('video_index',s.get('videoIndex',s.get('sourceIndex')))
        key=(page if ix is None else page+'#clip='+str(ix),tm)
        seen_frames[key].append(idx)
        usable[idx]=key
        catalog[town].add(key)
for key, ids in seen_frames.items():
    if len({refs[i]['town'] for i in ids})>1:
        mark('同一时码跨镇街引用',ids,key)

def check_links(ob,tn):
    allowed=set()
    for ref in source_ids(ob):
        if ref not in usable:
            mark('未匹配有效时码',ob['id'],ref)
        elif refs[ref]['town']!=tn:
            mark('跨镇街证据',ob['id'],ref)
        else:
            allowed.add(usable[ref])
    return allowed
acc = {tn:Counter() for tn in scope}
bind_fps, road_cover, name_cover, used, used_on_blocks, entries = (defaultdict(set) for _ in range(6))
block_map, street_map, blocks, polygons = {}, {}, [], []
sampled, styles = defaultdict(list),defaultdict(set)
centers = {}
for g in groups:
    segs=read(exp/g/'corridors.json', [])
    if not segs:
        mark('建模组未交付',g)
        continue
    for seg in segs:
        sid=seg.get('id','')
        town=seg.get('town')
        if not sid or sid in street_map:
            mark('街段ID重复或为空',sid)
            continue
        street_map[sid]=seg
        if town not in scope or scope[town]!=seg.get('district'):
            mark('街段行政区待核',sid,town)
            continue
        tally=acc[town]
        tally['segments']+=1
        pts=seg.get('points',[])
        if len(pts)<2 or not all(pair(p) for p in pts):
            mark('无效道路几何',sid)
            continue
        line=LineString(pts)
        if not line.length:
            mark('道路零长度',sid)
            continue
        if line.length<20:mark('短于20米的街段',sid,round(line.length,1))
        tally['lengthM']+=line.length
        entry=seg.get('entry')
        if not pair(entry) or not number(seg.get('heading')):
            mark('入口坐标或朝向无效',sid)
        else:
            ep=Point(entry)
            entries[town].add(tuple(round(v,1) for v in entry))
            if not areas[town].covers(ep):
                mark('入口越界',sid,round(ep.distance(areas[town]),2))
            if len(water_idx.query(ep,predicate='within')):
                mark('入口在水面',sid)
            if line.distance(ep)>max(12,float(seg.get('width',8))):
                mark('入口远离街段',sid,round(line.distance(ep),1))
        rid=str(seg.get('roadId',''))
        road=ref_roads.get(rid)
        if road and road[0]==town:
            road_cover[town].add(rid)
            street_refs[rid].append(sid)
            if road[2]:name_cover[town].add(road[2])
            if road[1].distance(line.interpolate(.5,normalized=True))>25:
                mark('几何与路源不符',sid,rid)
        elif ref_roads:
            mark('路源ID未对应本镇街',sid,rid)
        elif rid:
            road_cover[town].add(rid)
        mid=line.interpolate(.5,normalized=True)
        if not areas[town].covers(mid):
            mark('街段中点在界外',sid,round(areas[town].distance(mid),1))
        src=check_links(seg,town)
        modelled=seg.get('buildings',[])
        if not modelled: tally['withoutBuildings']+=1
        if len(modelled)>=5 and line.length>=100:
            tally['longWithBuildings']+=1
        for b in modelled:
            uid=b.get('id','')
            if not uid or uid in block_map:
                mark('建筑ID缺失或重复',uid,sid)
                continue
            block_map[uid]=sid
            basis=b.get('basis')
            if basis not in ('footprint','observed','inferred'):
                mark('依据未按类标记',uid,basis)
            tally[str(basis)]+=1
            tally['buildings']+=1
            if not all(number(b.get(k)) for k in ['x','z','w','d','h','yaw','bays','floors']) or min(b['w'],b['d'],b['h'],b['bays'],b['floors'])<=0:
                mark('建筑几何或层数异常',uid,sid)
                continue
            if not all(b.get(k) for k in ('wall','roof','kind','roofType','style')):
                mark('缺少外观参数',uid,sid)
            styles[town].add(tuple(str(b.get(k)) for k in ['floors','kind','wall','roof','roofType','bays']))
            links=check_links(b,town)
            if links:
                tally['linkedBuildings']+=1
                if basis=='inferred':tally['linkedEstimates']+=1
                elif basis=='footprint':tally['linkedFootprints']+=1
                elif basis=='observed':tally['linkedObserved']+=1
                for key in links:linkage[key].add(uid)
            if basis=='observed' and not links:
                mark('单栋实拍声明无对应帧',uid,sid)
            used_on_blocks[town]|=links
            src|=links
            fid=str(b.get('footprintId') or '')
            x,z=b['x'],b['z']
            if fid:
                if fid not in fp_ids[town]:
                    mark('未匹配轮廓ID',uid,fid)
                else:
                    if fid in bind_fps[town]:mark('同一轮廓重复建模',uid,fid)
                    bind_fps[town].add(fid)
                    fp_links[fid]=(sid,uid,basis,len(links))
                    orig=ref_fps[fid]
                    if orig.get('ring'):
                        exact_shape[uid]=Polygon(orig['ring']).buffer(0)
                    if hypot(x-orig['x'],z-orig['z'])>max(12,b['w'],b['d']):mark('建筑偏离轮廓',uid,fid)
            elif basis=='footprint':
                mark('声称轮廓但缺ID',uid,sid)
            center=(round(x,1),round(z,1))
            if center in centers:mark('建筑中心重复',uid,centers[center])
            centers[center]=uid
            c,s=cos(b['yaw']),sin(b['yaw'])
            poly=Polygon([(x+u*c+v*s,z-u*s+v*c) for u,v in [(a*b['w']/2,d*b['d']/2) for a,d in [(-1,-1),(1,-1),(1,1),(-1,1)]]])
            polygons.append(poly)
            blocks.append((uid,town,sid,basis))
        used[town]|=src
        for key in src:street_links[key].add(sid)
        if src:tally['linkedSegments']+=1
        sampled[town].append([sid,seg.get('name',''),round(line.length,1),len(modelled),len(src)])
if polygons:
    tree=shp.STRtree(polygons)
    points=[p.centroid for p in polygons]
    for offset in range(0,len(polygons),3000):
        part=polygons[offset:offset+3000]
        mids=points[offset:offset+3000]
        for i,j in zip(*tree.query(part,predicate='intersects')):
            u=offset+int(i)
            if u>=j:continue
            f=polygons[u].intersection(polygons[j]).area/min(polygons[u].area,polygons[j].area)
            if f>.35:
                pa=exact_shape.get(blocks[u][0],polygons[u])
                pb=exact_shape.get(blocks[j][0],polygons[j])
                exact=pa.intersection(pb).area/max(.00001,min(pa.area,pb.area))
                label='建筑实体平面显著重合' if exact>.35 else '外接矩形重合而实轮廓未显著重合'
                mark(label,blocks[u][0],[blocks[j][0],round(f,3),round(exact,3)])
        for i,j in zip(*water_idx.query(mids,predicate='within')):
            mark('建筑中心涉水',blocks[offset+i][0],blocks[offset+i][2])
        if len(rd.geometries):
            nearest=rd.nearest(mids)
            for k,j in enumerate(nearest):
                i=offset+k
                if rd.geometries[j].distance(mids[k])<1.5:
                    mark('建筑中心距路中线不足1.5米',blocks[i][0],blocks[i][2])
                if not areas[blocks[i][1]].covers(mids[k]) and areas[blocks[i][1]].distance(mids[k])>3:
                    mark('楼心越界超过3米',blocks[i][0],blocks[i][2])
    points_with_ids=[(sid,Point(r['entry'])) for sid,r in street_map.items() if pair(r.get('entry'))]
    for i,j in zip(*tree.query([p for _,p in points_with_ids],predicate='within')):
        mark('入口在建筑矩形中',points_with_ids[i][0],blocks[j][0])

rows=[]
for town,dist in scope.items():
    d=acc[town]
    if len(entries[town])<2:
        mark('镇街不足两个不同入口',town,len(entries[town]))
    if len(road_cover[town])<2:
        mark('镇街不足两条已识别路源',town,len(road_cover[town]))
    if not used[town]:mark('镇街没有关联实拍',town)
    if not used_on_blocks[town]:mark('无直接挂接画面的建筑',town)
    if d['segments']>0 and d['longWithBuildings']<2:mark('连续建筑街段待查',town)
    rows.append(dict(town=town,district=dist,geoRoadIds=len(road_ids[town]),geoRoadNames=len(road_names[town]),
                     geoLengthM=round(road_lengths[town],1),geoFootprints=len(fp_ids[town]),
                     segments=d['segments'],roadIds=len(road_cover[town]),roadNames=len(name_cover[town]),
                     entryCount=len(entries[town]),segmentLengthM=round(d['lengthM'],1),
                     noBuildings=d['withoutBuildings'],longWithBuildings=d['longWithBuildings'],
                     buildings=d['buildings'],footprintIds=len(bind_fps[town]),observed=d['observed'],
                     inferred=d['inferred'],footprint=d['footprint'],styleCombinations=len(styles[town]),
                     shots=len(catalog[town]),linkedShots=len(used[town]),linkedSegments=d['linkedSegments'],
                     linkedEstimates=d['linkedEstimates'],linkedFootprints=d['linkedFootprints'],linkedObserved=d['linkedObserved'],
                     linkedBuildings=d['linkedBuildings'],buildingShots=len(used_on_blocks[town])))
summ={k:sum(row[k] for row in rows) for k in rows[0] if k not in ('town','district')}
siz=sum(len(s) for s in used.values())
summ.update(uniqueRoadNames=len(set().union(*road_names.values())),
            uniqueCoveredNames=len(set().union(*name_cover.values())),
            townsWithSegments=sum(bool(t['segments']) for t in rows),
            townsWithMultipleEntries=sum(t['entryCount']>=2 for t in rows),
            townsWithTimedSources=sum(t['shots']>0 for t in rows),
            townsWithLinkedSources=sum(t['linkedShots']>0 for t in rows),
            townsWithObservedBuildings=sum(t['observed']>0 for t in rows),
            uniqueShots=len(seen_frames),uniqueSourcePages=len({k[0] for k in seen_frames}),
            uniqueLinkedShots=len(set().union(*used.values())),
            uniqueLinkedPages=len({k[0] for k in set().union(*used.values())}))
for k in ('geoLengthM','segmentLengthM'):summ[k]=round(summ[k],1)
save('街段与建筑.json',dict(summary=summ,towns=rows,issues=dict(issues),examples=details,
                       sourcesByNumberOfBuildings=[[k[0],k[1],len(v)] for k,v in sorted(linkage.items(),key=lambda it:-len(it[1]))[:60]],
                       streetSamples={n:sorted(s,key=lambda row:(-row[4],-row[3]))[:6] for n,s in sampled.items()}))
if '--tables' in sys.argv:
    def to_table(name,headers,items):
        def safe(x):
            return "'"+x if isinstance(x,str) and x.startswith(('=','+','-','@','\r','\t')) else x
        with (qa/name).open('w',encoding='utf-8-sig',newline='') as f:
            w=csv.writer(f)
            w.writerow(headers.split())
            for row in items:w.writerow([safe(i) for i in row])
    roadinfo={r['roadId']:r for r in read(exp/'geo/street_attributes.json',[])}
    fpinfo={r['buildingId']:r for r in read(exp/'geo/footprint_attributes.json',[])}
    def roadlist():
        for rid,(town,line,name) in ref_roads.items():
            rec=roadinfo.get(rid,{})
            ids=street_refs[rid]
            bs=[b for sid in ids for b in street_map[sid]['buildings']]
            frames=set().union(*(source_ids(street_map[sid]) for sid in ids),*(source_ids(b) for b in bs))
            keys=set(usable[k] for k in frames if k in usable and refs[k]['town']==town)
            status='未收入漫游' if not ids else '无直接归属建筑' if not bs else '有沿街建模'
            yield [scope[town],town,name or '未具名',rid,round(line.length,1),rec.get('highway',''),rec.get('walkRole',''),status,' | '.join(ids),len(bs),
                   *(sum(b['basis']==v for b in bs) for v in ['observed','footprint','inferred']),len(keys),' | '.join(sorted(frames))]
    to_table('按路段对账.csv','区市 镇街 底图路名 路源编号 米 道路类型 通行标记 收录情况 场景编号 归属栋数 单栋实拍 底图轮廓 推估 关联时码数 证据编号',roadlist())
    def fplist():
        for fid,p in ref_fps.items():
            rc=fpinfo.get(fid,{})
            yield [scope[p['town']],p['town'],fid,rc.get('osmObject',''),rc.get('heightSource',''),*fp_links.get(fid,('','','未关联',0))]
    to_table('按底图建筑对账.csv','区市 镇街 轮廓编号 OSM对象 高度来源 归属街段 建筑编号 建模依据 关联时码数',fplist())
    def shotlist():
        for key,ids in sorted(seen_frames.items(),key=lambda i:(refs[i[1][0]]['town'],i[0])):
            s=refs[ids[0]]
            yield [s['town'],s['platform'],s['title'],s['time'],s['street'],s.get('confidence',''),s['note'],s['locate'],key[0],
                ' | '.join(ids),len(street_links[key]),len(linkage[key]),' | '.join(sorted(street_links[key])),' | '.join(sorted(linkage[key]))]
    to_table('按实拍时码对账.csv','镇街 来源 节目 时码 街路或地标 置信度 画面观察 定位依据 节目页 证据编号 涉及街段数 关联栋数 关联街段编号 关联建筑编号',shotlist())
    out=['# 第二轮逐镇街验收清单','',
         '每格按照已收录数与底图清册数对照。路源以分段编号计算，具名道路按镇街内的路名去重。轮廓以底图建筑编号计算。以下为数据文件内的记录，运行时可见性另见场景报告。','',
         '时码按节目、分条及播放时间去重。“已关联”合并街段和楼栋的引用。末三列为直接引用时码的楼栋，按其自身标注的几何依据分列。轮廓楼可只有门头等局部有影像可核，推估楼也可以采用片区实拍风格。任何一列都不代表尺寸已经实地测量。','',
         '| 区市 | 镇街 | 路源 | 具名道路 | 不同入口 | 无归属建筑的街段 | 建筑轮廓 | 推估楼栋 | 时码已关联 / 入库 | 轮廓楼引用画面 | 推估楼引用画面 | 标为单栋实拍 |',
         '|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|']
    for r in rows+[dict(summ,district='合计',town='28 个镇街')]:
        out.append('| {district} | {town} | {roadIds}/{geoRoadIds} | {roadNames}/{geoRoadNames} | {entryCount} | {noBuildings} | {footprintIds}/{geoFootprints} | {inferred} | {linkedShots}/{shots} | {linkedFootprints} | {linkedEstimates} | {linkedObserved} |'.format(**r))
    out+=['','底图中的道路可能包括高速、匝道、隧道及受限通道。底图清册本身也有遗漏，无法用来计算现实中所有建筑的覆盖率。','',
          '[逐路段](按路段对账.csv) · [逐轮廓](按底图建筑对账.csv) · [按实拍时码](按实拍时码对账.csv) · [复核详情](街段与建筑.json)']
    (qa/'镇街明细.md').write_text('\n'.join(out)+'\n',encoding='utf-8')
print(json.dumps({'summary':summ,'issues':issues},ensure_ascii=False))
if strict and issues:sys.exit(1)

