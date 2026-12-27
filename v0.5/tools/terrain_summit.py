"""Build both walks from shared, walkable map vertices. All lengths are horizontal metres."""
from math import dist, isclose
import json

import cv2
import numpy as np


def restore_crests(land,raw,wet,x0,z0):
    # Tuling summit bend and Qingyuan crest. Blend a median-filtered surface,
    # avoiding a hard vertical control at a reported summit elevation.
    for lon,lat,radius,amount in [(118.75759,25.13004,360,.81),(118.60354,24.95721,245,.78)]:
        x,z = xy(lon,lat)
        i,j = int((x-x0)//25),int((z-z0)//25)
        n = int(radius/25)+3
        if i<n or j<n or j+n>=land.shape[0] or i+n>=land.shape[1]:
            continue
        k = np.s_[j-n:j+n+1,i-n:i+n+1]
        target = cv2.GaussianBlur(cv2.medianBlur(raw[k],3),(0,0),.75)
        u,v = np.meshgrid(np.arange(i-n,i+n+1)*25+x0-x,np.arange(j-n,j+n+1)*25+z0-z)
        w = np.clip((radius-np.hypot(u,v))/(radius*.69),0,1)
        land[k] += (wet[k]==0)*w*w*(3-2*w)*amount*np.clip(target-land[k],0,32)

PEAK = (118.60354, 24.95721)  # OSM node 5061900983. Separate from any trail endpoint.
# End coordinates are used to disambiguate severed and reversed OSM ways.
# Extra intermediate vertices from later surveys are retained.
UPPER = [
    (469636427, 'footway', [1144.09,-4349.99]),
    (469636417, 'steps', [1132.64,-4384.17]),
    (284010308, 'tertiary', [1412.09,-4532.6]),
    (469636431, 'footway', [1480.14,-4464.64]),
    (519038370, 'footway', [1678.47,-4519.44]),
    (469636432, 'footway', [1630.29,-4570.85]),
    (469636434, 'footway', [1574.53,-4614.62]),
    (284019959, 'tertiary', [1695.36,-4721.12]),
]
LOWER = [
    (519038371, 'footway', [1084.14,-3784.73]),
    (519038372, 'footway', [1053.38,-3755.53]),
    (519038373, 'footway', [940.84,-3693.5]),
    (519038375, 'footway', [866.6166,-3603.3167]),
]


def xy(lon, lat):
    return [round((lon-118.5865803)*101020,4),round((24.9153194-lat)*110770,4)]


def chain(roads, start, legs):
    result, boundaries = [start], [0]
    for way, kind, target in legs:
        a = result[-1]
        matches = [row for row in roads if row.get('wayId')==way and
                   row['highway']==kind and not row.get('tunnel') and not row.get('bridge')
                   and a in row['points'] and target in row['points']]
        if len(matches)!=1:
            raise ValueError(f'Review Qingyuan junction or access at way {way} {a} -> {target}')
        line = matches[0]['points']
        i,j = line.index(a),line.index(target)
        result.extend(line[i+1:j+1] if i<j else reversed(line[j:i]))
        boundaries.append(len(result)-1)
    return result,boundaries


def station(points, start=0.):
    s = start
    line = []
    for i,p in enumerate(points):
        if i:
            ds = dist(points[i-1],p)
            if ds<.05:
                raise ValueError('Degenerate Qingyuan leg')
            s += ds
        line.append([*p,round(s,4)])
    return line



def crest_link(start,peak,scene):
    """Illustrative connection only. Never add an edge to the public road graph."""
    gap=dist(start,peak)
    if not 75<gap<90:
        raise ValueError('Check the summit road before extending it')
    # Close to the road follow the road normal, then round the steeper shoulder.
    # The measured quantity is the gap, not the alignment or trail width.
    a,b=np.asarray(start),np.asarray(peak)
    across=np.array([b[1]-a[1],a[0]-b[0]])/gap
    points=[]
    for t in np.linspace(0,1,43):
        # Stay clear of the existing roadside planter at the transition.
        entrance=2.35*np.exp(-((t-.095)/.075)**2)*min(1.,t/.065)
        v=a+(b-a)*t+across*(5.8*np.sin(2*np.pi*t)*np.sin(np.pi*t)**2+entrance)
        points.append([round(float(k),4) for k in v])
    # Abort when the map team adds a new footprint or a real mapped trail.
    # A fixed-size drawing may hide a new bend that intersects the old line.
    for key in ('roads','buildings'):
        for obj in scene[key]:
            ring=obj['points'] if key=='roads' else obj['ring']
            if not ring or min(x for x,z in ring)>peak[0]+145 or max(x for x,z in ring)<peak[0]-145 or min(z for x,z in ring)>peak[1]+145 or max(z for x,z in ring)<peak[1]-145:
                continue
            line=np.asarray(ring,'f4')
            for p in points[6:]:
                if key=='buildings':
                    if cv2.pointPolygonTest(line,tuple(p),True)>-4:
                        raise ValueError('New summit footprint '+obj['id'])
                else:
                    u=line[1:]-line[:-1]
                    v=p-line[:-1]
                    t=np.clip((u*v).sum(1)/np.maximum(.0001,(u*u).sum(1)),0,1)
                    if np.any(np.linalg.norm(v-t[:,None]*u,axis=1)<obj['width']*.5+2):
                        raise ValueError('New summit road '+obj['id'])
    return points


def walks(roads, poi_path, path, stops,scene):
    fork = path[-1][:2]
    peak = xy(*PEAK)
    climb, joins = chain(roads, fork, UPPER)
    # The last verifiable point remains a distinct, selectable stop.
    a,b = climb[-2:]
    t = sum((u-x)*(y-x) for u,x,y in zip(peak,a,b))/dist(a,b)**2
    if not 0<t<=1:
        raise ValueError('Check closest summit road')
    climb[-1] = [round(x+t*(y-x),4) for x,y in zip(a,b)]
    up = station(climb,stops[-1])
    main = path+up[1:]
    breaks = stops+[up[joins[k]][2] for k in (2,3,5,8)]
    spur=crest_link(climb[-1],peak,scene)
    main.extend(station(spur,breaks[-1])[1:])
    breaks.append(main[-1][2])
    branch, cuts = chain(roads,path_at(path,stops[6]),LOWER)
    site = next(p for p in json.loads(poi_path.read_text(encoding='utf-8-sig')) if p['id']=='fz-qingyuan')
    x,z = xy(site['lon'],site['lat'])
    if site['door']!=[0,14] or site['yaw']!=0 or not isclose(dist(branch[-1],(x,z)),53,abs_tol=1.25):
        raise ValueError('Review the sculpture, gate and eastern railing')
    # The mapped line goes through the sculpture. Walk around the existing
    # railing and trees to the authored door. This short apron is game-only.
    apron = [[x+u,z+v] for u,v in [(27,-6),(27,2),(27.5,10),(24,13),(12,15),(4,17),(0,17),(0,14)]]
    approach = station(list(reversed(branch+apron)))
    n = len(approach)-1
    shared = [p for p in main if p[2]>=stops[6]]
    link = station([p[:2] for p in shared],approach[-1][2])
    alt = approach+link[1:]
    alt_stops = [0,approach[n-cuts[4]][2],approach[n-cuts[3]][2],approach[n-cuts[1]][2],approach[-1][2]]
    alt_stops += [alt[n+i][2] for i,p in enumerate(shared) if p[2] in breaks[7:]]
    return main,breaks,dict(path=alt,breaks=alt_stops,peak=peak),climb,approach


def path_at(points,s):
    return next(p[:2] for p in points if p[2]==s)
