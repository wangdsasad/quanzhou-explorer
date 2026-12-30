"""Four traditional family courts alongside Liuye Pavilion."""
from craft import *
import ornament as art
from liuye import plan
from shisun import pave,timber_frame,stonepost
from residences import redstone,drum,lintel,brick_relief
from halls import gable,hip
from streets import rosace
from xiyue import steps
from tanyue import armchair,table
spec={
 'a':('祖厝',0.732,-0.606,0),
 'b':('西园大厝',0.514,-0.867,1),
 'c':('北院大厝',0.933,-0.613,2),
 'd':('西北大厝',0.047,-1.214,3),
}
def ancestral(k):
    _,group,kind=k.split('-')
    label,z,g,t=spec[group]
    for m,c in [('granite','a7a194'),('greyrock','807a6f'),('lightstone','ccc8b7'),('basalt','4e5e5e'),('diabase','738781'),('brick','ac4931'),('burnt','943220'),('fired','cd7050'),('ivory','e1dabd'),('vermillion','af402c'),('ashred','b76550'),('coal','312928'),('vein','828b76'),('bamboo','c8b379'),('apricot','c58654')]:
        material(m,c,.811)
    if kind=='gate':fore(k,t,z,g);end='前落'
    elif kind=='hall':back(k,t,z);end='后厅'
    elif kind in ('west','east'):
        wing(k,t,z,kind=='east',g)
        end='东护龙' if kind=='east' else '西护龙'
    elif kind=='court':yard(k,t,z);end='天井与过水廊'
    else:raise KeyError(k)
    return '杨家大楼'+label+end

def dais(f,w,d,z):
    f.block(0,0,(z-4.372)*.5,w-.124,d-.084,z+3.783,'greyrock')
    f.block(0,0,z-.511,w+.078,d+.077,.187,'granite')
    f.block(0,0,z-.278,w+.117,d+.122,.074,'lightstone')
    pave(f,w,d,0,z)

def brickpanel(g,u,w,z,h,style,half=False):
    if style%2==0:redstone(g,u,(z+h)*.5,w,h-z,style)
    else:
        g.block(u,.032,(z+h)*.5,w,.114,h-z,'brick' if style%3 else 'fired')
        if art.high:
            r=round((h-z)/.183)
            for j in range(1,r):
                y=z+j*(h-z)/r
                g.block(u,.091,y,w,.023,.017,'shell')
                a=u-w*.5+.336-(j%2)*.243
                while a<u+w*.49:
                    g.block(a,.091,y+.087,.012,.027,.152,'ivory')
                    a+=.578
    g.block(u,.09,z+.508,w+.029,.157,1.002,'stone')
    g.block(u,.13,z+1.014,w+.047,.194,.11,'lightstone')
    g.block(u,.144,h-.416,w,.143,.192,'shell')
    g.block(u,.133,h-.514,w+.014,.126,.073,'burnt')
    if half:return
    mid=z+1.137+(h-z-1.438)*.46
    if style%4==1:
        g.line((u,.112,mid),(u,.245,mid),.976,'granite',16)
        g.line((u,.226,mid),(u,.276,mid),.804,'ink',16)
        if art.mid:
            for i in range(8):
                a=i*pi*.25
                g.line((u+.22*cos(a),.302,mid+.22*sin(a)),(u+.81*cos(a),.302,mid+.81*sin(a)),.042,'lightstone')
            rosace(g,u,.294,mid,.296,'ivory')
    elif style%4==2:
        brick_relief(g,u,mid,.941)
    elif style%4==0:
        art.lattice(g,u,mid,2.133,1.789,5)
    else:
        g.block(u,.122,mid,2.351,.248,2.117,'granite')
        g.block(u,.191,mid,2.019,.218,1.768,'coal')
        for j in range(-3,4):
            g.line((u+j*.253,.39,mid-.877),(u+j*.253,.39,mid+.864),.051,'lightstone',8)
        if art.high:
            for a in [-1,1]:g.block(u,.399,mid+a*.627,2.077,.134,.067,'ivory')

def fore(k,t,z,g):
    f=Facade(0,0);parts=[];walks=[]
    w=19.727;d=8.672;h=z+4.466+(.041*t)
    axes=[-9.197,-5.839,-2.11,2.11,5.839,9.197]
    segment('下落 · 花岗岩基座与下马石')
    dais(f,w,d,z)
    walks.append([0,-4.345,4.346,w,z,z])
    steps(f,0,7.926,4.345,6.829,z,g,8)
    walks.append([0,4.337,6.85,7.958,z,g])
    steps(Facade(pi,0),0,5.642,4.345,5.14,z,z-.32,2)
    walks.append([0,-5.142,-4.337,5.66,z-.32,z])
    for s in [-1,1]:
        u=s*5.88
        f.block(u,0,(z+h)*.5,7.483,6.727,h-z,'wall')
        parts.append([u,0,7.493,6.722,0,h])
        a=Facade(0 if s>0 else pi,3.371)
        for j in range(2):
            for i in [-1,1]:
                span=3.648 if j==0 else 3.537
                x=(3.974 if j==0 else 7.692)*i
                brickpanel(a,x,span,z,h-.16,(t+(j+1 if s>0 else j+3))%4)
        b=Facade(s*pi*.5,9.628)
        brickpanel(b,0,6.687,z,h-.093,t+1,True)
        f.block(9.654*s,0,z+.418,.364,7.116,.862,'lightstone')
        for v in [-3.561,3.561]:
            x=2.139*s
            stonepost(f,x,v,z,h-.813,.19)
            parts.append([x,v,.524,.54,0,h])
            if art.mid:rosace(Facade(0 if v>0 else pi,abs(v)),s*2.149,.221,z+.28,.146,'lightstone')
    segment('凹寿门 · 石鼓与门楣')
    lintel(f,3.206,z,2.842,t%2==0)
    for s in [-1,1]:
        f.block(1.712*s,-.779,z+1.352,.152,1.479,2.694,'wood')
        f.block(1.614*s,-.766,z+1.374,.087,1.262,2.549,'red')
        f.block(1.961*s,0,z+1.491,.43,.27,2.982,'wall')
        parts.append([1.879*s,-.59,.568,1.842,0,h])
        for j in range(5 if art.mid else 0):
            for i in range(3):
                f.ball(1.559*s,-.287-.456*i,z+.478+j*.44,.046,.067,.065,'brass')
        art.lantern(Facade(0,2.561),s*1.385,h-.577,.679 if t<2 else .568)
    f.block(0,0,z+3.816,4.272,.447,1.543,'wood')
    timber_frame(f,2,18.715,h,3.521,axes)
    timber_frame(f,2,18.715,h,-3.521,axes)
    for x in axes:
        f.block(x,0,h-.307,.24,7.796,.412,'cedar')
        if abs(x)>4:
            for s in [-1,1]:stonepost(f,x,3.506*s,z,h-.886,.169)
    art.plaque(Facade(0,.416),'雀馆流芳' if t==0 else ['','清白传家','弘农世家','耕读传家'][t],0,z+3.518,3.318,.786,'granite','coal')
    f.block(0,0,h-.039,w-.85,7.171,.177,'cedar')
    gable(w+.334,d+.79,h,2.178+t*.079,.582+t*.049,t==0)
    plan(k,parts,[[0,0,w+1.036,d+.811,0,h+2.613]],walks)

def back(k,t,z):
    f=Facade(0,0);parts=[];walks=[]
    level=z+.448;h=level+5.075-.072*t;w=20.241;d=10.441
    segment('上落 · 五间张石基与厅堂柱网')
    dais(f,w,d,level)
    walks.append([0,-5.226,5.226,w,level,level])
    for u,width in [(0,4.217),(-4.443,3.216),(4.443,3.216)]:
        steps(f,u,width,5.224,6.773,level,z-.32,5)
        walks.append([u,5.208,6.795,width,level,z-.32])
    axes=[-9.628,-6.081,-2.531,2.531,6.081,9.628]
    f.block(0,-4.601,(h+level)*.5,19.712,.397,h-level,'wall')
    parts.append([0,-4.601,19.71,.421,0,h])
    for i in range(5):
        a,b=axes[i:i+2]
        brickpanel(Facade(pi,4.794),(a+b)*.5,b-a-.025,level,h-.12,i+2,True)
    for s in [-1,1]:
        x=s*7.883
        f.block(x,-.668,(h+level)*.5,3.816,7.979,h-level,'wall')
        parts.append([x,-.668,3.834,8.021,0,h])
        brickpanel(Facade(0,3.343),x,3.768,level,h-.262,t+1)
        brickpanel(Facade(pi*.5*s,9.801),-.624*s,7.891,level,h-.214,t+3,True)

        for v in [-2.79,1.914]:
            g=Facade(-pi*.5*s,-5.954)
            art.lattice(g,v*s,level+1.789,2.272,2.496,5)
        for u in axes:
            stonepost(f,u,s*4.494,level,h-.886,.233 if abs(u)<3 else .196)
            parts.append([u,4.494*s,.604,.604,0,h])
        timber_frame(f,3,w-1.012,h,s*4.494,axes)
        for u in [-2.531,2.531]:
            art.column(f(u,s*1.402,level),h-level+.17,.217,False)
            parts.append([u,1.402*s,.559,.536,0,h])
        for v in [-1.386,1.386]:
            f.block(3.872*s,v,h-.411,8.481,.383,.437,'wood')
        art.lantern(Facade(0,4.185),4.339*s,h-1.096,.869)
    for x in axes:
        f.block(x,0,h-.313,.304,9.533,.348,'wood')
    f.block(0,0,h-.057,w-.844,9.558,.183,'cedar')
    parlour(t,f,parts,level,h)
    gable(w+.241,d+.755,h,2.496+.074*t,.924-.058*t,t in [0,2])
    plan(k,parts,[[0,0,w+.371,d+1.021,0,h+3.14]],walks)

def parlour(t,f,parts,z,h):
    segment(['祖厅 · 神龛与条案','茶厅 · 扶手椅与盖碗','书房 · 木案与函套','客厅 · 屏风与瓷瓶'][t])
    g=Facade(0,-4.338)
    g.block(0,.149,z+2.221,10.826,.206,4.533,'wood')
    for j in range(-3,4):
        x=j*1.503
        g.block(x,.257,z+2.134,1.294,.117,3.538,'cacao' if j%2 else 'cedar')
        for s in [-1,1]:
            g.block(x+s*.571,.334,z+2.146,.063,.097,3.319,'apricot')
            g.block(x,.335,z+2.146+s*1.641,1.192,.099,.064,'apricot')
        if art.mid:rosace(g,x,.352,z+2.646,.323,'ochre')
    parts.append(table(f,0,-3.241,4.374,1.005,z))
    if t==0:
        f.block(0,-3.632,z+1.671,3.774,.586,1.411,'cacao')
        f.block(0,-3.51,z+2.448,4.021,.933,.163,'brass')
        for j in range(-2,3):
            x=j*.646
            f.block(x,-3.318,z+1.609,.46,.214,1.181,'red')
            f.block(x,-3.21,z+1.546,.243,.064,.762,'brass')
        from shisun import censer
        censer(f,0,-2.945,z+.947,.794)
        art.plaque(Facade(0,-3.951),'弘农堂',0,z+3.279,3.359,.849,'ink','gold')
    for s in [-1,1]:
        for i in [-1,1]:
            x=s*4.23
            v=i*2.231
            armchair(Facade(s*pi*.5,0,z,x,-v))
            parts.append([x,v,.734,.726,0,z+1.134])
        parts.append(table(f,x,0,1.178,2.036,z))
        if t in (0,3):
            lathe(x,0,[(z+.94,.143),(z+.98,.161),(z+1.379,.294),(z+1.53,.208),(z+1.674,.126),(z+1.734,.166)],'tilecream' if t else 'tropic',14)
            for j in range(7):
                a=tau*j/7
                y=z+2.137+.103*(j%3);u=x+cos(a)*.333;v=sin(a)*.278
                f.line((x,0,z+1.641),(u,v,y),.014,'leafdark',6)
                f.ball(u,v,y,.122,.086,.116,'rose' if j%2 else 'tilecream',7,4)
                f.ball(u,v,y-.19,.108,.091,.067,'leaf',7,3)
        elif t==1:
            from shisun import censer
            for j in [-1,1]:
                lathe(x,-.567*j,[(z+.936,.105),(z+.988,.157),(z+1.107,.17),(z+1.135,.107),(z+1.197,.038)],'marble',14)
                lathe(x,-.567*j,[(z+1.107,.17),(z+1.123,.169)],'tileblue',14)
            lathe(x,0,[(z+.932,.112),(z+.996,.186),(z+1.183,.201),(z+1.244,.088)],'brick',14)
            f.line((x,0,z+1.093),(x+.309,0,z+1.237),.076,'brick',6,.042)
        else:
            for i in range(4):
                f.block(x,.491,z+.985+.087*i,.541,.37,.076,'blue')
                f.block(x,.502,z+.981+.087*i,.546,.361,.056,'cream')
            f.block(x,-.293,z+.957,.739,.774,.026,'ivory')
            f.line((x-.1,-.331,z+.973),(x+.123,-.648,z+.987),.014,'wood')

def wing(k,t,z,east,g):
    from oldtown import gable as simple
    s=1 if east else -1
    f=Facade(0,0);b=z-.146;h=b+3.827+t*.061;parts=[];walks=[]
    segment('护龙 · 侧巷、贯通内廊与门墩')
    dais(f,5.26,30.164,b)
    walks.append([0,-15.089,15.103,5.326,b,b])
    a=Facade(0,0)
    x=-s*1.77
    steps(f,x,1.793,15.065,17.517,b,g,7)
    walks.append([x,15.057,17.556,1.818,b,g])
    for u,v in [(s*.823,-6.862),(s*.823,8.374)]:
        length=12.683 if v>0 else 15.826
        f.block(u,v,(b+h)*.5,3.217,length,h-b,'wall')
        parts.append([u,v,3.247,length,0,h])
        outer=Facade(pi*.5*s,2.448)
        inner=Facade(-pi*.5*s,-.801)
        for i in range(4):
            y=v+((i+.5)/4-.5)*length
            if i%2:
                inner.block(y*s,.124,b+.427,length/4,.294,.887,'stone')
                art.lattice(inner,y*s,b+1.894,1.719,1.833,4)
            else:
                inner.block(y*s,.164,b+1.332,1.792,.274,2.762,'wood')
                for j in [-1,1]:
                    inner.block(y*s+.431*j,.308,b+1.387,.744,.096,2.453,'red')
                    inner.ball(y*s+j*.116,.391,b+1.247,.047,.065,.046,'brass')
            if i in (0,3):
                brickpanel(outer,-s*y,length/4-.079,b,h-.117,(i+2*t)%5,True)
            else:
                outer.block(-s*y,.072,b+.487,length/4,.223,1.026,'granite')
                if art.mid:art.lattice(outer,-s*y,b+1.967,1.242,1.357,4)
    # Cross passage with a low screen facing the village.
    f.block(2.362*s,1.542,(b+h)*.5,.247,2.117,h-b,'brick')
    parts.append([2.361*s,1.552,.256,2.176,0,h])
    for a in [-1,1]:
        f.block(s*.832,14.789*a,(b+h)*.5,3.384,.447,h-b,'wall')
        outer=Facade(0 if a>0 else pi,15.018)
        brickpanel(outer,s*.823*a,3.241,b,h-.091,(t+east+1)%4,a<0)
        parts.append([.842*s,14.761*a,3.359,.526,0,h])
    segment('檐廊 · 石柱、木枋及硬山排瓦')
    for i in range(10):
        v=(i/9-.5)*29.298
        stonepost(f,-s*2.426,v,b,h-.382,.128)
        parts.append([-s*2.421,v,.342,.358,0,h])
        f.block(0,v,h-.319,5.191,.241,.283,'timber')
        if art.mid and i%3==1:art.lantern(Facade(-pi*.5*s,2.327),v*s,h-.418,.522)
    f.block(-s*2.391,0,h-.252,.218,30.192,.299,'cedar')
    f.block(0,0,h-.092,5.06,30.193,.177,'cedar')
    with section_at('护龙 · 悬山式短檐',0,0,0,pi*.5):
        simple(30.919,5.931,h,1.636,'ridge','roof','tile',.259)
    plan(k,parts,[[0,0,5.854,30.61,0,h+1.829]],walks)

def yard(k,t,z):
    from oldtown import gable as simple
    f=Facade(0,0);parts=[];heads=[]
    b=z-.32;h=b+3.663
    segment('内埕 · 砖拼井心、花岗石边沿和排水槽')
    f.block(0,0,(b-3.667)*.5,21.72,10.971,b+3.597,'granite')
    f.block(0,0,b-.119,21.756,10.974,.205,'greyrock')
    walks=[[0,-5.482,5.482,21.744,b,b]]
    if art.mid:
        for i in range(28):
            for j in range(14):
                x=(i-13.5)*.776;v=(j-6.5)*.782
                dye='fired' if (i+j)%3==0 else 'ashred'
                if i in [0,1,6,21,26,27] or j in [0,13]:dye='taupe'
                if i in [5,22] or j in [1,12]:dye='granite'
                f.block(x,v,b-.026,.761,.769,.059,dye)
                if art.high and dye in ['fired','ashred']:
                    for s in [-1,1]:
                        f.line((x-.355,v-.347*s,b+.006),(x+.355,v+.347*s,b+.006),.011,'ochrebrick',4)
    for s in [-1,1]:
        x=8.14*s
        f.block(x,0,b+.025,4.722,10.583,.064,'stone')
        f.block(5.661*s,0,b+.007,.208,10.224,.016,'basalt')
        if art.mid:
            for j in range(-8,9):
                f.block(5.661*s,j*.554,b+.018,.223,.063,.066,'greyrock')
        segment(('东' if s>0 else '西')+'过水廊 · 挑梁与灯笼')
        for u in [s*6.241,s*10.031]:
            for v in [-3.941,0,3.941]:
                stonepost(f,u,v,b,h-.372,.148)
                parts.append([u,v,.417,.428,0,h])
            f.block(u,0,h-.23,.276,10.497,.344,'wood')
        for v in [-3.941,0,3.941]:f.block(x,v,h-.344,4.271,.259,.328,'wood')
        f.block(x,0,h-.071,4.21,10.491,.142,'cedar')
        heads.append([x,0,4.803,10.431,0,h+1.599])
        if art.mid:
            for v in [-2.136,2.136]:art.lantern(Facade(0,v),s*6.303,h-.302,.551)
        with section_at(('东' if s>0 else '西')+'过水廊',x,0,0,pi*.5):
            simple(10.992,4.962,h,1.225,'ridge','roof','tile',.271)
    segment('庭院花盆与观叶灌木')
    if art.mid:
        for s in [-1,1]:
            x=s*(4.487+.173*(t%2));v=3.243 if t!=2 else -2.357
            lathe(x,-v,[(b,.31),(b+.167,.346),(b+.549,.417),(b+.582,.445),(b+.665,.446)],['tropic','cacao','brick','tileblue'][t],14)
            lathe(x,-v,[(b+.661,.387),(b+.681,.389)],'coal',14)
            for j in range(7):
                a=2.381*j;r=.463+.123*sin(4*a)
                u=x+r*cos(a);y=v+r*sin(a);m=b+1.156+.127*(j%4)
                f.line((x,v,b+.638),(u,y,m),.029,'wood',6,.014)
                f.ball(u,y,m,.147,.147,.194,'leaf' if j%2 else 'leafdark',8,4)
                if art.high:f.ball(u,y,m+.16,.063,.068,.084,'rose' if j%2 else 'honey')
            parts.append([x,v,.813,.782,0,b+1.484])
    if t:inset(f,parts,b,t)
    plan(k,parts,heads,walks)

def inset(f,parts,z,t):
    if t==1:
        segment('茶埕 · 石桌与四鼓凳')
        x=-3.406;v=-.607
        lathe(x,-v,[(z,.522),(z+.116,.486),(z+.274,.263),(z+.653,.289),(z+.734,.767),(z+.864,.794)],'granite',12)
        parts.append([x,v,1.511,1.529,0,z+.891])
        for i in range(4):
            a=i*pi*.5;u=x+1.353*cos(a);q=v+1.353*sin(a)
            lathe(u,-q,[(z,.234),(z+.103,.214),(z+.231,.277),(z+.419,.232),(z+.489,.254)],'taupe',12)
            parts.append([u,q,.522,.533,0,z+.518])
            if art.mid:
                lathe(x+.479*cos(a),-v-.479*sin(a),[(z+.863,.052),(z+.969,.062),(z+1.011,.079)],'marble',9)
        if art.mid:
            lathe(x,-v,[(z+.868,.141),(z+.986,.186),(z+1.083,.126),(z+1.136,.058)],'brick',12)
            f.line((x,v,z+.968),(x+.267,v,z+1.055),.052,'brick',7,.029)

    elif t==2:
        segment('书院天井 · 书架、函套和晒书案')
        x=4.477;v=.638
        parts.append(table(f,x,v,1.217,3.541,z))
        if art.mid:
            for j in range(5):
                q=v+(j-2)*.594
                for i in range(2):
                    f.block(x-.269+.511*i,q,z+.974,.387,.338,.054,'tilecream')
                    f.block(x-.269+.511*i,q,z+1.009,.356,.319,.022,'ivory')
                    if j%3:
                        for r in range(-3,4):
                            f.block(x-.269+.511*i+.041*r,q,z+1.022,.013,.211-(.018*(r%3)),.004,'patina')
        for s in [-1,1]:
            f.block(-4.937,1.175*s,z+1.007,.338,.125,2.011,'cedar')
        for i in range(4):
            y=z+.142+i*.566
            f.block(-4.943,0,y,.453,2.382,.077,'cacao')
            if art.mid and i!=3:
                for j in range(-4,5):
                    f.block(-4.86,.236*j,y+.284,.377,.207,.445,['honey','tileblue','pine'][(i+j)%3])
                    f.block(-4.666,.236*j,y+.336,.014,.076,.221,'tilecream')
        parts.append([-4.877,0,.604,2.424,0,z+2.042])

    elif t==3:
        segment('客院 · 盆景台、山石和竹篱')
        x=-3.251;v=.253
        f.block(x,v,z+.312,2.986,2.176,.622,'brick')
        f.block(x,v,z+.599,3.109,2.274,.157,'granite')
        f.block(x,v,z+.679,2.91,2.115,.048,'pond')
        parts.append([x,v,3.099,2.266,0,z+2.312])
        for j in range(7):
            a=j*2.387;u=x+.828*cos(a);q=v+.451*sin(a);h=.514+.251*(j%4)
            f.ball(u,q,z+.691,.614,.479,h,'greyrock' if j%2 else 'lightstone',6,4)
            if art.mid:
                for i in range(3):
                    f.ball(u+.23*sin(i),q+.149*i,z+.612+h,.173,.177,.137,'leafdark' if i%2 else 'leaf',6,4)
        for i in range(9):
            u=x+(i-4)*.326
            f.line((u,v-1.071,z+.614),(u,v-1.071,z+1.853+.113*(i%3)),.039,'bamboo',7)
        for h in [1.311,1.744]:f.line((x-1.421,v-1.104,z+h),(x+1.421,v-1.104,z+h),.041,'bamboo',6)
