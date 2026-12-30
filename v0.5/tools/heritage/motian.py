"""Shishi | Roof observation wheel, shopping centre and sky street.
110 m overall, nominal 88 m ride on a 22 m podium. Game layout fitted
to the two local carriageways. Units are metres."""
from math import ceil
from craft import *
import craft
import ornament as art
from shisun import palette
from harbours import place_plan
from chapels import incline
from xiyue import steps

datum=[3034.58,21542.065]
roof=22.
axis=68.
radius=41.67
cars=42

def project(k,level):
    palette(level)
    for name,c in [('sand','c4b49e'),('tilewhite','e1ded1'),('metal','8e969d'),('slab','d1cebf'),('midnight','223647'),('sill','545e68'),('glaze','3a5b67'),('second','537686'),('basement','626461'),('saffron','ff8d24'),('orange','dd5e25'),('burnt','a93817'),('aluminium','abb8bf'),('iron','3b4755'),('seam','697f91'),('sea','1357a6'),('marine','164381'),('azure','287dc2'),('snow','e7f2f7'),('magenta','c24078'),('crimson','cf3345'),('iris','805cb4'),('lemon','ffcf38'),('seafoam','2aa9a1'),('sky','42a0cb'),('opalIce','94edff'),('opalFlame','ffca69')]:
        metallic=name in ['aluminium','metal','seam','iron','burnt','marine','azure','orange']
        material(name,c,.378 if metallic else (.304 if name in ['glaze','second'] else .77),.329 if metallic else .032)
    if k=='mall':mall();return '石狮世茂摩天城购物中心'
    return lookout(k)

def handrail(f,a,b,v,z):
    if b<=a:return
    n=ceil((b-a)/(1.838 if art.high else 4.362))
    f.block((a+b)*.5,v,z+.089,b-a,.199,.179,'slab')
    f.block((a+b)*.5,v,z+1.137,b-a,.114,.129,'iron')
    f.block((a+b)*.5,v,z+.638,b-a,.069,.041,'metal')
    if not art.mid:return
    f.block((a+b)*.5,v,z+.962,b-a,.058,.061,'aluminium')
    f.block((a+b)*.5,v,z+.448,b-a,.046,.049,'metal')
    for i in range(n+1):
        f.block(a+i*(b-a)/n,v,z+.586,.069,.079,1.097,'sill')

def window(f,u,v,z,w,h,lit=False):
    f.block(u,v,z,w,.167,h,'glaze' if not lit else 'second')
    if art.mid:
        n=max(2,round(w/1.636))
        f.block(u,v+.112,z-.24*h,w-.183,.067,.343*h,'midnight')
        for j in range(n):
            x=u+w*((j+.5)/n-.5)
            if lit and j%2:f.block(x,v+.146,z+.181*h,w/n-.119,.039,.329*h,'glasslit')
            f.block(x-.5*w/n,v+.174,z,.081,.172,h,'aluminium')
        for t in [-.385,-.133,.342]:
            f.block(u,v+.174,z+t*h,w,.083,.068,'sill')
    if art.high:
        for t in [-1,1]:
            f.block(u+t*w*.413,v+.278,z-.69,.042,.052,.627,'metal')

def wall(f,w,front=False):
    n=22 if w>146 else 14
    size=(w-.453)/n
    for i in range(n):
        u=(i-(n-1)/2)*size
        inner=abs(u)<22
        window(f,u,.1,4.073,size-.197,4.367,(i%4==2))
        f.block(u,.253,6.594,size-.12,.411,.916,'iron')
        if front and inner:continue
        if not art.mid:
            f.block(u,.137,13.947,size-.268,.391,12.437,'sand' if i%4 else 'sill')
            continue
        if (i//3)%2==0:
            for j in range(3):
                window(f,u,.131,9.429+j*4.405,size-.233,4.033,(i+j)%4==2)
                f.block(u,.216,11.497+j*4.407,size-.077,.421,.447,'slab')
        else:
            f.block(u,.071,13.774,size-.156,.292,13.295,'sand' if i%3!=1 else 'tilewhite')
            for k in [-1,0,1]:
                f.block(u+1.986*k,.331,14.263,.352,.346,11.548,'slab')
            if art.high:
                for k in range(12):
                    f.block(u,.272,7.751+k*1.044,size-.156,.073,.061,'rock')
    for i in range(n+1):
        x=size*(i-n*.5)
        f.block(x,.342,3.217,.483,.672,6.459,'sand')
        if abs(x)>23 or not front:
            f.block(x,.367,13.913,.327,.494,13.832,'metal')
    for y,d,h,m in [(1.371,.729,.817,'sill'),(7.128,1.251,.36,'slab'),(20.661,1.639,.373,'midnight'),(21.22,1.023,.796,'tilewhite'),(21.855,1.249,.204,'aluminium')]:
        f.block(0,.289,y,w+.703,d,h,m)

def mall():
    f=Facade(0,0);w=172.;d=104.
    segment('商场主体 · 石材分格与四层通高玻璃')
    f.block(0,0,8.684,w,d,25.689,'basement')
    f.block(0,0,21.679,w+.343,d+.418,.633,'slab')
    parts=[];walks=[[0,-52.157,52.188,172.166,roof,roof]]
    for j in range(4):
        size,dist=(w,52.) if j%2==0 else (d,86.)
        g=Facade(j*pi*.5,dist)
        wall(g,size,j==0)
        if j in (0,2):
            parts.append([0,(dist+.129)*(1 if j==0 else -1),w+.777,1.077,0,roof+1.141])
        elif j==1:parts.append([86.197,0,.896,104.194,0,roof+1.181])
        # Frame gap on the left leads to the rooftop stair landing.
        for a,b in ([(-52,29.8),(37.8,52)] if j==3 else [(-size*.5,size*.5)]):
            handrail(g,a,b,-.144,roof)
            if j==3:parts.append([-86.164,-(a+b)*.5,.802,b-a,0,roof+1.181])
    segment('主入口 · 弧形玻璃雨篷、双层外框和挑檐')
    f.block(0,53.031,11.037,47.923,2.106,18.871,'midnight')
    for i in range(-7,8):
        u=i*3.084
        f.block(u,54.274,11.538,2.937,.312,18.013,'second' if i%3 else 'glaze')
        if art.mid:
            f.block(u-1.518,54.627,11.481,.123,.459,18.342,'aluminium')
            for j in range(6):f.block(u,54.554,4.669+j*2.802,3.012,.184,.089,'iron')
        if abs(i)<=4:
            window(f,u,54.706,4.329,2.959,4.317,True)
            f.block(u,54.951,3.966,.072,.11,3.837,'aluminium')
    parts.append([0,53.531,47.96,2.947,0,20.911])
    f.block(0,55.013,15.012,42.711,.914,6.394,'iron')
    art.lettering(Facade(0,55.541),'世茂摩天城',0,.112,15.648,26.793,3.788,'opal')
    art.lettering(Facade(0,55.543),'SHIMAO',0,.133,12.974,14.142,1.069,'tilewhite')
    for t in [-1,1]:
        f.block(t*22.783,54.917,12.101,2.457,2.443,18.866,'slab')
        f.block(t*22.783,56.161,12.403,.666,.079,17.816,'opalIce')
        f.block(t*22.782,54.891,3.762,2.486,2.449,4.662,'metal')
        parts.append([t*22.785,55.155,2.568,2.847,0,21.123])
    f.block(0,55.037,21.349,48.752,2.507,1.177,'slab')
    f.block(0,55.968,21.016,44.487,.814,.257,'opalIce')
    for i in range(18):
        x1=(i-9)*2.443;x2=x1+2.443
        def pt(x,t):
            return f(x,54.213+t*(9.834-.0077*x*x),8.652-t*.612+.551*(1-(x/22.5)**2))
        panel([[pt(x,t) for x in [x1,x2]] for t in [.0,1]],'glaze',True)
        for t in [0,.34,.673,1]:
            tube(pt(x1,t),pt(x2,t),.124 if t<1 else .227,'aluminium',8)
        tube(pt(x1,0),pt(x1,1),.103,'metal',8)
        if i%3==0:
            tube(pt(x1,.892),f(x1,54.82,11.719),.056,'iron',7)
    # At the foot of the entrance, the ground rises slightly to the south.
    f.block(0,57.947,.771,48.892,6.462,2.673,'rock')
    f.block(0,57.956,2.117,48.953,6.517,.166,'stone')
    walks.append([0,54.731,61.263,48.922,2.2,2.2])
    incline(f,walks,48.956,61.227,67.832,2.2,.948,.0114,9)
    segment('屋顶 · 铝板拼缝和设备平台')
    for j in range(35):
        f.block(4.911*(j-17),0,22.006,.033,103.012,.016,'metal')
    for j in range(21):
        f.block(0,4.938*(j-10),22.003,171.113,.044,.013,'sill')
    for u in [-62.771,61.371]:
        for v in [-39.915,38.268]:
            f.block(u,v,22.487,31.714,13.214,.971,'sill')
            f.block(u,v,23.984,30.741,12.682,2.061,'metal')
            parts.append([u,v,31.769,13.392,0,25.184])
            for j in range(8):
                x=u+(j-3.5)*3.674
                f.block(x,v,24.794,3.357,11.691,.634,'slab')
                if art.mid:
                    for k in [-1,0,1]:
                        lathe(x,-v+k*3.598,[(25.081,1.38),(25.251,1.381)],'iron',16)
                        lathe(x,-v+k*3.598,[(25.244,1.233),(25.257,1.233)],'midnight',16)
                        if art.high:
                            for l in range(5):
                                a=l*tau/5
                                box((x+.626*cos(a),-v+k*3.598+.626*sin(a),25.276),(.924,.289,.072),'metal',a+.381)
    place_plan('motian-mall',parts,[[0,0,w,d,0,roof],[0,59.614,44.,8.964,0,8.672]],walks,datum)

def lookout(k):
    if k=='skyway':stairs();return '世茂摩天城屋顶观景楼梯'
    return rooftop(k)

def stairs():
    f=Facade(0,0)
    segment('屋面接驳口 · 凌空廊桥与侧防护栏')
    parts=[];heads=[];walks=[[1.49,-37.81,-29.729,12.713,roof,roof]]
    f.block(1.519,-33.759,21.568,12.631,8.047,.861,'metal')
    f.block(1.519,-33.771,21.92,12.688,8.064,.158,'slab')
    heads.append([1.511,-33.791,12.697,8.117,0,roof])
    handrail(f,-4.57,7.612,-37.596,roof)
    handrail(f,4.614,7.635,-29.974,roof)
    handrail(Facade(-pi*.5,4.642),29.747,37.708,0,roof)
    parts.extend([[1.5,-37.602,12.482,.171,0,23.181],[6.122,-29.971,3.018,.197,0,23.185],[-4.655,-33.789,.199,8.01,0,23.178]])
    for t in [-1,1]:
        for v in [-36.837,-30.458]:
            x=t*3.884
            f.line((x,v,-2.164),(x,v,21.271),.419,'metal',12)
            f.line((x,v,17.821),(x+t*1.077,v,21.251),.164,'aluminium')
    segment('露天直跑梯 · 八段一百二十八级与七处休息台')
    start=-29.773
    run=6.104;land=2.027
    dh=(roof+.194)/8
    for j in range(8):
        top=roof-dh*j;bottom=top-dh
        end=start+run
        walks.append([0,start-.017,end+.033,9.382,top,bottom])
        heads.append([0,(start+end)*.5,9.373,run+.031,0,top-.233])
        for i in range(16):
            y=top-dh*(i+.767)/16
            v=start+(i+.5)*run/16
            f.block(0,v,y-.182,9.369,run/16+.041,.358,'slate')
            f.block(0,v,y-.031,9.382,run/16+.072,.067,'taupe' if (i+j)%3 else 'stone')
            if art.mid:f.block(0,v+.172,y+.004,9.314,.048,.016,'sand')
        for s in [-1,1]:
            x=s*4.626
            f.beam((x,start,top-.376),(x,end,bottom-.376),.498,'iron')
            f.line((x,start,top+1.073),(x,end,bottom+1.073),.065,'aluminium',8)
            f.line((x,start,top+.673),(x,end,bottom+.673),.042,'metal')
            f.line((x,start,top-.238),(x,end,bottom-.238),.073,'opalIce')
            for l in range(6):
                v=start+l*run/5
                f.block(x,v,top+.33-dh*l/5,.095,.086,1.536,'sill')
            if j<7:
                f.block(x,end+land*.5,bottom+1.072,.116,land,.119,'aluminium')
                f.block(x,end+land*.5,bottom+.676,.088,land,.086,'metal')
                f.block(s*3.881,end+land*.5,(bottom-1.916)*.5,.561,.661,bottom+1.912,'sill')
                f.beam((s*3.881,end+.5,.172),(-s*3.881,end+.5,bottom-.426),.208,'metal')
        if j<7:
            f.block(0,end+land*.5,bottom-.264,9.415,land+.081,.501,'slab')
            walks.append([0,end-.022,end+land+.018,9.386,bottom,bottom])
            heads.append([0,end+land*.5,9.382,land,0,bottom])
        start=end+land
    end=start-land
    for t in [-1,1]:
        parts.append([t*4.639,(end-29.821)*.5,.241,end+29.833,0,23.141])
        f.block(t*4.376,end-.323,.846,.374,.487,2.013,'midnight')
        f.block(t*4.376,end-.312,1.883,.383,.498,.128,'opalFlame')
    f.block(-4.864,-32.506,13.23,.281,5.294,7.954,'midnight')
    art.lettering(Facade(-pi/2,5.033),'摩天輪',32.499,0,13.281,2.477,7.099,'opal',True)
    place_plan('motian-skyway',parts,heads,walks,datum)

def rooftop(k):
    if k=='support':support();return '石狮之眼橙色支座与主轴'
    return observation(k)

def support():
    f=Facade(0,0);parts=[];heads=[]
    segment('橙色双人字承架 · 承台、锚栓和法兰')
    for t in [-1,1]:
        for k in [-1,1]:
            x=26.881*t;v=15.171*k
            for y,w,d,h,m in [(22.386,6.878,5.661,.774,'sill'),(23.154,6.341,5.192,.846,'slab'),(23.641,5.348,4.331,.196,'burnt'),(23.879,4.611,3.982,.348,'saffron')]:
                f.block(x,v,y,w,d,h,m)
            parts.append([x,v,6.877,5.626,0,24.053])
            p=f(x,v,23.871)
            q=f(t*.68,k*6.671,67.749)
            # Tapered tubes share the central shaft, leaving the cage clear.
            tube(p,q,1.463,'orange',20 if art.mid else 10,1.068)
            tube(p,p.lerp(q,.144),1.596,'saffron',20 if art.mid else 10,1.478)
            if art.mid:
                for j in range(7):
                    a=.047+j*.146
                    tube(p.lerp(q,a),p.lerp(q,a+.006),1.588-.36*a,'burnt',16)
                    tube(p.lerp(q,a+.006),p.lerp(q,a+.009),1.607-.36*a,'saffron',16)
                for j in range(10):
                    x1=x+(j-4.5)*.491
                    for s in [-1,1]:
                        lathe(x1,-v+1.886*s,[(23.651,.087),(24.186,.091),(24.243,.134)],'iron',6)
            for s in [-1,1]:
                offset=V((.92*s,0,-.594*t*s))
                tube(p+offset+V((0,-1.182*k,0)),q+offset+V((0,-.866*k,0)),.069,'opalFlame')
            f.line((x,v,24.039),(t*33.461,v,22.749),.301,'orange',10)
            parts.append([t*31.718,v,3.815,.761,0,23.627])
        f.line((t*26.866,-14.863,23.266),(t*26.866,14.863,23.266),.544,'orange',12)
        parts.append([26.874*t,0,1.309,25.157,0,23.948])
        for k in [-1,1]:
            f.line((t*26.769,k*11.922,23.299),(t*23.798,k*14.084,28.495),.223,'saffron',9)
    for k in [-1,1]:
        y=68.-13.438
        f.line((-8.833,k*9.201,y),(8.833,k*9.201,y),.641,'orange',12)
        f.line((-8.833,k*9.201,y),(.684,k*6.66,67.372),.28,'saffron',8)
        f.line((8.833,k*9.201,y),(-.684,k*6.66,67.372),.28,'saffron',8)
    segment('水平主轴 · 外轴承、检修走台和双侧标牌')
    f.line((0,-8.742,axis),(0,8.742,axis),1.332,'metal',32)
    for k in [-1,1]:
        g=Facade(0 if k>0 else pi,0)
        for r,a,b,c in [(2.013,5.13,7.488,'iron'),(2.266,5.548,5.892,'aluminium'),(2.581,7.488,8.213,'orange'),(2.244,8.213,8.928,'tilewhite'),(2.024,8.818,9.051,'sea')]:
            g.line((0,a,axis),(0,b,axis),r,c,32 if art.mid else 14)
        g.block(0,7.246,65.173,9.148,3.911,.41,'iron')
        g.block(0,7.562,65.398,9.077,3.611,.162,'metal')
        handrail(g,-4.487,4.493,9.137,65.477)
        if art.mid:
            art.lettering(g,'石狮之眼',0,9.107,68.063,3.464,.819,'opal')
            for i in range(20):
                a=i*tau/20
                g.ball(1.889*cos(a),9.036,axis+1.889*sin(a),.077,.105,.083,'aluminium')
    heads.extend([[0,-6.784,8.857,4.31,0,68.736],[0,6.784,8.857,4.31,0,68.736]])
    place_plan('motian-support',parts,heads,[],datum)

def observation(k):
    if k=='wheel':wheel();return '石狮之眼摩天轮与六色轿厢'
    return decks(k)

colors=['crimson','saffron','lemon','seafoam','sky','iris']

def pod(index):
    # z=0 is the centre of the hanger bearing. The runtime prototype uses
    # dedicated PBR names so it can be instanced after mesh quantization.
    g=Facade(0,0)
    segment('吊轴下悬挂轿厢')
    paint=colors[index%6] if index else 'podRidePaint'
    rim='podRideSilver'
    pane='podRideGlass'
    light='podRideOpal'
    n=20 if art.high else 12 if art.mid else 8
    g.line((0,-.284,0),(0,.284,0),.213,rim,n)
    for s in [-1,1]:
        g.line((0,0,-.036),(s*.689,0,-.896),.073,rim,7)
    shape=[(-3.146,.759),(-3.024,1.011),(-2.832,1.194),(-2.658,1.259),(-2.514,1.292)]
    lathe(0,0,shape,paint,n,0)
    lathe(0,0,[(-2.519,1.278),(-2.113,1.372),(-1.518,1.367),(-1.126,1.219)],pane,n,0)
    lathe(0,0,[(-1.171,1.248),(-1.038,1.241),(-.901,1.088),(-.755,.724),(-.693,.289)],paint,n,0)
    if not art.mid:return
    for z,r,m in [(-2.581,1.304,rim),(-1.188,1.275,light),(-2.479,1.313,paint)]:
        lathe(0,0,[(z-.037,r),(z+.041,r)],m,n,0,False)
    for j in range(10):
        a=tau*j/10
        f=Facade(a,0)
        f.line((0,1.306,-2.582),(0,1.408,-1.849),.034,paint)
        f.line((0,1.408,-1.849),(0,1.246,-1.149),.034,paint)
    for a in [0,pi]:
        f=Facade(a,0)
        f.block(0,1.31,-2.123,1.018,.156,1.746,pane)
        f.block(0,1.395,-2.734,1.028,.063,.586,paint)
        for u in [-.483,0,.483]:f.block(u,1.447,-2.122,.049,.068,1.707,rim)
        f.block(0,1.411,-1.247,1.021,.046,.079,rim)
        if art.high:
            for u in [-.116,.116]:f.block(u,1.462,-2.213,.064,.044,.282,light)
            f.block(0,1.385,-3.017,1.131,.272,.053,rim)
    if art.high:
        for a in range(12):
            g=Facade(a*pi/6,0)
            g.ball(0,1.175,-2.933,.046,.062,.053,light,7,4)

def wheel():
    f=Facade(0,0)
    n=18 if art.high else 10 if art.mid else 6
    segment('转轮 · 蓝色双轮缘和贯通吊轴')
    def pt(j,r,v):
        a=j*tau/cars
        return V((r*sin(a),-v,axis+r*cos(a)))
    for j in range(cars):
        a=j*tau/cars
        tube(pt(j,radius,2.311),pt(j,radius,-2.311),.104,'metal',10 if art.mid else 6)
        for t in [-1,1]:
            v=t*2.091
            tube(pt(j,radius,v),pt(j+1,radius,v),.273,'sea',10 if art.mid else 6)
            tube(pt(j,38.518,v),pt(j+1,38.518,v),.194,'marine',9 if art.mid else 5)
            tube(pt(j,radius,v),pt(j,38.518,v),.154,'azure',8 if art.high else 5)
            if art.mid:
                for k in [j,j+1]:
                    tube(pt(k,radius,v),pt(j+.5,38.416,v),.082,colors[j%6],6)
                tube(pt(j,38.531,v),pt(j+1,38.531,-v),.073,'azure',6)
                tube(pt(j,radius,v*1.236),pt(j,radius,v*.827),.316,'azure',10)
                tube(pt(j,41.624,v*1.171),pt(j+1,41.624,v*1.171),.043,'opalIce',6)
                for k in range(7 if art.high else 2):
                    k=k/(7 if art.high else 2)
                    p=pt(j,radius,v*1.241).lerp(pt(j+1,radius,v*1.241),k)
                    oval(p,(.117,.094,.122),'opalFlame' if int(k*7)%2 else 'opalIce',6,3)
    segment('转轮 · 交错彩虹辐条和轮毂')
    for t in [-1,1]:
        v=t*2.091
        for r,a,b,m in [(3.579,2.611,3.389,'marine'),(3.241,3.378,3.791,'azure'),(2.824,3.784,4.132,'sea'),(1.812,4.033,4.577,'aluminium')]:
            f.line((0,t*a,axis),(0,t*b,axis),r,m,n*3)
        for j in range(cars):
            p=pt(j,38.542,v);base=pt(j+1,3.16,t*3.218)
            tint=colors[j//7]
            tube(base,p,.124 if art.mid else .187,tint,7 if art.high else 5,.093)
            if art.mid:
                tube(pt(j-2,3.041,t*3.446),p,.052,'aluminium',6)
                tube(pt(j-1,3.092,t*3.298),pt(j,13.92,t*2.941),.095,tint,6)
                tube(pt(j,13.921,t*2.945),pt(j+1,13.921,t*2.945),.097,'snow',6)
                tube(pt(j,29.334,t*2.492),pt(j+1,29.334,t*2.492),.062,tint,6)
                if art.high:
                    for k in range(11):
                        p1=base.lerp(p,.104+k*.079)
                        oval(p1+V((0,-t*.137,0)),(.083,.092,.084),'opalIce' if j%3 else 'opalFlame',6,3)
        if art.mid:
            for j in range(21):
                tube(pt(j*2,2.54,t*4.207),pt(j*2,2.54,t*4.041),.117,'opalIce',7)
    for m,c in [('podRidePaint','cf3345'),('podRideSilver','bec5cc'),('podRideGlass','335169'),('podRideOpal','ffe2a1')]:
        material(m,c,.292,.061 if 'Glass' in m else .143)
    for i in range(cars if art.high else 1):
        center=pt(i,radius,0)
        with section_at(('预览实例 · ' if i else '运行原型 · ')+'轿厢%02d'%(i+1),*center):pod(i)
    # Sparse unloaded guide geometry has no ground collision.
    guides=[[0,0,5.61,5.718,0,axis+1.813]]
    for i in range(24):
        a=tau*i/24
        guides.append([radius*sin(a),0,7.662,2.42,0,axis+radius*cos(a)])
    place_plan('motian-wheel',[],guides,[],datum)

def decks(k):
    if k=='station':station();return '石狮之眼候乘站与屋顶看台'
    return urban(k)

def station():
    g=Facade(0,0)
    z=23.046;parts=[];heads=[];walks=[[0,-11.449,11.443,32.891,z,z]]
    segment('观景台 · 双向石阶与防滑站台')
    g.block(0,0,22.427,32.812,22.814,.993,'iron')
    g.block(0,0,22.959,32.859,22.884,.169,'slab')
    for k in [-1,1]:
        f=Facade(0 if k==1 else pi,0)
        steps(f,0,12.983,11.451,15.719,z,roof,7)
        walks.append([0,11.412,15.774,12.996,z,roof] if k>0 else [0,-15.762,-11.405,12.994,roof,z])
        for a,b in [(-16.318,-6.497),(6.497,16.318)]:
            handrail(f,a,b,11.305,z)
            parts.append([(a+b)*.5,k*11.307,b-a,.198,0,z+1.162])
        handrail(Facade(k*pi*.5,16.298),-11.314,11.314,0,z)
        parts.append([k*16.301,0,.18,22.637,0,z+1.149])
        for t in [-1,1]:
            u=t*6.417
            f.line((u,11.463,z+1.021),(u,15.663,roof+1.006),.064,'metal')
            for j in range(4):f.block(u,11.454+j*1.397,z+.452-j*.341,.113,.117,1.095,'iron')
        f.block(0,4.322,z+.014,32.173,.328,.022,'saffron')
        if art.mid:
            for j in range(-28,29):f.block(j*.554,4.332,z+.034,.097,.291,.027,'tilewhite')
        # No boarding interaction: both sides have continuous railings.
        handrail(f,-16.291,16.291,3.832,z)
        f.block(0,3.844,z+.506,32.546,.114,.457,'midnight')
        parts.append([0,3.835*k,32.611,.221,0,z+1.225])
        for x in [-12.35,-6.134,0,6.134,12.35]:
            f.block(x,3.916,z+.537,2.821,.062,.287,'orange')
            art.lettering(f,'觀景區',x,3.969,z+.542,1.359,.256,'tilewhite')
        segment(('前' if k>0 else '后')+'厅 · 弯板雨篷和检票台')
        for i in range(-3,4):
            x=i*4.931
            f.line((x,5.623,z),(x,5.623,z+4.766),.122,'aluminium',9)
            f.line((x,5.623,z+2.861),(x,8.981,z+4.471),.087,'metal',8)
            f.line((x,5.623,z+3.279),(x,4.131,z+4.556),.093,'metal',8)
            parts.append([x,k*5.628,.341,.337,0,z+4.793])
        def top(u,v):return f(u,v,z+4.683-.044*(v-6.166)**2)
        rows=[[top(u,v) for u in [-16.647,16.647]] for v in [4.033,5.233,6.433,7.633,8.833,9.677]]
        panel(rows,'second',True)
        for i in range(6):tube(rows[i][0],rows[i][1],.089,'aluminium' if i<5 else 'opalIce')
        if art.mid:
            for i in range(-13,14):
                x=i*1.259
                for p,q in [(4.033,6.4),(6.4,8.411),(8.411,9.677)]:
                    tube(top(x,p),top(x,q),.063,'iron',6)
        heads.append([0,k*6.734,33.251,5.707,0,z+4.746])
        for t in [-1,1]:
            x=t*12.399
            f.block(x,7.991,z+.661,3.546,1.039,1.338,'iron')
            f.block(x,8.012,z+1.367,3.683,1.193,.169,'orange')
            f.block(x,8.161,z+2.056,2.948,.181,1.61,'glaze')
            f.block(x,8.013,z+2.86,3.679,1.162,.234,'metal')
            f.block(x,8.277,z+.768,3.36,.606,.964,'marine')
            art.lettering(f,'石狮之眼',x,8.632,z+.778,2.629,.537,'opal')
            parts.append([x,k*8.02,3.751,1.266,0,z+2.991])
        f.block(0,9.473,z+4.451,10.856,.483,1.351,'midnight')
        art.lettering(f,'石狮之眼',0,9.754,z+4.492,7.798,1.162,'opalFlame')
    parts.append([0,0,32.829,7.623,0,z+1.219])
    place_plan('motian-station',parts,heads,walks,datum)

# Height samples every 16 m across, 16.625 m along the arcade. They are
# relative to the terrain at the midpoint of the corresponding half.
north=[3237.224,21405.23]
south=[3111.371,21648.001]
groundN=[[1.59,2.49,3.17,3.81,4.38,5.04,5.73],[1.14,2.04,2.85,3.53,4.16,4.85,5.45],[0.66,1.65,2.5,3.28,3.97,4.66,5.26],[0.17,1.2,2.19,3.03,3.8,4.5,5.05],[-0.37,0.75,1.82,2.76,3.58,4.34,4.77],[-0.94,0.26,1.32,2.36,3.26,3.93,4.47],[-1.53,-0.42,0.74,1.73,2.65,3.38,3.8],[-2.24,-1.14,-0.07,0.93,1.82,2.52,2.99],[-2.96,-1.94,-0.93,0,0.84,1.52,2.01],[-3.53,-2.76,-1.78,-1.03,-0.19,0.43,0.91],[-4.09,-3.34,-2.65,-1.87,-1.21,-0.6,-0.09],[-4.47,-3.86,-3.25,-2.61,-2,-1.45,-0.98],[-4.76,-4.26,-3.73,-3.18,-2.66,-2.17,-1.71],[-5.03,-4.56,-4.13,-3.61,-3.22,-2.74,-2.35],[-5.23,-4.86,-4.43,-4.03,-3.66,-3.27,-2.94],[-5.53,-5.15,-4.76,-4.38,-4.08,-3.71,-3.49],[-5.92,-5.49,-5.1,-4.72,-4.39,-4.15,-3.9]]
groundS=[[-0.56,-0.06,0.46,0.91,1.3,1.65,2.05],[-0.62,-0.12,0.36,0.78,1.08,1.42,1.77],[-0.61,-0.12,0.25,0.57,0.85,1.17,1.42],[-0.6,-0.22,0.13,0.42,0.64,0.84,1.06],[-0.62,-0.31,-0.02,0.19,0.36,0.52,0.7],[-0.66,-0.41,-0.2,-0.07,0.1,0.23,0.39],[-0.62,-0.4,-0.26,-0.14,-0.06,-0.04,0.11],[-0.42,-0.33,-0.21,-0.09,-0.14,-0.17,-0.12],[0.06,0.08,0.08,0,-0.14,-0.16,-0.23],[0.61,0.59,0.61,0.39,0.12,-0.07,-0.26],[1.56,1.38,1.14,0.84,0.56,0.27,-0.1],[2.45,2.23,1.89,1.47,1.04,0.6,0.23],[3.4,3,2.56,2.08,1.57,1.04,0.63],[4.1,3.72,3.23,2.63,2.03,1.48,1.02],[4.62,4.18,3.65,3.07,2.46,1.89,1.39],[4.93,4.52,3.98,3.39,2.77,2.21,1.72],[5.19,4.73,4.2,3.66,3.09,2.56,2.05]]

def grade(N,x,v):
    table=groundN if N else groundS
    u=min(5.9999,max(0,x/16+3));s=min(15.9999,max(0,v/16.625+8))
    i=int(u);j=int(s)
    def at(k):return table[k][i]+(table[k][i+1]-table[k][i])*(u-i)
    return at(j)+(at(j+1)-at(j))*(s-j)

def urban(k):
    if k in ('screen-n','screen-s'):
        N=k.endswith('-n');pavilion(N,k)
        return '世茂天幕街'+('北段' if N else '南段')+'气枕天幕'
    return shops(k)

def pavilion(N,key):
    f=Facade(0,0)
    count=203
    parts=[];heads=[]
    material('qzCeiling','345992',.641)
    material('etfe','94b4bf',.374,.101)
    mat='etfe'
    lead=.482 if N else 2.782
    def shape(i):
        t=i/count
        v=-133+t*266
        center=2.149*sin(2*pi*t+lead)+.722*cos(6*pi*t)
        half=11.278+.959*cos(4*pi*t+lead)+.642*sin(8*pi*t)
        level=grade(N,center,v)+22.466+7.461*(.5+.5*cos(2*pi*t+lead))+.827*sin(8*pi*t)
        return center,v,half,level
    def point(i,u,dz=0):
        c,v,r,z=shape(i)
        bend=6.864*(1-u*u)+.834*u*sin(lead+tau*i/count*2)
        return f(c+r*u,v,z+bend+dz)
    segment('ETFE膜 · '+('北' if N else '南')+'区203个条形及梯形气枕')
    sides=12 if art.high else 8 if art.mid else 6
    def profile(i,h,bulge=0):
        return [point(i,2*k/sides-1,h+bulge*sin(pi*k/sides)**.412) for k in range(sides+1)]
    interval=1 if art.mid else 7
    for i in range(0,count,interval):
        j=min(count,i+interval)
        rows=4 if art.high else 2 if art.mid else 1
        panel([profile(i+(j-i)*k/rows,0,.439*sin(pi*k/rows)) for k in range(rows+1)],'tilewhite' if i%11==0 else mat,True)
        if art.mid:
            for t in [-1,1]:
                tube(point(i,t),point(j,t),.113,'aluminium',7)
            if art.high:
                coords=profile(i,.008)
                for a,b in zip(coords,coords[1:]):tube(a,b,.037,'metal',5,caps=False)
    segment('下挂天幕 · 连续弧形投影面和两侧包边')
    for i in range(0,count,interval):
        j=min(count,i+interval)
        panel([profile(i,-.596),profile(j,-.596)],'qzCeiling')
        for t in [-1,1]:
            panel([[point(k,t,h) for k in [i,j]] for h in [0,-.596]],'iron',t<0)
            tube(point(i,t,-.631),point(j,t,-.631),.074 if art.mid else .163,'opalIce',6)
    for i in [0,count]:
        panel([profile(i,-.652),profile(i,0)],'metal',i==0)
    segment('横向桁架 · 系杆、双层弦杆与弧顶加强肋')
    spans=14
    for j in range(spans+1):
        i=count*j/spans
        c,v,r,z=shape(i)
        for t in [-1,1]:
            x=c+t*(r+.169);h=grade(N,x,v)
            f.block(x,v,h+.076,1.841,1.959,2.172,'basement')
            f.block(x,v,h+1.197,1.584,1.741,.224,'slab')
            f.line((x,v,h+1.214),(x,v,z-1.214),.462,'tilewhite',10,.343)
            parts.append([x,v,1.859,2.075,0,z+.491])
            for side in [-1,1]:
                l=max(0,min(count,i+side*4.163))
                a=point(l,t,-.276)
                p=f(x,v,z-5.474)
                tube(p,a+V((t*.199,0,0)),.208,'aluminium',9,.137)
                if art.mid:
                    f.line((x,v,h+1.397),(x,v,h+1.542),.661,'sill',10)
                    f.line((x+t*.396,v+.159,h+1.77),(x+t*.337,v+.147,z-4.187),.044,'opalFlame',7)
            for k in [0,1]:
                p=point(i,t,.761*k-.413)
                tube(f(x,v,z-1.411),p,.219,'slab',8)
            if art.mid:
                for k in range(5):
                    q=point(i,t*(1-.067*k),-.684)
                    if k:tube(point(i,t*(1-.067*(k-1)),-.689),q,.133,'iron',7)
                tube(f(x,v,z-3.967),point(i,t*.737,-.619),.126,'metal',7)
        p=profile(i,.473)
        q=profile(i,1.532)
        for a,b in zip(p,p[1:]):tube(a,b,.106,'aluminium',6)
        if art.mid:
            for k in range(sides):
                tube(q[k],q[k+1],.103,'slab',6)
                tube(p[k],q[k+(k%2)],.061,'metal',5)
                tube(q[k],p[k+1],.063,'metal',5)
        if j<spans:
            a,v1,r1,z1=shape(i+count/spans*.5)
            heads.append([a,v1,r1*2.056,19.086,0,z1+5.748])
    place_plan('motian-'+key,parts,heads,[],north if N else south)

retail={}

def shops(key):
    if key in retail:
        for m,c in [('fired','b94726'),('burnt','822e24')]:material(m,c,.844)
        name,N,t,v,w,d,n,style,seed,signs=retail[key]
        storefront(key,N,t,v,w,d,n,style,seed,signs.split())
        return name
    return extras(key)

def storefront(key,N,t,v,w,d,n,style,seed,signs):
    bays=len(signs);size=w/bays
    f=Facade(0,0);g=Facade(0,d*.5)
    floor=lambda x:grade(N,t*16.68,v+x*t)
    y=max(floor(-w*.5),floor(0),floor(w*.5))+.127
    level=y+5.467
    h=level+4.482*(n-1)
    colorset=[
        ['tilewhite','sand','slab','taupe'],
        ['clay','tilewhite','carmine','sand'],
        ['glaze','second','slab','midnight'],
        ['sea','azure','tilewhite','marine']][style]
    segment('石裙、玻璃店铺和坡道沿线独立招牌')
    f.block(0,0,(h+y-6)*.5,w,d,h-y+6,'basement')
    f.block(0,0,h-.236,w+.471,d+.414,.468,'slab')
    f.block(0,0,h+.049,w-.388,d-.379,.177,'iron')
    parts=[[0,0,w,d,0,h]];heads=[]
    for j,title in enumerate(signs):
        x=(j+.5-bays*.5)*size
        low=floor(x)+.167
        c=colorset[(j+seed)%4]
        trim=['midnight','burnt','marine','sea'][(j+seed)%4]
        g.block(x,.217,low-.576,size-.041,.773,1.151,'rock')
        for k in [-1,1]:
            g.block(x+k*size*.467,.222,(level+low)*.5,size*.063,.452,level-low,'slab')
        window(g,x,.142,(low+level-1.148)*.5,size*.854,level-low-1.148,j%3==2)
        if art.mid:
            g.block(x,.289,low+1.611,2.133,.224,3.172,'glaze')
            for k in [-1,0,1]:g.block(x+k*1.036,.437,low+1.59,.077,.057,3.211,'metal')
            for k in [-1,1]:g.block(x+.158*k,.481,low+1.176,.038,.081,.763,'aluminium')
        g.block(x,.249,level-.632,size-.088,.541,1.128,trim)
        if art.mid:
            art.lettering(g,title,x,.541,level-.639,min(4.862,size*.709),.789,'opal' if j%3 else 'opalIce')
        g.block(x,.823,level+.044,size+.008,1.792,.173,'tilewhite')
        if style in (0,1):
            m=12 if art.mid else 4
            for i in range(m):
                u=x+size*((i+.5)/m-.5)
                p=g(u,.443,level-1.289)
                q=g(u,1.731,level-1.837)
                panel([[a+ex*k for k in (-size/(2*m),size/(2*m))] for a in [p,q]],trim if i%2==0 else 'tilewhite',True)
                g.block(u,1.731,level-1.938,size/m,.081,.219,trim if i%2==0 else 'tilewhite')
        else:
            g.block(x,.943,level-1.243,size-.102,1.291,.126,'metal')
            g.block(x,1.587,level-1.258,size-.124,.093,.067,'opalIce')
    segment('沿街上层窗、侧巷和设备层')
    for j in range(1,4):
        width=w if j==2 else d
        side=Facade(j*pi*.5,d*.5 if j==2 else w*.5)
        m=max(2,round(width/6.974));span=width/m
        for k in range(m):
            x=span*(k+.5-m*.5)
            side.block(x,.04,(h+y-1.91)*.5,span-.046,.194,h-y+1.951,colorset[(k+seed)%4])
            for l in range(n):
                z=y+2.455+l*4.57
                side.block(x,.181,z,span*.73,.151,2.529,'glaze' if k%3 else 'second')
                if art.mid:
                    side.block(x,.244,z,span*.748,.117,.149,'metal')
                    for p in [-1,0,1]:side.block(x+span*.199*p,.262,z,.056,.091,2.537,'aluminium')
                side.block(x,.283,z-1.294,span*.802,.246,.193,'slab')
        for l in [level,h-.553]:
            side.block(0,.132,l,width+.813,.695,.261,'sand')
    upper_facade(f,g,w,d,level,h,n,size,bays,colorset,style,seed)
    mechanical(f,w,d,h,style,seed)
    if seed>5:feature(f,g,w,d,h,level,n,style,seed)
    place_plan('motian-'+key,parts,heads,[],north if N else south)

def mechanical(f,w,d,h,style,seed):
    segment('屋面 · 通风机组、背板和灯槽')
    for i in [-1,1]:
        f.block(i*(w*.5-.144),0,h+.434,.274,d,.887,'slab')
        f.block(0,i*(d*.5-.144),h+.434,w,.274,.887,'slab')
    for i in range(2+seed%3):
        x=w*(i-1)*.176
        f.block(x,-d*.173,h+.807,4.869,3.776,1.691,'metal')
        f.block(x,-d*.173,h+1.72,4.912,3.698,.156,'slab')
        if art.mid:
            for k in [-1,1]:
                u=x+k*1.128
                lathe(u,d*.173,[(h+1.79,.884),(h+1.912,.899)],'sill',14)
                if art.high:
                    for j in range(7):
                        a=j*tau/7
                        box((u+.357*cos(a),d*.173+.351*sin(a),h+1.922),(.694,.191,.037),'aluminium',a-.336)
    if style==0 or style==1:
        f.block(-w*.356,d*.189,h+1.294,7.164,d*.294,2.557,'tilewhite')
        f.block(-w*.356,d*.189,h+2.619,7.397,d*.307,.199,'sand')

def upper_facade(f,g,w,d,level,h,n,size,bays,cols,style,seed):
    for i in range(bays):
        u=(i+.5-bays*.5)*size
        tint=cols[(i//2+seed)%4]
        g.block(u,.116,(level+h)*.5,size-.073,.286,h-level,tint)
        if style==0:
            from oldtown import arch_band
            for j in range(n-1):
                z=level+j*4.482
                for side in [-1,1]:
                    x=u+side*size*.215
                    window(g,x,.33,z+2.127,.327*size,2.851,(i+j+side)%5==0)
                    if art.mid:
                        arch_band(g,x,.582,z+2.942,size*.331,.694,.141,'tilewhite',12)
                        for t in [-1,1]:g.block(x+size*.173*t,.552,z+1.854,.155,.181,2.181,'tilewhite')
                g.block(u,.401,z+.543,size*.883,.653,.226,'slab')
                g.block(u,.429,z+4.103,size+.006,.688,.198,'tilewhite')
                if (seed+i+j)%2==0:handrail(g,u-.394*size,u+.394*size,.778,z+.559)
            for s in [-1,1]:
                x=u+s*size*.461
                g.block(x,.377,(h+level)*.5,.356,.416,h-level,'slab')
                g.block(x,.399,h-.353,.521,.538,.454,'tilewhite')
            if i%3==seed%3:
                for s in [-1,1]:g.beam((u+s*.5*size,.447,h+.412),(u,.447,h+2.512),.319,'slab')
                panel([[g(u+t*size*.5,.361,h+.282) for t in [-1,1]],[g(u+t*.037,.361,h+2.491) for t in [-1,1]]],'sand')
                g.line((u,.31,h+1.248),(u,.581,h+1.248),.531,'tilewhite',16)
                g.line((u,.572,h+1.248),(u,.653,h+1.248),.433,'midnight',16)
        else:unique_bay(f,g,w,d,u,i,level,h,n,size,tint,style,seed)
    g.block(0,.305,h-.139,w+1.079,1.054,.389,'slab')
    g.block(0,.506,h+.261,w+1.156,1.106,.107,'opalFlame' if style<2 else 'opalIce')

retail['nw1']=('世茂天幕北街 · 拱廊书市',True,-1,-104,48,16.8,3,0,0,'读书 小剧场 印社 纸艺 文房 旧书店')

def unique_bay(f,g,w,d,u,i,level,h,n,b,tint,style,seed):
    if style==1:
        from residences import brick_relief
        for j in range(n-1):
            y=level+j*4.482
            g.block(u,.344,y+.183,b,.413,.314,'stone')
            g.block(u,.329,y+3.919,b-.032,.481,.351,'cedar')
            if (i+seed+j)%4==2:
                brick_relief(Facade(0,d*.5+.274),u,y+2.173,1.541)
                for s in [-1,1]:
                    x=u+s*b*.362
                    window(g,x,.471,y+2.114,b*.151,2.822)
            else:
                x,y0,_=g(u,.306,0)
                art.lattice(Facade(g.a,0,0,x,y0),0,y+2.149,b*.756,2.97,7)
                if art.mid:
                    for k in [-1,1]:
                        g.block(u+k*b*.399,.596,y+2.198,.199,.288,3.083,'slab')
            g.block(u,.762,y+4.197,b+.113,1.249,.173,'clay')
            if art.mid:
                m=max(9,round(b/.332))
                for k in range(m):
                    x=u+b*((k+.5)/m-.5)
                    g.line((x,1.447,y+4.131),(x,.307,y+4.402),.071,'terracotta',7)
                    g.ball(x,1.469,y+4.096,.102,.081,.087,'burnt')
        g.block(u-.477*b,.244,(h+level)*.5,.281,.453,h-level,'stone')
        if art.mid:
            for s in [-1,1]:
                x=u+.297*s*b
                p=g(x,1.116,0)
                art.lantern(Facade(g.a,0,0,p.x,p.y),0,level-.091,.826)
        peak=h+.759+1.22*((i+seed)%3==1)
        g.block(u,.017,(peak+h)*.5,b-.026,.851,peak-h,'clay')
        g.block(u,.099,peak,b+.083,.955,.178,'stone')
        if (i+seed)%3==1:
            for s in [-1,1]:
                g.line((u,.103,peak),(u+s*(b*.5-.419),.103,peak+.226),.147,'burnt',7)
                for k in [-1,1]:g.line((u+s*(b*.5-.419),.103,peak+.212),(u+s*(b*.5+.208),.103+k*.39,peak+1.124),.116,'clay',7,.024)
    elif style==2:
        for j in range(n-1):
            y=level+j*4.482
            window(g,u,.314,y+2.211,b-.369,4.121,(i+j)%4==3)
            g.block(u,.673,y+.188,b+.024,.922,.283,'aluminium')
            if (i+j+seed)%3==1:
                for k in range(7):
                    x=u+b*(k-3)*.125
                    g.block(x,.844,y+2.41,.178,.664,3.921,'metal')
                    if k%2:g.block(x,1.193,y+2.391,.112,.067,3.723,'opalIce')
            else:
                g.block(u,.561,y+1.007,b-.518,.219,.877,'midnight')
        edge=i+seed
        for k in [-1,1]:
            g.block(u+k*b*.446,.777,(level+h)*.5,.207,.798,h-level,'slab')
        for k in range(3):
            span=b/3;x=u+(k-1)*span
            high=h+.721+1.414*abs(sin((edge*3+k)*.544))
            g.block(x,.147,(h+high)*.5,span-.121,.597,high-h,'seam' if k%2 else 'metal')
            g.block(x,.476,high-.057,span-.057,.114,.128,'opalIce')
    else:
        modern_ribbons(g,b,u,i,level,h,n,seed)

retail['ne1']=('世茂天幕北街 · 红砖手作坊',True,1,-103.5,48.9,23,3,1,2,'花灯 木偶 线香 竹艺 陶作 绸缎')

retail['nw2']=('世茂天幕北街 · 玻璃展厅',True,-1,-40.7,60,20.8,4,2,3,'面料展厅 服装设计 布艺 样衣间 设计书店 影像馆 庭院茶座')

def modern_ribbons(g,b,u,i,level,h,n,seed):
    cols=['azure','seafoam','iris','magenta','crimson','saffron']
    for j in range(n-1):
        y=level+j*4.482
        window(g,u,.344,y+2.346,b-.383,4.167,(seed+j+i)%3==2)
        g.block(u,.513,y+.241,b+.021,.687,.239,'tilewhite')
        for k in range(7):
            m=7*i+k
            a=u+b*(k/7-.5);q=a+b/7
            def edge(r):
                return y+.831+.713*sin(.278*r+seed+.71*j)
            c=cols[(seed+j+(7*i+k)//8)%6]
            panel([[g(x,.86,yy+dz) for x,yy in [(a,edge(m)),(q,edge(m+1))]]for dz in [-.149,.548]],c)
            g.line((a,.891,edge(m)+.563),(q,.891,edge(m+1)+.563),.041,'opalIce',6)
            if art.mid:g.block(a,.689,y+2.203,.061,.141,4.371,'aluminium')
    g.block(u+.466*b,.693,(level+h)*.5,.226,.419,h-level,'aluminium')
    for k in range(4):
        m=4*i+k
        y=h+1.586+.779*sin(.71*m+.37*seed)
        x=u+b*(k-1.5)/4
        g.block(x,.211,(h+y)*.5,b/4-.106,.416,y-h,cols[(m+seed)%6])

retail['ne2']=('世茂天幕北街 · 彩带运动馆',True,1,-41,58.7,25.3,3,3,5,'跑步 骑行 轮滑 攀岩 健身 瑜伽 户外')

def feature(f,g,w,d,h,level,n,style,seed):
    segment('端面标志 · 转角水晶面、壁灯和垂直灯箱')
    s=1 if seed%2==0 else -1
    a=s*pi*.5
    side=Facade(a,w*.5)
    v=s*(d*.5-3.672)
    for k in range(3):
        u=v+(k-1)*1.47
        side.block(u,.524,h*.5+level*.5,1.426,.567,h-level+1.441,'second' if k%2 else 'glaze')
        for j in range(n-1):
            z=level+4.482*j
            side.block(u,.841,z+.061,1.438,.149,.168,'metal')
            if art.mid:side.block(u-.724,.868,z+2.211,.097,.096,4.514,'slab')
    side.block(v,.729,h+.658,5.476,1.739,.432,'tilewhite')
    if style==0:
        sign='天幕街'
        side.block(v+.473,.967,h+.966,3.812,1.661,.571,'slab')
    elif style==1:sign='閩南風物'
    elif style==2:sign='展藝空間'
    else:sign='星光里'
    y=(h+level)*.5
    side.block(v,1.062,y,2.418,.442,h-level-.646,'midnight')
    side.block(v,1.299,y,2.207,.057,h-level-.916,'wood' if style==1 else 'marine')
    art.lettering(side,sign,v,1.337,y,1.724,min(8.916,h-level-1.419),'opal',True)
    for t in [-1,1]:
        side.block(v+t*1.168,1.342,y,.083,.133,h-level-.789,'opalIce')
    for k in range(3):
        x=s*(w*.5-3.568-k*5.213)
        g.block(x,1.169,level-1.537,.078,1.686,.084,'metal')
        g.block(x,1.827,level-2.037,.057,.078,.956,'metal')
        g.ball(x,1.827,level-2.621,.243,.257,.323,'opal',10,6)

retail['nw3']=('世茂天幕北街 · 闽南风物馆',True,-1,31.5,57,21.8,3,1,7,'香包 花砖 锡雕 石刻 瓷器 纸扎 闽南茶食')

retail['ne3']=('世茂天幕北街 · 礼服街角',True,1,32,56,24,4,0,8,'礼服 头饰 鞋履 花艺 摄影 喜饼 织锦')

retail['nw4']=('世茂天幕北街 · 观影小楼',True,-1,95,52,20.1,3,3,10,'票务 影像 布景展 小放映厅 光影书店 咖啡')

retail['ne4']=('世茂天幕北街 · 城市艺廊',True,1,96,54,26.78,3,2,11,'画廊 摄影展 创意店 艺术书房 版画 工坊')

retail['sw1']=('世茂天幕南街 · 街角咖啡馆',False,-1,-96.5,52.6,17.6,3,0,13,'烘焙 咖啡 奶茶 面包 茉莉茶 甜品')

retail['se1']=('世茂天幕南街 · 童趣工场',False,1,-95,55.7,27.2,4,3,14,'积木 手工坊 绘本 绘画 舞蹈 动手馆 小舞台')

retail['sw2']=('世茂天幕南街 · 海丝市集',False,-1,-31,59.1,19.1,3,1,16,'船模 贝雕 瓷器 茶盏 海丝文创 香料 花灯')

retail['se2']=('世茂天幕南街 · 设计中心',False,1,-31.5,58,26.5,4,2,15,'纺织 设计工坊 走秀空间 图书室 新品展 数字影像 样品间')

retail['sw3']=('世茂天幕南街 · 纺织陈列馆',False,-1,33.5,53.4,20.1,4,2,18,'织布 图案 闽绣 衣裳 陈列厅 科技展 研学室')

retail['se3']=('世茂天幕南街 · 风味街',False,1,34.6,53.4,25,3,1,19,'牛肉羹 海蛎煎 烧肉粽 芋头饼 四果汤 面线糊 茶铺')

retail['sw4']=('世茂天幕南街 · 滨海运动馆',False,-1,96,47.4,21.69,3,3,21,'球馆 轮滑 海上运动 游泳装备 运动书屋 更衣室')

retail['se4']=('世茂天幕南街 · 南口花廊',False,1,97,51.1,24.26,3,0,20,'花市 盆景 鲜花 绿植 园艺 水果店')

paversN=[[3.17,3.33,3.48,3.65,3.81,3.95,4.09,4.23,4.38],[3.09,3.25,3.42,3.59,3.75,3.9,4.04,4.18,4.33],[3.01,3.19,3.36,3.54,3.69,3.84,3.99,4.13,4.28],[2.95,3.13,3.3,3.48,3.63,3.78,3.94,4.08,4.23],[2.89,3.07,3.24,3.42,3.57,3.72,3.88,4.03,4.19],[2.83,3.01,3.18,3.36,3.51,3.66,3.82,3.97,4.15],[2.76,2.95,3.13,3.3,3.45,3.6,3.76,3.94,4.11],[2.69,2.89,3.07,3.24,3.39,3.55,3.72,3.9,4.07],[2.61,2.81,3.01,3.18,3.34,3.51,3.68,3.86,4.03],[2.53,2.73,2.93,3.13,3.3,3.47,3.65,3.82,3.99],[2.46,2.66,2.86,3.07,3.26,3.43,3.61,3.78,3.95],[2.38,2.59,2.81,3.02,3.21,3.4,3.57,3.74,3.92],[2.31,2.53,2.75,2.96,3.16,3.36,3.53,3.7,3.88],[2.26,2.48,2.7,2.9,3.1,3.3,3.49,3.66,3.84],[2.2,2.42,2.64,2.85,3.04,3.24,3.44,3.63,3.81],[2.14,2.36,2.58,2.79,2.99,3.18,3.38,3.58,3.78],[2.09,2.31,2.53,2.73,2.93,3.13,3.32,3.53,3.75],[2,2.25,2.47,2.67,2.87,3.07,3.27,3.47,3.69],[1.91,2.18,2.42,2.62,2.81,3.01,3.21,3.42,3.64],[1.82,2.09,2.36,2.56,2.76,2.96,3.15,3.36,3.58],[1.73,2,2.24,2.5,2.7,2.9,3.1,3.31,3.53],[1.63,1.88,2.13,2.4,2.64,2.84,3.04,3.25,3.47],[1.52,1.77,2.02,2.29,2.56,2.78,2.98,3.19,3.41],[1.41,1.66,1.91,2.18,2.45,2.72,2.92,3.14,3.34],[1.3,1.54,1.8,2.07,2.34,2.61,2.87,3.06,3.23],[1.18,1.43,1.68,1.95,2.22,2.49,2.74,2.95,3.12],[1.07,1.32,1.57,1.84,2.11,2.36,2.58,2.81,3.01],[0.95,1.2,1.46,1.73,1.98,2.19,2.41,2.65,2.89],[0.81,1.09,1.35,1.59,1.81,2.03,2.25,2.49,2.73],[0.66,0.96,1.21,1.43,1.65,1.86,2.08,2.32,2.56],[0.51,0.79,1.04,1.26,1.48,1.7,1.92,2.16,2.4],[0.34,0.61,0.86,1.1,1.32,1.53,1.76,2,2.24],[0.16,0.43,0.67,0.92,1.15,1.37,1.59,1.83,2.07],[-0.02,0.24,0.49,0.73,0.98,1.2,1.43,1.67,1.87],[-0.2,0.06,0.31,0.55,0.79,1.03,1.26,1.46,1.66],[-0.38,-0.12,0.12,0.37,0.61,0.85,1.06,1.26,1.46],[-0.57,-0.3,-0.06,0.18,0.42,0.64,0.85,1.05,1.25],[-0.75,-0.48,-0.24,0,0.21,0.42,0.63,0.84,1.05],[-0.93,-0.67,-0.43,-0.22,0,0.21,0.42,0.63,0.84],[-1.1,-0.85,-0.64,-0.43,-0.22,-0.01,0.2,0.41,0.62],[-1.28,-1.05,-0.86,-0.65,-0.44,-0.22,-0.01,0.2,0.41],[-1.46,-1.24,-1.06,-0.86,-0.65,-0.44,-0.23,-0.02,0.19],[-1.64,-1.42,-1.25,-1.08,-0.87,-0.66,-0.44,-0.23,-0.02],[-1.83,-1.61,-1.44,-1.26,-1.08,-0.87,-0.66,-0.45,-0.24],[-2.01,-1.8,-1.63,-1.45,-1.28,-1.09,-0.88,-0.66,-0.45],[-2.19,-1.99,-1.81,-1.64,-1.47,-1.28,-1.09,-0.88,-0.67],[-2.38,-2.17,-2,-1.83,-1.64,-1.44,-1.3,-1.1,-0.88],[-2.56,-2.36,-2.19,-2,-1.79,-1.6,-1.46,-1.31,-1.1],[-2.74,-2.55,-2.36,-2.15,-1.95,-1.76,-1.62,-1.49,-1.32],[-2.92,-2.72,-2.51,-2.31,-2.1,-1.92,-1.78,-1.65,-1.51],[-3.03,-2.88,-2.67,-2.47,-2.26,-2.08,-1.94,-1.81,-1.67],[-3.13,-2.99,-2.83,-2.62,-2.42,-2.24,-2.1,-1.97,-1.83],[-3.23,-3.09,-2.96,-2.78,-2.57,-2.4,-2.26,-2.13,-1.97],[-3.33,-3.19,-3.06,-2.93,-2.73,-2.56,-2.42,-2.26,-2.11],[-3.43,-3.3,-3.16,-3.03,-2.88,-2.72,-2.56,-2.4,-2.24],[-3.53,-3.4,-3.26,-3.13,-3,-2.86,-2.7,-2.54,-2.38],[-3.63,-3.5,-3.36,-3.23,-3.09,-2.98,-2.84,-2.68,-2.52],[-3.73,-3.6,-3.46,-3.32,-3.18,-3.07,-2.97,-2.82,-2.66],[-3.83,-3.7,-3.55,-3.41,-3.27,-3.16,-3.07,-2.96,-2.8],[-3.93,-3.79,-3.64,-3.5,-3.36,-3.26,-3.16,-3.06,-2.94],[-4.02,-3.88,-3.73,-3.59,-3.45,-3.35,-3.25,-3.15,-3.06],[-4.08,-3.97,-3.83,-3.68,-3.54,-3.44,-3.35,-3.25,-3.15],[-4.14,-4.04,-3.92,-3.77,-3.64,-3.54,-3.44,-3.34,-3.24],[-4.21,-4.1,-3.99,-3.86,-3.73,-3.63,-3.53,-3.43,-3.34],[-4.27,-4.16,-4.05,-3.95,-3.82,-3.72,-3.63,-3.53,-3.43],[-4.33,-4.22,-4.12,-4.01,-3.92,-3.82,-3.72,-3.62,-3.52],[-4.39,-4.29,-4.18,-4.08,-3.99,-3.91,-3.81,-3.71,-3.61],[-4.46,-4.35,-4.25,-4.15,-4.07,-3.99,-3.9,-3.81,-3.71],[-4.52,-4.42,-4.32,-4.23,-4.14,-4.07,-3.99,-3.9,-3.8],[-4.59,-4.49,-4.4,-4.3,-4.22,-4.14,-4.07,-3.99,-3.89],[-4.66,-4.57,-4.47,-4.37,-4.29,-4.22,-4.14,-4.07,-3.99],[-4.74,-4.64,-4.54,-4.45,-4.37,-4.29,-4.22,-4.14,-4.06],[-4.81,-4.71,-4.62,-4.52,-4.44,-4.37,-4.29,-4.21,-4.13],[-4.88,-4.79,-4.69,-4.59,-4.52,-4.44,-4.36,-4.27,-4.2],[-4.96,-4.86,-4.76,-4.67,-4.59,-4.5,-4.42,-4.34,-4.26],[-5.03,-4.93,-4.84,-4.74,-4.65,-4.57,-4.48,-4.4,-4.33],[-5.1,-5.01,-4.91,-4.8,-4.72,-4.63,-4.55,-4.46,-4.39]]
paversS=[[0.46,0.58,0.69,0.8,0.91,1.02,1.13,1.22,1.3],[0.44,0.56,0.67,0.78,0.88,0.99,1.09,1.18,1.26],[0.43,0.53,0.64,0.75,0.86,0.97,1.04,1.13,1.21],[0.4,0.51,0.62,0.73,0.83,0.93,1,1.08,1.17],[0.38,0.48,0.59,0.7,0.81,0.88,0.95,1.03,1.12],[0.35,0.46,0.57,0.68,0.77,0.84,0.9,0.98,1.07],[0.33,0.43,0.54,0.65,0.72,0.79,0.86,0.93,1.02],[0.31,0.41,0.52,0.61,0.68,0.75,0.81,0.89,0.97],[0.28,0.38,0.49,0.56,0.63,0.7,0.77,0.84,0.92],[0.26,0.36,0.45,0.52,0.59,0.66,0.73,0.8,0.87],[0.24,0.33,0.41,0.48,0.55,0.63,0.7,0.76,0.83],[0.22,0.3,0.38,0.45,0.52,0.6,0.66,0.72,0.78],[0.2,0.27,0.35,0.42,0.49,0.56,0.62,0.67,0.73],[0.17,0.24,0.31,0.39,0.46,0.53,0.58,0.63,0.69],[0.14,0.21,0.28,0.36,0.43,0.48,0.54,0.59,0.65],[0.1,0.18,0.25,0.32,0.39,0.44,0.5,0.55,0.6],[0.07,0.15,0.22,0.29,0.35,0.4,0.45,0.5,0.55],[0.04,0.11,0.19,0.25,0.3,0.35,0.4,0.45,0.49],[0.01,0.08,0.16,0.19,0.24,0.29,0.34,0.39,0.43],[-0.02,0.05,0.11,0.14,0.19,0.24,0.29,0.33,0.36],[-0.05,0.02,0.06,0.09,0.13,0.18,0.23,0.27,0.3],[-0.08,-0.03,0,0.04,0.08,0.13,0.17,0.2,0.23],[-0.12,-0.08,-0.05,-0.01,0.02,0.07,0.11,0.14,0.17],[-0.17,-0.13,-0.1,-0.06,-0.03,0.01,0.04,0.08,0.12],[-0.22,-0.18,-0.15,-0.12,-0.07,-0.03,0.01,0.05,0.09],[-0.27,-0.22,-0.17,-0.12,-0.08,-0.06,-0.02,0.03,0.07],[-0.27,-0.22,-0.17,-0.12,-0.1,-0.08,-0.04,0,0.04],[-0.26,-0.21,-0.16,-0.13,-0.12,-0.11,-0.06,-0.02,0.01],[-0.26,-0.21,-0.16,-0.15,-0.14,-0.12,-0.09,-0.05,-0.04],[-0.26,-0.21,-0.18,-0.16,-0.15,-0.14,-0.11,-0.08,-0.08],[-0.26,-0.21,-0.19,-0.18,-0.17,-0.16,-0.14,-0.13,-0.12],[-0.25,-0.22,-0.21,-0.2,-0.19,-0.17,-0.16,-0.14,-0.13],[-0.25,-0.24,-0.21,-0.18,-0.15,-0.12,-0.15,-0.15,-0.13],[-0.23,-0.19,-0.16,-0.13,-0.1,-0.1,-0.14,-0.15,-0.13],[-0.17,-0.14,-0.11,-0.08,-0.05,-0.09,-0.13,-0.15,-0.14],[-0.11,-0.09,-0.06,-0.03,-0.03,-0.08,-0.12,-0.16,-0.14],[-0.05,-0.04,-0.01,0.02,-0.02,-0.06,-0.11,-0.16,-0.15],[0.01,0.01,0.04,0.04,-0.01,-0.05,-0.1,-0.15,-0.16],[0.08,0.06,0.09,0.05,0,-0.04,-0.09,-0.11,-0.14],[0.14,0.12,0.11,0.07,0.05,0.03,0,-0.04,-0.1],[0.22,0.23,0.18,0.16,0.14,0.12,0.1,0.03,-0.05],[0.37,0.34,0.28,0.25,0.23,0.21,0.17,0.09,0.01],[0.53,0.45,0.37,0.35,0.32,0.3,0.23,0.15,0.07],[0.64,0.56,0.47,0.44,0.42,0.37,0.29,0.21,0.13],[0.75,0.66,0.58,0.53,0.51,0.43,0.35,0.27,0.19],[0.85,0.77,0.68,0.62,0.58,0.5,0.42,0.34,0.27],[0.96,0.87,0.79,0.71,0.64,0.58,0.52,0.46,0.4],[1.06,0.99,0.92,0.84,0.77,0.71,0.65,0.59,0.51],[1.22,1.15,1.08,0.98,0.9,0.84,0.78,0.72,0.61],[1.38,1.31,1.22,1.12,1.03,0.97,0.91,0.83,0.71],[1.54,1.47,1.37,1.26,1.16,1.1,1.04,0.93,0.81],[1.7,1.61,1.51,1.4,1.29,1.23,1.15,1.03,0.91],[1.86,1.75,1.65,1.54,1.43,1.36,1.25,1.13,1.01],[2,1.89,1.79,1.68,1.57,1.47,1.35,1.24,1.12],[2.14,2.03,1.93,1.82,1.71,1.58,1.47,1.35,1.24],[2.28,2.17,2.07,1.96,1.84,1.7,1.58,1.47,1.35],[2.42,2.31,2.21,2.1,1.96,1.82,1.69,1.58,1.46],[2.56,2.45,2.35,2.23,2.08,1.94,1.81,1.69,1.57],[2.7,2.6,2.49,2.35,2.2,2.06,1.92,1.81,1.68],[2.84,2.74,2.61,2.47,2.32,2.18,2.03,1.91,1.78],[2.98,2.88,2.73,2.59,2.44,2.3,2.15,2.02,1.88],[3.12,3,2.85,2.71,2.56,2.4,2.25,2.1,1.97],[3.26,3.11,2.96,2.8,2.65,2.5,2.34,2.19,2.06],[3.35,3.21,3.05,2.9,2.74,2.59,2.44,2.28,2.15],[3.43,3.3,3.14,2.99,2.84,2.68,2.53,2.38,2.24],[3.52,3.39,3.24,3.08,2.93,2.78,2.62,2.47,2.33],[3.61,3.48,3.33,3.18,3.02,2.87,2.72,2.56,2.42],[3.69,3.57,3.43,3.27,3.12,2.96,2.81,2.66,2.5],[3.78,3.66,3.52,3.36,3.21,3.05,2.88,2.72,2.57],[3.87,3.74,3.6,3.44,3.27,3.1,2.94,2.78,2.63],[3.93,3.79,3.65,3.49,3.32,3.16,2.99,2.84,2.69],[3.97,3.84,3.7,3.54,3.37,3.21,3.05,2.9,2.76],[4.02,3.88,3.75,3.59,3.43,3.26,3.11,2.96,2.82],[4.06,3.93,3.79,3.65,3.48,3.32,3.17,3.03,2.88],[4.11,3.97,3.84,3.7,3.53,3.38,3.24,3.09,2.94],[4.15,4.02,3.88,3.75,3.59,3.45,3.3,3.16,3.02],[4.2,4.06,3.93,3.8,3.66,3.52,3.38,3.23,3.09]]

def extras(k):
    if k in ('walk-s','walk-n'):
        N=k.endswith('-n')
        promenade(N,k);return ('世茂北段' if N else '世茂南段')+'天幕下步道'
    return annex(k)

def promenade(N,k):
    f=Facade(0,0);parts=[]
    zz=paversN if N else paversS
    def y(x,v):
        i=min(7.999,max(0,x/4+4));j=max(0,min(75.999,(v+133)/3.5))
        a=int(i);b=int(j)
        def l(z):return zz[z][a]*(1-i+a)+zz[z][a+1]*(i-a)
        return l(b)*(1-j+b)+l(b+1)*(j-b)
    for m,c in [('leaf','44724e'),('hedge','697b40'),('lawn','95a963'),('ash','bcc0b9'),('pearl','e4d9c1'),('salmon','be7761')]:material(m,c,.857)
    segment('坡地石坪 · 每3.5米交叉采样，铜条与波纹拼花')
    n=304 if art.high else 152 if art.mid else 76
    m=32 if art.high else 16 if art.mid else 8
    for j in range(n):
        a=-133+j*266/n;b=a+266/n
        for i in range(m):
            x=(i/m-.5)*32;r=x+32/m
            mid=(r+x)*.5
            color='ash' if abs(mid)>10 else 'taupe'
            if abs(mid)<6:
                dist=abs(mid-2.85*sin(a*.098))
                color='sand' if dist<1.138 else 'pearl' if abs(mid)<5 else 'ash'
            elif abs(mid)<8:color='basement'
            elif abs(mid)>12 and (j//4+i)%3==0:color='stone'
            panel([[f(u,v,y(u,v)+.047) for u in (x,r)] for v in (a,b)],color,True)
        if art.mid:
            for u in [-6.7,-5.9,5.9,6.7]:
                f.line((u,a,y(u,a)+.048),(u,b,y(u,b)+.048),.029,'oldgold',4)
            if art.high:
                f.line((-16,a,y(-16,a)+.042),(-8,a,y(-8,a)+.042),.011,'mould',4)
                f.line((8,a,y(8,a)+.042),(16,a,y(16,a)+.042),.011,'mould',4)
    segment('休闲带 · 长椅、绿岛和夜行灯')
    for s in [-1,1]:
        for j in range(14):
            x=s*(8.946+.399*sin(j*1.313));v=(j-6.5)*19
            if j in [3,6,7,10]:continue
            z=y(x,v)
            f.block(x,v,z+.163,2.142,6.799,.611,'slate')
            f.block(x,v,z+.527,2.263,6.856,.175,'slab')
            f.block(x,v,z+.604,1.844,6.479,.143,'hedge')
            parts.append([x-s*.279,v,2.795,6.816,0,z+.978])
            if art.mid:
                for t in range(-4,5):
                    h=1.052+.227*cos(j+t*2.228)
                    f.ball(x,v+t*.651,z+h,.813,.698,h-.481,'hedge' if t%2 else 'leaf',8,5)
                    if art.high:
                        for q in range(3):
                            u=x+.457*cos(q*2.13+t)
                            f.ball(u,v+t*.651+.377*sin(q*2.13+t),z+2*h-.536,.314,.248,.184,'lawn' if t%2 else 'hedge',7,4)
                for b in range(4):
                    f.block(x-s*(1.177+b*.144),v,z+.497,.121,5.086,.086,'timber')
                    f.block(x-s*1.138,v,z+.671+b*.113,.073,5.084,.088,'wood')
            for t in [-1,1]:
                f.block(x-1.379*s,v+t*1.977,z+.182,.357,.139,.59,'sill')
                f.block(x,v+t*3.163,z+.961,.21,.211,.783,'iron')
                f.block(x,v+t*3.163,z+1.382,.205,.201,.162,'opal')
                f.block(x,v+t*3.163,z+1.492,.236,.236,.073,'iron')
    place_plan('motian-'+k,parts,[],[],north if N else south)
