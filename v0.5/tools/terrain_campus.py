"""Apply a surveyed-source footprint only to an unchanged legacy rectangle."""
import json
from pathlib import Path

import cv2
import numpy as np

from terrain_water import layers


def on_edge(point,ring):
    start=np.array(ring,float)
    v=np.roll(start,-1,axis=0)-start
    t=np.clip(((point-start)*v).sum(axis=1)/np.maximum(1e-9,(v*v).sum(axis=1)),0.,1.)
    closest=start+t[:,None]*v
    return closest[np.linalg.norm(closest-point,axis=1).argmin()]


def intersects(a,b):
    if any(cv2.pointPolygonTest(a,tuple(p),False)>=0 for p in b):
        return True
    if any(cv2.pointPolygonTest(b,tuple(p),False)>=0 for p in a):
        return True
    def side(r,p):
        u=(np.roll(r,-1,axis=0)-r)[:,None,:]
        v=p-r[:,None,:]
        return u[:,:,0]*v[:,:,1]-u[:,:,1]*v[:,:,0]
    def straddles(r,p):
        d=side(r,p)
        return d*np.roll(d,-1,axis=1)<0
    return bool((straddles(a,b)&straddles(b,a).T).any())


def school(root,scene,benches,gates):
    record=json.loads(Path(__file__).with_name('terrain-survey.json').read_text(encoding='utf8'))['school']
    # The legacy box was generated with the opposite sign on the plan angle.
    # Join by corners and original access, not by a bare mutable array index.
    found=[b for b in scene['buildings'] if b['ring']==record['former']]
    if len(found)!=1:
        return None
    building=found[0]
    k=building['id']
    links=json.loads((root/'expansion/world/buildingLinks.json').read_text(encoding='utf8'))
    old=next((r for r in links if r['id']==k),None)
    if not old or old['path']!=record['road']['path'] or old['roadId']!=record['road']['roadId']:
        return None
    if not k.startswith('base-lot:'):
        return None
    lots=json.loads((root/'../v0.3/expansion/geo/base.json').read_text(encoding='utf8'))['lots']
    idx=int(k.split(':')[-1])
    if not 0<=idx<len(lots) or lots[idx][:5]!=[8138.43,5066.23,211.7,90.2,.75867]:
        return None
    ring=record['ring']
    hull=np.array(ring,'f4')
    low,high=hull.min(0)-2,hull.max(0)+2
    def local(poly):
        p=np.asarray(poly,'f4')
        return np.all(p.max(0)>=low) and np.all(p.min(0)<=high)
    start=np.asarray(old['path'][0])
    edge=on_edge(start,ring)
    outward=start-edge
    distance=np.linalg.norm(outward)
    if distance<=1.36:
        raise ValueError('No safe approach outside '+k)
    doorway=np.round(edge+outward*1.36/distance,5).tolist()
    # The optional 1.5 m stone strip joins the wall to the old approach.
    # Keep both edges off dry obstructions and the complete water polygon.
    normal=outward[::-1]*[1,-1]*(.75/distance)
    sill=np.round(edge+outward*.035/distance,5)
    approach=np.array([sill+normal,sill-normal,start-normal,start+normal],'f4')
    low=np.minimum(low,approach.min(0)-1)
    high=np.maximum(high,approach.max(0)+1)
    def touches(other):
        return intersects(hull,other) or intersects(approach,other)
    for b in scene['buildings']:
        if b['id']!=k and local(b['ring']) and touches(np.asarray(b['ring'],'f4')):
            raise ValueError('Building changed beside the east campus. Recheck '+k+' and '+b['id'])
    pond=False
    for body in layers(root):
        outer=np.asarray(body[0],'f4')
        if np.min(np.linalg.norm(outer-record['pondAnchor'],axis=1))<.5:
            pond=True
        if local(outer) and touches(outer):
            raise ValueError('Shoreline moved into '+k+'; refresh the campus footprint')
    if not pond:
        return None
    for road in scene['roads']:
        if not local(road['points']):
            continue
        for p,q in zip(road['points'],road['points'][1:]):
            if not local([p,q]):
                continue
            for pt in np.linspace(p,q,2+int(np.linalg.norm(np.subtract(q,p)))):
                if cv2.pointPolygonTest(hull,tuple(pt),True)>-road['width']*.5:
                    raise ValueError('Road moved into the east campus. Recheck '+road['id'])
    # Extend the current approach across the dry courtyard to a point clear
    # of the wall. This is a game entrance, not a surveyed architectural door.
    path=[doorway,*old['path']]
    for plot in benches:
        if plot[0]==k:
            plot[1]=ring
            break
    else:
        benches.append([k,ring])
    gates[k]=doorway
    print('Campus source:',record['source'],k,len(ring),'corners')
    return dict(id=k,lot=lots[idx],former=record['former'],ring=ring,path=path,sill=sill.tolist(),
                source=record['source'],pond=record['pond'])
