"""Constrain road grades on the shared mesh, leaving steps and paths free."""
import json
import cv2
import numpy as np


def split_segments(edges):
    """Return one sample inside every grid triangle traversed by each edge."""
    start, change = edges[:, :2], edges[:, 2:4]-edges[:, :2]
    ids = np.arange(len(edges))
    parts = [ids, ids+1.]
    # Both halves of each cell use the diagonal x + z = integer.
    for a, d in ((start[:, 0], change[:, 0]), (start[:, 1], change[:, 1]),
                 (start.sum(1), change.sum(1))):
        low, high = np.minimum(a, a+d), np.maximum(a, a+d)
        first = np.floor(low)+1
        count = np.maximum(0, np.ceil(high)-first).astype(np.int64)
        i = np.repeat(ids, count)
        k = np.arange(len(i))-(np.cumsum(count)-count)[i]
        parts.append(i+(first[i]+k-a[i])/d[i])
    bounds = np.unique(np.concatenate(parts))
    mid = (bounds[1:]+bounds[:-1])*.5
    i = mid.astype(np.int64)
    return start[i]+change[i]*(mid-i)[:, None], change[i], edges[i, 4]


def fit_roads(land, x0, z0, fixed, inputs):
    # These are scene targets, not surveyed grades or access restrictions.
    grades = dict(primary=.13, secondary=.14, tertiary=.17, residential=.22,
                  unclassified=.23, living_street=.23, service=.24, track=.26,
                  # Allow real walking gradients, suppress isolated DEM spikes.
                  footway=.405, path=.44, steps=.53)
    segments = []
    for path in inputs:
        for road in json.loads(path.read_text(encoding='utf-8-sig')):
            grade = grades.get((road.get('highway') or '').removesuffix('_link'))
            if road.get('wayId') in (519038381,519038383,1065150667,519038922):
                grade = .23 if road['wayId']==519038922 else .28
            if road.get('wayId') in (519038387,519038371):
                grade = .475
            if not grade or road.get('bridge') or road.get('tunnel'):
                continue
            line = road['points']
            segments.extend((a,b,c,d,grade) for (a,b),(c,d) in zip(line,line[1:])
                            if abs(c-a)+abs(d-b) > .001)
    if not segments:
        return
    edges = np.asarray(segments)
    edges[:,:4] = (edges[:,:4]-[x0,z0,x0,z0])/25
    pos, direction, limit = split_segments(edges)
    m,n = land.shape
    x,z = np.floor(pos).astype(np.int64).T
    if np.any((x<0)|(x>=n-1)|(z<0)|(z>=m-1)):
        raise ValueError('Road outside terrain')
    opposite = pos.sum(1)-x-z > 1
    tri = (z*n+x)[:,None]+np.where(opposite[:,None],[n+1,n,1],[0,1,n])
    dx,dz = (direction / np.linalg.norm(direction,axis=1)[:,None]).T
    w = np.stack((-dx-dz,dx,dz),axis=1)
    base = land.ravel()
    initial = np.abs((w*base[tri]).sum(1))/25
    active = np.zeros(base.size, np.uint8)
    active[tri[initial>limit]] = 1
    # Include adjoining road faces. Optimise junctions as a single surface.
    for _ in range(2):
        keep = active[tri].any(1)
        active[tri[keep]] = 1
    if not keep.any():
        return
    tri, w, limit = tri[keep], w[keep], limit[keep]*25
    nodes, local = np.unique(tri.ravel(), return_inverse=True)
    local = local.reshape(tri.shape)
    start = base[nodes].astype(np.float64)
    # Simultaneous projection of excess rise along the actual travel vector.
    # Input geometry and the separate level assignments stay unchanged.
    delta = np.zeros(base.size)
    def adjacent(ids):
        z,x = np.divmod(ids,n)
        return np.stack((ids-(x>0),ids+(x<n-1),ids-n*(z>0),ids+n*(z<m-1)),axis=1)
    neighbours = adjacent(nodes)
    free = ~fixed.ravel()[nodes]
    denom = np.maximum(1,np.bincount(local.ravel(), (w*w).ravel()))
    offset = np.zeros(len(nodes))
    # Distribute longitudinal corrections across the shoulder when a
    # transverse cut would make an adjacent face too steep.
    rim = cv2.dilate(active.reshape(m,n),np.ones((9,9),np.uint8))
    outer = np.flatnonzero(rim.ravel() & ~fixed.ravel() & (active==0))
    ring = adjacent(outer)
    for iteration in range(155):
        rise = (w*(start+offset)[local]).sum(1)
        excess = rise-np.clip(rise,-limit,limit)
        adjust = np.bincount(local.ravel(),(w*excess[:,None]).ravel())/denom
        # Regularise the correction, retaining the original broad mountain.
        shoulder = delta[neighbours].mean(1)
        jumps = (base[neighbours]+delta[neighbours])-(start+offset)[:,None]
        wall = (jumps-np.clip(jumps,-17.5,17.5)).sum(1)
        offset = np.clip(offset*.978+shoulder*.021-adjust*.41+wall*.075,
                         -np.minimum(15.,start),15.)*free
        delta[nodes] = offset
        if iteration%2==0:
            margin = delta[ring]
            other = base[ring]+margin-base[outer,None]
            low, high = other.max(1)-17.5, other.min(1)+17.5
            delta[outer] = np.maximum(-base[outer],(delta[outer]+np.clip(margin.mean(1)*.82,low,high))*.5)
    base += delta
    # Limit isolated spikes symmetrically. Preserve both sides of a cut.
    cross = cv2.getStructuringElement(cv2.MORPH_CROSS,(3,3))
    for _ in range(2):
        lo = cv2.dilate(land,cross)-19
        hi = cv2.erode(land,cross)+19
        land[:] += .5*(np.maximum(0,lo-land)+np.minimum(0,hi-land))*(~fixed)
    print('Road fit:',len(nodes),'nodes, largest adjustment',round(float(abs(offset).max()),2),'m')
