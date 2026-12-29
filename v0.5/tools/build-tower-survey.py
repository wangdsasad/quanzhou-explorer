"""Build the small render-only lot index from the project's local OSM exports.

Run with Python 3 and Shapely 2. This never rewrites gameplay, routing or GIS inputs.
"""
import json
import math
import re
import xml.etree.ElementTree as ET
from collections import Counter
from pathlib import Path

from shapely import affinity
from shapely.geometry import Polygon, box
from shapely.ops import polylabel

root = Path(__file__).resolve().parents[1]
load = lambda name: json.loads((root / name).read_text(encoding='utf-8'))
region = load('public/region.json')['lots']
base = load('expansion/geo/base.json')['lots']
mapped = load('expansion/geo/footprints.json')
attrs = {f['buildingId']: f for f in load('expansion/geo/footprint_attributes.json')}
parcels = load('expansion/region5/parcels.json')
records, synthetic, uses = [], [], {}
counts = Counter()


def legacy_osm():
    # Same projection, node rounding and minimum rectangle as tools/region.py.
    src = root.parent / 'v0.2/data/source'
    docs = [ET.parse(src / (name + '.osm')).getroot()
            for name in ('quanzhou-old-town', 'qingyuan', 'fengze', 'luoyang')]
    nodes = {n.get('id'): (round((float(n.get('lon')) - 118.5865803)*101020, 2),
                           round((24.9153194 - float(n.get('lat')))*110770, 2))
             for doc in docs for n in doc.findall('node')}
    ways = {w.get('id'): w for doc in docs for w in doc.findall('way')}
    by_center = {(v[0], v[1]): i for i, v in enumerate(region)}
    found = {}
    for wid, way in ways.items():
        tags = {k.get('k'): k.get('v') for k in way.findall('tag')}
        if not tags.get('building'):
            continue
        ring = [nodes[n.get('ref')] for n in way.findall('nd') if n.get('ref') in nodes]
        if len(ring) < 4 or ring[0] != ring[-1]:
            continue
        poly = Polygon(ring).buffer(0)
        if poly.is_empty or poly.geom_type != 'Polygon':
            continue
        i = by_center.get((round(poly.centroid.x, 1), round(poly.centroid.y, 1)))
        if i is None:
            continue
        a, b, c, *_ = poly.minimum_rotated_rectangle.exterior.coords
        size = sorted([math.dist(a, b)*.94, math.dist(b, c)*.94])
        if max(abs(s-t) for s, t in zip(size, sorted(region[i][2:4]))) < .095:
            found[i] = ('way/'+wid, tags, poly)
    # The legacy generator emits all measured lots before its filler pass.
    if not found or sorted(found) != list(range(len(found))):
        raise ValueError('Legacy OSM prefix no longer matches. Inspect region.py inputs.')
    return found


def retained(lot):
    # Do not package another copy of rings already owned by the county.
    x, z, w, d, a, _ = lot
    for f in mapped:
        if abs(f['x']-x) > 2.5:
            continue
        delta = math.hypot(f['x']-x, f['z']-z)
        if delta > 2.5:
            continue
        u, v = f['w'], f['d']
        if delta < .75 and abs(w-u) <= max(1.5, u*.1) and abs(d-v) <= max(1.5, v*.1):
            return False
        angle = abs(math.atan2(math.sin(2*(a+f['yaw'])), math.cos(2*(a+f['yaw']))))*.5
        if angle < .55 and abs(w-u) <= max(2, u*.2) and abs(d-v) <= max(2, v*.2):
            return False
        if math.pi/2-angle < .55 and abs(w-v) <= max(2, v*.2) and abs(d-u) <= max(2, u*.2):
            return False
    return True


def number(value):
    m = re.fullmatch(r'\s*(\d+(?:\.\d+)?)\s*(?:m|米)?\s*', str(value or ''))
    return float(m[1]) if m else 0


def store(lot, source, tags, poly):
    if not retained(lot):
        return
    x, z, w, d, a, h = lot
    # Keep the ground slab on the exact legacy collision footprint. A setback
    # above that slab may only reduce it. Never bridge a hole or separated parts.
    bounds = affinity.rotate(box(x-w/2, z-d/2, x+w/2, z+d/2), a, (x,z), use_radians=True)
    ring, pad = [], []
    if poly.is_valid and not poly.interiors:
        trimmed = poly.intersection(bounds)
        if (trimmed.geom_type == 'Polygon' and not trimmed.interiors
                and trimmed.area > .6*poly.area and .38*w*d < trimmed.area < .986*w*d):
            vertices = list(trimmed.simplify(.08, preserve_topology=True).exterior.coords)[:-1]
            pts = [[round(u, 3), round(v, 3)] for u, v in vertices]
            if 3 <= len(pts) <= 128 and Polygon(pts).is_valid and bounds.buffer(.002).covers(Polygon(pts)):
                ring = pts
                # Pick a disk wholly inside the corrected roof, including
                # re-entrant corners. Never centre machinery on a bounding box.
                roof = Polygon(pts)
                pole = polylabel(roof, tolerance=.38)
                radius = math.floor((pole.distance(roof.boundary)-.25)*10)/10
                if radius >= 2.4:
                    pad = [round(pole.x,2),round(pole.y,2),radius]
    levels = number(tags.get('building:levels'))
    levels = int(levels) if 1 <= levels <= 120 and levels.is_integer() else 0
    height = number(tags.get('height'))
    height = height if 2 <= height <= 500 else 0
    kind = tags.get('building', 'yes')
    if kind == 'yes':
        kind = tags.get('amenity', '') or tags.get('tourism', '')
    if not (height or levels or ring or kind):
        return
    counts['tag' if height else 'levels' if levels else 'unchanged'] += 1
    counts['ring'] += bool(ring)
    records.append([lot, source, height, levels, kind, ring, pad])


original = legacy_osm()
for i, (src, tag, shape) in original.items():
    store(region[i], src, tag, shape)
for i in range(len(original), len(region)):
    if region[i][5] in (39, 48):
        x,z,_,_,_,height = region[i]
        synthetic.append([i,x,z,height])

by_center = {(p['x'], p['z']): p for p in parcels}
for lot in base:
    p = by_center.get(tuple(lot[:2]))
    if p and abs(p['w']-lot[2]) < .25 and abs(p['d']-lot[3]) < .25:
        store(lot, p['source'].split()[-1], p, Polygon(p['ring'], p.get('innerRings') or []))

for f in mapped:
    attr = attrs[f['buildingId']]
    kind = attr['building']
    floors = number(attr['levels'])
    if kind != 'yes' or floors:
        uses[f['buildingId']] = [kind, int(floors) if 1 <= floors <= 120 else 0]
for f in load('expansion/region5/footprints.json'):
    p = by_center.get((f['x'], f['z']))
    if p and p['buildingId'] == f['parcelId']:
        floors = number(p.get('building:levels'))
        uses[f['buildingId']] = [p['building'], int(floors) if 1 <= floors <= 120 else 0]

data = dict(credit='© OpenStreetMap contributors · ODbL 1.0', regionSize=len(region),
            firstSynthetic=len(original), synthetic=synthetic, records=records, uses=uses)
target = root / 'src/clockreal/towerSurvey.json'
target.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':'))+'\n', encoding='utf-8')
print('OSM region lots',len(original),'synthetic towers',len(synthetic),'legacy matches',len(records),dict(counts))
