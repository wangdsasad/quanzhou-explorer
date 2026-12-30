"""Shisun scenic area near the northern bank of Jinjiang.
Fujian Daily counts five courses in the granite monument. The park
description counts seven. Treat the two plinth courses separately."""
from craft import *
import craft
import ornament as art
from oldtown import colours
from harbours import place_plan
from halls import hip,gable
from math import atan2,ceil
datum=[-2181.931,-22.697]

def palette(level):
    colours(level)
    for c,t in [('salt','c4c1b0'),('taupe','aaa598'),('limestone','c7c4b5'),('bluegrey','747b74'),('mould','828478'),('lichen','8f9079'),('rock','969888'),('pit','6c6a60'),('carved','838273'),('slate','646a66'),('marble','e8decb'),('tan','bf9572'),('carmine','992e26'),('amber','cd8f38'),('copper','957042'),('clay','b36446'),('oldgold','bd883a'),('cedar','55362c'),('russet','a44934'),('rope','987e57'),('grass','6f834b'),('sage','86985c'),('pond','546c68'),('ochre','b47b53'),('leafdark','415737')]:
        material(c,t,.813 if c!='oldgold' else .424,.321 if c=='oldgold' else .021,stone=('江岸花岗岩',t,435,.273) if art.high and c in ['rock','bluegrey','taupe'] else None)
def park(name,level):
    palette(level)
    if name=='shisun':rock_pillar();return '石笋公园浮桥石笋'
    return pavilions(name[8:])

def stone(z,rr,rt,length,phase,mat):
    n=60 if art.high else 28 if art.mid else 12
    rows=13 if art.high else 6 if art.mid else 4
    vertices=[];faces=[]
    def loc(k,t):
        a=tau*(k%n)/n
        b=.024*sin(4*a+phase)+.016*sin(7*a+phase*.7+t)+.009*sin(12*a-phase+3*t)
        a1=.019*(cos(a*7+phase)+sin(3*a+phase))
        bevel=.049*max(0,1-min(t,1-t)*9)
        r=(rr+(rt-rr)*t)*(1+b)+rng.uniform(-.008,.008)-bevel*(1+.533*sin(3*a+phase))
        return (r*cos(a)+.015*cos(phase),r*sin(a)+.035*sin(t+phase),z+length*t+a1*.41)
    for row in range(rows+1):
        t=row/rows
        for j in range(n):
            vertices.append(loc(j,t))
            if row:
                a=j+(row-1)*n;b=(j+1)%n+(row-1)*n
                faces.extend([(a,b,b+n),(a,b+n,a+n)])
    faces.extend([tuple(reversed(range(n))),tuple(range(n*rows,n*(rows+1)))])
    craft.part.add(vertices,faces,mat)
    if art.high:
        for i in range(round(rr*43)):
            j=rng.randrange(n);t=rng.uniform(.112,.833)
            v=V(loc(j,t))
            oval(v,(.021,.018,rng.uniform(.015,.054)),rng.choice(['lichen','mould','pit']),5,3)

def rock_pillar():
    f=Facade(0,0)
    segment('两道底座 · 斜线刻痕和粗凿石面')
    lathe(0,0,[(-.381,2.411),(.076,2.423),(.156,2.303)],'bluegrey',24)
    lathe(0,0,[(.154,2.187),(.214,2.136)],'taupe',28)
    stone(.196,1.164,1.059,.322,.36,'bluegrey')
    stone(.501,1.028,.887,.416,1.521,'taupe')
    if art.mid:
        for i in range(51):
            a=tau*i/51
            p=V((1.033*cos(a),1.033*sin(a),.561))
            q=V((.922*cos(a+.151),.922*sin(a+.151),.861))
            rod(p,q,.031,'pit')
            if art.high:rod(p+ez*.018,q+ez*.018,.013,'salt')
    segment('石笋 · 五节花岗岩柱身与钝锥尖')
    for i,(z,r,t,h,col) in enumerate([(.896,.779,.746,.736,'rock'),(1.616,.715,.649,.653,'taupe'),(2.256,.642,.592,.621,'rock'),(2.865,.578,.49,.562,'mould'),(3.409,.478,.129,.665,'rock')]):
        stone(z,r,t,h,i*1.718,col)
    parts=[[0,0,1.866,1.834,0,4.1]]
    segment('周边短栏 · 石柱与垂链')
    for j in range(10):
        a=tau*j/10
        x=cos(a)*2.654;y=sin(a)*2.654
        lathe(x,y,[(-.361,.183),(.171,.213),(.233,.141),(.856,.141),(.909,.173),(.993,.144),(1.073,.093)],'stone',8,pi/8)
        parts.append([x,-y,.328,.328,0,1.123])
        m=16 if art.high else 8 if art.mid else 3
        def pos(t):
            b=a+tau/10
            return V((x*(1-t)+2.654*t*cos(b),y*(1-t)+2.654*t*sin(b),.786-1.116*t*(1-t)))
        for k in range(m):
            u=pos(k/m);v=pos((k+1)/m)
            tube(u,v,.022,'charcoal',5)
            if art.high:
                for s in (-1,1):
                    q=(u+v)*.5+(.039*ez if k%2 else V((cos(a),sin(a),0))*.035)*s
                    tube(u,q,.011,'bronze',4);tube(q,v,.011,'bronze',4)
    f.block(-2.968,1.877,.093,.993,.472,.41,'slate')
    f.block(-2.968,1.877,.753,.762,.29,1.007,'stone')
    art.lettering(Facade(0,2.028),'石笋',-2.971,0,.819,.321,.728,'carmine',True)
    parts.append([-2.97,1.873,.983,.437,0,1.27])
    place_plan('shisun',parts,[[0,0,4.631,4.633,0,.217]],[[0,-1.797,1.798,3.128,.222,.222]])

h=.788
yard=.419

def pavilions(key):
    if key=='middle':heart();return '泉郡接官亭观音亭中亭'
    if key=='fore':fore();return '泉郡接官亭前亭'
    if key=='rear':rear();return '泉郡接官亭后亭'
    if key in ('left','right'):
        left=key=='left'
        worship(left)
        return '泉郡接官亭'+('左' if left else '右')+'拜亭'
    return compounds(key)

def pave(f,w,d,y,top=h):
    f.block(0,y,top-.441,w,d,.876,'stone')
    f.block(0,y,top-.084,w+.041,d+.033,.158,'salt')
    if art.mid:
        m=max(3,round(w/1.114));n=max(2,round(d/.792))
        for i in range(n):
            for j in range(m):
                x=w*((j+.5)/m-.5);v=y+d*((i+.5)/n-.5)
                f.block(x,v,top-.027,w/m-.018,d/n-.016,.063,'taupe' if (i-j)%6 else 'salt')
                if art.high and i in (0,n-1):f.block(x,v,top+.017,.086,.063,.037,'mould')
def stonepost(f,x,v,base,high,r=.236):
    pos=f(x,v,base)
    seg=16 if art.high else 10 if art.mid else 8
    profile=[(0,1.58),(.153,1.58),(.207,1.28),(.301,1.137),(.361,1.258),(.474,.933),((high-base)*.384,1.073),((high-base)*.731,.992),(high-base-.393,.835),(high-base-.271,1.181),(high-base-.086,1.466)]
    lathe(pos.x,pos.y,[(z+base,rr*r) for z,rr in profile],'taupe',seg)
    lathe(pos.x,pos.y,[(high-.344,r*.877),(high-.262,r*1.151),(high-.137,r*1.479),(high-.069,r*1.713)],'cedar',seg)
    f.block(x,v,high-.08,3.714*r,3.714*r,.172,'carmine')
    if art.mid:
        for i in range(12):
            a=tau*i/12
            b=V((cos(a),sin(a),0))
            oval(V((pos.x,pos.y,high-.157))+b*(r*1.397),(.107,.064,.143),'amber' if i%2 else 'oldgold',7,4,a)
            tube(V((pos.x,pos.y,high-.31))+b*r,V((pos.x,pos.y,high-.047))+b*(r*1.531),.024,'copper',5)
def timber_frame(f,rows,w,h,y,axes):
    g=Facade(0 if y>0 else pi,abs(y))
    g.block(0,0,h-.502,w+.347,.342,.352,'cedar')
    g.block(0,0,h-.211,w+.533,.406,.229,'red')
    for x in axes:
        art.bracket(g,x,h-1.04,.86)
        if art.mid:
            for s in [-1,1]:
                if abs(x+s*.921)>w*.5:continue
                g.beam((x,.053,h-1.479),(x+s*.884,.061,h-.696),.183,'timber')
                if art.high:g.ball(x+s*.337,.161,h-1.038,.146,.067,.151,'oldgold',7,4)
    art.frieze(g,w,h-.786,.104)
    for j in range(rows):
        v=y*(j+1)/(rows+1)
        f.block(0,v,h-.196,w,.233,.214,'wood')
def plate(g,w,label,z):
    g.block(0,.117,z,w+.214,.297,1.107,'red')
    art.plaque(Facade(g.a,0,0,*(g(0,.316,0)[:2])),label,0,z,w,.941,'ink','gold')
def ridge_stupa(z):
    for k in range(3):
        y=z+.377*k;r=.284-k*.053
        lathe(0,0,[(y,r),(y+.242,r*.878),(y+.282,r*1.493),(y+.358,r*.758)],'amber',8)
        lathe(0,0,[(y+.258,r*1.458),(y+.305,r*1.618),(y+.345,r*1.029)],'jade',8)
    lathe(0,0,[(z+1.076,.118),(z+1.266,.062),(z+1.482,.021)],'gold',8)
def heart():
    f=Facade(0,0)
    parts=[];heads=[[0,0,17.542,14.38,0,11.361]]
    walks=[[0,-6.264,6.259,15.284,h,h]]
    segment('十字正中 · 砖石地坪与四根梭形柱')
    pave(f,15.246,12.476,0)
    axes=[-7.152,-2.434,2.434,7.152];eave=7.157
    for s in [-1,1]:
        for u in axes:
            x=u;v=s*5.791
            stonepost(f,x,v,h,eave-.866,.323 if abs(x)<3 else .244)
            parts.append([x,v,.772,.773,0,eave-.816])
        timber_frame(f,3,14.838,eave,s*5.791,axes)
        for x in axes:f.block(x,s*3.053,eave-.484,.254,6.271,.327,'cedar')
        for x in [-4.847,4.847]:art.lantern(Facade(0,5.794*s),x,eave-1.087,.977)
        segment('侧门与石刻屏'+('甲' if s<0 else '乙'))
        for t in [-1,1]:
            x=s*7.317;v=t*3.866
            f.block(x,v,3.511,.418,4.207,5.573,'wall')
            f.block(x,v,1.341,.481,4.228,1.192,'stone')
            f.block(x,v,1.994,.562,4.233,.157,'salt')
            parts.append([x,v,.507,4.241,0,eave-.373])
            g=Facade(-s*pi*.5,-7.052)
            xx=v*s
            g.block(xx,.086,3.621,2.187,.291,2.881,'limestone')
            g.block(xx,.246,3.621,1.997,.125,2.714,'slate')
            if art.mid:
                for k in range(3):
                    a=xx-.797+k*.472
                    for j in range(5):
                        g.line((a+.053*j,.308,2.471+j*.418),(a+.053*(j+1),.31,2.471+(j+1)*.418),.023,'taupe',6)
                        if j<1:continue
                        for side in [-1,1]:
                            w=a+.053*j
                            g.line((w,.318,2.471+j*.418),(w+side*.297,.318,2.539+j*.418),.012,'salt',5)
                            for m in range(3):
                                g.line((w+side*.221,.323,2.53+j*.418),(w+side*(.234+.081*m),.323,2.363+j*.418+.142*m),.032,'limestone',5,.003)
        g=Facade(s*pi/2,7.341)
        g.block(0,0,5.473,3.854,.463,1.932,'carmine')
        for t in [-1,1]:
            g.block(t*1.732,0,2.712,.243,.567,3.879,'stone')
            g.block(0,0,4.688,3.891,.594,.397,'salt')
            g.block(t*1.569,-.63,2.66,.123,1.427,3.626,'red')
            parts.append([s*6.731,t*1.616,1.637,.211,0,4.688])
        art.lattice(g,0,5.571,3.371,1.312,6)
    segment('抬梁与脊柱 · 彻上明造')
    for x in axes:
        f.block(x,0,eave+.157,.393,12.383,.348,'carmine')
        for j in range(3):
            span=9.478-j*2.839
            y=eave+.451+j*.767
            for v in (-span*.491,span*.491):
                f.block(x,v,y,.291,.334,.884,'timber')
                f.block(x,v,y+.283,.777,.478,.214,'oldgold')
            f.block(x,0,y+.57,.36,span+.848,.262,'red')
    plate(Facade(0,5.867),3.558,'泉郡接官亭',5.231)
    hip(17.433,14.374,eave,1.784,11.642,7.161,.914,1.139)
    ridge_stupa(eave+3.104)
    place_plan('jieguan-middle',parts,heads,walks,datum)

def icon(x,v,z,a,scale,style,kind='罗汉'):
    # A carved figure in local forward, up coordinates. The robe is
    # built out of alternating rings, with a separate lap and sleeves.
    g=Facade(a,0,z,x,-v)
    arhat=kind=='罗汉'
    c=['clay','carmine','jade','russet','blue','amber','cedar'][style%7] if arhat else 'marble' if kind=='观音' else 'red' if kind=='妈祖' else 'amber'
    skin='ochre' if arhat else 'marble' if kind=='观音' else 'oldgold'
    trim='copper' if arhat else 'gold'
    detail=art.high or (not arhat and art.mid)
    n=11 if detail else 7 if art.mid else 5
    def at(x,v,h):return g(x*scale,v*scale,h*scale)
    def ball(x,v,h,w,d,t,m,i=0,r=0):oval(at(x,v,h),(scale*w,scale*d,scale*t),m,i or n,r or (6 if detail else 4),a)
    def line(p,q,r,m,end=None,sides=6):
        tube(at(*p),at(*q),r*scale,m,sides,scale*end if end is not None else None)
    if not art.mid and arhat:
        ball(0,0,.477,.294,.253,.471,c)
        ball(0,0,1.002,.132,.147,.189,skin)
        return
    turn=(style%5-2)*.021 if arhat else 0
    zhead=1.048+.039*(style%3-1) if arhat else 1.071
    profile=[(.016,.34,.266,.031),(.124,.382,.289,.038),(.261,.338,.226,0),(.409,.243,.174,-.017),(.586,.171,.153,-.029),(.741,.242,.14,-.014),(.801,.193,.128,.001),(.869,.074,.057,0)]
    def point(j,r):
        t,w,d,o=profile[r];b=tau*j/(n+3)
        fold=.011*sin(6*b+t*4.692)
        return at((w+fold)*cos(b)+turn*t,o+(d+fold)*sin(b),t)
    panel([[point(i,j) for i in range(n+4)] for j in range(len(profile))],c,True)
    ball(0,.051,.238,.339,.264,.162,c)
    for s in [-1,1]:
        ball(.223*s,.124,.237,.159,.219,.143,c)
        ball(.134*s,.27,.286,.147,.092,.066,skin)
    if detail:
        for j in range(6):
            r=.252-j*.022
            for k in range(6):
                d=k/6*2-1;e=d+1/3
                line((r*d,.278-.082*d*d,.219+j*.036-.055*(1-d*d)),(r*e,.278-.082*e*e,.219+j*.036-.055*(1-e*e)),.011,trim, .014)
    ball(turn,.003,.853,.086,.094,.127,skin)
    ball(turn,.012,zhead,.142,.132,.176,skin,n+2,8 if detail else 4)
    if not art.mid:return
    ball(turn,.059,zhead-.074,.107,.103,.093,skin)
    ball(turn,.154,zhead-.024,.022,.038,.043,skin)
    for s in (-1,1):
        ball(turn+s*.135,-.006,zhead-.043,.024,.037,.062,skin,7,4)
        if detail:
            line((turn+s*.027,.142,zhead+.012),(turn+s*.082,.129,zhead+.018),.008,'cedar',.004)
            line((turn+s*.018,.143,zhead+.04),(turn+s*.083,.119,zhead+.061),.012,'cedar',.004)
    if detail:
        line((turn-.037,.151,zhead-.081),(turn+.035,.151,zhead-.08),.007,'russet')
        if arhat and style%4==0:ball(turn,.109,zhead-.135,.078,.062,.116,'cedar',8,5)
        for j in range(12):
            t=pi*j/11
            ball(.137*cos(t)+turn,.15+.022*sin(t),.804-.277*sin(t),.016,.017,.019,trim,6,3)
        for dy in [0,.028]:
            line((turn-.145,.054,.763-dy),(.188,.172,.395-dy),.017,trim)
    for s in (-1,1):
        elbow=(s*(.267+.026*(style%3)),.044,.478+.048*((style+s)%3))
        pose=style%5
        hand=[(s*.049,.236,.397),(s*.061,.24,.632),(s*.177,.274,.385 if s<0 else .72),(s*.242,.204,.385),(s*.072,.233,.787 if s>0 else .456)][pose]
        line((turn+s*.173,.0,.739),elbow,.106,c,.139,n)
        ball(*elbow,.147,.118,.119,c)
        sleeve=tuple(.201*p+.799*q for p,q in zip(elbow,hand))
        line(elbow,sleeve,.143,c,.091,n)
        line(tuple(.16*p+.84*q for p,q in zip(elbow,sleeve)),sleeve,.105,trim,.092,8)
        line(sleeve,hand,.039,skin,.046,7)
        ball(*hand,.044,.039,.06 if pose in (1,2) else .044,skin,7,5)
        if detail and pose==1:
            for k in range(3):
                line((hand[0]+s*.007*k,hand[1]+.009*k,hand[2]+.027),(hand[0]*.669+s*.006*k,hand[1]+.006*k,hand[2]+.096-.011*k),.008,skin)
    if arhat:
        if style%5==0:
            ball(.014,.294,.444,.119,.115,.073,'bronze')
            ball(.014,.295,.477,.094,.089,.042,'cedar')
        if style%5==3:
            line((.257,.198,.036),(.223,.192,1.146),.019,'bronze',.018)
            ball(.218,.191,1.147,.043,.029,.048,'oldgold',7,4)
        return
    if kind=='佛':
        ball(0,-.026,1.201,.144,.14,.095,'ink',11,6)
        ball(0,-.042,1.293,.066,.062,.067,'ink',8,5)
        if art.high:
            for i in range(3):
                r=.151-.014*i
                for k in range(15):
                    t=tau*k/15+.117*i
                    ball(r*sin(t),r*cos(t)-.018,1.163+.037*i,.021,.024,.028,'blue',5,3)
        return
    if kind=='观音':
        ball(0,-.061,1.148,.16,.137,.187,'marble')
        ball(0,-.072,1.314,.091,.089,.099,'marble')
        for s in (-1,1):
            line((s*.149,-.057,1.172),(s*.194,-.074,.784),.058,'marble',.094)
            line((s*.194,-.074,.784),(s*.239,.043,.583),.093,'marble',.04)
    if kind=='妈祖':
        g.block(0,-.04*scale,1.269*scale,.384*scale,.394*scale,.054*scale,'cedar')
        if art.high:
            for k in range(7):
                xx=(k-3)*.051
                line((xx,.138,1.26),(xx,.14,1.117),.007,'gold')
                ball(xx,.139,1.116,.014,.015,.018,'red',5,3)
    for k in range(-2,3):
        t=k*.592
        u,v=.143*sin(t),.119*cos(t)
        line((u,v,1.146),(1.111*u,1.084*v,1.316-abs(k)*.036),.043,'oldgold',.027)
        ball(u,v+.015,1.226,.029,.033,.033,'jade' if k%2 else 'red',7,3)

def fore():
    f=Facade(0,0)
    w=15.23;d=8.717;eave=6.343
    parts=[];walks=[[0,-4.386,4.388,w,h,h],[0,4.372,5.799,9.948,h,yard]]
    heads=[[0,0,17.492,10.58,0,9.43]]
    segment('前亭 · 三间通廊与前阶')
    pave(f,w,d,0)
    for i in range(3):
        v=4.587+i*.474
        f.block(0,v,h-.177-i*.119,9.968,.502,.226,'taupe' if i%2 else 'salt')
    axes=[-7.142,-2.514,2.514,7.142]
    for u in axes:
        stonepost(f,u,3.864,h,eave-.83,.283)
        parts.append([u,3.864,.723,.742,0,eave-.743])
        f.block(u,-.036,eave-.465,.316,8.767,.48,'red')
        f.block(u,-.039,eave+.072,.218,8.769,.318,'cedar')
    timber_frame(f,3,14.715,eave,3.864,axes)
    for s in [-1,1]:
        x=s*7.339
        f.block(x,0,3.456,.399,d,5.484,'wall')
        f.block(x,0,1.296,.433,d,1.046,'taupe')
        f.block(x,0,1.815,.483,d,.193,'salt')
        parts.append([x,0,.431,d,0,eave])
        f.block(s*6.34,0,1.086,1.617,8.383,.667,'cedar')
        f.block(s*6.34,0,1.463,1.627,8.426,.129,'amber')
        parts.append([s*6.348,0,1.556,8.437,0,3.223])
        segment(('左' if s<0 else '右')+'列罗汉 · 木座及九尊造像')
        for i in range(9):
            v=(i-4)*.905
            f.block(6.316*s,v,1.586,1.131,.869,.141,'carmine')
            f.block(5.547*s,v,1.149,.074,.807,.336,'red')
            if art.mid:
                f.block(5.506*s,v,1.157,.039,.704,.235,'oldgold')
                f.block(5.482*s,v,1.157,.037,.614,.168,'carmine')
            icon(6.261*s,v,1.672,-s*pi*.5,.973+(i%3)*.038,i+(9 if s>0 else 0))
            if art.high:
                f.block(s*6.947,v,2.49,.078,.809,1.744,'board')
                f.block(s*6.882,v,2.541,.056,.672,1.579,'amber')
                f.block(s*6.847,v,2.541,.044,.613,1.523,'cedar')
        art.lantern(Facade(0,4.439),s*4.525,eave-.823,1.081)
        g=Facade(0,4.161)
        g.block(s*2.513,.014,2.917,.299,.142,2.946,'bluegrey')
        art.lettering(g,'火宅莲花众生非异相' if s>0 else '金身茎草百派想归源',s*2.513,.094,2.963,.241,2.536,'salt',True)
    plate(Facade(0,4.173),4.429,'泉郡接官亭',4.689)
    hip(17.291,10.522,eave,1.289,12.524,5.777,.803,.842)
    place_plan('jieguan-fore',parts,heads,walks,datum)

def censer(f,x,v,z,s):
    a=f(x,v,z)
    lathe(a.x,a.y,[(z+k*s,r*s) for k,r in [(0,.254),(.079,.273),(.117,.179),(.178,.194),(.239,.318),(.314,.367),(.421,.312),(.457,.296),(.49,.391),(.529,.376)]],'bronze',16 if art.mid else 8)
    for t in [-1,1]:
        f.line((x+t*.304*s,v,z+.296*s),(x+t*.508*s,v,z+.706*s),s*.041,'copper')
        f.ball(x+.493*t*s,v,z+.687*s,.083*s,.067*s,.118*s,'oldgold',7,4)
    if art.mid:
        for i in range(5):
            f.line((x+(i-2)*.037*s,v,z+.53*s),(x+(i-2)*.086*s,v,z+(1.019+i%3*.077)*s),.013*s,'red')

def shrine(f,x,v,z,scale,kind):
    y=z+.24*scale
    pos=f(x,v,z)
    lathe(pos.x,pos.y,[(z,.399*scale),(z+.067*scale,.421*scale),(z+.143*scale,.334*scale),(y,.438*scale)],'oldgold',16)
    for k in range(14 if art.mid else 7):
        a=k*tau/(14 if art.mid else 7)
        f.ball(x+.367*scale*cos(a),v+.345*scale*sin(a),z+.184*scale,.092*scale,.077*scale,.112*scale,'amber' if k%2 else 'copper',7,4)
    icon(x,v,y,0,scale,1 if kind!='地藏' else 3,kind)
    yc=y+.893*scale
    f.line((x,v-.499*scale,yc),(x,v-.44*scale,yc),.622*scale,'copper',28)
    f.line((x,v-.441*scale,yc),(x,v-.427*scale,yc),.586*scale,'jade' if kind=='观音' else 'carmine',28)
    if art.mid:
        for i in range(25):
            a=tau*i/25
            pos=(x+.544*scale*cos(a),v-.41*scale,yc+.544*scale*sin(a))
            f.ball(*pos,.027*scale,.013*scale,.028*scale,'gold',6,3)
            f.line(pos,(x+.617*scale*cos(a),v-.43*scale,yc+.617*scale*sin(a)),.015*scale,'oldgold')
    if kind=='地藏':
        u=x+.431*scale
        f.line((u,v+.126*scale,z),(u,v+.126*scale,y+1.48*scale),.021*scale,'oldgold')
        for j in range(3):
            t=1.295+.09*j
            for q in [-1,1]:f.ball(u+q*.063*scale,v+.125*scale,y+t*scale,.052*scale,.043*scale,.082*scale,'gold',7,4)

def rear():
    f=Facade(0,0)
    w=15.23;d=8.717;eave=6.572
    parts=[];heads=[[0,0,17.173,10.67,0,9.487]]
    walks=[[0,-4.375,4.384,w,h,h],[0,-5.799,-4.333,8.676,yard,h]]
    segment('后亭 · 三龛、边门与木枋')
    pave(f,w,d,0)
    for j in range(3):
        f.block(0,-4.587-j*.476,h-.192-j*.119,8.729,.513,.259,'salt' if j%2==0 else 'taupe')
    axes=[-7.121,-2.428,2.428,7.121]
    for u in axes:
        stonepost(f,u,-3.827,h,eave-.836,.261)
        parts.append([u,-3.827,.707,.704,0,eave-.743])
        f.block(u,-.031,eave-.464,.348,8.641,.428,'red')
        f.block(u,0,eave-.075,.264,8.644,.277,'cedar')
    timber_frame(f,3,14.737,eave,-3.827,axes)
    for s in [-1,1]:
        x=7.334*s
        f.block(x,0,3.594,.441,d,5.642,'wall')
        f.block(x,0,1.343,.484,d,1.154,'stone')
        g=Facade(-s*pi*.5,-7.071)
        art.lattice(g,.133,3.556,5.324,2.976,8)
        parts.append([x,0,.462,d,0,6.039])
        u=s*6.723
        f.block(u,-4.112,3.571,1.348,.474,5.747,'wall')
        f.block(u,-4.117,1.262,1.413,.589,.912,'stone')
        parts.append([u,-4.112,1.359,.451,0,eave])
        f.block(s*5.123,-4.116,5.094,2.217,.56,2.769,'wall')
        f.block(s*5.123,-4.113,3.753,2.235,.681,.324,'salt')
        for x0 in [-.959,.959]:
            f.block(s*5.123+x0,-4.153,2.291,.233,.552,2.994,'taupe')
            parts.append([s*5.123+x0,-4.144,.234,.563,0,3.913])
    f.block(0,-4.139,3.576,8.414,.449,5.672,'wall')
    parts.append([0,-4.139,8.403,.457,0,eave])
    f.block(0,-4.154,1.369,8.539,.543,1.237,'taupe')
    g=Facade(pi,4.393)
    g.block(0,.025,3.581,4.416,.231,2.87,'slate')
    g.block(0,.149,3.581,4.196,.063,2.652,'taupe')
    if art.mid:
        for i in range(14):
            u=(i-6.5)*.266
            for j in range(3):
                y=2.819+.75*j
                g.beam((u,.182,y-.17),(u+.047,.192,y+.298),.023,'slate')
                for q in [-1,1]:
                    g.beam((u,.192,y),(u+.096*q,.196,y+.163),.017,'bluegrey')
    segment('莲台 · 观音、妈祖和地藏')
    f.block(0,-1.889,1.331,10.751,2.658,1.092,'cedar')
    f.block(0,-1.889,1.886,10.933,2.718,.174,'amber')
    parts.append([0,-1.885,10.928,2.772,0,5.572])
    for i,kind in enumerate(['妈祖','观音','地藏']):
        x=(i-1)*3.557
        f.block(x,-3.166,3.574,3.527,.178,3.685,'board')
        f.block(x,-3.092,3.612,3.378,.166,3.629,'carmine')
        shrine(f,x,-1.893,1.977,1.987 if i==1 else 1.687,kind)
        plate(Facade(0,-.472,x=x),3.04,['梵天圣母','南海慈航','西天活佛'][i],5.496)
        for s in [-1,1]:
            f.block(x+s*1.624,-.446,3.567,.18,.217,3.441,'red')
            f.block(x+s*1.622,-.437,4.892,.249,.314,.239,'gold')
            if art.mid:art.lantern(Facade(0,-.291),x+s*1.191,4.978,.644)
    segment('供桌与香炉')
    for x in (-1.674,1.674):
        for v in [.649,1.376]:
            f.block(x,v,1.232,.169,.173,.903,'wood')
            f.block(x,v,1.127,.189,.191,.169,'copper')
    f.block(0,.985,1.736,4.039,1.193,.222,'red')
    f.block(0,1.477,1.428,3.561,.177,.429,'cedar')
    parts.append([0,.97,4.011,1.221,0,2.372])
    censer(f,0,.964,1.859,.85)
    hip(17.291,10.531,eave,1.421,12.254,5.317,.807,.863)
    place_plan('jieguan-rear',parts,heads,walks,datum)

def peacock(f,x,z,flip,s=1):
    """A small ceramic bird crest, fanned tail facing the onlooker."""
    def p(u,v,y):return x+u*s*flip,v*s,z+y*s
    f.ball(*p(.021,0,.134),.218*s,.139*s,.206*s,'jade',8,5)
    f.line(p(.057,0,.195),p(.298,.021,.498),.084*s,'leaf',7,.043*s)
    f.ball(*p(.304,.021,.493),.089*s,.079*s,.091*s,'jade',7,4)
    f.line(p(.346,.06,.48),p(.493,.073,.457),.038*s,'gold',6,.004*s)
    f.ball(*p(.312,.093,.497),.014*s,.014*s,.016*s,'ink',6,4)
    for i in range(-5,6):
        a=1.11+i*.243
        u=-.196-.558*cos(a)
        y=.131+.615*sin(a)
        for k in range(3):
            t=k/3;b=t+1/3
            f.line(p(-.086*(1-t)+u*t,-.084,.151+(y-.151)*t),p(-.086*(1-b)+u*b,-.084,.151+(y-.151)*b),.051*s,'jade' if i%2 else 'blue',7,.083*s)
        f.ball(*p(u,-.066,y),.093*s,.066*s,.102*s,'leaf',7,4)
        if art.high:
            f.ball(*p(u,.008,y),.064*s,.033*s,.078*s,'gold',7,4)
            f.ball(*p(u,.039,y),.041*s,.025*s,.054*s,'blue',7,4)
    for j in range(3):
        f.line(p(.305,.011,.538),p(.184+j*.073,.028,.683),.019*s,'red',5,.008*s)
        f.ball(*p(.184+j*.073,.024,.696),.022*s,.022*s,.035*s,'amber',6,3)

def rolled(w,d,h,up,cap,depth,crown,birds=True):
    # A juanpeng roof has a continuously bent crown instead of a
    # separate straight ridge at the upper slopes.
    hip(w,d,h,up,cap,depth,.807,0)
    segment('卷棚 · 圆转屋面、排瓦和博风')
    f=Facade(0,0)
    def pos(x,t):
        return f(x,depth*.5*t,h+up+crown*(1-t*t)**1.31)
    n=round(cap/(.206 if art.high else .541)) if art.mid else 5
    m=14 if art.high else 8 if art.mid else 4
    for height,col in [(0,'roof'),(-.203,'timber')]:
        panel([[pos((i/n-.5)*cap,2*j/m-1)+ez*height for i in range(n+1)] for j in range(m+1)],col,height==0)
    if art.mid:
        for i in range(n):
            x=((i+.5)/n-.5)*cap
            for k in range(m):tube(pos(x,2*k/m-1),pos(x,2*(k+1)/m-1),.091,'tile' if i%3 else 'ridge',6,caps=False)

    for s in [-1,1]:
        x=s*cap*.5
        panel([[f(x,(t/m-.5)*depth,h+up-.261),pos(x,2*t/m-1)] for t in range(m+1)],'wall',s>0)
        for i in range(m):
            a=2*i/m-1;b=a+2/m
            tube(pos(x,a),pos(x,b),.149,'ridge',8)
            if art.mid:rod(pos(x,a)-ez*.173,pos(x,b)-ez*.173,.126,'gold')
        if art.mid:
            for k in range(-5,6):
                z=h+up-.064;r=crown*(1-(k/6)**2)**1.31
                f.block(x*1.014,depth*k/12,z+.476*r,.139,.123,r*.79,'timber')
            if birds:peacock(Facade(s*pi*.5,cap*.5+.028),0,h+up+.021,s,.841)
        if birds:
            for q in [-1,1]:
                peacock(Facade(0 if q>0 else pi,d*.5-.212),s*(w*.5-.429),h+.59,s,.642 if art.mid else .423)

def worship(left):
    s=-1 if left else 1
    f=Facade(0,0);w=11.82;d=13.321;eave=5.944
    parts=[];heads=[[0,0,13.444,15.069,0,8.394]]
    walks=[[0,-6.681,6.681,w+.053,h,h]]
    segment('拜亭 · 窄进深内廊与红柱石基')
    pave(f,w,d,0)
    axes=[-5.468,-1.9,1.9,5.468]
    for q in [-1,1]:
        for u in axes:
            art.column(f(u,q*6.17,h),4.258,.219)
            parts.append([u,q*6.173,.516,.535,0,5.393])
        timber_frame(f,2,11.733,eave,6.171*q,axes)
        for k in range(2):
            v=q*(6.987+k*.533)
            f.block(0,v,h-.207-k*.177,8.372,.557,.244,'salt' if k else 'taupe')
        walks.append([0,6.626,7.869,8.388,h,yard] if q==1 else [0,-7.869,-6.626,8.388,yard,h])
        f.block(5.653*s,q*4.342,2.899,.461,4.703,4.276,'wall')
        f.block(5.653*s,q*4.342,1.398,.521,4.707,1.23,'taupe')
        f.block(5.653*s,q*4.342,1.96,.623,4.764,.188,'salt')
        parts.append([5.653*s,q*4.342,.567,4.733,0,5.193])
        g=Facade(-s*pi*.5,-5.383)
        art.lattice(g,q*4.312,3.388,3.197,2.243,5)
        f.block(5.672*s,q*1.886,2.457,.637,.341,3.516,'stone')
        parts.append([5.669*s,q*1.886,.659,.367,0,4.676])
        f.block(-5.586*s,q*2.346,3.057,.296,.311,4.634,'red')
        parts.append([-5.586*s,q*2.346,.311,.294,0,5.562])
        if art.mid:
            for x in axes:
                f.block(x,3.095*q,eave-.504,.254,6.382,.329,'cedar')
            art.lantern(Facade(0,q*6.364),0,eave-.954,.872)
    f.block(s*5.678,0,4.283,.628,4.192,.327,'stone')
    f.block(s*5.678,0,4.922,.442,4.162,.917,'wall')
    heads.append([s*5.678,0,.639,4.191,0,5.968])
    segment('拜案 · 三足香炉和束腰')
    t=s*1.934
    for x in [-1,1]:
        for v in [-1,1]:
            f.block(t+v*.491,x*1.391,h+.486,.134,.146,.94,'cedar')
            f.block(t+v*.491,x*1.391,h+.207,.194,.183,.204,'copper')
    f.block(t,0,h+.967,1.312,3.267,.223,'red')
    f.block(t,0,h+.796,1.16,2.918,.153,'amber')
    parts.append([t,0,1.332,3.286,0,h+1.216])
    censer(f,t,0,h+1.092,.817)
    rolled(13.354,15.07,eave,1.319,8.322,7.734,1.126)
    place_plan('jieguan-'+('left' if left else 'right'),parts,heads,walks,datum)

def compounds(key):
    if key=='yuantong':mercy();return '泉郡接官亭圆通宝殿'
    if key=='bai':portico();return '圆通宝殿卷棚拜亭'
    if key=='daxiong':maha();return '泉郡接官亭大雄宝殿'
    if key in ('corridor-l','corridor-r'):
        left=key=='corridor-l';corridor(left)
        return '圆通宝殿'+('东廊' if left else '西廊')
    return walled(key)

def altar(f,parts,w,y,z,d=1.446):
    for q in [-1,1]:
        for s in [-1,1]:
            x=q*(w*.5-.266);v=y+s*(d*.5-.187)
            f.block(x,v,z+.48,.197,.201,.982,'wood')
            f.block(x,v,z+.176,.238,.252,.188,'copper')
            f.block(x,v,z+.362,.151,.174,.182,'carmine')
        f.block(0,y+q*(d*.5-.184),z+.72,w-.287,.148,.366,'cedar')
        f.block(0,y+q*(d*.5-.085),z+.711,w-.437,.079,.201,'oldgold')
        f.block(q*(w*.5-.184),y,z+1.143,.142,d+.059,.244,'amber')
    f.block(0,y,z+.984,w,d,.164,'red')
    parts.append([0,y,w,d,0,z+1.336])
    if art.mid:
        for j in range(-3,4):
            f.ball(j*(w-.833)/7,y+d*.5-.029,z+.713,.082,.032,.079,'carmine',7,3)
        for q in [-1,1]:
            x=q*(w/2-.634)
            f.block(x,y,z+1.23,.231,.222,.322,'copper')
            f.line((x,y,z+1.34),(x,y,z+1.858),.076,'red',8)
            f.ball(x,y,z+1.913,.047,.047,.097,'gold',7,4)
    censer(f,0,y,z+1.086,.811)

def mercy():
    f=Facade(0,0)
    w=16.32;d=10.984;eave=6.798
    parts=[];heads=[[0,0,18.214,13.244,0,10.693]]
    walks=[[0,-5.513,5.521,w,h,h],[0,-6.636,-5.491,13.515,yard,h]]
    segment('圆通殿 · 开敞明间和两侧石柱')
    pave(f,w,d,0)
    axes=[-7.662,-2.728,2.728,7.662]
    for q in [-1,1]:
        timber_frame(f,3,15.922,eave,q*5.007,axes)
        for x in axes:
            stonepost(f,x,5.007*q,h,eave-.816,.239)
            parts.append([x,5.007*q,.586,.633,0,eave])
            f.block(x,2.611*q,eave-.511,.326,5.457,.386,'cedar')
            f.block(x,2.611*q,eave-.213,.269,5.616,.236,'carmine')
        f.block(q*7.922,0,3.682,.429,d,5.827,'wall')
        f.block(q*7.922,0,1.304,.508,d,1.067,'taupe')
        f.block(q*7.922,0,1.817,.526,d,.217,'salt')
        parts.append([q*7.922,0,.456,d,0,eave])
        g=Facade(-q*pi/2,-7.709)
        for t in [-1,1]:
            art.lattice(g,t*2.429,3.486,4.346,2.917,6)
            if art.mid:art.lantern(Facade(0,5.43),q*(5.184+t*.931),5.922,.826)
        if art.mid:
            g=Facade(0,d*.5+.107)
            for z in [3.68,4.547]:
                g.block(q*7.911,.04,z,.586,.326,.809,'blue')
                g.block(q*7.911,.217,z,.478,.045,.713,'jade')
                g.ball(q*7.922,.261,z,.139,.076,.084,'amber',8,5)
                for s in [-1,1]:g.line((q*7.832,.249,z),(q*7.733,.266,z+s*.097),.041,'tile',6,.013)
    for k in range(3):
        f.block(0,-5.679-.377*k,h-.169-k*.119,13.581,.396,.175,'limestone')
    for x in [-2.728,2.728]:
        f.block(x,0,eave+.283,.312,9.428,.426,'wood')
        for q in [-1,1]:
            f.block(x,q*3.044,eave+.628,.322,.339,.906,'red')
            f.block(x,q*2.446,eave+1.009,.394,5.04,.313,'timber')
    plate(Facade(0,5.497),3.958,'圆通宝殿',5.216)
    segment('背墙 · 佛字碑与消灾免难石门')
    g=Facade(pi,5.338)
    for u,l in [(0,8.482),(-7.229,1.848),(7.229,1.848)]:
        g.block(u,-.144,3.548,l,.478,5.617,'wall')
        g.block(u,-.168,1.352,l,.578,1.189,'taupe')
        parts.append([-u,-5.223,l,.481,0,eave])
    for q in [-1,1]:
        x=q*5.286
        g.block(x,-.188,5.082,2.183,.432,2.671,'wall')
        for s in [-1,1]:
            g.block(x+s*.968,.034,2.304,.227,.651,3.073,'stone')
            parts.append([-(x+s*.968),-5.324,.247,.542,0,3.912])
        g.block(x,.081,3.979,2.481,.759,.481,'salt')
        art.lettering(g,'消灾' if q<0 else '免难',x,.477,3.994,.972,.337,'carmine')
        if art.mid:
            for k in range(12):g.block(x+(k-5.5)*.201,.264,4.293,.124,.514,.139,'tile')
    g.block(0,.05,3.196,2.209,.339,2.944,'salt')
    g.block(0,.26,3.183,1.966,.117,2.732,'slate')
    art.lettering(g,'佛',0,.333,3.201,1.563,1.877,'oldgold')
    segment('殿内 · 莲座与供案')
    f.block(0,-2.963,1.316,6.169,2.956,1.06,'red')
    f.block(0,-2.965,1.914,6.379,3.127,.191,'copper')
    parts.append([0,-2.962,6.39,3.128,0,5.233])
    shrine(f,0,-2.879,2.024,2.252,'观音')
    altar(f,parts,4.283,.044,h)
    hip(18.427,13.118,eave,1.761,12.246,6.473,1.062,1.173)
    place_plan('jieguan-yuantong',parts,heads,walks,datum)

def portico():
    f=Facade(0,0)
    w=10.492;d=6.314;eave=5.457
    parts=[];heads=[[0,0,11.811,7.72,0,7.963]]
    walks=[[0,-3.227,3.191,w,h,h],[0,3.159,4.371,w-.105,h,yard]]
    segment('卷棚拜亭 · 石柱和檐下双翘斗栱')
    pave(f,w,d,0)
    for k in range(3):f.block(0,3.381+k*.388,h-.174-k*.121,w-.119,.427,.165,'taupe')
    axes=[-4.881,-2.003,2.003,4.881]
    for s in [-1,1]:
        v=2.727*s
        timber_frame(f,1,10.146,eave,v,axes)
        for x in axes:
            stonepost(f,x,v,h,eave-.877,.203)
            parts.append([x,v,.508,.561,0,eave])
            f.block(x,v*.524,eave-.457,.247,2.976,.289,'red')
            if art.mid:
                g=Facade(0 if s>0 else pi,2.827)
                art.bracket(g,x,eave-1.302,.733)
        f.block(s*4.908,0,eave-.464,.191,d,.214,'copper')
    plate(Facade(0,3.068),2.979,'梵天坛',4.016)
    plate(Facade(pi,3.068),3.179,'慧风甘露',4.043)
    for q in [-1,1]:
        art.lantern(Facade(0,3.071),q*3.457,eave-.843,.808)
        f.block(q*2.013,2.955,2.363,.266,.113,2.666,'bluegrey')
        art.lettering(Facade(0,3.031),'笋水波涛气吞南海' if q>0 else '浮桥风月景若西天',q*2.015,.032,2.371,.202,2.313,'salt',True)
    rolled(11.814,7.682,eave,1.017,8.207,4.235,.792)
    place_plan('jieguan-bai',parts,heads,walks,datum)

def coiled(g,x,v,h,z,r,s):
    stonepost(g,x,v,h,z,r)
    if not art.mid:return
    count=62 if art.high else 28
    def around(t,extra=0):
        a=tau*1.293*t*s
        return (x+(r+extra+.101)*sin(a),v+(r+extra+.101)*cos(a),z-.963-(z-h-1.737)*t)
    for i in range(count):
        u=i/count;t=(i+1)/count
        a,b=around(u),around(t)
        g.line(a,b,.163-.101*u,'bluegrey',7,.162-.102*t)
        if art.high:
            g.line(around(u,.098-.051*u),around(t,.098-.051*t),.068-.04*u,'taupe',6,.063-.041*t)
            if i%2:
                p=around(u,.116-.033*u)
                tip=around(t,.206-.087*t)
                g.line(p,tip,.055,'salt',6,.017)
        if i in (count//6,count//2,3*count//4):
            px,py,pz=a
            g.line((px,py,pz),(px-.219*s,py+.121,pz-.185),.061,'bluegrey',6,.081)
            for k in [0,1,2]:
                g.line((px-.219*s,py+.121,pz-.185),(px-(.338+.103*k)*s,py+.169,pz-.387+.109*k),.039,'taupe',6,.009)
    b=z-.887;u=v+r+.137
    g.ball(x,u,b,.226,.239,.337,'bluegrey',10,7)
    g.ball(x,u+.171,b-.084,.254,.189,.124,'taupe',10,6)
    g.ball(x,u+.232,b-.145,.219,.163,.072,'pit',9,5)
    for q in [-1,1]:
        g.ball(x+q*.168,u+.164,b+.097,.097,.093,.091,'salt',8,5)
        g.ball(x+q*.146,u+.23,b+.093,.046,.032,.041,'slate',6,4)
        g.line((x+q*.119,u+.022,b+.192),(x+q*.251,u-.046,b+.528),.053,'taupe',6,.022)
        g.line((x+q*.207,u-.018,b+.403),(x+q*.377,u-.019,b+.518),.036,'salt',6,.012)
        for k in range(5):
            v1=k/5;v2=(k+1)/5
            def whisk(t):return (x+q*(.109+.473*t),u+.338+.167*sin(t*2.8),b-.076-.166*sin(t*4.691))
            g.line(whisk(v1),whisk(v2),.027,'salt',6,.021)

def maha():
    f=Facade(0,0)
    floor=1.186
    eave=8.413
    w=23.018;d=12.425
    parts=[];heads=[[0,0,25.269,15.273,0,14.114]]
    walks=[[0,-6.233,6.237,w,floor,floor],[0,6.216,8.471,16.723,floor,yard]]
    segment('大雄宝殿 · 五间石台与丹墀')
    pave(f,w,d,0,floor)
    for k in range(5):
        y=floor-.154*(k+.91)
        f.block(0,6.448+.444*k,y-.231,16.738,.479,.463,'stone' if k%2 else 'limestone')
    axes=[-10.959,-6.72,-2.54,2.54,6.72,10.959]
    segment('盘龙石柱 · 龙爪、龙鳞与须角')
    for x in axes:
        coiled(f,x,5.621,floor,eave-.792,.267,1 if x<0 else -1)
        parts.append([x,5.649,.853,1.094,0,eave])
        for v in (-5.669,-1.688,1.931):
            art.column(f(x,v,floor),eave-floor-.821,.234)
            parts.append([x,v,.573,.562,0,eave-.723])
    segment('插梁 · 雀替、短柱与斗栱')
    for x in axes:
        for k in range(4):
            top=eave-.56+.818*k
            span=12.653-2.87*k
            f.block(x,0,top,.376,span,.401,'timber')
            f.block(x,0,top+.166,.461,span+.221,.107,'red')
            for s in [-1,1]:
                v=s*(span/2-1.586)
                f.block(x,v,top+.407,.274,.29,.759,'carmine')
                f.block(x,v,top+.71,.383,.617,.152,'copper')
                if art.mid:
                    f.beam((x,v,top+.044),(x,v-.729*s,top+.654),.141,'cedar')
                    if art.high:
                        for a in [-1,1]:f.ball(x+a*.211,v,top+.19,.048,.13,.114,'gold',7,4)
    for q in [-1,1]:
        timber_frame(f,4,22.195,eave,q*5.621,axes)
        x=q*11.289
        f.block(x,0,4.622,.417,d,6.97,'wall')
        f.block(x,0,1.886,.516,d,1.428,'taupe')
        f.block(x,0,2.643,.567,d,.204,'salt')
        parts.append([x,0,.496,d,0,eave])
        segment('侧壁影雕 · 石桥和远山'+str(q))
        g=Facade(-q*pi*.5,-10.979)
        for i in range(3):
            u=(i-1)*3.656
            g.block(u,0,4.652,3.428,.271,3.607,'stone')
            g.block(u,.143,4.644,3.238,.146,3.388,'slate')
            if art.mid:
                for k in range(12):
                    a=u-1.521+k*.253;b=a+.254
                    g.beam((a,.229,4.889+.433*abs(sin(a*2.38+q))),(b,.229,4.889+.433*abs(sin(b*2.38+q))),.031,'taupe')
                if i==1:
                    for k in range(5):
                        xx=u+(k-2)*.546
                        g.block(xx,.239,4.157,.497,.037,.073,'taupe')
                        g.block(xx+.268,.237,3.966,.052,.03,.416,'limestone')
                        g.block(xx,.238,4.258,.537,.023,.024,'taupe')
                else:
                    for k in range(7):
                        xx=u-1.39+k*.438
                        g.line((xx,.236,3.43),(xx+.137,.236,4.517+sin(k)*.183),.018,'taupe',5)
                        for j in range(4):g.beam((xx+.105,.238,4.174+j*.084),(xx+.29,.238,4.331+j*.076),.018,'limestone')
    f.block(0,-6.026,4.576,w,.392,6.923,'wall')
    f.block(0,-6.044,1.841,w,.445,1.344,'taupe')
    parts.append([0,-6.024,w,.406,0,eave])
    segment('三佛莲座与金色供器')
    f.block(0,-2.737,1.723,15.233,4.14,1.197,'red')
    f.block(0,-2.726,2.364,15.57,4.257,.211,'amber')
    parts.append([0,-2.746,15.53,4.254,0,7.309])
    for k in [-1,0,1]:
        shrine(f,k*4.996,-2.869,2.483,3.167 if k==0 else 2.774,'佛')
        if art.mid:
            for q in [-1,1]:art.lantern(Facade(0,4.834),k*5.277+q*1.579,7.283,.943)
    altar(f,parts,5.616,1.636,floor,1.768)
    plate(Facade(0,6.145),4.454,'大雄宝殿',6.842)
    hip(25.384,15.363,eave,2.032,18.211,8.704,1.083,1.367)
    ridge_stupa(eave+3.724)
    place_plan('jieguan-daxiong',parts,heads,walks,datum)

def corridor(left):
    s=-1 if left else 1
    f=Facade(0,0)
    w=3.182;d=8.634;eave=4.538
    parts=[];heads=[[0,0,4.146,9.32,0,5.768]]
    walks=[[0,-4.352,4.347,w,h,h],[0,4.297,5.216,w,h,yard]]
    segment('廊庑 · 镂空花砖与通廊坐凳')
    pave(f,w,d,0)
    for k in range(2):f.block(0,4.56+.423*k,h-.229-k*.179,w+.066,.461,.188,'salt')
    x=s*1.416
    f.block(x,0,2.54,.341,d,3.633,'wall')
    f.block(x,0,1.16,.416,d,.847,'stone')
    parts.append([x,0,.419,d,0,eave])
    for k in range(-1,2):
        u=k*2.818
        for r in (-1,1):
            g=Facade(r*pi/2,r*x+.172)
            g.block(u,.027,2.732,1.989,.122,1.793,'salt')
            g.block(u,.096,2.732,1.783,.078,1.622,'cedar')
            if art.mid:
                for i in range(4):
                    for j in range(3):
                        a=u+(i-1.5)*.413;t=2.721+(j-1)*.49
                        for p in [-1,1]:
                            g.beam((a,.143,t-.238),(a+p*.201,.143,t),.049,'tile')
                            g.beam((a+p*.201,.143,t),(a,.143,t+.238),.049,'clay')
        f.block(s*.893,u,h+.423,.668,2.34,.156,'taupe')
        for r in [-1,1]:
            f.block(s*.891,u+r*.936,h+.199,.518,.197,.41,'stone')
        parts.append([s*.88,u,.656,2.367,0,h+.474])
    for i in range(4):
        v=(i-1.5)*2.651
        art.column(f(-s*1.295,v,h),3.157,.15,True)
        parts.append([-1.299*s,v,.32,.325,0,eave])
        f.block(0,v,4.024,w,.243,.212,'red')
        if art.mid:art.bracket(Facade(-s*pi/2,1.298),s*v,eave-.838,.618)
    f.block(-s*1.292,0,4.184,.242,d,.215,'timber')
    with section_at('硬山廊顶',0,0,0,pi/2):gable(9.49,4.166,eave,.942,.298,False)
    place_plan('jieguan-corridor-'+('l' if left else 'r'),parts,heads,walks,datum)

def walled(key):
    if key=='square':square();return '泉郡接官亭石埕'
    if key=='gate':northgate();return '泉郡接官亭北山门'
    if key=='pool':pond();return '泉郡接官亭放生池'
    if key=='bridge':bridge();return '泉郡接官亭龟山石桥'
    return edges(key)

def square():
    # The stone courtyard ties the different building floors together.
    # An 89.10 m x 66 m quadrangle leaves the existing park paths clear.
    f=Facade(0,0);w=66;d=89.1
    parts=[];heads=[[0,0,w,d,0,yard]]
    walks=[[0,-44.566,44.566,w,yard,yard]]
    segment('庭院 · 双重压边花岗岩铺地')
    f.block(0,0,(yard-2.788)*.5,w,d,2.788+yard-.06,'bluegrey')
    f.block(0,0,yard-.148,w+.027,d+.033,.272,'taupe')
    f.block(0,0,yard-.039,w-.021,d-.014,.063,'stone')
    if art.high:
        for i in range(-32,33):
            f.block(i,0,yard-.011,.014,d-.012,.023,'mould')
        for j in range(-57,58):
            v=j*.772
            f.block(0,v,yard-.011,w-.017,.016,.02,'mould')
        for i in range(-7,8):
            for j in range(-6,7):
                f.block(i*2.35,33.365+j*.805,yard-.012,2.331,.778,.041,'taupe' if (i+j)%5 else 'salt')
        for x in [-9.747,9.747]:
            for j in range(-20,21):
                f.block(x,j*1.676,yard-.012,1.234,1.653,.049,'salt' if j%4==0 else 'taupe')
    for s in [-1,1]:
        for j in range(2):
            x=s*(31.974-1.014*j);v=s*(43.432-1.014*j)
            f.block(x,0,yard-.004,.168,d-1.941*j,.053,'slate' if j==1 else 'salt')
            f.block(0,v,yard-.003,w-1.934*j,.181,.056,'slate' if j==1 else 'salt')
        for t in [-1,1]:
            x=s*28.126;v=t*38.847
            f.block(x,v,yard+.114,6.743,7.496,.328,'bluegrey')
            f.block(x,v,yard+.309,6.91,7.661,.114,'salt')
            f.block(x,v,yard+.366,6.48,7.122,.091,'grass')
            if art.mid:
                for k in range(11):
                    f.ball(x+rng.uniform(-2.96,2.96),v+rng.uniform(-3.22,3.22),yard+.424,rng.uniform(.23,.593),rng.uniform(.211,.627),.28,'grass' if k%3 else 'sage',7,4)
        # Raised side of the forecourt: cap stones above a pronounced fall.
        for j in range(20):
            x=(1.188*j+9.53)*s
            f.block(x,44.592,yard-.318,1.162,.249,.582,'stone')
            if art.high:
                for k in range(4):f.block(x,44.608,yard-.804-.427*k,1.161,.267,.408,'taupe' if (j+k)%3 else 'bluegrey')
    place_plan('jieguan-square',parts,heads,walks,datum)

def northgate():
    f=Facade(0,0);w=17.431;d=6.182
    parts=[];heads=[[0,0,19.444,8.2,0,8.723]]
    walks=[[0,-3.117,3.273,w,.584,.584],[0,3.194,6.871,10.701,.584,-.142]]
    segment('山门 · 白石须弥座与双坡出檐')
    pave(f,w,d,0,.584)
    for j in range(5):
        y=.587-(j+.881)*.146
        f.block(0,3.557+.73*j,(y-1.77)*.5,10.719,.786,y+1.771,'stone')
        f.block(0,3.567+.73*j,y-.106,10.741,.787,.231,'salt')
        if art.mid:
            for k in range(-3,4):
                f.block(k*1.457,3.569+.73*j,y-.017,.024,.724,.049,'bluegrey')
    for s in [-1,1]:
        f.block(s*5.388,5.023,-.365,.44,3.803,1.632,'taupe')
        f.beam((s*5.384,3.133,1.279),(s*5.384,6.867,.449),.411,'salt')
        parts.append([s*5.418,4.979,.417,3.881,0,1.451])
        for v,y in [(3.18,1.017),(6.831,.298)]:
            f.block(s*5.423,v,y,.573,.568,1.173,'taupe')
            f.ball(s*5.423,v,y+.661,.294,.29,.397,'limestone',9,5)
    segment('三门石框与红砖门堵')
    for s in [-1,1]:
        for x,width in [(3.168,1.664),(7.437,2.529)]:
            f.block(x*s,0,2.988,width,d,5.032,'wall')
            f.block(x*s,0,1.11,width+.073,d+.16,1.286,'stone')
            f.block(x*s,0,1.797,width+.092,d+.214,.157,'salt')
            parts.append([s*x,0,width+.091,d,0,5.338])
            for t in [-1,1]:
                g=Facade(0 if t==1 else pi,d*.5)
                art.lattice(g,x*s,3.035,width-.256,2.069,4 if width>2 else 3)
                if art.high:
                    for k in range(5):
                        g.block(x*s,.064,4.187+k*.157,width,.081,.027,'lime')
        for u in [2.243,4.072,6.089]:
            for q in [-1,1]:
                v=q*2.771
                f.block(u*s,v,2.637,.326,.471,4.223,'stone')
                f.block(u*s,v,.925,.443,.539,.694,'taupe')
                f.block(u*s,v,4.229,.461,.517,.228,'salt')
                parts.append([u*s,v,.347,.472,0,4.634])
        f.block(5.083*s,0,4.709,2.218,6.167,1.28,'wall')
        f.block(5.093*s,0,4.027,2.343,d+.172,.357,'stone')
        for t in [-1,1]:
            x=5.096*s+t*.899
            f.block(x,-.216,2.222,.121,1.303,3.239,'red')
            f.block(x,-.216,.759,.321,1.373,.274,'salt')
            parts.append([x,-.212,.183,1.27,0,3.819])
        f.block(s*2.021,-.246,2.373,.137,2.209,3.633,'carmine')
        parts.append([s*2.018,-.246,.137,2.219,0,4.131])
        for j in range(6):
            f.block(s*1.934,.667-j*.373,2.373,.093,.328,3.617,'red')
            if art.mid:
                for k in range(7):f.ball(s*1.871,.669-j*.373,.874+k*.469,.059,.061,.057,'oldgold',6,4)
        art.lantern(Facade(0,3.414),s*4.986,3.864,.694)
    f.block(0,0,5.011,4.763,d,.826,'wood')
    f.block(0,0,4.44,4.767,d+.09,.437,'stone')
    axes=[-8.284,-6.127,-4.077,-2.29,2.29,4.077,6.127,8.284]
    for s in [-1,1]:
        timber_frame(f,2,17.368,5.893,s*2.924,axes)
        for x in [-8.346,8.346]:
            stonepost(f,x,s*2.901,.608,5.037,.188)
        for x in axes:f.block(x,s*1.438,5.466,.156,3.221,.216,'red')
    plate(Facade(0,3.271),4.138,'泉郡接官亭',4.728)
    hip(19.488,8.136,5.849,1.361,14.61,3.637,.892,.971)
    place_plan('jieguan-gate',parts,heads,walks,datum)

def pond():
    material('ripples','70988b',.237,.231)
    material('celadon','82a89d',.201,.198)
    material('darkwater','416966',.162,.271)
    f=Facade(0,0)
    parts=[];heads=[];walks=[]
    top=-.343
    depth=13.922;width=21.873
    segment('山门外放生池 · 切角石岸与池心')
    for s in (-1,1):
        outline=[(2.303,-depth),(16.517,-depth),(19.727,-12.529),(width,-8.717),(width,8.543),(18.917,12.644),(15.145,depth),(2.303,depth)]
        vertices=[tuple(f(s*u,v,top)) for u,v in outline]
        craft.part.add(vertices,[tuple(reversed(range(8))) if s>0 else tuple(range(8))],'darkwater')
        heads.append([s*10.946,0,21.792,27.74,0,.086])
        parts.append([s*10.129,0,15.576,27.848,0,.542])
        parts.append([s*19.563,-.224,4.133,19.573,0,.539])
        for i,((a,b),(c,d)) in enumerate(zip(outline,outline[1:])):
            x=(a+c)*s*.5;y=(b+d)*.5
            l=math.hypot(c-a,d-b)
            t=atan2(b-d,(c-a)*s)
            g=Facade(t,0,0,x,-y)
            g.block(0,0,-1.732,l+.154,.684,3.421,'bluegrey')
            g.block(0,0,-.089,l+.192,.804,.252,'salt')
            g.block(0,0,.156,l+.059,.542,.323,'stone')
            kmax=max(2,round(l/1.474))
            for k in range(kmax):
                u=(k+.5)*l/kmax-l/2
                g.block(u,0,.333,l/kmax-.016,.636,.124,'limestone' if k%4 else 'taupe')
                if art.mid:
                    for j in range(6):
                        g.block(u,0,-.386-j*.417,l/kmax-.024,.697,.392,'taupe' if (j+k)%4 else 'rock')
            if i in (1,2,4,5):
                g.block(0,-.03,-.171,l+1.225,1.857,.326,'grass')
                for k in range(8):
                    u=(k-3.5)*l/8
                    g.ball(u,s*.334,.241,rng.uniform(.434,.816),.611,rng.uniform(.364,.871),'grass' if k%2 else 'sage',7,5)
        if art.mid:
            segment('水纹与荷叶 · '+str(s))
            for i in range(214 if art.high else 67):
                x=rng.uniform(2.72,19.48);v=rng.uniform(-12.882,12.811)
                if x>15.18 and abs(v)>9.831:continue
                p=f(x*s,v,top+.008)
                w=rng.uniform(.164,.707);k0=rng.uniform(-.039,.046)
                panel([[p+ex*(w*j)+ey*(dy+k0*cos(j*3.742)) for j in [-1,-.537,.013,.632,1]] for dy in [-.021,.021]],'ripples' if i%5 else 'celadon')
            if art.high:
                for i in range(21):
                    x=rng.uniform(6.13,16.661)
                    v=rng.choice([-1,1])*rng.uniform(9.343,12.176)
                    for j in range(5):
                        u=x+rng.uniform(-.797,.797);y=v+rng.uniform(-.612,.612)
                        r=rng.uniform(.084,.227)
                        f.ball(s*u,y,top+.029,r,r*.867,.021,'leafdark' if j%3 else 'grass',8,3)
                    if i%2:
                        f.line((s*x,v,top+.017),(s*x,v,top+.233),.014,'leafdark')
                        for j in range(8):
                            a=j*tau/8
                            f.ball(s*x+.074*sin(a),v+.074*cos(a),top+.252,.061,.067,.093,'rose' if j%3 else 'marble',6,4)
    place_plan('jieguan-pool',parts,heads,walks,datum)

def lotus_cap(f,x,v,y,r):
    p=f(x,v,y)
    lathe(p.x,p.y,[(y,r*.774),(y+r*.414,r*.777),(y+r*.516,r),(y+r*.821,r*.747),(y+r*1.032,r*.691),(y+r*1.561,r*.456),(y+r*1.921,.019)],'salt',10 if art.mid else 6)
    if art.high:
        for i in range(8):
            a=tau*i/8
            f.ball(x+r*.538*cos(a),v+r*.538*sin(a),y+r*.997,.374*r,.297*r,.552*r,'taupe' if i%2==0 else 'limestone',6,4)

def bridge():
    f=Facade(0,0)
    h=.247;span=28.212
    parts=[];heads=[];walks=[[0,-14.186,14.186,4.713,h,h]]
    segment('龟山石桥 · 四跨条石梁板')
    for k in range(-2,3):
        v=k*7.03
        f.block(0,v,-1.433,5.12,.917,2.458,'bluegrey')
        f.block(0,v,-.413,5.527,1.191,.363,'stone')
        for s in [-1,1]:
            f.block(s*2.693,v,-.529,.452,.917,.712,'taupe')
            f.block(s*2.699,v,-.288,.521,.977,.181,'salt')
    f.block(0,0,-.148,4.994,span,.381,'stone')
    for i in range(6):
        x=(i-2.5)*.828
        for j in range(8):
            f.block(x,(j-3.5)*span/8,h-.124,.812,span/8-.028,.257,'taupe' if (i+3*j)%4 else 'limestone')
    heads.append([0,0,4.956,span,0,h])
    segment('抱鼓栏杆 · 莲苞望柱与海棠栏板')
    for s in [-1,1]:
        x=s*2.354
        parts.append([x,0,.316,span,0,h+1.651])
        for k in range(17):
            v=(k-8)*span/16
            f.block(x,v,h+.526,.266,.277,1.169,'stone')
            f.block(x,v,h+.126,.353,.389,.311,'bluegrey')
            f.block(x,v,h+1.067,.324,.323,.126,'limestone')
            lotus_cap(f,x,v,h+1.126,.164)
            if k==16:continue
            t=v+span/32
            f.block(x,t,h+.232,.201,span/16,.177,'taupe')
            f.block(x,t,h+.941,.193,span/16,.174,'salt')
            f.block(x,t,h+.461,.123,span/16,.274,'stone')
            if art.mid:
                for j in range(3):
                    u=t+(j-1)*.467
                    f.block(x,u,h+.666,.132,.079,.496,'stone')
                    for a in [-1,1]:
                        f.beam((x,u,h+.656),(x,u+a*.207,h+.871),.059,'limestone')
                if art.high:
                    f.block(x+.071*s,t,h+.47,.051,1.376,.186,'bluegrey')
                    for j in range(-3,4):
                        f.ball(x+.093*s,t+.166*j,h+.478,.028,.058,.063,'limestone',6,3)
    segment('门前三阶与园侧石阶')
    for s,count,wid,low in [(-1,3,4.872,-.141),(1,13,5.478,-1.851)]:
        d=.427*count
        for i in range(count):
            v=s*(14.336+i*.427)
            top=h+(low-h)*(i+.811)/count
            f.block(0,v,(top-3.314)*.5,wid,.44,top+3.314,'bluegrey')
            f.block(0,v,top-.087,wid+.041,.459,.185,'limestone')
        if s>0:
            walks.append([0,14.085,14.14+d,wid,h,low])
            for u in [-1,1]:
                x=u*2.537
                for z in [.189,.917]:
                    f.beam((x,14.106,h+z),(x,14.151+d,low+z),.187,'stone')
                for j in range(5):
                    t=j/4;v=14.128+t*d;y=h+(low-h)*t
                    f.block(x,v,y+.381,.264,.344,1.214,'taupe')
                    lotus_cap(f,x,v,y+.98,.153)
                parts.append([x,14.121+d/2,.231,d,0,h+1.443])
        else:walks.append([0,-14.149-d,-14.095,wid,low,h])
    place_plan('jieguan-bridge',parts,heads,walks,datum)

def edges(key):
    if key=='wulun':wulun();return '泉郡接官亭五轮石塔'
    if key=='octagon':garden_pavilion();return '泉郡接官亭重檐八角石亭'
    return lanes(key)

def stone_cap(radius,core,z,high,curve,nr=8):
    w=math.tan(pi/nr)
    count=12 if art.high else 6 if art.mid else 4
    rows=6 if art.high else 4 if art.mid else 2
    for i in range(nr):
        g=Facade(tau*i/nr,0)
        def point(u,t):
            r=radius*(1-t)+core*t
            return g(u*r*w,r,z+high*t*(.577+.423*t)+curve*(1-t)**2.1*abs(u)**4)
        mesh=[[point(j*2/count-1,k/rows) for j in range(count+1)] for k in range(rows+1)]
        thick=.094 if radius<1.5 else .148
        panel(mesh,'bluegrey')
        under=[[v-ez*thick for v in line] for line in mesh]
        panel(under,'stone',True)
        panel([under[0],mesh[0]],'salt')
        for j in range(count):
            rod(mesh[0][j],mesh[0][j+1],thick*1.104,'taupe')
            if not art.mid:continue
            p=(j+.5)*2/count-1
            for k in range(rows):
                tube(point(p,k/rows),point(p,(k+1)/rows),thick*.321,'taupe' if j%2 else 'stone',5,caps=False)
        for k in range(rows):
            rod(mesh[k][0],mesh[k+1][0],thick*1.431,'salt')
        a=mesh[0][0]
        tube(a,a+g.n*thick*(1.393 if radius<1.5 else 2.138)+ez*thick*1.503,thick*.768,'stone',7,thick*.228)

def wulun():
    f=Facade(0,0)
    segment('三层方基与束腰六角须弥座')
    for i in range(3):
        w=2.661-.286*i;z=yard+.218*i
        f.block(0,0,z+.091,w,w,.19,'bluegrey' if not i else 'stone')
        f.block(0,0,z+.19,w+.09,w+.084,.077,'salt')
    z0=yard+.682
    lathe(0,0,[(z0,.989),(z0+.083,1.021),(z0+.174,.927),(z0+.263,.831),(z0+.333,.87),(z0+.392,.732),(z0+.972,.732),(z0+1.017,.853),(z0+1.11,.893),(z0+1.21,.972),(z0+1.287,.951)],'taupe',6,0)
    for i in range(6):
        g=Facade(tau*i/6,.637)
        for j in range(3):
            t=z0+.356+.222*j
            g.line((.352,0,t),(.352,0,t+.21),.056,'bluegrey',8)
            g.line((.352,0,t+.188),(.352,0,t+.227),.068,'salt',8)
        if i==0:
            g.block(0,.02,z0+.671,.393,.083,.514,'slate')
            g.ball(0,.044,z0+.796,.18,.053,.168,'slate',10,5)
            g.ball(0,.101,z0+.646,.109,.059,.139,'stone',8,5)
            g.ball(0,.117,z0+.788,.064,.057,.078,'stone',8,5)
        elif i%2:
            for s in [-1,1]:
                g.block(.043*s,.014,z0+.669,.069,.057,.316,'bluegrey')
                g.block(-.032*s,.017,z0+.676+.127*s,.174,.052,.052,'bluegrey')
                g.block(-.092*s,.021,z0+.741+.117*s,.042,.046,.093,'bluegrey')
        else:
            g.ball(0,.042,z0+.621,.113,.043,.127,'bluegrey')
            g.block(0,.038,z0+.743,.106,.074,.147,'bluegrey')
            g.block(0,.034,z0+.829,.164,.071,.042,'bluegrey')
    segment('第一层 · 瓜楞鼓腹与两向莲瓣')
    b=z0+1.291
    lathe(0,0,[(b,.732),(b+.136,.621),(b+.198,.76),(b+.529,.767),(b+.634,.642),(b+.706,.718),(b+.768,.752)],'bluegrey',24)
    n=24 if art.high else 16 if art.mid else 10
    for i in range(n):
        t=tau*i/n
        oval((.713*cos(t),.713*sin(t),b+.389),(.113,.093,.221),'stone',7,5,t)
        for s in [-1,1]:
            y=b+.387+s*.292
            oval((.662*cos(t),.662*sin(t),y),(.163,.092,.113),'salt',7,4,t)
    segment('第二层 · 卵形塔身和结跏趺坐佛龛')
    b+=.784
    lathe(0,0,[(b,.519),(b+.104,.651),(b+.347,.714),(b+.678,.683),(b+.922,.588),(b+1.197,.316),(b+1.244,.397)],'stone',24 if art.mid else 12)
    f.block(0,.704,b+.397,.638,.109,.618,'slate')
    f.line((0,.659,b+.711),(0,.761,b+.711),.32,'slate',16)
    f.ball(0,.807,b+.304,.179,.094,.194,'taupe',9,5)
    f.ball(0,.823,b+.589,.119,.111,.139,'salt',9,6)
    f.ball(0,.799,b+.718,.093,.074,.061,'bluegrey',8,4)
    for s in [-1,1]:
        f.ball(s*.11,.847,b+.216,.139,.114,.074,'taupe',7,4)
        f.line((s*.153,.794,b+.484),(s*.171,.914,b+.337),.045,'salt')
        f.line((s*.171,.914,b+.337),(s*.032,.944,b+.319),.047,'salt')
    segment('八角攒尖与三层相轮')
    c=b+1.232
    stone_cap(1.016,.15,c,.477,.239)
    top=c+.448
    lathe(0,0,[(top,.197),(top+.132,.228),(top+.664,.066),(top+.896,.031)],'stone',10)
    for j in range(3):
        r=.271-j*.037;z=top+.154+j*.172
        lathe(0,0,[(z,r*.537),(z+.024,r),(z+.089,r),(z+.132,r*.591)],'salt',14)
    place_plan('jieguan-wulun',[[0,0,2.739,2.738,0,top+.89]],[],[],datum)

def garden_pavilion():
    f=Facade(0,0)
    parts=[];walks=[];heads=[[0,0,9.453,9.46,0,8.147]]
    segment('八角石亭 · 八道条石、长靠与栏板')
    for i in range(3):
        r=4.693-i*.341
        lathe(0,0,[(yard+.144*i-.011,r),(yard+.144*(i+1),r-.029)],'taupe' if i==1 else 'stone',8,pi/8)
    top=yard+.432
    for j in range(12):
        a=(j-6)*.699;b=a+.699
        z=abs((a+b)*.5)
        walks.append([0,a,b,min(8.546,11.374-2*z),top if z<3.51 else top-.29,top if z<3.51 else top-.29])
    for k in range(8):
        a=k*tau/8;g=Facade(a,3.128)
        p=g(1.296,0,0)
        stonepost(g,1.296,0,top,4.214,.164)
        parts.append([p.x,-p.y,.423,.421,0,4.592])
        if k%2:
            for z,w,d,l,m in [(top+.369,2.416,.446,.159,'stone'),(top+.786,2.446,.127,.546,'taupe'),(top+1.163,2.557,.221,.162,'salt')]:
                g.block(0,-.091,z,w,d,l,m)
            for s in [-1,1]:
                g.block(s*.929,-.101,top+.142,.163,.389,.323,'bluegrey')
                g.block(s*.754,-.23,top+.813,.104,.103,.699,'stone')
            q=g(0,-.119,0)
            parts.append([q.x,-q.y,2.453,.446,-a,top+1.281])
        g.block(0,0,4.261,2.821,.266,.311,'taupe')
        for j in range(4):
            g.block(1.184,.118*j,4.271+j*.117,.39+.123*j,.322,.118,'stone' if j%2 else 'bluegrey')
        g.beam((1.318,.184,4.398),(.08,-2.934,5.239),.194,'bluegrey')
        g.block(0,-1.063,5.566,1.837,.218,.312,'limestone')
        g.block(.881,-1.062,5.22,.228,.226,.931,'taupe')
        if art.mid:
            for j in range(-4,5):g.block(j*.18,-1.091,5.169,.073,.144,.716,'stone')
    segment('重檐与宝珠顶')
    stone_cap(4.232,1.976,4.618,.786,.754)
    stone_cap(2.843,.206,5.794,1.499,.526)
    lathe(0,0,[(7.238,.229),(7.475,.287),(7.558,.157),(7.813,.267),(7.923,.197),(8.176,.014)],'salt',12)
    segment('亭中圆桌和石鼓凳')
    lathe(0,0,[(top,.391),(top+.1,.494),(top+.39,.227),(top+.681,.394),(top+.722,.851),(top+.851,.833)],'stone',18)
    parts.append([0,0,1.442,1.442,0,top+.85])
    for k in range(4):
        a=(k+.5)*pi/2;x=cos(a)*1.362;y=sin(a)*1.362
        lathe(x,y,[(top,.213),(top+.103,.189),(top+.216,.254),(top+.41,.188),(top+.456,.258)],'taupe',12)
        parts.append([x,-y,.453,.453,0,top+.49])
    place_plan('jieguan-octagon',parts,heads,walks,datum)

def lanes(key):
    if key=='huangjia':marshal();return '泉郡接官亭黄甲元帅殿'
    if key=='hjgate':entrance();return '黄甲元帅殿门厅'
    if key in ('hje','hjw'):
        link(key=='hje')
        return '黄甲元帅殿'+('东' if key=='hje' else '西')+'廊'
    return compound_edges(key)

def marshal():
    f=Facade(0,0);w=14.588;d=8.733;eave=5.979
    parts=[];heads=[[0,0,16.689,10.418,0,9.137]]
    walks=[[0,-4.381,4.389,w,h,h],[0,4.361,5.743,8.73,h,yard]]
    segment('帅殿 · 石基红墙与门槛')
    pave(f,w,d,0)
    for k in range(3):f.block(0,4.607+k*.446,h-.213-k*.119,8.741,.466,.223,'limestone')
    f.block(0,-4.108,3.176,w,.413,4.891,'wall')
    f.block(0,-4.176,1.444,w+.067,.477,1.367,'taupe')
    parts.append([0,-4.115,w,.471,0,eave])
    axes=[-6.843,-2.188,2.188,6.843]
    for q in [-1,1]:
        x=7.049*q
        f.block(x,0,3.16,.417,d,4.844,'wall')
        f.block(x,0,1.38,.527,d,1.247,'stone')
        f.block(x,0,2.032,.563,d,.175,'salt')
        parts.append([x,0,.472,d,0,eave])
        art.lattice(Facade(-q*pi/2,-6.824),0,3.296,6.519,2.271,8)
        g=Facade(0,2.45)
        f.block(4.651*q,2.257,2.882,4.827,.293,4.273,'wall')
        f.block(4.651*q,2.308,1.336,4.826,.397,1.193,'taupe')
        parts.append([4.651*q,2.307,4.866,.366,0,eave-.448])
        art.lattice(g,4.642*q,3.187,4.077,2.568,5)
        f.block(1.982*q,1.389,2.429,.183,1.922,3.359,'carmine')
        f.block(1.944*q,1.347,2.428,.239,1.699,2.964,'cedar')
        f.block(1.924*q,1.351,2.422,.318,1.449,2.762,'red')
        parts.append([1.972*q,1.409,.237,1.916,0,4.347])
        if art.mid:
            for j in range(5):
                for k in range(7):
                    f.ball(1.744*q,.738+j*.303,1.251+k*.377,.049,.044,.056,'copper',6,4)
            art.lantern(Facade(0,4.43),q*4.359,5.187,.923)
        timber_frame(f,2,14.101,eave,q*3.907,axes)
    for u in axes:
        stonepost(f,u,3.916,h,5.136,.219)
        f.block(u,0,5.581,.271,8.436,.334,'wood')
        f.block(u,0,5.897,.274,8.561,.157,'red')
        parts.append([u,3.927,.557,.513,0,5.541])
    f.block(0,2.276,4.877,4.687,.418,1.387,'carmine')
    f.block(0,2.342,4.172,4.686,.571,.292,'stone')
    plate(Facade(0,4.127),3.919,'黄甲元帅殿',4.517)
    segment('主龛 · 帅像、铠甲与两侧兵器架')
    f.block(0,-2.838,1.316,4.694,1.865,1.131,'cedar')
    f.block(0,-2.835,1.914,4.879,2.13,.179,'amber')
    parts.append([0,-2.842,4.911,2.117,0,5.069])
    f.block(0,-3.868,3.567,5.039,.234,3.586,'red')
    f.block(0,-3.695,3.464,4.872,.156,3.301,'carmine')
    f.line((0,-3.604,3.617),(0,-3.504,3.617),1.393,'oldgold',24)
    icon(0,-2.769,2.009,0,1.879,3,'元帅')
    f.ball(0,-2.701,4.278,.349,.387,.256,'copper',11,6)
    f.ball(0,-2.725,4.576,.153,.158,.199,'red',9,5)
    for s in [-1,1]:
        x=.425*s
        f.ball(x,-2.716,3.438,.217,.258,.174,'oldgold',10,5)
        f.block(x,-2.723,3.322,.421,.43,.149,'copper')
        for i in range(4):f.ball(s*(.017+i*.063),-2.446,3.415,.032,.089,.286+.033*i,'ink',7,4)
        for j in range(3):
            t=s*(1.435+j*.258)
            f.line((t,-2.646,1.977),(t,-2.641,4.522),.033,'amber',6)
            f.line((t,-2.641,4.356),(t,-2.641,4.817),.079,'copper',8,.013)
            if j==0:f.line((t,-2.652,4.288),(t+s*.173,-2.643,4.6),.046,'gold',6,.021)
        f.block(1.632*s,-2.791,2.247,.864,.326,.618,'red')
        if art.mid:
            for i in range(6):
                x=s*(.158+i*.116)
                for j in range(4):f.ball(x,-2.307-j*.009,2.329+.113*j,.074,.042,.077,'copper' if (i+j)%3 else 'gold',7,4)
    altar(f,parts,3.736,-.466,h,1.041)
    hip(16.68,10.514,eave,1.335,11.633,5.326,.806,.916)
    place_plan('jieguan-huangjia',parts,heads,walks,datum)

def entrance():
    f=Facade(0,0);eave=4.732
    parts=[];heads=[[0,0,16.031,6.116,0,7.176]]
    walks=[[0,-2.524,2.528,14.517,.601,.601]]
    segment('黄甲元帅殿 · 砖石门厅与两侧值房')
    pave(f,14.599,5.008,0,.601)
    for s in [-1,1]:
        x=s*4.589
        f.block(x,0,2.581,5.316,4.934,4.06,'wall')
        f.block(x,0,1.068,5.383,5.019,1.017,'stone')
        parts.append([x,0,5.419,4.99,0,4.657])
        for t in [-1,1]:
            g=Facade(0 if t==1 else pi,2.493)
            art.lattice(g,x,2.464,3.688,1.917,5)
            g.block(1.907*s,0,2.041,.281,.421,3.038,'stone')
            g.block(1.913*s,.089,.858,.469,.454,.636,'taupe')
            if art.mid:art.lantern(g,x,3.749,.771)
        f.block(1.662*s,-.664,1.996,.174,1.554,2.764,'red')
        f.block(1.664*s,-.732,.736,.364,1.787,.337,'stone')
        parts.append([1.664*s,-.691,.397,1.766,0,3.418])
        f.block(5.956*s,2.477,2.271,.238,.438,3.38,'timber')
        stonepost(f,6.977*s,2.478,.6,4.077,.185)
    f.block(0,0,3.952,4.167,5.017,.987,'timber')
    f.block(0,0,3.371,4.232,5.287,.251,'stone')
    for s in [-1,1]:
        timber_frame(f,1,14.487,eave,s*2.36,[-6.92,-1.961,1.961,6.92])
    plate(Facade(0,2.734),3.443,'黄甲元帅',3.632)
    gable(15.826,6.357,eave,1.219,.554)
    place_plan('jieguan-hjgate',parts,heads,walks,datum)

def link(left):
    f=Facade(0,0)
    s=-1 if left else 1
    parts=[];walks=[[0,-4.47,4.481,2.589,.621,.621]]
    segment('天井边廊 · 木构灰砖墙脚')
    pave(f,2.586,8.889,0,.621)
    f.block(s*1.138,0,2.352,.301,8.814,3.532,'wall')
    f.block(s*1.128,0,.998,.341,8.832,.852,'taupe')
    f.block(s*1.125,0,1.446,.373,8.848,.093,'stone')
    g=Facade(-s*pi/2,-.963)
    parts.append([s*1.127,0,.328,8.86,0,4.355])
    for k in [-1,0,1]:
        x=k*2.71
        art.lattice(g,x,2.497,2.252,1.694,4)
    for j in range(4):
        v=(j-1.5)*2.734
        art.column(f(-s*1.108,v,.63),3.143,.134)
        parts.append([-s*1.108,v,.293,.274,0,4.187])
        f.block(0,v,3.872,2.716,.242,.218,'wood')
    f.block(-s*1.084,0,3.927,.244,8.863,.281,'red')
    g=Facade(-s*pi/2,1.194)
    art.frieze(g,8.741,3.629,.041)
    if art.mid:
        for t in [-1,1]:art.lantern(g,t*2.684,3.274,.652)
    with section_at('红瓦顶',0,0,0,pi/2):gable(9.534,3.299,4.214,.648,.185,False)
    place_plan('jieguan-'+('hje' if left else 'hjw'),parts,[[0,0,3.353,9.575,0,5.065]],walks,datum)

def compound_edges(key):
    if key=='westgate':westgate();return '泉郡接官亭西山门'
    if key=='guest':guest();return '泉郡接官亭客堂'
    if key=='walls':walls();return '泉郡接官亭红砖围墙'
    return more(key)

def westgate():
    f=Facade(0,0)
    w=10.226;d=4.832;eave=4.639
    parts=[];heads=[[0,0,11.862,6.499,0,6.968]]
    walks=[[0,-2.492,2.489,w,.591,.591],[0,2.466,4.511,6.232,.591,.182]]
    segment('西山门 · 石框和木栅门')
    pave(f,w,d,0,.591)
    for i in range(3):
        f.block(0,2.741+i*.686,.361-i*.136,6.235,.72,.221,'salt' if i%2 else 'taupe')
    for s in [-1,1]:
        x=3.443*s
        f.block(x,0,2.403,3.351,4.77,3.812,'wall')
        f.block(x,0,.866,3.396,4.904,1.142,'stone')
        f.block(x,0,1.482,3.417,4.934,.162,'salt')
        f.block(s*1.586,-.509,2.02,.163,1.77,2.797,'red')
        parts.append([x,0,3.351,4.879,0,4.129])
        parts.append([s*1.586,-.511,.196,1.776,0,3.619])
        for q in [-1,1]:
            g=Facade(0 if q==1 else pi,2.392)
            g.block(s*1.778,.074,2.109,.266,.417,3.086,'stone')
            g.block(s*1.781,.128,.886,.517,.477,.583,'taupe')
            g.block(x,.11,1.711,3.181,.181,.436,'carmine')
            art.lattice(g,x,2.614,2.149,1.637,4)
            if art.mid:
                art.lantern(g,2.171*s,3.59,.633)
                art.bracket(g,x,eave-.816,.624)
    f.block(0,0,3.859,3.638,d,1.135,'red')
    f.block(0,0,3.298,3.936,d+.442,.198,'stone')
    for s in [-1,1]:
        timber_frame(f,1,10.295,eave,2.313*s,[-4.942,-1.941,1.941,4.942])
        for x in [-4.856,4.856]:stonepost(f,x,2.398*s,.616,3.804,.167)
    plate(Facade(0,2.761),3.304,'接官亭',3.764)
    gable(11.679,6.353,eave,1.079,.564)
    place_plan('jieguan-westgate',parts,heads,walks,datum)

def guest():
    f=Facade(0,0)
    parts=[];w=25.82;d=8.187;eave=5.843
    segment('西侧客堂 · 五间披檐与待客厅')
    pave(f,w,d,0)
    axes=[-12.422,-7.341,-2.547,2.547,7.341,12.422]
    walks=[[0,-4.134,4.154,w,h,h],[0,4.061,5.444,11.678,h,yard]]
    heads=[[0,0,27.294,9.986,0,8.654]]
    for k in range(3):f.block(0,4.357+k*.451,h-.181-k*.111,11.678,.466,.184,'stone')
    f.block(0,-3.889,3.136,w,.412,4.876,'wall')
    f.block(0,-3.876,1.276,w,.463,1.076,'taupe')
    parts.append([0,-3.881,w,.444,0,eave])
    for s in [-1,1]:
        timber_frame(f,2,w,eave,3.732*s,axes)
        x=s*12.713
        f.block(x,0,3.078,.457,d,4.788,'wall')
        f.block(x,0,1.23,.511,d,1.019,'stone')
        parts.append([x,0,.459,d,0,eave])
        u=s*7.587
        f.block(u,1.421,2.977,10.215,.298,4.519,'wall')
        f.block(u,1.503,1.108,10.314,.447,.813,'stone')
        parts.append([u,1.478,10.197,.471,0,eave])
        f.block(2.598*s,-1.027,3.134,.281,5.428,4.942,'timber')
        parts.append([2.603*s,-1.038,.289,5.408,0,eave])
        for i in range(2):
            xx=(4.956+i*4.894)*s
            art.lattice(Facade(0,1.662),xx,3.124,4.479,3.059,6)
            art.lattice(Facade(pi,4.133),xx,3.21,3.879,2.861,5)
            if art.mid:art.lantern(Facade(0,4.028),xx,4.698,.833)
        f.block(s*2.403,.526,2.321,.128,1.782,3.032,'red')
        parts.append([s*2.401,.523,.151,1.764,0,3.914])
    for u in axes:
        art.column(f(u,3.617,h),4.208,.182,True)
        parts.append([u,3.627,.465,.463,0,5.349])
        f.block(u,0,5.321,.307,8.172,.36,'timber')
    plate(Facade(0,3.872),3.241,'客堂',4.57)
    segment('茶桌、长凳与木椅')
    for s in [-1,1]:
        u=1.468*s
        f.block(u,-1.493,1.583,1.122,1.863,.139,'tea')
        for a in [-1,1]:
            for b in [-1,1]:
                f.block(u+a*.428,-1.492+b*.764,1.149,.089,.093,.774,'timber')
                if art.mid:
                    f.line((u+.239*a,-1.491+b*.516,1.662),(u+.239*a,-1.491+b*.516,1.769),.063,'marble',8,.071)
            v=-1.491+a*1.469
            f.block(u,v,1.218,.789,.548,.114,'wood')
            f.block(u,v+a*.236,1.532,.764,.069,.687,'board')
            for t in [-1,1]:f.block(u+t*.268,v,.974,.093,.239,.448,'timber')
        parts.append([u,-1.491,1.115,3.511,0,1.993])
    gable(27.261,9.954,eave,1.653,.808)
    place_plan('jieguan-guest',parts,heads,walks,datum)

def walls():
    parts=[];heads=[]
    # Leave a 17.5 m north and 10.3 m west opening for the gates.
    edges=[(-20.636,44.317,23.756,0),(20.636,44.317,23.756,0),(0,-44.232,65.669,pi),
           (-32.656,.04,88.567,pi/2),(32.661,-17.603,53.474,-pi/2),(32.661,31.797,25.215,-pi/2)]
    for j,(x,v,w,a) in enumerate(edges):
        g=Facade(a,0,0,x,-v)
        segment('围墙 · 石脚砖墙与瓦帽 '+str(j+1))
        parts.append([x,v,w,.437,-a,3.029])
        g.block(0,0,.102,w,.506,1.719,'rock')
        g.block(0,0,1.994,w,.366,2.183,'wall')
        g.block(0,0,.964,w+.018,.51,.147,'limestone')
        for z,depth,l,c in [(2.786,.431,.194,'lime'),(2.92,.562,.111,'red'),(3.027,.664,.164,'roof'),(3.157,.342,.136,'tile')]:
            g.block(0,0,z,w+.081,depth,l,c)
        count=round(w/4.104)
        for k in range(count+1):
            u=w*(k/count-.5)
            g.block(u,0,1.852,.406,.472,2.163,'clay')
            g.block(u,0,.906,.473,.557,.402,'stone')
            g.block(u,0,2.823,.544,.622,.226,'salt')
            g.block(u,0,3.056,.687,.754,.216,'roof')
            if k==count:continue
            t=u+w*.5/count
            if k%3==1:
                g.block(t,0,1.934,1.492,.453,1.227,'stone')
                g.block(t,0,1.935,1.341,.519,1.092,'cedar')
                if art.mid:
                    for n in range(3):
                        for q in [-1,1]:
                            a1=t+(n-1)*.411
                            for s in [-1,1]:
                                for r in (-1,1):g.beam((a1,.287*r,1.934+s*.463),(a1+q*.203,.287*r,1.941),.044,'clay')
            if art.high:
                for t0 in [1.27,1.547,1.908,2.291,2.58]:
                    g.block(t,0,t0,w/count-.341,.381,.017,'mortar')
        if art.mid:
            n=round(w/(.231 if art.high else .649))
            for k in range(n):
                u=w*((k+.5)/n-.5)
                g.line((u,0,3.161),(u,.401,2.987),.087,'tile',6)
                g.line((u,0,3.161),(u,-.401,2.987),.087,'tile',6)
    place_plan('jieguan-walls',parts,heads,[],datum)

def more(key):
    if key=='ficus':
        segment('围根石池与贴地盘根')
        lathe(0,0,[(yard-.061,2.672),(yard+.174,2.68),(yard+.23,2.722),(yard+.384,2.694)],'stone',12,pi/12)
        lathe(0,0,[(yard+.373,2.526),(yard+.421,2.444)],'cedar',12,pi/12)
        ficus(V((0,0,yard+.363)),1.02,11)
        place_plan('jieguan-ficus',[[0,0,4.166,4.267,0,6.106]],[[0,0,10.85,10.87,0,12.532]],[],datum)
        return '泉郡接官亭古榕'
    return monastery(key)

def ficus(root,scale,seed):
    from random import Random
    r=Random(seed)
    material('bark','655541',.96)
    material('peel','80694b')
    material('umbrage','354e31')
    material('olivebough','4e6938')
    material('litbough','647c42')
    def point(x,y,z):return root+scale*V((x,y,z))
    def limb(p,q,w,d,m='bark'):
        tube(p,q,w*scale,m,9 if art.high else 6,d*scale)
    def radial(t,d,h):return point(cos(t)*d,sin(t)*d,h)
    top=point(.13,-.091,3.638)
    limb(root,top,.736,.541)
    for i in range(12):
        t=tau*i/12
        v=radial(t,.792,0)
        q=radial(t+.231,1.339,.097)
        tip=radial(t+.327,2.198,.048)
        limb(v,q,.233,.145)
        limb(q,tip,.147,.067,'peel')
        limb(v,radial(t+.311,.595,2.132),.285,.243,'peel' if i%3 else 'bark')
        limb(radial(t+.311,.595,2.072),top,.24,.227)
        if art.mid:limb(tip,radial(t+.553,2.216,.046),.067,.027)
    segment('枝冠 · 曲干、横枝与垂生气根')
    for i in range(15):
        t=i*2.39996
        d=r.uniform(3.738,5.209)*(1-.59*(i/14)**3)
        z=5.992+i*.329+r.uniform(-.521,.773)
        pts=[point(.065,-.032,2.443+r.random()),radial(t-.33,d*.212,z*.716),radial(t,d*.623,z*.813),radial(t+.08,d,z)]
        for j in range(3):limb(pts[j],pts[j+1],.349-j*.069,.274-j*.073,'bark' if j<2 else 'peel')
        if art.mid and i<10:
            for k in range(5):
                t0=.25+.643*r.random()
                p=pts[1].lerp(pts[2],t0)
                q=p+V((.119*r.random(),-.186*r.random(),-r.uniform(.817,2.886)))
                if i%4==1 and k%2==0:
                    q.z=root.z-.168
                    limb(p,q,.084,.111)
                else:limb(p,q,.024,.011,'peel')
        for j in [-1,1,0]:
            u=t+.081+.295*j
            nd=d*(.961+r.uniform(-.08,.067))
            v=radial(u,nd,z+r.uniform(-.912,.504))
            limb(pts[2],v,.121,.039)
            if not art.mid and j:continue
            tint=['umbrage','olivebough','litbough','leafdark'][(2*i+j)%4]
            oval(v,(scale*r.uniform(1.447,2.32),scale*1.739,scale*1.453),tint,8 if art.mid else 6,5 if art.mid else 3,t)
            if art.high:
                for k in range(6):
                    x=r.uniform(-1.999,1.998);y=r.uniform(-1.43,1.431)
                    b=v+scale*V((x,y,r.uniform(.261,1.093)))
                    limb(v,b,.057,.023)
                    oval(b,(scale*.912,scale*.783,scale*.696),r.choice(['olivebough','litbough','leafdark','grass']),7,4,t)
                    for l in range(5):
                        s=r.random()*tau
                        start=b+scale*V((.651*cos(s),.711*sin(s),r.uniform(-.218,.413)))
                        end=start+scale*V((.367*cos(s),.367*sin(s),.159))
                        tube(start,end,.017*scale,'peel',4,.008*scale)
                        for q in [-1,1]:
                            p=start+(end-start)*.54
                            a=s+.93*q
                            oval(p+scale*V((.11*cos(a),.11*sin(a),.04)),(.177*scale,.053*scale,.026*scale),r.choice(['olivebough','litbough','grass','sage']),5,3,a)

def monastery(key):
    if key=='sutra':library();return '泉郡接官亭藏经阁'
    if key in ('dorm','merit'):
        dorm=key=='dorm'
        rooms(dorm)
        return '泉郡接官亭'+('僧寮' if dorm else '功德堂')
    return landscape(key)

def library():
    f=Facade(0,0)
    w=14.367;d=8.467;story=4.611;eave=8.671
    parts=[];heads=[[0,0,16.734,10.998,0,12.296]];walks=[[0,-4.261,4.261,w,h,h],[0,4.22,5.441,7.464,h,yard]]
    segment('藏经阁 · 石基与两层红砖阁身')
    pave(f,w,d,0)
    for j in range(3):
        f.block(0,4.436+j*.394,h-.19-.124*j,7.513,.417,.217,'stone')
    for j in range(4):
        g=Facade(j*pi/2,(d if j%2==0 else w)*.5-.202)
        l=(w if j%2==0 else d)-.34
        height=eave-h-.41
        if j:
            g.block(0,0,h+height*.5,l+.274,.357,height,'wall')
            g.block(0,0,h+.485,l+.351,.434,.932,'taupe')
        if j%2:
            parts.append([(w*.5-.206)*(1 if j==1 else -1),0,.41,d,0,eave])
        elif j==2:parts.append([0,-d*.5+.181,w,.422,0,eave])
        else:
            g.block(0,0,6.408,l,.352,3.884,'wall')
            for s in (-1,1):
                g.block(s*4.669,0,2.607,4.697,.348,3.786,'wall')
                g.block(s*4.669,0,1.211,4.776,.411,1.082,'taupe')
                parts.append([s*4.66,d*.5-.219,4.74,.452,0,eave])
        num=2 if j%2 else 3
        for k in range(num):
            x=l*((k+.5)/num-.5)
            if j or abs(x)>.03:art.lattice(g,x,2.607,l/num-.753,2.029,4)
            art.lattice(g,x,6.454,l/num-.572,2.584,5)
        for k in range(num+1):
            x=l*(k/num-.5)
            art.column(g(x,.111,h),story-h-.494,.172)
            art.column(g(x,.111,story+.19),eave-story-.847,.178)
            art.bracket(g,x,eave-.977,.867)
        art.frieze(g,l+.377,eave-.758,.082)
    f.block(0,0,story-.174,w+.281,d+.466,.349,'cedar')
    f.block(0,0,eave-.469,w+.318,d+.406,.431,'wood')
    for side in [-1,1]:
        x=1.997*side
        f.block(x,3.063,2.476,.186,1.914,3.267,'carmine')
        parts.append([x,3.086,.197,1.917,0,4.387])
    segment('底层藏书 · 三列书架与长案')
    for i in range(3):
        x=4.317*(i-1)
        f.block(x,-3.167,2.309,3.63,.22,3.047,'cedar')
        for j in range(6):
            z=h+.228+j*.524
            f.block(x,-2.949,z,3.731,.694,.097,'tea')
            if art.mid and j<5:
                for k in range(25):
                    u=x+(k-12)*.138
                    f.block(u,-2.884,z+.244,.111,.427,rng.uniform(.303,.415),rng.choice(['red','ink','blue','timber','clay']))
                    if art.high:f.block(u,-2.661,z+.27,.081,.032,.146,'cream')
        for q in [-1,1]:f.block(x+q*1.814,-2.98,2.375,.131,.676,2.988,'timber')
        parts.append([x,-2.956,3.731,.687,0,3.819])
    f.block(0,-.128,1.6,3.438,1.296,.133,'tea')
    for q in (-1,1):
        for s in (-1,1):f.block(1.555*s,-.134+q*.472,1.162,.148,.14,.809,'timber')
    parts.append([0,-.138,3.485,1.278,0,1.731])
    for j in range(4):
        f.block(.022*j,0,1.705+.063*j,.43,.629,.058,'blue' if j%2 else 'cream')
    segment('腰檐与书阁题额')
    hip(w+2.598,d+2.199,4.391,.573,w-.855,d-.889,.623,0)
    plate(Facade(0,4.521),3.191,'藏经阁',3.517)
    hip(16.732,10.988,eave,1.513,11.781,5.993,.918,1.129)
    place_plan('jieguan-sutra',parts,heads,walks,datum)

def rooms(dorm):
    w=14.12 if dorm else 13.002
    d=7.018
    eave=4.716 if dorm else 5.332
    f=Facade(0,0)
    parts=[[0,-.847,w,d-1.701,0,eave]]
    heads=[[0,0,w+1.388,8.733,0,eave+2.184]]
    walks=[[0,1.741,3.566,w,h,h],[0,3.522,4.624,w-.247,h,yard]]
    segment('僧房与窄廊' if dorm else '功德堂与槛窗')
    pave(f,w,d,0)
    for i in range(3):f.block(0,3.693+.368*i,h-.185-i*.119,w-.211,.394,.211,'taupe')
    f.block(0,-.843,(eave+h)*.5,w,d-1.698,eave-h,'wall')
    f.block(0,-.849,h+.437,w+.092,d-1.651,.889,'taupe')
    f.block(0,-.842,h+.947,w+.136,d-1.585,.136,'salt')
    g=Facade(0,1.833)
    count=4 if dorm else 3
    axes=[(w-.628)*(k/count-.5) for k in range(count+1)]
    for j in range(count):
        u=(axes[j]+axes[j+1])*.5;l=axes[j+1]-axes[j]
        if dorm:
            art.lattice(g,u-l*.228,2.223,l*.408,2.855,2)
            art.lattice(g,u+l*.208,2.577,l*.39,1.527,3)
        else:
            art.lattice(g,u,2.443,l-.36,3.118,5)
            if j!=1:
                for i in range(6):
                    g.block(u+(i-2.5)*.536,.372,1.417,.418,.084,.692,'red')
                    if art.mid:
                        for k in range(4):g.block(u+(i-2.5)*.536,.419,1.217+k*.13,.084,.022,.073,'oldgold')
        art.lattice(Facade(pi,3.519),u,2.591,l-.541,1.427,4)
    for u in axes:
        stonepost(f,u,3.187,h,eave-.739,.169)
        parts.append([u,3.186,.351,.371,0,eave])
        f.block(u,0,eave-.322,.233,d+.222,.277,'timber')
    timber_frame(f,3,w,eave,3.144,axes)
    if not dorm:
        plate(Facade(0,3.56),3.094,'功德堂',4.086)
        for s in [-1,1]:art.lantern(Facade(0,3.719),4.191*s,eave-.8,.82)
    gable(w+1.472,d+1.697,eave,1.361,.383 if dorm else .746,not dorm)
    place_plan('jieguan-'+('dorm' if dorm else 'merit'),parts,heads,walks,datum)
