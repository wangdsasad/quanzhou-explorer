"""Huxiu, on the east slope of Baogai Mountain. The south approach, pond,
main halls and cliff paths step up from the same datum near the road."""
from craft import *
import craft
import ornament as art
from harbours import place_plan
from shisun import palette,stonepost,pave,plate,timber_frame,peacock,coiled,icon,altar,censer
from halls import hip,gable
from yongning import blossom,brickwork,ceiling,standing
from xiyue import steps
from chapels import incline
from math import atan2,ceil
datum=[9368.767,22424.101]
floor=14.541
apron=13.086
mid=10.739
lower=8.128
moon=6.718
def plan(k,parts,heads,walks=()):
    place_plan('huxiu-'+k,parts,heads,walks,datum)

def temple(k,level):
    craft.quarryResolution=288 if k in ('hall','juxing','gate','mercy') else 192
    palette(level)
    for m,c in [('mortar','d4c2a5'),('rose','ab4a32'),('earth','c65539'),('rust','8e3929'),('scarlet','a93121'),('onyx','302b2d'),('brass','b78b45'),('verdigris','30635b'),('aqua','658e7d'),('wheat','d3ac78'),('blueclay','33495e'),('inkstone','504d45'),('pearl','e7e1cd'),('dusk','261f24'),('indigo','28354c'),('azurite','386778'),('lapis','316883'),('shell','aea889'),('steel','a6bfc2'),('liver','743b2c'),('saffron','dda333'),('teal','295755')]:
        material(m,c,.362 if m in ['brass','steel'] else .757,.478 if m in ['brass','steel'] else .014)
    if k=='hall':mainhall();return '虎岫禅寺真武大殿'
    if k=='vault':vault();return '虎岫禅寺八角石龛'
    if k=='lord':blacklord();return '虎岫禅寺玄天上帝坐像'
    if k in ('east','west'):
        s=1 if k=='east' else -1;generals(k,s)
        return '虎岫禅寺'+('东' if s>0 else '西')+'壁十八神将'
    return shrines(k)

def wallbase(f,w,d,z,walks,bottom=0):
    f.block(0,0,(z+bottom)*.5-.336,w-.206,d-.143,z-bottom-.423,'rock')
    for y,e,h,m in [(.761,.07,.32,'bluegrey'),(.522,.197,.247,'limestone'),(.213,.108,.357,'stone')]:
        f.block(0,0,z-y,w+e,d+e,h,m)
    pave(f,w,d,0,z)
    walks.append([0,-d*.5-.016,d*.5+.016,w+.036,z,z])
def stair(f,walks,x,w,a,b,y,z,n):
    steps(f,x,w,a,b,y,z,n)
    walks.append([x,a-.025,b+.024,w+.054,y,z])
def mottled(g,width,d,b,t):
    n=ceil(width/1.762)
    m=ceil((t-b)/.55)
    if m<1 or not art.mid:return
    for i in range(m):
        h=(t-b)/m
        for j in range(n+(i%2)):
            x1=max(-width*.5,(j-.5*(i%2))*width/n-width*.5)
            x2=min(width*.5,(j+1-.5*(i%2))*width/n-width*.5)
            g.block((x1+x2)*.5,d,b+(i+.5)*h,x2-x1-.019,.046,h-.024,['rock','taupe','bluegrey','rock'][(i+j*3)%4])
def mainhall():
    f=Facade(0,0);z=floor;h=z+5.798
    w=22.877;d=15.446;parts=[];walks=[]
    segment('中枢大殿 · 山地台基与分缝石阶')
    wallbase(f,w,d,z,walks,5.77)
    mottled(Facade(0,d*.5),w,.04,apron-.087,z-.211)
    for x,width in [(0,5.088),(-5.033,3.367),(5.033,3.367)]:
        stair(f,walks,x,width,d*.5,d*.5+2.84,z,apron,8)
    axes=[-10.724,-6.906,-2.844,2.844,6.906,10.724]
    segment('四面殿壁 · 闽南红砖、石窗和栏额')
    f.block(0,-6.941,(h+z)*.5,21.831,.429,h-z,'wall')
    f.block(0,-6.968,z+.695,21.915,.521,1.439,'stone')
    parts.append([0,-6.937,21.881,.507,0,h])
    for s in [-1,1]:
        g=Facade(pi*s*.5,10.744)
        for j in range(4):brickwork(g,(j-1.5)*3.431,z+2.679,3.413,5.33,j in (1,2))
        parts.append([s*10.729,0,.438,13.774,0,h])
        g=Facade(0,6.822)
        brickwork(g,8.842*s,z+2.63,3.881,5.288,1)
        parts.append([s*8.851,6.823,3.887,.38,0,h])
        if art.mid:
            for j in range(-2,3):blossom(g,s*8.837+j*.616,.282,z+.819,.232,'pearl')
        for v in [-4.796,-.012,4.796]:
            g=Facade(pi*.5*s,10.868)
            g.block(v,0,z+2.822,.276,.416,5.781,'mortar')
        for v in [-2.883,2.883]:
            u=s*4.778
            art.column(f(u,v,z),5.748,.273,False)
            f.block(u,v,z+5.331,.729,.739,.227,'oldgold')
            parts.append([u,v,.716,.714,0,h])
    segment('青石盘龙柱 · 云龙、鳞脊、须角与石础')
    for x in axes:
        if abs(x)<9:
            coiled(f,x,6.836,z,h-.851,.292,-1 if x<0 else 1)
            if art.high:
                for j in range(4):
                    g=Facade(pi*j*.5,0,0,x,-6.836)
                    blossom(g,0,.417,z+.202,.142,'pearl')
        else:stonepost(f,x,6.836,z,h-.91,.24)
        parts.append([x,6.836,.987,.964,0,h])
        f.block(x,0,h-.307,.331,14.133,.379,'cedar')
    segment('抬梁、瓜筒与中殿彩绘藻井')
    for s in [-1,1]:
        timber_frame(f,5,21.724,h,s*6.836,axes)
        f.block(0,s*2.802,h-.524,20.947,.396,.536,'wood')
        f.block(0,s*2.802,h-.799,21.013,.404,.107,'oldgold')
        f.block(s*4.782,0,h-.376,.283,13.649,.473,'red')
        for x in [2.844,4.778,6.906]:
            f.beam((s*x,6.261,h-1.034),(s*x,5.439,h-.307),.236,'timber')
        art.lantern(Facade(0,6.887),4.793*s,h-1.306,1.086)
    f.block(0,0,h+.224,21.976,14.296,.362,'wood')
    if art.mid:
        ceiling(f,0,3.727,h-.786,1.939,.89)
        for s in [-1,1]:
            for t in [-1,1]:
                x=s*4.777;v=t*2.811
                f.block(x,v,h-.115,.746,.754,.248,'oldgold')
                f.block(x,v,h-.266,.651,.724,.213,'cinnabar')
                f.block(x,v,h-.474,.596,.636,.245,'jade')
    plate(Facade(0,6.956),4.118,'虎岫禅寺',h-1.285)
    segment('单檐歇山 · 中脊与飞檐嵌瓷')
    hip(25.527,17.949,h,2.129,14.317,6.414,1.166,1.225)
    if art.mid:
        for s in [-1,1]:
            for t in [-1,1]:
                peacock(Facade(0 if s>0 else pi,8.695),t*12.243,h+1.141,-t,.899)
    plan('hall',parts,[[0,0,25.464,17.763,0,z+10.67]],walks)

def vault():
    f=Facade(0,0);z=floor;r=3.396;h=z+5.331
    parts=[];heads=[]
    segment('石龛 · 八面莲座、石鼓和须弥台')
    lathe(0,0,[(z-.043,r+.101),(z+.157,r+.123),(z+.236,r+.026),(z+.41,r-.087),(z+.524,r+.076),(z+.644,r+.121)],'limestone',8)
    lathe(0,0,[(z+.634,r-.204),(z+.793,r-.236)],'bluegrey',8)
    ap=r*cos(pi/8);span=2*r*sin(pi/8)
    for i in range(8):
        a=tau*i/8
        g=Facade(a,ap)
        if i not in [7,0,1]:
            g.block(0,0,z+2.502,span,.297,3.936,'rock')
            g.block(0,-.159,z+2.509,span-.335,.079,3.514,'bluegrey')
            if art.mid:
                g.block(0,-.21,z+2.468,span-.709,.087,3.13,'dusk')
                for t in range(-2,3):
                    g.block(t*.344,-.258,z+2.524,.049,.124,2.796,'verdigris')
        g.block(0,0,z+4.204,span+.031,.354,.416,'shell')
        u=r*sin(a+pi/8);v=r*cos(a+pi/8)
        stonepost(f,u,v,z+.568,z+4.311,.201)
        art.bracket(g,span*.5,z+3.982,.453)
        if art.mid:
            for j in [-1,0,1]:blossom(g,j*.582,.179,z+4.201,.164,'pearl')

    segment('石龛 · 叠涩顶与莲花宝盖')
    lathe(0,0,[(z+4.346,r+.236),(z+4.483,r+.34),(z+4.573,r+.262),(z+4.957,1.531),(z+5.013,.81),(z+5.247,.384),(h,.262)],'stone',8)
    if art.mid:
        for i in range(8):
            a=tau*i/8+pi/8
            f.line((.603*cos(a),.603*sin(a),z+5.069),((r+.259)*cos(a),(r+.259)*sin(a),z+4.576),.062,'limestone')
    plate(Facade(0,ap+.241),2.837,'玄天上帝',z+4.239)
    for a in [0,pi*.25]:parts.append([0,0,ap*2,ap*2,a,h])
    plan('vault',parts,heads)

def blacklord():
    f=Facade(0,0);z=floor+.793
    if not art.mid:
        segment('龛内神像远景')
        f.block(0,-.268,z+.451,1.683,1.592,.908,'liver')
        f.block(0,-1.094,z+1.83,1.969,.213,2.914,'wood')
        f.ball(0,0,z+1.523,.811,.577,.827,'dusk',8,5)
        f.ball(0,-.069,z+2.592,.344,.345,.396,'oldgold',8,4)
        f.ball(0,-.163,z+2.83,.371,.29,.247,'onyx')
        f.line((-.757,.532,z+1.407),(-1.023,.525,z+3.357),.052,'steel',5)
        plan('lord',[[0,0,2.147,2.516,0,z+3.532]],[])
        return
    segment('玄天上帝 · 靠座、龟与蛇')
    f.block(0,-.375,z+.433,1.814,1.561,.866,'liver')
    f.block(0,-.343,z+.859,1.867,1.638,.119,'brass')
    f.block(0,-.377,z+.938,1.743,1.491,.097,'carmine')
    f.block(0,-1.106,z+1.871,1.907,.184,2.741,'wood')
    for s in [-1,1]:
        f.block(.898*s,-1.059,z+1.851,.169,.239,2.967,'brass')
        f.ball(.896*s,-1.051,z+3.314,.132,.14,.184,'gold')
        f.block(.863*s,-.297,z+1.368,.128,1.456,.181,'brass')
        f.block(.863*s,.252,z+1.172,.118,.129,.398,'gold')
    f.line((0,-1,z+2.601),(0,-.931,z+2.601),.937,'oldgold',32)
    f.line((0,-.926,z+2.601),(0,-.893,z+2.601),.852,'carmine',32)
    if art.mid:
        for i in range(16):
            a=tau*i/16
            f.ball(.886*sin(a),-.894,z+2.601+.893*cos(a),.029,.038,.028,'gold',6,3)
    f.ball(-.391,1.007,z+.233,.579,.483,.257,'verdigris',14,6)
    f.ball(-.392,1.027,z+.192,.556,.497,.097,'ochre',12,5)
    f.line((-.433,1.35,z+.221),(-.578,1.651,z+.318),.074,'jade',9,.108)
    f.ball(-.578,1.651,z+.319,.121,.186,.104,'jade',9,5)
    for s in [-1,1]:
        f.ball(-.579+.081*s,1.729,z+.384,.024,.037,.028,'gold')
        for t in [-1,1]:
            f.line((-.401+s*.312,1.033+t*.208,z+.184),(-.403+s*.532,1.019+t*.384,z+.069),.091,'verdigris',7,.054)
    if art.mid:
        for j in range(7):
            a=j*pi/3
            x=-.39+(.296*cos(a) if j<6 else 0);v=1.03+(.233*sin(a) if j<6 else 0)
            f.line((x,v,z+.348),(x,v,z+(.446 if j<6 else .481)),.141,'teal',6)
    def serpent(t):
        return (.478+.346*sin(3.267*pi*t),1.136+.349*cos(3.267*pi*t),z+.102+.108*t+.43*t**5)
    n=36 if art.mid else 15
    for j in range(n):
        f.line(serpent(j/n),serpent((j+1)/n),.036+.042*j/n,'jade' if j%3 else 'teal',7)
    x,v,b=serpent(1)
    f.ball(x,v,b,.117,.164,.098,'jade',9,6)
    for s in [-1,1]:f.ball(x+.072*s,v+.107,b+.032,.019,.021,.023,'gold')
    segment('黑衣披发 · 袍褶、甲片和垂足')
    rows=[(.482,.579,.412,.143),(.591,.633,.43,.136),(.788,.747,.476,.076),(.986,.711,.529,.098),(1.128,.697,.508,.073),(1.271,.472,.38,-.016),(1.551,.439,.302,-.133),(1.858,.547,.311,-.134),(2.048,.591,.347,-.161),(2.215,.524,.304,-.18),(2.324,.191,.201,-.153)]
    n=32 if art.high else 16 if art.mid else 8
    def loop(i,j):
        h,w,d,v=rows[i]
        a=tau*j/n;l=.019*sin(7*a+h*3)
        return f((w+l)*cos(a),v+(d+l)*sin(a),z+h)
    panel([[loop(i,j) for j in range(n+1)] for i in range(len(rows))],'onyx')
    for s in [-1,1]:
        f.ball(.407*s,.341,z+1.084,.359,.477,.274,'dusk')
        f.line((s*.43,.677,z+1.102),(.418*s,.818,z+.589),.22,'indigo',9,.144)
        f.line((s*.419,.818,z+.572),(.406*s,1.162,z+.503),.144,'oldgold',8,.108)
        f.ball(.406*s,1.178,z+.503,.147,.134,.096,'oldgold')
        f.line((s*.393,-.061,z+2.092),(s*.759,.154,z+1.551),.252,'onyx',10,.293)
        f.ball(s*.748,.177,z+1.592,.336,.256,.238,'onyx')
        p=(s*.721,.196,z+1.553)
        q=(.34,.674,z+1.331) if s>0 else (-.806,.515,z+1.797)
        f.line(p,q,.253,'dusk',10,.161)
        f.line(tuple(a*.227+c*.773 for a,c in zip(p,q)),q,.195,'brass',9,.152)
        f.ball(*q,.128,.119,.148,'oldgold',9,5)
        f.ball(s*.518,-.046,z+2.068,.23,.267,.137,'brass',12,5)
        f.line((s*.131,.124,z+2.262),(-s*.258,.224,z+1.678),.058,'brass',7)
        if art.mid:
            for j in range(4):
                f.ball(q[0]+.052*(j-1.5),q[1]+.086,q[2]-.037,.034,.047,.058,'oldgold')
                f.ball(s*.406+.053*(j-1.5),1.253,z+.487,.034,.065,.046,'oldgold')
            for j in range(7):
                y=z+1.227-j*.096
                f.line((s*.227,.539,y),(s*.514,.557,y-.033),.018,'brass')
            for j in range(5):
                f.line((s*.52,.082,z+2.054-j*.052),(s*(.722+.018*j),.084,z+2.073-j*.075),.037,'gold' if j==0 else 'oldgold')
    for i in [1,6]:
        for j in range(n):tube(loop(i,j),loop(i,j+1),.041,'gold' if i==6 else 'brass',6)
    blossom(f,0,.222,z+1.559,.175,'brass')

    segment('面部、长髯与宝剑')
    f.line((0,-.136,z+2.198),(0,-.085,z+2.504),.168,'oldgold',10)
    f.ball(0,-.128,z+2.593,.324,.31,.394,'oldgold',18,11)
    f.ball(0,-.227,z+2.802,.361,.308,.286,'dusk',14,7)
    f.ball(0,-.038,z+2.522,.256,.283,.233,'oldgold',14,7)
    f.ball(0,.214,z+2.56,.058,.092,.094,'oldgold',9,6)
    f.ball(0,.252,z+2.461,.103,.021,.018,'rust',8,4)
    for s in [-1,1]:
        f.ball(s*.31,-.066,z+2.56,.061,.081,.117,'oldgold',8,6)
        f.line((s*.032,.222,z+2.69),(s*.188,.158,z+2.733),.029,'dusk',6,.014)
        f.line((s*.039,.217,z+2.636),(s*.163,.207,z+2.656),.014,'onyx',6,.008)
        f.line((s*.027,.253,z+2.499),(s*.192,.22,z+2.347),.047,'onyx',8,.014)
        if art.mid:
            for j in range(9):
                u=s*(.194+j*.021);q=-.463+j*.044
                f.line((.882*u,q,z+2.821),(u,q,z+2.447),.069,'dusk',7,.054)
                f.line((u,q,z+2.447),(u*1.218,q-.092,z+2.113),.053,'onyx',7,.035)
                f.line((u*1.218,q-.092,z+2.113),(u*1.538,q-.217,z+1.716+.024*j),.031,'onyx',6,.009)
    for j in range(-5,6):
        u=j*.034
        f.line((u,.149,z+2.389),(u,.296,z+2.194),.048,'dusk',7,.042)
        f.line((u,.296,z+2.194),(u*.834,.392,z+1.831+.039*abs(j)),.044,'onyx',7,.012)
    f.line((-.768,.542,z+1.508),(-.842,.535,z+2.063),.052,'rose',7)
    f.ball(-.765,.537,z+1.456,.083,.071,.087,'brass')
    f.line((-1.015,.528,z+2.003),(-.658,.542,z+2.036),.041,'gold')
    f.beam((-.842,.533,z+2.04),(-.981,.526,z+3.157),.092,'steel')
    f.line((-.981,.526,z+3.132),(-1.023,.525,z+3.357),.064,'steel',5,.004)
    plan('lord',[[0,0,2.147,2.516,0,z+3.532]],[])

class Small(Facade):
    def __init__(self,a,x,v,z,size):
        super().__init__(a,0,z,x,-v);self.scale=size
    def __call__(self,x,v,z):
        return super().__call__(x*self.scale,v*self.scale,z*self.scale)
    def block(self,x,v,z,w,d,h,m):
        s=self.scale
        box(self(x,v,z),(w*s,d*s,h*s),m,self.a)
    def ball(self,x,v,z,w,d,h,m,n=6,k=4):
        s=self.scale
        oval(self(x,v,z),(w*s,d*s,h*s),m,n,k,self.a)
    def line(self,p,q,r,m,n=6,end=None):
        s=self.scale
        tube(self(*p),self(*q),r*s,m,n,None if end is None else end*s)
    def beam(self,p,q,r,m):rod(self(*p),self(*q),r*self.scale,m)

def generals(k,s):
    f=Facade(0,0);z=floor
    segment('双层神龛、背板与格栅')
    f.block(.613*s,0,z+2.442,.194,12.256,4.917,'wood')
    f.block(0,0,z+.351,1.494,12.404,.692,'cedar')
    for j in range(3):
        y=z+.714+j*2.132
        f.block(0,0,y,1.609,12.495,.128,'carmine')
        f.block(-s*.801,0,y,.093,12.517,.048,'brass')
    for i in range(10):
        y=1.357*(i-4.5)
        f.block(-.636*s,y,z+2.819,.1,.101,4.354,'wood')
        f.block(-.701*s,y,z+2.852,.074,.068,4.323,'brass')
    dyes=['blueclay','liver','scarlet','teal','onyx','indigo','verdigris']
    for row in range(2):
        for i in range(9):
            ix=i+row*9
            a=pi*s*.5+.056*((i*3+row*7)%5-2)
            v=(i-4)*1.357;b=z+.803+2.132*row
            segment(('上龛' if row else '下龛')+' · 神将'+str(i+1))
            scale=.697+.018*((ix*7+s)%3)
            g=Small(a,-s*.038,v,b,scale)
            t=s*(-1)**ix
            mat=dyes[(ix*2+s)%7]
            skin=['oldgold','russet','ochre','rust'][(i*3+row-s)%4]
            if art.high or not art.mid:
                standing(g,mat,skin,t,True)
            else:
                g.line((0,0,.128),(0,0,1.586),.446,mat,7,.374)
                g.ball(0,.053,1.833,.227,.217,.296,skin,7,4)
                g.ball(0,-.017,2.052,.249,.221,.166,'gold',7,4)
                for u in [-1,1]:
                    g.line((.354*u,.041,1.387),(.539*u,.316,1.171),.19,mat,6,.116)
                    g.ball(.453*u,.106,1.569,.196,.16,.134,'brass')
                    g.line((.373*u,.136,1.617),(.662*u,.164,1.762),.054,'brass',5)
                g.line((0,.117,1.141),(0,.27,1.144),.211,'brass',7)
            if not art.mid:continue
            # Narrow black banner carried by each of the thirty-six attendants.
            g.line((t*.569,.457,.136),(t*.569,.457,2.669),.021,'wood',6)
            g.ball(t*.569,.457,2.689,.041,.038,.044,'brass')
            def point(i,j):
                return (t*(.571+.041*i),.457-i*.099+.046*sin(3.243*i+j),2.558-.176*j-.047*i-.033*sin(i*3.481))
            flag=[[g(*point(l,j)) for l in range(6)] for j in range(4)]
            panel(flag,'onyx');panel(flag,'onyx',True)
            if art.high:
                for j in [0,3]:
                    for l in range(5):g.line(point(l,j),point(l+1,j),.015,'brass',5)
    plan(k,[[0,0,1.702,12.511,0,z+5.038]],[])

def shrines(k):
    if k=='offer':offering();return '虎岫禅寺大殿供案与楹联节选'
    if k=='mercy':guanyin();return '虎岫禅寺观音堂'
    if k=='juxing':juxing();return '虎岫禅寺聚星阁'
    return grounds(k)
def offering():
    f=Facade(0,0);z=floor;parts=[]
    segment('供案 · 香炉与双烛')
    altar(f,parts,4.291,0,z,1.216)
    censer(f,0,0,z+1.116,1.453)
    for s in [-1,1]:
        x=1.694*s
        lathe(x,0,[(z+1.089,.181),(z+1.177,.21),(z+1.244,.106),(z+1.471,.066),(z+1.607,.147),(z+1.668,.186)],'brass',12)
        lathe(x,0,[(z+1.668,.052),(z+2.146,.063)],'scarlet',8)
        f.ball(x,0,z+2.226,.033,.026,.101,'saffron',7,4)
        if art.mid:
            for j in range(3):
                lathe(s*(.684+j*.293),-.169,[(z+1.098,.066),(z+1.21,.131),(z+1.245,.127)],'pearl',10)
        segment('长联末句 · 大殿两侧题板')
        g=Facade(0,-.047,0,s*4.791)
        g.block(0,0,z+2.822,.577,.194,3.88,'wood')
        for t in [-1,1]:
            g.block(.247*t,.124,z+2.832,.03,.067,3.749,'brass')
            g.block(0,.116,z+2.814+t*1.882,.527,.061,.041,'brass')
        art.lettering(g,'孤钟响彻波涛壮' if s>0 else '一剑威加节钺雄',0,.126,z+2.813,.402,3.369,'gold',True)
        parts.append([s*4.791,-.051,.583,.206,0,z+4.836])
        segment('供案 · 香炉与双烛')
    plan('offer',parts,[])

def shrineframe(f,parts,walks,w,d,z,h,title,colour=0):
    segment(title+' · 石基与三开间柱网')
    r=w*.5-.714;v=d*.5-.683
    wallbase(f,w,d,z,walks)
    axes=[-r,-w*.164,w*.164,r]
    for s in [-1,1]:
        x=s*r
        for y in [-v,v]:
            stonepost(f,x,y,z,h-.753,.199)
            parts.append([x,y,.555,.586,0,h])
        g=Facade(s*pi*.5,r)
        for j in [-1,0,1]:
            brickwork(g,j*2*v/3,(h+z)*.5-.124,2*v/3-.032,h-z-.139,1 if j==0 else 0)
        parts.append([x,0,.426,2*v,0,h])
        for t in [-1,1]:
            y=t*v*.391
            art.column(f(s*w*.18,y,z),h-z+.06,.219,False)
            parts.append([s*w*.18,y,.544,.548,0,h])
        art.column(f(s*w*.164,-v,z),h-z-.688,.228,True)
        stonepost(f,s*w*.164,v,z,h-.763,.231)
        parts.append([s*w*.164,v,.679,.648,0,h])
        g=Facade(0,v)
        art.lantern(g,s*.306*w,h-1.029,.859)
        timber_frame(f,3,2*r+.1,h,v*s,axes)
    f.block(0,-v,(h+z)*.5,2*r,.324,h-z,'wall')
    f.block(0,-v,z+.524,2*r+.037,.391,1.085,'stone')
    parts.append([0,-v,2*r,.43,0,h])
    for u in axes:f.block(u,0,h-.399,.312,d-.677,.327,'cedar')
    for s in [-1,1]:
        y=s*v*.391
        f.block(0,y,h-.586,2*r+.334,.354,.378,'wood')
        f.block(0,y,h-.318,2*r+.13,.425,.194,'brass')
        x=s*(.164*w+.669+r)*.5
        span=r-.164*w-1.326
        g=Facade(0,v-1.682)
        g.block(x,0,z+.529,span,.427,1.051,'stone')
        g.block(x,0,h-.616,span+.06,.474,.944,'wood')
        art.lattice(g,x,(z+h)*.5,span,h-z-1.767,6)
        parts.append([x,v-1.682,span,.415,0,h])
    f.block(0,0,h+.046,2*r+.323,2*v+.401,.227,'wood')
    plate(Facade(0,v+.142),3.186,title,h-1.194)
    if colour and art.mid:ceiling(f,0,.26*d,h-.562,w*.112,.761)

def lotus(f,x,v,z,r):
    p=f(x,v,z)
    lathe(p.x,p.y,[(z,r*.83),(z+.154,r*.91),(z+.273,r*.696),(z+.44,r*.981),(z+.668,r)],'oldgold',18)
    for j in range(2 if art.mid else 1):
        for i in range(16):
            a=tau*(i+.5*j)/16
            u=x+r*.97*cos(a);y=v+r*.97*sin(a)
            f.line((x+r*.662*cos(a),v+r*.662*sin(a),z+.174+j*.193),(u,y,z+.544+j*.213),.181,'rose' if j==0 else 'gold',8,.018)
def guanyin():
    f=Facade(0,0);z=floor;h=z+5.227;w=15.391;d=12.828
    parts=[];walks=[]
    shrineframe(f,parts,walks,w,d,z,h,'观音堂',1)
    stair(f,walks,0,8.422,d*.5,d*.5+2.84,z,apron,8)
    segment('白衣观音 · 宝盖、莲座和净瓶')
    x=0;v=-2.654
    lotus(f,x,v,z,1.599)
    parts.append([0,v,3.383,3.225,0,z+4.569])
    f.line((0,v-1.172,z+2.991),(0,v-1.045,z+2.991),1.448,'brass',32)
    f.line((0,v-1.056,z+2.991),(0,v-.987,z+2.991),1.349,'aqua',32)
    icon(0,v,z+.681,0,2.598,2,'观音')
    if art.mid:
        for i in range(24):
            a=tau*i/24
            f.ball(1.413*cos(a),v-.947,z+2.991+1.413*sin(a),.062,.061,.061,'pearl')
    for s in [-1,1]:
        x=s*3.873
        f.block(x,v,z+.673,1.381,1.37,1.345,'wood')
        f.block(x,v,z+1.379,1.462,1.424,.137,'oldgold')
        lathe(x,-v,[(z+1.461,.279),(z+1.784,.398),(z+2.018,.391),(z+2.362,.143),(z+2.53,.197)],'pearl',14)
        parts.append([x,v,1.431,1.422,0,z+2.55])
        if art.mid:
            for j in range(7):
                a=j*2.42;u=x+.455*cos(a);y=v+.366*sin(a);t=z+2.99+.104*(j%4)
                f.line((x,v,z+2.479),(u,y,t),.023,'leafdark',6,.012)
                f.ball(u,y,t,.158,.149,.191,'pearl' if j%2 else 'rose',8,5)
    altar(f,parts,3.751,.367,z,1.217)
    censer(f,0,.396,z+1.064,.84)
    segment('观音堂 · 单檐连脊与双燕尾')
    hip(17.174,14.599,h,1.897,9.823,5.129,.947,1.348)
    plan('mercy',parts,[[0,0,17.106,14.533,0,h+4.418]],walks)

def juxing():
    f=Facade(0,0);z=floor;h=z+5.275;w=15.611;d=12.342
    parts=[];walks=[]
    shrineframe(f,parts,walks,w,d,z,h,'聚星阁')
    stair(f,walks,0,8.442,d*.5,d*.5+2.84,z,apron,8)
    segment('聚星阁 · 下堂三夫人妈')
    v=-2.891
    f.block(0,v,z+.519,8.984,2.731,1.041,'wood')
    f.block(0,v,z+1.067,9.094,2.863,.132,'oldgold')
    f.block(0,v-1.366,z+2.57,9.012,.361,3.426,'red')
    parts.append([0,v,9.126,2.853,0,z+4.223])
    for s in [-1,0,1]:
        x=3.003*s;sc=2.114 if s else 2.354
        f.block(x,v,z+1.183,2.216,2.138,.141,'brass')
        icon(x,v,z+1.242,0,sc,1,'夫人')
        for i in range(-4,5):
            a=i*.359
            u=x+.204*sc*sin(a);t=v+.171*sc*cos(a)
            b=z+1.242+sc*(1.417-.042*abs(i))
            f.line((x+.143*sc*sin(a),v+.142*sc*cos(a),z+1.24+1.149*sc),(u,t,b),.068,'brass',7,.049)
            f.ball(u,t,b,.086,.069,.104,'gold' if i%2 else 'jade',8,4)
        for a in [-1,1]:
            f.line((x+a*.177*sc,v+.073,z+1.242+.717*sc),(x+a*.286*sc,v+.063,z+1.242+.55*sc),.23,'carmine' if s else 'scarlet',9,.306)
            if art.mid:
                f.line((x+a*.396,v+.046,z+1.242+1.326*sc),(x+a*.516,v+.128,z+1.242+.936*sc),.029,'gold')
                f.ball(x+a*.516,v+.128,z+1.242+.936*sc,.062,.066,.078,'jade')
    segment('聚星阁 · 垂花与供桌')
    f.block(0,v+1.34,z+4.679,9.323,.324,.391,'cedar')
    for i in [-1.5,-.5,.5,1.5]:
        art.column(f(i*2.933,v+1.219,z+1.077),3.614,.137,False)
    altar(f,parts,3.897,.623,z,1.317)
    censer(f,0,.614,z+1.08,1.071)
    segment('聚星阁 · 角脊与华盖')
    hip(17.689,14.217,h,2.114,9.931,4.762,.983,1.086)
    plan('juxing',parts,[[0,0,17.579,14.159,0,h+4.477]],walks)

summit=20.573
highwalk=19.516
def grounds(k):
    if k=='upper':upper();return '虎岫禅寺聚星阁上堂'
    if k=='luohan':attendants();return '虎岫禅寺聚星阁十八罗汉'
    if k=='monastic':cells();return '虎岫禅寺禅房'
    if k=='scholar':scholar();return '虎岫禅寺文昌祠'
    return paths(k)
def upper():
    f=Facade(0,0);z=summit;h=z+5.648;w=16.912;d=14.551
    parts=[];walks=[]
    shrineframe(f,parts,walks,w,d,z,h,'三宝殿',1)
    stair(f,walks,0,9.326,d*.5,d*.5+2.047,z,highwalk,6)

    segment('上堂 · 莲花宝座与日轮背光')
    f.block(0,-3.158,z+.348,5.118,4.946,.693,'wood')
    f.block(0,-3.137,z+.694,5.189,4.988,.143,'oldgold')
    parts.append([0,-3.135,5.234,5.016,0,z+5.227])
    lotus(f,0,-3.251,z+.765,2.022)
    icon(0,-3.246,z+1.413,0,2.874,1,'佛')
    f.line((0,-4.628,z+3.598),(0,-4.494,z+3.598),1.873,'bronze',32)
    f.line((0,-4.497,z+3.598),(0,-4.407,z+3.598),1.797,'brass',32)
    f.line((0,-4.418,z+3.598),(0,-4.366,z+3.598),1.671,'carmine',32)
    if art.mid:
        for i in range(28):
            a=tau*i/28
            f.line((1.137*sin(a),-4.318,z+3.598+1.137*cos(a)),(1.716*sin(a),-4.319,z+3.598+1.716*cos(a)),.049,'gold',6,.019)
        for s in [-1,1]:
            for y in [1.524,3.997]:
                art.lantern(Facade(0,-3.779),s*3.937,z+y,.779)
    altar(f,parts,3.691,.548,z,1.32)
    censer(f,0,.557,z+1.086,.942)
    segment('三宝殿 · 红瓦、花脊与金珠')
    hip(w+1.991,d+1.992,h,2.179,9.624,5.021,1.07,1.203)
    plan('upper',parts,[[0,0,w+1.894,d+1.674,0,h+4.776]],walks)

def attendants():
    f=Facade(0,0);z=summit;parts=[]
    for s in [-1,1]:
        x=s*6.534
        f.block(x,-.903,z+.427,1.714,10.91,.867,'wood')
        f.block(x,-.911,z+.886,1.811,10.953,.128,'oldgold')
        f.block(x+.763*s,-.931,z+2.418,.216,10.979,3.156,'red')
        f.block(x,-.926,z+4.036,1.826,11.147,.156,'cedar')
        parts.append([x,-.909,1.866,10.994,0,z+4.145])
        for i in range(9):
            v=(i-4)*1.191-.913
            j=i+(9 if s>0 else 0)
            segment(('东龛' if s>0 else '西龛')+' · 第'+str(i+1)+'尊')
            a=pi*.5*s+.105*(i%3-1)
            base=z+1.119
            lathe(x,-v,[(z+.941,.534),(base-.044,.573),(base,.468)],'brass',12)
            icon(x,v,base,a,1.271+j%3*.036,j,'罗汉')
            if art.mid:
                g=Facade(a,0,0,x,-v)
                g.line((0,-.606,base+1.319),(0,-.574,base+1.319),.489,'oldgold',16)
                g.line((0,-.567,base+1.319),(0,-.533,base+1.319),.428,'carmine',16)
                blossom(g,0,.887,z+.493,.229,'wheat')
                for t in [-1,1]:
                    g.block(t*.562,-.489,z+2.416,.069,.077,3.078,'brass')
    plan('luohan',parts,[])

def cells():
    from oldtown import gable as tiled
    f=Facade(0,0);z=floor+.458;h=z+4.099;parts=[];walks=[]
    w=21.73;d=10.438
    segment('东禅房 · 台基与伸廊')
    wallbase(f,w,d,z,walks)
    stair(f,walks,0,8.132,d*.5,d*.5+3.153,z,apron,10)
    for s in [-1,1]:
        u=6.458*s
        f.block(u,-1.007,(h+z)*.5,8.394,8.149,h-z,'wall')
        parts.append([u,-1.004,8.405,8.176,0,h])
        g=Facade(0,3.081)
        for x in [4.394*s,8.471*s]:
            brickwork(g,x,(h+z)*.5,4.052,h-z-.058)
            art.lattice(Facade(0,3.307),x,z+2.157,2.614,1.94,5)
        g=Facade(pi*.5*s,10.668)
        brickwork(g,-1.003*s,z+1.996,8.081,h-z-.057,1)
    g=Facade(pi,5.027)
    f.block(0,-4.994,(z+h)*.5,21.327,.298,h-z,'earth')
    parts.append([0,-4.982,21.338,.32,0,h])
    f.block(0,-5.143,z+.628,21.45,.348,1.316,'stone')
    f.block(0,0,h-.056,w-.426,d-.667,.173,'cedar')
    for x in [-10.391,-6.344,-2.194,2.194,6.344,10.391]:
        stonepost(f,x,4.743,z,h-.363,.168)
        parts.append([x,4.754,.411,.467,0,h])
        f.block(x,0,h-.329,.269,d-.507,.297,'timber')
        if art.mid:art.lattice(g,x*.855,z+2.343,1.515,1.198,4)
    f.block(0,4.736,h-.222,w,.313,.298,'wood')
    segment('云静禅室 · 木榻、蒲团与书案')
    art.plaque(Facade(0,3.406),'云静禅室',0,h-.655,2.731,.794,'wood','gold')
    f.block(0,3.241,h-.561,4.529,.253,.951,'cedar')
    f.block(0,-3.948,z+.269,4.296,1.547,.531,'cedar')
    f.block(0,-3.955,z+.583,4.193,1.464,.115,'wheat')
    parts.append([0,-3.949,4.277,1.541,0,z+.741])
    for t in [-1,0,1]:
        lathe(t*1.345,.779,[(z+.017,.377),(z+.076,.412),(z+.206,.37),(z+.227,.287)],'ochre',16)
        if art.mid:
            for i in range(3):lathe(t*1.345,.779,[(z+.216,.288-i*.068),(z+.238,.299-i*.068)],'wheat',16,caps=False)
    f.block(0,-2.176,z+.437,3.019,.722,.098,'timber')
    for s in [-1,1]:
        f.block(s*1.282,-2.176,z+.215,.152,.658,.396,'wood')
        f.block(s*.841,-2.188,z+.52,.367,.248,.054,'pearl')
    parts.append([0,-2.176,2.986,.726,0,z+.568])
    segment('禅房 · 红瓦硬山屋面')
    tiled(22.43,11.783,h,2.297,'ridge','roof','tile',.246)
    plan('monastic',parts,[[0,0,w,d,0,h+2.709]],walks)

def scholar():
    from yongning import regalia
    f=Facade(0,0);parts=[];walks=[];z=summit;h=z+4.744;w=14.714;d=11.356
    shrineframe(f,parts,walks,w,d,z,h,'文昌祠',1)
    stair(f,walks,0,7.62,d*.5,d*.5+2.047,z,highwalk,6)
    segment('后山文昌祠 · 曲脊与青瓦')
    gable(w+.772,d+1.682,h,2.516,.617,False)
    segment('执笏文昌 · 双翼乌纱与卷轴')
    for u,r in [(0,3.739),(4.179,2.836),(-4.179,2.836)]:
        for y,t,a,m in [(.182,.357,.227,'rock'),(.49,.273,.061,'carmine'),(.632,.108,.211,'oldgold')]:
            f.block(u,-3.175,z+y,r+a,2.843+a,t,m)
        parts.append([u,-3.175,r+.227,3.07,0,z+3.316])
    regalia(0,-3.462,z+.677,0,2.029,1,1)
    for s in [-1,1]:
        stonepost(f,1.953*s,-4.326,z+.23,h-.135,.118)
        art.lantern(Facade(0,-2.515),s*1.68,h-.983,.543)
    segment('魁星点斗 · 攀笔与玉斗')
    g=Facade(-.247,0,z+.665,4.184,3.405)
    g.ball(-.246,.042,.168,.568,.382,.192,'verdigris',9,4)
    g.line((-.15,.014,.291),(-.32,.184,.881),.121,'onyx',7,.161)
    g.line((-.32,.184,.861),(.03,0,1.375),.176,'lapis',7,.228)
    g.line((-.014,0,1.379),(.442,-.022,1.01),.204,'lapis',7,.14)
    g.line((.431,-.024,1.005),(.698,-.236,1.532),.143,'onyx',7,.111)
    g.ball(.75,-.242,1.562,.169,.142,.119,'onyx')
    g.ball(.073,.007,1.64,.351,.23,.494,'scarlet')
    g.line((.024,0,1.284),(.047,0,1.367),.339,'brass',9)
    for p,q,r,m in [((-.089,.022,1.855),(-.429,.153,2.039),.182,'scarlet'),((-.415,.15,2.064),(-.611,.287,2.557),.103,'verdigris'),((.18,0,1.913),(.498,.042,1.637),.173,'scarlet'),((.5,.053,1.655),(.383,.489,1.641),.102,'verdigris')]:
        g.line(p,q,r,m,7,r*.762)
    g.ball(.096,.057,2.225,.232,.203,.246,'verdigris',9,6)
    g.ball(.119,-.051,2.346,.231,.183,.211,'onyx')
    g.ball(-.594,.294,2.56,.105,.117,.124,'verdigris')
    g.line((-.855,.24,2.337),(-.234,.369,2.943),.047,'amber')
    g.line((-.245,.367,2.936),(-.11,.415,3.123),.064,'onyx',7,.005)
    g.line((.363,.493,1.617),(.363,.493,1.878),.126,'brass',4,.243)
    if art.mid:
        for s in [-1,1]:
            g.ball(.09+s*.086,.243,2.252,.052,.045,.039,'pearl')
            g.ball(.09+s*.086,.277,2.256,.023,.015,.026,'onyx')
            g.line((.108+s*.107,-.023,2.428),(.081+s*.184,-.107,2.682),.074,'brass',6,.011)
    segment('文房 · 书柜笔架与砚台')
    for i in range(5):
        b=z+.711+i*.517
        f.block(-4.179,-3.44,b,2.55,1.018,.094,'cedar')
        for u in [-5.38,-2.978]:f.block(u,-3.439,b+.231,.14,.995,.513,'wood')
        if art.mid:
            for j in range(9):
                u=-5.147+j*.24
                f.block(u,-3.451,b+.236,.176,.874,.353,['blueclay','indigo','wheat','rust'][(i+j)%4])
                f.block(u,-3.008,b+.254,.102,.018,.192,'pearl')
    altar(f,parts,4.31,.274,z,1.146)
    if art.mid:
        f.block(.05,.431,z+1.074,1.217,.573,.014,'pearl')
        f.ball(.928,.363,z+1.092,.179,.139,.04,'inkstone',12,4)
        g=Facade(0,.249)
        g.line((-.832,0,z+1.064),(-.832,0,z+1.362),.112,'brass',11,.122)
        for i in range(-2,3):
            g.line((-.832+i*.035,0,z+1.305),(-.832+i*.084,i*.056,z+1.634),.017,'amber')
    plan('scholar',parts,[[0,0,w,d,0,h+3.622]],walks)

def paths(k):
    if k=='laojun':laojun();return '虎岫禅寺老君祠'
    if k=='uppersteps':uppersteps();return '虎岫禅寺后山双磴道'
    if k=='cliff':cliff();return '虎岫禅寺虎洞'
    if k=='spring':spring();return '虎岫禅寺石泉'
    if k=='upcourt':upcourt();return '虎岫禅寺大殿石埕'
    return front(k)

def laojun():
    f=Facade(0,0);parts=[];walks=[];z=summit;h=z+4.436;w=13.317;d=10.641
    shrineframe(f,parts,walks,w,d,z,h,'老君祠')
    stair(f,walks,0,6.325,d*.5,d*.5+2.047,z,highwalk,6)
    segment('老君祠 · 低挑歇山与青瓦')
    hip(w+.977,d+1.377,h,2.313,7.282,3.722,.847,.957,'roof')
    segment('老君祠 · 云龛与太极图')
    b=z+.634
    f.block(0,-2.234,z+.288,4.462,3.628,.593,'rock')
    f.block(0,-2.234,z+.578,4.706,3.882,.125,'stone')
    parts.append([0,-2.234,4.708,3.884,0,z+3.438])
    icon(0,-2.184,b,0,2.068,6,'老君')
    f.ball(0,-2.27,b+2.509,.181,.173,.214,'salt')
    for i in range(-4,5):
        x=i*.054
        f.line((x,-1.883,b+1.999),(x*.729,-1.739,b+1.426+abs(i)*.031),.051,'pearl',6,.017)
        if i%2==0:f.line((x,-1.947,b+2.272),(x*1.132,-1.946,b+2.309),.041,'salt')
    f.line((0,-4.107,z+2.693),(0,-4.012,z+2.693),1.533,'brass',32)
    f.line((0,-4.015,z+2.693),(0,-3.983,z+2.693),1.393,'onyx',32)
    if art.mid:
        for i in range(8):
            a=i*pi*.25
            for k in range(3):
                r=.893+.169*k
                for u,d in ([(0,.553)] if i&(1<<k) else [(-.182,.201),(.182,.201)]):
                    f.beam((r*sin(a)+(u-d*.5)*cos(a),-3.94,z+2.693+r*cos(a)-(u-d*.5)*sin(a)),(r*sin(a)+(u+d*.5)*cos(a),-3.94,z+2.693+r*cos(a)-(u+d*.5)*sin(a)),.083,'brass')
        for s in [-1,1]:
            f.ball(s*.286,-3.956,z+2.693,.335,.056,.355,'pearl' if s==1 else 'inkstone',16,7)
            f.ball(s*.286,-3.884,z+2.693,.084,.032,.084,'onyx' if s==1 else 'pearl')
    segment('老君祠 · 道藏卷帙和双烛')
    altar(f,parts,3.622,.435,z,.909)
    for s in [-1,1]:
        u=s*4.13
        f.block(u,-3.936,z+1.879,2.751,.773,3.784,'wood')
        parts.append([u,-3.926,2.785,.834,0,z+3.74])
        if art.mid:
            for j in range(5):
                f.block(u,-3.464,z+.34+j*.663,2.71,.227,.095,'oldgold')
                for i in range(-5,6):
                    x=u+i*.224
                    f.line((x,-3.703,z+.456+j*.663),(x,-3.319,z+.848+j*.663),.097,'wheat',7)
                    f.line((x,-3.362,z+.799+j*.663),(x,-3.323,z+.859+j*.663),.054,'red')
    plan('laojun',parts,[[0,0,w,d,0,h+3.55]],walks)

def pad(f,walks,x1,x2,a,b,z,bottom,texture=True):
    u=(x1+x2)*.5;w=x2-x1;d=b-a;v=(a+b)*.5
    f.block(u,v,(z+bottom)*.5-.115,w-.011,d-.008,z-bottom-.232,'rock')
    if texture:pave(Facade(0,0,0,u),w-.018,d-.014,v,z)
    else:f.block(u,v,z-.227,w,d,.452,'stone')
    walks.append([u,a-.012,b+.012,w+.017,z,z])
def rails(f,parts,a,b,n,width=.157,edge=True,stone='taupe'):
    x,v,z=a;u,y,t=b
    dx=(u-x)/n;dy=(y-v)/n;dz=(t-z)/n
    for i in range(n+1):
        q=x+i*dx;r=v+i*dy;k=z+i*dz
        f.block(q,r,k+.476,width,width,1.091,stone)
        f.block(q,r,k+.137,width*1.396,width*1.396,.214,'rock')
        if art.mid:
            f.block(q,r,k+.954,width*1.331,width*1.331,.092,'stone')
            f.ball(q,r,k+1.081,width*.59,width*.59,width*.754,stone,8,4)
        if i<n:
            for h,d in [(.272,.126),(.797,.137)]:
                f.beam((q,r,k+h),(q+dx,r+dy,k+dz+h),d,stone)
            if art.high:
                for j in range(1,6):
                    m=j/6
                    f.block(q+dx*m,r+dy*m,k+.551+dz*m,.072,.072,.43,stone)
    if edge:
        parts.append([(x+u)*.5,(v+y)*.5,abs(u-x)+width,abs(y-v)+width,0,max(z,t)+1.02])
def uppersteps():
    f=Facade(0,0);walks=[];parts=[]
    segment('后山甬道 · 老君祠文昌祠聚星阁相通')
    pad(f,walks,-33.745,32.93,-33.931,-22.959,highwalk-.031,13.371,False)
    pad(f,walks,-53.637,32.93,-22.961,-20.015,highwalk,13.381)
    pad(f,walks,-53.636,-33.74,-28.866,-22.962,highwalk-.015,13.374,False)
    for u,w in [(-31.08,4.872),(-10.172,4.819),(10.732,5.973)]:
        pave(Facade(0,0,0,u),w,10.967,-28.441,highwalk-.016)
    segment('后山双磴 · 侧石栏与莲花柱头')
    for x in [-13.047,13.092]:
        stair(f,walks,x,4.21,-20.016,-13.982,highwalk,floor,27)
        for s in [-1,1]:
            u=x+2.098*s
            rails(f,parts,(u,-19.915,highwalk),(u,-14.147,floor),5)
    segment('后山挡墙 · 错缝条石与女墙')
    for x1,x2 in [(-53.633,-15.154),(-10.942,10.987),(15.197,32.928)]:
        x=(x1+x2)*.5;w=x2-x1
        pad(f,walks,x1,x2,-20.009,-17.758,highwalk-.018,12.771)
        mottled(Facade(0,-17.758,0,x),w,.018,floor-.042,highwalk-.231)
        rails(f,parts,(x1+.067,-17.901,highwalk),(x2-.067,-17.901,highwalk),ceil(w/2.063))
        for u in [x1+.067,x2-.067]:
            rails(f,parts,(u,-19.949,highwalk),(u,-18.043,highwalk),1)
    for x in [-21.299,0,22.633]:
        for s in [-1,1]:
            u=x+s*5.721
            f.block(u,-19.733,highwalk+.459,.434,.437,.954,'stone')
            f.block(u,-19.733,highwalk+.927,.527,.536,.111,'rock')
            f.block(u,-19.733,highwalk+1.117,.367,.369,.354,'wheat')
            for q in [-.197,.197]:
                for r in [-.197,.197]:f.block(u+q,-19.733+r,highwalk+1.108,.051,.051,.366,'inkstone')
            f.line((u,-19.733,highwalk+1.283),(u,-19.733,highwalk+1.469),.45,'rock',4,.128)
            f.ball(u,-19.733,highwalk+1.517,.096,.096,.119,'taupe')
            parts.append([u,-19.733,.482,.497,0,highwalk+1.56])
    plan('uppersteps',parts,[],walks)

def cliff():
    from mountqingyuan import boulder
    f=Facade(0,0);walks=[];parts=[];z=highwalk
    segment('西北虎洞 · 花岗石断裂面')
    for i,(x,v,w,d,h) in enumerate([(-7.481,.262,4.421,5.481,6.886),(7.537,-.955,3.142,6.343,8.393),(-6.638,-6.211,4.066,5.342,9.112),(5.197,-6.412,3.377,5.887,7.047),(-1.986,-9.733,5.912,2.782,6.613)]):
        boulder(f,x,v,z+(h-5.6)*.46,w,d,(h+5.6)*.533,['taupe','rock','shell','bluegrey','rock'][i],i*6.5)
        parts.append([x,v,w*1.537,d*1.549,0,z+h])
    for s in [-1,1]:
        for i in range(4):
            v=2.938-i*2.885
            x=s*(3.914-i*.034)-i*.399
            boulder(f,x,v,z+1.027+i*.29,2.181,2.664,4.046-i*.127,['rock','bluegrey','inkstone'][(i+s)%3],i*21.35+s*8.9)
            parts.append([x,v,4.27,2.926,0,z+5.329])
    segment('岩穴 · 错叠顶石与折入洞道')
    for j in range(4):
        boulder(f,-.387*j,2.337-j*2.801,z+5.045+.29*j,5.171,2.762,1.887,'rock' if j%2 else 'bluegrey',11.31*j+1.1)
    boulder(f,.017,-2.622,z+6.33,6.65,5.417,2.292,'taupe',21.016)
    stair(f,walks,-1.009,4.875,-7.689,.919,z+1.289,z-.009,13)
    f.block(0,2.813,z-.159,4.03,3.807,.286,'rock')
    segment('“虎啸”题刻 · 岩眉与丹书')
    # Keep the inscription on a dressed face whose uneven bevels flow
    # directly into the fractured overhang, clear of the cave headroom.
    outline=[(-3.101,-.991),(-1.882,-1.196),(1.803,-1.214),(2.717,-.791),(3.042,.632),(1.048,1.507),(-1.593,1.277),(-2.891,.754)]
    layers=[]
    for v,d,k in [(2.152,1.293,.268),(4.941,1.105,.047),(5.334,1,0),(5.391,.01,0)]:
        layers.append([f(x*d,v,z+4.737+y*d+k) for x,y in outline+[outline[0]]])
    panel(layers,'taupe')
    art.lettering(f,'虎啸',0,5.404,z+4.781,3.273,1.466,'scarlet')
    if art.mid:
        for j in range(17):
            x=sin(j*7.91)*5.614
            v=-2.441+3.441*cos(.719*j)
            y=z+7.887+.309*sin(.147*j)
            boulder(f,x,v,y,1.514,.952,.668,'verdigris' if j%3 else 'jade',j)
            if art.high:
                for i in range(5):
                    a=tau*i/5
                    f.line((x,v,y+.296),(x+.7*cos(a),v+.534*sin(a),y+.858+sin(i+j)*.321),.062,'jade',5,.013)
        for j in range(27):
            x=(-1 if j%2 else 1)*(2.722+(j%9)*.153)
            y=z+4.697+.638*sin(j*.379)
            f.line((x,4.302,y+.244),(x-.178,4.634,y-.36),.025,'inkstone',4,.012)
    plan('cliff',parts,[[-.643,-1.993,9.182,13.481,0,z+7.462]],walks)

def spring():
    from mountqingyuan import boulder
    material('poolrim','5b948d',.214,.231)
    material('aerated','b0d9c8',.186,.238)
    f=Facade(0,0);z=highwalk;parts=[]
    segment('石涧 · 导流石槽与深色湿痕')
    boulder(f,.151,-.633,z+.807,1.413,1.154,1.562,'rock',9.713)
    boulder(f,.581,-.307,z+.344,1.052,.938,.881,'inkstone',15.793)
    f.block(.196,.121,z+1.257,.688,1.147,.235,'bluegrey')
    for s in [-1,1]:
        f.block(.196+.313*s,.128,z+1.389,.112,1.198,.198,'inkstone')
    parts.append([.162,-.522,2.57,2.18,0,z+2.313])
    segment('岩下石潭 · 出水与水花')
    a=.239;b=1.623
    lathe(a,-b,[(z-.089,.885),(z+.132,.996),(z+.427,.927),(z+.461,.929),(z+.448,.749),(z+.231,.666)],'taupe',18)
    lathe(a,-b,[(z+.32,.699),(z+.361,.733)],'poolrim',24)
    parts.append([a,b,1.896,1.821,0,z+.439])
    f.block(.196,.19,z+1.42,.525,1.053,.082,'poolrim')
    if art.mid:
        for j in range(6):
            u=.024+j*.069
            def pt(t):return (u+.011*sin(t+j),.702+t*(.895+.072*cos(j)),z+1.431-1.085*t*t)
            for i in range(8):
                f.line(pt(i/8),pt((i+1)/8),.048,'aerated' if j%3==1 else 'poolrim',6,.037)
        for j in range(9):
            f.ball(a+.246*cos(j*.75),b+.153*sin(j*.75),z+.369,.087,.062,.094 if j%3 else .131,'aerated')
    else:f.line((.196,.674,z+1.415),(a,b,z+.363),.142,'aerated')
    for i in range(7):
        a=i*.81+.7
        boulder(f,.196+1.29*cos(a),1.548+1.19*sin(a),z+.064,.352,.296,.189+(i%3)*.109,'rock' if i%2 else 'shell',a)
    plan('spring',parts,[])

def upcourt():
    f=Facade(0,0);walks=[];parts=[]
    segment('真武大殿侧路 · 深灰条石与双巷')
    pad(f,walks,-54.481,33.324,-14.036,1.725,floor-.026,7.944,False)
    for a,b in [(-54.447,-30.147),(-14.593,-11.461),(11.508,14.762),(30.517,33.237)]:
        pave(Facade(0,0,0,(a+b)*.5),b-a,15.743,-6.153,floor-.012)
    for a,b,t in [(-33.12,-14.61,-11.147),(14.787,33.107,-10.715)]:
        pave(Facade(0,0,0,(a+b)*.5),b-a,t+14.084,(-14.084+t)*.5,floor-.014)
    pad(f,walks,33.316,56.85,-10.151,1.726,floor+.432,7.924,False)
    pad(f,walks,-54.475,56.849,1.72,6.243,apron-.013,6.923)
    for x,w in [(-43.409,9.391),(-12.995,2.977),(13.016,2.951),(31.713,2.55)]:
        stair(f,walks,x,w,1.723,4.563,floor-.021,apron-.011,8)
    stair(f,walks,37.056,3.15,1.723,4.88,floor+.433,apron-.011,10)
    segment('大殿前沿 · 石砌收边与踏步')
    for a,b in [(-54.476,-48.12),(-38.71,-26.665),(-18.085,-14.558),(-11.478,-6.792),(6.797,11.466),(14.57,18.293),(26.948,30.409)]:
        g=Facade(0,1.719,0,(a+b)*.5)
        mottled(g,b-a,.035,apron,floor-.175)
        g.block(0,.088,floor-.092,b-a,.338,.127,'taupe')
    for s in [-1,1]:
        u=-54.304 if s<0 else 56.674
        v=-13.899 if s<0 else -9.984
        t=floor+(.44 if s>0 else 0)
        rails(f,parts,(u,v,t),(u,1.595,t),8)
        rails(f,parts,(u,1.595,apron),(u,6.148,apron),2)
    for a,b in [(-53.814,-37.899),(-36.437,-28.281),(-27.651,-17.488),(17.519,27.418),(28.119,38.894),(40.287,54.621)]:
        f.block((a+b)*.5,5.506,apron-.016,b-a,.176,.054,'bluegrey')
    plan('upcourt',parts,[],walks)

def front(k):
    if k=='grove':grove();return '虎岫禅寺西崖碑林'
    if k=='guandi':warrior();return '虎岫禅寺关夫子殿'
    if k=='senluo':judgement();return '虎岫禅寺森罗宝殿'
    if k=='taisui':stars();return '虎岫禅寺太岁殿'
    if k=='chitou':matron();return '虎岫禅寺池头妈殿'
    return pools(k)

def grove():
    from shisun import ficus
    from mountqingyuan import boulder
    f=Facade(0,0);z=floor-.012;parts=[]
    segment('西侧石崖 · 榕荫和盘石')
    for i in range(7):
        x=-8.738+i*2.494;v=-5.732-1.751*cos(i*.76)
        boulder(f,x,v,z+.927,2.617,2.582,2.334+.927*sin(i*1.95),'taupe' if i%3 else 'rock',i)
        parts.append([x,v,4.176,3.841,0,z+2.73])
    for i,(x,v,s) in enumerate([(-7.172,.574,1.153),(4.593,-3.074,.846)]):
        ficus(f(x,v,z+.157),s,2417+i)
        lathe(x,-v,[(z-.026,2.431*s),(z+.417,2.453*s),(z+.49,2.508*s),(z+.501,2.09*s),(z+.159,2.023*s)],'rock',14)
        parts.append([x,v,s*4.356,s*4.356,0,z+6.352])
    segment('西崖碑刻 · 碑座、圭首和碑额')
    for i in range(5):
        x=-3.553+i*2.473;v=.827+.49*sin(i*.826)
        a=sin(i*1.283)*.249
        g=Facade(a,0,z,x,-v)
        h=[2.375,1.812,2.151,2.696,2.042][i];w=h*.557
        g.block(0,0,.144,w+.528,.791,.313,'bluegrey')
        g.block(0,0,.377,w+.257,.673,.152,'stone')
        g.block(0,0,h*.5+.414,w,.281,h,'rock')
        g.block(0,.147,h*.5+.399,w*.871,.031,h*.829,'taupe')
        g.ball(0,.003,h+.394,w*.502,.152,h*.119,'rock',12,5)
        if art.mid:
            for s in [-1,1]:
                g.block(s*.481*w,.169,h*.5+.413,.062,.113,h,'bluegrey')
            for j in range(6):
                g.block((j-2.476)*.109*w,.165,h*.497+.434,.021,.006,h*.654-.103*sin(j*19.527),'rock')
            blossom(g,0,.175,h+.302,.185,'stone')
        parts.append([x,v,w+.518,.791,a,z+h+.523])
    plan('grove',parts,[])

wing=11.972
rim=9.807
def sided(k,title,w,d,h,style):
    f=Facade(0,0);parts=[];walks=[];z=wing;h+=z
    shrineframe(f,parts,walks,w,d,z,h,title,style==1)
    stair(f,walks,0,w*.464,d*.5,d*.5+3.637,z,rim,12)
    segment(title+' · 檐脊和列瓦')
    if style==0:gable(w+.995,d+1.782,h,2.283,.843,False)
    elif style==1:
        hip(w+1.211,d+2.016,h,2.691,w*.61,3.475,1.038,.968,'roof')
        for s in [-1,1]:coiled(f,s*w*.164,d*.5-.683,z,h-.713,.212,s)
    else:hip(w+.64,d+1.519,h,2.402,w*.737,4.62,.771,1.178,'roof')
    segment(title+' · 内龛与供桌')
    tw=w*.743
    for y,t,e,m in [(.176,.339,.206,'rock'),(.432,.224,.034,'red'),(.578,.121,.316,'oldgold')]:
        f.block(0,-2.709,z+y,tw+e,2.667+e,t,m)
    parts.append([0,-2.709,tw+.319,2.986,0,z+3.412])
    altar(f,parts,3.923,.337,z,1.144)
    plan(k,parts,[[0,0,w,d,0,h+3.644]],walks)
    return f,z+.639

def warrior():
    f,z=sided('guandi','关夫子殿',15.625,10.826,5.185,1)
    segment('关夫子 · 赤面绿袍与偃月刀')
    g=Small(0,0,-2.797,z,1.492)
    standing(g,'verdigris','rust',1,True,1)
    g.ball(0,-.099,2.117,.265,.222,.123,'jade',13,5)
    for i in range(-8,9):
        u=i*.019
        g.line((u,.214,1.697+abs(i)*.005),(.761*u,.388,1.384),.031,'onyx',6,.026)
        g.line((.761*u,.388,1.384),(.571*u+.041,.451,1.039+abs(i)*.019),.026,'onyx',6,.008)
    for s in [-1,1]:
        g.line((0,.221,1.835),(s*.123,.216,1.857),.017,'onyx',6,.009)
    pts=[(.506,2.175),(.372,2.272),(.481,2.443),(.629,2.548),(.81,2.836),(.819,2.472),(.75,2.289),(.631,2.184)]
    for d in [.437,.487]:
        panel([[g(.595,d,2.407)]*9,[g(x,d,y) for x,y in pts+pts[:1]]],'steel',d<.45)
    for i,((x,y),(q,r)) in enumerate(zip(pts,pts[1:]+pts[:1])):
        g.line((x,.461,y),(q,.461,r),.021,'pearl' if i in (4,5,6) else 'brass')
    g.line((.559,.467,2.11),(.559,.467,2.234),.092,'brass',9,.074)
    segment('随侍 · 托印与旗幡')
    for s in [-1,1]:
        a=Small(-s*.304,s*4.241,-2.793,z,1.008)
        standing(a,'teal' if s==1 else 'scarlet','oldgold' if s==1 else 'inkstone',s,s<0,2)
        if s>0:
            a.block(.361,.435,1.355,.641,.315,.081,'wood')
            a.block(.359,.431,1.514,.297,.276,.264,'brass')
            a.ball(.361,.431,1.671,.092,.079,.061,'red')
        else:
            for i in range(6):
                a.block(-.694-i*.092,.467-.037*sin(i),2.017+i*.024,.111,.047,.72,'red')
                a.block(-.694-i*.092,.47-.037*sin(i),1.657+i*.024,.111,.057,.041,'gold')

def judgement():
    from yongning import regalia
    f,z=sided('senluo','森罗宝殿',16.814,10.354,4.786,0)
    segment('森罗宝殿 · 冕旒和御案')
    regalia(0,-2.877,z,0,2.038,0,1)
    f.block(0,-2.874,z+2.849,1.138,1.069,.127,'onyx')
    f.block(0,-2.874,z+2.943,1.171,1.093,.069,'brass')
    for i in range(-5,6):
        x=.101*i
        for s in [-1,1]:
            f.line((x,-2.873+s*.511,z+2.837),(x,-2.873+s*.518,z+2.427),.013,'wheat')
            if art.mid:
                for j in range(4):f.ball(x,-2.873+s*.518,z+2.427+j*.084,.022,.022,.027,'jade' if (i+j)%2 else 'brass')
    for i in range(4):
        f.block(.417,.397,z+.453+i*.077,.781,.453,.072,'pearl')
        f.block(.417,.397,z+.474+i*.077,.811,.484,.041,'indigo')
    f.block(-.669,.356,z+.509,.317,.312,.197,'rust')
    f.ball(-.648,.36,z+.639,.106,.116,.078,'gold',9,5)
    segment('判官 · 执笔与簿册')
    for s in [-1,1]:
        for i in range(2):
            g=Small(-s*(.172+i*.126),(3.739+1.661*i)*s,-2.691,z,1.189-.103*i)
            standing(g,[['carmine','blueclay'],['teal','rust']][i][int(s>0)],'oldgold',s,False,i)
            if i==0:
                g.block(.151*s,.43,1.289,.672,.128,.439,'amber')
                for u in [-.138,.441]:g.block(u*s,.451,1.289,.047,.123,.508,'brass')
            else:
                g.line((s*.511,.527,1.133),(s*.614,.421,1.721),.033,'onyx',6,.026)
                g.line((s*.514,.521,1.157),(s*.482,.559,1.001),.048,'pearl',6,.003)
                g.line((s*.224,.443,.927),(s*.217,.439,1.38),.091,'wheat',9)
    if art.mid:
        for s in [-1,1]:
            for i in range(4):
                y=-3.994
                u=s*(.952+i*.314)
                f.block(u,y,z+1.579,.246,.051,3.087,'blueclay')
                f.block(u,y+.041,z+2.994,.182,.062,.151,'brass')

def stars():
    from yongning import regalia
    f,z=sided('taisui','太岁殿',16.566,10.244,4.534,2)
    segment('太岁殿 · 六十甲子分列神龛')
    regalia(0,-2.822,z,0,1.947,2,2)
    stems='甲乙丙丁戊己庚辛壬癸'
    branches='子丑寅卯辰巳午未申酉戌亥'
    for q in [0,1]:
        x=3.899*(2*q-1)
        f.block(x,-2.995,z+1.392,4.105,.567,2.941,'wood')
        for k in range(3):
            b=z+1.843-.895*k
            f.block(x,-2.486,b-.024,4.168,.795,.105,'cedar')
            f.block(x,-2.054,b,4.187,.085,.048,'brass')
            for i in range(10):
                j=q*30+k*10+i
                u=x+(.5+i-5)*.395
                f.block(u,-2.461,b+.368,.348,.263,.665,'red')
                f.block(u,-2.317,b+.384,.291,.096,.585,'brass')
                f.block(u,-2.251,b+.372,.261,.04,.547,'liver')
                f.ball(u,-2.431,b+.694,.17,.152,.113,'oldgold')
                if art.high:art.lettering(f,stems[j%10]+branches[j%12],u,-2.22,b+.389,.18,.408,'wheat',True)
        for v in [-1,1]:
            f.block(x+v*2.012,-2.462,z+1.402,.084,.593,2.795,'cedar')
        f.block(x,-2.628,z+2.792,4.257,1.328,.133,'wood')
        f.block(x,-1.973,z+2.752,4.275,.14,.137,'red')
    segment('太岁殿 · 七星垂灯')
    sky=[(-1.617,-.785),(-.908,-.932),(-.756,-.147),(-1.487,.032),(-.231,.522),(.477,.621),(1.213,1.163)]
    for i,(x,y) in enumerate(sky):
        f.line((x,y,z+3.836),(x,y,z+3.21),.017,'brass')
        f.ball(x,y,z+3.194,.133,.131,.149,'wheat',9,6)
        if i>0:
            a,b=sky[2 if i==4 else i-1]
            f.line((a,b,z+3.217),(x,y,z+3.217),.021,'gold')
    f.line((sky[0][0],sky[0][1],z+3.217),(sky[3][0],sky[3][1],z+3.217),.021,'gold')

def matron():
    f,z=sided('chitou','池头妈殿',14.882,10.556,4.658,0)
    segment('池头妈殿 · 凤冠与引珠')
    icon(0,-2.83,z,0,2.023,3,'妈祖')
    for j in range(-5,6):
        x=j*.097;y=-2.831+.418*cos(j*.261)
        t=z+2.741-.08*abs(j)
        f.line((x*.576,-2.851,z+2.147),(x,y,t),.037,'brass',7,.029)
        blossom(f,x,y,t,.12 if j%2 else .094,'oldgold')
        f.ball(x,y+.047,t,.036,.045,.042,'jade' if j%2 else 'red')
        if art.mid:
            for i in range(4):f.ball(x,y+.046,t-.055-i*.043,.018,.018,.026,'pearl')
    for s in [-1,1]:
        f.ball(s*.542,-2.675,z+2.138,.146,.14,.139,'brass')
        for i in range(4):
            x=s*(.532+i*.067)
            f.line((x,-2.658,z+2.147),(x,-2.639,z+1.514),.022,'gold')
            f.ball(x,-2.639,z+1.492,.049,.045,.049,'pearl')
    segment('池头妈殿 · 侍立与双层灯龛')
    for s in [-1,1]:
        g=Small(-s*.203,s*3.746,-2.812,z,.965)
        standing(g,'rose' if s<0 else 'teal','wheat',s,False,1)
        g.block(s*.541,.506,1.552,.064,.071,.617,'brass')
        blossom(g,s*.549,.518,1.842,.164,'wheat')
        g.ball(-s*.159,-.074,2.161,.153,.135,.141,'onyx')
        for i in range(3):
            u=s*(1.424+i*.31);y=-2.177
            t=.956+.374*(1 if i==1 else 0)
            f.line((u,y,z),(u,y,z+t),.078,'brass',8)
            f.line((u,y,z+t),(u,y,z+t+.182),.129,'scarlet',9,.106)
            f.ball(u,y,z+t+.219,.053,.053,.103,'saffron')

def pools(k):
    if k=='terraces':terraces();return '虎岫禅寺重台甬道'
    if k in ('etower','wtower'):
        flying(k);return '虎岫禅寺飞来'+('东' if k=='etower' else '西')+'塔'
    if k=='moon':crescent();return '虎岫禅寺半月池'
    if k=='gate':gate();return '虎岫禅寺山门'
    return road(k)

def terraces():
    f=Facade(0,0);parts=[];walks=[]
    segment('四座配殿 · 翼台与丹墀')
    pad(f,walks,-13.617,13.617,10.472,15.988,mid,4.151)
    pad(f,walks,-13.618,13.617,20.788,25.56,lower,3.58)
    for s in [-1,1]:
        lo,hi=(13.62,56.842) if s==1 else (-54.481,-13.62)
        x=(lo+hi)*.5
        stair(f,walks,x,hi-lo,6.243,8.043,apron-.014,wing-.019,7)
        pad(f,walks,lo,hi,8.038,18.986,wing-.025,4.878,False)
        pad(f,walks,lo,hi,18.982,23.825,rim-.015,4.027)
        pad(f,walks,13.62 if s==1 else -50.459,48.611 if s==1 else -13.62,26.552,29.158,lower,3.219)
        u=55.86 if s>0 else -53.631
        for q,w in [(33.645,3.947),(14.684,1.973)]:
            stair(f,walks,q*s,w,18.983,22.62,wing-.019,rim-.014,12)
        x1=14.07*s;x2=48.503*s
        stair(f,walks,(x1+x2)*.5,abs(x2-x1),23.821,26.569,rim-.012,lower,10)
        rails(f,parts,(u,8.163,wing),(u,18.877,wing),5)
        rails(f,parts,(u,19.039,rim),(u,23.635,rim),2)
        rails(f,parts,(u,23.658,rim),(s*48.551,23.658,rim),3)
        rails(f,parts,(s*48.512,23.791,rim),(s*48.512,26.591,lower),2)
        rails(f,parts,(s*13.795,8.105,wing),(s*13.795,18.785,wing),6)
        rails(f,parts,(s*13.744,19.275,rim),(s*13.744,23.679,rim),2)
        for i,(a,b) in enumerate([(14.946,19.452),(27.481,31.429),(36.197,39.884),(48.087,53.214)]):
            mottled(Facade(0,18.983,0,s*(a+b)*.5),b-a,.014,rim-.005,wing-.182)
            rails(f,parts,(s*a,18.823,wing),(s*b,18.823,wing),2)
    segment('主轴石磴 · 中路踏跺与两侧坡栏')
    for j,(a,b,z,y,n) in enumerate([(6.241,10.481,apron,mid,13),(15.987,20.793,mid,lower,15),(25.556,28.116,lower,moon,8)]):
        for x,w in [(0,10.366),(-9.389,8.388),(9.389,8.388)]:
            stair(f,walks,x,w,a,b,z-.006,y,n)
        for s in [-1,1]:
            rails(f,parts,(5.196*s,a+.054,z),(5.196*s,b-.065,y),3 if j!=2 else 2)
    segment('甬道嵌纹 · 平台中轴')
    for v,z in [(13.127,mid),(23.142,lower)]:
        for s in [-1,1]:
            f.block(s*4.644,v,z+.016,.135,4.619,.037,'inkstone')
            for t in [-1,1]:f.block(0,v+2.281*t,z+.017,9.223,.121,.037,'bluegrey')
        for j in range(8):
            a=j*pi*.25
            p=(1.835*cos(a),v+1.835*sin(a),z+.022)
            q=(1.835*cos(a+pi*.25),v+1.835*sin(a+pi*.25),z+.022)
            f.beam(p,q,.059,'rock')
            f.beam(p,(0,v,z+.025),.041,'rock')
    plan('terraces',parts,[],walks)

def flying(k):
    from shisun import stone_cap,lotus_cap
    z=lower;f=Facade(0,0);east=k=='etower'
    segment(('东' if east else '西')+'石塔 · 三道方基与六角束腰')
    for i,(w,m) in enumerate([(1.379,'bluegrey'),(1.182,'stone'),(1.022,'rock')]):
        f.block(0,0,z+.061+i*.121,w,w,.126,m)
    lathe(0,0,[(z+y,r) for y,r in [(.357,.56),(.429,.553),(.447,.464),(.596,.393),(.649,.478),(.71,.498),(.74,.37),(1.168,.37),(1.202,.455),(1.251,.462)]],'taupe',6,0)
    segment('六面龛像 · 小柱与半浮雕')
    for i in range(6):
        g=Facade(i*tau/6,0)
        g.block(0,.319,z+.96,.242,.036,.338,'bluegrey')
        g.ball(0,.343,z+1.098,.121,.04,.079,'bluegrey')
        g.line((.177,.316,z+.731),(.177,.316,z+1.175),.029,'stone',7)
        if art.mid:
            g.ball(0,.372,z+.832,.095,.038,.039,'salt')
            g.ball(0,.368,z+.935,.066,.034,.082,'stone')
            g.ball(0,.36,z+1.044,.041,.039,.054,'stone')
            g.ball(0,.357,z+1.102,.023,.021,.021,'salt')
            for s in [-1,1]:
                g.line((s*.048,.391,z+.958),(s*.063,.395,z+.861),.018,'salt')
                g.line((s*.063,.395,z+.862),(s*(.005 if east else .057),.408,z+.902),.018,'salt')
                g.ball(.098*s,.403,z+.521,.053,.039,.061,'stone')
    segment('六角翘檐 · 覆莲与塔刹')
    stone_cap(.551,.138,z+1.268,.304,.169,6)
    lathe(0,0,[(z+1.546,.178),(z+1.596,.171),(z+1.681,.204),(z+1.704,.152)],'taupe',12)
    lotus_cap(f,0,0,z+1.694,.161)
    plan(k,[[0,0,1.381,1.381,0,z+2.004]],[])

def crescent():
    f=Facade(0,0);z=moon;walks=[];parts=[]
    material('pond','42716b',.244,.232)
    material('ripples','8cafa3',.166,.359)
    material('leaf','57795a',.596)
    segment('半月池 · 平台与凿开的弧岸')
    a=2.586;w=10.386;d=5.988;b=10.946
    pad(f,walks,-13.619,13.619,-.012,a,z,2.812)
    f.block(0,(a+b)*.5,z-2.819,27.236,b-a,4.295,'rock')
    walks.append([0,a-.025,b+.01,27.251,z,z])
    edges=[(w*cos(i*pi/32),a+d*sin(i*pi/32)) for i in range(33)]
    surf=[tuple(f(x,v,z-.359)) for x,v in edges]
    craft.part.add(surf,[tuple(reversed(range(len(surf))))],'pond')
    for x in [-1,1]:
        pad(f,walks,x*11.978-1.617,x*11.978+1.617,a,b,z-.004,2.931)
    for i,((x,v),(q,r)) in enumerate(zip(edges,edges[1:])):
        p=[f(x,v,z),f(q,r,z),f(q,b,z),f(x,b,z)]
        craft.part.add(p,[(0,1,2,3)],'salt' if i%3==0 else 'stone')
        f.beam((x,v,z+.008),(x,b,z+.008),.025,'bluegrey')
        span=((q-x)**2+(r-v)**2)**.5
        theta=atan2(v-r,q-x)
        g=Facade(theta,0,0,(x+q)*.5,-(v+r)*.5)
        g.block(0,0,z-.298,span+.086,.338,1.249,'bluegrey')
        g.block(0,0,z+.357,span+.066,.396,.121,'taupe')
        g.block(0,0,z+.123,span+.095,.374,.097,'stone')
        if not i%2:
            f.block(x,v,z+.471,.213,.213,.934,'stone')
            f.ball(x,v,z+.994,.13,.13,.167,'taupe',8,5)
        f.beam((x,v,z+.787),(q,r,z+.787),.102,'stone')
        parts.append([(x+q)*.5,(v+r)*.5,span+.065,.357,theta,z+1.008])
    f.block(0,a,z-.284,2*w,.36,1.237,'rock')
    rails(f,parts,(-w,a,z),(w,a,z),12)
    segment('水面 · 荷叶与小涟漪')
    if art.mid:
        for j in range(27):
            x=sin(2.331*j)*8.187
            v=a+.721+(j%7)*.381
            t=z-.343+.008*(j%5)
            rr=.19+.099*sin(j*.751)
            f.ball(x,v,t,rr,.837*rr,.021,'leaf',12,4)
            if j%6==0:
                f.line((x,v,t),(x-.023,v,t+.194),.016,'jade')
                for i in range(7):
                    u=tau*i/7
                    f.ball(x-.023+.039*cos(u),v+.039*sin(u),t+.185,.032,.031,.067,'pearl' if i%2 else 'rose')
            if j%5==0:
                r=.347
                for i in range(12):
                    s=tau*i/17
                    f.line((x+r*cos(s),v+r*sin(s),z-.348),(x+r*cos(s+tau/17),v+r*sin(s+tau/17),z-.348),.009,'ripples',4)
    plan('moon',parts,[[0,5.529,20.78,6.024,0,z-.28]],walks)

entry=4.789
def gate():
    material('pale','cfc6b3')
    f=Facade(0,0);parts=[];walks=[];heads=[];z=entry
    segment('山门 · 三通道牌楼和花岗石墩')
    pad(f,walks,-10.376,10.376,-3.621,1.927,z,-.416)
    for s in [-1,1]:
        for q in [0,1]:
            x=(3.084+4.247*q)*s
            h=z+(5.823 if not q else 4.419)
            f.block(x,0,z+.224,1.593,2.253,.478,'rock')
            f.block(x,0,z+.599,1.411,2.018,.326,'taupe')
            f.block(x,0,z+.822,1.489,2.112,.124,'stone')
            for t in [-1,1]:
                u=x+.02*s;v=t*.482
                if not q and t>0:coiled(f,u,v,z+.848,h-.698,.253,s)
                else:stonepost(f,u,v,z+.866,h-.693,.251)
                g=Facade(0,v)
                art.bracket(g,x,h-.593,.741)
            f.block(x,0,(z+h)*.5,.825,.532,h-z,'red')
            f.block(x,0,h-.241,1.416,1.926,.479,'cedar')
            parts.append([x,0,1.561,2.214,0,h])
        u=s*5.192
        for a in [0,pi]:
            g=Facade(a,.52,0,u)
            art.frieze(g,4.393,z+3.563)
            g.block(0,0,z+3.995,4.35,.36,.494,'red')
            for x in [-1,0,1]:
                blossom(g,x,.192,z+3.986,.159,'gold')
                art.bracket(g,x*1.378,z+4.421,.488)
            art.lantern(g,0,z+3.066,.637)
        with section_at(('东' if s>0 else '西')+'掖门 · 燕尾',s*5.912,0):
            hip(5.284,3.566,z+4.408,1.152,3.174,1.377,.68,.644,'roof')
        heads.append([u,0,4.252,3.523,0,z+5.759])
        f.block(s*8.404,0,z+1.109,1.557,.784,2.181,'rose')
        f.block(s*8.404,0,z+2.242,1.701,1.081,.127,'bluegrey')
        parts.append([s*8.404,0,1.618,.837,0,z+2.294])
    segment('虎岫禅寺 · 鎏金横匾与正门斗拱')
    f.block(0,0,z+4.855,6.245,1.308,1.926,'red')
    for a in [0,pi]:
        g=Facade(a,.681)
        art.frieze(g,6.263,z+4.081)
        g.block(0,0,z+5.587,6.487,.427,.326,'cedar')
        for x in range(-3,4):art.bracket(g,x,z+5.731,.456)
        g.block(0,.153,z+4.967,4.674,.216,1.333,'brass')
        g.block(0,.274,z+4.967,4.516,.074,1.196,'liver')
        art.lettering(g,'虎岫禅寺',0,.327,z+4.973,4.014,.931,'gold')
        for s in [-1,1]:
            art.lantern(g,s*2.256,z+3.392,.859)
            blossom(g,s*2.609,.188,z+4.898,.238,'gold')
    hip(7.821,4.528,z+5.821,1.774,4.563,2.11,.824,.813,'roof')
    heads.append([0,0,6.37,4.129,0,z+8.316])
    segment('山门石磴 · 顺山势落至公路')
    incline(f,walks,10.944,1.927,8.219,z,.116,.0398,26)
    for s in [-1,1]:
        u=s*5.452
        rails(f,parts,(u,1.958,z),(u,8.194,.116+u*.0398),6,.181)
        rails(f,parts,(u,1.79,z),(s*10.173,1.79,z),2)
    plan('gate',parts,heads,walks)

def road(k):
    if k=='banks':banks();return '虎岫禅寺环池石岸'
    if k=='shelter':shelter();return '虎岫禅寺山门路亭'
    if k=='lotus':release();return '虎岫禅寺放生池'
    if k=='groves':trees();return '虎岫禅寺两厢山园'
    if k=='watch':watch();return '虎岫禅寺帝爷殿'
    raise KeyError(k)

def banks():
    f=Facade(0,0);parts=[];walks=[]
    segment('半月池两翼 · 观水平台')
    for s in [-1,1]:
        p,q=(13.615,43.362) if s==1 else (-50.406,-13.615)
        stair(f,walks,(p+q)*.5,q-p,29.156,31.553,lower,moon,8)
        pad(f,walks,p,q,31.552,39.073,moon-.011,1.78)
        x=43.167 if s>0 else -50.223
        rails(f,parts,(x,31.64,moon),(x,38.882,moon),4)
        rails(f,parts,(x,38.907,moon),(35.117*s,38.907,moon),int(abs(x-35.117*s)/2))
        rails(f,parts,(s*13.814,26.746,lower),(s*13.814,29.149,lower),1)
        rails(f,parts,(s*13.806,29.179,lower),(s*13.806,31.385,moon),1)
    segment('山门路亭前 · 十一级宽磴')
    for u,w in [(0,9.052),(9.041,8.998),(-9.041,8.998),(24.311,21.477),(-24.311,21.477)]:
        stair(f,walks,u,w,39.056,42.483,moon-.014,entry,11)
    for x in [-34.964,-13.512,-4.49,4.49,13.512,34.964]:
        rails(f,parts,(x,39.118,moon),(x,42.378,entry),2)
    pad(f,walks,-35.016,-10.362,42.48,46.957,entry-.013,-.31)
    pad(f,walks,10.357,35.022,42.48,48.023,entry-.013,-.285)
    rails(f,parts,(-34.912,46.832,entry),(-10.396,46.832,entry),12)
    rails(f,parts,(10.516,47.896,entry),(15.921,47.896,entry),3)
    rails(f,parts,(26.079,47.896,entry),(34.908,47.896,entry),4)
    for s in [-1,1]:
        rails(f,parts,(34.871*s,42.597,entry),(34.871*s,47.797 if s>0 else 46.861,entry),3)
    plan('banks',parts,[],walks)

def shelter():
    f=Facade(0,0);z=entry+.138;h=z+3.488;parts=[];walks=[]
    segment('路亭 · 石柱、绣墩和双排坐槛')
    pad(f,walks,-4.436,4.436,-2.009,2.019,z,entry-.564)
    for s in [-1,1]:
        for u in [-3.914,3.914,-1.691,1.691]:
            v=1.519*s
            stonepost(f,u,v,z,h-.484,.142)
            parts.append([u,v,.371,.379,0,h])
            art.bracket(Facade(0,v),u,h-.39,.501)
            f.block(u,0,h-.19,.245,3.919,.214,'cedar')
        g=Facade(0,s*1.52)
        art.frieze(g,8.425,h-.487)
        f.block(0,s*1.52,h-.111,8.658,.292,.217,'red')
        u=s*3.914
        for q in [-1,1]:
            f.block(u,q*.786,z+.226,.425,.213,.436,'bluegrey')
            x=2.754*s
            f.block(x,q*1.448,z+.419,1.973,.524,.148,'stone')
            f.block(x,q*1.549,z+.834,1.977,.113,.124,'rock')
            parts.append([x,q*1.482,2.169,.512,0,z+.871])
            for i in [-1,1]:
                f.block(x+i*.68,q*1.439,z+.23,.212,.296,.438,'rock')
        f.block(u,0,z+.463,.597,3.042,.143,'taupe')
        f.block(u,0,z+.828,.157,3.036,.124,'stone')
        parts.append([u,0,.466,3.021,0,z+.881])
        art.lantern(Facade(0,1.429),u*.711,h-1.084,.631)
    segment('路亭 · 彩椽与飞檐')
    for j in range(-9,10):
        for s in [-1,1]:f.beam((j*.433,0,h+.823),(j*.433,2.33*s,h-.218),.084,'wood')
    hip(9.481,4.883,h,1.458,6.164,1.946,.691,.782)
    plan('shelter',parts,[[0,0,9,4.474,0,h+2.114]],walks)

def release():
    f=Facade(0,0);z=2.539;parts=[];walks=[]
    material('deepwater','395c60',.181,.297)
    material('surface','608381',.255,.252)
    segment('山门前放生池 · 东侧双磴与石板池岸')
    stair(f,walks,0,10.112,-7.866,-4.13,entry-.014,z,13)
    for s in [-1,1]:
        x=s*5.011
        rails(f,parts,(x,-7.865,entry-.014),(x,-4.211,z),3)
        x=s*10.276
        rails(f,parts,(x,-3.953,z),(x,4.482,z),5)
        rails(f,parts,(x,4.489,z),(s*4.196,4.489,z),3)
    incline(f,walks,8.332,4.587,9.135,z,-.131,.0685,15)
    for s in [-1,1]:
        u=s*4.128
        rails(f,parts,(u,4.658,z),(u,9.108,-.131+u*.0685),3)
    pad(f,walks,-10.446,10.446,-4.137,-1.919,z,-.614)
    pad(f,walks,-10.446,10.446,2.069,4.592,z,-.616)
    for s in [-1,1]:pad(f,walks,s*8.866-1.579,s*8.866+1.579,-1.927,2.075,z,-.619)
    segment('水榭石栏 · 镜面小池和石雕莲花')
    f.block(0,.078,z-1.551,14.729,4.087,2.364,'rock')
    f.block(0,.078,z-.351,14.704,4.088,.179,'deepwater')
    parts.append([0,.078,14.651,3.986,0,z+.341])
    for s in [-1,1]:
        x=7.281*s;v=.075+s*1.981
        rails(f,parts,(-7.284,v,z),(7.284,v,z),9)
        rails(f,parts,(x,-1.875,z),(x,2.031,z),2)
        f.block(0,v,z+.106,14.619,.212,.243,'rock')
        f.block(x,.078,z+.106,.212,3.946,.243,'rock')
    lathe(0,0,[(z-.285,.723),(z-.113,.892),(z+.014,.711),(z+.236,.443),(z+.518,.627),(z+.667,.818)],'taupe',14)
    for j in range(12):
        a=tau*j/12
        f.line((.281*cos(a),.281*sin(a),z+.46),(.794*cos(a),.794*sin(a),z+.946),.169,'stone',8,.054)
        f.line((.137*cos(a),.137*sin(a),z+.526),(.422*cos(a),.422*sin(a),z+1.123),.142,'salt',7,.043)
    f.ball(0,0,z+.94,.291,.291,.336,'pearl',12,7)
    if art.mid:
        for i in range(52):
            x=6.74*sin(i*2.541)
            v=1.776*sin(11.337*i)
            if abs(x)<1:continue
            f.line((x,v,z-.249),(x+.128+.163*abs(sin(i)),v+.025,z-.251),.017,'surface')
    plan('lotus',parts,[],walks)

def trees():
    from mountqingyuan import boulder
    material('needles','3c5b45');material('tips','678551')
    material('pine','715645')
    f=Facade(0,0);parts=[];z=moon
    for s in [-1,1]:
        segment(('东' if s==1 else '西')+'厢山园 · 石坛和松林')
        for j in range(3):
            x=s*(20.842+9.431*j);v=34.232+1.071*cos(3.116*j)
            t=1.117+.191*sin(j*7.179+s*.77)
            lathe(x,-v,[(z-.065,1.455),(z+.336,1.488),(z+.384,1.536),(z+.461,1.459),(z+.468,1.192),(z+.284,1.146)],'taupe',12)
            g=Small(.724*j+.493*s,x,v,z+.31,t)
            spine=[(0,0,0),(-.169,.046,1.391),(.229,-.174,2.658),(.473,.12,3.622),(.119,.021,4.947)]
            for i,(p,q) in enumerate(zip(spine,spine[1:])):
                g.line(p,q,.208-.033*i,'pine',8,.174-.034*i)
                if i==0:continue
                for r in range(3):
                    a=tau*r/3+i*2.881+j*.482
                    dx=cos(a);dy=sin(a)
                    d=(4.737-i)*.638
                    q=(p[0]+d*dx,p[1]+d*dy,p[2]+.487+.281*sin(a))
                    m=(p[0]+.672*d*dx,p[1]+.672*d*dy,p[2]+.163)
                    g.line(p,m,.113,'pine',6,.081)
                    g.line(m,q,.081,'pine',6,.047)
                    g.ball(*q,1.069,.981,.429,'needles',8,4)
                    if art.mid:
                        for a in range(4):
                            h=q[2]+.207+.146*sin(j+a)
                            g.ball(q[0]+.593*cos(1.57*a),q[1]+.564*sin(1.57*a),h,.548,.581,.281,'tips' if a%2 else 'needles',8,4)
            g.ball(.187,.019,4.907,1.284,1.249,.622,'tips',10,6)
            for i in range(3):
                a=tau*i/3
                boulder(f,x+.806*cos(a),v+.792*sin(a),z+.441,.398,.323,.261,'rock',3*i+j)
            parts.append([x,v,2.686,2.688,0,z+5.413*t])
    plan('groves',parts,[])

def watch():
    f=Facade(0,0);parts=[];walks=[];w=12.788;d=10.09;z=summit;h=z+4.613
    shrineframe(f,parts,walks,w,d,z,h,'帝爷殿')
    stair(f,walks,0,5.488,d*.5,d*.5+2.047,z,highwalk,6)
    segment('后山东殿 · 筒瓦曲脊与临崖月台')
    gable(w+1.101,d+1.63,h,2.699,.861,True)
    pad(f,walks,-11.907,10.438,-5.609,5.036,highwalk-.031,13.672,False)
    pad(f,walks,-11.907,10.438,5.037,10.236,highwalk-.017,12.743)
    rails(f,parts,(-11.711,10.09,highwalk),(10.267,10.09,highwalk),11)
    rails(f,parts,(10.263,-5.433,highwalk),(10.263,10.056,highwalk),7)
    mottled(Facade(0,10.235,0,-.713),22.303,.018,floor-.061,highwalk-.148)
    segment('帝爷殿 · 乌金立像和云纹屏')
    f.block(0,-2.461,z+.243,3.539,2.912,.553,'cedar')
    f.block(0,-2.46,z+.564,3.704,3.016,.155,'brass')
    g=Small(0,0,-2.379,z+.637,1.247)
    standing(g,'dusk','oldgold',-1,True,2)
    g.line((-.558,.467,1.473),(-.558,.467,2.412),.084,'steel',4,.069)
    g.line((-.558,.467,2.411),(-.558,.467,2.685),.071,'pearl',4,.002)
    g.block(-.558,.467,1.498,.404,.084,.075,'brass')
    f.line((0,-3.941,z+2.868),(0,-3.809,z+2.868),1.317,'red',24)
    f.line((0,-3.843,z+2.868),(0,-3.782,z+2.868),1.209,'oldgold',24)
    parts.append([0,-2.466,3.764,3.086,0,h-.488])
    for s in [-1,1]:
        for j in range(3):
            x=s*(2.31+j*1.081)
            f.block(x,-3.899,z+2.077,1.076,.217,3.939,'teal' if j%2 else 'indigo')
            f.block(x+.477,-3.714,z+2.062,.048,.184,3.911,'brass')
            if art.mid:
                for i in range(4):
                    blossom(f,x,-3.731,z+.942+i*.689,.166,'brass' if (j+i)%2 else 'steel')
        art.lantern(Facade(0,-1.777),s*2.981,h-1.693,1.104)
    altar(f,parts,3.612,.441,z,.963)
    plan('watch',parts,[[0,0,w,d,0,h+3.621]],walks)
