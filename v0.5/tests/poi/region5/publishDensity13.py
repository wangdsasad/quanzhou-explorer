"""Publish only the physically verified additive batch on the locked baseline."""
from filterDensity13 import *
def digest(f):return hashlib.sha256(f.read_bytes()).hexdigest()
out=CACHE/'density'
audit=read(out/'auditDensity13.json')
cs=read(out/'corridors.json')
assert digest(out/'corridors.json')==audit['sha256'] and audit['physicallyVerified']
assert audit['blocked']==audit['failed']==audit['missing']==0
assert audit['unchanged']==32649 and audit['unchangedStreets']==11033
assert len(compare(cs,base()))==audit['added']
assert not deviations(cs)
assert read(out/'sources13.json')['doorTargets']==read(ROOT/'src/roadRouterTowns.json')
for f in LOCK:
    assert digest(HERE/f) in ({LOCK[f],audit['sha256']} if f=='corridors.json' else {LOCK[f]})
    if f!='corridors.json':assert digest(out/f)==LOCK[f]
assert '--release' in sys.argv
export(HERE,read(HERE/'towns.json'),cs,read(out/'footprints.json'),True)
assert all(digest(HERE/f)==digest(out/f) for f in LOCK)
files=[HERE/f for f in [*LOCK,'summary13.json','towns13.csv','towns.json']]
files+=[ROOT/'src/roadRouterTowns.json',ROOT/'src/roadRouterLinks.json',ROOT/'tests/router/staged.json',
        HERE.parent/'world/check5.mjs',ROOT/'src/county.ts',CACHE/'densePhysical.json',
        out/'auditDensity13.json',out/'browser13.json',out/'入口补密.csv']
save(HERE/'release13.json',dict(**audit,baseline=LOCK,files={str(f.relative_to(ROOT).as_posix()):digest(f) for f in files if f.exists()}))
print('published',audit['sha256'])
