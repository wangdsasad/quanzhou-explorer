"""Qingyuan ridge. Each local frame sits on an existing terrain apron.
Axes follow the x,z of hikeShrines.ts. The stairs, cliffs and outer grounds
belong to the game and can adapt to terrain without moving the carved work.
"""
from craft import *
import craft
import ornament as art
from oldtown import colours
from halls import hip,gable

def summit(key,level):
    colours(level)
    for k,c in [('silts','aca593'),('ash','77796e'),('cliff','877769'),('quartz','d8d2c3'),('sandstone','b69f7f'),('granite','b8b7ab'),('pewter','64655f'),('basalt','393f3d'),('carving','c3bcaa'),('copper','96683f'),('amber','bd8954'),('recess','362c23'),('tilegrey','5a5a55'),('russet','863f2f'),('bright','be4d32'),('patina','4f6057')]:
        material(k,c,.84,stone=(k+'·清源山石',c,344+len(k),.28) if art.high and k in ('granite','cliff','sandstone','carving') else None)
    if key=='pagoda':chamber(key);return '弘一法师舍利塔'
    if key=='master':teacher();return '弘一法师坐像'
    if key in ('zhenyi','wangzhou'):lookout(key=='zhenyi');return '振衣亭' if key=='zhenyi' else '望洲亭'
    if key=='first':marker();return '第一山碑'
    if key=='qianshou':redwall();return '千手岩'
    if key in ('mituo','ruixiang'):chamber(key);return '弥陀岩' if key=='mituo' else '瑞像岩'
    if key=='bixiao':three_buddhas();return '碧霄岩 · 三世佛'
    raise ValueError(key)

def hexroof(z,r,h,e,clay=False,stone=False,n=6):
    a=pi/n
    crest='tile' if clay else 'granite' if stone else 'ash'
    field='roof' if clay else 'pewter' if stone else 'tilegrey'
    brown='ash' if stone else 'wood'
    for i in range(n):
        g=Facade(i*tau/n,0)
        def pt(u,t,lift=0):
            R=r*(1-.947*t)
            return g(R*u*sin(a),R*cos(a),z+t*(.38+.62*t)*h+e*u**4*(1-t)**1.95+lift)
        m=10 if art.high else 6 if art.mid else 4
        b=6 if art.high else 4 if art.mid else 2
        for layer,col in [(0,field),(-.108,brown)]:
            panel([[pt(j*2/m-1,k/b,layer) for j in range(m+1)] for k in range(b+1)],col,layer!=0)
        for j in range(m):
            u,v=j*2/m-1,(j+1)*2/m-1
            rod(pt(u,0,-.052),pt(v,0,-.052),.123,brown)
            if art.mid:rod(pt(u,0,.015),pt(v,0,.015),.053,crest)
        for k in range(b):tube(pt(1,k/b,.053),pt(1,(k+1)/b,.053),.078,crest,8)
        tube(pt(1,.046,.047),pt(1.088,0,.224),.091,crest,7,.029)
        if art.mid:
            count=int(2*r*sin(a)/(.15 if art.high else .328))
            for j in range(count):
                u=(2*j+1)/count-1
                for k in range(b):
                    tube(pt(u,k/b,.017),pt(u,(k+1)/b,.017),.032*(1-.75*k/b),crest,5,.032*(1-.75*(k+1)/b))
                if art.high:
                    tube(pt(u,0,-.013),pt(u,-.023,-.013),.05,crest,8)
                    rod(pt(u,.33,-.174),pt(u,.02,-.161),.061,brown)
    lathe(0,0,[(z+h-.15,r*.118),(z+h-.039,r*.121),(z+h+.02,r*.084)],crest,n,0)

def jewel(z,s=1,t='granite',x=0,y=0):
    lathe(x,y,[(z+s*k,s*r) for k,r in [(-.086,.27),(.041,.31),(.12,.28),(.183,.149),(.22,.219),(.32,.182),(.394,.257),(.438,.23),(.49,.163),(.555,.202),(.722,.167),(.913,.04),(1.01,.008)]],t,14 if art.mid else 7)
    if art.high:
        for i in range(12):
            p=Facade(tau*i/12,0,z,x,y)
            p.line((0,.126*s,.238*s),(0,.254*s,.374*s),.061*s,t,7,.013*s)

def arch(f,w,d,r,s,h,t):
    segment('条石筒拱与压顶')
    for side in [-1,1]:
        f.block(side*(w+r)/2,d-.194,h/2,w-r,.388,h,t)
        f.block(side*(w-.161),-.125,h/2,.329,2*d-.25,h,t)
        f.block(side*(w-.16),d+.012,.12,.386,.391,.24,'ash')
        f.block(side*(w-.16),d+.019,h-.144,.402,.39,.289,'silts')
        f.line((side*(w-.16),d,.159),(side*(w-.16),d,h-.215),.145,'granite',10,.138)
        for z in [.23,h-.296]:f.block(side*(r+w)/2,d,z,w-r,.145,.094,'silts')
        for x in [r+.079,w-.385]:f.block(side*x,d+.039,(h-.092)/2,.096,.08,h-.498,'granite')
        if art.mid:
            for i in range(1,int(h/.294)):
                z=i*.294
                f.block(side*(w+r)/2,d+.002,z,w-r,.009,.008,'ash')
                f.block(side*w,0,z,.011,d*2,.009,'ash')
                if art.high:
                    for j in range(-2,3):
                        v=(j+(i%2)*.44)*.799
                        if abs(v)<d-.041:f.block(side*w,v,z-.147,.011,.009,.291,'ash')
                    f.block(side*(r+(w-r)*(.41+.219*(i%2))),d+.006,z-.146,.01,.01,.29,'ash')
    f.block(0,-d+.13,h*.5,2*w,.26,h,'silts')
    f.block(0,d-.194,(h+s+r)/2,2*r,.388,h-s-r,t)
    f.block(0,d-.088,.075,2*r,.395,.15,'ash')
    m=32 if art.high else 16 if art.mid else 8
    def pt(a,v=0,ext=0):return f((r+ext)*cos(a),d+v,s+(r+ext)*sin(a))
    for j in range(m):
        a,b=pi*j/m,pi*(j+1)/m
        for v in (0,-.388):
            panel([[pt(i,v),f(r*cos(i),d+v,s+r)] for i in [a,b]],t,v!=0)
        panel([[pt(i),pt(i,-.388)] for i in [a,b]],'ash',True)
        for k in (0,.129) if art.mid else (0,):
            tube(pt(a,.012,k),pt(b,.012,k),.036 if k else .047,'quartz' if k else 'ash',7)
        if art.mid:
            panel([[pt(i,.029,.018),pt(i,.029,.115)] for i in (a+.0019,b-.0019)] ,'granite' if j%3 else 'silts')
    if art.mid:
        f.block(0,d+.046,s+r+.068,.179,.136,.223,'granite')
        f.ball(0,d+.113,s+r+.092,.049,.027,.054,'ash')
    f.block(0,0,h-.053,w*2+.246,d*2+.217,.133,t)

def ironwork(f,d,r,red):
    m='cinnabar' if red else 'iron'
    segment('两扇弧顶栅门与门环')
    for side in [-1,1]:
        def top(x):return (1.097 if red else 1.277)+.18*cos(pi*x)
        for i in range(7):
            x=(i+.175)/6.54
            f.line((side*x*r,d,.133),(side*x*r,d,top(x)),.025 if i in (0,6) else .016,m)
            if art.mid:
                f.ball(side*x*r,d,top(x)+.013,.036,.033,.046,m)
                if art.high:f.line((side*x*r,d,top(x)+.061),(side*x*r,d,top(x)+.153),.027,m,5,.002)
            if i<6:
                for k in [0,.248,.581]:
                    f.beam((side*r*x,d,top(x)-k),(side*r*(x+1/6.54),d,top(x+1/6.54)-k),.041,m)
        f.block(side*r*.5,d,.248,r-.017,.048,.052,m)
        if art.high:
            f.ball(.096*side,d+.019,.877,.042,.03,.044,'bronze')
            for j in range(10):
                def circle(a):return (.096*side+.046*cos(a),d+.058,.831+.061*sin(a))
                f.line(circle(tau*j/10),circle(tau*(j+1)/10),.009,'bronze')

def slabroof(z,w,d,W,D,h,e=.16,grey=True):
    # Fold the four hip surfaces independently so narrow roofs retain a ridge.
    for j in range(4):
        a,b,c,k=(w,d,W,D) if j%2==0 else (d,w,D,W)
        f=Facade(j*pi*.5,0,z)
        def edge(u,t,l=0):return f((a+t*(c-a))*u,b+(k-b)*t,h*t*(.69+.31*t)+e*u**6*(1-t)**2+l)
        rr='granite' if grey else 'tile'
        low='ash' if grey else 'wood'
        n=16 if art.high else 10 if art.mid else 4
        m=6 if art.high else 3
        for l,mat in [(0,'pewter' if grey else 'roof'),(-.14,low)]:
            panel([[edge(2*i/n-1,t/m,l) for i in range(n+1)] for t in range(m+1)],mat,l!=0)
        for i in range(n):
            rod(edge(i*2/n-1,0,-.073),edge((i+1)*2/n-1,0,-.073),.147,low)
            if art.mid:tube(edge(i*2/n-1,0),edge((i+1)*2/n-1,0),.048,rr)
        for t in range(m):tube(edge(1,t/m,.052),edge(1,(t+1)/m,.052),.103,rr,7)
        tube(edge(1,.069,.073),edge(1.044,-.022,.257),.104,rr,7,.035)
        if art.mid:
            cols=round(a*2/(.186 if art.high else .44))
            for i in range(cols):
                u=(2*i+1)/cols-1
                for t in range(m):tube(edge(u,t/m,.018),edge(u,(t+1)/m,.018),.042*(1-.63*t/m),rr,6,.042*(1-.63*(t+1)/m))
                if art.high:
                    tube(edge(u,.013,-.016),edge(u,-.032,-.016),.066,rr,9)
                    rod(edge(u,.234,-.163),edge(u,.026,-.163),.077,low)
    box((0,0,z+h-.056),(2*W+.048,2*D+.048,.136),'granite' if grey else 'ridge')

def chamber(key):
    hong=key=='pagoda';rui=key=='ruixiang'
    w,d,h,r,s,outer={'pagoda':(1.99,1.81,3.31,.61,1.55,2.8),'ruixiang':(3.24,2.16,4.86,.79,1.97,3.51),'mituo':(3.04,2.16,5.34,.92,2.29,3.05)}[key]
    f=Facade(0,0)
    arch(f,w,d,r,s,h,'carving' if hong else 'granite' if rui else 'sandstone')
    ironwork(f,d-.091,r,hong)
    segment('仿木石作 · 阑额与铺作')
    for k in range(4):
        l,m=(w,d) if k%2==0 else (d,w)
        g=Facade(k*pi/2,m)
        g.block(0,-.132,h+.238,l*2,.34,.485,'ash')
        for z,b,t in [(h+.073,.081,.074),(h+.332,.13,.095),(h+.461,.225,.127)]:g.block(0,b-.097,z,2*l+2*b,.22,t,'silts' if b<.2 else 'granite')
        n=4 if hong else 6
        for j in range(n+1):
            u=(l-.12)*(j*2/n-1)
            g.block(u,.016,h+.142,.204,.449,.28,'granite')
            if art.mid:
                for a in range(3):
                    g.block(u,.158+a*.037,h+.209+.133*a,.194+.162*a,.336+.118*a,.132,'silts' if a==1 else 'granite')
                for q in (-1,1):
                    g.beam((u,.178,h+.092),(u+q*.257,.395,h+.481),.086,'ash')
                    if art.high:g.block(u+q*.169,.352,h+.399,.089,.219,.124,'quartz')
        g.block(0,.366,h+.457,l*2+.89,.176,.144,'ash')
    if key=='mituo':
        slabroof(h+.682,w+.71,d+.707,1.966,1.221,.743,.363)
        stone_gable(h+1.418)
    elif rui:slabroof(h+.682,w+.71,d+.707,.869,.808,.982,.413)
    else:slabroof(h+.682,w+.71,d+.707,1.188,.995,.515,.209)
    if hong:
        segment('弘一大师之塔 · 六角阁刹')
        f.block(0,d+.47,h+.062,.339,.53,.899,'basalt')
        art.lettering(f,'弘一大师之塔',0,d+.743,h+.061,.224,.803,'quartz',True)
        a=h+1.091
        lathe(0,0,[(a-.353,1.233),(a-.163,1.424),(a-.043,1.419),(a+.056,1.353),(a+.327,1.303),(a+.422,1.466),(a+.459,1.442)],'granite',6,0)
        for j in range(6):
            g=Facade(j*pi/3,1.134,a)
            g.block(0,.022,.179,.845,.069,.234,'silts')
            g.line((.676,.006,-.126),(.714,.129,.439),.101,'carving',7,.077)
            if art.mid:
                for k in [-1,1]:g.block(.431*k,.059,.167,.073,.081,.293,'quartz')
                for k in range(7):g.block(.105*(k-3),.069,.182,.047,.035,.176,'ash')
        hexroof(a+.493,1.818,.568,.248,stone=True)
        jewel(a+1.061,.747)
        segment('舍利龛 · 辉绿岩壁与六面小石塔')
        f.block(0,-.11,h/2,2*w-.59,.214,h,'basalt')
        f.block(0,.018,1.947,1.104,.069,1.822,'patina')
        if art.high:
            for q in [-1,1]:
                f.block(.567*q,.049,1.936,.036,.029,1.88,'ash')
                f.block(0,.049,1.936+.932*q,1.176,.029,.036,'ash')
            art.lettering(f,'弘一律师',0,.058,2.629,.851,.153,'quartz')
        lathe(0,-.706,[(0,.39),(.125,.39),(.237,.31),(.307,.352),(.357,.316),(1.04,.312),(1.111,.356),(1.16,.351),(1.198,.416),(1.33,.289),(1.357,.294)],'granite',6,0)
        for j in range(6):
            g=Facade(j*pi/3,.277,0,0,-.706)
            g.block(0,.002,.694,.159,.018,.519,'ash')
            if art.high:
                for t in [-1,1]:g.line((t*.102,0,.349),(t*.102,0,1.035),.022,'quartz')
        jewel(1.349,.528,'carving',0,-.706)
    else:
        rock_buddha(f,rui,d,w,h,s,outer)

def boulder(g,x,v,z,w,d,h,m,seed):
    n=18 if art.high else 12 if art.mid else 8
    def point(i,k,t):
        a=tau*i/n
        q=(1+.112*sin(5*a+seed)*cos(k+seed)+.065*cos(3*a+seed*.3))
        return g(x+w*(t*q*cos(a)+.069*k),v-d*t*q*sin(a),z+h*(k+.087*t*sin(a*4-k+seed)))
    panel([[point(i,k,t) for i in range(n+1)] for k,t in [(-1,.021),(-.89,.539),(-.528,.876),(-.114,1),(.395,.932),(.721,.77),(.913,.537),(1,.006)]],m)

def figure(f,x,v,z,s,kind,pose=0):
    # Profile rings for the shoulders, cowl and oval face. The standing
    # images are scaled as a whole, including their original stone plinth.
    master=kind=='teacher';standing=kind=='standing'
    m='carving' if master else 'amber' if standing else 'sandstone'
    trim='granite' if master else 'copper' if standing else 'cliff'
    dark='ash' if master else 'recess' if standing else 'pewter'
    hair='basalt' if standing else m
    def p(u,t,h):return f(x+s*u,v+s*t,z+s*h)
    def mass(u,t,h,w,d,e,col=m,n=12):
        f.ball(x+s*u,v+s*t,z+s*h,s*w,s*d,s*e,col,n if art.high else 8 if art.mid else 6,8 if art.high else 5)
    def path(points,r,col=m,finish=1):
        for i,(a,b) in enumerate(zip(points,points[1:])):
            w=lambda j:r*s*(1+(finish-1)*j/(len(points)-1))
            tube(p(*a),p(*b),w(i),col,9 if art.high else 6,w(i+1))
    def profile(rows,col,fold=0):
        n=32 if art.high else 16 if art.mid else 8
        def pt(a,h,t,w,d):
            k=1+fold*sin(a*12+.8*h)
            return p(k*w*cos(a),t-k*d*sin(a),h)
        panel([[pt(tau*i/n,*row) for i in range(n+1)] for row in rows],col)
    hipz=1.073 if standing else .353
    face=hipz+.89
    if standing:
        profile([(.04,0,.343,.276),(.131,0,.389,.315),(.236,0,.344,.327),(.47,0,.317,.31),(.718,0,.323,.277),(.93,0,.335,.268),(1.22,0,.309,.206)],m,.035)
        for q in (-1,1):
            mass(q*.156,.132,.062,.139,.235,.062)
            if art.high:
                for j in range(5):mass(q*(.068+.04*j),.344-.02*j,.065,.022,.046,.024-.002*j)
        if art.mid:
            for i in range(-4,5):
                path([(i*.069,.32-.008*i*i,.15),(i*.063,.33-.009*i*i,.41),(i*.054,.29-.006*i*i,.62),(i*.051,.271-.007*i*i,.99)],.012,trim)
            for j in range(5):
                path([(t*.288,.334-.126*t*t-.011*j,.447+.088*j+.198*t*t-.037*t) for t in [i/7 for i in range(-7,8)]],.018,m)
    else:
        mass(0,.105,.126,.607,.41,.15)
        for q in [-1,1]:
            mass(q*.282,.242,.232,.347,.307,.171)
            path([(q*.512,.307,.24),(q*.334,.451,.219),(-q*.08,.46,.297),(-q*.37,.329,.323)],.106,m,.62)
            if art.high:
                for j in range(4):
                    path([(q*(.571-.098*t-j*.017),.31+.163*t,.224+.047*j-.062*t) for t in [i/6 for i in range(7)]],.011,trim)
        for j in range(4 if art.mid else 1):
            path([(i*.055,.514-.114*(i/8)**2-.007*j,.097+.037*j+.046*cos(i*.33+j)) for i in range(-8,9)],.016,trim if j%2==0 else m)
    profile([(hipz-.143,.021,.373,.224),(hipz+.026,0,.392,.269),(hipz+.23,.012,.36,.25),(hipz+.43,-.02,.402,.221),(hipz+.512,-.023,.363,.20),(hipz+.59,-.016,.25,.176),(hipz+.658,.004,.117,.126),(hipz+.762,.008,.101,.109)],m,.027)
    profile([(face-.2,.111,.036,.051),(face-.174,.072,.099,.111),(face-.132,.039,.143,.139),(face-.065,.021,.17,.161),(face+.052,.015,.183,.17),(face+.117,.006,.169,.153),(face+.181,0,.14,.126),(face+.223,0,.081,.079),(face+.24,0,.004,.002)],m)
    if not master:
        mass(0,-.003,face+.138,.188,.177,.124,hair)
        mass(0,-.018,face+.243,.079,.079,.064,hair)
        if art.high:
            for j in range(4):
                count=19-3*j
                for i in range(count):
                    a=tau*(i+.5*(j%2))/count
                    mass((.176-.014*j)*sin(a),(.164-.014*j)*cos(a),face+.118+.041*j,.031,.031,.029,hair,6)
    if art.mid:
        mass(0,.186,face-.015,.021,.031,.056)
        mass(0,.203,face-.046,.029,.027,.023)
        for q in [-1,1]:
            mass(q*.178,-.002,face-.014,.035,.052,.073)
            mass(q*.177,.018,face-.065,.024,.036,.052 if master else .075)
            path([(q*.033,.189,face+.014),(q*.064,.181,face+.007),(q*.101,.164,face+.013),(q*.118,.147,face+.022)],.006,dark,.61)
            path([(q*.025,.187,face+.056),(q*.08,.177,face+.066),(q*.126,.135,face+.056)],.011,trim,.56)
            if art.high:
                mass(q*.021,.216,face-.052,.007,.007,.006,dark,6)
                path([(q*.045,.185,face+.001),(q*.074,.179,face-.003),(q*.097,.166,face+.005)],.005,m)
                path([(q*.177,.04,face-.033),(q*.192,.046,face+.015),(q*.183,.024,face+.044)],.008,trim)
        path([(-.055,.167,face-.094),(-.022,.181,face-.101),(0,.182,face-.1),(.027,.18,face-.099),(.054,.165,face-.093)],.006,dark)
    for q in [-1,1]:
        a=(q*.292,.008,hipz+.487);b=(q*.406,.113,hipz+.092)
        if standing:hand=(-.337,.221,1.019) if q==-1 else (.203,.355,1.528)
        else:hand=(q*.062,.382,.451+.028*q) if pose==0 else ((.34,.472,.22) if q==1 and pose==1 else (q*.109,.359,.692) if q==-1 else (q*.102,.346,.417))
        path([a,b],.135,m,1.053)
        mass(*b,.14,.136,.125)
        path([b,hand],.132,m,.521)
        mass(*hand,.091,.065,.064)
        if art.high:
            for j in range(4):
                u,t,l=hand
                if standing or pose==1 and q==1:
                    path([(u+.031*(j-1.5),t+.043,l),(u+.031*(j-1.5),t+.062,l+(.123-.009*j)*(-1 if (q==-1 if standing else q==1) else 1))],.017,m,.674)
                else:path([(u,t+.038,l+.016*(j-1.5)),(u-q*.087,t+.055,l+.016*(j-1.5))],.011,m,.694)
            for j in range(4):
                path([(q*(.45-.022*j),.032,hipz+.363),(q*(.488-.014*j),.171,hipz+.129),(q*(.395-.031*j),.244,hipz+.072)],.014,trim)
    path([(-.31,.114,hipz+.51),(-.169,.151,hipz+.651),(-.079,.208,hipz+.514),(.12,.248,hipz+.359),(.34,.19,hipz+.189)],.029,trim)
    path([(.21,.139,hipz+.569),(.106,.196,hipz+.417),(-.163,.249,hipz+.214),(-.296,.192,hipz+.191)],.021,m)
    if art.high:
        for i in range(3):path([(-.25,.214,hipz+.483-i*.049),(-.11,.259,hipz+.427-i*.051),(.068,.266,hipz+.293-i*.045)],.013,trim)

def teacher():
    f=Facade(0,0)
    segment('嵌坡岩台 · 上下三石')
    for k,entry in enumerate([(.19,.06,.169,1.864,1.218,1.114,'cliff'),(-.38,-.11,.365,1.503,1.313,1.008,'ash'),(0,0,1.339,1.65,1.364,.591,'silts')]):boulder(f,*entry,k+3)
    segment('弘一法师 · 跏趺坐像')
    figure(f,0,0,1.773,1.399,'teacher')

def lookout(zhen):
    r=(2.7 if zhen else 2.26)*.91
    h=2.86
    l=r*.5;d=r*cos(pi/6)
    segment('六角亭 · 石心与压边')
    lathe(0,0,[(-.12,r+.158),(.014,r+.158)],'silts',6,0)
    lathe(0,0,[(.007,r-.132),(.018,r-.132)],'granite',6,0)
    if art.high:
        for k in range(6):
            g=Facade(k*pi/3,0)
            for j in range(1,4):
                g.block(0,d*.25*j,.018,2*l*j/4,.012,.003,'ash')
            for j in range(-2,2):g.line((0,0,.016),(l*j/2,d,.016),.008,'ash')
        lathe(0,0,[(.016,.325),(.023,.325)],'ash',6,0)
        lathe(0,0,[(.022,.279),(.024,.279)],'granite',6,0)
    segment('六柱 · 花牙与靠椅')
    for j in range(6):
        f=Facade(j*pi/3,d)
        x,y,_=f(-l,0,0)
        lathe(x,y,[(0,.224),(.067,.228),(.088,.192),(.242,.189),(.294,.147)],'granite',12 if art.mid else 6)
        lathe(x,y,[(.274,.136),(1.58,.128),(h-.134,.116),(h+.11,.151)],'wood' if zhen else 'russet',12 if art.mid else 6)
        f.block(0,0,h-.018,2*l,.191,.216,'teak')
        f.block(0,0,h+.11,2*l,.224,.061,'timber')
        f.beam((-l,0,h-.203),(l*.707,-1.713*d,h-.203),.096,'wood') if j%2==0 else None
        for i in range(3):f.block(-l,0,h-.301+.148*i,.28+.193*i,.289+.166*i,.149,'teak' if i==1 else 'wood')
        if art.mid:
            for side in [-1,1]:
                f.beam((l*side,0,h-.718),((l-.581)*side,0,h-.118),.111,'timber')
                for i in range(3):f.block(side*(l-.16-i*.087),0,h-.266-i*.071,.057,.106,.331-.108*i,'wood')
                f.block(side*(l-.138),0,h-.517,.152,.133,.074,'timber')
            f.block(0,0,h-.129,2*l,.203,.035,'umber')
            f.block(0,0,h-.078,2*l,.201,.024,'umber')
        if j==0:
            art.plaque(Facade(0,d+.137),'振衣亭' if zhen else '望洲亭',0,h-.199,1.313,.407,'wood','cream')
            continue
        for i in range(3):f.block(0,-.22+.162*i,.447,l*2-.2,.154,.107,'teak')
        for side in [-1,1]:
            f.block((l-.25)*side,-.077,.23,.145,.389,.41,'wood')
            f.beam((side*(l-.281),-.183,.18),(side*(l-.509),-.184,.399),.075,'timber')
        f.line((-l,.116,.918),(l,.116,.918),.064,'wood',8)
        f.block(0,.075,.668,2*l,.057,.046,'wood')
        count=11 if zhen else 9
        for i in range(count):
            x=(l-.138)*2*((i+.5)/count-.5)
            f.beam((x,.015,.487),(x,.116,.918),.039,'teak')
            if art.high:
                f.block(x,.067,.675,.088,.071,.094,'wood')
                f.block(x,.074,.675,.045,.084,.055,'timber')
    segment('攒尖翘檐与六角藻井')
    if art.mid:
        for k in range(6):
            f=Facade(k*pi/3,0)
            for t in [.95,.72,.49,.26]:
                f.block(0,t*d,h+.047+.956*(1-t),l*2*t+.12,.099,.079,'teak')
            f.beam((-l,d,h+.139),(0,0,h+1.18),.126,'wood')
            f.beam((0,d,h+.092),(0,0,h+1.169),.084,'timber')
            f.beam((-l,d,h-.053),(-l*1.29,d*1.29,h+.438),.119,'teak')
    hexroof(h+.213,r+.801,1.294,.549,clay=not zhen)
    jewel(h+1.501,.654,'ash' if zhen else 'ridge')

def marker():
    f=Facade(0,0)
    segment('碑脚 · 两层叠石')
    boulder(f,0,0,-.552,1.932,1.664,1.447,'ash',15)
    boulder(f,-.45,.217,-.098,1.411,1.303,.911,'cliff',6)
    segment('第一山 · 倒棱立碑')
    g=Facade(0,.08,0,.06)
    def loop(w,d,c,h):
        return [g(x,t,h) for x,t in [(-w+c,d),(w-c,d),(w,d-c),(w,-d+c),(w-c,-d),(-w+c,-d),(-w,-d+c),(-w,d-c),(-w+c,d)]]
    panel([loop(.318,.213,.026,h) for h in [.475,2.206]]+[loop(.312,.203,.027,2.222),loop(.327,.222,.022,2.246),loop(.327,.222,.022,2.286),loop(.306,.192,.023,2.327)],'granite')
    g.block(0,0,2.318,.583,.378,.023,'granite')
    g.block(0,0,.748,.737,.534,.162,'silts')
    if art.mid:
        g.block(0,.213,1.546,.559,.015,1.377,'carving')
        for side in [-1,1]:
            g.block(side*.273,.222,1.546,.008,.009,1.348,'silts')
            g.block(0,.222,1.546+side*.671,.552,.009,.009,'silts')
        art.lettering(g,'第一山',0,.224,1.546,.479,1.266,'basalt',True)
    if art.high:
        for i in range(33):
            x=.249*sin(i*11)
            v=.389+.115*sin(i*1.37)
            g.ball(x,v,.748+.06*sin(i),.091+.031*cos(i),.091,.052,'ash' if i%3 else 'olive',6)

def redwall():
    f=Facade(0,1.8)
    segment('三开间山门 · 乱石墙脚')
    f.block(0,-3.454,2.05,10.81,.304,4.116,'teak')
    for q in (-1,1):
        f.block(q*5.27,-1.8,2.026,.28,3.627,4.055,'rough')
        f.block(q*3.153,-.193,2.035,4.475,.386,4.074,'mortar')
        f.block(q*5.236,.021,2.092,.289,.314,4.164,'rough')
        f.block(q*3.153,.024,.433,4.475,.132,.866,'ash')
        f.block(q*3.153,.058,.866,4.477,.152,.062,'silts')
        if art.mid:
            tones=['silts','granite','sandstone','oyster','pewter']
            def at(i,j):
                return f(q*(.969+i*.392+(.022*cos(j*4+i*7) if 0<i<11 else 0)),.095,j*.276+.012+(sin(i*3.418+j*1.6)*.081 if j in [1,2] else 0))
            for j in range(3):
                for i in range(11):
                    a,b,c,d=at(i,j),at(i+1,j),at(i,j+1),at(i+1,j+1)
                    mid=(a+b+c+d)/4
                    panel([[p.lerp(mid,.048) for p in row] for row in [(a,b),(c,d)]],tones[(i*3+2*j)%5],q<0)
    f.block(0,-.223,3.478,1.919,.454,1.225,'board')
    segment('红砖错缝与菱形花窗')
    if art.mid:
        for j in range(17):
            z=.991+j*.184
            for i in range(27):
                x=(i-13)*.398+(j%2)*.199
                if abs(x)<1.125 and z<3.551 or abs(abs(x)-2.921)<.756 and abs(z-2.16)<.691 or abs(x)>5.18:continue
                f.block(x,.012,z,.383,.046,.172,['baked','rough','shrine','wall','brick'][(i+j*7+i*j*3)%5])
    for q in [-1,1]:
        x=q*2.921
        f.block(x,.029,2.151,1.193,.09,1.219,'recess')
        for b in [-1,1]:
            f.block(x+b*.61,.084,2.151,.112,.172,1.265,'silts')
            f.block(x,.102,2.151+b*.611,1.336,.224,.113,'granite')
            if art.mid:
                for i in range(-5,6):
                    k=.178*i
                    f.beam((x+max(-.553,k-.553),.117,2.151+b*min(.553,k+.553)),(x+min(.553,k+.553),.117,2.151+b*max(-.553,k-.553)),.042,'baked')
                if art.high:
                    for j in range(7):
                        f.block(x+(j-3)*.17,.16,2.151+b*.611,.071,.029,.059,'carving')
        f.block(q*.945,.049,1.47,.188,.391,2.932,'granite')
        f.block(q*.945,.071,.139,.251,.406,.277,'ash')
        f.block(q*1.541,.104,2.191,.56,.069,.391,'bronze')
        f.block(q*1.541,.144,2.191,.519,.035,.353,'brass')
    segment('千手岩 · 石额与落闩木门')
    f.block(0,-.156,.114,1.921,.992,.227,'silts')
    f.block(0,-.357,1.548,2.137,.148,2.718,'recess')
    for q in [-1,1]:
        for j in range(4):f.block(q*(.119+j*.209),-.253,1.536,.199,.11,2.631,'wood' if j%2 else 'teak')
        for z in [.371,.865,2.371,2.736]:
            f.block(q*.431,-.181,z,.813,.064,.082,'board')
            if art.mid:
                for j in range(4):f.ball(q*(.136+j*.199),-.145,z,.022,.012,.022,'bronze')
        if art.mid:
            f.ball(q*.166,-.163,1.314,.096,.054,.096,'bronze',12)
            for j in range(14):
                at=lambda k:(q*.166+.065*cos(tau*k/14),-.096,1.242+.091*sin(tau*k/14))
                f.line(at(j),at(j+1),.014,'brass')
    f.block(0,.063,2.921,2.133,.317,.202,'granite')
    f.block(0,.074,3.346,1.887,.212,.597,'ash')
    f.block(0,.18,3.346,1.746,.097,.496,'quartz')
    art.lettering(f,'千手岩',0,.237,3.346,1.493,.438,'basalt')
    segment('朱瓦直脊与出挑椽头')
    for q in [-1,1]:
        g=Facade(0 if q>0 else pi,1.8)
        g.block(0,.048,3.998,10.921,.261,.216,'wood')
        for j in range(-4,5):
            g.block(1.169*j,.226,3.937,.171,.815,.221,'timber')
            if art.mid:
                g.beam((1.169*j,.093,3.567),(1.169*j,.541,3.935),.106,'teak')
                g.block(1.169*j,.571,4.019,.289,.218,.136,'board')
    slabroof(4.263,6.08,2.439,4.659,.038,1.186,.136,False)
    box((0,0,5.497),(9.471,.296,.204),'baked')
    for q in [-1,1]:
        tube((q*4.419,0,5.503),(q*4.867,0,5.769),.114,'ridge',7,.052)

def rail(f,x,w,n,z=0):
    for i in range(n+1):
        a=x+w*(i/n-.5)
        f.block(a,0,z+.404,.131,.131,.808,'silts')
        f.block(a,0,z+.106,.169,.173,.211,'ash')
        f.block(a,0,z+.828,.168,.168,.067,'granite')
        f.ball(a,0,z+.906,.091,.091,.086,'granite',9)
        if i==n:continue
        b=a+w/n
        for h,t in [(.19,.105),(.684,.091)]:
            f.block((a+b)*.5,0,z+h,w/n,.118,t,'granite')
        if art.mid:
            for j in range(1,6):f.block(a+(b-a)*j/6,0,z+.418,.044,.058,.464,'granite')
            if art.high:
                for q in [-1,1]:
                    f.beam(((a+b)/2,0,z+.551),((a+b)/2+.106*q,0,z+.426),.039,'silts')
                    f.beam(((a+b)/2,0,z+.301),((a+b)/2+.106*q,0,z+.426),.039,'silts')
    f.line((x-.5*w,0,z+.754),(x+.5*w,0,z+.754),.063,'silts',8)

def twin(x,v):
    f=Facade(0,0)
    f.block(x,v,.113,.709,.714,.226,'ash')
    f.block(x,v,.264,.649,.652,.096,'granite')
    for i in range(5):
        r=.298-.029*i;h=.308+.526*i
        lathe(x,-v,[(h,r),(h+.044,1.056*r),(h+.091,.963*r),(h+.316,.922*r),(h+.349,1.058*r),(h+.392,1.37*r),(h+.429,1.52*r),(h+.526,.881*r)],'granite',6,0)
        lathe(x,-v,[(h+.371,1.486*r),(h+.412,1.593*r),(h+.438,1.551*r)],'ash',6,0)
        if art.mid:
            for k in range(6):
                g=Facade(k*pi/3,r*.815,h,x,-v)
                g.block(0,.001,.192,r*.581,.02,.188,'silts')
                g.ball(0,.012,.25,r*.286,.022,.086,'silts')
                if art.high:
                    g.ball(0,.037,.228,.034,.023,.039,'carving')
                    g.ball(0,.032,.165,.044,.031,.052,'carving')
                    g.ball(0,.039,.131,.064,.029,.021,'carving')
                    g.line((r*.762,.519*r,.434),(r*.446,-.029*r,.532),.014,'quartz')
                    for q in [-1,1]:g.block(.378*r*q,0,.198,.027,.046,.229,'carving')
    jewel(2.918,.575,'granite',x,-v)

def stone_gable(h):
    segment('歇山上檐 · 山花与垂脊')
    for q in [-1,1]:
        f=Facade(0 if q>0 else pi,0,h)
        g=Facade(q*pi/2,1.926,h)
        panel([[g(-1.228,0,0),g(1.228,0,0)],[g(-.023,0,.713),g(.023,0,.713)]],'granite')
        for i in range(-3,4):
            t=.68-abs(i)*.153
            g.block(i*.261,.023,t*.5,.096,.058,t,'ash')
        def point(t,u):return f(1.985*u,1.227*(1-t),(.673*t+.208*t*u**6))
        panel([[point(k/4,j/4) for j in range(-4,5)] for k in range(5)],'pewter')
        for j in range(-10 if art.mid else -2,11 if art.mid else 3):
            u=j/(10 if art.mid else 2)
            tube(point(0,u),point(1,u),.088 if abs(u)==1 else .046,'silts',7)
        for j in range(4):
            tube(point(1,j*.25),point(1,(j+1)*.25),.112,'granite',8)
        tube(point(1,1),point(1,1.05)+ez*.258,.139,'granite',8,.029)

def rock_buddha(f,rui,d,w,h,s,outer):
    segment('石室外檐 · 扁额')
    f.block(0,d+.327,h+.242,1.903,.604,.487,'ash')
    art.plaque(Facade(0,d+.589),'瑞像岩' if rui else '弥陀岩',0,h+.244,1.785,.491,'basalt','quartz')
    for side in [-1,1]:
        x=side*(w+(.79 if rui else .92))/2
        f.block(x,d+.082,s+.178,.692,.094,.424,'bronze' if side==-1 else 'quartz')
        if not rui:f.block(side*(w-.709),d+.097,s-.121,.197,.083,1.846,'red')
        if art.high:
            for k in [-1,1]:
                for j in [-1,1]:f.ball(x+.296*k,d+.133,s+.18+.161*j,.011,.008,.011,'ash')
    if rui:
        segment('四角攒尖与顶阁')
        a=h+1.627
        f.block(0,0,a+.424,1.688,1.579,.89,'granite')
        for j in range(4):
            g=Facade(pi*j/2,.78 if j%2==0 else .837,a)
            g.block(0,.008,.409,.458,.072,.614,'silts')
            g.block(0,.055,.409,.368,.039,.524,'cliff')
            for q in [-1,1]:
                g.block(q*.683,.051,.409,.119,.143,.835,'ash')
                g.block(q*.683,.096,.795,.234,.223,.157,'carving')
        slabroof(a+.966,1.145,1.076,.144,.128,.47,.165)
        jewel(a+1.432,.49)
    segment('石埕前栏')
    for q in [-1,1]:
        if rui:rail(Facade(0,outer-.14),2.211*q,2.219,2)
        else:
            rail(Facade(0,outer-.187),1.903*q,1.603,2)
            segment(('东' if q==1 else '西')+'侧 · 五层小石塔')
            twin(q*(w-.046),outer-.179)
    segment('壁面高浮雕 · 头光与叠涩藻井')
    scale=(4.4 if rui else 5.0)/2.27
    a=.189 if rui else .329
    f.block(0,-.336,h/2,2*w-.48,.52,h,'cliff' if rui else 'board')
    f.block(0,.717,.5*a,2.261,1.855,a,'silts')
    f.block(0,.717,a-.054,2.291,1.92,.099,'ash')
    lathe(0,-.66,[(a-.047,.86),(a+.026,.903),(a+.103,.789)],'carving' if rui else 'copper',18)
    if art.mid:
        for j in range(14):
            g=Facade(j*tau/14,.778,a,0,-.66)
            g.ball(0,.02,.027,.182,.127,.074,'granite' if rui else 'amber',10)
        for i in range(4):
            r=1.68-.204*i
            for k in range(4):
                g=Facade(k*pi/2,r)
                g.block(0,0,h-.069+.133*i,r*2+.176,.247,.161,'granite')
    face=a+1.963*scale
    f.line((0,-.096,face),(0,.054,face),.809,'silts' if rui else 'copper',32)
    if art.mid:
        for i in range(32):
            def halo(j,r):return (r*sin(j*pi/16),.064,face+r*cos(j*pi/16))
            f.line(halo(i,.774),halo(i+1,.774),.024,'quartz' if rui else 'gold')
            if art.high:f.line(halo(i,.731),halo(i,.658),.021,'carving' if rui else 'amber')
    if rui:
        material('amber','b4a58c',.791);material('copper','958168',.837)
    figure(f,0,.578,a+.058,scale,'standing')

def three_buddhas():
    h=3.13
    f=Facade(0,0)
    segment('崖下基室 · 红砖门楼')
    f.block(0,-.349,h*.5,6.315,5.244,h,'rough')
    f.block(0,2.292,1.125,1.398,.137,2.262,'recess')
    if art.mid:
        for j in range(-3,4):f.block(j*.187,2.393,1.162,.169,.073,2.151,'wood')
        for z in [.21,.873,2.091]:f.block(0,2.433,z,1.339,.054,.077,'teak')
        for q in [-1,1]:
            for i in range(13):
                for j in range(5):
                    f.block(q*(1.116+j*.394+.12*(i%2)),2.287,.112+i*.181,.374,.064,.17,['rough','baked','shrine'][(i+j*2)%3])
    f.block(0,2.336,2.431,6.41,.307,.246,'ash')
    for q in [-1,1]:
        for a in [.937,2.989]:
            f.block(a*q,2.335,1.433,.346,.343,2.866,'silts')
            f.block(a*q,2.335,.276,.479,.522,.544,'ash')
            f.block(a*q,2.335,2.628,.441,.422,.287,'granite')
    f.block(0,0,h-.209,8.286,6.262,.433,'ash')
    f.block(0,0,h-.073,8.323,6.398,.143,'granite')
    if art.high:
        for k in range(10):
            for i in range(8):f.block((k-4.5)*.818,(i-3.5)*.776,h-.017,.808,.764,.038,'silts' if (i*3+k)%7==0 else 'granite')
    segment('二层石栏 · 东侧楼梯口')
    rail(Facade(0,3.053),0,7.996,6,h)
    rail(Facade(-pi/2,3.996),.396,5.314,4,h)
    rail(Facade(pi/2,3.996),-1.258,3.587,3,h)
    segment('三世佛龛 · 莲台与头光')
    f.block(0,-1.429,h+1.727,5.382,.47,3.45,'cliff')
    f.block(0,-1.117,h+3.296,5.584,.265,.227,'board')
    f.block(0,-.822,h+.293,5.396,1.309,.586,'silts')
    f.block(0,-.752,h+.535,5.435,1.376,.136,'granite')
    for q in [-1,0,1]:
        x=1.698*q
        scale=1.429 if not q else 1.25
        z=h+.708
        v=-.719
        segment(['西侧坐佛','中央坐佛','东侧坐佛'][q+1])
        a=z+1.241*scale
        f.line((x,-1.229,a),(x,-1.142,a),.435*scale,'sandstone',24)
        if art.mid:
            for j in range(24):
                def tip(u):return (x+.413*scale*sin(u*pi/12),-1.135,a+.413*scale*cos(u*pi/12))
                f.line(tip(j),tip(j+1),.029,'carving')
        lathe(x,-v,[(z-.131,.712),(z-.058,.776),(z+.009,.767),(z+.079,.669)],'carving',18)
        if art.mid:
            for j in range(16):
                g=Facade(tau*j/16,.714,z,x,-v)
                g.ball(0,0,0,.132,.102,.079,'sandstone',8)
        figure(f,x,v,z+.023,scale,'seated',q+1)
    segment('前檐石柱与四架梁')
    for q in [-1,1]:
        f.block(q*2.692,-1.093,h+1.725,.154,.268,3.452,'russet')
        for u in [1.57,3.48]:
            for v in [-1.61,2.129]:
                g=Facade(0,v,h)
                x=q*u
                g.block(x,0,1.876,.234,.244,3.748,'granite')
                g.block(x,0,.133,.339,.338,.266,'ash')
                g.block(x,0,.294,.291,.305,.061,'silts')
                g.block(x,0,3.458,.268,.275,.871,'teak')
                for i in range(3):g.block(x,0,3.563+.166*i,.345+i*.165,.354+i*.189,.154,'wood')
                if art.mid:
                    for side in [-1,1]:
                        g.beam((x,0,3.101),(x+.539*side,0,3.809),.111,'timber')
                        g.beam((x,0,3.239),(x,side*.412,3.823),.096,'board')
                    if art.high:
                        for l in [-1,1]:g.block(x+.061*l,.125,1.824,.011,.015,2.831,'silts')
            f.block(x,.251,h+3.958,.26,4.67,.242,'wood')
        art.lantern(Facade(0,2.183),q*2.577,h+3.286,.473)
        art.lantern(Facade(0,-.449),q*1.007,h+3.142,.382)
        g=Facade(0,2.129 if q==1 else -1.61,h)
        g.block(0,0,3.946,7.63,.281,.267,'wood')
        g.block(0,0,3.734,7.321,.257,.129,'red')
    if art.mid:
        for j in range(-8,9):
            f.block(j*.421,.14,h+4.018,.106,5.689,.13,'timber')
    art.plaque(Facade(0,2.303),'碧霄岩',0,h+3.518,1.681,.449,'board','cream')
    segment('双重歇山顶与红瓦')
    hip(9.478,7.618,h+4.248,1.063,5.221,2.651,.491,0)
    f.block(0,0,h+5.187,5.308,2.779,.615,'board')
    hip(6.847,4.384,h+5.496,.813,3.611,1.526,.372,.584)
