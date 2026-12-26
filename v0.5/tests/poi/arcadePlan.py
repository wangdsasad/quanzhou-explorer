"""Plan view of the independent three-dimensional passage test."""
import json
from pathlib import Path
from shapely.geometry import Polygon
out=Path(__file__).resolve().parent
load=lambda file:json.loads((out/file).read_text(encoding='utf8'))
plan=load('arcade/平面对照.json')['map']
data=load('arcade.json')
source=load('../../expansion/world/entranceFootprints.json')
shapes={i:Polygon(ring) for i,_,_,ring in source}
for i in (1542,1543):
    assert all(i==j or polygon.intersection(shapes[i]).area==0 for j,polygon in shapes.items())
svg=['<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="880" viewBox="0 0 1080 880"><rect width="1080" height="880" fill="#fcf8f1"/>']
def text(x,y,t,size=16,color='#192f3a',bold=400,anchor='start'):
    svg.append(f'<text x="{x}" y="{y}" font-family="Microsoft YaHei, sans-serif" font-size="{size}" font-weight="{bold}" text-anchor="{anchor}" fill="{color}">{t}</text>')
def xy(pt):return ((pt[0]+55)*18+18,(pt[1]-1729)*18+89)
def points(ring):return ' '.join('%.2f,%.2f'%xy(p) for p in ring)
text(44,46,'义全街相邻建筑的底层门廊试验',28,bold=700)
text(1030,43,'游戏推估 · 未纳入正式场景',18,'#963d28',600,'end')
svg.append('<defs><clipPath id="map"><rect x="36" y="82" width="751" height="660" rx="8"/></clipPath></defs><g clip-path="url(#map)">')
for j,p in shapes.items():
    if p.centroid.distance(shapes[1548])>32:continue
    color='#edd2b3' if j==1548 else '#fdc96e' if j in (1542,1543) else '#d5d7d4'
    svg.append(f'<polygon points="{points(p.exterior.coords)}" fill="{color}" stroke="#657476" stroke-width="1.6"/>')
for e in plan['roads'][:1]:
    svg.append(f'<polyline points="{points(e["points"])}" stroke="#91a0a1" stroke-width="108" fill="none"/>')
svg.append(f'<polygon points="{points(data["arch"])}" fill="#fbf6e7" stroke="#a86e4a" stroke-width="2"/>')
for i,link in enumerate(plan['links']):
    color=['#126654','#314b98'][i]
    svg.append(f'<polyline points="{points(link["path"])}" stroke="{color}" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>')
    for p in (link['path'][0],link['path'][-1]):
        x,y=xy(p);svg.append(f'<circle cx="{x}" cy="{y}" r="6" fill="{color}" stroke="white" stroke-width="2"/>')
for i in [1542,1543,1547,1554,1552]:
    pt=shapes[i].representative_point().coords[0]
    text(*xy(pt),i,18,bold=600,anchor='middle')
text(310,575,'1548',16,bold=600)
text(557,709,'base:571',20,'white',600)
svg.append('</g>')
text(815,133,'建筑关系',21,bold=700)
for i,t in enumerate(['1542 和 1543 分别与','1548 共墙 10.10 米、','6.92 米。','三个原始建筑 ID 保留。']):text(815,170+27*i,t)
text(815,332,'门廊断面',21,bold=700)
for i,t in enumerate(['净宽 2.64 米','梁下净高 3.10 米','上层轮廓不变','原楼高 7.20 米']):text(815,370+27*i,t)
text(815,530,'步行复核',21,bold=700)
text(815,572,'1542   /   20.69 米',18,'#126654',600)
text(815,609,'1543   /   25.76 米',18,'#314b98',600)
text(815,656,'每 0.05 米复核一次')
text(815,683,'938 点均可通行')
text(36,792,'浅色区域表示 1548 底层的拟建通道。彩色线从两栋楼各自的墙外出发，穿过同一处临街门廊。',17)
text(36,827,'原始 OSM 轮廓能证实共墙关系。实地门洞、门址与通行权仍待核实。',16,'#586970')
(out/'arcade/平面对照.svg').write_text(''.join(svg)+'</svg>',encoding='utf8')
