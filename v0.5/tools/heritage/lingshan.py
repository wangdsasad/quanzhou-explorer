"""Nine bays around a twin stone memorial on the southern slope of Lingshan."""
from craft import *
import ornament as art
from oldtown import colours
from harbours import place_plan
from stonehalls import rocktiles
Z=1.792

def gardens(name,level):
    colours(level)
    for m,colour in [('slate','626664'),('beam','897f73'),('clay','9a6855'),('rock','928c7e'),('marble','d0caba'),('lightstone','a9a99c'),('slab','6f7770'),('lichen','778369'),('limegrout','ded9c8')]:
        material(m,colour,.895,stone=('灵山石廊',colour,193,.546) if art.high and m in ['slab','rock'] else None)
    if name=='lingshan-arc':colonnade();return '灵山圣墓九间墓廊'
    if name=='lingshan-pavilion':pavilion();return '灵山圣墓石亭与墓盖石'
    raise ValueError(name)

def cloud(f,x,z,scale=1):
    f.block(x,0,z,.507*scale,.611*scale,.267*scale,'lightstone')
    for s in [-1,1]:
        f.beam((x,0,z-.206*scale),(x+s*.738*scale,0,z+.189*scale),.171*scale,'stone')
        if art.high:
            for k in range(12):
                def scroll(i):
                    a=i*.361;r=(.184-.009*i)*scale
                    return (x+s*(.509*scale+r*cos(a)),.094*scale,z+(.035*scale+r*sin(a)))
                f.line(scroll(k),scroll(k+1),.034*scale,'marble',6)

def colonnade():
    segment('半月形石廊 · 台基与石铺庭院')
    box((0,2.431,.563),(22.322,16.283,2.317),'rock')
    box((0,2.431,1.732),(22.474,16.339,.097),'lightstone')
    parts=[];walks=[[0,-10.589,5.739,22.445,Z,Z]]
    if art.high:
        for j in range(18):
            for k in range(16):
                box(((j-8.5)*1.241,2.452+(k-7.5)*1.016,1.777),(1.227,1.006,.037),rng.choice(['stone','pale','lightstone','stone','pale']))
    for s in [-1,1]:
        f=Facade(s*pi*.5,11.164,0,0,2.43)
        rocktiles(f,0,.719,16.06,1.825,1.077)
        f.block(0,.067,1.662,16.451,.239,.178,'stone')
        f.block(0,-.095,2.059,16.092,.367,.554,'lightstone')
        parts.append([s*11.031,-2.431,.421,16.287,0,2.367])
        f=Facade(0,5.708)
        rocktiles(f,s*6.817,.311,8.662,2.797,1.112)
        f.block(s*6.821,.054,1.654,8.867,.243,.192,'marble')
        f.block(s*6.813,-.174,2.053,8.819,.371,.546,'stone')
        parts.append([s*6.817,5.535,8.836,.368,0,2.354])
    segment('山阶 · 中路石铺与护栏')
    for i in range(18):
        v=5.739+(i+.5)*.349;top=Z-.152*(i+.5)
        box((0,-v,top*.5-.79),(4.848,.371,top+1.536),'rock')
        for k in range(3):
            box(((k-1)*1.611,-v,top-.071),(1.599,.347,.155),'stone' if (i+k)%3 else 'lightstone')
    for s in [-1,1]:
        for j in range(7):
            t=j*3
            box((s*2.313,-5.739-t*.349,Z+.358-.152*t),(.273,.272,.989),'stone')
        for h in [.113,.679]:rod((2.313*s,-5.739,Z+h),(2.313*s,-12.021,Z+h-2.736),.149,'lightstone')
        parts.append([s*2.312,8.88,.366,6.289,0,1.146])
    walks.append([0,5.735,12.022,4.593,Z,Z-2.736])
    # Faceted arc of nine stone bays. Rear wall, stone beam and two tiled
    # slopes all share radial joints. Only the central bay rises at its crown.
    delta=pi/9
    def p(theta,r,h):return V((sin(theta)*r,cos(theta)*r-.594,Z+h))
    for i in range(9):
        segment('九间石廊 · 第%d间'%(i+1))
        a=(i-4)*delta
        q=a-delta/2;t=a+delta/2
        h=3.254+(.285 if i==4 else 0)
        for radius,width,z,height,mat in [(9.57,.448,h/2,h,'stone'),(9.326,.232,.314,.645,'rock'),(9.318,.258,.708,.1,'marble'),(9.322,.185,h-.281,.246,'lightstone'),(6.792,.293,h-.194,.266,'beam')]:
            rod(p(q,radius,z),p(t,radius,z),width,mat) if height<.3 else box(p(a,radius*cos(delta/2),z),(radius*2*sin(delta*.5)+.09,width,height),mat,-a)
        parts.append([sin(a)*9.424,-cos(a)*9.424+.594,3.331,.484,a,5.237])
        f=Facade(-a,-9.192*cos(delta/2),Z,0,-.594)
        rocktiles(f,0,h*.496,3.163,h-.262,.631)
        if 1<=i<=7:
            w=1.287 if i==4 else .923
            f.block(0,.186,1.615,w+.193,.245,1.917,'marble')
            f.block(0,.324,1.615,w,.167,1.766,'slab')
            f.block(0,.251,.709,w+.3,.455,.214,'stone')
            if art.high:
                for s in [-1,1]:
                    f.block(s*(w*.5-.063),.423,1.601,.027,.035,1.635,'stone')
                    f.block(0,.423,1.601+s*.802,w-.112,.04,.03,'lightstone')
                for k in range(48):
                    f.block(rng.uniform(-.323,.323),.416,rng.uniform(.981,2.29),rng.uniform(.026,.117),.014,.018,'grey')
        for u in ([q,t] if i==8 else [q]):
            x,y,_=p(u,6.796,0)
            art.column((x,y,Z+.041),3.086,.164,True,True)
            parts.append([x,-y,.434,.434,0,Z+3.214])
            cloud(Facade(-u,-6.796,Z,0,-.594),0,2.841,.872)
            rod(p(u,6.168,3.101),p(u,9.91,3.101),.196,'lightstone')
        # Stone eaves with radiating rows of plain ceramic tiles.
        for front in [True,False]:
            def tile(j,k):
                theta=q+(t-q)*j
                r=(6.228 if front else 10.092)*(1-k)+8.159*k
                return p(theta,r,h+.14+.895*k*(.78+.22*k)+.114*(2*j-1)**4)
            N=14 if art.high else 6 if art.mid else 2
            M=4 if art.high else 2
            rows=[[tile(j/N,k/M) for j in range(N+1)] for k in range(M+1)]
            panel(rows,'slate',not front)
            lower=[[v-ez*.135 for v in row] for row in rows]
            panel(lower,'beam',front);panel([lower[0],rows[0]],'lightstone',not front)
            for k in range(M):
                tube(rows[k][0],rows[k+1][0],.097,'stone',6)
                if art.mid:
                    for j in range(N):tube(rows[k][j],rows[k+1][j],.057,'grey',5,caps=False)
            if front:
                for j in range(N):tube(rows[M][j],rows[M][j+1],.117,'lightstone',6)
    place_plan('lingshan-arc',parts,[],walks)

def pavilion():
    segment('灵山石亭 · 四圆柱、卷云雀替与石枋')
    parts=[[0,.823,3.039,3.311,0,Z+1.213]]
    box((0,-.839,Z+.096),(5.683,5.623,.193),'marble')
    for s in [-1,1]:
        for t in [-1,1]:
            x=2.408*s;y=-.835+2.156*t
            parts.append([x,-y,.567,.567,0,Z+3.863])
            lathe(x,y,[(Z+.129,.389),(Z+.32,.371),(Z+.419,.335),(Z+.531,.266),(Z+.599,.226),(Z+3.19,.207),(Z+3.302,.256),(Z+3.42,.316)],'stone',16 if art.high else 8)
            for h in [.376,.531,3.278]:lathe(x,y,[(Z+h,.282),(Z+h+.039,.282)],'lightstone',12)
        box((0,-.835+2.156*s,Z+3.667),(5.511,.396,.378),'lightstone')
        box((2.408*s,-.835,Z+3.665),(.396,5.161,.378),'stone')
        box((0,-.835+2.155*s,Z+3.947),(5.955,.477,.181),'marble')
        box((2.408*s,-.835,Z+3.944),(.477,5.561,.181),'marble')
    for k in range(4):
        f=Facade(k*pi*.5,2.408 if k%2 else 2.156,Z,0,-.835)
        for s in [-1,1]:
            x=(2.156 if k%2 else 2.408)*s
            cloud(f,x,3.386,.952)
            if art.mid:
                for j in range(3):
                    f.block(x-.25*j*s,.217,3.601+j*.118,.311,.686,.114,'stone')
        if art.high:
            for j in range(9):f.block((j-4)*.54,.321,3.909,.135,1.343,.146,'lightstone')
    segment('仿木歇山 · 石瓦和压脊')
    for k in range(4):
        f=Facade(k*pi*.5,0,Z,0,-.835)
        w=3.085 if k%2 else 3.406
        d=3.406 if k%2 else 3.085
        a=1.104 if k%2 else 1.921
        b=1.921 if k%2 else 1.104
        def point(u,t):return f(u*(w*(1-t)+a*t),d+(b-d)*t,4.118+.91*t*(.683+.317*t)+.341*u**6*(1-t)**2)
        def cap(u,t):return f(u*a,b*(1-t),5.028+.671*t+.057*u**6*t)
        def slope(fn,width):
            n=18 if art.high else 6 if art.mid else 2
            m=5 if art.high else 2
            rows=[[fn(2*i/n-1,j/m) for i in range(n+1)] for j in range(m+1)]
            bottom=[[p-ez*.143 for p in row] for row in rows]
            panel(rows,'slate');panel(bottom,'beam',True);panel([bottom[0],rows[0]],'lightstone')
            for i in range(m):
                for j in [0,-1]:tube(rows[i][j],rows[i+1][j],.097,'marble',7)
            if art.mid:
                count=round(width/(.157 if art.high else .381))
                for j in range(count):
                    u=(j+.5)*2/count-1
                    for i in range(m):tube(fn(u,i/m),fn(u,(i+1)/m),.055,'grey',6,caps=False)
                    tube(fn(u,0),fn(u,0)+f.n*.115,.078,'lightstone',7)
            for j in range(n):rod(bottom[0][j],bottom[0][j+1],.161,'stone')
        slope(point,2*w)
        if not k%2:slope(cap,2*a)
        else:panel([[f(-a,b,5.01),f(0,b,5.01),f(a,b,5.01)],[f(-a,b,5.04),f(0,b,5.764),f(a,b,5.04)]],'stone')
    box((0,-.835,Z+5.822),(4.304,.294,.282),'marble')
    for s in [-1,1]:tube((s*1.931,-.835,Z+5.841),(s*2.407,-.835,Z+6.154),.129,'stone',7,.05)
    for s in [-1,1]:
        segment('墓盖石 · '+('东侧' if s>0 else '西侧')+'莲瓣须弥座')
        x=s*.707;y=-.835
        for dz,w,d,h,m in [(.242,1.118,2.674,.105,'rock'),(.369,1.001,2.529,.153,'stone'),(.515,.919,2.391,.141,'lightstone'),(.631,.777,2.199,.136,'stone'),(.731,.906,2.324,.096,'marble'),(.857,.708,2.123,.162,'lightstone'),(.971,.644,1.979,.077,'stone'),(1.084,.41,1.694,.155,'lightstone')]:
            box((x,y,Z+dz),(w,d,h),m)
        if art.mid:
            for a in range(4):
                l=2.321 if a%2 else .869
                f=Facade(a*pi*.5,.456 if a%2 else 1.194,Z,x,y)
                count=round(l/.116)
                for j in range(count):
                    u=l*((j+.5)/count-.5)
                    f.ball(u,.012,.517,.052,.041,.071,'marble',8,4)
                    if art.high:f.line((u,-.054,.798),(u,-.027,.897),.017,'stone',6,.026)
        tube((x,y-.775,Z+1.214),(x,y+.775,Z+1.214),.174,'lightstone',24 if art.high else 12)
        for k in [-1,1]:
            f=Facade(0 if k<0 else pi,.783,Z,x,y)
            f.block(0,0,1.202,.189,.029,.177,'rock')
            f.block(0,.021,1.202,.123,.012,.109,'lightstone')
    place_plan('lingshan-pavilion',parts,[[0,.835,5.782,5.224,0,Z+4.966]],[[0,-1.982,3.657,5.683,Z+.193,Z+.193]])
