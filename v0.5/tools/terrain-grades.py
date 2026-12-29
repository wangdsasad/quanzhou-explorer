"""Compare the phase-seven road alerts with the pinned, unconditioned GLO-30 DSM.

Run from v0.5 with --dem DIR --before ORIGINAL_HEIGHT_JSON --out DIR.
The DEM describes terrain and canopy, not surveyed pavement or individual steps.
"""
import argparse
from pathlib import Path

import numpy as np

from terrain.common import EDGE, SCALE, SIZE, STEP, check, digest, file_hash, lonlat, read_json, save_json, table
from terrain.elevation import DEM, PIXELS, bilinear, rc
from terrain_banks import evaluate
from terrain_review import REF, ROOT, details, edges, surface, unpack
from terrain_spurs import SPURS, matched


def trace(road, alert):
    """Locate the original maximum step, preserving point order on switchbacks."""
    p = np.asarray(road['points'], dtype='f8')
    v = np.diff(p, axis=0)
    lengths = np.linalg.norm(v, axis=1)
    s = np.r_[0., np.cumsum(lengths)]
    check(road['highway'] == alert['type'] and abs(s[-1]-alert['dl']) < 1e-6,
          'Street geometry changed: '+road['id'])
    t = np.clip(((alert['at']-p[:-1])*v).sum(axis=1)/np.maximum(lengths**2, 1e-16), 0, 1)
    gaps = np.linalg.norm(p[:-1]+v*t[:, None]-alert['at'], axis=1)
    matches = (s[:-1]+t*lengths)[gaps < 1e-6]
    check(len(matches) > 0 and np.ptp(matches) < 1e-6, 'Ambiguous station: '+road['id'])
    center = float(matches[0])
    # Truncate each side at the end of the actual corridor. Never jump across
    # a corner, pad a short road or label the result as a full baseline.
    for window in (20, 60, 120, 240):
        a, b = max(0., center-window/2), min(float(s[-1]), center+window/2)
        points = np.column_stack([np.interp([a, center, b], s, axis) for axis in p.T])
        check(np.linalg.norm(points[1]-alert['at']) < 1e-6 and b > a, 'Station error')
        points[1] = alert['at']
        yield window, a, center, b, points


def source_grid(dem, points):
    """Rebuild the pre-conditioning GLO-30 grid, retaining the game's diagonal."""
    cells = np.floor(points/SIZE).astype(int)
    heights = np.empty(len(points))
    for cell in np.unique(cells, axis=0):
        k = np.all(cells == cell, axis=1)
        data = dem.tile(*cell, np.zeros((EDGE, EDGE), 'u1'))
        surface25 = data['cm'].astype('f4')*.01
        u, v = ((points[k]-cell*SIZE)/STEP).T
        i, j = np.floor([u, v]).astype(int)
        f, g = u-i, v-j
        heights[k] = np.where(f+g <= 1,
                              surface25[j,i]*(1-f-g)+surface25[j,i+1]*f+surface25[j+1,i]*g,
                              surface25[j+1,i+1]*(f+g-1)+surface25[j+1,i]*(1-f)+surface25[j,i+1]*(1-g))
    return heights.reshape(-1, 3)


def road_samples(path, width):
    """Centre and both outer edges of each segment, including the turns."""
    p = np.asarray(path, dtype='f8')
    v = np.diff(p, axis=0)
    length = np.linalg.norm(v, axis=1)
    count = np.maximum(1, np.ceil(length/.2).astype(int))
    idx = np.repeat(np.arange(len(v)), count)
    t = (np.arange(len(idx))+1-(np.cumsum(count)-count)[idx])/count[idx]
    center = np.vstack([p[0], p[idx]+v[idx]*t[:, None]])
    offset = width*.5*v[:, ::-1]*[1, -1]/np.maximum(length[:, None], 1e-8)
    sides = np.vstack([np.vstack([center[1:]+side*offset[idx], p[:-1]+side*offset]) for side in (-1, 1)])
    return center, sides


def local_changes(base, old, new, wet, corridors, targets, dsm, scene):
    """Compare the entire decoded solid field, not only pre-selected coordinates."""
    check(old.keys() <= new.keys(), 'Lost solid detail')
    changed = {k for k, v in new.items() if k not in old or not np.array_equal(v, old[k])}
    water_overlap = changed & wet
    check(changed and not water_overlap, 'No ridge fit or overlapping wet layer')
    ends = np.asarray([road['points'][-1] for road in targets])
    cells = []
    for cell in sorted(changed):
        delta = new[cell].astype(int)-old.get(cell, 0)
        check(delta.min() >= 0 and 0 < delta.max() <= 12000, 'Unexpected change in '+str(cell))
        z, x = np.nonzero(delta)
        points = np.column_stack([x, z])+cell
        distances = np.linalg.norm(points[:, None, :]-ends, axis=2)
        check(np.all(distances.min(1) < 90), 'Out-of-area change '+str(cell))
        cells.append(dict(origin=list(cell), added=cell not in old, peakMM=int(delta.max()),
                          road=targets[int(distances[0].argmin())]['id']))
    bounds = np.array([np.min(list(changed), axis=0), np.max(list(changed), axis=0)+25])
    models = {'base:'+str(road['baseIndex']):road['id'] for road in targets}
    target_by_id = {road['id']:road for road in targets}
    reviewed, neighbours = [], []
    codes = np.array([x+131072*z for x, z in changed])

    def touched(p):
        x, z = np.floor(p/25).astype(int).T*25
        return np.isin(x+131072*z, codes).any()

    for kind, rows in [('corridor', corridors), ('scene', scene['roads'])]:
        for road in rows:
            path, width, road_id = road['points'], road['width'], road['id']
            if any(all(pt[k] < bounds[0,k]-width for pt in path) or
                   all(pt[k] > bounds[1,k]+width for pt in path) for k in range(2)):
                continue
            axis, sides = road_samples(path, width)
            if not (touched(axis) or touched(sides)):
                continue
            target = models.get(road_id, road_id)
            pts = axis if target in SPURS else np.vstack([axis, sides])
            before, after = (evaluate(base, values, pts) for values in (old, new))
            check(np.isfinite(before).all() and np.isfinite(after).all(), 'Invalid road elevations')
            report = dict(id=road_id, kind=kind, axisSamples=len(axis),
                          peakChange=float(np.max(np.abs(after-before))))
            if target not in SPURS:
                contact = set(map(tuple, np.floor(pts/25).astype(int)*25)) & changed
                check(report['peakChange'] == 0 and contact <= old.keys(), 'Adjacent road changed: '+road_id)
                neighbours.append(dict(**report, edgeSamples=len(sides), cells=len(contact)))
                continue
            rise0, rise1 = float(before[-1]-before[0]), float(after[-1]-after[0])
            check(rise0 < 0 < rise1 and after[0] == before[0], 'Wrong trend or junction at '+road_id)
            check(np.abs(np.diff(after)).max() <= .54, 'Vertical step at '+road_id)
            match = target_by_id[target]
            check(path == match['points'], 'Scene geometry changed: '+road_id)
            evidence = dsm[target]
            check(min(evidence['rawRise'], *evidence['source25Rise']) > 0, 'DSM trend no longer agrees')
            reviewed.append(dict(**report, streetId=target, wayId=match['wayId'], beforeRise=rise0,
                                 afterRise=rise1, start=float(before[0]), endBefore=float(before[-1]),
                                 endAfter=float(after[-1]), **evidence))
    check({r['id'] for r in reviewed} == set(models) | set(SPURS), 'Incomplete spur coverage')
    return dict(changedCells=len(changed), addedCells=len(new)-len(old), changedBounds=bounds.tolist(),
                changedWaterOverlap=len(water_overlap), solidEdges=edges(new), cellDetails=cells,
                corridors=len(corridors), sceneRoads=len(scene['roads']), reviewed=reviewed, neighbours=neighbours,
                note='同一山径的街段和场景道路按 streetId 对照。变化范围取格边，限区检查逐个核对毫米偏移节点。'
                     '净升按包内基础网格和局部修正计算。邻路含全轴和两侧边，间距不超过 20 厘米。'
                     'rawRise 为原始 DSM 起终差，source25Rise 为 25 米适配格网在左右 5 米及轴线上内插的起终差。')


def compare(dem_dir, before, after, out):
    check(not out.resolve().is_relative_to(REF.resolve()), 'Keep phase seven immutable')
    old_sha = file_hash(before)
    check(old_sha == read_json(REF/'正式包核对.json')['地形文件'], 'Wrong phase-seven height file')
    manifest = read_json(after.with_name('manifest.json'))
    new_sha = file_hash(after)
    check(new_sha == manifest['sha256'], 'Unpaired new terrain')
    alerts = read_json(REF/'交付/web-survey.json')['bad']
    ids = {row['id'] for row in alerts}
    check(len(ids) == len(alerts) == 64, 'Unexpected phase-seven review list')
    roads, corridors = {}, []
    for path, sha in manifest['files'].items():
        if not path.endswith('/corridors.json'):
            continue
        file = ROOT.parent/path
        check(digest(file.read_bytes().replace(b'\r\n', b'\n')) == sha, 'Source changed: '+path)
        for road in read_json(file):
            corridors.append({k:road[k] for k in ('id', 'points', 'width')})
            if road['id'] in ids:
                check(road['id'] not in roads, 'Duplicate road '+road['id'])
                roads[road['id']] = road
    check(set(roads) == ids, 'Missing source roads')
    links = {tuple(p): [] for road in roads.values() for p in road['points']}
    for road in corridors:
        for p in road['points']:
            if tuple(p) in links:
                links[tuple(p)].append(road['id'])
    scene_file = 'v0.5/expansion/world/sceneGeometry.json'
    scene_path = ROOT.parent/scene_file
    check(digest(scene_path.read_bytes().replace(b'\r\n', b'\n')) == manifest['files'][scene_file],
          'Scene is not paired with terrain')
    scene = read_json(scene_path)
    targets = matched(roads.values(), scene)
    items = [(i, row, *window) for i, row in enumerate(alerts, 1)
             for window in trace(roads[row['id']], row)]
    points = np.vstack([item[-1] for item in items])
    previous, current = read_json(before), read_json(after)
    bounds = previous['bounds']
    check(current['bounds'] == bounds and previous['step'] == current['step'] == 25
          and previous['core'] == current['core'], 'Terrain extent changed')
    for field in ('grid', 'centimetres'):
        check(np.array_equal(unpack(previous[field], 'u1'), unpack(current[field], 'u1')), 'Coarse field changed')
    # All four source hashes are pinned, including the eastern coastal tiles
    # that contain none of the 64 alerts.
    dem = DEM(dem_dir, bounds, False)
    check(dem.hashes == read_json(ROOT/'tools/terrain-controls.json')['dem'], 'DEM source changed')
    hashes = dem.hashes
    r, c = rc(*points.T)
    raw = bilinear(dem.raw, c-dem.col0, r-dem.row0).reshape(-1, 3)
    grid = source_grid(dem, points)
    dsm = {}
    for road in targets:
        a, b = np.asarray(road['points'])[[0, -1]]
        normal = (b-a)[::-1]*[1, -1]/np.linalg.norm(b-a)
        probes = np.array([a, b])[:, None, :]+np.array([-5, 0, 5])[:, None]*normal
        r, c = rc(*probes[:, 1].T)
        end_values = bilinear(dem.raw, c-dem.col0, r-dem.row0)
        # Sample source nodes once, then apply the same bilinear interpolation
        # as the recovery pass (the game itself uses two triangles per cell).
        nodes = np.floor(probes/25)*25
        u, v = ((probes-nodes)/25).transpose(2, 0, 1)
        y00, y10, y01, y11 = [source_grid(dem, (nodes+offset).reshape(-1, 2))
                              for offset in ([0, 0], [25, 0], [0, 25], [25, 25])]
        y = (y00*(1-u)+y10*u)*(1-v)+(y01*(1-u)+y11*u)*v
        dsm[road['id']] = dict(rawRise=float(end_values[1]-end_values[0]), source25Rise=(y[1]-y[0]).tolist())
    del dem
    base, old_edits, old_water = surface(previous)
    new_edits = details(current['patches'])
    wet = old_water.keys() | details(current['patches']['sheets']).keys()
    local = local_changes(base, old_edits, new_edits, wet, corridors, targets, dsm, scene)
    coarse = base(*points.T).reshape(-1, 3)
    old, new = (evaluate(base, edits, points).reshape(-1, 3) for edits in (old_edits, new_edits))
    rows, unique, opposed = [], {}, set()
    evidence = []
    for k, (i, alert, window, a, center, b, pts) in enumerate(items):
        road = roads[alert['id']]
        way_ids = [road['wayId']] if road.get('wayId') else road['sourceWayIds']
        direction = []
        columns = []
        for samples in (raw[k], old[k], new[k]):
            check(np.isfinite(samples).all(), 'Non-finite road height')
            grade = 100*(samples[2]-samples[0])/(b-a)
            direction.append(np.sign(grade))
            columns.extend([*samples, grade])
        chord = float(np.linalg.norm(pts[0]-pts[2]))
        if chord < SCALE[1]/PIXELS:
            note = '端点直距短于一角秒南北间距，不能据此判定道路实坡'
        elif direction[0] == 0 or direction[-1] == 0:
            note = '至少一组端点等高，方向未定'
        elif direction[0] == direction[-1]:
            note = '地表与场景趋势同向，未核实路面纵坡'
        else:
            note = '地表与场景方向不一致，路面纵坡待核'
            opposed.add(alert['id'])
        # Different requested windows can have the same endpoints on short
        # roads. Keep all requests and count each physical interval just once.
        key = (alert['id'], a, b)
        number = unique.setdefault(key, (len(rows)+1, note))[0]
        if (number == len(rows)+1 and chord >= SCALE[1]/PIXELS and direction[0]*direction[1] < 0):
            # Report the intermediate heights instead of inferring from a
            # nearby fork that the fork must have caused a changed sign.
            path = np.asarray(road['points'])
            stations = np.r_[0., np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]
            joints = [dict(s=float(s), point=p.tolist(), peer=peer) for s, p in zip(stations, path)
                      for peer in links[tuple(p)] if peer != alert['id'] and a <= s <= b]
            series = dict(dsm=raw[k], source25=grid[k], fitted25=coarse[k], before=old[k], after=new[k])
            evidence.append(dict(number=number, road=i, id=alert['id'], start=a, end=b, joints=joints,
                                 heights={key: y.tolist() for key, y in series.items()},
                                 gradePercent={key: float(100*(y[-1]-y[0])/(b-a)) for key, y in series.items()}))
        rows.append([i, alert['id'], alert['town'], alert['type'], '/'.join(map(str, way_ids)),
                     *alert['at'], *lonlat(*alert['at']), center, window, a, b, b-a,
                     *pts[0], *pts[2], *columns, chord, len(rows)+1, number, note])
    check(len(rows) == 256, 'Missing road windows')
    out.mkdir(parents=True, exist_ok=True)
    save_json(out/'山径局部复核.json', dict(before=old_sha, after=new_sha, **local))
    table(out/'64段原位纵坡窗口.csv',
          '七期bad序号|街段编号|镇街|highway|OSM源路|原X|原Z|原经度|原纬度|原里程m|目标窗长m|起里程m|止里程m|实长m|'
          '起X|起Z|止X|止Z|GLO30起点m|GLO30原位m|GLO30终点m|GLO30均坡%|七期起点m|七期原位m|七期终点m|七期均坡%|'
          '现起点m|现原位m|现终点m|现均坡%|端点直距m|窗口序号|同区间首次序号|判读', rows)
    summary = dict(roads=len(ids), windows=len(rows), before=old_sha, after=new_sha, dem=hashes,
                   maxTerrainChange=float(np.max(np.abs(old-new))),
                   method='原最大相邻差终点为中心。沿原点序截取，超出街段时按实际长度计。'
                          'GLO-30 为原始地表格点双线性插值，场景值按地形网格内插。'
                          '正号表示顺道路点序上坡。窗口只比较趋势，不能替代 20 厘米间距的逐点验收。',
                   uniqueWindows=len(unique), opposedRoads=sorted(opposed),
                   stages='七期反向区间保留起点、原位、终点三高。dsm 是原始格点内插，source25 是适配后、'
                          '拟合前的 25 米三角网，fitted25 是七期拟合后的粗网格。before 和 after 含米级修正。'
                          'joints 仅列窗内共用原始顶点，不能单凭邻接推断高差原因。',
                   originalDisagreements=evidence,
                   uniqueCounts={note: sum(r[1] == note for r in unique.values())
                                 for note in sorted({r[-1] for r in rows})})
    save_json(out/'纵坡窗口依据.json', summary)
    print('GLO-30:', len(ids), 'roads,', len(rows), 'windows, largest terrain change',
          summary['maxTerrainChange'], 'm')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dem', type=Path, required=True)
    parser.add_argument('--before', type=Path, required=True)
    parser.add_argument('--after', type=Path, default=ROOT/'src/terrain/height.json')
    parser.add_argument('--out', type=Path, required=True)
    args = parser.parse_args()
    compare(args.dem, args.before, args.after, args.out)
