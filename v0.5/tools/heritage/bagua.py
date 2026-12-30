"""The Bagua Street area in Shishi. Separate authored bodies follow
the in-game street grid. Shrine floor levels share a group datum."""
from craft import *
import ornament as art
from harbours import place_plan,ringwindow
from halls import gable,hip
from oldtown import arch_band,chapel_window
from shisun import palette,stonepost,plate,pave,timber_frame,shrine,coiled,icon,altar,censer
from xiyue import steps
from xiangfeng import brick,carved_canopy
from chapels import incline,arch_open

fl=[4052.15,19184.112]
floor=.997

def street(key,level):
    palette(level)
    for m,c in [('pink','d28673'),('cobalt','2e5757'),('lightstone','cac5b7'),('basalt','484e49'),('sandstone','bcab94'),('marble','dfdccc'),('shell','e5dcca'),('dust','cbafa2'),('coral','b04d39'),('stitch','c18771'),('skin','c5946a'),('silk','ab1b18'),('wine','691918'),('pinkred','cf3022'),('plum','964942')]:
        material(m,c,.794)
    if key=='fengli':abbey();return '石狮凤里庵'
    return other(key)

def apron(f,w,d,z):
    f.block(0,0,z-1.129,w-.049,d-.049,2.258,'rock')
    pave(f,w,d,0,z)

def pillar(f,x,v,b,h,r=.248):
    f.block(x,v,(b+h)*.5,r*1.998,r*1.994,h-b,'ivory')
    f.block(x,v,b+.387,r*2.463,r*2.461,.782,'stone')
    for q,t,m in [(b+.811,.119,'pale'),(h-.472,.176,'lightstone'),(h-.15,.289,'shell')]:
        f.block(x,v,q,r*2.588,r*2.661,t,m)
    if art.high:
        for s in [-1,1]:
            for t in [-1,1]:
                u=x+s*r*.516
                f.block(u,v+t*r,(b+h)*.5,.056,.051,h-b-1.116,'pale')

def balcony(g,w,z,opening=0):
    for h,d,t,col in [(0,.242,.141,'salt'),(.824,.203,.144,'shell'),(.912,.238,.08,'stone')]:
        if not opening:g.block(0,0,z+h,w,d,t,col)
        else:
            for s in [-1,1]:g.block(s*(w+opening)*.25,0,z+h,(w-opening)*.5,d,t,col)
    n=round(w/(.263 if art.high else .447))
    for j in range(n):
        u=w*((j+.5)/n-.5)
        if abs(u)<opening*.5:continue
        if art.high:
            v=g(u,0,0)
            lathe(v.x,v.y,[(z+.041,.089),(z+.162,.099),(z+.292,.053),(z+.461,.095),(z+.62,.052),(z+.793,.091)],'ivory',8)
        else:g.block(u,0,z+.442,.091,.099,.831,'shell')

def abbey():
    f=Facade(0,0);parts=[]
    up=floor+4.377;eave=9.66
    walks=[[0,-12.523,12.528,18.403,floor,floor]]
    segment('凤里庵 · 白石腰线与红砖墙')
    apron(f,18.4,25,floor)
    for s in [-1,1]:
        x=s*8.96
        f.block(x,0,5.203,.477,24.937,8.569,'clay')
        f.block(x,0,1.692,.56,24.998,1.488,'stone')
        parts.append([x,0,.492,24.922,0,eave])
        g=Facade(s*pi/2,9.202)
        for a in [floor,up]:
            brick(g,24.953,a+2.597,3.13)
            g.block(0,.016,a+.497,24.992,.194,1.076,'taupe')
            g.block(0,.084,a+1.043,25.077,.259,.154,'salt')
            for i in range(6):
                x=(i-2.5)*4.005
                if i%3==1:ringwindow(g,x,a+2.417,.937)
                else:chapel_window(g,x,a+2.169,1.482,1.774)
                if art.mid:
                    art.lattice(Facade(-s*pi/2,-8.692),-x,a+2.413,2.335,2.197,6)
            for i in range(-3,4):
                u=i*4.005
                g.block(u,.166,a+2.131,.362,.292,4.164,'ivory')
                g.block(u,.18,a+3.821,.514,.432,.241,'stone')
        for y in [up-.151,eave-.352]:
            g.block(0,.106,y,25.106,.426,.294,'shell')
    f.block(0,-12.224,5.29,18.04,.493,8.591,'clay')
    f.block(0,-12.216,1.714,18.202,.567,1.56,'taupe')
    parts.append([0,-12.236,18.206,.519,0,eave])
    g=Facade(pi,12.489)
    for h in [floor,up]:
        g.block(0,0,h+.709,18.418,.147,1.362,'stone')
        brick(g,18.296,h+2.683,2.64)
        for j in range(-2,3):chapel_window(g,j*3.438,h+2.131,1.367,1.491)
    segment('两层柱廊 · 线脚、楣梁和铸石栏板')
    ax=[-8.412,-5.062,-1.853,1.853,5.062,8.412]
    for u in ax:
        v=11.74
        pillar(f,u,v,floor,up-.139)
        pillar(f,u,v,up,eave-.309)
        parts.append([u,v,.682,.67,0,eave])
    for j in range(5):
        a=(ax[j+1]+ax[j])*.5;gap=ax[j+1]-ax[j]-.469
        arch_open(f,a,11.976,4.117,gap,.626,up-.121,.486,'brick')
        arch_open(f,a,11.972,8.353,gap,.612,eave-.171,.473,'clay')
        if j!=2:
            art.lantern(Facade(0,11.19),a,4.086,.723)
            art.lantern(Facade(0,11.19),a,8.29,.673)
    for a in (up-.125,eave-.225):
        f.block(0,11.872,a,18.415,.696,.273,'pale')
        f.block(0,11.919,a+.138,18.512,.746,.118,'salt')
    balcony(Facade(0,11.714),17.464,up)
    f.block(0,11.814,up+.451,4.736,.298,.919,'clay')
    art.plaque(Facade(0,12.211),'鳳里庵',0,up+.4,4.572,1.192,'ivory','ink')
    abbey_inside(f,parts,walks,up,eave)
    hip(19.866,26.294,eave,1.865,14.521,18.876,.631,0)
    f.block(0,0,11.512,14.726,18.949,.473,'tile')
    with section_at('燕尾屋脊 · 红筒瓦和中脊',0,0):
        gable(14.776,19.019,11.732,1.868,.977)
    place_plan('bagua-fengli',parts,[[0,0,19.861,26.297,0,13.76]],walks,fl)

def abbey_inside(f,parts,walks,up,eave):
    segment('三开门堂 · 抱框与门扇')
    y=9.009
    for i in [-1,1]:
        u=i*5.185
        f.block(u,y,3.109,7.073,.411,4.286,'wall')
        f.block(u,y,1.492,7.107,.464,.961,'stone')
        parts.append([u,y,7.043,.433,0,5.287])
        for j in [3.368,6.843]:
            g=Facade(0,9.238)
            g.block(i*j,.003,3.294,2.832,.212,2.43,'cedar')
            art.lattice(Facade(0,9.393),j*i,3.281,2.662,2.251,8)
            art.lattice(Facade(pi,-8.778),-j*i,3.321,2.662,2.251,8)
        f.block(i*1.742,y-.723,2.771,.194,1.715,3.565,'red')
        parts.append([i*1.741,y-.719,.212,1.728,0,4.577])
        f.block(i*1.823,y+.197,2.742,.349,.463,3.575,'stone')
    f.block(0,y,4.828,3.576,.484,.76,'cedar')
    first=Facade(0,9.241)
    f.block(0,y,7.409,17.714,.412,4.166,'clay')
    brick(first,17.591,7.504,3.873)
    for i in range(-2,3):chapel_window(first,i*3.336,7.319,1.699,2.059)

    segment('东梯 · 二十六级及后楼回廊')
    # The game's walking surface has one height per horizontal position.
    # Keep the mezzanine above the enclosed shrine and service rooms.
    x=7.263
    f.block(0,-10.121,up-.158,17.854,4.427,.313,'timber')
    f.block(0,-10.132,up-.029,17.856,4.474,.077,'wood')
    walks.append([0,-12.346,-7.887,17.861,up,up])
    f.block(x,-6.55,up-.137,2.909,2.838,.288,'wood')
    walks.append([x,-7.971,-5.124,2.867,up,up])
    steps(f,x,2.818,-5.171,6.592,up,floor,26)
    walks.append([x,-5.178,6.617,2.852,up,floor])

    f.block(5.761,-6.561,(floor+up)*.5,.221,2.936,up-floor,'wall')
    f.block(5.762,.697,floor+.292,.207,11.923,.631,'stone')
    parts.append([5.766,-.702,.225,14.656,0,up+1.06])
    f.beam((5.774,-5.197,up+1.057),(5.774,6.601,floor+1.053),.11,'wood')
    for j in range(27):
        y=-5.171+11.763*j/26;h=up-4.377*j/26
        f.block(5.774,y,h+.523,.083,.083,1.082,'wood')
        f.block(5.774,y,(h+floor)*.5,.183,.461,max(.062,h-floor),'wall')
    f.block(5.764,-6.565,up+.521,.112,2.822,1.098,'wood')
    f.block(-1.559,-7.831,3.217,14.472,.368,4.508,'wall')
    parts.append([-1.559,-7.823,14.467,.387,0,up+1.061])
    balcony(Facade(0,-7.798,x=-1.566),14.489,up)
    for i in range(-2,3):
        g=Facade(0,-11.94)
        g.block(i*3.339,0,7.192,2.796,.156,2.608,'cedar')
        art.lattice(Facade(0,-11.834),i*3.334,7.192,2.519,2.415,7)
    for j in range(3):
        u=(j-1)*4.549
        bench_y=-11.264
        for t in [-1,1]:
            f.block(u+t*1.433,bench_y,up+.246,.194,.369,.496,'wood')
        f.block(u,bench_y,up+.491,3.435,.486,.14,'timber')
        parts.append([u,bench_y,3.422,.509,0,up+.617])
    f.block(0,10.69,up-.135,17.903,3.508,.264,'stone')
    f.block(-1.499,4.969,up-.106,14.599,8.326,.227,'wood')
    f.block(-1.496,.787,up+.414,14.596,.148,1.18,'cedar')
    f.block(7.267,7.981,up-.193,3.223,2.266,.452,'wood')
    for x0 in [-5.916,-2.191,3.652]:
        for v in [-5.906,-.307,5.764]:
            pillar(f,x0,v,floor,up-.047,.198)
            parts.append([x0,v,.473,.482,0,up])
        f.block(x0,.545,up-.246,.294,16.283,.341,'timber')
    for y in [-5.904,-.311,5.766]:
        f.block(-1.455,y,up-.352,14.428,.296,.34,'cedar')
    segment('中庭 · 观音龛、香案与石坪磨痕')
    f.block(0,-6.569,1.492,6.549,2.223,1.08,'wood')
    f.block(0,-6.591,2.003,6.744,2.287,.166,'amber')
    parts.append([0,-6.553,6.741,2.302,0,5.122])
    f.block(0,-7.489,3.268,6.749,.306,3.776,'board')
    shrine(f,0,-6.511,2.094,1.666,'观音')
    for s in [-1,1]:
        u=2.427*s
        f.block(u,-7.277,3.321,1.562,.311,2.184,'carmine')
        art.lattice(Facade(0,-7.077),u,3.283,1.382,1.912,4)
        art.lantern(Facade(0,-5.119),u,4.756,.821)
        f.line((1.781*s,-5.501,2.061),(1.781*s,-5.501,4.891),.117,'oldgold',10)
    plate(Facade(0,-5.611),3.488,'慈航普渡',4.786)
    altar(f,parts,3.918,-3.528,floor)
    lathe(0,1.768,[(floor+.007,.641),(floor+.032,.642),(floor+.037,.307),(floor+.016,.252)],'rock',24,caps=False)
    lathe(0,1.768,[(floor+.009,.263),(floor+.018,.262)],'slate',20)

def other(key):
    if key=='square':square();return '凤里庵入口广场'
    return guard(key)

def square():
    f=Facade(0,0);walks=[]
    segment('入口前阶 · 顺坡消化横向地差')
    incline(f,walks,17.991,-10.5,-6.132,floor,.088,.081,9)
    segment('广场铺面 · 浅色拼缝条石和两道引路线')
    n=36
    def pos(x,v,t=0):return f(x,v,.088+.081*x+t)
    def stripe(x,u,v,y,t,m):
        panel([[pos(x,v,t),pos(u,v,t)],[pos(x,y,t),pos(u,y,t)]],m,True)
    stripe(-10.38,10.38,-6.15,10.61,-.011,'bluegrey')
    for j in range(n):
        x=20.761*((j+.5)/n-.5)
        walks.append([x,-6.156,10.621,20.781/n,.09+.081*x,.09+.081*x])

    if art.mid:
        for j in range(18):
            v=-6.138+.93*j
            for k in range(14):
                x=-10.376+1.482*k
                stripe(x+.016,x+1.478,v+.01,v+.919,.007,['taupe','pale','stone','salt'][(j+k*17+(j*k))%4])
    for x in [-3.416,3.416,-9.616,9.616]:
        stripe(x-.121,x+.121,-6.107,10.585,.017,'mould')
    for x in [-10.381,10.381]:
        f.block(x,2.24,.081*x-.307,.17,16.82,.861,'stone')
    for v in [-6.115,10.612]:
        panel([[pos(-10.385,v,-.671),pos(10.385,v,-.671)],[pos(-10.385,v),pos(10.385,v)]],'rock',v<0)
    place_plan('bagua-square',[],[],walks,fl)

def guard(key):
    if key=='lion':ancestor();return '凤里庵祖狮爷'
    return precinct(key)

def ancestor():
    f=Facade(0,0)
    base=.465
    n=18 if art.high else 10 if art.mid else 7
    segment('古狮与石座 · 磨圆的花岗岩线条')
    for y,w,d,h,m in [(.026,1.123,1.064,.349,'rock'),(.227,1.069,1.067,.093,'taupe'),(.293,1.094,1.062,.091,'rock')]:
        f.block(0,0,base+y,w,d,h,m)
    g=Facade(0,0,base+.337)
    g.ball(0,-.079,.361,.263,.276,.341,'taupe',n,8)
    g.ball(0,.037,.574,.212,.217,.236,'rock',n,8)
    for s in [-1,1]:
        g.ball(.209*s,-.102,.221,.13,.236,.207,'taupe',n,7)
        g.line((s*.162,.088,.461),(s*.171,.231,.084),.097,'taupe',n,.073)
        g.ball(.168*s,.249,.067,.098,.122,.061,'rock',n,5)
        if art.high:
            for j in [-1,0,1]:g.ball(.164*s+.047*j,.345,.059,.036,.048,.031,'taupe',7,4)
    g.ball(0,.108,.696,.247,.223,.238,'rock',n,8)
    g.ball(0,.237,.712,.211,.13,.173,'stone',n,8)
    for s in [-1,1]:
        g.ball(s*.193,.098,.822,.076,.074,.084,'taupe',n,6)
        g.ball(s*.101,.345,.748,.06,.019,.029,'rock',n,5)
        g.ball(s*.096,.356,.753,.024,.014,.016,'mould',7,4)
        g.ball(s*.11,.333,.794,.079,.032,.029,'taupe',n,5)
        g.ball(s*.062,.374,.647,.094,.064,.061,'stone',n,6)
    g.ball(0,.357,.599,.117,.078,.043,'taupe',n,4)
    g.ball(0,.411,.682,.066,.043,.037,'rock',n,5)
    segment('披肩、胸前红绸和系带')
    rows=[]
    for j in range(7):
        t=j/6
        def drape(i):
            a=i*pi/n*1.22-.109*pi
            r=.273+t*.127+.028*sin(i*3.38+t)
            return g(cos(a)*r,-sin(a)*r-.033,.634-.479*t+.026*t*sin(i*1.16))
        rows.append([drape(i) for i in range(n+1)])
    panel(rows,'silk',True)
    if art.mid:
        for i in range(n):tube(rows[-1][i],rows[-1][i+1],.008,'amber',6)
        for i in range(0,n,2):
            for j in range(6):tube(rows[j][i],rows[j+1][i],.009,'wine',5)
    for t in [-1,1]:
        g.line((t*.226,.096,.559),(0,.281,.488),.033,'pinkred',7)
        g.ball(t*.038,.296,.482,.054,.034,.041,'silk')
    g.block(0,.304,.337,.271,.047,.254,'silk')
    for t in [-1,1]:
        g.beam((t*.129,.318,.246),(0,.326,.162),.058,'pinkred')
    segment('侧边题名石')
    f.block(1.021,0,.718,.602,.437,.453,'bluegrey')
    f.block(1.024,-.021,1.139,.48,.299,.685,'stone')
    art.lettering(f,'祖狮爷',1.024,.134,1.185,.215,.505,'carmine',True)
    place_plan('bagua-lion',[[0,0,1.107,1.096,0,1.721],[1.027,0,.61,.458,0,1.518]],[],[],fl)

ssc=[4157.016,19295.312]
mainfloor=1.153
patio=.847

def precinct(key):
    if key=='city':godhall();return '石狮城隍庙正殿'
    return patio_parts(key)

def magistrate(g):
    segment('忠佑侯 · 官帽、垂髯与笏板')
    g.block(0,-.316,.733,1.623,.813,1.467,'cedar')
    g.block(0,-.618,1.271,1.748,.318,2.493,'carmine')
    g.block(0,-.426,1.767,1.356,.103,1.739,'amber')
    g.ball(0,0,1.157,.644,.409,.842,'silk',14,8)
    g.ball(0,.135,.695,.754,.543,.411,'red',12,7)
    g.ball(0,.039,2.061,.335,.316,.417,'ochre',13,8)
    g.ball(0,.033,2.396,.372,.338,.191,'ink',12,6)
    g.block(0,-.062,2.519,.753,.741,.13,'ink')
    g.block(0,-.068,2.598,.787,.771,.034,'gold')
    for t in [-1,1]:
        g.line((t*.346,.151,.707),(t*.387,.46,.193),.251,'red',10,.181)
        g.ball(t*.399,.619,.141,.184,.249,.121,'ink',8,5)
        g.line((t*.446,.166,1.619),(t*.666,.371,1.13),.247,'silk',9,.211)
        g.line((t*.666,.371,1.13),(t*.156,.664,1.036),.244,'carmine',10,.173)
        g.ball(t*.116,.711,1.146,.119,.123,.179,'ochre',9,5)
        g.line((t*.37,.034,2.361),(t*.835,.045,2.428),.044,'ink',8,.063)
        if art.mid:
            for j in range(5):
                x=t*(.026+j*.046)
                g.line((x,.294,1.901),(x*1.226,.367,1.638),.062,'ink',8)
                g.line((x*1.228,.371,1.642),(x*.357,.516,1.23+.089*j),.074,'cedar',8,.016)
            g.line((.041*t,.36,2.123),(.21*t,.277,2.198),.026,'ink',7)
            g.ball(.12*t,.339,2.07,.059,.019,.022,'ink')
            g.ball(.317*t,.045,2.027,.064,.068,.129,'amber')
    g.line((0,.758,.973),(0,.879,1.742),.107,'marble',6,.072)
    g.ball(0,.364,2.031,.067,.074,.099,'tan',8,5)
    if art.high:
        for j in range(11):
            u=(j-5)*.066
            g.line((u,.313,2.553),(u,.34,2.271),.013,'gold',6)
            g.ball(u,.34,2.268,.027,.032,.039,'jade' if j%2 else 'red')

def godhall():
    f=Facade(0,0)
    eave=7.066;z=mainfloor;d=12.14
    parts=[];walks=[[0,-6.081,6.083,20,z,z],[0,6.059,7.179,12.668,z,patio]]
    segment('后殿 · 花岗石台、封檐墙和石柱廊')
    apron(f,20,d,z)
    steps(f,0,12.663,6.074,7.168,z,patio,3)
    f.block(0,-5.81,4.073,19.816,.466,5.816,'wall')
    parts.append([0,-5.819,19.811,.489,0,eave])
    for t in [-1,1]:
        u=t*9.733
        f.block(u,-.526,4.087,.48,10.928,5.876,'clay')
        f.block(u,-.478,1.732,.586,11.022,1.267,'stone')
        parts.append([u,-.493,.486,11.044,0,eave])
        g=Facade(t*pi/2,9.986)
        brick(g,10.711,4.419,4.081,t*.474)
        for j in [-1,0,1]:
            ringwindow(g,3.161*j+t*.584,4.239,1.04)
        art.lattice(Facade(-t*pi*.5,-9.432),-.393*t,4.248,8.989,2.744,15)
    axes=[-9.316,-5.638,-2.171,2.171,5.638,9.316]
    for u in axes:
        coiled(f,u,4.762,z,eave-.79,.245,-1 if u>0 else 1)
        parts.append([u,4.762,.846,.85,0,6.422])
        stonepost(f,u,-1.744,z,eave-.511,.221)
        parts.append([u,-1.748,.558,.558,0,6.856])
        f.block(u,-.423,eave-.372,.351,10.928,.401,'wood')
        f.block(u,0,eave-.041,.277,11.615,.269,'red')
    timber_frame(f,3,19.041,eave,4.762,axes)
    timber_frame(f,2,19.041,eave,-1.744,axes)
    segment('三进深龛 · 主位与左右配祀')
    f.block(0,-4.053,1.748,18.263,2.899,1.225,'cedar')
    f.block(0,-4.04,2.322,18.448,2.989,.163,'amber')
    parts.append([0,-4.046,18.437,2.987,0,6.728])
    f.block(0,-5.438,4.307,18.481,.216,4.118,'red')
    carved_canopy(Facade(0,-2.711),0,5.491,4.105)
    magistrate(Facade(0,-4.063,2.414))
    for t in [-1,1]:
        for j in range(3):
            x=t*(3.406+2.26*j)
            f.block(x,-5.187,4.034,2.151,.227,3.429,'board')
            f.block(x,-5.022,4.114,2.023,.128,3.317,'carmine')
            kind='观音' if j==1 and t<0 else '副祀'
            icon(x,-4.076,2.489,0,1.517,j+(2 if t>0 else 0),kind)
            carved_canopy(Facade(0,-2.714),x,5.431,2.226)
            if art.mid:art.lantern(Facade(0,-2.51),x+.628*t,5.133,.573)
        art.lantern(Facade(0,4.898),t*3.856,6.066,.867)
    plate(Facade(0,-1.672),4.112,'敕封忠佑侯',5.556)
    altar(f,parts,4.126,-.34,z)
    hip(21.631,13.844,eave,1.89,15.334,6.319,1.104,1.593)
    place_plan('bagua-city',parts,[[0,0,21.637,13.844,0,10.616]],walks,ssc)

def patio_parts(key):
    if key=='court':court();return '石狮城隍庙天井与万年炉'
    return facade_parts(key)

def court():
    f=Facade(0,0)
    z=patio
    segment('庙中石埕与两侧落水沟')
    apron(f,20,9.01,z)
    parts=[];heads=[];walks=[[0,-4.523,4.525,20,z,z]]
    for t in [-1,1]:
        segment(('东' if t<0 else '西')+'廊 · 石碑与吊灯')
        f.block(9.775*t,0,3.166,.45,8.991,4.882,'clay')
        f.block(9.712*t,0,1.431,.563,8.973,1.303,'stone')
        parts.append([9.719*t,0,.548,8.985,0,5.21])
        g=Facade(-t*pi*.5,-9.522)
        for j in range(-1,2):
            u=j*2.817
            g.block(u,0,2.863,2.501,.197,2.832,'plaster')
            g.block(u,.095,2.867,2.286,.193,2.633,'slate')
            g.block(u,.194,2.861,2.119,.044,2.473,'pit')
            if art.high:
                if t==-1 and j==0:art.lettering(g,'重修鰲城遷建石獅城隍廟記',0,.224,3.841,1.917,.199,'gold')
                for k in range(16):
                    y=(k-7.5)*.117
                    h=1.894-(k%3)*.124-(.27 if k%7==0 else 0)
                    g.block(u+y,.218,3.659-h*.5,.027,.015,h,'mould')
            art.lantern(Facade(-t*pi*.5,-6.756),u,4.658,.618)
        f.block(t*5.272,.02,z+.009,.213,8.936,.029,'slate')
        if art.mid:
            for j in range(53):f.block(t*5.272,(j-26)*.161,z+.024,.195,.051,.022,'stone')
        for v in [-3.982,-1.272,1.462,4.123]:
            stonepost(f,t*6.393,v,z,5.016,.201)
            parts.append([t*6.393,v,.557,.579,0,4.994])
        f.block(t*6.385,0,4.876,.381,9.039,.387,'carmine')
        f.block(t*7.918,0,5.104,4.568,8.999,.186,'cedar')
        heads.append([t*7.876,0,4.966,9.036,0,5.827])
        for j in range(31 if art.mid else 7):
            v=8.975*(j/(30 if art.mid else 6)-.5)
            if art.mid:f.line((t*5.392,v,5.151),(t*10.211,v,5.906),.089,'roof',8)
            if j%2==0:f.beam((t*5.552,v,4.968),(t*9.928,v,5.699),.122,'red')
        panel([[f(t*u,v,k) for u,k in [(5.371,5.119),(10.218,5.866)]] for v in (-4.51,4.51)],'roof',t>0)
        f.block(t*5.416,0,5.116,.151,9.03,.241,'cobalt')
    segment('万年炉 · 束腰石台、双耳和乙酉纪年')
    lathe(0,0,[(z+h,r) for h,r in [(0,.933),(.109,.936),(.167,.873),(.214,.867),(.348,.677),(.41,.704),(.673,.538),(.733,.714),(.876,.819),(.983,.808)]],'taupe',8,pi/8)
    for j in range(8):
        g=Facade(j*pi*.25,.576)
        g.ball(0,.062,z+.579,.163,.056,.153,'stone',8,5)
        if art.high:
            for i in [-1,1]:
                g.line((i*.016,.083,z+.524),(i*.172,.064,z+.651),.024,'slate')
    lathe(0,0,[(z+h,r) for h,r in [(.958,.591),(1.041,.643),(1.113,.542),(1.229,.836),(1.448,.873),(1.514,.789),(1.628,.793),(1.698,.953),(1.778,.953),(1.791,.762),(1.671,.728)]],'bluegrey',24 if art.mid else 12)
    lathe(0,0,[(z+1.634,.731),(z+1.697,.744)],'rock',20)
    for t in [-1,1]:
        for i,j,k,l in [(.762,1.278,1.096,1.526),(1.096,1.526,1.048,1.916),(1.048,1.916,.932,1.944)]:
            f.line((t*i,0,z+j),(t*k,0,z+l),.085,'taupe',9)
        f.ball(t*.953,0,z+1.907,.121,.101,.108,'bluegrey',9,5)
    if art.mid:
        f.block(0,.828,z+1.352,.867,.121,.277,'slate')
        art.lettering(f,'乾隆乙酉年',0,.896,z+1.358,.803,.181,'salt')
        for i in range(11):
            u=.299*sin(i*2.783)
            v=.355*cos(i*3.751)
            f.line((u,v,z+1.686),(u*1.563,v*1.314,z+2.201+.217*sin(i)),.012,'silk',5,.009)
    parts.append([0,0,2.102,1.827,0,z+1.876])
    place_plan('bagua-court',parts,heads,walks,ssc)

def facade_parts(key):
    if key=='arcade':crescent();return '石狮城隍庙弧形排楼'
    return street_theatre(key)

def crescent():
    f=Facade(0,0);z=patio
    parts=[];walks=[[0,-3.451,1.148,19.94,z,z]];heads=[]
    def front(x):
        return 3.217-.02262*x*x
    segment('弧形骑楼 · 折线花岗石基和入口踏步')
    f.block(0,-1.153,z-.993,19.973,4.531,1.955,'rock')
    pave(f,19.942,4.513,-1.156,z)
    for i in range(32):
        a,b=(i-16)*.6125,(i-15)*.6125
        end=front(.5*(a+b))+.114
        walks.append([.5*(a+b),1.052,end,.629,z,z])
        panel([[f(x,1.075 if k==0 else front(x)+.132,z+.002) for x in [a,b]] for k in range(2)],'stone' if i%2 else 'salt',True)
        panel([[f(x,front(x)+.129,y) for x in [a,b]] for y in [-1.075,z+.005]],'rock')
    incline(f,walks,10.24,3.332,5.985,z,.19,-.04,5)
    for t in (-1,1):
        a=5.12*t
        for j in range(11):
            x=(j+.5)*a/11
            v=front(x)-.004
            f.block(x,(3.341+v)*.5,z-.74,abs(a)/11+.009,3.343-v,1.483,'taupe')
            walks.append([x,v-.062,3.352,abs(a)/11+.022,z,z])
        f.block(t*9.722,-1.214,4.793,.496,4.448,7.923,'clay')
        f.block(t*9.671,-1.176,1.313,.594,4.495,1.231,'stone')
        parts.append([9.734*t,-1.166,.58,4.511,0,8.885])
        side=Facade(t*pi*.5,9.971)
        for y in [3.145,6.933]:ringwindow(side,-1.123*t,y,1.21)
    segment('骑楼底 · 门扇、石柱、楼板与天井侧廊')
    f.block(0,-1.174,5.033,19.76,4.431,.272,'cedar')
    f.block(0,-1.793,7.056,18.991,3.165,3.966,'wall')
    f.block(0,-1.656,9.023,19.828,4.143,.265,'sandstone')
    f.block(0,-1.511,9.169,20.069,4.111,.163,'cobalt')
    for i in range(-2,3):
        u=i*3.844
        art.lattice(Facade(0,-.154),u,7.077,3.484,3.316,6)
        art.lattice(Facade(pi,3.402),u,7.116,3.313,3.225,5)
    for t in [-1,1]:
        for i in [1.957,5.89,9.49]:
            pillar(f,t*i,-3.109,z,5.063)
            parts.append([i*t,-3.092,.529,.579,0,5.021])
        f.block(t*7.693,-.687,2.9,3.729,.543,4.154,'carmine')
        art.lattice(Facade(0,-.381),t*7.693,3.117,3.414,2.447,6)
        parts.append([t*7.693,-.689,3.713,.573,0,4.938])
        for n in [2.424,5.357]:
            f.block(t*n,-.646,2.802,.963,.361,4.102,'red')
            parts.append([t*n,-.645,.978,.368,0,4.947])
            for j in range(6):
                for k in [-1,0,1]:f.ball(t*n+k*.256,-.445,1.303+j*.458,.062,.053,.064,'gold')
    heads.append([0,-1.152,20.141,4.599,0,9.22])

    segment('弧形钢筋混凝土排楼 · 两层拱券与曲线栏杆')
    ends=[-9.618,-5.984,-2.172,2.172,5.984,9.618]
    for i,u in enumerate(ends):
        v=front(u)
        if i in [2,3]:
            coiled(f,u,v,z,4.964,.251,1 if u>0 else -1)
        else:pillar(f,u,v,z,4.961,.287)
        parts.append([u,v,.607,.638,0,5.017])
        pillar(f,u,v,5.102,8.907,.223)
        f.block(u,v,5.582,.617,.612,1.114,'lightstone')
        f.block(u,v,6.145,.663,.631,.14,'cobalt')
    for i,(a,b) in enumerate(zip(ends,ends[1:])):
        u=(a+b)*.5
        v=(front(a)+front(b))*.5
        rot=atan2(front(a)-front(b),b-a)
        w=(b-a)/cos(rot)
        g=Facade(rot,0,0,u,-v)
        arch_open(g,0,.152,3.497,w-.42,1.041,4.975,.396,'coral')
        arch_band(g,0,.264,3.492,w-.446,.996,.061,'gold')
        arch_open(g,0,.14,7.166,w-.395,1.167,8.925,.389,'sandstone')
        art.frieze(g,w+.142,4.929,.253)
        art.frieze(g,w+.148,8.871,.216)
        for y,c in [(5.144,'ivory'),(9.038,'cobalt')]:
            g.block(0,.112,y,w+.216,.744,.184,c)
            for x in (a,b):
                p=f(x,.371,y+.014)
                r=f(x,front(x),y+.014)
                e=f(u,v+.018,y+.014)
                # Both sides of the deck continue past the chord to the slab.
                panel([[p,r],[f(u,.371,y+.014),e]],c,x>u)
            panel([[f(x,.317,y-.159) for x in [a,b]],[f(x,front(x),y-.159) for x in [a,b]]],'cedar')
        heads.append([u,v*.476,w,abs(v)+.905,rot,9.418])
        balcony(g,w-.223,5.198)
        for t in [-1,1]:
            art.lantern(Facade(rot,0,0,*g(0,.481,0)[:2]),t*(w*.276),4.502,.651)
            if art.mid:art.lantern(Facade(rot,0,0,*g(0,.406,0)[:2]),t*w*.312,8.282,.492)
        for y,r,d in [(5.254,.251,.826),(9.16,.749,2.066)]:
            for j in range(2):
                k=-1 if j==0 else 1
                panel([[g(s*(w+.334)*.5,p,y+q+(s*s)*.129) for s in [0,k]] for p,q in [(.814,-.094 if y<6 else -.029),(.814-d,r)]],'cobalt',k<0)
            if art.mid:
                for j in range(17):
                    x=(w+.278)*(j/16-.5)
                    h=.493*(x/w)**2
                    g.line((x,.814,y+h-.054),(x,.814-d,y+h+r),.072,'jade',7)
                    g.ball(x,.832,y+h-.074,.084,.071,.119,'cobalt',7,4)
            else:g.block(0,.811,y,w+.309,.114,.157,'jade')
        if i==2:
            art.plaque(Facade(0,v+.937),'城隍廟',0,5.043,3.517,1.183,'ink','gold')
            crest=Facade(0,v-.999)
            crest.block(0,0,9.786,w+.126,.363,.934,'carmine')
            arch_open(crest,0,.18,9.746,w-.455,.517,10.547,.321,'carmine')
            art.plaque(Facade(0,v-.69),'敕封忠佑侯',0,9.875,3.962,.791,'board','gold')
            for t in [-1,1]:
                crest.ball(t*2.099,0,10.723,.223,.189,.246,'oldgold')
                for j in range(7):
                    x=t*(j+.5)*.28
                    h=10.665+.447*cos(x*.77)
                    crest.line((x-.145*t,0,h+.052*abs(x)),(x+.145*t,0,h-.052*abs(x)),.151,'jade')
        else:
            g.block(0,-1.194,9.872,w+.196,.284,.196,'cobalt')
            if art.mid:
                for j in range(5):
                    g.ball((j-2)*.596,-1.187,10.033,.118,.149,.231,'amber',7,5)
    place_plan('bagua-arcade',parts,heads,walks,ssc)

def street_theatre(key):
    if key=='opera':stage();return '石狮城隍庙戏台'
    return market(key)

def stage():
    f=Facade(0,0)
    z=1.724;eave=6.474;w=11.427
    segment('戏台 · 仿石台裙与后台出入口')
    apron(f,w,8.262,z)
    parts=[];heads=[[0,0,12.728,9.902,0,8.673]];walks=[[0,-4.153,4.159,w,z,z]]
    f.block(0,4.131,z-.211,w+.141,.177,.272,'stone')
    for j in range(7):
        u=(j-3)*1.569
        f.block(u,4.166,z-.754,1.466,.146,.757,'rock')
        f.block(u,4.252,z-.737,1.287,.073,.566,'lightstone')
        if art.mid:
            f.ball(u,4.319,z-.734,.177,.038,.183,'bluegrey',10,4)
            for k in [-1,1]:
                for t in [-1,1]:f.beam((u+k*.109,4.299,z-.741),(u+k*.451,4.299,z-.741+.187*t),.054,'carved')
    f.block(0,-3.973,4.102,4.186,.294,4.769,'wall')
    parts.append([0,-3.973,4.191,.312,0,eave])
    for t in [-1,1]:
        f.block(t*5.391,-3.954,4.087,.648,.331,4.786,'wall')
        parts.append([t*5.382,-3.963,.685,.356,0,eave])
        f.block(t*5.475,-1.745,4.091,.446,4.676,4.761,'clay')
        parts.append([t*5.477,-1.749,.471,4.688,0,eave])
        g=Facade(t*pi*.5,5.687)
        brick(g,4.581,4.263,3.734,-1.711*t)
        ringwindow(g,-1.624*t,4.384,1.149)
        q=Facade(pi,0,0,t*3.591,0)
        low=.369+.153*t
        steps(q,0,2.432,4.131,7.219,z,low,9)
        walks.append([t*3.591,-7.244,-4.123,2.434,low,z])
        for u in [-1.156,1.156]:
            q.line((u,4.133,z+.768),(u,7.227,low+.784),.065,'taupe')
            for j in range(4):
                v=4.131+j*1.029
                q.block(u,v,z+(low-z)*j/3+.369,.119,.109,.842,'stone')
        for v in [.734,3.776]:
            x=t*(5.127 if v<2 else 5.229)
            pillar(f,x,v,z,eave,.268)
            parts.append([x,v,.58,.584,0,eave])
        side=Facade(t*pi*.5,5.221,0,0,-2.267)
        arch_open(side,0,.133,4.773,2.554,1.163,6.32,.337,'pink')
        balcony(side,2.649,z+.027)
        parts.append([t*5.189,2.217,.211,2.776,0,z+.926])
    segment('后台隔扇 · 出将入相与双侧帘幕')
    f.block(0,-1.478,4.081,5.293,.241,4.716,'board')
    parts.append([0,-1.479,5.313,.264,0,6.397])
    art.lattice(Facade(0,-1.324),0,3.907,5.181,4.076,9)
    art.plaque(Facade(0,-1.09),'風調雨順',0,4.856,3.684,.847,'ink','gold')
    for t in [-1,1]:
        for x in [2.641,4.744]:
            f.line((t*x,-1.33,z),(t*x,-1.33,eave),.131,'red',10)
        f.block(4.964*t,-1.485,4.112,.588,.313,4.761,'cedar')
        parts.append([4.978*t,-1.476,.605,.334,0,eave])
        carved_canopy(Facade(0,-1.346),3.678*t,4.844,2.395)
        art.plaque(Facade(0,-1.067),'出將' if t<0 else '入相',t*3.662,5.118,1.603,.612,'carmine','gold')
        for k in range(8 if art.mid else 3):
            x=t*(4.4+.063*k)
            f.line((x,-1.171,4.675),(x+t*.19,-1.001,3.173),.091,'silk' if k%2 else 'wine',7,.047)
            f.line((x+t*.19,-1.001,3.182),(x-.057*t,-1.118,1.958),.048,'silk' if k%2 else 'wine',7,.119)
        art.lantern(Facade(0,3.645),3.91*t,5.748,.793)
        art.bracket(f,t*4.828,5.863,.584)
    segment('戏台顶 · 弧券、彩绘花带和八角藻井')
    arch_open(f,0,3.889,4.707,10.018,1.369,6.431,.367,'pink')
    arch_band(f,0,4.008,4.708,10.309,1.506,.106,'gold')
    art.frieze(f,11.404,6.396,3.976)
    f.block(0,0,eave+.067,11.464,8.126,.19,'blue')
    for j in range(6):
        r=2.193-.319*j
        y=6.338-j*.058
        lathe(0,-1.285,[(y-.076,r-.071),(y,r),(y+.079,r)],'carmine' if j%2 else 'jade',8,pi/8)
        if art.mid:
            for i in range(8):
                a=(i+.5)*pi/4
                b=(i+1.5)*pi/4
                tube((r*cos(a),-1.285+r*sin(a),y-.066),(r*cos(b),-1.285+r*sin(b),y-.066),.049,'gold')
    f.ball(0,1.285,5.981,.451,.451,.184,'amber',12,6)
    hip(12.769,9.931,eave,1.277,8.629,4.514,.667,.992,'cobalt')
    place_plan('bagua-opera',parts,heads,walks,ssc)

def market(key):
    if key=='clock':oldclock();return '八卦街钟楼'
    return next_shop(key)

def clock_dials(depth,height,scale):
    # Material names identify hand pivots in heritage.ts even after gltfpack.
    segment('四面报时 · 十二时标、分线与分针时针')
    s=scale
    for j in range(4):
        g=Facade(j*pi*.5,depth,height)
        for r,p,q,m in [(.937,-.069,.039,'stone'),(.904,.034,.067,'lightstone'),(.854,.065,.087,'bronze'),(.812,.082,.104,'gold'),(.795,.103,.116,'ink'),(.771,.115,.129,'opal')]:
            g.line((0,p*s,0),(0,q*s,0),r*s,m,64 if art.high else 36 if art.mid else 16)
        for i in range(60):
            if i%5 and not art.high:continue
            a=tau*i/60
            u=sin(a);v=cos(a)
            if i%5==0:
                if art.mid:
                    art.lettering(g,str(i//5 or 12),.563*s*u,.138*s,.563*s*v,(.227 if i>45 or i==0 else .134)*s,.159*s,'ink')
                g.line((u*.682*s,.136*s,v*.682*s),(u*.747*s,.136*s,v*.747*s),.021*s,'ink',6)
            else:g.line((u*.714*s,.138*s,v*.714*s),(u*.753*s,.138*s,v*.753*s),.007*s,'slate',4)
        for kind,a,dist,l,r in [('H',-11*pi/36,.171,.469,.043),('M',pi/3,.22,.676,.029)]:
            k='clockArm'+kind+str(j)
            material(k,'292520' if kind=='H' else '21302f',.46,.239)
            def arm(t,x=0):
                return s*(t*sin(a)+x*cos(a)),s*dist,s*(t*cos(a)-x*sin(a))
            g.line(arm(-.103),arm(l*.639),s*r,k,8)
            g.line(arm(l*.584),arm(l),s*r*1.261,k,7,.004*s)
            if art.mid:
                for t in [-1,1]:
                    g.line(arm(l*.287),arm(l*.57,t*r*1.696),s*.013,k,5)
                    g.line(arm(l*.57,t*r*1.696),arm(l*.79),s*.014,k,5)
        g.line((0,.125*s,0),(0,.263*s,0),.067*s,'gold',12)
        g.ball(0,.269*s,0,.041*s,.019*s,.041*s,'ink',9,4)

def oldclock():
    z=.214
    f=Facade(0,0)
    segment('街心小钟楼 · 白水刷石柱脚和四面券洞')
    parts=[];walks=[[0,-1.964,1.964,3.943,z,z],[0,-2.558,-1.951,3.943,-.107,z],[0,1.943,2.558,3.943,z,.112]]
    apron(f,3.949,3.926,z)
    steps(f,0,3.949,1.959,2.556,z,.114,2)
    steps(Facade(pi,0),0,3.949,1.959,2.556,z,-.118,2)
    for t in [-1,1]:
        for x in [-1.259,1.259]:
            pillar(f,x,t*1.258,z,3.398,.219)
            parts.append([x,t*1.258,.578,.581,0,3.437])
    for j in range(4):
        g=Facade(j*pi/2,1.466)
        arch_open(g,0,.009,2.151,2.092,.939,3.466,.377,'marble')
        arch_band(g,0,.111,2.154,2.057,.923,.048,'bluegrey')
        g.block(0,.127,3.131,.178,.151,.227,'lightstone')
        for t in [-1,1]:
            g.block(t*1.256,.082,1.492,.248,.075,1.148,'lightstone')
            g.block(t*1.267,.017,2.081,.556,.206,.189,'marble')
    segment('白色方塔 · 滴水线、凹角和冠顶')
    for h,w,d,m in [(3.463,3.157,.184,'lightstone'),(3.567,3.366,.103,'marble'),(3.663,3.239,.082,'stone'),(4.677,2.856,1.998,'ivory'),(5.711,3.034,.123,'shell'),(5.807,3.209,.113,'marble'),(5.904,3.313,.089,'stone'),(5.986,2.823,.101,'lightstone'),(6.066,2.448,.093,'marble')]:
        f.block(0,0,h,w,w,d,m)
    for i in range(4):
        g=Facade(i*pi/2,1.426)
        for t in [-1,1]:
            g.block(t*1.258,.034,4.685,.247,.126,1.929,'marble')
            g.block(t*1.25,.107,4.671,.085,.059,1.609,'lightstone')
            for p in [3.809,5.546]:g.block(t*1.25,.082,p,.369,.156,.177,'salt')
        for k in [-1,1]:
            for t in [-1,1]:g.ball(t*.921,.052,4.672+k*.791,.079,.062,.079,'oldgold')
        if art.mid:g.ball(1.241,-.195,6.14,.147,.147,.202,'ivory',8,5)
    lathe(0,0,[(6.096,1.679),(6.366,.338),(6.415,.32)],'mould',4,pi*.25)
    clock_dials(1.431,4.672,1)
    place_plan('bagua-clock',parts,[[0,0,3.331,3.331,0,6.423]],walks)
