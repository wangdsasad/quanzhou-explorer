"""Repeat the release selection. Never bypass a live physical check or publish a snapshot."""
from hashlib import sha256
from refine13 import split,unique
from build13 import CACHE,HERE,read,export

def verify(folder,expected):
    for name,digest in expected.items():
        assert sha256((folder/name).read_bytes()).hexdigest()==digest,folder/name

src=CACHE/'frozen'
out=CACHE/'reconstructed'
selection=read(CACHE/'selection13.json')
verify(src,selection['candidate'])
failed={r['id']:r for r in selection['rows']}
skipped={b['id'] for b in selection['buildings']}
result=[];loss=[]
for c in read(src/'corridors.json'):
    bs=[b for b in c['buildings'] if b['id'] not in skipped]
    if c['id'] in failed:
        result.extend(split(c,failed.pop(c['id']),bs,selection['summary']['step'],loss))
    else:result.append({**c,'buildings':bs})
assert not failed
export(out,read(HERE/'towns.json'),unique(result),read(src/'footprints.json'))
verify(out,selection['release'])
print('Reconstructed all three data files byte for byte in',out)
