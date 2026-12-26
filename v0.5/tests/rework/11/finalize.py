from diagnosis import *
def profile(g,span):
 # The previous west ramp of 666 overlapped the original Luocheng approach.
 # Keep the plateau's west end at chainage 61.4 m and both slopes below 0.35.
 start,end=map(lambda v:round(v,4),span)
 if g==579:
  # Keep the south ramp off the old Luoyang street at chainage 83.5 m.
  assert abs(start-3.2)<1e-5 and abs(end-89.2)<1e-5
  return start,81,17
 if g==666:
  assert abs(start-3.2)<1e-5 and abs(end-85.4)<1e-5
  return start,80.4,19
 return start,end,24
def make():
 opts=read('options');links=read('currentPass');layers=[];audit=[]
 for key,choices in opts.items():
  g=int(key);selected=None
  for n,(score,path,span) in enumerate(choices):
   if g==262 and n!=11:continue
   l=LineString(path)
   hits=analyse(l)
   if bool(span)!=bool(hits):continue
   if len(blocked.query(l,predicate='intersects')):continue
   if span:
    start,end,ramp=profile(g,span)
    if start<.15 or end>l.length-.15 or end-start<=2*ramp or 5.8/ramp>.35:continue
    deck=substring(l,start,end)
    if len(banned.query(substring(l,0,start+ramp),predicate='intersects')) or len(banned.query(substring(l,end-ramp,l.length),predicate='intersects')):continue
    if any(deck.distance(substring(LineString(d['points']),d['start'],d['end']))<5 for d in layers):continue
   meta=footprint(g,path)
   if span:
    meta.update(separated=True,structureId=meta['id'],source='、'.join(iso[g]['towns'])+' · 在受限车道两侧干地设坡道，游戏推估人行天桥及接路步道，现实通行待核。')
    layers.append(dict(**meta,kind='overpass',start=start,end=end,rise=5.8,ramp=ramp))
   links.append(meta)
   audit.append(dict(g=g,id=meta['id'],choice=n,meters=l.length,traffic=hits,station=[start,end] if span else []))
   selected=n;break
  print(g,selected)
  if selected is None:raise RuntimeError(g)
 assert len(links)==55 and len({t for a in links for t in a['streetIds']})==149
 write('proposed',links);write('elevation',layers);write('stations',audit)
 if '--publish' in sys.argv:
  write('../layers11',layers);write('../links11',links)
if __name__=='__main__':make()

