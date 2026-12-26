"""独立检查已交付的地理与资料文件。仅在本目录写入验收报告。"""
from collections import Counter
import json
from pathlib import Path
from math import cos, sin
from shapely import STRtree
from shapely.geometry import Point, Polygon, LineString
from shapely.ops import unary_union

folder = Path(__file__).resolve().parent
root = folder.parent


def read(path):
    return json.loads((root / path).read_text(encoding='utf-8-sig'))


data = read('expansion/geo/base.json')
previous = read('public/region.json')
assert data['origin'] == previous['origin'] == [118.5865803, 24.9153194]
area = {b['name']: unary_union([Polygon(r).buffer(0) for r in b['rings']])
        for b in data['boundaries'] if b.get('group') in ['fz', 'lc', 'jn', 'js']}
water = [Polygon(shape[0], shape[1:]) for shape in previous['water'] + data['water']]
wet = STRtree(water)
roads = [LineString(r[3]) for r in data['roads'] + previous['roads']]
rd = STRtree(roads)
places = sum([read('expansion/'+group+'/places.json') for group in ('fz', 'lc', 'jn', 'js')], [])
media = read('expansion/media/index.json')['items']
broadcast = read('expansion/broadcast/index.json')
indexed = [s for item in media for s in item.get('sources', [])] + broadcast
samples = [s for s in indexed if s.get('kind') in {'frame', 'preview'} and s.get('time')]
legacy_evidence = read('expansion/lc/legacy-sources.json')
def timekey(src):
    seconds = 0
    for part in src['time'].split(':'):
        seconds = 60*seconds + float(part)
    return (src['url'], round(seconds*1000))

catalog = {timekey(s) for s in samples}
def linked(item):
    return {timekey(s) for s in item['sources'] if s.get('time') and s['kind'] in {'frame','preview'}}

new_links = set().union(*(linked(p) for p in places))
old_links = set().union(*(linked(e) for e in legacy_evidence))
unmatched = (new_links | old_links) - catalog
districts = read('expansion/geo/coverage.json')['coverageByTown']
towns_with_spot, town_rows, water_exceptions, outside, info = set(), [], [], [], []
timecoded_places, counts = [], Counter()
for p in places:
    x, z = (p['lon']-118.5865803)*101020, (24.9153194-p['lat'])*110770
    pos = Point(x, z)
    u, v = p['door']
    a = p['yaw']
    door = Point(x+u*cos(a)+v*sin(a), z-u*sin(a)+v*cos(a))
    actual = [n for n, poly in area.items() if poly.covers(pos)]
    if p['town'] in actual:
        towns_with_spot.add(p['town'])
    else:
        outside.append(p['id'])
    in_water = bool(len(wet.query(door, predicate='within')))
    if in_water:
        water_exceptions.append(p['id'])
    kinds = Counter(s['kind'] for s in p['sources'])
    counts.update(kinds)
    times = [s['time'] for s in p['sources'] if s['kind'] in {'frame','preview'} and s.get('time')]
    if times:
        timecoded_places.append(p['id'])
    info.append(dict(id=p['id'], name=p['name'], town=p['town'], inside=actual,
                     doorOnWater=in_water, nearestMappedRoadMeters=round(roads[rd.nearest(pos)].distance(pos), 1),
                     sourceKinds=kinds, linkedTimecodes=times))
foot = folder/'离线实测.json'
play = json.loads(foot.read_text(encoding='utf-8')) if foot.exists() else {}
passing = {p['id'] for p in play.get('locations', []) if not p['notes']}
if not play.get('passed'):
    passing.clear()
lines = ['# 三地镇街验收明细', '',
         '界内地点按模型中心和镇街边界相交核实。表中只列归属相符的新增模型，另外两处单列在表后。路长和建筑数取自[地理底图统计](../expansion/geo/coverage.json)，水面数指与辖区相交的水面要素。数字为零表示图层缺少记录。', '',
         '时码只计已挂到该地点来源栏、能在[跨平台登记](../expansion/media/index.json)或[本地节目登记](../expansion/broadcast/index.json)中匹配的画面。旧城西街的画面单列。每个地点仍需补齐周边街段和多角度立面。落地数取自[离线实测](离线实测.json)，包含直接步行和从航拍落地两种入口。', '',
         '| 行政区 | 镇街 | 已绘路长 km | 新增建筑轮廓 | 水面 | 界内地点 | 落地通过 | 已挂时码 | 影像缺口 |',
         '| --- | --- | ---: | ---: | ---: | --- | ---: | ---: | --- |']
for d in districts:
    name = d['town']
    poly = area[name]
    local = [p for p in places if p['town']==name and p['id'] not in outside]
    valid = sum(p['id'] in passing for p in local)
    nwater = len(wet.query(poly,predicate='intersects'))
    count = len(set().union(*(linked(p) for p in local)) & catalog)
    photos = sum(s['kind']=='photo' for p in local for s in p['sources'])
    missing = '补机位和相邻街段' if count else ('有照片，待补时码' if photos else '待补现场时码')
    town_rows.append(dict(district=d['district'], town=name, hasMappedRoad=bool(len(rd.query(poly, predicate='intersects'))),
                          hasLocatedModel=name in towns_with_spot, modelIds=[p['id'] for p in local],
                          waterFeatures=nwater, timedLinks=count, landingPasses=valid))
    fields = [d['district'],name,d['mergedMappedRoadLengthKm'],d['newOsmBuildingFootprints'],nwater,
              '、'.join(p['name'] for p in local),f'{valid}/{len(local)}',count,missing]
    lines.append('| ' + ' | '.join(str(k) for k in fields) + ' |')
lines.extend(['', '## 单列地点和旧城影像', ''])
for p in places:
    if p['id'] in outside:
        lines.append(f"- {p['name']}。登记为{p['town']}，{'已通过落地' if p['id'] in passing else '待核落地'}，不计入镇街覆盖。")
for e in legacy_evidence:
    lines.append(f"- {e['name']}。已关联 {len(linked(e) & catalog)} 个时码。")
lines.extend(['', '路长是底图统计，跨界道路可能涉及多个镇街。建筑数仅含本轮 OSM 轮廓，原有建筑和程序补景均未计入。', ''])
(folder/'镇街明细.md').write_text('\n'.join(lines), encoding='utf-8')
observations = ['# 场景画面核对表', '',
                '这里按地点列出直接挂在地图来源栏的时码。链接指向原节目页，需自行拖到所列时间。画面为局部观察，预览图和正片快照均不表示已看完整部节目。部分来源在后续核查时无法重新生成快照。', '']
for p in [*places, *legacy_evidence]:
    refs = [s for s in p['sources'] if s.get('time') and s['kind'] in {'frame','preview'}]
    if not refs:
        continue
    observations.extend(['## '+p['name'], ''])
    views = []
    for tag in ['航拍','步行']:
        path = folder/'实机'/(p.get('id','')+'-'+tag+'.jpg')
        if path.is_file():
            views.append(f'[{tag}实测](实机/{path.name})')
    if views:
        observations.extend([' · '.join(views), ''])
    for s in refs:
        record=next((t for t in samples if timekey(t)==timekey(s)),{})
        label='预览' if s['kind']=='preview' else '快照'
        status='，复取受限' if '未公开' in record.get('recheckStatus','') else ''
        observations.extend([f"- **{s['time']}**　[{s['title']}]({s['url']})（{label}{status}）", f"  {s['note']}",''])
(folder/'画面与场景.md').write_text('\n'.join(observations), encoding='utf-8')
summary = dict(places=len(places), towns=len(area), townsWithLocatedModel=len(towns_with_spot),
               townsWithRoad=sum(t['hasMappedRoad'] for t in town_rows), extraRoadParts=len(data['roads']),
               extraRoadKm=round(sum(r.length for r in roads[:len(data['roads'])])/1000, 2),
               extraBuildingBoxes=len(data['lots']), extraParks=len(data['parks']),
               waterBodies=len(water), invalidWaters=sum(not w.is_valid for w in water),
               waterDoorsToReview=water_exceptions, outsideDeclaredUnitToReview=outside,
               timecodedSources=len(catalog), timecodedNewLinks=len(new_links & catalog),
               timecodedOldLinks=len(old_links & catalog), unmatchedLinks=sorted(unmatched),
               townsWithTimecodedLinks=sum(t['timedLinks']>0 for t in town_rows),
               timecodedPrograms=len({s['url'] for s in samples}), placeSourceKinds=counts,
               placesWithTimecodedLinks=timecoded_places)
report = dict(summary=summary, townChecks=town_rows, placeChecks=info)
(folder/'空间与素材.json').write_text(json.dumps(report, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
print(json.dumps(summary, ensure_ascii=False))
assert summary['townsWithLocatedModel'] == summary['townsWithRoad'] == len(area) == 36
assert not summary['invalidWaters']
assert not set(water_exceptions) - {'js-anhai-anping-bridge'}, '复核落点与水面'
assert len(places) == len({p['id'] for p in places})
assert not unmatched, '时码与来源登记不符'
