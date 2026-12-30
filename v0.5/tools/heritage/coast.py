"""Xunpu, Wudianshi and the Anping waterfront. Geometry follows the game's
place-local collision rectangles. Metres, local front = -Y."""
from craft import *
import craft,ornament as art
from ornament import column,bracket,lantern,lattice,plaque,frieze,lettering
from halls import gable
from south import wave,winding

shells=['nacre','creamstone','salt','pearl','granite','dust','lime','sand']
houses={
 'nw':('西北',8.8,8.2,6.5,0),'sw':('西南',8.6,8.8,7.1,1),
 'ne':('东北',8.8,8.2,6.2,2),'se':('东南',8.9,8.7,6.8,3)
}
def coast(name,level):
    art.palette(level)
    for k,c in [('basalt','506764'),('carving','7d9182'),('white','e2d8c1'),('sea','427e83'),('coral','be493b'),('indigo','2d4d63'),('lake','5d9288'),('slate','54534a'),('brick','aa4a36'),('umber','5b352d'),('dark','373833'),('terracotta','a0503c'),('plaster','c0b8a2'),('nacre','d4cebf'),('creamstone','e1d7c5'),('salt','cccac3'),('pearl','b1b0a9'),('granite','97948b'),('dust','bfb3a0'),('sand','baad97'),('charred','49453f'),('oxide','923e30'),('walnut','553933'),('rock','8d887b'),('wet','697068'),('shellgrey','a8a59e')]:
        material(k,c)
    material('glass','455e5f',.314,.222)
    if name=='xunpu-shunji':shunji();return '蟳埔顺济宫'
    if name.startswith('xunpu-'):
        label,w,d,h,i=houses[name[6:]];oyster(w,d,h,i)
        return '蟳埔'+label+'蚵壳厝'
    if name.startswith('wudian-'):return wudian(name[7:])
    if name=='anping-east':anping();return '安平桥东段'
    raise ValueError(name)

def shunji():
    mid=art.mid;high=art.high
    segment('正殿 · 开敞明间与灰石铺地')
    box((-.5,4,.036),(21.4,19.124,.081),'stone')
    box((-.5,-8.52,.018),(19.5,8.02,.051),'granite')
    box((-.5,4,7.926),(20.2,18.71,.459),'wood')
    for j in [-1,1]:
        inner=-2.5 if j<0 else 1.5
        outer=10*j;x=(inner+outer)/2;span=abs(outer-inner)
        box((x,4,3.986),(span,17.85,7.883),'wall')
        box((x,4,.697),(span+.071,18.136,1.317),'stone')
        f=Facade(j*pi/2,10.013,0,0,4)
        for i in range(5):
            u=(i-2)*3.341
            f.block(u,0,4.224,3.003,.144,5.031,'cream')
            f.block(u,.055,4.225,2.724,.134,4.683,'brick')
            if mid:lattice(f,u,4.393,2.21,3.622,4)
        passage=Facade(-j*pi/2,0,0,inner,4)
        if mid:
            for i in [-1,0,1]:
                p=5.662*i
                lattice(passage,p,3.353,4.612,4.916,6)
                passage.block(p,.224,6.154,4.78,.294,.193,'gold')
        for a in [0,pi]:
            f=Facade(a,9,0,x,4)
            for i in [-1,1]:
                u=i*span*.249
                f.block(u,.041,4.237,span*.465,.234,5.363,'wood')
                lattice(f,u,4.169,span*.429,4.631,5)
                f.block(u,.136,1.497,span*.486,.373,.211,'granite')
        if mid:
            for k in range(5):
                p=9.425-k*4.11
                box((inner-j*.296,p,6.382),(.242,.341,1.631),'red')
                box((-.5,p,6.767),(5.084,.366,.441),'red')
                if k%2:lantern(Facade(0,0,0,-.5,p),0,6.564,.942)
    segment('正殿 · 红柱 金箍与彩绘额枋')
    f=Facade(0,5.297,0,-.5)
    for x in [-7.7,-5.1,5.1,7.7]:
        column(f(x,0,.015),7.078,.382,False)
        if mid:
            for z in [1.01,2.43,5.214,6.393]:
                lathe(x-.5,-5.297,[(z,.417),(z+.104,.416)],'gold',14)
            bracket(f,x,7.127,1.317)
    f.block(0,0,6.788,20.328,.589,.928,'red')
    if mid:
        wave(f,20.231,6.802,.271)
        plaque(Facade(0,5.818,0,-.5),'顺济宫',0,6.651,4.183,1.194)
    with section_at('正殿主体',-.5,4):
        gable(22,20,8.2,3.35,.921,True)
    segment('拜亭 · 两侧石柱与剪瓷额枋')
    f=Facade(0,8,0,-.5)
    for x in [-6.8,-4.3,4.3,6.8]:
        column(f(x,0,.043),5.379,.261,True)
        if mid:bracket(f,x,5.198,1.037)
    f.block(0,0,5.379,16.67,.433,.478,'timber')
    if mid:
        frieze(f,16.711,5.325,.229)
        for i in [-1,1]:
            lantern(Facade(0,8.523,0,-.5),i*5.623,5.084,.924)
            f.beam((i*4.302,0,4.392),(i*3.366,0,5.351),.156,'wood')
        plaque(Facade(0,8.552,0,-.5),'顺济宫',0,5.393,3.877,1.084,'blue')
    with section_at('拜亭屋面',-.5,-8.1):
        gable(18,7.2,6.1,2,.632,True)

def shell(f,x,z,w,h,skew,shade,r):
    # An uneven fan, from its buried hinge to a fluted edge that curls out
    # over the course below. The exposed surface is continuous, not a sphere.
    n=6 if art.high else 4
    rows=[]
    for v,b,y in ([(1,.27,-.023),(.57,.79,.037),(.263,.996,.086),(.049,.879,.052),(0,.771,-.018)] if art.high else [(1,.25,-.012),(.43,.946,.062),(0,.844,-.013)]):
        row=[]
        for k in range(n+1):
            s=2*k/n-1
            a=(.503*s*b+skew*(v-.4))*w
            t=v+(1-v)*.139*s*s+r.uniform(-.047,.047)
            flutes=(.256 if k%2 else -.066) if art.high else 0
            row.append(f(x+a,y*(1-.712*s*s+flutes)+.012,z+h*t))
        rows.append(row)
    panel(rows,shade,True)
    if art.high and r.random()<.164:
        for a,b in zip(rows[2],rows[2][1:]):tube(a,b,.009,r.choice(['salt','nacre']),4,caps=False)

def oyster(w,d,h,i):
    mid=art.mid;high=art.high
    rng=random.Random(551+i)
    segment('红砖包角与石板墙基')
    box((0,0,h/2),(w,d,h),'shellgrey')
    box((0,0,.216),(w+.456,d+.387,.452),'rock')
    for j in range(4):
        span,r=(w,d/2) if j%2==0 else (d,w/2)
        f=Facade(j*pi/2,r)
        for k in [-1,1]:
            f.block(k*(span/2-.199),.029,h/2,.483,.273,h,'brick')
        f.block(0,.033,h-.239,span+.27,.282,.182,'lime')
        f.block(0,.111,.491,span+.291,.251,.181,'stone')
        if not mid:continue
        segment('蚵壳墙 · '+['南面','东山','背街','西山'][j])
        n=round((span-.923)/(.339 if high else .646))
        m=round((h-.97)/(.201 if high else .45))
        course=(h-.97)/m;step=(span-.923)/n
        for row in range(m):
            z=.603+row*course
            for k in range(n):
                x=(k+.5-n/2)*step+(-.223 if row%2 else .223)*step
                if j==0 and (abs(x)<.991 and z<3.192 or abs(abs(x)-w*.26)<.772 and 2.498<z<4.612):continue
                if j%2 and abs(x)<.92 and z>h*.537 and z<h*.537+1.913:continue
                if j==2 and i%2 and abs(x)<1.322 and z<2.452:continue
                c=rng.choice(shells if (i+j)%2==0 else shells+['pearl','granite','salt'])
                shell(f,x,z,step*rng.uniform(1.077,1.193),course*rng.uniform(1.15,1.453),rng.uniform(-.217,.217),c,rng)
        if high:
            for side in [-1,1]:
                for k in range(round((h-.738)/.132)):
                    f.block(side*(span/2-.187),.167,.633+k*.132,.471,.081,.12,rng.choice(['oxide','brick','terracotta']))
        if j%2:
            u=h*.537+1.031
            f.block(0,.145,u,1.733,.269,1.918,'stone')
            f.block(0,.309,u,1.511,.141,1.674,'glass')
            for k in [-2,-1,0,1,2]:f.block(k*.263,.419,u,.054,.094,1.682,'slate')
        if j==2 and i%2:
            f.block(0,.141,1.269,2.751,.189,2.643,'plaster')
            f.block(0,.27,1.273,2.414,.138,2.403,'walnut')
    segment('门楣与窗棂 · 红砖券口')
    f=Facade(0,d/2)
    f.block(0,.242,1.384,1.81,.283,2.857,'brick')
    f.block(0,.414,1.339,1.449,.133,2.669,'walnut')
    f.block(0,.401,2.828,2.187,.434,.231,'stone')
    f.block(0,.474,.143,1.854,.567,.282,'rock')
    for j in [-1,1]:
        x=j*w*.26
        f.block(x,.137,3.618,1.557,.303,1.957,'brick')
        f.block(x,.328,3.611,1.185,.123,1.411,'glass')
        if mid:
            for k in [-1,1]:
                f.block(x,.414,3.611+k*.823,1.599,.383,.145,'white')
                f.block(.783*j,.447,1.461,.096,.072,2.456,'stone')
            for k in range(4+i%2):
                f.block(x-.454+k*.908/(3+i%2),.431,3.61,.051,.107,1.437,'wood' if i%2 else 'slate')
            f.block(x,.42,3.553,1.202,.077,.075,'timber')
            for k in range(4):
                f.block(j*(.083+k*.169),.493,1.352,.032,.04,2.491,'timber')
            f.ball(j*.159,.553,1.433,.058,.036,.056,'bronze')
    if mid:
        for k in range(6):
            x=(k-2.5)*.248
            f.block(x,.21,3.096,.178,.096,.251,'dark')
        if i in [1,3]:
            f.block(0,.593,3.364,2.486,1.048,.146,'slate')
            for j in [-1,1]:f.beam((j*.86,.351,2.741),(j*.86,.94,3.279),.075,'wood')
        if i in [0,2]:lantern(Facade(0,d*.5+.617),1.047 if i==0 else -1.047,2.874,.489)
    with section_at('灰瓦坡顶',0,0):
        gable(w+1.829,d+1.531,h,2.097,.221 if i%2==0 else .333,False)
        for p in sections.values():
            p.paint[:]=[{'roof':'slate' if i%2 else 'charred','tile':'charred' if i%2 else 'slate','ridge':'rock','yellow':'plaster','jade':'slate','cream':'slate'}.get(m,m) for m in p.paint]

def wudian(ident):
    label,w,d,h,rise={
      'main':('巷口主厝',18,11,5.8,2.6),
      'west':('巷口西厝',9.5,10,5.2,2.1),
      'east':('巷口东厝',9,11,5.4,2.3)
    }[ident]
    high=art.high;mid=art.mid;main=ident=='main';west=ident=='west'
    rng=random.Random(422+w)
    segment('石埕 · 红砖条石混砌')
    box((0,0,.321),(w+.617,d+.481,.691),'rock')
    box((0,0,(h+.59)*.5),(w,d,h-.59),'brick')
    for i in range(4):
        width,r=(w,d/2) if i%2==0 else (d,w/2)
        f=Facade(i*pi/2,r)
        f.block(0,.061,.927,width+.141,.221,.667,'granite')
        f.block(0,.094,1.246,width+.274,.287,.138,'stone')
        f.block(0,.081,h-.307,width+.127,.287,.275,'white')
        if not mid:continue
        for j in [-1,1]:
            f.block(j*(width/2-.175),.036,h*.486,.393,.323,h*.913,'stone')
            if high:
                for k in range(round((h-1.74)/.318)):
                    f.block(j*(width/2-.177),.209,1.416+k*.318,.364,.069,.303,'oxide' if k%3 else 'sand')
        if high:
            rows=round((h-1.816)/.197);rh=(h-1.816)/rows
            for row in range(rows):
                left=-width/2+.381
                while left<width/2-.444:
                    length=rng.uniform(.412,.692)
                    pale=(rng.random()<.131 and row%2==1)
                    if pale:length*=1.764
                    rem=width/2-.371-left
                    if length+.213>rem:length=rem
                    u=left+length/2
                    f.block(u,.012,1.302+(row+.5)*rh,length-.018,.076,rh-.012,rng.choice(['plaster','dust','creamstone']) if pale else rng.choice(['oxide','wall','terracotta','brick']))
                    left+=length
        if i%2:
            z=3.091
            for u in [-2.426,2.426]:
                f.line((u,.089,z),(u,.235,z),1.037,'plaster',24)
                f.line((u,.234,z),(u,.263,z),.847,'dark',24)
                for k in range(-3,4):
                    b=k*.21;r2=sqrt(.836**2-b**2)
                    f.line((u+b,.317,z-r2),(u+b,.317,z+r2),.047,'timber')
                    if not west:f.line((u-r2,.317,z+b),(u+r2,.317,z+b),.039,'timber')
    segment('门面 · 花格窗与石门框')
    f=Facade(0,d/2)
    for j in [-1,1]:
        xs=[3.402,6.728] if main else [w*.288]
        for idx,x in enumerate(xs):
            u=x*j
            f.block(u,.174,3.064,2.397,.273,2.733,'cream')
            f.block(u,.331,3.064,2.108,.135,2.445,'walnut')
            f.block(u,.415,3.064,1.902,.084,2.168,'glass')
            if mid:
                for t in range(-2,3):
                    f.block(u+t*.344,.492,3.068,.071,.099,2.126,'walnut')
                for t in [-1,1]:
                    f.block(u,.51,3.066+t*.739,1.968,.087,.081,'walnut')
                    f.block(u,.241,3.069+t*1.394,2.662,.585,.159,'stone')
                if high:
                    for t in range(5):
                        for k in range(3):
                            a=u+(t-2)*.337
                            z=3.06+(k-1)*.474
                            for s in [-1,1]:
                                f.beam((a-.163,.47,z),(a,.487,z+s*.211),.033,'plaster')
                                f.beam((a+.163,.47,z),(a,.487,z+s*.211),.033,'plaster')
        edge=1.959 if main else 1.04
        f.block(j*edge,.249,2.464,.238,.491,3.724,'stone')
        if mid:
            for i in range(3):
                f.block(j*(edge-.068),.507,.927+i*.061,.347,.11,.042,'granite')
    opening=3.54 if main else 1.826
    f.block(0,.179,2.374,opening,.246,3.634,'dark')
    f.block(0,.272,4.272,opening+.864,.559,.273,'stone')
    if mid:
        lattice(f,0,2.376,opening-.046,3.351,6 if main else 4)
        for j in [-1,1]:f.ball(j*.164,.397,2.045,.088,.073,.087,'bronze',9)
        for i in range(4):
            f.block(0,1.104-i*.282,.083*(i+1),opening+.822-.076*i,.346,.166*(i+1),'stone')
        f.block(0,.146,4.786,opening+.46,.181,.538,'wood')
        for k in range(7):
            u=(k-3)*(opening+.143)/7
            f.ball(u,.27,4.785,.104,.039,.103,'gold' if k%2 else 'jade')
        if not main:lantern(Facade(0,d/2+.716),-1.442 if west else 1.442,4.261,.649)
    with section_at('红瓦坡顶',0,0):
        gable(w+.288,d+.994,h,rise,.739 if main else .427,False)
        for p in sections.values():
            p.paint[:]=[{'roof':'umber' if west else 'oxide','tile':'terracotta','ridge':'brick'}.get(m,m) for m in p.paint]
    if main:
        segment('巷口柱廊 · 方石柱与井字檐枋')
        f.block(0,7.95,.104,16.8,5.001,.213,'sand')
        f.block(0,7.85,5.186,16.882,5.157,.365,'timber')
        for x in [-7,-3.5,3.5,7]:
            for r in [6.25,9.65]:
                column((x,-r,.196),4.889,.217,True,True)
                if mid:bracket(Facade(0,r),x,4.687,.718)
            f.block(x,7.882,4.919,.298,5.298,.298,'wood')
        f.block(0,10.37,5.358,17.232,.397,.268,'brick')
        if mid:
            frieze(Facade(0,9.721),16.92,4.862,.214)
            for i in [-1,1]:lantern(Facade(0,9.947),i*2.609,4.752,.966)
        if high:
            for i in range(-32,33):f.line((i*.26,5.417,5.397),(i*.26,10.371,5.351),.091,'terracotta',7)
    return '五店市'+label

def anping():
    # 68 m of the east approach only. The existing model keeps the water,
    # the two 8 m ramps to the 1.62 m level and the waterfront landscaping.
    mid=art.mid;high=art.high
    f=Facade(0,0)
    palette=['stone','granite','sand','shellgrey','pearl','plaster','nacre']
    segment('安平桥东段 · 叠石墩')
    for i in range(13):
        z=-32+i*64/12
        for k,(w,d,y,t,m) in enumerate([(3.45,1.75,.217,.45,'wet'),(3.241,1.678,.521,.179,'rock'),(3.067,1.526,.689,.171,'granite'),(2.803,1.302,.89,.242,'stone')]):
            if not high:
                f.block(0,z,y,w,d,t,m)
                continue
            for j in range(4):
                x=(j-1.5)*w*.25
                f.block(x,z+rng.uniform(-.025,.031),y,w*.25-.016,d,t-.011,m if not k else rng.choice(['stone','granite','rock']))
        if high:
            for j in [-1,1]:
                for k in range(12):
                    f.ball(j*1.701,z+rng.uniform(-.754,.753),.078+rng.random()*.128,.059,.104,.071,rng.choice(['wet','dark','granite']),6,3)
    segment('长石梁 · 纵缝和错缝桥面')
    f.block(0,0,1.435,4.364,67.989,.31,'rock')
    for i in range(12):
        z=-32+(i+.5)*64/12
        n=9 if mid else 1
        for k in range(n):
            x=(k+.5-n/2)*6.5/n
            f.block(x,z,1.154,6.5/n-.016,64/12-.017,.61,rng.choice(['granite','plaster','stone']))
    for j in [-1,1]:f.block(0,j*33,1.159,6.48,2.01,.618,'rock')
    if not mid:f.block(0,0,1.547,4.4,68,.146,'stone')
    else:
        n=7 if high else 5
        for i in range(n):
            x=(i+.5-n/2)*4.4/n;z=-34
            while z<33.999:
                d=rng.uniform(1.15,2.10) if high else rng.uniform(2.1,3.55)
                if z+d>33.671:d=34-z
                f.block(x,z+d*.5,1.554,4.4/n-.019,d-.021,.132,rng.choice(palette))
                if high:
                    f.line((x-.26,z+.018,1.605),(x+.26,z+.018,1.605),.013,'dust',5)
                z+=d
    for side in [-1,1]:
        segment(('东' if side>0 else '西')+'侧 · 方望柱与单横栏')
        x=side*2.25
        for i in range(22):
            z=-33+i*66/21
            f.block(x,z,1.945,.302,.303,.729,'stone')
            if mid:
                f.block(x,z,1.616,.377,.376,.259,'granite')
                f.block(x,z,2.332,.344,.348,.144,'plaster')
                if high:
                    f.block(x,z,2.432,.278,.269,.071,'stone')
                    for j in [-1,1]:
                        f.block(x+j*.157,z,1.927,.044,.169,.317,'sand')
                        f.ball(x+j*.177,z,1.921,.014,.051,.055,'granite',7,4)
            if i<21:
                f.block(x,z+33/21,2.231,.209,66/21-.192,.147,'stone')
                if high:
                    for j in [-1,1]:
                        f.line((x+j*.087,z+.129,2.274),(x+j*.087,z+66/21-.129,2.274),.024,'nacre',6)
