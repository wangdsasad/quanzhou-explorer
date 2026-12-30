"""Quangang. The east front sits on a ridge in the in-game terrain.
Station parcel osm 1421694825. The two through tracks follow ways
1208415530 / 1251038284. Platform layout is interpretive."""
from craft import *
import ornament as art
from railway import curtain,portals
from harbours import place_plan
origin=[29100.864,-29031.991]
platform=3.714
deck=2.001

def port(name):
    for k,c in [('shell','f3f0e8'),('concrete','aba9a0'),('spandrel','394e56'),('orangebrick','c5614a'),('rust','914134'),('cloud','d1d3cc'),('sky','78949d'),('tile','a9563d'),('drain','797e7b')]:
        material(k,c,.43 if k in ('spandrel','sky') else .707,stone=('泉港红砖',c,458,.163) if k=='orangebrick' and art.high else None)
    if name=='hall':hall();return '福厦高铁泉港站站房'
    if name=='deck':track();return '泉港站高架四线站场'
    if name in ('p1','p2'):shelter(name=='p1');return '泉港站'+('东' if name=='p1' else '西')+'站台'
    raise ValueError(name)

def rise(x,v):
    t=abs(x/80)
    return 20.838+2.72*cos(t*pi*1.36)+3.249*t**4+.653*cos(v*.081)+.52*(v/32)**2

def shell():
    segment('丘陵与海浪 · 折边双曲屋盖')
    f=Facade(0,0)
    n=100 if art.high else 50 if art.mid else 24
    m=12 if art.high else 6 if art.mid else 4
    def at(a,b,h=0):
        x=(2*a-1)*(79.721+1.13*b)
        v=-26.753+b*(56.768+3.65*cos(x*pi/121))
        return f(x,v,rise(x,v)+h)
    for z,c in [(0,'rib'),(-1.229,'limestone')]:
        panel([[at(i/n,j/m,z) for i in range(n+1)] for j in range(m+1)],c,z==0)
    segment('檐带 · 白石包边和连续陶红凹槽')
    for side in (0,1):
        for along in (0,1):
            count=n if along else m
            def e(a,z):return at(a,side,z) if along else at(side,a,z)
            for i in range(count):
                a=i/count;b=(i+1)/count
                panel([[e(i,-1.245),e(i,.041)] for i in [a,b]],'shell',bool(side)^bool(along))
                for h,w,mat in [(-.053,.164,'steel'),(-.772,.236,'ceramic'),(-1.181,.209,'clad')]:
                    rod(e(a,h),e(b,h),w,mat)
    if art.mid:
        segment('站房屋面 · 金属板锁边与拱顶采光带')
        for i in range(1,n):
            for j in range(m):
                rod(at(i/n,j/m,.047),at(i/n,(j+1)/m,.047),.071,'steel')
        for j in (-1,1):
            for i in range(-3,4):
                x=i*10.642;v=j*11.284
                def p(t,h):return f(x+t,v+h,rise(x+t,v+h)+.74-.116*t*t)
                for k in range(6):
                    a=-2.16+k*.72
                    panel([[p(t,b) for t in (a,a+.72)] for b in (-7.512,7.512)],'rooflight',True)
                    if k%3==0:rod(p(a,-7.523),p(a,7.523),.122,'clad')
                    for b in (-7.521,-3.76,0,3.76,7.521):
                        rod(p(a,b),p(a+.72,b),.089,'marble')
                rod(p(2.16,-7.511),p(2.16,7.511),.122,'clad')
                for q in (-1,1):
                    panel([[p(t,q*7.513)+ez*z for t in [-2.16+k*.72 for k in range(7)]] for z in [-.74,.001]],'sky',q<0)

def hall():
    f=Facade(0,0)
    floor=1.383
    parts=[[0,-2.413,154.412,45.56,0,18.27]]
    heads=[[0,2.896,159.356,58.902,0,23.891]]
    walks=[[0,20.269,30.463,153.65,floor,floor]]
    segment('双层基座与落客平台')
    f.block(0,-1,-6.591,154.538,48.821,15.91,'concrete')
    f.block(0,26.583,-6.238,153.758,7.653,14.928,'ashlar')
    f.block(0,26.32,1.215,153.859,8.311,.334,'clad')
    for k in range(-17,18):
        x=k*4.352
        f.block(x,30.425,-5.193,.408,.393,12.771,'slab')
        if art.mid:
            for j in range(3):
                f.block(x,23.746+2.67*j,1.381,4.325,2.631,.017,'cloud' if (k+j)%4 else 'clad')
    for k,end in [(-2,.67),(-1,.887),(0,.87),(1,.53),(2,-.167)]:
        a=7.702*k
        n=round((floor-end)/.15)
        for j in range(n):
            top=floor-(floor-end)*(j+.5)/n
            v=30.442+(j+.5)*6.29/n
            f.block(a,v,(top-2.21)*.5,7.714,6.29/n+.031,top+2.21,'slab')
            f.block(a,v,top-.044,7.687,6.29/n+.047,.083,'marble')
        walks.append([a,30.43,36.73,7.713,floor,end])
        if k!=2:
            u=a+3.861
            for z in [.407,.984]:f.line((u,30.414,floor+z),(u,36.748,end+z),.051,'brushed',8)
            for i in range(6):
                t=i/5;f.block(u,30.414+6.336*t,floor+(end-floor)*t+.365,.096,.096,1.297,'zinc')
            parts.append([u,33.575,.121,6.315,0,2.44])
    for q in (-1,1):
        x=q*48.047
        f.block(x,30.184,1.965,57.611,.364,1.182,'limestone')
        f.block(x,30.184,2.567,57.682,.542,.132,'steel')
        parts.append([x,30.171,57.605,.434,0,2.577])
    segment('候车厅 · 三道层叠式弧形幕墙')
    f.block(0,-2.456,9.012,153.76,45.281,15.691,'spandrel')
    for j in range(-38,39):
        x=j*1.997
        h=rise(x,24)-1.254
        f.block(x,-2.197,(16.709+h)*.5,2.007,45.017,max(.331,h-16.62),'spandrel')
    for side in (-1,1):
        front=side>0
        g=Facade(0 if front else pi,20.217 if front else 25.088)
        base=floor if front else platform
        for j in range(-6,7):
            x=j*7.751
            h=rise(x,26)-1.541
            v=1.543+.992*cos(x*.137) if front else .019
            face=Facade(g.a,(20.217 if front else 25.088)+v)
            curtain(face, x,(h+base)*.5,7.744,h-base,4,7)
            if front:
                g.block(x,v*.5-.034,(h+base)*.5,7.764,v+.044,h-base,'spandrel')
                parts.append([x,20.211+v*.5,7.748,v+.207,0,h])
            for s in (-1,1):
                face.block(x+s*3.791,.264,(h+base)*.5,.139,.535,h-base,'clad')
            if abs(j)<3:portals(face,x,7.131,base,3)
            for z in (base+4.249,12.164,h-.053):
                face.block(x,.193,z,7.764,.512,.167,'steel')
                if art.high:
                    for k in range(8):face.block(x+(k-3.5)*.939,.488,z,.094,.127,.227,'zinc')
            if abs(j)==5:
                portals(face,x,6.576,base,3)
        for q in (-1,1):
            g.block(q*50.591,1.047,9.815,1.384,2.219,16.823,'limestone')
    segment('出砖入石 · 陶板翼墙与百叶')
    for q in (-1,1):
        x=64.174*q
        f.block(x,-.263,9.341,26.188,49.407,16.066,'rust')
        parts.append([x,22.294,26.191,4.711,0,17.311])
        for t in range(3):
            a=[0,pi,q*pi*.5][t]
            w=[26.04,26.04,49.229][t]
            c=[x,-x,.263*q][t]
            g=Facade(a,[24.536,25.009,77.301][t])
            n=12 if t<2 else 24
            g.block(c,.013,9.988,w,.143,14.243,'orangebrick')
            for j in range(n):
                u=c+((j+.5)/n-.5)*w
                hh=rise(u if t!=2 else 76.5,25 if t!=2 else u)-1.341
                g.block(u,-.143,(16.977+hh)*.5,w/n+.008,.73,hh-16.955,'tile')
                for h in [6.116,12.438]:
                    if j%4 in (1,2):
                        g.block(u,.119,h,w/n,.23,3.246,'dusk')
                        if art.mid:
                            for i in range(4):
                                g.block(u+(i-1.5)*w/n/4,.266,h,.089,.287,3.246,'brushed')
                if art.mid:
                    for i in range(17):
                        h=3.179+i*.818
                        if j%4 in (1,2) and min(abs(h-6.116),abs(h-12.438))<1.927:continue
                        mat='marble' if (j*3+7*i+t)%17 in (1,7,9) else ('ceramic' if (j+i)%5==0 else 'orangebrick')
                        g.block(u,.162,h,w/n-.023,.138,.778,mat)
                        if art.high:
                            g.block(u,.249,h-.197,w/n-.089,.044,.041,'rust' if mat!='marble' else 'sand')
                            g.block(u+(-1)**i*.463,.251,h+.187,.031,.033,.391,'rust' if mat!='marble' else 'sand')
            for h in [2.628,8.437,15.078,17.269]:
                g.block(c,.251,h,w+.084,.611,.341,'marble')
    segment('站前深红挑檐 · 不锈钢吊杆与灯箱')
    g=Facade(0,24.107)
    g.block(0,1.991,6.858,98.807,11.855,.664,'darkred')
    g.block(0,7.952,6.752,99.073,.389,.974,'burnt')
    g.block(0,8.136,6.347,99.091,.169,.127,'marble')
    for j in range(-8,9):
        x=j*5.934
        g.line((x,-.273,10.237),(x,6.991,7.146),.081,'steel',8)
        if art.mid:
            for i in (-1,0,1):
                u=x+i*1.913
                g.block(u,3.567,6.456,.143,8.921,.212,'ceramic')
                g.block(u,5.792,6.326,.894,.323,.088,'opalwhite')
        if abs(j) in (4,8):
            g.block(x,4.478,3.901,.927,.973,5.228,'clad')
            g.block(x,4.478,1.931,1.123,1.181,1.101,'slab')
            parts.append([x,28.588,1.119,1.163,0,6.784])
    for k,(zh,en) in enumerate([('进站口','Entrance'),('进站口','Entrance'),('售票处','Tickets')]):
        x=(k-1)*38.696
        g.block(x,8.241,6.163,10.431,.347,1.854,'navy')
        art.lettering(g,zh,x,8.426,6.509,4.178,.846,'shell')
        if art.mid:art.lettering(g,en,x,8.425,5.774,4.263,.457,'clad')
    segment('架空出站层 · 低位门厅与路边踏步')
    g=Facade(0,30.942)
    base=-5.117
    g.block(64,-.267,-2.191,16.539,.837,6.077,'spandrel')
    curtain(Facade(0,31.207),64,-2.673,15.731,4.908,8,3)
    portals(Facade(0,31.23),64,12.083,base,5)
    g.block(64,1.476,-.548,17.431,3.848,.443,'clad')
    g.block(64,3.326,-.822,6.844,.421,1.297,'navy')
    art.lettering(g,'出站口',64,3.56,-.592,3.667,.662,'shell')
    if art.mid:art.lettering(g,'Exit',64,3.563,-1.143,2.243,.318,'clad')
    g.block(64,1.18,base-1.816,16.53,3.209,3.623,'ashlar')
    parts.append([64,30.844,16.561,1.966,0,1.143])
    walks.append([64,31.453,33.724,16.511,base,base])
    for k in range(4):
        x=58+4*k
        lo=-5.274-.551*k
        n=max(2,round((base-lo)/.149))
        for j in range(n):
            h=base+(lo-base)*(j+.5)/n
            g.block(x,2.753+(j+.5)*3.457/n,h-1.198,4.003,3.46/n+.025,2.391,'slab')
            g.block(x,2.754+(j+.5)*3.457/n,h-.057,3.997,3.46/n+.037,.117,'marble')
        walks.append([x,33.67,37.186,4.02,base,lo])
        for h in [.368,.948]:
            g.line((x+2,2.713,base+h),(x+2,6.23,lo+h),.044,'brushed')
        for t in [0,.333,.667,1]:
            g.block(x+2,2.723+3.464*t,base+(lo-base)*t+.269,.084,.091,1.447,'zinc')
    shell()
    segment('站名 · 赤色立体字与背撑')
    g=Facade(0,32.247)
    for i,t in enumerate('泉港站'):
        x=(i-1)*10.782;h=rise(x,32.247)
        for k in [-2,0,2]:
            g.block(x+k,-.769,h+1.916,.149,.265,4.033,'steel')
            g.beam((x+k,-.74,h+3.422),(x+k,-3.873,h+.04),.157,'brushed')
        for v in (1.15,3.413):g.block(x,-.538,h+v,5.438,.273,.198,'zinc')
        art.lettering(g,t,x,0,h+2.409,5.564,4.648,'crimson')
    place_plan('quangang-hall',parts,heads,walks,origin)

def track():
    f=Facade(0,0)
    parts=[];heads=[]
    segment('双柱墩 · 变高度墩身与支承垫石')
    levels=[16.3,18.45,21.88,27.03,32.91,37.24,38.14,35.42,31.08,26.71,23.2,20.26,17.71,15.6]
    for i,height in enumerate(levels):
        x=(i-6.5)*32
        foot=height-39.87-2
        for q in [-1,1]:
            v=q*11.357
            top=deck-3.346
            f.block(x,v,(foot+top)*.5,3.773,4.063,top-foot,'concrete')
            for a in [-1,1]:
                f.line((x,v+a*2.027,foot),(x,v+a*2.027,top),1.953,'concrete',12)
            f.block(x,v,foot+.992,6.481,10.287,2.028,'slab')
            f.block(x,v,top+.719,4.991,13.855,1.513,'concrete')
            if art.mid:
                for s in (-1,1):
                    f.beam((x,v+s*2.271,top-3.359),(x,v+s*5.894,top+.229),2.234,'concrete')
                    f.block(x,v+s*4.121,top+1.675,3.137,1.773,.382,'brushed')
                    for k in (-1,1):
                        f.block(x+k*1.919,v+s*1.83,(foot+top)*.5,.106,.297,top-foot,'steel')
            parts.append([x,v,3.853,7.693,0,deck])
        f.block(x,0,deck-2.582,4.315,19.223,1.394,'ashlar')
    segment('站场箱梁 · 桥面和检修道')
    for i in range(15):
        x=(i-7)*32
        f.block(x,0,deck-.473,31.971,43.721,.879,'concrete')
        f.block(x,0,deck-.012,31.954,21.14,.151,'gravel')
        heads.append([x,0,31.96,43.709,0,deck+.508])
        for q in [-1,1]:
            f.block(x,q*10.059,deck-1.213,31.873,16.367,.883,'ashlar')
            f.block(x,q*20.053,deck-.803,31.921,.49,.541,'brushed')
            f.block(x,q*21.739,deck-.214,31.952,.46,.891,'limestone')
            if art.mid:
                for k in range(8):
                    u=x+(k-3.5)*3.987
                    f.block(u,21.934*q,deck-.438,.13,.154,.992,'steel')
                    f.block(u,21.058*q,deck-1.121,3.815,.194,.152,'drain')
    segment('两条正线与两条到发线 · 钢轨、轨枕与扣件')
    tracks=[-7.991,-2.271,2.271,7.991]
    for v in tracks:
        f.block(0,v,deck+.103,479.532,3.645,.187,'slab')
        for q in [-1,1]:
            x=q*.749
            for h,w,d,m in [(.414,.102,.245,'brushed'),(.541,.115,.073,'rib'),(.324,.187,.051,'steel')]:
                if h==.414 or art.mid:f.block(0,v+x,deck+h,479.923,w,d,m)
        n=640 if art.high else 152 if art.mid else 0
        for j in range(n):
            x=((j+.5)/n-.5)*479.536
            f.block(x,v,deck+.244,.268,2.632,.155,'concrete')
            if art.high and j%5==0:
                for s in (-1,1):
                    f.block(x,v+s*.906,deck+.344,.18,.164,.087,'zinc')
        if art.mid:
            for h in (6.287,7.476):f.line((-239.977,v,deck+h),(239.977,v,deck+h),.03,'brushed',5)
            if art.high:
                for k in range(-39,40):
                    x=k*6.08
                    f.line((x,v,deck+6.276),(x,v,deck+7.528),.013,'steel',4)
    segment('电气化门架 · 钢桁架与悬垂绝缘子')
    for j in range(-5,6):
        x=j*44.98
        for s in [-1,1]:
            v=s*11.447
            f.block(x,v,deck+5.141,.32,.417,10.445,'steel')
            if art.mid:
                f.block(x,v,deck+2.149,.512,.56,.932,'zinc')
                f.beam((x,v,deck+6.912),(x,v-s*2.153,deck+9.276),.227,'brushed')
        f.block(x,0,deck+9.241,.401,23.334,.221,'steel')
        if art.mid:
            f.block(x,0,deck+10.162,.27,23.487,.216,'rib')
            for i in range(12):
                a=i*1.911-11.466
                f.beam((x,a,deck+9.188),(x,a+.956,deck+10.214),.108,'steel')
                f.beam((x,a+.956,deck+10.214),(x,a+1.911,deck+9.188),.108,'steel')
            for v in tracks:
                f.line((x,v,deck+7.395),(x,v,deck+9.283),.086,'steel',6)
                if art.high:
                    for l in range(6):f.line((x,v,deck+8.121+.152*l),(x,v,deck+8.191+.152*l),.165,'navy',8)
    place_plan('quangang-deck',parts,heads,[],origin)

def shelter(east):
    q=1 if east else -1
    f=Facade(0,0)
    span=449.8;d=11.75
    inner=platform+6.512
    heads=[]
    segment('金属包边的侧式站台 · 安全线与无障碍引导带')
    f.block(0,0,platform-.869,span,d,1.686,'ashlar')
    f.block(0,0,platform-.103,span,d+.006,.211,'clad')
    for i in range(10):
        heads.append([(i-4.5)*44.98,0,44.982,11.91,0,inner+.873])
    for v,w,col in [(-5.733,.323,'marble'),(-4.999,.222,'yellowline'),(-4.667,.047,'yellowline'),(-3.342,.427,'concrete'),(5.733,.304,'marble')]:
        f.block(0,v*q,platform+.014,span,w,.023,col)
    if art.mid:
        for i in range(150):
            x=(i-74.5)*span/150
            f.block(x,0,platform+.009,.031,11.39,.013,'ashlar')
            if art.high:
                for u in range(6):
                    f.block(x+(u-2.5)*.461,-3.346*q,platform+.025,.109,.343,.024,'limestone')
    segment('雨棚 · 双面起坡、排水天沟、天花分格')
    def h(v):return inner+.582*(abs(v+.23)/6.03)**1.43
    for j in range(8):
        v=-6.079+j*1.524
        for z,col in [(0,'clad'),(-.446,'limestone')]:
            panel([[f(u,t,h(t)+z) for u in [-224.91,224.91]] for t in [v,v+1.524]],col,z==0)
        if art.mid:f.block(0,v,h(v)+.017,449.809,.092,.084,'rib')
    for t in (-1,1):
        v=6.071*t
        f.block(0,v,h(v)-.244,449.873,.281,.627,'marble')
        f.block(0,v+t*.117,h(v)-.12,449.917,.116,.081,'steel')
        for j in range(8):
            b=-6.079+j*1.524
            f.beam((224.874*t,b,h(b)-.221),(224.874*t,b+1.524,h(b+1.524)-.221),.48,'clad')
    if east:
        segment('东侧站台连接廊 · 贴合站房夹角')
        for j in range(-7,8):
            x=j*10.262
            deep=4.617-.01435*x
            f.block(x,5.841+deep*.5,platform-.844,10.265,deep,1.678,'concrete')
            f.block(x,5.793+deep*.5,platform-.129,10.274,deep+.117,.259,'clad')
            f.block(x,5.912+deep*.5,inner+.264,10.28,deep+.352,.46,'clad')
            heads.append([x,5.827+deep*.5,10.264,deep,0,inner+.469])
    segment('树状支撑 · 圆柱与对撑桁架')
    for i in range(30):
        x=(i-14.5)*span/30;v=q*.902
        f.line((x,v,platform),(x,v,inner-.474),.398,'shell',10)
        f.block(x,v,platform+.442,1.111,1.227,.933,'concrete')
        for s in [-1,1]:
            f.beam((x,v,inner-2.243),(x,4.413*s,inner-.309),.356,'clad')
            f.beam((x,0,inner-.671),(x,5.899*s,inner-.111),.413,'steel')
            if art.mid:
                f.block(x,3.761*s,inner-.386,14.824,.147,.231,'rib')
                f.block(x,2.667*s,inner-.605,6.884,.183,.122,'opalwhite')
                if art.high:
                    for k in range(4):
                        w=s*(k+.5)*1.449
                        f.block(x,w,h(w)-.299,.184,.13,.991,'steel')
        if art.mid:
            f.block(x,v,platform+2.447,.907,.908,.287,'azure2')
            f.line((x+.431,v,platform+.672),(x+.431,v,inner-.452),.097,'brushed',8)
    segment('站名牌、长椅和外缘栏杆')
    for i in range(15):
        x=(i-7)*29.987
        if not (east and abs(x)<90):
            f.block(x,5.74*q,platform+.482,29.982,.271,.958,'clad')
            f.block(x,5.74*q,platform+1.31,29.982,.093,.109,'steel')
            if art.mid:
                for k in range(13):
                    f.block(x+(k-6)*2.306,5.74*q,platform+1.094,.081,.097,.518,'brushed')
        if not art.mid:continue
        for side in [-1,1]:
            u=x+side*4.239
            f.block(u,q*2.937,platform+.451,4.463,.751,.109,'steel')
            f.block(u,q*3.312,platform+.775,4.461,.118,.561,'rib')
            for m in range(-2,3):
                f.block(u+m*.984,q*2.881,platform+.314,.096,.736,.594,'zinc')
        if i%2==0:
            g=Facade(pi if east else 0,-.053)
            g.block(x,0,platform+4.274,5.395,.189,1.267,'navy')
            for k in [-1,1]:
                g.block(x+k*2.187,0,platform+5.433,.099,.114,1.233,'steel')
            if art.high:
                art.lettering(g,'泉港',x,.108,platform+4.491,2.018,.569,'marble')
                art.lettering(g,'Quangang',x,.108,platform+3.986,2.171,.208,'clad')
                art.lettering(g,'1' if east else '2',x-2.006,.103,platform+4.25,.581,.709,'shell')
    place_plan('quangang-'+('p1' if east else 'p2'),[],heads,[],origin)
