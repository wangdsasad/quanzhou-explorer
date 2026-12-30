"""Jinjiang No. 2 sports centre. The venue shells use the built-in south
and north arena lots. Local frame is taken from their collision rectangles.
An independent outer shell wraps the larger arena over the glazed core."""
from craft import *
import ornament as art
from oldtown import colours
from harbours import place_plan
from railway import portals,curtain
from math import atan2,exp

def palette(level):
    colours(level)
    for k,c in [('chalk','eceeea'),('ivory','dadcd8'),('enamel','f4f4ef'),('pewter','a7afb0'),('brushed','717f81'),('clad','dce1df'),('glacier','c4cccd'),('rib','b8c1c0'),('opalwhite','fff2cf'),('iron','4e565c'),('slate','778688'),('shadow','3d4951'),('dusk','364652'),('teal','43646d'),('sky','7d9ba1'),('azure','5e7d86'),('rooflight','7998a0'),('cove','1d3645'),('titanium','929da1'),('deep','1f536a'),('pearl','eae9df'),('cement','afa99e'),('slab','c5c0b7'),('foam','e6e3d9'),('ashlar','99988f'),('lane','517f86'),('marker','2f5a85'),('silver','bfc4c7'),('clover','65914e'),('meadow','83a75c'),('lawn','76994c'),('olive','556d3b'),('fern','557941'),('edge','435d38'),('limestone','e4e0d5'),('teak','a16b4f'),('pine','375141')]:
        glass=k in ('sky','teal','azure','dusk','cove','rooflight')
        metal=k in ('brushed','titanium','silver','rib','iron','pewter')
        material(k,c,.224 if glass else .429 if metal else .762,.39 if glass or metal else .036,
                 stone=('晋东面材',c,398,.106) if k in ('slab','lawn') and art.high else None)

def sport(key,level):
    palette(level)
    if key=='arena':arena_shell(True);return '晋江第二体育中心体育馆'
    if key=='swim':arena_shell(False);return '晋江第二体育中心游泳馆'
    return additions(key)

def arena_shell(main):
    rx,ry,top,plaza=(75,97.5,41.22,6.518) if main else (63.811,78.913,29.882,7.038)
    n=192 if art.high else 96 if art.mid else 48
    def ring(a,r,z):
        return V((r*rx*cos(a),-r*ry*sin(a),z))
    def zone(u,v,z0,z1,mat,down=False):
        panel([[ring(t*tau/n,r,z) for t in range(n+1)] for r,z in [(u,z0),(v,z1)]],mat,not down)
    segment('石材基座 · 两层环廊与入口')
    zone(.957,.957,-2.38,.287,'ashlar')
    zone(.961,.841,.288,.312,'slab')
    zone(.857,.857,.246,plaza-.791,'shadow')
    zone(.857,.979,plaza-.864,plaza-.467,'cement')
    zone(.979,.979,plaza-.491,plaza-.087,'chalk')
    zone(.979,.826,plaza-.084,plaza+.01,'slab')
    dark=.842 if main else .899
    cornice=top*.747
    zone(dark,dark+.033,plaza-.019,cornice,'cove')
    zone(dark+.033,0.001,cornice,cornice+.44,'slate')
    for base,r,h in [(.312,.861,plaza-1.158),(plaza,dark+.003,6.111)]:
        m=72 if main else 60
        for i in range(m):
            a=(i+.5)*tau/m
            p=ring(tau*i/m,r,base)
            q=ring(tau*(i+1)/m,r,base)
            w=(q-p).length
            c=(p+q)*.5
            f=Facade(atan2(ry*cos(a),rx*sin(a)),0,base,c.x,c.y)
            f.block(0,0,h*.5,w+.019,.207,h,'teal' if (i+2)%3 else 'azure')
            entrance=i%(m//4) in (0,1,m//4-1,m//4-2)
            if art.mid:
                for k in range(4):
                    u=(k-1.5)*w/4
                    f.block(u,.121,h*.5,w/4-.033,.092,h-.083,['azure','teal','sky','dusk'][(i+2*k+i//5)%4])
                    f.block(u-w/8,.212,h*.5,.068,.182,h,'rib')
                for z in (h*.59,h*.924):f.block(0,.227,z,w,.211,.121,'brushed')
            if entrance:
                portals(f,0,w-.322,0,3 if w>6 else 2)
                f.block(0,1.663,4.215,w+.176,3.296,.449,'chalk')
                if art.mid:
                    f.block(0,3.315,4.011,w-.161,.176,.741,'deep')
                    if i%(m//4)==0 and base>5:
                        art.lettering(f,'体育馆' if main else '游泳馆',0,3.418,4.038,3.519,.594,'chalk')
                    if art.high:
                        for s in [-1,1]:
                            f.line((s*w*.31,.377,5.436),(s*w*.31,2.843,4.338),.042,'silver',6)
            if i%2==0:
                f.block(-w*.47,.629,h*.494,.497,.874,h,'glacier')
                if art.mid:
                    f.block(-w*.47,.647,.371,.686,.964,.779,'cement')
                    f.block(-w*.47,1.072,h-.954,.337,.153,.427,'pewter')
    if not main:
        segment('游泳馆 · 水平玻璃百叶与观景层')
        for i in range(n):
            a=i*tau/n;b=(i+1)*tau/n
            def over(t,k=0):return plaza+4.825+1.293*cos(t+.31)+.568*sin(3*t+.41)+k
            panel([[ring(u,.904,plaza),ring(u,.943,over(u,.49))] for u in [a,b]],'azure' if i%6 else 'rooflight')
            if art.mid:
                rod(ring(a,.91,plaza),ring(a,.953,over(a,.512)),.14,'silver')
                for h in [0,-.426,-.813]:
                    rod(ring(a,.953,over(a,h)),ring(b,.953,over(b,h)),.151 if not h else .076,'chalk')
                if art.high:
                    for j in range(3):
                        rod(ring(a,.947,over(a,-.067*j-1.12)),ring(b,.947,over(b,-.067*j-1.12)),.052,'titanium')
        for s in [-1,1]:
            g=Facade(0 if s>0 else pi,71.658)
            for i in range(-1,2):
                portals(g,6.469*i,5.974,plaza,2)
                g.block(6.469*i,1.943,plaza+4.092,6.487,4.393,.428,'pearl')
                if art.mid:g.block(6.469*i,4.135,plaza+3.911,6.471,.159,.293,'silver')
            g.block(0,4.304,plaza+4.082,11.434,.36,1.426,'deep')
            art.lettering(g,'游泳馆',0,4.492,plaza+4.11,4.661,1.076,'chalk')
    segment('支撑椭圆肋与藏在外壳里的疏散环道' if main else '玻璃幕墙内衬与层间挑板')
    for j in range(3 if main else 1):
        z=plaza+4.922+j*4.56
        r=dark+.086-.011*j if main else .934
        zone(dark-.01,r,z-.379,z-.574,'slate')
        zone(r,r,z-.574,z-.014,'silver')
        zone(r,dark-.01,z-.011,z,'cement')
        if art.mid:
            zone(r-.011,r-.011,z+.057,z+.959,'azure')
            zone(r-.009,r-.009,z+.981,z+1.088,'pewter')
    if art.mid and main:
        for j in range(72):
            a=j*tau/72
            rod(ring(a,dark+.012,plaza+4.241),ring(a,.945,top*.714),.239,'silver')
            if art.high:
                rod(ring(a,dark+.032,plaza+5.773),ring(a+tau/72,.945,top*.705),.155,'pewter')
                rod(ring(a+tau/72,dark+.032,plaza+5.773),ring(a,.945,top*.705),.155,'pewter')

    segment('渐变悬挑壳体 · 起伏檐线、玻璃带与铝复合板')
    def relief(a):
        return (cos(2*a-.286)*2.678+1.33*sin(3*a+.761)+.901*cos(a))*(1 if main else .634)
    def skin(a,t,d=0):
        base=plaza+6.982+relief(a) if main else plaza+4.825+1.293*cos(a+.31)+.568*sin(3*a+.41)
        high=top-(6.027 if main else 4.879)+.34*relief(a-.319)
        r=.939+.062*sin(t*pi*.904+.147)-.053*t**4
        z=base+(high-base)*t
        return ring(a,r+d,z)
    # The silver outer skin is independent of the glass substructure.
    rows=14 if art.high else 8 if art.mid else 4
    for j in range(rows):
        t0=j/rows;t1=(j+1)/rows
        panel([[skin(tau*i/n,t,-.0043) for i in range(n+1)] for t in [t0,t1]],'teal' if j<rows*.39 else 'brushed',True)
        for k in range(n):
            a=(k+.5)*tau/n
            mask=.41+.22*cos(2*a+.8)+.076*cos(5*a)
            if not main:mask=.458+.277*sin(a+.338)+.077*cos(2*a)
            val=(t0+t1)*.5
            sky=val<mask and j>0
            ca=(k+.016)*tau/n
            cb=(k+.984)*tau/n
            left=t0+.018/rows;right=t1-.018/rows
            colour=['ivory','glacier','chalk','ivory','enamel','clad'][(2*j+k//3+k)%6]
            if sky:colour=['sky','azure','teal','azure','rooflight'][(j*3+k//2)%5]
            if not art.mid:colour='azure' if sky else 'ivory'
            panel([[skin(a,t) for a in [ca,cb]] for t in [left,right]],colour,True)
            if art.mid and (j==0 or j==rows-1 or sky and j%2==0):
                rod(skin(ca,left,.001),skin(cb,left,.001),.112 if not sky else .062,'chalk' if not sky else 'rib')
            if art.high and sky:
                rod(skin(cb,left,.0009),skin(cb,right,.0009),.089,'silver')
                for q in [0,1]:
                    v=t0+(.24+q*.5)/rows
                    panel([[skin(a,t,d) for a in [ca,cb]] for t,d in [(v,.0006),(v+.076/rows,.0043)]],'silver',True)
            if art.high and not sky and j%2==1 and j<11:
                for s in range(3 if main else 2):
                    a=ca+(cb-ca)*(.217+.284*s)
                    p=skin(a,val,.00083)
                    rod(p-ez*.076,p+ez*.076,.101,'pewter')
    for j in range(2):
        panel([[skin(tau*i/n,j,r) for i in range(n+1)] for r in [-.041,0]],'pewter',j==0)
    segment('卷边银白屋顶 · 螺旋状装饰环')
    layers=23 if art.high else 12 if art.mid else 6
    def cap(a,t):
        edge=skin(a,1)
        b=t*pi*.5
        ratio=cos(b)
        return V((edge.x*ratio+2.67*(1-ratio),edge.y*ratio-3.803*(1-ratio),edge.z+(top-.083-edge.z)*sin(b)**.793))
    for j in range(layers):
        t0=j/layers;t1=(j+1)/layers
        panel([[cap(i*tau/n,t) for i in range(n+1)] for t in [t0,t1]],'chalk' if j%3 else 'ivory',True)
        if art.mid:
            if j%2==0 or j==layers-1:
                for i in range(n):
                    p=cap(i*tau/n,t0)+ez*.064
                    q=cap((i+1)*tau/n,t0)+ez*.064
                    rod(p,q,.088 if j else .19,'glacier')
            for i in range(0,n,3 if art.high else 4):
                p=cap(i*tau/n+t0*.28,t0)+ez*.036
                q=cap(i*tau/n+t1*.28,t1)+ez*.036
                rod(p,q,.079,'clad')
    lathe(2.67,-3.803,[(top-.374,1.556),(top,1.556)],'pearl',24)
    if art.mid:
        segment('外壳下沿 · 金属收边与灯珠')
        for k in range(n):
            a=k*tau/n;b=(k+1)*tau/n
            rod(skin(a,0),skin(b,0),.284,'pearl')
            if art.high:
                c=(a+b)/2
                rod(skin(c,.021,.003),skin(c,.031,.003),.154,'opalwhite')
            if k%(n//24)==0:
                rod(ring(a,dark+.018,plaza+.023),skin(a,0,-.023),.32,'glacier')

site=[4742.98,8209.05]

def additions(key):
    if key in ('hall1','hall2','hall3'):
        j=int(key[-1])
        training(j)
        return '晋江二体'+['综合训练馆','大众健身馆','小型展厅'][j-1]
    return landscape(key)

def training(j):
    # Occupy the western strip, keeping clear of Xiefang Avenue. The
    # basements don't change the terrain or the existing ground collision.
    w,d,peak,door,phrase=[
        (106.6,78.8,17.381,6.504,'综合训练馆'),
        (92.7,74.5,15.216,6.504,'大众健身馆'),
        (76.7,72.1,10.139,.301,'展览厅')][j-1]
    f=Facade(0,0)
    a=w/2;b=d/2
    parts=[[0,0,w-.179,d-.221,0,peak*.74]]
    heads=[[0,0,w+4.554,d+4.329,0,peak]]
    segment('变截面种植屋盖 · 双向连续弧坡')
    def z(x,v):
        u=x/(a+2);r=v/(b+2)
        h=peak+[-1.682,-1.361,-.865][j-1]
        return h+(.871*cos(pi*u+.38*j)+.722*sin(2*u-.62*j))*(1 if j!=3 else .63)-(.582+1.162*(1-r)*.5)*r*r+.576*r*u
    def cof(u,r):
        return (u*(a+2.224)+1.172*(1-u**4)*r,r*(b+2.335)+1.298*cos(u*3.141+.414*j))
    def pt(u,r,l=0):
        x,v=cof(u,r)
        return f(x,v,z(x,v)+l)
    n,m=(48,34) if art.high else (24,18) if art.mid else (12,10)
    for i in range(m):
        r=2*i/m-1
        panel([[pt(2*k/n-1,v) for k in range(n+1)] for v in (r,r+2/m)],['lawn','clover','lawn','meadow','lawn','clover'][i%6],True)
    panel([[pt(2*k/n-1,2*i/m-1,-.719) for k in range(n+1)] for i in range(m+1)],'limestone')
    if art.mid:
        segment('屋顶 · 排水槽与检修踏板')
        for s in (-1,1):
            for i in range(n):
                p=2*i/n-1;q=p+2/n
                for v,h,mat in [(.915,.079,'ashlar'),(.952,.139,'silver'),(.978,.217,'chalk')]:
                    rod(pt(p,v*s,.028),pt(q,v*s,.028),h,mat)
        for u in [-.643,.629] if j==1 else [-.445,.438] if j==2 else [0]:
            for k in range(22):
                r=(k-10.5)*.0731
                panel([[pt(t,v,.049) for t in [u-.016,u+.016]] for v in [r-.034,r+.034]],'slab',True)
        if art.high:
            for k in range(147 if j!=3 else 78):
                u=rng.uniform(-.931,.931);v=rng.uniform(-.857,.857)
                if abs(v)<.31:continue
                p=pt(u,v,.01)
                oval(p,(rng.uniform(.22,.674),.367,.206),rng.choice(['olive','clover','fern','meadow']),6,3)
    segment('檐口 · 白色反挑边缘与密排金属椽头')
    for side in (-1,1):
        for long in (True,False):
            count=n if long else m
            def rim(t,h,out=0):
                return pt(t,side*(1+out/b),h) if long else pt(side*(1+out/a),t,h)
            for i in range(count):
                u=2*i/count-1;v=u+2/count
                panel([[rim(t,-.731),rim(t,.088)] for t in (u,v)],'ivory',(side>0)^long)
                for h,r,c,extension in [(-.736,.144,'titanium',.105),(-.198,.238,'chalk',.242),(.143,.197,'enamel',.498)]:
                    rod(rim(u,h,extension),rim(v,h,extension),r,c)
                panel([[rim(t,-.153,.057),rim(t,.16,.527)] for t in (u,v)],'chalk',(side>0)^long)
                if art.mid:
                    cnt=5 if art.high else 2
                    for k in range(cnt):
                        t=u+(v-u)*k/cnt
                        rod(rim(t,-.806,-2.14),rim(t,-.643,.321),.127,'enamel')
                        if art.high:rod(rim(t,-.637,.343),rim(t,-.303,.411),.125,'pewter')
    segment('框架 · 玻璃幕墙与隐藏竖肋')
    for k in range(4):
        width=w if k%2==0 else d
        depth=d if k%2==0 else w
        g=Facade(k*pi*.5,depth*.5)
        count=round(width/2.063)
        for i in range(count):
            u=((i+.5)/count-.5)*width
            point=g(u,0,0)
            h=z(point.x,-point.y)-.468
            face=width/count
            col=['dusk','teal','sky','azure','teal','azure'][(i+k*2)%6]
            if k==2 and j==1:col='shadow'
            g.block(u,-.283,(h-1.1)*.5,face+.009,.517,h+1.1,col)
            if art.mid:
                g.block(u-face*.5,.05,h*.471,.081,.219,h*1.071,'rib')
                m2=5 if j!=3 else 3
                for r in range(m2):
                    t=(r+.41)*h/m2
                    g.block(u,.053,t,face,.16,.081,'brushed')
                    if art.high:
                        g.block(u-face*.496,.173,t+.358,.098,.104,.124,'pewter')
                if i%3==0:g.block(u-face*.5,.342,h*.474,.248,.394,h*1.086,'clad')
        g.block(0,.053,-.44,width+.214,.517,2.173,'cement')
        if k%2:
            g.block(0,.198,3.114,width,.333,.417,'chalk')
            if j!=3:g.block(0,.24,6.414,width,.42,.471,'chalk')
        if k==2:
            for u in [-.314*width,0,.314*width]:
                g.block(u,.122,2.73,width*.182,.517,5.416,'cove')
                for s in [-1,1]:
                    g.block(u+s*.042*width,.427,2.306,width*.082,.13,4.212,'titanium')
                    if art.mid:
                        for r in range(8):g.block(u+s*.042*width,.513,.512+.513*r,width*.082,.079,.039,'brushed')
        if k==0:
            seg=[0,1,-1] if j==1 else [-1,1]
            for index in seg:
                u=index*(w*.26 if j==1 else w*.184)
                portals(g,u,9.273,door,4)
                g.block(u,1.68,door+4.203,10.621,3.635,.508,'chalk')
                g.block(u,3.41,door+4.055,8.39,.314,1.199,'deep')
                art.lettering(g,phrase,u,3.591,door+4.082,5.214,.797,'pearl')
                if art.mid:
                    for p in [-1,1]:
                        g.line((u+p*3.72,.327,door+5.629),(u+p*3.72,3.146,door+4.317),.064,'pewter')
                        g.block(u+p*2.636,2.351,door+3.863,.919,.342,.14,'opalwhite')
    place_plan('jjsport-hall'+str(j),parts,heads,[],site)

def landscape(key):
    if key=='podium':promenade();return '晋江二体三馆步行平台'
    return forecourt(key)

def promenade():
    # Coordinates run north -> south relative to the middle of this asset.
    # Each row records centreline z (world minus the arena), west and east.
    f=Facade(0,0)
    h=6.476
    parts=[];heads=[];walks=[]
    nodes=[(-360,-38,33),(-352,-69,61),(-328,-94,85),(-281,-111,98),(-246,-104,102),(-205,-114,114),(-173,-127.24,126),(-147,-127.24,132),(-119,-127.24,146),(-94,-127.24,129),(-64,-127.24,121),(-59,-129.48,119),(-24,-129.48,127),(2,-129.48,130),(32,-129.48,128),(49,-112.5,126),(88,-112.5,113),(115,-105.4,96),(133,-96.3,84),(143,-85.2,75)]
    segment('三馆平台 · 弧边石材铺地与幕墙基座')
    def surface(z,a,b):
        v=z+110
        return [f(a,v,h),f(b,v,h)]
    for i,((z,a,b),(z2,c,d)) in enumerate(zip(nodes,nodes[1:])):
        v=z+110;v2=z2+110
        length=v2-v
        middle=(a+b+c+d)*.25;span=(b-a+d-c)*.5
        def mix(x,y,t):return x*(1-t)+y*t
        def pos(t,s,dy=0):
            return f(mix(mix(a,c,t),mix(b,d,t),s),mix(v,v2,t),h+dy)
        for dh,col in [(0,'slab'),(-8.382,'ashlar')]:
            panel([[pos(t,u,dh) for u in (0,1)] for t in (0,1)],col,dh==0)
        count=max(1,round(length/2.379)) if art.high else max(1,round(length/6.4)) if art.mid else 1
        # Trapezoidal edges have slightly different widths. Use narrow floor
        # intervals so that their outer borders stay below the railing.
        for k in range(count):
            t=(k+.5)/count
            left=mix(a,c,t);right=mix(b,d,t)
            walks.append([(left+right)/2,mix(v,v2,k/count),mix(v,v2,(k+1)/count),right-left+.126,h,h])
            if art.mid:
                t0=k/count
                rod(pos(t0,0,.002),pos(t0,1,.002),.041,'cement')
        if art.high:
            for j in range(1,46):
                rod(pos(0,j/46,.009),pos(1,j/46,.009),.032,'cement')
        for side in (0,1):
            # West side against the training centre has level-access doors.
            walled=side==1 or (z<-173 or z>=32)
            for l,r,mat in [(-.38,.024,'chalk'),(-.966,-.38,'cement'),(-8.471,-.966,'shadow')]:
                panel([[pos(t,side,dy) for dy in [l,r]] for t in [0,1]],mat,side==0)
            if walled:
                x1=a if side==0 else b;x2=c if side==0 else d
                dx=x2-x1
                dist=(dx*dx+length*length)**.5
                angle=atan2(length,dx)
                parts.append([(x1+x2)/2,(v+v2)/2,dist,.481,angle,h+1.181])
                for dh,sz,mat in [(-.472,.329,'pearl'),(.122,.278,'limestone'),(1.192,.114,'silver')]:
                    rod(pos(0,side,dh),pos(1,side,dh),sz,mat)
                panel([[pos(t,side,dh) for dh in [.206,1.071]] for t in [0,1]],'sky',side==0)
                units=max(1,round(dist/2.419))
                for p in range(units):
                    t=p/units;s=(p+1)/units
                    if art.mid:
                        rod(pos(t,side,-.039),pos(t,side,1.25),.092,'brushed')
                        if p%3==0:
                            rod(pos(t,side,-8.012),pos(t,side,-.631),.538,'ivory')
                        if art.high:
                            rod(pos(t,side,-6.439),pos(t,side,-.929),.095,'silver')
                            for dh in [-4.139,-2.113]:rod(pos(t,side,dh),pos(s,side,dh),.082,'brushed')
        if art.mid:
            for side in (0,1):
                for offset,col,r in [(2.36,'ashlar',.372),(3.488,'limestone',.241),(4.064,'chalk',.144)]:
                    u=offset if not side else -offset
                    rod(pos(0,side,.012)+ex*u,pos(1,side,.012)+ex*u,r*.231,col)
        heads.append([middle,(v+v2)/2,span,length,0,h-.072])
    segment('南北宽阶 · 观众集散与栏杆')
    for north in (True,False):
        z,a,b=nodes[0] if north else nodes[-1]
        q=-1 if north else 1;v=z+110
        x=(a+b)*.5;width=41.374 if north else 67.742
        base=-.604 if north else .276
        run=23.672 if north else 22.613
        f.block(x,v-q*.241,h*.5-.934,b-a,.528,h+1.792,'cement')
        for sign in (-1,1):
            w=(b-a-width)*.5
            u=x+sign*(width+w)*.5
            f.block(u,v+.211*q,2.196,w,.498,8.431,'ashlar')
            f.block(u,v+.251*q,h+.409,w,.528,.994,'slab')
            f.block(u,v+.22*q,h+.923,w,.746,.112,'pearl')
            parts.append([u,v,w,.589,0,h+.929])
        n=42 if north else 39
        def prog(t):return run*(.856*t+.072*(t>=1/3)+.072*(t>=2/3))
        for i in range(n):
            t=i/n;t2=(i+1)/n
            y=h+(base-h)*t2
            depth=prog(t2)-prog(t)
            vv=v+q*(prog(t2)+prog(t))*.5
            f.block(x,vv,(y-1.382)*.5,width,depth+.034,y+1.356,'cement')
            f.block(x,vv,y-.058,width+.053,depth+.03,.118,'slab' if i%13 else 'limestone')
            if art.high:
                for k in range(-6,7):
                    f.block(x+k*width/13,vv,y-.009,.029,depth+.003,.026,'ashlar')
            if north:walks.append([x,v-prog(t2),v-prog(t),width,y,h+(base-h)*t])
            else:walks.append([x,v+prog(t),v+prog(t2),width,h+(base-h)*t,y])
        div=6 if north else 10
        for i in range(div+1):
            u=x+width*(i/div-.5)
            parts.append([u,v+q*run*.5,.147,run,0,h+.877])
            for k in range(3):
                t=k/3;t2=(k+1)/3
                for rise in [.346,.989]:
                    f.line((u,v+q*prog(t),h+(base-h)*t+rise),(u,v+q*prog(t2),h+(base-h)*t2+rise),.049,'brushed',7)
                for p in range(5):
                    g=t+p/15
                    f.block(u,v+q*prog(g),h+(base-h)*g+.353,.096,.103,1.375,'pewter')
    place_plan('jjsport-podium',parts,heads,walks,site)

def forecourt(key):
    if key=='theatre':terraces();return '晋江二体露天小剧场'
    return sports_court(key)

def terraces():
    # The venue is recessed relative to the surrounding seating. This
    # version builds the fan outwards to avoid digging into game terrain.
    f=Facade(0,0)
    floor=.674
    parts=[];heads=[];walks=[]
    segment('小剧场 · 木台、条形灯与两侧台阶')
    f.block(0,-2.799,.212,22.896,9.434,2.215,'cement')
    f.block(0,-2.794,1.284,22.933,9.483,.206,'teak')
    walks.append([0,-7.553,1.966,22.961,1.387,1.387])
    for k in range(-29,30):
        if art.mid:f.block(k*.383,-2.789,1.381,.024,9.391,.022,'brushed')
    for i in range(5):
        h=1.381-(i+.921)*.143
        f.block(0,2.238+i*.554,h-.45,21.442,.578,.913,'slab')
        if art.mid:f.block(0,2.486+i*.554,h-.065,21.438,.096,.117,'limestone')
    f.block(0,8.414,floor-.557,27.26,8.142,1.106,'slab')
    walks.extend([[0,1.929,4.711,21.452,1.387,floor],[0,4.684,12.481,27.257,floor,floor]])
    for s in [-1,1]:
        u=s*12.371
        f.block(u,-3.478,.986,1.857,8.221,3.227,'limestone')
        f.block(u,-3.476,2.649,1.934,8.313,.146,'chalk')
        parts.append([u,-3.476,1.834,8.177,0,2.707])
        f.block(u,-1.996,4.069,.537,.537,7.482,'brushed')
        f.block(u,-1.996,7.72,1.219,1.116,.617,'iron')
        for i in range(4):
            x=u+(-.34 if i%2 else .34)
            f.line((x,-1.521,7.53+(i//2)*.379),(x,-1.237,7.424+(i//2)*.379),.17,'opalwhite',10)
        for i in range(4):
            f.block(u,-.841,2.774+i*.586,.869,.538,.536,'shadow')
            if art.mid:f.line((u,-.591,2.774+i*.586),(u,-.502,2.774+i*.586),.204,'iron',10)
    segment('扇面坐阶 · 石座板、木条与分区过道')
    def pos(a,r,h):return f(r*sin(a),r*cos(a),h)
    rows=11
    for i in range(rows):
        r=12.528+i*1.538
        h=floor+(i+1)*.351
        for s in (-1,1):
            low=2.334/r
            for left,right in [(low,.692),(.79,1.157)]:
                count=round((right-left)*r/1.785) if art.mid else 3
                for k in range(count):
                    a=s*(left+(right-left)*k/count)
                    b=s*(left+(right-left)*(k+1)/count)
                    for y,z,t,w,c in [(r,h,r+1.542,h,'slab'),(r,h-.416,r,h,'cement'),(r+1.542,h,r+1.542,-.616,'ashlar')]:
                        panel([[pos(l,y,z),pos(l,t,w)] for l in (a,b)],c,s<0)
                    if art.mid:
                        for j in range(4):
                            rr=r+.162+j*.149
                            rod(pos(a,rr,h+.063),pos(b,rr,h+.063),.127,'teak')
                            if j==0 and art.high:
                                for offset in [.183,.817]:
                                    t=a+offset*(b-a)
                                    rod(pos(t,rr,h+.11),pos(t,rr,h+.139),.052,'silver')
                    if i in [1,5,10]:
                        t=(a+b)*.5
                        parts.append([(r+.712)*sin(t),(r+.712)*cos(t),(r+.712)*abs(a-b)+.141,1.414,-t,h+.127])
                for ang in (s*left,s*right):
                    panel([[pos(ang,t,j) for t in [r,r+1.542]] for j in [-.782,h]],'cement',ang==s*left)
            for k in range(2):
                y=r+k*.769
                t=.741*s
                f0=Facade(t*-1,0,x=(y+.388)*sin(t),y=-(y+.388)*cos(t))
                f0.block(0,0,(h-1.031)*.5-(1-k)*.175,y*.107,.801,h+1.021,'limestone')
        for j in range(2):
            y=r+.769*j
            t=h-.177*(1-j)
            f.block(0,y+.381,(t-.993)*.5,4.767,.789,t+.986,'limestone')
        walks.append([0,r-.049,r+1.537,4.711,h-.351,h])
    segment('上层观众道 · 护栏及后方落地台阶')
    h=floor+rows*.351
    r=12.528+rows*1.538
    for s in [-1,1]:
        for i in range(16):
            a=s*(.081+1.076*i/16);b=a+s*1.076/16
            panel([[pos(t,y,h) for y in [r,r+1.979]] for t in [a,b]],'slab',s<0)
            panel([[pos(t,r+1.979,dh) for dh in [h,-.72]] for t in [a,b]],'cement',s<0)
            for dh in [.091,.521,1.071]:
                rod(pos(a,r+1.894,h+dh),pos(b,r+1.894,h+dh),.09,'silver')
            rod(pos(a,r+1.894,h),pos(a,r+1.894,h+1.119),.111,'brushed')
    f.block(0,r+.948,h*.5-.256,5.002,2.062,h+.51,'cement')
    walks.append([0,r-.153,r+1.997,4.79,h,h])
    for k in range(25):
        top=h-(h-.26)*(k+.695)/25
        f.block(0,r+2.221+k*.488,(top-.616)*.5,4.926,.491,top+.618,'slab')
    walks.append([0,r+1.976,r+14.22,4.913,h,.26])
    for s in [-1,1]:
        f.line((s*2.32,r+1.946,h+1.087),(s*2.32,r+14.23,1.346),.067,'silver',8)
        for i in range(9):
            t=i/8
            f.block(s*2.32,r+1.943+t*12.298,h+.462-t*(h-.26),.089,.112,1.235,'brushed')
    place_plan('jjsport-theatre',parts,heads,walks,site)

def sports_court(key):
    if key!='basket':return athletes(key)
    for k,t in [('hoop','d45c39'),('skyline','538e9f'),('linewhite','f8f9f2'),('orange','b66243'),('paint','2f596d'),('nylon','dbdcd3')]:material(k,t,.732)
    f=Facade(0,0)
    parts=[];heads=[];walks=[]
    def arc(x,z,y,r,alpha,beta,col,w=.054):
        count=int((beta-alpha)*r*(2.13 if art.high else 1.2 if art.mid else .664))+6
        def at(i):
            a=alpha+i*(beta-alpha)/count
            return f(x+r*cos(a),z+r*sin(a),y)
        for j in range(count):rod(at(j),at(j+1),w,col)
    h=.429
    segment('南侧球场 · 双排铺地和环形慢行带')
    f.block(0,0,-.381,108.353,85.733,1.389,'slab')
    walks.append([0,-42.831,42.868,108.332,.311,.311])
    walks.extend([[0,42.86,46.083,108.313,.311,-.122],[0,-45.614,-42.826,108.32,.083,.311]])
    for s in (-1,1):
        for i in range(3):
            v=(43.391+i)*s
            f.block(0,v,.211-i*.133,108.311,1.041,.218,'limestone')
    for i in range(7):
        x=(i-1.5)*24.513 if i<4 else (i-5)*24.513
        v=20.316 if i<4 else -20.316
        segment('室外篮球公园 · 第'+str(i+1)+'场')
        f.block(x,v,h-.084,20.358,34.584,.162,'paint')
        f.block(x,v,h-.027,14.996,27.981,.052,'skyline' if i%3!=1 else 'lane')
        walks.append([x,v-17.27,v+17.27,20.337,h,h])
        f.block(x,v,h+.013,15.118,.052,.032,'linewhite')
        arc(x,v,h+.016,1.799,0,tau,'linewhite')
        for s in (-1,1):
            f.block(x+s*7.506,v,h+.016,.054,28.09,.034,'linewhite')
            f.block(x,v+s*14,h+.016,15.039,.055,.037,'linewhite')
            f.block(x,v+s*11.092,h+.009,4.876,5.772,.022,'orange' if not i%2 else 'paint')
            for q in (-1,1):
                f.block(x+q*2.458,v+11.067*s,h+.026,.058,5.861,.037,'linewhite')
                f.block(x+q*6.602,v+12.481*s,h+.021,.056,3.016,.037,'linewhite')
                if art.mid:
                    for k in range(4):
                        f.block(x+q*2.636,v+(9.073+k*1.128)*s,h+.024,.33,.07,.039,'linewhite')
            f.block(x,v+8.185*s,h+.025,4.937,.053,.038,'linewhite')
            arc(x,v+8.198*s,h+.036,1.802,0,tau,'linewhite')
            arc(x,v+12.424*s,h+.029,6.75,(-pi+.211 if s==1 else .211),(-.211 if s==1 else pi-.211),'linewhite')
            if art.mid:arc(x,v+12.422*s,h+.044,1.252,(-pi if s==1 else 0),(0 if s==1 else pi),'linewhite')
            zp=v+15.664*s
            parts.append([x,zp,.91,.965,0,h+3.419])
            f.block(x,zp,h+1.243,.412,.443,2.458,'marker')
            f.block(x,zp,h+.139,1.162,1.123,.271,'deep')
            f.block(x,zp-.107*s,h+1.019,.581,.576,1.893,'paint')
            f.beam((x,zp,h+2.26),(x,v+13.037*s,h+3.349),.204,'marker')
            f.block(x,v+s*12.828,h+3.471,1.821,.096,1.069,'sky')
            f.block(x,v+s*12.723,h+3.042,.143,.293,.087,'hoop')
            arc(x,v+s*12.413,h+3.037,.229,0,tau,'hoop',.031)
            if art.mid:
                for q in (-1,1):
                    f.block(x+q*.297,v+s*12.769,h+3.279,.044,.047,.488,'linewhite')
                    f.block(x,v+s*12.769,h+3.279+q*.233,.632,.053,.041,'linewhite')
                    f.beam((x+q*.143,zp,h+2.136),(x+q*.542,v+s*12.912,h+3.299),.068,'brushed')
                    f.block(x+q*.898,v+s*12.841,h+3.48,.047,.124,1.108,'silver')
                if art.high:
                    for j in range(12):
                        a=j*tau/12
                        for k in (-1,1):
                            f.line((x+.223*cos(a),v+s*12.413+.223*sin(a),h+3.032),(x+.123*cos(a+k*.71),v+s*12.413+.123*sin(a+k*.71),h+2.613),.009,'nylon',4)
                    arc(x,v+s*12.413,h+2.604,.119,0,tau,'nylon',.014)
            f.block(x,v+s*17.149,h+.213,20.301,.172,.577,'deep')
            parts.append([x,v+s*17.15,20.323,.146,0,h+3.911])
            for k in range(-4,5):
                f.block(x+k*2.51,v+s*17.15,h+1.97,.103,.127,3.927,'brushed')
            for k in range(15 if art.high else 4):
                f.block(x,v+s*17.15,h+.627+k*(3.211/(14 if art.high else 3)),20.161,.026,.027,'brushed')
            if art.high:
                for k in range(-39,40):
                    f.block(x+k*.255,v+s*17.15,h+2.11,.019,.022,3.453,'brushed')
        for side in (-1,1):
            u=x+side*9.65
            f.line((u,v,h),(u,v,h+8.918),.104,'silver',8,.073)
            f.block(u,v,h+8.947,.751,.967,.149,'brushed')
            f.block(u-.105*side,v,h+8.819,.593,.783,.108,'opalwhite')
            parts.append([u,v,.231,.211,0,9.371])
    place_plan('jjsport-basket',parts,heads,walks,site)
    return '晋江二体篮球公园'

lodgedatum=[4967.98,8402.05]

def athletes(key):
    if key in ('lodge-e','lodge-w'):
        e=key.endswith('e')
        ribbon(e)
        return '晋江二体运动员生活区'+('东楼' if e else '西楼')
    if key=='pool':pooldeck();return '晋江二体运动员生活区露天泳池'
    raise ValueError(key)

def axis(v,q):
    return 3.331*sin(v*.037-.291)+q*(2.147*cos(v*.049-1.069)+1.863*cos(v*.025))
def half(v,q):
    return 10.791+1.441*cos(v*.031+.159*q)-1.363*sin(v*.054+.361*q)
def ridge(v,q):
    s=(v+(4 if q>0 else -7))/(116 if q>0 else 111)
    l=sin((s+.19*q)*pi*1.231)
    return (20.487 if q>0 else 19.981)+2.723*l-4.536*s**4+1.217*cos(1.414*s+.53*q)

def ribbon(east):
    q=1 if east else -1
    low,high=(-118.9,110.76) if east else (-108.46,118.88)
    f=Facade(0,0)
    parts=[];heads=[];walks=[]
    n=108 if art.high else 72 if art.mid else 36
    def pos(v,u,z,dr=0):return f(axis(v,q)+u*(half(v,q)+dr),v,z)
    def cap(v,u,h=0):
        return pos(v,u,ridge(v,q)-.74*u*u-.583*q*u+.248*u*sin(.064*v)+h,1.247)
    segment('曲线种植屋面 · 连续绿坡和侧缘收边')
    rows=12 if art.high else 6 if art.mid else 4
    def z(t):return low+(high-low)*t
    def ext(t):return low-1.074+(high-low+2.146)*t
    for i in range(rows):
        u=2*i/rows-1
        panel([[cap(ext(k/n),r) for r in (u,u+2/rows)] for k in range(n+1)],['fern','clover','lawn','clover','lawn','meadow'][i%6],True)
    for r in [-1,1]:
        for h,w,m in [(0,.188,'chalk'),(-.127,.242,'limestone'),(-.691,.176,'rib')]:
            for i in range(n):
                rod(cap(ext(i/n),r,h),cap(ext((i+1)/n),r,h),w,m)
        panel([[cap(ext(k/n),r,-.713),cap(ext(k/n),r,.039)] for k in range(n+1)],'ivory',r>0)
        if art.mid:
            for i in range(n):
                rod(cap(ext(i/n),r*.922,.041),cap(ext((i+1)/n),r*.922,.041),.122,'silver')
        for k in range(2):
            v=ext(k)
            panel([[cap(v,r*t,-.681) for t in [0,.25,.5,.75,1]],[cap(v,r*t,.03) for t in [0,.25,.5,.75,1]]],'chalk',(k==0)^(r<0))
    panel([[cap(ext(k/n),2*j/rows-1,-.66) for j in range(rows+1)] for k in range(n+1)],'clad')
    if art.mid:
        segment('景观带 · 通风天窗和漫坡矮灌')
        for i in range(8):
            v=z(.091+.116*i)
            for r in [-1,1]:
                a=r*.356
                for k in range(4):
                    left=a-.151+k*.076
                    panel([[cap(t,u,.296) for u in (left,left+.076)] for t in [v-2.117,v+2.117]],'sky' if i%2 else 'slate',True)
                    rod(cap(v-2.173,left,.332),cap(v+2.173,left,.332),.092,'glacier')
                for t in [v-2.122,v+2.122]:
                    rod(cap(t,a-.162,.339),cap(t,a+.162,.339),.122,'chalk')
                    panel([[cap(t,u,l) for u in [a-.167,a+.167]] for l in [-.029,.327]],'pewter',t<v)
                for u in [a-.151,a+.151]:
                    panel([[cap(t,u,l) for l in [-.013,.319]] for t in (v-2.121,v+2.121)],'pewter',u>a)
        if art.high:
            for j in range(271):
                r=rng.choice([-1,1])*rng.uniform(.646,.839)
                oval(cap(z(rng.uniform(.028,.978)),r),(.291,rng.uniform(.253,.757),rng.uniform(.128,.286)),rng.choice(['olive','clover','fern']),6,3)
    segment('蓝绿色玻璃与水平挑板 · 错落客房层')
    for i in range(18):
        v=z((i+.5)/18)
        a=axis(z(i/18),q);b=axis(z((i+1)/18),q)
        length=(high-low)/18
        parts.append([axis(v,q),v,2*half(v,q),length+.28,-atan2(b-a,length),ridge(v,q)-.744])
    for i in range(n):
        a=z(i/n);b=z((i+1)/n)
        for s in [-1,1]:
            def wall(v,r,h=0):
                x=pos(v,s,0,r)
                x.z=cap(v,s).z-.32+h
                return x
            panel([[pos(v,s,-2.9),wall(v,.001)] for v in [a,b]],['teal','sky','azure','dusk','azure','teal'][(i+q*s)%6],s>0)
            for k,level in enumerate([.347,5.884,9.811,13.786,17.667,21.534]):
                if level>min(wall(a,0).z,wall(b,0).z)-.442:continue
                lo=level-.349
                panel([[pos(v,s,lo,1.097),pos(v,s,level,1.097)] for v in [a,b]],'chalk' if k else 'cement',s>0)
                for h,reverse in [(level,s<0),(lo,s>0)]:
                    panel([[pos(v,s,h,t) for t in (0,1.097)] for v in [a,b]],'slab' if k==0 else 'ivory',reverse)
                if not art.mid:continue
                rod(pos(a,s,level+.087,.172),pos(b,s,level+.087,.172),.152,'brushed')
                if level+3.423<min(wall(a,0).z,wall(b,0).z):
                    rod(pos(a,s,level+2.611,.098),pos(b,s,level+2.611,.098),.084,'silver')
                    if art.high and k>0:
                        for h in [.211,.942]:
                            rod(pos(a,s,level+h,.983),pos(b,s,level+h,.983),.057,'silver')
                        rod(pos(a,s,level,.983),pos(a,s,level+.958,.983),.074,'brushed')
                    if art.high and i%4==1:
                        rod(pos(a,s,level+.15,.394),pos(a,s,level+2.824,.394),.234,'limestone')
            if art.mid:
                rod(pos(a,s,.194,.103),wall(a,.103),.097,'rib')
                rod(pos((a+b)/2,s,.204,.109),wall((a+b)/2,.109),.073,'pewter')
                rod(pos(a,s,.383,.421),pos(b,s,.383,.421),.171,'ashlar')
                if art.high:
                    rod(wall(a,.918,-.913),wall(b,.918,-.913),.103,'glacier')
                    rod(wall(a,.094,-1.261),wall(a,1.14,-.387),.143,'rib')
    segment('弧端收口 · 落客雨篷与门厅')
    for end in [low,high]:
        s=1 if end>0 else -1
        g=Facade(0 if s==1 else pi,abs(end))
        x=axis(end,q)*s;w=half(end,q)*2;top=ridge(end,q)
        for i in range(12):
            a=-1+i/6
            panel([[pos(end,l,-2.3),pos(end,l,cap(end,l).z-.31)] for l in [a,a+1/6]],'teal' if i%3 else 'sky',s>0)
        for level in [.347,5.884,9.811,13.786,17.667]:
            if level>top-1.951:continue
            g.block(x,.574,level-.197,w+2.094,1.092,.346,'clad')
        if art.mid:
            for k in range(-6,7):
                h=cap(end,k/6).z-.371
                g.block(x+k*w/12,.124,h*.5,.134,.247,h,'silver')
        portals(g,x,8.086,.337,3)
        g.block(x,2.576,4.596,11.797,5.373,.572,'silver')
        g.block(x,5.147,4.543,11.931,.286,.441,'pearl')
        heads.append([x*s,end+s*2.613,11.827,5.243,0,4.797])
        for r in [-1,1]:
            g.block(x+r*5.301,4.192,2.022,.381,.417,4.7,'ivory')
            parts.append([(x+r*5.294)*s,end+s*4.211,.434,.451,0,4.331])
        for i in range(6):
            g.block(x,.516+i*.837,.208-i*.101,10.266,.868,.249,'slab')
        walks.append([x*s,end,end+5.031,10.29,.335,-.271] if s>0 else [x*s,end-5.031,end,10.29,-.271,.335])
    place_plan('jjsport-lodge-'+('e' if east else 'w'),parts,heads,walks,lodgedatum)

def pooldeck():
    material('waterline','418fa0',.153,.39)
    material('shallows','61acb6',.186,.24)
    material('tiling','e6eee9',.481)
    material('shadecloth','d6985b',.741)
    f=Facade(0,0)
    parts=[];walks=[];heads=[]
    h=5.856
    def rim(t,s):return axis(t,s)+s*(20.258-half(t,s)-.018)
    segment('二层露台 · 东西楼连廊和下层玻璃厅')
    a=-29.48;b=24.587
    for i in range(28):
        v=a+(b-a)*i/28;w=a+(b-a)*(i+1)/28
        u1=rim(v,-1);u2=rim(v,1)
        t1=rim(w,-1);t2=rim(w,1)
        c=(u1+u2+t1+t2)*.25;wid=(u2-u1+t2-t1)*.5
        panel([[f(l,x,z),f(r,x,z)] for x,l,r,z in [(v,u1,u2,h),(w,t1,t2,h)]],'teak' if i%4 else 'slab',True)
        panel([[f(l,x,z),f(r,x,z)] for x,l,r,z in [(v,u1,u2,h-.671),(w,t1,t2,h-.671)]],'brushed')
        walks.append([c,v,w,wid+.065,h,h])
        heads.append([c,(v+w)*.5,wid,w-v+.038,0,h])
        if art.mid:
            for k in range(4):
                t=v+(w-v)*k/4
                f.beam((rim(t,-1),t,h+.004),(rim(t,1),t,h+.004),.027,'cement')
    for v in [a,b]:
        s=-1 if v==a else 1
        l,r=rim(v,-1),rim(v,1);center=(l+r)*.5
        g=Facade(pi if s<0 else 0,abs(v))
        curtain(g,s*center,2.302,r-l,5.917,10,3)
        g.block(s*center,.08,h-.312,r-l,.491,.582,'chalk')
        if v==a:portals(g,s*center,7.132,.086,3)
        for x1,x2 in ([(l,r)] if s<0 else [(l,-3.191),(3.191,r)]):
            parts.append([(x1+x2)/2,v,x2-x1,.188,0,h+1.162])
            for z in [.079,.547,1.088]:f.block((x1+x2)*.5,v,h+z,x2-x1,.092,.091,'silver')
            for k in range(9):
                f.block(x1+(x2-x1)*k/8,v,h+.548,.079,.092,1.078,'brushed')
    segment('露天泳池 · 池壁、水线、分道和扶梯')
    y=3.987;w=9.517;length=25.014
    f.block(0,y,h+.088,w+.831,length+.809,.147,'tiling')
    f.block(0,y,h+.166,w,length,.064,'waterline')
    for s in [-1,1]:
        u=s*(w+.345)*.5
        f.block(u,y,h+.267,.379,length+.797,.199,'chalk')
        f.block(0,y+(length+.36)*.5*s,h+.267,w,.371,.194,'chalk')
        for z in (1.852,6.621):
            f.block(s*3.557,y+z*s,h+.209,.074,2.361,.031,'shallows')
        for k in range(3):
            u=(k-1)*3.131
            f.block(u,y+s*10.724,h+.207,1.024,.15,.021,'deep')
        if art.mid:
            for ed in (-1,1):
                u=ed*w*.495
                for j in (-1,1):
                    v=y+10.413*s+j*.38
                    f.line((u-ed*.676,v,h+.193),(u-ed*.676,v,h+.918),.036,'silver',8)
                    f.line((u-ed*.676,v,h+.918),(u+ed*.174,v,h+.918),.037,'silver',8)
                    f.line((u+ed*.174,v,h+.921),(u+ed*.174,v,h+.335),.036,'silver',8)
            for j in range(104):
                v=y+(j-51.5)*.239
                f.line((s*1.567,v-.116,h+.252),(s*1.567,v+.116,h+.252),.052,'chalk' if j%4 in (1,2) else 'deep',6)
    for i in (-1,0,1):
        f.block(i*3.131,y,h+.204,.106,21.544,.021,'deep')
    if art.high:
        for k in range(162):
            u=rng.uniform(-4.453,4.412);v=y+rng.uniform(-12.347,12.199)
            box(f(u,v,h+.214),(rng.uniform(.062,.424),.046,.018),'shallows',rng.uniform(-.27,.27))
    segment('遮阳伞与躺椅')
    for i in range(4):
        u=-8.183;v=i*5.733-4.327
        f.line((u,v,h),(u,v,h+2.817),.043,'brushed',7)
        parts.append([u,v,.217,.214,0,h+2.817])
        for k in range(10):
            a=tau*k/10;b=tau*(k+1)/10
            def edge(t,d):return f(u+cos(t)*d,v+sin(t)*d,h+2.96-.296*d)
            panel([[edge(t,d) for t in [a,b]] for d in [.016,1.986]],'shadecloth' if k%2 else 'pearl')
            if art.mid:rod(edge(a,0),edge(a,1.978),.039,'silver')
        for s in (-1,1):
            t=v+s*1.067
            f.block(u+.311,t,h+.34,1.438,.656,.123,'pearl')
            for q in (-1,1):
                f.beam((u-.422,t+q*.286,h+.366),(u-1.037,t+q*.286,h+.86),.069,'teak')
                f.block(u+.921*q,t,h+.168,.118,.599,.317,'teak')
            panel([[f(u-.408,t+q*.333,h+.364),f(u-1.054,t+q*.333,h+.879)] for q in [-1,1]],'pearl',True)
    segment('中庭南楼梯 · 休息平台与金属栏杆')
    start=24.548;end=44.417
    for k in range(36):
        v=start+(end-start)*(k+.5)/36
        y=h-(h-.323)*(k+.856)/36
        f.block(0,v,(y-.74)*.5,6.217,(end-start)/36+.037,y+.736,'slab')
        f.block(0,v,y-.063,6.297,(end-start)/36+.065,.135,'limestone')
    walks.append([0,start,end,6.303,h,.321])
    for s in [-1,1]:
        for off in [.428,1.092]:
            f.line((s*3.093,start,h+off),(s*3.093,end,.321+off),.062,'silver',8)
        for i in range(14):
            t=i/13
            f.block(3.093*s,start+(end-start)*t,h+(.321-h)*t+.456,.081,.081,1.285,'brushed')
        parts.append([3.09*s,(start+end)*.5,.102,end-start,0,h+1.111])
    place_plan('jjsport-pool',parts,heads,walks,lodgedatum)
