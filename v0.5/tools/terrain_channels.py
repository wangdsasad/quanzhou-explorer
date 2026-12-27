"""Correct transverse channel tilt on the shared terrain mesh at build time."""
from collections import defaultdict

import cv2
import numpy as np

from terrain_banks import add, ease, evaluate


def segments(body, ways, by_way):
    """Source widths are often procedural. They bound the playable ribbon
    only, not the width of an open reservoir or the surveyed top of a bank.
    """
    edge=np.asarray(body[0])
    lo,hi=edge.min(0)-10,edge.max(0)+10
    for key in sorted(ways):
        for stream in by_way.get(key,()):
            p=np.asarray(stream['points'],float)
            a,b=p[:-1],p[1:]
            good=np.all((np.maximum(a,b)>=lo)&(np.minimum(a,b)<=hi),axis=1)
            for u,v in zip(a[good],b[good]):
                d=v-u
                length=np.linalg.norm(d)
                if length>.01:
                    yield u,d/length,length,min(.35*stream['width'],7.5)


def transects(segments,body,step):
    """Screen a full current polygon. Ignore opposite banks, holes and dry axes."""
    if not segments:
        return None
    a,d,length,w=map(np.array,zip(*segments))
    n=np.ceil(length/step).astype(int)
    k=np.repeat(np.arange(len(n)),n)
    t=(np.arange(len(k))+.5-(np.cumsum(n)-n)[k])/n[k]
    p=a[k]+(t*length[k])[:,None]*d[k]
    side=d[k,::-1]*[1,-1]*w[k,None]
    r=[np.asarray(r,'f4') for r in body]
    def inside(x):
        return cv2.pointPolygonTest(r[0],tuple(x),False)>0 and all(
            cv2.pointPolygonTest(h,tuple(x),False)<0 for h in r[1:])
    ok=np.array([inside(x) and inside(x-s) and inside(x+s) for x,s in zip(p,side)])
    if not ok.any():
        return None
    return np.stack([(p-side)[ok],(p+side)[ok]])

def differences(pairs,base,edits):
    y=evaluate(base,edits,np.vstack(pairs))
    return np.abs(y[:len(y)//2]-y[len(y)//2:])


def transverse(segments,body,base,edits):
    pairs=transects(segments,body,25)
    if pairs is None:
        return 0.
    return float(np.percentile(differences(pairs,base,edits),95))


def section_report(pairs,before,after):
    """Diagnostics in map coordinates. Preserve outliers even for a passing P95."""
    def stats(y):
        return dict(p95=round(float(np.percentile(y,95)),5),
                    peak=round(float(y.max()),5),over1=int(np.count_nonzero(y>1)))
    worst=pairs[:,int(after.argmax())].mean(axis=0)
    return dict(count=len(after),before=stats(before),after=stats(after),
                increasedOver1mm=int(np.count_nonzero(after>before+.001)),
                newOver1=int(np.count_nonzero((after>1)&(before<=1))),
                worstXZ=np.round(worst,4).tolist())


def project(edges,lo,hi,inside):
    # Compute closest point on a continuous segment. Each cell belongs to
    # one axis only, including at a bend or confluence.
    dist=np.full(inside.shape,1e5,'f4')
    owner=np.full(inside.shape,-1,'i4')
    for k,(a,d,L,w) in enumerate(edges):
        b=a+L*d
        radius=w+7
        x,z=np.maximum(lo,np.floor(np.minimum(a,b)-radius).astype(int))
        i,j=np.minimum(hi,np.ceil(np.maximum(a,b)+radius).astype(int))
        if x>i or z>j:
            continue
        sl=np.s_[z-lo[1]:j-lo[1]+1,x-lo[0]:i-lo[0]+1]
        v,u=np.ogrid[z:j+1,x:i+1]
        along=np.clip((u-a[0])*d[0]+(v-a[1])*d[1],0,L)
        dd=(u-a[0]-d[0]*along)**2+(v-a[1]-d[1]*along)**2
        pick=(dd<dist[sl])&(dd<radius**2)&inside[sl]
        dist[sl][pick]=dd[pick]
        owner[sl][pick]=k
    j,i=np.nonzero(owner>=0)
    a,d,length,w=map(np.array,zip(*edges))
    k=owner[j,i]
    p=np.stack([i,j],axis=1)+lo
    along=np.clip(np.sum((p-a[k])*d[k],axis=1),0,length[k])
    return j,i,p,a[k]+d[k]*along[:,None],w[k],np.sqrt(dist[j,i])


def fit(edits,base,room,body,row,edges,seams,patches):
    ring=body[0]
    lo=(np.floor(np.min(ring,axis=0)/25).astype(int)-1)*25
    hi=(np.ceil(np.max(ring,axis=0)/25).astype(int)+1)*25
    safe=room(lo,hi,ring,{id(peer[0]) for peer in seams})
    wet=np.zeros(safe.shape,'u1')
    cv2.fillPoly(wet,[np.rint(np.array(p)-lo).astype('i4') for p in body],1)
    own=wet.astype(bool)
    for peer in seams:
        cv2.fillPoly(wet,[np.rint(np.array(p)-lo).astype('i4') for p in peer],1)
    depth=cv2.distanceTransform(wet,cv2.DIST_L2,5)
    j,i,p,q,w,distance=project(edges,lo,hi,own&(safe>2.05))
    if not len(p):
        return
    # The datum varies continuously along the original channel. Preserve
    # its full descent, including transitions at dams. Never carry a pool
    # elevation into a narrow tributary. Respect islands and protected roads.
    center=np.rint(q-lo).astype(int)
    valid=wet[center[:,1],center[:,0]].astype(bool)
    h,y=evaluate(base,edits,np.vstack([p,q])).reshape(2,-1)
    gap=y-h
    band=ease((w+6-distance)/5)
    shore=ease((depth[j,i]-.7)/2.1)
    clear=ease((safe[j,i]-2.05)/1.75)
    # Give the unobstructed bank more of the correction when a fixed
    # approach blocks the opposite side. Never move a road to fit water.
    other=np.rint(2*q-p-lo).astype(int)
    # Near a cut, a neighbouring segment can project beyond this patch.
    # Only an observed obstruction may shift correction to this side.
    inside=np.all((other>=0)&(other<=hi-lo),axis=1)
    u,v=other[inside].T
    fixed=np.zeros(len(other),dtype=safe.dtype)
    fixed[inside]=1-ease((safe[v,u]-2)/3)
    gap*=1+.78*fixed*ease((distance-1)/5)
    # A sub-decimetre residual keeps the valley's fine surface detail.
    trim=np.sign(gap)*np.maximum(0,np.abs(gap)-.06)
    limit=np.minimum(3.6,.42*(safe[j,i]-1.8))
    proposal=np.clip(trim*band*shore*clear,-limit,limit)*valid
    # Protect existing perimeter extrema near clipped tile cuts too.
    from terrain_banks import outline
    for rings in [body,*seams]:
        sample=outline(rings[0],8)
        original=evaluate(base,edits,sample)
        edge=np.ones(safe.shape,'u1')
        cv2.polylines(edge,[np.rint(np.array(p)-lo).astype('i4') for p in rings],True,0,1)
        distance_to_edge=cv2.distanceTransform(edge,cv2.DIST_L2,5)[j,i]
        offset=np.maximum(0,distance_to_edge-2)*.75
        proposal=np.clip(proposal,np.minimum(0,original.min()+.4-h-offset),
                                np.maximum(0,original.max()-.4-h+offset))
    change=np.zeros_like(safe)
    change[j,i]=proposal
    # Neighbouring tiles can both propose the same outer strip. Keep it once.
    part={}
    add(part,lo,change)
    for key,value in part.items():
        prev=patches.get(key)
        if prev is None:
            patches[key]=value
        else:
            mask=np.abs(value)>np.abs(prev)
            prev[mask]=value[mask]
    row['channel']={'sites':int(np.sum(np.abs(proposal)>.001)),
                    'peak':round(float(np.max(np.abs(proposal))),4)}


def protect_bends(jobs,base,edits,patches):
    """At acute bends a chord may use different projections for either end.
    Back off the complete cross-section on the original and finer lattices
    where this would introduce a new tilt. Feather along both banks.
    """
    step_pairs=[transects(edges,body,s) for body,_,edges in jobs for s in (25,9)]
    if not patches:
        return
    pair=np.concatenate([p for p in step_pairs if p is not None],axis=1)
    p=np.vstack(pair)
    original=evaluate(base,edits,p).reshape(2,-1)
    delta=np.diff(original,axis=0)[0]
    for _ in range(6):
        h=evaluate(lambda x,z:np.zeros_like(x),patches,p).reshape(2,-1)
        bad=np.abs(delta+h[1]-h[0])>np.abs(delta)+.0009
        if not bad.any():
            break
        for left,right in pair[:,bad,:].transpose(1,0,2):
            mid=(left+right)/2
            r=np.linalg.norm(right-left)*.5+1.52
            lo=(np.floor((mid-r-9)/25)*25).astype(int)
            hi=(np.floor((mid+r+9)/25)*25).astype(int)
            for x in range(lo[0],hi[0]+1,25):
                for z in range(lo[1],hi[1]+1,25):
                    cell=patches.get((x,z))
                    if cell is None:
                        continue
                    u=np.arange(x,x+26)-mid[0]
                    v=np.arange(z,z+26)-mid[1]
                    cell[:]=np.rint(cell*ease((np.hypot(u,v[:,None])-r)/9))

def condition(edits,base,room,water,rows,streams):
    by_way=defaultdict(list)
    for stream in streams:
        by_way[stream['wayId']].append(stream)
    jobs=[]
    checks=[]
    for body,row in zip(water,rows):
        row.pop('channel',None)
        row.pop('channelCheck',None)
        if row['mode'] not in ('pool','flow','narrow') or row['span']>3600:
            continue
        edges=list(segments(body,row['ways'],by_way))
        pairs=transects(edges,body,25)
        if pairs is None:
            continue
        before=differences(pairs,base,edits)
        if np.percentile(before,95)<=1.:
            continue
        jobs.append((body,row,edges))
        checks.append((row,'screen25m',pairs,before))
        # The denser set is held out of fitting. A sharp bend can hide a
        # short crossing between two screen samples, especially at a dam.
        dense=transects(edges,body,4)
        if dense is not None:
            checks.append((row,'review4m',dense,differences(dense,base,edits)))
    patches={}
    for body,row,edges in jobs:
        # A cartographic tile cut is not a physical bank. Only bridge the cut
        # between corrected reaches sharing a flowline and a connected group.
        seams=[]
        for peer,other,_ in jobs:
            if other is row or row['group']!=other['group'] or set(row['ways']).isdisjoint(other['ways']):
                continue
            if np.all(np.maximum(np.min(body[0],0),np.min(peer[0],0))<=np.minimum(np.max(body[0],0),np.max(peer[0],0))+.02):
                seams.append(peer)
        fit(edits,base,room,body,row,edges,seams,patches)
    protect_bends(jobs,base,edits,patches)
    for key,delta in patches.items():
        # Suppress sub-centimetre tails at protected margins, including
        # after bend blending. Preserve the two copies of every tile seam.
        delta[np.abs(delta)<=2]=0
        if not delta.any():
            continue
        total=edits.get(key,0)+delta.astype('i4')
        if np.max(np.abs(total))>32000:
            raise ValueError('Channel detail outside millimetre range')
        edits[key]=total.astype('<i2')
    for row,name,pairs,before in checks:
        after=differences(pairs,base,edits)
        row.setdefault('channelCheck',{})[name]=section_report(pairs,before,after)
    print('Channel checks:',len(jobs),'bodies',sum('channel'in r for r in rows),'fitted')
