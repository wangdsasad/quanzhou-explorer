"""Apply the verified additive delta only to a byte-verified reconstructed baseline."""
from filterDensity13 import *
import gzip
release=read(HERE/'release13.json')
delta=CACHE/'frontages13.json.gz'
cs=base()
if '--archive' in sys.argv:
    verified=read(CACHE/'density/corridors.json')
    assert hashlib.sha256((CACHE/'density/corridors.json').read_bytes()).hexdigest()==release['sha256']
    assert len(compare(verified,cs))==release['added']
    patch={c['id']:c['buildings'][len(before['buildings']):] for before,c in zip(cs,verified)
           if len(c['buildings'])>len(before['buildings'])}
    delta.write_bytes(gzip.compress(json.dumps(patch,ensure_ascii=False,separators=(',',':')).encode(),mtime=0))
patch=json.loads(gzip.decompress(delta.read_bytes()))
for c in cs:c['buildings'].extend(patch.pop(c['id'],[]))
assert not patch and not deviations(cs)
write_draft(cs,'reconstructed2')
for f in LOCK:
    assert hashlib.sha256((CACHE/'reconstructed2'/f).read_bytes()).hexdigest()==release['files']['expansion/region5/'+f]
print('Second release reconstructed exactly. Road checks',len(routes()))
