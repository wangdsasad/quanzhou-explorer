"""Luo Yang Bridge and the islet. The exact nine-point centreline, the ramps,
breaks at the island and both walkable edges come from v0.5/src/luoyang.ts."""
from craft import *
import craft,ornament as art
from ornament import lettering,bracket,lantern,frieze,lattice,plaque
from halls import gable,hip
END=365.77;A=98.41;B=197.15;C=273.5;H=2.6
axis=[(0,-END),(-8.53,-222.41),(-8.98,-214.31),(-12.98,-133.83),(-16.03,A),(-15.29,145.2),(-8.97,159.89),(-5.87,B),(0,END)]
stone=['stone','worn','warm','taupe','slab','stone','mist']
def path(z):
    for ((x,a),(u,b)) in zip(axis,axis[1:]):
        if z<=b:return x+(u-x)*(z-a)/(b-a)
    return 0.
def deck(z):return H*min(1,max(0,(END-abs(z))/22))
def luoyang(name,level):
    art.palette(level)
    for k,c in [('worn','bcb4a6'),('warm','ae9f8d'),('taupe','b4aca1'),('slab','beb8ae'),('mist','c7c5bb'),('wet','76766b'),('lichen','606354'),('deep','56594c'),('joint','686158'),('rock','88877e'),('slate','59625e'),('iron','4f5955'),('tide','a09f8c')]:
        material(k,c,.84)
    ident=name[8:]
    if ident=='bridge':bridge();return '洛阳桥石梁与船形墩'
    if ident=='zhaohui':sanctuary();return '洛阳桥昭惠庙'
    if ident in ('ting','stele'):
        pavilion(ident=='ting')
        return '洛阳桥'+('中亭' if ident=='ting' else '西川甘雨碑亭')
    return tower(ident)
def prism(base,cap,mat):
    n=len(base)
    faces=[tuple(reversed(range(n))),tuple(range(n,n*2))]
    for i in range(n):faces.append((i,(i+1)%n,n+(i+1)%n,n+i))
    craft.part.add(base+cap,faces,mat)
def slab(x,w,z,u,height,d,mat):
    verts=[]
    for y in [height-d,height]:
        verts.append([(path(t)+x+side*w*.5,-t,deck(t)+y) for t,side in [(u,-1),(u,1),(z,1),(z,-1)]])
    prism(*verts,mat)
def waterpier(z,both):
    x=path(z)
    a=atan2(path(z+1)-path(z-1),2)
    f=Facade(a,0,0,x,-z)
    pts=[(-5.75,0),(-2.7,1.3),(2.7,1.3)]+([(5.4,0)] if both else [])+[(2.7,-1.3),(-2.7,-1.3)]
    def course(bottom,top,s,c):
        prism(*[[f(u*s,v*s,h) for u,v in pts] for h in (bottom,top)],c)
    t=deck(z)-.632
    if not art.mid:
        course(-3.97,t,1.,'rock');return
    course(-3.97,-.892,1.062,'deep')
    course(-1.077,t,.973,'joint')
    n=7 if art.high else 2
    for i in range(n):
        h=(t+.96)/n
        c=['wet','lichen','rock','rock','stone','stone','worn'][i] if art.high else ['wet','stone'][i]
        course(-.96+h*i,t-(n-1-i)*h-.023,1.008+rng.random()*.022,c)
        if art.high:
            for j in [-1,1]:
                for k in range(4):
                    u=(k-1.5)*1.341
                    f.block(u,j*1.318,-.966+(i+.5)*h,1.332,.081,h-.036,rng.choice(stone) if i>2 else c)
    course(t-.306,t-.051,1.041,'stone')
    f.block(0,0,t-.077,4.924,3.172,.161,'slab')
    if art.high:
        for k in range(21):
            u=rng.uniform(-5.17,2.485)
            v=rng.choice([-1,1])*min(1.324,.436*(u+5.822))
            h=rng.uniform(-.923,-.326)
            f.ball(u,v,h,.157,.166,.136,rng.choice(['wet','tide','rock']),6,3)
            if k%2==0:
                f.ball(u+.071,v*1.079,h+.096,.094,.084,.068,rng.choice(['slab','tide']),5,2)
def bridge():
    high=art.high;mid=art.mid
    def stretch(start,end,w,bank):
        pts=[start]+sorted(t for t in [v[1] for v in axis]+[22-END,END-22] if start+.015<t<end-.015)+[end]
        for z,u in zip(pts,pts[1:]):
            if bank:slab(0,w-.041,z,u,-.284,5.68,'deep')
            if high:slab(0,w-.069,z-.017,u+.017,-.036,.57,'joint')
            count=7 if high else 3 if mid else 1
            for i in range(count):
                x=(i+.5-count/2)*w/count
                slab(x,w/count-(.012 if high else 0),z+.014 if high else z,u-.014 if high else u,0,.662,rng.choice(stone) if mid else 'worn')
                if high:
                    for j in [-1,1]:
                        v=z if j==1 else u
                        box((path(v)+x,-v,deck(v)-.317),(w/count-.041,.05,.589),'stone')
            if high and u-z>2.16:
                for side in [-1,1]:
                    for q in [z+.187,u-.187]:
                        x=path(q)+side*(w*.5-.694)
                        box((x,-q,deck(q)+.003),(.333,.05,.015),'rock')
            for j in [-1,1]:
                x=j*(w/2-.141)
                slab(x,.213,z-.017,u+.017,.763,.203 if mid else .447,'worn')
                if mid:slab(x,.294,z-.031,u+.031,.119,.247,'rock')
                if not mid:continue
                n=math.ceil((u-z)/(2.28 if high else 4.46))
                for k in range(n):
                    t=z+(u-z)*(k+.064)/n
                    c=rng.choice(stone)
                    f=Facade(atan2(path(t+.1)-path(t-.1),.2),0,deck(t),path(t)+x,-t)
                    f.block(0,0,.454,.251,.267,.951,c)
                    if high:
                        f.block(0,0,.136,.317,.346,.235,'stone')
                        f.block(0,0,.873,.292,.294,.089,'slab')
                        if k%2==0:
                            f.block(0,0,.949,.281,.273,.087,'stone')
                            f.ball(0,0,1.038,.098,.097,.126,'stone',7,3)
                if high and n>1:
                    for k in range(n):
                        p=z+(u-z)*k/n;q=z+(u-z)*(k+1)/n
                        slab(x,.232,p+.049,q-.049,.806,.107,rng.choice(stone))
    for label,a,b,count in [('北段',-END,A,40),('南段',B,C,7)]:
        step=(b-a)/count
        for i in range(count):
            if i%5==0:segment(label+' · 第'+str(i+1)+'至'+str(min(i+5,count))+'孔')
            if mid:stretch(a+i*step,a+(i+1)*step,4.5,False)
            if i:waterpier(a+step*i,count==7 and i%2==0)
        if not mid:stretch(a,b,4.5,False)
    segment('桥南 · 石砌引堤')
    stretch(C,END,7,True)

def pavilion(red):
    segment('中洲 · 石板与抱鼓石')
    box((0,0,H+.039),(5.72,5.72,.225),'rock')
    for i in range(6):
        box(((i-2.5)*.945,0,H+.131),(.934,5.636,.051),stone[i])
    segment('石构梁架 · 榫头 石斗与坐槛')
    for j in [-1,1]:
        for s in [-1,1]:
            x=2.08*j;y=2.08*s
            box((x,y,H+1.693),(.294,.29,3.103),'stone')
            for z,r,t,m in [(.317,.481,.361,'rock'),(.519,.369,.094,'slab'),(2.921,.358,.094,'warm'),(3.06,.493,.205,'stone'),(3.164,.537,.061,'slab')]:
                box((x,y,H+z),(r,r,t),m)
            if art.mid:
                for a in [0,pi/2]:
                    f=Facade(a,0,H,x,y)
                    for k in [-1,1]:
                        f.beam((0,0,2.583),(k*.716,0,3.261),.144,'stone')
                        f.ball(k*.338,0,3.024,.182,.127,.132,'slab')
                    f.block(0,0,3.171,1.497,.213,.111,'rock')
                    f.block(0,0,3.244,1.176,.27,.084,'stone')
        box((0,j*2.08,H+3.281),(5.632,.328,.334),'rock')
        box((j*2.08,0,H+3.281),(.334,5.632,.327),'rock')
        box((j*2.08,0,H+.641),(.41,4.16,.184),'stone')
        for k in [-1,1]:
            box((j*2.08,k*1.269,H+.419),(.258,.294,.478),'rock')
    if not red:
        segment('西川甘雨碑 · 石座与额顶')
        box((0,0,H+.348),(2.68,1.299,.397),'rock')
        box((0,0,H+1.724),(1.957,.47,2.392),'stone')
        box((0,0,H+2.932),(2.224,.613,.207),'slab')
        if art.mid:
            f=Facade(0,.239,H)
            f.block(0,.006,1.697,1.687,.042,2.035,'grey')
            for j in [-1,1]:
                f.block(j*.795,.035,1.707,.024,.031,1.95,'slab')
                f.block(0,.038,1.707+j*.976,1.607,.027,.027,'slab')
            lettering(f,'西川甘雨',0,.044,1.712,.588,2.083,'red',True)
    if art.mid:
        for a in [0,pi]:
            plaque(Facade(a,2.301,H),'中亭' if red else '天下第一橋',0,3.034,2.704,.57,'iron','cream')
    with section_at('攒尖顶 · 翘角与宝珠',0,0,H):
        hip(6.47,6.47,3.43,1.794,.167,.167,.481,0,'roof' if red else 'slate')
        if not red:
            for part in sections.values():
                part.paint[:]=[{'tile':'slate','ridge':'rock','roof':'iron','timber':'iron','yellow':'worn','jade':'slate','wood':'deep'}.get(m,m) for m in part.paint]
        lathe(0,0,[(5.151,.313),(5.288,.338),(5.355,.242),(5.506,.141)],'stone',12)
        oval((0,0,5.653),(.21,.21,.298),'rock',10,6)

def lotus(z,r,n):
    if not art.mid:return
    for i in range(n*2):
        f=Facade(i*pi/n,r,z)
        f.ball(0,.023*r,.026*r,.142*r,.088*r,.124*r,'worn',7 if art.high else 5,3)
        if art.high:
            for j in [-1,1]:
                f.line((j*.131*r,.03*r,.033*r),(0,.068*r,.221*r),.054*r,'stone',6,.008*r)
def courses(z,r,h,n,west):
    # A blind niche in every face, stepped plinth, octagonal eaves and
    # separate returns at each arris.
    lathe(0,0,[(z,.773*r),(z+.082,.804*r),(z+.147,.684*r),(z+h*.713,.641*r),(z+h*.759,.734*r),(z+h*.782,.92*r),(z+h*.802,1.061*r),(z+h*.847,1.051*r),(z+h,.563*r)],'stone',n,pi/n)
    if not art.mid:return
    for j in range(n):
        f=Facade(tau*j/n,.659*r*cos(pi/n),z)
        m='rock' if (j+west)%3 else 'grey'
        f.block(0,.019,h*.432,.324*r,.048,h*.433,m)
        f.block(0,.054,h*.427,.243*r,.032,h*.347,'joint')
        for side in [-1,1]:
            f.block(side*.147*r,.094,h*.444,.039*r,.073,h*.432,'worn')
            f.line((side*.163*r,.087,h*.613),(0,.087,h*.709),.029*r,'slab')
            if art.high:
                f.line((side*.147*r,.128,h*.267),(0,.144,h*.347),.023*r,'stone',5)
        if art.high:
            f.ball(0,.082,h*.428,.072*r,.064*r,h*.087,'stone',8,4)
            f.ball(0,.096,h*.529,.049*r,.051*r,h*.054,'worn',8,4)
            f.line((0,.068,h*.722),(0,.257*r,h*.781),.032*r,'warm',5)
            f.line((-.187*r,.374*r,h*.847),(0,.113*r,h*.987),.033*r,'slab',5)
    if art.high:
        for i in range(n*4):
            a=tau*i/(n*4)
            f=Facade(a,.89*r,z)
            f.line((0,.058*r,h*.826),(0,-.343*r,h*.994),.024*r,'warm',5)
def tower(ident):
    left=ident=='nw'
    north=ident in ['nw','ne']
    low=ident in ['round','six']
    mid=art.mid;high=art.high
    base=deck(-353.8) if north else H
    segment('台基 · 叠砌块石')
    if north or low:
        width=2.65 if north else 2.8
        box((0,0,base-2.95),(width-.231,width-.231,5.105),'wet')
        box((0,0,base-.34),(width,width,.687),'rock')
        if mid:
            for i in range(7):
                size=width-.161+(i%3)*.048
                box((0,0,base-.89-i*.481),(size,size,.458),'wet' if i>3 else 'rock')
        box((0,0,base+.174),(2.441,2.441,.352),'rock')
    if north or ident=='six':
        n=8 if north else 6
        total=5.85 if north else 5.2
        count=5 if north else 3
        step=(total-1.321)/count
        lathe(0,0,[(base+.309,1.256),(base+.392,1.259),(base+.487,1.021),(base+.572,.971),(base+.644,1.036),(base+.742,.841)],'stone',n,pi/n)
        lotus(base+.567,.858,n)
        for i in range(count):
            segment('楼阁式塔 · 第'+str(i+1)+'层')
            courses(base+.741+i*step,1.021-i*.089,step,n,int(left))
        t=base+total-.588
        lathe(0,0,[(t-.036,.351),(t+.081,.341),(t+.146,.244),(t+.263,.24),(t+.337,.141),(t+.442,.098)],'rock',n)
        oval((0,0,t+.468),(.14,.14,.19),'stone',10,4)
        if north:return '洛阳桥北岸'+('西' if left else '东')+'五层石塔'
        return '洛阳桥六角石塔'
    if ident=='round':
        segment('圆身石塔 · 腰线与佛龛')
        lathe(0,0,[(H+.293,1.213),(H+.54,1.186),(H+.61,1.081),(H+.84,1.012),(H+2.5,.993),(H+2.823,.812),(H+2.889,1.114)],'stone',24 if high else 12)
        lotus(H+.582,.974,12)
        for a in [0,pi]:
            f=Facade(a,1.,H)
            f.block(0,.047,1.556,.629,.081,1.157,'joint')
            f.block(0,.104,2.22,.871,.263,.167,'rock')
            if mid:
                for j in [-1,1]:
                    f.block(j*.394,.101,1.574,.141,.231,1.321,'slab')
                    f.beam((j*.459,.161,2.23),(0,.169,2.446),.082,'stone')
                f.ball(0,.123,1.499,.209,.104,.287,'stone',10,6)
                f.ball(0,.111,1.862,.128,.093,.144,'worn',12,6)
        lathe(0,0,[(H+2.848,1.009),(H+2.943,1.201),(H+3.065,1.186),(H+3.411,.456),(H+3.496,.391),(H+4.473,.225)],'rock',6)
        for k in range(3):
            r=.571-k*.084;z=H+3.527+k*.301
            lathe(0,0,[(z,r),(z+.098,r),(z+.139,r-.074)],'worn',8)
        oval((0,0,H+4.664),(.294,.294,.341),'stone',12,7)
        return '洛阳桥圆身石塔'
    if ident=='wind':
        segment('镇风塔 · 圆锥形石身')
        box((0,0,H+.19),(2.1,2.1,.38),'rock')
        lathe(0,0,[(H+.374,1.014),(H+.528,.978),(H+2.945,.079),(H+3.007,.052)],'stone',44 if high else 14)
        if mid:
            box((.69,1.02,H+.615),(.252,.479,1.231),'worn')
            lettering(Facade(pi/2,0,H,.823,1.02),'洛陽橋鎮風塔',0,.014,.653,.224,1.048,'red',True)
            for i in range(7):
                z=.551+i*.316;r=.979-(z-.528)*.371
                lathe(0,0,[(H+z,r+.009),(H+z+.012,r+.008)],'grey',24,caps=False)
        return '洛阳桥镇风塔'
    moon=ident=='moon'
    if moon:box((0,0,H-.349),(2.418,2.467,.707),'rock')
    segment('方形经幢 · 须弥座')
    for z,r,t,m in [(.16,2.12,.321,'rock'),(.551,1.622,.476,'stone'),(.882,1.861,.192,'worn'),(1.649,1.283,1.341,'stone'),(2.44,1.84,.291,'rock')]:
        box((0,0,H+z),(r,r,t),m)
    if mid:
        for j in range(4):
            f=Facade(j*pi/2,.641,H)
            f.block(0,.021,1.645,1.09,.057,1.159,'grey')
            f.block(0,.068,1.645,.981,.052,1.081,'stone')
            if moon and j==1:lettering(f,'己亥歲造',0,.099,1.635,.293,1.009,'charcoal',True)
            else:
                for i in range(-3,4):f.block(i*.121,.099,1.645,.009,.015,.911,'grey')
            f.block(.718,.074,2.801,.267,.268,.451,'stone')
        for k in range(4):
            h=H+2.57+k*.157;r=.636-.082*k
            lathe(0,0,[(h,r),(h+.112,r),(h+.174,r-.086)],'worn',4,pi/4)
    lathe(0,0,[(H+2.582,.422),(H+3.26,.21),(H+3.653,.062)],'rock',6)
    return '洛阳桥'+('月光菩萨经幢' if moon else '中洲方形经幢')

def sanctuary():
    segment('北岸 · 台基与中庭铺石')
    box((0,0,.061),(17.34,21.4,.232),'stone')
    if art.high:
        for i in range(12):
            for k in range(10):
                box(((i-5.5)*1.01,-2.7-(k-4.5)*.764,.159),(.994,.753,.044),rng.choice(stone))
    f=Facade(0,0)
    for j in [-1,1]:
        segment(('东' if j==1 else '西')+'庑 · 长窗与红砖墙')
        f.block(j*5.037,8.283,1.963,6.974,3.649,3.682,'wall')
        f.block(j*7.387,2.475,1.837,2.396,8.683,3.554,'roof')
        f.block(j*5.038,10.136,.651,6.984,.211,1.054,'stone')
        f.block(j*7.411,2.487,3.641,3.251,9.555,.331,'slate')
        if art.mid:
            for x in [3.37,6.72]:
                f.block(j*x,10.138,2.119,2.058,.123,1.687,'cream')
                lattice(Facade(0,10.182),j*x,2.118,1.836,1.491,4)
                f.block(j*x,10.32,1.269,2.143,.32,.162,'stone')
            for k in range(4):
                lattice(Facade(-j*pi*.5,-6.165),-j*(.332+k*1.668),1.971,1.387,2.027,3)
            if art.high:
                for k in range(36):
                    v=-2.126+.254*k
                    f.line((j*5.798,v,3.757),(j*7.411,v,4.063),.092,'slate',8)
                    f.line((j*7.411,v,4.063),(j*9.004,v,3.757),.092,'slate',8)
    segment('前殿 · 五开间与中门')
    f.block(0,8.331,3.625,16.98,3.717,.636,'red')
    f.block(0,-5.69,2.181,16.71,8.991,4.09,'wall')
    f.block(0,-1.145,2.016,8.371,.21,3.812,'wood')
    for k in range(6):
        x=(k-2.5)*3.3
        art.column((x,-10.511,.179),3.652,.191,False)
        art.column((x,.464,.18),3.854,.203,False)
        if art.mid:
            bracket(Facade(0,10.511),x,3.258,.815)
            bracket(Facade(0,-.46),x,3.601,.839)
            if k<5:lattice(Facade(0,-1.032),x+1.65,1.916,3.121,3.338,5)
    if art.mid:
        frieze(Facade(0,10.562),17.724,3.527,.092)
        frieze(Facade(0,-.497),16.92,3.705,.077)
        plaque(Facade(0,10.87),'昭惠廟',0,3.428,3.374,.913)
        for j in [-1,1]:
            lantern(Facade(0,10.934),j*2.081,3.311,.732)
            lantern(Facade(0,-.097),j*3.324,3.546,.697)
    with section_at('临桥门楼',0,-8.416):
        gable(18.5,5.98,3.981,1.745,.621,True)
    with section_at('正殿屋面',0,5.665):
        gable(18.74,10.94,4.35,2.436,.832,True)
    for name,mesh in sections.items():
        if '檐面' in name:
            mesh.paint[:]=[{'roof':'slate','tile':'iron','ridge':'rock'}.get(m,m) for m in mesh.paint]
