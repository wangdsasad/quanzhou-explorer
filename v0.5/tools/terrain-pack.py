"""Compile the read-only map adapter output. The game and its builds use the checked-in pack."""
from pathlib import Path
from contextlib import closing
import argparse
import base64
import hashlib
import json
import os
import sys
import zlib

import cv2
import numpy as np
from terrain_roads import fit_roads
from terrain_paths import refine
from terrain_summit import restore_crests
from terrain_water import condition_shores
from terrain_sites import condition, covered_roads, summit_mask

root = Path(__file__).resolve().parents[1]
repo = root.parent
work = repo.parent
cli = argparse.ArgumentParser()
cli.add_argument('--adapter', type=Path, default=root/'tools')
cli.add_argument('--walk', type=Path)
source = cli.add_mutually_exclusive_group()
source.add_argument('--db', type=Path)
source.add_argument('--from-git', metavar='REF', help='Rebuild from committed map blobs, without an external database')
cli.add_argument('--dem', type=Path, default=work/'泉州地形调研'/'原始数据')
cli.add_argument('--fetch', action='store_true', help='Fetch missing, pinned Copernicus tiles for --from-git')
cli.add_argument('--check', action='store_true')
cli.add_argument('--out',type=Path,default=root/'src/terrain',help='Stage the validated pair on a separate volume')
cli.add_argument('--water-report',type=Path,help='Optional per-ring water analysis JSON, outside the runtime bundle')
opt = cli.parse_args()
sys.path.insert(0, str(opt.adapter))
from terrain.engine import connect_readonly, previous
from terrain.grid import decode_tile

def load(p):
    return json.loads(p.read_text(encoding='utf-8-sig'))

def digest(b):
    return hashlib.sha256(b).hexdigest()

def sources(meta):
    result = {}
    for name, sha in sorted(meta['map']['files'].items()):
        b = (repo/name).read_bytes()
        normal = digest(b.replace(b'\r\n', b'\n'))
        if normal != sha and digest(b) != sha:
            raise ValueError('Map changed, rebuild adapter snapshot: '+name)
        result[name] = normal
    return result

# Only the terrain compiler uses these two extra public map layers.
def paired(meta):
    result=sources(meta)
    for name in ('streams','coastalWater'):
        key=f'v0.5/expansion/region5/{name}.json'
        result[key]=digest((repo/key).read_bytes().replace(b'\r\n',b'\n'))
    return result

def controls(source, name, ids):
    if name.endswith('/corridors.json'):
        return sorted((row['id'],row['points'],row['width'],row.get('bridge'))
                      for row in source if row['id'] in ids)
    if name.endswith('/sceneGeometry.json'):
        def touches(points):
            return (min(p[0] for p in points)<=1610 and max(p[0] for p in points)>=-560 and
                    min(p[1] for p in points)<=-1120 and max(p[1] for p in points)>=-4910)
        # Only this rectangle retains the refined trail and its exclusion mask.
        roads = [(r['points'],r.get('width'),r.get('kind')) for r in source['roads'] if touches(r['points'])]
        lots = [b['ring'] for b in source['buildings'] if touches(b['ring'])]
        return sorted(roads,key=repr),sorted(lots,key=repr)
    return [source[k] for k in ('origin','sites','water','trees')]

def verify_local(source, name, ids):
    canonical = json.dumps(controls(source,name,ids),sort_keys=True,separators=(',',':')).encode()
    return digest(canonical)

def pack(a):
    return base64.b64encode(zlib.compress(a.tobytes(), 7)).decode('ascii')

def ease(v):
    t = np.clip(v, 0, 1)
    return t*t*(3-2*t)

reference = load(root/'tools/terrain-controls.json')

def source_db():
    if not opt.from_git:
        if opt.fetch:
            cli.error('--fetch requires --from-git')
        return connect_readonly(opt.db or work/'泉州地形适配/运行结果/百镇扩图验证/v0.5/terrain.sqlite')

    import sqlite3
    from terrain.common import GitMap, ORIGIN, SCALE, STEP, SIZE
    from terrain.engine import policy, build
    from terrain.elevation import DEM
    from terrain.snapshot import load_map
    from terrain.grid import extent
    source = GitMap(repo, opt.from_git, root.name)
    m = load_map(source)
    config = dict(map=dict(revision=source.rev, directory=source.version, files=source.files),
                  rules=policy(), horizontal="WGS84", vertical="EGM2008 cm",
                  origin=ORIGIN, scale=SCALE, tile_m=SIZE, step_m=STEP)
    sources(config)
    box = extent(m.coverage())
    if opt.fetch:
        from terrain.elevation import required, filename, name, load_tif
        from urllib.request import urlopen
        from tempfile import TemporaryDirectory
        import shutil
        opt.dem.mkdir(parents=True, exist_ok=True)
        for north, east in required(box):
            file = filename(north, east)
            if (opt.dem/file).exists():
                continue
            pin = reference['dem'].get(name(north, east))
            if not pin:
                raise ValueError('Review new elevation source before fetching '+file)
            url = f'https://copernicus-dem-30m.s3.amazonaws.com/{file[:-4]}/{file}'
            with TemporaryDirectory(dir=opt.dem) as folder:
                stage = Path(folder)/file
                with urlopen(url, timeout=120) as src, stage.open('xb') as dst:
                    shutil.copyfileobj(src, dst)
                if digest(stage.read_bytes()) != pin:
                    raise ValueError('Elevation checksum mismatch '+file)
                load_tif(stage, north, east)
                os.link(stage, opt.dem/file)
    dem = DEM(opt.dem, box, False)
    db = sqlite3.connect(':memory:')
    build(db, m, dem, config)
    return db

with closing(source_db()) as db:
    meta = previous(db)
    files = paired(meta)
    x0, z0, x1, z1 = meta['grid_bounds']
    if meta['step_m'] != 25 or meta['tile_m'] != 1000:
        raise ValueError('Unexpected lattice')
    grid = np.full(((z1-z0)//25+1,(x1-x0)//25+1), -999999, np.int32)
    wet = np.zeros(grid.shape, np.uint8)
    count = 0
    for tx, tz, h, b in db.execute('SELECT tx,tz,hash,payload FROM tiles'):
        tile = decode_tile(b,h)
        i,j = tx*40-x0//25,tz*40-z0//25
        local = grid[j:j+41,i:i+41]
        if not np.all((local == -999999) | (local == tile['cm'])):
            raise ValueError(('seam',tx,tz))
        local[:] = tile['cm']
        wet[j:j+41,i:i+41] = tile['water']
        count += 1
    if (grid == -999999).any() or count*1000000 != (x1-x0)*(z1-z0):
        raise ValueError('Missing tile(s)')

# Remove isolated canopy peaks, retaining broad relief. Flatten connected small
# lake basins. Long rivers follow a smoothed longitudinal profile.
raw = np.maximum(grid.astype(np.float32)*.01,0)
del grid
blur = lambda h,s: cv2.GaussianBlur(h,(0,0),s)
land = blur(cv2.medianBlur(raw,3),1.15)
n,labels,stats,_ = cv2.connectedComponentsWithStats(wet)
for k in range(1,n):
    u,v,w,h,size = stats[k]
    if size < 3 or max(w,h) > 100: continue
    mask = (labels[v:v+h,u:u+w] == k)
    a = land[v:v+h,u:u+w]
    a[mask] = np.median(raw[v:v+h,u:u+w][mask])
del labels
land = blur(land,.65)

# Portable inputs contain just the original fitted surface, route and grove.
# A changed local survey can still be supplied with its own checksum record.
if opt.walk:
    route = load(opt.walk/'输入记录.json')
    b = (opt.walk/'.walk-data').read_bytes()
    if digest(b) != route['terrainAndSceneHash']:
        raise ValueError('Walk pack checksum')
    walk = json.loads(zlib.decompress(base64.b64decode(b)))
else:
    data = (root/'tools/terrain-reference.json').read_bytes()
    if digest(data) != reference['template']:
        raise ValueError('Qingyuan reference checksum')
    template = json.loads(data)
    route, walk = template['route'], template['walk']
if meta['origin']!=reference['origin'] or meta['vertical']!='EGM2008 cm':
    raise ValueError('Coordinate reference changed')
if any(meta['dem'].get(k)!=h for k,h in reference['dem'].items()):
    raise ValueError('Elevation source changed, refit local data')
for name,expected in reference['local'].items():
    key = 'v0.5/'+name
    if route['inputFiles'][key] in (files[key],digest((repo/key).read_bytes())):
        continue
    if route['terrainAndSceneHash']!=reference['walk'] or verify_local(load(root/name),name,route['route'])!=expected:
        raise ValueError('Revalidate Qingyuan patches for '+name)
wx,wz,ex,ez = walk['bounds']
i,j = (wx-x0)//25,(wz-z0)//25
m,n = walk['nz'],walk['nx']
original = np.frombuffer(zlib.decompress(base64.b64decode(walk['terrain'])),'<i4').reshape(m,n)
zz,xx = np.ogrid[wz:ez+1:25,wx:ex+1:25]
blend = ease(np.minimum(np.minimum(xx-wx,ex-xx),np.minimum(zz-wz,ez-zz))/800)
a = land[j:j+m,i:i+n]
a[:] += (original*.01-a)*blend

# Core meshes, museum courtyards, piers and special bridge decks have authored
# relative levels. Keep their entire footprint on a common local datum.
def platform(x,z,radius,target,shoulder,depth=None):
    depth = depth or radius
    i = max(0,int((x-radius-shoulder-x0)//25))
    j = max(0,int((z-depth-shoulder-z0)//25))
    block = land[j:j+int((depth+shoulder)*2/25)+3,i:i+int((radius+shoulder)*2/25)+3]
    dz,dx = np.ogrid[:block.shape[0],:block.shape[1]]
    d = np.maximum(np.abs(x0+(i+dx)*25-x)-radius,np.abs(z0+(j+dz)*25-z)-depth)
    block[:] = target+(block-target)*ease(d/shoulder)

platform(-340,0,865,0,460,610)
sites = load(root/'public/region.json')['sites']
for x,z,yaw in sites[0:2]:
    platform(x,z+40,215,3.86,165,205)
platform(sites[3][0],sites[3][1],375,0,360,590)
for ferry in load(root/'src/roadRouterFerries.json'):
    for p in ('main','island'):
        platform(*ferry[p],85,0,180)
    channel = np.zeros(wet.shape,np.uint8)
    points = np.rint((np.array(ferry['water'])-[x0,z0])/25).astype(np.int32)
    cv2.polylines(channel,[points],False,1,5)
    land *= ease(cv2.distanceTransform(1-channel,cv2.DIST_L2,5)/6)
# Constrain implausible one-cell cliffs without changing permissions or levels.
for _ in range(16):
    top = cv2.erode(land, cv2.getStructuringElement(cv2.MORPH_CROSS,(3,3)))+15
    if not (land>top).any(): break
    np.minimum(land,top,out=land)
# The global cliff filter cuts off narrow ridges from one side. Restore
# broad ridgeline relief before fitting the roads. No isolated canopy spikes.
restore_crests(land,raw,wet,x0,z0)
# Local road cuts and embankments share the ground grid with building doors.
# Preserve coasts, custom platforms and the already calibrated Qingyuan trail.
fixed = (wet!=0)|(land<4)
for x,z in walk['patches']['origins']:
    ii,jj = (x-x0)//25,(z-z0)//25
    fixed[jj:jj+2,ii:ii+2] = True
large_sites=condition(land,wet,fixed,x0,z0,root)
fit_roads(land,x0,z0,fixed,[repo/p for p in files if p.endswith('/corridors.json')])
scene = load(root/'expansion/world/sceneGeometry.json')
# Preserve the locked trail, landing pads and ferry approaches.
guard=np.zeros_like(wet,dtype=bool)
for x,z in walk['patches']['origins']:
    ii,jj=(x-x0)//25,(z-z0)//25
    guard[jj:jj+2,ii:ii+2]=True
for ferry in load(root/'src/roadRouterFerries.json'):
    for x,z in [*ferry['water'],ferry['main'],ferry['island']]:
        ii,jj=round((x-x0)/25),round((z-z0)/25)
        guard[jj-4:jj+5,ii-4:ii+5]=True
water_checks=condition_shores(land,x0,z0,root,scene,guard,files)
del fixed,guard
# Encode the regular grid as predictive residuals, with a separate centimetre
# window for the original fitted road and lake. Signed millimetres for detail.
dm = np.rint(land*10).astype('<i2')
diff = np.diff(dm,axis=1,prepend=np.zeros_like(dm[:,:1]))
diff[1:] -= diff[:-1].copy()
i,j = (-1800-x0)//25,(-4500-z0)//25
cm = np.rint(land[j:j+161,i:i+129]*100).astype('<i4')
for x,z in walk['patches']['origins']:
    ii,jj = (x+1800)//25,(z+4500)//25
    u,v = (x-wx)//25,(z-wz)//25
    if not np.array_equal(cm[jj:jj+2,ii:ii+2],original[v:v+2,u:u+2]):
        raise ValueError(('control surface modified',x,z))
# Reconstruct the exact packed surface, including the centimetre window.
surface = dm.astype(np.float64)*.1
surface[j:j+161,i:i+129] = cm*.01
patches,path,stops,branch,benches = refine(walk,files,repo,surface,x0,z0,wet,scene,water_checks,raw)
# A corrected proxy still needs a rigid roof and a downhill plinth.
matched={key for key,_ in benches}
benches.extend([r['id'],r['ring']] for r in scene['buildings']
               if r['id'] in large_sites and r['id'] not in matched)
# The map owns doorway locations. Only copy access points for the sparse
# bench set so that a new road alignment moves the ground-floor reveal too.
bench_ids={key for key,_ in benches}
gates={}
for name in sorted(files):
    if name.endswith('/corridors.json'):
        for road in load(repo/name):
            for item in road.get('buildings',[]):
                for key in {item.get('footprintId'),item.get('id')}:
                    if key in bench_ids and item.get('door'):
                        gates[key]=item['door']
for link in load(root/'expansion/world/buildingLinks.json'):
    if link['id'] in bench_ids and link['path']:
        gates.setdefault(link['id'],link['path'][0])
from terrain_campus import school
campus = school(root,scene,benches,gates)
del surface
# A low-cost exclusion mask for visual forest. All cells use world grid
# coordinates so newly streamed tiles and the opposite approach agree.
blocked = wet.copy()
def pixel(arr):
    return np.rint((np.asarray(arr)-[x0,z0])/25).astype(np.int32)
for part in scene['buildings']:
    cv2.fillPoly(blocked,[pixel(part['ring'])],1)
for road in scene['roads']:
    cv2.polylines(blocked,[pixel(road['points'])],False,1,max(1,int(road['width']//25)))
for layer in load(root/'expansion/world/layers5.json'):
    cv2.polylines(blocked,[pixel(layer['deck'])],False,1,2)
forest = (cv2.dilate(blocked,np.ones((3,3),np.uint8))==0)&(land>=29)
# The detailed preview already has a metre-scale, collision-aware forest.
if 'grove' in walk:
    trees = np.frombuffer(zlib.decompress(base64.b64decode(walk['grove'])),'<f4').reshape(-1,3)
else:
    trees = np.frombuffer(zlib.decompress(base64.b64decode(walk['trees'])),'<f4').reshape(-1,3)
    # Keep the production map's original tree once. The preview appended the
    # seeded woodland after those original records.
    original_count = sum(-1800<=x<=2300 and -5500<=z<=-600 for x,z,_ in load(root/'public/region.json')['trees'])
    trees = trees[original_count:]
x,z,h = trees.T
patch = [-450,-4800,1500,-3100]
trees = trees[(x>=patch[0])&(x<patch[2])&(z>=patch[1])&(z<patch[3])]
ridge_area,ridge_mask = summit_mask(scene,wet,x0,z0)
data = dict(version=3,benches=benches,gates=dict(sorted(gates.items())),covers=covered_roads(root,scene),crest=[*ridge_area,pack(ridge_mask)],datum='GLO-30 / EGM2008',bounds=meta['grid_bounds'],origin=meta['origin'],
            woods=pack(np.packbits(forest)),grove=pack(trees),treeCount=len(trees),groveBounds=patch,
            cells=count,step=25,fingerprint=meta['content_sha256'],walk=route['terrainAndSceneHash'],
            grid=pack(diff.view(np.uint8).reshape(-1,2).T.copy()),
            core=[-1800,-4500,129,161],centimetres=pack(cm),
            patches=patches,path=path,breaks=stops,branch=branch,campus=campus)
out = opt.out
out.mkdir(parents=True,exist_ok=True)
payload = json.dumps(data,separators=(',',':')).encode()
manifest = json.dumps(dict(files=files,sha256=digest(payload)),indent=2,sort_keys=True).encode()+b'\n'
if paired(meta)!=files:
    raise ValueError('Source changed during pack')
for name,content in [('height.json',payload),('manifest.json',manifest)]:
    dst = out/name
    if opt.check:
        if dst.read_bytes().replace(b'\r\n',b'\n').rstrip()!=content.rstrip():
            raise ValueError('Rebuild required: '+name)
    else:
        pending = dst.with_suffix('.'+str(os.getpid())+'.tmp')
        pending.write_bytes(content)
        os.replace(pending,dst)
if opt.water_report:
    opt.water_report.write_text(json.dumps(water_checks,ensure_ascii=False),encoding='utf8')
print('Terrain',count,'tiles',len(payload),'bytes',digest(payload),'height',land.min(),land.max())
