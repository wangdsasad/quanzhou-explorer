"""GeoFootprint sources. Keep intact mapped rings, including courtyards. No generated houses."""
from limits import *
def parcel_rows():
    found=[];seen=set()
    for typ,i,t,polys in A:
        b=t.get('building')
        if not b or b in ('no','roof','construction','ruins','demolished') or t.get('building:part')=='yes':continue
        for o,h in polys:
            for poly in parts(make_valid(Polygon(o,h))):
                if poly.area<4:continue
                p=poly.representative_point()
                candidates=sorted(tree.query(p,predicate='within'))
                if not candidates:continue
                j=candidates[0]
                ring=coords(poly.exterior)
                holes=[coords(h) for h in poly.interiors]
                if len(ring)<4 or any(len(r)<4 for r in holes):continue
                valid=Polygon(ring,holes)
                if not valid.is_valid or valid.area<4:continue
                key=valid.normalize().wkb
                if key in seen:continue
                seen.add(key)
                rect=valid.minimum_rotated_rectangle
                es=[(math.dist(a,b),math.atan2(a[1]-b[1],b[0]-a[0])) for a,b in pairwise(rect.exterior.coords)]
                w,yaw=max(es);d=min(es)[0]
                if d<1 or w>900:continue
                height=num(t.get('height'));levels=num(t.get('building:levels'))
                if 1<=height<=500:basis='height'
                elif .5<=levels<=120:height=levels*3.2;basis='levels'
                else:height=BUILDING_DEFAULTS.get(b,7.2);basis='building'
                found.append(dict(district=towns[j]['district'],town=towns[j]['town'],townBasis=registry[j]['townBasis'],buildingId=f'osm-{typ}-{i}',x=round(rect.centroid.x,2),z=round(rect.centroid.y,2),w=round(w,1),d=round(d,1),yaw=round(yaw,6),h=round(height,1),ring=ring,source=f'OpenStreetMap {typ}/{i}',building=b,heightBasis=basis,**({'innerRings':holes} if holes else {}),**{k:t[k] for k in ('name','building:levels','height','amenity','shop','historic') if k in t}))
    ids=Counter()
    for a in found:
        key=a['buildingId'];ids[key]+=1
        if ids[key]>1:a['buildingId']+=f"-{ids[key]}"
    save('parcels.json',found)
    print('parcels',len(found),Counter(v['town'] for v in found),flush=True)
if __name__=='__main__':parcel_rows()
