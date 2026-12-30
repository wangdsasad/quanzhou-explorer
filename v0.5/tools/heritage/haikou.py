"""Stone architecture above the approaches to Quanzhou Bay."""
from craft import *
import ornament as art
C=cos(pi/8);S=sin(pi/8)

def niche(f,z,scale,raised=False):
    # Small seated figure in a rock-cut recess. The details are interpreted.
    def ball(x,v,h,a,b,c,m):
        f.ball(x*scale,v*scale,z+h*scale,a*scale,b*scale,c*scale,m,9 if art.high else 6,5 if art.high else 3)
    if not raised:
        f.block(0,.039,z+.414*scale,1.256*scale,.171,.892*scale,'shadow')
        f.line((0,.037,z+.834*scale),(0,.126,z+.834*scale),.623*scale,'shadow',18)
        if art.high:
            for k in range(16):
                a=pi*k/16;b=pi*(k+1)/16
                f.line((.654*scale*cos(a),.133,z+(.841+.654*sin(a))*scale),(.654*scale*cos(b),.133,z+(.841+.654*sin(b))*scale),.061*scale,'face')
    if not art.mid:return
    ball(0,.212,.092,.517,.325,.144,'edge')
    ball(0,.251,.236,.461,.273,.159,'figure')
    ball(0,.219,.562,.279,.216,.373,'figure')
    ball(0,.223,1.027,.187,.213,.229,'figure')
    if art.high:
        ball(0,.222,1.198,.145,.159,.139,'edge')
        ball(0,.437,1.009,.041,.042,.077,'face')
        for s in [-1,1]:
            ball(s*.201,.224,.964,.041,.061,.103,'face')
            ball(s*.253,.239,.554,.106,.142,.219,'figure')
            ball(s*.109,.417,.446,.127,.073,.038,'face')
            f.line((s*.17*scale,.41*scale,z+.714*scale),(-s*.124*scale,.461*scale,z+.473*scale),.026*scale,'edge')
        for i in range(9):ball((i-4)*.092,.443,.124,.057,.058,.088,'face')

def wanshou(level):
    art.palette(level)
    for key,col in [('cut','a59884'),('ash','999286'),('rose','a9988a'),('face','beb4a3'),('edge','7e756a'),('shadow','302e29'),('figure','b1a695'),('schist','706d67')]:
        material(key,col,.918,stone=('宝盖山石塔',col,225,.56) if art.high and key in ('cut','figure') else None)
    segment('山巅 · 八方台基与石阶')
    lathe(0,0,[(-2.31,9.086),(-.134,9.041),(.14,8.902),(.224,8.964),(.416,8.971),(.567,8.613)],'cut')
    lathe(0,0,[(.551,8.741),(.681,8.741)],'face')
    for i in range(4):
        box((0,-12.679+i*.318,.075+.081*i),(4.312,.483,.184+.163*i),'ash')
    def soffit(r,z,over,rise,top,outer=False):
        # Eight individually dressed roof fields. Radius measured at a corner.
        ring=r+over
        for k in range(8):
            f=Facade(k*pi*.25,0)
            def point(u,t):
                rr=ring*(1-t)+top*t
                return f(u*rr*S,rr*C,z+t*rise*(.713+.287*t)+(.309 if outer else .192)*(u**4)*(1-t)**2)
            n=10 if art.high else 4 if art.mid else 2
            m=4 if art.high else 2 if art.mid else 1
            rows=[[point(2*j/n-1,i/m) for j in range(n+1)] for i in range(m+1)]
            panel(rows,'ash')
            under=[[p-ez*.181 for p in row] for row in rows]
            panel(under,'edge',True);panel([under[0],rows[0]],'face')
            if art.mid:
                for a,b in zip(rows,rows[1:]):tube(a[0],b[0],.116,'face',7)
                for j in range(1,n):
                    for i in range(m):
                        tube(rows[i][j],rows[i+1][j],.031,'schist',4,caps=False)
                q=Facade((k-.5)*pi*.25,ring,z)
                q.line((0,-.295,.211),(0,.255,.581),.092,'edge',6,.066)
                q.ball(0,.254,.597,.093,.115,.121,'face')
                if outer:niche(Facade((k-.5)*pi*.25,ring-.587),z+.434,.584,True)
    def shafts(r,base,h,steps):
        lathe(0,0,[(base,r),(base+h,r)],'cut')
        for k in range(8):
            f=Facade(k*pi*.25,r*C)
            if art.high:
                n=5 if r>6 else 4
                for i in range(steps):
                    count=n+i%2
                    w=2*r*S/count
                    for j in range(count):
                        mat=rng.choice(['ash','rose','cut','cut','cut','cut'])
                        f.block((j+.5-count/2)*w,.004,base+h*(i+.5)/steps,w-.024,.019,h/steps-.018,mat)
            q=Facade((k+.5)*pi*.25,r-.004)
            if art.mid:
                q.block(0,.019,base+h*.5,.344,.33,h,'cut')
                q.block(0,.059,base+.115,.45,.462,.233,'face')
                q.block(0,.061,base+h-.167,.441,.479,.29,'ash')
                q.block(0,.276,base+h-.033,.412,.869,.184,'edge')
                if art.high:
                    q.beam((0,.098,base+h-.51),(0,.643,base+h+.014),.188,'ash')
                    for s in [-1,1]:
                        q.beam((0,.265,base+h-.278),(s*.521,.294,base+h-.091),.139,'face')
    def gate(f,z,w,h):
        f.block(0,.05,z+h/2,w,.166,h,'shadow')
        f.line((0,.029,z+h),(0,.137,z+h),w*.5,'shadow',28 if art.high else 12)
        if art.mid:
            for s in [-1,1]:f.block(s*(w*.5+.108),.078,z+h*.5,.212,.265,h,'face')
            for k in range(13):
                a=k*pi/13;b=(k+1)*pi/13
                rad=w*.5+.101
                f.beam((rad*cos(a),.094,z+h+rad*sin(a)),(rad*cos(b),.094,z+h+rad*sin(b)),.196,'face' if k%3 else 'ash')
            f.block(0,.144,z+.049,w+.713,.529,.107,'ash')
    segment('环廊 · 拱门与七龛')
    shafts(8.195,.66,2.926,8)
    for i in range(8):
        f=Facade(i*pi*.25,8.195*C)
        if i==0:gate(f,.668,1.84,1.697)
        else:
            niche(f,1.185,1.177)
            f.block(0,.199,1.134,1.949,.484,.153,'face')
        if art.mid:
            for j in range(6):
                f.block((j-2.5)*.93,.133,3.469,.341,.461,.268,'ash')
                f.block((j-2.5)*.93,.214,3.606,.539,.683,.124,'face')
    lathe(0,0,[(3.576,8.387),(3.75,8.635)],'schist')
    soffit(8.195,3.871,.935,1.168,5.163,True)
    for i,r in enumerate([5.283,4.629,3.999,3.348]):
        segment('第%d重 · 八角石壁与挑檐'%(i+2))
        z=4.891+i*3.536
        shafts(r,z,2.778,7)
        for k in range(8):
            f=Facade(k*pi*.25,r*C)
            if k%2==i%2:gate(f,z+.051,1.151-.058*i,1.391)
            if art.mid:
                for u in [-.497,.497]:
                    f.block(u*r*S,.188,z+2.716,.315,.583,.306,'edge')
                    f.block(u*r*S,.267,z+2.883,.614,.793,.119,'face')
        if i==0 and art.mid:art.plaque(Facade(0,r*C+.174),'万寿宝塔',0,z+2.441,2.132,.542,'ash','shadow')
        lathe(0,0,[(z+2.684,r+.04),(z+2.923,r+.51)],'cut')
        soffit(r,z+3.019,.834,1.776 if i==3 else .756,.742 if i==3 else r-.747)
    segment('顶刹 · 莲台与葫芦')
    lathe(0,0,[(20.141,1.081),(20.333,.98),(20.437,.979),(20.661,.661),(20.753,.662)],'edge')
    lathe(0,0,[(20.731,.354),(20.931,.539),(21.163,.629),(21.514,.537),(21.767,.287),(21.929,.423),(22.209,.416),(22.442,.263),(22.611,.137),(22.86,.046)],'cut',18)
    segment('塔前石亭 · 柱梁与弯石板盖')
    box((0,-10.251,.323),(4.222,3.969,.715),'cut')
    for s in [-1,1]:
        for t in [-1,1]:
            x=s*1.672;y=-10.172+t*1.63
            box((x,y,2.179),(.376,.383,3.003),'ash')
            box((x,y,.849),(.591,.603,.373),'face')
            box((x,y,3.544),(.651,.633,.238),'edge')
            if art.mid:
                oval((x,-10.172+t*1.958,3.586),(.198,.203,.207),'cut',8)
                for j in [-1,1]:oval((x+j*.085,-10.172+t*2.143,3.638),(.039,.044,.052),'edge')
        box((0,-10.172+s*1.63,3.611),(4.265,.382,.306),'cut')
        box((s*1.672,-10.172,3.611),(.392,4.277,.296),'cut')
    for k in range(4):
        f=Facade(k*pi*.5,0,0,0,-10.172)
        rows=[]
        for i in range(5):
            t=i*.25
            hw=2.317-t*(1.458 if k%2==0 else 2.304)
            d=2.317-t*(2.314 if k%2==0 else 1.468)
            rows.append([f(hw*u,d,4.026+.886*t*t+.283*(1-t)*u**4) for u in (-1,-.5,0,.5,1)])
        panel(rows,'ash')
        lower=[[p-ez*.175 for p in row] for row in rows]
        panel(lower,'edge',True);panel([lower[0],rows[0]],'face')
        for u,v in zip(rows,rows[1:]):tube(u[0],v[0],.097,'face',7)
    box((0,-10.172,4.997),(2.242,.256,.272),'cut')
    for s in [-1,1]:tube((s*.962,-10.172,4.979),(s*1.4,-10.172,5.386),.134,'face',6,.047)
    return '宝盖山万寿塔与石亭'
