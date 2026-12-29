"""Recompute the complete phase-seven transects, including previously passing ones."""
import argparse
import base64
import csv
import hashlib
import json
from collections import defaultdict
from pathlib import Path
import zlib

import cv2
import numpy as np

from terrain.common import lonlat, xz
from terrain_banks import evaluate
from terrain_channels import segments, transects
from terrain_sheets import opposing, stations
from terrain_water import layers


ROOT = Path(__file__).resolve().parents[1]
REF = ROOT / '验收/山地地形/七期'


def read(path):
    return json.loads(path.read_text('utf-8-sig'))


def records(name):
    with (REF / (name + '.csv')).open(encoding='utf-8-sig', newline='') as f:
        return list(csv.DictReader(f))


def unpack(data, dtype):
    return np.frombuffer(zlib.decompress(base64.b64decode(data)), dtype)


def details(data):
    blocks = unpack(data['delta'], '<i2').reshape(-1, 26, 26)
    result = {tuple(key): value for key, value in zip(data['origins'], blocks, strict=True)}
    assert len(result) == len(blocks)
    return result


def surface(data):
    x0, z0, x1, z1 = data['bounds']
    cols = (x1-x0)//25+1
    rows = (z1-z0)//25+1
    diff = unpack(data['grid'], 'u1').reshape(2, -1).T.copy().view('<i2').reshape(rows, cols)
    height = diff.cumsum(0, dtype='i4').cumsum(1, dtype='i4')*.1
    x, z, w, h = data['core']
    j, i = (z-z0)//25, (x-x0)//25
    height[j:j+h, i:i+w] = unpack(data['centimetres'], '<i4').reshape(h, w)*.01

    def base(x, z):
        u, v = (x-x0)/25, (z-z0)/25
        i, j = np.floor(u).astype(int), np.floor(v).astype(int)
        a, b = u-i, v-j
        return np.where(a+b <= 1, height[j,i]*(1-a-b)+height[j,i+1]*a+height[j+1,i]*b,
                        height[j+1,i+1]*(a+b-1)+height[j+1,i]*(1-a)+height[j,i+1]*(1-b))

    return base, details(data['patches']), details(data['patches']['sheets'])


def combine(solid, wet):
    return {**solid, **{k: solid.get(k, 0)+v.astype('i4') for k, v in wet.items()}}


def section_heights(base, edits, pairs):
    return evaluate(base, edits, stations(pairs)).reshape(-1, 21)


def write_csv(out, name, rows):
    with (out / (name+'.csv')).open('w', encoding='utf-8-sig', newline='') as f:
        writer = csv.DictWriter(f, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)


def save(out, name, data):
    (out / (name+'.json')).write_text(json.dumps(data, ensure_ascii=False, allow_nan=False,
                                                separators=(',', ':'))+'\n', encoding='utf8')


def edges(blocks):
    empty = np.zeros((26,26), 'i2')
    for (x,z), block in blocks.items():
        assert not x % 25 and not z % 25
        for dx, dz in [(0,25),(0,-25),(25,0),(-25,0)]:
            other = blocks.get((x+dx,z+dz),empty)
            left, right = (block,other) if dz else (block.T,other.T)
            if dx+dz < 0:
                left, right = right, left
            if not np.array_equal(left[-1],right[0]):
                raise ValueError(('Open seam',x,z,dx,dz))
    return len(blocks)*4


def road_index():
    # Narrow the exact point/segment comparison to the local neighbourhood.
    meta = {'base:'+str(r['baseIndex']):r for r in read(ROOT/'expansion/region5/roadMeta.json')}
    tags = read(ROOT/'expansion/region5/base.json')['roads']
    for item, source in zip(meta.values(), tags, strict=True):
        item['explicit'] = bool(item['bridge'] and source[2] and not item['tunnel'])
    roads = read(ROOT/'expansion/world/sceneGeometry.json')['roads']
    boxes = []
    for road in roads:
        p = np.asarray(road['points'])
        boxes.append([*p.min(0), *p.max(0), road['width']*.5])
    boxes = np.array(boxes)
    lo, hi = boxes[:,:2]-boxes[:,4:], boxes[:,2:4]+boxes[:,4:]

    def closest(points):
        best = 20.
        hits = {}
        nearest = None
        for index in np.flatnonzero(((hi >= points.min(0)-best) & (lo <= points.max(0)+best)).all(1)):
            road = roads[index]
            chain = np.array(road['points'])
            v = np.diff(chain,axis=0)
            q = points[:,None,:]-chain[:-1]
            s = np.clip((q*v).sum(2)/np.maximum(1e-10,(v*v).sum(1)),0,1)
            dist = np.linalg.norm(q-v*s[:,:,None], axis=2).min(1)-road['width']*.5
            distance = float(dist.min())
            info = meta.get(road['id'], {})
            kind = ('独立跨层' if road.get('heights') else '明示桥梁' if info.get('explicit') else
                    '隧道' if info.get('tunnel') else '台阶' if info.get('highway')=='steps' else '道路')
            value = dict(id=road['id'], way=info.get('wayId'), kind=kind,
                         gap=round(distance,4), points=int((dist<=0).sum()))
            if distance < best:
                nearest, best = value, distance
            if distance <= 0:
                # The export can split a road into several pieces with the same
                # ID. At a joint a station may be within both half-widths.
                entry, indices = hits.setdefault(road['id'], (value, set()))
                indices.update(np.flatnonzero(dist<=0).tolist())
                entry.update(gap=min(entry['gap'],value['gap']), points=len(indices),
                             stations=sorted(indices))
        if nearest and nearest['id'] in hits:
            nearest = hits[nearest['id']][0]
        return nearest, [item for item,_ in hits.values()]
    return closest


def find_original(group, i, pairs, heights, old):
    # The CSV had no independent line key. Its one-based data-row position
    # and the source fragment's one-based station are both retained.
    found = {}
    for line, row in old[group][i]:
        center = xz(float(row['经度']),float(row['纬度']))
        candidates = np.flatnonzero(np.linalg.norm(pairs.mean(0)-center,axis=1)<.01)
        assert len(candidates)==1, (line,row)
        k = int(candidates[0])
        assert k not in found
        target = float(row['新横差m' if group=='A' else '新两端差m'])
        assert abs(abs(heights[k,0]-heights[k,-1])-target)<.000006, (line,row)
        if group=='A':
            assert abs(float(row['测线全长m'])-np.linalg.norm(pairs[1,k]-pairs[0,k]))<.0001
        found[k] = (line,row)
    return found


def audit(before, after, report, out):
    from terrain_sections import bank_scope, body_hash
    from terrain_opposite import supplementary
    from terrain_water import groups
    assert not out.resolve().is_relative_to(REF.resolve())
    out.mkdir(exist_ok=True, parents=True)
    manifest = read(after.with_name('manifest.json'))
    sha = lambda path: hashlib.sha256(path.read_bytes()).hexdigest()
    assert sha(before)==read(REF/'正式包核对.json')['地形文件']
    assert sha(after)==manifest['sha256'] and len(manifest['files'])==36
    for path, digest in manifest['files'].items():
        assert hashlib.sha256((ROOT.parent/path).read_bytes().replace(b'\r\n', b'\n')).hexdigest()==digest
    original, new = read(before), read(after)
    for key in ('bounds','cells','fingerprint','origin','step','core','campus','path','breaks','branch',
                'benches','gates','covers','walk','groveBounds','treeCount'):
        assert original[key]==new[key], key
    for key in ('grid','centimetres','woods','grove'):
        assert np.array_equal(unpack(original[key],'u1'),unpack(new[key],'u1')), key
    assert original['crest'][:-1]==new['crest'][:-1]
    assert np.array_equal(unpack(original['crest'][-1],'u1'),unpack(new['crest'][-1],'u1'))
    base, solid, wet = surface(new)
    old_solid = details(original['patches'])
    old_wet = details(original['patches']['sheets'])
    low,high = min(int(v.min()) for v in wet.values()),max(int(v.max()) for v in wet.values())
    assert low>=-6800 and high<=0
    summary = dict(before=sha(before), after=sha(after), pairedInputs=len(manifest['files']),
                   cells=new['cells'], solidCells=len(solid), solidEdges=edges(solid),
                   wetCells=len(wet), wetEdges=edges(wet), wetMinMM=low, wetMaxMM=high)
    before_field = combine(old_solid, old_wet)
    after_field = combine(solid, wet)
    water = layers(ROOT)
    joined = groups(water)
    rows = read(report)
    assert [r['group'] for r in rows]==joined
    streams = defaultdict(list)
    for stream in read(ROOT/'expansion/region5/streams.json'):
        streams[stream['wayId']].append(stream)
    A = {int(r['编号'][1:]):r for r in records('全图原断面')}
    C = {int(r['编号'][1:]):r for r in records('95片补查总览')}
    assert len(A)==784 and len(C)==95
    axisless = bank_scope()
    assert {i for i,r in enumerate(rows) if body_hash(water[i]) in axisless}==set(C)
    controls = {('A' if r['组别']=='A' else 'B',int(r['编号'][1:])):r for r in records('39片内插排查')}
    old_banks = {int(r['编号'][1:]):r for r in records('18片水域逐片验收')}
    assert len(controls)==78 and len(old_banks)==18
    retained = {k:dict(fragments=0, lines=0, beforeMax=0., afterMax=0.) for k in 'ABCD'}
    old = {'A':defaultdict(list),'C':defaultdict(list)}
    for group, file in [('A','清单外89条定位'),('C','无轴清单外定位')]:
        for line,row in enumerate(records(file),1):
            old[group][int(row['编号'][1:])].append((line,row))
    closest = road_index()
    probes, supplemental, original_lines, additional, raw = [], [], [], [], []
    unique_lines = set()
    banks = {}
    names = {'A':'常规25m','B':'加密4m','C':'无轴24m','D':'无轴6m','E':'跨片补查'}
    for group in names:
        counts = defaultdict(int)
        peak, previous = 0.,0.
        for i,ref in (A if group in 'AB' else C).items():
            body, row = water[i], rows[i]
            wid = ref['编号']
            widths = None
            if group in 'AB':
                pairs = transects(list(segments(body,row['ways'],streams)),body,25 if group=='A' else 4)
            else:
                assert axisless[body_hash(body)]==wid
                if group=='E':
                    if int(ref['候选数']):
                        continue
                    pairs, info = supplementary(water,i,joined)
                    supplemental.append(info)
                else:
                    entries = list(opposing(body,24 if group=='C' else 6))
                    pairs = None
                    if entries:
                        mid,vec,half,widths = map(np.asarray, zip(*entries))
                        pairs = np.stack([mid-vec*half[:,None],mid+vec*half[:,None]])
            n = 0 if pairs is None else pairs.shape[1]
            if group in 'AC':
                assert n==int(ref['断面数' if group=='A' else '候选数']), (group,i,n)
            if group in 'CDE':
                banks.setdefault(i,dict(编号=wid,模式=ref['模式'],七期判定=ref['结论'],岛洞数=len(body)-1,
                                        同组分片数=joined.count(joined[i]),跨片补查条数=0))
                banks[i][names[group]+'条数']=n
            if not n:
                assert group in 'CDE' and not int(ref['候选数'])
                continue
            y0, y1 = (section_heights(base, field, pairs) for field in (before_field,after_field))
            assert np.isfinite(y0).all() and np.isfinite(y1).all()
            a,b = (np.ptp(y, axis=1) for y in (y0,y1))
            gap0,gap1 = (abs(y[:,0]-y[:,-1]) for y in (y0,y1))
            generated = row['review21'][group]
            assert generated['count']==n and generated['newOver1']==generated['over1']==0
            assert abs(generated['peak']-b.max())<1e-7, (i,group,'wrong water report')
            if group in 'AC':
                assert abs(gap0.max()-float(ref['新最大m']))<.000006,(group,i)
            if (group,i) in controls or group in 'CD' and i in old_banks:
                expected = (controls[group,i]['线数'] if group in 'AB' else
                            old_banks[i]['原线数' if group=='C' else '加密线数'])
                assert n==int(expected) and a.max()<=1 and b.max()<=1
                block = retained[group]
                block['fragments'] += 1
                block['lines'] += n
                block['beforeMax'] = max(block['beforeMax'], float(a.max()))
                block['afterMax'] = max(block['afterMax'], float(b.max()))
            if group in 'CDE':
                banks[i][names[group]+'原线内峰值m']=round(float(a.max()),6)
                banks[i][names[group]+'现线内峰值m']=round(float(b.max()),6)
            peak, previous = max(peak,float(b.max())), max(previous,float(a.max()))
            stats = dict(lines=n, beforeEndpoints=int((gap0>1).sum()), beforeSpread=int((a>1).sum()),
                         afterEndpoints=int((gap1>1).sum()), afterSpread=int((b>1).sum()),
                         newOver1=int(((a<=1)&(b>1)).sum()))
            for k,v in stats.items():
                counts[k]+=v
            counts['fragments']+=1
            raw.append(dict(编号=wid,类别=names[group],条数=n,原端点超线=stats['beforeEndpoints'],
                            原线内超线=stats['beforeSpread'],现端点超线=stats['afterEndpoints'],
                            现线内超线=stats['afterSpread'],新增=stats['newOver1'],
                            原线内峰值m=round(float(a.max()),6),现线内峰值m=round(float(b.max()),6)))
            if b.max()>1:
                raise ValueError((group,i,int(b.argmax())+1,float(b.max())))
            found = find_original(group,i,pairs,y0,old) if group in old else {}
            if group in old:
                assert set(found)==set(np.flatnonzero(gap0>1)), (group,i,found)
            pick = set(np.flatnonzero(a>1))
            if group=='E' or group in 'CD' and 0<int(ref['候选数'])<10:
                pick.update(range(n))
            rings = [np.asarray(r,'f4') for r in body]
            for k in sorted(pick):
                line,source = found.get(k, (None,{}))
                if source and group=='A':
                    way = int(source['OSM流水'])
                    assert way in row['ways']
                    single = transects(list(segments(body,[way],streams)),body,25)
                    assert single is not None and np.any(np.max(np.abs(single-pairs[:,k:k+1]),axis=(0,2))<1e-7)
                if source and group=='C':
                    assert abs(float(source['局部图面宽m'])-widths[k])<=.00501
                p = pairs[:,k]
                key = tuple(sorted(tuple(x) for x in np.round(p,6)))
                first = key not in unique_lines
                unique_lines.add(key)
                mid = p.mean(0)
                lon,lat = lonlat(*mid)
                track = stations(p[:,None,:])
                dist = [min([cv2.pointPolygonTest(rings[0],tuple(t),True)]+
                            [-cv2.pointPolygonTest(h,tuple(t),True) for h in rings[1:]]) for t in track]
                assert min(dist)>0, ('Recheck island or bank',group,i,k+1)
                near, hits = closest(track)
                cut = False
                if widths is not None:
                    ends = mid+np.array([-1,1])[:,None]*vec[k]*widths[k]*.5
                    cut = bool(np.any(np.abs(ends-np.rint(ends/2000)*2000)<1e-6))
                label = ('/'.join(sorted(set(r['kind'] for r in hits)))+'与水面' if hits else
                         '分片切边对岸' if cut else '岸线过渡' if min(dist)<3 else '水面内部')
                code = (('R' if group=='A' else 'N')+f'{line:02d}' if line else f'{group}-{wid}-{k+1:04d}')
                detail = dict(测线=code,原表数据行=line,水域=wid,抽样=names[group],片内原序号=k+1,
                              原经度=source.get('经度',round(lon,7)),原纬度=source.get('纬度',round(lat,7)),
                              水系OSM=source.get('OSM流水',''),起X=p[0,0],起Z=p[0,1],止X=p[1,0],止Z=p[1,1],
                              归类=label,岸界最近m=round(min(dist),4),岸端为裁片边=cut,跨片补查=group=='E',
                              附近道路=near['id'] if near else '',近路OSM=near['way'] if near else '',
                              道路分类=near['kind'] if near else '',路缘最近m=near['gap'] if near else '',
                              路内点数=near['points'] if near else 0,
                              七期端点差m=round(float(gap0[k]),6),七期线内差m=round(float(a[k]),6),
                              现端点差m=round(float(gap1[k]),6),现线内差m=round(float(b[k]),6),
                              采样点数=21,首次几何=first)
                (original_lines if line else additional).append(detail)
                probes.append(dict(id=code,water=wid,group=group,index=int(k)+1,kind=label,
                                   pts=[p[0].tolist(),mid.tolist(),p[1].tolist()],minBank=min(dist),
                                   cut=cut,nearest=near,hits=hits,before=y0[k].tolist(),after=y1[k].tolist()))
        summary[group] = dict(**counts, beforeMax=previous, afterMax=peak)
        print(group,summary[group],flush=True)
    for i, row in banks.items():
        if row['无轴24m条数']==0:
            row['结论']='跨片匹配' if row['跨片补查条数'] else '无合格对岸，见逐射线统计，不计通过'
        else:
            row['结论']='按6米加密补足' if row['无轴24m条数']<10 else '已复测'
    assert [summary[k]['lines'] for k in names]==[42460,239763,8109,32455,14]
    assert len(original_lines)==117 and len({r['测线'] for r in original_lines})==117
    assert len({r['id'] for r in probes})==len(probes)
    assert len([r for r in original_lines if r['水域']=='W0310'])==7
    assert [summary[k]['beforeEndpoints'] for k in 'AC']==[89,28]
    assert [summary[k]['beforeSpread'] for k in 'AC']==[98,30]
    assert len(supplemental)==4 and len(banks)==95
    assert [v['fragments'] for v in retained.values()]==[39,39,18,18]
    assert [v['lines'] for v in retained.values()]==[3959,22285,932,3724]
    assert len(probes)==896
    assert [sum(p['water']==wid and p['group']==k for p in probes)
            for wid in ('W0310','W0882') for k in 'CD']==[7,29,6,28]
    summary.update(retained=retained,probes=len(probes),uniqueProbeLines=len(unique_lines),
                   unresolved=[r['编号'] for r in banks.values() if not any(r[names[k]+'条数'] for k in 'CDE')])
    # Columns may be absent for empty fragments.
    headers = dict.fromkeys(k for row in banks.values() for k in row if k!='结论')
    headers['结论'] = None
    write_csv(out,'95片补查',[{**headers,**row} for row in banks.values()])
    write_csv(out,'全图水面断面',raw)
    for prefix, name in [('R','常规89条'),('N','无轴28条')]:
        write_csv(out, name, sorted((r for r in original_lines if r['测线'].startswith(prefix)),key=lambda r:r['原表数据行']))
    write_csv(out, '加密及线内复核',additional)
    save(out, '补查对岸',supplemental)
    save(out, '水面探针',probes)
    save(out, '水面与拼缝',summary)
    print('Paired terrain, shared edges, original rows and dense surveys OK', summary['unresolved'])


if __name__=='__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--before', type=Path, required=True)
    cli.add_argument('--after', type=Path, default=ROOT/'src/terrain/height.json')
    cli.add_argument('--water-report', type=Path, required=True)
    cli.add_argument('--out', type=Path, required=True)
    options = cli.parse_args()
    audit(options.before, options.after, options.water_report, options.out)

