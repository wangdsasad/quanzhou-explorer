"""East Lake museums and public reading rooms."""
from craft import *
import craft
import ornament as art
from oldtown import colours,arch_band
from stadium import curtain,hipped
from harbours import place_plan
from shaolin import stage

def civic(name,level):
    colours(level)
    for m,c in [('marble','f2ede3'),('limewash','e7e4d8'),('concrete','bfbcb4'),('shell','e1e1db'),('pearl','f8f1e8'),('granite','9a978f'),('block','9f9790'),('plinth','7e7d76'),('plaster','efece2'),('lightstone','c8c7bd'),('paving','bfb6a2'),('crust','b3ab96'),('flute','cb6644'),('clay','b55138'),('ridge','9b3026'),('redstep','af4132'),('edge','d57358'),('navy','1b4451'),('shadow','1c333b'),('rail','718487'),('steel','48575a'),('glasslit','68868a'),('sky','4b737c'),('aqua','207588'),('fret','ab7650'),('lamp','f5dc9c'),('stripe','bba983'),('vermilion','b72223')]:
        material(m,c,.413 if m in ['glasslit','rail','steel','navy','sky'] else .847,.261 if m in ['rail','steel'] else 0,stone=('东湖阶砖',c,741,.181) if art.high and m in ['redstep','marble','granite'] else None)
    if name=='huaqiao-main':museum();return '泉州华侨历史博物馆'
    if name=='donghu-library':old_library();return '泉州市图书馆东湖街旧馆'
    if name=='citong-studio':studio();return '刺桐路少儿分馆南翼'
    if name=='citong-library':library();return '泉州市青少年儿童图书馆'
    raise ValueError(name)

def deep_arch(f,u,v,base,spring,top,w,rise,band,depth):
    # Curved soffit and tessellated spandrels of the actual opening.
    n=40 if art.high else 20 if art.mid else 10
    def arch(i,z=None,off=0):
        a=pi*(1-i/n)
        return f(u+w*.5*cos(a),v+off,spring+rise*sin(a) if z is None else z)
    for rear in (True,False):
        rows=[[arch(j,z,-depth if rear else 0) for j in range(n+1)] for z in (None,top)]
        panel(rows,'shell' if rear else 'marble',rear)
    panel([[arch(j,None,offset) for j in range(n+1)] for offset in (-depth,0)],'concrete')
    for s in (-1,1):
        x=u+(w+band)*.5*s
        f.block(x,v-depth*.5,(top+base)*.5,band,depth,top-base,'marble')
        f.block(x,v-depth*.5,base+.498,band+.117,depth+.146,1.017,'granite')
        f.block(x,v+.064,spring,band+.181,.278,.212,'shell')
        if art.mid:
            f.block(x-.5*s*band,v+.138,(base+spring)/2,.298,.288,spring-base,'pearl')
            f.block(x-s*(band*.5-.516),v+.136,(base+spring)/2,.138,.217,spring-base,'stripe')
            for j in range(round((top-base)/.643)):
                f.block(x,v+.006,base+(j+.5)*.643,band-.041,.025,.018,'concrete')
    arch_band(f,u,v+.235,spring,w-.239,rise-.11,.408,'pearl',39)
    arch_band(f,u,v+.161,spring,w+.834,rise+.423,.134,'stripe',39)
    if art.high:
        for i in range(n):
            a=arch(i);b=arch(i+1)
            tube(a+f.n*.107,b+f.n*.107,.027,'rail',6)
            if i%2==0:tube(a+f.n*.06,a-f.n*depth,.031,'lightstone',5)

def museum():
    z=1.628
    f=Facade(0,0)
    parts,walks=stage(z,-.632,26.203,5.542,12.471,17.147,17.141,2.712)
    heads=[[0,8.159,17.681,4.597,0,13.378]]
    segment('红色入口大阶 · 中央扶手与地灯')
    for j in range(13):
        v=12.471+(j+.5)*(17.147-12.471)/13
        h=z-(j+.5)*2.26/13
        f.block(0,v,h-.055,16.437,.369,.174,'redstep')
        if art.mid:f.block(0,v+.163,h+.029,16.439,.038,.032,'edge')
    if art.mid:
        f.block(0,9.159,z+.016,16.448,6.69,.037,'redstep')
        for s in (-1,1):
            x=5.818*s
            f.line((x,12.121,z+.957),(x,17.205,.293),.049,'rail',8)
            for j in range(6):
                v=12.199+ j*.962;t=(v-12.121)/5.084
                f.line((x,v,z-2.26*t-.123),(x,v,z+.934-2.29*t),.041,'rail',7)
            for k in range(4):
                f.block(s*(8.916+k*.912),12.228,z+.155,.347,.363,.201,'lamp')
    segment('后部阶梯形展厅 · 五层浅色面砖')
    f.block(0,-1.812,10.573,62.301,14.987,22.727,'marble')
    f.block(0,-12.804,10.486,24.554,9.437,22.204,'shell')
    f.block(0,-1.731,.092,62.463,15.358,2.821,'granite')
    f.block(0,-12.759,.127,24.785,9.673,2.687,'granite')
    parts.extend([[0,-1.86,62.421,15.176,0,22.054],[0,-12.814,24.764,9.551,0,21.772]])
    for s in [-1,1]:
        x=20.709*s
        f.block(x,7.31,10.627,20.776,3.736,22.508,'marble')
        f.block(x,7.306,-.006,20.867,3.807,3.097,'granite')
        parts.append([x,7.32,20.842,3.877,0,21.823])
        g=Facade(0,9.202)
        for i in range(5):
            h=3.286+4.036*i
            for j in range(3):
                u=s*(14.532+j*6.033)
                curtain(g,u,h,4.674,2.279,4,2,'sky','shell')
                if art.mid:
                    for dz in (-1.212,1.249):g.block(u,.309,h+dz,5.178,.834,.168,'shell')
                    if art.high:
                        for k in range(4):
                            g.block(u+(k-1.5)*1.133,.477,h+.521,1.052,.11,.916,'sky' if (i+k+j)%4 else 'navy')
                        for k in range(10):g.block(u+(k-4.5)*.472,.083,h+1.793,.037,.122,.762,'concrete')
        for k in range(4):
            u=s*(11.51+k*6.028)
            g.block(u,.196,11.598,.675,.697,19.976,'shell')
            if art.high:
                for j in range(29):g.block(u,.552,1.837+j*.682,.667,.027,.021,'concrete')
        if art.mid:
            for i in range(4):g.block(x,.306,5.382+4.034*i,20.813,.572,.189,'shell')
    for a,r,x,w,n in [(pi/2,31.19,0,17.73,3),(-pi/2,31.19,0,17.73,3),(pi,9.357,-21.586,18.639,3),(pi,9.357,21.586,18.639,3),(pi,17.556,0,24.489,4),(pi/2,12.297,-13.446,7.863,1),(-pi/2,12.297,13.446,7.863,1)]:
        g=Facade(a,r)
        for i in range(5):
            y=3.272+4.038*i
            for j in range(n):
                u=x+w*((j+.5)/n-.5)
                curtain(g,u,y,w/n-1.071,2.167,4,2,'sky','shell')
            g.block(x,.166,y+1.397,w+.17,.522,.239,'shell')
    segment('贯通五层的大券洞 · 顶部馆名')
    g=Facade(0,5.713)
    curtain(g,0,9.927,18.734,16.541,15,11,'navy','steel')
    curtain(Facade(0,6.306),0,z+1.889,10.479,3.741,8,2,'sky','rail')
    if art.high:
        for i in range(4):
            for s in [-1,1]:
                x=(i-1.5)*2.617+s*.214
                f.line((x,7.066,z+1.136),(x,7.066,z+2.311),.036,'gold',8)
                for y in (z+1.136,z+2.311):f.line((x,6.618,y),(x,7.066,y),.029,'bronze')
    deep_arch(f,0,10.849,z,10.48,22.467,16.912,7.947,2.31,4.46)
    for s in [-1,1]:parts.append([s*9.611,8.464,2.369,4.929,0,22.483])
    f.block(0,11.053,20.759,20.756,.449,2.072,'shell')
    art.lettering(f,'泉州华侨历史博物馆',0,11.313,20.756,18.145,1.55,'bronze')
    segment('红色瓦檐与屋面旗杆')
    for i,(x,v,w,d,h) in enumerate([(0,0,63.258,19.657,21.798),(0,-13.441,25.416,9.071,21.556),(0,2.731,22.679,17.984,22.728)]):
        with section_at('屋顶'+str(i+1),x,-v):
            hipped(w,d,h,.943,w*.662)
    lathe(0,-4.797,[(23.242,.371),(23.861,.243),(23.918,.131),(28.812,.076)],'rail',10)
    f.ball(0,4.797,28.864,.143,.144,.146,'gold')
    for s in (-1,1):
        f.block(s*15.456,11.256,.211,4.637,2.556,1.409,'lightstone')
        parts.append([s*15.456,11.256,4.637,2.556,0,2.512])
        for i in range(4):
            x=15.452*s+(i-1.5)*.959
            f.ball(x,11.315,1.373,.831,1.126,.852+sin(i)*.144,'deep' if i%2 else 'leaf',11 if art.high else 6,6)
    place_plan('huaqiao-main',parts,heads,walks)

def old_library():
    # Existing ground parcel is continuous. Join the four-storey reading
    # front and five-storey stack with a lower glazed atrium.
    f=Facade(0,0)
    segment('东湖街旧馆 · 前楼阅览区和后楼书库')
    f.block(0,0,-.173,58.446,35.783,2.146,'plinth')
    for rear in (True,False):
        s=-1 if rear else 1
        n=5 if rear else 4
        height,depth,v,floor=(19.487,11.321,12.135,3.603) if rear else (17.142,13.881,10.873,3.971)
        f.block(0,v*s,height*.5,57.868,depth,height,'concrete' if rear else 'marble')
        f.block(0,v*s,height+.064,58.644,depth+.717,.403,'shell')
        f.block(0,v*s,height+.346,58.117,depth+.242,.209,'stripe')
        f.block(0,v*s,height+.497,57.456,depth-.329,.119,'granite')
        g=Facade(pi if rear else 0,v+depth*.5)
        for side in [-1,1]:
            for i in range(n):
                z=2.945+i*floor
                for j in range(4 if rear else 3):
                    x=side*((3.498+7.024*j) if rear else (10.721+6.882*j))
                    curtain(g,x,z,5.228 if rear else 5.847,1.661 if rear else 2.536,5,2,'sky','shell')
                    if art.mid:g.block(x,.369,z-1.371 if not rear else z-1.013,6.067,.721,.174,'shell')
                g.block(side*14.451,.164,z+floor*.496,28.922,.576,.171,'fret' if not rear else 'lightstone')
            for j in range(4):
                x=side*((6.989+6.979*j) if rear else (7.139+6.994*j))
                g.block(x,.201,height*.5,.766,.799,height,'shell')
                if art.mid and not rear:
                    g.block(x,.623,8.936,.341,.153,14.466,'fret')
                    if art.high:
                        for i in range(19):g.block(x,.719,1.959+.775*i,.338,.072,.039,'stripe')
            end=Facade(side*pi/2,28.941)
            for j in range(n):
                z=2.989+j*floor
                curtain(end,side*v*s,z,depth-4.027,1.721,7,2,'glasslit','shell')
        # High strip windows towards the central skylight.
        for j in range(n-2):
            g=Facade(0 if rear else pi,v-depth*.5)
            curtain(g,0,2.941+(j+2)*floor,36.116,1.576,27,2,'glasslit','shell')
    segment('大厅 · 连跨玻璃采光顶与书库通廊')
    f.block(0,-1.328,3.614,41.642,10.738,7.734,'navy')
    for s in [-1,1]:
        x=s*24.578
        f.block(x,-1.378,8.037,8.641,11.172,16.179,'marble')
        f.block(x,-1.367,16.217,9.158,11.161,.371,'shell')
        for i in range(4):
            g=Facade(s*pi/2,28.932)
            curtain(g,-1.324*s,2.72+i*3.74,8.943,2.175,6,2,'sky','rail')
    def skylight(x,j):
        v=-6.76+10.941*j/12
        return f(x,v,7.735+2.914*sin(pi*j/12))
    for j in range(12):
        panel([[skylight(x,t) for x in (-20.589,20.589)] for t in (j,j+1)],'sky' if j%4 else 'glasslit',True)
        tube(skylight(-20.631,j),skylight(20.631,j),.093,'steel',6)
        if art.mid:
            for i in range(20):
                x=-20.463+40.926*i/19
                tube(skylight(x,j),skylight(x,j+1),.081 if i%3 else .139,'shell',6)
    segment('主入口 · 石柱门廊与题名')
    g=Facade(0,17.926)
    curtain(g,0,8.389,13.971,15.039,12,9,'navy','rail')
    curtain(Facade(0,18.609),0,2.826,9.672,3.948,8,2,'sky','shell')
    for j in (-1,1):
        for k in range(2):
            x=j*(5.213+k*1.075)
            lathe(x,-20.427,[(.738,.497),(1.286,.51),(1.358,.378),(5.195,.329),(5.296,.456),(5.561,.517)],'marble',13)
            if art.high:
                for i in range(8):lathe(x,-20.427,[(1.297+i*.491,.381),(1.322+i*.491,.382)],'stripe',13)
        if art.mid:
            for k in range(4):
                x=j*(7.779+k*1.015)
                g.block(x,.367,1.23,.264,.304,1.626,'steel')
                g.ball(x,.362,2.171,.311,.313,.298,'lamp',9,5)
    f.block(0,19.397,5.895,16.769,4.663,.894,'fret')
    f.block(0,19.371,6.456,16.989,4.761,.27,'shell')
    f.block(0,18.693,14.243,13.381,.648,2.443,'marble')
    art.lettering(f,'泉州市图书馆',0,19.045,14.293,11.821,1.801,'ink')
    f.block(0,19.467,.127,16.564,3.656,1.534,'granite')
    for i in range(9):
        f.block(0,21.454+i*.381,.639-.171*i,13.144,.387,.364,'lightstone')
    for s in [-1,1]:
        x=s*6.127
        f.line((x,21.333,1.834),(x,24.686,.266),.056,'rail')
        for i in range(5):
            v=21.333+i*.838
            f.line((x,v,.816-i*.392),(x,v,1.823-i*.392),.041,'rail')

def books():
    for m,c in [('sun','e0a439'),('coral','cf6045'),('ultra','356497'),('spring','579f78'),('teal','479896'),('lagoon','286578'),('paper','f2e9ce'),('amber','bd763c')]:material(m,c,.632)

def reading_windows(g,u,w,n):
    tones=['sun','teal','ultra','coral','spring']
    for i in range(4):
        z=2.95+i*3.92
        for j in range(n):
            x=u+w*((j+.5)/n-.5)
            curtain(g,x,z,w/n-.647,2.315,4,2,'sky','shell')
            if art.mid:
                g.block(x,.294,z-1.221,w/n-.25,.779,.233,'shell')
                if art.high:
                    for k in range(3):
                        g.block(x,.521+.125*k,z+1.308,w/n-.492,.092,.071,'marble')
                    for k in range(8):
                        h=.313+.239*rng.random()
                        g.block(x+(k-3.5)*.327,.111,z-1.974+h*.5,.231,.248,h,tones[(j*2+i+k)%5])
        g.block(u,.151,z+1.774,w,.313,.126,'lightstone')

def library():
    books()
    parts,walks=stage(.871,-.623,15.854,15.458,18.627,21.803,11.541,1.986)
    heads=[[0,17.526,16.011,3.713,0,6.202]]
    segment('少儿分馆 · 主楼与北侧阅览区')
    f=Facade(0,0)
    for x,v,w,d,h in [(-.123,10.621,19.407,10.648,17.039),(-2.241,-.779,23.931,13.608,17.039),(-4.113,-10.938,20.351,7.286,17.108),(15.885,-.698,12.371,13.303,16.557)]:
        f.block(x,v,h/2-.587,w,d,h+1.174,'marble')
        f.block(x,v,.031,w+.142,d+.176,1.693,'granite')
        f.block(x,v,h+.137,w+.37,d+.378,.45,'shell')
        f.block(x,v,h+.367,w-.068,d-.061,.076,'concrete')
        parts.append([x,v,w+.168,d+.179,0,h+.358])
    # mechanical room and relief strips on the upper parapet
    f.block(-3.965,-8.775,18.441,10.916,6.007,2.57,'shell')
    f.block(-3.965,-8.775,19.771,11.262,6.313,.201,'granite')
    g=Facade(pi,11.812)
    g.block(3.965,.096,18.419,9.842,.216,1.636,'shadow')
    if art.mid:
        for j in range(9):g.block(3.965,.239,17.746+j*.163,9.856,.141,.062,'steel')
    segment('开间与彩色书脊窗裙')
    for a,r,x,w,n in [(pi,14.61,4.134,19.633,4),(-pi/2,14.266,4.632,18.873,4),(pi/2,6.146,-10.926,6.949,1),(pi,7.643,-14.273,15.646,3),(pi/2,22.104,-.721,12.971,3),(-pi/2,9.873,-10.658,10.172,2)]:
        reading_windows(Facade(a,r),x,w,n)
    g=Facade(0,15.957)
    curtain(g,0,10.518,16.731,10.559,14,7,'glasslit','lagoon')
    curtain(g,0,2.978,12.973,4.382,10,3,'sky','rail')
    for s in [-1,1]:
        x=s*8.789
        g.block(x,.161,8.833,1.561,.737,16.624,'shell')
        for i in range(5):
            g.block(x,.636,2.664+i*2.932,1.036,.253,2.442,['teal','sun','coral','ultra','spring'][(i+int(s))%5])
        if art.mid:
            for i in range(23):g.block(x,.773,1.483+i*.671,1.372,.041,.024,'marble')
    segment('入口装饰 · 展开的书页与馆名')
    g.block(0,1.368,5.621,15.812,3.91,.943,'lagoon')
    g.block(0,1.426,6.171,16.227,4.116,.189,'sun')
    art.lettering(g,'泉州市图书馆少儿分馆',0,3.341,5.627,12.343,.731,'marble')
    for s in [-1,1]:
        g.block(6.714*s,1.941,3.013,.618,.765,4.433,'marble')
        g.block(6.714*s,1.941,1.22,.831,.869,.886,'teal')
        parts.append([s*6.714,17.898,.853,.874,0,5.708])
        for i in range(3):
            rows=[]
            for j in range(10):
                t=j/9
                z=9.164+.732*sin(pi*t*.842)+.241*i
                rows.append([g(s*3.961*t,1.151+.042*i,z+2.795*k) for k in (0,1)])
            panel(rows,['coral','sun','paper'][i],s>0)
            if art.mid:
                for j in range(9):
                    for k in (0,1):tube(rows[j][k],rows[j+1][k],.053,'lagoon')
        if art.mid:
            for i in range(6):
                for j in range(6):
                    def glyph(t):return (s*(.698+2.535*t),1.361,10.039+i*.33+.64*sin(pi*(.176+.54*t)))
                    g.line(glyph(j/6),glyph((j+1)/6),.032,'teal',6)
            for k in range(5):
                x=s*(4.984+.567*k)
                h=rng.uniform(2.31,6.724)
                g.block(x,.799,7.291+h/2,.377,.381,h,['spring','teal','ultra','sun','coral'][k])
    place_plan('citong-library',parts,heads,walks)

def studio():
    books()
    f=Facade(0,0)
    segment('南翼 · 阅览室与屋顶栏板')
    f.block(0,0,8.001,11.28,12.396,18.031,'shell')
    f.block(0,0,.202,11.446,12.583,1.992,'granite')
    f.block(0,0,17.152,11.786,12.716,.296,'teal')
    f.block(0,0,17.424,11.488,12.499,.371,'marble')
    f.block(0,0,17.63,11.142,12.114,.068,'granite')
    reading_windows(Facade(pi/2,5.695),0,11.743,3)
    # A tiled postage-stamp frame recalls the building's former use.
    segment('邮票齿孔形窗框与原创飞鸟')
    g=Facade(0,6.283)
    for z in [3.341,15.02]:
        curtain(g,0,z,9.963,2.675,8,2,'sky','shell')
    g.block(0,.102,9.152,9.878,.417,8.691,'lagoon')
    g.block(0,.344,9.152,8.527,.306,7.422,'paper')
    g.block(0,.536,9.152,7.475,.177,6.344,'teal')
    for s in (-1,1):
        for j in range(15 if art.mid else 0):
            g.line(((j-7)*.563,.368,9.152+s*3.667),((j-7)*.563,.592,9.152+s*3.667),.169,'lagoon',10)
        for j in range(11 if art.mid else 0):g.line((s*4.243,.315,9.152+(j-5)*.61),(s*4.243,.553,9.152+(j-5)*.61),.169,'lagoon',10)
    g.line((-1.839,.609,10.266),(-1.839,.713,10.266),1.221,'sun',27)
    for j in range(3):
        x=[.116,1.836,-1.194][j];z=[9.137,10.943,7.893][j];k=[1,.59,.443][j]
        for s in [-1,1]:
            def p(i,r):
                t=i/11
                return (x+s*t*2.078*k,.768,z+k*(1.259*t+.446*sin(pi*t)-r*.324*sin(pi*(.147+.774*t))))
            for i in range(11):
                g.beam(p(i,0),p(i+1,0),.145*k,'marble')
                if art.mid:g.beam(p(i,1),p(i+1,1),.177*k,'paper')
        g.ball(x,.818,z-.073*k,.156*k,.081,.316*k,'marble',9,5)
    if art.high:
        for i in range(3):
            for j in range(30):
                def water(k):return (k*.227-3.405,.746,6.581+i*.239+.129*sin(k*.476+i*.657))
                g.line(water(j),water(j+1),.047,'paper',6)
    for s in [-1,1]:
        u=5.296*s
        g.block(u,.154,9.182,.438,.632,15.613,'marble')
        for j in range(4):g.block(u,.451,3.331+j*3.847,.162,.156,1.742,'sun')
    f.block(-5.739,-1.434,8.686,.812,9.196,16.988,'shell')
