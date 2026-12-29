"""Check individual wet transects after the broad channel and lake passes."""
from collections import defaultdict
from pathlib import Path
import hashlib
import json

import numpy as np

from terrain_banks import evaluate
from terrain_channels import segments, transects
from terrain_opposite import supplementary
from terrain_sheets import bank_pairs, lower, stations


def bank_scope():
    # Export positions are unstable. Match the full dated polygon and its
    # island rings. An edited polygon requires a new review, even at the same W.
    scope = json.loads(Path(__file__).with_name('terrain-bank-scope.json').read_text('utf8'))
    return {v:k for k,v in scope.items()}


def body_hash(body):
    return hashlib.sha256(json.dumps(body, separators=(',', ':')).encode()).hexdigest()


def sections(water, rows, by_way):
    scope = bank_scope()
    joined = [row['group'] for row in rows]
    for body, row in zip(water, rows, strict=True):
        i = row['i']
        if row['ways'] and row['span'] <= 3600:
            edges = list(segments(body, row['ways'], by_way))
            pairs = transects(edges, body, 25)
            if pairs is not None:
                yield i, 'A', pairs
                dense = transects(edges, body, 4)
                if dense is not None:
                    yield i, 'B', dense
        anchor = scope.get(body_hash(body))
        if not anchor:
            continue
        row['bankReview'] = anchor
        regular, dense = (bank_pairs(body, step) for step in (24, 6))
        if regular is not None:
            yield i, 'C', regular
        if dense is not None:
            yield i, 'D', dense
        if regular is None and dense is None:
            cross, record = supplementary(water, i, joined)
            row['opposingReview'] = record
            if cross.shape[1]:
                yield i, 'E', cross


def correct(water, rows, by_way, base, solid, sheets, bridges, checks=None):
    if checks is None:
        checks = {(i, label): pairs for i, label, pairs in sections(water, rows, by_way)}
    # Group by fragment, keeping both original and denser stationing. No
    # precision reduction, moving the cross-section or choosing a lower P95.
    grouped = defaultdict(list)
    for (i, _), pairs in checks.items():
        grouped[i].append(pairs)
    joined = defaultdict(list)
    for row in rows:
        joined[row['group']].append(row['i'])
    combined = {**solid, **{k: solid.get(k, 0)+v.astype('i4') for k,v in sheets.items()}}
    jobs = 0
    original = {}
    for i, batches in grouped.items():
        body = water[i]
        pairs = np.concatenate(batches, axis=1)
        values = evaluate(base, combined, stations(pairs)).reshape(-1, 21)
        original[i] = np.ptp(values, axis=1)
        # Keep a small reserve for mm quantisation and ray tests. The
        # acceptance bound remains one metre, including the two endpoints.
        bad = original[i] > .975
        if not bad.any():
            continue
        jobs += 1
        centers = pairs.mean(0)
        buckets = np.floor(centers/100).astype(int)
        for cell in np.unique(buckets[bad], axis=0):
            mask = (np.abs(centers - (cell+.5)*100) < 75).all(1)
            local = pairs[:,mask]
            lo, hi = local.min((0,1))-50, local.max((0,1))+50
            peers = [water[j] for j in joined[rows[i]['group']] if j != i
                     and np.all(np.min(water[j][0],0) <= hi)
                     and np.all(np.max(water[j][0],0) >= lo)]
            # A bridge clearance can extend past the last fitting station.
            # Include every line in the actual raster in the 21-point pass.
            start = (np.floor(local.min((0,1))/25)-1)*25
            end = (np.ceil(local.max((0,1))/25)+1)*25
            apron = ((pairs >= start+1) & (pairs < end-1)).all((0,2)) & ~mask
            changes, ids = lower(body, local, base, solid, bridges, peers, pairs[:,apron])
            prior = rows[i].get('clearanceWays', [])
            rows[i]['clearanceWays'] = sorted(set(prior).union(ids))
            for key, delta in changes.items():
                sheets[key] = np.minimum(sheets[key], delta) if key in sheets else delta
    # Check again after min-merging neighbouring proposals. The held-out
    # apron and cut edges can belong to a different fitting window or reach.
    combined.update({k: solid.get(k, 0)+v.astype('i4') for k,v in sheets.items()})
    offsets = defaultdict(int)
    failures = []
    for (i, label), pairs in checks.items():
        after = evaluate(base, combined, stations(pairs)).reshape(-1, 21)
        spread = np.ptp(after, axis=1)
        before = original[i][offsets[i]:offsets[i]+len(spread)]
        offsets[i] += len(spread)
        rows[i].setdefault('review21', {})[label] = dict(
            count=len(spread), previousPeak=float(before.max()), peak=float(spread.max()),
            previousOver1=int((before > 1).sum()), over1=int((spread > 1).sum()),
            newOver1=int(((spread > 1) & (before <= 1)).sum()))
        if not np.isfinite(after).all() or spread.max() > 1:
            failures.append((i, label, int(spread.argmax())+1, float(spread.max())))
    if failures:
        raise ValueError(('Review water sections after merging', failures))
    print('Individual section adjustments:', jobs, 'bodies,', len(sheets), 'wet cells')

