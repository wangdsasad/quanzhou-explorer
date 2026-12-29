"""Recover two ridge ends where terrain conditioning reversed the broad ascent.

The pinned DSM and its 25 m neighbourhood agree about the sign, not the exact
height of the footpath. Protect neighbouring roads and the original junction.
"""
import cv2
import numpy as np

from terrain.common import check, key, read_json
from terrain.elevation import bilinear
from terrain_banks import add, ease, evaluate, margins
from terrain_water import layers


# Way, highway, digest of the oriented trace. An extension beyond a former
# dead end or a newly split way needs another review, even at the same index.
SPURS = {
    'q5-c-8bff6cf8ce6ae2fd': (1065150635, 'path', 'e285812112641942e32ffd04ad27dfb8a26ba6609d5eed21d08c6e84658dc2ce'),
    'q5-c-a22778b3cb335a1d': (1557723771, 'footway', '1b8ffc91bfedc2d90d8a31689bcf7871bb3ac270892f3ba2ca6d3f0db56f6d58')
}


def matched(corridors, scene):
    targets = [r for r in corridors if r['id'] in SPURS]
    check(len(targets) == len(SPURS) and {r['id'] for r in targets} == SPURS.keys(),
          'Missing or duplicated mountain spur')
    roads = {r['id']: r for r in scene['roads']}
    for r in targets:
        model = roads.get('base:'+str(r['baseIndex']))
        check((r['wayId'], r['highway'], key(r['points'])) == SPURS[r['id']]
              and not r.get('bridge') and not r.get('tunnel') and not int(r.get('layer') or 0)
              and model and model['points'] == r['points'] and model['width'] == r['width'] == 2,
              'Review mountain spur '+r['id'])
    return targets


def protect_coarse(edits, lo, room):
    # Even adding a zero-displacement detail cell switches mesh vertices to
    # Float32. Preserve the coarse triangles under all neighbouring roads.
    free = np.ones(room.shape, 'u1')
    for j in range(0, len(room)-1, 25):
        for i in range(0, room.shape[1]-1, 25):
            if tuple(lo+[i, j]) not in edits and room[j:j+26, i:i+26].min() <= 2:
                free[j:j+26, i:i+26] = 0
    return np.minimum(room, cv2.distanceTransform(free, cv2.DIST_L2, 5))


def restore_one(edits, base, trace, room, raw, wet, x0, z0):
    p = np.asarray(trace, dtype='f8')
    end = p[-1]
    start = p[0]
    axis = end-start
    normal = axis[::-1]*[1, -1]/np.linalg.norm(axis)
    probes = np.stack([start, end])[:, None, :]+np.array([-5, 0, 5])[:, None]*normal
    source = bilinear(raw, (probes[..., 0]-x0)/25, (probes[..., 1]-z0)/25)
    prior = evaluate(base, edits, p[[0, -1]])
    if prior[1] >= prior[0]:
        return 0.
    check(np.all(source[1] > source[0]) and source[1, 1] > prior[1], 'Inconsistent ridge evidence')
    lo = np.floor((p.min(0)-100)/25).astype(int)*25
    hi = np.ceil((p.max(0)+100)/25).astype(int)*25
    X, Z = np.meshgrid(np.arange(lo[0], hi[0]+1), np.arange(lo[1], hi[1]+1))
    distance = protect_coarse(edits, lo, room(lo, hi, None))
    near = np.hypot(X-end[0], Z-end[1])
    fork = np.hypot(X-start[0], Z-start[1])
    # Stay on the spur's side of the cut. Do not lift the opposite hillside
    # or any nearby platform even where its own 25 m residual is large.
    dry = wet[(Z-z0+12)//25, (X-x0+12)//25] == 0
    _, parts = cv2.connectedComponents(((near < 90) & (distance > 3) & dry).astype('u1'))
    selected = parts[tuple(np.rint((end-lo)[::-1]).astype(int))]
    check(selected != 0, 'New obstacle at mountain spur endpoint')
    free = parts == selected
    current = evaluate(base, edits, np.column_stack([X.ravel(), Z.ravel()])).reshape(X.shape)
    target = bilinear(raw, (X-x0)/25, (Z-z0)/25)
    # Retain a fraction of the existing fit instead of snapping to canopy.
    gain = ease((82-near)/60)*ease((fork-10)/35)*ease((distance-3)/17)*free
    delta = cv2.GaussianBlur(np.clip(target-current, 0., 15.)*gain, (0, 0), 3.)
    delta *= .8*ease((distance-3)/6)*ease((90-near)/18)*free
    # Both mapped traces run predominantly north-south. Constrain added
    # rise along that axis more tightly than across the existing cut.
    for _ in range(40):
        limited = np.minimum(cv2.erode(delta, np.ones((3, 1), 'u1'))+.30,
                             cv2.erode(delta, np.ones((1, 3), 'u1'))+.50)
        if np.all(limited >= delta):
            break
        np.minimum(delta, limited, out=delta)
    delta = cv2.GaussianBlur(delta, (7, 7), 1.5)*ease((distance-2)/3)*free
    add(edits, lo, delta)
    after = evaluate(base, edits, p[[0, -1]])
    check(after[0] == prior[0] and prior[0] < after[1] <= source[1, 1],
          'Changed junction or unresolved ridge trend')
    return float(after[1]-prior[1])


def restore_spurs(edits, base, root, scene, raw, wet, x0, z0, lines):
    rows = matched(read_json(root/'expansion/region5/corridors.json'), scene)
    traces = [r['points'] for r in rows]
    neighbours = [r for r in scene['roads'] if r['points'] not in traces]
    protected = [line for line in lines if line[0] not in traces]
    check(len(neighbours)+len(rows) == len(scene['roads']) and len(protected)+len(rows) == len(lines),
          'Review mountain spur overlap')
    room = margins(root, dict(roads=neighbours, buildings=scene['buildings']), protected, layers(root), [])
    for row in rows:
        raised = restore_one(edits, base, row['points'], room, raw, wet, x0, z0)
        print('Ridge recovery:', row['wayId'], round(raised, 3), 'm at the endpoint')
