"""Jinjiang Wulin. Separate real footprints and eaves; use frame records
13 and 16 for proportions, silhouette and architectural features."""
from craft import *
import ornament as art
from oldtown import colours,spindle,arch_band,circular_lip
from streets import rosace,fanlight

def village(name,level):
    colours(level)
    for key,col in [('warmcast','c7af9d'),('rawcast','b9a392'),('patina','a8917b'),('mould','938476'),('stonecap','dfcfc0'),('window','353333'),('peach','d6b29e'),('pier','554c4e'),('glaze','bf967d'),('teakwood','8e4e35')]:
        material(key,col,.87,stone=(key,col,104,.322) if art.high and key in ['warmcast','rawcast','peach'] else None)
    if name=='wulin-east':chaodong();return '梧林朝东楼主楼'
    if name=='wulin-wing':wing();return '梧林朝东楼西南翼'
    if name=='wulin-xiuyang':xiuyang();return '梧林修养楼'
    if name=='wulin-stage':stage();return '梧林戏台'
    raise ValueError(name)

def pilaster(f,x,v,z,h,r,finish='warmcast'):
    p,q,_=f(x,v,z)
    if not art.mid:
        f.block(x,v,z+.5*h,1.8*r,1.8*r,h,finish);return
    f.block(x,v,z+.135,r*3.18,r*3.18,.267,finish)
    lathe(p,q,[(z+t,k*r) for t,k in [(.251,1.51),(.323,1.54),(.335,1.33),(.383,1.37),(.445,1.06),(.503,1.027),(h-.531,.87),(h-.455,1.043),(h-.413,.937),(h-.266,1.334),(h-.205,1.462)]],finish,15 if art.high else 8)
    f.block(x,v,z+h-.148,r*3.201,r*3.201,.119,'stonecap')
    f.block(x,v,z+h-.056,r*3.393,r*3.393,.121,finish)
    if not art.high:return
    for j in range(9):
        a=j*2*pi/9
        f.line((x+.99*r*sin(a),v+.99*r*cos(a),z+.461),(x+.872*r*sin(a),v+.872*r*cos(a),z+h-.518),.015,'patina',4)
        f.line((x+.874*r*sin(a),v+.874*r*cos(a),z+h-.462),(x+r*1.357*sin(a),v+1.357*r*cos(a),z+h-.237),.021,'stonecap',6,.052)
    for j in [-1,1]:
        f.ball(x+j*1.147*r,v+r,z+h-.245,.065,.066,.071,'warmcast',7,4)
        f.ball(x+j*1.147*r,v+1.367*r,z+h-.245,.028,.031,.034,'mould',6,3)

def balustrade(f,u,w,z,high=.752):
    f.block(u,0,z+.051,w,.201,.118,'rawcast')
    f.block(u,0,z+high,w+.074,.219,.109,'stonecap')
    if not art.mid:
        f.block(u,0,z+.5*high,w,.123,high*.7,'rawcast');return
    groups=max(1,round(w/2.79))
    for j in range(groups+1):
        x=u+w*(j/groups-.5)
        f.block(x,0,z+.49*high,.212,.235,high,'patina')
        f.block(x,0,z+high+.033,.305,.293,.132,'stonecap')
        if j==groups:break
        k=round(w/groups/.295)
        for t in range(1,k):spindle(f,x+t*w/groups/k,z+.102,high-.149,'warmcast')

def framed(f,x,z,w,h,door=False,arc=True,front=True):
    f.block(x,.052,z,w+.201,.119,h+.186,'patina')
    f.block(x,.127,z,w,.072,h,'window')
    f.block(x,.143,z-h*.5-.1,w+.441,.301,.177,'stonecap')
    if not art.mid:return
    if arc:
        fanlight(f,x,z+h*.5,w,.34,'rawcast',False)
        arch_band(f,x,.241,z+h*.5,w+.09,.373,.118,'warmcast',13)
    else:
        for s in [-1,1]:f.beam((x+s*(w*.5+.167),.175,z+h*.5+.116),(x,.175,z+h*.5+.456),.126,'stonecap')
        if art.high:rosace(f,x,.174,z+h*.5+.162,.124,'patina')
    for s in [-1,1]:
        f.block(x+s*(.5*w+.068),.176,z,.131,.185,h+.161,'warmcast')
        if art.high:
            for t in [-1,1]:f.block(x+s*(.5*w+.068),.184,z+t*(h*.5-.045),.195,.253,.127,'stonecap')
    if door:
        for s in [-1,1]:
            f.block(x+s*w*.239,.191,z-.065,w*.463,.058,h-.198,'teak')
            for j in [-1,1]:f.block(x+s*w*.239,.219,z+j*.414,w*.367,.036,.638,'back')
            f.ball(x+s*.093,.256,z-.081,.044,.036,.054,'brass')
    else:
        for i in [-1,0,1]:
            f.block(x+i*w*.308,.207,z,.035,.09,h,'iron')
        if art.high:
            for k in range(6):
                f.block(x,.206,z+h*(k-2.5)/6,w,.046,.027,'iron')
                if front:
                    for j in [-1,1]:
                        f.beam((x+j*w*.306,.221,z+h*(k-2.5)/6),(x,.221,z+h*(k-2.037)/6),.021,'rawcast')
                        f.beam((x+j*w*.306,.221,z+h*(k-2.5)/6),(x,.221,z+h*(k-2.963)/6),.021,'rawcast')
    if art.high and front:
        for j in [-1,1]:
            a=x+j*(w*.5+.194)
            for i in range(6):
                f.ball(a,.116,z+(i-2.5)*h/6,.047,.05,.082,'oyster',6,4)

def cornice(w,d,z,y=0):
    box((0,y,z-.083),(w+.227,d+.227,.121),'patina')
    box((0,y,z+.025),(w+.481,d+.481,.124),'stonecap')
    if art.mid:box((0,y,z+.123),(w+.298,d+.298,.082),'rawcast')
    if art.high:
        for j in range(4):
            width,depth=(w,d) if not j%2 else (d,w)
            f=Facade(j*pi*.5,depth*.5,0,0,y)
            for k in range(round(width/.297)):
                u=(k-(round(width/.297)-1)*.5)*.297
                f.block(u,.081,z-.196,.152,.156,.127,'warmcast')

def chaodong():
    segment('主楼 · 未抹灰的水泥外墙')
    box((0,.77,3.246),(16.87,14.632,6.62),'warmcast')
    box((0,.729,.209),(17.018,14.834,.51),'stone')
    for z in [3.274,6.521]:cornice(16.917,16.012,z)
    box((0,.023,6.651),(16.733,15.871,.113),'mould')
    for s in [-1,1]:
        segment(('西南' if s<0 else '东北')+'侧 · 素水泥线脚')
        f=Facade(s*pi*.5,8.436,0,0,.77)
        for i in range(5):
            u=(i-2)*2.725
            for k in range(2):framed(f,u,1.565+k*3.302,.807,1.599,False,i%2==0,False)
        for i in [-1,1]:
            f.block(i*6.963,.026,3.268,.411,.243,6.37,'rawcast')
        balustrade(Facade(s*pi*.5,7.978),0,15.659,6.706)
    segment('前廊 · 五开间门窗与科林斯式柱')
    f=Facade(0,6.565)
    for x in [-6.982,-3.794,-.239,2.837,5.58]:
        door=x in [-6.982,2.837]
        framed(f,x,1.406 if door else 1.652,1.672 if door else .927,2.126 if door else 1.541,door,True)
    for x in [-6.982,-3.794,-.239,2.837,5.58]:
        door=x==2.837
        framed(f,x,4.66 if door else 4.943,1.357 if door else .817,2.187 if door else 1.545,door,False)
    f=Facade(0,7.598)
    for x in [-8.09,-5.457,-2.101,1.356,4.216,7.968]:
        for z in [.288,3.423]:pilaster(f,x,0,z,3.035,.157)
    box((0,-7.331,.175),(16.938,1.654,.331),'stone')
    if art.mid:
        for i in range(5):
            u=-6.77+3.352*i
            arch_band(f,u,.128,2.321,2.649,.561,.205,'rawcast',16)
            f.block(u,.022,3.043,3.353,.397,.226,'patina')
    balustrade(Facade(0,7.865),0,16.137,3.403,.712)
    balustrade(Facade(0,7.865),-2.612,10.916,6.722)
    balustrade(Facade(pi,7.998),0,16.19,6.715)
    f=Facade(pi,8.087)
    for j in range(5):
        for z in [1.599,4.769]:framed(f,(j-2)*3.23,z,.847,1.556,False,True,False)
    segment('右侧局部加层 · 弧形露台')
    box((5.402,-3.142,7.877),(5.217,4.216,2.401),'rawcast')
    box((5.402,-3.142,9.102),(5.617,4.553,.217),'stonecap')
    f=Facade(0,5.283,0,5.402,0)
    for s in [-1,1]:
        framed(f,s*1.416,7.852,.678,1.195)
        g=Facade(s*pi*.5,2.628,0,5.402,-3.142)
        framed(g,0,7.842,.812,1.192)
    framed(Facade(pi,1.025,0,5.402,0),0,7.865,.791,1.275)
    steps=36 if art.high else 18 if art.mid else 8
    for z,r,h,m in [(6.437,2.641,.248,'rawcast'),(6.678,2.722,.151,'stonecap')]:
        circular_lip(5.406,5.298,r,z,h,m,steps,True)
    for j in range(26):
        a=(j/25-.5)*pi
        f=Facade(a,2.501,0,5.406,-5.293)
        f.block(0,0,7.48,.349,.187,.123,'stonecap')
        if art.mid:spindle(f,0,6.816,.621,'rawcast')
        if j%5==0:pilaster(f,0,0,6.776,2.221,.107)
    circular_lip(5.406,5.298,2.675,8.969,.26,'stonecap',steps,True)
    segment('弧廊 · 穹顶肋拱与顶饰')
    lathe(5.402,-4.97,[(9.197,2.17),(9.319,2.108),(9.613,1.978),(9.949,1.688),(10.275,1.26),(10.54,.685),(10.619,.195)],'patina',32 if art.high else 12)
    if art.mid:
        for j in range(12):
            a=tau*j/12
            def point(i):
                t=i*pi/18
                return (5.402+2.122*cos(t)*cos(a),-4.97+2.122*cos(t)*sin(a),9.309+1.305*sin(t))
            for i in range(9):tube(point(i),point(i+1),.044,'stonecap',5)
    lathe(5.402,-4.97,[(10.533,.275),(10.677,.225),(10.732,.111),(10.924,.159),(11.081,.022)],'stonecap',10)

def wing():
    segment('西南翼 · 两层窄面')
    box((-.512,.329,3.234),(5.124,13.531,6.627),'rawcast')
    box((0,0,.171),(6.414,14.597,.376),'stone')
    for z in [3.276,6.475]:cornice(6.119,14.316,z)
    box((0,0,6.613),(6.232,14.513,.091),'mould')
    f=Facade(0,6.472)
    framed(f,-1.586,1.408,1.686,2.111,True)
    framed(f,.674,1.647,.91,1.495)
    framed(f,-1.637,4.883,.956,1.609)
    framed(f,.931,4.828,.992,1.752,False,False)
    balustrade(Facade(0,7.049),1.213,2.613,3.406)
    balustrade(Facade(0,7.049),0,6.054,6.647)
    for s in [-1,1]:
        f=Facade(s*pi*.5,2.071 if s>0 else 3.087,0,0,.338)
        for i in range(5):
            for k in range(2):framed(f,(i-2)*2.574,1.575+3.249*k,.76,1.588,False,not k,False)
        balustrade(Facade(s*pi*.5,3.014),0,14.246,6.653)
    f=Facade(pi,7.103)
    for k in range(2):
        for i in [-.986,1.978]:framed(f,i,1.674+3.103*k,.792,1.409)
    balustrade(Facade(pi,7.1),0,6.013,6.658)
    segment('内院柱廊 · 连续拱圈')
    f=Facade(pi*.5,2.772)
    for k in range(6):
        for z in [.329,3.433]:pilaster(f,(k-2.5)*2.724,0,z,3.008,.153,'rawcast')
    for k in range(5):
        u=(k-2)*2.724
        for z in [2.46,5.657]:
            arch_band(f,u,.178,z,2.211,.483,.176,'rawcast',16)
            f.block(u,0,z+.615,2.779,.329,.253,'patina')
    balustrade(Facade(pi*.5,2.953),0,13.44,3.421,.708)
    if art.mid:
        for a in [-2.872,-.408,1.951]:
            for z in [.298,3.414]:pilaster(Facade(0,6.852),a,0,z,3.01,.129,'rawcast')
    segment('露台 · 八角敞亭')
    x,y=-.084,-4.29
    for z,r,h,m in [(6.679,2.487,.161,'patina'),(8.806,2.512,.172,'warmcast'),(8.969,2.716,.139,'stonecap')]:
        lathe(x,y,[(z,r),(z+h,r)],m,8,pi/8)
    for j in range(8):
        a=(j+.5)*pi/4
        f=Facade(a,2.198,0,x,y)
        pilaster(f,0,0,6.829,2.048,.108,'warmcast')
        if art.mid:
            g=Facade(j*pi/4,2.029,0,x,y)
            arch_band(g,0,.078,8.349,1.364,.27,.128,'rawcast',11)
    lathe(x,y,[(9.091,2.543),(9.219,2.231),(9.399,1.556),(9.556,.818),(9.812,.236),(9.913,.021)],'patina',8)
    if art.mid:
        for j in range(8):
            a=(j+.5)*pi/4
            tube((x+2.569*cos(a),y+2.569*sin(a),9.104),(x,y,9.779),.046,'rawcast',6)

def ringwork(f,w,z,n):
    f.block(0,0,z+.07,w,.167,.142,'pier')
    f.block(0,0,z+.661,w,.174,.108,'stonecap')
    if not art.mid:
        f.block(0,0,z+.32,w,.129,.368,'patina')
        return
    unit=w/n
    for j in range(n):
        u=(j-(n-1)*.5)*unit
        f.block(u-unit*.499,0,z+.379,.064,.117,.517,'pier')
        steps=16 if art.high else 7
        def point(i):
            return (u+cos(i*tau/steps)*(unit*.441-.022),.018,z+.377+.209*sin(i*tau/steps))
        for k in range(steps):f.line(point(k),point(k+1),.032,'rawcast',5 if art.high else 3)
        if art.high:
            for s in [-1,1]:
                f.beam((u+s*.136,0,z+.211),(u-s*.136,0,z+.548),.033,'pier')
            f.ball(u,.036,z+.379,.064,.038,.061,'stonecap',8,4)

def xiuyang():
    segment('钢筋混凝土楼身 · 三层')
    box((0,0,3.497),(3.258,4.989,7.095),'peach')
    for z in [.126,2.36,4.701,7.064]:
        box((0,0,z),(4.611,6.426,.203),'pier')
        box((0,0,z+.097),(4.691,6.477,.079),'stonecap')
        if art.mid:
            box((0,0,z-.105),(4.492,6.318,.069),'patina')
            for s in [-1,1]:
                for t in [-1,1]:
                    lathe(s*2.192,t*3.016,[(z-.079,.231),(z+.034,.264),(z+.133,.241)],'rawcast',13 if art.high else 6)
    for i in range(4):
        segment(['南向廊','东向廊','北向廊','西向廊'][i]+' · 窄窗与尖楣')
        w,r,d=(3.972,2.501,3.01) if i%2==0 else (5.821,1.635,2.116)
        f=Facade(i*pi*.5,r)
        rail=Facade(i*pi*.5,d)
        for k in range(3):
            z=.173+2.338*k
            if i==0 and not k:
                framed(f,0,z+.821,.979,1.55,True,False)
            else:
                framed(f,0,z+.892,.583,1.087,False,False)
                if art.mid:
                    for j in [-1,1]:
                        f.beam((.512*j,.241,z+1.518),(0,.241,z+1.96),.091,'pier')
                        f.block(.498*j,.123,z+.972,.099,.274,1.17,'rawcast')
                        f.block(j*.591,.126,z+1.476,.137,.24,.164,'patina')
            if k or i:
                ringwork(rail,w,z+.034,8 if i%2==0 else 12)
            if art.high:
                for j in range(round(w/.204)):rail.block((j-(round(w/.204)-1)*.5)*.204,0,z+1.994,.092,.134,.114,'peach')
        ringwork(rail,w,7.192,8 if i%2==0 else 12)
        if art.mid:
            for j in [-1,1]:
                f.block(j*(w*.5-.67),.041,3.492,.116,.13,6.604,'rawcast')
                for z in [1.69,4.022,6.337]:rosace(f,j*(w*.5-.869),.052,z,.127,'stonecap')
    segment('四角双柱与压顶')
    for s in [-1,1]:
        for t in [-1,1]:
            for k in range(3):
                z=.172+k*2.337
                for x,y in [(1.835,2.979),(2.073,2.745)]:
                    f=Facade(0,0,0,x*s,y*t)
                    pilaster(f,0,0,z,2.106,.081,'rawcast')
            box((s*2.054,t*2.899,7.508),(.371,.37,.777),'peach')
            box((s*2.054,t*2.899,7.963),(.502,.515,.152),'pier')
            if art.mid:
                lathe(s*2.054,t*2.899,[(8.029,.184),(8.121,.166),(8.215,.048)],'stonecap',8)

def stage():
    from halls import hip
    segment('戏台 · 花岗岩台基与台板')
    box((0,0,.39),(10.349,8.357,.963),'stone')
    box((0,0,.879),(10.612,8.529,.206),'grey')
    box((0,0,1.011),(10.453,8.394,.119),'teakwood')
    for j in range(4):
        width,reach=(10.146,4.184) if j%2==0 else (8.191,5.182)
        f=Facade(j*pi*.5,reach)
        n=7 if j%2==0 else 5
        for i in range(n):
            u=width*((i+.5)/n-.5)
            f.block(u,.016,.411,width/n-.055,.106,.645,'grey')
            f.block(u,.082,.413,width/n-.187,.044,.526,'stone')
            if art.high:
                for t in [-1,1]:
                    for s in [-1,1]:f.beam((u+.424*width/n*t,.124,.413),(u,.124,.413+s*.211),.035,'pale')
                rosace(f,u,.096,.409,.151,'pale')
    if art.high:
        for k in range(32):
            box((0,(k-15.5)*.256,1.074),(10.331,.249,.034),'teakwood' if k%4 else 'timber')
    segment('柱网和梁枋 · 雀替与斗拱')
    for x in [-4.384,4.384]:
        for y in [-3.412,0,3.412]:art.column((x,y,1.069),3.569,.183,False)
    for s in [-1,1]:
        art.column((s*2.283,3.412,1.069),3.569,.169,False)
        f=Facade(s*pi*.5,4.385)
        f.block(0,0,4.384,7.416,.427,.297,'teakwood')
        if art.mid:
            for x in [-3.4,0,3.4]:art.bracket(f,x,4.169,.533)
        for x in [-1.692,1.692]:
            f.block(x,.034,1.766,3.197,.15,.097,'wood')
            f.block(x,0,1.235,3.197,.128,.084,'red')
            if art.mid:
                for k in range(13):f.block(x+(k-6)*.23,0,1.473,.048,.067,.487,'timber')
        if art.mid:
            for j in range(7):f.block((j-3)*.986,.21,4.548,.087,.714,.134,'yellow')
    for j in [0,pi]:
        f=Facade(j,3.412)
        f.block(0,0,4.271,9.596,.337,.468,'teakwood')
        if art.mid:
            art.frieze(f,8.293,4.245,.15)
            for i in range(7):art.bracket(f,(i-3)*1.443,4.455,.407)
            for s in [-1,1]:
                f.beam((s*4.363,0,3.126),(s*3.042,0,4.236),.178,'teakwood')
                for k in range(6):
                    f.ball(s*(3.336+.178*k),.127,4.068-.117*k,.159,.091,.159,'tile')
                if art.high:art.lantern(f,s*3.563,3.921,.508)
    segment('后屏 · 木作与传统藻井')
    f=Facade(0,-3.274)
    f.block(0,0,2.714,8.687,.208,3.323,'wood')
    for x in [-3.256,3.256]:art.lattice(f,x,2.521,1.773,2.788,3)
    f.block(0,.125,2.671,4.478,.157,3.014,'red')
    f.block(0,.22,2.681,4.216,.087,2.692,'blue')
    if art.mid:
        for j in range(16):
            a=j*pi/8
            f.line((0,.281,2.66),(.957*cos(a),.313,2.66+.957*sin(a)),.027,'timber')
            f.ball(.959*cos(a),.318,2.66+.959*sin(a),.114,.045,.106,'yellow')
        rosace(f,0,.304,2.663,.525,'tile')
    for j in range(7 if art.mid else 1):
        r=2.47-j*.278
        h=4.421+j*.101
        lathe(0,0,[(h,r),(h+.108,r-.113)],'teakwood' if j%2 else 'red',8,j*pi*.061)
        if art.high:
            for i in range(16):
                a=i*pi/8;u=a+pi*.083
                tube((r*cos(a),r*sin(a),h-.06),((r-.261)*cos(u),(r-.261)*sin(u),h+.114),.041,'tile',6)
    segment('高挑燕尾与瓦垄')
    hip(11.893,9.302,4.903,1.104,7.283,3.337,.649,.574,'glaze')
