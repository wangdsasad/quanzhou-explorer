"""Build a local-only field guide from west.json, the evidence log and gameplay captures."""
from pathlib import Path
import math,json,csv,markdown,re,html
root=Path(__file__).resolve().parent
d=json.loads((root/'../../public/west.json').read_text(encoding='utf8'))
pics={int(p.name[:2]):p.name for p in root.glob('[0-9][0-9]-*.jpg')}
C,S=math.cos(.15),math.sin(.15)
def uv(x,z):return x*C+z*S,z*C-x*S
def coords(p):return ' '.join(f'{u:.2f},{v:.2f}' for u,v in p)
def source(k):
 if k=='P01':return 'A、B、C、V2'
 n=int(k[1:])
 if k[0]=='E':return 'J、K、O、政 3' if n<=3 else 'D、V2'
 if k[0]=='N':
  return 'A、B、F、V2' if n<=5 else 'B、F、V2' if n==6 else 'G、H、OSM 8567225017' if n<=9 else 'A、V1、V3'
 return 'A–E、L、V5' if n<=4 else 'A、I、V1、V3' if n<=8 else 'OSM 8571358318' if n==9 else 'OSM 1582797705'
def shot(k):
 if k=='P01':return 12
 n=int(k[1:])
 if k[0]=='N':return 12 if n<=6 else 14 if n<10 else 16 if n==10 else 17
 if k[0]=='S':return 8 if n<=4 else 13 if n<=6 else 17
 return 18 if n<=3 else 11
roads=[];lots=[];faces=[];labels=[]
for road in d['roads']:
 points=[uv(*t) for t in road['p']]
 if not any(-154<x<74 and -51<y<56 for x,y in points):continue
 roads.append(f'<polyline points="{coords(points)}" fill="none" stroke="#fffdf4" stroke-width="{road["w"]}" stroke-linejoin="round" stroke-linecap="round"/>')
records={}
with (root/'立面坐标.csv').open('w',encoding='utf-8-sig',newline='') as handle:
 out=csv.writer(handle);out.writerow(['分段','地图类型','临街左端X','临街左端Z','临街右端X','临街右端Z','正面朝向角_北0顺时针','面宽米','主体高米_推算','廊退米_推算','立面分格数','平均分格米','进深米_示意','后部','位置与形制','依据编号'])
 for x,z,w,depth,a,k in d['houses']:
  if k<100:continue
  f=d['fronts'][k-100];code=f['code'];n=len(f['signs'])
  def pt(i,j):return (x+i*w*.5*math.cos(a)-j*depth*.5*math.sin(a),z+i*w*.5*math.sin(a)+j*depth*.5*math.cos(a))
  A,B=pt(-1,1),pt(1,1)
  pts=[uv(*p) for p in [A,B,pt(1,-1),pt(-1,-1)]]
  inferred=code in ['N10','N11','N12','S09','S10','S11','E04','E05','E06']
  rating='体量与分格推算' if inferred else '可辨构件，尺寸推算'
  bearing=round((180+math.degrees(a))%360,1)
  out.writerow([code,k,*map(lambda v:round(v,3),(*A,*B)),bearing,w,f['h'],f['inset'],n,round(w/n,3),depth,'未知',rating,source(code)])
  records[code]=dict(width=w,height=f['h'],recess=f['inset'],divisions=n,image=pics[shot(code)],source=source(code),rating=rating,bearing=bearing)
  color='#acb2a6' if inferred else '#cfa18a'
  lots.append(f'<polygon points="{coords(pts)}" fill="{color}" stroke="#f8f4ea" stroke-width=".23"/>')
  faces.append(f'<polyline points="{coords(pts[:2])}" stroke="{("#677b73" if inferred else "#9c3922")}" fill="none" stroke-width=".76"/>')
  if w>6 or code in ['N09','P01','S02']:
   u,v=uv(x,z);b=math.degrees(a-.15);b=(b+90)%180-90
   labels.append(f'<text transform="translate({u:.2f} {v:.2f}) rotate({b:.1f})" font-size="2.12" fill="#372e27" text-anchor="middle">{code}</text>')
svg='''<svg xmlns="http://www.w3.org/2000/svg" viewBox="-147 -42 211 84" aria-label="钟楼周边手工立面分段图，西在左，北略向左上"><rect x="-147" y="-42" width="211" height="84" fill="#eae5d9"/>'''+''.join(roads+lots+faces+labels)+'''
<g fill="#293e38" font-size="2.4" text-anchor="middle"><text x="-101" y="2.1">西　街</text><text x="31" y="6.6">东　街</text>
<text x="0" y="-33" transform="rotate(6 0 -33)">中山北路</text><text x="-3" y="36">中山中路</text>
<text x="-66" y="-30">北巷口</text><text x="-69" y="25">南巷口</text>
<text x="-136" y="-28" font-size="3.8">← 开元寺</text><text x="0" y="-4.1" font-weight="bold">钟楼</text>
<circle cx="0" cy="0" r="1.8" fill="#9c3922"/><path d="M-140 32h20" stroke="#293e38" stroke-width=".7"/><text x="-130" y="36">20 m</text>
<g transform="translate(-96,-31) rotate(-8.594)"><text x="0" y="-4.8">北</text><path d="M0 -4L-1.6 3L0 2L1.6 3Z"/></g></g></svg>'''
(root/'分段图.svg').write_text(svg,encoding='utf8')
md=(root/'建筑对照.md').read_text(encoding='utf-8-sig')
body=markdown.markdown(md,extensions=['tables','toc'])
body=re.sub('<h1[^>]*>.*?</h1>','',body)
body=body.replace('<table>','<div class="scroll"><table>').replace('</table>','</table></div>')
idx=iter(range(20))
body=re.sub(r'<h2(.*?)>',lambda m:'<h2 id="part'+str(next(idx))+'">',body)
tabs=''.join(f'<button type="button" data-id="{code}">{code}</button>' for code in records)
gallery=''.join(f'<a href="{pics[i]}"><img loading="lazy" width="1600" height="900" src="{pics[i]}" alt="{pics[i][3:-4]}"><span>{pics[i][:-4].replace("-","　")}</span></a>' for i in [1,2,3,4,5,6,8,10,9,11,12,13,14,15,16,17,18,19,20,7])
page="""<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>钟楼到西街 · 网上泉州建筑对照</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#faf7ef;color:#26372f;font:16px/1.82 "Microsoft YaHei",sans-serif}a{color:#8e3d28;text-underline-offset:.18em}header{background:#143c37;color:#fff9eb}
main,.wrap{max-width:1180px;width:92%;margin:auto}header .wrap{padding:36px 0 30px}h1,h2{font-family:STSong,SimSun,serif;line-height:1.3}h1{font-size:clamp(34px,5vw,58px);margin:10px 0 22px}h2{font-size:29px;border-top:2px solid #23473c;margin:48px 0 17px;padding-top:18px;scroll-margin-top:70px}strong{color:#883d26}
small{font-size:13px;letter-spacing:2px;color:#ccdecf}header a{display:inline-block;background:#ffdfad;color:#52331e;font-weight:bold;padding:9px 24px;text-decoration:none;border-radius:4px;margin-right:16px}nav{background:#f4eee1;position:sticky;top:0;z-index:1;border-bottom:1px solid #d9ceba}
nav .wrap,.scroll{overflow:auto}nav .wrap{display:flex;gap:22px;white-space:nowrap}nav a{color:#244a40;font-weight:bold;font-size:14px;text-decoration:none;padding:11px 0}img{display:block;width:100%;height:auto}figure{margin:24px 0}figcaption{font-size:14px;margin-top:8px}
#lots{display:flex;flex-wrap:wrap;gap:5px;margin:14px 0}button{cursor:pointer;border:1px solid #c1bbad;border-radius:3px;font-size:14px;background:transparent;color:#1e453f;padding:6px 10px}button[aria-pressed=true]{background:#953d28;color:white;border-color:#953d28}
.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:20px 14px}.grid a{text-decoration:none;font-size:14px;color:#314237}.grid span{display:block;padding:3px 0;border-bottom:1px solid #d5cbb8}
.viewer{display:grid;grid-template-columns:1.8fr 1fr;background:#eae6db;align-items:center}.viewer div{padding:24px}.viewer b{font-size:23px;color:#873820}.viewer p{margin:7px 0}
table{width:100%;border-collapse:collapse;font-size:15px;line-height:1.75;min-width:800px}
thead{background:#255149;color:#fff}td,th{text-align:left;padding:13px;vertical-align:top;border-bottom:1px solid #d7cfbe}td:first-child{font-weight:bold}tr:nth-child(even){background:#efebe1}th:first-child{min-width:100px}
li{margin:10px 0}code{font-size:14px;color:#7a3f30;overflow-wrap:anywhere}footer{margin-top:40px;padding:22px 0;border-top:1px solid #c8baaa}
@media(max-width:760px){.grid{grid-template-columns:repeat(2,1fr)}.viewer{display:block}.viewer div{padding:14px 20px}#map{min-width:780px}body{font-size:15px}header .wrap{padding:24px 0}nav .wrap{gap:16px}}
</style>
<header><div class="wrap"><small>网上泉州　/　v0.2　　建筑对照</small><h1>从钟楼走进西街</h1><a href="古城预览.html">进入古城　↗</a>按 F 骑行，按 M 查看地图</div></header>
<nav><div class="wrap"><a href="#atlas">街段图</a><a href="#shots">实机照片</a><a href="#part1">钟楼四面</a><a href="#part2">北侧</a><a href="#part3">南侧</a><a href="#part4">开元寺</a><a href="#part5">视频时间码</a><a href="#part6">历史与文保</a><a href="#part7">实景照片</a></div></nav>
<main><figure><img src="08-西街入口.jpg" alt="从东街向西望钟楼的实机画面"><figcaption>从东街向西望，左侧是西街南排，右侧是北排。页内展示的是游戏实机画面，取证原图可从下方索引打开。</figcaption></figure>
<h2 id="atlas">沿街立面与巷口</h2><div class="scroll"><img id="map" src="分段图.svg" alt="立面分段与道路"></div>
<figcaption>砖红表示可辨认立面构件，灰绿表示主要靠推算。图向随街道旋转。窄转角省略编号，可用下方按钮查看模型分段与附近机位。</figcaption>
<div id="lots">TABS</div><section class="viewer"><a id="open"><img id="preview" alt="对应路段的实机截图"></a><div id="record"></div></section>
<h2 id="shots">从钟楼出发的 20 张实机截图</h2><div class="grid">GALLERY</div>
<h2>取证范围与读表说明</h2>BODY
<footer>地图数据 © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> · ODbL 1.0　　<a href="建筑对照.md">查看文字版</a></footer></main>
<script>const records=RECORDS;function choose(id){for(const b of document.querySelectorAll('button'))b.setAttribute('aria-pressed',String(id===b.dataset.id));const r=records[id];document.querySelector('#preview').src=r.image;document.querySelector('#open').href=r.image;document.querySelector('#record').innerHTML='<b>'+id+'　'+r.image.slice(3,-4)+'</b><p>'+r.rating+'</p><p>面宽 '+r.width.toFixed(1)+' m　主体高 '+r.height.toFixed(1)+' m<br>分格 '+r.divisions+'　底层退入 '+r.recess.toFixed(2)+' m<br>朝向 '+r.bearing+'°（自北顺时针）</p><p>依据　'+r.source+'</p>'}
document.querySelectorAll('button').forEach(b=>b.onclick=()=>choose(b.dataset.id));choose('S05')</script></html>"""
page=page.replace('TABS',tabs).replace('GALLERY',gallery).replace('BODY',body).replace('RECORDS',json.dumps(records,ensure_ascii=False))
(root/'建筑对照.html').write_text(page,encoding='utf8')

