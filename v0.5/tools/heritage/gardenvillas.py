"""Aiguo Road. Per-house geometry inside the three footprints of the
old-town ride. Architectural motifs do not assign real owners to game houses."""
from craft import *
import craft
import ornament as art
from oldtown import colours,spindle,brickwork,shutter,arch_band,gable,circular_lip
from streets import rosace,fanlight
from stadium import curtain,hipped

def old_quarter(name,level):
    colours(level)
    for m,c in [('plaster','ede5d8'),('marble','e3dfce'),('white','efeee3'),('shell','edeadf'),('crust','baad97'),('cement','a29d8d'),('granite','a19d92'),('slab','b1ad9c'),('sand','d4bb91'),('mint','87a396'),('shale','778179'),('bottle','23463f'),('sage','34594e'),('wallred','b55742'),('bond','ae4634'),('burnt','873b2c'),('iron','45514b'),('lightstone','c5bfb4'),('flute','bd6754'),('ridge','834339'),('clay','ac533b'),('sky','49616b'),('shadow','233336'),('navy','294860'),('rail','586c6e'),('teal','345e59'),('hospital','156755'),('truss','778184'),('bone','dfd6b6'),('grit','988e76'),('pebble','868478')]:
        material(m,c,.796 if m not in ['sky','glasslit','rail'] else .494,stone=('北门洋楼',c,510,.214) if art.high and m in ('wallred','granite','plaster') else None)
    if name.startswith('aiguo-'):
        j=int(name.split('-')[1])
        if j==3:signwall();return '华侨新村题名墙'
        villa(j)
        return ['华侨新村拱廊洋楼','华侨新村弧廊洋楼','华侨新村山花洋楼'][j]
    if name.startswith('fengshi-'):
        east=name.endswith('east')
        windlion(east)
        return '威远楼东风狮爷' if east else '威远楼西风狮爷'
    if name=='huishi-main':huishi();return '中山北路惠世楼'
    raise ValueError(name)

def vase(x,v,z,r,flowers=False):
    lathe(x,-v,[(z,.68*r),(z+.14*r,.66*r),(z+1.14*r,r),(z+1.216*r,1.097*r),(z+1.356*r,1.1*r)],'burnt',12)
    for i in range(6 if art.high else 3):
        a=i*2.4
        y=z+r*(1.573+.417*(i%3))
        p=V((x+r*.838*cos(a),-v-r*.729*sin(a),y))
        tube((x,-v,z+1.33*r),p,.013,'deep',5)
        oval(p,(.795*r,.677*r,.521*r),'boxwood' if i%2 else 'leaf',7,4)
        if flowers and art.high:
            for j in range(4):oval(p+V((.4*r*cos(j*1.571),.433*r*sin(j*1.571),.461*r)),(.084,.087,.078),'rose' if j%2 else 'cream',6,4)

def post(f,x,z,h,round_post,m='marble'):
    f.block(x,0,z+.246,.587,.581,.505,'granite')
    if round_post:
        p=f(x,0,0)
        lathe(p.x,p.y,[(z+.373,.247),(z+.604,.273),(z+.689,.217),(z+h-.511,.169),(z+h-.397,.257),(z+h-.296,.281)],m,13 if art.mid else 7)
        if art.high:
            for j in range(9):
                a=2*pi*j/9
                f.line((x+.216*cos(a),.216*sin(a),z+.737),(x+.177*cos(a),.177*sin(a),z+h-.54),.023,'lightstone',5)
    else:
        f.block(x,0,z+h*.5,.438,.454,h-.137,m)
        if art.mid:f.block(x,.233,z+h*.515,.253,.117,h-.928,'lightstone')
    f.block(x,0,z+h-.222,.582,.653,.421,m)
    f.block(x,0,z+h-.273,.709,.717,.097,'lightstone')

def casement(g,x,z,w=1.607,h=2.153,colour='sage',door=False,arch=False):
    if not art.mid:
        g.block(x,.073,z,w+.28,.234,h+.257,'plaster')
        g.block(x,.211,z,w,.097,h,'wood' if door else colour)
        return
    g.block(x,.073,z,w+.285,.238,h+.274,'plaster')
    g.block(x,.212,z,w,.095,h,'shadow')
    if arch and art.mid:fanlight(g,x,z+h*.5+.016,w+.166,.429,'marble',False)
    for s in (-1,1):
        u=x+s*w*.257
        if not door:
            shutter(g,u,z,w*.497,h)
            g.block(u,.217,z,w*.421,.079,h-.091,colour)
            if art.high:
                for j in range(13):g.block(u,.297,z-h*.421+.842*h*j/12,w*.382,.111,.041,'teak' if colour=='wood' else 'mint')
        else:
            g.block(u,.226,z,w*.491,.151,h,'wood')
            for j in range(2):
                g.block(u,.325,z+(.47*j-.231)*h,w*.367,.085,h*.389,'teak')
                if art.high:g.block(u,.374,z+(.47*j-.231)*h,w*.27,.047,h*.273,'board')
            g.ball(x+s*.136,.401,z-.16,.048,.082,.044,'brass',7,4)
    g.block(x,.228,z-h*.5-.087,w+.382,.589,.143,'lightstone')
    if not arch:g.block(x,.231,z+h*.5+.139,w+.387,.557,.141,'white')

def villa(j):
    f=Facade(0,0);tint=['wallred','shrine','bond'][j]
    segment('红砖墙身、后窗与石脚')
    f.block(0,0,3.969,14.711,12.539,8.541,tint)
    f.block(0,0,.323,14.844,12.719,.927,'granite')
    for z in (4.156,8.286):
        f.block(0,0,z,14.983,12.797,.317,'marble')
        f.block(0,0,z-.215,14.817,12.679,.126,'lightstone')
        f.block(0,6.918,z,15.216,2.056,.328,'plaster')
    for a in [0,pi/2,pi,3*pi/2]:
        front=a==0
        width,r,n=(14.654,6.278,5) if a in [0,pi] else (12.298,7.36,3)
        g=Facade(a,r)
        openings=[]
        for i in range(n):
            x=width*((i+.5)/n-.5)
            for k in range(2):
                door=front and i==n//2
                z=(1.883 if door else 2.234)+4.037*k
                w,h=(1.973,2.967) if door else (1.48,2.107)
                casement(g,x,z,w,h,['sage','bottle','wood'][j],door,front or (a==pi and j==0))
                openings.append((x,z,w+.217,h+.298))
        if front or (a==pi and j==1):brickwork(g,0,4.479,width-.148,7.328,openings,.446)
        if art.mid:
            for s in (-1,1):
                for i in range(19):
                    g.block(s*(width/2-.17),.043,.953+i*.381,.447 if i%2 else .669,.192,.352,'plaster')
                if a!=0:g.line((s*(width*.5-.727),.231,.336),(s*(width*.5-.727),.231,8.244),.067,'lightstone',8)
    segment('前廊 · 原柱位与门前台阶')
    for i in range(4):
        f.block(0,7.524+i*.177,.167-i*.061,4.841,2.381+.357*i,.447-.126*i,'lightstone')
    g=Facade(0,7.199)
    for k in range(2):
        for i in range(-2,3):
            post(g,i*3.379,.353+3.917*k,3.908 if k==0 else 3.974,j==1 or (j==0 and k==1))
    if art.mid:
        for s in [-1,1]:vase(s*5.386,7.841,.074,.423,True)
    if j==0:arcade()
    elif j==1:bow()
    else:pediment()

def arcade():
    segment('两层弧券 · 水泥花砖栏杆')
    g=Facade(0,7.524)
    for j in range(4):
        x=(j-1.5)*3.379
        for z in (3.039,7.159):
            arch_band(g,x,0,z,2.821,.716,.223,'plaster',19)
            if art.mid:arch_band(g,x,.069,z,2.991,.836,.066,'lightstone',15)
        for i in range(10 if art.mid else 0):spindle(g,x+(i-4.5)*.277,4.283,.916)
    for z in [4.328,5.295]:g.block(0,0,z,14.197,.282,.157,'marble')
    segment('横向四坡瓦顶和檐下托木')
    hipped(15.629,14.154,8.657,2.151,8.686)
    if art.mid:
        for j in range(19):g.beam(((j-9)*.773,-.739,8.017),((j-9)*.773,.354,8.416),.147,'timber')

def bow():
    segment('弧形阳台 · 水刷石外沿与铁艺')
    f=Facade(0,0);n=32 if art.high else 18 if art.mid else 9
    for z,h,r,m in [(3.984,.263,2.394,'lightstone'),(4.245,.123,2.359,'marble'),(5.174,.137,2.298,'plaster'),(8.147,.221,2.407,'lightstone')]:
        circular_lip(0,7.346,r,z,h,m,n,h>.179)
    g=Facade(0,7.688)
    for s in [-1,1]:
        for h in [4.328,5.22]:g.block(s*4.926,0,h,5.171,.292,.131,'marble')
        if art.mid:
            for j in range(16):spindle(g,s*(2.573+j*.293),4.364,.813,'plaster')
    if art.mid:
        for j in range(25):
            a=pi*(j/24-.5)
            x=2.273*sin(a);v=7.346+2.273*cos(a)
            f.line((x,v,4.33),(x,v,5.191),.037,'iron')
            if j<24 and art.high:
                for k in range(9):
                    def petal(l):
                        t=l*2*pi/9;u=a+pi/48+.051*cos(t)
                        return (2.271*sin(u),7.346+2.271*cos(u),4.76+.347*sin(t))
                    f.line(petal(k),petal(k+1),.019,'sage')
    segment('绿色遮阳百叶与半圆山花')
    f.block(0,0,8.569,14.963,12.769,.465,'plaster')
    f.block(0,0,8.806,14.597,12.491,.102,'cement')
    f.block(0,7.241,8.89,14.427,.463,1.141,'mint')
    for z in (8.439,9.47):f.block(0,7.26,z,14.761,.604,.194,'marble')
    g=Facade(0,7.642)
    g.line((0,-.426,9.469),(0,.062,9.469),1.194,'plaster',29)
    g.line((0,0,9.469),(0,.12,9.469),.976,'sage',27)
    if art.mid:
        rosace(g,0,.154,9.469,.785,'cream')
        for i in (-3,-2,-1,1,2,3):
            g.block(i*2.143,0,8.89,1.556,.267,.537,'bottle')
            for j in range(5):g.block(i*2.143+(j-2)*.319,.184,8.89,.056,.132,.555,'plaster')
    gable(14.348,11.093,8.856,1.495,'burnt','clay','flute',.211)

def triangle(g,x,z,w,h,depth):
    # Hipped ends and a forward-facing tympanum.
    pts=[g(x+k*w*.5,v,z+(h if k==0 else 0)) for v in (-depth,0) for k in (-1,0,1)]
    craft.part.add(pts,[(3,5,4),(0,1,2),(0,3,4,1),(1,4,5,2),(0,2,5,3)],'wallred')
    for s in (-1,1):
        g.beam((x,.162,z+h+.103),(x+s*(w*.5+.294),.162,z-.106),.221,'marble')
        g.beam((x,.073,z+h-.264),(x+s*(w*.5-.782),.073,z+.077),.086,'lightstone')
    g.block(x,.08,z,w+.492,.712,.307,'shell')
    g.line((x,.074,z+.747),(x,.178,z+.747),.51,'marble',21)
    g.line((x,.174,z+.747),(x,.241,z+.747),.389,'teal',19)
    if art.mid:
        for i in range(-2,3):g.block(x,.253,z+.746+i*.118,.762-abs(i)*.091,.091,.064,'lightstone')
        for s in (-1,1):rosace(g,x+1.501*s,.111,z+.517,.216,'marble')

def pediment():
    f=Facade(0,0)
    segment('灰塑山花 · 通风孔与齿饰檐口')
    g=Facade(0,7.633)
    triangle(g,0,8.416,7.136,2.276,1.788)
    f.block(0,7.18,8.476,15.439,1.231,.282,'lightstone')
    for s in (-1,1):
        g.block(s*5.427,-.197,8.872,3.246,.408,.611,'wallred')
        g.block(s*5.446,-.197,9.219,3.511,.554,.147,'marble')
        g.block(s*6.801,-.232,8.892,.642,.623,1.731,'marble')
        g.block(s*6.801,-.217,9.772,.792,.793,.177,'plaster')
        g.ball(s*6.801,-.177,10.153,.292,.284,.386,'shell',12,6)
    gable(15.491,13.184,8.655,2.196,'burnt','clay','flute',.192)
    if art.mid:
        for i in range(-19,20):g.block(i*.371,.124,8.112,.17,.238,.169,'shell')
    segment('水磨石栏板和菱形花砖')
    g.block(0,-.092,5.183,14.739,.396,.207,'marble')
    for j in range(4):
        x=(j-1.5)*3.379
        g.block(x,-.116,4.748,3.124,.19,.758,'wallred')
        for k in range(-2,3):
            u=x+.573*k
            g.block(u,.024,4.737,.512,.113,.531,'sand')
            if art.mid:
                for s in [-1,1]:
                    for t in [-1,1]:
                        g.beam((u+.219*s,.109,4.736),(u,.109,4.736+t*.224),.05,'teal')
                g.ball(u,.126,4.737,.073,.047,.082,'bond')
        if art.high:
            for s in [-1,1]:
                for k in range(6):
                    u=x+s*(1.337-k*.197)
                    g.block(u,.063,3.316+k*.091,.241,.246,.849-.135*k,'lightstone')
    for s in [-1,1]:vase(5.796*s,7.537,5.323,.293,True)

def signwall():
    segment('爱国路题名墙 · 红砖石脚')
    f=Facade(0,0)
    f.block(0,0,1.083,8.066,.616,2.386,'wallred')
    f.block(0,0,.207,8.197,.739,.523,'granite')
    f.block(0,0,.479,8.215,.768,.146,'lightstone')
    f.block(0,0,2.287,8.363,.817,.191,'marble')
    for a in (0,pi):
        g=Facade(a,.316)
        brickwork(g,0,1.339,7.734,1.735,unit=.334)
        if not a:
            g.block(0,.051,1.364,6.586,.154,1.247,'bond')
            art.lettering(g,'华侨新村',0,.142,1.371,5.997,.991,'cream')
        for k in (-1,1):
            g.block(k*3.831,.027,1.313,.347,.187,1.861,'lightstone')
            if art.mid:
                for j in range(5):rosace(g,k*3.833,.136,.758+.297*j,.115,'granite')
    if art.mid:
        for j in range(21):
            f.block((j-10)*.392,0,2.416,.382,.858,.089,'white')
    for s in (-1,1):vase(3.614*s,.533,0,.287,True)

def huishi():
    segment('惠世楼 · 红砖主楼与花岗岩墙脚')
    f=Facade(0,0)
    f.block(0,-.912,5.452,33.74,10.176,11.694,'wallred')
    f.block(0,-.912,.244,33.928,10.357,.967,'granite')
    f.block(0,5.068,6.778,6.75,5.866,14.028,'bond')
    f.block(0,5.068,.361,6.94,6.018,1.052,'granite')
    for k in range(4):
        z=.352+k*3.62
        f.block(0,0,z,33.95,12.41,.312,'shell')
        f.block(0,-.791,z+.173,33.813,10.542,.092,'sand')
        f.block(0,5.118,z,7.079,6.109,.353,'marble')
        if art.mid:
            f.block(0,0,z-.212,33.851,12.222,.111,'crust')
            f.block(0,5.112,z-.259,6.924,6.038,.149,'sand')
    segment('前后通风百叶、山墙勒脚')
    for a,r,n,wide in [(pi,6.001,10,33.406),(pi*.5,16.87,3,9.959),(pi*1.5,16.87,3,9.959),(0,4.176,10,33.314)]:
        g=Facade(a,r);openings=[]
        for j in range(n):
            x=wide*((j+.5)/n-.5)+(sin(a)*.974 if n==3 else 0)
            if a==0 and abs(x)<3.43:continue
            for k in range(3):
                z=2.147+k*3.62
                casement(g,x,z,1.657,2.184,'bottle')
                openings.append((x,z,2.016,2.644))
        if a==0:openings.append((0,5,6.749,13))
        if a!=pi:brickwork(g,0 if n!=3 else sin(a)*.954,5.869,wide,10.172,openings,.509)
    segment('西向平梁外廊 · 方柱、圆柱与瓶式栏杆')
    for s in (-1,1):
        for k in range(3):
            z=.476+3.62*k
            for j in range(1,5):
                u=s*(3.373+j*3.316)
                if art.mid:post(Facade(0,5.855),u,z,3.319,k==1,'marble' if k==1 else 'flute')
                else:f.block(u,5.855,z+1.67,.457,.452,3.39,'marble' if k==1 else 'flute')
            f.block(s*9.989,5.842,z+3.242,13.315,.537,.442,'plaster')
            if k>0:
                f.block(s*9.985,5.949,z+.868,13.269,.318,.152,'marble')
                f.block(s*9.985,5.952,z+.073,13.341,.286,.155,'crust')
                if not art.mid:
                    f.block(s*9.985,5.941,z+.46,13.269,.176,.783,'lightstone')
                    continue
                for j in range(4):
                    for i in range(8):
                        u=3.373+j*3.316+.394+i*2.534/(7 if art.mid else 3)
                        spindle(Facade(0,5.949),u*s,z+.13,.681,'plaster')
                for j in range(4):
                    x=16.611*s
                    f.block(x,4.697+.245*j,z+.454,.133,.133,.835,'shell')
                f.block(16.611*s,5.019,z+.879,.239,1.822,.146,'marble')
        if art.mid:
            for end in (6.527,16.218):
                f.line((s*end,6.123,.171),(s*end,6.123,11.341),.058,'rail')
                for z in [1.242,4.999,8.548]:f.block(s*end,6.079,z,.173,.136,.096,'iron')
    segment('前凸塔楼 · 中门、题字与三角山花')
    g=Facade(0,8.001);openings=[]
    for k in range(3):
        for j in [-1,0,1]:
            door=k==0 and j==0
            z=(1.818 if door else 2.106)+k*3.62
            w,h=(1.992,2.764) if door else ((1.744,2.171) if j==0 else (1.012,2.231))
            x=2.026*j
            casement(g,x,z,w,h,'sage',door,False)
            openings.append((x,z,w+.346,h+.493))
        for s in (-1,1):
            post(Facade(0,8.029),s*3.093,.427+3.62*k,3.464,False,'plaster')
    brickwork(g,0,5.946,6.603,10.556,openings,.39)
    for s in [-1,1]:
        g.block(3.061*s,.013,12.471,.482,.396,2.873,'marble')
        for z in [11.687,13.366]:g.block(3.061*s,.09,z,.693,.51,.171,'lightstone')
        for i in range(2):vase(s*(2.527+.462*i),8.434,.061,.243+i*.054,True)
    g.block(0,.091,12.482,4.686,.38,1.486,'marble')
    g.block(0,.303,12.482,4.362,.12,1.207,'shell')
    art.lettering(g,'惠世楼',0,.387,12.488,3.546,.996,'hospital')
    for j in range(3):g.block(0,.31+j*.316,.276-j*.118,4.157+j*.519,.726,.441-j*.116,'granite' if j!=1 else 'lightstone')
    f.block(0,5.078,13.794,7.112,6.182,.297,'shell')
    triangle(Facade(0,8.183),0,13.875,6.886,1.596,6.296)
    if art.mid:
        for j in range(-9,10):g.block(j*.338,.327,13.606,.176,.248,.247,'plaster')
    segment('红瓦脊与两翼披檐')
    for s in (-1,1):
        with section_at('南北翼瓦面 '+str(s),s*9.176,0):
            hipped(16.316,12.895,11.402,1.946,9.677)
    with section_at('塔后小屋面',0,2.841):
        hipped(8.069,7.447,11.51,1.637,2.908)

def windlion(east):
    f=Facade(0,0)
    hand=1 if east else -1
    material('aged','969383' if east else 'a09c8f',.91,stone=('花岗石狮','969383' if east else 'a09c8f',512,.268) if art.high else None)
    material('carved','746e5f',.95)
    material('eye','5d574b',.926)
    def stone(x,y,z,w,d,h,m='aged',n=13):
        b=n if art.high else (9 if art.mid else 6)
        f.ball(x,y,z,w,d,h,m,b,max(b//2+1,4))
    def curve(points,r,m='aged',end=None):
        if end is None:end=r
        for i,(p,q) in enumerate(zip(points,points[1:])):
            radius=lambda k:r+(end-r)*k/(len(points)-1)
            f.line(p,q,radius(i),m,7 if art.high else 5,radius(i+1))
    segment('石狮座 · 叠涩、束腰与四面花板')
    for z,w,h,m in [(.094,2.068,.347,'pebble'),(.305,1.996,.142,'slab'),(.398,1.893,.102,'aged'),(.662,1.739,.528,'grit'),(.905,1.882,.117,'aged'),(1.037,2.06,.179,'slab'),(1.139,1.908,.086,'granite')]:
        f.block(0,0,z,w,w+.008,h,m)
    if art.mid:
        for i in range(4):
            g=Facade(i*pi/2,.871)
            g.block(0,.013,.655,1.287,.054,.345,'pebble')
            for s in [-1,1]:
                g.block(s*.754,.018,.643,.151,.127,.463,'lightstone')
                for k in range(3):
                    x=s*(.165+k*.179)
                    g.ball(x,.055,.629+.022*(k%2),.118,.051,.057,'grit',8,4)
                    if art.high:g.line((x,.054,.597),(x-s*.106,.071,.762),.021,'granite')
            rosace(g,0,.047,.656,.147,'lightstone')
    segment('半立狮身 · 腰背、后肢与卷尾')
    stone(0,-.112,1.887,.659,.688,.788,n=22)
    stone(0,.171,2.276,.635,.571,.673,n=18)
    for s in [-1,1]:
        stone(.489*s,-.334,1.613,.306,.438,.473)
        stone(.577*s,-.061,1.287,.246,.406,.16)
        stone(.41*s,.303,2.102,.225,.308,.419)
        f.line((.418*s,.297,2.161),(.39*s,.566,1.353),.193,'aged',10,.143)
        stone(.407*s,.589,1.328,.237,.313,.158)
        if art.mid:
            for j in [-1,0,1]:
                stone(.41*s+j*.131,.821-.028*abs(j),1.286,.079,.117,.103,'granite',10)
                stone(.577*s+j*.125,.241-.033*abs(j),1.272,.083,.109,.103,'granite',9)
            f.line((s*.397,.538,1.437),(s*.395,.529,1.531),.182,'pebble',10)
    tail=[(hand*x,y,z) for x,y,z in [(.163,-.431,1.423),(.416,-.672,1.532),(.256,-.822,1.762),(-.078,-.812,1.773),(-.493,-.626,1.907),(-.561,-.538,2.193),(-.372,-.472,2.349)]]
    curve(tail,.113,'aged',.073)
    stone(-.412*hand,-.545,2.311,.197,.197,.218)
    segment('狮首 · 昂首、阔鼻、卷眉和露齿')
    stone(0,.271,2.826,.695,.657,.681,n=24)
    stone(0,.828,2.613,.464,.244,.284,'carved',17)
    stone(0,.842,2.426,.431,.258,.16,n=16)
    stone(0,.898,2.709,.446,.243,.139,'granite',19)
    stone(0,.98,2.817,.245,.223,.127,'pebble',14)
    for s in [-1,1]:
        stone(.491*s,.159,3.255,.228,.218,.25,'aged')
        stone(.434*s,.345,3.256,.144,.096,.168,'grit')
        stone(.418*s,.661,2.646,.198,.213,.21)
        stone(.25*s,.853,2.977,.184,.124,.171,'slab')
        stone(.25*s,.936,3.005,.097,.089,.101,'eye')
        stone(.105*s,1.166,2.823,.054,.037,.036,'carved',9)
        f.line((.318*s,1.069,2.707),(.254*s,1.113,2.494),.071,'lightstone',7,.018)
        if not art.mid:continue
        for j in range(3):
            u=s*(.037+.079*j)
            f.line((u,1.079,2.646),(u,1.089,2.594),.042,'slab',8,.029)
            f.line((u,1.059,2.484),(u,1.087,2.554),.04,'granite',8,.03)
        curve([(s*u,v,z) for u,v,z in [(.069,.917,3.062),(.173,.958,3.167),(.286,.921,3.185),(.425,.831,3.134),(.476,.797,3.23)]],.066,'grit',.033)
        for j in range(3):
            curve([(s*u,v,z-.076*j) for u,v,z in [(.181,1.114,2.752),(.342,1.055,2.758),(.482,.944,2.816),(.507,.814,2.923)]],.033,'slab',.016)
    segment('螺鬃、颈圈与胸前坠饰')
    for j in range(14):
        a=pi/2+2*pi*j/14
        u,v,z=.655*cos(a),.322+.052*cos(3*a),2.869+.645*sin(a)
        stone(u,v,z,.163,.193,.175,'aged' if j%3 else 'granite',12)
        if art.mid:
            stone(.833*u,-.044,z-.027,.159,.183,.181,'grit',10)
            if art.high:
                wave=[]
                for k in range(18):
                    t=hand*k*.545
                    r=.148*(1-k/19)
                    wave.append((u+r*cos(t+a),v+.098+.0057*k,z+r*sin(t+a)))
                curve(wave,.035,'slab',.024)
    if art.mid:
        curve([(.463*cos(i*pi/14),.363+.349*sin(i*pi/14),2.331-.205*sin(i*pi/14)) for i in range(15)],.047,'pebble')
        stone(0,.742,2.013,.142,.101,.16,'granite')
        rosace(Facade(0,.829),0,.009,2.014,.114,'slab')
