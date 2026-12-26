import xml.etree.ElementTree as ET, math
from collections import Counter
osm=ET.parse('data/source/quanzhou-old-town.osm').getroot()
def xy(n): return round((float(n.get('lon'))-118.5865803)*101020,2),round((24.9153194-float(n.get('lat')))*110770,2)
def tags(n): return {k.get('k'):k.get('v') for k in n.findall('tag')}
nodes={n.get('id'):xy(n) for n in osm.findall('node')}
def near(p): return -850<p[0]<200 and -560<p[1]<490
ways=[(w.get('id'),tags(w),[nodes[n.get('ref')] for n in w.findall('nd') if n.get('ref') in nodes]) for w in osm.findall('way')]
ways=[v for v in ways if any(near(p) for p in v[2])]
if __name__=='__main__':
 print(len(ways),Counter(t.get('highway') for i,t,p in ways), Counter(t.get('building') for i,t,p in ways))
 for i,t,p in ways:
  if t.get('name') in ['西街','中山中路','钟楼','泉州钟楼','开元寺','东街','中山北路','仁寿塔','镇国塔'] or any(math.hypot(x,z)<12 for x,z in p):print(i,t,p)
 for i,t,p in ways:
  if any(-730<x<-405 and -320<z<0 for x,z in p) and t.get('name') and t.get('name') not in ['西街','开元寺']:print(i,t.get('name'),t.get('highway'),t.get('building'), p[0],p[-1])
