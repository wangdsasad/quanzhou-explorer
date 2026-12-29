"""Audit missing bank pairs without changing the original 24 m / 6 m surveys.

All distances refer to map geometry, not to measured bank widths or depths.
The supplemental search starts on actual polygon edges, never on a tile cut.
"""
from collections import Counter

import cv2
import numpy as np

from terrain_sheets import bank_pairs
from terrain_water import groups


def _survey(water, indices, step, stitched):
    rings = [r for i in indices for r in water[i]]
    a = np.vstack(rings)
    v = np.vstack([np.roll(r, -1, axis=0) for r in rings]) - a
    length = np.linalg.norm(v, axis=1)
    owner = np.repeat(indices, [sum(map(len, water[i])) for i in indices])
    cut = np.any((v == 0) & (a % 2000 == 0), axis=1)
    polygons = {i: [np.asarray(r, 'f4') for r in water[i]] for i in indices}
    target = indices[0]

    def inside(i, p):
        outer, *holes = polygons[i]
        return (cv2.pointPolygonTest(outer, tuple(p), False) > 0 and
                all(cv2.pointPolygonTest(h, tuple(p), False) < 0 for h in holes))

    def wet(p):
        return any(inside(i, p) for i in indices)

    def starts():
        if not stitched:
            # Reproduce opposing's capped, whole-perimeter stationing exactly.
            ends = np.cumsum(length)
            count = max(2, min(int(320 * 24 / step), int(np.ceil(ends[-1] / step))))
            for s in np.arange(.5, count) * ends[-1] / count:
                k = np.searchsorted(ends, s, side='right')
                yield k, a[k] + v[k] - v[k] * (ends[k] - s) / length[k]
            return
        # A 700 m chord with its centre in this fragment cannot start farther
        # than 350 m outside it. Sample each edge separately so short edges of
        # a clipped island are not skipped by a long outer perimeter.
        lo, hi = np.min(water[target][0], 0) - 350, np.max(water[target][0], 0) + 350
        near = np.all(np.maximum(a, a + v) >= lo, 1) & np.all(np.minimum(a, a + v) <= hi, 1)
        for k in np.flatnonzero(near & ~cut & (length > 0)):
            n = int(np.ceil(length[k] / step))
            for s in range(n):
                yield k, a[k] + v[k] * ((s + .5) / n)

    counts = Counter()
    widths = []
    lines = []
    pairs = []
    seen = set()
    cut_hits = 0
    for k, p in starts():
        if length[k] < .25:
            counts['shortEdge'] += 1
            continue
        t = v[k] / length[k]
        n = t[::-1] * [1, -1]
        if not inside(owner[k], p + n * .15):
            n = -n
        if not inside(owner[k], p + n * .15):
            counts['dryStart'] += 1
            continue
        dv = v[:, 0] * t[0] + v[:, 1] * t[1]
        ratio = ((p[0] - a[:, 0]) * t[0] + (p[1] - a[:, 1]) * t[1]) / np.where(abs(dv) > 1e-9, dv, 1)
        side = (a[:, 0] - p[0] + v[:, 0] * ratio) * n[0] + (a[:, 1] - p[1] + v[:, 1] * ratio) * n[1]
        hits = (abs(dv) > 1e-9) & (ratio >= 0) & (ratio <= 1) & (side > .01)
        # The first natural intersection wins even when it is an island or
        # its angle fails. Never search for a more convenient second bank.
        candidates = np.flatnonzero(hits & ~cut if stitched else hits)
        if not len(candidates):
            counts['noBank'] += 1
            continue
        other = candidates[np.argmin(side[candidates])]
        cut_hits += int(cut[k] or cut[other])
        width = float(side[other])
        widths.append(width)
        if width < 3:
            counts['under3m'] += 1
            continue
        if width > 700:
            counts['over700m'] += 1
            continue
        if abs(dv[other]) < .87 * length[other]:
            counts['notParallel'] += 1
            continue
        mid = p + n * width * .5
        if not inside(target, mid):
            counts['outsideTarget'] += 1
            continue
        # A missing neighbour is not water. Every open interval between cut
        # edges must lie in the union, including the first and last interval.
        # The two windings of a common cut can differ by a few floating-point
        # ulps. Merge duplicate crossings far below the map's 1 mm precision.
        crossings = np.unique(np.round(side[hits & cut & (side < width)], 7)) if stitched else []
        stops = [0, *crossings, width]
        if (any(not wet(p + n * ((x + y) / 2)) for x, y in zip(stops, stops[1:])) or
                not all(wet(mid + n * width * f) for f in (-.43, 0, .43))):
            counts['dryInterval'] += 1
            continue
        end = p + n * width
        key = tuple(sorted((tuple(np.round(p, 7)), tuple(np.round(end, 7)))))
        if stitched and key in seen:
            counts['reverseDuplicate'] += 1
            continue
        seen.add(key)
        half = min(6.3, .32 * width)
        pairs.append((mid - n * half, mid + n * half))
        counts['accepted'] += 1
        if stitched:
            lines.append(dict(index=len(pairs), banks=[int(owner[k]), int(owner[other])],
                              bankXZ=[p.tolist(), end.tolist()], width=width,
                              centerXZ=mid.tolist(), cutXZ=[(p + n * d).tolist() for d in crossings]))
    summary = dict(step=step, rays=sum(counts.values()), counts=dict(counts),
                   hitsWithCutEndpoint=cut_hits,
                   widthRange=[min(widths), max(widths)] if widths else None)
    return np.asarray(pairs, float).reshape(-1, 2, 2).transpose(1, 0, 2), summary, lines


def supplementary(water, i, joined=None, step=.5):
    """Return extra pairs (2, n, 2) and a JSON-ready account of all rejections.

    Pass terrain_water.groups(water) as joined when checking multiple fragments.
    No valid pair yields n=0, never a synthetic height difference of zero.
    """
    if not np.isfinite(step) or step <= 0:
        raise ValueError('Invalid bank spacing')
    if joined is None:
        joined = groups(water)
    body = water[i]
    lo, hi = np.min(body[0], 0), np.max(body[0], 0)
    indices = [i] + [j for j, g in enumerate(joined) if j != i and g == joined[i]
                     and np.all(np.max(water[j][0], 0) >= lo - 350)
                     and np.all(np.min(water[j][0], 0) <= hi + 350)]
    original = {}
    for spacing in (24, 6):
        audit, summary, _ = _survey(water, [i], spacing, False)
        ref = bank_pairs(body, spacing)
        if (ref is None and audit.shape[1]) or (ref is not None and
                (audit.shape != ref.shape or not np.allclose(audit, ref, rtol=0, atol=1e-7))):
            raise ValueError(f'W{i:04d} {spacing}m audit differs from original sampling')
        original[str(spacing)] = summary
    pairs, extra, lines = _survey(water, indices, step, True)
    report = dict(i=int(i), group=int(joined[i]), localFragments=list(map(int, indices)),
                  bounds=[lo.tolist(), hi.tolist()], holes=len(body) - 1,
                  original=original, supplemental=extra, lines=lines)
    return pairs, report
