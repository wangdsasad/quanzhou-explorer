"""Licheng alley shrines. Retain the street collision envelopes in
built-up lots. Display objects sit within the recess behind the doors."""
from craft import *
import ornament as art
from harbours import place_plan,ringwindow
from halls import hip,gable
from stonehalls import guardian
from shisun import palette,pave,plate,timber_frame,stonepost,coiled,rolled,altar,icon,censer,peacock,shrine
from xiyue import steps

def lanes(key,level):
    palette(level)
    for m,col in [('lightstone','c2c0af'),('basalt','484d4b'),('pink','d38b71'),('sandstone','ae9d83'),('cobalt','2e575c'),('patina','657863')]:
        material(m,col,.79)
    if key=='tielu':tielu();return '象峰巷铁炉庙'
    return other(key)

def tablet(g,x,z,w,h,title):
    g.block(x,.027,z,w+.237,.216,h+.249,'taupe')
    g.block(x,.15,z,w,.138,h,'slate')
    g.block(x,.201,z,w-.082,.056,h-.093,'basalt')
    if not art.mid:return
    name=.181*h
    art.lettering(g,title,x,.243,z+h*.343,w*.819,name,'salt')
    for i in range(13):
        a=x+w*.067*(i-6);short=i in (0,12)
        for j in range(14 if not short else 9):
            y=z+(.182-.041*j)*h
            g.block(a,.236,y,w*.031,.011,h*.028,'rock')
            if art.high:
                g.block(a-.008,.245,y,w*.038,.015,h*.007,'taupe')
                g.beam((a-.022,.246,y-.021),(a+.015,.246,y+.023),.009,'taupe')

def brick(g,w,z,h,x=0):
    g.block(x,-.129,z,w,.259,h,'clay')
    if not art.mid:return
    n=max(2,round(h/(.167 if art.high else .391)))
    for i in range(n):
        y=z+h*((i+.5)/n-.5)
        g.block(x,.002,y+h*.469/n,w,.017,.015,'pink')
        if not art.high:continue
        m=max(2,round(w/.407));b=w/m
        for j in range(m):
            u=x+(j-m*.5+(.472 if i%2 else .019))*b
            g.block(u,0,y,.012,.016,h/n-.008,'tan')
            if (i+j*3)%11==2 and u>x-w*.5+b*.47 and u<x+w*.5-b*.47:
                g.block(u,.013,y,b*.943,.024,h/n-.026,'russet')

def tielu():
    f=Facade(0,0)
    segment('象峰巷 · 三向石基和临街踏步')
    pave(f,21.279,21.572,0,.499)
    steps(f,0,8.61,10.787,12.414,.501,.002,4)
    for s in [-1,1]:
        f.block(s*10.37,0,2.793,.511,21.542,4.736,'wall')
        f.block(s*10.367,0,1.077,.552,21.542,1.217,'taupe')
        g=Facade(s*pi*.5,10.648)
        for j in range(5):
            x=(j-2)*4.209
            g.block(x,.012,3.373,4.123,.081,2.994,'wall')
            g.block(x,.047,1.771,4.223,.17,.192,'salt')
            if j%2:ringwindow(g,x,3.287,1.024)
            else:art.lattice(g,x,3.277,2.98,2.204,9)
        g.block(0,0,4.818,21.632,.292,.218,'timber')
        with section_at(('东' if s<0 else '西')+'厢',s*8.619,-.704,0,pi/2):
            gable(10.837,4.994,4.994,1.271,.263,False)
    segment('佛殿 · 三圣莲台和透空格扇')
    f.block(0,-7.767,3.379,20.311,5.933,5.867,'wall')
    f.block(0,-9.341,1.174,21.171,2.897,1.361,'stone')
    g=Facade(pi,10.767)
    for j in range(-2,3):
        brick(g,4.069,3.733,3.721,j*4.143)
        art.lattice(g,j*4.143,3.724,2.873,2.147,7)
    f.block(0,-4.657,3.647,11.718,.344,5.874,'carmine')
    f.block(0,-3.391,1.032,9.286,2.762,1.142,'cedar')
    f.block(0,-3.365,1.551,9.456,2.88,.199,'amber')
    for j,kind in enumerate(['观音','佛','大势至']):
        x=3.017*(j-1)
        f.block(x,-4.448,3.306,2.828,.16,3.747,'board')
        shrine(f,x,-3.193,1.642,1.885 if j==1 else 1.56,kind)
        for t in [-1,1]:
            f.line((x+t*1.398,-2.065,1.56),(x+t*1.398,-2.065,5.318),.086,'gold',8)
        f.block(x,-2.037,5.127,3.05,.237,.347,'red')
    altar(f,[],4.977,-.83,.502)
    for x in [-8.64,-5.371,5.371,8.64]:
        f.block(x,-2.096,3.493,.366,5.262,5.998,'red')
        stonepost(f,x,.386,.497,6.036,.249)
        art.lantern(Facade(0,.436),x,5.321,.692)
    timber_frame(f,3,19.879,6.729,.386,[-8.64,-5.371,5.371,8.64])
    with section_at('后殿 · 抬高歇山屋顶',0,4.989):
        hip(22.283,13.293,6.676,1.85,15.932,6.338,1.127,1.284)
    segment('两厢与当街外墙 · 铁炉庙记')
    for s in [-1,1]:
        x=7.886*s
        f.block(x,5.216,2.643,5.089,10.774,4.463,'clay')
        f.block(x,5.179,.989,5.287,10.938,1.043,'rock')
        g=Facade(0,10.677)
        brick(g,4.844,3.047,3.545,x)
        g.block(x,-.032,1.024,4.904,.226,1.078,'stone')
        g.block(x,.095,1.537,4.966,.296,.148,'salt')
        g.block(x,.107,4.732,5.083,.414,.242,'taupe')
        if s<0:
            tablet(g,x,3.091,2.198,2.493,'铁炉庙记')
        else:ringwindow(g,x,3.097,1.143)
        for a in [-2.283,2.283]:
            g.block(x+a,.104,3.112,.291,.288,3.17,'taupe')
            g.block(x+a,.186,3.078,.198,.156,2.657,'rock')
        for i in range(5):
            g.block(x+(i-2)*.919,.127,1.013,.824,.129,.778,'taupe')
        f.block(s*4.432,9.656,2.892,1.798,1.971,4.976,'red')
        f.block(s*4.421,9.647,.916,1.966,2.076,.916,'rock')
        g=Facade(0,10.692)
        art.lattice(g,s*4.388,2.802,1.438,2.737,4)
        g.block(s*3.479,-1.546,2.613,.264,3.147,4.192,'carmine')
        if art.mid:
            for k in range(7):
                for j in range(7):
                    g.ball(s*3.322,-.19-j*.424,.906+k*.532,.049,.048,.047,'gold',7,4)
        g.block(s*3.513,.009,2.588,.36,.334,4.178,'timber')
        g.block(s*3.537,.178,2.572,.275,.162,3.25,'ink')
        for x in [s*2.889,s*5.326,s*9.981]:
            if abs(x)<4:coiled(f,x,10.569,.518,4.948,.226,-s)
            else:stonepost(f,x,10.568,.474,4.953,.217)
        art.lantern(Facade(0,11.189),s*4.396,4.538,.817)
        guardian(Facade(0,11.297),s*4.923,.013,1.914)
    segment('象峰巷 · 铁炉寺题额与迎巷山墙')
    axes=[-9.981,-5.326,-2.889,2.889,5.326,9.981]
    timber_frame(f,0,20.536,5.769,10.564,axes)
    plate(Facade(0,10.917),4.139,'铁炉寺',4.631)
    for x in axes:
        f.block(x,8.084,5.412,.27,5.729,.346,'wood')
        if art.mid:
            f.block(x,8.153,6.143,.286,.292,1.372,'timber')
            f.block(x,8.159,6.72,.647,.483,.239,'amber')
    with section_at('前殿 · 翘脊与滴水',0,-8.12):
        gable(22.443,7.761,5.767,1.932,.878)

def other(key):
    if key=='fengsheng':decree();return '奉圣宫正殿'
    return streets(key)

def lute(g,x,v,z,s):
    def p(u,b,y):return x+u*s,v+b*s,z+y*s
    for a in range(4):
        g.ball(*p(.063*a,0,.227+.101*a),(.243-.039*a)*s,.108*s,(.26-.039*a)*s,'wood',12,6)
        g.ball(*p(.063*a,.049,.227+.101*a),(.218-.039*a)*s,.081*s,(.235-.037*a)*s,'amber',12,6)
    g.beam(p(.098,.028,.364),p(.579,.031,1.149),.092*s,'cedar')
    g.beam(p(.579,.031,1.149),p(.641,-.133,1.224),.118*s,'timber')
    g.beam(p(-.127,.132,.207),p(.073,.13,.076),.043*s,'marble')
    if art.mid:
        for k in range(4):
            u=(k-1.5)*.023
            g.line(p(.568+u,.094,1.127),p(-.023+u,.149,.152),.005*s,'salt',4)
            t=(k-1.5)*.048
            g.line(p(.534+t*.6,.034,1.093+t),p(.432+t*.6,.031,1.157+t),.019*s,'gold',6,.031*s)
        for j in range(9):
            y=.41+.071*j;u=.111+.043*j
            g.beam(p(u-.065,.085,y+.041),p(u+.063,.085,y-.036),.014*s,'salt')

def carved_canopy(g,x,z,span):
    g.block(x,0,z,span,.236,.263,'red')
    g.block(x,0,z+.188,span+.185,.438,.135,'oldgold')
    g.block(x,0,z-.176,span-.161,.273,.121,'cedar')
    for j in [-1,1]:
        a=x+j*(span*.5-.18)
        g.line((a,0,z-2.873),(a,0,z),.116,'carmine',10)
        if art.mid:
            for y in [z-.391,z-2.642]:
                g.line((a,0,y-.065),(a,0,y+.081),.157,'amber',10)
            for k in range(7):
                u=x+j*(.092+.183*k);t=z-.308-.39*(k/6)**2
                g.line((u,.118,z-.179),(u+j*.074,.147,t),.051,'gold',6,.029)
                g.ball(u+j*.073,.16,t,.082,.057,.057,'oldgold',7,4)

def decree():
    f=Facade(0,0)
    base=.662;eave=5.906
    segment('奉圣宫 · 后殿与约所')
    pave(f,13.416,9.448,0,base)
    parts=[];walks=[[0,-4.733,4.744,13.417,base,base],[0,4.716,5.864,10.673,base,.276]]
    steps(f,0,10.631,4.717,5.86,base,.276,3)
    f.block(0,-4.473,3.202,13.173,.478,5.211,'wall')
    f.block(0,-4.473,1.158,13.253,.544,.988,'rock')
    parts.append([0,-4.473,13.149,.498,0,5.885])
    for t in [-1,1]:
        x=t*6.436
        f.block(x,-.611,3.181,.466,8.147,5.113,'clay')
        f.block(x,-.606,1.221,.525,8.166,1.139,'taupe')
        parts.append([x,-.617,.484,8.162,0,eave])
        g=Facade(t*pi/2,6.681)
        for i in [-1,1]:ringwindow(g,.627*t+i*1.802,3.414,1.007)
        g=Facade(-t*pi/2,-6.17)
        art.lattice(g,-.536*t,3.39,5.886,2.444,11)
        g.block(-.521*t,.121,4.777,6.389,.566,.192,'red')
        for j in range(4):
            k=(j-1.5)*1.573-.409*t
            g.block(k,.113,1.226,1.451,.184,.863,'rock')
            if art.mid:
                g.block(k,.209,1.225,1.328,.057,.782,'stone')
                g.ball(k,.254,1.23,.313,.041,.259,'taupe')
    axes=[-6.081,-2.179,2.179,6.081]
    for u in axes:
        stonepost(f,u,3.511,base,eave-.786,.208)
        parts.append([u,3.511,.598,.588,0,eave])
        f.block(u,-.117,eave-.389,.344,8.316,.343,'timber')
        f.block(u,-.016,eave+.048,.31,8.548,.246,'wood')
        for y in [-2.39,2.39]:
            f.block(u,y,eave+.514,.241,.284,.841,'red')
            f.block(u,y,eave+.866,.366,.437,.169,'oldgold')
        f.block(u,0,eave+1.057,.262,5.426,.247,'cedar')
    timber_frame(f,4,12.547,eave,3.511,axes)
    segment('三座神龛 · 中奉圣谕金牌')
    f.block(0,-2.907,1.141,10.531,2.368,1.011,'cedar')
    f.block(0,-2.934,1.637,10.687,2.47,.149,'amber')
    parts.append([0,-2.94,10.671,2.466,0,5.021])
    for j in [-1,0,1]:
        x=j*3.55
        f.block(x,-4.051,3.232,3.513,.26,3.086,'ink')
        f.block(x,-3.906,3.257,3.337,.127,2.964,'carmine')
        carved_canopy(Facade(0,-1.748),x,4.582,3.353)
        if j:
            icon(x,-2.891,1.728,0,1.766,2 if j==1 else 3,'元帅')
            if j==1:lute(f,x,-2.09,2.108,.877)
            else:
                f.line((x-.855,-2.066,1.761),(x-.855,-2.066,3.922),.049,'copper',8)
                f.line((x-.855,-2.066,3.809),(x-.855,-2.066,4.144),.116,'oldgold',6,.007)
            art.lantern(Facade(0,-1.366),x+1.186*j,4.052,.636)
        else:
            f.block(0,-2.838,1.889,1.793,.773,.387,'wood')
            f.block(0,-2.839,2.103,1.563,.621,.153,'oldgold')
            f.block(0,-2.853,3.063,1.326,.287,1.944,'gold')
            f.block(0,-2.697,3.047,1.13,.077,1.749,'amber')
            f.line((0,-2.945,3.886),(0,-2.735,3.886),.456,'gold',12)
            art.lettering(f,'圣谕',0,-2.642,3.093,.689,1.392,'red',True)
            for a in [-1,1]:
                for k in range(9):
                    u=a*(.764+.124*sin(k*1.447))
                    f.ball(u,-2.782,2.28+.209*k,.137,.138,.145,'oldgold',6,4)
    altar(f,parts,4.272,.212,base)
    plate(Facade(0,3.626),3.328,'奉圣宫',4.661)
    gable(14.544,10.839,eave,2.376,.873)
    place_plan('xiangfeng-fengsheng',parts,[[0,0,14.544,10.841,0,8.874]],walks,[-1100.133,-583.052])

def streets(key):
    if key=='fengsheng-front':porch();return '奉圣宫临街门厅'
    return laneside(key)

def porch():
    f=Facade(0,0)
    base=.276;eave=4.93
    segment('天井和通巷边墙')
    pave(f,13.416,8.332,-2.29,base)
    steps(f,0,8.916,1.858,2.973,base,.002,2)
    walks=[[0,-6.482,1.886,13.416,base,base],[0,1.864,3.019,8.918,base,.009]]
    parts=[]
    axes=[-6.127,-2.228,2.228,6.127]
    for s in [-1,1]:
        f.block(s*6.457,-2.289,2.328,.432,8.322,4.168,'wall')
        f.block(s*6.451,-2.286,.739,.548,8.362,.934,'stone')
        f.block(s*6.458,-2.296,4.398,.547,8.39,.228,'timber')
        parts.append([s*6.44,-2.301,.459,8.356,0,4.478])
        g=Facade(-s*pi/2,-6.206)
        ringwindow(g,-4.351*s,2.551,.983)
        for j in range(3):
            f.block(s*6.469,-4.566,4.448+.104*j,.845-j*.184,4.518,.126,'roof')
        if art.mid:
            for j in range(18):
                for a in [-1,1]:
                    x=s*6.468;v=-6.635+.244*j
                    f.line((x,v,4.762),(x+.442*a,v,4.463),.069,'tile',6)
    segment('门厅 · 三开间和折扇门')
    for v in [-1.579,1.47]:
        for x in axes:
            stonepost(f,x,v,base,eave-.784,.201)
            parts.append([x,v,.542,.562,0,eave])
            if v>0:f.block(x,0,eave-.362,.277,3.64,.287,'cedar')
        timber_frame(f,1,12.687,eave,v,axes)
    for s in [-1,1]:
        x=s*4.185
        f.block(x,.149,2.531,3.912,.552,4.546,'clay')
        f.block(x,.131,.841,3.982,.616,1.144,'taupe')
        parts.append([x,.134,3.961,.581,0,eave])
        g=Facade(0,.457)
        for t in [-1,1]:g.block(x+t*1.757,.037,2.668,.268,.297,3.875,'stone')
        g.block(x,.091,2.797,3.34,.29,2.57,'marble')
        g.block(x,.202,2.796,3.199,.199,2.427,'slate')
        for k in range(5):
            u=x+.573*(k-2)
            g.block(u,.294,2.786,.529,.067,2.19,'bluegrey')
            if art.mid:
                for t in [-1,1]:
                    g.line((u,.355,1.818),(u+.197*t,.346,2.793),.023,'taupe')
                    g.line((u,.355,3.759),(u+.197*t,.346,2.793),.023,'taupe')
        lute(g,x-.572,.438,1.972,1.23)
        art.lattice(Facade(pi,.198),-x,2.756,3.583,2.628,8)
        f.block(2.037*s,-.714,2.068,.131,1.962,3.628,'red')
        f.block(2.116*s,.137,2.163,.314,.264,3.784,'wood')
        parts.append([2.073*s,-.697,.244,1.976,0,3.953])
        art.lantern(Facade(0,1.739),s*3.583,3.951,.726)
        guardian(Facade(0,2.368),s*4.93,.023,1.621)
        parts.append([s*4.93,2.367,.609,.613,0,1.293])
    plate(Facade(0,1.647),3.207,'奉圣宫',3.816)
    gable(14.477,5.452,eave,1.53,.911)
    place_plan('xiangfeng-fengsheng-front',parts,[[0,0,14.479,5.488,0,6.997]],walks,[-1100.133,-583.052])

def laneside(key):
    if key=='miaoyin':physician();return '曾井巷妙因宫'
    return oldstreet(key)

def jar(f,u,v,z,r,tint):
    x,y,_=f(u,v,z)
    lathe(x,y,[(z,r*.768),(z+r*.212,r),(z+r*1.614,r),(z+r*1.834,r*.642),(z+2.132*r,r*.648)],tint,12)
    lathe(x,y,[(z+r*2.112,r*.789),(z+r*2.323,r*.841),(z+r*2.413,r*.345),(z+r*2.629,r*.271)],'cobalt',10)
    if art.high:
        for t in [.441,1.411]:
            lathe(x,y,[(z+r*t,r*1.02),(z+r*(t+.142),r*1.034)],'blue',12)
        f.block(u,v+r,z+.984*r,.923*r,.146*r,.659*r,'cream')

def physician():
    f=Facade(0,0)
    segment('曾井巷口 · 近四十平方米石台')
    w=6.208;d=6.447;eave=4.516;base=.342
    pave(f,w,d,0,base)
    steps(f,0,4.422,3.218,4.308,base,.0,3)
    parts=[[0,-3.026,6.194,.393,0,eave]]
    walks=[[0,-3.229,3.235,w,base,base],[0,3.214,4.316,4.421,base,0]]
    f.block(0,-3.025,2.401,w,.392,4.15,'clay')
    f.block(0,-3.038,.901,w+.021,.414,1.17,'stone')
    for s in [-1,1]:
        x=2.921*s
        f.block(x,-.056,2.397,.351,6.122,4.137,'wall')
        f.block(x,-.088,.923,.401,6.131,1.224,'taupe')
        parts.append([x,-.082,.371,6.135,0,eave])
        g=Facade(pi/2*s,3.114)
        brick(g,6.259,2.887,2.824)
        ringwindow(g,.668*s,2.744,.794)
        g.block(0,0,1.412,6.317,.148,.183,'salt')
        v=1.944
        f.block(s*2.102,v,2.219,1.625,.358,3.823,'stone')
        parts.append([s*2.107,v,1.621,.372,0,eave])
        g=Facade(0,2.149)
        g.block(s*2.071,.014,2.394,1.371,.168,2.786,'slate')
        art.lattice(Facade(0,2.265),s*2.077,2.417,1.236,2.539,4)
        f.block(s*1.246,1.372,1.798,.156,1.262,2.965,'red')
        parts.append([s*1.249,1.373,.157,1.266,0,3.32])
        stonepost(f,s*2.613,2.808,base,eave-.786,.177)
        parts.append([s*2.608,2.813,.445,.438,0,4.062])
        g.block(s*1.396,.041,1.964,.316,.24,2.753,'board')
        g.block(s*1.396,.172,1.964,.291,.069,2.675,'red')
        if art.mid:
            art.lettering(g,'曾井福地存圣迹' if s==1 else '妙因古庙崇医神',s*1.396,.214,1.973,.238,2.443,'gold',True)
            art.lantern(Facade(0,2.963),s*1.984,3.506,.659)
        f.block(s*1.468,.023,4.165,.253,6.052,.296,'cedar')
    timber_frame(f,2,5.709,eave,2.754,[-2.614,2.614])
    plate(Facade(0,2.877),2.723,'妙因宫',3.496)
    segment('吴真人坐像 · 药柜、罐与供台')
    f.block(0,-2.026,.872,4.75,1.642,1.078,'cedar')
    f.block(0,-2.032,1.404,4.882,1.71,.143,'red')
    parts.append([0,-2.023,4.853,1.703,0,3.823])
    f.block(0,-2.716,2.564,2.921,.259,2.479,'board')
    f.line((0,-2.571,2.512),(0,-2.533,2.512),1.078,'oldgold',24)
    f.line((0,-2.53,2.512),(0,-2.498,2.512),.983,'red',24)
    icon(0,-1.904,1.479,0,1.32,0,'医神')
    for s in [-1,1]:
        x=1.921*s
        f.block(x,-2.466,2.411,1.432,.682,1.909,'timber')
        f.block(x,-2.461,3.38,1.522,.791,.134,'red')
        if art.mid:
            for k in range(5):
                for j in range(3):
                    u=x+(j-1)*.451;y=1.721+.354*k
                    f.block(u,-2.094,y,.418,.162,.315,'cedar')
                    f.block(u,-2.004,y+.056,.18,.033,.091,'cream')
                    f.ball(u,-1.978,y-.057,.044,.053,.027,'copper',6,4)
            for k in range(3):
                jar(f,x+(k-1)*.386,-1.671,1.481,.114+.02*(k%2),'marble' if k%2 else 'jade')
    altar(f,parts,2.113,-.658,base,.798)
    gable(7.152,7.64,eave,1.631,.654,False)
    place_plan('xiangfeng-miaoyin',parts,[[0,0,7.156,7.642,0,6.51]],walks)
