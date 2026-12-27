"""Conservative relief adjustments around mapped parcels, ponds and intersecting footways."""
import json

import cv2
import numpy as np


def condition(land,wet,fixed,x0,z0,root):
    def read(file):
        return json.loads((root/file).read_text(encoding='utf-8-sig'))
    # The same water revisions as terrain.snapshot.maps. Never apply a single
    # level to a long river, fragmented coastline, islands or the sea.
    corrections = {r['index']:r['water'] for r in read('expansion/world/surfaceWater.json')['changes']}
    legacy = read('../v0.3/expansion/geo/base.json')['water']
    bodies = [p for i,r in enumerate(legacy) for p in corrections.get(i,[r])]
    bodies += read('public/region.json')['water'][1:]+read('expansion/region5/base.json')['water']
    rows = read('expansion/world/sceneGeometry.json')['buildings']
    counts = [0,0]
    large_sites=set()
    # Scratch values are only written after all overlapping polygons have been
    # considered. Blend once per grid node independent of the ordering of lots.
    values = {}
    def fit(points,basin,lot=None):
        p = np.asarray(points,dtype='f8')
        if p.ndim!=2 or p.shape[1]!=2 or len(p)<3:
            return
        extent = np.ptp(p,axis=0).max()
        # Very large four-corner proxies can straddle streets. Isolated wall
        # edits would then create a kerb at the road. Blend the broad relief
        # first and let fit_roads solve the complete junction afterwards.
        large=(not basin and len(p)==4 and extent<=750
               and abs(cv2.contourArea(p.astype('f4')))>65000)
        if extent<8 or (extent>470 and not large):
            return
        if basin and (extent>370 or abs(cv2.contourArea(p.astype('f4')))<.18*extent**2):
            return
        a = (p-[x0,z0])/25
        i,j = np.floor(a.min(0)).astype(int)-2
        u,v = np.ceil(a.max(0)).astype(int)+3
        if i<0 or j<0 or u>land.shape[1] or v>land.shape[0]:
            return
        sub = land[j:v,i:u]
        if np.ptp(sub)<(2.8 if basin else 8.5):
            return
        mask = np.zeros((sub.shape[0]*4,sub.shape[1]*4),'u1')
        cv2.fillPoly(mask,[np.rint((a-[i,j])*4).astype('i4')],1)
        distance = cv2.distanceTransform(1-mask,cv2.DIST_L2,5)[::4,::4]*6.25
        core = distance<=(12 if basin else 6.3)
        if not np.any(core) or (not large and np.min(sub[core])<6) or np.ptp(sub[core])<(2.8 if basin else 8.5):
            return
        if not basin and np.any(wet[j:v,i:u][core]):
            return
        centre = np.median(sub[core])
        # Narrow parcels may need a retaining wall on the downhill side.
        # Limit earthworks and fade them into neighbouring streets.
        mix = np.clip((58-distance)/(32 if basin else 40),0,1)
        delta = np.clip(centre-sub,-9.,9.)*(1. if basin else .70)
        if large:
            if np.ptp(sub[core])<10 or np.any(fixed[j:v,i:u][core] & (sub[core]>=4)):
                return
            # Keep ordinary sloping ground. Bring only outlying crests and
            # troughs towards the central band. Never fill the tidal flats.
            floor=centre-5.0
            ceiling=centre+(3.4 if np.min(sub[core])<5 else 1.0)
            delta=np.clip(np.clip(sub,floor,ceiling)-sub,-7.5,7.5)
            if np.min(sub[core])<5:
                delta=np.minimum(delta,0)
            mix=np.clip((65-distance)/49,0,1)
            # Leave the triangles supporting neighbouring buildings intact.
            free=np.ones_like(sub,'u1')
            for neighbour in rows:
                if neighbour['ring'] is points:
                    continue
                r=(np.asarray(neighbour['ring'])-[x0,z0])/25-[i,j]
                if np.any(r.max(0)<-1) or np.any(r.min(0)>sub.shape[::-1]):
                    continue
                x,z=np.maximum(0,np.floor(r.min(0)).astype(int))
                a,b=np.maximum(0,np.ceil(r.max(0)).astype(int)+1)
                free[z:b,x:a]=0
            mix*=np.clip(cv2.distanceTransform(free,cv2.DIST_L2,5)/1.45,0,1)
            large_sites.add(lot)
        valid = (mix>0)&(sub>=5)
        if not basin:
            valid &= ~fixed[j:v,i:u]
        else:
            valid &= (~fixed[j:v,i:u])|(wet[j:v,i:u]!=0)
        for z,x in zip(*np.nonzero(valid)):
            weight = mix[z,x]**2*(3-2*mix[z,x])
            key = (z+j,x+i)
            total,n,maximum = values.get(key,(0.,0.,0.))
            values[key] = total+delta[z,x]*weight,n+weight,max(maximum,weight)
        counts[int(basin)] += 1

    for body in bodies:
        if len(body)==1:
            fit(body[0],True)
    for row in rows:
        fit(row['ring'],False,row['id'])
    for k,(total,n,w) in values.items():
        land[k] += w*total/n
    print('Local relief:',counts[0],'foundations,',counts[1],'small water bodies')
    return large_sites


def summit_mask(scene,wet,x0,z0):
    # Two metres per bit near the tower / mountain roads. A 25 m mask
    # removed a whole hillside of trees along a single footway.
    west,north=1450,-5100
    n=480
    x,z=np.meshgrid(west+np.arange(n)*2,north+np.arange(n)*2)
    block=wet[(z-z0+12)//25,(x-x0+12)//25].copy()
    def local(points):
        return np.rint((np.asarray(points)-[west,north])/2).astype('i4')
    def near(points):
        return not (all(x<west-30 for x,z in points) or all(x>west+n*2+30 for x,z in points)
            or all(z<north-30 for x,z in points) or all(z>north+n*2+30 for x,z in points))
    for part in scene['buildings']:
        if near(part['ring']):
            cv2.fillPoly(block,[local(part['ring'])],1)
    for road in scene['roads']:
        if near(road['points']):
            cv2.polylines(block,[local(road['points'])],False,1,max(2,round(road['width']/2)+1))
    return [west,north,n],np.packbits(cv2.dilate(block,np.ones((5,5),'u1'))==0)


def covered_roads(root,scene):
    """Only the negative-layer, walkable sections from the paired road export."""
    read = lambda name: json.loads((root/'expansion/region5'/name).read_text(encoding='utf-8-sig'))
    source = read('base.json')['roads']
    meta = read('roadMeta.json')
    indexed = {r['id']:r for r in scene['roads']}
    covers = []
    for m,(width,_,_,points) in zip(meta,source,strict=True):
        if not (m['walkable'] and m.get('tunnel') and str(m.get('layer'))=='-1'):
            continue
        road = indexed.get('base:'+str(m['baseIndex']))
        # A change of indexing or clipping must never attach an arch to a
        # neighbouring surface road. The map still works without decoration.
        if not road or road['points']!=points or len(points)<2:
            continue
        if width<3 or width>18 or abs(road['width']-width)>.1:
            continue
        length = np.linalg.norm(np.diff(points,axis=0),axis=1)
        if length.sum()<16 or length.min()<.25:
            continue
        covers.append([m['wayId'],width,points])
    return covers


def smooth_junctions(H,lo,lines,wet,x0,z0):
    """Limit two-dimensional gradients across adjacent, intersecting strips.

    A longitudinal fit alone leaves an artificial lip at oblique crossings.
    Project only excess rise on triangles, never move shorelines or the seam.
    """
    m,n = H.shape
    hi = lo+[n-1,m-1]
    cap = np.full((m,n),1.,'f4')
    for line,limit in lines:
        if (all(x<lo[0] for x,z in line) or all(x>hi[0] for x,z in line)
            or all(z<lo[1] for x,z in line) or all(z>hi[1] for x,z in line)):
            continue
        xy = np.rint(np.array(line)-lo).astype('i4')
        # Draw low limits last when two road types share the same node.
        cv2.polylines(cap,[xy],False,limit,6)
    j,i = np.nonzero(cap<1)
    keep=(i>=8)&(j>=8)&(i<n-9)&(j<m-9)
    j,i = j[keep],i[keep]
    if not len(i):
        return
    dry = wet[(j+lo[1]-z0+12)//25,(i+lo[0]-x0+12)//25]==0
    j,i = j[dry],i[dry]
    tri = np.vstack([(j*n+i)[:,None]+np.array(t) for t in ((0,1,n),(n+1,n,1))])
    limits = np.tile(cap[j,i],2)
    # Work on the neighbourhood of the initial violations only.
    y = H.ravel()[tri]
    hot = np.linalg.norm(y[:,1:]-y[:,:1],axis=1)>limits
    if not hot.any():
        return
    changed = np.zeros(H.shape,'u1')
    changed.ravel()[tri[hot]] = 1
    active = cv2.dilate(changed,np.ones((51,51),'u1')).ravel()[tri].any(1)
    tri,limits = tri[active],limits[active]
    before = H.copy()
    for _ in range(330):
        y = H.ravel()[tri]
        grad = y[:,1:]-y[:,:1]
        excess = grad*np.maximum(0,1-limits/np.maximum(.01,np.linalg.norm(grad,axis=1)))[:,None]
        np.add.at(H.ravel(),tri,.12*np.column_stack([excess.sum(1),-excess]))
    # Spread the offset a little beyond the road edge instead of leaving a
    # vertical wall beside the centreline.
    offset = H-before
    for _ in range(6):
        offset = np.where(cap<1,H-before,cv2.GaussianBlur(offset,(5,5),1.1))
    j,i = np.ogrid[:m,:n]
    edge = np.minimum(np.minimum(j,m-1-j),np.minimum(i,n-1-i))
    weight = np.clip((edge-9)/30,0,1)
    H[:] = before+offset*weight*weight*(3-2*weight)


def fit_benches(edits,scene,base,lines,repo,wet,x0,z0):
    """Modest cut/fill under steep footprints. Keep the road and door approaches intact."""
    buildings=scene['buildings']
    vertices=np.array([p for b in buildings for p in b['ring']])
    heights=base(*vertices.T)
    start=np.cumsum([0]+[len(b['ring']) for b in buildings[:-1]])
    low=np.minimum.reduceat(heights,start)
    high=np.maximum.reduceat(heights,start)
    span=high-low
    counts=np.diff(np.r_[start,len(heights)])
    # Corner heights miss long walls that cross a ridge. Reuse the
    # one-metre QA spacing, batching to bound working memory on new maps.
    edge_low=low.copy()
    edge_high=high.copy()
    for first in range(0,len(start),512):
        chunk=slice(first,first+512)
        sizes=counts[chunk]
        offsets=start[chunk]-start[first]
        p=vertices[start[first]:start[first]+sizes.sum()]
        other=np.roll(p,-1,axis=0)
        other[offsets+sizes-1]=p[offsets]
        d=other-p
        n=np.maximum(1,np.ceil(np.linalg.norm(d,axis=1)).astype(int))
        origin=np.cumsum(n)-n
        k=np.repeat(np.arange(len(n)),n)
        t=(np.arange(len(k))-origin[k])/n[k]
        h=base(*(p[k]+d[k]*t[:,None]).T)
        edge_low[chunk]=np.minimum.reduceat(h,origin[offsets])
        edge_high[chunk]=np.maximum.reduceat(h,origin[offsets])
    mid=np.repeat((low+high)*.5,counts)
    lower,upper=np.repeat(low,counts),np.repeat(high,counts)
    picks=np.flatnonzero((span>9.)|(edge_high-edge_low>10.))
    if not len(picks):
        return []
    segments=[]
    links=json.loads((repo/'v0.5/expansion/world/buildingLinks.json').read_text(encoding='utf8'))
    def add(points,w):
        segments.extend([*u,*v,w] for u,v in zip(points,points[1:]))
    for road in scene['roads']:
        add(road['points'],road['width'])
    for points,_ in lines:
        add(points,2)
    for r in links:
        add(r['path'],1.5)
    seg=np.array(segments)
    left=np.minimum(seg[:,0],seg[:,2])-seg[:,4]
    top=np.minimum(seg[:,1],seg[:,3])-seg[:,4]
    right=np.maximum(seg[:,0],seg[:,2])+seg[:,4]
    bottom=np.maximum(seg[:,1],seg[:,3])+seg[:,4]
    # Overlapping footprints can have very different median heights.
    # Constrain each contribution before aggregation, including the middle
    # of long walls where checking only the corners misses a high spot.
    wall_lo=np.minimum.reduceat(vertices,start,axis=0)-16
    wall_hi=np.maximum.reduceat(vertices,start,axis=0)+16
    blocks={}
    for index in picks:
        p=np.asarray(buildings[index]['ring'])
        if np.ptp(p,axis=0).max()>550:
            continue
        lo=np.floor((p.min(0)-32)/25).astype(int)*25
        hi=np.ceil((p.max(0)+32)/25).astype(int)*25
        X,Z=np.meshgrid(np.arange(lo[0],hi[0]+1),np.arange(lo[1],hi[1]+1))
        mask=np.zeros(X.shape,'u1')
        cv2.fillPoly(mask,[np.rint(p-lo).astype('i4')],1)
        dist=cv2.distanceTransform(1-mask,cv2.DIST_L2,5)
        occupied=seg[(right>=lo[0])&(bottom>=lo[1])&(left<hi[0])&(top<hi[1])]
        road=np.zeros_like(mask)
        for x,z,u,v,w in occupied:
            cv2.line(road,tuple(np.rint([x,z]-lo).astype('i4')),tuple(np.rint([u,v]-lo).astype('i4')),1,max(1,round(w)))
        h=base(X,Z)
        target=np.median(h[mask>0])
        # Another parcel can overlap a long proxy or sit on its shoulder.
        # Do not push a neighbour's low corner down or high corner up.
        local=(vertices[:,0]>=lo[0])&(vertices[:,0]<=hi[0])&(vertices[:,1]>=lo[1])&(vertices[:,1]<=hi[1])
        intended=heights+np.clip((target-heights)*.76,-7.5,7.5)
        local &= ((target-heights)*(mid-heights)<=0)|(intended<lower)|(intended>upper)
        pts=np.rint(vertices[local]-lo).astype('i4')
        road[pts[:,1],pts[:,0]]=1
        road[wet[(Z-z0+12)//25,(X-x0+12)//25]!=0]=1
        room=cv2.distanceTransform(1-road,cv2.DIST_L2,5)
        cutoff=np.minimum(np.clip((room-2.5)/13,0,1),np.clip((28-dist)/26,0,1))
        mix=cutoff**2*(3-2*cutoff)
        proposed=np.clip((target-h)*.76,-7.5,7.5)
        nearby=np.flatnonzero(np.all((wall_hi>=lo)&(wall_lo<=hi),axis=1))
        for j in nearby:
            wall=np.asarray(buildings[j]['ring'])
            # A neighbouring floor may be much lower than this one's.
            # Limit cut/fill all along its outline, even for a flat parcel.
            if span[j]>9.:
                min_y,max_y=low[j],high[j]
            else:
                min_y,max_y=edge_low[j],edge_high[j]
            free=np.ones_like(mask)
            cv2.polylines(free,[np.rint(wall-lo).astype('i4')],True,0,1)
            distance=cv2.distanceTransform(free,cv2.DIST_L2,5)
            bound=np.clip((distance-2)/13,0,1)
            allowance=7.5*bound**2*(3-2*bound)
            proposed=np.clip(proposed,np.minimum(min_y+.6-h,0)-allowance,
                             np.maximum(max_y-.6-h,0)+allowance)
        for x in range(lo[0],hi[0],25):
            for z in range(lo[1],hi[1],25):
                k=np.s_[z-lo[1]:z-lo[1]+26,x-lo[0]:x-lo[0]+26]
                if not mix[k].any():
                    continue
                # Aggregate touching parcels without replacing a calibrated
                # walking patch or double-applying a shared lattice edge.
                if (x,z) not in blocks:
                    blocks[x,z]=np.zeros((3,26,26))
                total,n,w=blocks[x,z]
                total+=mix[k]*proposed[k]
                n+=mix[k]
                np.maximum(w,mix[k],out=w)
    for key,(total,n,w) in blocks.items():
        change=np.rint(total*w/np.maximum(.001,n)*1000).astype('i4')
        if not np.any(change):
            continue
        y=edits.get(key,0)+change
        if np.max(np.abs(y))>32000:
            raise ValueError('Terrain bench delta too large')
        edits[key]=y.astype('<i2')
    print('Steep parcel checks:',len(picks),'local lattice cells:',len(blocks))
    return [[buildings[k]['id'],buildings[k]['ring']] for k in picks]
