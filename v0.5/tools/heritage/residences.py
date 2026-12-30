"""Houses and academies on the old street grid.
Heights in one compound share a reference, even when the roofs load separately."""
from craft import *
import craft
import ornament as art
from oldtown import colours,brickwork,gable as plain
from halls import gable,hip
from streets import rosace
from harbours import place_plan
from shaolin import stage

sl=[726.488,508.02]

def residence(name,level):
    colours(level)
    for k,c in [('paving','b8b4a6'),('plinth','797875'),('granite','9b9891'),('lightstone','c7c0ae'),('block','8f8a7b'),('marble','e2decc'),('plaster','efead6'),('greyrock','74796b'),('ash','79756c'),('brick','ad5039'),('burnt','88372b'),('joint','c7aa8a'),('fired','c1694b'),('pave','b55838'),('paper','e4d1af'),('basalt','40554e'),('diabase','5b776a'),('cedar','804127'),('shade','312425'),('woodlit','925039'),('lake','365351'),('water','40534f')]:
        material(k,c,.884 if k!='basalt' else .657,stone=('旧城砌面',c,670,.338) if art.high and k in ('pave','brick','granite') else None)
    if name.startswith('caiqing-'):
        front=name.endswith('-gate');cai(front)
        return '孝感巷文庄蔡公故宅门厅' if front else '蔡清故居二进正厅'
    if name.startswith('dongguan-'):return wu(name[9:])
    if name.startswith('yifeng-'):
        if name=='yifeng-hall':school();return '一峰书院讲堂'
        if name=='yifeng-stone':meistone();return '梅花石与碑记'
        raise ValueError(name)
    if name.startswith('shilang-'):return mansion(name[8:])
    raise ValueError(name)

def redstone(f,x,z,w,h,seed=0):
    # Half-bond strips alternating with irregularly spaced granite inserts.
    f.block(x,.008,z,w,.072,h,'brick')
    if not art.high:return
    n=max(1,round(h/.381))
    for i in range(n):
        y=z+(i+.5-n*.5)*h/n
        a=0;k=0
        while a<w-.03:
            b=min(w-a,.537 if i%2 and k==0 else rng.uniform(.776,1.58))
            u=x-w/2+a+b/2
            if (2*k+i+seed)%5 in (0,2):
                f.block(u,.058,y,b-.027,.074,h/n-.024,rng.choice(['granite','greyrock','stone','lightstone']))
            else:
                for j in range(2):
                    m=2 if j else 3
                    for l in range(m):
                        f.block(u+b*((l+.5)/m-.5),.047,y+(j-.5)*h/n*.5,max(.013,b/m-.019),.038,h/n*.5-.021,rng.choice(['shrine','brick','baked','brick','burnt']))
            a+=b;k+=1

def drum(f,u,h,sz=1):
    f.block(u,.232,h+.157*sz,.662*sz,.728*sz,.329*sz,'diabase')
    f.block(u,.241,h+.371*sz,.566*sz,.663*sz,.171*sz,'basalt')
    for r,a,b,m in [(.452,.119,.478,'basalt'),(.406,.095,.522,'diabase'),(.363,.076,.545,'basalt')]:
        f.line((u,a*sz,h+.773*sz),(u,b*sz,h+.773*sz),r*sz,m,24 if art.mid else 8)
    if art.mid:rosace(f,u,.555*sz,h+.773*sz,.304*sz,'diabase')
    if art.high:
        for j in range(21):
            a=2*pi*j/21
            f.ball(u+.38*sz*cos(a),.531*sz,h+(.773+.38*sin(a))*sz,.023,.029,.022,'diabase')

def lintel(f,w,z,h,stone=True):
    m='granite' if stone else 'cedar'
    for s in [-1,1]:
        u=s*(w/2+.147)
        f.block(u,.058,z+h*.5,.307,.403,h,m)
        f.block(u,.175,z+.317,.439,.548,.663,'lightstone')
        if art.mid:drum(f,u+s*.343,z,.812)
    f.block(0,.143,z+h+.164,w+1.102,.528,.329,m)
    f.block(0,.101,z+h+.447,w+1.29,.447,.269,'timber')
    for i in range(4):
        x=(i-1.5)*w*.219
        f.line((x,.28,z+h+.459),(x,.514,z+h+.459),.126,'wood',6)
        if art.high:f.line((x,.512,z+h+.459),(x,.522,z+h+.459),.085,'gold',6)

def mansion(key):
    if key=='gate':
        shi_gate();return '施琅故宅东南门'
    if key=='lower':
        shi_hall(key,17.09,7.184,1.036,4.153,1.894,True);return '施琅故宅下厅'
    if key=='upper':
        shi_hall(key,18.824,8.918,1.382,5.051,2.514,True);return '施琅故宅上厅'
    if key=='rear':
        shi_hall(key,18.141,7.869,1.706,4.264,1.979,False);return '施琅故宅后院'
    if key=='east':shi_wing();return '施琅故宅东护厝'
    if key=='court':shi_court();return '施琅故宅天井与外墙'
    raise ValueError(key)

def shi_gate():
    z=1.036;f=Facade(0,0)
    parts=[];heads=[[0,0,7.532,4.231,0,5.801]];walks=[[0,-2.024,2.478,7.224,z,z],[0,2.467,4.777,4.167,z,.025]]
    segment('东南门 · 条石踏跺与门枕石')
    f.block(0,.281,z-1.175,7.65,4.364,2.343,'granite')
    for j in range(6):
        t=(j+.5)/6
        f.block(0,2.457+2.313*t,z-1.008*t-.33,4.173,.389,.659,'lightstone')
    for s in [-1,1]:
        x=s*2.611
        f.block(x,0,z+1.855,2.387,3.089,3.712,'brick')
        f.block(x,0,z+.341,2.449,3.186,.673,'granite')
        parts.append([x,0,2.408,3.159,0,z+3.868])
        for a in [0,pi]:
            g=Facade(a,1.556)
            redstone(g,x,z+1.908,2.292,2.445)
        f.block(s*1.337,.152,z+1.352,.155,1.634,2.717,'wood')
        for h in (.317,1.431,2.347):f.block(s*1.23,.152,z+h,.084,1.539,.137,'timber')
        art.column(f(3.417*s,1.886,z),3.374,.137,True,True)
        if art.mid:art.bracket(Facade(0,1.863),s*3.417,z+3.235,.547)
    f.block(0,0,z+3.394,7.618,3.12,.972,'brick')
    lintel(Facade(0,1.69),2.553,z,2.958)
    f.block(2.831,1.751,z+1.912,.681,.133,1.589,'lightstone')
    art.lettering(Facade(0,1.828),'施琅故宅',2.831,.017,z+1.912,.309,1.322,'ink',True)
    gable(7.778,4.783,z+3.809,1.152,.41,False)
    place_plan('shilang-gate',parts,heads,walks,sl)

def shi_hall(key,w,d,z,h,rise,through):
    f=Facade(0,0)
    top=z+h
    # Lower and upper halls retain a central passage between the two wells.
    aisle=4.214 if key=='upper' else 3.819
    bay=(w-aisle)/4
    parts=[];heads=[];walks=[[0,-d*.5-.052,d*.5+.034,w,z+.062,z+.062]]
    segment('条石台明 · 红砖墁地')
    f.block(0,0,z-1.711,w+.114,d+.071,3.403,'plinth')
    f.block(0,0,z-.075,w+.156,d+.181,.16,'stone')
    f.block(0,0,z+.027,w-.076,d-.073,.069,'pave')
    if art.high:
        for i in range(round(d/.373)):
            v=(i+.5)*d/round(d/.373)-d*.5
            f.block(0,v,z+.063,w-.111,.019,.009,'burnt')
        for i in range(round(w/.378)):
            u=(i+.5)*w/round(w/.378)-w*.5
            f.block(u,0,z+.063,.019,d-.106,.009,'burnt')
    segment('五开间 · 砖石山墙与护墙')
    for s in [-1,1]:
        x=(w+aisle)*.25*s
        v=-.627 if through else -.808
        depth=d-1.726 if through else d-1.835
        f.block(x,v,z+h*.464,bay*2,depth,h*.942,'brick')
        f.block(x,v,z+.415,bay*2+.073,depth+.083,.832,'stone')
        parts.append([x,v,bay*2+.075,depth+.087,0,top])
        g=Facade(s*pi/2,w/2)
        redstone(g,v*s,z+h*.494,depth-.079,h-.858)
        if art.mid:
            g.line((v*s,.097,z+h*.736),(v*s,.17,z+h*.736),.415,'lightstone',16)
            g.line((v*s,.163,z+h*.736),(v*s,.223,z+h*.736),.33,'back',16)
            for i in range(-1,2):
                g.block(v*s+i*.169,.241,z+h*.736,.051,.054,.492,'granite')
        # Freestanding wall side towards the passage.
        g=Facade(-s*pi/2,-aisle/2)
        g.block(-v*s,.023,z+h*.546,depth,.139,h*.729,'plaster')
        if art.mid:
            for i in range(3):
                q=-v*s+(i-1)*depth/3
                g.block(q,.118,z+.98,depth/3-.073,.144,.203,'wood')
                if art.high:
                    g.block(q,.117,z+1.931,depth/3-.193,.087,1.537,'cedar')
                    art.lattice(Facade(-s*pi/2,-aisle/2+.183),q,z+1.892,depth/3-.336,1.371,3)
        for q in [v-depth/2,v+depth/2]:
            f.block(s*(aisle/2-.061),q,z+h*.486,.229,.238,h*.96,'wood')
        for j in range(2):
            u=s*(aisle/2+(j+.5)*bay)
            front=Facade(0,v+depth*.5+.023)
            if j==1 or key=='lower':
                redstone(front,u,z+h*.483,bay-.072,h-.931,j)
                front.block(u,.118,z+h*.488,bay*.662,.257,h*.503,'lightstone')
                art.lattice(Facade(0,v+depth*.5+.252),u,z+h*.488,bay*.571,h*.439,4)
            else:
                art.lattice(front,u,z+h*.418,bay-.128,h*.736,5)
            g=Facade(pi,-v+depth*.5+.027)
            redstone(g,-u,z+h*.475,bay-.147,h-.933)
            if art.mid:art.lattice(Facade(pi,-v+depth*.5+.134),-u,z+2.191,bay*.547,1.271,3)
    if not through:
        f.block(0,-d/2+.179,z+h*.492,aisle,.356,h*.973,'plaster')
        parts.append([0,-d/2+.179,aisle,.376,0,top])
        art.lattice(Facade(0,-d/2+.378),0,z+1.938,aisle-.211,3.372,6)
    segment('穿斗木构 · 檩条与抬梁')
    heads.append([0,0,w+.629,d+1.036,0,top+.152])
    for j in range(-3,4):
        v=d*j/6;z0=top+rise*(1-abs(j)/3)*.81-.297
        f.line((-w*.499,v,z0),(w*.499,v,z0),.149 if j else .198,'wood',9)
    for j in range(6):
        x=(-w*.5+.136,-aisle/2-bay,-aisle/2,aisle/2,aisle/2+bay,w*.5-.136)[j]
        for v in (d*.5-.238,-d*.5+.322):
            art.column(f(x,v,z+.082),h-.361,.17 if j in (2,3) else .149,j in [0,5],j in [0,5])
            if v>0:
                parts.append([x,v,.441,.433,0,top])
                if art.mid:art.bracket(Facade(0,v),x,top-.461,.504)
        f.block(x,0,top-.41,.233,d-.22,.294,'wood')
        if art.mid:
            f.block(x,0,top+.128,.17,d*.689,.19,'timber')
            for s in [-1,1]:
                f.beam((x,0,top+rise-.306),(x,s*d*.451,top-.206),.164,'wood')
                f.block(x,s*d*.223,top+.216,.144,.193,.912,'cedar')
            f.block(x,0,top+rise*.452,.198,.189,rise-.254,'wood')
    segment('梁枋木雕与垂花')
    front=Facade(0,d*.5-.236)
    for z1,m in [(top-.627,'wood'),(top-.321,'timber')]:
        front.block(0,0,z1,w,.246,.297,m)
    if art.mid:
        for s in [-1,1]:
            art.lantern(front,s*(aisle*.5+.565),top-.713,.981 if key=='upper' else .781)
            for j in range(2):
                u=s*(aisle*.5+(j+.5)*bay)
                front.block(u,.131,top-.627,bay-.476,.037,.248,'burnt')
                if art.high:
                    for k in range(5):
                        rosace(front,u+(k-2)*.462,.158,top-.621,.098,'cream')
    if key=='upper':
        art.frieze(front,aisle-.118,top-.483,.131)
        for s in [-1,1]:
            for j in range(6):
                t=j/6;x=s*(aisle*.5-.743*t)
                front.line((x,.008,top-.659-.571*(1-t)**2),(x-s*.142,.008,top-.658-.571*(1-t-1/6)**2),.082,'cedar',7)
    gable(w+.369,d+.976,top,rise,.589 if key=='upper' else .399,False)
    place_plan('shilang-'+key,parts,heads,walks,sl)

def shi_wing():
    segment('东护厝 · 杉木檐廊与条石墙脚')
    f=Facade(0,0);z=1.382;w=8.547
    f.block(0,0,z-1.131,w,4.787,2.259,'granite')
    f.block(0,0,z+.041,w,4.787,.091,'pave')
    f.block(0,-.496,z+1.557,w,3.719,3.212,'plaster')
    f.block(0,-.496,z+.417,w+.12,3.852,.871,'granite')
    for s in [-1,1]:
        redstone(Facade(s*pi/2,w/2),-.496*s,z+1.93,3.737,2.136)
        redstone(Facade(0,1.383),s*2.692,z+1.961,3.068,2.178)
        art.lattice(Facade(0,1.491),s*2.682,z+1.976,1.41,1.403,3)
    art.lattice(Facade(0,1.427),0,z+1.374,2.047,2.524,4)
    g=Facade(0,2.165);parts=[[0,-.496,w+.128,3.852,0,z+3.009]]
    for x in (-4.087,-1.282,1.282,4.087):
        art.column(g(x,0,z+.078),2.976,.121,False)
        parts.append([x,2.164,.324,.341,0,z+3.095])
        if art.mid:art.bracket(g,x,z+2.752,.419)
    g.block(0,0,z+2.971,w,.228,.312,'timber')
    for i in range(8):
        redstone(Facade(pi,2.37),(i-3.5)*1.055,z+1.929,1.043,2.193)
    plain(8.917,5.479,z+3.212,1.117,'tea','tea','umber',.185)
    place_plan('shilang-east',parts,[[0,1.996,w,1.339,0,z+3.201]],[[0,1.272,2.441,w,z+.087,z+.087]],sl)

def shi_court():
    f=Facade(0,0);parts=[];walks=[]
    segment('条石铺院 · 三层院坪与两方天井')
    for a,b,h in [(-20.563,-7.879,1.706),(-6.97,8.753,1.382),(9.719,21.114,1.036)]:
        g=(a+b)*.5
        f.block(0,g,h-1.678,30.357,b-a,3.266,'plinth')
        f.block(0,g,h-.079,30.396,b-a,.118,'paving')
        walks.append([0,a-.024,b+.022,30.375,h-.012,h-.012])
        if art.high:
            n=round((b-a)/.581)
            for j in range(n):
                v=a+(j+.5)*(b-a)/n
                for i in range(20):
                    u=(i-9.5)*1.511
                    if 16.645<v and u>7.5:continue
                    if -1.281<v<7.221 and u>10.26:continue
                    f.block(u,v,h-.021,1.496,(b-a)/n-.017,.021,rng.choice(['stone','paving','paving','granite','lightstone']))
    segment('不同标高的石踏步与排水明沟')
    for a,b,t,q in [(-7.879,-6.97,1.706,1.382),(8.753,9.719,1.382,1.036)]:
        walks.append([0,a-.027,b+.028,30.273,t,q])
        for j in range(3):
            v=a+(j+.5)*(b-a)/3;z=t+(q-t)*(j+.5)/3
            f.block(0,v,z-1.649,30.271,(b-a)/3+.016,3.227,'granite')
            for i in range(12):f.block((i-5.5)*2.518,v,z-.066,2.503,(b-a)/3,.124,'lightstone')
        f.block(0,b+.419,q-.005,29.989,.169,.016,'greyrock')
        if art.high:
            for j in range(146):f.block((j-72.5)*.203,b+.422,q+.001,.061,.189,.029,'basalt')
    for v,h in [(-8.989,1.706),(7.494,1.382)]:
        for s in [-1,1]:
            f.block(-1.688,v+s*.944,h+.013,11.541,.309,.076,'granite')
            f.block(-1.688+s*5.599,v,h+.013,.327,1.749,.076,'granite')
        f.block(-1.688,v,h-.001,10.847,1.528,.022,'pave')
        for i in range(3):
            for j in range(21):
                f.block(-1.688+(j-10)*.512,v+(i-1)*.5,h+.014,.488,.478,.013,'baked' if (i+j)%2 else 'fired')
    segment('后筑围墙 · 出砖入石与小瓦压顶')
    for x,v,l,a,h in [(0,-20.593,30.843,pi,1.706),(-15.144,-14.184,12.789,-pi/2,1.706),(-15.144,.616,16.966,-pi/2,1.382),(-15.144,15.102,12.011,-pi/2,1.036),(15.144,-14.184,12.789,pi/2,1.706),(15.144,.616,16.966,pi/2,1.382),(15.144,13.925,9.739,pi/2,1.036),(-3.728,20.93,22.941,0,1.036)]:
        g=Facade(a,0,0,x,-v)
        g.block(0,0,h-.622,l,.377,5.287,'granite')
        g.block(0,0,h+1.241,l,.422,1.694,'brick')
        g.block(0,0,h+2.064,l+.036,.529,.145,'plaster')
        g.block(0,0,h+2.186,l+.075,.695,.134,'tea')
        g.block(0,0,h+2.294,l+.043,.368,.112,'umber')
        parts.append([x,v,l,.457,a,h+2.337])
        if art.mid:
            n=round(l/3.742)
            for j in range(n+1):
                u=l*(j/n-.5)
                g.block(u,0,h+1.027,.358,.568,2.189,'stone')
                g.block(u,0,h+2.152,.507,.738,.181,'lightstone')
                if j<n and art.high:
                    u+=.5*l/n
                    for k in range(3):
                        g.block(u,.214,h+.722+k*.52,l/n-.327,.076,.055,'baked')
                        g.block(u+(k-1)*.537,.226,h+.671+k*.54,.679,.094,.326,'granite')
            if art.high:
                for j in range(round(l/.237)):
                    u=l*((j+.5)/round(l/.237)-.5)
                    for s in [-1,1]:g.line((u,0,h+2.311),(u,s*.369,h+2.212),.051,'tea',5)
    place_plan('shilang-court',parts,[],walks,sl)

def brick_relief(f,u,z,r,weathered=False):
    # A relief cut in clay. Keep a missing corner on the eastern inset.
    f.block(u,.072,z,2.46*r,.169,1.63*r,'burnt')
    f.block(u,.169,z,2.29*r,.091,1.463*r,'shrine')
    if not art.mid:return
    for s in [-1,1]:
        f.block(u+s*1.096*r,.271,z,.103*r,.128,1.45*r,'fired')
        f.block(u,.271,z+s*.682*r,2.251*r,.119,.103*r,'fired')
    for j in range(3):
        if weathered and j==2:continue
        x=u+(j-1)*.654*r
        y=z+r*(.149 if j!=1 else -.029)
        f.beam((u,.279,z-.55*r),(x,.277,y),.049*r,'fired')
        for i in range(7):
            a=2*pi*i/7
            f.ball(x+.191*r*cos(a),.277,y+.196*r*sin(a),.102*r,.079,.112*r,'baked' if i%2 else 'fired',7,4)
        f.ball(x,.326,y,.117*r,.092,.122*r,'burnt')
        if art.high:
            for k in range(5):
                a=k*pi*.4
                f.ball(x+.078*r*cos(a),.423,y+.078*r*sin(a),.027,.039,.027,'fired')
    if weathered:
        f.block(u+.587*r,.236,z+.226*r,.298*r,.061,.276*r,'rough')
        f.block(u+.727*r,.24,z+.042*r,.214*r,.066,.143*r,'mortar')

def cai(front):
    from ancestral import paired
    w,d,h=(24.646,8.427,5.264) if front else (26.347,9.397,6.226)
    c=4.814 if front else 5.927
    b=(w-c)/4
    f=Facade(0,0)
    segment('石砌下碱 · 五开间红砖外墙')
    f.block(0,0,-.158,w+.296,d+.243,1.234,'stone')
    f.block(0,0,.362,w+.279,d+.318,.281,'lightstone')
    # Recess the centre bay inside the original street-house collision.
    for s in (-1,1):
        x=(c+w)*.25*s
        f.block(x,-.134,h*.5,2*b,d-.314,h-.084,'shrine')
        f.block(x,-.134,.881,2*b+.166,d-.116,.868,'granite')
        f.block(x,d*.5-.159,h-.487,2*b,.466,.677,'plaster')
        g=Facade(0,d/2-.258)
        for j in range(2):
            u=s*(c*.5+(j+.5)*b)
            redstone(g,u,h*.5+.264,b-.219,h-2.113)
            g.block(u+b*.494*s,.088,h*.498,.348,.446,h-.678,'plaster')
            if front and j==0:
                g.block(u,.174,2.896,2.316,.201,2.688,'marble')
                art.lattice(Facade(0,d*.5+.044),u,2.914,2.044,2.426,4)
            elif front:
                for radi,m,v in [(1.269,'lightstone',.249),(1.083,'pave',.343),(.947,'back',.402)]:g.line((u,.156,2.961),(u,v,2.961),radi,m,27 if art.mid else 9)
                if art.mid:
                    for k in range(-3,4):
                        x1=k*.229;dz=sqrt(.94**2-x1*x1)
                        g.block(u+x1,.432,2.961,.081,.139,dz*2,'timber')
                        if k%2:g.block(u,.478,2.961+x1,dz*2,.092,.076,'cedar')
            elif j==0:
                art.lattice(Facade(0,d*.5+.023),u,2.659,b-.469,3.966,6)
            else:
                brick_relief(Facade(0,d*.5+.059),u,2.972,1.359,s>0)
        g=Facade(s*pi/2,w*.5)
        redstone(g,0,h*.5+.187,d-.39,h-1.349)
        if art.high:
            for j in range(6):
                g.block((j-2.5)*1.183,.121,h-.853,.686,.143,.259,'back')
        redstone(Facade(pi,d*.5-.015),x,h*.5+.299,b*2-.119,h-1.189)
    segment('凹寿门与石鼓' if front else '厅前格扇、额枋与石柱')
    f.block(0,-.709,h*.5,c+.032,d-1.445,h-.163,'wood')
    g=Facade(0,d*.5-1.426)
    if front:
        paired(g,2.883,3.06,2.087,'cedar')
        lintel(g,2.91,.541,3.221)
        art.plaque(Facade(0,d*.5-.846),'文庄蔡公故宅',0,4.358,4.057,.657,'ink','gold')
        for s in (-1,1):
            if art.mid:
                art.lantern(Facade(0,d*.5-.32),s*1.869,3.92,.674)
                g.block(s*1.963,.146,2.308,.463,.323,2.824,'granite')
        for j in range(3):f.block(0,d*.5+.187+j*.194,.168-.079*j,4.733,.811-.187*j,.327-.129*j,'stone')
    else:
        art.lattice(g,0,2.633,c-.044,4.208,8)
        art.plaque(Facade(0,d*.5-.932),'庙庭配享',0,5.163,3.811,.929,'board','gold')
        for s in (-1,1):art.lantern(Facade(0,d*.5-.138),s*2.284,4.931,.979)
    if art.mid:
        for j in range(6):
            x=(-w*.5+.111,-c/2-b,-c/2,c/2,c/2+b,w*.5-.111)[j]
            g=Facade(0,d*.5+.161)
            art.column(g(x,0,.464),h-.831,.168,True,True)
            art.bracket(g,x,h-.537,.579)
            f.block(x,0,h-.358,.191,d+.284,.244,'wood')
    for j in (-1,1):f.block(0,j*d*.5,h-.341,w+.11,.463,.327,'timber')
    if not front:art.frieze(Facade(0,d*.5+.238),w-.34,h-.542,.089)
    gable(w+.337,d+1.064,h,2.087 if front else 2.648,.763 if front else .924,False)

wu_origin=[-138.989,1027.451]
def wu(key):
    if key=='entry':wu_entry();return '东观西台头门'
    if key=='screen':wu_hall(True);return '东观西台中门与屏风'
    if key=='shrine':wu_hall(False);return '吴氏合族大宗祠正厅'
    if key=='home':wu_rear();return '东观西台后座'
    if key=='wells':wu_yards();return '东观西台三天井'
    raise ValueError(key)

def pendant(f,u,z,s):
    x,y,h=f(u,0,z)
    lathe(x,y,[(h+a*s,r*s) for a,r in [(-.873,.039),(-.791,.154),(-.6,.218),(-.464,.163),(-.432,.223),(-.366,.209),(-.29,.139),(-.078,.138),(0,.252)]],'cedar',12)
    if art.high:
        for j in range(9):
            a=j*2*pi/9
            f.ball(u+.182*s*cos(a),.182*s*sin(a),z-.558*s,.063*s,.062*s,.147*s,'gold' if j%2 else 'burnt')
        f.ball(u,0,z-.863*s,.082*s,.081*s,.073*s,'gold')

def sparrow(f,x,z,s):
    for i in range(9):
        t=i/9;q=t+1/9
        f.beam((x+s*.947*t,.104,z-.651*(1-t)**2),(x+s*.947*q,.104,z-.651*(1-q)**2),.142,'cedar')
    if art.high:
        for j in range(3):
            rosace(f,x+s*(.153+j*.161),.103,z-.257/(j+1),.148/(j+1),'cream')
        f.line((x,.041,z-.803),(x+s*.578,.066,z-.154),.052,'wood',7)

def wu_entry():
    from halls import lion
    z=.678;h=5.37;w=16.451;d=6.886
    parts,walks=stage(z,-.305,14.73,3.263,4.818,6.939,8.236,1.973)
    segment('门厅 · 石鼓与双边石窗')
    f=Facade(0,0)
    f.block(0,0,z-.929,w,d,1.837,'granite')
    f.block(0,0,z-.077,w+.14,d+.185,.154,'stone')
    walks.append([0,-d/2-.147,d/2+.03,w,z,z])
    for s in (-1,1):
        x=5.126*s
        f.block(x,-.43,z+h*.48,6.157,5.904,h*.983,'brick')
        f.block(x,-.43,z+.409,6.262,5.944,.827,'granite')
        parts.append([x,-.43,6.238,5.963,0,z+h])
        redstone(Facade(s*pi/2,8.219),-.429*s,z+2.739,5.92,3.947)
        for a in [0,pi]:
            g=Facade(a,2.553 if not a else 3.413)
            for i in range(2):
                u=(3.566+i*3.091)*s
                g.block(u,.149,z+2.572,3.037,.333,3.391,'lightstone')
                g.block(u,.316,z+2.564,2.711,.117,3.091,'diabase')
                for dz in (-1.021,1.021):
                    g.block(u,.408,z+2.554+dz,2.52,.104,.857,'basalt')
                    if art.mid:
                        for j in range(-1,2):lion(Facade(a,g.o.dot(g.n)+.468),u+j*.712,z+2.554+dz,1.195,art.high)
                g.block(u,.364,z+2.553,2.537,.219,1.114,'shade')
                if art.mid:
                    for j in range(-5,6):g.line((u+.214*j,.521,z+2.008),(u+.214*j,.521,z+3.098),.056,'lightstone',7)
            if art.mid:art.lantern(Facade(a,g.o.dot(g.n)+.884),s*3.537,z+4.576,1.101)
        # Folded leaves leave the 3.6 m passage clear.
        f.block(s*1.951,.928,z+1.853,.171,2.241,3.707,'wood')
        for j in range(4):f.block(s*1.853,.928,z+.331+j*.898,.083,2.171,.123,'timber')
    segment('石刻门联与门头大匾')
    front=Facade(0,3.237)
    lintel(front,3.664,z,3.769)
    f.block(0,0,z+4.493,4.231,6.071,1.492,'timber')
    for s in [-1,1]:
        x=s*2.169
        front.block(x,.372,z+2.136,.447,.236,3.303,'greyrock')
        art.lettering(front,'东观读书荣分雕锦' if s>0 else '西台执法望重豸冠',x,.496,z+2.132,.291,3.012,'cream',True)
        for j in range(3):
            x=s*(2.119+2.976*j)
            if j:art.column(front(x,0,z),h-.458,.158,True,True)
            if art.mid:
                art.bracket(front,x,z+h-.551,.647)
                for k in [-1,1]:
                    if j<2 or s*k<0:sparrow(front,x,z+h-.864,k)
            parts.append([x,3.217,.373,.431,0,z+h])
    front.block(0,0,z+h-.722,w,.461,.322,'wood')
    art.plaque(Facade(0,3.741),'东观西台',0,z+4.497,4.617,1.163,'ink','gold')
    if art.mid:
        for x in (-6.564,-3.573,3.573,6.564):pendant(front,x,z+h-.806,.741)
    gable(16.871,7.963,z+h,1.813,.694,False)
    place_plan('dongguan-entry',parts,[[0,0,w,d,0,z+h]],walks,wu_origin)

def wu_hall(screen):
    z=.706 if screen else .901
    h=4.796 if screen else 5.864
    w,d=(15.646,7.768) if screen else (14.725,10.263)
    col=2.047 if screen else 2.416
    key='screen' if screen else 'shrine'
    parts=[];walks=[[0,-d*.5-.102,d*.5+.153,w+.151,z,z]]
    heads=[[0,0,w+.267,d+.375,0,h+z+.145]]
    f=Facade(0,0)
    segment('抬梁木构 · 柱础和廊心')
    f.block(0,0,z-1.027,w+.106,d+.146,2.03,'granite')
    f.block(0,0,z-.109,w+.224,d+.332,.191,'stone')
    f.block(0,0,z-.024,w-.188,d-.227,.046,'pave')
    if art.high:
        for i in range(round(w/.338)):f.block((i+.5-round(w/.338)*.5)*.338,0,z-.001,.012,d-.252,.011,'burnt')
        for i in range(round(d/.341)):f.block(0,(i+.5-round(d/.341)*.5)*.341,z-.001,w-.207,.013,.011,'burnt')
    for s in (-1,1):
        x=s*(w*.5-.877)
        f.block(x,0,z+.482*h,1.751,d-.983,h*.969,'brick')
        f.block(x,0,z+.369,1.797,d-.876,.76,'stone')
        parts.append([x,0,1.798,d-.789,0,z+h])
        redstone(Facade(s*pi/2,w*.5),0,z+.49*h,d-1.011,h-1.501)
        g=Facade(-s*pi/2,-w*.5+1.765)
        g.block(0,.042,z+.521*h,d-.938,.113,.82*h,'plaster')
        for i in range(3):
            u=(i-1)*(d-1.381)/3
            g.block(u,.153,z+2.095,(d-1.381)/3-.081,.107,3.33,'cedar')
            art.lattice(Facade(-s*pi/2,-w*.5+2.014),u,z+2.116,(d-1.381)/3-.281,2.958,3)
    segment('穿斗架 · 梁托、瓜柱和檩木')
    rise=1.724 if screen else 2.421
    for x in [-w*.5+.141,-4.797,-col,col,4.797,w*.5-.141]:
        for s in [-1,1]:
            v=s*(d/2-.656)
            g=Facade(0 if s==1 else pi,abs(v))
            u=x*s
            art.column(f(x,v,z),h-.306,.182 if abs(x)<3 else .154,abs(x)>5)
            parts.append([x,v,.412,.446,0,z+h])
            if art.mid:
                art.bracket(g,u,z+h-.714,.681)
                for k in [-1,1]:
                    if abs(x)<5 or u*k<0:sparrow(g,u,z+h-.943,k)
        f.block(x,0,z+h-.489,.267,d-.532,.311,'timber')
        f.block(x,0,z+h+.139,.219,d*.744,.245,'cedar')
        if art.mid:
            for s in [-1,1]:
                f.block(x,s*d*.303,z+h-.051,.218,.266,.689,'wood')
                f.beam((x,s*d*.407,z+h-.162),(x,0,z+h+rise-.304),.142,'timber')
                f.block(x,s*d*.134,z+h+.531,.161,.239,.727,'wood')
            f.block(x,0,z+h+.476*rise,.186,.217,rise*.848,'cedar')
    for i in range(-3,4):
        t=1-abs(i/3)
        v=i*d/6
        f.line((-w*.5,v,z+h+rise*(.643*t+.357*t*t)-.312),(w*.5,v,z+h+rise*(.643*t+.357*t*t)-.312),.124,'wood',8)
    for s in [-1,1]:
        g=Facade(0 if s==1 else pi,d*.5-.637)
        g.block(0,0,z+h-.718,w,.317,.413,'cedar')
        art.frieze(g,w-.255,z+h-.678,.212)
        if art.mid:
            for u in [-5.921,-3.413,3.413,5.921]:pendant(g,u,z+h-.852,.899)
        for k in [-1,1]:
            art.lantern(g,k*3.981,z+h-.931,1.149 if not screen else .869)
    if screen:
        segment('中门屏风 · 题联和棂花')
        g=Facade(0,.299)
        g.block(0,0,z+1.791,3.749,.391,3.488,'cedar')
        g.block(0,.237,z+1.843,3.358,.106,3.055,'ink')
        g.block(0,0,z+.236,4.049,.716,.417,'greyrock')
        g.block(0,0,z+3.646,4.179,.663,.252,'timber')
        parts.append([0,.291,4.113,.762,0,z+3.893])
        if art.mid:
            for i,line in enumerate(['东壁图书府','西园翰墨林','闻诗知国政','讲易见天心']):
                x=(1.5-i)*.743
                art.lettering(g,line,x,.311,z+1.874,.461,2.447,'gold',True)
                for dz in [-1.351,1.349]:rosace(g,x,.311,z+1.898+dz,.119,'cream')
            art.lattice(Facade(pi,-.091),0,z+1.916,3.471,2.966,7)
    else:
        segment('正厅神龛 · 木作栏板与祭桌')
        g=Facade(0,-2.861)
        g.block(0,-.949,z+2.462,8.091,2.421,4.948,'wood')
        parts.append([0,-3.827,8.136,2.446,0,z+4.87])
        for i in range(-2,3):
            x=i*1.521
            g.block(x,.319,z+2.138,1.336,.207,3.807,'burnt')
            g.block(x,.453,z+2.564,1.167,.108,2.007,'ink')
            g.block(x,.592,z+1.483,1.523,.421,.182,'timber')
            if art.mid:
                for j in [-1,0,1]:
                    g.block(x+j*.313,.583,z+2.158,.247,.132,1.147,'board')
                    g.block(x+j*.313,.662,z+2.175,.094,.043,.746,'gold')
                for k in [-1,1]:rosace(g,x+.296*k,.503,z+.877,.213,'gold')
        art.plaque(Facade(0,-2.472),'吴氏大宗祠',0,z+4.356,4.838,1.014,'ink','gold')
        g.block(0,2.203,z+1.161,4.331,1.041,.204,'cedar')
        g.block(0,2.211,z+.901,4.074,.941,.322,'burnt')
        parts.append([0,-.657,4.33,1.044,0,z+1.87])
        for s in [-1,1]:
            for y in (1.854,2.584):g.block(s*1.911,y,z+.493,.192,.199,.917,'wood')
            lathe(s*1.439,.658,[(z+1.252,.147),(z+1.339,.204),(z+1.477,.197),(z+1.587,.082),(z+1.761,.112)],'jade',14)
        lathe(0,.658,[(z+1.242,.292),(z+1.361,.382),(z+1.536,.431),(z+1.633,.373),(z+1.692,.437)],'bronze',17)
    gable(w+.356,d+1.291,z+h,rise,.594 if screen else .791,False)
    place_plan('dongguan-'+key,parts,heads,walks,wu_origin)

def wu_rear():
    from ancestral import paired
    f=Facade(0,0);z=.763;w=12.356;d=8.931;h=4.243
    segment('后座宅第 · 石基、檐墙与侧门')
    f.block(0,0,z-1.127,w+.137,d+.071,2.237,'granite')
    f.block(0,-.552,z+h*.478,w,d-1.21,h*.973,'brick')
    f.block(0,-.531,z+.382,w+.063,d-1.039,.809,'granite')
    f.block(0,3.919,z-.024,w,.976,.049,'pave')
    for a in (-pi/2,pi/2):
        g=Facade(a,w/2)
        redstone(g,-.552*(1 if a>0 else -1),z+2.16,d-1.239,2.766)
        if a<0:
            g=Facade(a,w/2+.114)
            paired(g,1.871,2.579,z+1.417,'wood')
            art.plaque(Facade(a,w/2+.336),'东观西台',0,z+3.099,2.451,.563,'board','cream')
            if art.mid:
                for j in range(3):g.block(0,.346,z+3.559+j*.097,2.795-j*.123,.987-j*.17,.101,'tea')
        else:art.lattice(Facade(a,w/2+.113),0,z+2.189,2.122,1.493,5)
    redstone(Facade(pi,d/2-.035),0,z+2.207,w,2.55)
    segment('五间木窗与宅门')
    g=Facade(0,3.334)
    paired(g,2.231,2.931,z+1.586,'cedar')
    for s in (-1,1):
        for j in (1,2):
            u=s*j*2.451
            g.block(u,.048,z+2.011,2.418,.241,3.361,'plaster')
            if j==1:art.lattice(Facade(0,3.497),u,z+1.969,2.097,2.874,4)
            else:brick_relief(Facade(0,3.499),u,z+2.086,.792)
    g=Facade(0,4.126)
    parts=[[0,-.514,w+.068,d-1.017,0,z+h]]
    for j in range(6):
        x=(j-2.5)*2.388
        art.column(g(x,0,z),h-.324,.142,False)
        if art.mid:art.bracket(g,x,z+h-.537,.508)
        parts.append([x,4.126,.331,.361,0,z+h])
    g.block(0,0,z+h-.522,w,.328,.316,'wood')
    for s in (-1,1):art.lantern(g,2.306*s,z+h-.652,.788)
    gable(w+.246,d+.769,z+h,1.81,.419,False)
    place_plan('dongguan-home',parts,[[0,4.123,w,1.298,0,z+h]],[[0,3.354,4.579,w,z,z]],wu_origin)

def wu_yards():
    parts=[];walks=[];heads=[];f=Facade(0,0)
    for j,(v0,v1,w,start,end) in enumerate([(13.458,24.007,15.668,.706,.678),(-2.136,5.831,14.621,.901,.706),(-22.813,-12.211,13.233,.763,.901)]):
        segment('第'+['一','二','三'][j]+'天井 · 石埕、滴水与开敞短廊')
        z=min(start,end)-.041;v=.5*(v0+v1);d=v1-v0
        f.block(0,v,z-1.078,w,d,2.074,'granite')
        f.block(0,v,z-.09,w,d,.164,'paving')
        walks.extend([[0,v0-.03,v0+.697,w,start,z],[0,v0+.68,v1-.68,w,z,z],[0,v1-.697,v1+.028,w,z,end]])
        for i in range(2):
            f.block(0,v0+.176+i*.35,(start-z)*(1-(i+.5)*.5)+z-.081,w,.352,.159,'stone')
            f.block(0,v1-.176-i*.35,(end-z)*(1-(i+.5)*.5)+z-.081,w,.352,.159,'stone')
        if art.high:
            n=round((d-1.422)/.523)
            for k in range(n):
                t=v0+.712+(k+.5)*(d-1.422)/n
                for i in range(12):
                    f.block(w*((i+.5)/12-.5),t,z-.009,w/12-.019,(d-1.422)/n-.014,.019,rng.choice(['paving','stone','paving','lightstone']))
        for s in (-1,1):
            x=s*(w*.5-.167)
            f.block(x,v,z+1.51,.356,d,3.447,'plaster')
            f.block(x,v,z+.537,.455,d,1.161,'brick')
            f.block(x,v,z+1.118,.511,d,.159,'granite')
            parts.append([x,v,.391,d,0,z+3.89])
            u=x-s*2.029
            for k in (-1,0,1):
                y=v+k*(d*.5-.918)
                art.column(f(u,y,z),3.159,.141,True)
                parts.append([u,y,.372,.348,0,z+3.197])
                if art.mid:
                    g=Facade(-s*pi/2,-u*s)
                    art.bracket(g,-y*s,z+2.943,.497)
            f.block(u,v,z+2.926,.231,d,.287,'timber')
            heads.append([x-s*1.042,v,2.859,d-.387,0,z+3.962])
            with section_at(str(j+1)+('西' if s<0 else '东')+'短廊小瓦顶',x-s*1.052,-v,z,pi/2):
                plain(d-.427,2.787,3.271,.672,'tea','roof','tile',.228)
            if art.mid:
                g=Facade(-s*pi/2,-abs(x)+.188)
                for i in [-1,1]:
                    r=-(v+d*i*.235)*s
                    g.block(r,.091,z+2.136,1.811,.269,2.142,'lightstone')
                    if j==1:
                        g.block(r,.261,z+2.216,1.524,.135,1.689,'basalt')
                        if art.high:
                            for k in range(11):
                                for h in range(13):
                                    if rng.random()<.116:continue
                                    g.block(r+(k-5)*.111,.341,z+2.21+(h-6)*.111,.061,.028,.078,'greyrock')
                    else:art.lattice(Facade(-s*pi/2,-abs(x)+.398),r,z+2.138,1.599,1.873,4)
            # Raised curbs with narrow open drain covers along the courts.
            f.block(s*(w/2-2.835),v,z+.047,.147,d-1.43,.118,'lightstone')
            f.block(s*(w/2-2.624),v,z+.007,.215,d-1.449,.014,'greyrock')
            if art.high:
                for k in range(29):f.block(s*(w/2-2.624),v+(k-14)*(d-1.673)/29,z+.022,.225,.057,.028,'stone')
    place_plan('dongguan-wells',parts,heads,walks,wu_origin)

def scholar_desk(f,x,v,z,w,big=False):
    h=1.012 if big else .783
    d=.897 if big else .604
    f.block(x,v,z+h,w,d,.102,'cedar')
    f.block(x,v,z+h-.123,w-.092,d-.071,.153,'wood')
    for s in (-1,1):
        for t in (-1,1):f.block(x+s*(w*.5-.107),v+t*(d*.5-.084),z+h*.5,.095,.086,h,'wood')
    if art.high:
        for i in range(3):
            f.block(x-.386+i*.031,v,z+h+.081+.057*i,.413,.344,.063,'paper')
            f.block(x-.386+i*.031,v,z+h+.096+.057*i,.432,.352,.016,'blue')
        f.block(x+.237,v,z+h+.063,.396,.408,.026,'paper')
        for j in (0,1):
            f.line((x+.051+j*.403,v-.228,z+h+.086),(x+.051+j*.403,v+.228,z+h+.086),.034,'cedar',9)
        if big:
            f.line((x+.717,v,z+h+.078),(x+.717,v,z+h+.369),.087,'timber',12)
            for j in range(-1,2):f.line((x+.747,v,z+h+.284),(x+.738+j*.189,v+.074*j,z+h+.761),.017,'ink',6)

def school():
    z=.751;w=13.922;d=9.084;h=4.702
    parts,walks=stage(z,-.727,7.271,4.211,6.119,9.481,5.167,1.82)
    segment('梅石书院 · 阶前明间')
    f=Facade(0,0)
    f.block(0,0,z-.987,w,d,1.965,'granite')
    f.block(0,0,z-.112,w+.237,d+.226,.193,'stone')
    f.block(0,0,z-.03,w-.089,d-.158,.069,'pave')
    walks.append([0,-4.543,4.577,w,z,z])
    if art.high:
        for j in range(29):f.block(0,(j-14)*.307,z+.004,w-.14,.015,.012,'burnt')
        for j in range(45):f.block((j-22)*.309,0,z+.004,.015,d-.241,.011,'burnt')
    f.block(0,-4.142,z+h*.5,w,.62,h,'plaster')
    parts.append([0,-4.146,w,.629,0,z+h])
    for s in [-1,1]:
        x=s*5.567
        f.block(x,-.618,z+h*.496,2.778,7.59,h,'brick')
        parts.append([x,-.618,2.811,7.672,0,z+h])
        f.block(x,-.618,z+.431,2.872,7.74,.863,'granite')
        redstone(Facade(s*pi*.5,w*.5),-.618*s,z+2.579,7.554,3.397)
        art.lattice(Facade(0,3.243),x,z+2.126,2.329,3.757,5)
        art.lattice(Facade(pi,4.503),x,z+2.418,2.097,2.465,4)
        g=Facade(-s*pi/2,-4.126)
        g.block(0,0,z+2.056,6.041,.316,3.877,'wood')
        for j in range(5):
            base=z+.568+j*.551
            g.block(0,.153,base,5.975,.44,.071,'cedar')
            if art.mid:
                for k in range(11):
                    u=(k-5)*.517
                    g.block(u,.194,base+.263,.429,.251,.403,'blue' if (j+k)%3 else 'teak')
                    if art.high:
                        for i in range(5):
                            g.block(u+(i-2)*.081,.359,base+.261,.053,.111,.368,rng.choice(['wood','paper','blue','lake','board','teak']))
        for j in (-1,1):
            v=.076+j*1.117
            scholar_desk(f,s*2.296,v,z,1.961)
            f.block(s*2.296,v+.473,z+.35,1.742,.241,.12,'wood')
            if art.mid:
                for k in (-1,1):f.block(s*2.296+.68*k,v+.473,z+.174,.101,.227,.356,'wood')
        parts.append([s*2.296,.25,2.008,3.241,0,z+1.092])
    segment('讲席与五瓣梅花挂屏')
    scholar_desk(f,0,-2.356,z,3.472,True)
    parts.append([0,-2.363,3.466,.947,0,z+1.263])
    g=Facade(0,-3.711)
    g.block(0,.031,z+2.544,4.916,.145,3.771,'cedar')
    g.block(0,.142,z+2.544,4.734,.091,3.552,'paper')
    if art.mid:
        for i in range(5):
            a=i*2*pi/5
            g.ball(.77*sin(a),.19,z+2.627+.773*cos(a),.556,.119,.537,'brick',15,6)
            g.ball(.62*sin(a),.287,z+2.627+.611*cos(a),.212,.057,.213,'burnt',11,6)
        g.ball(0,.25,z+2.638,.394,.117,.406,'gold',12,6)
        for s in (-1,1):
            for j in range(4):
                x=s*(3.17+j*.216)
                g.block(x,0,z+2.433,.128,.439,4.594,'timber')
    segment('廊柱与双层木檩')
    g=Facade(0,3.913)
    for x in [-6.546,-3.133,3.133,6.546]:
        art.column(g(x,0,z),h-.273,.166,True)
        parts.append([x,3.913,.431,.416,0,z+h])
        if art.mid:
            art.bracket(g,x,z+h-.544,.582)
            for k in (-1,1):
                if abs(x)<4 or k*x<0:sparrow(g,x,z+h-.687,k)
        f.block(x,0,z+h-.366,.226,8.747,.294,'wood')
    g.block(0,0,z+h-.37,w,.325,.454,'timber')
    for i in range(-2,3):
        f.line((-6.952,i*1.847,z+h+1.593-.871*abs(i)),(6.952,i*1.847,z+h+1.593-.871*abs(i)),.127,'wood',8)
    art.plaque(Facade(0,4.149),'梅石书院',0,z+h-.819,3.931,1.049,'ink','gold')
    for s in (-1,1):art.lantern(g,4.655*s,z+h-.543,.814)
    gable(w+.373,d+.913,z+h,1.973,.489,False)
    place_plan('yifeng-hall',parts,[[0,0,w,d,0,h+z]],walks)

def meistone():
    # Five fractured sectors of one granite core, with separate fissure
    # walls. No scaled sphere or photo billboard.
    for k,c in [('caprock','8d8880'),('crust','a49f92'),('fracture','68645e'),('weather','9a9386'),('moss','57633e'),('lichen','817d5a')]:
        material(k,c,.943,stone=('梅石麻面',c,795,.458) if art.high and k in ['caprock','crust'] else None)
    parts=[]
    f=Facade(0,0)
    z=.358
    segment('梅花石 · 裂隙与风化岩面')
    lathe(0,0,[(-.914,2.251),(.216,2.444),(.31,2.375)],'granite',24)
    lathe(0,0,[(.309,2.336),(.429,2.298)],'moss',24)
    lathe(0,0,[(.428,1.954),(.957,1.761),(1.118,.926)],'fracture',23)
    parts.append([0,0,4.253,3.978,0,2.281])
    steps=18 if art.high else 10 if art.mid else 5
    for i in range(5):
        a0=.263+i*(pi*.4)
        t=pi*.2
        segment('岩瓣 '+str(i+1))
        def pt(j,k):
            u=(j/steps-.5)*2
            b=a0+t*u*.954
            r,h=[(.164,1.159),(.387,1.883),(.835,2.208),(1.456,2.026),(1.793,1.657),(2.033,1.124),(2.101,.341)][k]
            r*=.981+.071*cos(3*b)-.125*u**6+.041*sin(7*b+i*.4)
            h+=.236*sin(a0)+.092*cos(3*b)-.166*u**4
            if k==6:h=.316
            r+=.041*sin(j*.744+k*1.37)
            return V((r*cos(b)+.061*cos(a0),r*sin(b)*.911+.064*sin(a0),h+.051*sin(j*1.717+k*3.82)))
        rows=[[pt(j,k) for j in range(steps+1)] for k in range(7)]
        for k in range(6):
            for j in range(steps):
                patch=[[row[j],row[j+1]] for row in rows[k:k+2]]
                panel(patch,rng.choice(['crust','weather','caprock','crust']) if k<4 else 'caprock',True)
        for j in [0,steps]:
            line=[row[j] for row in rows]
            panel([line,[V((p.x*.871,p.y*.871,.281)) for p in line]],'fracture',j==0)
        if art.high:
            for j in range(48):
                p=pt(rng.randrange(steps),rng.randint(2,5))
                p.z+=.011
                oval(p,(.018+rng.random()*.082,.051,.019),'lichen' if j%3 else 'caprock',5,3)
    segment('梅花石旧址标记 · 双碑与花岗岩护栏')
    for s in (-1,1):
        x=s*2.994;v=-.461
        h=1.846 if s<0 else 1.538
        f.block(x,v,-.042,1.103,.773,1.032,'granite')
        f.block(x,v,.451,1.221,.887,.164,'lightstone')
        f.block(x,v,.509+h*.5,.981,.227,h,'basalt')
        f.block(x,v,.534+h,1.084,.363,.127,'diabase')
        parts.append([x,v,1.201,.817,0,h+.646])
        art.lettering(f,'梅花石' if s<0 else '梅石书院旧址',x,v+.127,.536+h*.5,.32,h*.829,'marble',True)
        if art.high:
            for k in [-1,1]:f.block(x+k*.427,v+.118,.505+h*.5,.027,.017,h-.093,'lightstone')
    for j in range(10):
        a=pi*j/5;b=a+pi/5
        p=(2.387*cos(a),2.387*sin(a),.352)
        f.block(p[0],p[1],.493,.168,.174,.841,'stone')
        f.ball(p[0],p[1],.986,.117,.117,.145,'lightstone')
        if art.mid:
            for i in range(8):
                def chain(k):
                    t=k/8
                    return (2.387*(cos(a)*(1-t)+cos(b)*t),2.387*(sin(a)*(1-t)+sin(b)*t),.864-.213*sin(pi*t))
                f.line(chain(i),chain(i+1),.022,'bronze')
        if art.high:
            for i in range(3):
                a0=a+i*.191
                f.ball(cos(a0)*1.953,sin(a0)*1.961,.522,.279,.284,.167,'leaf' if j%2 else 'moss',8,4)
    place_plan('yifeng-stone',parts,[])
