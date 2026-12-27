"""Compilation only. Resolve mapped wet interiors and missed between-vertex relief."""
import base64
import json
import zlib
from pathlib import Path

import cv2
import numpy as np


def ease(x):
    t=np.clip(x,0,1)
    return t*t*(3-2*t)


def evidence(water,rows):
    """Intersect updated map polygons with independent permanent-water observations.

    W numbers are export order, not persistent identifiers. Use present source ways,
    coordinates, current water classification and holes. Never extend a shoreline.
    """
    data=json.loads(Path(__file__).with_name('terrain-banks.json').read_text(encoding='utf8'))
    spacing=data['spacing']
    for block in data['blocks']:
        origin=np.array(block['origin'])
        shape=tuple(block['shape'])
        bits=zlib.decompress(base64.b64decode(block['bits']))
        mask=np.unpackbits(np.frombuffer(bits,'u1'))[:np.prod(shape)].reshape(shape)
        for body,row in zip(water,rows):
            if row['mode']!='pool' or set(row['ways']).isdisjoint(block['ways']):
                continue
            outline=[np.rint((np.asarray(p)-origin)/spacing).astype('i4') for p in body]
            if cv2.pointPolygonTest(np.asarray(body[0],'f4'),tuple(block['anchor']),False)<0:
                continue
            if np.any(outline[0].max(0)<0) or np.any(outline[0].min(0)>=shape[::-1]):
                continue
            wet=np.zeros(shape,'u1')
            cv2.fillPoly(wet,outline,1)
            # One connected reach may cross the exporter's tile boundary.
            # Accept only matches with a comparable local water level.
            peers=[]
            for other,info in zip(water,rows):
                if info is row or info['mode']!='pool' or info['group']!=row['group']:
                    continue
                if abs(info['level']-row['level'])>=.8:
                    continue
                pts=[np.rint((np.asarray(p)-origin)/spacing).astype('i4') for p in other]
                if np.any(pts[0].max(0)<0) or np.any(pts[0].min(0)>=shape[::-1]):
                    continue
                cv2.fillPoly(wet,pts,1)
                peers.append(other)
            wet &= mask
            wet[[0,-1],:]=wet[:,[0,-1]]=0
            # Measure distance to *either* bank. A dry pixel or island interrupts
            # the wet core. Small tributaries and uncertain edge pixels stay out.
            depth=cv2.distanceTransform(wet,cv2.DIST_L2,5)*spacing
            if depth.max()>=15:
                survey=cv2.distanceTransform(mask,cv2.DIST_L2,5)*spacing
                yield row,origin,spacing,depth,peers,survey


def protect_gaps(origin,step,depth,streams,ways,base,body=None):
    """Keep gentle reaches where the mapped river and the imagery disagree.

    In a braided channel the mapped axis can run across a bar. A one-sided
    wet observation would excavate a trough in an otherwise level crossing.
    Sample at half a source pixel and taper around ambiguous, low-grade spans.
    """
    keep=np.ones_like(depth,'u1')
    rings=[np.asarray(r,'f4') for r in body or ()]
    for st in streams:
        if st['wayId'] not in ways or st['waterway']!='river':
            continue
        a=np.asarray(st['points'])
        d=np.diff(a,axis=0)
        length=np.linalg.norm(d,axis=1)
        n=np.maximum(1,np.ceil(length/step).astype(int))
        k=np.repeat(np.arange(len(n)),n)
        t=(np.arange(len(k))+.5-(np.cumsum(n)-n)[k])/n[k]
        p=a[k]+t[:,None]*d[k]
        cols,rows=np.rint((p-origin)/step).astype(int).T
        hit=(cols>1)&(rows>1)&(cols<depth.shape[1]-2)&(rows<depth.shape[0]-2)
        present=np.flatnonzero(hit)
        hit[present]=depth[rows[present],cols[present]]<=10
        if not hit.any():
            continue
        # Do not treat the end of the observation window, or an axis
        # outside the actual current polygon, as negative water evidence.
        if rings:
            for idx in np.flatnonzero(hit):
                pos=tuple(p[idx])
                if cv2.pointPolygonTest(rings[0],pos,False)<=0 or any(cv2.pointPolygonTest(r,pos,False)>=0 for r in rings[1:]):
                    hit[idx]=False
        pt=p[hit]
        dirs=d[k[hit]]
        normal=dirs[:,::-1]*[1,-1]/np.maximum(.01,length[k[hit],None])
        across=np.stack([base(*(pt+s*normal).T) for s in (-7,0,7)])
        flat=np.ptp(across,axis=0)<.42
        keep[rows[hit][flat],cols[hit][flat]]=0
    if keep.all():
        return np.ones_like(depth,'f4')
    return ease((cv2.distanceTransform(keep,cv2.DIST_L2,5)*step-10)/35)


def calm_cores(edits,base,room,water,rows,streams=()):
    """Keep the existing local levels and suppress bank bleed on broad reaches.
    Supersampling does not improve the precision of the survey. Only the final
    blend uses the 1 m client lattice to respect traffic buffers and shorelines.
    """
    for row,origin,step,depth,peers,survey in evidence(water,rows):
        body=water[row['i']]
        # A single pixel may be cloud, sand or tree canopy. Only use confirmed
        # broad water as seeds. Taper in a short neighbourhood of the seeds.
        confident=(depth>=10).astype('u1')
        away=cv2.distanceTransform(1-confident,cv2.DIST_L2,5)*step
        confidence=ease((38-away)/30)
        confidence*=protect_gaps(origin,step,survey,streams,row['ways'],base,body)
        lo=(origin//25-1)*25
        hi=((origin+np.array(depth.shape[::-1])*step)//25+2)*25
        safe=room(lo,hi,body[0])
        wet=np.zeros_like(safe,'u1')
        cv2.fillPoly(wet,[np.rint(np.asarray(p)-lo).astype('i4') for p in body],1)
        borders=[]
        for peer in peers:
            part=np.zeros_like(wet)
            cv2.fillPoly(part,[np.rint(np.asarray(p)-lo).astype('i4') for p in peer],1)
            if not part.any():
                continue
            wet|=part
            # Keep each adjoining polygon inside its original vertex envelope
            # even on a shared lattice edge. Blend the bound towards the core.
            lowest=min(float(evaluate(base,edits,np.asarray(r)).min()) for r in peer)
            if lowest>row['level']:
                borders.append((part,lowest))
        # Cap uncertainty at the edge of a cropped observation block too.
        wet[:origin[1]-lo[1],:]=wet[:, :origin[0]-lo[0]]=0
        wet[origin[1]-lo[1]+(depth.shape[0]-1)*step:,:]=0
        wet[:,origin[0]-lo[0]+(depth.shape[1]-1)*step:]=0
        distance=np.minimum(safe,cv2.distanceTransform(wet,cv2.DIST_L2,5))
        j,i=np.nonzero(distance>2)
        p=np.stack([i,j],axis=1)+lo
        u,v=((p-origin)/step).T
        a,b=u.astype(int),v.astype(int)
        x,z=u-a,v-b
        weight=((1-x)*confidence[b,a]+x*confidence[b,a+1])*(1-z)
        weight+=((1-x)*confidence[b+1,a]+x*confidence[b+1,a+1])*z
        h=evaluate(base,edits,p)
        d=distance[j,i]-2
        level=np.full_like(h,row['level']+.08)
        for part,bound in borders:
            edge=cv2.distanceTransform(1-part,cv2.DIST_L2,5)[j,i]
            # Give a higher neighbouring basin room to meet the existing
            # water level across the channel, not just at the cut line.
            hold=min(85,row['breadth']*.8)
            level=np.maximum(level,row['level']+(bound-row['level'])*ease((hold+100-edge)/100))
        # A low, already smooth crossing near a bridge should not turn into
        # a trough beside a fixed approach. Only remove pronounced ridges.
        level+=.6*ease((68-safe[j,i])/29)*ease((2.3+row['level']-h)/1.5)
        gain=weight*ease(d/9)
        delta=np.minimum(.34*d,gain*np.clip(h-level,0,6.5))
        # Tiny residuals do not justify a new fine-mesh tile.
        diff=np.zeros_like(safe)
        diff[j,i]=-np.maximum(0,delta-.035)
        add(edits,lo,diff)
        row['wetCoreNodes']=int((delta>.05).sum())


def outline(ring,step):
    p=np.asarray(ring)
    d=np.roll(p,-1,axis=0)-p
    n=np.maximum(1,np.ceil(np.linalg.norm(d,axis=1)/step).astype(int))
    start=np.cumsum(n)-n
    k=np.repeat(np.arange(len(n)),n)
    return p[k]+d[k]*((np.arange(len(k))-start[k])/n[k])[:,None]


def evaluate(base,edits,p):
    """Evaluate the packed base and millimetre detail on identical triangles."""
    h=base(*p.T)
    cells=np.floor(p/25).astype(int)*25
    keys=cells[:,1]*131072+cells[:,0]
    order=np.argsort(keys)
    for block in np.split(order,np.flatnonzero(np.diff(keys[order]))+1):
        k=tuple(cells[block[0]])
        a=edits.get(k)
        if a is None:
            continue
        x,z=(p[block]-k).T
        i,j=x.astype(int),z.astype(int)
        u,v=x-i,z-j
        h[block]+=.001*(a[j,i]*np.maximum(1-u-v,0)+a[j,i+1]*np.minimum(u,1-v)
                       +a[j+1,i]*np.minimum(v,1-u)+a[j+1,i+1]*np.maximum(u+v-1,0))
    return h


def margins(root,scene,lines,water,rows):
    segments=[]
    def line(points,r):
        segments.extend([*p,*q,r] for p,q in zip(points,points[1:]))
    for road in scene['roads']:
        line(road['points'],road['width']*.5)
    for points,_ in lines:
        line(points,1)
    for item in json.loads((root/'expansion/world/buildingLinks.json').read_text(encoding='utf8')):
        line(item['path'],.9)
    for item in json.loads((root/'src/roadRouterFerries.json').read_text(encoding='utf8')):
        for p in [item['main'],item['island'],*item['water']]:
            line([p,p],90)
    seg=np.array(segments)
    a=np.minimum(seg[:,:2],seg[:,2:4])-seg[:,4:]
    b=np.maximum(seg[:,:2],seg[:,2:4])+seg[:,4:]
    shapes=[(obj['ring'],[obj['ring']]) for obj in scene['buildings']]+[(body[0],body) for body in water]
    vertices=np.vstack([p for p,_ in shapes])
    start=np.cumsum([0]+[len(p) for p,_ in shapes[:-1]])
    left=np.minimum.reduceat(vertices,start,axis=0)
    right=np.maximum.reduceat(vertices,start,axis=0)
    # A 2 km tile cut is not a dam. Adjacent tiles in the same confirmed
    # basin may share a correction when their local levels also agree.
    pools={id(p[0]):r for p,r in zip(water,rows) if r['mode']=='pool'}
    def room(lo,hi,skip,seams=()):
        basin=pools.get(id(skip))
        free=np.ones(tuple((hi-lo+1)[::-1]),'u1')
        def pixel(p):
            return np.rint(p-lo).astype('i4')
        for x,z,u,v,r in seg[np.all((a<=hi)&(b>=lo),axis=1)]:
            cv2.line(free,tuple(pixel([x,z])),tuple(pixel([u,v])),0,max(1,round(2*r)))
        for k in np.flatnonzero(np.all((left<=hi)&(right>=lo),axis=1)):
            p,body=shapes[k]
            other=pools.get(id(p))
            if other and basin and basin['group']==other['group'] and abs(basin['level']-other['level'])<.8:
                continue
            if p is not skip and id(p) not in seams:
                cv2.fillPoly(free,[pixel(r) for r in body],0)
        free[[0,-1],:]=free[:,[0,-1]]=0
        return cv2.distanceTransform(free,cv2.DIST_L2,5)
    return room


def add(edits,lo,change):
    """Write both copies of a shared edge, including negative world coordinates."""
    mm=np.rint(change*1000).astype('i4')
    if mm[[0,-1],:].any() or mm[:,[0,-1]].any():
        raise ValueError('Unfinished bank transition')
    for j in range(0,len(mm)-1,25):
        for i in range(0,mm.shape[1]-1,25):
            delta=mm[j:j+26,i:i+26]
            if not delta.any():
                continue
            key=tuple(map(int,lo+[i,j]))
            total=edits.get(key,0)+delta
            if np.max(np.abs(total))>32000:
                raise ValueError('Bank detail exceeds signed millimetre range')
            edits[key]=total.astype('<i2')

def soften(edits,base,room,ring,kind,level,samples,heights,v):
    """Reduce an intermediate hump/dip against the original corners. Preserve
    road buffers and nearby parcels. Only a short apron either side of an
    offending edge is adjusted, even for district-sized proxy buildings.
    """
    wall=kind=='wall'
    low,high=v.min(),v.max()
    if wall:
        # The roof is rigid. Provide a short cut/fill band at the wall feet.
        mid=(high+low)*.5
        lower,upper=mid-4,mid+4
    elif level is not None:
        # Prefer lowering a high shore to filling a depression in a pool.
        # Tides have a zero datum. Do not lift a bank above its basin level.
        lower=min(level,low)
        upper=min(high-.35,heights.min()+9.1)
    else:
        lower,upper=low+.35,high-.35
    if upper<=lower:
        mid=(high+low)*.5
        lower,upper=mid-1,mid+1
    hit=samples[(heights<lower)|(heights>upper)]
    if not len(hit):
        return
    # Bound the window by the extreme samples, not the entire connected basin.
    lo=np.floor((hit.min(0)-42)/25).astype(int)*25
    hi=np.ceil((hit.max(0)+42)/25).astype(int)*25
    free=room(lo,hi,ring)
    seeds=np.ones(free.shape,'u1')
    i,j=np.rint(hit-lo).astype(int).T
    seeds[j,i]=0
    radius=cv2.distanceTransform(seeds,cv2.DIST_L2,5)
    j,i=np.nonzero((radius<36)&(free>1.6))
    if not len(i):
        return
    p=np.stack([i,j],axis=1)+lo
    h=evaluate(base,edits,p)
    adjust=np.clip(h,lower,upper)-h
    # Blend back to the original surface outside the strip. Limit the
    # change in slope at a protected surface even for very large cuts.
    weight=ease((36-radius[j,i])/31)
    cap=np.minimum(7.5 if wall else 3.8,.31*(free[j,i]-1.6))
    diff=np.zeros_like(free)
    diff[j,i]=np.clip(adjust*weight,-cap,cap)
    add(edits,lo,diff)


def refine_edges(edits,base,root,scene,lines,rows,benches):
    from terrain_water import layers
    water=layers(root)
    room=margins(root,scene,lines,water,rows)
    count=len(edits)
    for body,row in zip(water,rows):
        ring=body[0]
        if not row['i'] or row['span']>3500:
            continue
        v=evaluate(base,edits,np.asarray(ring))
        if np.ptp(v)>10:
            continue
        s=outline(ring,8)
        if np.ptp(evaluate(base,edits,s))<=10:
            continue
        s=outline(ring,1)
        h=evaluate(base,edits,s)
        soften(edits,base,room,ring,row['mode'],row['level'],s,h,v)
        row['edgeDetail']=list(map(float,[np.ptp(h),np.ptp(evaluate(base,edits,s))]))
    for _,ring in benches:
        v=evaluate(base,edits,np.asarray(ring))
        if np.ptp(v)>10:
            continue
        s=outline(ring,1)
        h=evaluate(base,edits,s)
        if np.ptp(h)>10:
            soften(edits,base,room,ring,'wall',None,s,h,v)
    print('Edge detail cells:',len(edits)-count)
    count=len(edits)
    streams=json.loads((root/'expansion/region5/streams.json').read_text(encoding='utf8'))
    calm_cores(edits,base,room,water,rows,streams)
    print('Wet core cells:',len(edits)-count)
    from terrain_channels import condition
    condition(edits,base,room,water,rows,streams)
