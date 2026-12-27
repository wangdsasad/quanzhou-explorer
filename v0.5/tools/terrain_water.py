"""Match the actual water rings, group clipped tiles and condition only stable water levels."""
import json
from collections import defaultdict
import cv2
import numpy as np


def layers(root):
    def read(path):
        return json.loads((root/path).read_text(encoding='utf-8-sig'))
    region=read('public/region.json')['water']
    region[0]=read('expansion/world/estuary5.json')['newRing']
    corrections={r['index']:r['water'] for r in read('expansion/world/surfaceWater.json')['changes']}
    legacy=read('../v0.3/expansion/geo/base.json')['water']
    region.extend(p for i,r in enumerate(legacy) for p in corrections.get(i,[r]))
    region.extend(read('expansion/region5/base.json')['water'])
    return region


def groups(bodies):
    """Only join a shared cut edge, never point contacts across dams or islands."""
    parent=list(range(len(bodies)))
    edges=defaultdict(list)
    def find(i):
        while i!=parent[i]:
            parent[i]=parent[parent[i]]
            i=parent[i]
        return i
    for i,body in enumerate(bodies):
        for ring in body:
            for a,b in zip(ring,ring[1:]+ring[:1]):
                for axis in (0,1):
                    if a[axis]==b[axis] and a[axis]%2000==0:
                        left,right=sorted([a[1-axis],b[1-axis]])
                        side=edges[axis,a[axis]]
                        for j,l,r in side:
                            if min(right,r)-max(left,l)>.04:
                                u,v=sorted([find(i),find(j)])
                                parent[v]=u
                        side.append((i,left,right))
    return [find(i) for i in range(len(parent))]


def analyse(root,surface,x0,z0):
    water=layers(root)
    joined=groups(water)
    rows=[]
    def read(name):
        return json.loads((root/('expansion/region5/'+name+'.json')).read_text(encoding='utf8'))
    def pixels(ring):
        return np.rint((np.asarray(ring)-[x0,z0])/25).astype('i4')
    sea=np.zeros(surface.shape,'u1')
    for body in read('coastalWater'):
        cv2.fillPoly(sea,[pixels(r) for r in body],1)
    streams=read('streams')
    linework=np.zeros(surface.shape,'i4')
    for k,r in enumerate(streams):
        cv2.polylines(linework,[pixels(r['points'])],False,k+1,max(1,round(r['width']/25)))
    for i,rings in enumerate(water):
        poly=np.asarray(rings[0],'f4')
        span=float(np.max(np.ptp(poly,axis=0)))
        area=max(0,cv2.contourArea(poly)-sum(cv2.contourArea(np.asarray(r,'f4')) for r in rings[1:]))
        edge=sum(cv2.arcLength(np.asarray(r,'f4'),True) for r in rings)
        breadth=2*area/max(1,edge)
        a=pixels(rings[0])
        l,t=a.min(axis=0)-2
        r,b=a.max(axis=0)+3
        if l<0 or t<0 or r>surface.shape[1] or b>surface.shape[0]:
            raise ValueError('Check expanded water bounds '+str(i))
        patch=np.s_[t:b,l:r]
        mask=np.zeros((b-t,r-l),'u1')
        origin=np.array([l,t],'i4')
        cv2.fillPoly(mask,[pixels(p)-origin for p in rings],1)
        interior=cv2.erode(mask,np.ones((3,3),'u1'))>0
        core=interior if np.sum(interior)>=5 else mask>0
        h=surface[patch][core]
        z=surface[a[:,1],a[:,0]]
        coverage=float(np.mean(sea[patch][core])) if len(h) else 0.
        paths=linework[patch][mask>0]
        refs=sorted(set(int(k)-1 for k in paths if k))
        lines=[streams[k] for k in refs]
        q=np.percentile(h if len(h) else z,[10,25,50,75,90])
        w=round(float(q[2]),2)
        mode='narrow'
        if (coverage>.24 or i==0) and q[1]<3:
            mode='tidal'
        elif span>3600 and breadth<65:
            mode='flow' if refs else 'narrow'
        elif breadth<23 or (refs and np.count_nonzero(paths)>.34*len(paths) and breadth<52):
            mode='flow' if refs else 'narrow'
        elif len(h)>=4 and q[3]-q[1]<3.6 and (q[4]-q[0]<7 or q[3]-q[1]<1.1):
            mode='pool'
        else:
            mode='mixed'
        rows.append(dict(i=i,group=joined[i],mode=mode,span=round(span,2),area=round(area,2),breadth=round(breadth,2),
                         h=[round(float(v),2) for v in q],core=len(h),ocean=round(coverage,3),
                         flows=sorted(set(r['waterway'] for r in lines)),ways=sorted(set(r['wayId'] for r in lines)),
                         level=0. if mode=='tidal' else w if mode=='pool' else None))
    # A clipped reservoir gets a common robust level. Do not set the
    # elevation of a whole river network from a single flat fragment.
    pools=defaultdict(list)
    for row in rows:
        if row['mode']=='pool':
            pools[row['group']].append(row)
    for members in pools.values():
        for row in members:
            near=[m for m in members if abs(row['h'][2]-m['h'][2])<1.8]
            row['level']=round(sum(m['h'][2]*m['core'] for m in near)/sum(m['core'] for m in near),2)
    return water,rows

def condition_shores(land,x0,z0,root,scene,guard,files):
    """Calm pond interiors & coastal shoals without replacing river valleys by a plane."""
    water,rows=analyse(root,land,x0,z0)
    locked=np.zeros(land.shape,'u1')
    def pixels(ring):
        return np.rint((np.asarray(ring)-[x0,z0])/25).astype('i4')
    for road in scene['roads']:
        cv2.polylines(locked,[pixels(road['points'])],False,1,1)
    for building in scene['buildings']:
        cv2.fillPoly(locked,[pixels(building['ring'])],1)
    # Include roads described only by the walkable network, and fixed
    # transport pads. Terrain, not a separate floating water mesh, moves.
    for name in sorted(files):
        if not name.endswith('/corridors.json'):
            continue
        p=root.parent/name
        for road in json.loads(p.read_text(encoding='utf-8-sig')):
            cv2.polylines(locked,[pixels(road['points'])],False,1,1)
    locked[guard]=1
    locked=cv2.dilate(locked,np.ones((3,3),'u1'))
    locked[(0,-1),:]=1
    locked[:,(0,-1)]=1
    values={}
    # A deep river cell can also be in the shoulder of another tile.
    # Remember it across the entire pass, independent of water draw order.
    preserve=np.zeros_like(locked)
    limits=[]
    stride=land.shape[1]
    def packed(ids):
        x=(ids%stride)*25+x0
        z=(ids//stride)*25+z0
        scale=np.where((x>=-1800)&(x<=1400)&(z>=-4500)&(z<=-500),100.,10.)
        return np.rint(land.ravel()[ids]*scale)/scale
    pools=defaultdict(list)
    for row in rows:
        if row['mode']=='pool':
            pools[row['group']].append(row)
    for rings,row in zip(water,rows):
        row.update(status='unaltered',bankNodes=0,protectedNodes=0,movableNodes=0)
        if not row['i']:
            continue  # Author-controlled estuary and former district surface.
        a=pixels(rings[0])
        l,t=a.min(axis=0)-5
        r,b=a.max(axis=0)+6
        if l<0 or t<0 or r>land.shape[1] or b>land.shape[0]:
            continue
        sub=land[t:b,l:r]
        # Check every ring including island edges in the same triangle
        # interpolation used by the client. Never deepen an existing low
        # point or create a new high point on a neighbouring water body.
        # The exported grid rounds to decimetres outside the centimetre
        # core. Check the same rounded samples the walking client will use.
        reference=None
        for ring in rings:
            p=np.asarray(ring)
            d=np.roll(p,-1,axis=0)-p
            n=np.maximum(1,np.ceil(np.linalg.norm(d,axis=1)/8).astype(int))
            start=np.cumsum(n)-n
            k=np.repeat(np.arange(len(n)),n)
            f=(np.arange(len(k))-start[k])/n[k]
            xy=(p[k]+d[k]*f[:,None]-[x0,z0])/25
            x,z=np.floor(xy).astype(int).T
            u,v=xy.T-[x,z]
            ids=(z*land.shape[1]+x)[:,None]+np.array([0,1,land.shape[1],land.shape[1]+1])
            coef=np.stack((np.maximum(1-u-v,0),np.minimum(u,1-v),np.minimum(v,1-u),np.maximum(u+v-1,0)),axis=1)
            hs=(packed(ids)*coef).sum(1)
            for keep in (start,slice(None)):
                part=hs[keep]
                limits.append((ids[keep],coef[keep],float(part.min()),float(part.max())))
                if reference is None:
                    reference=limits[-1]
            if reference is None:
                raise ValueError('Empty water outline')
        if reference[3]-reference[2]<8.7 and row['mode']!='tidal':
            continue
        if np.ptp(sub)<3.2:
            continue
        mode=row['mode']
        level=row['level']
        # At a sliced edge only continue a level from a connected pool if
        # the low core of this slice supports it. Mixed tributaries keep fall.
        if mode=='mixed' and row['breadth']>55:
            peers=[v for v in pools[row['group']] if abs(v['level']-row['h'][1])<=.8]
            if peers:
                level=float(np.median([v['level'] for v in peers]))
        origin=np.array([l,t],'i4')
        mask=np.zeros(sub.shape,'u1')
        cv2.fillPoly(mask,[pixels(p)-origin for p in rings],1)
        margin=cv2.distanceTransform(1-mask,cv2.DIST_L2,5)
        row['bankNodes']=int(np.count_nonzero(mask))
        row['protectedNodes']=int(np.count_nonzero((mask>0)&(locked[t:b,l:r]!=0)))
        deep=cv2.erode(mask,np.ones((3,3),'u1'))>0
        if level is not None:
            row.update(status='coast' if mode=='tidal' else 'basin',target=round(level,3))
            # Long buffered creeks can be merged with a reservoir by the
            # map exporter. End the level at its broad, low interior.
            stable=deep & (np.abs(sub-level)<3.8)
            if not stable.any() and row['span']<390:
                stable=(mask>0)&(np.abs(sub-level)<3.8)
            if not stable.any():
                row['status']='uncertain'
                continue
            reach=cv2.distanceTransform((~stable).astype('u1'),cv2.DIST_L2,5)
            # The narrow inlet of a stream is not hard level evidence.
            # Extend further only on broad shores with no channel trace.
            radius=6 if row['flows'] else 8
            mix=np.minimum(np.clip((radius-reach)/3,0,1),np.clip((4.5-margin)/3,0,1))
            # A raised dam or high shore can sit above every interior
            # sample. Constrain the bank only, never raise the lake to it.
            bank=np.clip(level,reference[2]+.03,reference[3]-.03)
            interior=level
            if mode=='pool' and row['protectedNodes'] and row['h'][3]-row['h'][1]<.5:
                # A locked pad in a flat pool anchors its own level, even
                # if other parts of the drainage basin have a different one.
                interior=float(np.clip(level,row['h'][1],row['h'][3]))
            row.update(interiorTarget=round(interior,3),shoreTarget=round(float(bank),3))
            diff=np.clip(np.where(deep,interior,bank)-sub,-23,8)
        else:
            row['status']='local'
            # No level evidence. Dampen isolated crests along thin water
            # lines, retaining the local gradient and both end elevations.
            w=mask.astype('f4')
            blur=lambda a:cv2.GaussianBlur(a,(7,7),1.15)
            smooth=blur(w*sub)/np.maximum(blur(w),1e-5)
            diff=np.clip(smooth-sub,-3.5,1.7)
            mix=np.clip((1.85-margin)/1.85,0,1)*.63
            # Do not push high-bank samples into a broad interior where
            # there is no evidence supporting a change of water level.
            preserve[t:b,l:r][deep]=1
            mix[(sub<2.5)|(margin>1.5)|deep]=0
        valid=(mix>.001)&(locked[t:b,l:r]==0)
        row['movableNodes']=int(np.count_nonzero(valid & (mask>0)))
        for z,x in zip(*np.nonzero(valid)):
            alpha=float(mix[z,x])
            weight=alpha**2*(3-2*alpha)
            key=(z+t,x+l)
            total,n,maximum=values.get(key,(0.,0.,0.))
            values[key]=total+float(diff[z,x])*weight,n+weight,max(maximum,weight)
    evidence=rows
    if values:
        rows,cols=np.array(list(values)).T
        movable=preserve[rows,cols]==0
        rows,cols=rows[movable],cols[movable]
        if not len(rows):
            return evidence
        base=land[rows,cols].copy()
        total,n,weight=np.asarray(list(values.values()))[movable].T
        land[rows,cols]=np.maximum(0,base+weight*total/n)
        # Limit changes across the bank and never disturb protected nodes.
        for _ in range(4):
            adj=np.stack([land[rows+z,cols+x] for x,z in [(-1,0),(1,0),(0,1),(0,-1)]])
            lower=np.minimum(base,adj.max(0)-15)
            upper=np.maximum(base,adj.min(0)+15)
            land[rows,cols]=np.clip(land[rows,cols],lower,upper)
        # Limit the relief change by the original vertical envelope
        # (including when a cell is shared by differently classified parts).
        # Each nonempty pass resets at least one modified grid point.
        while True:
            reject=np.zeros(land.size,'u1')
            for ids,coef,low,high in limits:
                after=(packed(ids)*coef).sum(1)
                out=(after<low-1e-7)|(after>high+1e-7)
                if out.any():
                    reject[ids[out]]=1
            reject=reject.reshape(land.shape)
            bad=(reject[rows,cols]>0)&(land[rows,cols]!=base)
            if not bad.any():
                break
            land[rows[bad],cols[bad]]=base[bad]
        print('Water contour adjustments:',int(np.count_nonzero(np.abs(land[rows,cols]-base)>.05)))

    return evidence
