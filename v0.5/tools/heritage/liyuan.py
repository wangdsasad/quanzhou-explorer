"""A three-sided thrust stage and stepped audience in a new traditional shell.
The wide entry, stalls and gallery are designed around the game's camera.
All three assets use the same theatre centre and ground datum."""
from craft import *
import craft
import ornament as art
from oldtown import colours
from halls import hip
from streets import rosace
from harbours import place_plan
from shaolin import stage as terrace

floor=.778
def theatre(name,level):
    colours(level)
    for k,col in [('granite','989687'),('marble','ede2d2'),('paving','bcb9ab'),('block','949085'),('lightstone','ccc7b6'),('plinth','7b776e'),('plaster','edeade'),('blackwood','351e20'),('dark','181924'),('velvet','911f2a'),('valance','c93c2b'),('fringe','dba546'),('satin','bfa474'),('velour','872634'),('enamel','24615b'),('desk','9b553a'),('paper','fce3b9'),('opal','ffefc2'),('brick','b55038'),('cloud','e5b875'),('fret','60321e'),('ocean','204f66'),('glasslit','637477')]:
        material(k,col,.552 if k in ['satin','opal','enamel','glasslit'] else .83,stone=('剧院红砖',col,443,.29) if k=='brick' and art.high else None)
    key=name[7:]
    if key=='house':house();return '泉州梨园古典剧院'
    if key=='stage':proscenium();return '梨园戏三面舞台'
    if key=='seats':auditorium();return '梨园剧院池座与楼座'
    raise ValueError(key)

def grille(f,x,z,w,h):
    f.block(x,.032,z,w+.282,.239,h+.256,'marble')
    f.block(x,.194,z,w,.128,h,'glasslit')
    if art.mid:
        for y in (z-h/2,z+h/2):f.block(x,.307,y,w+.228,.276,.13,'wood')
        for i in range(5):f.block(x+w*(i*.25-.5),.291,z,.082,.154,h,'timber')
        if art.high:
            for i in range(4):
                u=x+w*(i*.25-.375)
                for s in [-1,1]:
                    f.block(u,.318,z+s*h*.273,.247*w,.102,.081,'wood')
                    for k in [-1,1]:
                        f.beam((u+k*w*.118,.323,z+s*h*.391),(u,.323,z+s*h*.284),.048,'timber')
                        f.beam((u+k*w*.118,.323,z+s*h*.391),(u,.323,z+s*h*.499),.048,'timber')

def house():
    parts,walks=terrace(floor,-.077,29.836,22.319,27.553,29.945,16.218,1.32)
    f=Facade(0,0)
    segment('新门街正立面 · 红墙石基与通廊')
    f.block(0,0,.168,37.298,44.938,1.203,'granite')
    f.block(0,0,floor-.082,37.124,44.797,.152,'paving')
    walks.append([0,-22.46,22.48,37.192,floor,floor])
    parts.append([0,-19.468,37.432,6.184,0,11.844])
    f.block(0,-19.468,6.087,37.447,6.182,11.617,'brick')
    f.block(0,22.139,8.254,37.439,.716,7.27,'brick')
    heads=[[0,22.141,7.109,.763,0,5.992],[0,0,37.971,45.169,0,12.213]]
    for s in (-1,1):
        f.block(s*11.13,22.139,2.716,15.187,.724,4.292,'brick')
        f.block(s*11.203,22.169,.769,15.189,.848,1.663,'lightstone')
        parts.append([s*11.131,22.139,15.198,.757,0,11.819])
        parts.append([s*18.358,0,.721,44.98,0,11.819])
        f.block(s*18.358,0,6.233,.736,44.941,11.301,'brick')
        f.block(s*18.378,0,1.151,.816,45.082,1.693,'granite')
        f.block(s*3.56,22.116,2.883,.283,.938,4.395,'blackwood')
        f.block(s*5.109,22.616,2.817,2.986,.188,3.961,'timber')
        if art.mid:
            art.lattice(Facade(0,22.818),s*5.109,2.997,2.627,2.433,5)
            for i in range(4):f.ball(s*(4.178+i*.636),22.752,1.373,.066,.071,.072,'gold')
        for j in range(3):grille(Facade(0,22.521),s*(8.872+j*3.627),3.235,2.584,2.452)
    f.block(0,22.213,4.776,14.174,1.132,.468,'timber')
    segment('两侧连续排窗与山墙')
    for a in (pi/2,pi,3*pi/2,0):
        side=a in (pi/2,3*pi/2)
        w=44.948 if side else 37.379;n=11 if side else 9
        g=Facade(a,18.739 if side else 22.573)
        for i in range(n):
            u=w*((i+.5)/n-.5)
            if a:grille(g,u,3.566,2.247,2.558)
            grille(g,u,8.66,2.605,2.438)
            if art.mid:
                g.block(u-w/(2*n),.072,6.442,.421,.384,10.759,'marble')
                if art.high:
                    for k in range(14):g.block(u-w/(2*n),.272,1.368+k*.722,.38,.033,.025,'granite')
        for z in [5.472,10.753,11.132]:
            g.block(0,.137,z,w+.29,.638,.251,'marble' if z<11 else 'timber')
    segment('金色梁枋与井格吊顶')
    f.block(0,0,11.777,37.813,45.121,.582,'wood')
    if art.mid:
        for k in range(11):
            f.block(0,(k-5)*3.442,11.446,36.915,.224,.272,'red')
            f.block((k-5)*3.412,0,11.358,.162,44.367,.236,'timber')
        if art.high:
            for i in range(6):
                for j in range(6):
                    x=(i-2.5)*3.416;v=(j-2.5)*3.442
                    f.block(x,v,11.294,2.73,2.742,.11,'board')
                    f.block(x,v,11.229,.961,.94,.075,'opal')
    segment('挑檐与上部歇山顶')
    hip(39.719,47.026,11.411,2.22,30.114,37.412,.671,0)
    f.block(0,0,14.129,30.316,37.604,1.734,'wall')
    for a in (0,pi/2,pi,3*pi/2):
        side=a in (pi/2,3*pi/2)
        g=Facade(a,15.161 if side else 18.806);w=37.595 if side else 30.307
        g.block(0,.042,14.369,w,.093,.989,'ocean')
        if art.mid:
            for j in range(round(w/1.067)):
                g.block(w*((j+.5)/round(w/1.067)-.5),.104,14.37,.136,.226,1.147,'wood')
    with section_at('屋脊与翘角',0,0,0,pi/2):
        hip(39.069,31.834,14.979,3.274,25.218,12.775,1.086,2.149)

    segment('门厅檐廊 · 戏牌与悬灯')
    g=Facade(0,26.663)
    for i in (-3,-2,-1,1,2,3):
        x=i*4.311
        art.column(g(x,0,floor),5.278,.251,False)
        parts.append([x,26.67,.664,.664,0,6.041])
        if art.mid:art.bracket(g,x,5.781,.744)
    g.block(0,0,5.632,27.664,.565,.619,'wood')
    art.frieze(g,26.421,5.777,.291)
    g.block(0,-1.61,6.18,27.903,4.78,.329,'timber')
    for s in [-1,1]:
        for j in range(2):art.lantern(g,s*(6.421+4.282*j),5.438,1.275)
        if art.mid:
            banner=Facade(0,22.976)
            banner.block(s*12.489,.145,3.068,1.424,.193,3.746,'board')
            art.lettering(banner,'梨园戏' if s<0 else '古典剧院',s*12.489,.264,3.068,.737,3.267,'gold',True)
    with section_at('红瓦门檐与题名',0,-25.205):
        hip(29.524,6.398,6.265,1.217,23.291,2.697,.778,.706)
    art.plaque(Facade(0,27.606),'梨园古典剧院',0,5.488,8.073,1.357,'ink','gold')
    heads.append([0,25.209,29.528,6.401,0,7.249])
    place_plan('liyuan-house',parts,heads,walks)

def drape(f,u,z,w,h,s):
    # Inside edge drawn towards tieback, releasing towards the hem.
    m=44 if art.high else 18 if art.mid else 6
    n=13 if art.high else 6
    def pt(j,i):
        k=i/m;t=j/n
        width=1-.42*sin(t*pi*.836)**2
        return f(u+s*w*k*width,.132+.128*sin(12*pi*k+.247*t),z-h*t-.169*t*t*cos(k*pi*5))
    rows=[[pt(j,i) for i in range(m+1)] for j in range(n+1)]
    panel(rows,'velvet',s>0)
    for j in range(n):tube(pt(j,m),pt(j+1,m),.054,'fringe',6)
    if art.mid:
        for i in range(m):tube(pt(n,i),pt(n,i+1),.043,'gold',6)
        x=u+s*w*.465
        f.beam((u,.309,z-h*.63),(u+s*w*.58,.313,z-h*.582),.108,'gold')
        f.line((x,.341,z-h*.588),(x,.362,z-h*.704),.028,'fringe')
        f.line((x,.362,z-h*.704),(x,.375,z-h*.766),.043,'gold',8,.098)

def proscenium():
    parts=[];walks=[];heads=[]
    f=Facade(0,0);deck=1.824
    segment('勾栏台座 · 三面临观众')
    for v,w,d in [(-10.037,21.765,12.587),(-1.34,12.343,4.884)]:
        f.block(0,v,1.248,w,d,1.069,'blackwood')
        f.block(0,v,1.771,w+.141,d+.157,.106,'desk')
        if art.high:
            for j in range(round(d/.249)):
                n=round(d/.249)
                f.block(0,v+d*((j+.5)/n-.5),1.824,w+.077,d/n-.017,.014,rng.choice(['desk','desk','timber']))
        walks.append([0,v-.5*d-.073,v+.5*d+.073,w+.136,deck,deck])
    for a,r,w,o in [(0,1.119,12.319,0),(pi/2,6.164,4.812,-1.336),(-pi/2,6.164,4.812,1.336)]:
        g=Facade(a,r)
        for h in (.999,1.644):g.block(o,.03,h,w,.183,.089,'gold')
        if art.mid:
            n=round(w/1.21)
            for i in range(n):
                u=o+w*((i+.5)/n-.5)
                g.block(u,.022,1.3,w/n-.052,.116,.523,'board')
                rosace(g,u,.107,1.305,.224,'fringe')
    for s in [-1,1]:
        x=7.84*s
        walks.append([x,-3.771,-1.211,2.422,deck,floor])
        for i in range(7):
            z=deck-(i+.5)*(deck-floor)/7
            f.block(x,-3.746+(i+.5)*.359,(z+.731)*.5,2.437,.365,z-.731,'wood')
            f.block(x,-3.74+(i+.5)*.359,z-.014,2.446,.363,.062,'desk')
        for u in (6.607,9.068):f.beam((s*u,-3.721,deck+.077),(s*u,-1.241,.831),.131,'gold')
        for v in (-12.578,-4.467):
            x=s*9.982
            art.column(f(x,v,deck),6.467,.261,False)
            parts.append([x,v,.682,.682,0,8.287])
            g=Facade(0,v)
            if art.mid:art.bracket(g,x,7.946,.873)
    segment('后台厢门、绣幕和半月纹')
    g=Facade(0,-13.756)
    g.block(0,0,5.134,21.564,.621,6.817,'blackwood')
    parts.append([0,-14.885,21.567,2.903,0,8.553])
    g.block(0,.37,4.92,10.45,.344,5.952,'enamel')
    g.line((0,.492,5.021),(0,.673,5.021),2.514,'fringe',36)
    g.line((0,.631,5.021),(0,.714,5.021),2.359,'ocean',36)
    if art.mid:
        # Eight radiating petals around a round gold centre.
        for i in range(16):
            a=i*pi/8
            for s in [-1,1]:
                p=(.342*cos(a),.778,5.02+.342*sin(a))
                q=(1.293*cos(a+s*.162),.793,5.02+1.293*sin(a+s*.162))
                t=(2.159*cos(a),.779,5.02+2.159*sin(a))
                g.line(p,q,.045,'fringe');g.line(q,t,.045,'gold')
        rosace(g,0,.822,5.023,.564,'cloud')
    for s in [-1,1]:
        art.lattice(Facade(0,-13.309),s*7.523,4.627,3.429,5.374,5)
        drape(Facade(0,-12.904),s*10.724,7.91,2.789,5.828,-s)
        drape(Facade(0,-4.378),s*9.849,7.876,1.942,5.873,-s)
        art.lantern(Facade(0,-5.396),s*7.203,7.729,1.192)
        if art.mid:
            for i in range(6):
                a=i*pi/3
                g.ball(s*7.629+.387*cos(a),.803,7.652+.198*sin(a),.152,.065,.113,'gold')
    segment('台口梁架、垂缨与八角藻井')
    for v in [-4.482,-12.517]:
        g=Facade(0,v)
        g.block(0,0,8.117,21.863,.557,.598,'timber')
        art.frieze(g,21.617,8.111,.366)
    for s in (-1,1):f.block(9.989*s,-8.485,8.089,.413,8.106,.45,'wood')
    f.block(0,-8.507,9.667,22.551,10.062,.273,'board')
    for j in range(5):
        z=8.531+j*.207;r=4.718-j*.524
        for k in range(8):
            a=(k*.25+.125)*pi;b=a+pi/4
            def ring(t):return (r*cos(t),-8.48+r*sin(t),z)
            f.beam(ring(a),ring(b),.21,'enamel' if j%2 else 'fringe')
            if art.high:
                for t in [a,a+pi/8]:f.beam(ring(t),(0,-8.48,9.553),.064,'timber')
    lathe(0,8.48,[(8.861,.34),(9.028,.726),(9.201,1.044)],'gold',16)
    f.ball(0,-8.48,8.833,.327,.33,.287,'opal',16,8)
    if art.mid:
        for j in range(12):
            x=(j-5.5)*1.537
            for i in range(8):
                def fringe(k):return (x+1.537*(k/8-.5),-4.091,7.854-.338*sin(pi*k/8))
                f.line(fringe(i),fringe(i+1),.061,'fringe',5)
            f.ball(x,-4.106,7.389,.073,.073,.177,'fringe',6,4)
    heads.append([0,-8.508,22.541,10.052,0,9.775])
    place_plan('liyuan-stage',parts,heads,walks)

def auditorium():
    parts=[];heads=[];f=Facade(0,0)
    def seat(x,v,z,a):
        g=Facade(a,0,z,x,-v)
        g.block(0,-.217,.514,.556,.119,.807,'velour')
        g.block(0,.035,.412,.538,.438,.136,'velvet')
        if art.high:
            g.block(0,-.199,.93,.517,.127,.071,'desk')
            g.block(0,-.204,.151,.327,.153,.315,'blackwood')
            for s in (-1,1):
                g.block(s*.274,.044,.56,.038,.471,.075,'wood')
                g.block(s*.274,.181,.332,.035,.062,.396,'timber')
    segment('池座与两侧耳座 · 中间留走道')
    # Source capacity 407 + 127. Aisles and exact rows are interpretive.
    for s in [-1,1]:
        x=s*6.589
        for i in range(11):
            v=4.863+.988*i;h=.132+.179*i
            f.block(x,v,floor+h*.5,8.739,.99,h,'blackwood')
            if not art.mid:
                f.block(x,v,floor+h+.322,8.206,.639,.622,'velvet')
            else:
                for j in range(14):
                    if s<0 and i==0 and j==13:continue
                    seat(x+(j-6.5)*.59,v,floor+h,pi)
        parts.append([x,9.806,8.736,10.892,0,3.624])
        for i in range(5):
            x=(11.789+i*.97)*s;h=.244+.358*i
            f.block(x,-1.385,floor+h*.5,.985,6.364,h,'wood')
            if not art.mid:f.block(x,-1.385,floor+h+.367,.713,5.93,.626,'velvet')
            else:
                for j in range(10):seat(x,(j-4.5)*.603-1.372,floor+h,-s*pi/2)
        parts.append([s*13.728,-1.386,4.878,6.367,0,3.384])
    segment('飞廊楼座 · 木作栏杆与侧墙灯')
    f.block(0,17.338,5.423,36.117,8.913,.472,'wood')
    heads.append([0,17.343,36.124,8.923,0,6.516])
    for s in (-1,1):
        for u in [12.687,16.458]:
            x=s*u
            art.column(f(x,13.391,floor),4.911,.213,False)
            parts.append([x,13.391,.607,.641,0,5.633])
            if art.mid:art.bracket(Facade(pi,-13.391),-x,4.991,.677)
        x=s*6.357
        for i in range(4):
            v=14.574+i*1.224;h=.16+.341*i
            f.block(x,v,5.604+h*.5,10.144,1.227,h,'desk')
            if not art.mid:f.block(x,v,5.604+h+.441,9.623,.776,.644,'velour')
            else:
                for j in range(16):
                    if i==3 and j==15 and s>0:continue
                    seat(x+(j-7.5)*.613,v,5.604+h,pi)
        for u in [-1,1]:
            for j in range(4):
                x=s*(4.431+j*2.619)
                f.block(x,17.398+u*2.723,5.124,.464,.461,.131,'opal')
    g=Facade(pi,-12.911)
    for z in (5.611,6.54):g.block(0,0,z,35.997,.219,.133,'fringe')
    for i in range(19):
        x=(i-9)*1.932
        g.block(x,.019,6.064,1.846,.188,.814,'board')
        g.block(x+.944,.064,6.048,.121,.284,1.117,'timber')
        if art.mid:
            rosace(g,x,.158,6.078,.327,'cloud')
            for s in [-1,1]:g.block(x+s*.591,.143,6.053,.361,.111,.559,'red')
    for s in [-1,1]:
        g=Facade(-s*pi/2,-17.921)
        for j in range(7):
            u=(j-3)*4.641
            g.block(u,.111,5.088,.424,.42,8.703,'wood')
            if art.mid:
                g.block(u,.624,5.364,.241,1.081,.182,'timber')
                art.lantern(Facade(-s*pi/2,-16.883),u,5.319,1.364)
    place_plan('liyuan-seats',parts,heads)
