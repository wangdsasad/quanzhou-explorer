"""Donghu sports district. Track geometry in metres, shared field datum;
stand modules are streamed independently from the infield and end bowls."""
from craft import *
import craft
import ornament as art
from harbours import place_plan
from oldtown import colours
from math import asin,ceil

origin=[2303,-18]
level0=3.458
run=42.195
def sports_palette(level):
    colours(level)
    for key,col in [('plinth','878684'),('granite','aeaea9'),('paving','bfbab1'),('block','959591'),('lightstone','c9c9bf'),('turf','498049'),('green','568c4d'),('sod','408147'),('mow','508b4a'),('spring','468046'),('lane','b34e36'),('running','bb563d'),('edge','6f463b'),('walk','83999a'),('concrete','b3afa4'),('chalk','f0eeda'),('net','dbd9ca'),('screen','172733'),('truss','b4c1bd'),('navy','214457'),('rail','58676b'),('cream','ede2c9'),('shell','d0d6d1'),('joint','777f7e'),('sky','61889c'),('glasslit','728e9a'),('shadow','364952'),('soffit','9aa4a4'),('aqua','308b98'),('sea','3080a4'),('bluechair','32658a'),('yellowchair','e6ab43'),('orangechair','d07133'),('light','f7f7e5'),('greyseat','aaa99f'),('rim','4b96a3'),('brick','914b36')]:
        material(key,col,.551 if key in ['sky','glasslit','truss','rail'] else .827,.212 if key in ['rail','truss'] else 0.,stone=('体育场铺装',col,675,.275) if art.high and key in ['concrete','turf','lane'] else None)

def centre(name,level):
    sports_palette(level)
    key=name[6:]
    if key=='field':field();return '陈延奎体育场天然草坪与跑道'
    if key=='west':stand(False);return '陈延奎体育场西看台'
    if key=='east':stand(True);return '陈延奎体育场东看台'
    if key=='north':endcurve(False);return '陈延奎体育场北弧看台'
    if key=='south':endcurve(True);return '陈延奎体育场南弧看台'
    if key=='gym':indoor();return '泉州侨乡体育馆'
    if key=='museum':feiyi();return '泉州非物质文化遗产馆'
    if key=='training':training_pool();return '吕振万游泳馆温水训练池'
    if key=='service':service();return '泉州市体育场馆管理服务中心'
    if key=='pool':pool();return '吕振万游泳馆'
    raise ValueError(key)

def mark(f,u,v,a,b,y,width,col='chalk'):
    length=math.hypot(u-a,v-b)
    box(f((u+a)*.5,(v+b)*.5,y),(length+.011,width,.019),col,atan2(v-b,a-u))

def ringline(cx,cy,r,t,w,a,b,n,col):
    for i in range(n):
        q=a+(b-a)*i/n;v=a+(b-a)*(i+1)/n
        panel([[V((cx+j*cos(k),cy+j*sin(k),t)) for j in [r-.5*w,r+.5*w]] for k in [q,v]],col)

def goal(s,parts,level0=level0):
    f=Facade(0 if s==1 else pi,52.5)
    for d in [-1,1]:
        x=d*3.66
        f.line((x,0,0),(x,0,2.44),.076,'light',10)
        f.line((x,0,2.44),(x,1.287,2.44),.041,'net',7)
        f.line((x,1.287,2.44),(x,2.049,.04),.047,'net',6)
        f.line((x,0,.04),(x,2.049,.04),.047,'net',6)
        parts.append([x,s*52.5,.216,.216,0,level0+2.498])
        if art.high:
            for j in range(16):
                z=2.427*j/15
                f.line((x,0,z),(x,2.045-.754*j/15,z),.013,'net',4)
                f.line((x,2.049*j/15,.04),(x,1.287*j/15,2.434),.012,'net',4)
    f.line((-3.66,0,2.44),(3.66,0,2.44),.074,'light',12)
    f.line((-3.66,1.279,2.44),(3.66,1.279,2.44),.046,'net',8)
    f.line((-3.66,2.048,.053),(3.66,2.048,.053),.052,'net',8)
    if art.mid:
        n=45 if art.high else 17
        for j in range(n+1):
            x=(j/n-.5)*7.32
            f.line((x,0,2.434),(x,1.284,2.434),.013,'net',4)
            f.line((x,1.284,2.434),(x,2.044,.044),.013,'net',4)
        for i in range(15 if art.high else 7):
            q=i/(14 if art.high else 6)
            v=2.043-.756*q;z=.04+q*2.395
            f.line((-3.66,v,z),(3.66,v,z),.013,'net',4)
        if art.high:
            for i in range(8):f.line((-3.66,.16*i,2.434),(3.66,.16*i,2.434),.012,'net',4)
    parts.append([0,s*54.277,7.328,.261,0,level0+2.474])

def field(key='arena-field',placement=origin,level0=level0,western=False):
    parts=[];walks=[[0,-run-.023,run+.023,101.924,level0,level0]]
    for s in [-1,1]:
        for j in range(30):
            a=run+j*1.701;b=a+1.701
            width=max(.1,2*sqrt(max(0,51.03**2-((a+b)*.5-run)**2)))
            walks.append([0,min(a*s,b*s)-.017,max(a*s,b*s)+.017,width,level0,level0])
        # Open south/north gates through the end banks. A short level apron
        # brings the runner onto the straight ramp in the end-stand asset.
        walks.append([0,91.631 if s==1 else -96.548,96.548 if s==1 else -91.631,13.517,level0,level0])
    with section_at('田径内场',0,0,level0):
        segment('草坪与基础')
        box((0,0,-2.36),(102.011,84.407,4.673),'walk')
        for s in [-1,1]:
            y=s*run
            lathe(0,y,[(-4.713,50.99),(-.024,50.99)],'walk',96 if art.high else 64 if art.mid else 36)
            box((0,s*94.046,-2.357),(13.512,5.253,4.69),'walk')
            lathe(0,y,[(-.087,36.564),(.001,36.564)],'turf',96 if art.mid else 40)
        box((0,0,-.042),(73.078,84.412,.083),'turf')
        for j in range(20):
            box((0,(j-9.5)*5.25,-.018),(68.026,5.252,.058),'green' if j%2==0 else 'spring')
        segment('白线、禁区和中圈')
        f=Facade(0,0)
        for s in [-1,1]:
            mark(f,s*34,-52.5,s*34,52.5,.036,.128)
            mark(f,-34,s*52.5,34,s*52.5,.036,.128)
            for d,w in [(5.5,9.16),(16.5,20.16)]:
                mark(f,-w,s*(52.5-d),w,s*(52.5-d),.036,.129)
                for k in [-1,1]:mark(f,k*w,s*(52.5-d),k*w,s*52.5,.036,.127)
            lathe(0,s*41.5,[(.018,.2),(.042,.2)],'chalk',14)
            b=math.acos(5.5/9.15)
            ringline(0,-41.5*s,9.15,.045,.129,pi*.5*s-b,pi*.5*s+b,25 if art.mid else 11,'chalk')
            for x in [-34,34]:
                a=atan2(s,-math.copysign(1,x))
                ringline(x,-52.5*s,1,.041,.133,a-pi/4,a+pi/4,11 if art.mid else 4,'chalk')
                if art.mid:
                    f.line((x,s*52.5,0),(x,s*52.5,1.604),.029,'light',7)
                    for q in [False,True]:
                        panel([[f(x+.49*i/4,s*52.5+.071*sin(i),h-.103*i/4) for i in range(5)] for h in [1.239,1.584]],'yellowchair',q)
            goal(s,parts,level0)
        mark(f,-34,0,34,0,.036,.126)
        ringline(0,0,9.15,.045,.128,0,tau,76 if art.mid else 30,'chalk')
        lathe(0,0,[(.021,.198),(.049,.198)],'chalk',16)
        segment('环形八道跑道 · 弯道与直道接缝')
        n=82 if art.high else 44 if art.mid else 21
        for i in range(8):
            r=36.5+(i+.5)*1.22
            m='lane' if i%2 else 'running'
            for s in [-1,1]:
                ringline(0,run*s,r,.021,1.223,0 if s==1 else pi,pi if s==1 else tau,n,m)
                box((s*r,0,-.035),(1.224,84.399,.112),m)
        for i in range(9):
            r=36.5+i*1.22
            for s in [-1,1]:
                if not art.mid and i%2:continue
                ringline(0,run*s,r,.053,.08 if art.mid else .119,0 if s==1 else pi,pi if s==1 else tau,n,'chalk')
                mark(f,s*r,-run,s*r,run,.04,.076 if art.mid else .123)
        for s in [-1,1]:
            mark(f,s*36.523,run,s*46.233,run,.046,.127)
            if art.mid:
                for j in range(8):
                    r=36.5+j*1.22
                    a=(tau*j*1.22)/(r+.2)
                    mark(f,s*r*cos(a),run+r*sin(a),s*(r+1.217)*cos(a),run+(r+1.217)*sin(a),.048,.112)
                    for h in [-32.5,-22.5,0,22.5,32.5]:
                        mark(f,s*(r+.126),h,s*(r+.416),h,.048,.069,'yellowchair')
            if art.high:
                ringline(0,s*run,46.578,.051,.247,0 if s==1 else pi,pi if s==1 else tau,90,'joint')
                for k in range(42):
                    for x in [46.653,46.777]:
                        f.block(s*x,2.017*(k-20.5),.021,.083,1.956,.071,'joint')
                # Numbered lane blocks on the starting straight.
                for j in range(8):
                    x=s*(37.11+j*1.22)
                    segments=['bc','abged','abgcd','fgbc','afgcd','afgecd','abc','abcdefg'][j]
                    for k,(u,v,p,q) in zip('abcdefg',[(-.238,-.57,.238,-.57),(.238,-.57,.238,0),(.238,0,.238,.57),(.238,.57,-.238,.57),(-.238,.57,-.238,0),(-.238,0,-.238,-.57),(-.238,0,.238,0)]):
                        if k in segments:mark(f,x+u,40.717+v,x+p,40.717+q,.059,.079)
    if western:
        # Run-up and braking zone for the home straight, outside the oval.
        with section_at('西侧短跑延长区',0,0,level0):
            for s in [-1,1]:
                f.block(-41.391,s*50.968,.006,9.756,17.539,.023,'lane')
                for i in range(9):
                    if not art.mid and i%2:continue
                    mark(f,-36.5-1.22*i,s*42.192,-36.5-1.22*i,s*59.731,.063,.063)
            for q in [-58.36,-48.36,51.64]:mark(f,-46.274,q,-36.496,q,.063,.071)
    place_plan(key,parts,[],walks,placement)

def chair(x,y,z,a,col):
    # A shallow seat pan and a separate slightly wider backrest.
    f=Facade(a,0,z,x,y)
    f.block(0,0,.337,.471,.393,.088,col)
    f.block(0,-.163,.538,.468,.079,.406,col)

def stand(east):
    s=1 if east else -1;side='东' if east else '西';key='east' if east else 'west'
    x0=s*68;parts=[];heads=[];walks=[]
    def rect(r,v,z,w,d,h,m):box((r*s,-v,z),(w,d,h),m)
    def xyz(r,v,z):return V((r*s,-v,z))
    def barrier(r,v,w,d,z):parts.append([s*(r-68),v,w,d,0,level0+z])
    with section_at(side+'看台',-x0,0,level0):
        segment('看台基础与运动员通道')
        rect(68.954,0,-4.247,35.934,84.388,3.274,'concrete')
        for sign in [-1,1]:
            for v,l in [(12.131,16.823),(33.072,18.248)]:
                v*=sign
                barrier(70.278,v,32.918,l,10.675)
                rect(68.649,v,-1.427,35.268,l,2.877,'concrete')
                rect(73.202,v,1.607,21.191,l,3.082,'joint')
                rect(76.113,v,4.313,13.836,l,2.439,'greyseat')
                rect(81.914,v,6.253,8.543,l,8.159,'joint')
                rect(85.217,v,8.242,2.028,l,4.167,'shell')
                rect(86.166,v,3.521,.429,l,7.119,'soffit')
                if art.mid:
                    for j in range(7):
                        y=v+l*((j+.5)/7-.5)
                        rect(86.371,y,3.061,.242,l/7-.491,5.571,'shadow')
                        rect(86.506,y,4.605,.123,l/7-.632,2.083,'glasslit')
                        if art.high:
                            for i in range(5):rect(86.57,y,4.076+.302*i,.111,l/7-.597,.063,'truss')
                    for j in range(4):
                        y=v+l*((j+.5)/4-.5)
                        rect(86.318,y,8.37,.313,l/4-.661,1.943,'navy')
            v=22.738*sign
            heads.append([s*(74.725-68),v,22.873,4.421,0,level0+6.007])
            rect(74.725,v,5.66,22.873,4.436,.673,'joint')
            # Portal access meets the front row, where short steps lead out
            # to the track. An open lower aisle continues along both stands.
            for j in range(14):
                r=51.111+(j+.5)*35.621/14
                t=(j+.5)/14
                z=t*(.525 if east else -2.213)
                rect(r,v,z-.283,35.622/14+.027,4.425,.574,'concrete')
                walks.append([s*(r-68),v-2.211,v+2.211,35.622/14+.021,level0+z,level0+z])
        heads.append([s*(74.926-68),0,23.335,7.464,0,level0+6.378])
        rect(74.926,0,6.011,23.383,7.495,.765,'concrete')
        for j in range(18):
            t=(j+.5)/18;r=51.054+t*35.811
            z=(.378 if east else -2.411)*t
            rect(r,0,z-.41,35.811/18+.019,7.481,.846,'concrete')
            walks.append([s*(r-68),-3.754,3.754,35.811/18+.011,level0+z,level0+z])
        segment('分层混凝土与分区座椅')
        for j in range(27):
            r=54.039+j*.926+(1.643 if j>=13 else 0);z=.847+.411*j
            width=.927+(1.643 if j==12 else 0)
            if j==12:r+=.8215
            if art.mid:
                for sign in [-1,1]:
                    for v,l in [(12.131,16.823),(33.072,18.248)]:
                        rect(r,sign*v,z-.298,width,l,.609,'concrete')
                if j>=15:
                    for v,l in [(0,7.51),(-22.738,4.531),(22.738,4.531)]:rect(r,v,z-.292,width,l,.602,'concrete')
            if j==12:continue
            if not art.mid and j%3:continue
            for k in range(8):
                v=(k-3.5)*run*.25
                colour=(['aqua','sea','bluechair','yellowchair'] if east else ['bluechair','sea','aqua','orangechair'])[(k//2+j//7)%4]
                length=run*.25-1.258
                if j<=15:
                    if k in [3,4]:
                        v+=-1.728 if k==3 else 1.728;length-=3.431
                    if k in [1,2,5,6]:
                        adjust=1.411 if k in [1,5] else .914
                        v+=-adjust if k in [1,5] else adjust;length-=2*adjust
                if art.high:
                    n=int(length/.523)
                    for i in range(n):
                        a=(i+.5-n*.5)*.523+v
                        chair(s*r,-a,z,-s*pi/2,colour if (i+j)%23 else 'chalk')
                else:rect(r,v,z+.394,.676 if art.mid else 2.667,length,.533 if art.mid else 1.278,colour)
        for sign in [-1,1]:
            for v,l in [(12.131,16.823),(33.072,18.248)]:
                v*=sign
                rect(54.241,v,.634,1.286,l,1.364,'shell')
                rect(81.342,v,11.649,2.657,l,.589,'chalk')
                for r0,r1,h0,h1 in [(53.683,65.832,.403,5.45),(65.832,67.581,5.45,5.45),(67.581,80.481,5.45,11.15)]:
                    row=[[xyz(r,v+l*t,h) for t in [-.5,.5]] for r,h in [(r0,h0),(r1,h1)]]
                    panel(row,'joint',east);panel(row,'greyseat',not east)
                if art.high:
                    for i in range(12):
                        x=v+l*((i+.5)/12-.5)
                        rect(54.001,x,1.717,.077,.086,.917,'rail')
                    for z in [1.544,2.053]:rect(54.001,v,z,.078,l,.077,'rail')
            if art.high:
                for v in [sign*10.519,sign*31.595]:
                    for j in range(26):
                        r=54.052+.926*j+(1.644 if j>=13 else 0)
                        rect(r+.246,v,.847+.411*j+.199,.459,1.176,.413,'greyseat')
        canopy(east,rect,xyz)
        for j in range(9):
            v=(j-4)*10.177
            if j!=4:barrier(86.74,v,1.309,1.264,20.119)
    place_plan('arena-'+key,parts,heads,walks,origin)

def canopy(east,rect,xyz):
    segment('悬挑棚 · 弧形桁架和前缘灯组')
    s=1 if east else -1
    def pt(t,u):
        return xyz(51.122+u*37.188,t*(45.459-1.983*u),20.477+2.533*(1-t*t)-u*2.534+.764*sin(pi*u))
    n=40 if art.high else 24 if art.mid else 10;k=9 if art.high else 4 if art.mid else 2
    net=[[pt(j*2/n-1,i/k) for i in range(k+1)] for j in range(n+1)]
    underside=[[p-ez*.367 for p in row] for row in net]
    panel(net,'shell',east);panel(underside,'soffit',not east)
    for i in [0,-1]:
        panel([[p[i] for p in underside],[p[i] for p in net]],'rim',east==(i==-1))
        panel([net[i],underside[i]],'truss',east==(i==0))
    for j in range(9):
        v=(j-4)*10.177
        t=v/43.671
        roof=pt(t,.959)
        if j!=4:
            foot=xyz(86.728,v,-2.578)
            rod(foot,roof,.927,'shell')
            rod(xyz(86.728,v,8.733),pt(t,.687)-ez*1.529,.763,'concrete')
            rect(86.697,v,.702,1.542,1.297,6.637,'joint')
        if not art.mid:continue
        count=12 if art.high else 6
        for i in range(count):
            u=i/count;q=(i+1)/count
            def bottom(x):return pt(t,x)-ez*(.661+2.172*sin(pi*x*.82))
            tube(bottom(u),bottom(q),.163,'truss',6)
            tube(pt(t,u)-ez*.333,pt(t,q)-ez*.333,.112,'rail',6)
            tube(bottom(u),pt(t,q)-ez*.311,.078,'truss',5)
            tube(pt(t,u)-ez*.311,bottom(q),.079,'truss',5)
        for side in [-1,1]:tube(xyz(86.751,v,14.723),pt(t+side*.068,.841),.192,'truss',8)
    if art.mid:
        for j in range(n):
            a=j*2/n-1;b=(j+1)*2/n-1
            for u in [.02,.427,.787]:
                tube(pt(a,u)-ez*1.341,pt(b,u)-ez*1.341,.105,'rail',6)
            if art.high:
                for i in range(k):rod(net[j][i]+ez*.026,net[j][i+1]+ez*.026,.079,'truss')
        for j in range(20):
            t=(j-9.5)*.097
            p=pt(t,.015)
            box(p-ez*1.178,(.64,2.773,1.351),'shadow')
            if art.high:
                for m in range(2):
                    for l in range(5):
                        x=p.x-s*.349;y=p.y+(l-2)*.517;z=p.z-.933-m*.521
                        tube(V((x,y,z)),V((x-s*.17,y,z-.079)),.204,'truss',9,.241)
                        tube(V((x-s*.166,y,z-.078)),V((x-s*.189,y,z-.087)),.202,'light',10)
            else:box(p-ez*1.248,(.756,2.566,.908),'light')
    segment('外立面、主席台与转播窗')
    f=Facade(s*pi/2,86.764)
    f.block(0,-.853,11.243,84.477,2.826,1.349,'shell')
    for j in [-1,0,1]:
        u=j*26.67
        f.block(u,.421,10.736,23.231,.873,1.466,'navy')
        if j:
            if art.mid:
                for i in range(17):f.block(u+(i-8)*1.293,.884,10.758,.126,.221,1.121,'aqua')
        else:art.lettering(f,'陈延奎体育场',u,.892,10.782,14.338,1.244,'chalk')
    if not east:
        rect(83.819,0,13.063,6.153,35.043,3.032,'shell')
        rect(80.747,0,13.265,.249,34.877,1.938,'glasslit')
        rect(83.229,0,14.734,7.887,36.017,.411,'shadow')
        if art.mid:
            for j in range(20):
                v=(j-9.5)*1.761
                rect(80.578,v,13.217,.214,.171,2.192,'rail')
                rect(80.527,v,14.439,.217,1.762,.178,'navy')
    else:
        rect(83.138,0,12.081,3.438,83.512,.257,'truss')
        if art.mid:
            for i in range(53):rect(82.036,(i-26)*1.543,12.689,.107,.106,1.219,'rail')
            rect(82.036,0,13.226,.123,81.273,.109,'rail')

def endcurve(south):
    key='south' if south else 'north'
    parts=[];walks=[];heads=[]
    s=1 if south else -1;v0=78*s
    def v(t,r):return s*(run+(52.924+r*20.737)*sin(t))
    def pt(t,r,z):return V(((53.629+32.193*r)*cos(t),-v(t,r),z))
    def wall(t,a,r,h,b,m):
        panel([[pt(t,r,z),pt(a,r,z)] for z in [b,h]],m,south)
    def ribbon(t,a,r0,r1,z,m):
        panel([[pt(t,r,z),pt(a,r,z)] for r in [r0,r1]],m,not south)
    with section_at('南弯道' if south else '北弯道',0,v0,level0):
        segment('弧形混凝土台阶与疏散口')
        cut=.136
        for side in range(2):
            first=0 if side==0 else pi*.5+cut
            pitch=(pi*.5-cut)/6
            for k in range(6):
                a=first+k*pitch
                t=a+pitch
                mid=(a+t)*.5
                c=pt(mid,.509,0)
                p=pt(a,.51,0);q=pt(t,.51,0)
                angle=atan2(p.y-q.y,q.x-p.x)
                depth=math.hypot(32.19*cos(mid),20.737*sin(mid))
                parts.append([c.x,-c.y-v0,(q-p).length+.426,depth+.654,angle,level0+10.167])
                sub=4 if art.high else 3 if art.mid else 2
                for n in range(sub):
                    b=a+pitch*n/sub;d=b+pitch/sub
                    wall(b,d,.001,1.092,-4.62,'concrete')
                    wall(b,d,.993,10.448,-4.403,'concrete')
                    wall(b,d,1.002,10.229,8.86,'shell')
                    if art.mid:wall(b,d,.999,8.625,6.421,'shadow')
                    for r in [0,.163,.347,.576,.774]:
                        panel([[pt(b,h,.611+10.565*h),pt(d,h,.611+10.565*h)] for h in [r,r+.227 if r>.77 else r+.223]],'greyseat',not south)
                p=pt(a,1.006,-3.263)
                tube(p,p+ez*13.841,.491,'shell',10 if art.mid else 5)
                if art.mid:
                    for j in range(6):
                        x=a+(j+.5)*pitch/6
                        p=pt(x,1.008,6.109)
                        tube(p,p+ez*2.761,.096,'rail',6)
                if art.high:
                    for j in range(9):
                        x=a+(j+.5)*pitch/9
                        p=pt(x,1.019,2.41)
                        c=atan2(s*cos(x),-sin(x))
                        box(p,(1.134,.147,3.429),'navy',c)
                        box(p+ez*1.513,(1.237,.204,.296),'shell',c)
                rows=22
                for j in range(rows):
                    r=.016+.894*j/rows
                    z=1.066+.438*j
                    col=['sea','aqua','bluechair','sea','yellowchair','aqua','sea','bluechair'][(k+j//8+side)%8]
                    if not art.mid:
                        if j%3==0:
                            ribbon(a+.011,t-.011,r,r+.116,z+.456,col)
                            wall(a+.011,t-.011,r,z+.462,z-.926,col)
                        continue
                    for l in range(sub):
                        d=a+pitch*l/sub;e=d+pitch/sub
                        ribbon(d,e,r,r+.041,z,'concrete')
                        wall(d,e,r,z,z-.449,'joint')
                    if art.high:
                        start=pt(a,r,z);end=pt(t,r,z)
                        count=max(5,int(((end-start).length-1.406)/.621))
                        for i in range(count):
                            u=a+.012+(pitch-.024)*(i+.5)/count
                            p=pt(u,r+.017,z)
                            chair(p.x,p.y,z,atan2(-cos(u),s*sin(u)),col if (i+j)%29 else 'chalk')
                        if j%2==0:
                            for l in range(2):
                                d=r+l*.021
                                ribbon(a-.006,a+.008,d,d+.021,z+.19*l+.037,'shell')
                    else:
                        ribbon(a+.013,t-.013,r,r+.038,z+.49,col)
                        wall(a+.013,t-.013,r,z+.496,z+.044,col)
                for n in range(sub):
                    b=a+pitch*n/sub;d=b+pitch/sub
                    ribbon(b,d,.913,1.01,10.653,'shell')
                    if art.mid:
                        for h in [11.149,11.714]:tube(pt(b,.986,h),pt(d,.986,h),.061,'rail',6)
                        tube(pt(b,.986,10.611),pt(b,.986,11.738),.081,'rail',6)
            for t in [first,first+pitch*6]:
                panel([[pt(t,r,h) for r,h in [(0,z[0]),(1,z[1])]] for z in [(-4.5,-4.5),(1.037,10.659)]],'shell',t==first)
                if art.mid:
                    tube(pt(t,0,1.517),pt(t,1,11.408),.121,'rail')
                    for j in range(17):
                        p=pt(t,j/16,.983+j*.601);tube(p,p+ez*.651,.061,'rail')
        segment('入场通道与左右楼梯间')
        zEnd=.281 if south else 2.123
        inner=95.961;outer=127.217
        for j in range(32 if art.mid else 9):
            n=32 if art.mid else 9
            run1=(outer-inner)/n;u=(j+.5)/n;z=(zEnd-level0)*u
            box((0,-s*(inner+u*(outer-inner)),z-1.211),(14.951,run1+.017,2.421),'concrete')
        a=s*inner-v0;b=s*outer-v0
        walks.append([0,min(a,b)-.056,max(a,b)+.056,14.966,level0 if south else zEnd,zEnd if south else level0])
        for side in [-1,1]:
            x=9.442*side
            box((x,-s*106.114,3.698),(3.896,17.921,14.34),'soffit')
            parts.append([x,s*106.114-v0,3.879,17.926,0,level0+10.681])
            if art.mid:
                for j in range(4):
                    box((x,-s*115.131,.309+j*2.734),(3.367,.27,1.336),'navy')
                    if art.high:
                        for k in range(7):box((x,-s*115.342,-.28+j*2.734+k*.181),(3.334,.141,.069),'truss')
        box((0,-s*107.673,9.112),(18.156,16.097,3.244),'shell')
        heads.append([0,s*107.673-v0,18.106,16.106,0,level0+10.847])
        f=Facade(0 if south else pi,115.869)
        f.block(0,.152,9.102,17.926,.392,2.782,'navy')
        art.lettering(f,'陈延奎体育场' if south else '北门',0,.384,9.123,14.718 if south else 5.207,1.762,'chalk')
        if not south:scoreboard()
        else:
            segment('南端旗杆')
            for j in [-1,0,1]:
                lathe(4.153*j,-106.367,[(10.583,.368),(11.536,.264),(11.708,.154),(21.47-abs(j)*1.59,.079)],'truss',10)
                oval((j*4.153,-106.367,21.516-abs(j)*1.59),(.141,.141,.158),'gold',8,4)
    place_plan('arena-'+key,parts,heads,walks,origin)

def scoreboard():
    segment('电子计时牌与背部支架')
    for x in [-6.278,6.278]:
        box((x,108.917,14.529),(1.284,1.924,8.263),'rail')
        if art.mid:rod(V((x,114.311,10.758)),V((x,108.972,18.929)),.536,'joint')
    box((0,108.128,18.379),(22.339,1.117,9.612),'shadow')
    f=Facade(0,-107.568)
    f.block(0,.076,18.382,21.26,.201,8.618,'screen')
    if art.mid:
        art.lettering(f,'泉州',0,.207,20.559,6.474,2.165,'chalk')
        art.lettering(f,'00   00',0,.207,16.788,15.891,3.057,'yellowchair')
        for z in [16.306,17.219]:f.ball(0,.214,z,.191,.127,.191,'chalk')
        for s in [-1,1]:
            for i in range(9):
                f.block(11.58*s,.354,14.823+i*.91,1.179,1.149,.778,'shadow')
                f.ball(11.58*s,.969,14.823+i*.91,.318,.082,.318,'rail',10,4)
        if art.high:
            for j in range(12):
                x=(j-5.5)*1.791
                box((x,108.831,18.288),(.158,.261,9.791),'rail')
                for z in [15.442,18.391,21.567]:
                    box((x,109.001,z),(1.772,.211,.135),'rail')

def curtain(f,u,z,w,h,n,m,glass='glasslit',steel='shell'):
    f.block(u,.04,z,w,.422,h,'shadow')
    f.block(u,.287,z,w-.287,.137,h-.215,glass)
    for j in range(n+1 if art.mid else 0):
        x=u+(j/n-.5)*w
        f.block(x,.457,z,.112 if j%4 else .236,.241,h+.072,steel)
        if art.high and j<n:
            for i in range(m):
                y=z+((i+.5)/m-.5)*h
                f.block(x+w*.5/n,.382,y,w/n-.147,.091,h/m-.118,rng.choice([glass,glass,'sky','glasslit']))
    if art.mid:
        for j in range(m+1):
            f.block(u,.487,z+(j/m-.5)*h,w+.064,.226,.114 if j%2 else .197,steel)

def indoor():
    from shaolin import stage
    top=2.316
    parts,walks=stage(top,-1.947,65.82,-28.889,35.51,49.013,31.332,6.625,False)
    parts.append([0,-.499,68.691,55.62,0,top+14.171])
    with section_at('侨乡体育馆',0,0,top):
        segment('蓝玻璃前厅与入口雨篷')
        box((0,.49,6.435),(68.683,55.622,13.099),'soffit')
        box((0,.458,1.047),(68.818,55.811,2.184),'concrete')
        box((0,0,12.638),(70.017,57.216,1.817),'shell')
        g=Facade(0,27.357)
        curtain(g,0,6.487,48.881,12.679,26,7,'sky','rail')
        g.block(0,2.274,5.094,49.944,5.571,.563,'cream')
        g.block(0,2.337,5.488,50.427,5.885,.351,'navy')
        g.block(0,4.991,4.697,48.625,.361,.293,'red')
        g.block(0,.784,9.238,38.211,.697,3.583,'red')
        art.lettering(g,'泉州侨乡体育馆',0,1.171,9.213,29.912,2.544,'chalk')
        for i in range(9):
            x=(i-4)*4.878
            if i%2:
                for k in [-1,1]:
                    u=x+1.218*k
                    g.block(u,.603,2.123,2.244,.176,4.274,'rail')
                    g.block(u,.714,2.33,2.061,.052,3.322,'glasslit')
                    if art.high:
                        g.block(u,.803,2.891,1.997,.078,.137,'chalk')
                        g.block(u-k*.861,.867,1.733,.097,.179,.936,'truss')
            else:
                for s in [-1,1]:
                    u=x+.827*s
                    g.line((u,3.965,-.028),(u,3.965,4.961),.274,'shell',12 if art.mid else 6)
                    g.line((u,3.965,-.019),(u,3.965,.594),.395,'rail',12 if art.mid else 6)
                    parts.append([u,31.322,.69,.681,0,top+5.379])
            if art.mid:
                for j in range(3):g.block(x+(j-1)*1.232,4.417,4.748,.741,.276,.115,'light')
        segment('两翼梯间与跨层窗')
        for s in [-1,1]:
            x=29.435*s
            g.block(x,.649,6.507,10.981,1.718,13.326,'shell')
            parts.append([x,28.172,10.882,1.517,0,top+13.356])
            curtain(Facade(0,28.93),x,6.448,7.853,11.917,4,7)
            if art.high:
                for j in range(21):
                    g.block(x,2.186,1.231+j*.537,8.899,.462,.059,'truss')
            f=Facade(s*pi/2,34.371)
            for j in range(7):
                u=(j-3)*7.917
                f.block(u,.569,6.816,7.618,1.197,12.814,'shell')
                curtain(Facade(s*pi/2,35.582),u,7.207,5.806,8.942,3,5,'glasslit','rail')
                f.block(u,1.027,1.493,5.876,.539,2.772,'rail')
                if art.mid:
                    for i in [-1,1]:
                        f.block(u+i*1.373,1.271,1.486,2.619,.226,2.654,'shadow')
                        f.block(u+i*1.361,1.415,1.531,2.456,.091,1.994,'sky')
                    f.beam((u+3.635,.921,.067),(u+3.638,3.067,13.634),.683,'shell')
            f.block(0,1.169,13.216,57.39,4.176,.776,'navy')
            f.block(0,1.192,13.771,57.795,4.263,.323,'shell')
            parts.append([s*35.062,0,1.521,55.38,0,top+13.457])
        segment('后勤门与疏散廊')
        f=Facade(pi,28.321)
        for j in range(8):
            u=(j-3.5)*8.23
            curtain(f,u,8.031,7.71,6.157,5,3)
            f.block(u,.073,2.036,5.861,.472,4.013,'joint')
            if art.mid:
                for k in range(10):f.block(u,.342,.229+k*.38,5.647,.128,.167,'shell')
        f.block(0,1.145,4.279,67.936,3.238,.326,'truss')
        segment('折面大跨屋盖与采光带')
        for side in [-1,1]:
            g=Facade(0 if side==1 else pi,0)
            def point(u,t):
                return g(u*(37.592-3.009*t),30.267*(1-t),14.181+5.947*t-1.014*t*u*u)
            nx=32 if art.high else 16 if art.mid else 6
            for i in range(nx):
                u=i*2/nx-1;v=(i+1)*2/nx-1
                panel([[point(a,t) for a in [u,v]] for t in [0,.521,.61,1]],'shell' if i%2 else 'truss')
                if art.mid:
                    rod(point(u,0)+ez*.047,point(u,1)+ez*.047,.122,'soffit')
                    for t in [.53,.615]:rod(point(u,t)+ez*.129,point(v,t)+ez*.129,.156,'rail')
                    panel([[point(a,t)+ez*.116 for a in [u,v]] for t in [.534,.613]],'sky')
                panel([[point(a,0)-ez*.491 for a in [u,v]],[point(a,0) for a in [u,v]]],'navy')
            for s in [-1,1]:
                P=[point(s,t) for t in [0,1]]
                panel([[V((p.x,p.y,13.379)) for p in P],P],'soffit',s<0)
                if art.mid:
                    for j in range(1,14):
                        t=j/14;p=point(s,t)
                        rod(V((p.x,p.y,13.538)),p,.264,'shell')
        box((0,0,20.012),(21.933,4.121,1.613),'rail')
        box((0,0,20.926),(22.683,4.753,.337),'truss')
        if art.mid:
            for j in range(31):
                for s in [-1,1]:box(((j-15)*.693,s*2.104,20.201),(.143,.168,.961),'shell')
    place_plan('arena-gym',parts,[[0,30.081,49.912,5.71,0,top+5.936]],walks)

def hipped(w,d,top,rise,ridge):
    # Tiled roof clipped to four hips. Separate ridges preserve shading at
    # corners. The restricted overhang suits the curtain-wall supports.
    def edge(i,t):
        return [(x,y,top+t*rise) for x,y in
                [(-w*.5+t*(w-ridge)/2,-d*(1-t)/2),(w*.5-t*(w-ridge)/2,-d*(1-t)/2),
                (w*.5-t*(w-ridge)/2,d*(1-t)/2),(-w*.5+t*(w-ridge)/2,d*(1-t)/2)]][i%4]
    for i in range(4):
        def point(t,k):
            return V(edge(i,t))*(1-k)+V(edge(i+1,t))*k
        def line(t):return [point(t,0),point(t,1)]
        panel([line(0),line(.9998)],'clay')
        tube(*line(.001),.148,'ridge',7)
        tube(point(0,0),point(1,0),.176,'ridge',8)
        if art.mid:
            n=round((w if i%2==0 else d)/(.334 if art.high else .947))
            for j in range(n):
                k=(j+.5)/n
                a,b=point(.003,k),point(1,k)
                if i%2:
                    b=point(1-abs(2*k-1),.5)
                else:
                    b=point(1,max(0,min(1,.5+(k-.5)*w/ridge)))
                tube(a,b,.053,'flute',5)
            if art.high:
                for t in range(1,18):tube(*line(t/18),.018,'ridge',4)
    tube(edge(0,1),edge(1,1),.217,'ridge',8)
    box((0,0,top-.178),(w,d,.358),'shell')

def feiyi():
    from shaolin import stage
    for m,c in [('marble','ede6d9'),('flute','dc7149'),('clay','ba4f31'),('ridge','913b29'),('bronze','ae713a'),('indigo','29495e'),('slateblue','49788c'),('deepblue','32596c'),('ochre','fbdfa6')]:
        material(m,c,.537 if 'blue' in m else .805)
    parts,walks=stage(1.039,-.827,30.86,15.851,21.156,24.891,16.439,2.37)
    heads=[[0,19.008,22.055,5.664,0,7.599]]
    for s in [-1,0,1]:
        x=s*21.129
        w,d,h=(18.337,27.231,19.441) if s else (23.935,32.214,23.562)
        with section_at(['中部挑高门厅 · 大玻璃与石框','东侧玻璃展厅','西侧玻璃展厅'][s],x,0):
            box((0,0,h*.5-.683),(w,d,h+1.366),'shell')
            box((0,0,-.041),(w+.316,d+.319,2.21),'plinth')
            box((0,0,h-.259),(w+.611,d+.726,.524),'marble')
            for side in range(4):
                if s and s*(2-side)<0 and side%2:continue
                if not s and side%2:continue
                f=Facade(side*pi/2,(d if side%2==0 else w)/2)
                width=(w if side%2==0 else d)
                if not s and side==0:
                    curtain(f,0,13.922,18.916,15.993,14,11,'slateblue','indigo')
                    curtain(f,0,3.203,16.42,4.322,12,3,'deepblue','rail')
                    f.block(0,.467,22.472,20.269,.639,.541,'brick')
                elif s and side==0:
                    curtain(f,0,10.117,15.682,15.01,12,10,'deepblue','indigo')
                    for j in range(2):
                        f.block((j-.5)*13.713,.522,10.107,.384,.528,15.202,'shell')
                else:
                    for j in range(4 if s else 5):
                        z=3.1+j*4.21
                        curtain(f,0,z,width-3.563,2.331,round(width/1.724),2,'sky','shell')
                if art.mid:
                    for k in [-1,1]:
                        f.block(k*(width*.5-.674),.239,h/2+.437,1.282,.578,h-.913,'marble')
                        if art.high:
                            for j in range(round(h/1.158)):
                                f.block(k*(width*.5-.673),.543,1.303+j*1.088,1.236,.066,.024,'concrete')
                    for z in (1.287,h-.842):f.block(0,.442,z,width+.291,.432,.328,'shell')
                    if side==0:
                        for j in range(7):
                            xx=(width-2)*(j/6-.5)
                            f.block(xx,.646,h-.692,.239,1.317,.448,'brick')
                            f.block(xx,.815,h-.488,.408,1.453,.235,'flute')
            hipped(w+1.918,d+2.074,h+.273,2.619 if s else 3.311,w*.47)
        parts.append([x,0,w+.323,d+.493,0,h+.392])
    segment('红瓦门廊 · 镜面排门和双层檐口')
    f=Facade(0,16.122)
    for s in [-1,1]:
        x=s*9.489
        f.block(x,3.548,3.406,1.012,1.077,4.876,'marble')
        for z,a,b,m in [(1.412,1.336,.831,'plinth'),(5.216,1.241,.317,'brick'),(5.513,1.722,.234,'ridge')]:
            f.block(x,3.548,z,a,a,b,m)
        parts.append([x,19.671,1.396,1.396,0,5.811])
    with section_at('小坡顶与脊瓦',0,-19.008):
        hipped(22.055,5.664,6.529,1.109,17.71)
    f.block(0,4.897,5.936,21.99,1.358,.74,'clay')
    f.block(0,5.602,5.552,22.013,.359,.183,'marble')
    f.block(0,5.752,5.973,13.221,.273,1.25,'board')
    art.lettering(f,'泉州非物质文化遗产馆',0,5.918,5.976,12.514,.906,'ochre')
    if art.high:
        for j in range(6):
            for s in [-1,1]:
                x=(j-2.5)*2.735+.19*s
                f.line((x,.704,2.11),(x,.704,3.624),.042,'bronze')
                for z in (2.124,3.608):f.line((x,.386,z),(x,.704,z),.037,'rail')
        for j in range(-6,7):f.block(j*1.321,2.688,6.192,.186,4.402,.127,'brick')

    segment('馆名景墙 · 砖格和花圃')
    for s in (-1,1):
        # Two lengths of freestanding screen leave the approach unobstructed.
        x=22.943*s;g=Facade(0,25.668)
        g.block(x,0,.075,16.86,.633,3.727,'marble')
        g.block(x,.062,-.673,17.337,.959,1.439,'concrete')
        g.block(x,0,1.967,17.225,.821,.179,'shell')
        parts.append([x,25.668,17.285,.96,0,2.074])
        g.block(x,-2.072,-.582,16.831,3.265,1.329,'plinth')
        g.block(x,-2.072,.128,16.412,2.995,.398,'deep')
        parts.append([x,23.606,16.831,3.265,0,.367])
        if s<0:
            art.lettering(g,'泉州非物质文化遗产馆',x,.332,.996,14.591,1.047,'brick')
        elif art.mid:
            for i in range(-4,5):
                u=x+i*1.693
                for k in range(4):
                    a=k*pi/2;b=a+pi/2
                    g.beam((u+.736*cos(a),.384,1+.718*sin(a)),(u+.736*cos(b),.384,1+.718*sin(b)),.092,'brick')
                g.ball(u,.399,1,.261,.083,.269,'bronze',9,5)
        if art.high:
            for j in range(23):
                u=x+15.317*(j/22-.5)
                g.ball(u,-2.022,.321+rng.uniform(-.188,.152),.724,1.342,rng.uniform(.468,.836),'leaf' if j%3 else 'deep',7,4)
    place_plan('arena-museum',parts,heads,walks)

swimorigin=[2367.4,-241.6]
swimtop=1.548

def lane_water(f,x0,v,z,length,width,lanes,starts=True):
    # The surface is opaque. The pool perimeter in the placement file
    # keeps the avatar on deck until swimming is implemented in the game.
    material('jade','29aaa9',.171,.11)
    material('glint','7ddad2',.283)
    material('wake','38b7b6',.263)
    material('bluegreen','1b818f',.286)
    f.block(x0,v,z-.313,length,width,.617,'jade')
    for s in [-1,1]:
        f.block(x0+s*(length/2+.094),v,z+.072,.189,width+.397,.133,'chalk')
        f.block(x0,v+s*(width/2+.094),z+.072,length,.188,.133,'chalk')
        if art.mid:
            f.block(x0,v+s*(width/2+.337),z+.119,length,.213,.03,'joint')
            f.block(x0+s*(length/2+.343),v,z+.119,.209,width,.029,'joint')
    pitch=width/lanes
    for j in range(lanes):
        y=v+(j+.5-lanes/2)*pitch
        f.block(x0,y,z+.008,length-3.424,.23,.023,'bluegreen')
        for s in [-1,1]:
            f.block(x0+s*(length/2-1.764),y,z+.009,.209,1.117,.024,'bluegreen')
            if not starts and s>0:continue
            x=x0+s*(length/2+.601)
            f.block(x,y,z+.429,.624,.631,.618,'shell')
            f.block(x,y,z+.747,.837,.821,.183,'navy')
            if art.high:
                f.block(x,y,z+.869,.753,.754,.084,'bluechair')
                f.line((x-s*.351,y-.225,z+.477),(x-s*.351,y+.225,z+.477),.029,'rail')
                for k in (-1,1):f.line((x-s*.361,y+k*.21,z+.479),(x-s*.407,y+k*.21,z+.792),.028,'rail')
                a=f.a+s*pi/2
                g=Facade(a,.321,0,*f(x,y,0)[:2])
                art.lettering(g,str(j+1),0,.014,z+.456,.377,.316,'navy')
        if j==0:continue
        y-=pitch/2
        paint=['sea','yellowchair','navy','chalk'][min(j,lanes-j)%4]
        for s in (-1,1):
            f.line((x0,y,z+.071),(x0+s*(length/2-4.781),y,z+.071),.075,paint,6)
            f.line((x0+s*(length/2-4.781),y,z+.071),(x0+s*length/2,y,z+.071),.077,'lane')
        if art.high:
            for i in range(round(length/.574)):
                x=length*((i+.5)/round(length/.574)-.5)
                f.line((x0+x-.055,y,z+.071),(x0+x+.055,y,z+.071),.086,'chalk' if i%5 else 'navy',5)
    if art.high:
        for j in range(int(length*width*.381)):
            x=x0+rng.uniform(-.47,.47)*length;y=v+rng.uniform(-.49,.49)*width
            a=rng.uniform(-.073,.073);l=rng.uniform(.166,.627)
            f.beam((x,y,z+.019),(x+l,y+a,z+.019),.025,rng.choice(['glint','wake','wake']))
        for s in (-1,1):
            for x in [-.34*length,.34*length]:
                for k in [-1,1]:
                    u=x0+x+k*.331
                    pts=[(u,v+s*(width*.5+.84),z+.15)]
                    pts+=[(u,v+s*(width*.5+.341+.499*cos(j*pi/9)),z+.532+.482*sin(j*pi/9)) for j in range(10)]
                    pts.append((u,v+s*(width*.5-.158),z-.016))
                    for p,q in zip(pts,pts[1:]):f.line(p,q,.031,'rail')

def pool():
    from shaolin import stage
    parts,walks=stage(swimtop,-.312,24.729,16.578,19.992,23.782,12.658,2.75)
    heads=[];f=Facade(0,0);z=swimtop
    segment('五十米标准池 · 泳道线、出发台与扶梯')
    f.block(0,-4.211,-.098,66.26,42.123,3.016,'concrete')
    parts.append([0,0,50.34,25.31,0,z+.14])
    f.block(0,-4.211,z-.112,66.327,42.148,.218,'lightstone')
    lane_water(f,0,0,z+.178,50,25,10)
    walks.append([0,-25.25,16.894,66.24,z,z])
    # Deck level at the coping, leaving the water 14 cm lower.
    for side in (-1,1):
        f.block(29.184*side,0,z+.152,7.889,25.402,.313,'paving')
        f.block(0,side*14.787,z+.152,66.312,4.181,.313,'paving')
        walks.append([side*29.184,-12.671,12.671,7.889,z+.312,z+.312])
        walks.append([0,side*14.787-2.102,side*14.787+2.102,66.312,z+.312,z+.312])
    if art.high:
        for i in range(-14,15):
            for side in [-1,1]:f.block(i*2.17,side*14.814,z+.312,.034,4.087,.015,'lightstone')
    segment('池岸围栏与入口')
    for s in [-1,1]:
        for g,x,l in ((Facade(s*pi/2,32.786),-4.041*s,41.188),(Facade(0,16.64),s*22.547,20.394)):
            for h in (.148,1.206):g.block(x,0,z+.301+h,l,.108,.103,'truss')
            for j in range(1+round(l/2.512)):
                g.block(x+l*(j/round(l/2.512)-.5),0,z+.931,.13,.16,1.358,'rail')
            if art.high:
                for j in range(round(l/.193)):g.block(x+l*((j+.5)/round(l/.193)-.5),0,z+.974,.036,.039,.994,'truss')
        parts.extend([[s*32.787,-4.038,.183,41.18,0,z+1.605],[s*22.547,16.646,20.398,.193,0,z+1.605]])
        f.block(s*8.087,18.699,z+2.123,.872,1.04,4.293,'shell')
        parts.append([s*8.087,18.699,.926,1.131,0,z+4.21])
    f.block(0,18.622,z+4.534,20.817,3.537,1.149,'navy')
    f.block(0,18.605,z+5.17,21.236,3.763,.174,'aqua')
    art.lettering(Facade(0,20.404),'吕振万游泳馆',0,.017,z+4.541,9.311,.856,'chalk')
    heads.append([0,18.622,20.967,3.573,0,z+5.245])

    segment('北侧看台 · 分色坐席与横向通道')
    parts.append([0,-20.892,62.169,8.751,0,z+5.081])
    for j in range(10):
        h=.775+.407*j;v=-17.339-.829*j
        f.block(0,v,z+h*.5,62.123,.834,h,'concrete')
        for k in range(6):
            x=(k-2.5)*10.277;m=('sky','bluechair','aqua','yellowchair')[(k+j//4)%4]
            if art.high:
                for i in range(17):chair(x+(i-8)*.534,-v,z+h,0,m)
            elif art.mid or j%2==0:f.block(x,v,z+h+.185,9.027,.49,.362,m)
    for sign in [-1,1]:
        for i in range(5):
            v=-23.722+i*9.588
            x=sign*31.479
            f.block(x,v,z+6.153,.534,.574,12.414,'shell')
            f.beam((x,v,z+9.236),(x-sign*2.818,v,z+13.441),.31,'rail')
            parts.append([x,v,.555,.598,0,z+12.423])
    segment('弧形钢网架 · 双层弦杆和折腹杆')
    # East-west span. Each inner rib includes a triangulated lower chord.
    def arch(x,v,delta=0):
        return f(x,v,z+12.178+4.366*(1-(x/32.662)**2)+delta)
    count=24 if art.mid else 12
    for i in range(8):
        a=-25.343+5.128*i;b=a+5.128
        rows=[[arch(-32.827+65.654*j/count,v) for j in range(count+1)] for v in [a,b]]
        m='rim' if i not in (2,5) else 'sky'
        panel(rows,m,True)
        panel([[pt-.167*ez for pt in row] for row in rows],'soffit')
        if art.mid:
            for j in range(count):
                x=-32.827+65.654*j/count;y=x+65.654/count
                tube(arch(x,a,-.181),arch(y,a,-.181),.118,'truss',6)
                tube(arch(x,a,-1.211),arch(y,a,-1.211),.098,'truss',6)
                r=arch((x+y)/2,a,-1.211)
                for h in (x,y):tube(r,arch(h,a,-.231),.058,'shell',5)
                if art.high:
                    tube(arch(x,a,-.222),arch(x,b,-.222),.082,'truss',6)
                    tube(arch(x,a,-1.215),arch(y,b,-.23),.047,'truss',5)
            if art.high and i%2==0:
                for j in range(7):
                    x=(j-3)*8.242
                    box(arch(x,a,-1.332),(1.924,.392,.163),'light')
        for sign in [-1,1]:
            x=sign*32.735
            f.block(x,.5*(a+b),z+11.968,.216,5.139,.689,'navy')
    for v in (-25.343,15.681):
        for j in range(count):
            x=-32.827+65.654*j/count;y=x+65.654/count
            tube(arch(x,v,-.183),arch(y,v,-.183),.329,'shell',7)
    heads.append([0,-4.805,65.637,41.061,0,z+16.833])
    place_plan('arena-pool',parts,heads,walks,swimorigin)

def training_pool():
    parts=[];heads=[];walks=[]
    z=swimtop+.303;f=Facade(0,0)
    segment('双池训练馆 · 池岸防滑砖')
    f.block(0,0,z-1.678,63.664,21.112,2.787,'concrete')
    f.block(0,0,z-.235,63.697,21.147,.181,'paving')
    f.block(0,0,z-.098,5,21.082,.198,'paving')
    for s in [-1,1]:
        f.block(s*29.682,0,z-.098,4.351,21.082,.198,'paving')
        f.block(0,s*8.398,z-.098,63.678,4.287,.198,'paving')
        parts.append([s*15,0,25.325,12.852,0,z+.593])
        with section_at(('西' if s<0 else '东')+'池 · 二十五米分道与池梯',s*15,0):
            lane_water(f,0,0,z-.137,25,12.5,5,False)
        # Short stairs reach the deck from each gable. Cross-slope walk
        # strips are independent so they can meet the underlying terrain.
        rise=1.883 if s<0 else 1.018
        for j in range(10):
            x=(32.015+j*.32)*s;h=z-(j+.5)*rise/10
            f.block(x,0,h-.327,.327,5.327,.641,'lightstone')
            walks.append([x,-2.671,2.671,.336,h,h])
    walks.append([0,-10.54,10.54,63.721,z,z])
    segment('临池柱列 · 连续采光长窗与门洞')
    for s in [-1,1]:
        g=Facade(s*pi/2,31.542)
        for k in [-1,1]:
            curtain(g,6.592*k,z+2.838,7.812,5.695,5,3,'sky','shell')
            parts.append([s*31.613,6.592*k,.781,7.85,0,z+6.162])
        g.block(0,.007,z+6.977,20.992,.543,2.342,'navy')
        curtain(g,0,z+7.087,19.938,1.49,13,1,'glasslit','truss')
        heads.append([s*31.619,0,.917,5.456,0,z+8.237])
        g=Facade(0 if s==1 else pi,10.147)
        for j in range(13):
            u=(j-6)*5.208
            g.block(u,.01,z+3.953,.421,.543,7.964,'shell')
            if art.mid:
                g.block(u,.232,z+1.556,.576,.377,3.138,'navy')
                g.beam((u,-.027,z+6.027),(u,-2.215,z+8.083),.271,'truss')
        g.block(0,.01,z+.391,62.531,.477,.799,'concrete')
        g.block(0,.019,z+7.637,63.651,.649,.72,'shell')
        curtain(g,0,z+5.703,62.114,3.087,48,2,'sky','truss')
        for j in range(3):g.block(0,0,z+1.003+j*.378,62.379,.09,.065,'rail')
        parts.append([0,s*10.107,63.651,.548,0,z+8.101])
    segment('锯齿天窗与悬挂照明')
    for j in range(4):
        v=-10.987+5.493*j
        rows=[[f(x,y,h) for x in [-32.551,32.551]] for y,h in [(v,z+9.328),(v+5.493,z+8.027)]]
        panel(rows,'rim' if j%2 else 'sea',True)
        panel([[p-.163*ez for p in q] for q in rows],'shell')
        f.block(0,v,z+8.601,65.095,.154,1.488,'glasslit')
        for k in range(13 if art.mid else 0):
            x=(k-6)*5.208
            f.beam((x,v,z+7.9),(x,v,z+9.274),.184,'shell')
            f.beam((x,v,z+9.368),(x,v+5.498,z+8.053),.119,'truss')
            f.beam((x,v,z+7.897),(x,v+5.498,z+7.897),.179,'truss')
            if art.high:
                f.beam((x,v,z+7.922),(x,v+2.751,z+8.618),.082,'truss')
                f.block(x,v+2.817,z+7.747,1.644,.296,.236,'light')
    heads.append([0,0,65.115,21.973,0,z+9.34])
    place_plan('arena-training',parts,heads,walks,swimorigin)

def service():
    segment('场馆服务楼 · 四层框架与屋顶女儿墙')
    w=33.539;d=14.146
    f=Facade(0,d/2)
    box((0,0,6.087),(w,d,13.584),'cream')
    box((0,0,.002),(w+.137,d+.21,1.191),'concrete')
    for j in range(4):
        z=3.499+j*3.12
        box((0,0,z),(w+.489,d+.426,.273),'shell')
        box((0,0,z+.179),(w+.259,d+.274,.083),'rim')
    box((0,0,12.981),(w+.094,d+.133,.399),'shell')
    box((0,0,13.178),(w-.559,d-.497,.043),'concrete')
    for x in (-11.882,11.882):
        box((x,2.967,13.576),(5.477,4.109,.822),'joint')
        if art.high:
            for i in range(3):
                lathe(x+(i-1)*1.698,3.152,[(13.979,.744),(14.072,.757)],'rail',13)
                lathe(x+(i-1)*1.698,3.152,[(14.072,.609),(14.087,.609)],'shadow',13)
                for k in range(4):box((x+(i-1)*1.698,3.152,14.107),(1.241,.038,.027),'truss',k*pi/4)
    segment('条窗、疏散梯采光与遮阳百叶')
    for a in (0,pi/2,pi,3*pi/2):
        end=a in (pi/2,3*pi/2)
        g=Facade(a,w/2 if end else d/2)
        for s in [-1,1]:
            for j in range(4):
                z=2.056+j*3.113
                length=3.221 if end else 11.393
                u=(4.058 if end else 9.581)*s
                curtain(g,u,z,length,1.745,3 if end else 9,2,'sky','shell')
                if art.mid:g.block(u,.381,z-.955,length+.476,.643,.201,'shell')
                if art.high and j==3:
                    for k in range(4):g.block(u,.549+.13*k,z+1.047,length+.365,.094,.091,'truss')
            if end:
                for j in range(4):g.block(s*(j+.5)*.425,.106,6.671,.214,.393,10.427,'rim')
            else:
                g.block(s*3.332,.241,6.598,.473,.854,12.724,'shell')
        if not end:
            curtain(g,0,8.204,6.038,8.981,5,8,'sky','navy')
            curtain(g,0,1.956,5.981,2.712,5,2,'glasslit','rail')
    segment('正门与引导牌')
    f.block(0,1.068,3.604,8.717,2.696,.614,'navy')
    f.block(0,1.068,3.954,8.948,2.789,.127,'shell')
    art.lettering(f,'泉州市体育场馆管理服务中心',0,2.433,3.618,8.156,.437,'light')
    for j in range(5):f.block(0,1.241+.142*j,.162-j*.089,7.629,2.63+.287*j,.812-.154*j,'lightstone')
    for s in (-1,1):
        f.block(s*3.526,1.935,1.893,.394,.449,2.824,'rail')
        f.block(s*3.526,1.935,.882,.522,.556,.75,'concrete')
        if art.mid:
            f.line((s*3.56,1.912,1.361),(s*3.56,3.922,.771),.073,'rail')
            for i in range(4):
                f.line((s*3.56,2.081+i*.557,.287-i*.166),(s*3.56,2.081+i*.557,1.292-i*.166),.039,'rail')
