"""Chaotian, west of Huxiu. The ridge-top hall, its sculptures and its
stone approach share a reference on the edge of the existing road."""
from craft import *
import craft
import ornament as art
from halls import hip
from harbours import place_plan
from shisun import palette,peacock,stonepost,coiled,timber_frame,pave,plate,altar,censer
from yongning import brickwork,ceiling,blossom,regalia,standing,double
from huxiu import wallbase,stair,pad,rails,Small,mottled
from chapels import incline
datum=[8687.597,22506.217]
floor=4.272
court=3.022
width=32.756
depth=20.206

def plan(k,parts,heads,walks=()):
    place_plan('chaotian-'+k,parts,heads,walks,datum)

def temple(k,level):
    craft.quarryResolution=288 if k=='xianzu' else 160
    palette(level)
    for m,c in [('mortar','d1bca4'),('rose','ab422b'),('earth','bc5c40'),('rust','a54031'),('scarlet','a32721'),('onyx','302b2c'),('brass','bc9048'),('verdigris','3b7267'),('aqua','75a494'),('wheat','d6b276'),('blueclay','33485c'),('inkstone','524d44'),('pearl','e8ddc0'),('teal','255659'),('steel','a5b4bd'),('pale','d5cbb7'),('cinnabar','a23521'),('dusk','282736'),('ochrewood','8b4e31')]:
        material(m,c,.373 if m in ['steel','brass'] else .766,.378 if m in ['brass','steel'] else .01)
    if k=='xianzu':xianzu();return '朝天寺仙祖殿'
    if k=='guansheng':guansheng();return '朝天寺仙祖殿关圣帝君'
    if k in ('south','north'):
        immortals(k);return '朝天寺仙祖殿'+('南仙公八尊' if k=='south' else '北仙公九尊')
    if k=='path':path();return '朝天寺仙祖殿石埕甬路'
    raise KeyError(k)

def xianzu():
    f=Facade(0,0);w=width;d=depth;z=floor;h=z+6.323
    parts=[];walks=[]
    axes=[-15.603,-11.697,-7.601,-3.022,3.022,7.601,11.697,15.603]
    v=9.309
    segment('仙祖殿 · 条石台基与三路踏跺')
    wallbase(f,w,d,z,walks,.513)
    mottled(Facade(0,d*.5),w,.021,court,z-.211)
    for x,r in [(0,5.876),(-5.362,4.029),(5.362,4.029)]:
        stair(f,walks,x,r,d*.5,d*.5+2.516,z,court,7)
    for s in [-1,1]:
        rails(f,parts,(s*7.374,10.139,z),(s*7.374,12.587,court),2)
        rails(f,parts,(s*7.681,9.891,z),(s*16.053,9.891,z),4)
    segment('七开间 · 青石蟠龙与前后廊')
    for t in [-1,1]:
        for i,x in enumerate(axes):
            if i in (3,4) and t==1:coiled(f,x,t*v,z,h-.942,.342,-1 if x<0 else 1)
            elif i in (2,5) and t==1:coiled(f,x,t*v,z,h-.942,.267,1 if x<0 else -1)
            else:stonepost(f,x,t*v,z,h-.944,.244)
            parts.append([x,t*v,.868 if i in (3,4) else .737,.733,0,h])
            if abs(x)<15 and abs(x)>4 and abs(x)<8:continue
            if abs(x)<14.39:
                art.column(f(x,t*3.847,z),h-z+.531,.316,False)
                parts.append([x,t*3.847,.803,.81,0,h])
            f.block(x,t*3.85,h+.344,.664,1.34,.288,'wood')
        timber_frame(f,4,31.756,h,v*t,axes)
        f.block(0,3.843*t,h-.187,31.163,.524,.483,'cedar')
        f.block(0,3.843*t,h+.476,29.637,.483,.548,'red')
    for u in axes:
        f.block(u,0,h-.448,.491,d-.652,.538,'wood')
        if abs(u)>13:continue
        f.block(u,0,h+.324,.44,d*.842,.416,'cedar')
        for t in [-1,1]:
            f.beam((u,t*8.618,h-.157),(u,t*4.278,h+.907),.286,'red')
            f.block(u,t*3.847,h-.069,.734,.736,.251,'brass')
    segment('红砖山墙与前廊门扇')
    for s in [-1,1]:
        g=Facade(s*pi*.5,15.562)
        for i in range(5):
            brickwork(g,(i-2)*3.693,z+3.059,3.648,6.107,i in (1,3))
        parts.append([s*15.562,0,.461,18.53,0,h])
        for x in [9.668,13.665]:
            u=s*x;g=Facade(0,6.509)
            g.block(u,0,z+.725,3.927,.464,1.455,'taupe')
            g.block(u,0,z+1.479,4.018,.591,.151,'stone')
            g.block(u,0,h-.761,4.007,.521,1.278,'scarlet')
            art.lattice(g,u,z+3.203,3.17,2.812,7)
            for t in [-1,1]:
                g.block(u+t*1.859,0,z+3.343,.361,.482,3.877,'wood')
                art.lantern(Facade(0,8.728),u+t*1.019,z+4.343,.84)
            parts.append([u,6.508,4.039,.536,0,h])
        for x in [3.039,7.604]:
            u=s*x
            f.block(u,6.424,z+2.415,.577,2.073,4.841,'cinnabar')
            parts.append([u,6.424,.581,2.087,0,h])
            if art.mid:
                for i in range(6):
                    for j in range(4):f.ball(u-.311*s,5.818+j*.428,z+.443+i*.718,.061,.07,.066,'brass')
    f.block(0,6.494,h-.727,15.873,.635,1.203,'wood')
    f.block(0,-9.256,z+3.038,31.313,.478,6.041,'rose')
    f.block(0,-9.219,z+.739,31.371,.624,1.468,'rock')
    parts.append([0,-9.218,31.258,.627,0,h])
    segment('殿内 · 彩绘藻井、铜钉与髹金匾')
    f.block(0,0,h+1.478,27.771,15.973,.294,'teal')
    if art.mid:
        for x in [0,-7.361,7.361]:
            ceiling(f,x,0,h+.207,2.777 if x==0 else 2.351,1.094)
        for j in range(-5,6):f.block(j*2.483,0,h+1.31,.124,15.053,.132,'brass')
        for i in range(-3,4):f.block(0,i*2.379,h+1.304,27.214,.136,.139,'brass')
    g=Facade(0,v+.203)
    g.block(0,0,h-1.498,5.204,.358,1.738,'oldgold')
    g.block(0,.182,h-1.498,4.982,.244,1.505,'teal')
    art.lettering(g,'仙祖殿',0,.311,h-1.505,3.953,1.193,'gold')
    for s in [-1,1]:
        art.lantern(g,s*5.198,h-1.885,1.086)
        if art.mid:
            g.line((s*2.389,.343,h-2.217),(s*2.389,.343,h-2.614),.039,'brass')
            g.line((s*2.389,.343,h-2.6),(s*2.389,.343,h-2.788),.047,'red',7,.089)
    double(w,d,h,axes,True)
    plan('xianzu',parts,[[0,0,w,d,0,h+6.912]],walks)

def guansheng():
    f=Facade(0,0);z=floor;parts=[]
    segment('关圣帝君 · 朱漆须弥座与靠屏')
    for v,t,w,d,m in [(.204,.408,5.314,4.991,'rock'),(.534,.279,5.026,4.738,'cinnabar'),(.743,.139,5.217,4.913,'brass'),(1.053,.504,3.648,3.93,'cedar'),(1.327,.142,3.85,4.057,'red')]:
        f.block(0,-5.693,z+v,w,d,t,m)
    parts.append([0,-5.689,5.266,4.972,0,z+5.923])
    f.block(0,-8.367,z+2.831,5.34,.456,5.633,'teal')
    f.line((0,-8.132,z+3.439),(0,-8.013,z+3.439),2.106,'brass',36)
    f.line((0,-8.011,z+3.439),(0,-7.967,z+3.439),1.907,'rust',36)
    for s in [-1,1]:
        stonepost(f,s*2.538,-7.873,z+.767,z+5.831,.172)
        f.block(s*1.348,-5.647,z+1.988,.341,2.359,.272,'oldgold')
        f.block(s*1.349,-4.67,z+1.687,.231,.224,.682,'cedar')
        art.lantern(Facade(0,-4.812),s*2.257,z+4.812,.92)
    plate(Facade(0,-7.618),3.463,'关圣帝君',z+5.827)
    segment('赤面长髯 · 披甲读书坐像')
    g=Facade(0,0,z+1.404,0,5.923)
    g.ball(0,-.152,1.386,1.019,.782,1.337,'verdigris',16,10)
    g.ball(0,.591,.632,1.084,.771,.463,'teal',14,8)
    for s in [-1,1]:
        g.line((s*.743,.747,.61),(s*.874,1.209,-.122),.341,'verdigris',10,.281)
        g.ball(s*.846,1.42,-.312,.263,.496,.207,'onyx',10,6)
        g.line((s*.626,-.086,1.903),(s*1.201,.64,1.353),.465,'teal',11,.391)
        g.line((s*1.19,.624,1.33),(s*.94,1.093,1.637),.356,'verdigris',11,.256)
        g.ball(s*.867,1.128,1.641,.246,.237,.246,'rust',9,6)
        g.ball(s*.822,.058,1.891,.431,.421,.414,'oldgold',12,7)
        blossom(g,s*.83,.476,1.909,.261,'brass')
    g.line((0,0,1.011),(0,0,1.181),1.009,'brass',18,1.024)
    g.ball(0,.082,2.392,.56,.497,.666,'rust',18,12)
    g.ball(0,.562,2.334,.086,.108,.171,'rust')
    g.ball(0,.028,2.918,.579,.539,.304,'teal',14,8)
    g.ball(0,-.076,3.112,.349,.424,.276,'verdigris',12,6)
    g.ball(0,.483,2.993,.137,.092,.157,'gold',11,6)
    for s in [-1,1]:
        g.ball(s*.547,.06,2.344,.092,.099,.183,'rust')
        g.ball(s*.207,.532,2.479,.126,.027,.041,'onyx')
        g.line((s*.046,.583,2.546),(s*.421,.489,2.634),.059,'dusk',7,.017)
        g.line((s*.026,.568,2.178),(s*.439,.479,1.963),.073,'onyx',6,.027)
        g.ball(s*.284,.407,2.961,.051,.058,.063,'brass')
        g.line((s*.336,-.248,2.892),(s*.773,-.579,2.194),.156,'teal',7,.069)
    n=23 if art.mid else 9
    for j in range(n):
        t=(2*j/(n-1)-1)
        u=t*.382
        g.line((u,.495,2.103+.069*t*t),(u,.739,1.614),.046 if art.mid else .089,'onyx',6,.04)
        g.line((u,.719,1.633),(u*.734+.068,.886,1.036+.26*t*t),.046,'onyx',6,.007)
    g.block(-.86,1.208,1.737,.538,.138,.716,'blueclay')
    g.block(-.86,1.28,1.735,.472,.029,.673,'pearl')
    for i in range(6):g.block(-1.02+.061*i,1.306,1.736,.018,.01,.476,'inkstone')
    segment('长柄刀、对烛与香案')
    g.line((1.693,.636,-.608),(1.693,.636,2.649),.072,'cedar',9)
    g.line((1.693,.636,2.512),(1.693,.636,2.763),.148,'brass',8,.11)
    curve=[(1.565,2.688),(1.519,2.933),(1.764,3.169),(2.228,3.77),(2.208,3.256),(2.086,2.907),(1.841,2.699)]
    for v in [.607,.685]:
        craft.part.add([g(x,v,h) for x,h in curve],[tuple(range(7)) if v<.65 else tuple(reversed(range(7)))],'steel')
    for p,q in zip(curve,curve[1:]+curve[:1]):g.line((p[0],.65,p[1]),(q[0],.65,q[1]),.029,'pearl')
    altar(f,parts,4.556,-1.92,z,1.392)
    censer(f,0,-1.827,z+1.075,1.129)
    plan('guansheng',parts,[])

def immortals(k):
    north=k=='north';s=1 if north else -1;n=9 if north else 8
    f=Facade(0,0);z=floor;parts=[]
    segment(('北仙公' if north else '南仙公')+' · 折角长龛')
    for i in range(n):
        side=i>=5
        x=(4.531+2.339*i if not side else 13.892)*s
        v=-6.982 if not side else -3.915+(i-5)*(2.44 if north else 3.182)
        a=-s*pi*.5 if side else -s*.081
        g=Facade(a,0,z,x,-v)
        for y,w,d,t,m in [(.212,2.235,2.483,.438,'rock'),(.5,2.079,2.27,.216,'scarlet'),(.694,2.277,2.463,.168,'brass'),(.908,1.921,2.108,.298,'cedar')]:
            g.block(0,0,y,w,d,t,m)
        g.block(0,-1.063,2.491,2.106,.23,3.67,'teal' if north else 'red')
        g.line((0,-.951,2.967),(0,-.877,2.967),.941,'brass',16)
        g.line((0,-.876,2.967),(0,-.835,2.967),.866,'rose' if north else 'blueclay',16)
        for t in [-1,1]:
            g.line((t*.982,-.883,.769),(t*.982,-.883,4.421),.064,'brass')
            g.block(t*.93,-.843,4.206,.32,.334,.207,'cedar')
            if art.mid:
                blossom(g,.68*t,1.148,.497,.084,'brass')
                g.ball(.943*t,-.819,4.088,.108,.114,.131,'gold')
        g.block(0,-.901,4.359,2.349,.681,.186,'wood')
        g.block(0,-.896,4.494,2.273,.734,.089,'oldgold')
        g.line((0,-.914,4.504),(0,-.914,4.588),.267,'brass')
        parts.append([x,v,2.277,2.481,a,z+4.513])
        scale=1.803+.124*sin(i*1.981+s)
        with section_at(('北' if north else '南')+'仙公 · '+str(i+1),0,0):
            regalia(x,v,z+1.052,a,scale,1 if i%3 else 2,(i*5+int(north))%6)
            if art.mid:
                g.line((0,.241,2.734),(0,.457,2.193),.101,'onyx' if i%3 else 'pearl',9,.006)
                if i%3==0:
                    g.line((-.703,.653,1.154),(-.694,.653,3.637),.032,'oldgold')
                    g.ball(-.694,.653,3.643,.086,.086,.117,'jade')
                elif i%3==1:
                    g.line((.327,.591,1.883),(.166,.6,2.348),.043,'wheat')
                    g.ball(.166,.581,2.396,.193,.044,.233,'pearl')
                    for j in [-1,0,1]:
                        g.line((.188,.642,2.23),(.14+j*.105,.642,2.536),.014,'brass')
                else:
                    g.block(-.123,.617,2.125,.523,.112,.318,'inkstone')
                    g.block(-.123,.659,2.113,.486,.082,.254,'wheat')
    plan(k,parts,[])

def path():
    f=Facade(0,0);z=court;walks=[];parts=[]
    segment('殿前石埕 · 麻石铺砌和嵌纹')
    pad(f,walks,-19.131,19.131,10.096,23.476,z,.171)
    for s in [-1,1]:
        pad(f,walks,s*17.758-1.378,s*17.758+1.378,-9.714,10.105,z,.193)
        rails(f,parts,(s*19.004,-9.461,z),(s*19.004,22.97,z),15)
        rails(f,parts,(s*18.884,23.321,z),(s*9.419,23.321,z),5)
        u=s*12.316;v=17.216
        lathe(u,-v,[(z-.017,1.121),(z+.173,1.144),(z+.229,1.039),(z+.389,.813),(z+.461,.846)],'taupe',12)
        censer(f,u,v,z+.457,2.37)
        parts.append([u,v,2.213,2.213,0,z+2.184])
        for j in range(3):
            r=2.413+j*.546
            for i in range(4):
                a=pi*i*.25+(pi if s>0 else 0)
                f.beam((r*cos(a),17.856+r*sin(a),z+.012),(r*cos(a+pi*.25),17.856+r*sin(a+pi*.25),z+.012),.056,'bluegrey')
    segment('石埕前甬路 · 缓台与两级放坡')
    stair(f,walks,0,18.462,23.468,25.109,z,2.373,4)
    pad(f,walks,-9.229,9.229,25.1,42.871,2.373,.301)
    stair(f,walks,0,14.484,42.861,44.038,2.373,1.866,3)
    pad(f,walks,-7.238,7.238,44.031,57.392,1.866,.022)
    stair(f,walks,0,12.018,57.381,58.445,1.866,1.386,3)
    pad(f,walks,-6.008,6.008,58.438,70.083,1.386,-.713)
    incline(f,walks,11.991,70.073,73.433,1.386,.014,-.039,9)
    for s in [-1,1]:
        for u,a,b,t in [(9.058,25.261,42.738,2.373),(7.059,44.214,57.267,1.866),(5.848,58.517,69.923,1.386)]:
            f.block(s*4.702,(a+b)*.5,t+.011,.087,b-a,.035,'rock')
            for v in [a+.614,b-.614]:
                x=u*s
                lathe(x,-v,[(t,.318),(t+.16,.356),(t+.298,.238),(t+1.058,.153),(t+1.175,.271),(t+1.291,.284)],'taupe',8,pi/8)
                f.block(x,v,t+1.461,.316,.31,.361,'wheat')
                f.line((x,v,t+1.649),(x,v,t+1.908),.512,'bluegrey',6,.079)
                f.ball(x,v,t+1.923,.113,.113,.118,'stone')
                parts.append([x,v,.677,.677,0,t+1.995])
                if art.mid:
                    for j in range(4):
                        h=pi*.5*j+pi*.25
                        f.block(x+.237*cos(h),v+.237*sin(h),t+1.47,.049,.049,.398,'rock')
    plan('path',parts,[],walks)
