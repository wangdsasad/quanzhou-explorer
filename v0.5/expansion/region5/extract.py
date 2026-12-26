"""Replay the GIS extraction in a private staging directory. Default mode is a byte-for-byte audit."""
from pathlib import Path
import argparse,os,subprocess,sys,tempfile,json,shutil
from collections import Counter

ROOT=Path(__file__).resolve().parent
OUTPUTS=('base','towns','ways','parcels','streams','roadMeta','coastalWater',
         'settlements','sources11','coverage11','ruralEvidence','ways.sample')

def run():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--publish',action='store_true',help='Replace group 11 JSON only after all source checks pass.')
    args=parser.parse_args()
    with tempfile.TemporaryDirectory(prefix='.gis11-',dir=ROOT) as stage:
        work=Path(stage)
        shutil.copyfile(ROOT/'villageDirectory.json',work/'villageDirectory.json')
        env={**os.environ,'GIS11_STAGE':stage,'PYTHONDONTWRITEBYTECODE':'1'}
        subprocess.run([sys.executable,'-X','utf8',str(ROOT/'scan.py')],check=True,env=env)
        pipeline="""
from limits import build
from ground import build_base,sea,serialize,region,save
from settlements import supplement
from verify11 import check
build()
build_base()
save('coastalWater.json',serialize([sea(region)],.08))
supplement()
check()
"""
        subprocess.run([sys.executable,'-X','utf8','-c',pipeline],check=True,cwd=ROOT,env=env)
        sample=[];counts=Counter()
        for rec in json.loads((work/'ways.json').read_text('utf8')):
            t=rec['town']
            if rec['walkable'] and not rec['bridge'] and not rec['tunnel'] and counts[t]<3:
                sample.append(rec);counts[t]+=1
        assert len(counts)==72
        (work/'ways.sample.json').write_text(json.dumps(sample,ensure_ascii=False,separators=(',',':')),encoding='utf8')
        changed=[]
        for name in OUTPUTS:
            p=work/(name+'.json')
            dst=ROOT/p.name
            if dst.is_file() and p.read_bytes()==dst.read_bytes():continue
            changed.append(p.name)
            if args.publish:p.replace(dst)
        print('Published' if args.publish else 'Differences',changed)
        if changed and not args.publish:raise SystemExit(1)
if __name__=='__main__':run()
