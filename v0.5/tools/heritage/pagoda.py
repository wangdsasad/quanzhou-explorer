"""Song octagonal pagodas. Heights, bay rhythm and relief counts follow the
Quanzhou heritage inventory. Motifs are interpretations, not rubbings."""
from craft import *
C=cos(pi/8);S=sin(pi/8)

def sculpt(f,x,d,z,h,rank,pose):
    # Relief built up from a lotus support, robe, broad sleeves, hands and aureole.
    def bell(u,v,t,w,l,b,mat,n=6,m=3):
        f.ball(x+u*h,d+v*h,z+t*h,w*h,l*h,b*h,mat,n,m)
    def limb(p,q,r,mat):
        w=lambda a:(x+h*a[0],d+h*a[1],z+h*a[2])
        f.line(w(p),w(q),r*h,mat,5)
    bell(0,.012,.515,.229,.046,.47,shadow,8,4)
    bell(0,.034,.753,.172,.043,.196,edge,8,4)
    bell(0,.083,.205,.218,.122,.078,lit)
    if rank<3:
        for j in [-1,1]:limb((j*.074,.115,.429),(j*.128,.118,.166),.061,carve)
    else:bell(0,.161,.348,.201,.112,.085,carve)
    f.line((x,d+.131*h,z+.29*h),(x,d+.124*h,z+.624*h),.158*h,carve,7,.093*h)
    bell(0,.133,.602,.158,.092,.095,carve)
    bell(0,.153,.754,.078,.074,.098,lit,8,5)
    bell(0,.137,.821,.082,.074,.053,carve)
    if rank!=1:bell(0,.135,.88,.042,.042,.062,edge)
    bell(0,.226,.751,.019,.026,.021,lit,4,2)
    for j in [-1,1]:
        lift=.58 if (pose+j)%3==0 else .469
        elbow=(j*.169,.18,.465)
        limb((j*.11,.128,.607),elbow,.057,carve)
        limb(elbow,(j*.045,.237,lift),.042,lit)
        bell(j*.043,.245,lift,.027,.032,.044,lit,5)
        limb((j*.059,.185,.633),(-j*.071,.244,.491),.012,edge)
    if rank==0:limb((.186,.22,.162),(.2,.22,.88),.016,edge)
    if rank==3:
        for j in [-1,1]:bell(j*.066,.125,.885,.033,.035,.051,lit,4,2)

def mural(f,u,z,i,west):
    f.block(u,.015,z,1.58,.048,.69,shadow)
    f.block(u,.044,z,1.514,.029,.638,body)
    for s in [-1,1]:
        f.block(u,.088,z+s*.304,1.51,.075,.04,edge)
        f.block(u+s*.733,.087,z,.037,.071,.61,edge)
    if not west:
        # Steles and narrative groupings in the east plinth.
        for k in [-1,0,1]:
            x=u+k*.405
            h=.42 if k==0 else .265+(i%3)*.03
            f.ball(x,.104,z-.03,.134,.056,h*.39,carve)
            f.ball(x,.123,z+h*.434,.066,.062,.078,lit,6,4)
            f.line((x-.124,.139,z+.052),(x+.12,.146,z-.08),.026,edge,4)
        f.line((u-.57,.094,z-.219),(u+.59,.094,z-.219),.031,lit,5)
    else:west_relief(f,u,z,i)

def tower(level,west=False):
    global body,edge,shadow,lit,carve
    high=level==0
    fine=level<2
    shade='a39580' if not west else '918b7c'
    tex=('泉州花岗岩',shade,126 if not west else 241,.78) if high else None
    body=material('STONE_Masonry',shade,.89,stone=tex)
    rock=[body,material('STONE_Warm','a69984' if not west else '978d7c'),material('STONE_Ash','938d80' if not west else '838275')]
    edge=material('STONE_Reveal','857c6e' if not west else '787668')
    shadow=material('STONE_Shade','514f49')
    lit=material('STONE_Edge','c3b9a5' if not west else 'b4af9b')
    carve=material('STONE_Relief','aba493' if not west else '999485')
    roof=material('ROOF_Schist','625f57' if not west else '535956')
    copper=material('METAL_AgedBronze','756045',.47,.57)
    dark=material('Reveal','231f1a')
    total=45.06 if west else 48.27
    scale=total/48.27
    segment('01 · 八角须弥台与束腰')
    lathe(0,0,[(-.22,11.8),(.14,11.8),(.32,11.55),(.4,11.35),(.51,11.35),(.66,10.98),(.81,10.99),(.91,10.78),(1.7,10.78),(1.82,10.98),(1.94,11.27),(2.1,11.32),(2.21,11.13)],body)
    for z,r,t in [(.394,11.47,.085),(.699,11.1,.091),(1.716,10.94,.075),(1.924,11.37,.072),(2.16,11.32,.082)]:
        lathe(0,0,[(z,r),(z+t,r)],lit if z>1 else edge)
    for a in range(8):
        f=Facade(a*pi/4,10.78*C)
        if high:
            for i in range(5):mural(f,(i-2)*1.626,1.31,i+a*5,west)
            guard=Facade((a+.5)*pi/4,10.79)
            guard.ball(0,.038,1.31,.27,.22,.301,carve,8,5)
            guard.ball(0,.155,1.56,.166,.165,.179,lit,8,5)
            for j in [-1,1]:
                guard.line((j*.138,.11,1.28),(j*.36,.22,1.58),.088,carve,6)
                guard.line((j*.242,.141,1.25),(j*.154,.183,.958),.102,edge,6)
                guard.ball(j*.283,.201,1.66,.16,.127,.053,lit)
            for i in range(16):
                u=(i-7.5)*.526
                f.ball(u,.26,.807,.178,.094,.095,carve,5,2)
        if a%2==0:
            for j in range(10):
                f.block(0,1.15-j*.118,.11+j*.216,2.04,.396,.22,rock[j%3])
    for l in range(5):
        z=2.21+l*7.46
        r=9.46-l*.667
        wall=r*C; span=r*S
        segment('%02d · 第%d层 石壁与额枋'%(l+2,l+1))
        lathe(0,0,[(z-.04,r-.036),(z+5.86,r-.036)],shadow if high else body)
        for y,w,d,k in [(.088,.18,.222,edge),(.31,.126,.21,body),(.49,.054,.126,lit),(4.76,.09,.234,edge),(4.99,.22,.245,carve),(5.29,.185,.412,body),(5.59,.33,.158,edge)]:
            lathe(0,0,[(z+y-d/2,r+w),(z+y+d/2,r+w)],k)
        for a in range(8):
            f=Facade(a*pi/4,wall,z)
            door=(a+l)%2==0
            if high:
                # Stagger the dressed masonry. Shorter courses under the eaves.
                for j in range(10):
                    pieces=4+j%2;w=(span*2-.045)/pieces
                    for k in range(pieces):
                        f.block(-span+.0225+w*(k+.5),-.018,.756+j*.413,w-.016,.046+rng.random()*.019,.402,rng.choice(rock+[body]*5))
            col=Facade((a+.5)*pi/4,r)
            cx,cy,_=col.o
            lathe(cx,cy,[(z+.27,.426),(z+.61,.426),(z+.74,.335),(z+4.9,.293),(z+5.08,.38)],carve,8)
            if fine:
                for h in (1.7,3.24,4.63):
                    lathe(cx,cy,[(z+h,.35-(h*.01)),(z+h+.038,.35-h*.01)],edge)
            if high:
                for k in [-1,1]:
                    sculpt(f,k*(span*.619),.014,.64,3.55,l,a+(k+1)//2)
            elif level==1:
                for k in [-1,1]:
                    f.block(k*span*.62,.04,2.35,.84,.133,2.95,edge)
                    f.ball(k*span*.62,.169,2.68,.277,.196,.81,carve)
            # Portal and false niches alternate between successive floors.
            w=.77 if door else .565
            bottom=.37 if door else 1.21
            f.block(0,.062,(3.365+bottom)*.5,w*2,.096,3.365-bottom,dark if door else shadow)
            for s in (-1,1):
                f.block(s*(w+.146),.168,(bottom+3.65)/2,.278,.347,3.65-bottom,carve)
                if fine:
                    f.block(s*(w-.031),.171,2.147,.071,.159,2.484,edge)
                    f.block(s*(w+.175),.216,3.448,.425,.48,.162,edge)
            f.block(0,.19,3.71,w*2+.79,.414,.346,lit)
            if fine:
                f.block(0,.128,4.052,w*2+.487,.324,.312,carve)
                if not door:f.block(0,.18,1.129,1.51,.421,.188,lit)
                f.line((0,.304,4.069),(0,.368,4.069),.168,shadow,12)
                f.line((0,.365,4.069),(0,.39,4.069),.122,lit,12)
                for s in (-1,1):f.line((s*.17,.3,4.05),(s*(w+.42),.238,4.34),.064,edge)
        segment('%02d · 第%d层 铺作挑檐'%(l+2,l+1))
        for a in range(8):
            f=Facade(a*pi/4,wall,z)
            parts=2 if west and l>1 else 3
            for j in range(parts):
                bf=Facade((a-.5)*pi/4,r,z) if j==0 else f
                x=0 if j==0 else span*(-1+2*j/parts)
                bf.block(x,.401,5.661,.55,.772,.328,carve)
                bf.block(x,.69,5.902,.444,1.337,.22,edge)
                bf.block(x,1.11,6.158,1.012,.625,.283,body)
                if high:
                    for s in (-1,1):
                        bf.beam((x+s*.152,.57,5.747),(x+s*.902,.782,6.195),.202,carve)
                        bf.block(x+s*.707,.818,6.19,.382,.436,.22,edge)
                        bf.block(x+s*.352,1.33,6.373,.34,.462,.232,lit)
                    bf.beam((x,.145,5.39),(x,1.746,6.445),.199,carve)
            if high:
                for k in range(-6,7):
                    u=k/6.55
                    f.beam((span*u,.32,6.394),(u*(span+.828),2.056,6.401+.43*u**4),.091,edge)
        # Eight separate curved pans with raised hips and swept tips.
        corner=r+2.347
        for a in range(8):
            f=Facade(a*pi/4,0,z)
            def surface(t,u):
                rr=corner-t*(3.44 if l<4 else corner-1.356)
                return f(rr*S*u,rr*C,6.65+(.79 if l<4 else 2.185)*(.58*t+.42*t*t)+.49*(1-t)**2*u**4)
            n=10 if high else 6 if fine else 2
            slices=4 if high else 2
            data=[[surface(j/slices,i*2/n-1) for i in range(n+1)] for j in range(slices+1)]
            panel(data,roof)
            low=[[p-ez*.242 for p in row] for row in data]
            panel(low,edge,True);panel([low[0],data[0]],body)
            for k in range(n):
                tube(data[0][k],data[0][k+1],.081,lit,5)
            for k in range(slices):
                tube(data[k][0],data[k+1][0],.109,carve,6)
            if high:
                for i in range(1,18):
                    u=i/9-1
                    tube(surface(0,u),surface(.48,u),.05,edge,5,caps=False)
                    tube(surface(.48,u),surface(1,u),.044,edge,5,caps=False)
                t=data[0][0]
                tube(t,t+ez*.337,.116,edge,6,.052)
                tube(t-ez*.221,t-ez*.503,.02,copper,4)
                tube(t-ez*.503,t-ez*.686,.061,copper,7,.104)
                oval(t-ez*.735,(.031,.031,.093),copper)
        if l<4:
            radius=r+1.31
            lathe(0,0,[(z+7.071,radius-.218),(z+7.213,radius),(z+7.444,radius)],body)
            for a in range(8):
                f=Facade(a*pi/4,radius*C-.112,z+7.404)
                half=(radius-.115)*S
                for h,w in ((.142,.174),(.915,.163)):
                    f.block(0,0,h,half*2+.061,w,.137,carve)
                for j in range(8 if high else 4):
                    u=half*(2*j/(8 if high else 4)-1)
                    f.block(u,0,.533,.14,.146,.957,lit if j%2==0 else edge)
                    if high and j%2==0:f.ball(u,0,1.034,.126,.126,.156,lit)
    segment('07 · 塔刹 相轮与护链')
    lathe(0,0,[(40.53,1.73),(40.98,1.75),(41.26,1.21),(41.39,1.31),(41.63,1.25),(41.73,.86),(42.44,.72),(42.76,.42),(47.61,.16)],carve,12)
    for j in range(7):
        z=42.68+j*.573; r=1.376-j*.109
        lathe(0,0,[(z,r*.77),(z+.075,r),(z+.188,r),(z+.292,r*.685)],copper,16)
    lathe(0,0,[(46.54,.299),(46.74,.397),(46.85,.183),(47.12,.36),(47.34,.276),(47.61,.139),(48.27,.014)],copper,12)
    if fine:
        for a in range(8):
            f=Facade((a+.5)*pi/4,0)
            for j in range(8):
                def chain(i):
                    t=i/8
                    return (0,.285+8.86*t,46.83-9.93*t-1.01*sin(pi*t))
                f.line(chain(j),chain(j+1),.035,copper,4)
    if west:
        for section in sections.values():
            section.vertices=[(x*.943,y*.943,z*scale) for x,y,z in section.vertices]

def distant(west):
    # Keep the stepped verandas, bowed eaves and seven rings readable on the skyline.
    rock=material('STONE_Masonry','a19583' if not west else '918c80')
    rim=material('STONE_Trim','bdb3a0')
    slate=material('ROOF_Schist','645f56')
    aperture=material('Reveal','443d36')
    segment('石塔轮廓')
    lathe(0,0,[(-.2,11.8),(.71,11.31),(.95,10.65),(1.78,10.65),(2.2,11.33)],rock)
    for l in range(5):
        z=2.21+l*7.46;r=9.46-l*.667
        lathe(0,0,[(z-.09,r),(z+5.73,r),(z+6.27,r+1.53)],rock)
        lathe(0,0,[(z+6.25,r+1.53),(z+6.55,r+2.36),(z+7.38 if l<4 else z+8.835,r-1.1 if l<4 else 1.36)],slate)
        if l<4:lathe(0,0,[(z+7.057,r+1.2),(z+7.498,r+1.3)],rim)
        for j in range(8):
            f=Facade(j*pi/4,r*C,z)
            f.block(0,.036,2.3,1.54,.126,2.52 if (j+l)%2 else 3.21,aperture)
            f.block(0,.176,5.1,2*r*S+.13,.45,.48,rim)
            for k in [-1,1]:f.block(k*r*S*.621,.108,2.314,.81,.27,2.75,slate)
            if l<4:f.block(0,1.15,8.34,2*(r+1.3)*S,.2,.165,rock)
            tip=Facade((j+.5)*pi/4,r+2.3,z)
            tip.beam((0,-1.3,6.41),(0,.11,7.157),.251,rock)
    lathe(0,0,[(40.48,1.72),(41.71,.833),(42.86,.596),(48.27,.025)],slate)
    for j in range(7):
        z=42.67+j*.573; r=1.376-j*.109
        lathe(0,0,[(z,r),(z+.25,r*.785)],slate,8)
    if west:
        for section in sections.values():
            section.vertices=[(x*.943,y*.943,z*45.06/48.27) for x,y,z in section.vertices]

def west_relief(f,u,z,i):
    # Alternating birds, quatrefoils, running beasts and curling branches.
    for j in [-1,1]:
        for k in range(6):
            def p(t):
                return (u+j*(.165+.502*t),.095,z-.11+.14*sin(pi*(t*1.73+i*.14)))
            f.line(p(k/6),p((k+1)/6),.021,carve,5)
        f.ball(u+.476*j,.114,z-.169,.111,.062,.051,lit,5,3)
    if i%3==0:
        for j in range(7):
            a=j*tau/7
            f.ball(u+.167*cos(a),.129,z+.137*sin(a),.086,.054,.084,carve,6,3)
        f.ball(u,.173,z,.104,.062,.103,lit,8)
    elif i%3==1:
        f.ball(u-.04,.115,z-.04,.254,.081,.111,carve)
        f.ball(u+.143,.156,z+.082,.077,.061,.079,lit)
        f.line((u+.21,.155,z+.096),(u+.315,.156,z+.059),.031,lit,4,.002)
        for k in range(3):
            f.line((u-.109,.143,z+.003),(u-.379-k*.069,.12,z+.21-k*.056),.035,lit,5,.012)
    else:
        f.ball(u-.02,.129,z+.032,.296,.082,.105,carve)
        f.ball(u-.294,.159,z+.091,.112,.074,.118,lit)
        for k in [-1,1]:
            f.line((u+.133*k,.153,z),(u+.223*k,.129,z-.182),.045,lit,5,.031)
            f.line((u-.292,.143,z+.117),(u-.287+.12*k,.11,z+.249),.039,carve,5,.006)

def liusheng(level):
    global body,edge,shadow,lit,carve
    high=level==0;mid=level<2
    body=material('STONE_SeaGranite','968a7a',.927,stone=('金钗山花岗岩','968a7a',327,.695) if high else None)
    light=material('STONE_Grain','afa293')
    warm=material('STONE_Local','a7957e')
    edge=material('STONE_Reveal','81776b')
    shadow=material('STONE_Shade','443f39')
    lit=material('STONE_Edge','c4b6a2')
    carve=material('STONE_Relief','aba18e')
    dark=material('STONE_Door','292725')
    cap=material('STONE_Plate','716c61')
    metal=material('METAL_Iron','615a49',.458,.493)
    segment('双层须弥座 · 束腰与四面阶石')
    lathe(0,0,[(-1.873,10.108),(.046,10.074),(.192,9.912),(.289,10.054),(.426,9.972),(.544,9.648),(.811,9.648),(.927,9.936),(1.06,9.937),(1.157,9.657),(1.29,9.314),(1.646,9.314),(1.795,9.646),(1.936,9.717),(2.044,9.677)],body)
    if mid:
        for z,r in [(.281,10.072),(.922,9.958),(1.169,9.768),(1.857,9.797)]:
            lathe(0,0,[(z,r),(z+.069,r)],light)
    for k in range(8):
        f=Facade(k*pi/4,9.307*C)
        if high:
            for j in range(13):
                x=(j-6)*.523
                f.block(x,.017,1.459,.47,.073,.282,edge)
                f.ball(x,.077,1.468,.182,.091,.119,carve,6,3)
            for j in range(20):
                x=(j-9.5)*.357
                f.ball(x,.362,.683,.142,.096,.094,lit,6,3)
        if k%2==0:
            for j in range(10):
                f.block(0,3.195-j*.289,.101+j*.101,2.26,.393,.211+j*.203,body if j%3 else light)
            for s in [-1,1]:f.beam((s*1.212,3.342,.155),(s*1.212,.459,2.064),.247,carve)
    radius=47.5/(16*S)
    for l in range(5):
        r=radius-.599*l;span=r*S
        z=2.044+l*5.31
        segment('第%d层 · 交错券门、方龛与力士'%(l+1))
        lathe(0,0,[(z-.059,r-.019),(z+4.338,r-.019)],body)
        for t,dr,h,mat in [(.055,.22,.153,edge),(.229,.154,.158,light),(3.618,.118,.126,light),(3.801,.235,.187,body),(4.053,.257,.288,edge)]:
            lathe(0,0,[(z+t,r+dr),(z+t+h,r+dr)],mat)
        for k in range(8):
            f=Facade(k*pi/4,r*C,z)
            door=(k+l)%2==0
            w=1.329-l*.073
            if high:
                for j in range(8):
                    n=4+j%2;dx=2*span/n
                    for i in range(n):
                        u=(i-(n-1)*.5)*dx
                        f.block(u,-.006,.561+j*.407,dx-.017,.044,.392,rng.choice([body,body,body,light,warm]))
                for s in [-1,1]:sculpt(f,s*.631*span,.045,.535,2.848-.071*l,l,k+(s+1)//2)
            elif mid:
                for s in [-1,1]:
                    f.block(s*.63*span,.064,1.953,.711,.196,2.267,carve)
                    f.ball(s*.63*span,.216,2.419,.277,.118,.294,lit,6,3)
            if door:
                f.block(0,.068,1.399,w,.191,2.257,dark)
                f.line((0,.069,2.523),(0,.175,2.523),w*.5,dark,24 if mid else 10)
                if mid:
                    for s in [-1,1]:f.block(s*(w/2+.077),.112,1.423,.158,.223,2.303,light)
                    for j in range(11):
                        a=j*pi/11;b=(j+1)*pi/11;rr=w*.5+.077
                        f.beam((rr*cos(a),.137,2.524+rr*sin(a)),(rr*cos(b),.137,2.524+rr*sin(b)),.162,lit if j%4==1 else carve)
            else:
                f.block(0,.076,2.139,w+.348,.141,1.908,lit)
                f.block(0,.161,2.121,w,.102,1.59,shadow)
                if high:sculpt(f,0,.203,1.317,1.563,3,k)
                if mid:f.block(0,.234,1.187,w+.517,.482,.145,carve)
            f.block(0,.193,3.422,w+.572,.301,.145,carve)
            q=Facade((k+.5)*pi/4,r,z)
            x,y,_=q.o
            if mid:
                lathe(x,y,[(z+.238,.325),(z+.381,.315),(z+.484,.243),(z+3.554,.212),(z+3.67,.34),(z+3.82,.352)],carve,10)
                lathe(x,y,[(z+3.606,.268),(z+3.789,.398),(z+3.924,.41)],light,12)
                if high:
                    for j in range(10):
                        a=tau*j/10
                        oval((x+.311*cos(a),y+.311*sin(a),z+3.767),(.111,.108,.179),lit,6,3)
                for u in [-span*.379,span*.379]:
                    f.block(u,.292,4.027,.354,.722,.226,carve)
                    f.block(u,.641,4.193,.298,1.334,.188,light)
                    if high:
                        for s in [-1,1]:
                            f.beam((u,.502,4.023),(u+s*.462,.659,4.299),.163,body)
                            f.block(u+s*.417,.703,4.303,.344,.677,.137,carve)
                q.beam((0,.043,3.816),(0,1.453,4.626),.28,body)
        segment('第%d层 · 挑檐、角脊与平座'%(l+1))
        for k in range(8):
            v=Facade(k*pi/4,0,z)
            n=10 if high else 4 if mid else 2
            m=4 if high else 2 if mid else 1
            def point(t,u):
                rr=(r+1.717)*(1-t)+(r-.887 if l<4 else 1.072)*t
                return v(rr*S*u,rr*C,4.566+(.621 if l<4 else 2.922)*t*(.84+.16*t)+.304*u**4*(1-t)**2)
            surf=[[point(i/m,2*j/n-1) for j in range(n+1)] for i in range(m+1)]
            under=[[vtx-ez*.176 for vtx in row] for row in surf]
            panel(surf,cap);panel(under,edge,True);panel([under[0],surf[0]],light)
            if mid:
                for a,b in zip(surf,surf[1:]):
                    tube(a[0],b[0],.109,lit,6)
                    if high:
                        for j in range(1,n):tube(a[j],b[j],.031,edge,4,caps=False)
                tip=surf[0][0];tube(tip,tip+ez*.273,.112,carve,7,.041)
        if l<4:
            rr=r+.864
            lathe(0,0,[(z+5.049,rr-.255),(z+5.198,rr),(z+5.322,rr)],body)
            if mid:
                for k in range(8):
                    f=Facade(k*pi/4,rr*C-.101,z+5.31)
                    f.block(0,0,.62,rr*2*S,.144,.122,carve)
                    for j in range(6 if high else 3):
                        u=rr*S*(2*j/(6 if high else 3)-1)
                        f.block(u,0,.371,.14,.132,.741,light)
    segment('八角攒尖顶 · 金刚宝箧式相轮刹')
    lathe(0,0,[(30.419,1.26),(30.817,1.358),(31.119,.894),(31.234,1.039),(31.428,.868),(31.964,.564),(35.623,.146)],carve,12)
    for i in range(7):
        t=31.911+i*.446;r=1.071-i*.087
        lathe(0,0,[(t,.74*r),(t+.07,r),(t+.129,r),(t+.208,.697*r)],metal,14 if mid else 8)
    lathe(0,0,[(34.782,.354),(35.017,.241),(35.343,.399),(35.641,.206),(36.06,.036)],metal,12)
    return '石湖六胜塔'
