from search import *
for g,h in [(489,491),(489,488),(488,-1),(488,491),(488,489),(489,492),(489,-1),(76,75),(453,452),(337,-1),(527,-1)]:
    l=close(g,h)
    print(g,h,list(l.coords),round(l.length,1),'wet',spans(l,wet,1),'ban',spans(l,blocked,.8),'walls',spans(l,build,1))
    if g in [488,489]:
        for j in blocked.query(l,predicate='dwithin',distance=4):
            w,k,b,v=raw['denied'][j];print(' ',j,w,v[0],v[-1])
for g in [488,489,491,492,490]:
 print(g,[list(s.coords) for s in group(g)[:5]])
