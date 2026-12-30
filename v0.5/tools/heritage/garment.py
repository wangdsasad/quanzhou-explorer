"""Shishi Garment City. Ground floor at the rotunda and the elevated runway
share the exhibition centre datum. The trade blocks use their own plots."""
from craft import *
import craft
import ornament as art
from shisun import palette,pave
from harbours import place_plan
from motian import handrail,window
from xiyue import steps
from chapels import incline
from math import ceil

site=[2492.537,21364.02]
deck=3.416
high=deck+46.
upper=deck+11.816
def textile_palette(level):
    palette(level)
    for k,c in [('glass','386874'),('aqua','407583'),('silver','b8c6cc'),('clear','79b0bc'),('edge','416165'),('foil','dee2de'),('shell','edeae0'),('metal','9ea8aa'),('sill','4e6065'),('slab','cfcfc4'),('iron','2c3f4d'),('glaze','465e6c'),('second','537c87'),('midnight','132938'),('aluminium','bec6c8'),('petrol','245665'),('orange','e57431'),('amber','ffa846'),('rust','bd4e23'),('scarlet','cf3025'),('navy','254470'),('violet','6a6eaa'),('sky','238cd0'),('deep','075498'),('opalWarm','ffdea7'),('opalCool','bce6ff')]:
        glossy=k in ['glass','aqua','glaze','clear','second']
        metal=k in ['foil','silver','edge','metal','iron','aluminium']
        material(k,c,.29 if glossy else .52 if metal else .776,.31 if glossy else .397 if metal else .023)
def fashion(key,level):
    textile_palette(level)
    if key=='atrium':rotunda();return '石狮服装城展览艺术中心圆台大厅'
    return exhibition(key)

def annulus(a,b,z,n,col):
    for j in range(n):
        u=tau*j/n
        v=tau*(j+1)/n
        panel([[V((r*cos(t),r*sin(t),z)) for t in [u,v]] for r in [a,b]],col,True)

def rotunda():
    f=Facade(0,0)
    segment('圆厅 · 同心圆花岗石地坪与放射拼花')
    parts=[];walks=[]
    r=22.141;z=deck
    lathe(0,0,[(-2.383,r-.4),(z-.377,r-.4),(z-.227,r),(z-.021,r)],'rock',72)
    annulus(.172,22.112,z,72,'salt')
    lathe(0,0,[(z-.12,.559),(z+.017,.552)],'oldgold',24)
    for a,b,m in [(.611,3.211,'taupe'),(3.197,3.469,'petrol'),(4.042,4.063,'iron'),(9.634,9.924,'mould'),(13.644,13.938,'stone'),(16.34,17.279,'bluegrey'),(19.87,20.246,'petrol')]:
        annulus(a,b,z+.012,72,m)
    for i in range(34):
        x=(i-16.5)*1.292
        v=sqrt(r*r-x*x)
        walks.append([x,-v,v,1.306,z,z])
    if art.mid:
        for j in range(36):
            g=Facade(tau*j/36,0)
            g.line((0,3.488,z+.012),(0,16.391,z+.012),.019,'bluegrey',4)
            panel([[g(t*.818,9.619,z+.021) for t in [-1,1]],[g(t*.019,5.066,z+.021) for t in [-1,1]]],'stone')
            panel([[g(t*.714,10.038,z+.021) for t in [-1,1]],[g(t*.017,12.833,z+.021) for t in [-1,1]]],'taupe',True)
    segment('46米圆台 · 蓝绿点支玻璃和斜钢柱')
    material('foyerGlass','388596',.161,.119)
    m=craft.mats['foyerGlass']
    m.node_tree.nodes.get('Principled BSDF').inputs['Alpha'].default_value=.37
    if hasattr(m,'surface_render_method'):m.surface_render_method='BLENDED'
    elif hasattr(m,'blend_method'):m.blend_method='BLEND'
    sides=48
    def R(y):return 19.687+(y-z)*.0719
    def p(i,y,t=0):
        a=tau*i/sides
        return V(((R(y)+t)*sin(a),-(R(y)+t)*cos(a),y))
    top=high-3.841
    floors=[z,z+5.321,z+8.858,z+12.169,z+15.583,z+19.178,z+22.643,z+26.064,z+29.36,z+32.851,z+36.352,z+39.393,top]
    for i in range(sides):
        g=Facade(tau*(i+.5)/sides,0)
        gap=i in [0,1,46,47,22,23,24,25]
        post=i in [0,1,47,23,24,25]
        if not post:
            tube(p(i,z,-.253),p(i,top,-.253),.207 if i%2==0 else .099,'silver',9)
            q=p(i,z,-.161)
            parts.append([q.x,-q.y,.481,.481,0,top])
        else:tube(p(i,floors[1],-.189),p(i,top,-.189),.096,'edge',7)
        if not gap:
            a=tau*(i+.5)/sides
            q=p(i+.5,z,-.023)
            parts.append([q.x,-q.y,2.631,.227,-a,top])
        for j in range(len(floors)-1):
            if gap and j==0:continue
            a,b=floors[j:j+2]
            col='foyerGlass' if art.mid and j<3 else 'glass' if (j+i//3)%4 else 'aqua'
            panel([[p(c,y) for c in (i,i+1)] for y in (a,b)],col)
            if j>2 and art.mid:panel([[p(c,y,-.169) for c in (i,i+1)] for y in (a,b)],'glaze',True)
            if art.mid:
                tube(p(i,a,.041),p(i+1,a,.041),.062 if j%3 else .144,'edge',6)
                tube(p(i,a,.061),p(i,b,.061),.061,'silver',5)
                if art.high and i%2==0:
                    tube(p(i,a,-.314),p(i+1,b,-.314),.033,'foil',5)
                    for y in [a+.212,b-.197]:oval(p(i+.073,y,.081),(.068,.068,.068),'metal',6,3)
            if j in (1,4,8,11):
                tube(p(i,a,.211),p(i+1,a,.211),.143,'silver',7)
                tube(p(i,a+.23,.268),p(i+1,a+.23,.268),.061,'opalCool',6)
    for k in [0,pi]:
        g=Facade(k,0)
        g.block(0,19.769,z+5.342,10.671,.664,.53,'iron')
        g.block(0,19.866,z+4.635,10.317,.538,1.128,'silver')
        art.lettering(g,'展覽藝術中心',0,20.151,z+4.659,7.862,.817,'midnight')
        for t in [-1,1]:
            g.block(t*5.012,19.219,z+2.21,.316,.813,4.517,'silver')
            g.line((t*4.784,19.381,z+3.978),(t*4.784,22.31,z+3.739),.109,'iron')
        panel([[g(x,v,y) for x in [-5.151,5.151]] for v,y in [(19.241,z+4.002),(22.394,z+3.719)]],'clear',True)
        g.block(0,22.394,z+3.761,10.522,.22,.183,'silver')
    crown(f,top,sides)
    place_plan('garment-atrium',parts,[[0,0,42.331,42.333,0,high]],walks,site)

def crown(f,top,n):
    segment('挑檐 · 环形空间桁架和采光顶')
    def ring(r,y):
        return [f(r*sin(tau*i/n),r*cos(tau*i/n),y) for i in range(n+1)]
    for r,a,b,c in [(22.736,top-.573,top+.25,'metal'),(28.431,high-1.947,high-1.486,'iron'),(28.471,high-1.521,high-1.273,'silver'),(28.305,high-1.926,high-1.764,'opalWarm')]:
        lathe(0,0,[(a,r),(b,r)],c,n,0,False)
    panel([ring(r,k) for r,k in [(28.46,high-1.313),(24.145,high-.763),(14.781,high-.429),(6.451,high)]],'foil')
    panel([ring(r,k) for r,k in [(28.46,high-1.925),(22.812,top-.11),(15.225,high-1.988),(6.444,high-.72)]],'silver',True)
    panel([ring(6.455,high-.813),ring(6.455,high)],'edge')
    lathe(0,0,[(high-.71,6.452),(high-.247,6.447)],'foyerGlass',n)
    for j in range(n):
        g=Facade(tau*j/n,0)
        g.line((0,22.362,top-.952),(0,28.292,high-1.914),.177,'silver',7)
        if not art.mid:continue
        g.line((0,6.311,high-.617),(0,22.489,top-.746),.112,'foil',6)
        g.line((0,6.311,high-.916),(0,22.113,top-2.334),.103,'edge',6)
        g.line((0,22.244,top-2.166),(0,27.776,high-1.911),.152,'metal',7)
        g.line((0,6.494,high+.007),(0,28.289,high-1.285),.041,'aluminium',6)
        if j%2==0:
            g.ball(0,25.896,high-3.143,.269,.223,.194,'opalWarm',9,5)
            g.line((0,0,high-.637),(0,6.442,high-.589),.057,'foil')
        if art.high:
            for k in range(8):
                y=6.39+2.003*k
                h=high-.712-k*.411
                g.line((0,y,h),(0,y+2,h-1.554),.056,'silver')
    for r,z in [(6.461,high-.919),(11.139,high-1.91),(22.412,top-2.332)]:
        q=ring(r,z)
        for p,t in zip(q,q[1:]):tube(p,t,.217,'silver',8)

def exhibition(k):
    if k=='catwalk-hall':auditorium();return '石狮服装城展览艺术中心多功能厅'
    return catwalk(k)

def auditorium():
    f=Facade(0,0);w=121.777;d=68.001;z=deck
    segment('多功能厅 · 双侧展厅体量与三层大平面')
    parts=[];heads=[];walks=[]
    # Local centre at v=-42, front v=-8, rear v=-76. The stair hall
    # occupies the front section and opens straight onto the show floor.
    f.block(0,0,-2.537,w,d,11.772,'rock')
    f.block(0,-13.937,(z+upper)*.5,75.673,40.074,upper-z-.137,'sill')
    f.block(0,-13.887,upper-.166,75.901,40.259,.337,'slab')
    walks.append([0,-33.961,6.145,73.455,upper,upper])
    for t in [-1,1]:
        x=t*49.367
        f.block(x,0,13.667,23.174,67.944,21.524,'iron')
        f.block(x,0,24.621,23.393,68.252,.555,'silver')
        parts.append([x,0,23.208,d,0,24.973])
        f.block(t*28.509,20.182,14.246,18.133,27.632,22.867,'slab')
        parts.append([t*28.569,20.219,18.241,27.852,0,25.749])
        side=Facade(t*pi*.5,w*.5)
        for j in range(-6,7):
            u=j*5.154
            side.block(u,.143,11.313,5.067,.286,26.217,'foil' if abs(j)<4 else 'orange')
            for k in range(3):
                window(side,u,.359,6.342+k*6.187,4.768,4.32,j%4==1)
            side.block(u,.521,21.932,5.038,.25,2.589,'metal' if j%3 else 'rust')
        for h in (3.641,9.48,15.287,21.016,23.997):
            side.block(0,.437,h,d+.837,.604,.381,'silver')
        for j in range(7):
            u=t*(22.446+5.804*j)
            if abs(u)>58.2:continue
            for k in range(3):
                window(Facade(0,34.151),u,.096,z+2.73+6.056*k,5.297,4.933,(k+j)%4==1)
            f.block(u,34.311,22.479,5.663,.766,3.543,'orange')
    rear=Facade(pi,34.008)
    f.block(0,-33.69,13.152,w,.581,27.345,'iron')
    parts.append([0,-33.744,w,.628,0,28.122])
    for j in range(-10,11):
        u=j*5.73
        rear.block(u,.136,12.391,5.641,.337,28.668,'slab' if j%4==1 else 'metal')
        for y in [4.77,11.31,19.871]:
            window(rear,u,.458,y,4.837,4.297,j%5==2)
        rear.block(u,.691,24.683,5.639,.284,2.274,'orange' if abs(j)<7 else 'rust')
    segment('圆厅接驳口 · 导引墙与两部楼梯预留空间')
    f.block(0,20.523,z-.169,38.941,27.591,.336,'stone')
    f.block(0,35.69,z-.211,11.072,3.69,.411,'salt')
    walks.extend([[0,7.057,34.114,38.726,z,z],[0,33.971,37.622,11.178,z,z]])
    for t in [-1,1]:
        f.block(t*12.472,33.783,14.171,14.219,.454,22.017,'second')
        parts.append([t*12.474,33.78,14.214,.429,0,24.939])
        for j in range(6):
            x=t*(6.231+j*2.443)
            f.block(x,34.138,13.823,.149,.247,20.794,'silver')
            f.block(x,33.467,13.936,.188,.225,20.633,'aluminium')
        f.block(28.489*t,6.313,20.183,18.104,.477,10.169,'sill')
        parts.append([t*28.489,6.099,18.104,.496,0,25.271])
    f.block(0,33.801,18.988,10.941,.477,12.211,'aqua')
    f.block(0,33.851,12.989,11.326,.562,.476,'iron')
    f.block(0,6.299,(z+upper)*.5,19.269,.328,upper-z,'midnight')
    parts.append([0,6.287,19.241,.391,0,upper])
    f.block(0,6.525,10.029,17.873,.317,5.918,'orange')
    art.lettering(Facade(0,6.748),'多功能廳',0,0,10.783,10.163,2.368,'opal')
    art.lettering(Facade(0,6.749),'3F',0,0,8.44,2.117,1.477,'shell')

    segment('三楼登厅梯 · 四段直跑和分流栏杆')
    for t in [-1,1]:
        x=t*13.999;start=6.091
        for j in range(4):
            y0=upper-(upper-z)*j*.25
            y1=upper-(upper-z)*(j+1)*.25
            end=start+4.881
            steps(f,x,8.261,start,end,y0,y1,18)
            walks.append([x,start-.021,end+.026,8.276,y0,y1])
            for k in [-1,1]:
                u=x+k*4.071
                f.line((u,start,y0+1.084),(u,end,y1+1.084),.069,'silver',8)
                f.beam((u,start,y0-.187),(u,end,y1-.187),.218,'iron')
                for i in range(6):f.block(u,start+i*.976,y0+.423+(y1-y0)*i/5,.081,.092,1.318,'metal')
            if j<3:
                f.block(x,end+.644,y1-.203,8.278,1.316,.406,'slab')
                walks.append([x,end-.017,end+1.337,8.261,y1,y1])
                for k in [-1,1]:f.block(x+k*4.071,end+.642,y1+1.079,.104,1.359,.119,'silver')
            start=end+1.304
        for k in [-1,1]:
            u=x+k*4.077
            parts.append([u,17.832,.189,23.541,0,upper+1.114])
        f.block(t*18.663,17.727,(z+upper)*.5,1.262,23.416,upper-z,'silver')
        parts.append([t*18.672,17.728,1.271,23.377,0,upper])
        art.lettering(Facade(pi,-33.184),'展覽藝術中心',12.316*t,0,z+6.384,10.219,1.389,'opal')
    handrail(f,-9.887,9.887,5.836,upper)
    parts.append([0,5.838,19.739,.209,0,upper+1.117])
    segment('裙摆意象 · 波浪金属屋面和上弦桁架')
    def Y(u,v):
        c=cos(u/w*pi)
        return 25.268+4.057*c*c+1.137*sin(u*.085+v*.049)*c
    n=66 if art.mid else 28
    for i in range(n):
        a=(i/n-.5)*124.251;b=((i+1)/n-.5)*124.251
        rows=[[f(x,v,Y(x,v)) for x in [a,b]] for v in [(j/16-.5)*69.873 for j in range(17)]]
        panel(rows,'foil' if i%6 else 'silver',True)
        panel([[p-ez*.341 for p in row] for row in rows],'iron')
        for j in [0,16]:
            panel([[p-ez*1.324 for p in rows[j]],rows[j]],'metal',j==0)
            tube(rows[j][0],rows[j][1],.138,'silver',7)
        if art.mid:
            for j in range(16):tube(rows[j][0],rows[j+1][0],.066,'aluminium',6,caps=False)
    for j in range(-5,6):
        v=j*6.115
        f.block(0,v,24.993,w,.289,.417,'iron')
        for i in range(24):
            x=(i-12)*5.013
            f.beam((x,v,24.992),(x+2.431,v,Y(x+2.431,v)-.363),.16,'metal')
            f.beam((x+5.013,v,24.992),(x+2.431,v,Y(x+2.431,v)-.363),.153,'metal')
        if art.mid:
            for i in range(-6,7):f.block(5.611*i,v,24.747,3.445,.153,.114,'opalWarm')
    heads.append([0,0,124.117,69.78,0,27.461])
    place_plan('garment-catwalk-hall',parts,heads,walks,site)

def catwalk(k):
    if k=='runway':runway();return '石狮服装城三楼T形秀台'
    return seats(k)

def runway():
    f=Facade(0,0);parts=[];heads=[];walks=[]
    h=upper+.735
    segment('时装发布台 · 横台、伸展示台与双侧登台梯')
    for u,v,w,d in [(0,-13.657,38.682,7.332),(0,1.354,5.438,22.721)]:
        f.block(u,v,upper+.337,w,d,.718,'iron')
        f.block(u,v,h-.076,w+.06,d+.041,.155,'shell')
        if art.mid:
            for k in [-1,1]:
                f.block(u+k*(w*.5-.058),v,h-.179,.186,d,.119,'opalCool')
                f.block(u,v+k*(d*.5-.023),h-.177,w,.151,.131,'opalWarm')
        walks.append([u,v-d*.5-.017,v+d*.5+.012,w,h,h])
    for j in range(18):
        f.block(0,-9.634+j*1.255,h+.007,5.382,.021,.014,'metal')
    for t in [-1,1]:
        g=Facade(t*pi*.5,0,0,0,13.642)
        steps(g,0,4.011,19.343,21.373,h,upper,5)
        for l in range(6):
            y=h-(l+.459)*.735/6
            walks.append([t*(19.341+(l+.5)*2.032/6),-15.645,-11.629,.362,y,y])
    # A short flight connects the catwalk tip to the visitor aisle.
    steps(f,0,5.331,12.701,14.883,h,upper,5)
    walks.append([0,12.677,14.941,5.341,h,upper])
    segment('舞台背景 · 裙摆图形与双侧幕布')
    f.block(0,-16.793,h+3.581,31.776,.678,7.282,'iron')
    f.block(0,-16.398,h+3.553,31.055,.251,6.658,'midnight')
    parts.append([0,-16.707,31.739,.954,0,h+7.192])
    for i in range(42):
        u=(i-20.5)*.721
        y=h+2.277+.841*sin(i*.318)
        for j in range(4):
            a=u-.351+j*.183;b=a+.164
            z=y+.704*cos(i*.18+j*.292)
            panel([[f(x,-16.193,z1) for x in [a,b]] for z1 in [h+.319,z]],['petrol','navy','deep','sky'][(j+i//6)%4])
    art.lettering(f,'石獅',0,-16.084,h+5.081,5.672,2.415,'opal')
    art.lettering(f,'FASHION',0,-16.051,h+3.248,10.036,.989,'opalCool')
    for t in [-1,1]:
        f.block(t*13.677,-16.076,h+4.391,.088,.154,3.816,'opalWarm')
        for j in range(20 if art.mid else 5):
            u=t*(21.637+j*.688)
            f.line((u,-16.811,h-.653),(u,-16.811,h+7.881),.387,'glaze' if j%2 else 'midnight',8)
        parts.append([t*28.181,-16.803,13.991,.957,0,h+7.831])
    segment('灯桥 · 方管桁架与投射灯组')
    for t in [-1,1]:
        u=4.382*t
        for x in [u-.218,u+.218]:
            for q in [-1,1]:
                f.line((x,-13.681,h+7.984+.239*q),(x,14.767,h+7.984+.239*q),.061,'iron')
        for k in range(40):
            v=-13.675+k*.711
            f.line((u-.219,v,h+7.75),(u+.219,v+.711,h+8.214),.044,'aluminium')
            f.line((u+.219,v,h+7.75),(u-.219,v+.711,h+8.214),.044,'aluminium')
            if k%3==0:
                f.line((u,v,h+7.774),(u-t*.268,v,h+7.316),.228,'iron',10,.259)
                f.line((u-t*.264,v,h+7.316),(u-t*.301,v,h+7.272),.206,'opalCool',12)
        heads.append([u,.621,.571,28.41,0,h+8.167])
    place_plan('garment-runway',parts,heads,walks,site)

def seats(key):
    if key=='chairs':catwalkseats();return '石狮服装城秀场观众席'
    return skirts(key)

def catwalkseats():
    f=Facade(0,0);z=upper;parts=[]
    material('wool','3c4259',.929)
    material('wine','74334b',.931)
    material('plum','923747',.912)
    for s in [-1,1]:
        segment(('南侧' if s<0 else '北侧')+'看席 · 18排每排24席')
        for j in range(18):
            u=s*(4.539+1.102*j+1.454*(j//6))
            g=Facade(-s*pi/2,0,0,u,0)
            for b in range(3):
                v=2.211+(b-1)*7.419
                mat='wool' if j>5 else 'wine' if j>1 else 'plum'
                if art.high:
                    for k in [-1,1]:
                        g.block(v*s,k*.179,z+.238,5.913,.047,.414,'iron')
                if art.mid:
                    for k in range(8):
                        x=v*s+(k-3.5)*.722
                        g.block(x,0,z+.451,.587,.509,.132,mat)
                        g.block(x,-.288,z+.791,.572,.114,.682,mat)
                        if art.high:
                            for t in [-1,1]:
                                g.block(x+t*.317,.016,z+.601,.057,.482,.073,'metal')
                                g.block(x+t*.319,-.108,z+.398,.042,.067,.428,'iron')
                            g.block(x,-.228,z+.992,.411,.021,.025,'silver')
                else:
                    g.block(v*s,0,z+.436,5.824,.531,.151,mat)
                    g.block(v*s,-.246,z+.817,5.861,.119,.701,mat)
                if j%6==0:
                    parts.append([u+2.755*s,v,6.048,5.883,0,z+1.151])
        segment(('南厅' if s<0 else '北厅')+'吸声板和安全出口指示')
        g=Facade(-s*pi/2,-37.53)
        for j in range(16):
            v=-16.957+j*2.317
            g.block(v,.015,z+4.561,2.246,.251,9.295,'midnight' if j%2 else 'iron')
            if art.mid:
                for t in [-1,1]:
                    g.block(v+t*.639,.168,z+4.632,.051,.087,8.347,'metal')
            if j in (2,8,14):
                g.block(v,.159,z+1.433,2.139,.212,2.89,'sill')
                g.block(v,.302,z+3.019,1.083,.146,.299,'petrol')
                art.lettering(g,'出口',v,.403,z+3.031,.891,.213,'opal')
    place_plan('garment-chairs',parts,[],[],site)

def skirts(key):
    if key in ['skirt-n','skirt-s']:
        s=1 if key=='skirt-n' else -1
        flowing(key,s)
        return '石狮服装城展览艺术中心'+('北翼' if s>0 else '南翼')
    return forecourt(key)

def flowing(key,s):
    f=Facade(0,0);z=deck
    segment('两层展翼 · 环抱玻璃大厅的弧形钢檐')
    parts=[];heads=[];walks=[]
    w=36.521
    def line(x):
        u=x/(.5*w)
        return 20.818-1.719*u*u+1.114*s*u
    def edge(x,v):
        q=(v+21.714)/42.588
        return 25.728-5.188*q+2.599*sin(q*pi)-x*s*.128+1.156*sin(x*.156)*q
    f.block(0,-2.173,8.564,w,39.131,21.516,'midnight')
    parts.append([0,-.906,w,41.668,0,19.353])
    for t in [-1,1]:
        g=Facade(t*pi/2,w*.5)
        for j in range(10):
            u=t*(j*4.028-19.687)
            front=u*t
            h=edge(t*.5*w,front)
            g.block(u,.142,(h-1.929)*.5,4.012,.289,h+1.919,'orange' if j<6 else 'rust')
            for k in range(2):
                window(g,u,.338,z+3.145+k*6.293,3.594,5.382,(j+k)%5==0)
            g.block(u,.507,z+6.313,4.048,.517,.271,'silver')
            if art.mid:
                for i in range(4):
                    y=z+13.11+.661*i
                    if y<h:g.block(u,.327,y,3.949,.199,.105,'amber')

    segment('橙色带状立面、穿孔面板与第一号馆标识')
    for j in range(14):
        a=(j/14-.5)*w;b=((j+1)/14-.5)*w
        center=(a+b)*.5
        v=(line(a)+line(b))*.5
        ang=atan2(line(a)-line(b),b-a)
        width=(b-a)/cos(ang)
        h=edge(center,v)
        g=Facade(ang,0,0,center,-v)
        f.block(center,(17+v)*.5,7.89,w/14+.001,v-17.013,20.537,'midnight')
        g.block(0,-.333,h*.5,width+.042,.666,h,'rust')
        window(g,0,.197,z+2.639,width-.103,5.276,j%3==0)
        window(g,0,.166,z+8.526,width-.082,5.161,j%4==0)
        g.block(0,.353,z+5.763,width+.103,.893,.843,'orange')
        g.block(0,.164,z+11.33,width+.054,.714,.498,'silver')
        upperband=h-z-11.479
        g.block(0,.291,h-.5*upperband,width+.128,.762,upperband,'orange' if j%5 else 'amber')
        g.block(0,.741,h-.593,width+.117,1.223,.617,'foil')
        g.block(0,1.361,h-.773,width+.179,.278,.174,'opalWarm')
        if art.mid:
            g.block(0,.653,z+6.128,width+.079,.283,.132,'opalWarm')
            for y in [.19,.38,.57]:
                g.block(0,.719,h-1-(upperband-1.172)*y,width+.026,.104,.077,'rust')
            if art.high:
                for k in range(9):
                    g.ball((k-4)*.262,.82,h-1.121,.053,.041,.061,'metal',6,3)
    for y in [z+5.77,z+11.531]:
        f.block(0,20.887,y,w-.911,1.431,.241,'iron')
    f.block(0,21.862,z+9.463,27.988,1.251,5.892,'midnight')
    f.block(0,22.579,z+9.437,27.53,.249,5.526,'deep' if s>0 else 'rust')
    g=Facade(0,22.759)
    art.lettering(g,'石狮服装城' if s>0 else '展览艺术中心',0,0,z+9.906,22.552,3.617,'opal')
    art.lettering(g,'SHISHI' if s>0 else 'EXHIBITION',0,0,z+7.554,11.218,.906,'opalWarm')
    for t in [-1,1]:
        f.line((12.617*t,19.229,z),(12.617*t,21.53,z+8.02),.297,'silver',10)
        f.block(14.362*t,20.376,z+9.163,.487,2.241,6.444,'metal')
        parts.append([12.614*t,20.141,.571,.86,0,z+7.579])
    f.block(0,22.142,z+5.947,w-.432,4.276,.266,'silver')
    heads.append([0,22.183,w-.376,4.366,0,z+5.961])
    segment('曲面裙顶 · 放射型铝板与外挑翼缘')
    n=36 if art.mid else 12;rows=12
    for j in range(n):
        def pt(i,k):
            t=k/rows
            u=(w+.533+4.751*t)*(i/n-.5)
            v=-21.912+t*(24.182+line(u))
            return f(u,v,edge(u,v))
        bands=[[pt(i,k) for i in [j,j+1]] for k in range(rows+1)]
        panel(bands,'foil' if j%6 else 'silver',True)
        panel([[p-ez*.307 for p in row] for row in bands],'sill')
        panel([[p-ez*.683 for p in bands[-1]],bands[-1]],'silver')
        if j in [0,n-1]:
            q=[b[1 if j else 0] for b in bands]
            panel([q,[p-ez*.663 for p in q]],'aluminium',j==0)
        if art.mid:
            for a,b in zip(bands,bands[1:]):tube(a[0],b[0],.062,'metal',6)
            tube(bands[-1][0],bands[-1][1],.114,'silver')
        # Window-top ceiling infill under the raised outer skin.
        u=(w*((j+.5)/n-.5))
        f.block(u,-1.963,18.976,w/n+.011,38.693,.215,'iron')
    place_plan('garment-'+key,parts,heads,walks,site)

terrace=2.752
def forecourt(k):
    if k=='approach':approach();return '石狮服装城展览中心迎宾阶'
    return star(k)

def approach():
    z=deck;f=Facade(0,0);parts=[];heads=[]
    walks=[[0,-5.541,5.541,114.418,z,z],[0,-10.451,-5.478,39.872,z,z],[0,5.491,14.441,52.441,z,terrace]]
    segment('展馆入口 · 中部阔阶和左右无级坡道')
    f.block(0,0,z-2.581,114.401,11.061,5.121,'rock')
    f.block(0,-7.769,z-1.213,39.881,5.331,2.361,'stone')
    f.block(0,0,z-.106,114.41,11.069,.212,'stone')
    steps(f,0,52.431,5.512,14.421,z,terrace,6)
    for t in [-1,1]:
        f.block(t*42.577,2.423,z-1.611,25.711,15.297,3.181,'stone')
        f.block(t*42.577,2.424,z-.099,25.717,15.314,.186,'taupe')
        walks.append([t*42.578,5.507,10.097,25.732,z,z])
        f.block(t*42.581,12.232,terrace-.413,25.771,4.379,.774,'rock')
        steps(f,42.574*t,25.772,10.057,14.453,z,terrace,5)
        walks.append([42.574*t,10.042,14.491,25.763,z,terrace])
        x=t*27.951
        panel([[f(x+q*1.742,v,y) for q in [-1,1]] for v,y in [(5.479,z),(14.454,terrace)]],'foil',True)
        walks.append([x,5.462,14.471,3.511,z,terrace])
        for q in [-1,1]:
            u=x+1.681*q
            f.line((u,5.534,z+1.093),(u,14.434,terrace+1.093),.063,'silver')
            f.line((u,5.534,z+.586),(u,14.434,terrace+.586),.036,'aluminium')
            for j in range(6):
                f.block(u,5.542+j*1.773,z+.48-(z-terrace)*j/5,.097,.093,1.197,'metal')
            parts.append([u,9.955,.121,8.894,0,z+1.088])
        handrail(Facade(t*pi*.5,55.303,0,0,-2.317),-7.709,7.695,0,z)
        parts.append([55.302*t,2.321,.25,15.398,0,z+1.158])
        for k in range(5):
            u=t*(32.161+k*4.948)
            lathe(u,-7.676,[(z,.51),(z+.117,.526),(z+.174,.46),(z+.529,.397),(z+.59,.276)],'slate',12)
            f.line((u,7.676,z+.588),(u,7.676,z+10.282),.079,'silver',8,.049)
            f.ball(u,7.676,z+10.315,.104,.106,.123,'oldgold')
            if art.mid:
                for j in range(2):
                    for a in range(9):
                        def flag(n,d):
                            b=n/9
                            return f(u+t*2.437*b,7.676+.403*sin(b*6.183+k)*b,z+10.06-d-b*.393)
                        panel([[flag(n,b*1.763) for n in [a,a+1]] for b in [0,1]],'scarlet' if j==0 else 'carmine',j==0)
            parts.append([u,7.676,1.015,1.064,0,z+10.338])
    if art.mid:
        for j in range(-24,25):f.block(j*2.332,0,z+.013,.036,11.051,.027,'mould')
    place_plan('garment-approach',parts,heads,walks,site)

def star(k):
    if k=='plaza':plaza();return '石狮服装城星光休闲广场'
    return water(k)

def plaza():
    f=Facade(0,0);parts=[]
    segment('星光广场 · 上层池畔步道与平台')
    z=terrace
    f.block(0,-43.556,z-1.795,102.44,25.417,3.543,'rock')
    f.block(0,-43.565,z-.127,102.448,25.422,.246,'silver')
    walks=[[0,-56.331,-30.838,102.487,z,z],[0,-30.919,-21.953,93.845,z,1.818],[0,-22.062,29.374,98.128,1.818,.828],[0,29.314,47.095,69.913,.828,.484]]
    steps(f,0,93.832,-30.889,-21.985,z,1.818,8)
    for x in [-33.62,-18.446,18.446,33.62]:
        f.line((x,-30.882,z+1.031),(x,-22.009,2.881),.067,'aluminium')
        f.line((x,-30.882,z+.561),(x,-22.009,2.371),.039,'metal')
        for j in range(8):
            f.block(x,-30.87+j*1.266,z+.418-j*.133,.093,.113,1.257,'edge')
        parts.append([x,-26.451,.169,9.116,0,z+1.121])
    segment('广场下段 · 石材拼花、导向铜条与星芒')
    def Y(v):return 1.818-(v+22.03)*.01932
    for x0,x1,start,end,m in [(-49.046,49.046,-22.091,29.361,72),(-34.947,34.947,29.361,47.09,52)]:
        n=ceil((end-start)/1.348)
        for i in range(m):
            for j in range(n):
                x=x0+(x1-x0)*(i+.5)/m;v=start+(end-start)*(j+.5)/n
                r=sqrt(x*x+(v-6.911)**2)
                c='stone' if (i//3+j//3)%2 else 'salt'
                if abs(x)>24:c='taupe' if i%7 else 'rock'
                if abs(x)<11:c='slab' if j%6 else 'slate'
                if 16.788<r<21.261:c='sand' if i%4 else 'oldgold'
                if r<16.705:c='slab'
                row=[[f(x0+(x1-x0)*u/m,t,Y(t)) for u in [i,i+1]] for t in [start+(end-start)*k/n for k in (j,j+1)]]
                panel(row,c,True)
        for x in [x0,x1]:
            panel([[f(x,t,Y(t)-dy) for t in [start,end]] for dy in [0,3.741]],'bluegrey',x==x0)
        panel([[f(x,end,Y(end)+q) for x in [x0,x1]] for q in [-2.818,-.003]],'rock')
    for j in range(16):
        a=tau*j/16
        def p(r,off,dy):
            x=r*cos(a+off);v=6.911+r*sin(a+off)
            return f(x,v,Y(v)+dy)
        length=19.936 if j%2==0 else 12.181
        for t in [-1,1]:
            panel([[p(1.154,t*.174,.044),p(5.666,t*.166,.044)],[p(1.164,0,.044),p(length,0,.044)]],'oldgold' if t==1 else 'petrol',t<0)
    for r in [5.892,15.982,16.444,21.951]:
        row=[f(r*sin(tau*j/96),v,Y(v)+.033) for j in range(97) for v in [6.911+r*cos(tau*j/96)]]
        for a,b in zip(row,row[1:]):tube(a,b,.041,'oldgold' if r<16 else 'iron',5)
    for t in [-1,1]:
        handrail(Facade(t*pi/2,51.103,0,0,43.563),-12.546,12.517,0,z)
        parts.append([51.103*t,-43.552,.251,25.157,0,z+1.141])
        for x in [12.623,23.592]:
            f.line((t*x,-22.051,1.869),(t*x,47.095,.534),.052,'bronze',6)
        # Two side staircases connect the lower square with the surrounding lanes.
        for j in range(5):
            u=t*(49.056+.667*(j+.5));y=1.171-(.284 if t>0 else .611)*(j+1)/5
            v=10.436
            f.block(u,v,y-1.043,.697,11.225,2.081,'stone' if j%2 else 'salt')
            walks.append([u,v-5.61,v+5.61,.689,y,y])
    incline(f,walks,62.133,47.053,54.793,.485,-.096,.0067,5)
    place_plan('garment-plaza',parts,[],walks,site)

def water(k):
    if k=='pool':basin();return '星光广场双水池与白栏桥'
    return commerce(k)

def basin():
    material('mirrorpool','408284',.126,.351)
    material('foam','8dbebd',.197,.074)
    segment('上坪水庭 · 双池和白色步桥栏杆')
    parts=[];f=Facade(0,0);z=terrace
    f.block(0,0,z+.051,19.063,20.162,.097,'salt')
    walks=[[0,-10.108,10.114,19.049,z+.096,z+.096]]
    for i in range(-9,10):
        f.block(0,i*1.044,z+.098,18.831,.051,.016,'bluegrey')
    for t in [-1,1]:
        u=t*28.347
        f.block(u,0,z+.123,37.266,19.756,.251,'bluegrey')
        f.block(u,0,z+.269,36.862,18.947,.069,'mirrorpool')
        for k in [-1,1]:
            f.block(u+k*18.531,0,z+.307,.707,19.957,.611,'stone')
            f.block(u+k*18.531,0,z+.623,.842,19.948,.082,'slab')
            f.block(u,k*9.651,z+.306,36.906,.631,.617,'stone')
            f.block(u,k*9.651,z+.636,37.612,.751,.063,'salt')
        parts.append([u,0,37.412,19.992,0,z+.683])
        for j in range(12):
            v=(j-5.5)*1.732
            f.block(t*9.231,v,z+.699,.313,.341,1.201,'shell')
            f.ball(t*9.231,v,z+1.347,.184,.173,.139,'silver')
        for y,r in [(.34,.068),(.794,.037),(1.19,.079)]:
            f.line((t*9.231,-9.613,z+y),(t*9.231,9.613,z+y),r,'shell',9)
        parts.append([t*9.224,0,.323,19.366,0,z+1.433])
        for j in range(7):
            x=u+(j-3)*4.775
            v=sin(j*.88)*2.841
            lathe(x,-v,[(z+.279,.444),(z+.348,.412),(z+.404,.331)],'silver',12)
            if not art.mid:continue
            for k in range(1,4):
                y=z+.311+.005*k
                lathe(x,-v,[(y,.662*k),(y+.006,.662*k+.048)],'foam',28,0,False)
            for k in range(5):
                a=k*tau/5
                p=V((x,-v,z+.379))
                for l in range(7):
                    q=(l+1)/7
                    c=V((x+q*.967*cos(a),-v+q*.968*sin(a),z+.367+q*(1-q)*(3.041+.192*j)))
                    tube(p,c,.027,'foam',5)
                    p=c
            f.ball(x,v,z+.39,.197,.197,.117,'opalCool',8,4)
    place_plan('garment-pool',parts,[],walks,site)

two=[2717.097,21443.783]
def commerce(k):
    if k=='two':second();return '石狮服装城二号馆'
    return trade(k)

def second():
    h=21.551;z=2.515;f=Facade(0,0)
    segment('二号馆 · 贯通两路的展示廊和双翼展厅')
    parts=[];heads=[];walks=[[0,-34.762,34.769,97.087,z,z]]
    f.block(0,0,.447,97.047,69.474,4.106,'rock')
    f.block(0,0,z-.089,97.113,69.538,.166,'slab')
    for s in [-1,1]:
        u=s*28.814
        f.block(u,0,11.512,39.184,68.352,18.231,'slab')
        parts.append([u,0,39.194,68.383,0,h])
        g=Facade(s*pi*.5,48.438)
        inside=Facade(-s*pi*.5,-9.213)
        for j in range(-5,6):
            a=j*6.091
            for k in range(3):
                window(g,a,.079,z+2.776+k*5.631,5.902,4.764,(j+k)%5==3)
                g.block(a,.204,z+.294+k*5.631,6.049,.566,.669,'metal')
            window(inside,a,.105,z+2.916,5.737,5.129,True)
            inside.block(a,.339,z+5.271,5.986,.277,.477,'iron')
            g.block(a,.217,20.183,6.073,.841,.581,'orange')
            for q in [-1,1]:
                g.block(a+q*2.932,.241,10.903,.144,.256,18.668,'silver')
        g.block(0,.218,21.094,68.983,.938,.869,'foil')
    f.block(0,0,8.779,96.684,68.473,.591,'silver')
    for i in range(-7,8):
        f.block(0,i*4.174,8.376,18.931,.419,.339,'iron')
        for s in [-1,1]:f.block(s*3.096,i*4.174,8.159,3.931,.261,.113,'opalCool')
    f.block(0,0,14.917,18.793,67.482,11.879,'midnight')
    heads.append([0,0,18.837,68.337,0,h])

    segment('中央通道 · 地面纹样和布样展台')
    for j in range(-10,11):
        f.block(0,j*3.226,z+.012,18.972,.058,.026,'metal')
    for s in [-1,1]:
        for a in [1.421,4.591,7.377]:f.block(s*a,0,z+.016,.061,68.47,.033,'edge')
        for j in range(7):
            v=(j-3)*8.877
            f.block(s*6.812,v,z+.543,2.546,5.916,1.081,'iron')
            f.block(s*6.815,v,z+1.083,2.689,5.971,.071,'silver')
            parts.append([s*6.813,v,2.713,5.911,0,z+1.669])
            if art.mid:
                for i in range(12):
                    y=v+(i-5.5)*.451
                    color=['violet','scarlet','orange','navy','sky','aqua','silver','amber'][(j+i)%8]
                    f.line((s*5.561,y,z+1.297),(s*7.978,y,z+1.296),.196,color,10)
                    f.line((s*5.551,y,z+1.296),(s*5.476,y,z+1.298),.058,'sand',8)
                    if i%3==1:
                        f.line((s*5.749,y-.181,z+1.597),(s*7.831,y-.18,z+1.597),.172,'foil',8)

    segment('临路正面 · 穿孔铝板、红字与外挑雨篷')
    for t in [-1,1]:
        g=Facade(0 if t==1 else pi,34.216)
        for j in range(-8,9):
            a=j*5.621
            for b in range(3):
                if not b and abs(j)<2:continue
                window(g,a,.223,z+2.929+5.642*b,5.424,4.721,b!=2 and j%3==0)
            if abs(j)>1:
                g.block(a,.513,8.414,5.674,.917,.832,'foil')
            g.block(a,.489,13.947,5.66,.768,.673,'silver')
            g.block(a,.634,19.982,5.622,.904,.694,'iron')
            if 3<abs(j)<8:
                g.block(a,.483,15.041,5.651,.874,11.983,'deep' if j<0 else 'orange')
                if art.mid:
                    for i in range(9):
                        x=a+(i-4)*.593
                        col=['slab','silver','foil'][(i+abs(j))%3]
                        g.block(x,1.011,15.652,.401,.159,10.479,col)
                        if art.high:
                            for k in range(15):
                                g.ball(x,1.106,10.877+.663*k,.088,.024,.104,'iron',7,4)
        g.block(0,1.283,14.232,39.642,1.131,8.368,'midnight')
        g.block(0,1.909,14.574,38.012,.227,6.897,'petrol')
        art.lettering(g,'石狮服装城',0,2.083,15.861,23.317,3.622,'opal')
        art.lettering(g,'2號館',0,2.097,12.479,9.744,2.077,'opalWarm')
        g.block(0,2.447,9.384,45.674,6.119,.567,'slab')
        g.block(0,5.527,9.349,45.694,.123,.218,'opalWarm')
        for s in [-1,1]:
            x=20.627*s
            g.block(x,.989,15.388,1.299,2.947,12.297,'foil')
            g.line((x,1.342,10.445),(x,5.384,9.416),.142,'metal',8)
            if art.mid:
                for i in range(4):
                    g.line((s*(12.211+2.573*i),.544,11.125),(s*(12.211+2.573*i),5.29,9.631),.079,'iron')
        heads.append([0,t*36.436,45.715,6.119,0,9.666])
    f.block(0,0,21.127,97.393,69.752,.838,'slab')
    f.block(0,0,h+.071,96.342,68.841,.191,'metal')
    for i in [-1,1]:
        for j in range(-7,8):
            u=5.675*j
            f.block(u,i*33.978,22.199,5.671,.413,1.103,'foil')
        for x in [-29.25,-14.78,14.78,29.25]:
            f.block(x,i*17.211,22.844,11.882,23.413,2.564,'silver')
            f.block(x,i*17.211,24.201,12.349,23.939,.33,'slab')
            for j in range(5):
                if art.mid:
                    v=i*(8.463+j*4.216)
                    for t in [-1,1]:
                        lathe(x+t*2.675,-v,[(24.307,1.757),(24.671,1.791)],'iron',14)
                        lathe(x+t*2.675,-v,[(24.65,1.414),(24.719,1.414)],'sill',14)
    segment('通街厅入口 · 前宽阶与后门步道')
    incline(f,walks,49.117,34.749,49.353,z,-.764,-.0084,19)
    steps(Facade(pi,0),0,32.117,34.741,40.727,z,1.379,7)
    walks.append([0,-40.743,-34.732,32.125,1.379,z])
    for u in [-21.749,-8.17,8.17,21.749]:
        base=-.764-u*.0084
        f.line((u,34.759,z+1.113),(u,49.294,base+1.166),.068,'metal')
        for j in range(9):
            h=z+(base-z)*j/8
            f.block(u,34.747+14.55*j/8,h+.423,.114,.117,1.362,'metal')
        parts.append([u,42.001,.19,14.591,0,z+1.126])
    place_plan('garment-two',parts,heads,walks,two)

blocks={}
def trade(k):
    if k in blocks:
        label,w,d,base,grid=blocks[k]
        for name,tone in [('berry','b54f5c'),('rose','dd8795'),('peach','edb4a2'),('lightblue','5c98c7'),('bluegreen','428578'),('limegreen','9cc065'),('fuchsia','bd5290'),('indigo','373c65'),('coral','e05b44'),('taupegray','8c8980'),('charcoal','323840'),('alloy','9eaaae'),('stripe','e7c769'),('basement','6a6f6d')]:material(name,tone,.694)
        market(k,label,w,d,base,grid)
        return '石狮服装城'+label+'交易楼'
    return bridges(k)

schemes={
    'nd':['deep','sky','lightblue','navy'],
    'sc':['rust','orange','amber','coral'],
    'na':['navy','indigo','silver','midnight'],
    'nb':['bluegreen','edge','aqua','petrol'],
    'sa':['rose','berry','peach','fuchsia'],
    'sb':['limegreen','coral','sky','amber','fuchsia'],
    'nc':['edge','sill','silver','aqua'],
    'sd':['violet','peach','shell','berry'],
}
def lot_height(table,w,d,x,v):
    q=max(0,min(23.9999,12+24*x/w))
    z=max(0,min(11.9999,6+12*v/d))
    i=int(q);j=int(z)
    def val(k):return table[k][i]+(q-i)*(table[k][i+1]-table[k][i])
    return val(j)+(z-j)*(val(j+1)-val(j))

def parking(w,d,b,palette,seed):
    f=Facade(0,0)
    segment('屋顶停车层 · 行车环道、停车线与遮棚')
    f.block(0,0,b-.206,w+.684,d+.833,.427,'basement')
    for a in range(4):
        span=(d if a%2 else w)
        g=Facade(a*pi*.5,(w if a%2 else d)*.5)
        g.block(0,0,b+.751,span+.167,.54,1.513,'slab')
        g.block(0,0,b+1.577,span+.296,.731,.176,'silver')
        if art.mid:
            for j in range(round(span/5.371)):
                g.block(j*5.371-span*.5+2.591,-6.661,b+.039,3.734,.176,.03,'stripe')
    if art.mid:
        for y in [-19.037,-6.293,6.294,19.039]:
            f.block(0,y-2.714,b+.037,w-23.619,.062,.053,'slab')
            n=round((w-25.716)/2.917)
            for j in range(n+1):f.block((j/n-.5)*(w-25.784),y,b+.037,.077,5.466,.039,'slab')
    for t in [-1,1]:
        u=(w*.5-16.888)*t
        f.block(u,0,b+1.458,10.586,19.617,2.834,'metal')
        f.block(u,0,b+2.988,11.363,20.316,.348,'foil')
        if art.mid:
            for x in [-1,1]:
                for k in range(4):
                    v=(k-1.5)*4.317
                    lathe(u+x*2.467,-v,[(b+3.166,1.682),(b+3.491,1.712)],'iron',12)
                    lathe(u+x*2.467,-v,[(b+3.48,1.119),(b+3.492,1.169)],'sill',12)
        for j in range(2):
            v=(6.294+12.743*j)*t
            if (t>0)==bool((j+seed)%2):
                f.block(0,v,b+2.791,w*.519,6.313,.181,'silver')
                for i in range(7):
                    f.block(w*.243*(i/3-1),v,b+1.406,.16,.26,2.781,'metal')
            n=14 if art.mid else 5
            for i in range(n):
                if (i*7+j*3+seed+t)%5==0:continue
                x=(i-n*.5)*(5.792 if art.mid else 13.09)
                col=(palette+['slab','silver','shell','iron','foil','midnight'])[(i*19+j*3+seed)% (len(palette)+6)]
                f.block(x,v,b+.696,1.891,4.219,.738,col)
                f.block(x,v-.173,b+1.167,1.561,2.557,.481,'glaze')
                if art.mid:
                    f.block(x,v-.193,b+1.43,1.493,2.235,.113,col)
                    for k in [-1,1]:
                        f.line((x-.996,v+1.299*k,b+.398),(x+.998,v+1.299*k,b+.398),.334,'charcoal',7)
                        f.block(x+.579*k,v+2.131,b+.689,.53,.042,.183,'silver')

def market(k,label,w,d,base,grid):
    f=Facade(0,0);parts=[];walks=[];heads=[]
    y=31.927-base;h=y+10.126
    cols=schemes[k];seed=list(schemes).index(k)
    def grade(x,v):return lot_height(grid,w,d,x,v)
    def at(v):
        return max(grade(x,v) for x in [-7.259,-3.64,0,3.64,7.259])+.161
    segment('贯穿式采购通廊 · 磨石地面与双面橱窗')
    gap=15.917
    for s in [-1,1]:
        x=s*(w+gap)*.25
        f.block(x,0,(h-9.291)*.5,(w-gap)*.5,d,h+9.291,'slab')
        parts.append([x,0,(w-gap)*.5,d,0,h+1.476])
    f.block(0,0,(h+y)*.5,gap+.186,d-.099,h-y+.047,'slab')
    heads.append([0,0,gap+.416,d,0,h])
    for j in range(12):
        a=d*(j/12-.5);b=a+d/12
        lo=at(a);hi=at(b)
        panel([[f(x,v,z) for x in [-7.964,7.964]] for v,z in [(a,lo),(b,hi)]],'salt' if j%2==0 else 'taupe',True)
        walks.append([0,a-.021,b+.019,15.983,lo,hi])
        for x in [-5.866,-4.487,0,4.487,5.866]:
            f.line((x,a,lo+.021),(x,b,hi+.021),.033,'gold' if x else 'silver',4)
        f.block(0,a,y-.274,15.954,.441,.577,'silver')
        f.block(0,a,y-.623,10.371,.277,.116,'opalCool')
        for s in [-1,1]:
            g=Facade(-s*pi*.5,-gap*.5)
            u=s*(a+b)*.5
            window(g,u,.048,(lo+y-.92)*.5,b-a-.24,y-lo-.919,(j+seed)%3==1)
            g.block(u,.208,y-1.021,b-a-.132,.416,.979,cols[j%len(cols)])
            if art.mid:
                g.block(u,.34,(hi+lo)*.5+.397,b-a-.111,.782,.748,'metal')
                if j%4==0:art.lettering(g,label,u,.536,y-1.016,2.257,.724,'opal')
    for t in [-1,1]:
        a=d*.5*t
        y0=at(a)
        for j in range(6):
            x=(j-2.5)*2.646
            u=grade(x,a)+.014
            walks.append([x,a-.014,a+2.484,2.673,y0,u] if t==1 else [x,a-2.484,a+.013,2.673,u,y0])
            panel([[f(q,r,z) for q in [x-1.334,x+1.334]] for r,z in [(a,y0),(a+t*2.465,u)]],'silver',t>0)

    segment('里巷与临街面 · 层间遮阳带和经纬机理')
    for j in range(4):
        span=d if j%2 else w
        g=Facade(j*pi/2,(w if j%2 else d)*.5)
        n=2*round(span/15.728)
        step=span/n
        for i in range(n):
            u=(i+.5-n*.5)*step
            x,b,_=g(u,0,0);bottom=grade(x,-b)+.044
            tint=cols[(i//3+seed+j)%len(cols)]
            void=j%2==0 and abs(u)<8.161
            if not void:
                g.block(u,.134,(bottom+y)*.5,step-.098,.341,y-bottom,tint)
                window(g,u,.353,bottom+2.254,step-.688,4.217,i%5==3)
                if art.mid:
                    g.block(u,.594,bottom+4.537,step-.336,.211,.687,'midnight')
                    for l in range(5):g.block(u+step*((l-2)/6),.753,bottom+4.537,.527,.136,.314,'silver')
                    for sign in [-1,1]:
                        g.block(u+sign*(step*.5-.179),.446,(bottom+y)*.5,.264,.472,y-bottom,'foil')
                if y-bottom>6.859:
                    for l in range(3):
                        g.block(u,.463,y-.613-l*.393,step-.729,.419,.189,'silver')
            for k1 in range(2):
                z=y+k1*4.998
                g.block(u,.152,z+2.548,step-.035,.489,4.957,tint if i%4 else 'metal')
                if j>0 or abs(u)>20.572:
                    window(g,u,.442,z+2.453,step-.628,3.268,k1==0 and i%5==2)
                g.block(u,.721,z+.071,step+.03,1.352,.187,'slab')
                if art.mid:
                    g.block(u,1.421,z+.183,step-.01,.122,.104,'opalCool' if seed%2==0 else 'opalWarm')
                    for m in [-1,1]:
                        g.block(u+step*.439*m,.691,z+2.486,.188,.614,4.778,'slab')
        g.block(0,.533,h-.352,span+1.53,1.428,.846,'slab')
        g.block(0,.596,h+.334,span+1.418,1.439,.683,cols[j%len(cols)])

    segment('主入口 · 交易区编号、铝板与灯箱')
    g=Facade(0,d*.5)
    g.block(0,.921,y+4.769,42.741,1.423,9.666,'iron')
    g.block(0,1.693,y+4.841,41.918,.226,9.058,cols[0])
    for t in [-1,1]:
        x=t*20.995
        g.block(x,1.311,y+4.776,1.157,1.974,10.276,'slab')
        g.block(x,2.343,y+4.821,.273,.063,9.859,'opalWarm')
        g.block(0,1.896,y+4.758+t*4.29,40.944,.429,.161,'silver')
        g.block(t*6.733,2.172,y+.127,12.441,4.681,.186,'silver')
    art.lettering(g,'石狮服装城',-5.633,1.927,y+5.326,23.534,4.918,'opal')
    art.lettering(g,label,13.059,1.977,y+4.826,10.274,6.653,'opalWarm')
    g.block(0,2.529,y-.089,27.831,4.706,.217,'iron')
    g.block(0,4.976,y-.039,27.939,.322,.389,'opalCool')
    heads.append([0,d*.5+2.666,27.888,4.768,0,y+.096])

    decorated_front(g,label,w,y,h,cols,seed)
    parking(w,d,h,cols,seed)
    place_plan('garment-'+k,parts,heads,walks)

def decorated_front(g,label,w,y,h,cols,seed):
    if seed>=2:return historic_account(g,label,w,y,h,cols,seed)
    for t in [-1,1]:
        n=9
        for j in range(n):
            size=(w*.5-24.079)/n
            x=t*(22.897+(j+.5)*size)
            tint=cols[int(j*3.99/n)]
            if j in (2,5,6):
                g.block(x,1.251,y+5.271,size-.054,1.351,10.211,'iron')
                g.block(x,1.979,y+5.273,size-.458,.142,9.789,'slab')
                g.block(x,2.097,y+5.271,size-.948,.161,9.267,tint)
                art.lettering(g,label[1],x,2.207,y+6.539,size*.651,5.262,'shell')
                art.lettering(g,'男裝' if seed==0 else '女裝',x,2.212,y+2.547,size*.664,1.901,'foil')
            else:
                for i in range(12 if art.mid else 4):
                    m=12 if art.mid else 4
                    u=x+size*((i+.5)/m-.5)
                    g.block(u,1.572,y+5.217,.49*size/m,1.197,10.366,tint)
                    if art.high:
                        for k in range(13):
                            g.block(u,2.191,y+.665+k*.739,.161,.081,.217,'iron')
            g.block(x,1.696,h+.31,size+.029,1.417,.719,tint)
            g.block(x,2.477,h+.116,size,.106,.075,'opalCool' if seed==0 else 'opalWarm')

blocks['nd']=('北D',193,76,24.71,[[-2.29,-1.98,-1.6,-1.11,-0.63,-0.19,0.23,0.61,0.97,1.21,1.4,1.59,1.68,1.69,1.7,1.65,1.43,1.17,0.9,0.43,-0.08,-0.6,-1.24,-1.95,-2.65],[-2.43,-2.07,-1.73,-1.25,-0.76,-0.32,0.07,0.43,0.79,1.07,1.28,1.49,1.63,1.64,1.6,1.52,1.29,1.02,0.76,0.34,-0.14,-0.62,-1.21,-1.92,-2.64],[-2.64,-2.26,-1.87,-1.44,-0.99,-0.55,-0.14,0.24,0.61,0.93,1.14,1.35,1.48,1.43,1.35,1.28,1.09,0.86,0.62,0.26,-0.22,-0.72,-1.25,-1.93,-2.66],[-2.85,-2.47,-2.08,-1.66,-1.22,-0.78,-0.35,0.03,0.41,0.78,0.9,1.02,1.13,1.14,1.1,1.03,0.89,0.66,0.43,0.14,-0.37,-0.89,-1.42,-2.04,-2.69],[-3.08,-2.68,-2.3,-1.89,-1.45,-1.01,-0.57,-0.22,0.07,0.36,0.53,0.66,0.78,0.82,0.79,0.75,0.68,0.39,0.1,-0.19,-0.61,-1.07,-1.6,-2.19,-2.83],[-3.36,-2.94,-2.52,-2.12,-1.68,-1.28,-0.91,-0.64,-0.36,-0.07,0.15,0.28,0.42,0.51,0.46,0.35,0.24,0.03,-0.25,-0.54,-0.92,-1.36,-1.8,-2.33,-2.97],[-3.64,-3.22,-2.79,-2.41,-2.05,-1.68,-1.31,-1,-0.75,-0.5,-0.24,-0.1,0,0.05,-0.02,-0.13,-0.24,-0.42,-0.65,-0.89,-1.23,-1.67,-2.13,-2.6,-3.09],[-3.9,-3.54,-3.16,-2.78,-2.42,-2.07,-1.7,-1.36,-1.11,-0.87,-0.68,-0.63,-0.58,-0.53,-0.56,-0.63,-0.72,-0.87,-1.1,-1.34,-1.61,-2.02,-2.49,-2.95,-3.44],[-4.21,-3.89,-3.53,-3.15,-2.78,-2.43,-2.08,-1.73,-1.57,-1.42,-1.26,-1.19,-1.16,-1.11,-1.1,-1.17,-1.24,-1.34,-1.59,-1.86,-2.12,-2.48,-2.86,-3.31,-3.79],[-4.53,-4.23,-3.87,-3.51,-3.15,-2.81,-2.55,-2.28,-2.12,-1.99,-1.84,-1.73,-1.7,-1.67,-1.64,-1.75,-1.86,-1.97,-2.16,-2.37,-2.64,-2.96,-3.35,-3.73,-4.12],[-4.83,-4.57,-4.21,-3.88,-3.57,-3.35,-3.1,-2.84,-2.63,-2.52,-2.41,-2.28,-2.25,-2.27,-2.29,-2.39,-2.5,-2.61,-2.77,-2.98,-3.18,-3.45,-3.81,-4.16,-4.52],[-5.08,-4.87,-4.65,-4.34,-4.03,-3.77,-3.59,-3.39,-3.15,-3.03,-2.94,-2.88,-2.91,-2.93,-2.96,-3.03,-3.14,-3.25,-3.39,-3.59,-3.78,-3.96,-4.23,-4.58,-4.93],[-5.38,-5.17,-4.96,-4.75,-4.49,-4.2,-4.01,-3.83,-3.67,-3.63,-3.57,-3.51,-3.52,-3.58,-3.62,-3.67,-3.78,-3.89,-3.98,-4.16,-4.34,-4.53,-4.77,-5.04,-5.34]])

blocks['sc']=('南C',198,76,24.78,[[-1.1,-0.38,0.33,0.97,1.4,1.84,2.24,2.4,2.56,2.74,2.69,2.61,2.54,2.23,1.87,1.51,1.12,0.7,0.25,-0.22,-0.71,-1.21,-1.7,-2.12,-2.56],[-0.99,-0.32,0.28,0.87,1.29,1.72,2.16,2.35,2.51,2.67,2.66,2.44,2.23,1.96,1.62,1.26,0.89,0.47,0.04,-0.38,-0.9,-1.41,-1.93,-2.31,-2.68],[-1.07,-0.45,0.15,0.75,1.2,1.62,2.04,2.31,2.41,2.39,2.31,2.12,1.91,1.67,1.33,1,0.65,0.22,-0.25,-0.73,-1.16,-1.62,-2.14,-2.57,-2.93],[-1.23,-0.62,0.01,0.62,1.12,1.54,1.85,2,1.98,1.96,1.93,1.75,1.58,1.38,1.05,0.68,0.25,-0.15,-0.61,-1.09,-1.53,-1.94,-2.36,-2.82,-3.18],[-1.39,-0.78,-0.16,0.46,0.89,1.13,1.36,1.57,1.56,1.54,1.52,1.37,1.2,0.96,0.63,0.2,-0.22,-0.63,-1.03,-1.44,-1.9,-2.32,-2.72,-3.1,-3.38],[-1.56,-0.95,-0.48,0,0.47,0.66,0.87,1.1,1.13,1.11,1.1,0.91,0.62,0.34,0.04,-0.31,-0.7,-1.12,-1.51,-1.91,-2.29,-2.64,-3.02,-3.4,-3.69],[-1.89,-1.4,-0.97,-0.51,-0.03,0.23,0.42,0.61,0.71,0.56,0.42,0.24,0,-0.28,-0.57,-0.91,-1.26,-1.6,-1.98,-2.35,-2.73,-3.04,-3.32,-3.7,-4.02],[-2.35,-1.86,-1.4,-0.97,-0.54,-0.19,-0.03,0.01,0,-0.15,-0.3,-0.45,-0.69,-0.93,-1.18,-1.52,-1.85,-2.19,-2.48,-2.79,-3.16,-3.5,-3.78,-4.06,-4.36],[-2.77,-2.31,-1.84,-1.41,-1.04,-0.82,-0.79,-0.75,-0.71,-0.86,-1.01,-1.15,-1.38,-1.62,-1.88,-2.13,-2.43,-2.77,-3.08,-3.35,-3.62,-3.96,-4.24,-4.44,-4.63],[-3.13,-2.7,-2.36,-2.1,-1.84,-1.57,-1.53,-1.51,-1.47,-1.57,-1.72,-1.88,-2.09,-2.35,-2.62,-2.87,-3.1,-3.35,-3.68,-3.95,-4.2,-4.37,-4.51,-4.71,-4.9],[-3.6,-3.3,-3.01,-2.83,-2.63,-2.36,-2.26,-2.24,-2.22,-2.31,-2.5,-2.69,-2.89,-3.11,-3.35,-3.61,-3.85,-4.08,-4.27,-4.4,-4.56,-4.73,-4.87,-5,-5.17],[-4.22,-3.97,-3.68,-3.47,-3.3,-3.13,-2.99,-3.01,-3.05,-3.11,-3.31,-3.5,-3.69,-3.91,-4.13,-4.35,-4.52,-4.64,-4.75,-4.84,-4.92,-5.08,-5.24,-5.37,-5.5],[-4.69,-4.53,-4.35,-4.1,-3.93,-3.84,-3.77,-3.86,-3.9,-3.93,-4.11,-4.3,-4.49,-4.71,-4.84,-4.94,-5.03,-5.11,-5.23,-5.33,-5.41,-5.49,-5.6,-5.66,-5.67]])

def historic_account(g,label,w,y,h,cols,seed):
    def fin(x,z,b,tint):
        g.block(x,1.542,z,.874*b,1.013,3.961,tint)
        g.block(x,2.122,z,.554*b,.206,3.358,'second')
        g.block(x,2.261,z,.117,.101,3.464,'metal')
    names={'北A':'品牌男装','北B':'男装市场','北C':'时尚男装','南A':'女装市场','南B':'童装市场','南D':'时尚女装'}
    for t in [-1,1]:
        for j in range(7):
            b=(w*.5-22.941)/7
            x=t*(22.136+(j+.5)*b)
            tint=cols[(j+seed)%len(cols)]
            if j==2 or j==5:
                g.block(x,1.077,y+4.616,b-.046,1.783,10.221,'iron')
                g.block(x,1.961,y+4.724,b-.383,.236,9.726,tint)
                for k in [-1,1]:
                    g.block(x+k*(b*.5-.481),2.119,y+4.656,.102,.081,9.174,'foil')
                    g.block(x,2.123,y+4.671+k*4.518,b-.937,.078,.103,'aluminium')
                art.lettering(g,names[label] if j==2 else label,x,2.177,y+4.91,b*.466,8.517,'opal',True)
            elif label=='南B':
                g.block(x,1.177,y+4.977,b-.11,1.147,9.826,tint)
                for k in [0,1]:
                    z=y+2.461+4.924*k
                    g.line((x,1.636,z),(x,1.929,z),1.76,'shell',24)
                    g.line((x,1.921,z),(x,1.979,z),1.418,'aqua',24)
                    g.block(x,2.023,z,2.768,.109,.135,'foil')
                    g.block(x,2.029,z,.176,.121,2.777,'foil')
                    for i in range(5):
                        a=i*tau/5
                        g.ball(x+2.217*cos(a),1.966,z+2.004*sin(a),.179,.117,.15,'opalWarm')
            elif label in ['北A','北B']:
                for k in range(9):
                    u=x+b*(k-4)*.103
                    g.block(u,1.148,y+5.441,.289,.546,8.764,tint)
                    if k in [1,7]:g.block(u,1.474,y+5.524,.146,.033,7.942,'opalCool')
                for k in [1,2]:
                    g.block(x,1.556,y+4.877*k,b+.066,.415,.549,'metal')
            elif label in ['南A','南D']:
                g.block(x,1.082,y+5.621,b-.035,.993,10.245,cols[0])
                for k in [0,1]:
                    z=y+2.459+k*4.899
                    fin(x,z,b*.943,tint)
                    for i in [-1,1]:
                        g.block(x+i*.428*b,2.136,z,.23,.38,4.663,'silver')
                if art.mid:
                    for i in range(9):
                        a=i*tau/9
                        g.ball(x+.764*cos(a),1.671,h+.817+.661*sin(a),.351,.298,.378,'rose' if i%2 else 'shell',7,4)
                    g.ball(x,1.822,h+.791,.626,.351,.631,'gold')
            else:
                for i in range(3):
                    u=x+(i-1)*b*.312
                    fin(u,y+2.635,b*.302,tint)
                    fin(u,y+7.514,b*.302,'aluminium' if i==1 else tint)
            g.block(x,1.416,h+.503,b+.059,1.471,.754,cols[0] if label!='南B' else tint)
    if seed in [2,3,6]:
        for t in [-1,1]:
            g.block(t*32.612,.512,h+1.736,10.585,.949,2.744,'slab')
            art.lettering(g,label,t*32.612,1.076,h+1.714,5.477,2.331,cols[0])

blocks['na']=('北A',157.8,84,23.35,[[-0.78,-0.66,-0.51,-0.4,-0.32,-0.21,-0.1,0.01,0.11,0.21,0.31,0.41,0.51,0.64,0.8,0.97,1.18,1.45,1.71,1.96,2.18,2.39,2.61,2.76,2.85],[-0.86,-0.71,-0.56,-0.43,-0.33,-0.23,-0.13,-0.03,0.07,0.17,0.27,0.37,0.47,0.63,0.8,0.97,1.21,1.41,1.62,1.85,2.07,2.28,2.5,2.7,2.79],[-0.91,-0.77,-0.62,-0.47,-0.36,-0.26,-0.16,-0.06,0.03,0.13,0.23,0.33,0.46,0.61,0.73,0.87,1.07,1.28,1.5,1.74,1.96,2.17,2.39,2.6,2.74],[-0.97,-0.82,-0.67,-0.52,-0.4,-0.3,-0.2,-0.1,0,0.1,0.19,0.27,0.35,0.48,0.6,0.76,0.93,1.14,1.38,1.62,1.85,2.06,2.23,2.39,2.52],[-1.03,-0.88,-0.73,-0.58,-0.44,-0.34,-0.24,-0.14,-0.07,0.02,0.1,0.16,0.22,0.34,0.48,0.64,0.8,1.02,1.26,1.46,1.64,1.8,1.96,2.12,2.29],[-1.1,-0.93,-0.78,-0.63,-0.47,-0.37,-0.27,-0.18,-0.14,-0.07,0.01,0.06,0.1,0.21,0.36,0.52,0.65,0.81,1.01,1.2,1.37,1.53,1.69,1.86,2.02],[-1.18,-0.97,-0.81,-0.64,-0.51,-0.41,-0.31,-0.25,-0.21,-0.16,-0.1,-0.05,0,0.06,0.19,0.32,0.43,0.56,0.76,0.94,1.1,1.26,1.43,1.59,1.74],[-1.21,-0.98,-0.81,-0.65,-0.55,-0.45,-0.35,-0.32,-0.29,-0.25,-0.2,-0.14,-0.09,-0.13,-0.01,0.12,0.22,0.32,0.51,0.67,0.83,0.99,1.13,1.28,1.41],[-1.24,-1,-0.81,-0.68,-0.58,-0.48,-0.41,-0.35,-0.28,-0.29,-0.28,-0.22,-0.22,-0.26,-0.2,-0.09,0.01,0.1,0.24,0.4,0.56,0.68,0.81,0.95,1.06],[-1.27,-1.03,-0.82,-0.71,-0.56,-0.43,-0.38,-0.31,-0.26,-0.32,-0.36,-0.31,-0.35,-0.4,-0.4,-0.29,-0.18,-0.08,-0.03,0.13,0.29,0.38,0.49,0.62,0.7],[-1.29,-1.02,-0.76,-0.61,-0.47,-0.38,-0.34,-0.28,-0.29,-0.36,-0.42,-0.44,-0.46,-0.48,-0.54,-0.45,-0.34,-0.29,-0.27,-0.14,-0.02,0.08,0.18,0.27,0.37],[-1.21,-0.94,-0.7,-0.52,-0.38,-0.34,-0.3,-0.26,-0.32,-0.36,-0.41,-0.5,-0.52,-0.54,-0.63,-0.61,-0.51,-0.5,-0.49,-0.41,-0.31,-0.19,-0.08,-0.03,0.07],[-1.14,-0.88,-0.64,-0.42,-0.34,-0.3,-0.21,-0.23,-0.26,-0.29,-0.41,-0.55,-0.57,-0.63,-0.72,-0.77,-0.73,-0.7,-0.65,-0.66,-0.53,-0.41,-0.36,-0.33,-0.24]])

blocks['nb']=('北B',157.8,92.5,22.65,[[-3.2,-3.19,-3.23,-3.25,-3.22,-3.21,-3.22,-3.26,-3.29,-3.33,-3.36,-3.39,-3.4,-3.36,-3.3,-3.23,-3.14,-3.04,-2.91,-2.81,-2.69,-2.54,-2.4,-2.26,-2.11],[-2.62,-2.59,-2.63,-2.6,-2.58,-2.58,-2.63,-2.69,-2.74,-2.7,-2.73,-2.76,-2.72,-2.69,-2.64,-2.55,-2.46,-2.38,-2.25,-2.14,-2.01,-1.8,-1.64,-1.5,-1.36],[-2.05,-2.02,-2.03,-2.05,-2.08,-2.07,-2.08,-2.14,-2.14,-2.1,-2.09,-2.09,-2.05,-2.03,-1.99,-1.92,-1.86,-1.73,-1.58,-1.47,-1.29,-1.07,-0.88,-0.74,-0.6],[-1.61,-1.62,-1.56,-1.59,-1.6,-1.56,-1.53,-1.58,-1.54,-1.5,-1.48,-1.5,-1.52,-1.51,-1.39,-1.33,-1.24,-1.08,-0.91,-0.77,-0.56,-0.34,-0.16,-0.05,0.06],[-1.23,-1.19,-1.12,-1.12,-1.1,-1.06,-1.02,-1.03,-1.05,-1.07,-1.02,-1,-1.02,-0.94,-0.82,-0.74,-0.59,-0.43,-0.29,-0.12,0.04,0.21,0.43,0.59,0.7],[-0.84,-0.77,-0.69,-0.65,-0.68,-0.71,-0.7,-0.63,-0.65,-0.64,-0.56,-0.5,-0.48,-0.36,-0.25,-0.16,-0.07,0.03,0.19,0.43,0.6,0.79,1.02,1.23,1.37],[-0.46,-0.47,-0.48,-0.4,-0.41,-0.44,-0.35,-0.25,-0.25,-0.18,-0.1,-0.03,0,0.03,0.05,0.23,0.35,0.45,0.7,0.96,1.15,1.38,1.61,1.8,1.94],[-0.3,-0.3,-0.27,-0.17,-0.14,-0.11,0,0.1,0.16,0.16,0.16,0.21,0.28,0.31,0.42,0.61,0.77,0.95,1.21,1.48,1.66,1.82,1.97,2.18,2.38],[-0.13,-0.14,-0.05,0.05,0.14,0.18,0.21,0.25,0.35,0.35,0.36,0.46,0.56,0.6,0.79,0.99,1.17,1.35,1.52,1.71,1.99,2.15,2.31,2.56,2.82],[-0.01,0.07,0.11,0.15,0.23,0.3,0.33,0.4,0.51,0.55,0.61,0.71,0.81,0.93,1.05,1.18,1.37,1.57,1.75,1.99,2.26,2.48,2.7,2.95,3.2],[0,0.12,0.16,0.21,0.32,0.41,0.46,0.56,0.66,0.76,0.81,0.86,0.93,1.07,1.2,1.34,1.57,1.79,1.99,2.27,2.54,2.79,2.98,3.16,3.34],[0.01,0.15,0.21,0.3,0.41,0.52,0.59,0.65,0.71,0.82,0.88,0.93,1.06,1.21,1.34,1.55,1.77,2,2.22,2.43,2.65,2.92,3.13,3.32,3.47],[0.02,0.16,0.27,0.36,0.43,0.52,0.6,0.66,0.74,0.86,0.96,1.04,1.19,1.35,1.51,1.67,1.84,2.04,2.29,2.51,2.75,3.03,3.29,3.46,3.61]])

blocks['sa']=('南A',157.8,86,24.9,[[2.35,2.17,2.08,2,1.84,1.71,1.59,1.4,1.27,1.12,0.96,0.86,0.75,0.64,0.58,0.53,0.46,0.36,0.25,0.11,0,-0.13,-0.25,-0.35,-0.43],[2.23,2.09,2.02,1.94,1.81,1.62,1.42,1.28,1.21,1.05,0.92,0.83,0.74,0.65,0.6,0.52,0.44,0.31,0.18,0.06,-0.04,-0.17,-0.28,-0.37,-0.46],[2.05,1.96,1.82,1.68,1.61,1.45,1.25,1.18,1.12,0.99,0.9,0.8,0.67,0.59,0.5,0.41,0.35,0.24,0.11,0,-0.1,-0.21,-0.31,-0.4,-0.53],[1.73,1.7,1.57,1.46,1.39,1.28,1.14,1.08,1.02,0.91,0.76,0.61,0.52,0.48,0.38,0.31,0.25,0.17,0.05,-0.05,-0.16,-0.28,-0.41,-0.54,-0.64],[1.41,1.45,1.32,1.24,1.17,1.11,0.99,0.87,0.75,0.69,0.55,0.39,0.37,0.36,0.27,0.21,0.15,0.08,-0.06,-0.2,-0.35,-0.42,-0.54,-0.67,-0.76],[1.1,1.13,1.09,0.97,0.85,0.78,0.7,0.58,0.49,0.44,0.33,0.25,0.23,0.21,0.15,0.05,-0.06,-0.14,-0.25,-0.39,-0.5,-0.58,-0.68,-0.78,-0.88],[0.74,0.74,0.71,0.59,0.47,0.45,0.41,0.29,0.24,0.19,0.12,0.07,0,-0.07,-0.09,-0.19,-0.29,-0.36,-0.44,-0.58,-0.65,-0.73,-0.81,-0.96,-1.1],[0.31,0.32,0.32,0.21,0.15,0.13,0.11,0.04,-0.05,-0.14,-0.18,-0.24,-0.31,-0.34,-0.34,-0.42,-0.51,-0.57,-0.64,-0.73,-0.85,-0.96,-1.09,-1.23,-1.38],[-0.11,-0.11,-0.11,-0.16,-0.18,-0.22,-0.27,-0.34,-0.43,-0.52,-0.52,-0.54,-0.61,-0.61,-0.61,-0.65,-0.73,-0.83,-0.92,-1,-1.11,-1.22,-1.37,-1.51,-1.65],[-0.54,-0.54,-0.53,-0.54,-0.58,-0.63,-0.68,-0.73,-0.82,-0.86,-0.85,-0.85,-0.88,-0.89,-0.91,-0.93,-1.03,-1.12,-1.2,-1.26,-1.37,-1.5,-1.65,-1.79,-1.91],[-0.95,-0.94,-0.93,-0.95,-0.99,-1.04,-1.08,-1.13,-1.2,-1.19,-1.19,-1.18,-1.2,-1.22,-1.24,-1.26,-1.33,-1.41,-1.48,-1.54,-1.64,-1.78,-1.92,-2.07,-2.23],[-1.35,-1.34,-1.35,-1.37,-1.4,-1.44,-1.49,-1.52,-1.53,-1.53,-1.52,-1.52,-1.52,-1.54,-1.56,-1.58,-1.62,-1.69,-1.75,-1.79,-1.9,-2.03,-2.17,-2.36,-2.54],[-1.75,-1.74,-1.76,-1.78,-1.78,-1.8,-1.82,-1.84,-1.87,-1.86,-1.86,-1.85,-1.85,-1.87,-1.89,-1.89,-1.88,-1.92,-1.95,-2.01,-2.15,-2.29,-2.44,-2.64,-2.85]])

blocks['sb']=('南B',157.8,92.5,24.29,[[-1.55,-1.79,-2.01,-2.17,-2.4,-2.62,-2.84,-2.9,-2.95,-3,-3.05,-3.05,-3.05,-3.02,-2.99,-3.01,-3,-2.98,-2.97,-3.02,-3.07,-3.12,-3.14,-3.16,-3.17],[-0.93,-1.17,-1.4,-1.62,-1.83,-2.04,-2.23,-2.32,-2.37,-2.43,-2.48,-2.5,-2.48,-2.45,-2.42,-2.41,-2.41,-2.41,-2.41,-2.44,-2.49,-2.53,-2.54,-2.56,-2.56],[-0.32,-0.56,-0.8,-1.01,-1.22,-1.43,-1.6,-1.75,-1.8,-1.85,-1.9,-1.94,-1.92,-1.91,-1.89,-1.85,-1.85,-1.85,-1.86,-1.87,-1.91,-1.93,-1.95,-1.98,-2.01],[0.27,0.03,-0.19,-0.4,-0.61,-0.8,-0.98,-1.15,-1.23,-1.3,-1.36,-1.41,-1.4,-1.39,-1.35,-1.3,-1.3,-1.3,-1.3,-1.3,-1.36,-1.44,-1.52,-1.54,-1.57],[0.86,0.62,0.41,0.2,0,-0.2,-0.42,-0.61,-0.71,-0.78,-0.84,-0.87,-0.89,-0.86,-0.82,-0.77,-0.74,-0.81,-0.87,-0.92,-0.97,-1.05,-1.1,-1.11,-1.13],[1.45,1.23,0.96,0.69,0.5,0.28,0.06,-0.07,-0.19,-0.26,-0.3,-0.34,-0.37,-0.35,-0.37,-0.38,-0.39,-0.45,-0.52,-0.55,-0.58,-0.65,-0.67,-0.69,-0.7],[1.86,1.64,1.37,1.13,0.96,0.76,0.58,0.46,0.35,0.27,0.18,0.08,0,-0.02,-0.03,-0.05,-0.06,-0.1,-0.15,-0.18,-0.21,-0.25,-0.33,-0.41,-0.48],[2.2,2.04,1.77,1.59,1.43,1.24,1.11,0.9,0.7,0.59,0.49,0.38,0.34,0.31,0.3,0.28,0.27,0.25,0.19,0.1,0.01,-0.05,-0.13,-0.21,-0.26],[2.54,2.42,2.23,2.01,1.77,1.56,1.35,1.15,1,0.89,0.79,0.72,0.68,0.65,0.63,0.57,0.5,0.44,0.35,0.26,0.19,0.14,0.06,0,-0.04],[2.82,2.63,2.46,2.21,1.97,1.79,1.6,1.41,1.3,1.2,1.1,1.04,0.95,0.85,0.79,0.72,0.66,0.59,0.52,0.44,0.38,0.32,0.27,0.18,0.08],[2.9,2.76,2.66,2.41,2.21,2.03,1.85,1.71,1.56,1.4,1.28,1.18,1.08,1.01,0.94,0.88,0.82,0.75,0.69,0.62,0.52,0.42,0.32,0.22,0.12],[3,2.9,2.8,2.63,2.44,2.19,1.98,1.83,1.66,1.52,1.42,1.32,1.23,1.17,1.1,1.04,0.95,0.86,0.76,0.66,0.56,0.46,0.36,0.26,0.18],[3.14,3.01,2.83,2.7,2.45,2.2,2.06,1.93,1.76,1.65,1.56,1.46,1.39,1.28,1.16,1.09,1,0.9,0.8,0.7,0.6,0.5,0.4,0.3,0.25]])

blocks['nc']=('北C',160,80,21.24,[[-1.7,-1.27,-0.83,-0.4,-0.02,0.21,0.45,0.7,0.9,0.97,1.04,1.08,1.08,1.03,0.99,0.94,0.87,0.75,0.63,0.53,0.43,0.32,0.18,0.03,-0.11],[-1.76,-1.35,-0.95,-0.52,-0.08,0.16,0.4,0.63,0.83,0.87,0.91,0.95,0.99,0.93,0.87,0.82,0.77,0.65,0.53,0.39,0.23,0.05,-0.1,-0.26,-0.41],[-1.84,-1.41,-1,-0.6,-0.19,0.08,0.27,0.46,0.65,0.74,0.79,0.83,0.87,0.84,0.78,0.72,0.65,0.5,0.33,0.17,0.01,-0.18,-0.36,-0.54,-0.7],[-1.93,-1.46,-1.09,-0.75,-0.41,-0.1,0.09,0.28,0.47,0.62,0.66,0.7,0.74,0.74,0.64,0.53,0.43,0.3,0.12,-0.06,-0.22,-0.39,-0.58,-0.77,-0.96],[-2.11,-1.66,-1.32,-0.98,-0.64,-0.29,-0.09,0.1,0.29,0.48,0.53,0.53,0.52,0.52,0.42,0.31,0.21,0.11,-0.07,-0.25,-0.43,-0.61,-0.82,-1.04,-1.27],[-2.35,-1.9,-1.51,-1.19,-0.86,-0.53,-0.27,-0.08,0.06,0.19,0.26,0.27,0.27,0.27,0.2,0.1,-0.01,-0.11,-0.27,-0.46,-0.68,-0.89,-1.12,-1.36,-1.58],[-2.58,-2.14,-1.71,-1.39,-1.06,-0.79,-0.56,-0.43,-0.3,-0.17,-0.06,-0.03,0,0.01,-0.02,-0.12,-0.24,-0.38,-0.54,-0.75,-0.97,-1.18,-1.41,-1.65,-1.89],[-2.79,-2.36,-1.97,-1.7,-1.44,-1.19,-0.93,-0.78,-0.65,-0.52,-0.39,-0.35,-0.33,-0.3,-0.31,-0.42,-0.56,-0.7,-0.83,-1.05,-1.26,-1.48,-1.69,-1.93,-2.17],[-3.12,-2.76,-2.4,-2.1,-1.84,-1.59,-1.33,-1.14,-1.01,-0.88,-0.75,-0.71,-0.72,-0.73,-0.73,-0.8,-0.9,-1.01,-1.15,-1.34,-1.55,-1.77,-2,-2.23,-2.48],[-3.52,-3.2,-2.84,-2.5,-2.24,-1.99,-1.73,-1.5,-1.41,-1.32,-1.24,-1.17,-1.15,-1.15,-1.15,-1.18,-1.29,-1.39,-1.5,-1.64,-1.87,-2.11,-2.34,-2.57,-2.8],[-3.86,-3.55,-3.24,-2.92,-2.64,-2.42,-2.21,-2,-1.89,-1.8,-1.72,-1.63,-1.61,-1.6,-1.59,-1.58,-1.68,-1.81,-1.93,-2.05,-2.25,-2.45,-2.68,-2.91,-3.15],[-4.19,-3.88,-3.61,-3.36,-3.14,-2.95,-2.74,-2.52,-2.37,-2.29,-2.2,-2.11,-2.07,-2.06,-2.07,-2.07,-2.13,-2.24,-2.37,-2.49,-2.66,-2.86,-3.06,-3.26,-3.49],[-4.57,-4.35,-4.1,-3.84,-3.59,-3.41,-3.23,-3.05,-2.85,-2.77,-2.68,-2.61,-2.54,-2.57,-2.57,-2.58,-2.61,-2.71,-2.82,-2.93,-3.07,-3.27,-3.43,-3.57,-3.72]])

blocks['sd']=('南D',172,80,23.74,[[-1.48,-1.1,-0.79,-0.52,-0.26,-0.01,0.15,0.29,0.44,0.56,0.58,0.6,0.61,0.58,0.49,0.41,0.33,0.14,-0.1,-0.34,-0.6,-1.06,-1.51,-1.96,-2.45],[-1.69,-1.31,-0.96,-0.69,-0.42,-0.15,0.05,0.19,0.34,0.48,0.53,0.56,0.58,0.58,0.49,0.4,0.31,0.15,-0.11,-0.36,-0.61,-1.03,-1.5,-1.96,-2.42],[-1.92,-1.52,-1.14,-0.86,-0.59,-0.32,-0.07,0.09,0.23,0.38,0.46,0.5,0.53,0.56,0.49,0.38,0.27,0.14,-0.13,-0.39,-0.64,-0.99,-1.46,-1.93,-2.41],[-2.16,-1.77,-1.38,-1.04,-0.76,-0.49,-0.22,-0.05,0.11,0.27,0.4,0.43,0.45,0.47,0.43,0.33,0.22,0.12,-0.13,-0.4,-0.67,-0.95,-1.43,-1.91,-2.39],[-2.42,-2.03,-1.65,-1.28,-0.98,-0.67,-0.4,-0.19,-0.03,0.13,0.26,0.32,0.33,0.35,0.35,0.26,0.17,0.07,-0.12,-0.39,-0.69,-1,-1.42,-1.89,-2.37],[-2.71,-2.31,-1.91,-1.53,-1.22,-0.91,-0.61,-0.36,-0.22,-0.09,0.05,0.13,0.19,0.23,0.25,0.17,0.08,-0.03,-0.18,-0.48,-0.79,-1.1,-1.47,-1.92,-2.36],[-3.01,-2.61,-2.21,-1.8,-1.48,-1.2,-0.93,-0.65,-0.47,-0.3,-0.17,-0.05,0,0.05,0.1,0.05,-0.08,-0.21,-0.34,-0.6,-0.9,-1.2,-1.53,-1.97,-2.42],[-3.31,-2.92,-2.56,-2.19,-1.84,-1.53,-1.24,-0.96,-0.75,-0.58,-0.41,-0.25,-0.21,-0.18,-0.16,-0.16,-0.28,-0.39,-0.52,-0.74,-1.03,-1.32,-1.61,-2.01,-2.45],[-3.68,-3.31,-2.96,-2.59,-2.23,-1.91,-1.6,-1.29,-1.03,-0.88,-0.75,-0.62,-0.52,-0.45,-0.42,-0.4,-0.49,-0.61,-0.72,-0.87,-1.17,-1.49,-1.8,-2.13,-2.5],[-4.07,-3.68,-3.33,-2.98,-2.63,-2.3,-1.99,-1.72,-1.46,-1.27,-1.13,-1,-0.88,-0.81,-0.73,-0.66,-0.71,-0.84,-0.99,-1.14,-1.38,-1.67,-1.98,-2.3,-2.66],[-4.45,-4.05,-3.7,-3.35,-3.04,-2.76,-2.5,-2.23,-1.97,-1.75,-1.57,-1.39,-1.25,-1.17,-1.1,-1.06,-1.05,-1.16,-1.31,-1.46,-1.67,-1.93,-2.18,-2.47,-2.83],[-4.71,-4.4,-4.13,-3.83,-3.53,-3.23,-2.98,-2.74,-2.48,-2.24,-2.05,-1.87,-1.7,-1.6,-1.56,-1.53,-1.49,-1.57,-1.67,-1.78,-1.95,-2.21,-2.46,-2.7,-2.96],[-5.06,-4.78,-4.51,-4.28,-4.03,-3.72,-3.46,-3.21,-2.96,-2.73,-2.57,-2.4,-2.24,-2.1,-2.05,-1.99,-1.95,-1.99,-2.09,-2.18,-2.27,-2.46,-2.7,-2.94,-3.18]])

links={"naw":["北A北B西廊",15.35,23.28],"nae":["北A北B东廊",15.35,24.94],"nad":["北A北D连廊",32.3,25.37],"nbd":["北B北D连廊",32.3,24.91],"nac":["北A北C连廊",24.3,22.03],"nbc":["北B北C连廊",24.3,22.25],"saw":["南A南B西廊",13.95,25.14],"sae":["南A南B东廊",13.95,26.4],"sac":["南A南C连廊",31.2,25.69],"sbc":["南B南C连廊",31.2,26.82],"sad":["南A南D连廊",25.4,23.98],"sbd":["南B南D连廊",25.4,24.02]}

def bridges(k):
    if k in links:
        name,d,base=links[k]
        bridge(k,d,base)
        return '服装城'+name
    raise ValueError(k)

def bridge(k,d,base):
    f=Facade(0,0);h=32.486-base;w=5.539
    segment('二层跨街钢廊 · 工字梁与横向底构')
    f.block(0,0,h-.243,w,d+.218,.538,'sill')
    f.block(0,0,h+.066,w+.404,d+.229,.194,'silver')
    f.block(0,0,h+3.681,w+.371,d+.471,.301,'slab')
    for j in range(5):
        f.block((j-2)*1.191,0,h-.461,.146,d+.021,.229,'iron')
    for m in range(round(d/1.966)):
        f.block(0,m*1.964-d*.5+.939,h-.555,w+.216,.227,.241,'metal')
    segment('通廊 · 钢拉撑、窗和顶灯')
    colors=['deep','sky'] if k[0]=='n' else ['amber','orange']
    n=ceil(d/2.831);b=d/n
    for t in [-1,1]:
        g=Facade(t*pi*.5,w*.5)
        g.block(0,0,h+.375,d,.273,.739,colors[0])
        g.block(0,.07,h+.777,d,.351,.09,'foil')
        g.block(0,.022,h+3.288,d+.086,.294,.479,colors[1])
        g.block(0,.216,h+3.091,d+.121,.157,.116,'opalWarm')
        for j in range(n):
            u=(j+.5-n*.5)*b
            g.block(u,0,h+1.962,b-.024,.136,2.399,'aqua' if j%3 else 'glaze')
            g.block(u-b*.5,.089,h+1.861,.132,.317,3.266,'silver')
            g.block(u,.133,h+2.641,b,.081,.085,'edge')
            if art.mid:
                a=-1 if j%2 else 1
                g.beam((u-a*b*.5,.183,h+.851),(u+a*b*.5,.183,h+3.01),.078,'foil')
                g.block(u,.199,h+.39,b-.61,.154,.239,colors[j%2])
        if art.mid:
            for i in range(2):
                f.block(t*(1.126+1.387*i),0,h+3.893,.079,d,.091,'aluminium')
    for i in range(n+1):
        v=(i/n-.5)*d
        f.block(0,v,h+3.881,w+.391,.087,.081,'metal')
        if art.mid:f.block(0,v,h-.726,2.417,.151,.127,'opalWarm')
    place_plan('garment-'+k,[],[[0,0,w,d,0,h+3.869]])
