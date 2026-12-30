"""West Lake. The game keeps its original walkable terraces, railings and
gardens. Coordinates in this module are relative to the published site axes."""
from craft import *
import ornament as art
from ornament import column,bracket,lantern,frieze,lettering,plaque
from halls import hip

def lake(name,level):
    art.palette(level)
    for k,c in [('brick','b04c31'),('mahogany','702d22'),('ivory','e1d4bd'),('marble','e9e0ce'),('peach','dd8053'),('sand','c8bba8'),('aqua','518285'),('opal','ecc98d'),('ochre','ba703d'),('slate','63767b')]:
        material(k,c)
    material('glazing','335358',.261,.31)
    material('glasslit','715641',.33,.28)
    material('darkglass','263b40',.213,.359)
    if name=='citong':citong();return '西湖公园刺桐阁'
    if name=='qzm-main':museum();return '泉州博物馆主楼'
    if name=='qzm-rear':back();return '泉州博物馆后展厅'
    if name=='qzm-gate':entrance();return '泉州博物馆石牌楼'
    raise ValueError(name)

def octroof():
    segment('上层 · 八角攒尖')
    high=art.high;mid=art.mid
    for j in range(8):
        f=Facade(j*pi/4,0,27.95)
        def pt(s,t):
            r=8.21+(.28-8.21)*t
            return f(s*r*math.tan(pi/8),r,4.44*(.55*t+.45*t*t)+1.19*s**6*(1-t)**1.91)
        n=12 if high else 6 if mid else 4
        steps=6 if high else 3 if mid else 2
        pts=[[pt(k*2/n-1,i/steps) for k in range(n+1)] for i in range(steps+1)]
        low=[[p-.183*ez for p in row] for row in pts]
        panel(pts,'roof');panel(low,'wood',True);panel([low[0],pts[0]],'tile')
        for i in range(steps):tube(pts[i][0],pts[i+1][0],.133,'tile',7)
        tip=pts[0][0]
        tube(tip,tip+ez*.646-f.t*.092+f.n*.209,.129,'ridge',7,.033)
        if not mid:continue
        for k in range(21 if high else 7):
            u=(k+.5)*2/(21 if high else 7)-1
            r=rng.choice(['tile','tile','roof','peach'])
            for i in range(steps):tube(pt(u,i/steps),pt(u,(i+1)/steps),.083,r,6 if high else 4,caps=False)
            if high:
                p=pt(u,0)
                tube(p,p+f.n*.132,.107,'ridge',8)
                tube(p+f.n*.127,p+f.n*.156,.057,'yellow',7)
        if high:
            for i in range(5):
                t=i/5
                tube(tip+ez*.128,tip-f.t*(.168+.154*t)+f.n*(.187+.551*t)+ez*(.901-t*.391),.089,'jade' if i%2 else 'yellow',6,.014)
            tube(tip-ez*.148,tip-ez*.47,.024,'bronze',5)
            lathe(tip.x,tip.y,[(tip.z-.781,.143),(tip.z-.624,.106),(tip.z-.546,.108),(tip.z-.477,.044)],'bronze',10)
            oval(tip-ez*.808,(.046,.046,.056),'gold')
    segment('鎏金宝刹')
    lathe(0,0,[(32.171,.976),(32.431,.814),(32.63,.445),(32.721,.689),(32.907,.679),(33.076,.264)],'bronze',16)
    oval((0,0,33.41),(.442,.442,.468),'gold',18 if high else 9,8)
    lathe(0,0,[(33.736,.191),(33.919,.147),(34.35,.014)],'gold',12)

def citong():
    # y, eave, roof run, inner radius, core apothem, post apothem, bay count
    high=art.high;mid=art.mid
    for level,(base,eave,r,upper,core,post,bays) in enumerate([(8,14.51,15.29,8.06,9.21,12.18,6),(17.13,21.71,12.21,5.21,6.57,8.73,4),(24.19,27.95,8.21,.28,4.02,5.63,2)]):
        segment(['一层 · 回廊与门扇','二层 · 平座与凭栏','三层 · 八角明窗'][level])
        sides=8 if level==2 else 4; h=eave-base;q=math.tan(pi/sides)
        lathe(0,0,[(base-.012,core/cos(pi/sides)),(eave-.026,core/cos(pi/sides))],'wood',sides,pi/sides)
        if level:
            size=(post+.624)/cos(pi/sides)
            lathe(0,0,[(base-.358,size*.916),(base+.096,size*.987),(base+.206,size),(base+.486,size),(base+.545,size*.973)],'red',sides,pi/sides)
            lathe(0,0,[(base+.373,size*1.011),(base+.453,size*1.011)],'gold',sides,pi/sides)
        for j in range(sides):
            a=j*tau/sides; span=post*q*2
            f=Facade(a,core,base);c=Facade(a,post,base)
            pierCount=bays if level else 5
            for i in range(pierCount):
                u=(i/pierCount-.5)*span
                column(c(u,0,0),h-.866,.296 if not level else .224,False)
                if mid:
                    bracket(c,u,h-.997,1.12 if not level else .897)
                    c.block(u,.033,h-1.043,.71,.624,.183,'gold')
                    if high and i and level==0:
                        c.beam((u-.441,.076,h-1.641),(u+.716,.076,h-.636),.115,'jade')
                        c.beam((u+.441,.068,h-1.641),(u-.716,.068,h-.636),.115,'jade')
            c.block(0,0,h-.937,span+.439,.605,.51,'red')
            if mid:
                frieze(c,span+.42,h-.933,.318)
                c.block(0,.547,h-.246,span+1.273,.444,.182,'jade')
            if not level and not j%2 and mid:
                plaque(Facade(a,post+.654),'刺桐阁',0,eave-1.172,4.494,1.69,'blue')
            cell=core*q*2/bays
            for k in range(bays):
                x=(k+.5-bays/2)*cell
                f.block(x,.076,h*.505,cell-.092,.18,h*.646,'blue')
                f.block(x-cell/2,.141,h*.513,.145,.247,h*.866,'red')
                if mid:
                    for y in [.19,.565,.819]:f.block(x,.211,h*y,cell-.093,.098,.124,'ochre')
                    if high:
                        for l in range(-2,3):f.block(x+cell*l*.157,.232,h*.501,.052,.064,h*.606,'ochre')
                        for s in [-1,1]:f.block(x,.268,h*(.51+s*.181),cell-.151,.051,.043,'yellow')
                    if level==0 and abs(x)<cell:
                        f.block(x,.294,1.413,cell-.169,.231,2.659,'mahogany')
                        f.block(x,.421,1.112,cell-.691,.084,1.36,'red')
                        f.block(x,.439,2.267,cell-.623,.071,.569,'wood')
                        f.ball(x-math.copysign(cell*.377,x),.517,1.543,.091,.089,.091,'gold',8)
            if level and mid:
                for z in [.71,1.094,1.351]:
                    c.block(0,.514,z,span+1.124,.124,.083,'red')
                pieces=round(span/.538)
                for i in range(pieces+1):
                    u=(i/pieces-.5)*(span+1.028)
                    c.block(u,.514,.965,.076,.114,1.114 if i%3==0 else .823,'red')
                    if i%3==0:c.ball(u,.512,1.499,.096,.093,.085,'gold')
        if level<2:
            segment(['首层 · 四角翼檐','二层 · 飞檐与筒瓦'][level])
            hip(2*r,2*r,eave,[2.96,2.87][level],upper*2,upper*2,[1.61,1.39][level],0)
    octroof()

def gallery(x,z,w,d,y,h,n,accent=False):
    # Stack bands of glazing behind stone reveals with narrow bronze mullions.
    # Side and rear elevations keep the same proportions at lower density.
    box((x,-z,y+.498*h),(w,d,h),'brick' if accent else 'ivory')
    for j in range(4):
        span,length=(w,d) if j%2==0 else (d,w)
        f=Facade(j*pi/2,length*.5,y,x,-z)
        cols=n if j%2==0 else max(2,round(n*d/w)); width=span/cols
        f.block(0,.084,h-.182,span+.638,.523,.476,'red')
        f.block(0,.076,.224,span+.246,.324,.519,'sand')
        if not art.mid:
            f.block(0,.143,h*.54,span-.251,.187,h*.47,'glazing')
            continue
        for i in range(cols):
            u=(i+.5-cols/2)*width
            glass='glasslit' if i%7==3 and not accent else 'glazing'
            f.block(u,.103,h*.526,width-.441,.206,h*.704,glass)
            f.block(u-width*.5,.21,h*.492,.294,.342,h*.948,'cinnabar' if accent else 'marble')
            if art.high:
                for m in range(1,4):
                    f.block(u+(m-2)*(width-.38)/4,.237,h*.529,.061,.116,h*.691,'bronze')
                for t in [.203,.613,.822]:
                    f.block(u,.242,h*t,width-.371,.108,.067,'ochre' if accent else 'bronze')
                f.block(u,.225,h*.358,width-.407,.103,h*.061,'darkglass')
        f.block(0,.279,.177*h,span,.307,.108,'marble')
        f.block(0,.218,h*.866,span,.406,.206,'brick')
        if not accent:
            f.block(0,.254,h*.444,span,.474,.248,'brick')
            f.block(0,.302,h*.427,span,.541,.079,'marble')

def crown(label,x,z,w,d,h,rise,rw,rd,curve):
    with section_at(label,x,-z):
        hip(w,d,h,rise,rw,rd,curve,0,'peach')
        if rd<1.:
            box((0,0,h+rise-.045),(rw+.341,rd+.247,.309),'tile')
            tube((-rw*.5,0,h+rise+.113),(rw*.5,0,h+rise+.113),.141,'ridge',9)
            for s in [-1,1]:
                tube((s*rw*.48,0,h+rise+.111),(s*(rw*.5+.192),0,h+rise+.476),.157,'ridge',7,.053)

def museum():
    level=art.levelNow
    segment('主楼 · 石基与十九开间幕墙')
    box((.18,-24.8,.69),(113.66,41,1.38),'sand')
    gallery(.18,22.63,112.67,36.35,1.38,9.34,19)
    gallery(0,23.5,63.79,23.2,13.04,3.01,13,True)
    gallery(0,23.46,33.37,13,18.34,2.65,7,True)
    crown('下檐 · 橙红坡屋面',.13,24.3,118,46.82,10.94,3.62,62.8,20.8,1.14)
    crown('二层腰檐',0,23.53,71.33,30.5,16.22,3.15,32.7,12.42,1.24)
    crown('顶层 · 收分与出挑',0,23.48,40.24,18.42,21.12,3.6,25.7,.43,1.22)
    segment('外廊 · 方石柱')
    f=Facade(0,44.55)
    f.block(.18,0,10.05,113,.97,.81,'brick')
    f.block(.18,.219,9.63,113.08,1.136,.173,'ivory')
    for j in [-1,1]:
        for i in range(9):
            u=j*(10+5.7*i)
            f.block(u,0,5.61,.739,.861,8.91,'marble')
            if art.mid:
                f.block(u,0,1.749,1.071,1.172,.849,'sand')
                f.block(u,0,9.461,1.244,1.336,.436,'stone')
                f.block(u,.444,5.588,.392,.073,6.399,'ivory')
                if art.high:
                    for z in [2.16,8.833,9.147]:
                        f.block(u,0,z,.988,1.056,.146,'stone')
    segment('主入口 · 六柱抱厦与铜门')
    f=Facade(0,0)
    f.block(0,52.97,.69,19.214,16.697,1.38,'sand')
    f.block(0,53.22,1.314,19.57,16.223,.151,'marble')
    f.block(0,51.71,10.08,19.318,19.154,.961,'wood')
    f.block(0,51.716,9.671,19.572,19.34,.179,'ivory')
    f.block(0,52.39,10.578,20.09,18.326,.296,'brick')
    for j in [-1,1]:
        x=j*8.31
        for z in [46.3,52.6,59.73]:
            lathe(x,-z,[(1.334,.797),(2.222,.732),(2.361,.532),(8.763,.471),(8.914,.62),(9.158,.64)],'marble',20 if art.mid else 6)
            f.block(x,z,9.332,1.431,1.538,.669,'stone')
            if art.mid:
                f.block(x,z,8.883,1.105,1.315,.263,'red')
                for y in [1.506,1.941,2.237]:lathe(x,-z,[(y,.791),(y+.054,.787)],'stone',16)
        f.block(x,52.51,9.321,.917,15.46,.712,'brick')
        f.block(j*8.8,53.61,1.62,.493,14.155,.49,'sand')
        f.block(j*8.77,53.61,1.951,.623,14.461,.182,'marble')
    f.block(0,41.8,5.366,15.204,.671,8.095,'darkglass')
    f.block(0,59.74,9.15,17.2,1.15,1.18,'red')
    f.block(0,59.77,8.56,17.35,1.28,.163,'gold')
    if art.mid:
        for i in range(-5,6):
            f.block(i*1.43,42.21,5.41,.14,.161,8.133,'bronze')
            if i==5:continue
            x=(i+.5)*1.43
            for y in [4.403,6.191,8.092]:f.block(x,42.214,y,1.426,.151,.103,'bronze')
            f.block(x,42.221,1.645,1.422,.148,.464,'bronze')
            f.block(x+(.488 if i%2 else -.488),42.366,2.641,.064,.156,.721,'gold')
        f.block(0,60.889,9.156,7.481,1.141,1.728,'mahogany')
        lettering(f,'泉州博物馆',0,61.472,9.163,7.038,1.523,'gold')
    if art.high:
        segment('抱厦 · 木格天花与灯盘')
        for i in range(-4,5):f.block(i*1.731,51.455,9.542,.138,17.46,.141,'ochre')
        for i in range(8):f.block(0,43.651+i*2.25,9.536,15.72,.127,.156,'ochre')
        for x in [-5.22,-1.73,1.73,5.22]:
            for z in [45.31,50.81,56.31]:
                lathe(x,-z,[(9.339,.198),(9.411,.258)],'opal',16)
                lathe(x,-z,[(9.399,.29),(9.44,.318),(9.574,.34)],'bronze',16)
        for i in range(-6,7):
            f.block(i*1.19,60.68,9.991,.41,.48,.42,'jade')
            f.block(i*1.19,60.821,10.263,.81,.61,.166,'gold')
    for i in range(9):
        y=1.38-(1.38-.077)*i/9
        f.block(0,61.52+i*.38,(y+.077)*.5,19.45,.382,y-.077,'marble' if i%2 else 'sand')
    for j in [-1,1]:f.line((j*9.54,61.21,1.58),(j*9.54,64.82,.24),.268,'stone')
    crown('抱厦 · 红瓦与脊线',0,53.23,23.07,19.76,10.98,2.93,12.71,.34,.85)

def back():
    segment('展陈区 · 后院与步道')
    box((0,6.04,.033),(65.6,21.8,.055),'sand')
    if art.high:
        for i in range(23):
            for k in range(9):
                box(((i-11)*2.835,6.11+(k-4)*2.381,.064),(2.821,2.368,.013),'ivory' if (i+k)%3 else 'sand')
    for j in [-1,1]:
        label='西' if j<0 else '东'
        x=-50.05 if j<0 else 51.85
        segment(label+'翼 · 展厅与连廊')
        gallery(x,-28.15,31.6,25.5,.22,8.35,6)
        gallery(j*37.37,-5.25,9.12,21.4,.17,5.1,2)
        box((j*29.7,27.35,2.96),(12.5,19.5,5.77),'ivory')
        box((j*29.7,27.35,5.85),(13.1,20,.62),'brick')
        crown(label+'翼 · 展厅坡顶',x,-28.15,35,29.1,8.68,3.74,17,.42,.84)
        crown(label+'翼 · 连廊坡顶',j*37.37,-5.25,11.6,22.2,5.39,1.85,2.7,13.6,.47)
    segment('中庭北侧 · 主展厅')
    gallery(2.05,-37.23,53.9,39.53,.22,9.9,9)
    crown('后展厅 · 庑殿顶',2.05,-37.23,57.6,43.3,10.25,4.05,28.6,.55,.93)

def entrance():
    segment('四柱三门 · 雕花柱础')
    f=Facade(0,0)
    for j in [-1,1]:
        for x,h in [(12.31,7.47),(5.44,9.72)]:
            x*=j
            f.block(x,0,h/2,.91,1.06,h,'stone')
            f.block(x,0,.611,1.45,2.3,1.14,'sand')
            f.block(x,0,1.209,1.237,1.651,.241,'marble')
            f.block(x,0,h,1.338,1.406,.351,'marble')
            lathe(x,0,[(h+.154,.728),(h+.556,.41),(h+.655,.396)],'stone',4,pi/4)
            f.ball(x,0,h+.829,.306,.413,.312,'ivory',10,6)
            if art.mid:
                for s in [-1,1]:
                    f.block(x,s*.537,h*.489,.584,.074,h*.54,'sand')
                    f.block(x,s*.588,h*.489,.382,.054,h*.511,'marble')
                    f.beam((x,s*1.212,.715),(x,s*.502,2.351),.521,'sand')
                    f.line((x,s*1.111,.71),(x,s*.558,1.803),.242,'stone',8)
                    if art.high:
                        f.line((x,s*.817,1.581),(x,s*1.019,1.291),.157,'ivory',9)
                        for k in range(9):
                            z=h*(.271+.051*k)
                            f.ball(x,s*.616,z,.098,.038,.104,'sand',8)
                            for t in range(4):
                                a=t*pi/2
                                f.ball(x+.074*cos(a),s*.652,z+.078*sin(a),.058,.029,.056,'stone')
    segment('石牌楼 · 额枋与雀替')
    for j in [-1,0,1]:
        x=j*8.875;w=6.87 if j else 10.87;h=6.26 if j else 8.21
        for z,d,a,b,m in [(h-.78,.826,w,.449,'stone'),(h+.221,.923,w,.586,'marble'),(h+.616,1.24,w+1.76,.348,'ivory'),(h+.913,1.449,w+2.09,.224,'stone')]:
            f.block(x,0,z,a,d,b,m)
        if art.mid:
            n=6 if j else 10
            for i in range(n):
                u=x+w*((i+.5)/n-.5)
                f.block(u,0,h-.354,.214,.564,.658,'marble')
                f.block(u,0,h+.177,.539,1.09,.194,'sand')
                for side in [-1,1]:
                    f.beam((u,side*.354,h-.623),(u+.401,side*.354,h-.356),.136,'stone')
                    f.beam((u,side*.354,h-.623),(u-.401,side*.354,h-.356),.136,'stone')
                    if art.high:
                        for k in range(5):
                            t=k*pi*.4
                            f.ball(u+.146*cos(t),side*.589,h+.227+.132*sin(t),.081,.049,.077,'marble')
            for s in [-1,1]:
                t=x+s*(w*.5-.44)
                f.beam((t,0,h-2.12),(t-s*1.323,0,h-.891),.395,'stone')
                f.block(t-s*.556,0,h-1.194,1.27,.683,.218,'marble')
                f.ball(t-s*.551,.233,h-1.435,.263,.265,.228,'sand',12,5)
    for a in [0,pi]:plaque(Facade(a,.603),'泉州博物馆',0,7.963,8.832,1.836,'darkglass','cream')
