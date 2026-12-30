"""Historic south gate district. Plan dimensions match expansion/lc/models.ts."""
from craft import *
import ornament as art
from ornament import column,bracket,lantern,lattice,frieze,plaque,lettering
from halls import gable,hip

def south(name,level):
    art.palette(level)
    for k,c in [('basalt','4c615e'),('carving','687d77'),('white','e6dbc5'),('sea','247582'),('coral','b94531'),('indigo','28496b'),('lake','629590'),('mallow','b7745f'),('brick','a35139'),('greyTile','545553')]:
        material(k,c,.66)
    if name=='tianhou-gate':gate();return '泉州天后宫山门'
    if name=='tianhou-main':sanctuary();return '泉州天后宫正殿'
    if name=='tianhou-rear':rear();return '泉州天后宫寝殿'
    if name in ('tianhou-west','tianhou-east'):
        wing(name.endswith('east'))
        return '泉州天后宫'+('东廊' if name.endswith('east') else '西廊')
    if name=='tianhou-burner':burner();return '泉州天后宫院中香炉'
    if name=='deji':ruins();return '德济门遗址'
    raise ValueError(name)

def wave(f,w,z,depth,scale=1.):
    f.block(0,depth,z,w,.212,.648*scale,'indigo')
    for side in [-1,1]:
        f.block(0,depth+.088,z+side*.31*scale,w,.094,.057,'gold')
    if not art.mid:return
    n=round(w/(.836*scale))
    for i in range(n):
        x=(i+.5-n/2)*w/n
        for k in range(3 if art.high else 1):
            r=(.38-k*.095)*scale
            def pt(t):return (x+r*cos(t),depth+.122,z+(.88*r*sin(t)-.129*scale))
            for t in range(6 if art.high else 3):
                a=pi/(6 if art.high else 3)
                f.line(pt(a*t),pt(a*(t+1)),.027*scale,['lake','white','jade'][k],4)
        if art.high:f.ball(x,depth+.141,z-.048,.061,.038,.061,'gold')

def gate():
    segment('山门 · 石鼓与朱柱')
    for j in [-1,1]:
        for y in [-1.23,1.23]:
            column((j*8.19,y,0),4.8,.389,False)
            if art.mid:
                lathe(j*8.19,y,[(.19,.604),(.7,.577),(.8,.594),(.93,.48),(1.05,.429)],'stone',16)
                for z in (1.015,3.993,4.23):lathe(j*8.19,y,[(z,.425),(z+.072,.431)],'gold',18)
        f=Facade(0,0)
        f.block(j*6.766,0,2.09,2.618,.7,4.18,'wall')
        f.block(j*6.766,.229,.621,2.645,.323,1.21,'stone')
        f.block(j*6.766,.378,1.172,2.725,.246,.14,'grey')
        if art.mid:
            f.block(j*6.766,.373,2.607,2.1,.132,2.262,'timber')
            lattice(f,j*6.766,2.6,1.967,2.102,4)
            for i in range(2):
                x=j*(6.766+(i-.5)*1.262)
                f.ball(x,.41,.62,.403,.046,.389,'carving',12)
                for t in range(8):
                    f.ball(x+.213*cos(t*pi/4),.444,.62+.213*sin(t*pi/4),.091,.052,.09,'stone')
            f.block(j*5.461,.07,2.051,.32,.9,4.19,'red')
            for y in [-1,1]:
                f.beam((j*5.42,.401*y,3.12),(j*4.171,.401*y,4.462),.171,'wood')
                f.beam((j*5.44,.405*y,3.46),(j*3.591,.405*y,4.371),.118,'yellow')
    segment('彩绘门楼 · 浪花与灯笼')
    for a in [0,pi]:
        f=Facade(a,1.226)
        f.block(0,0,4.335,17.924,.6,.58,'red')
        if art.mid:
            wave(f,17.61,4.651,.258)
            for i in [-8.18,-5.38,-2.7,0,2.7,5.38,8.18]:bracket(f,i,4.719,1.037)
            for j in [-1,1]:lantern(Facade(a,1.91),j*4.083,4.256,1.026)
            plaque(Facade(a,1.803),'天后宫' if a==0 else '顺济',0,4.506,5.28,1.482)
    segment('正面 · 翘檐与剪瓷脊')
    hip(20.5,5.73,5.572,1.444,14.76,2.342,.678,1.113)
    for j in [-1,1]:
        with section_at(('东' if j==1 else '西')+'次楼',j*8.151,0):
            box((0,0,6.25),(3.763,3.132,1.37),'wall')
            if art.mid:
                for a in [0,pi]:
                    f=Facade(a,1.582)
                    for x in [-1.415,-.47,.47,1.415]:f.block(x,0,6.286,.633,.123,.921,'jade')
                    frieze(f,4,6.953)
            hip(5.388,4.741,7.243,1.486,3.227,1.704,.444,.968)

def platform(w,d,h,stairs=True):
    segment('台明 · 压面石与须弥座')
    for t,width,ht,m in [(.121,.267,.242,'grey'),(.478,.073,.496,'stone'),(.773,.12,.1,'grey'),(.912,.292,.18,'stone')]:
        box((0,0,h*t),(w+width,d+width,h*ht),m)
    if art.mid:
        for j in range(4):
            f=Facade(j*pi/2,(w if j%2 else d)*.5)
            span=d if j%2 else w;count=round(span/1.613)
            for i in range(count):
                x=(i+.5-count*.5)*span/count
                f.block(x,.05,h*.47,span/count-.047,.149,h*.401,'stone' if i%3 else 'grey')
                if art.high:
                    for side in [-1,1]:
                        f.ball(x+side*.239,.125,h*.49,.214,.035,.118,'grey' if i%3 else 'stone',6,3)
                    f.ball(x,.144,h*.49,.097,.034,.121,'stone',8,4)
    if stairs:
        f=Facade(0,d*.5)
        for i in range(6):
            height=h*(i+1)/6
            f.block(0,1.597-.286*i,height/2,8.6,.359,height,'stone' if i%2 else 'grey')
        for j in [-1,1]:
            f.beam((4.32*j,1.673,.141),(4.32*j,0,h+.115),.347,'stone')
            for v,z in [(1.516,.127),(.062,h)]:
                f.block(4.321*j,v,z+.407,.341,.346,.966,'grey')
                f.ball(4.321*j,v,z+.973,.226,.215,.199,'stone',9,5)
            f.beam((4.32*j,1.57,.765),(4.32*j,0,h+.69),.164,'stone')

def winding(x,y,j,z):
    # Two opposing relief dragons, with a raised spine and a curled tail.
    lathe(x,y,[(z,.654),(z+.13,.668),(z+.201,.532),(z+.461,.49),(z+.57,.409),(z+5.405,.387),(z+5.509,.561),(z+5.663,.595)],'basalt',24)
    if not art.mid:return
    def point(t,rad=.487):
        a=j*(t-1)*3.82*pi
        return V((x+rad*sin(a),y-rad*cos(a),z+.525+4.35*t))
    n=92 if art.high else 29
    for i in range(n):
        t=i/n;r=.081+.146*t
        tube(point(t),point(t+1/n),r,'carving',9 if art.high else 5,r+.146/n,caps=False)
        if art.high:
            tube(point(t,.5+r),point(t+1/n,.5+r),.036,'stone',5,caps=False)
            if i%2==0:
                tube(point(t,.45+r),point(t-.013,.596+r)+ez*.038,.058,'carving',5,.012)
                for k in [-1,1]:
                    oval(point(t,.43+r)+ez*(.65*k*r),(.055,.059,.067),'basalt',6,3)
        if i in [n//4,n//2,n*3//4]:
            f=Facade(j*(t-1)*3.82*pi,0,point(t).z,x,y)
            for side in [-1,1]:
                f.line((.005,.493,0),(j*.241,.608,side*.312),.099,'carving',7,.069)
                for k in range(3):
                    f.line((j*.241,.608,side*.312),(.083*j+.128*(k-1),.692,side*(.533-.044*k)),.037,'stone',6,.007)
    f=Facade(0,.492,z+4.865,x,y)
    f.ball(0,0,0,.366,.315,.301,'carving',13,6)
    f.ball(-j*.242,.202,-.082,.291,.297,.135,'basalt',10,5)
    f.ball(-j*.219,.206,-.264,.247,.255,.067,'carving',9,4)
    for k in [-1,1]:
        f.ball(k*.165,.258,.103,.086,.07,.08,'stone',9,4)
        f.ball(k*.165,.31,.102,.041,.042,.047,'ink')
        f.line((k*.227,0,.163),(k*.343,.005,.532),.092,'stone',8,.016)
        f.line((k*.225,.431,-.121),(k*.221,.439,-.242),.038,'white',6,.003)
        for i in range(5):
            f.line((k*.213,.11-i*.063,.093),(k*(.379+.043*i),-.21-i*.044,.31-.081*i),.081,'basalt',6,.012)

def sanctuary():
    # Preserve the playable forecourt and the side passages in the compressed map.
    platform(29.82,18.7,1.108)
    segment('五开间 · 明间与次间')
    bays=[-12.3,-7.807,-3.078,3.078,7.807,12.3]
    box((0,.39,4.237),(24.3,13.19,6.344),'wall')
    box((0,0,7.381),(25.64,15.159,.37),'wood')
    for j in [-1,1]:
        f=Facade(j*pi/2,12.216)
        f.block(0,0,1.783,14.081,.305,1.34,'stone')
        if art.mid:
            for x in [-4.5,0,4.5]:
                lattice(f,x,4.462,3.36,3.649,5)
    for a in [0,pi]:
        f=Facade(a,8.059)
        for i,x in enumerate(bays):
            if i in (2,3) and a==0:
                segment(('东' if x>0 else '西')+'辉绿岩透雕蟠龙石柱')
                winding(x,-8.059,1 if x>0 else -1,1.108)
                segment('五开间 · 明间与次间')
            else:column(f(x,0,1.103),5.719,.366,False)
            if art.mid:bracket(f,x,6.996,1.416)
        f.block(0,0,6.843,25.984,.624,.62,'red')
        if art.mid:
            wave(f,25.952,6.91,.302,1.043)
            frieze(f,26.881,7.824,.845)
        door=Facade(a,6.19 if a==0 else 7.)
        for i,(left,right) in enumerate(zip(bays,bays[1:])):
            x=(left+right)*.5;w=right-left
            door.block(left,0,3.998,.266,.559,5.81,'red')
            lattice(door,x,3.562,w-.26,4.822,6 if i==2 else 4)
            door.block(x,.182,6.21,w,.23,.373,'jade')
            if art.mid and a==0:
                lantern(Facade(a,8.811),x,6.522,1.235 if i==2 else .961)
        if a==0 and art.mid:
            plaque(Facade(0,9.113),'天后殿',0,6.957,5.033,1.486)
    segment('重檐 · 下层出檐与飞椽')
    hip(30.519,20.175,8.336,2.004,21.34,12.066,1.178,0)
    segment('重檐 · 平座与斗拱')
    box((0,0,10.249),(21.47,12.25,1.83),'wall')
    if art.mid:
        for i in range(4):
            f=Facade(i*pi/2,10.742 if i%2 else 6.14)
            w=12.373 if i%2 else 21.616
            frieze(f,w,10.586,.134)
            for x in range(-2,3):bracket(f,x*w*.21,10.695,.969)
    segment('重檐 · 歇山顶 双龙护珠')
    hip(25.18,15.142,11.526,2.475,17.11,7.318,1.195,2.091)

def rear():
    platform(27.224,14.677,.914)
    segment('寝殿 · 七开间 红砖白石墙裙')
    box((0,.5,3.589),(24.961,10.944,5.498),'wall')
    box((0,0,6.399),(25.483,12.339,.571),'wood')
    spacing=3.531
    for j in [-1,1]:
        f=Facade(j*pi/2,12.493)
        f.block(0,0,1.343,12,.298,.878,'stone')
        f.block(0,0,5.762,12,.156,.426,'cream')
        if art.high:
            for i in range(11):
                for t in range(6):
                    p=(i-5)*1.04+(t%2)*.26
                    f.block(p,.022,2.26+t*.487,.932,.127,.116,'white' if (i+t)%4==0 else 'brick')
        for x in [-3.62,0,3.62]:
            f.line((x,.046,3.838),(x,.172,3.838),1.017,'stone',24)
            f.line((x,.169,3.838),(x,.237,3.838),.857,'ink',24)
            if art.mid:
                for t in range(12):
                    a=pi*t/6
                    f.line((x+.19*cos(a),.257,3.838+.19*sin(a)),(x+.857*cos(a),.257,3.838+.857*sin(a)),.052,'timber')
                f.ball(x,.248,3.838,.211,.082,.211,'gold',12)
    for a in [0,pi]:
        f=Facade(a,6.239)
        wall=Facade(a,4.997 if a==0 else 6.009)
        for i in range(8):
            x=(i-3.5)*spacing
            column(f(x,0,.909),5.182,.302,i in [0,7],i in [0,7])
            if art.mid:bracket(f,x,6.02,1.205)
            if i<7:
                u=x+spacing/2
                wall.block(x,.062,3.431,.27,.472,5.17,'cinnabar')
                if a==0 or i%2:
                    lattice(wall,u,3.09,spacing-.291,4.254,4)
                else:wall.block(u,.103,1.411,spacing,.239,1.027,'stone')
                if a==0 and i%2==0 and art.mid:
                    lantern(Facade(a,6.941),u,5.882,.878)
        f.block(0,0,5.862,25.64,.675,.51,'red')
        if art.mid:
            frieze(f,25.625,5.864,.369)
            frieze(f,26.882,6.688,.707)
            if a==0:plaque(Facade(0,7.227),'寝殿',0,5.914,3.146,1.262)
    gable(27.312,15.776,7.22,3.897,.88,True)

def wing(east):
    name='东廊' if east else '西廊'
    platform(24.88,7.309,.525,False)
    segment(name+' · 廊柱与槅扇')
    box((0,.696,2.702),(23.612,4.701,4.413),'wall')
    box((0,0,4.786),(24.39,6.059,.364),'timber')
    f=Facade(0,2.863);inside=Facade(0,1.68)
    width=23.384; bay=width/7
    for k in range(8):
        x=bay*(k-3.5)
        column(f(x,0,.526),4.087,.222,True)
        if art.mid:bracket(f,x,4.703,.97)
        if k<7:
            u=x+bay/2
            if k in ([1,3,5] if east else [0,2,4,6]):
                lattice(inside,u,2.443,bay-.23,3.795,4)
            else:
                inside.line((u,.011,2.899),(u,.132,2.899),1.137,'white',24 if art.mid else 8)
                inside.line((u,.122,2.899),(u,.193,2.899),.974,'ink',24 if art.mid else 8)
                if art.mid:
                    for i in range(-4,5):
                        a=.204*i; b=sqrt(.97**2-a*a)
                        if east:
                            inside.line((u+a,.206,2.899-b),(u+a,.206,2.899+b),.043,'red')
                            inside.line((u-b,.222,2.899+a),(u+b,.222,2.899+a),.033,'timber')
                        else:
                            for side in [-1,1]:
                                inside.line((u+.707*(a-b),.222,2.899+side*.707*(a+b)),(u+.707*(a+b),.222,2.899+side*.707*(a-b)),.037,'wood')
                    inside.ball(u,.264,2.899,.259,.058,.259,'jade',12)
                    for t in range(6):
                        a=t*pi/3
                        inside.ball(u+.117*sin(a),.321,2.899+.117*cos(a),.071,.051,.075,'gold',6,3)
            if k%2==0 and art.mid:lantern(Facade(0,3.187),u,4.495,.847)
    f.block(0,0,4.527,24.221,.426,.4,'red')
    if art.mid:frieze(f,24.299,4.542,.238)
    for side in (-1,1):
        end=Facade(side*pi*.5,11.81)
        end.block(0,0,2.642,6.31,.436,4.375,'wall')
        end.block(0,0,1.221,6.42,.541,1.422,'stone')
        end.block(0,0,4.698,6.678,.588,.27,'white')
        lattice(Facade(side*pi*.5,12.051),0,3.189,2.641,2.249,4)
        if art.mid:
            for u in (-2.181,2.181):
                end.block(u,.276,3.211,1.041,.106,2.603,'cream')
                end.block(u,.337,3.211,.922,.07,2.519,'brick')
                for i in range(8):
                    end.block(u,.389,2.103+i*.312,.813,.065,.056,'white')
    gable(25.006,7.909,5.591,2.832,.546,False)

def burner():
    segment('海水纹石座与铜鼎')
    n=44 if art.high else 20 if art.mid else 9
    lathe(0,0,[(.05,1.041),(.127,1.032),(.195,.953),(.263,.926),(.307,.843)],'stone',n)
    lathe(0,0,[(.557,.397),(.609,.563),(.78,.761),(1.034,.812),(1.24,.771),(1.368,.847),(1.422,.843),(1.438,.711),(1.297,.668)],'bronze',n,caps=False)
    lathe(0,0,[(1.29,.685),(1.336,.692)],'grey',n)
    for a in [pi/3,pi,5*pi/3]:
        f=Facade(a,.499)
        f.line((0,.126,.281),(0,0,.759),.096,'bronze',n//2,.161)
        f.ball(0,.121,.329,.156,.13,.073,'bronze',9)
        f.ball(0,.052,.636,.18,.171,.117,'gold',8)
    for a in [-pi/2,pi/2]:
        f=Facade(a,.713)
        pts=[(0,.031,.932),(0,.313,1.124),(0,.391,1.524),(0,.304,1.726),(0,.108,1.727),(0,.062,1.443)]
        for p,q in zip(pts,pts[1:]):f.line(p,q,.066,'bronze',9)
        if art.mid:
            f.ball(0,.371,1.532,.123,.145,.128,'gold',9)
            f.ball(0,.401,1.69,.078,.091,.097,'jade')
    if not art.mid:return
    for h,r in [(.678,.661),(.799,.772),(1.199,.806),(1.349,.859),(1.423,.846)]:
        lathe(0,0,[(h-.018,r-.021),(h,r+.016),(h+.018,r-.021)],'gold',n,caps=False)
    for i in range(36):
        f=Facade(i*tau/36,.793)
        f.ball(0,0,1.003,.032,.046,.032,'gold',8,4)
        if art.high:
            f.beam((0,0,.831),(.061,.03,.977),.023,'basalt')
            f.beam((.061,.03,.977),(0,0,1.137),.023,'basalt')
    for i in range(17 if art.high else 5):
        a=i*2.399; r=.368*sqrt((i+1)/17); h=1.729+.171*cos(a*.77)
        p=V((cos(a)*r,sin(a)*r,1.318))
        q=V((cos(a)*r*1.251,sin(a)*r*1.251,h))
        tube(p,q,.01,'red',5)
        tube(q,q+ez*.029,.013,'lantern',5)

def ruins():
    """Use the archaeological alignment of the existing LC map. All z positions
    in this function are game coordinates, with the south entry at +18."""
    mid,high=art.mid,art.high
    stones=['stone','granite','grey','honey','damp','slab']
    for k,c in [('granite','9d968b'),('honey','b3a087'),('damp','847f71'),('slab','bcb5a8'),('ochre','938573'),('earth','736759'),('clay','a19683'),('moss','69704b'),('joint','57524b'),('rail','4e4538')]:material(k,c)
    def block(f,u,v,h,w,d,t,c):
        if not high:
            f.block(u,v,h,w,d,t,c);return
        # Hand-cut granite with independently worn arrises. Keep the middle
        # rings vertical so joints survive a grazing view from the path.
        a=w*.5;b=d*.5;bevel=min(.041,.11*t,.124*d,.124*w)
        p=[(-a+bevel,b),(a-bevel,b),(a,b-bevel),(a,-b+bevel),(a-bevel,-b),(-a+bevel,-b),(-a,-b+bevel),(-a,b-bevel)]
        verts=[];faces=[]
        for dh,shrink in [(-t/2,bevel*.53),(-t/2+bevel,0),(t/2-bevel,0),(t/2,bevel)]:
            for x,y in p:
                verts.append(f(u+x*(1-shrink/a),v+y*(1-shrink/b),h+dh+rng.uniform(-.31,.31)*bevel))
        faces+=[tuple(reversed(range(8))),tuple(range(24,32))]
        for i in [0,8,16]:
            for j in range(8):faces.append((i+j,i+(j+1)%8,i+(j+1)%8+8,i+j+8))
        import craft
        craft.part.add(verts,faces,c)
    def line(a,b,d,height,seed):
        x,z=a; dx=b[0]-x;dz=b[1]-z
        n=math.hypot(dx,dz);f=Facade(atan2(-dz,dx),0,0,x,-z)
        if not mid:
            f.block(n*.5,0,height*.5,n+.12,d,height,'stone');return
        f.block(n*.5,0,height*.401,n+.064,d*.872,height*.853,'joint')
        rows=4 if high else 2
        for k in range(rows):
            rise=height/rows
            run=-.12
            while run<n-.095:
                header=(int(run*3)+k+seed)%4==0
                length=rng.uniform(.675,1.12) if header else rng.uniform(1.322,2.094)
                if not high:length*=1.365
                if run+length>n-.323:length=n+.087-run
                lift=rise*(rng.uniform(.694,1.178) if k==rows-1 else .988)
                w=length-.021
                if header or not high:
                    block(f,run+length*.5,0,k*rise+lift*.5,w,d+rng.uniform(-.079,.109),lift,rng.choice(stones))
                else:
                    for j in [-1,1]:
                        block(f,run+length*.5,j*d*.243,k*rise+lift*.5,w,d*.495+rng.uniform(-.064,.109),lift,rng.choice(stones))
                run+=length
        if high:
            for k in range(round(n*1.731)):
                f.ball(rng.uniform(.03,n),rng.uniform(-.4,.4),height+.025,rng.uniform(.066,.19),.079,.044,rng.choice(['moss','grey','earth']),5,3)
    segment('夯土 · 壕沟与基址分层')
    box((-3,1,.031),(30,15,.076),'clay')
    box((-3,1,.077),(23,8,.021),'earth')
    f=Facade(0,0)
    if mid:
        for k in range(8):
            x=-13.1+2.782*k
            f.block(x,-1,.091,2.733,7.801,.014,'damp' if k%3 else 'ochre')
        for j in [-1,1]:
            line((-14.68,-1+3.94*j),(8.714,-1+3.94*j),.52,.344,9)
        if high:
            for i in range(377):
                x=rng.uniform(-14,8)
                v=rng.uniform(-4.83,2.738)
                if abs(x)<3.35:continue
                f.ball(x,v,.089,rng.uniform(.053,.227),rng.uniform(.044,.147),rng.uniform(.071,.147),rng.choice(stones+['earth']*3),5,3)
    segment('瓮城 · 弧折外墙')
    chain=[(-19,7),(-17,2),(-16,-10),(-8,-13),(9,-13),(18,-9),(19,5)]
    for i,(p,q) in enumerate(zip(chain,chain[1:])):line(p,q,1.326,1.263,i)
    segment('翼城 · 分层丁顺砌筑')
    for i,(p,q) in enumerate([((-18,5),(-11,5)),((-5,5),(5,5)),((5,5),(11,9))]):
        if i==1:
            # Leave a recessed step instead of walling off the walkable opening.
            line((-5,5),(-3.933,5),1.541,1.494,0);line((3.933,5),(5,5),1.541,1.494,1)
        else:line(p,q,1.486,1.487,1)
    segment('门墩 · 花岗岩条石叠砌')
    for j in [-1,1]:
        x=j*6.2
        line((x-1.482,5),(x+1.482,5),3.449,2.081,j)
        for i in range(3):
            block(f,x-1.23+i*1.23,5,2.209,1.211,3.967,.357,'stone' if i%2 else 'slab')
        if mid:
            f.block(j*19,-1,1.296,.548,.549,2.613,'stone')
            block(f,j*19,-1,2.779,.8,.8,.245,'granite')
    segment('旧桥 · 石梁与铺板')
    if not mid:box((0,-8.1,.093),(10.763,5.1,.186),'granite')
    else:
        for j in range(9):
            for k in range(3):
                block(f,(j-4)*1.19,5.831+k*1.969,.094,1.171,1.949,.167,rng.choice(['stone','slab','granite']))
        for i in [-1,1]:
            for k in range(3):
                block(f,i*5.116,5.846+k*1.989,.263,.314,1.968,.192,'stone')
        segment('东侧护栏与南广场铭牌')
        for z in range(-10,9,2):
            f.block(21.5,z,.524,.079,.079,1.054,'rail')
            f.ball(21.5,z,1.072,.079,.08,.068,'bronze')
        for h in [.19,.61,1.016]:f.line((21.5,-10,h),(21.5,8,h),.044,'rail',8)
        # A split marker frames the clear approach from the plaza.
        for j in [-1,1]:
            x=j*6.842
            block(f,x,15.375,.217,4.372,.889,.426,'grey')
            block(f,x,15.375,.904,3.925,.506,1.108,'stone')
            lettering(f,'德济门遗址' if j==-1 else '泉州古城',x,15.638,.927,3.29,.621,'ink')
