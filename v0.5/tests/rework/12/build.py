from search import *
from assemble import assemble
plan=read('tests/rework/12/options')
via={519:520,528:527,535:536,439:438,440:439,490:489,489:488,76:75,500:448,501:500,453:452}
def roadPath(m,ix,expand):
    line=roads.geometries[ix]
    p,q=[line.project(Point(c)) for c in m.coords]
    s=1 if q>p else -1
    a=max(0,min(p-s*expand,line.length));b=max(0,min(q+s*expand,line.length))
    return substring(line,a,b)
def bestOver(g):
    a=group(g);ids,ids2=prim.query(a,predicate='dwithin',distance=280)
    options=[]
    for j,k in zip(ids,ids2):
        b=prim.geometries[k]
        for p in [a[j].interpolate(x,normalized=True) for x in [.08,.35,.65,.9]]:
            for q in [b.interpolate(x,normalized=True) for x in [.12,.5,.88]]:
                m=LineString([p,q])
                if not 90<m.length<200 or len(wet.query(m,predicate='dwithin',distance=1.2)) or len(build.query(m,predicate='dwithin',distance=1.4)):continue
                bans=spans(m,blocked,1.8)
                if bans and min(bans[0][0],m.length-bans[-1][1])>32:options.append((m.length+(bans[-1][1]-bans[0][0])*2,m,bans))
    _,m,bans=min(options,key=lambda t:t[0])
    return m,bans
si=read('expansion/region5/streams')
st=STRtree([LineString(r['points']) for r in si])
links=[];layers=[];ledger=[]
for g,rs in groups.items():
    h=via.get(g,-1)
    key=f'{g}/{h}'
    m,indices=edge(g,h)
    kind='footbridge';kwargs={};way=None
    if indices:
        ix=indices[0]
        m=roadPath(m,ix,5.1 if g!=425 else 1.2)
        way=rs[0].get('wayId') if corrs.get(rs[0]['id'],{}).get('baseIndex')==ix else None
        kwargs={'roadId':'base:'+str(ix)}
        if way:kwargs['wayId']=way
        if g==425:
            kind='underAqueduct'
            kwargs['aqueduct']=dict(points=[[6340.77285,-16937.41977],[6382.58503,-16906.79187]],width=1.8,baseY=5.8,waterY=6.4,wayId=360003093)
    elif g==488:
        kind='overpass';original,_=bestOver(g)
        # Keep both original connections. A parallel deck 7.5 m south
        # clears both 6 m streets and the original northern doorstep.
        elbows=[(original.interpolate(s).x,original.interpolate(s).y+7.5) for s in (6,113)]
        m=LineString([original.coords[0],*elbows,original.coords[-1]])
        bans=spans(m,blocked,1.8)
        assert bans and min(bans[0][0]-29-m.project(Point(elbows[0])),m.project(Point(elbows[1]))-bans[-1][1]-29)>0
        assert not len(wet.query(m,predicate='dwithin',distance=1.2)) and not len(build.query(m,predicate='dwithin',distance=1.25))
    elif key in plan:m=LineString(plan[key]['points'])
    elif g!=489:raise Exception(key)
    ws=spans(m,wet,.04)
    ban=spans(m,blocked,.24);walls=spans(m,build,.95)
    salt=rs[0]['branch'];id_='network:rw12-'+str(salt)
    details='沿既有道路轴线' if indices else '按已映射道路和地形接续'
    if way:details+='（OSM '+str(way)+'）'
    streams=[dict(wayId=si[j]['wayId'],waterway=si[j]['waterway']) for j in st.query(m,predicate='intersects')]
    if streams:kwargs['waterWays']=streams
    if kind=='underAqueduct':desc='水道 360003093 标注 bridge=aqueduct、layer=1，游戏推估上槽下路，净空待核'
    elif kind=='overpass':desc='跨越隔离车道的游戏推估人行天桥'
    elif ws:
        desc='原轴沿岸游戏推估栈桥' if sea.intersects(m) else '游戏推估过水步桥'
        if g==332:desc+='，梧垵溪 328910076 为 canal，仅按连续道路线低置信推估'
    else:desc='游戏推估同岸步道'
    source=rs[0]['town']+' · '+details+'，'+desc+'，现实结构与通行待核。'
    r=dict(id=id_,width=8 if kind=='underAqueduct' else 2.2 if kind=='overpass' else 1.9 if ws else 1.6,points=list(m.coords),source=source,streetIds=[q['id'] for q in rs])
    l=[]
    if kind=='underAqueduct':l=[(0,m.length,0,0)]
    elif kind=='overpass':l=[(bans[0][0]-29,bans[-1][1]+29,5.8,28)]
    elif ws:
        for p,q in ws:
            lo=max(0,p-4.8);hi=min(m.length,q+4.8)
            if l and lo<l[-1][1]+1:
                lo=l.pop()[0]
            ramp=min(4.3,(hi-lo)/2-.05,p-lo,hi-q)
            l.append((lo,hi,min(.82,ramp*.2),ramp))
    if l:
        r.update(separated=True,structureId=id_)
        for lo,hi,rise,ramp in l:layers.append(dict(**r,kind=kind,start=lo,end=hi,rise=rise,ramp=ramp,**kwargs))
    links.append(r)
    ledger.append(dict(id=id_,g=g,h=h,branch=salt,osm=way,water=ws,denied=ban,buildings=walls,meters=m.length,targets=r['streetIds'],kind=kind if l else 'dry',deck=l))
    print(g,'to',h,'metres',round(m.length,2),kind if l else 'dry','wet',len(ws),'c',len(ban),'b',len(walls),[round(r[2],2) for r in l])
save('connections',ledger)
assert len(links)==35 and sum(len(r['streetIds']) for r in links)==49
save('../links12',links);save('../layers12',layers)
assemble()
