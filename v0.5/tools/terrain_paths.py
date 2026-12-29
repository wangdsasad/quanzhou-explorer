"""Local roadbeds on the same 1 m lattice used by the v0.5 pavement and feet."""
import base64
import json
import zlib

from terrain_summit import walks, UPPER, LOWER
from terrain_sites import smooth_junctions, fit_benches
import cv2
import numpy as np


def ease(t):
    t = np.clip(t, 0, 1)
    return t*t*(3-2*t)


def stations(points):
    p = np.asarray(points, dtype=np.float64)
    s = np.r_[0., np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    if (np.diff(s) < .001).any():
        raise ValueError('Degenerate path segment')
    return p, s


def path_extension(walk, roads):
    lower, upper = roads['q5-c-cf3a84e3dadb04d1'], roads['q5-c-0af7d1cb7d806091']
    if [(v.get('wayId'), v['highway']) for v in (lower, upper)] != [(519038387,'footway'), (519038371,'footway')]:
        raise ValueError('Check Qingyuan footway identity and access')
    a,b = lower['points'],upper['points']
    if a[-1] not in b or a[0]!=walk['path'][-7][:2]:
        raise ValueError('Qingyuan junction changed')
    k = b.index(a[-1])
    if k != 17 or b[0] != [1191.97,-4268.58]:
        raise ValueError('Check the upper fork and turnaround against the source')
    p,s = stations(a+b[:k][::-1])
    old = np.array(walk['path'][-1][:2])
    if np.linalg.norm(old-[np.interp(220,s,col) for col in p.T]) > .02:
        raise ValueError('Qingyuan trial junction drift')
    start = walk['breaks'][3]
    path = walk['path'] + [[x,z,round(start+d,4)] for (x,z),d in zip(p,s) if d>220]
    stops = walk['breaks']+[round(start+610,4),round(start+s[len(a)-1],4),path[-1][-1]]
    return p,s,path,stops


def blur(h, sigma):
    return cv2.GaussianBlur(h[None,:],(0,1),sigma,borderType=cv2.BORDER_REPLICATE)[0]


def road_profile(h, ds, cap):
    # Average the forward and backward envelopes. A long sustained grade
    # can redistribute rise on either side of a bend. Keep the endpoints.
    s = np.arange(len(h))*ds
    t = s*max(cap,abs(h[-1]-h[0])/s[-1]+.01)
    def lower(v):
        return np.minimum(np.minimum.accumulate(v-t)+t,
                          np.minimum.accumulate((v+t)[::-1])[::-1]-t)
    z = blur(h,(23 if cap < .25 else 12)/ds)
    y = .5*(lower(z)-lower(-z))
    y = np.clip(y,np.maximum(h[0]-t,h[-1]-t[-1]+t),np.minimum(h[0]+t,h[-1]+t[-1]-t))
    return blur(y,7/ds)


def refine(walk, files, repo, grid, x0, z0, wet,scene,water_checks,raw):
    ids = {'q5-c-cf3a84e3dadb04d1','q5-c-0af7d1cb7d806091'}
    # Profiles for review sites are scene targets, never surveyed grades.
    review = {969871980:('jn-r2-road-f7d22059fffc51bb',.275),
              804048641:('q5-c-a0e834a8e5d46dd1',.20),
              239191970:('q5-c-b3d4d10648d2a637',.158)}
    legs = {key for key,_,_ in UPPER+LOWER}
    ids.update(key for key,_ in review.values())
    roads, neighbours, lines = {}, [], []
    limits = {519038922:.235,1557723768:.225,1557723780:.445,1557723771:.40,
              519038371:.63,519038387:.59,519038381:.28,519038383:.265,469636431:.42,
              284010308:.23,284019959:.225,804048641:.205,239191970:.16,969871980:.31}
    for f in files:
        if not f.endswith('/corridors.json'):
            continue
        for r in json.loads((repo/f).read_text(encoding='utf-8-sig')):
            if not r.get('bridge') and not r.get('tunnel'):
                limit = limits.get(r.get('wayId'),.46 if r['highway'] in ('footway','path','steps') else .242)
                lines.append((r['points'],limit))
            if r['id'] in ids or r.get('wayId') in legs:
                roads[r['id']] = r
            elif not r.get('bridge') and not r.get('tunnel'):
                neighbours.append(r['points'])
    lines.sort(key=lambda t:-t[1])
    patch = walk['patches']
    dz = np.frombuffer(zlib.decompress(base64.b64decode(patch['delta'])),'<i2').reshape(-1,26,26)
    edits = {tuple(k):v.copy() for k,v in zip(patch['origins'],dz)}
    def base(x,z):
        u,v = (x-x0)/25,(z-z0)/25
        i,j = np.floor(u).astype(int),np.floor(v).astype(int)
        a,b = u-i,v-j
        return np.where(a+b<=1,grid[j,i]*(1-a-b)+grid[j,i+1]*a+grid[j+1,i]*b,
                        grid[j+1,i+1]*(a+b-1)+grid[j+1,i]*(1-a)+grid[j,i+1]*(1-b))

    def shape(p,s,cap=None,way=None,section='original'):
        trail = cap is None
        d = np.linspace(0,s[-1],int(np.ceil(s[-1]))+1)
        x,z = (np.interp(d,s,v) for v in p.T)
        h = base(x,z)
        if trail:
            profile = blur(h,11)
            # The descending branch is separate. Keep the upper turnaround
            # and the common three-way junction on their local elevations.
            for k in ([23,len(s)-1] if section=='original' else [0,len(s)-1]):
                profile += (base(*p[k])-np.interp(s[k],d,profile))*np.exp(-((d-s[k])/18)**2)
            start,end = (220 if section=='original' else (74 if section=='statue' else 0)),s[-1]
            flat,fade = 3.,13.
        else:
            # Limit the edits to the neighbourhood of actual steep cuts.
            high = d[:-1][np.abs(np.diff(h)/d[1])>cap]
            if not len(high):
                return
            start,end = max(0,high.min()-185),min(d[-1],high.max()+185)
            profile = road_profile(h,d[1],cap)
            # Longitudinal trend across the old 60 m spike, not a claim
            # about asphalt. Two independent 120 m estimates in Yingdu
            # converge at +5%. Tuling signs disagree: spread rise over 300 m.
            if way==239191970 and abs(s[-1]-1119.21)<1:
                w = ease((185-np.abs(d-586.78))/110)
                profile += w*(np.interp(586.78,d,h)+.050*(d-586.78)-profile)
            elif way==804048641 and abs(s[-1]-2013.38)<1:
                w = ease((220-np.abs(d-1743.3))/120)
                # On both 240 m baselines the road climbs about 8–10%.
                # Retain the crest but avoid forcing the short-window sign.
                broad = blur(profile,75/d[1])
                anchor = np.interp(1743.3,d,broad)
                local = d-1743.3
                target = anchor+.095*local-4.3*np.tanh(local/48)
                profile += w*(target-profile)
            flat,fade = 5.,23.
        roi = p[(s>=start-100)&(s<=end+100)]
        if len(roi)<2:
            return
        lo = np.floor((roi.min(0)-65)/25).astype(int)*25
        hi = np.ceil((roi.max(0)+65)/25).astype(int)*25
        X,Z = np.meshgrid(np.arange(lo[0],hi[0]+1),np.arange(lo[1],hi[1]+1))
        H = base(X,Z)
        def area(x,z):
            return (slice(z-lo[1],z-lo[1]+26),slice(x-lo[0],x-lo[0]+26))
        for (x,z),values in edits.items():
            if lo[0]<=x<hi[0] and lo[1]<=z<hi[1]:
                k=area(x,z)
                H[k]=base(X[k],Z[k])+values*.001
        distance = np.full(H.shape,1e9)
        station = np.zeros_like(distance)
        for (x,z),(u,v),a,b in zip(p,p[1:],s,s[1:]):
            top,left = np.floor([min(z,v),min(x,u)]).astype(int)-42-lo[::-1]
            bottom,right = np.ceil([max(z,v),max(x,u)]).astype(int)+43-lo[::-1]
            if bottom<=0 or right<=0:
                continue
            k = (slice(max(0,top),bottom),slice(max(0,left),right))
            dx,dz = (u-x)/(b-a),(v-z)/(b-a)
            t = np.clip((X[k]-x)*dx+(Z[k]-z)*dz,0,b-a)
            r = np.hypot(X[k]-x-t*dx,Z[k]-z-t*dz)
            take = r<distance[k]
            distance[k][take]=r[take]
            station[k][take]=a+t[take]
        target = np.interp(station,d,profile)
        # Smooth the nearest-segment transition through tight switchbacks.
        target = cv2.GaussianBlur(target,(0,0),1.15 if trail else 1.35)
        if not trail:
            # Correct the gradient of each half cell near a corner, where
            # projection onto either arm of a hairpin can make a sharp lip.
            j,i = np.nonzero((distance<3)&(station>start+10)&(station<end-10))
            n = H.shape[1]
            tri = (j*n+i)[:,None]+np.array([0,1,n])
            tri = np.vstack((tri, (j*n+i)[:,None]+np.array([n+1,n,1])))
            for _ in range(64):
                y = target.flat[tri]
                slope = y[:,1:]-y[:,:1]
                r = np.linalg.norm(slope,axis=1)
                h = slope*np.maximum(0,1-cap/np.maximum(.01,r))[:,None]
                np.add.at(target.ravel(),tri,.10*np.column_stack([h.sum(1),-h]))
        mix = (1-ease((distance-flat)/fade))*ease((station-start)/(26 if trail else 65))
        if section!='original':
            mix *= ease((end-station)/35)
        if not trail:
            mix *= ease((end-station)/65)
        else:
            # Keep the existing grade across minor side trails, including
            # the western branch just below the shared three-way junction.
            for points in neighbours:
                for u,v in [points[0],points[-1]]:
                    i,j = np.rint([u,v]).astype(int)-lo
                    if 0<=i<H.shape[1] and 0<=j<H.shape[0] and distance[j,i]<2:
                        mix *= ease((np.abs(station-station[j,i])-10)/28)
        mix[wet[((Z-z0+12)//25),((X-x0+12)//25)]!=0] = 0
        H += mix*(target-H)
        # A side path can cross a cut or fill obliquely. Relax the entire
        # shoulder there, without moving the main pavement or the outer seam.
        mask = np.zeros(H.shape,np.uint8)
        for points in ([] if trail else neighbours):
            if (all(x<lo[0] for x,z in points) or all(x>hi[0] for x,z in points) or
                all(z<lo[1] for x,z in points) or all(z>hi[1] for x,z in points)):
                continue
            line = [np.rint(np.array(points)-lo).astype('i4')]
            centre = cv2.polylines(np.zeros_like(mask),line,False,1,1)
            if (mix[centre>0]>.05).any():
                cv2.polylines(mask,line,False,1,7)
        safe = (distance<flat+fade+14)&(station>start+5)&(station<end-5)
        safe &= (wet[((Z-z0+12)//25),((X-x0+12)//25)]==0)
        safe &= (distance>(2.3 if trail else 3.5))
        j,i = np.nonzero(mask[:-1,:-1] & (distance[:-1,:-1]<flat+fade+6))
        if len(j):
            n = H.shape[1]
            tri = np.vstack([(j*n+i)[:,None]+np.array(t) for t in [(0,1,n),(n+1,n,1)]])
            saved = H.copy()
            free = safe.ravel()
            for _ in range(640):
                y = H.flat[tri]
                gradient = y[:,1:]-y[:,:1]
                r = np.linalg.norm(gradient,axis=1)
                excess = gradient*np.maximum(0,1-.405/np.maximum(.01,r))[:,None]
                step = np.column_stack([excess.sum(1),-excess])*free[tri]
                np.add.at(H.ravel(),tri,.11*step)
            weight = cv2.GaussianBlur(mask.astype('f4'),(15,15),2.25)
            H[:] = saved+(H-saved)*np.minimum(1,weight*1.15)
        changed = (mix>0)|(safe&cv2.dilate(mask,np.ones((3,3),'u1')))
        prior = H.copy()
        if way!=239191970:  # no intersecting road near the Yingdu bend
            smooth_junctions(H,lo,lines,wet,x0,z0)
        changed = changed | (np.abs(H-prior)>.000001)
        if np.any(changed[[0,-1]]) or np.any(changed[:,[0,-1]]):
            raise ValueError('Extend the local fitting window')
        for x in range(lo[0],hi[0],25):
            for z in range(lo[1],hi[1],25):
                k=area(x,z)
                if not np.any(changed[k]):
                    continue
                change = np.rint((H[k]-base(X[k],Z[k]))*1000)
                if np.max(np.abs(change))>32000:
                    raise ValueError(('Local correction out of range',x,z))
                edits[x,z]=change.astype('<i2')
    p,s,path,stops = path_extension(walk,roads)
    shape(p,s)
    poi = next(repo/f for f in files if f.endswith('/fz/places.json'))
    path,stops,branch,top,apron = walks(list(roads.values()),poi,path,stops,scene)
    shape(*stations(top),section='summit')
    shape(*stations([pt[:2] for pt in apron]),section='statue')
    # Final scenic link. Reuse GLO-30 high ground locally, with a level
    # stopping area. The road and the last 8 m of its verifiable edge stay put.
    px,pz=branch['peak']
    peak_y=float(base(px,pz))
    # GLO-30 N24E118 interpolated at the saved WGS84 point. The input
    # tile hashes are pinned by terrain-controls.json, not an absolute datum
    # inferred from a tourist guide. Only blend the missing summit relief.
    target=peak_y+np.clip(492.21-peak_y,0,2.35)
    if not 476<target<507:
        raise ValueError('Check summit reference')
    for x in range(int((px-78)//25)*25,int((px+78)//25)*25+1,25):
        for z in range(int((pz-78)//25)*25,int((pz+78)//25)*25+1,25):
            X,Z=np.meshgrid(x+np.arange(26),z+np.arange(26))
            R=np.hypot(X-px,Z-pz)
            w=ease((67-R)/56)
            if not w.any():
                continue
            old=edits.get((x,z),np.zeros_like(X))
            y=base(X,Z)+old*.001
            h=y+w*(target-peak_y)
            h+=ease((16-R)/11)*(target-h)
            edits[x,z]=np.rint((h-base(X,Z))*1000).astype('<i2')
    for way,(key,cap) in review.items():
        r = roads.get(key)
        if not r or r.get('bridge') or r.get('tunnel') or r.get('highway')!=('residential' if way==239191970 else 'unclassified'):
            continue
        if r.get('wayId')==way or way in r.get('sourceWayIds',[]):
            shape(*stations(r['points']),cap,way)
    # The old county model is rigid. Its base and the gate must use one
    # surface, including the 25 m long rail and both sides of the portal.
    sx,sz,_ = apron[0]
    zc = sz-14
    terrace = base(sx,zc)
    for x in range(int((sx-85)//25)*25,int((sx+85)//25)*25+1,25):
        for z in range(int((zc-85)//25)*25,int((zc+85)//25)*25+1,25):
            X,Z = np.meshgrid(x+np.arange(26),z+np.arange(26))
            w = ease(1-np.maximum(np.abs(X-sx)-29,np.abs(Z-zc-3)-24)/45)
            if not w.any():
                continue
            old = edits.get((x,z),np.zeros_like(X))
            y = base(X,Z)+old*.001
            edits[x,z] = np.rint(old+w*(terrace-y)*1000).astype('<i2')
    benches=fit_benches(edits,scene,base,lines,repo,wet,x0,z0)
    from terrain_spurs import restore_spurs
    restore_spurs(edits,base,repo/'v0.5',scene,raw,wet,x0,z0,lines)
    from terrain_banks import refine_edges
    refine_edges(edits,base,repo/'v0.5',scene,lines,water_checks,benches)
    from terrain_sheets import build as build_water
    sheets = build_water(repo/'v0.5',base,edits,water_checks)
    packed = base64.b64encode(zlib.compress(np.stack(list(edits.values())).tobytes(),7)).decode('ascii')
    return dict(origins=list(edits),delta=packed,sheets=sheets),path,stops,branch,benches
