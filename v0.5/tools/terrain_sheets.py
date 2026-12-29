"""A meter mesh for wet surfaces, independent of solid roads and the foot solver."""
import base64
import json
import zlib
from collections import defaultdict
from pathlib import Path

import cv2
import numpy as np

from terrain_banks import add, ease, evaluate
from terrain_channels import segments, transects, differences, section_report
from terrain_water import layers


# Match opposing, nearly parallel banks, stopping at the first hit including holes.
# This is a rendering constraint. It cannot be used to infer flow direction.
def opposing(rings,step=24):
    a=np.vstack(rings); b=np.vstack([np.roll(s,-1,axis=0)for s in rings])
    v=b-a; lengths=np.linalg.norm(v,axis=1)
    if not lengths.sum():return
    poly=[np.array(r,'f4') for r in rings]
    def inside(p):
        return cv2.pointPolygonTest(poly[0],tuple(p),False)>0 and all(cv2.pointPolygonTest(r,tuple(p),False)<0 for r in poly[1:])
    cumulative=np.cumsum(lengths)
    count=max(2,min(int(320*24/step),int(np.ceil(cumulative[-1]/step))))
    stations=np.arange(.5,count)*cumulative[-1]/count
    for dist in stations:
        k=np.searchsorted(cumulative,dist,side='right')
        if lengths[k]<.25:continue
        p=b[k]-v[k]*(cumulative[k]-dist)/lengths[k]
        t=v[k]/lengths[k]; n=t[::-1]*[1,-1]
        if not inside(p+.15*n):n=-n
        if not inside(p+.15*n):continue
        dv=v[:,0]*t[0]+v[:,1]*t[1]
        u=(p[0]-a[:,0])*t[0]+(p[1]-a[:,1])*t[1]
        ratio=u/np.where(abs(dv)>1e-9,dv,1)
        side=(a[:,0]-p[0]+v[:,0]*ratio)*n[0]+(a[:,1]-p[1]+v[:,1]*ratio)*n[1]
        candidates=np.flatnonzero((np.abs(dv)>1e-9)&(ratio>=0)&(ratio<=1)&(side>.01))
        if not len(candidates):continue
        other=candidates[np.argmin(side[candidates])]
        width=side[other]
        if width<3 or width>700 or abs(dv[other])<.87*lengths[other]:continue
        center=p+n*width*.5
        if not all(inside(center+n*width*f) for f in [-.43,0,.43]):continue
        yield center,n,min(6.3,.32*width),width


def bank_pairs(body,step):
    data=list(opposing(body,step))
    if not data:
        return None
    mid,vec,h,_=map(np.asarray,zip(*data))
    return np.stack([mid-vec*h[:,None],mid+vec*h[:,None]])


def bridge_lines(root):
    meta=json.loads((root/'expansion/region5/roadMeta.json').read_text(encoding='utf8'))
    roads=json.loads((root/'expansion/region5/base.json').read_text(encoding='utf8'))['roads']
    if len(meta)!=len(roads):
        raise ValueError('Unpaired regional road attributes')
    result=[]
    for r,(width,_,bridge,pts) in zip(meta,roads):
        if not r.get('bridge') or not bridge or r.get('tunnel') or len(pts)<2:
            continue
        line=np.asarray(pts)
        radius=width*.5
        result.append((line.min(0)-radius,line.max(0)+radius,line,radius,r['wayId']))
    return result


def lattice(p,lo,shape):
    # Match the diagonal of land.ts, including on a negative map tile.
    xy=p-lo
    i,j=xy.astype(int).T
    f,g=(xy-np.floor(xy)).T
    k=i+j*shape[1]
    ids=k[:,None]+np.array([0,1,shape[1],shape[1]+1])
    w=np.stack([np.maximum(1-f-g,0),np.minimum(f,1-g),
                np.minimum(g,1-f),np.maximum(f+g-1,0)],axis=1)
    return ids,w


def stations(pairs):
    track=pairs[0][:,None,:]+(pairs[1]-pairs[0])[:,None,:]*np.linspace(0,1,21)[None,:,None]
    return track.reshape(-1,2)


def lower(body,pairs,base,edits,bridges,peers=(),review=None):
    """Share the lower water level across a channel, tapering to the wet edge.
    No river heights are applied to roads, bridge decks, entrances or walls.
    """
    # Limit work to the part containing the reviewed sections.
    lo=(np.floor(pairs.min(axis=(0,1))/25).astype(int)-1)*25
    hi=(np.ceil(pairs.max(axis=(0,1))/25).astype(int)+1)*25
    shape=tuple(hi[::-1]-lo[::-1]+1)
    mask=np.zeros(shape,'u1')
    for rings in (body,*peers):
        poly=[np.rint((np.asarray(p)-lo)*16).astype('i4') for p in rings]
        cv2.fillPoly(mask,poly,1,shift=4)
    depth=cv2.distanceTransform(mask,cv2.DIST_L2,5)
    narrow=cv2.dilate(depth,np.ones((9,9),'u1'))<3.35
    # A metre inside a narrow ditch can already be its centre. Keep its
    # correction shallow and avoid diffusing across to the opposite bank.
    cap=np.where(narrow,np.minimum(2.4,depth*1.85),np.clip((depth-.62)*2.45,0,6.8))
    # Always close this patch at its edge, even when the wet area continues.
    for a in (cap,cap[::-1],cap.T,cap.T[::-1]):
        a[:15]*=ease(np.arange(15)/14)[:,None]
    # Only mapped bridges get a minimum visual gap. Inferred passages
    # keep their own deck/clearance logic. Never promote a crossing to a bridge.
    cut=np.zeros(shape,'f4')
    ids=[]
    for a,b,path,radius,way in bridges:
        if np.any(a>hi) or np.any(b<lo):
            continue
        axis=np.ones(shape,'u1')
        cv2.polylines(axis,[np.rint((path-lo)*16).astype('i4')],False,0,1,shift=4)
        dist=cv2.distanceTransform(axis,cv2.DIST_L2,5)
        weight=ease((radius+5-dist)/4)
        if not np.any((weight>.99)&(mask>0)):
            continue
        ids.append(way)
        np.maximum(cut,np.minimum(cap,.82*weight),out=cut)
    bridge_cut=cut.copy()
    # Keep the longitudinal profile free. Each row below is one cross section.
    # Constrain the entire width (including its interior), not only two endpoints.
    xyz=pairs[0][:,None,:]+(pairs[1]-pairs[0])[:,None,:]*np.linspace(0,1,11)[None,:,None]
    points=xyz.reshape(-1,2)
    h=evaluate(base,edits,points)
    node,weights=lattice(points,lo,shape)
    j,i=np.rint(points-lo).astype(int).T[::-1]
    # Rasterize proposed depth changes then diffuse to adjacent wet nodes.
    # Hitting a dry cell, an island or the depth cap ends the correction.
    kernel=np.array([[0,1,0],[1,1,1],[0,1,0]],'u1')
    for iteration in range(12):
        y=(h-np.sum(cut.ravel()[node]*weights,axis=1)).reshape(-1,11)
        excess=(y-y.min(1)[:,None]-.24).ravel()
        if excess.max()<.055:
            break
        lower_by=np.maximum(excess,0)*.81
        step=np.zeros_like(cut)
        np.maximum.at(step,(j,i),lower_by)
        spread=cv2.dilate(step,np.ones((3,3),'u1'))
        step=cv2.GaussianBlur(.5*spread+.5*step,(5,5),.75)
        np.minimum(cut+step,cap,out=cut)
        if iteration<4:
            nearby=np.maximum(cv2.dilate(cut,kernel)-.52,cv2.dilate(cut,None)-.74)
            np.maximum(cut,np.minimum(cap,nearby),out=cut,where=~narrow)
    # A hard bank limit can leave a hollow just inside one end even
    # when both ends agree. Project the interior back into a common band,
    # allowing an over-deepened cell to rise, never above the original land.
    check=pairs if review is None else np.concatenate((pairs,review),axis=1)
    track=stations(check)
    ground=evaluate(base,edits,track)
    ids4,bary=lattice(track,lo,shape)
    for _ in range(15):
        level=(ground-np.sum(cut.ravel()[ids4]*bary,axis=1)).reshape(-1,21)
        bad=np.flatnonzero(np.ptp(level,axis=1)>.58)
        if not len(bad):
            break
        rid=(bad[:,None]*21+np.arange(21)).ravel()
        levels=level[bad]
        target=(levels.max(1)+levels.min(1))*.5
        err=levels-target[:,None]
        diff=(err-np.clip(err,-.14,.14)).ravel()
        w=bary[rid]
        v=ids4[rid].ravel()
        signed=np.bincount(v,weights=(w*diff[:,None]).ravel(),minlength=cut.size)
        weight=np.bincount(v,weights=w.ravel(),minlength=cut.size)
        delta=np.clip(signed/np.maximum(weight,.3),-.22,.22)
        np.clip(cut+delta.reshape(shape),bridge_cut,cap,out=cut)
    cut[cut<.002]=0
    changes={}
    add(changes,lo,-cut)
    return changes,sorted(set(ids))


def build(root,base,edits,rows):
    water=layers(root)
    by_way=defaultdict(list)
    for stream in json.loads((root/'expansion/region5/streams.json').read_text(encoding='utf8')):
        by_way[stream['wayId']].append(stream)
    bridges=bridge_lines(root)
    anchors=json.loads(Path(__file__).with_name('terrain-survey.json').read_text(encoding='utf8'))['water']
    jobs=[]
    for body,row in zip(water,rows):
        row.pop('sheet',None)
        if row.get('channelCheck'):
            edges=list(segments(body,row['ways'],by_way))
            if not edges:
                continue
            pairs=transects(edges,body,1.25)
            if pairs is None or differences(pairs,base,edits).max()<.84:
                continue
            jobs.append((body,row,pairs,edges,None))
        elif not row['ways'] and row['mode'] in ('mixed','pool','narrow') and row['span']<=2100:
            ring=np.asarray(body[0],'f4')
            match=next((m for m in anchors if m['mode']==row['mode'] and
                abs(row['area']-m['area'])<=m['area']*.08 and
                cv2.pointPolygonTest(ring,tuple(m['point']),False)>0 and
                all(cv2.pointPolygonTest(np.asarray(h,'f4'),tuple(m['point']),False)<0 for h in body[1:])),None)
            if not match:
                continue
            check=bank_pairs(body,24)
            if check is None or check.shape[1]<10 or np.percentile(differences(check,base,edits),95)<=1:
                continue
            pairs=bank_pairs(body,6)
            if pairs is not None:
                jobs.append((body,row,np.concatenate((pairs,check),axis=1),[],match['source']))
    patches={}
    for body,row,pairs,edges,ref in jobs:
        # Remove artificial shoreline gradients at cuts of the same water body.
        peers=[b for b,r in zip(water,rows) if b is not body and r['group']==row['group']
               and np.all(np.maximum(np.min(b[0],0),np.min(body[0],0))<=np.minimum(np.max(b[0],0),np.max(body[0],0))+.02)]
        review=None
        if edges:
            # Include the original stations too. A regular 1.25 m sweep can
            # skip the tightest part of a bend sampled by either audit.
            checks=[transects(edges,body,s) for s in (25,4)]
            checks=[p for p in checks if p is not None]
            if checks:
                review=np.concatenate(checks,axis=1)
        changes,ids=lower(body,pairs,base,edits,bridges,peers,review)
        for key,delta in changes.items():
            if key in patches:
                patches[key]=np.minimum(patches[key],delta)
            else:
                patches[key]=delta
        row['sheet']={'bridges':ids,'source':ref,'tiles':len(changes)}
    # A passing percentile can still hide an isolated bridge edge or an
    # interior hollow. Resolve these against the finished, merged water mesh.
    from terrain_sections import correct
    correct(water,rows,by_way,base,edits,patches,bridges)
    combined={**edits}
    for key,delta in patches.items():
        combined[key]=edits.get(key,0)+delta.astype('i4')
    for body,row,_,edges,ref in jobs:
        for step in ([25,4] if edges else [24,6]):
            pairs=transects(edges,body,step) if edges else bank_pairs(body,step)
            if pairs is not None:
                result=section_report(pairs,differences(pairs,base,edits),differences(pairs,base,combined))
                heights=evaluate(base,combined,stations(pairs)).reshape(-1,21)
                spread=np.ptp(heights,axis=1)
                result['interior21']=dict(peak=round(float(spread.max()),5),over1=int(np.sum(spread>1)))
                row['sheet'][str(step)]=result
    print('Separate wet surfaces:',len(jobs),'regions',len(patches),'cells')
    if not patches:
        return None
    return dict(origins=list(patches),delta=base64.b64encode(zlib.compress(np.stack(list(patches.values())).tobytes(),7)).decode('ascii'))
