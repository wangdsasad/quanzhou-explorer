from guide import *
for g in [520,75,452,448]:
 print(g,[(r['branch'],r['town'],r['reason']) for r in others[g]][:2])
for g,h in [(438,-1),(439,438),(440,439),(501,500),(500,448),(519,520),(199,-1),(274,-1),(228,-1),(425,-1),(527,-1),(528,-1),(488,-1),(337,-1),(431,-1)]:
 m,ix=edge(g,h)
 print(g,h, list(m.coords),ix,'wet',str(m.intersection(unary_union(wet.geometries[wet.query(m)])))[:220])
