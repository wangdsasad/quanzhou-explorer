"""Jiuri Hill. Keep the three summit paths, adapt the platforms to the
uncut elevation mesh and use separate stone faces for the epigraphs."""
from craft import *
import craft
import ornament as art
from harbours import place_plan
from oldtown import colours,gable as plain
from shaolin import ringwindow,gable,guard,stage
from halls import hip
from streets import rosace
from stonehalls import guardian
from mathutils import Vector
from math import ceil

def mountain(name,level):
    colours(level)
    for m,c in [('granite','9a9c93'),('paving','aaa69d'),('block','8d908a'),('plinth','767671'),('lightstone','b5b5a6'),('marble','d9d6c5'),('basalt','3f534e'),('carving','859088'),('ochre','d4a452'),('paper','ebdaa9'),('copper','885037'),('greenstone','838e80'),('ledge','706861'),('hill','918474'),('cliff','968f7d'),('lichen','ac9f83'),('crack','574f44'),('scrub','606944'),('leafy','6f8148'),('moss','7c8154'),('deepgreen','38533a'),('faded','913423'),('bark','5b4938'),('eaves','523a32'),('sandstone','bdad91'),('rust','7a3324')]:
        material(m,c,.883,stone=('南麓花岗岩',c,626,.78) if art.high and m in ['granite','cliff','hill'] else None)
    key=name[6:]
    if key=='yanfu':yanfu();return '九日山延福寺大雄宝殿'
    if key=='zhaohui':zhaohui();return '九日山昭惠庙及石廊'
    if key=='west':inscriptions(False);return '九日山西台摩崖石刻'
    if key=='east':inscriptions(True);return '九日山东峰摩崖石刻'
    if key=='buddha':buddha();return '九日山石佛岩与石亭'
    raise ValueError(key)

def yanfu():
    top=1.682
    parts,walks=stage(top,-.011,34.045,-11.821,11.847,15.823,9.764,2.738,False)
    with section_at('延福寺',0,0,top):
        segment('五开间正立面与四间山墙')
        box((0,.856,3.243),(26.216,15.742,6.562),'wall')
        box((0,.856,.651),(26.391,15.947,1.347),'granite')
        box((0,.856,1.336),(26.489,16.043,.122),'lightstone')
        parts.append([0,-.856,26.393,15.941,0,top+11.731])
        for k in range(4):
            n=4 if k%2 else 5;span=15.742/n if k%2 else 26.216/n
            f=Facade(k*pi/2,13.127 if k%2 else 7.901,0,0,.856)
            for i in range(n):
                x=span*(i+.5-.5*n)
                f.block(x-.5*span,.113,3.214,.257,.268,6.49,'granite' if k%2 else 'red')
                if k==0:
                    door=abs(x)<6
                    art.lattice(f,x,2.723 if door else 3.392,span-.598,5.387 if door else 3.611,6)
                    if art.high:
                        for s in [-1,1]:f.ball(x+.124*s,.361,1.945,.106,.073,.124,'gold')
                        f.block(x,.155,5.623,span-.469,.227,.313,'timber')
                        for j in range(6):rosace(f,x+(j-2.5)*.737,.276,5.634,.132,'gold')
                elif k==2:
                    f.block(x,.127,3.347,span-.681,.293,3.974,'board')
                    if art.mid:
                        f.block(x,.251,3.347,span-1.039,.158,3.588,'back')
                        for j in range(10):f.block(x+(j-4.5)*.378,.363,3.347,.092,.104,3.617,'cinnabar')
                else:
                    ringwindow(f,x,3.416,1.241)
                    if art.high:
                        for j in range(5):
                            for s in [-1,1]:f.block(x+1.587*s,.064,1.764+.737*j,.196,.117,.383,'mortar')
                f.block(x,.174,6.059,span,.569,.483,'timber')
        segment('外檐石柱与灯笼')
        f=Facade(0,9.643)
        for j in range(6):
            x=(j-2.5)*5.291
            art.column(f(x,0,-.01),6.227,.267,True)
            parts.append([x,9.643,.611,.616,0,top+6.519])
            if art.mid:
                art.bracket(f,x,5.578,1.036)
                if j not in [2,3]:art.lantern(f,x+.472,5.21,.943)
        for s in [-1,1]:
            for j in range(4):
                v=-9.492+j*4.784
                art.column(f(14.422*s,v-9.643,-.042),6.242,.204,True)
                parts.append([14.422*s,v,.524,.524,0,top+6.458])
            if art.mid:
                for j in range(3):
                    u=5.292*(j+.5)
                    f.beam((s*u,0,4.514),(s*(u-1.183),0,5.89),.219,'timber')
        f.block(0,.062,6.199,28.659,.682,.421,'wood')
        art.frieze(f,28.529,5.739,.221)
        art.plaque(Facade(0,10.337),'大雄宝殿',0,5.399,4.614,1.438,'ink','gold')
        box((0,0,6.631),(29.022,19.642,.433),'wood')
        segment('重檐歇山 · 红瓦与额枋层')
        hip(32.464,23.376,6.961,2.571,23.069,13.388,1.123,0)
        box((0,0,10.355),(23.158,13.539,2.348),'red')
        for k in range(4):
            w=13.539 if k%2 else 23.158;n=5 if k%2 else 7
            f=Facade(k*pi/2,11.616 if k%2 else 6.801)
            f.block(0,.121,10.257,w,.461,.896,'wood')
            if art.mid:
                for i in range(n):
                    u=w*((i+.5)/n-.5)
                    f.block(u,.322,10.219,w/n-.381,.191,.553,'jade')
                    if art.high:
                        for j in range(5):rosace(f,u+(j-2)*.426,.426,10.221,.121,'cream')
                        art.bracket(f,u,10.869,.947)
            if not k:art.plaque(Facade(0,7.422),'延福寺',0,10.381,3.903,1.137,'board','gold')
        segment('上重檐双龙与脊兽')
        hip(27.643,17.591,11.716,2.661,17.52,6.451,1.153,1.842)
    place_plan('jiuri-yanfu',parts,[[0,9.64,28.826,4.551,0,top+7.481]],walks)

def zhaohui():
    top=1.67
    parts,walks=stage(top,-.774,17.235,-7.964,10.206,15.688,6.73,3.28,False)
    with section_at('昭惠庙',0,0,top):
        segment('一间殿 · 红砖砌石与燕尾')
        with section_at('正殿',0,1.644):
            box((0,0,2.711),(10.993,10.512,5.491),'shrine')
            box((0,0,.609),(11.182,10.684,1.234),'block')
            box((0,0,1.243),(11.251,10.776,.168),'marble')
            box((0,0,5.271),(11.287,10.814,.392),'teak')
            for s in [-1,1]:
                f=Facade(s*pi/2,5.539)
                ringwindow(f,.249,3.145,1.041)
                for i in [-1,1]:
                    f.block(4.964*i,.081,2.674,.297,.299,5.396,'stone')
                    if art.mid:
                        for j in range(5):
                            for k in range(3):
                                x=(2.102+k*.897)*i
                                f.block(x,.025,1.667+.678*j,.475 if j%2 else .23,.11,.273 if j%2 else .485,'mortar')
            f=Facade(pi,5.314)
            art.lattice(f,0,3.038,4.589,3.271,6)
            f=Facade(0,5.319)
            art.lattice(f,0,2.117,3.78,4.131,4)
            for side in [-1,1]:
                u=side*3.518
                f.block(u,.097,2.871,2.454,.244,3.071,'marble')
                f.block(u,.218,2.879,2.229,.169,2.846,'carving')
                f.block(side*2.106,.219,2.379,.304,.389,4.882,'granite')
                if art.high:
                    g=Facade(0,5.738)
                    g.block(u,0,1.806,2.04,.144,.289,'greenstone')
                    for k in range(3):
                        for j in range(10):
                            g.ball(u+(j-4.5)*.198,.07,1.756+.172*k+.097*sin(j*1.69+k),.159,.065,.116,'lightstone')
                    for k in range(4):
                        x=u+(k-1.5)*.398
                        g.beam((x,0,2.404),(x,0,3.492+.227*cos(k*1.441)),.083,'sandstone')
                        for j in range(3):g.block(x+.081,.034,2.728+j*.233,.292,.11,.198,'marble')
                    g.beam((u-.947,.034,2.571),(u-.573,.046,2.278),.101,'sandstone')
                    g.beam((u-.573,.046,2.278),(u+.656,.046,2.278),.101,'sandstone')
                    g.beam((u+.656,.046,2.278),(u+.911,.026,2.629),.101,'sandstone')
                    rosace(g,u,.117,4.001,.223,'lightstone')
            f.block(0,.158,4.517,9.787,.419,.233,'teak')
            art.plaque(Facade(0,5.821),'昭惠庙',0,4.148,2.947,.947,'board','gold')
            gable(12.978,12.824,5.642,2.878,1.114,True)
        parts.append([0,-1.644,11.211,10.668,0,top+7.73])
        segment('石构雨廊、梁架和莲柱')
        with section_at('石廊',0,-6.391):
            for v in [-1.985,1.985]:
                for x in [-4.312,-2.149,2.149,4.312]:
                    art.column((x,-v,0),3.823,.198,True,True)
                    parts.append([x,v+6.391,.426,.429,0,top+4.065])
                    box((x,-v,3.689),(.714,.589,.239),'marble')
                box((0,-v,3.946),(9.683,.427,.373),'granite')
                if art.mid:
                    for j in range(13):rosace(Facade(0,v+.209),(j-6)*.708,.049,3.94,.119,'lightstone')
            for j in range(5):box(((j-2)*2.165,0,4.192),(.231,5.271,.243),'granite')
            for s in [-1,1]:
                for i in range(3):
                    x=(2.277+.931*i)*s
                    if art.high:art.lantern(Facade(0,2.428),x,3.762,.572)
            plain(10.314,5.916,4.413,1.261,'grey','greenstone','granite',.253)
        for s in [-1,1]:
            x=s*3.841
            f=Facade(0,9.479)
            parts.append([x,9.479,1.172,1.218,0,top+2.17])
            f.block(x,0,.364,1.092,1.138,.784,'granite')
            f.block(x,0,.808,1.172,1.241,.168,'lightstone')
            guardian(f,x,.647,1.837)
    place_plan('jiuri-zhaohui',parts,[[0,6.381,10.318,5.924,0,top+4.966]],walks)

def boulder(x,v,z,w,d,h,m='cliff',seed=0):
    # Uneven ellipsoids with squared edges, fractures and a tilted crown.
    n=16 if art.high else 10 if art.mid else 7
    count=10 if art.high else 6 if art.mid else 4
    def power(t):return math.copysign(abs(t)**.635,t)
    def surface(a,t):
        k=power(cos(t));y=power(sin(t))
        r=(1+.074*sin(5*a+.76*seed+3*t)+.033*sin(9*a+4*t+seed)*cos(3*t))*k
        return V((x+w*(r*sin(a)+.067*y*sin(seed)),-v-d*(r*cos(a)+.122*y*cos(seed)),z+h*(y+r*.074*sin(3*a+seed))))
    mesh=[[surface(j*tau/n,pi*(k/count-.5)) for j in range(n+1)] for k in range(count+1)]
    panel(mesh,m)
    if art.high and w>1:
        for k in range(3):
            j=(seed*7+5*k)%n;row=(seed*3+k*5)%5+3;p=mesh[row][j]
            for l in range(3):
                q=mesh[row+l+1][(j+(k+l)%2)%n]
                tube(p,q,.018,'ledge',4,.009)
                p=q

def shrubs(x,v,z,s,seed):
    if not art.mid:return
    f=Facade(0,0)
    for i in range(5):
        a=seed+i*2.389
        t=(x+.559*s*cos(a),v+.549*s*sin(a),z+s*(.554+.209*sin(a)))
        f.line((x,v,z),t,.069*s,'bark',6,.037*s)
        f.ball(*t,.514*s,.455*s,.312*s,'moss' if i%2 else 'scrub',8,4)
        if art.high:
            for j in range(10):
                c=tau*j/10
                f.ball(t[0]+s*.46*cos(c),t[1]+s*.376*sin(c),t[2]+.176*s*sin(3*c),.163*s,.172*s,.117*s,'leafy' if j%3 else 'deepgreen',6,3)

def buddha():
    top=.988
    parts,walks=stage(top,-.44,11.47,-5.126,5.871,9.666,5.22,2.428,False)
    with section_at('石佛岩',0,0,top):
        segment('摩崖母岩与自然裂隙')
        boulder(0,-1.676,2.569,2.773,1.469,2.784,'hill',7)
        for i in range(5):
            boulder(-2.314+i*1.152,-3.252,1.612,1.327,.948,1.694+.831*sin(i),'ledge' if i%3 else 'cliff',i+2)
        parts.append([0,-1.868,5.438,4.131,0,top+5.083])
        parts.append([0,.878,2.833,1.677,0,top+3.629])
        segment('五代盘坐石像 · 仰莲与衣褶')
        lathe(0,-.226,[(-.059,1.674),(.257,1.776),(.281,1.618),(.522,1.461),(.739,1.557),(.815,1.429)],'granite',32 if art.mid else 10)
        if art.mid:
            for j in range(20):
                g=Facade(j*tau/20,1.407,0,0,-.226)
                g.ball(0,0,.566,.239,.193,.254,'lightstone',9,4)
                if art.high:
                    for s in [-1,1]:g.line((s*.216,.039,.599),(0,.113,.881),.061,'granite',7,.017)
        f=Facade(0,.119)
        n=32 if art.high else 16 if art.mid else 8
        f.ball(0,.228,1.183,1.389,.918,.521,'granite',n,n//2)
        f.ball(0,.14,2.209,.928,.748,1.287,'granite',n,n//2)
        f.ball(0,.084,2.789,1.011,.676,.464,'granite',n,n//2)
        f.ball(0,.217,3.164,.421,.47,.571,'granite',n,n//2)
        for s in [-1,1]:
            f.ball(s*.798,.71,1.21,.579,.556,.414,'granite',n,n//2)
            f.line((s*.711,.131,2.864),(s*1.036,.476,1.903),.353,'granite',n,.276)
            f.line((s*1.031,.477,1.907),(s*.183,1.044,1.657),.254,'granite',n,.153)
            f.ball(s*.139,1.074,1.673,.289,.223,.133,'lightstone',n,n//2)
            if art.mid:
                for j in range(4):
                    pts=[(s*.621,.567,2.973-.087*j),(s*(.488+.036*j),.829,2.761-.109*j),(s*.154,.907,2.479-.107*j),(-s*.241,.862,2.297-.107*j)]
                    for a,b in zip(pts,pts[1:]):f.line(a,b,.039,'lightstone',7)
                    f.line((s*.236,1.196,1.744-.044*j),(-s*.17,1.247,1.756-.043*j),.023,'lightstone',5)
                for j in range(5):
                    pts=[(s*(.039+.183*i),1.314-.037*i,1.019+.096*j+.016*i*i) for i in range(6)]
                    for a,b in zip(pts,pts[1:]):f.line(a,b,.027,'lightstone',7)
        segment('螺髻、垂耳与面容')
        f.ball(0,.299,3.692,.566,.521,.647,'granite',n,n//2)
        f.ball(0,.226,4.082,.612,.527,.391,'greenstone',n,n//2)
        f.ball(0,.209,4.359,.279,.263,.183,'greenstone',n,n//2)
        if art.mid:
            for j in range(4 if art.high else 2):
                for i in range(19):
                    a=(i+j*.5)*tau/19;r=.556-.031*j
                    f.ball(r*cos(a),.255+r*.869*sin(a),3.964+.121*j,.091,.083,.082,'greenstone',7,4)
            for s in [-1,1]:
                f.ball(s*.539,.269,3.596,.122,.157,.268,'granite',13,6)
                f.ball(s*.551,.263,3.436,.086,.104,.138,'lightstone',9,6)
                for z,c in [(3.724,'ledge'),(3.856,'lightstone')]:
                    pts=[(s*(.079+.312*t),.806-.139*t**1.6,z+.023*t+(.037 if z>3.8 else -.036)*sin(pi*t)) for t in [i/10 for i in range(11)]]
                    for a,b in zip(pts,pts[1:]):f.line(a,b,.017,c,7)
                f.line((0,.797,3.416),(s*.148,.762,3.454),.018,'ledge')
            f.ball(0,.793,3.623,.079,.101,.164,'lightstone',14,7)
            f.ball(0,.839,3.541,.11,.072,.069,'granite',12,6)
        segment('单间石亭与硬山石屋面')
        for s in [-1,1]:
            for t in [-1,1]:
                x=s*3.211;v=t*3.262
                art.column((x,-v,0),5.439,.218,True,True)
                parts.append([x,v,.481,.493,0,top+5.561])
        for j in range(4):
            g=Facade(j*pi/2,3.212)
            g.block(0,0,5.316,7.033,.399,.472,'granite')
            for s in [-1,1]:g.beam((s*3.221,0,4.347),(s*2.188,0,5.299),.258,'lightstone')
        plain(7.973,8.063,5.693,1.473,'grey','granite','lightstone',.336)
        for s in [-1,1]:
            boulder(s*4.919,1.272,.119,.83,1.833,.878,'hill',s+4)
            shrubs(s*4.833,.652,.799,.781,s+6)
            parts.append([s*4.919,1.272,1.533,3.245,0,top+1.298])
    place_plan('jiuri-buddha',parts,[[0,0,7.811,7.928,0,top+6.474]],walks)

def tablet(f,u,z,w,h,lines,salt):
    # Incomplete epigraphs. A few legible words are carefully separated from
    # the fine areas of illegible stone wear, not a complete transcription.
    f.block(u,-.168,z,w+.129,.358,h+.142,'hill')
    f.block(u,.016,z,w,.022,h,'cliff' if salt%2 else 'lichen')
    if not art.mid:return
    for s in [-1,1]:
        f.block(u+s*(w*.5-.086),.036,z,.029,.017,h-.175,'ledge')
        f.block(u,.035,z+s*(h*.5-.095),w-.183,.017,.031,'ledge')
    if art.high:
        for j in range(62):
            x=u+rng.uniform(-.458,.458)*w;t=z+rng.uniform(-.44,.44)*h
            f.ball(x,.028,t,rng.uniform(.027,.093),.006,rng.uniform(.022,.066),rng.choice(['hill','cliff','lichen']),6,3)
    left=w-.401
    for i,t in enumerate(lines):
        pitch=min(.373,left/(len(lines)+.25))
        cell=min(.365,(h-.433)/max(len(t),1),pitch)
        x=u+w*.5-.206-(i+.5)*pitch
        if art.high or i==0:art.lettering(f,t,x,.059,z+h*.5-.251-cell*len(t)*.5,pitch,cell*len(t),'faded' if not i and salt in [0,1,5] else 'crack',True)
        left-=pitch
    if art.high and left>.245:
        for j in range(max(1,int(left/.214))):
            x=u-w*.5+.312+.212*j
            for k in range(int((h-.429)/.165)):
                t=z+h*.5-.319-k*.166
                if rng.random()>.754:continue
                for i in range(3):
                    a=x+rng.uniform(-.044,.044);y=t+rng.uniform(-.039,.039)
                    f.line((a,.043,y),(a+rng.uniform(-.049,.056),.042,y+rng.uniform(-.057,.069)),.009,'ledge',4)

def inscriptions(east):
    # Clustered around two distinct outcrops to preserve the survey's trail.
    parts=[];walks=[]
    if east:
        spans=[(-2.601,.125,.02,5.611,7.626),(2.922,-.638,-.034,5.329,6.439)]
        writing=[[('遵令典',)],[]]
    else:
        spans=[(-8.995,-.19,.151,5.337,6.398),(-3.236,.196,.119,6.493,7.188),(3.041,-.073,-.363,5.971,6.315),(8.974,-.927,-1.302,6.187,5.919)]
        writing=[[('淳熙元年','季冬朔'),('祈風於延福寺','通遠祠下')],[('遵彝典也',),('登山瞻石佛',)],[('祈風昭惠廟',),('陟西峰','探石穴')],[('祈風延福',),('祈風遂遊',)]]
    for j,(u,v,z,w,h) in enumerate(spans):
        with section_at(('东峰' if east else '西峰')+' · 岩体'+str(j+1),u,-v,z):
            segment('天然节理、裂隙与崖顶')
            boulder(0,-2.038,h*.363,w*.619,2.388,h*.682,'hill',12+j)
            boulder(w*.119,-2.269,h*.756,w*.464,2.028,h*.426,'cliff',j*3+6)
            boulder(w*.36,-1.364,h*.38,w*.263,1.856,h*.574,'ledge',j*3+1)
            parts.append([u,v-1.443,w+.184,5.585,0,z+h])
            # Flatten the weathered writing field into the larger irregular rock.
            f=Facade(0,1.185)
            segment('局部题刻与漫漶石面')
            if east:
                tablet(f,-.041,3.893 if not j else 2.941,3.544 if not j else 3.454,4.439 if not j else 3.464,writing[j][0] if writing[j] else (),j)
            else:
                if j in [0,2]:
                    tablet(f,-.264,1.769,w*.632,1.972,writing[j][0],j*2)
                    tablet(f,.173,3.885,w*.617,1.94,writing[j][1],j*2+1)
                else:
                    tablet(f,-w*.192,2.873,w*.361,3.497,writing[j][0],j*2)
                    tablet(f,w*.178,2.341,w*.343,3.052,writing[j][1],j*2+1)
            segment('崖缘碎岩与野生灌丛')
            for side in [-1,1]:
                x=(w*.5-.329)*side
                boulder(x,.069,h*.213,.726,1.363,h*.473,'cliff',j+8+side)
                boulder(x,.808,.164,.627,.814,1.249,'hill',j+17+side)
                shrubs(x-.087,-.154,h*.69,.857,4+j+side)
                shrubs(side*w*.261,-1.853,h+.018,1.222,j+5)
                if art.mid:
                    for m in range(8):
                        f.ball(x+side*.034,.047,.497+m*.447,.271,.179,.184,'moss' if m%3 else 'cliff',7,3)
                if art.high:
                    for i in range(6):
                        x1=x+rng.uniform(-.318,.283)
                        f.line((x1,.136,h*.616),(x1-.187,.201,h*.358),.031,'bark',6,.013)
                        for k in range(14):
                            t=h*(.362+k*.018)
                            f.ball(x1-.191+.012*k+.077*cos(k*pi),.186,t,.066,.059,.078,'leafy' if k%3 else 'scrub')
    if east:
        segment('东峰 · 石阶与看台')
        more,walks=stage(-.29,-4.362,13.529,1.348,5.174,10.732,5.361,3.789,False)
        parts+=more
    else:
        segment('西台 · 随坡石径')
        for k in range(24):
            x=k-11.5;z=.087-.033*x-.117*max(0,x)
            for m in range(3):
                v=2.381+m*.956
                box((x,-v,z-.804),(.993,.95,1.609),'paving' if (k+m)%3 else 'granite')
            walks.append([x,1.901,4.77,1.007,z+.004,z+.004])
        for i in range(6):
            v=4.77+(i+.5)*.413;z=.089-(i+.5)*.198
            box((0,-v,z-.437),(4.518,.424,.881),'lightstone')
        walks.append([0,4.763,7.268,4.513,.093,-1.14])
    place_plan('jiuri-'+('east' if east else 'west'),parts,[],walks)
