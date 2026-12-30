"""Huang family shrine, behind the east corridor at Kaiyuan. Floor
levels are continuous through the four halls and three light wells."""
from craft import *
import ornament as art
from harbours import place_plan,ringwindow
from shisun import palette,stonepost,pave,plate,timber_frame,icon,censer
from halls import gable,hip
from xiyue import steps
from xiangfeng import brick,jar,carved_canopy
from ziyun import bench

anchor=[-536.361,-288.009]
floor=.342;w=7.22

def shrine(key,level):
    palette(level)
    for m,c in [('pink','d7704f'),('cobalt','3e6564'),('lightstone','c9c6bb'),('basalt','434a46'),('sandstone','c4b7a6'),('rosewood','663132'),('ebony','35241d'),('pith','d2a06c'),('darkpine','2b4733'),('pinegreen','3e643e'),('leaflight','587741'),('needles','527455')]:
        material(m,c,.77)
    if key=='gate':gate();return '开元寺檀樾祠门厅'
    return more(key)

def rooms(key,d,h,rise,axes,style=0):
    f=Facade(0,0);parts=[];walks=[[0,-d*.5-.018,d*.5+.017,w,floor,floor]]
    e=d*.5-.442
    segment('砖石混砌 · 墙基和地袱')
    pave(f,w,d,0,floor)
    for t in [-1,1]:
        x=t*3.439
        parts.append([x,0,.361,d,0,h])
        f.block(x,0,(h+floor-.066)*.5,.338,d,h-floor-.033,'clay')
        f.block(x,0,.917,.394,d,1.181,'taupe')
        f.block(x,0,1.529,.459,d,.149,'stone')
        g=Facade(t*pi/2,3.611)
        brick(g,d-.056,(h+1.588)*.5,h-1.596)
        for j in range(4):
            u=d*((j+.5)/4-.5)
            g.block(u,.008,.891,d*.25-.028,.122,1.016,'stone' if j%2 else 'rock')
        g=Facade(-t*pi/2,-3.262)
        g.block(0,.058,(1.61+h)*.5,d-.046,.196,h-1.634,'lime')
        if style!=1:
            g.block(0,.087,2.607,d*.697,.213,1.888,'red')
            art.lattice(Facade(-t*pi/2,-3.032),0,2.618,d*.626,1.699,6)
        else:
            g.block(0,.139,3.914,d-.342,.217,.231,'cedar')
        g.block(0,.137,1.52,d-.063,.283,.103,'salt')
        if art.mid:
            for j in range(7):
                u=d*((j+.5)/7-.5)
                g.block(u,.081,.914,d/7-.028,.146,.911,'rock' if j%2 else 'stone')
    segment('木屋架 · 桁檩与卷草雀替')
    for x in axes:
        f.block(x,0,h-.299,.273,d-.082,.292,'wood')
        f.block(x,0,h-.091,.244,d+.169,.175,'red')
        for y in [-e,e]:
            stonepost(f,x,y,floor,h-.72,.164)
            parts.append([x,y,.431,.438,0,h-.362])
            if art.mid:
                f.beam((x,y,h-1.18),(x,y*.535,h-.324),.133,'timber')
                f.block(x,y*.56,h+.181,.234,.215,.481,'wood')
        f.block(x,0,h+.541,.208,e*1.412,.214,'cedar')
        f.block(x,0,h+.746,.239,.233,.427,'timber')
    for y in [-e,e]:
        timber_frame(f,2,6.428,h,y,axes)
    if art.mid:
        f.block(0,0,h+.942,6.776,.227,.207,'red')
        for t in [-1,1]:
            f.block(0,t*e*.526,h+.41,6.956,.221,.211,'wood')
    gable(w+.738,d+1.275,h,rise,.537,style==2)
    return f,parts,walks,e

def plan(key,parts,walks,d,h):
    place_plan('tanyue-'+key,parts,[[0,0,w+.746,d+1.288,0,h]],walks,anchor)

def gate():
    d=4.39
    f,parts,walks,e=rooms('gate',d,4.489,1.387,[-3.101,-1.354,1.354,3.101])
    segment('门额、槛窗和红漆板门')
    steps(f,0,5.347,d*.5,3.236,floor,.005,2)
    walks.append([0,d*.5-.011,3.244,5.372,floor,.006])
    for t in [-1,1]:
        x=t*2.226
        f.block(x,.441,2.163,1.936,.403,3.681,'wall')
        parts.append([x,.444,1.916,.417,0,4.13])
        f.block(x,.461,.929,1.983,.449,1.186,'taupe')
        g=Facade(0,.634)
        brick(g,1.868,2.631,2.213,x)
        ringwindow(g,x,2.549,.669)
        g.block(x,.044,1.418,1.822,.201,.117,'salt')
        g.block(x,.077,1.021,1.413,.176,.611,'rock')
        g.block(x,.181,1.021,1.322,.054,.529,'stone')
        x=t*1.192
        f.block(x,.019,1.849,.16,1.274,3.047,'carmine')
        parts.append([x,.023,.167,1.283,0,3.36])
        f.block(x,.644,1.829,.271,.313,3.006,'cedar')
        f.block(1.372*t,.873,1.873,.273,.184,2.711,'stone')
        if art.mid:
            art.lettering(Facade(0,.969),'同科文武魁天下' if t==1 else '奕世桑莲溯祖风',t*1.372,0,1.892,.233,2.442,'ink',True)
        if art.mid:
            for j in range(5):
                for k in range(5):
                    f.ball(x-.086*t,.502-j*.249,.673+.573*k,.04,.044,.046,'oldgold',7,4)
        art.lantern(Facade(0,e+.239),t*2.189,3.483,.629)
    plate(Facade(0,e+.106),2.682,'檀樾祠',3.354)
    plan('gate',parts,walks,d,6.127)

def more(key):
    if key=='yard':courtyard();return '开元寺檀樾祠双桧庭'
    return halls(key)

def cypress(cx,y,top,s,a0,seed):
    from random import Random
    gen=Random(seed)
    def at(a,r,h):
        return V((cx+cos(a)*r*s,y+sin(a)*r*s,top+h*s))
    lathe(cx,y,[(.143,.912),(.426,.933),(.493,.869)],'rock',12)
    lathe(cx,y,[(.481,.744),(.504,.749)],'mould',12)
    branch=[at(a0+.97*i,.182*sin(i*.311),i*.71) for i in range(12)]
    for j in range(11):
        r=.261-.018*j
        tube(branch[j],branch[j+1],r,'cedar',9 if art.mid else 6,r-.012)
        if art.high:
            for k in range(6):
                a0a=k*tau/6+j*.174
                u=V((r*cos(a0a),r*sin(a0a),0))
                tube(branch[j]+u,branch[j+1]+u*.938,.021,'wood',5,.016)
    for j in range(21):
        a=a0+j*2.3947
        r=gen.uniform(.846,1.234)*(1-.741*(j/21)**3)
        h=2.861+j*.234+gen.uniform(-.131,.15)
        tip=at(a,r,h)
        mid=at(a+.15,r*.564,h-.328)
        tube(branch[round((h-1.035)/.71)],mid,.107-.0024*j,'timber',7,.067)
        tube(mid,tip,.069,'cedar',6,.039)
        m=['darkpine','pinegreen','needles','leaflight','pinegreen'][j%5]
        if art.mid or j%2==0:oval(tip,(r*.795*s,.737*s,.881*s),m,8 if art.mid else 5,6 if art.mid else 3,a)
        if art.mid:
            for k in [-1,1]:
                q=at(a+k*.339,r*.918,h+.383)
                tube(mid,q,.046,'cedar',6,.022)
                oval(q,(.523*s,.455*s,.657*s),m,7,5,a)
        if art.high:
            for k in range(6):
                u=a+(k-2.5)*.207
                q=at(u,r+.419,h+.187+.327*cos(k*6.73))
                tube(tip,q,.021,'wood',5,.006)
                oval(q,(.263,.18,.443),['pinegreen','leaflight','needles'][k%3],6,4,u)
                for j0 in range(6):
                    t=u+1.047*j0
                    v=q+V((.17*cos(t),.159*sin(t),.267))
                    tube(q,v,.039,m,4,.002)
    oval(at(a0,.013,7.781),(.493*s,.427*s,.793*s),'leaflight',8,5,a0)

def stone_yard(f,d,parts):
    pave(f,w,d,0,.257)
    for x in (-3.434,3.434):
        f.block(x,0,1.586,.366,d,2.733,'wall')
        f.block(x,0,.758,.407,d,1.053,'stone')
        f.block(x,0,2.949,.565,d,.173,'taupe')
        f.block(x,0,3.083,.688,d,.137,'tile')
        for t in [-1,1]:
            f.block(x+.15*t,0,3.224,.361,d,.119,'roof')
        parts.append([x,0,.382,d,0,3.25])
        if art.mid:
            for j in range(round(d/.203)):
                v=-d*.5+(j+.5)*d/round(d/.203)
                for u in [-.341,.341]:
                    f.line((x,v,3.371),(x+u,v,3.153),.066,'tile',6)

def courtyard():
    parts=[]
    segment('明堂 · 石埕和红色院墙')
    f=Facade(0,0);stone_yard(f,7.02,parts)
    for i in [-1,1]:
        segment(('东' if i>0 else '西')+'桧柏 · 曲干和针叶')
        x=i*2.039
        cypress(x,.06,.491,.892 if i>0 else .946,.412+i*.94,3475+i*19)
        parts.append([x,-.06,1.684,1.692,0,6.446])
    place_plan('tanyue-yard',parts,[],[[0,-3.518,3.518,7.23,.257,.257]],anchor)

def halls(key):
    if key=='front':founder();return '开元寺檀樾祠前厅'
    return passing(key)

def table(f,x,v,w,d,z):
    f.block(x,v,z+.874,w,d,.124,'rosewood')
    f.block(x,v,z+.786,w-.096,d-.064,.086,'oldgold')
    for t in [-1,1]:
        f.block(x,v+t*(d*.5-.119),z+.662,w-.158,.074,.239,'cedar')
        for k in [-1,1]:
            u=x+t*(w*.5-.143);y=v+k*(d*.5-.131)
            f.block(u,y,z+.389,.129,.133,.792,'rosewood')
            f.block(u,y,z+.139,.153,.153,.117,'wood')
            f.beam((u,y,z+.357),(u-t*.231,y,z+.693),.081,'cedar')
    return [x,v,w,d,0,z+.964]

def elder(g):
    segment('守恭公木雕 · 袍褶、官帽和须髯')
    g.block(0,-.183,.397,.884,.629,.632,'rosewood')
    g.block(0,-.386,.834,.948,.172,1.546,'cedar')
    g.block(0,-.293,.99,.827,.11,1.143,'oldgold')
    for s in [-1,1]:
        g.block(.437*s,.016,.454,.116,.186,.863,'wood')
        g.block(.437*s,-.089,.88,.126,.611,.11,'amber')
        g.ball(.438*s,.211,.875,.101,.099,.109,'oldgold')
        g.ball(.208*s,.223,.558,.219,.267,.182,'russet')
        g.line((.208*s,.314,.569),(.197*s,.386,.125),.165,'russet',9,.18)
        g.ball(.201*s,.48,.131,.132,.231,.105,'ebony')
    profile=[(.338,.318,.181),(.526,.422,.376),(.708,.329,.329),(.872,.273,.218),(1.103,.319,.198),(1.201,.297,.163),(1.281,.194,.137),(1.301,.097,.111)]
    n=20 if art.high else 12 if art.mid else 7
    def p(a,pr):
        z,w,d=pr
        return g((w+.013*sin(8*a))*cos(a),.022+(d+.019*cos(8*a))*sin(a),z)
    panel([[p(tau*j/n,pr) for j in range(n+1)] for pr in profile],'russet',True)
    g.line((0,.069,1.179),(0,.079,1.462),.106,'tan',10)
    g.ball(0,.075,1.493,.196,.192,.244,'tan',14,8)
    g.ball(0,.06,1.681,.217,.21,.135,'ebony',12,6)
    g.block(0,.08,1.692,.444,.43,.063,'cedar')
    g.block(0,-.043,1.811,.367,.196,.171,'ebony')
    for t in [-1,1]:
        g.line((.196*t,-.004,1.706),(.431*t,.042,1.751),.039,'ebony',7,.059)
        g.ball(t*.182,.069,1.465,.043,.052,.079,'pith')
        g.line((t*.251,.057,1.094),(t*.358,.213,.807),.152,'russet',10,.139)
        g.line((t*.358,.211,.807),(t*.277,.319,.741),.146,'carmine',10,.116)
        g.ball(.272*t,.39,.752,.093,.114,.077,'tan',9,6)
        if art.mid:
            g.line((.073*t,.231,1.494),(.118*t,.193,1.501),.012,'ebony',6)
            g.line((.028*t,.247,1.551),(.123*t,.221,1.568),.016,'cedar',6,.011)
            for j in range(4):
                x=t*(.032+j*.026)
                g.line((x,.219,1.388),(x*1.111,.248,1.227),.039,'cedar',7)
                g.line((x*1.111,.248,1.227),(x*.423,.306,1.011+.041*j),.041,'wood',7,.006)
                g.line((t*(.209+.034*j),.438,.78),(t*(.198+.037*j),.489,.726),.019,'pith',6)
            for j in range(3):
                g.line((t*(.371-.043*j),.253,.972),(t*(.391-.061*j),.298,.834),.014,'amber',6)
            g.line((t*.111,.212,1.247),(-t*.183,.252,.887),.02,'oldgold',6)
    g.ball(0,.263,1.459,.041,.043,.053,'pith',7,5)
    g.ball(0,.294,1.692,.036,.031,.038,'amber')

def attendant(g,s):
    g.line((0,0,.072),(0,.013,.696),.167,'cedar',9,.128)
    g.line((0,-.011,.181),(0,0,.812),.186,'red' if s==1 else 'jade',10,.102)
    g.ball(0,0,.91,.109,.097,.131,'pith',9,6)
    g.ball(0,-.03,.987,.118,.099,.087,'ebony')
    for t in [-1,1]:
        g.ball(t*.086,0,1.027,.059,.062,.062,'ebony')
        g.ball(t*.039,.096,.933,.009,.007,.011,'ink')
        g.line((t*.106,.016,.662),(t*.175,.063,.447),.073,'russet',8)
        g.line((t*.175,.063,.447),(t*.036,.167,.581),.071,'carmine',7,.053)
        g.ball(t*.036,.181,.594,.037,.035,.052,'pith')
        g.ball(t*.091,.083,.062,.071,.116,.057,'ink')
    if s==1:
        g.line((0,.199,.557),(0,.203,.963),.031,'amber',8)
        g.ball(0,.204,.963,.076,.047,.084,'gold')
    else:
        g.block(0,.206,.647,.289,.176,.077,'oldgold')
        g.block(0,.21,.692,.228,.148,.03,'cream')

def founder():
    d=7.43
    axes=[-3.072,-1.612,1.612,3.072]
    f,parts,walks,e=rooms('front',d,5.281,1.663,axes,2)
    segment('木座背屏和两侧榜额')
    f.block(0,-3.409,2.877,3.376,.454,4.977,'wall')
    f.block(0,-3.371,1.097,3.457,.532,1.526,'taupe')
    parts.append([0,-3.38,3.427,.524,0,5.32])
    f.block(0,-3.124,2.532,3.219,.209,3.425,'cedar')
    f.block(0,-2.988,2.586,2.943,.112,3.369,'rosewood')
    f.block(0,-2.189,.801,3.209,1.911,.979,'cedar')
    f.block(0,-2.189,1.304,3.33,1.951,.174,'amber')
    parts.append([0,-2.189,3.331,1.951,0,4.107])
    elder(Facade(0,-2.232,1.393))
    for s in [-1,1]:
        attendant(Facade(0,-1.96,1.393,x=s*1.038),s)
        art.lantern(Facade(0,-.894),s*1.342,3.856,.539)
        x=1.625*s
        f.block(x,e+.212,2.069,.262,.099,2.754,'taupe')
        if art.mid:
            for i in range(13):
                z=.949+.189*i
                f.block(x,e+.269,z,.021,.029,.119,'bluegrey')
                for j in [-1,1]:
                    f.beam((x-.046,e+.279,z-j*.035),(x+.043,e+.281,z+j*.012),.013,'slate')
        g=Facade(-s*pi/2,-2.902)
        for j,t in enumerate(['状元','榜眼','探花']):
            art.plaque(g,t,(j-1)*2.037,4.082,1.748,.749,'board','gold')
    plate(Facade(0,-1.184),3.16,'世受天恩',3.947)
    segment('雕花长案 · 香炉与青花瓶')
    parts.append(table(f,0,-.488,2.681,.833,floor))
    censer(f,0,-.458,floor+.949,.706)
    for s in [-1,1]:jar(f,.927*s,-.452,floor+.943,.161,'marble')
    plan('front',parts,walks,d,7.293)

def recess(f,parts,walks,d,length):
    segment('天井 · 寿石与落水槽')
    v=(d+length)*.5
    items=[]
    stone_yard(Facade(0,v),length,items)
    for p in items:
        p[1]+=v
        parts.append(p)
    walks.append([0,d*.5-.011,d*.5+length+.017,w,.257,.257])
    for t in [-1,1]:
        y=v+t*(length*.5-.239)
        f.block(0,y,.279,w-.656,.119,.057,'slate')
        if art.mid:
            for k in range(21):f.block((k-10)*.311,y,.299,.037,.131,.029,'stone')

def passing(key):
    if key=='middle':greeting();return '开元寺檀樾祠过堂'
    if key=='rear':ancestors();return '开元寺檀樾祠后厅'
    raise KeyError(key)

def armchair(g):
    for t in [-1,1]:
        for q in [-1,1]:
            x=.269*t;v=.26*q
            g.block(x,v,.234,.068,.062,.493,'cedar')
            g.block(x,v,.129,.077,.079,.071,'pith')
            if q<0:
                g.line((x,v,.406),(x,-.333,1.091),.038,'wood',9)
            else:g.block(x*.941,v,.607,.055,.059,.296,'rosewood')
        g.line((t*.254,.329,.751),(t*.269,-.309,.765),.047,'rosewood',9)
        g.block(0,t*.267,.366,.567,.049,.114,'wood')
        g.block(t*.267,0,.211,.059,.548,.061,'cedar')
    g.block(0,0,.482,.673,.642,.086,'rosewood')
    g.block(0,0,.532,.565,.556,.028,'wood')
    g.line((-.36,-.328,1.108),(.36,-.328,1.108),.053,'rosewood',10)
    g.block(0,-.278,.821,.187,.064,.537,'wood')
    g.block(0,-.237,.893,.138,.032,.184,'amber')

def scroll(g,x,z,i):
    w=1.113;h=1.891
    g.block(x,.161,z,w,.061,h,'jade' if i%2 else 'timber')
    g.block(x,.197,z,w-.116,.027,h-.177,'cream')
    for t in [-1,1]:
        g.line((x-.622,.172,z+t*.951),(x+.622,.172,z+t*.951),.043,'ink',9)
        g.line((x+.358*t,.16,z+.96),(x,.138,z+1.14),.009,'cedar',6)
    if not art.mid:return
    for j in range(5):
        u=x+(2-j)*.177
        for k in range(9 if j<4 else 6):
            y=z+.706-.162*k
            for t in [-1,1]:
                a=(k+j*2+i+t+3)%5
                g.beam((u-.056,.218,y-.012*a),(u+.051,.219,y+.064-.017*a),.014,'cedar')
                g.beam((u+.019*t,.221,y+.041),(u+.045*t,.22,y-.053),.014,'ink')
    g.block(x-.36,.229,z-.376,.124,.019,.123,'carmine')
    g.block(x-.344,.231,z-.556,.131,.021,.142,'carmine')

def greeting():
    d=5.82
    f,parts,walks,e=rooms('middle',d,4.733,1.411,[-3.08,-1.927,1.927,3.08],1)
    recess(f,parts,walks,d,2.08)
    for t in [-1,1]:
        segment(('东' if t>0 else '西')+'客席 · 两椅一几和茶具')
        g=Facade(-t*pi/2,0)
        for j in [-1,1]:
            armchair(Facade(-t*pi/2,-2.367,floor,0,j*1.033))
            parts.append([t*2.367,-j*1.033,.707,.716,0,floor+1.167])
        table(g,0,-2.281,1.017,.759,floor)
        parts.append([t*2.281,0,.783,1.039,0,floor+1.249])
        jar(g,0,-2.277,floor+.941,.092,'cream')
        for x in [-.312,.312]:
            g.line((x,-2.095,floor+.947),(x,-2.095,floor+.964),.132,'marble',12)
            g.line((x,-2.095,floor+.966),(x,-2.095,floor+1.047),.052,'salt',12,.079)
            g.line((x,-2.095,floor+1.048),(x,-2.095,floor+1.052),.061,'cedar',12)
        segment(('东' if t>0 else '西')+'墙 · 装裱诗轴和轴头')
        g=Facade(-t*pi/2,-3.091)
        for k in range(3):scroll(g,(k-1)*1.551,2.684,k+(1 if t>0 else 0))
        art.lantern(Facade(0,1.63),2.522*t,3.832,.587)
    plan('middle',parts,walks,d,6.499)

def board(g,x,z,s):
    def slab(h,a,w,d,m):g.block(x,0,z+h*s,w*s,d*s,a*s,m)
    slab(.066,.134,.471,.324,'rosewood')
    slab(.158,.058,.422,.273,'gold')
    slab(.233,.132,.38,.223,'cedar')
    slab(.718,.944,.326,.174,'red')
    slab(1.183,.141,.413,.251,'oldgold')
    g.block(x,.098*s,z+.722*s,.236*s,.057*s,.803*s,'pith')
    g.block(x,.127*s,z+.722*s,.195*s,.024*s,.764*s,'board')
    if art.mid:
        for j in range(7):
            y=z+(.424+.098*j)*s
            g.block(x,.142*s,y,.053*s,.023*s,.048*s,'amber')
            if art.high:g.beam((x-.037*s,.154*s,y-.018*s),(x+.038*s,.154*s,y+.021*s),.013*s,'gold')
        for j in [-1,1]:
            g.line((x+.181*j*s,.036*s,z+.237*s),(x+j*.181*s,.034*s,z+1.144*s),.013*s,'gold')
            g.ball(x+j*.198*s,.041*s,z+1.197*s,.046*s,.049*s,.054*s,'red')
        g.ball(x,.034*s,z+1.283*s,.091*s,.076*s,.101*s,'gold')

def ancestors():
    d=7.8
    f,parts,walks,e=rooms('rear',d,5.113,1.623,[-3.061,-1.781,1.781,3.061],2)
    recess(f,parts,walks,d,1.9)
    segment('后厅 · 升龛、隔扇和罩顶')
    f.block(0,-3.699,2.717,w,.392,4.82,'wall')
    f.block(0,-3.69,.98,w+.022,.463,1.278,'stone')
    parts.append([0,-3.696,w,.431,0,5.216])
    f.block(0,-3.336,2.856,5.877,.376,3.947,'cedar')
    f.block(0,-3.119,2.769,5.61,.145,3.757,'red')
    f.block(0,-2.319,.829,5.669,2.083,1.033,'rosewood')
    f.block(0,-2.315,1.397,5.817,2.166,.169,'oldgold')
    parts.append([0,-2.313,5.83,2.174,0,4.871])
    f.block(0,-2.697,1.742,5.283,.861,.572,'wood')
    f.block(0,-2.693,2.039,5.359,.902,.073,'amber')
    for t in [-1,1]:
        g=Facade(0,-1.252)
        g.block(t*1.442,.086,.886,2.237,.233,.694,'carmine')
        for i in range(5):
            x=1.442*t+(i-2)*.425
            g.block(x,.194,.89,.337,.076,.571,'wood')
            if art.mid:
                for k in range(8):
                    a=k*pi/4
                    g.ball(x+.103*cos(a),.231,.892+.171*sin(a),.047,.031,.063,'oldgold',6,4)
        art.lattice(Facade(0,-3.044),t*2.217,3.266,.743,1.966,3)
        art.lantern(Facade(0,-1.062),t*2.231,4.035,.698)
    segment('贴金雕花神龛 · 双层神主牌位')
    carved_canopy(Facade(0,-1.36),0,4.253,5.522)
    for k in range(-1,2):
        board(Facade(0,-2.616),k*.711,2.082,1.171 if k==0 else 1.023)
    for j in range(5):
        x=(j-2)*.927
        for q in [-1,1]:
            board(Facade(0,-1.81),x+q*.207,1.484,.767 if q>0 else .682)
    segment('祭案与双侧铜烛台')
    parts.append(table(f,0,-.213,3.689,1.116,floor))
    censer(f,0,-.187,floor+.951,.889)
    for t in [-1,1]:
        x=t*1.344
        lathe(x,.194,[(1.297,.176),(1.372,.216),(1.431,.089),(1.641,.081),(1.687,.178),(1.762,.168)],'copper',12)
        f.line((x,-.194,1.761),(x,-.194,2.121),.081,'red',10)
        f.ball(x,-.194,2.169,.033,.029,.079,'gold')
    plan('rear',parts,walks,d,7.169)
