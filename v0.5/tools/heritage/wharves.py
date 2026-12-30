"""Historic waterfront. Local +v runs towards the shore."""
from craft import *
import ornament as art
from harbours import place_plan
from oldtown import colours

def quay(name,level):
    colours(level)
    for key,col in [('spray','908979'),('tide','847d70'),('weed','545b47'),('lichen','71735a'),('moss','6c725d'),('sandstone','b4a190'),('wet','655e53'),('joint','726c62'),('worn','b5a895'),('foam','d8cfb8'),('reef','a3947d'),('deepstone','857969')]:
        material(key,col,.879,stone=('海蚀花岗岩',col,176,.541) if art.high and key in ['reef','worn'] else None)
    if name=='shihu-jetty':jetty();return '石湖通济栈桥'
    if name=='shihu-reef':reef();return '林銮渡礁盘'
    if name=='jiangkou-wenxing':wenxing();return '江口文兴码头'
    if name=='jiangkou-meishan':meishan();return '江口美山码头'
    if name=='jiangkou-ship':wreck();return '法石宋代沉船遗址'
    raise ValueError(name)

def jetty():
    segment('岸端 · 条石踏步与层叠桩基')
    # Keep a low approach across the shoreline in both tide states.
    for k in range(10):
        v=33.01+(k+.5)*.493
        h=(1-(k+.5)*.1)*1.77
        box((0,-v,h*.5-.39),(2.213+k*.141,.52,h+.768),'tide')
        for j in [-1,1]:
            w=1.106+k*.07
            box((j*w*.5,-v,h-.059),(w-.013,.488,.134),'stone' if (k+j)%3 else 'worn')
    segment('通济桥 · 纵横压砌的石条')
    box((0,0,.474),(2.045,66.003,2.079),'joint')
    if art.mid:
        for row in range(7):
            h=-.538+row*.331
            transverse=row%3==1
            v=-33.013
            while v<32.995:
                w=min(33.013-v,rng.uniform(.457,.697) if transverse else rng.uniform(1.436,2.152))
                if 33.013-v-w<.398:w=33.013-v
                y=-v-w*.5
                if transverse:
                    box((0,y,h),(2.197+rng.random()*.111,w-.009,.318),'wet' if row<3 else rng.choice(['spray','tide','stone','worn']))
                else:
                    for s in [-1,1]:
                        box((s*.806,y,h),(.626+rng.uniform(-.025,.032),w-.012,.319),'wet' if row<3 else rng.choice(['worn','tide','stone','spray']))
                v+=w
    else:box((0,0,1.042),(2.16,66,1.236),'spray')
    segment('条石桥面 · 补缝、缺角与潮线')
    v=-33.021
    while v<33:
        w=min(33.018-v,rng.uniform(.449,.893))
        if 33.018-v-w<.298:w=33.018-v
        if art.high:
            dx=rng.uniform(-.032,.032);b=rng.uniform(1.067,1.11)
            y=-v-w*.5
            p=[(-b+dx,y-w*.5+.009),(b-.086,y-w*.5+.009),(b+.009,y-w*.5+.083),(b,y+w*.5-.037),(b-.127,y+w*.5-.008),(-b+.064,y+w*.5-.008),(-b+dx,y+w*.5-.082)]
            import craft
            craft.part.add([(x,z,h) for h in [1.511,1.769+rng.uniform(-.008,.009)] for x,z in p],[(0,6,5,4,3,2,1),tuple(range(7,14))]+[(i,(i+1)%7,7+(i+1)%7,7+i) for i in range(7)],rng.choice(['worn','stone','stone','pale','sandstone']))
        else:box((0,-v-w*.5,1.632),(2.211,w-.012,.271),'worn')
        v+=w
    if art.high:
        for i in range(186):
            s=rng.choice([-1,1]);x=s*1.108;y=rng.uniform(-32.911,32.925)
            oval((x,y,rng.uniform(.1,.372)),(.096,.147,.128),rng.choice(['weed','moss','wet','tide']),6,3)
            if i%3==0:
                for k in range(7):oval((x*1.03,y+.039*k,.41+.076*rng.random()),(.041,.037,.046),'foam',5,2)
    segment('潮间带 · 散礁和基桩')
    for s in [-1,1]:
        for i in range(54 if art.mid else 15):
            y=rng.uniform(-32.863,32.792)
            r=rng.uniform(.229,.644)
            oval((s*rng.uniform(1.096,1.324),y,-.214),(r,r*1.23,r*.946),rng.choice(['wet','tide','lichen']),7,4)
        if art.mid:
            for i in range(22):
                x=1.254*s;v=-30.617+i*2.982
                tube((x,v,-.613),(x+.066*s,v,.446),.123,'wood',8,.103)
    place_plan('shihu-jetty',[],[],[[0,-33.043,33.024,2.189,1.77,1.77],[0,33.011,37.951,3.122,1.77,0]])

def reef():
    # Cross sections in order from the seawards extremity to the first slab.
    # centre u, longitudinal v, width of walkable ridge, outer breadth, height
    sections=[(-29.526,-86.53,2.182,5.651,.451),(-26.106,-83.817,4.141,11.798,.917),(-19.521,-79.033,5.632,15.776,1.154),(-14.64,-73.906,4.47,10.718,1.247),(-11.787,-68.237,4.149,9.726,1.102),(-8.123,-62.353,4.821,11.126,1.047),(-4.437,-55.024,5.716,12.443,1.231),(-2.113,-50.411,7.012,12.799,1.326),(0,-44.709,6.484,10.774,1.478),(0,-37.847,5.679,10.363,1.684),(0,-32.924,3.123,8.343,1.77)]
    walks=[]
    segment('岸礁 · 分层花岗岩、岩脊与潮沟')
    for i,((x,v,width,w,h),(q,b,width2,d,top)) in enumerate(zip(sections,sections[1:])):
        n=8 if art.high else 4 if art.mid else 2
        m=11 if art.high else 6 if art.mid else 4
        rows=[];left=[];right=[]
        walks.append([x,v,b,min(width,width2)*.972,h,top,q])
        for j in range(n+1):
            t=j/n;u=x+(q-x)*t;z=v+(b-v)*t;y=h+(top-h)*t
            half=(w+(d-w)*t)*.5;clear=(width+(width2-width)*t)*.5
            noise=.0 if j==0 or j==n else rng.uniform(-.274,.314)
            half+=noise
            centre=[]
            for k in range(m+1):
                a=2*k/m-1
                centre.append(V((u+a*clear,-z,y+(rng.uniform(-.066,.053) if j not in [0,n] and k not in [0,m] else 0))))
            rows.append(centre)
            for s in [-1,1]:
                edge=u+s*half
                line=[V((u+s*clear,-z,y)),V((edge-s*.636,-z,y-.336-.177*noise)),V((edge-s*.14,-z,.224+noise*.26)),V((edge+s*.211,-z,-.201)),V((edge+s*.534,-z,-1.588))]
                (left if s<0 else right).append(line)
                if art.mid and j<n:
                    oval((edge,-z,.086),(rng.uniform(.367,.99),rng.uniform(.611,1.13),rng.uniform(.238,.599)),rng.choice(['reef','deepstone','lichen','tide']),8,4)
            if art.high and j not in [0,n] and j%3==1:
                a=rng.uniform(-.52,.3)
                start=V((u+clear*a,-z,y+.039))
                for k in range(7):
                    end=start+V((.164,-.153+rng.uniform(-.18,.087),.0))
                    tube(start,end,.014,'joint',4);start=end
        panel(rows,'reef' if i%3 else 'sandstone',True)
        for side,flip in [(left,False),(right,True)]:
            for j,mat in enumerate(['reef','deepstone','wet','weed']):
                panel([r[j:j+2] for r in side],mat,flip)
    segment('礁头系缆孔与风化石鼻')
    for x,v,w,_,h in sections[1:-1]:
        s=rng.choice([-1,1]);u=x+s*w*.422
        oval((u,-v,h-.132),(.727,.613,.246),'deepstone',11,5)
        for k in range(14 if art.mid else 5):
            n=14 if art.mid else 5
            def arch(j):
                a=pi*j/n
                return (u+.376*cos(a),-v,h+.07+.317*sin(a))
            tube(arch(k),arch(k+1),.154,'worn',8)
        if art.high:
            for j in range(16):
                a=tau*j/16
                oval((u+.473*cos(a),-v+.384*sin(a),h+.039),(.076,.065,.056),rng.choice(['tide','lichen','spray']),6,3)
    segment('散礁 · 低潮时的海蚀石')
    for i in range(167 if art.high else 59 if art.mid else 26):
        x,v,w,d,h=rng.choice(sections)
        s=rng.choice([-1,1]);r=rng.uniform(.19,1.384)
        oval((x+s*(d*.511+rng.uniform(.051,2.326)),-v+rng.uniform(-1.639,1.319),-.316),(r*.853,r*1.151,r*.783),rng.choice(['deepstone','wet','tide','reef']),7,4)
    place_plan('shihu-reef',[],[],walks)

def ashlar(x,v,z,width,d,h,m):
    import craft
    if not art.high or width<.082 or d<.086:
        box((x,-v,z-h*.5),(width,d,h),m)
        return
    a,b=width*.5,d*.5
    c=min(a,b)*rng.uniform(.044,.216)
    outline=[(-a+c,-b),(a-c*.7,-b),(a,-b+c),(a,b-c*.79),(a-c*1.4,b),(-a+c,b),(-a,b-c*.53),(-a,-b+c*.92)]
    vs=[(x+u*t,-v+y*t,z-dz+rng.uniform(-.006,.006)) for t,dz in [(.989,h),(1,.029),(.982,0)] for u,y in outline]
    faces=[tuple(reversed(range(8))),tuple(range(16,24))]
    for k in [0,8]:
        for j in range(8):
            o=(j+1)%8;faces.append((j+k,o+k,o+k+8,j+k+8))
    craft.part.add(vs,faces,m)

def wenxing():
    segment('缓坡石阶 · 长短踏石与两次补砌')
    walks=[];parts=[]
    # The source polygon is 29.85 m by 3.5 m. Positive v points inland.
    levels=[(-14.921,-.372),(-12.436,-.279),(-10.82,-.186),(-8.73,-.101),(-6.36,.047),(-3.781,.164),(-1.36,.29),(.993,.428),(3.264,.551),(5.427,.674),(7.271,.785),(9.247,.866),(11.469,.941),(13.663,.991),(14.917,.991)]
    for i,((a,t),(b,u)) in enumerate(zip(levels,levels[1:])):
        w=3.406+i*.011
        h=(t+u)*.5
        box((0,-(a+b)*.5,h-.759),(w-.136,b-a+.012,1.311),'joint')
        walks.append([0,a-.004,b+.004,w,t,u])
        if not art.mid:
            box((0,-(a+b)*.5,h-.134),(w,b-a,.258),'stone')
            continue
        n=max(1,round((b-a)/(.48 if i<7 else .584)))
        for k in range(n):
            d=(b-a)/n
            v=a+(k+.5)*d
            if (i+k)%4==0:
                ashlar(0,v,h,w-.017,d-.011,.287,rng.choice(['worn','sandstone','stone']))
            else:
                offset=rng.uniform(-.621,.685)
                for s in [-1,1]:
                    m=rng.choice(['tide','spray','reef','deepstone']) if i<4 else rng.choice(['worn','stone','spray','sandstone'])
                    ashlar((s*w*.5+offset)*.5,v,h+rng.uniform(-.009,.011),w*.5-s*offset-.012,d-.015,.295,m)
        for s in [-1,1]:
            for j in range(3):
                n=max(1,round((b-a)/(.711 if (i+j)%2 else 1.217)))
                for k in range(n):
                    ashlar(s*(w*.5-.165+.039*j),a+(k+.5)*(b-a)/n,h-.283-.288*j,.387,(b-a)/n-.013,.306,rng.choice(['tide','wet','reef','joint']))
            if art.high:
                for k in range(17):
                    v=rng.uniform(a,b);x=(w*.5+.051)*s
                    z=h-rng.uniform(.307,.766)
                    oval((x,-v,z),(.119,.13,.127),rng.choice(['wet','moss','lichen','weed']),7,4)
                    if i<5:
                        for t in range(6):
                            oval((x+s*.091,-v+.033*t,z+.067*sin(t)),(.039,.031,.044),'foam',6,3)
    segment('近岸接步与界碑')
    for i in range(3):
        h=.957-.103*i
        ashlar(0,15.243+.654*i,h,3.731+.112*i,.657,.949,'worn')
    walks.append([0,14.902,16.896,3.734,.994,.711])
    f=Facade(0,15.429,.823)
    f.block(3.081,0,.01,2.337,1.042,.373,'deepstone')
    f.block(3.081,0,.694,1.988,.386,1.327,'worn')
    f.block(3.081,0,1.4,2.079,.439,.112,'spray')
    art.lettering(f,'文兴码头',3.081,.213,.829,1.634,.412,'red')
    parts.append([3.081,15.429,2.31,1.003,0,2.391])
    if art.high:
        for s in [-1,1]:
            for j in range(34):
                y=rng.uniform(11.856,16.518);w=rng.uniform(.111,.391)
                oval((rng.uniform(1.971,3.718)*s,-y,.427+.029*(y-10)),(w,w*1.377,w*.701),rng.choice(['deepstone','weed','tide','reef']),7,4,rng.random()*pi)
    place_plan('jiangkou-wenxing',parts,[],walks)

def meishan():
    segment('高水位墩台 · 一丁一顺、逐层收分')
    top=1.298
    walks=[[0,-14.509,14.11,12.982,top,top],[0,14.101,18.215,12.981,top,.861]]
    parts=[]
    f=Facade(0,0)
    f.block(0,-.214,top-2.006,12.313,28.18,3.681,'joint')
    for i in range(10 if art.mid else 4):
        count=10 if art.mid else 4
        z=top-.221-3.413*i/count;dz=3.413/count
        w=12.676+2.65*i/count;d=28.661+1.544*i/count
        for j in range(4):
            length=d if j%2 else w
            r=(w if j%2 else d)*.5
            g=Facade(j*pi/2,r,0,0,.224)
            if not art.high:
                g.block(0,0,z-dz*.5,length,.424,dz-.006,'deepstone' if i%2 else 'tide')
                continue
            x=-length*.5;k=(i+j)%2
            while x<length*.5-.01:
                t=min(length*.5-x,rng.uniform(.493,.61) if k%2==0 else rng.uniform(1.287,1.776))
                if length*.5-x-t<.433:t=length*.5-x
                p=g(x+.5*t,0,0)
                b=.469 if k%2 else .663
                ashlar(p.x,-p.y,z+rng.uniform(-.009,.006),(b if j%2 else t)-.014,(t if j%2 else b)-.014,dz+.019,rng.choice(['reef','spray','tide','deepstone'] if i<=3 else ['wet','joint','lichen','tide']))
                x+=t;k+=1
    segment('趸台铺面与两侧斜坡石路')
    if art.mid:
        for j in range(39):
            v=-14.586+(j+.5)*28.736/39
            x=-6.506
            while x<6.504:
                t=min(6.512-x,rng.uniform(.941,2.413))
                if 6.512-x-t<.671:t=6.512-x
                ashlar(x+.5*t,v,top+rng.uniform(-.009,.007),t-.018,28.736/39-.014,.289,rng.choice(['worn','stone','spray','deepstone','sandstone']))
                x+=t
    else:box((0,.213,top-.127),(13.006,28.782,.269),'stone')
    for s in [-1,1]:
        a=-16.727;b=14.162
        walks.append([s*8.246,a,b,3.496,-.673,top])
        n=47 if art.mid else 9
        for j in range(n):
            t=(j+.5)/n;v=a+t*(b-a);h=-.673+(top+.673)*t
            f.block(8.257*s,v,h-1.362,3.476,(b-a)/n+.022,2.519,'joint')
            if art.high:
                x=6.481
                for k in range(3):
                    width=10.03-x if k==2 else rng.uniform(.819,1.376)
                    ashlar(s*(x+.5*width),v,h,width-.017,(b-a)/n-.012,.318,rng.choice(['stone','spray','worn','deepstone' if t>.41 else 'lichen']))
                    x+=width
                for k in range(3):
                    ashlar(s*(9.841+.084*k),v,h-.303-.31*k,.519,(b-a)/n-.011,.334,rng.choice(['joint','reef','tide','wet']))
            else:f.block(s*8.241,v,h-.142,3.552,(b-a)/n-.008,.327,'spray' if j%2 else 'worn')
        walks.append([s*8.225,b-.079,18.22,3.506,top,.861])
        for k in range(6):
            t=(k+.5)/6
            ashlar(s*5.014,14.101+t*4.104,top-.432*t,10.011,.689,.853,'worn')
        for j in range(6):
            v=-13.746+j*4.356
            if j in [0,3,5]:
                lathe(6.154*s,-v,[(top-.037,.257),(top+.069,.263),(top+.124,.193),(top+.604,.187),(top+.723,.252),(top+.786,.231)],'deepstone',8)
                parts.append([s*6.154,v,.489,.479,0,top+.804])
            if j<5:
                parts.append([s*6.429,v+2.178,.193,4.34,0,top+.126])
                f.block(s*6.429,v+2.178,top+.087,.156,4.314,.202,'tide')
        if art.high:
            for i in range(142):
                x=s*rng.uniform(10.076,10.422);v=rng.uniform(-16.681,1.261)
                z=.066*v-.293+rng.uniform(-.367,.161)
                oval((x,-v,z),(.091,.16,.134),rng.choice(['lichen','moss','foam','reef','wet']),7,4)
    segment('岸端遗址碑')
    g=Facade(0,12.79,top,-4.356)
    g.block(0,0,.149,2.486,.778,.331,'deepstone')
    g.block(0,0,.911,2.067,.346,1.198,'worn')
    g.block(0,0,1.539,2.193,.411,.115,'spray')
    art.lettering(g,'美山码头',0,.194,1.01,1.663,.416,'red')
    parts.append([-4.356,12.79,2.485,.779,0,top+1.591])
    place_plan('jiangkou-meishan',parts,[],walks)

def wreck():
    # The wreck is reburied. The four aft compartments are a small interpretive
    # model on a stone display, not a replica exposed in a mock excavation.
    segment('原址 · 小型展示座和遗址碑')
    f=Facade(0,0)
    parts=[[0,0,7.52,2.585,0,1.63],[-5.281,.042,2.201,1.049,0,2.462]]
    box((0,0,.003),(8.683,3.314,.282),'spray')
    box((0,0,.215),(7.617,2.763,.274),'deepstone')
    box((0,0,.553),(7.287,2.217,.491),'joint')
    box((0,0,.821),(7.626,2.548,.152),'worn')
    f.block(-5.281,0,.112,2.265,1.107,.387,'joint')
    f.block(-5.281,0,.382,2.031,.812,.229,'spray')
    f.block(-5.281,0,1.511,1.661,.369,2.087,'worn')
    f.block(-5.281,0,2.579,1.772,.436,.116,'spray')
    art.lettering(f,'法石宋代',-5.011,.209,1.529,.359,1.667,'red',True)
    art.lettering(f,'古船遗址',-5.557,.209,1.529,.359,1.667,'red',True)
    art.plaque(Facade(0,1.157),'水密隔舱示意',0,.561,2.648,.379,'teak','cream')
    segment('福船船尾 · 龙骨、逐层搭接的外板与四舱')
    f.block(0,0,1.053,6.546,.193,.301,'wood')
    for x in [-2.514,-1.147,.046,1.763,2.679]:
        for s in [-1,1]:
            f.beam((x,s*.046,.916),(x,s*.718,1.329),.119,'bronze')
    def width(t):return .218+.842*(1-(1-t)**2.468)
    def pt(t,r,s):
        return f(-3.198+6.411*t,s*(.066+width(t)*r),1.067+.117*(1-t)**2+(.361*r+.411*r*r)*(.916+.441*(1-t)**2))
    for s in [-1,1]:
        for k in range(7):
            u=k/7
            pts=[[pt(i/17,h,s) for i in range(18)] for h in [u,u+1.0/7]]
            inner=[[p+V((0,s*.072,.03)) for p in row] for row in pts]
            panel(pts,'timber' if k%2 else 'teak',s<0)
            panel(inner,'umber',s>0)
            panel([pts[-1],inner[-1]],'timber',s>0)
            if art.mid:
                for a,b in zip(pts[-1],pts[-1][1:]):tube(a,b,.014,'wood',5)
        for i in range(9):
            t=i/8
            for j in range(6):
                p=pt(t,j/6,s)
                q=pt(t,(j+1)/6,s)
                rod(p+ez*.034,q+ez*.034,.074,'wood')
                if art.high:oval(q,(.025,.031,.027),'bronze',8,4)
        for j in range(17):tube(pt(j/17,1,s),pt((j+1)/17,1,s),.053,'wood')
    for i in range(5):
        t=i/4
        for k in range(7):
            pts=[[pt(t,r,s) for s in [-1,1]] for r in [k/7,(k+1)/7]]
            p=[[a+V((.069,0,0)) for a in row] for row in pts]
            panel(pts,'timber',True);panel(p,'timber')
            panel([pts[-1],p[-1]],'wood')
            if art.mid and k%2==1:
                for row in [pts[-1],p[-1]]:tube(row[0],row[1],.021,'wood',5)
    if art.high:
        segment('绳索与釉陶小口瓶')
        for i in [1,2,3]:
            x=-2.853+1.571*i
            for j in range(2):
                lathe(x,.222-j*.344,[(1.504,.126),(1.676,.177),(1.742,.168),(1.843,.06),(1.89,.06),(1.919,.088)],'river' if i==2 else 'baked',14)
        for j in range(44):
            def cord(t):return V((-2.324+.16*cos(t*.512),.141*sin(t*.512),1.641+t*.0039))
            tube(cord(j),cord(j+1),.019,'sandstone',6)
    place_plan('jiangkou-ship',parts,[],[[0,-1.652,1.662,8.679,.145,.145]])
