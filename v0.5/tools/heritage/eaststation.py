"""Quanzhou East, Dongyuan. Local u along the station front. Original
rail and platform alignments transferred from ways 1208415560, 1251038322,
1389272956..60. Retaining walls fit the terrain of this particular game."""
from craft import *
import ornament as art
from railway import curtain,portals
from harbours import place_plan
from math import ceil
origin=[18108.52,-1029.214]
deck=3.096
platform=deck+1.656

def eastern(key):
    for k,t in [('porcelain','e9e9df'),('fox','964432'),('terracotta','bc5b43'),('shale','7c7771'),('paleglass','91a9aa'),('shadowglass','324755'),('frame','b4b5ab'),('tilegray','9a9ea2'),('mortar','9c8370')]:
        material(k,t,.514 if k.endswith('glass') else .72,stone=('东站陶土板',t,412,.12) if k=='terracotta' and art.high else None)
    if key=='hall':building();return '福厦高铁泉州东站站房'
    if key=='deck':rails();return '泉州东站五线站场'
    if key in ('p1','p2'):
        a=key=='p1'
        canopy(a);return '泉州东站'+('侧式' if a else '岛式')+'站台雨棚'
    if key=='bridge':walkway();return '泉州东站跨线天桥'
    raise ValueError(key)

def roofline(x,v):
    u=abs(x/88.1)
    return 22.814+2.311*max(0,1-u*u)**2+1.676*u**6+.381*cos(v*.073)+.365*abs(v/39)**3

def roof():
    f=Facade(0,0)
    segment('候车大厅 · 双曲金属屋盖')
    n=88 if art.high else 44 if art.mid else 22
    m=14 if art.high else 7 if art.mid else 4
    def pt(s,t,l=0):
        x=(s-.5)*176.2
        v=(t-.5)*78.64+.79+1.529*t*(2*s-1)**4
        return f(x,v,roofline(x,v)+l)
    for l,tint in [(.027,'rib'),(-1.317,'porcelain')]:
        panel([[pt(i/n,j/m,l) for i in range(n+1)] for j in range(m+1)],tint,l>0)
    for side in [0,1]:
        for p in range(2):
            count=n if p==0 else m
            def edge(t,l=0):return pt(t,side,l) if p==0 else pt(side,t,l)
            for i in range(count):
                a=i/count;b=(i+1)/count
                panel([[edge(t,-1.326),edge(t,.031)] for t in [a,b]],'limestone',(side==1)^(p==0))
                for z,r,col in [(0,.105,'rib'),(-.931,.186,'marble'),(-1.337,.118,'zinc')]:
                    rod(edge(a,z),edge(b,z),r,col)
    if art.mid:
        segment('直立锁边与采光顶')
        for j in range(1,n):
            for i in range(m):
                a=pt(j/n,i/m,.076);b=pt(j/n,(i+1)/m,.076)
                rod(a,b,.069,'steel')
                if art.high:rod(a+ex*.987,b+ex*.987,.044,'frame')
        for k in [-2,-1,0,1,2]:
            for r in [-1,1]:
                cx=k*19.482;v0=13.757*r
                def at(x,v,d):return f(cx+x,v0+v,roofline(cx+x,v+v0)+d)
                for j in range(8):
                    a,b=j*2.56-10.24,(j+1)*2.56-10.24
                    for q in [-1,1]:
                        panel([[at(x,v,h) for x,h in [(q*1.783,.179),(0,.651)]] for v in [a,b]],'rooflight',q<0)
                        rod(at(q*1.783,a,.218),at(q*1.783,b,.218),.166,'rib')
                        rod(at(q*1.783,a,.175),at(0,a,.681),.119,'marble')
                    rod(at(0,a,.648),at(0,b,.648),.121,'limestone')

def building():
    f=Facade(0,0)
    floor=.707
    parts=[[0,-2.86,174.262,70.688,0,21.54]]
    heads=[[0,0,175.913,78.933,0,24.996]]
    walks=[[0,32.22,40.429,174.703,floor,floor],[0,40.403,48.781,53.426,floor,-1.14]]
    segment('站前基座 · 一级落客平台与踏步')
    f.block(0,-.629,-1.008,174.753,82.177,3.396,'ashlar')
    f.block(0,36.354,.529,174.605,8.162,.354,'slab')
    for i in range(11):
        v=40.423+(i+.5)*.756
        top=floor-(i+.5)*1.847/11
        f.block(0,v,(top-3.142)/2,53.463,.763,top+3.142,'ashlar')
        f.block(0,v+.008,top-.072,53.536,.796,.146,'marble' if i%3==0 else 'clad')
        if art.high:
            for k in range(-7,8):f.block(k*3.383,v,top-.007,.025,.759,.021,'zinc')
    for j in [-3,-2,-1,1,2,3]:
        x=j*8.852
        for z in [.354,.939]:f.line((x,40.383,floor+z),(x,48.771,-1.14+z),.048,'steel',7)
        parts.append([x,44.563,.12,8.344,0,1.763])
        for i in range(6):
            t=i*.2
            f.line((x,40.51+t*8.176,floor-1.847*t),(x,40.51+t*8.176,floor-1.847*t+.968),.048,'brushed',8)
    if art.high:
        for i in range(73):
            x=(i-36)*2.381
            for j in range(4):f.block(x,33.564+j*1.923,floor-.014,2.36,1.899,.036,'ashlar' if (i+j)%5 else 'slab')
        for k in [34.258,38.961]:f.block(0,k,floor+.018,173.115,.183,.027,'sand')
    for q in [-1,1]:
        x=56.98*q
        f.block(x,40.121,1.019,59.714,.536,.877,'ashlar')
        f.block(x,40.119,1.478,59.812,.61,.117,'rib')
        parts.append([x,40.13,59.795,.552,0,1.556])
    segment('主厅 · 上下两层通高玻璃')
    f.block(0,-2.852,10.197,174.077,70.271,19.86,'shadowglass')
    f.block(0,-2.83,20.967,174.076,70.178,2.272,'darkred')
    for side in [-1,1]:
        g=Facade(0 if side==1 else pi,32.412 if side==1 else 38.05)
        curtain(g,0,10.738,107.42,19.924,45,8)
        for z,w,d,h,col in [(5.642,105.625,1.268,.647,'steel'),(8.849,106.98,.429,.231,'rib'),(20.929,109.749,1.103,.796,'clad')]:
            g.block(0,d*.5-.041,z,w,d,h,col)
        for j in range(-5,6):
            x=j*9.84
            g.block(x,.301,13.36,.323,.744,14.381,'marble')
            if art.mid:
                for k in [1,2,3]:
                    g.block(x+.086,.704,6.25+k*3.364,.479,.26,.353,'rib')
        for j in range(-2,3):
            portals(g,10.226*j,9.642,floor,4)
        g.block(0,2.524,5.243,57.821,5.279,.673,'rib')
        g.block(0,5.187,5.175,57.939,.233,.611,'clad')
        if art.mid:
            for k in range(-12,13):
                g.block(k*2.22,2.91,4.857,.101,4.611,.162,'zinc')
                g.line((k*2.22,.416,7.982),(k*2.22,4.416,5.574),.037,'brushed')
                if art.high:g.block(k*2.22,4.691,4.749,.411,.378,.079,'opalwhite')
        if side>0:
            for j in [-1,0,1]:
                g.block(18.541*j,5.381,4.978,8.41,.344,1.197,'navy')
                art.lettering(g,['出站口','进站口','售票处'][j+1],18.541*j,5.564,4.985,4.176,.916,'marble')
        for i in range(-4,5):
            x=11.615*i
            avg=roofline(x,32.5)-1.211
            g.block(x,-.147,(21.215+avg)/2,11.665,.634,max(.39,avg-21.198),'teal')
        for q in [-1,1]:
            g.block(q*51.889,.658,11.895,1.683,1.621,21.938,'marble')
            g.block(q*51.861,1.534,11.832,.96,.271,21.391,'limestone')
    segment('两翼陶板 · 闽南红砖叠砌')
    for side in [-1,1]:
        x=side*70.232
        f.block(x,-2.849,10.669,33.061,70.67,20.149,'terracotta')
        f.block(x,-2.859,1.772,33.518,70.755,2.31,'ashlar')
        f.block(x,-2.876,20.282,33.712,71.227,1.496,'burnt')
        f.block(x,-2.824,21.307,33.895,71.471,.608,'clad')
        for j in range(3):
            front=j<2
            g=Facade(0 if j==0 else pi if j==1 else side*pi/2,[32.55,38.244,86.896][j])
            wide=32.794 if front else 70.618
            center=x if j==0 else -x if j==1 else -2.841*side
            count=6 if front else 13
            for k in range(count):
                u=center+wide*((k+.5)/count-.5)
                g.block(u,0,11.024,wide/count-.309,.443,17.281,'terracotta')
                if art.high:
                    for t in range(16):
                        g.block(u,.219,3.333+t*1.047,wide/count-.442,.032,.029,'mortar')
                for t in range(4):
                    z=3.836+t*4.66
                    g.block(u,.296,z,3.36,.217,2.286,'limestone')
                    g.block(u,.46,z,3.073,.173,2.024,'shadowglass')
                    g.block(u,.628,z-.993,3.43,.507,.149,'clad')
                    if art.mid:
                        for i in [-1,0,1]:g.block(u+i*.798,.59,z,.084,.188,2.116,'steel')
                        g.block(u,.606,z+.459,3.142,.216,.081,'clad')
                        if art.high:
                            for i in [-1,1]:
                                g.block(u+i*1.598,.629,z,.127,.571,2.286,'limestone')
            for k in range(count+1):
                u=center+wide*(k/count-.5)
                g.block(u,.079,10.744,.431,.986,19.597,'porcelain')
                if front and art.mid:
                    g.block(u,.596,11.32,.226,.146,18.643,'brickwork')
                    for t in range(5):g.block(u,.666,3.182+t*3.931,.29,.187,.234,'limestone')
            for z in [1.083,6.088,10.722,15.438,20.062]:
                g.block(center,.381,z,wide+.232,.674,.147,'limestone')
    segment('白色分叉柱与上部网架')
    for i in range(10):
        x=(i-4.5)*11.28;h=roofline(x,38.072)
        z=13.718+.016*abs(x)
        f.line((x,38.251,.708),(x,38.251,z),.72,'limestone',14 if art.mid else 7,.579)
        f.line((x,38.251,.671),(x,38.251,1.538),.891,'ashlar',14,.849)
        parts.append([x,38.251,1.514,1.51,0,z])
        for q in [-1,1]:
            f.line((x,38.25,z-.217),(x+4.311*q,38.25,h-.879),.552,'limestone',10,.293)
            if art.mid:
                f.line((x,38.24,z+.331),(x+q*3.518,32.897,h-.887),.191,'rib',8)
                f.line((x,38.24,z+3.201),(x+q*2.881,38.187,z+5.382),.136,'clad',7)
        if i<9 and art.mid:
            for k in range(4):
                a=x+2.82*k
                for t in [33.5,37.623]:
                    def node(u,l):return (u,t,roofline(u,t)-1.231-l)
                    f.line(node(a,.748),node(a+2.82,.748),.092,'clad')
                    f.line(node(a,.748),node(a+1.41,0),.058,'rib')
                    f.line(node(a+1.41,0),node(a+2.82,.748),.058,'rib')
    roof()
    segment('屋面站名 · 钢架与红色立字')
    g=Facade(0,39.167)
    for k in range(-7,8):
        x=k*2.917
        g.block(x,-.77,26.291,.181,.221,2.891,'steel')
        g.beam((x,-.763,27.619),(x,-3.014,24.918),.139,'zinc')
    for z in [25.243,27.321]:g.block(0,-.738,z,42.52,.25,.143,'zinc')
    for i,t in enumerate('泉州东站'):
        art.lettering(g,t,(i-1.5)*10.149,.094,26.618,5.682,5.252,'crimson')
    place_plan('quanzhoudong-hall',parts,heads,walks,origin)

def rails():
    # Datum is the centre of the terminal, local origin here is (+4.5,-65).
    # One ballast bed, five independent track axes, including the outer lead.
    f=Facade(0,0)
    parts=[];heads=[]
    segment('路堑 · 道床、护坡和伸缩缝')
    f.block(0,0,-.522,454.982,64.443,6.913,'shale')
    f.block(0,0,deck-.108,454.961,64.592,.229,'gravel')
    for i in range(-4,5):
        parts.append([50.556*i,0,50.551,64.44,0,deck+.614])
        if art.mid:f.block(50.556*i,0,deck+.008,.087,64.361,.03,'shadow')
    for q in [-1,1]:
        for k in range(30):
            x=15.163*(k-14.5)
            if q==1 and -98<x<97:continue
            v=q*32.16
            t=(abs(x)/225)**2
            h=1.543+4.301*t
            f.block(x,v,deck+h*.5,15.137,.426,h,'ashlar')
            f.block(x,v,deck+h,15.152,.678,.226,'slab')
            f.block(x,v-q*.292,deck+.226,15.155,.448,.516,'brushed')
            if art.mid:
                for a in range(6):
                    u=x+(a-2.5)*2.49
                    f.block(u,v-q*.269,deck+h*.478,.192,.381,h*.973,'slab')
                    if art.high:
                        for z in [.662,.891]:f.block(u,v-q*.394,deck+h*z,.119,.113,.076,'shadow')
            parts.append([x,v,15.137,.609,0,deck+h])
    segment('五股轨道 · 双轨与预应力轨枕')
    lines=[(7.788,.00028),(3.13,.00351),(-2.613,.00038),(-7.322,-.00063),(-26.464,.00596)]
    for i,(v,k) in enumerate(lines):
        def p(x,d,z):return (x,v+x*k+d,deck+z)
        f.beam(p(-227.4,0,-1.536),p(227.4,0,-1.536),3.39,'slab')
        for side in [-1,1]:
            for z,r,m in [(.317,.144,'zinc'),(.426,.079,'steel'),(.486,.116,'rib')]:
                if art.mid or z==.486:f.beam(p(-227.49,.751*side,z),p(227.49,.751*side,z),r,m)
            if art.mid:f.beam(p(-227.4,1.768*side,.099),p(227.4,1.768*side,.099),.13,'gravel')
        n=608 if art.high else 116 if art.mid else 0
        for j in range(n):
            u=((j+.5)/n-.5)*454.742
            f.block(*p(u,0,.228),.258,2.614,.147,'ashlar')
            if art.high and j%4==0:
                for s in [-1,1]:f.block(*p(u,s*.854,.306),.172,.257,.064,'brushed')
        if art.mid:
            for h in [6.307,7.356]:f.line(p(-227.49,0,h),p(227.49,0,h),.031,'brushed',5)
            if art.high:
                for j in range(-36,37):f.line(p(j*6.147,0,6.31),p(j*6.147,0,7.35),.012,'steel',4)
    segment('接触网横梁与吊柱')
    for i in range(10):
        x=-218.71+48.611*i
        for q in [-1,1]:
            v=30.473*q if q<0 else 10.125
            f.block(x,v,deck+.342,.938,.991,.631,'ashlar')
            f.block(x,v,deck+4.427,.404,.495,8.644,'steel')
            if art.mid:
                f.block(x,v,deck+.918,.562,.623,.591,'zinc')
                f.beam((x,v,deck+5.116),(x,v-q*2.676,deck+8.344),.211,'zinc')
        f.block(x,-10.091,deck+8.446,.308,41.093,.211,'steel')
        if art.mid:
            f.block(x,-10.091,deck+9.154,.214,41.164,.189,'rib')
            for j in range(21):
                v=-30.62+1.953*j
                f.beam((x,v,deck+8.441),(x,v+.977,deck+9.155),.085,'zinc')
                f.beam((x,v+.977,deck+9.155),(x,v+1.953,deck+8.441),.085,'zinc')
            for v,k in lines:
                w=v+x*k
                f.line((x,w,deck+7.298),(x,w,deck+8.467),.051,'brushed')
                if art.high:
                    for j in range(4):f.line((x,w,deck+7.628+j*.137),(x,w,deck+7.674+j*.137),.114,'navy',8)
    place_plan('quanzhoudong-deck',parts,heads,[],origin)

def canopy(first):
    f=Facade(0,0)
    span=448.22 if first else 449.32
    d=9.123 if first else 10.779
    h=platform
    roof=h+6.332
    heads=[]
    segment('站台板 · 花岗岩边带和止步线')
    f.block(0,0,h-.937,span,d,1.838,'ashlar')
    f.block(0,0,h-.117,span,d+.048,.238,'clad')
    if first:
        f.block(-14.49,7.354,h-.946,200.223,5.796,1.859,'ashlar')
        f.block(-14.49,7.354,h-.133,200.211,5.795,.279,'clad')
    for side in [-1,1]:
        f.block(0,side*(d*.5-.108),h-.192,span,.31,.413,'limestone')
        if first and side==1:continue
        for v,w,m in [(.398,.241,'marble'),(1.18,.123,'yellowline'),(1.401,.064,'yellowline')]:
            f.block(0,side*(d*.5-v),h+.013,span,w,.027,m)
        if art.high:
            for i in range(376):
                f.block((i-187.5)*1.184,side*(d*.5-.756),h+.016,1.101,.391,.032,'slab')
    if art.mid:
        for i in range(150):f.block((i-74.5)*(span/150),0,h+.002,.022,d-.267,.013,'zinc')
    segment('双伸臂雨棚 · 天桥下方分缝')
    # Skybridge is centred at station u=-1. Partition the roofing around it.
    cut=-5.0 if first else -6.0
    ra=d/2+.176
    def z(v):return roof+.69*(abs(v)/ra)**1.369
    for a,b in [(-span*.5,cut-6.235),(cut+6.235,span*.5)]:
        for q in [-1,1]:
            for i in range(3):
                s,t=q*ra*i/3,q*ra*(i+1)/3
                for k,col in [(0,'rib'),(-.279,'clad')]:
                    panel([[f(u,v,z(v)+k) for u in [a,b]] for v in [s,t]],col,(q>0)^(k!=0))
            f.block((a+b)/2,ra*q,z(ra)-.209,b-a,.195,.403,'limestone')
            if art.mid:
                for j in range(1,7):
                    v=q*j*ra/7
                    f.block((a+b)/2,v,z(v)+.024,b-a,.046,.058,'steel')
                for v in [q*1.239,q*2.761]:
                    f.block((a+b)/2,v,z(v)-.483,b-a,.131,.218,'brushed')
        heads.append([(a+b)/2,0,b-a,d+.438,0,roof+.606])
    f.block(0,0,roof-.421,span,.523,.581,'zinc')
    for i in range(26):
        x=(i-12.5)*17.251
        if abs(x-cut)<6.823:continue
        f.block(x,0,h+.753,.624,.731,1.516,'ashlar')
        f.block(x,0,h+3.199,.453,.578,6.436,'clad')
        for q in [-1,1]:
            f.beam((x,0,h+4.283),(x,q*ra*.663,roof+.008),.249,'clad')
            f.beam((x,0,roof-.423),(x,q*(ra-.113),roof+.262),.228,'steel')
            if art.high:
                for j in range(1,6):
                    v=q*(ra-.235)*j/6
                    f.block(x,v,roof-.456+j*.103,.204,.156,.513,'clad')
                    f.block(x+j*2.621-6.915,2.737*q,z(2.737)-.658,1.699,.131,.204,'opalwhite')
        if i%3==0:
            segment('车站名牌与站台悬牌')
            g=Facade(pi if first else 0,.521)
            g.block(-x if first else x,0,h+3.719,3.773,.162,1.108,'navy')
            if art.mid:
                art.lettering(g,'泉州东',-x if first else x,.091,h+3.753,2.096,.676,'marble')
                for q in [-1,1]:
                    g.block((-x if first else x)+q*1.143,.02,h+5.132,.067,.074,1.751,'steel')
            segment('双伸臂雨棚 · 天桥下方分缝')
        if art.high and i%2==0 and abs(x)<205:
            for q in [-1,1]:
                f.block(x+4.217,q*.647,h+.494,4.614,.581,.104,'zinc')
                f.block(x+4.217,q*.358,h+.756,4.614,.138,.547,'brushed')
                for j in range(7):
                    f.block(x+2.293+j*.637,q*.648,h+.466,.061,.591,.302,'rib')
                for j in [-1,1]:f.block(x+4.217+j*1.696,q*.634,h+.246,.141,.286,.477,'brushed')
    place_plan('quanzhoudong-p'+('1' if first else '2'),[],heads,[],origin)

def walkway():
    # Bridge centre (-1,-60.2). Platforms at v=11.46 and -21.783.
    f=Facade(0,0)
    a,b=-26.217,23.362
    l=b-a;c=(a+b)/2;h=13.477
    heads=[[0,c,12.17,l,0,h+4.921]]
    segment('十二米跨线桥 · 支承与主梁')
    f.block(0,c,h-.377,12.083,l,.759,'slab')
    for side in [-1,1]:
        x=5.752*side
        f.block(x,c,h-.677,.501,l,.741,'clad')
        if art.mid:
            for z in [h-.43,h-1.034]:f.block(x,c,z,.674,l,.113,'steel')
        for v in [11.46,-21.783]:
            for q in [-1,1]:
                u=x*.704;w=v+q*2.964
                f.block(u,w,platform+.336,1.15,1.31,.69,'ashlar')
                f.line((u,w,platform+.527),(u,w,h-.612),.425,'limestone',10,.484)
                f.block(u,w,h-1.156,1.278,1.373,.435,'steel')
                if art.mid:f.beam((u,w,h-3.333),(u*.593,w,h-1.29),.258,'rib')
    segment('两侧采光窗与桥顶板')
    for q in [-1,1]:
        g=Facade(q*pi/2,6.067)
        curtain(g,c*q,h+2.152,l,3.971,24,3)
        for z in [h-.183,h+.405,h+3.864,h+4.203]:g.block(c*q,.163,z,l,.406,.36,'limestone')
        for i in range(9):
            t=a+i*l/8
            g.block(t*q,.319,h+2.231,.218,.251,4.22,'rib')
            if i<8 and art.mid:g.beam((t*q,.245,h+.36),((t+l/8)*q,.245,h+3.937),.116,'clad')
    f.block(0,c,h+4.326,13.181,l+.517,.491,'marble')
    f.block(0,a,h+2.091,12.18,.326,4.277,'clad')
    curtain(Facade(pi,-a+.21),0,h+2.201,10.616,3.416,7,2)
    if art.mid:
        for k in range(-7,8):f.block(.823*k,c,h+4.573,.084,l+.313,.079,'steel')
        for j in range(13):
            v=a+(j+.5)*l/13
            f.block(0,v,h+4.617,2.53,3.454,.154,'rooflight')
    segment('站台双向梯道与升降间')
    for v in [11.46,-21.783]:
        for q in [-1,1]:
            lo=5.794;hi=24.789
            run=hi-lo
            def step(t):return h+(platform-h)*t
            heads.append([q*(lo+hi)*.5,v,run,4.432,0,h+2.313])
            for j in range(48 if art.mid else 8):
                n=48 if art.mid else 8
                x=q*(lo+run*(j+.5)/n)
                z=step((j+1)/n)
                f.block(x,v,z-.238,run/n+.017,4.081,.482,'slab')
            for s in [-1,1]:
                w=v+s*2.087
                f.beam((q*lo,w,h-.248),(q*hi,w,platform-.248),.362,'steel')
                f.beam((q*lo,w,h+1.076),(q*hi,w,platform+1.076),.113,'rib')
                for j in range(13):
                    t=j/12
                    x=q*(lo+run*t)
                    f.block(x,w,step(t)+.547,.123,.124,1.18,'brushed')
                # Covered stair tunnel emerging through the platform roof.
                for j in range(8):
                    start=j/8;end=(j+1)/8
                    def roofpoint(t,d):return f(q*(lo+run*t),w,step(t)+d)
                    panel([[roofpoint(t,.116),roofpoint(t,3.99)] for t in [start,end]],'azure' if j%3 else 'teal',q*s>0)
                    rod(roofpoint(start,-.086),roofpoint(start,4.014),.146,'marble')
                    rod(roofpoint(start,3.997),roofpoint(end,3.997),.179,'clad')
            panel([[f(q*(lo+run*t),v+side*2.374,step(t)+4.094) for t in [0,1]] for side in [-1,1]],'clad',q>0)
            f.block(q*11.747,v,(platform+h-2.842)*.5,.536,3.731,h-platform-2.842,'ashlar')
        f.block(0,v,(platform+h)/2,3.635,3.027,h-platform,'zinc')
        for q in [-1,1]:
            f.block(0,v+1.54*q,(platform+h)/2,3.224,.16,h-platform-.303,'teal')
            f.block(0,v+1.66*q,platform+1.433,1.868,.17,2.859,'rib')
            f.block(0,v+1.76*q,platform+1.426,.039,.028,2.856,'zinc')
    place_plan('quanzhoudong-bridge',[],heads,[],origin)
