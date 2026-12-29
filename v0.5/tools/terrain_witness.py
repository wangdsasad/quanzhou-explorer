"""Join browser measurements to the original phase-seven line IDs and the resurvey."""
import argparse
import csv
import json
from pathlib import Path

REF = Path(__file__).resolve().parents[1] / '验收/山地地形/七期'


def read(folder, name):
    return json.loads((folder / (name+'.json')).read_text('utf-8-sig'))


def keyed(rows):
    items = {r['id']:r for r in rows}
    assert len(items)==len(rows)
    return items


def road_comparison(out):
    """Connect the original warnings to the source windows and actual walking surface."""
    assert not out.resolve().is_relative_to(REF.resolve())
    archived = read(REF/'交付','web-survey')['bad']
    roads = read(out,'web-64段纵坡复核')['rows']
    assert len(roads)==64 and roads==read(out,'offline-64段纵坡复核')['rows']
    assert [entry['before'] for entry in roads]==archived
    assert read(out,'web-survey')==read(out,'offline-survey')
    with (out/'64段原位纵坡窗口.csv').open(encoding='utf-8-sig',newline='') as f:
        windows = list(csv.DictReader(f))
    assert len(windows)==256
    items = []
    for i,entry in enumerate(roads,1):
        before, after = entry['before'],entry['after']
        assert i==entry['number'] and not entry['issues']
        parts = [w for w in windows if int(w['七期bad序号'])==i]
        assert [int(w['目标窗长m']) for w in parts]==[20,60,120,240]
        for w in parts:
            assert w['街段编号']==after['id'] and [float(w['原X']),float(w['原Z'])]==before['at']
            assert abs(float(w['原里程m'])-after['original'][0]['station'])<1e-5
            assert abs(float(w['现原位m'])-after['original'][0]['toY'])<.0001
        unique = [w for w in parts if w['窗口序号']==w['同区间首次序号']]
        adequate = [w for w in unique if not w['判读'].startswith('端点直距')]
        same = [w['窗口序号'] for w in adequate if '趋势同向' in w['判读']]
        opposite = [w['窗口序号'] for w in adequate if '方向不一致' in w['判读']]
        short = [w['窗口序号'] for w in unique if w not in adequate]
        assert len(same)+len(opposite)+len(short)==len(unique)
        terrain = '有方向分歧，见分阶段高程与接路记录' if opposite else '可判读区间与原始地表同向'
        if not adequate:
            terrain = '所有区间均短于源网格间距，方向未定'
        if before['pitch']>.35>=after['pitch']:
            terrain = '源地表及邻近网格同为上升，已修正末端反向落差'
        rows = [after[k] for k in ('up','down')]
        assert all(row['ok'] and row['floorPeak']<=.54 for row in rows)
        items.append(dict(原序号=i,街段=after['id'],镇街=before['town'],源路='/'.join(map(str,after['wayIds'])),
            归类=entry['kind'],独立跨层命中点=after['deckSamples'],示意踏面命中点=after['treads'],
            原X=before['at'][0],原Z=before['at'][1],原经度=parts[0]['原经度'],原纬度=parts[0]['原纬度'],
            七期峰值纵坡百分数=100*before['pitch'],本期峰值纵坡百分数=100*after['pitch'],
            本期地形最大相邻差m=after['peak'],双向脚下最大相邻差m=max(r['floorPeak'] for r in rows),
            原位同向窗口='/'.join(same),方向分歧窗口='/'.join(opposite),短窗口='/'.join(short),
            依据=terrain,通行与提示=entry['decision']))
    with (out/'64段复核索引.csv').open('w',encoding='utf-8-sig',newline='') as f:
        writer = csv.DictWriter(f,fieldnames=list(items[0]))
        writer.writeheader()
        writer.writerows(items)
    print('64 road profiles agree in both builds, with source coordinates and elevation windows')


def write_review(shore, out):
    assert not out.resolve().is_relative_to(REF.resolve())
    baseline = read(REF,'实景核验')
    previous = keyed(baseline['measurements'])
    legacy = read(REF,'现场探针')
    probes = read(out,'水面探针')
    actual = read(shore,'实景核验')
    current = keyed(actual['measurements'])
    extra = read(shore,'新测线实景')
    recorded, aliases = keyed(extra['results']), keyed(extra['links'])
    assert len(previous)==len(current)==103 and previous.keys()==current.keys()==keyed(legacy).keys()
    assert len(recorded)==884 and len(aliases)==12 and len(probes)==896
    assert not recorded.keys() & aliases.keys()
    assert recorded.keys() | aliases.keys()==keyed(probes).keys()
    assert not (actual['errors'] or actual['occluded'] or actual['misses'] or extra['failures'])
    assert len(extra['returns'])==5 and all(q['count']==21 and q['maxDelta']<.002 for q in extra['returns'])
    for field in ('geometry','link'):
        assert baseline['campus'][field]==actual['campus'][field]
    with (REF/'85条桥岸逐线验收.csv').open(encoding='utf-8-sig',newline='') as f:
        archive = {r['测线']:r for r in csv.DictReader(f)}
    assert len(archive)==85 and archive.keys()=={i for i in current if not i.startswith('W')}
    seen, rows = {}, []
    for p in legacy+probes:
        line = p['id']
        start, mid, end = p['pts']
        key = tuple(sorted(tuple(round(x,6) for x in a) for a in (start,end)))
        unique = seen.setdefault(key,line)
        alias = aliases.get(line, {})
        assert unique==alias.get('measured',line)
        old = line in previous
        if old:
            points = current[line]['interior']
            before = previous[line]['spread']
            if line in archive:
                assert p['water']==archive[line]['编号']
                assert abs(before-float(archive[line]['实景线内差m']))<.000006
            assert len(previous[line]['interior'])==len(points)
        else:
            points = recorded[unique]['points'][::-1 if alias.get('reverse') else 1]
            before = max(p['before'])-min(p['before'])
        assert len(points)==21
        heights = []
        for j,q in enumerate(points):
            assert not q['above'] and 0<=q['error']<.002
            for k,axis in enumerate(('x','z')):
                target = start[k]+(end[k]-start[k])*j/20
                assert abs(q[axis]-target)<.000002, (line,j,axis)
                if old:
                    assert abs(q[axis]-previous[line]['interior'][j][axis])<.000002
            if not old:
                assert abs(q['expected']-(p['after'][j]-.016))<.002
            else:
                assert abs(q['y']-previous[line]['interior'][j]['y'])<.002, (line,j)
            heights.append(q['y' if old else 'water'])
        spread = max(heights)-min(heights)
        assert spread<=1
        rows.append(dict(线号=line,实测引用=unique,首次几何=unique==line,水域=p['water'],判别=p['kind'],
                         原点X=mid[0],原点Z=mid[1],对照来源='七期射线' if old else '七期水层',
                         对照线内差m=round(before,7),本次实景线内差m=round(spread,7),
                         对照点数=21,网格偏差峰值m=round(max(q['error'] for q in points),8),
                         原探针逐点最大位移m=max(abs(q['y']-p0['y']) for q,p0 in
                                            zip(points,previous[line]['interior'])) if old else '',
                         路面命中点数='' if old else recorded[unique]['underRoad']))
    assert len(rows)==999 and len(seen)==987
    print('Unique rendered lines:',len(seen),'stations:',21*len(seen),'records:',len(rows))
    for prefix in ['A','B','W','R','N']:
        lines = [r for r in rows if r['线号'].startswith(prefix) and '-' not in r['线号']]
        print(prefix,len(lines),max(r['本次实景线内差m'] for r in lines))
    with (out/'实景逐线对照.csv').open('w',encoding='utf-8-sig',newline='') as f:
        writer = csv.DictWriter(f,fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--shore',type=Path,required=True)
    parser.add_argument('--out',type=Path,required=True)
    parser.add_argument('--roads',action='store_true',help='Match web, offline and source road windows')
    args = parser.parse_args()
    write_review(args.shore,args.out)
    if args.roads:
        road_comparison(args.out)
