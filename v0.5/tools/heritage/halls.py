"""Kaiyuan and the old town. Local wall and door locations follow the game colliders."""
from craft import *
import ornament as art
from ornament import bracket, column, frieze, lantern, lattice, crest, plaque

def gable(width,depth,h,rise,sweep=.58,dragons=True):
    segment('檐面 · 筒瓦 滴水与硬山')
    for side in (0,pi):
        f=Facade(side,0,h)
        def pt(x,t):
            return f(x,(1-t)*depth/2,rise*(.643*t+.357*t*t)+sweep*(abs(2*x/width)**4)*(.33+.67*t))
        n=20 if art.mid else 8
        m=7 if art.high else 4
        roof=[[pt((i/n-.5)*width,j/m) for i in range(n+1)] for j in range(m+1)]
        bottom=[[p-ez*.215 for p in row] for row in roof]
        panel(roof,'roof');panel(bottom,'wood',True);panel([bottom[0],roof[0]],'tile')
        for i in range(n):
            tube(bottom[0][i],bottom[0][i+1],.106,'timber',7)
        for j in [-1,1]:
            for i in range(m):
                a,b=pt(j*width*.5,i/m),pt(j*width*.5,(i+1)/m)
                tube(a,b,.194,'tile',8)
                rod(a-ez*.247,b-ez*.247,.261,'wall')
                u=a.copy();v=b.copy();u.z=v.z=h-.316
                panel([[u,v],[a,b]],'wall',j*math.cos(side)<0)
        if not art.mid:continue
        rows=round(width/(.216 if art.high else .51))
        for k in range(rows):
            x=(k+.5-rows/2)*width/rows
            style='ridge' if rng.random()<.28 else 'tile'
            sections=5 if art.high else 2
            for j in range(sections):
                tube(pt(x,j/sections),pt(x,(j+1)/sections),.081,style,7 if art.high else 4,caps=False)
            p=pt(x,0)
            tube(p,p+f.n*.163,.094,'tile',9,.102)
            if art.high:
                tube(p+f.n*.164,p+f.n*.184,.082,'ridge',8)
                tube(p+f.n*.185,p+f.n*.191,.045,'yellow',6)
                rod(pt(x,0)-ez*.23,pt(x,.35)-ez*.28,.087,'timber')
    segment('脊饰 · 双龙与火珠')
    crest(Facade(0,0),width+.08,h+rise+.134,sweep,dragons)
def gate():
    segment('石基 · 门墩与侧墙')
    for s in [-1,1]:
        box((8*s,0,2.38),(11.92,13.72,5.21),'wall')
        box((8.016*s,0,.562),(11.982,13.89,1.245),'stone')
        box((8.019*s,0,1.244),(11.994,13.98,.112),'lime')
        box((13.724*s,0,2.54),(.481,17.26,5.18),'wall')
        for v in [-1,1]:
            column((s*2.474,v*2.85,0),4.81,.341)
        x=s*2.18
        box((x,-7.426,.237),(.68,1.091,.467),'stone')
        box((x,-7.456,.628),(.576,.764,.579),'grey')
        tube((x-.288,-7.401,1.019),(x+.288,-7.401,1.019),.443,'stone',20)
        for v in [-1,1]:
            tube((x+v*.29,-7.401,1.019),(x+v*.325,-7.401,1.019),.322,'grey',18)
            for k in range(8 if art.high else 0):
                a=tau*k/8
                oval((x+v*.335,-7.4+.19*cos(a),1.019+.19*sin(a)),(.044,.063,.063),'stone')
        if art.high:
            for k in range(7):
                box((s*2.031,k*1.87-5.61,2.44),(.117,1.82,2.15),'red')
                for j in [-1,1]:box((s*1.953,k*1.87-5.61+.8*j,2.44),(.091,.085,2.08),'timber')
    segment('天王殿 · 明间通道与梁架')
    box((0,0,4.813),(4.23,13.796,.806),'wood')
    for v in [-5.76,-2.85,0,2.85,5.76]:
        box((0,v,4.321),(4.63,.289,.331),'timber')
        if art.mid:
            box((0,v,4.148),(4.39,.31,.047),'yellow')
            for s in [-1,1]:rod((s*2.04,v,3.546),(s*1.174,v,4.248),.158,'cinnabar')
    for side in [0,pi]:
        segment('前檐 · 闽南花格与门额' if not side else '后檐 · 天王殿')
        f=Facade(side,6.91);porch=Facade(side,8.264)
        for j in [-1,1]:
            for k in [5.63,11.05]:
                lattice(f,k*j,2.524,4.746,2.415,6)
                if art.high:
                    for col in range(5):
                        f.block(k*j+(col-2)*.937,.066,.629,.918,.084,.822,'stone' if col%2 else 'grey')
            for k in [3.01,8.49,13.72]:
                column(porch(k*j,0,0),4.131,.245,True,k!=3.01)
                bracket(porch,j*k,4.024,.928)
            if art.mid:
                for k in [5.77,11.16]:
                    bracket(porch,k*j,4.427,.477)
                lantern(Facade(side,7.78),j*4.111,4.574,.786)
        for v in [7.205,8.29,9.084]:
            box((0,-v*cos(side),4.865),(28.081,.328,.276),'wood')
        frieze(porch,27.626,4.771,.333)
        if art.high:
            for i in range(-44,45):
                porch.beam((i*.306,-1.42,5.12),(i*.306,1.36,4.918),.112,'timber')
        if side==0:
            plaque(Facade(0,8.842),'大開元寺',0,4.101,3.741,1.246,'cream','ink')
            for j,words in [(1,'此地古稱佛國'),(-1,'滿街都是聖人')]:
                plaque(Facade(0,8.57),words,3.01*j,2.248,.396,2.99,'wood','gold',True)
        else:plaque(Facade(pi,8.842),'天王殿',0,4.097,2.811,1.226)
    gable(28.63,19.3,5.12,3.02,.94)
    return '开元寺山门'
def hall(name,level):
    art.palette(level)
    if name=='shanmen':return gate()
    if name=='daxiong':return mainhall()
    if name=='ganlu':return altar()
    raise ValueError(name)

def hip(width,depth,h,rise,upperWidth,upperDepth,curve=1.04,breakAt=1.,color='roof'):
    """Four joined hip surfaces. Continue the long slopes to a gable above the hip."""
    corners=[]
    for j in range(4):
        f=Facade(j*pi/2,0,h)
        w,d=(depth,width) if j%2 else (width,depth)
        a,b=(upperDepth,upperWidth) if j%2 else (upperWidth,upperDepth)
        def pt(u,t):
            wt=(w+(a-w)*t)*.5;dt=(d+(b-d)*t)*.5
            return f(wt*u,dt,rise*t*(.67+.33*t)+curve*(1-t)**1.8*u**6)
        def cap(u,t):
            return f(u*upperWidth*.5,upperDepth*.5*(1-t),rise+breakAt*t*(.85+.15*t)+.274*u**6*t)
        def slope(func,ext,steps,pan=True):
            n=(20 if art.high else 10) if art.mid else 4
            mesh=[[func(i*2/n-1,k/steps) for i in range(n+1)] for k in range(steps+1)]
            thick=.222
            low=[[p-ez*thick for p in row] for row in mesh]
            panel(mesh,color);panel(low,'wood',True)
            if pan:
                panel([low[0],mesh[0]],'tile')
                for i in range(n):
                    rod(low[0][i],low[0][i+1],.15,'timber')
                for k in range(steps):
                    tube(mesh[k][0],mesh[k+1][0],.155,'ridge',8 if art.mid else 4)
                tip=mesh[0][0]
                tube(tip,tip+ez*.448-f.t*.156,.139,'ridge',6,.049)
                if art.mid:
                    for v in range(3):
                        tube(tip+ez*.183,tip+ez*(.69-.088*v)-f.t*(.304+.14*v)+f.n*.181,.096,'jade' if v==1 else 'yellow',6,.015)
            if not art.mid:return
            amount=round(ext/(.307 if art.high else 1.38))
            for k in range(amount):
                u=(k+.5)*2/amount-1
                mat=rng.choice(['tile','tile','roof','tile','ridge'])
                for l in range(steps):
                    tube(func(u,l/steps),func(u,(l+1)/steps),.084,mat,5 if art.high else 3,caps=False)
                if pan and art.high:
                    e=func(u,0)
                    tube(e,e+f.n*.134,.107,'ridge',7)
                    tube(e+f.n*.14,e+f.n*.169,.061,'yellow',6)
                    if k%2==0:rod(e-ez*.262,func(u,.55)-ez*.327,.119,'timber')
        slope(pt,w,4 if art.high else 2 if art.mid else 1)
        if not breakAt:continue
        if j%2==0:
            slope(cap,upperWidth,4 if art.high else 2,False)
            for side in (-1,1):
                for k in range(4 if art.mid else 1):
                    n=4 if art.mid else 1
                    p=cap(side,k/n);q=cap(side,(k+1)/n)
                    bottom,other=p.copy(),q.copy()
                    bottom.z=other.z=h+rise-.087
                    panel([[bottom,other],[p,q]],'wall',side<0)
                    tube(p,q,.144,'ridge',7)
                    if art.mid:rod(p-ez*.204,q-ez*.204,.211,'wood')
        else:
            f.block(0,upperWidth/2,rise+.16,upperDepth,.312,.286,'cinnabar')
            if art.mid:
                for t in range(-5,6):
                    bh=(breakAt-.273)*(1-abs(t)*.158)
                    f.block(t*upperDepth/12,upperWidth/2+.06,rise+bh/2,.161,.226,bh,'wood')
                f.line((0,upperWidth/2+.07,rise+breakAt*.445),(0,upperWidth/2+.21,rise+breakAt*.445),breakAt*.256,'blue',16)
                f.ball(0,upperWidth/2+.31,rise+breakAt*.445,.272,.112,.272,'yellow',10)
    if breakAt:crest(Facade(0,0),upperWidth+.345,h+rise+breakAt+.066,.54)

def lion(f,x,z,s,detail):
    f.ball(x,0,z,.219*s,.087*s,.159*s,'grey',7,3)
    f.ball(x-.13*s,.06*s,z+.058*s,.139*s,.087*s,.135*s,'stone',7,3)
    if detail:
        for k in [-1,1]:
            f.ball(x+(-.14+.066*k)*s,.139*s,z+.097*s,.027*s,.013*s,.033*s,'charcoal',5,2)
            f.line((x+k*.124*s,.062*s,z-.046*s),(x+k*.159*s,.078*s,z-.15*s),.046*s,'stone',4)
        f.ball(x-.139*s,.142*s,z+.043*s,.061*s,.044*s,.035*s,'stone',6,2)
        f.line((x+.171*s,.044*s,z+.025*s),(x+.265*s,.079*s,z+.141*s),.021*s,'grey',4)
def mainhall():
    segment('01 · 月台与狮纹石座')
    box((0,0,.426),(43.13,30.24,1.054),'grey')
    for h,w,d,mat in [(.118,43.78,30.66,'stone'),(.271,43.54,30.55,'grey'),(.922,43.34,30.413,'stone'),(1.097,43.65,30.59,'grey'),(1.219,43.46,30.431,'stone')]:
        box((0,0,h),(w,d,.167),mat)
    if art.mid:
        for i in range(73):
            x=(i-36)*.585
            f=Facade(0,15.143)
            f.block(x,0,.577,.558,.091,.54,'stone')
            lion(f,x,.55,.864,art.high)
    segment('02 · 九开间殿身和格扇')
    box((0,0,5.187),(42.93,29.819,7.953),'wall')
    box((0,0,9.806),(43.8,34.4,.929),'wood')
    for j in range(4):
        a=j*pi/2;n=6 if j%2 else 9
        width=29.83 if j%2 else 42.94
        face=21.49 if j%2 else 14.943
        f=Facade(a,face)
        for i in range(n):
            x=(i+.5-n*.5)*width/n;span=width/n
            lattice(f,x,4.918,span-.381,6.96,6 if j==0 else 4)
            if art.mid:
                f.block(x,0,8.9,span-.271,.471,.928,'blue')
                for s in (-1,1):
                    f.block(x,.237,8.9+s*.361,span-.177,.153,.08,'yellow')
                    if art.high:
                        for k in range(5):
                            f.ball(x+s*(k+.5)*span/11,.254,8.9,.138,.078,.139,'jade' if k%2 else 'yellow')
            column(f(x-span/2,.034,1.237),8.322,.291,False)
    segment('03 · 双排檐柱与多层斗拱')
    for a in [0,pi]:
        f=Facade(a,17)
        for s in (-1,1):
            for k in range(4):
                u=s*(21.5-10.75*k/3)
                column(f(u,0,0),9.198,.384,True)
                bracket(f,u,9.09,1.241)
                if art.high:
                    for v in range(7):
                        f.block(u,.35,1.074+.935*v,.136,.092,.163,'grey')
            if art.mid:
                for x in [3.4,7.04]:bracket(f,x*s,9.38,.86)
                # Keep the front lanterns between the carved stone supports.
                lantern(Facade(a,16.703),s*(5.197 if a==0 else 7.031),8.846,1.68)
        frieze(f,43.472,9.966,.726)
        f.block(0,0,9.395,43.8,.584,.39,'timber')
        if a==0:plaque(Facade(a,18.313),'大雄寶殿',0,8.75,7.067,1.911)
    for a in [pi/2,3*pi/2]:
        f=Facade(a,21.511)
        for i in range(-3,4):
            if art.high:bracket(f,i*4.56,9.216,1.016)
        frieze(f,33.673,9.945,1.041)
    segment('04 · 下檐 转角翘脊')
    hip(48,38.524,10.34,2.303,38.225,28.727,1.175,0)
    segment('05 · 重檐壁与匾额')
    box((0,0,12.305),(38.443,28.8,3.821),'cinnabar')
    for j in range(4):
        n=7 if j%2==0 else 5
        width,d=(38.443,28.8) if j%2==0 else (28.8,38.443)
        f=Facade(j*pi/2,d*.5)
        for i in range(n+1):
            x=(i/n-.5)*width
            f.block(x,.061,13.126,.346,.31,1.34,'red')
            if art.high:bracket(f,x,13.256,.891)
            if i<n:
                f.block(x+width/(n*2),.054,13.171,width/n-.54,.194,.723,'wood')
                if art.high:
                    for k in range(11):f.block(x+(k+1)*width/n/12,.158,13.176,.07,.114,.729,'yellow')
        if j==0:plaque(Facade(0,15.622),'桑蓮法界',0,13.343,5.235,1.473)
    segment('06 · 上檐 歇山脊及双龙')
    hip(43.62,33.041,14.133,3.307,27.804,15.824,1.151,2.115)
    return '大雄宝殿'

def altar():
    segment('01 · 拜台 环廊与石柱')
    box((0,0,.37),(23.59,23.13,1.023),'grey')
    box((0,0,.886),(23.72,23.26,.27),'stone')
    box((0,0,4.33),(23.284,22.979,6.854),'wall')
    for j in range(4):
        f=Facade(j*pi/2,11.522 if j%2==0 else 11.677)
        for k in range(5):
            lattice(f,(k-2)*4.58,4.01,4.191,5.53,5)
            if art.mid:column(f((k-2.5)*4.58,.043,.962),6.78,.277,False)
        if j%2==0:
            line=Facade(j*pi/2,13.5)
            for s in [-1,1]:
                for k in range(4):
                    u=s*(11.75-k*5.875/3)
                    column(line(u,0,0),7.37,.337)
                    bracket(line,u,7.33,.917)
                if art.mid:lantern(line,4.56*s,7.241,1.285)
            frieze(line,23.984,8.07,.487)
            if j==0:plaque(Facade(0,14.082),'甘露戒壇',0,7.22,5.36,1.45)
    box((0,0,8.049),(24.374,27.749,.641),'wood')
    for s in [-1,1]:
        f=Facade(pi*.5*s,11.821)
        frieze(f,26.423,8.038,.431)
        if art.mid:
            for k in range(-3,4):bracket(f,k*3.692,7.355,.924)
    segment('02 · 环廊披檐')
    hip(28.05,31.21,8.383,1.96,17.61,18.16,.975,0)
    box((0,0,9.164),(17.76,18.214,2.421),'red')
    # Four concentric octagonal courses above the rectangular covered walk.
    for l,(r,top,z,rise) in enumerate([(12.313,8.761,10.86,1.204),(10.192,6.831,12.744,1.127),(8.313,4.959,14.54,1.07),(6.385,.388,16.323,2.731)]):
        segment('%02d · 八角攒尖 第%d檐'%(l+3,l+2))
        support=r-1.369
        lathe(0,0,[(z-1.014,support),(z-.318,support),(z-.143,r-.314)],'red')
        lathe(0,0,[(z-.571,support+.182),(z-.468,support+.221)],'jade')
        for a in range(8):
            f=Facade(a*pi/4,0,z)
            def pt(t,u):
                rr=r+(top-r)*t
                return f(rr*sin(pi/8)*u,rr*cos(pi/8),rise*(.565*t+.435*t*t)+(.62-l*.043)*u**6*(1-t)**2)
            n=12 if art.high else 4 if art.mid else 2
            k=4 if art.high else 2 if art.mid else 1
            rows=[[pt(j/k,i*2/n-1) for i in range(n+1)] for j in range(k+1)]
            panel(rows,'roof')
            base=[[p-ez*.187 for p in row] for row in rows]
            panel(base,'timber',True)
            panel([base[0],rows[0]],'tile')
            for j in range(k):
                tube(rows[j][0],rows[j+1][0],.136,'ridge',8 if art.mid else 4)
            if not art.mid:continue
            tip=rows[0][0]
            tube(tip,tip+ez*.55-f.t*.278,.118,'jade',7,.018)
            tube(tip+ez*.192,tip+ez*.493+f.n*.34,.061,'yellow',7,.016)
            for i in range(n):
                rod(rows[0][i],rows[0][i+1],.094,'ridge')
            for i in range(19 if art.high else 5):
                u=(i+.5)*2/(19 if art.high else 5)-1
                for j in range(k):
                    tube(pt(j/k,u),pt((j+1)/k,u),.065,'tile',5 if art.high else 3,caps=False)
            if art.high:
                b=Facade(a*pi/4,support*cos(pi/8))
                for i in range(-1,2):bracket(b,support*.237*i,z-.785,.592)
                for i in range(-5,6):
                    b.block(i*.061*support,.018,z-.673,.065,.134,.538,'yellow')
                tube(tip-ez*.126,tip-ez*.39,.019,'bronze',5)
                tube(tip-ez*.39,tip-ez*.543,.062,'gold',8,.116)
    segment('07 · 莲座葫芦宝顶')
    lathe(0,0,[(18.891,.585),(19.136,.81),(19.263,.623),(19.427,.822),(19.631,.466),(19.765,.297),(20.08,.61),(20.371,.414),(20.624,.165),(20.925,.378),(21.182,.202),(21.77,.02)],'bronze',16 if art.mid else 8)
    if art.mid:
        for a in range(12):
            p=Facade(a*tau/12,.64)
            p.ball(0,0,19.405,.149,.192,.253,'gold')
    return '甘露戒坛'
