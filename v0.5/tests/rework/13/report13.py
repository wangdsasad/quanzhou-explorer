"""Join fixed, unmodified target ids to the measured trips and published link identities."""
import csv,json,hashlib,math
from pathlib import Path
here=Path(__file__).resolve().parent
root=here.parents[2]
def read(path):return json.loads((root/path).read_text(encoding='utf-8-sig'))
def digest(path):return hashlib.sha256((root/path).read_bytes()).hexdigest()
remaining='验收/主路返工/基线/remaining.json'
baseline=[r for r in read(remaining) if r['reason'] in ('附近缺少已核实的短连接','尚无通过实走的连续路线')]
results=read(here/'formal13.json')
assert results['production'] and not results['stagedDeck']
assert results['summary']==dict(links=39,failedLinks=0,doors=2,targets=57,passed=57)
actual={r['id']:r for r in read('src/roadRouterLinks.json')}
published=read('tests/rework/links13.json')
assert all(actual[r['id']]==r for r in published)
targets={key:r for r in published for key in r['streetIds']}
assert len(targets)==sum(len(x['streetIds']) for x in published)==len(baseline)==57
assert set(targets)=={r['id'] for r in baseline}
paths={r['id']:r for r in results['link']}
measured={r['id']:r for r in results['street']}
doors={r['id']:r for r in read('tests/rework/doors13.json')}
arc=read('expansion/world/arcade13.json')
assert digest('expansion/world/arcade13.json')==digest(here/'arcade13.json')
rows=[]
for b in baseline:
    r=measured[b['id']]
    route=targets[b['id']]
    local=paths[route['id']]
    assert r['entry']==b['entry'] and local['ok'] and r['ok']
    rows.append([b['id'],b['town'],b['reason'],*r['entry'],route['id'],
                 '推估步桥' if route.get('separated') else '推估陆路',
                 round(local['metres'],3),local['steps'],round(r['trip']['metres'],2),r['trip']['steps'],
                 round(r['reverse']['metres'],2),r['reverse']['steps'],'通过'])
for row in results['doors']:
    face=next(a for a in arc['doorFaces'] if a['id']==row['id'])
    path=doors[row['id']]['path']
    assert row['overhead'] and row['toRoad']['ok'] and row['front']['ok'] and row['reverse']['ok']
    assert face['door']==path[0] and abs(math.dist(path[0],face['anchor'])-1.2)<1e-5
    rows.append([row['id'],'鲤城区','共墙体围合',*path[0],doors[row['id']]['roadId'],'推估共墙门廊',
                 round(row['check']['metres'],3),row['check']['steps'],round(row['toRoad']['metres'],2),
                 row['toRoad']['steps'],round(row['reverse']['metres'],2),row['reverse']['steps'],'通过'])
with (here/'逐项通行.csv').open('w',encoding='utf-8-sig',newline='') as fp:
    w=csv.writer(fp)
    w.writerow(['原ID','地区','原原因','入口X','入口Z','接路ID','类型','接线米数','接线采样','钟楼去程米数','去程采样','返程米数','返程采样','结果'])
    w.writerows(rows)
files=[remaining,'tests/rework/doors13.json','tests/rework/links13.json','tests/rework/layers13.json',
       'expansion/world/arcade13.json','tests/rework/13/formal13.json','tests/rework/13/逐项通行.csv']
report={'summary':results['summary'],'connectionsMetres':round(sum(row['metres'] for row in paths.values()),3),
        'localProbes':sum(row['steps'] for row in paths.values())+sum(d['check']['steps'] for d in results['doors']),
        'twoWayProbes':sum(r[10]+r[12] for r in rows),'physicalFiles':results['hashes'],'sha256':{k:digest(k) for k in files}}
(here/'manifest13.json').write_text(json.dumps(report,ensure_ascii=False,indent=1)+'\n',encoding='utf8')
print(report)
