"""Landmark components that keep the original public paths and terrain."""
from craft import *
import craft
import ornament as art
from oldtown import colours,rosace
from halls import hip,gable
from lanes import gallery

def parks(name,level):
    colours(level)
    if name=='donghu-pavilion':pavilion();return '东湖公园二公亭'
    if name=='dongshi-hall':ancestral();return '东石古街巷尾祠堂'
    if name=='cizao-kilns':dragonkilns();return '磁灶窑金交椅山窑址'
    if name=='cizao-gallery':canopy();return '磁灶窑遗址廊棚'
    raise ValueError(name)

def pavilion():
    segment('岸边石道与台座')
    box((0,0,.182),(4.5,18,.391),'grey')
    box((0,0,.248),(9.75,7.717,.491),'stone')
    box((0,0,.448),(9.886,7.787,.162),'pale')
    for s in [-1,1]:
        f=Facade(pi if s<0 else 0,0)
        for k in range(5):
            f.block(0,4.414+k*.974,.39,4.412,.963,.132,'stone')
            if art.high:
                for j in [-1,1]:f.block(j*2.108,4.416+k*.974,.444,.145,.936,.163,'grey')
        f.block(0,4.012,.421,4.455,.393,.143,'pale')
    if art.high:
        for k in range(9):
            for j in range(7):box(((k-4)*1.052,(j-3)*1.061,.53),(1.027,1.038,.041),'stone' if (j+k)%3 else 'pale')
    segment('石柱 · 柱础、雀替及双梁')
    for x in [-4.194,4.194]:
        for y in [-2.712,2.712]:art.column((x,y,.491),3.856,.215,True)
    for j in range(4):
        w=8.392 if j%2==0 else 5.431
        f=Facade(j*pi*.5,2.712 if not j%2 else 4.194)
        f.block(0,0,4.142,w+.819,.348,.317,'teak')
        f.block(0,0,3.834,w-.259,.184,.298,'blue')
        if art.mid:art.frieze(f,w-.347,3.819,.14)
        for s in [-1,1]:
            f.beam((s*w*.5,0,2.791),(s*(w*.5-1.105),0,4.105),.191,'wood')
            if art.mid:
                art.bracket(f,s*w*.5,3.954,.611)
                for k in range(7):
                    f.ball(s*(w*.5-.217-k*.12),.081,3.652-.521*math.exp(-k*.445),.139,.121,.132,'teak')
        for k in range(5 if not j%2 else 3):
            if art.mid:art.bracket(f,(k-(2 if not j%2 else 1))*1.361,4.07,.544)
    segment('靠水美人靠与栏杆')
    for a in [pi/2,-pi/2]:
        f=Facade(a,4.103)
        for z,d,t,col in [(1.039,.568,.152,'wood'),(1.487,.119,.085,'timber'),(1.821,.182,.123,'teak')]:
            f.block(0,(z-1.3)*.175,z,4.844,d,t,col)
        for i in range(11):
            x=(i-5)*.434
            f.beam((x,.016,.997),(x,.197,1.796),.078,'teak')
            if art.high:
                for s in [-1,1]:
                    f.beam((x,.098,1.347),(x+.196*s,.153,1.629),.047,'teak')
            if i%2==0:f.block(x,-.062,.767,.17,.327,.501,'grey')
    art.plaque(Facade(0,3.104),'二公亭',0,3.692,2.292,.928,'blue')
    segment('四角攒尖 · 灰瓦与起翘')
    box((0,0,4.442),(9.361,6.812,.214),'teak')
    for j in range(4):
        w,d=(10.479,8.413) if j%2==0 else (8.413,10.479)
        f=Facade(j*pi/2,0)
        def pt(t,q):
            u=t*w*.5*(1-.973*q)
            return f(u,d*.5*(1-.973*q),4.739+2.543*q*(.453+.547*q)+.668*t**6*(1-q)**2)
        n=32 if art.high else 14 if art.mid else 6
        m=10 if art.high else 5 if art.mid else 2
        rows=[[pt(2*i/n-1,k/m) for i in range(n+1)] for k in range(m+1)]
        bottom=[[p-.167*ez for p in row] for row in rows]
        panel(rows,'charcoal');panel(bottom,'wood',True);panel([bottom[0],rows[0]],'grey')
        for k in range(m):tube(rows[k][0],rows[k+1][0],.152,'dove',7)
        if art.mid:
            count=round(w/(.156 if art.high else .392))
            for i in range(count):
                t=2*(i+.5)/count-1
                for k in range(m):tube(pt(t,k/m),pt(t,(k+1)/m),.058,'grey',5,max(.013,.06*(1-k/m)),caps=False)
                p=pt(t,0);tube(p,p+f.n*.083,.081,'grey',8)
                if art.high:
                    tube(p+f.n*.084,p+f.n*.119,.056,'stone',8)
                    rod(p-ez*.202,pt(t,.367)-ez*.211,.073,'teak')
            tip=rows[0][0]
            tube(tip,tip+ez*.657+f.n*.16-f.t*.113,.127,'pale',7,.029)
    lathe(0,0,[(7.181,.364),(7.287,.321),(7.425,.164),(7.559,.242),(7.691,.206),(7.802,.096),(8.099,.023)],'bronze',14)

def fireclay():
    for k,c in [('kiln','9d5741'),('ash','716158'),('soil','967155'),('clay','b56d48'),('umberstone','786954'),('char','483d37'),('sandstone','aa9178'),('lead','5b7465'),('woodcoal','5a463e')]:
        material(k,c,.914,stone=('烧土',c,132,.596) if art.high and k in ['soil','kiln'] else None)

def hill(z):return (29-z)*13/56

def dragonkilns():
    fireclay()
    for i in range(4):
        origin=-22+i*14.5
        start=22-3*(i%2)
        end=[-17.6,-21.76,-18.3,-12.16][i]
        drift=[-1.92,2.44,-2.117,2.491][i]
        length=start-end
        angle=atan2(-drift,length)
        def point(t,x,h=0):
            v=start-t*length
            return V((origin+drift*t+x+.347*sin(t*pi*2+i),-v,hill(v)+h))
        def half(t):return 1.027+.336*sin(pi*t)**.971+.089*sin(t*21)
        def crest(t,s):return .634+.228*sin(t*13+i*3.71+s)+.419*sin(pi*t)+.17*cos(25*t+s)+(.618 if i==1 else .011)
        segment('窑址'+str(i+1)+' · 坡地窑床与火膛')
        n=round(length/.441) if art.high else 35 if art.mid else 15
        for k in range(n):
            t=k/n;u=(k+1)/n;m=(k+.5)/n
            a=half(t);b=half(u)
            # Up-facing baked floor and the battered retaining courses.
            craft.part.add([point(t,-a-.157,.103),point(t,a+.157,.103),point(u,b+.157,.103),point(u,-b-.157,.103)],[(0,1,2,3)],'ash' if m>.159 else 'char')
            for s in [-1,1]:
                gap=s==(-1 if i%2 else 1) and (.223<m<.259 or .512<m<.557 or .745<m<.791)
                c=.184 if gap else crest(t,s);d=.174 if gap else crest(u,s)
                pts=[point(t,a*s,.04),point(u,b*s,.04),point(u,(b+.072)*s,d),point(t,(a+.072)*s,c),point(t,(a+.556)*s,-.069),point(u,(b+.556)*s,-.069),point(u,(b+.457)*s,d),point(t,(a+.457)*s,c)]
                faces=[(0,3,2,1),(3,7,6,2),(4,5,6,7),(0,4,7,3),(1,2,6,5)]
                craft.part.add(pts,[tuple(reversed(r)) for r in faces] if s<0 else faces,'soil')
                if art.mid:
                    courses=max(1,round(c/(.169 if art.high else .331)))
                    for j in range(courses):
                        height=c/courses
                        h0=height*(j+.5)
                        a1=half(m)+.226+.06*(h0/max(c,.13))
                        p=point(m,s*a1,h0+.036)
                        if art.high:
                            p.x+=rng.uniform(-.052,.052)
                            p.y+=rng.uniform(-.046,.046)
                            p.z+=rng.uniform(-.021,.021)
                        paint=rng.choice(['clay','umberstone','ash','soil','kiln','kiln','kiln'])
                        if i==1 and j>3:paint='kiln'
                        box(p,(.473 if art.high else .555,length/n*.962,height*.956),paint,angle+rng.uniform(-.05,.05))
                    if art.high:
                        box(point(m,s*(a+.907),.109),(rng.uniform(.33,.577),length/n*.929,rng.uniform(.213,.341)),rng.choice(['sandstone','umberstone','ash']),angle)
                    if gap and art.high:
                        for j in range(5):
                            box(point(m,s*(a+.193+j*.527),.104),(.508,length/n*.971,.194),'sandstone',angle)
            if art.high:
                for j in range(5):
                    p=point(m,(j-2)*half(m)*.362,.089)
                    box(p,(half(m)*.343,length/n*.931,.117),rng.choice(['ash','soil','char','umberstone'] if m>.136 else ['char','woodcoal']),angle)
        if art.mid:
            for k in range(6):
                p=point(.062,k*.329-.891,.224)
                box(p,(.241,2.368,.272),'char',angle)
            for j in range(9):
                t=.083+j*.108
                box(point(t,0,.197),(1.916,.163,.191),'kiln',angle)
        segment('窑址'+str(i+1)+' · 局部残拱和窑门')
        spans=[[(.085,.143)],[(.102,.201),(.292,.422),(.613,.676),(.878,.931)],[(.33,.419),(.792,.848)],[(.244,.317)]][i]
        for lo,hi in spans:
            steps=int((hi-lo)*length/.39)+1 if art.high else 3
            n=17 if art.high else 9 if art.mid else 5
            def radial(t,j,r):
                phi=j*pi/n
                q=cos(phi)
                h=crest(t,1)*(.5+.5*q)+crest(t,-1)*(.5-.5*q)
                return point(t,q*(half(t)+r+.024),h+(1.03+r)*sin(phi))
            for k in range(steps):
                t0=lo+(hi-lo)*k/steps;t1=lo+(hi-lo)*(k+.989)/steps
                for j in range(n):
                    pts=[radial(t,m,r) for r in [.017,.316] for t,m in [(t0,j),(t0,j+.977),(t1,j+.977),(t1,j)]]
                    faces=[(0,1,2,3),(7,6,5,4),(0,4,5,1),(2,6,7,3),(1,5,6,2),(3,7,4,0)]
                    craft.part.add(pts,faces,rng.choice(['kiln','soil','kiln','clay']))
        if art.high:
            segment('窑址'+str(i+1)+' · 散落匣钵与陶片')
            for j in range(45):
                t=rng.uniform(.131,.883)
                p=point(t,rng.choice([-1,1])*rng.uniform(2.838,3.924),.019)
                if j%5==0:
                    lathe(p.x,p.y,[(p.z,.123),(p.z+.081,.193),(p.z+.196,.211),(p.z+.191,.173),(p.z+.069,.147)],'lead',8)
                else:
                    oval(p,(rng.uniform(.077,.184),.114,.046),rng.choice(['clay','lead','sandstone','ash']),5,3,rng.random()*pi)

def canopy():
    fireclay()
    segment('上窑路 · 踏步和防滑条')
    for i in range(64):
        z=22.31-i*.691
        y=hill(z)+.115
        box((0,-z,y),(2.937,.714,.342),'umberstone')
        if art.mid:
            box((0,-z,y+.167),(2.88,.677,.096),'sandstone')
            if art.high:
                for j in range(3):box((0,-z-.265+j*.047,y+.215),(2.811,.019,.014),'grey')
    for j in range(9):
        z=20-j*4.875;h=hill(z)
        segment('第'+str(j+1)+'跨 · 坡檐木架与栏杆')
        for s in [-1,1]:
            p=V((s*1.526,-z,h))
            box(p+ez*1.699,(.233,.231,3.567),'woodcoal')
            box(p+ez*.306,(.383,.397,.677),'grey')
            box(p+ez*.672,(.437,.446,.112),'stone')
            rod(p+ez*2.463,p+ez*3.199-ex*s*.733,.138,'teak')
            if art.mid:
                for t in [-1,1]:rod(p+ez*2.48,p+ez*(3.172+t*.186)+ey*.749*t,.121,'teak')
                for k in range(8):
                    offset=(k-3.5)*.604
                    a=p+ey*offset+ez*offset*13/56
                    rod(a+ez*.265,a+ez*1.329,.053,'wood')
                    if art.high:
                        for t in [-1,1]:rod(a+ez*.694,a+ey*t*.283+ez*1.074,.039,'teak')
                for k in [.367,.946,1.376]:
                    rod(p+ez*(k-.568)-ey*2.456,p+ez*(k+.568)+ey*2.456,.096,'timber')
        box((0,-z,h+3.268),(3.821,.218,.222),'teak')
        for side in [-1,1]:
            def corner(t,v):
                return V((t*side*2.073,-z+v,h+4.093-.635*t+v*13/56))
            roof=[corner(0,-2.431),corner(1,-2.431),corner(1,2.431),corner(0,2.431)]
            under=[p-ez*.157 for p in roof]
            faces=[(0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3)]
            craft.part.add(roof+under,[tuple(reversed(f)) for f in faces] if side<0 else faces,'roof')
            if art.mid:
                num=24 if art.high else 9
                for k in range(num):
                    v=4.875*((k+.5)/num-.5)
                    tube(corner(0,v),corner(1,v),.065,'tile',7 if art.high else 4)
                    if art.high:
                        rod(corner(0,v)-ez*.207,corner(1,v)-ez*.202,.073,'wood')
                        tube(corner(1,v),corner(1.047,v)-ez*.037,.086,'tile',8)
        tube((0,-z-2.483,h+3.567),(0,-z+2.483,h+4.737),.123,'ridge',9)

def ancestral():
    material('wall','a74634',.858,stone=('砖墙','a74634',79,.195) if art.high else None)
    segment('红砖祠堂 · 三开间正厅')
    box((0,0,.367),(15.965,8.936,.841),'stone')
    box((0,.664,3.361),(15.52,7.393,5.387),'wall')
    box((0,0,5.898),(15.979,8.641,.472),'timber')
    for a in [pi,pi*.5,-pi*.5]:
        back=a==pi
        f=Facade(a,4.369 if back else 7.776)
        x=0 if back else (.657 if a>0 else -.657)
        w=15.531 if back else 7.376
        f.block(x,0,1.003,w,.159,.822,'pale')
        f.block(x,.092,1.484,w,.21,.195,'grey')
        for k in range(3 if back else 1):
            u=x+(k-1)*4.544 if back else x
            f.block(u,.045,3.595,2.116,.114,1.933,'stone')
            f.block(u,.121,3.598,1.887,.133,1.579,'ink')
            if art.mid:
                for j in range(8):f.block(u+(j-3.5)*.216,.229,3.592,.068,.087,1.573,'grey')
                f.block(u,.227,3.654,1.933,.107,.086,'pale')
        if art.high:
            for j in range(28):
                z=1.675+j*.147
                f.block(x,.007,z,w,.039,.015,'mortar')
                for k in range(round(w/.561)):
                    f.block(x+(k+.34+.352*(j%2)-round(w/.561)*.5)*.561,.012,z+.075,.023,.05,.134,'mortar')
    segment('正面石柱与隔扇')
    f=Facade(0,3.121)
    for j in [-1,0,1]:
        x=j*4.529
        art.lattice(f,x,2.839,4.189,4.115,6)
        f.block(x,.149,4.969,4.213,.212,.204,'cream')
        if art.mid:
            for k in range(7):rosace(f,x+(k-3)*.538,.262,5.344,.213,'jade')
    f=Facade(0,4.071)
    for i in range(4):
        x=(i-1.5)*4.537
        art.column(f(x,0,.711),5.227,.232,True)
        if art.mid:
            art.bracket(f,x,5.307,.839)
            for j in [-1,1]:
                f.beam((x,0,4.398),(x+j*.757,0,5.536),.179,'wood')
                if art.high:
                    for k in range(7):
                        f.ball(x+j*(.133+k*.099),.067,4.877+.082*k,.103,.113,.143,'tile')
    f.block(0,0,5.681,15.611,.525,.386,'teak')
    if art.mid:
        art.frieze(f,14.833,5.58,.264)
        for j in [-1,1]:
            art.lantern(f,4.563*j,5.331,.813)
            for i in range(9):
                f.block(j*(2.467+i*.418),.001,1.438,.143,.112,1.174,'stone')
            f.block(j*4.174,.004,2.074,3.857,.196,.131,'pale')
    segment('橙瓦与彩瓷脊饰')
    gable(16.947,10.159,6.187,3.01,.741,True)
