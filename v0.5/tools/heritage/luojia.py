"""Luojia island. Bridge follows the existing Golden Coast path.
The temple precinct and its terrace sizes are adapted to the game shore."""
from craft import *
import craft
from mathutils import Vector
import ornament as art
from harbours import ringwindow,place_plan
from oldtown import colours,gable as plain
from stonehalls import guardian,rocktiles
from halls import hip,gable
from streets import rosace

def island(name,level):
    colours(level)
    for key,col in [('marble','d9d6c8'),('white','e2dace'),('carving','728880'),('lightstone','a3a69b'),('sandstone','bba98a'),('ochre','d79942'),('sun','e9af55'),('nacre','e2ca96'),('pine','2a6d5e'),('ceramic','497963'),('basegreen','415f53'),('reef','8a775f'),('brine','817b68'),('shale','7e786e'),('brass','a47c44'),('coal','47403b'),('basalt','465352'),('brick','b45c38'),('oyster','a39c83')]:
        material(key,col,.851,stone=('宫屿岛岸石',col,362,.476) if art.high and key in ['reef','lightstone','ochre'] else None)
    if name=='luojia-jinqiao':bridge();return '洛伽寺金桥'
    if name=='luojia-arch':arch();return '海天佛国牌坊'
    if name=='luojia-gate':gateway();return '洛伽寺山门'
    if name=='luojia-court':court();return '宫屿石埕与海堤'
    if name=='luojia-tianwang':tianwang();return '洛伽寺天王殿'
    if name=='luojia-yuantong':yuantong();return '洛伽寺圆通宝殿'
    if name=='luojia-bell':belltower(True);return '洛伽寺钟楼'
    if name=='luojia-drum':belltower(False);return '洛伽寺鼓楼'
    if name=='luojia-sutra':sutra();return '洛伽寺藏经阁'
    if name=='luojia-east':sidehall(True);return '洛伽寺东侧五观堂'
    if name=='luojia-west':sidehall(False);return '洛伽寺西侧念佛堂'
    if name=='luojia-stupas':stupas();return '洛伽寺塔林'
    if name=='luojia-censer':censer();return '洛伽寺前埕与铜炉'
    if name=='luojia-seaguanyin':seaguanyin();return '黄金海岸南海观音像'
    raise ValueError(name)

def bridge():
    segment('金桥 · 原步道上部的石铺桥面')
    parts=[];walks=[]
    f=Facade(0,0)
    def height(v):
        t=(v+23.4)/46.8
        return .093+.312*t+.316*sin(pi*t)
    def pt(x,v,H):return f(x,v,height(v)+H)
    for j in range(18):
        a=-23.4+j*2.6;b=a+2.6
        top=height(a);end=height(b)
        walks.append([0,a,b,7.432,top,end])
        for x in [-3.714,3.714]:parts.append([x,a+1.3,.246,2.612,0,1.19+top])
        for x in range(6):
            u=(x-3)*1.241+.007
            for k in range(4 if art.high else 1):
                step=.65 if art.high else 2.6
                t=a+step*k+.013
                plane=[[pt(u,t,0),pt(u+1.229,t,0)],[pt(u,t+step-.017,0),pt(u+1.229,t+step-.017,0)]]
                panel(plane,rng.choice(['stone','lightstone','pale','ivory','stone']),True)
        surface=[[pt(x,v,-.025) for x in [-3.948,3.948]] for v in [a,b]]
        panel(surface,'grey',True)
        for s in [-1,1]:
            x=s*3.747
            rod(pt(x,a,-.193),pt(x,b,-.193),.44,'stone')
            rod(pt(x,a,.119),pt(x,b,.119),.299,'marble')
            rod(pt(x,a,.934),pt(x,b,.934),.157,'stone')
            if art.mid:
                for k in range(3):
                    v=a+.433+k*.866
                    f.block(x,v,height(v)+.559,.144,.831,.656,'lightstone')
                    f.block(x+s*.048,v,height(v)+.559,.094,.729,.553,'marble')
                    f.block(x-s*.046,v,height(v)+.559,.093,.715,.551,'stone')
                    if art.high:
                        u=Facade(s*pi*.5,3.639,0,0,-v)
                        for i in range(13):
                            w=i*pi/6.5
                            u.ball(.203*cos(w),0,height(v)+.561+.201*sin(w),.035,.031,.037,'lightstone')
                        rosace(u,0,.014,height(v)+.557,.136,'lightstone')
            else:
                f.block(x,a+1.3,(top+end)*.5+.567,.177,2.55,.681,'stone')
            if j%3==0:f.block(x,a+1.202,top-.747,.734,1.116,1.539,'lightstone')
    segment('望柱和端头石狮')
    for j in range(19):
        v=-23.4+j*2.6
        for s in [-1,1]:
            x=3.741*s
            t=height(v)
            f.block(x,v,t+.577,.361,.393,1.197,'stone')
            f.block(x,v,t+1.146,.439,.446,.095,'marble')
            f.block(x,v,t+.192,.448,.439,.391,'lightstone')
            if j in [0,18]:
                guardian(Facade(0 if j>8 else pi,v if j>8 else -v),x,t+1.199,1.217)
            else:
                f.ball(x,v,t+1.281,.178,.187,.162,'marble',10 if art.mid else 5,4)
                if art.high:
                    for q in range(8):
                        a=q*pi/4
                        f.ball(x+.119*cos(a),v+.119*sin(a),t+1.236,.062,.057,.089,'stone',6,3)
    place_plan('luojia-jinqiao',parts,[],walks)

def arch():
    segment('金桥前 · 四柱三间及石狮')
    parts=[];lintels=[]
    for s in [-1,1]:
        for i,x in enumerate([s*4.111,s*8.142]):
            height=7.389-i*1.673
            parts.append([x,0,.942,1.984,0,height+.332])
            box((x,0,.173),(1.207,2.538,1.334),'grey')
            box((x,0,.872),(1.151,2.272,.162),'marble')
            box((x,0,height*.5+.316),(.612,.656,height-.716),'stone')
            box((x,0,1.409),(.78,.817,.957),'lightstone')
            for j in range(4):
                box((x,0,height-.697+j*.211),(.775+j*.171,.81+j*.138,.212),'marble' if j%2 else 'lightstone')
            for a in [0,pi]:
                f=Facade(a,0)
                guardian(Facade(a,.827),x,.948,1.297-i*.257)
                if art.mid:
                    f.block(x,.319,height*.5+.792,.512,.113,height-3.075,'lightstone')
                    for k in range(3):f.block(x,.337,height-.91-.209*k,.749,.227,.167,'marble')
                    for y in [2.076,height-1.871]:rosace(f,x,.419,y,.164,'marble')
                    if art.high:
                        for k in range(7):
                            t=2.141+(height-4.178)*(k+.5)/7
                            f.beam((x-.172,.396,t),(x,.396,t+.139),.052,'stone')
                            f.beam((x+.172,.396,t),(x,.396,t-.139),.052,'stone')
        x=s*6.136
        box((x,0,4.263),(3.676,.378,.862),'stone')
        for h in [3.797,4.756,5.274]:
            box((x,0,h),(4.222,.738,.207),'marble')
        for j in range(7):box((x+(j-3)*.47,0,5.012),(.158,.351,.494),'stone')
        lintels.append([x,0,4.259,1.152,0,5.525])
    segment('主额枋 · 石刻花带与桥端牌匾')
    f=Facade(0,0)
    f.block(0,0,5.742,8.572,.517,1.69,'stone')
    for z in [4.837,6.626,7.165]:
        f.block(0,0,z,8.89,.764,.236,'marble')
    for k in range(12):box(((k-5.5)*.695,0,6.925),(.194,.441,.518),'lightstone')
    for a in [0,pi]:
        f=Facade(a,.316)
        art.plaque(f,'海天佛国',0,5.779,4.325,1.44,'marble','red')
        for s in [-1,1]:
            for k in range(3):
                x=s*(2.504+.523*k)
                rosace(f,x,.048,5.784,.219,'lightstone')
                if art.high:
                    for y in [5.296,6.211]:rosace(f,x,.057,y,.181,'marble')
            for x in [3.842,4.419,7.871]:
                sign=1 if x==4.419 else -1
                u=x*s;h=4.721 if x<4 else 3.686
                f.beam((u,.013,h-.816),(u+sign*s*.918,.013,h),.204,'stone')
                if art.mid:
                    for k in range(14):
                        a0=k*.307;b=a0+.307
                        def p(t):return (u+s*sign*(.327+.217*cos(t)),.047,h-.283+.196*sin(t))
                        f.line(p(a0),p(b),.067,'marble',7)
    segment('三片檐盖 · 出挑石椽与翘脊')
    for x,w,h in [(0,9.875,7.49),(-6.167,5.249,5.795),(6.167,5.249,5.795)]:
        for a in [0,pi]:
            f=Facade(a,0,h,x,0)
            def p(u,t):return f(u*w*.5,(1-t)*1.239,t*.754+.456*u**6)
            n=22 if art.mid else 6
            rows=[[p(2*i/n-1,j*.5) for i in range(n+1)] for j in range(3)]
            bottom=[[u-ez*.186 for u in row] for row in rows]
            panel(rows,'shale');panel(bottom,'stone',True);panel([bottom[0],rows[0]],'lightstone')
            if art.mid:
                n=round(w/.202)
                for k in range(n):
                    u=(k+.5)*2/n-1
                    tube(p(u,0),p(u,1),.062,'grey',6)
                    if art.high:tube(p(u,0),p(u,0)+f.n*.12,.088,'stone',7)
            for k in [-1,1]:
                tube(p(k,0),p(k,1),.121,'marble',7)
                tube(p(k,1),p(k,1)+ez*.33+f.t*.132*k,.093,'stone',7,.032)
        for k in range(16):
            u=k/8-1
            tube(p(u,1),p(u+.125,1),.149,'stone',7)
    lintels.append([0,0,9.373,1.314,0,7.41])
    place_plan('luojia-arch',parts,lintels)

# Buildings use their own horizontal anchors for LOD, with the temple plaza
# as one common elevation reference for all foundations.
ORIGIN=(12274.,26478.)
Z=4.058
def plan(id,segments,lintels=(),walks=()):
    place_plan('luojia-'+id,segments,lintels,walks,ORIGIN)

def court():
    segment('宫屿石埕 · 依岛岸线展开的花岗石平台')
    outline=[(-52,-36,17),(-39,-53,36),(-24,-65,48),(20,-67,52),(41,-51,38),(54,-39,25),(67,-22,14)]
    f=Facade(0,0);walks=[];parts=[]
    for (v,a,b),(w,c,d) in zip(outline,outline[1:]):
        panel([[f(a,v,Z-.012),f(b,v,Z-.012)],[f(c,w,Z-.012),f(d,w,Z-.012)]],'pale',True)
        n=w-v
        for k in range(n):
            t=k/n;q=(k+1)/n
            x0=a+t*(c-a);x1=b+t*(d-b)
            y0=a+q*(c-a);y1=b+q*(d-b)
            walks.append([(x0+x1)*.5,v+k-.003,v+k+1.003,min(x1-x0,y1-y0),Z,Z,(y0+y1)*.5])
            if art.high:
                # Offset alternate courses, without one mesh per paving unit.
                shift=.0 if k%2 else .732
                x=x0+.021
                while x<x1-.107:
                    dx=min(1.607-shift,x1-x-.014);shift=0.
                    segment_ends=(max(x,y0+.013),min(x+dx,y1-.014))
                    if segment_ends[1]-segment_ends[0]>.093:
                        panel([[f(x,v+k+.011,Z),f(x+dx,v+k+.011,Z)],[f(segment_ends[0],v+k+.989,Z),f(segment_ends[1],v+k+.989,Z)]],rng.choice(['stone','pale','lightstone','pale','pale','ivory','stone']),True)
                    x+=dx+.021
    segment('挡浪墙、砌缝与环岛石栏')
    def seawall(p,q):
        a,b=p;c,d=q
        w=math.hypot(c-a,d-b)
        theta=math.atan2(d-b,c-a)
        x=(a+c)*.5;v=(b+d)*.5
        g=Facade(pi-theta,0,0,x,-v)
        parts.append([x,v,w+.06,.393,theta,Z+.928])
        g.block(0,0,Z*.38,w+.097,.722,1.18*Z,'shale')
        g.block(0,0,Z-.178,w+.217,.957,.355,'stone')
        g.block(0,0,Z-2.147,w+.131,.907,.221,'lightstone')
        g.block(0,0,Z+.074,w+.166,.626,.191,'lightstone')
        g.block(0,0,Z+.969,w+.193,.22,.146,'marble')
        g.block(0,0,Z+.259,w+.151,.263,.143,'stone')
        n=round(w/2.234)
        for i in range(n):
            u=w*(i/n-.5)
            g.block(u,0,Z+.601,.262,.287,1.22,'stone')
            g.block(u,0,Z+1.178,.332,.348,.139,'marble')
            if art.mid:
                g.ball(u,0,Z+1.36,.141,.151,.154,'marble',7,3)
                for j in range(6):g.block(u+w/n*(j+1)/7,0,Z+.612,.082,.097,.608,'stone')
        if art.high:
            for k in range(11):
                z=.157+k*.339
                g.block(0,.365,z,w,.027,.018,'brine')
                for j in range(max(1,int(w/1.43))):
                    u=-w*.5+(j+.333+.5*(k%2))*1.43
                    g.block(u,.368,z+.166,.024,.034,.334,'brine')
            for i in range(n*3):
                u=w*(i/(n*3)-.5)
                r=rng.uniform(.671,1.571)
                g.ball(u,rng.uniform(.851,1.984),.071,r,1.137*r,r*.872,rng.choice(['brine','reef','oyster','shale']),7,4)
    chain=[(b,v) for v,a,b in outline]+[(5.298,67)]
    chain2=[(-5.298,67)]+[(a,v) for v,a,b in reversed(outline)]+[chain[0]]
    for row in [chain,chain2]:
        for a,b in zip(row,row[1:]):seawall(a,b)
    segment('入口广阶 · 金桥到山门')
    for j in range(9):
        v=67.379+j*.769;z=Z-.162*(j+.5)
        f.block(0,v,z-.982,10.672,.81,1.956,'lightstone')
        if art.mid:
            for i in range(7):f.block((i-3)*1.503,v,z-.063,1.49,.769,.134,'stone' if (j+i)%3 else 'marble')
    walks.append([0,66.994,73.923,10.513,Z,Z-1.458])
    for s in [-1,1]:
        parts.append([s*5.189,70.457,.398,6.913,0,Z+.49])
        for j in range(7):f.block(5.19*s,67+j*1.153,Z+.413-.243*j,.238,.271,1.169,'stone')
        for h in [.16,.953]:f.beam((5.19*s,67,Z+h),(5.19*s,73.92,Z-1.458+h),.169,'stone')
    plan('court',parts,[],walks)

def jade_roof():
    material('roof','2b695b',.462)
    material('tile','468776',.398)
    material('ridge','5a9279',.462)
def amber_roof():
    material('roof','b75322',.623)
    material('tile','dd8231',.483)
    material('ridge','e8ad4e',.42)

def gateway():
    jade_roof()
    parts=[];tops=[]
    with section_at('三门',0,0,Z):
        segment('黄墙石裙 · 三道门洞')
        for side in [-1,1]:
            for mid,w in [(4.034,2.632),(9.479,3.123)]:
                x=side*mid
                box((x,0,2.313),(w,3.951,4.673),'ochre')
                box((x,0,.596),(w+.043,4.057,1.226),'lightstone')
                box((x,0,1.271),(w+.117,4.177,.162),'marble')
                box((x,0,4.593),(w+.195,4.212,.398),'teak')
                parts.append([x,0,w,4.051,0,Z+4.918])
            for s in [-1,1]:
                for x in [2.829,5.284,7.983]:
                    box((side*x,2.062*s,2.363),(.297,.294,4.91 if x<3 else 4.411),'marble')
            box((side*6.619,0,4.202),(3.241,4.044,.902),'sun')
            box((side*3.85,0,5.238),(1.928,3.838,1.162),'sun')
            box((side*4.791,0,5.361),(.347,4.112,1.312),'teak')
        box((0,0,5.208),(6.361,4.184,1.341),'sun')
        for x,w,t in [(0,5.36,5.211),(-6.624,2.556,4.315),(6.624,2.556,4.315)]:
            tops.append([x,0,w,3.969,0,Z+t+.646])
        segment('门额、石雕窗、悬灯与彩绘斗拱')
        for a in [0,pi]:
            f=Facade(a,2.317)
            f.block(0,.008,5.619,9.734,.553,.483,'timber')
            f.block(0,.119,4.568,5.68,.456,.324,'stone')
            art.frieze(f,9.599,5.528,.251)
            art.plaque(Facade(a,2.817),'洛伽寺' if not a else '回头是岸',0,5.096,4.481,1.234,'ink','gold')
            for s in [-1,1]:
                u=s*6.646
                f.block(u,.014,4.105,3.117,.412,.916,'wood')
                art.plaque(Facade(a,2.561),('风调' if s<0 else '雨顺') if not a else ('国泰' if s<0 else '民安'),u,4.127,1.993,.853,'board','gold')
                ringwindow(Facade(a,1.995),s*9.539,2.916,.917)
                for x,t in [(3.243,5.553),(4.62,5.519),(8.611,4.432),(10.816,4.427)]:
                    art.column(f(x*s,0,.049),t-.194,.229,False)
                    if art.mid:art.bracket(f,s*x,t-.306,.695)
                if art.mid:
                    art.lantern(f,s*3.947,4.817,.818)
                    art.lantern(f,s*9.569,4.193,.524)
                    f.block(s*3.916,-.143,2.287,1.022,.206,3.601,'board')
                    for k in range(8):rosace(f,s*3.918,-.019,1.073+.357*k,.115,'gold')
                for x in [3.244,8.612,10.816]:
                    parts.append([s*x,2.302 if not a else -2.302,.615,.641,0,Z+5.631])
        for s in [-1,1]:
            with section_at('东西次间 '+str(s),s*7.993,0):
                hip(7.447,6.062,4.912,.919,4.361,2.426,.771,.616)
        segment('正脊 · 燕尾与吻兽')
        hip(11.163,6.918,6.099,1.069,6.31,2.212,.947,.767)
    plan('gate',parts,tops)

def tianwang():
    amber_roof()
    parts=[]
    with section_at('天王殿',0,0,Z):
        segment('莲座石柱与中路穿堂')
        for s in [-1,1]:
            x=s*8.748
            box((x,0,.227),(12.121,13.793,.524),'stone')
            box((x,0,.539),(12.222,13.898,.146),'marble')
            box((x,0,3.327),(11.896,9.574,5.618),'ochre')
            box((x,0,1.153),(12.013,9.734,1.126),'stone')
            box((x,0,1.722),(12.113,9.803,.153),'lightstone')
            box((x,0,5.898),(12.256,13.771,.461),'wood')
            parts.append([x,0,12.099,13.718,0,Z+7.86])
            f=Facade(-s*pi/2,-2.782)
            for j in range(4):
                u=(j-1.5)*2.248
                f.block(u,.032,3.077,2.143,.193,4.251,'board')
                f.block(u,.179,3.135,1.896,.114,3.949,'red')
                if art.mid:
                    for i in range(7):
                        for k in range(4):f.ball(u+(k-1.5)*.398,.271,1.555+.51*i,.058,.042,.058,'gold',7,3)
            f=Facade(s*pi/2,14.708)
            for j in range(3):ringwindow(f,(j-1)*3.083,3.463,.968)
        box((0,0,5.912),(5.654,13.892,.705),'timber')
        for j in range(7):
            y=(j-3)*1.903
            box((0,y,5.624),(5.822,.195,.29),'wood')
            if art.high:
                for k in range(5):box(((k-2)*1.049,y,5.482),(.298,.219,.223),'gold')
        segment('双向门廊与海岛立面')
        for a in [0,pi]:
            f=Facade(a,4.831)
            for s in [-1,1]:
                for u in [4.866,8.761,12.556]:
                    art.lattice(f,s*u,3.081,3.362,4.739,5)
            v=Facade(a,6.277)
            for u in [-14.298,-10.687,-6.847,-2.899,2.899,6.847,10.687,14.298]:
                art.column(v(u,0,.566),5.246,.239,False)
                if art.mid:art.bracket(v,u,5.194,.884)
                if art.high:
                    x,y,_=v(u,0,.0)
                    for k in range(12):oval((x+.277*cos(tau*k/12),y+.277*sin(tau*k/12),.962),(.085,.074,.124),'marble',7,3)
            art.frieze(v,29.198,5.177,.237)
            art.plaque(Facade(a,6.803),'天王殿' if a==0 else '洛伽寺',0,5.107,4.759,1.317,'ink','gold')
            if art.mid:
                for u in [-12.53,-8.79,-4.818,4.818,8.79,12.53]:art.lantern(v,u,4.738,.888)
        segment('厦庇与金黄筒瓦')
        hip(31.942,15.821,6.413,2.584,22.466,5.417,1.074,1.727)
    plan('tianwang',parts,[[0,0,5.418,13.817,0,Z+6.431]])

def yuantong():
    from south import winding
    amber_roof()
    parts=[[0,-1.376,34.819,19.386,0,Z+13.667]]
    walks=[[0,-13.114,13.344,38.679,Z+1.737,Z+1.737],[0,13.339,17.138,9.436,Z+1.737,Z]]
    with section_at('圆通宝殿',0,0,Z):
        segment('须弥台 · 正面石阶、抱鼓与栏杆')
        for z,w,d,h,m in [(.142,38.711,26.66,.338,'lightstone'),(.461,38.278,26.318,.254,'marble'),(.967,37.881,25.922,.832,'stone'),(1.412,38.377,26.341,.213,'marble'),(1.634,38.657,26.651,.202,'lightstone')]:
            box((0,-.09,z),(w,d,h),m)
        f=Facade(0,13.312)
        for i in range(10):
            z=1.737-(i+.5)*.1737
            v=.21+i*.379
            f.block(0,v,z*.5,9.487,.408,z,'lightstone')
            if art.mid:
                for k in range(7):f.block((k-3)*1.334,v,z-.029,1.318,.392,.071,'marble' if k%3==0 else 'stone')
        for s in [-1,1]:
            for z in [.131,.952]:f.beam((s*4.687,.022,z+1.737),(s*4.687,3.8,z),.164,'stone')
            for i in range(6):
                v=i*.756
                f.block(s*4.687,v,2.192-.346*i,.233,.256,1.162,'marble')
            parts.append([s*4.716,15.215,.371,3.837,0,Z+1.644])
        for x,v,a,w in [(-11.856,12.922,0,14.41),(11.856,12.922,0,14.41),(19.033,-.051,pi*.5,25.746),(-19.033,-.051,-pi*.5,25.746),(0,-12.818,pi,37.99)]:
            g=Facade(a,0,0,x,-v)
            parts.append([x,v,w,.363,-a,Z+2.716])
            for h in [1.914,2.619]:g.block(0,0,h,w,.167,.148,'marble')
            n=round(w/2.12)
            for j in range(n+1):
                u=w*(j/n-.5)
                g.block(u,0,2.207,.256,.269,1.102,'stone')
                if art.mid:
                    g.ball(u,0,2.836,.123,.12,.152,'marble')
                    if j<n:
                        for k in range(5):g.block(u+w*(k+1)/(6*n),0,2.263,.08,.071,.665,'lightstone')
        segment('殿身 · 正面七间雕花木作')
        box((0,1.486,5.056),(34.703,19.296,6.656),'ochre')
        box((0,1.486,2.361),(34.864,19.432,1.237),'stone')
        box((0,1.486,3.021),(35.024,19.529,.16),'marble')
        box((0,0,8.196),(35.916,23.124,.428),'wood')
        v=Facade(0,8.179)
        for j in range(7):
            u=(j-3)*4.776
            art.lattice(v,u,4.576,4.421,5.569,6)
            if art.high:
                for t in [-1,1]:
                    for i in range(7):rosace(v,u+2.206*t,.287,2.253+i*.73,.099,'gold')
        for a in [pi*.5,-pi*.5,pi]:
            rear=a==pi
            n=7 if rear else 5
            span=34.671 if rear else 19.364
            f=Facade(a,11.149 if rear else 17.361,0,0,0 if rear else 1.486)
            for j in range(n):
                u=(j+.5-n*.5)*span/n
                f.block(u-span/n*.5,.078,5.241,.248,.395,5.961,'red')
                ringwindow(f,u,5.088,1.083)
                if art.high:
                    for i in range(3):f.block(u,.118,6.993+i*.237,span/n-.456,.164,.082,'nacre')
        segment('龙柱、莲座、彩绘门枋和灯笼')
        f=Facade(0,11.186)
        for j in range(8):
            u=(j-3.5)*4.766
            if j in [3,4]:
                winding(u,-11.186,-1 if j==3 else 1,1.789)
            else:art.column(f(u,0,1.757),5.844,.31,False)
            parts.append([u,11.186,1.09 if abs(u)<3 else .689,1.088 if abs(u)<3 else .685,0,Z+7.906])
            if art.mid:art.bracket(f,u,7.304,1.029)
            if art.high:
                for i in range(15):
                    a=tau*i/15
                    f.ball(u+.426*cos(a),.426*sin(a),2.04,.096,.096,.121,'marble')
        art.frieze(f,34.911,7.193,.312)
        f.block(0,.062,7.66,35.564,.641,.421,'timber')
        art.plaque(Facade(0,11.972),'圆通宝殿',0,7.19,4.442,1.519,'ink','gold')
        if art.mid:
            for j in [-3,-2,-1,1,2,3]:art.lantern(f,j*4.765,6.798,1.026)
        segment('下檐 · 八条角脊与铺作层')
        hip(39.991,26.949,8.518,2.981,29.621,16.06,1.316,0)
        box((0,0,11.951),(29.889,16.284,2.504),'cinnabar')
        for k in range(4):
            n=7 if k%2 else 11;w=16.284 if k%2 else 29.879
            f=Facade(k*pi*.5,14.976 if k%2 else 8.17)
            f.block(0,.133,11.914,w,.398,.836,'wood')
            if art.mid:
                for j in range(n):
                    u=(j+.5-n*.5)*w/n
                    f.block(u,.313,11.919,w/n-.344,.146,.637,'jade')
                    if art.high:
                        art.bracket(f,u,12.343,.924)
                        for m in range(5):rosace(f,u+(m-2)*.383,.409,11.898,.121,'gold')
        segment('重檐歇山与双龙')
        hip(34.927,21.531,13.275,3.374,21.978,7.189,1.237,2.169)
    plan('yuantong',parts,[[0,11.054,36.277,4.331,0,Z+9.438]],walks)

def balustrade(f,w,z,n):
    for h,b in [(.092,.113),(.798,.091),(1.036,.126)]:
        f.block(0,0,z+h,w,.173,b,'cinnabar' if h<.88 else 'wood')
    if art.mid:
        for j in range(n+1):
            u=(j/n-.5)*w
            f.block(u,0,z+.52,.157,.16,1.246,'timber')
            if art.high:
                f.ball(u,0,z+1.204,.098,.098,.137,'gold',8,5)
                if j<n:
                    for k in range(1,6):
                        x=u+k*w/n/6
                        f.block(x,0,z+.47,.061,.082,.659,'cinnabar')
                        if k%2:f.block(x,0,z+.415,.102,.12,.126,'gold')

def belltower(bell):
    jade_roof()
    name='钟楼' if bell else '鼓楼'
    with section_at(name,0,0,Z):
        segment('方石阶基与下层门窗')
        box((0,0,.234),(9.651,9.651,.541),'lightstone')
        box((0,0,.516),(9.796,9.796,.139),'marble')
        box((0,0,2.897),(7.771,7.771,4.727),'ochre')
        box((0,0,.934),(7.971,7.971,.731),'stone')
        for j in range(4):
            a=j*pi/2
            f=Facade(a,3.936)
            art.lattice(f,0,2.539,2.96,3.906,4)
            if art.mid:
                for s in [-1,1]:
                    ringwindow(f,s*2.546,2.901,.728)
                    f.block(s*1.615,.177,2.696,.228,.212,4.265,'cinnabar')
                art.column(f(3.966,0,.545),4.126,.223,False)
            f.block(0,.135,4.693,8.291,.581,.287,'wood')
            art.frieze(f,7.838,4.353,.212)
            if j==0 or j==(1 if bell else 3):
                art.plaque(Facade(a,4.455),name,0,4.158,2.441,.987,'ink','gold')
        segment('阁座、朱红外廊与额枋')
        hip(11.375,11.375,5.156,1.591,6.52,6.52,.724,0)
        box((0,0,6.612),(6.61,6.61,.636),'teak')
        box((0,0,6.966),(7.044,7.044,.181),'cinnabar')
        for j in range(4):
            f=Facade(j*pi/2,2.959)
            balustrade(Facade(j*pi/2,3.317),6.652,7.029,4)
            for u in [-2.959,-1.919,1.919]:
                art.column(f(u,0,7.031),4.904,.187,False)
                if art.mid:art.bracket(f,u,11.509,.817)
            f.block(0,0,11.762,6.397,.586,.317,'wood')
            art.frieze(f,6.031,11.377,.173)
        if bell:chime()
        else:temple_drum()
        segment('攒尖绿瓦与葫芦刹')
        hip(9.284,9.284,12.319,3.24,.419,.419,1.184,0)
        lathe(0,0,[(15.386,.348),(15.67,.463),(15.887,.283),(16.16,.384),(16.646,.118),(16.887,.203),(17.31,.019)],'gold',16 if art.mid else 6)
    plan('bell' if bell else 'drum',[[0,0,9.654,9.654,0,Z+12.088]])

def chime():
    segment('悬钟 · 钟钮、钟乳与回纹带')
    box((0,0,11.579),(.519,6.28,.554),'timber')
    lathe(0,0,[(7.844,1.274),(7.981,1.276),(8.237,1.138),(8.948,1.064),(10.139,.983),(10.535,.86),(10.712,.622),(10.81,.324)],'bronze',48 if art.high else 16)
    if art.mid:
        for h,r in [(7.912,1.284),(8.261,1.151),(8.905,1.085),(9.067,1.081),(10.158,.996),(10.262,.976)]:
            lathe(0,0,[(h-.04,r),(h,r+.026),(h+.064,r)],'brass',40)
        pts=[Vector((.411*cos(tau*i/24),0,11.072+.419*sin(tau*i/24))) for i in range(25)]
        for p,q in zip(pts,pts[1:]):tube(p,q,.105,'brass',8)
        for j in range(8):
            f=Facade(j*pi/4,1.053)
            f.block(0,0,9.528,.049,.061,1.091,'brass')
            if art.high:
                for h in range(3):
                    for k in [1,2,3]:
                        v=Facade(j*pi/4+k*pi/16,1.05-h*.019)
                        v.ball(0,0,9.284+h*.317,.084,.092,.076,'brass')
                rosace(Facade(j*pi/4+pi/8,1.135),0,0,8.59,.239,'gold')
        tube(Vector((-2.714,-1.098,8.756)),Vector((-1.248,-.511,8.612)),.157,'timber',12)
        for x in [-2.484,-1.579]:tube(Vector((x,x*.39,8.715)),Vector((x,x*.39,11.668)),.025,'brass')

def temple_drum():
    segment('梵鼓 · 交叉木架、双面鼓皮与铜钉')
    for y in [-.819,.819]:
        box((0,y,7.21),(3.716,.293,.319),'wood')
        for s in [-1,1]:
            rod(Vector((s*1.581,y,7.189)),Vector((-s*.965,y,8.667)),.273,'timber')
            if art.mid:
                box((s*1.254,y,7.403),(.305,.395,.166),'brass')
                oval((s*.963,y,8.666),(.231,.234,.216),'gold',10,5)
    box((0,0,7.477),(.391,2.316,.372),'red')
    def p(y):return Vector((0,y,9.387))
    nodes=[(-1.146,1.198),(-1.023,1.269),(-.579,1.372),(0,1.435),(.579,1.372),(1.023,1.269),(1.146,1.198)]
    for (a,r),(b,t) in zip(nodes,nodes[1:]):
        tube(p(a),p(b),r,'cinnabar',36 if art.mid else 12,t)
    for sign in [-1,1]:
        tube(p(1.142*sign),p(1.193*sign),1.189,'cream',36 if art.mid else 16)
        if art.mid:
            for y,r in [(.112,1.442),(.954,1.31),(1.126,1.253)]:
                tube(p(sign*y-.037),p(sign*y+.037),r,'brass',36)
            f=Facade((1-sign)*pi/2,1.192)
            rosace(f,0,.013,9.387,.353,'red')
            if art.high:
                for j in range(48):
                    a=tau*j/48
                    f.ball(1.113*cos(a),.015,9.387+1.113*sin(a),.057,.036,.057,'gold',8,4)
                    oval((1.282*cos(a),1.034*sign,9.387+1.282*sin(a)),(.051,.049,.057),'bronze',7,4)

def sutra():
    amber_roof()
    parts=[[0,-.517,28.731,10.889,0,Z+14.426]]
    with section_at('藏经阁',0,0,Z):
        segment('青白石座、两侧踏步')
        box((0,0,.398),(30.724,13.886,.856),'lightstone')
        box((0,0,.829),(30.826,14.082,.162),'marble')
        f=Facade(0,7.012)
        for j in range(5):
            h=.91-.182*(j+1)
            f.block(0,.184+j*.35,(h+.054)*.5,6.341,.382,h+.054,'lightstone')
        for s in (-1,1):
            for j in range(6):
                f.block(s*3.201,.348*j,.582-j*.094,.24,.392,1.141-.189*j,'marble')
        segment('下层七开间与回廊')
        for k in range(2):
            y= .51 if k==0 else 0
            w=28.704 if k==0 else 26.094
            d=10.914 if k==0 else 9.291
            base=.911 if k==0 else 7.808
            h=5.073 if k==0 else 4.511
            if k:
                segment('二层经窗、檐廊和朱栏')
                box((0,0,base-.256),(28.521,11.877,.521),'timber')
                for j in range(4):balustrade(Facade(j*pi/2,14.064 if j%2 else 5.861),11.721 if j%2 else 28.127,base,5 if j%2 else 12)
            box((0,y,base+.5*h),(w,d,h),'ochre' if not k else 'red')
            for i in range(4):
                f=Facade(i*pi/2,(w if i%2 else d)*.5,base,0,y)
                n=3 if i%2 else 7
                span=(d if i%2 else w)/n
                for j in range(n):
                    u=(j+.5-.5*n)*span
                    door=i==0 and (abs(u)<span*1.2 if not k else abs(u)<.1)
                    if not i or art.high:
                        art.lattice(f,u,h*.423+(0 if door else .274),span-.393,h*.792 if door else h*.59,4)
                    else:f.block(u,.091,h*.477,span-.434,.195,h*.527,'timber')
                    if art.mid:
                        f.block(u-span*.5,.092,h*.49,.242,.265,h*.983,'cinnabar')
                        if not door:
                            f.block(u,.19,.813,span-.316,.348,.138,'stone')
                f.block(0,.103,h-.273,n*span,.536,.311,'wood')
            f=Facade(0,6.479 if not k else 5.536,base)
            for j in range(8):
                u=(j-3.5)*(4.208 if not k else 3.946)
                art.column(f(u,0,-.039),h-.023,.206,k==0)
                if not k:parts.append([u,6.479,.463,.461,0,Z+5.999])
                if art.mid:
                    art.bracket(f,u,h-.537,.846)
                    if j in (1,2,5,6):art.lantern(f,u+.451,h-.973,.771)
            art.frieze(f,29.78 if not k else 27.924,h-.546,.279)
            if k:art.plaque(Facade(0,5.982,base),'藏经阁',0,h-.906,3.924,1.247,'board','gold')
            if not k:
                segment('腰檐与筒瓦')
                hip(33.019,16.136,6.204,1.543,26.98,9.936,.795,0)
        segment('卷翘歇山与燕尾脊')
        hip(31.864,15.79,12.536,2.918,21.296,5.731,1.062,1.782)
    plan('sutra',parts,[[0,5.997,29.531,2.062,0,Z+6.214]],[[0,-7,7.025,30.684,Z+.911,Z+.911],[0,7.024,8.728,6.296,Z+.911,Z]])

def sidehall(east):
    (jade_roof if east else amber_roof)()
    name='五观堂' if east else '念佛堂'
    w=37.61 if east else 40.96; n=11 if east else 9
    pitch=w/n;hall=5.609 if east else 6.031
    parts=[[0,-.933,w,8.463,0,Z+hall+2.211]]
    with section_at(name,0,0,Z):
        segment('长台基、石裙和红墙')
        box((0,0,.197),(w+.622,11.093,.501),'stone')
        box((0,0,.49),(w+.781,11.209,.118),'marble')
        box((0,.935,(hall+.389)*.5),(w,8.462,hall-.252),'ochre')
        box((0,.935,.966),(w+.021,8.49,.873),'lightstone')
        box((0,.935,1.451),(w+.08,8.512,.133),'stone')
        for side in (-1,1):
            f=Facade(side*pi/2,w*.5,0,0,.935)
            ringwindow(f,0,3.489,1.121 if east else 1.46)
            if art.high:
                for k in [-1,1]:
                    f.block(k*3.878,.028,2.943,.493,.186,4.999,'timber')
                    for j in range(3):f.block(k*2.66,.029,3.293+.353*j,1.298,.213,.14,'marble')
        segment('窗扇与隔扇门')
        f=Facade(0,3.303)
        for j in range(n):
            u=(j+.5-.5*n)*pitch;door=abs(u)<.1 or (east and j in (1,n-2)) or (not east and abs(u)<pitch*1.1)
            if door or not east:
                art.lattice(f,u,2.524 if door else 2.927,pitch-.416,3.922 if door else 2.935,4 if door else 5)
            else:
                f.block(u,.081,2.971,2.724,.168,2.391,'teak')
                f.block(u,.172,2.947,2.427,.071,2.146,'ink')
                if art.mid:
                    for k in range(9):f.block(u+(k-4)*.274,.216,2.945,.076,.137,2.276,'lime')
                    for h in [2.303,3.591]:f.block(u,.236,h,2.497,.149,.071,'lime')
            f.block(u-pitch*.5,.131,hall*.53,.288,.331,hall-.722,'red')
            if art.mid:
                b=Facade(pi,5.19)
                b.block(u,.017,3.27,pitch-.593,.164,2.068,'wood')
                b.block(u,.166,3.27,pitch-.846,.15,1.818,'jade' if east else 'back')
                if art.high:
                    for t in range(1,8):b.block(u+(t/8-.5)*(pitch-.846),.245,3.27,.089,.101,1.873,'timber')
        segment('廊柱、悬灯和额匾')
        f=Facade(0,5.034)
        for j in range(n+1):
            u=(j-n*.5)*pitch
            art.column(f(u,0,.521),hall-.866,.187,east)
            parts.append([u,5.034,.497,.491,0,Z+hall])
            if art.mid:
                art.bracket(f,u,hall-.879,.758)
                if (j%2 or not east) and abs(u)>.75*pitch:art.lantern(f,u+.382,hall-1.236,.782)
        f.block(0,.119,hall-.468,w+.418,.441,.446,'teak')
        art.frieze(f,w+.37,hall-.883,.176)
        art.plaque(Facade(0,5.596),name,0,hall-1.211,3.286,1.024,'board','gold')
        for i in range(3):
            h=.549-(i+.5)*.183
            f.block(0,.748+.386*i,h*.5,pitch+.142,.403,h,'lightstone')
        segment('双坡硬山与屋脊')
        if east:
            plain(w+1.141,12.192,hall,2.061,'ridge','roof','tile',.232)
            art.crest(Facade(0,0),w+.978,hall+2.174,.339,False)
        else:gable(w+1.153,12.431,hall,2.404,.711,True)
    plan('east' if east else 'west',parts,[[0,4.611,w+.417,2.539,0,Z+hall]],[[0,-5.529,5.592,w+.627,Z+.549,Z+.549],[0,5.589,6.766,pitch+.07,Z+.549,Z]])

def stupas():
    import pagoda
    pagoda.shadow='basalt';pagoda.lit='lightstone';pagoda.carve='carving';pagoda.edge='marble'
    parts=[]
    towers=[(0,0,1.379,7,8),(-5.489,-.4,.944,5,6),(5.5,-.4,.96,5,6)]
    for side in [-1,1]:
        for j in range(3):towers.append([side*(j-1)*5.281,side*6.143,.757+.09*(j%2),5 if j==1 else 3,8 if j==1 else 6])
    for i,(x,v,s,n,k) in enumerate(towers):
        with section_at('青石塔 %02d'%(i+1),x,-v,Z):
            segment('束腰须弥座与仰莲')
            lathe(0,0,[(t*s,r*s) for t,r in [(-.059,1.673),(.251,1.668),(.305,1.462),(.51,1.439),(.684,1.147),(.799,1.172),(.864,1.263),(1.059,1.263),(1.176,.909),(1.409,1.012),(1.448,.873)]],'carving',k,pi/k)
            if art.mid:
                for j in range(k*2):
                    f=Facade(pi*j/k,.941*s,1.084*s)
                    f.ball(0,0,.128*s,.163*s,.128*s,.192*s,'lightstone',7,4)
                    if art.high:
                        for m in [-1,1]:f.line((m*.128*s,.057*s,.054*s),(0,.132*s,.356*s),.039*s,'marble',5,.012*s)
            segment('塔龛与石佛')
            lathe(0,0,[(1.344*s,.898*s),(1.518*s,.844*s),(2.947*s,.842*s),(3.079*s,.953*s)],'carving',k,pi/k)
            if art.mid:
                for j in range(k):
                    f=Facade(j*tau/k,.84*s*cos(pi/k))
                    if art.high:pagoda.sculpt(f,0,.015,1.505*s,1.289*s,3 if (j+i)%3 else 2,j+i)
                    else:f.ball(0,0,2.151*s,.252*s,.07*s,.477*s,'basalt')
            segment('分级密檐、相轮和宝珠')
            z=2.956*s
            for level in range(n):
                r=(1.294-.092*level)*s;h=s*(.588-.017*level)
                if not art.mid:
                    lathe(0,0,[(z,.687*r),(z+.183*s,1.026*r),(z+.659*h,.644*r),(z+h,.65*r)],'lightstone',k,pi/k,False)
                    z+=h
                    continue
                lathe(0,0,[(z,.654*r),(z+.132*s,.787*r),(z+.18*s,1.018*r),(z+.243*s,1.024*r),(z+.677*h,.628*r),(z+h,.632*r)],'carving' if level%2 else 'lightstone',k,pi/k)
                if art.high:
                    for j in range(k):
                        f=Facade(tau*(j+.5)/k,0,z)
                        f.line((0,.546*r,.731*h),(0,1.066*r,.362*h),.049*s,'marble')
                        f.line((0,1.046*r,.341*h),(0,1.116*r,.641*h),.052*s,'marble',6,.014*s)
                z+=h
            steps=[(0,.437),(.15,.497),(.38,.284)]
            for j in range(5):
                steps.extend([(.397+j*.089,.358-.034*j),(.438+j*.089,.193-.014*j)])
            steps.extend([(.896,.127),(1.032,.193),(1.135,.168),(1.364,.013)])
            if not art.mid:steps=[(0,.422),(.29,.423),(.878,.148),(1.364,.013)]
            lathe(0,0,[(z+t*s,r*s) for t,r in steps],'carving',12 if art.mid else 6)
            parts.append([x,v,2.973*s,2.973*s,0,Z+z])
    plan('stupas',parts)

def censer():
    from south import burner
    parts=[]
    with section_at('殿前供炉',0,0,Z):
        lathe(0,0,[(-.026,1.347),(.181,1.331),(.262,1.134),(.303,1.128)],'carving',8)
        with section_at('净香',0,0,.246):burner()
        parts.append([0,0,2.346,2.341,0,Z+2.286])
        for s in [-1,1]:
            with section_at('石灯'+str(s),s*5.46,0):
                lathe(0,0,[(-.044,.657),(.138,.654),(.176,.482),(.418,.321),(.487,.297),(.526,.209),(1.403,.184),(1.494,.317),(1.583,.369),(1.794,.628),(1.878,.628)],'carving',8)
                lathe(0,0,[(1.879,.397),(2.621,.397)],'nacre',6,pi/6)
                for k in range(6):
                    f=Facade(k*pi/3,.369)
                    f.block(.201,.009,2.239,.072,.074,.769,'carving')
                    if art.high:
                        for x in [-.114,0,.114]:f.block(x,.008,2.233,.025,.036,.741,'carving')
                        for h in [2.071,2.453]:f.block(0,.012,h,.397,.042,.035,'carving')
                lathe(0,0,[(2.579,.439),(2.68,.506),(2.729,.807),(2.81,.822),(3.069,.368),(3.218,.178),(3.347,.217),(3.56,.013)],'carving',6,pi/6)
            parts.append([s*5.46,0,1.232,1.238,0,Z+3.46])
    plan('censer',parts)

def seaguanyin():
    # Horizontal sculpting sections are (height, centre u,v, radii u,v).
    for k,c in [('glaze','dcdcd0'),('rockwhite','c3c6be'),('contour','9aa19b'),('vein','b2b8b2')]:
        material(k,c,.793,stone=('踏浪石衣',c,554,.406) if art.high and k=='rockwhite' else None)
    f=Facade(0,0)
    n=72 if art.high else 36 if art.mid else 11
    def shell(rows,mat='rockwhite',fold=0,sweep=0):
        mesh=[]
        for i,(z,u,v,w,d) in enumerate(rows):
            t=i/len(rows)
            def edge(a):
                q=1+fold*(sin(9*a+2.91*t)*.669+cos(13*a-1.781*t)*.331)
                return f(u+w*sin(a)*q,v+d*cos(a)*q,z+sweep*(.456*sin(a*3-t*4)+.521*cos(a*2+t*2)))
            mesh.append([edge(j*tau/n) for j in range(n+1)])
        panel(mesh,mat)
        panel([mesh[-1],[sum(mesh[-1],Vector((0,0,0)))/(n+1)]*(n+1)],mat)
        panel([[sum(mesh[0],Vector((0,0,0)))/(n+1)]*(n+1),mesh[0]],mat)
    def path(pts,r,m='glaze',k=8):
        if not art.mid and r<.075:return
        for p,q in zip(pts,pts[1:]):f.line(p,q,r,m,k if art.mid else 4)
        if art.high:
            for p in pts[1:-1]:f.ball(*p,r,r,r,m,8,4)
    segment('海礁与翻浪')
    lathe(0,0,[(-.274,3.716),(.316,3.519),(.673,3.04),(.884,2.438),(1.172,2.302)],'shale',16)
    for j in range(18 if art.mid else 9):
        a=j*tau/(18 if art.mid else 9);s=.5*cos(5*a)
        g=Facade(a,2.661+.349*s)
        g.ball(0,-.278,.427,.945,1.092,.762+.453*s,'grey' if j%2 else 'shale',8,5)
        if art.mid:
            for i in range(5):
                t=i/4
                g.ball(t*.611,.083-.369*t,.568+.458*t,.446-.253*t,.367,.303,'stone',8,4)
    segment('两层莲台与花瓣')
    lathe(0,0,[(.746,1.714),(1.172,1.996),(1.56,2.337),(1.918,2.147),(2.078,1.941)],'vein',n)
    for row in range(2 if art.mid else 0):
        for j in range(16):
            g=Facade((j+.5*row)*tau/16,1.836,1.007+.386*row)
            points=[]
            for t,w,d,h in [(0,.141,.044,0),(.24,.316,.386,.184),(.51,.451,.557,.457),(.79,.331,.689,.667),(1,.019,.782,.924)]:
                points.append([g(w*k/5,d+.167*(1-(k/5)**2)*sin(pi*t),h-.064*(k/5)**2) for k in range(-5,6)])
            panel(points,'glaze' if row else 'rockwhite')
            back=[[p-g.n*.094 for p in line] for line in points]
            panel(back,'vein',True)
            for k in [0,-1]:panel([[line[k] for line in points],[line[k] for line in back]],'glaze',k==0)
            if art.high:
                for k in [2,5,8]:
                    for p,q in zip(points,points[1:]):tube(p[k],q[k],.021,'glaze',6)
    segment('赤足与垂衣')
    for s in [-1,1]:
        f.ball(s*.49,.148,2.249,.371,.911,.228,'glaze',18,8)
        for j in range(5 if art.mid else 0):
            f.ball(s*(.253+.124*j),.982-j*.048,2.182,.096-j*.005,.165,.09,'glaze',9,5)
    shell([(2.236,-.093,-.322,1.678,1.138),(2.529,-.082,-.38,1.692,1.164),(3.262,-.21,-.236,1.572,1.061),(4.098,-.31,-.168,1.412,.933),(5.331,-.184,-.105,1.265,.886),(6.431,.021,-.11,1.174,.873),(7.084,.157,-.056,1.118,.783),(7.537,.194,-.024,.968,.767),(8.252,.185,.008,.936,.794),(9.177,.081,.081,1.186,.831),(9.733,.028,-.008,1.282,.656),(10.11,-.022,-.018,.937,.545),(10.361,-.013,-.063,.49,.423)],fold=.074,sweep=.124)
    shell([(7.642,.179,.013,1.051,.8),(7.953,.169,.044,1.058,.833),(8.155,.155,.022,1.035,.796)],'vein',.045)
    for i in range(3 if art.mid else 0):
        path([(1.047,.337,8.067+.119*i),(.116,.867,7.969+.146*i),(-.67,.592,7.886+.131*i),(-.52,.851,6.945+.087*i),(.061,.91,6.56+.095*i),(.94,.571,6.738+.076*i),(1.457,.21,7.379+.086*i)],.073,'glaze')
    for s in [-1,1]:
        path([(s*.471,.36,10.287),(s*.766,.678,9.883),(s*.732,.76,9.431),(s*.489,.898,9.058),(-s*.109,.93,8.741),(-s*.638,.771,8.371),(-s*.836,.625,7.926)],.117)
        path([(s*.836,.572,7.945),(s*.722,.832,6.871),(s*.992,.738,5.827),(s*1.088,.614,4.831),(s*1.242,.529,3.603),(s*1.531,.554,2.527)],.092,'vein')
    if art.mid:
        for j in range(28):
            t=j*pi/27
            f.ball(.697*cos(t)-.043,.61+.379*sin(t),9.978-1.181*sin(t),.091,.079,.097,'glaze',10,6)
        f.ball(-.063,1.055,8.582,.141,.103,.176,'glaze',12,7)
    guanyin_hands(f,shell,path)
    guanyin_head(f,shell,path)

def guanyin_hands(f,shell,path):
    segment('宽袖 · 手印和净瓶')
    for s in [-1,1]:
        shell([(5.363,1.449*s,-.362,.18,.19),(5.627,s*1.596,-.302,.362,.413),(6.279,s*1.589,-.089,.531,.626),(7.023,s*1.492,.208,.647,.76),(7.646,s*1.394,.391,.681,.791),(8.348,s*1.373,.144,.591,.685),(9.01,s*1.197,-.047,.516,.601),(9.686,s*1.062,-.129,.489,.529),(9.972,s*.799,-.14,.347,.401)],'rockwhite',.082,.105)
        for j in range(3 if art.mid else 0):
            path([(s*(1.343+j*.095),-.106,5.631+j*.244),(s*(1.699+j*.083),.527,6.278+j*.237),(s*(1.684+j*.076),.985,7.133+j*.096),(s*(1.32+j*.091),1.14,7.703+j*.133),(s*.969,1.049,7.989+j*.131)],.064,'glaze')
    shell([(7.313,-1.333,.602,.429,.409),(7.672,-1.281,.849,.627,.591),(8.081,-1.171,.945,.639,.61),(8.522,-1.039,1.009,.435,.513),(8.794,-1.003,1.083,.397,.412)],'glaze',.062,.056)
    if not art.mid:
        f.line((-1.043,1.167,8.573),(-.943,1.32,9.98),.201,'glaze',8)
        f.line((1.33,.64,7.761),(.734,1.378,7.912),.241,'glaze',8)
        lathe(.822,-1.388,[(8.017,.206),(8.487,.321),(8.893,.114),(9.241,.195)],'glaze',8)
        return
    f.line((-1.062,1.056,8.484),(-.881,1.291,9.356),.216,'glaze',14,.148)
    f.ball(-.891,1.326,9.556,.236,.123,.328,'glaze',18,10)
    path([(-.737,1.33,9.461),(-.577,1.405,9.671),(-.649,1.479,9.832),(-.817,1.49,9.899)],.078)
    for i in range(4):
        u=-.717-.113*i
        if i in (1,2):pts=[(u,1.319,9.722),(u-.022,1.328,10.016),(u+.061,1.471,9.982),(-.818,1.502,9.881)]
        else:pts=[(u,1.321,9.69),(u-.032*i,1.356,9.969),(u-.056*i,1.381,10.173-.062*i)]
        path(pts,.057)
    path([(1.474,.648,7.741),(1.401,.901,7.932),(.968,1.311,7.986)],.257)
    f.ball(.916,1.436,7.959,.352,.239,.153,'glaze',18,8)
    for j in range(4):
        path([(1.044,1.513-.119*j,7.939),(.739,1.697-.107*j,7.957),(.478+.027*j,1.673-.117*j,8.032)],.063)
    path([(1.118,1.487,7.964),(1.24,1.589,8.238),(1.159,1.659,8.371)],.088)
    lathe(.822,-1.388,[(8.029,.256),(8.099,.294),(8.171,.211),(8.382,.326),(8.564,.318),(8.831,.138),(9.141,.102),(9.221,.223),(9.269,.224),(9.274,.069),(9.123,.061)],'glaze',28 if art.high else 12,caps=False)

def guanyin_head(f,shell,path):
    segment('面部、宝冠与覆巾')
    lathe(-.043,.004,[(9.976,.544),(10.37,.397),(10.936,.419),(11.325,.567)],'glaze',32)
    shell([(10.738,-.118,.391,.251,.336),(10.803,-.113,.348,.379,.468),(10.923,-.099,.253,.55,.622),(11.178,-.097,.209,.677,.714),(11.469,-.084,.209,.751,.743),(11.801,-.066,.188,.762,.736),(12.048,-.046,.135,.738,.737),(12.361,-.031,.104,.616,.659),(12.56,-.013,.05,.419,.485),(12.718,0,.037,.186,.327)],'glaze')
    if art.mid:
        for s in [-1,1]:
            f.ball(-.084+.747*s,.083,11.327,.127,.181,.343,'glaze',15,8)
            f.ball(-.082+.771*s,.15,11.064,.107,.122,.174,'glaze',12,8)
            def arc(v,h,b,r,m):
                path([(-.08+s*(.114+t*.429),v-.21*t**1.584,h+.039*t+b*sin(t*pi)) for t in [j/13 for j in range(14)]],r,m,6)
            arc(.939,11.561,-.076,.039,'glaze')
            arc(.952,11.545,-.086,.017,'contour')
            arc(.927,11.724,.073,.027,'vein')
            path([(-.093,.915,11.043),(-.071+.103*s,.917,11.036),(-.082+s*.194,.872,11.086)],.023,'vein')
        f.ball(-.083,.967,11.366,.091,.094,.225,'glaze',16,9)
        f.ball(-.083,1.011,11.224,.134,.097,.078,'glaze',16,8)
        f.ball(-.074,.915,11.864,.043,.043,.044,'rockwhite',12,7)
    shell([(11.893,-.024,-.132,.816,.841),(12.242,-.042,-.095,.881,.85),(12.624,-.039,-.063,.797,.821),(13.008,.005,-.083,.551,.581),(13.481,.057,-.068,.168,.167)],'contour',.031)
    veil=[(9.047,1.551,.761,-.17,.191),(9.844,1.54,.887,-.186,.339),(10.397,1.026,.871,-.058,.126),(11.081,.864,.894,-.074,.062),(11.924,.94,.993,-.062,.375),(12.673,.997,1.006,-.099,.661),(13.063,.779,.811,-.145,1.06),(13.693,.508,.566,-.169,1.389),(13.915,.173,.181,-.178,1.567),(13.978,.015,.023,-.174,1.57)]
    n=42 if art.high else 19 if art.mid else 9
    rows=[]
    for z,w,d,v,theta in veil:
        row=[]
        for i in range(n+1):
            a=theta+(tau-2*theta)*i/n;q=1+.044*sin(a*12+z)
            row.append(f(w*cos(a)*q,v+d*sin(a)*q,z+.063*cos(2*a)))
        rows.append(row)
    panel(rows,'rockwhite',True)
    panel([[p+Vector((0,.041,0)) for p in row] for row in rows],'vein')
    if not art.mid:return
    for i in [0,-1]:
        for row,b in zip(rows,rows[1:]):tube(row[i],b[i],.072,'glaze',9)
    lathe(0,.048,[(12.405,.814),(12.497,.893),(12.551,.884),(12.696,.833),(12.746,.892),(12.817,.851)],'vein',32)
    if art.mid:
        for j in range(-5,6):
            a=j*.237;g=Facade(a,.853)
            g.ball(0,-.051,12.768,.114,.114,.126+.099*cos(a),'glaze',10,5)
            g.ball(0,-.03,12.54,.056,.069,.058,'glaze',8,5)
        f.ball(0,.868,12.858,.186,.073,.289,'rockwhite',14,8)
        f.ball(0,.951,12.945,.065,.054,.082,'glaze',14,8)
        f.ball(0,.95,12.81,.108,.046,.097,'glaze',12,7)
