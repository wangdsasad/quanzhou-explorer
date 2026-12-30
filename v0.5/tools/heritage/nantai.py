"""Qingyuan upper courts. Raised platforms, walk lanes, steps and water
boundaries are shared with the mountain. All four axes are in metres."""
from craft import *
import ornament as art
from oldtown import colours
from mountqingyuan import rail,slabroof,figure,jewel,hexroof,boulder
from halls import hip

def court(key,level):
    colours(level)
    for k,c in [('silts','aaa391'),('ash','746e60'),('cliff','897964'),('quartz','d8d3bc'),('sandstone','bda47f'),('granite','b2ac9b'),('pewter','575651'),('basalt','393a32'),('carving','c4bcaa'),('amber','ded9cd'),('copper','bfbaa6'),('recess','35291f'),('russet','8a3d2d'),('patina','415752'),('ochre','c88d47'),('reed','858863'),('tilegrey','6a645d'),('moss','6d7356'),('marble','dedacc'),('grout','8e846d')]:
        textured=art.high and k in (('granite','carving') if key in ('gate','pool','image','sky','kuixing') else ('granite',))
        material(k,c,.843,stone=('南台·'+k,c,411,.329) if textured else None)
    if key=='gate':gatehouse();return '南台寺山门'
    if key=='main':sanctuary();return '南台寺大雄宝殿'
    if key in ('west','east'):gallery(-1 if key=='west' else 1);return '南台寺'+('西廊' if key=='west' else '东廊')
    if key=='pool':watercourt();return '南台寺放生池与四方桥'
    if key=='image':lotus();return '南台寺观音石像'
    if key=='kuixing':kuixing();return '南台寺魁星阁'
    if key=='rest':shelter();return '南台岩石亭'
    if key=='sky':heavens();return '清源洞第一洞天'
    if key=='immortal':shrine();return '清源洞裴仙洞府'
    if key=='lodge':lodge();return '清源天湖水榭'
    raise ValueError(key)

def darkroof(w,d,z,rise,W,D,H,turn):
    # Grey ceramic slopes, with independently curved, raised ridge ends.
    slabroof(z,w/2,d/2,W/2,D/2,rise,turn,True)
    def arch(x):return H+.359*abs(x)**5
    for side in [-1,1]:
        f=Facade(0 if side>0 else pi,0,z+rise)
        g=Facade(side*pi/2,W*.5,z+rise)
        def slope(x,t):return f(W*.5*x,D*.5*(1-t),arch(x)*(.728+.272*t)*t)
        for q in [-1,1]:
            panel([[g(0,0,-.057),g(D*.5*q,0,-.057)],[g(0,0,arch(1)),g(D*.5*q,0,0)]],'teak',q<0)
            for j in range(3):
                a=q*D*.5*(j+1)/4
                h=(1-abs(a*2/D))*arch(1)
                g.block(a,.036,h*.5,.114,.094,h,'wood')
        g.block(0,.051,arch(1)*.463,.199,.13,arch(1)*.943,'timber')
        count=24 if art.high else 12 if art.mid else 6
        panel([[slope(j*2/count-1,t/4) for j in range(count+1)] for t in range(5)],'pewter')
        if art.mid:
            n=int(W/(.211 if art.high else .461))
            for j in range(n+1):
                u=2*j/n-1
                for t in range(4):
                    tube(slope(u,t/4),slope(u,(t+1)/4),.104 if j in (0,n) else .039,'granite' if j in (0,n) else 'ash')
        for j in range(count//2):
            p,q=slope(j*2/count,1),slope((j+1)*2/count,1)
            tube(p,q,.18,'ash',8)
            rod(p+ez*.151,q+ez*.151,.159,'silts')
        p=slope(1,1)
        tube(p,p+ez*.441+f.t*.192,.162,'silts',8,.073)
        tube(p+ez*.181,p+ez*.504-f.t*.118,.071,'ash',6,.021)

def stone_post(f,u,z,h,r,k):
    x,y,_=f(u,0,0)
    lathe(x,y,[(z,r*1.43),(z+.096,r*1.51),(z+.167,r*1.227),(z+.33,r*1.18)],'ash',8)
    n=9 if art.high else 5 if art.mid else 2
    def point(i):
        a=i/n
        return f(u+r*.168*sin(pi*a)*sin(k*4+.7),r*.079*sin(1.4*pi*a+k),z+.307+(h-.307)*a)
    for i in range(n):
        rod(point(i),point(i+1),2*r*(1-.113*i/n),'granite',2*r*(1-.113*(i+1)/n))
    f.block(u,0,z+h-.316,2.12*r,2.16*r,.137,'ash')
    f.block(u,0,z+h-.209,2.32*r,2.39*r,.111,'teak')
    for j in range(3):f.block(u,.064*j,z+h-.048+.142*j,.434+j*.257,.546+j*.206,.14,'wood' if j%2 else 'timber')
    if art.mid:
        for q in [-1,1]:
            f.beam((u+q*.12,.018,z+h-.65),(u+q*.779,.018,z+h+.154),.124,'timber')
            f.block(u+q*.307,0,z+h-.055,.136,.477,.21,'wood')

def gatehouse():
    h=4.6;d=2.821
    segment('天然条石柱 · 三开间门架')
    for q in [-1,1]:
        g=Facade(0 if q==1 else pi,d)
        g.block(0,0,h-.496,13.326,.365,.415,'wood')
        g.block(0,0,h-.218,13.592,.447,.145,'timber')
        g.block(0,0,h-.756,13.051,.35,.11,'teak')
        for i in range(4):
            u=(i-1.5)*3.94
            stone_post(g,u,0,h-.515,.204,i)
            g.block(u,0,h-.666,.429,1.382,.207,'wood')
            if i<3 and art.mid:
                for j in range(5):art.lantern(Facade(g.a,d+.196),u+(j+.5)*.788,h-.868,.538)
        f=Facade(0,0)
        f.block(q*5.912,-.048,2.034,.345,5.461,4.068,'ochre')
        f.block(q*5.912,-.048,.421,.423,5.473,.842,'silts')
        f.block(q*5.912,-.048,.884,.491,5.491,.103,'ash')
        f.block(q*5.912,-.048,4.066,.481,5.512,.382,'wood')
    if art.mid:
        for i in [-3,-1,1,3]:
            g=Facade(0,0)
            g.block(i*1.97,0,h-.376,.262,7.781,.337,'wood')
            for q in [-1,1]:g.beam((i*1.97,2.76*q,h-.53),(i*1.97,1.12*q,h+.91),.154,'timber')
        for j in range(-16,17):f.block(j*.417,0,h-.023,.116,7.58,.177,'teak')
    segment('门扇沿柱开启 · 三道通行口')
    for q in [-1,1]:
        g=Facade(q*pi/2,-1.824)
        g.block(-q*1.385,0,1.719,1.958,.154,3.414,'teak')
        for i in range(8):g.block(-q*1.385+(i-3.5)*.241,.086,1.732,.232,.053,3.319,'board' if i%2 else 'wood')
        for z in [.183,.891,2.54,3.263]:
            g.block(-q*1.385,.151,z,1.937,.098,.137,'wood')
            if art.high:
                for j in range(8):g.ball(-q*1.385+(j-3.5)*.235,.213,z,.031,.018,.03,'bronze')
        for i in range(3):
            g.line((-q*2.307,.069,.366+i*1.201),(-q*2.307,.069,.596+i*1.201),.066,'bronze',9)
        g.ball(-q*.774,.118,1.556,.134,.072,.144,'bronze',10)
        if art.mid:
            for k in range(16):
                def at(j):return (-q*.774+.107*cos(tau*j/16),.207,1.452+.136*sin(tau*j/16))
                g.line(at(k),at(k+1),.019,'brass')
        if art.high:
            art.lettering(Facade(0,3.081),'普今众生得法喜' if q==1 else '犹如满月显高山',q*1.97,0,2.002,.243,2.654,'basalt',True)
    art.plaque(Facade(0,3.099),'巖臺南',0,3.981,3.217,.907,'wood','cream')
    segment('山门灰瓦歇山顶')
    darkroof(15.18,9.1,h,1.714,9.086,3.113,1.12,.374)

def ceremonial_frame(cols,w,d,eave,r,rows,stone=True):
    segment('檐柱 · 穿枋与外廊')
    for q in [-1,1]:
        g=Facade(0 if q==1 else pi,d if q==1 else d+.276)
        for i,x in enumerate(cols):
            if stone:stone_post(g,x,0,eave-.596,r,i*2+q)
            else:art.column(g(x,0,0),eave-.511,r,False)
            art.bracket(g,x,eave-.874,.653 if w>18 else .493)
            if i>0 and art.mid:art.bracket(g,(x+cols[i-1])*.5,eave-.695,.414)
            if q>0 and i>0 and art.mid:
                for j in range(rows):
                    u=cols[i-1]+(j+.5)*(x-cols[i-1])/rows
                    art.lantern(Facade(0,d+.27),u,eave-.948,.698 if w>18 else .463)
            if q<0:
                g.block(x,.0,eave-.461,.293,1.891,.266,'wood')
        g.block(0,.011,eave-.289,w,.356,.262,'timber')
        g.block(0,0,eave-.574,w-.26,.308,.332,'wood')
        if art.mid:
            for z,m in [(eave-.757,'ochre'),(eave-.799,'red'),(eave-.361,'board')]:
                g.block(0,0,z,w-.36,.332,.041,m)
        edge=Facade(q*pi/2,cols[-1])
        edge.block(.144,0,eave-.631,d*2+1.2,.364,.412,'teak')
        edge.block(.144,0,eave-.258,d*2+1.2,.416,.228,'wood')
        for j in [-1,0,1]:
            if stone:stone_post(edge,j*d*.52,0,eave-.618,r*.931,j+q)
            else:art.column(edge(j*d*.52,0,0),eave-.511,r,False)
    segment('梁架与檐下短椽')
    g=Facade(0,0)
    g.block(0,-.139,eave-.192,w-.562,d*2+.477,.163,'teak')
    for x in cols:g.block(x,-.139,eave-.343,.276,d*2+1.134,.231,'teak')
    if art.mid:
        n=round(w/(.32 if art.high else .762))
        for j in range(n):
            x=w*((j+.5)/n-.5)
            for q in [-1,1]:
                g.beam((x,q*(d-.18),eave-.212),(x,q*(d+.97),eave-.068),.105,'timber')
    if art.high:
        for x in cols:
            for q in [-1,1]:
                g.beam((x,q*d,eave-1.102),(x,q*(d-1.094),eave-.356),.147,'timber')
                g.beam((x,q*(d+.156),eave-.688),(x,q*(d+1.446),eave+.062),.153,'wood')

def burner(f,x,v):
    X,Y,_=f(x,v,0)
    lathe(X,Y,[(0,.633),(.121,.625),(.202,.504)],'ash',8)
    lathe(X,Y,[(.497,.38),(.546,.605),(.737,.69),(.861,.592),(.934,.677),(.983,.69),(1.046,.571)],'bronze',18)
    lathe(X,Y,[(1.036,.54),(1.052,.539)],'grout',18)
    for i in range(3):
        g=Facade(i*tau/3,.407,0,X,Y)
        g.line((0,.04,.179),(0,-.128,.577),.107,'bronze',7,.086)
        g.ball(0,.045,.221,.112,.091,.104,'patina',9)
    for i in range(12):
        if art.high:
            g=Facade(i*tau/12,.647,0,X,Y)
            g.ball(0,0,.702,.113,.039,.131,'patina',10)
            g.ball(0,.036,.702,.068,.02,.081,'bronze')
    for q in [-1,1]:
        f.line((x+q*.63,v,.721),(x+q*.938,v,1.063),.069,'bronze',8)
        f.line((x+q*.938,v,1.063),(x+q*.694,v,1.496),.069,'bronze',8)
        f.line((x+q*.694,v,1.496),(x+q*.601,v,1.296),.069,'bronze',8,.029)
        f.ball(x+q*.761,v,.889,.119,.126,.104,'patina',10)
    if art.mid:
        for j in range(16):
            u=.296*cos(j*2.1);t=.19*sin(j*1.36)
            f.line((x+u,v+t,1.05),(x+u*1.2,v+t*1.3,1.415+.183*sin(j)),.009,'red')

def sanctuary():
    h=6.23
    f=Facade(0,0)
    cols=[-11.895,-7.137,-2.379,2.379,7.137,11.895]
    segment('五开间 · 赭墙与石基')
    f.block(0,-1.087,2.897,23.593,9.938,5.813,'ochre')
    for z,hgt,w,d,m in [(.232,.464,23.846,10.177,'ash'),(.548,.171,23.917,10.228,'granite'),(.685,.118,23.977,10.349,'silts')]:
        f.block(0,-1.09,z,w,d,hgt,m)
    for q in [-1,1]:
        g=Facade(q*pi/2,11.798)
        for i in [-1,1]:
            g.block(2.174*i,.019,2.89,2.021,.103,2.514,'recess')
            for s in [-1,1]:
                g.block(i*2.174+s,0,2.89,.143,.314,2.646,'wood')
                g.block(i*2.174,.078,2.89+1.247*s,2.139,.346,.13,'teak')
            if art.mid:
                for j in range(-5,6):g.block(i*2.174+.171*j,.087,2.89,.053,.068,2.49,'timber')
                for j in [-.729,0,.729]:g.block(i*2.174,.114,2.89+j,2,.045,.063,'wood')
    for i in range(5):
        u=(i-2)*4.758
        front=Facade(0,3.964)
        art.lattice(front,u,2.33,4.242,4.353,6)
        front.block(u,.13,.117,4.378,.536,.192,'silts')
        for q in [-1,1]:
            front.block(u+q*2.143,.048,2.635,.171,.286,5.281,'wood')
            if art.high:
                for j in range(3):
                    front.ball(u+q*.105,.339,1.968+.127*j,.036,.028,.035,'brass')
        front.block(u,.101,4.91,4.288,.224,.757,'teak')
        if art.mid:
            for j in range(19):front.block(u+.218*(j-9),.244,4.912,.024,.068,.542,'timber')
    ceremonial_frame(cols,26.21,5.431,h,.281,6)
    segment('月台红砖铺地与铜炉')
    f.block(0,5.944,.016,23.94,3.81,.038,'baked')
    if art.high:
        for i in range(52):
            for j in range(8):
                f.block((i-25.5)*.459,4.309+j*.461,.039,.45,.45,.015,['rough','baked','brick','baked'][(i*3+j*j+i*j)%4])
    burner(f,0,7.001)
    art.plaque(Facade(0,5.797),'佛光普照',0,5.18,3.937,1.071,'wood','gold')
    segment('大雄宝殿 · 灰瓦歇山与脊刹')
    darkroof(30.5,17.52,6.23,2.636,17.761,6.014,1.293,.684)
    for x in [-7.008,7.008]:jewel(10.411,.614,'ash',x)

def stone_relief(g,x,index):
    g.block(x,0,2.171,2.339,.183,2.156,'silts')
    g.block(x,.101,2.171,2.211,.066,2.028,'granite')
    for q in [-1,1]:
        g.block(x+q*1.031,.158,2.171,.044,.044,1.891,'ash')
        g.block(x,.158,2.171+q*.94,2.093,.044,.044,'ash')
    if not art.mid:return
    # Scribed line sketches in the sixteen bays. Vary rock outline, seated
    # posture, hand-held bowl, staff and neckline from one panel to the next.
    def trace(nodes,r=.012,m='pewter'):
        for a,b in zip(nodes,nodes[1:]):
            g.line((x+a[0],.15,a[1]+2.169),(x+b[0],.15,b[1]+2.169),r,m,5)
    def ellipse(u,z,w,h):
        n=16 if art.high else 8
        trace([(u+w*sin(tau*j/n),z+h*cos(tau*j/n)) for j in range(n+1)],.011)
    a=.122*sin(index*4.224)
    b=.361+.079*cos(index*3)
    q=1 if index%2 else -1
    ellipse(a,b,.169,.209)
    trace([(-.723,-.671),(-.498,-.577),(.291,-.631),(.604,-.542),(.798,-.671)],.02,'ash')
    trace([(a-.061,b-.162),(-.42,.132),(-.526,-.294),(-.662,-.456),(-.432,-.539),(.521,-.529),(.651,-.378),(.451,-.221),(.382,.067),(a+.089,b-.16)])
    trace([(-.369,.061),(.093,-.201),(.42,-.281)])
    if art.high:
        ellipse(a,b,.302,.323)
        for k in [-1,1]:
            trace([(a+k*.031,b+.009),(a+k*.082,b+.012),(a+k*.124,b+.046)])
            trace([(a+k*.162,b+.026),(a+k*.216,b+.034),(a+k*.194,b-.107),(a+k*.128,b-.143)])
        trace([(a,b+.008),(a-.021,b-.041),(a+.011,b-.054)])
        trace([(a-.061,b-.082),(a+.019,b-.094),(a+.079,b-.073)])
        for j in range(4):
            trace([(-.444,-.133-j*.064),(-.238,-.236-j*.049),(.194,-.341-j*.034),(.462,-.274-j*.062)],.009)
        trace([(-.392+a,.101),(-.169,.011),(a+.122,-.183),(.367,-.214)])
        if index%3==0:
            ellipse(q*.701,.594,.089,.105)
            trace([(q*.658,-.571),(q*.701,.487)],.023)
            trace([(q*.414,-.211),(q*.527,.058),(q*.688,.129)])
        elif index%3==1:
            ellipse(q*.226,-.122,.111,.031)
            trace([(.226*q-.108,-.126),(.226*q-.057,-.228),(.226*q+.049,-.228),(.226*q+.111,-.128)])
        else:
            for i in range(7):ellipse(q*(.498+.127*cos(i*.734)),.107+.138*sin(i*.734),.023,.031)
        for j in range(4):
            trace([(-.776,-.616-j*.041),(-.329+.147*j,-.609-j*.031),(.211,-.629-j*.038),(.434+j*.105,-.642-j*.026)],.009,'ash')

def gallery(q):
    # Origin at the span centre, inner face looks towards the water.
    g=Facade(-q*pi/2,0)
    segment('十六罗汉线刻 · '+('西壁' if q<0 else '东壁'))
    g.block(.416*q,-1.79,2,34.18,.41,4,'ochre')
    g.block(.02*q,-1.79,.475,35.2,.592,.957,'ash')
    g.block(.02*q,-1.762,.952,35.23,.721,.102,'granite')
    g.block(.416*q,-1.766,3.437,34.92,.619,.273,'wood')
    g.block(.416*q,-1.776,3.731,34.92,.659,.306,'teak')
    for j in range(8):
        u=q*(-12.9+(j+.5)*3.64)
        stone_relief(Facade(-q*pi/2,-1.568),u,j+(8 if q==1 else 0))
    segment('八间侧廊 · 梁枋与灯笼')
    g.block(.02*q,1.693,3.201,34.814,.295,.369,'wood')
    g.block(.02*q,1.693,3.361,34.841,.349,.093,'timber')
    g.block(.02*q,1.693,3.001,34.802,.311,.074,'teak')
    for j in range(9):
        u=q*(-12.9+j*3.64)
        stone_post(Facade(-q*pi/2,1.7),u,0,3.173,.157,j)
        g.block(u,-1.489,1.872,.162,.189,3.689,'wood')
        g.block(u,0,3.217,.201,4.171,.209,'timber')
        g.block(u,-.02,3.419,.239,4.498,.176,'wood')
        if art.mid:
            for side in [-1,1]:g.beam((u,side*1.59,2.669),(u,side*1.002,3.188),.132,'teak')
            if j<8:art.lantern(Facade(-q*pi/2,1.831),u+q*1.82,2.984,.461)
    if art.mid:
        for j in range(82):g.block(-16.166+j*.41,0,3.428,.093,4.561,.116,'teak')
    segment('廊脊与转角亭盖')
    with section_at('侧廊长坡屋顶',0,0,0,pi/2):slabroof(3.589,18.09,2.725,16.09,.047,1.722,.246,False)
    g.block(0,0,5.342,32.18,.298,.167,'baked')
    with section_at('转角红瓦屋顶',0,-16.11,0):
        hip(6.219,6.088,3.73,1.463,2.956,1.706,.419,.759)
    segment('临阶山墙与灰石压脚')
    f=Facade(0,18.14)
    x=-q*4.21
    f.block(x,0,1.47,11.467,.571,2.952,'ochre')
    f.block(x,.016,.328,11.483,.628,.66,'silts')
    f.block(x,0,.671,11.526,.683,.096,'granite')
    f.block(x,0,2.897,11.53,.722,.238,'wood')
    for k in [-4.97,-1.581,1.747,4.952]:
        f.block(x+k,0,1.47,.325,.658,2.973,'russet')
        f.block(x+k,0,.29,.419,.715,.587,'silts')
    with section_at('门侧披瓦',-q*4.43,-18.081):slabroof(3.036,5.85,.99,5.166,.04,.862,.184,False)

def watercourt():
    # Matches the stepped islands and crown function of courtHeight.
    f=Facade(0,0)
    material('water','295450',.32,.179)
    material('petal','d9aba0',.812)
    segment('放生池 · 内外两圈折岸')
    f.block(0,0,-.375,14.4,14.4,.143,'water')
    axis=1.06
    cuts=[axis,1.98,2.90,3.4,4.15,4.30,5.68,6.43,7.2]
    inside=[(axis,4.3),(1.98,4.3),(1.98,3.4),(2.9,3.4),(2.9,2.9),(3.4,2.9),(3.4,1.98),(4.3,1.98),(4.3,axis)]
    outside=[(axis,7.2),(4.15,7.2),(4.15,6.43),(5.68,6.43),(5.68,5.68),(6.43,5.68),(6.43,4.15),(7.2,4.15),(7.2,axis)]
    for k in range(4):
        g=Facade(k*pi/2,0)
        for a,b in zip(cuts,cuts[1:]):
            for c,d in zip(cuts,cuts[1:]):
                u,v=(a+b)/2,(c+d)/2
                m,n=min(u,v),max(u,v)
                lo=4.3 if m<1.98 else 3.4 if m<2.9 else 2.9
                hi=5.68 if m>5.68 else 6.43 if m>4.15 else 7.2
                if lo<=n<=hi:continue
                g.block(u,v,-.219,b-a,d-c,.391,'ash')
                g.block(u,v,-.047,b-a-.009,d-c-.009,.093,'silts' if (int(u*7+v*5)+k)%4==0 else 'granite')
        for j,path in enumerate([inside,outside]):
            for (x,v),(u,w) in zip(path,path[1:]):
                g.beam((x,v,.052),(u,w,.052),.099,'silts')
                if j:continue
                g.block(x,v,.437,.188,.188,.914,'granite')
                g.block(x,v,.884,.221,.221,.078,'silts')
                X,Y,_=g(x,v,0)
                jewel(.932,.294,'carving',X,Y)
                for z in [.179,.814]:g.beam((x,v,z),(u,w,z),.108,'carving')
                if art.mid:
                    step=round((abs(u-x)+abs(w-v))/.197)
                    for i in range(1,step):
                        a=x+(u-x)*i/step;b=v+(w-v)*i/step
                        g.block(a,b,.49,.054,.054,.571,'silts')
                        if art.high:g.block(a,b,.526,.09,.09,.089,'granite')
        g.block(0,2.68,-.174,2.124,3.25,.341,'granite')
        if art.high:
            for j in range(4):
                g.block(0,1.459+j*.809,-.009,2.115,.796,.024,'carving' if j%2==0 else 'silts')
    f.block(0,0,-.197,2.119,2.119,.393,'granite')
    segment('四向单跨石拱 · 桥面与栏杆')
    for k in range(4):
        g=Facade(k*pi/2,0)
        n=16 if art.high else 8
        def archface(q,t,lift=0):return g(q*axis,4.3+2.9*t,.14*sin(pi*t)+lift)
        for i in range(n):
            a=i/n;b=(i+1)/n
            panel([[archface(q,t) for q in [-1,1]] for t in [b,a]],'granite' if i%3 else 'carving')
            for q in [-1,1]:
                def under(t):return -.441+.321*sin(pi*t)**.63
                panel([[archface(q,t,under(t)-.14*sin(pi*t)),archface(q,t)] for t in (a,b)],'ash',q>0)
                for z in [.109,.788]:rod(archface(q,a,z),archface(q,b,z),.099,'carving')
                if art.mid:
                    rod(archface(q,a,-.058),archface(q,b,-.058),.111,'silts')
                    rod(archface(q,a,under(a)-.14*sin(pi*a)),archface(q,b,under(b)-.14*sin(pi*b)),.069,'granite')
                    if i%(n//2):
                        tube(archface(q,a,.125),archface(q,a,.787),.034,'granite',7)
                if art.high:rod(archface(q,a,-.009),archface(q,a,under(a)-.14*sin(pi*a)),.019,'grout')
            if art.mid:rod(archface(-1,a,-.004),archface(1,a,-.004),.013,'ash')
        for side in [-1,1]:
            for t in [.5,1]:
                x,y,z=archface(side,t)
                box((x,y,z+.483),(.213,.213,.966),'granite')
                box((x,y,z+.93),(.244,.244,.101),'silts')
                jewel(z+.984,.292,'carving',x,y)
    if art.mid:
        segment('池面 · 荷叶与浮萍')
        for i in range(38):
            g=Facade((i%4)*pi/2,0)
            u=2.918+1.407*sin(i*1.925);v=5.37+.619*cos(i*.811)
            x,y,z=g(u,v,-.298+.008*sin(i))
            r=.147+.053*sin(6*i)
            lathe(x,y,[(z,r*.496),(z+.008,r),(z+.019,r*.946)],'leaf' if i%3 else 'reed',11)
            if i%5==0:
                tube((x,y,z),(x,y,z+.151),.009,'olive')
                for k in range(7):
                    p=Facade(k*tau/7,.031,z,x,y)
                    p.line((0,0,.149),(0,.053,.211),.038,'petal',6,.004)

def lotus():
    f=Facade(0,0)
    segment('桥心须弥座 · 仰覆莲瓣')
    for z,w,h,m in [(.111,1.57,.222,'ash'),(.25,1.459,.074,'silts'),(.308,1.453,.068,'granite')]:
        f.block(0,0,z,w,w,h,m)
    lathe(0,0,[(.322,.711),(.414,.676),(.503,.566),(.587,.479),(.694,.531),(.768,.592),(.844,.593),(.935,.51),(1.044,.468),(1.103,.46)],'carving',20 if art.mid else 10)
    if art.mid:
        for k in range(16):
            for j,q in enumerate([1,-1]):
                g=Facade(tau*(k+.5*j)/16,.478,.683)
                g.ball(0,.048,.121*q,.126,.134,.162,'marble',9)
                g.line((0,.093,.103*q),(0,.208,.231*q),.094,'carving',8,.008)
                if art.high:
                    for side in [-1,1]:g.line((side*.108,.098,.061*q),(0,.209,.23*q),.012,'silts')
    segment('白石观音 · 披帛与莲花冠')
    n=32 if art.high else 18 if art.mid else 10
    def profile(data,m):
        def point(a,z,x,v,w,d,turn):
            b=a+.161*cos(z)
            k=1+turn*cos(12*b+.36*z)
            return f(x+k*w*sin(b),v+k*d*cos(b),z)
        panel([[point(tau*i/n,*row) for i in range(n+1)] for row in data],m)
    profile([(1.08,0,0,.368,.347,.082),(1.172,0,0,.439,.363,.079),(1.486,.046,.003,.357,.326,.064),(1.868,.077,.031,.288,.276,.061),(2.094,.068,0,.315,.217,.049),(2.233,.024,0,.26,.205,.03),(2.411,-.021,0,.322,.191,.027),(2.522,-.044,0,.308,.184,.026),(2.586,-.052,.014,.222,.156,.034),(2.65,-.053,.021,.106,.117,0),(2.781,-.056,.041,.091,.118,0)],'marble')
    profile([(2.681,-.054,.163,.021,.027,0),(2.712,-.052,.106,.081,.093,0),(2.784,-.045,.071,.148,.144,0),(2.919,-.047,.049,.167,.171,0),(3.023,-.052,.014,.151,.164,0),(3.064,-.052,0,.09,.132,0),(3.082,-.05,0,.056,.074,0)],'marble')
    f.ball(-.051,-.052,2.968,.201,.177,.216,'carving',15,10)
    f.ball(-.049,-.084,3.158,.121,.123,.137,'marble',13,8)
    lathe(-.05,.029,[(3.033,.197),(3.104,.191),(3.129,.158),(3.228,.101),(3.301,.076),(3.367,.012)],'marble',16)
    if art.mid:
        for i in range(-4,5):
            g=Facade(.343*i,.175,3.012,-.049,.029)
            g.line((0,-.018,0),(0,.003,.198-.025*abs(i)),.056,'carving',8,.006)
            g.ball(0,.029,.061,.037,.019,.052,'marble')
        f.ball(-.046,.211,2.838,.017,.031,.056,'marble',10)
        f.ball(-.046,.216,2.805,.026,.03,.019,'carving',9)
        f.ball(-.047,.214,2.759,.051,.013,.008,'silts',8)
        for q in [-1,1]:
            f.ball(-.046+.15*q,.043,2.832,.032,.043,.076,'carving',10)
            for h,r in [(2.865,.006),(2.913,.009)]:
                f.line((-.046+.032*q,.221,h),(-.046+.073*q,.207,h-.006),r,'silts')
                f.line((-.046+.073*q,.207,h-.006),(-.046+.113*q,.175,h+.009),r,'silts')
    def folds(points,r,m):
        for a,b in zip(points,points[1:]):f.line(a,b,r,m,8)
    for q in [-1,1]:
        elbow=(q*.35-.04,.201,2.16)
        wrist=(-.49,.35,2.621) if q<0 else (.085,.361,2.13)
        f.line((q*.247-.043,0,2.457),elbow,.127,'marble',12,.154)
        f.line(elbow,wrist,.162,'marble',12,.071)
        f.ball(*elbow,.158,.165,.158,'marble',12,8)
        f.ball(*wrist,.072,.065,.084,'marble',10,7)
        folds([(q*.126-.051,.056,2.971),(q*.178-.054,.108,2.711),(q*.292-.066,.15,2.501),(q*.203,.192,2.312),(-q*.184,.273,2.12)],.034,'carving')
        if art.high:
            for j in range(5):
                x,v,z=wrist
                f.line((x+q*.014*(j-2),v+.037,z),(x+.02*(j-2),v+.064,z+.091),.011,'carving',6)
            for j in range(4):
                folds([(q*(.098+j*.048)+.037,.229,2.113),(q*(.134+j*.043)+.034,.251-.021*j,1.801),(q*(.131+j*.061),.304-.026*j,1.433),(q*(.141+j*.07),.342-.031*j,1.109)],.014,'carving')
    for k in range(36 if art.mid else 12):
        def ring(j):
            a=tau*j/(36 if art.mid else 12)
            return (-.053+.387*sin(a),-.212,2.953+.435*cos(a))
        f.line(ring(k),ring(k+1),.029,'carving')
    f.line((-.491,.339,2.597),(-.532,.372,2.974),.013,'carving')
    lathe(-.534,-.372,[(2.923,.021),(2.973,.084),(3.013,.056),(3.056,.018)],'marble',12)
    for j in range(6):
        g=Facade(j*pi/3,.047,2.969,-.534,-.372)
        g.line((0,0,0),(0,.059,.087),.039,'carving',8,.003)

def kuixing():
    f=Facade(0,0)
    segment('魁星阁 · 石台和拱券')
    f.block(0,-.349,2.075,9.91,8.474,4.154,'ash')
    for side in [-1,1]:
        f.block(2.949*side,4.144,2.063,4.037,.926,4.123,'silts')
        g=Facade(side*pi/2,4.939)
        for j in range(9):
            z=.223+j*.449
            g.block(0,0,z,9.229,.074,.433,'silts' if j%2 else 'granite')
            if art.mid:
                for i in range(-3,4):g.block(1.34*(i+.5*(j%2)),.046,z,.012,.012,.434,'ash')
            for k in range(4):
                x=side*(1.44+1.01*k)
                if 1.097<z<2.88 and k in [1,2]:continue
                f.block(x,4.622,z,.989,.097,.43,'granite' if (k+j)%4 else 'silts')
        f.block(3*side,4.65,1.94,1.333,.118,1.377,'recess')
        for j in range(-2,3):f.block(3*side+j*.227,4.748,1.939,.086,.106,1.367,'ash')
        for q in [-1,1]:
            f.block(3*side+q*.699,4.716,1.939,.126,.16,1.47,'granite')
            f.block(3*side,4.715,1.94+q*.718,1.519,.201,.116,'carving')
        f.block(side*1.039,4.639,1.161,.217,.223,2.346,'granite')
        f.block(side*1.036,4.663,2.347,.279,.264,.106,'carving')
    f.block(0,4.278,1.642,2.016,.286,3.312,'recess')
    if art.mid:
        for i in range(-5,6):
            x=i*.158
            h=2.326+sqrt(.842-x*x)
            f.block(x,4.442,h*.5,.146,.082,h,'teak' if i%2 else 'wood')
        for k in [.322,1.817,2.308]:f.block(0,4.491,k,1.813,.071,.072,'teak')
    f.block(0,4.162,3.666,2.009,.871,.812,'silts')
    def arc(t,r,v):return f(r*cos(t),v,2.341+r*sin(t))
    n=26 if art.high else 12
    for i in range(n):
        a=pi*i/n;b=pi*(i+1)/n
        panel([[arc(t,.931,4.68),f(.931*cos(t),4.68,3.368)] for t in (a,b)],'silts')
        panel([[arc(t,.929,4.772),arc(t,1.186,4.772)] for t in (a+.001,b-.001)],'granite' if i%3 else 'carving')
        panel([[arc(t,.931,4.773),arc(t,.931,4.404)] for t in (a,b)],'ash',True)
        if art.mid:
            for r in (.928,1.179):tube(arc(a,r,4.778),arc(b,r,4.778),.03,'ash',7)
    for z,w,d,h,m in [(4.039,10.32,9.561,.153,'granite'),(4.183,10.707,9.89,.211,'silts'),(4.312,10.727,9.931,.119,'carving')]:
        f.block(0,0,z,w,d,h,m)
    segment('环形石栏与上层木隔扇')
    for i in range(4):
        front=i%2==0
        g=Facade(i*pi/2,4.754 if front else 5.142)
        rail(g,0,10.28 if front else 9.48,7 if front else 6,4.371)
        g=Facade(i*pi/2,3.64 if front else 3.91,4.367)
        for j,x in enumerate([-3.91,-1.145,1.145,3.91] if front else [-1.12,1.12]):
            stone_post(g,x,0,3.019,.183,j)
            art.bracket(g,x,2.882,.574)
        for z,w,m in [(3.114,.26,'wood'),(3.304,.079,'ochre'),(3.436,.183,'timber')]:
            g.block(0,0,z,8.846 if front else 7.823,.286,w,m)
        g=Facade(i*pi/2,2.574 if front else 3.019,4.368)
        if art.mid:
            for j in range(-2,3):art.lattice(g,j*(1.143 if front else .975),1.486,1.109 if front else .957,2.78,3)
        if i==0:art.plaque(Facade(0,3.918),'魁星阁',0,7.143,2.097,.624,'wood','gold')
    f.block(0,0,5.831,6.032,5.15,2.968,'teak')
    f.block(0,0,7.497,8.201,7.455,.425,'timber')
    segment('双重歇山与后侧小披檐')
    hip(11.95,10.23,7.986,1.444,6.168,5.003,.639,0)
    f.block(0,0,9.369,6.186,5.141,.686,'timber')
    for j in range(4):
        g=Facade(j*pi/2,2.526 if j%2==0 else 3.116)
        g.block(0,0,9.427,6.334 if j%2==0 else 5.09,.216,.079,'red')
        if art.mid:
            for i in range(-3,4):art.bracket(g,i*(.927 if j%2==0 else .724),9.162,.443)
    hip(8.54,7.75,9.769,1.611,4.38,2.714,.603,.942)
    with section_at('侧披檐',-3.61,3.42,0,pi/2):slabroof(7.721,3.401,2.604,1.63,.038,1.691,.211,False)

def shelter():
    segment('石柱与两面挑檐')
    f=Facade(0,0)
    for q in [-1,1]:
        g=Facade(0,.8 if q>0 else -1.03)
        for sign in [-1,1]:
            x=2.344*sign
            stone_post(g,x,0,2.146,.138,sign+q)
            g.beam((x,q*.048,1.913),(x,q*1.071,2.453),.117,'wood')
        g.block(0,0,2.209,5.316,.293,.219,'wood')
        g.block(0,0,2.053,5.291,.279,.071,'timber')
        g.block(0,0,2.379,5.411,.326,.156,'teak')
        g=Facade(pi/2,2.346*q)
        g.block(.139,0,2.287,3.671,.239,.189,'wood')
        for i in range(-2,3):
            g.block(i*.376,0,2.478,.145,.197,.176,'timber')
    f.block(0,-.118,2.444,5.487,3.231,.093,'wood')
    if art.mid:
        for i in range(-10,11):
            f.block(i*.261,-.116,2.402,.081,3.424,.117,'timber')
        for side in [-1,1]:
            f.block(side*2.377,-.112,.411,.382,1.684,.12,'granite')
            for v in [-.607,.392]:f.block(side*2.377,v,.197,.231,.24,.391,'ash')
    segment('小亭朱瓦 · 四角戗脊')
    slabroof(2.589,3.083,2.361,1.327,.082,1.517,.287,False)
    box((0,0,4.173),(2.841,.221,.196),'ridge')
    for q in [-1,1]:
        tube((q*1.186,0,4.173),(q*1.523,0,4.417),.113,'ridge',7,.042)
        if art.mid:
            tube((q*1.368,0,4.221),(q*1.413,0,4.451),.086,'baked',6,.027)
            g=Facade(0,-1.123)
            g.beam((q*2.344,0,1.672),(q*1.722,0,2.134),.117,'wood')

def heavens():
    f=Facade(0,0)
    segment('第二山门 · 依坡翼墙')
    r=1.156;h=2.19;w=3.332
    for side in (-1,1):
        f.block(side*4.617,-.002,-1.407,6.923,1.384,1.847,'cliff')
        f.block(side*(w+r)/2,0,.842,w-r,1.432,2.705,'ash')
        f.block(side*5.661,0,.827,4.663,.878,3.264,'moss')
        f.block(side*5.663,0,2.471,4.692,1.037,.216,'ash')
        f.block(side*5.661,0,2.627,4.784,1.158,.121,'moss')
        f.block(side*5.671,0,-.491,4.975,1.496,.108,'silts')
        f.block(side*2.246,0,2.791,2.159,1.439,1.217,'ash')
        if art.mid:
            for j in range(12):
                z=2.008-j*.389
                m=2 if j%2==0 else 3
                for k in range(m):
                    width=(w-r)/m
                    x=side*(r+width*(k+.5))
                    f.block(x,0,z,width-.017,1.499,.379,['silts','ash','moss','granite'][(3*k+j)%4])
                for k in range(4):
                    if j>10:continue
                    x=side*(3.91+k*1.169)
                    f.block(x,0,z,1.152,1.029 if j<7 else 1.474,.376,['moss','reed','ash','grout'][(k+j*3)%4])
            for k in range(5):
                f.block(side*(3.783+k*.946),0,2.339,.923,1.081,.241,'cliff' if k%2 else 'moss')
                if art.high:
                    for j in range(5):
                        x=side*(3.568+k*.913+.052*j)
                        v=.488+.029*sin(k*6+j)
                        f.ball(x,v,2.639+.038*cos(j),.156,.197,.073,'olive' if j%2 else 'reed',7)
    segment('半圆石券 · 券腹与楔石')
    def arc(a,t,v):return f((r+t)*cos(a),v,h+(r+t)*sin(a))
    m=32 if art.high else 18 if art.mid else 10
    for i in range(m):
        a=i*pi/m;b=(i+1)*pi/m
        for q in [-1,1]:
            panel([[arc(t,0,.717*q),f(r*cos(t),.717*q,h+r+.087)] for t in (a,b)],'silts',q<0)
            panel([[arc(t,0,.779*q),arc(t,.286,.779*q)] for t in (a+.0017,b-.0017)],'granite' if i%3 else 'silts',q<0)
            for k in [0,.29]:tube(arc(a,k,.784*q),arc(b,k,.784*q),.034,'ash',7)
        panel([[arc(t,0,.775),arc(t,0,-.775)] for t in (a,b)],'granite' if i%2 else 'silts',True)
        if art.high:
            tube(arc(a,0,-.78),arc(a,0,.78),.008,'ash')
            for q in [-1,1]:tube(arc(a,0,.787*q),arc(a,.284,.787*q),.008,'ash')
    for q in [-1,1]:
        f.block(q*1.274,0,2.177,.321,1.607,.158,'carving')
        f.block(q*1.268,0,1.065,.227,1.549,2.129,'silts')
        if art.mid:
            for j in range(5):f.block(q*1.268,0,.216+j*.417,.229,1.583,.398,'granite' if j%2 else 'silts')
    segment('第一洞天 · 横额与苔石压顶')
    f.block(0,0,4.016,6.668,1.536,1.191,'grout')
    f.block(0,0,4.623,6.971,1.684,.219,'ash')
    f.block(0,0,4.769,6.921,1.723,.109,'moss')
    f.block(0,.789,4.062,3.916,.099,.919,'granite')
    art.lettering(f,'天洞一第',0,.844,4.048,3.512,.761,'russet')
    for q in [-1,1]:
        f.block(1.909*q,.839,4.06,.04,.031,.886,'ash')
        f.block(0,.839,4.06+.411*q,3.861,.031,.043,'silts')
        for side in [-1,1]:
            f.beam((q*2.97,side*.719,4.697),(q*3.642,side*.719,5.069),.156,'ash')
            if art.mid:
                for j in range(3):
                    f.block(q*(2.23+j*.399),side*.702,3.982,.378,.179,1.023,['grout','ash','silts'][j])
        if art.high:
            for j in range(14):
                x=q*(.144+j*.218)
                f.ball(x,.636+.201*cos(j),4.816,.21,.212,.051+.038*sin(1.61*j),'moss' if j%2 else 'olive',8)

def shrine():
    f=Facade(0,0)
    segment('山顶祠院 · 石墙与朱门')
    f.block(0,-.529,1.826,9.88,4.81,3.713,'ochre')
    for z,w,d,h,m in [(.307,10.03,4.953,.614,'ash'),(.642,10.12,5.036,.082,'granite'),(.746,10.044,4.96,.144,'silts')]:
        f.block(0,-.529,z,w,d,h,m)
    for side in [-1,1]:
        g=Facade(side*pi/2,4.95)
        g.block(.536*side,0,1.979,2.437,.109,1.911,'russet')
        g.block(.536*side,.069,1.979,2.193,.087,1.659,'recess')
        if art.mid:
            for j in range(-5,6):
                g.block(.536*side+.171*j,.124,1.977,.076,.115,1.624,'teak')
            for j in [-1,1]:
                g.block(.536*side,.194,1.977+j*.442,2.213,.075,.083,'wood')
                g.block(.536*side,.139,1.977+j*.949,2.611,.284,.127,'silts')
    g=Facade(0,1.903)
    for j in range(-2,3):
        art.lattice(g,j*1.899,1.576,1.704,2.843,4)
        g.block(j*1.899,.134,.127,1.913,.411,.254,'granite')
        g.block(j*1.899,.064,3.128,1.871,.134,.327,'board')
        for q in [-1,1]:
            g.block(j*1.899+q*.834,.163,1.577,.122,.256,3.013,'wood')
            if art.mid:g.ball(j*1.899+q*.13,.324,1.278,.046,.037,.052,'brass')
    ceremonial_frame([-4.94,-1.72,1.72,4.94],10.977,2.612,4.141,.178,4,False)
    art.plaque(Facade(0,2.947),'府洞仙裴',0,3.31,2.691,.639,'teak','gold')
    segment('双坡红瓦 · 祠脊与山花')
    hip(12.8,8.6,4.141,1.676,6.37,3.041,.562,.921)
    if art.mid:
        for q in [-1,1]:
            g=Facade(q*pi/2,3.463,6.184)
            g.line((0,0,0),(0,.054,0),.321,'cream',24)
            for i in range(8):
                a=i*pi/4
                g.line((.246*cos(a-.248),.071,.246*sin(a-.248)),(.246*cos(a+.248),.071,.246*sin(a+.248)),.018,'basalt')
                for s in [-1,1]:
                    g.line((.196*cos(a),.071,.196*sin(a)),(.198*cos(a+.24*s),.071,.198*sin(a+.24*s)),.017,'basalt')
            g.ball(0,.069,0,.123,.03,.123,'jade',14)

def lodge():
    f=Facade(0,0)
    segment('临水架空层 · 桩脚与挑梁')
    f.block(0,1.302,-.242,23.018,9.512,.462,'ash')
    for j in range(-5,6):
        x=j*2.14
        for v in [5.041,1.283,-2.619]:
            f.block(x,v,-2.877,.337,.343,5.538,'teak')
            f.block(x,v,-3.822,.421,.428,3.617,'silts')
            f.block(x,v,-2.082,.46,.459,.132,'granite')
            f.block(x,v,-.564,.475,.481,.238,'wood')
            if j<5:
                f.beam((x,v,-.611),(x+2.14,v,-2.327),.142,'wood')
                if art.mid:f.beam((x+2.14,v,-.611),(x,v,-2.327),.142,'timber')
        f.block(x,1.338,-.513,.203,9.326,.194,'wood')
        f.block(x,5.041,1.477,.232,.232,3.043,'teak')
        f.block(x,5.041,.176,.363,.371,.362,'silts')
        for q in [-1,1]:
            f.beam((x,5.04,2.119),(x+.551*q,5.04,2.707),.117,'wood')
        if art.mid:f.block(x,5.137,2.656,.312,.521,.143,'timber')
    f.block(0,5.072,2.728,22.17,.331,.173,'wood')
    segment('滨水平台 · 栏杆与木地板')
    for k in range(2):
        h=k*3.012
        v=5.937-.571*k
        f.block(0,1.67,h-.113,22.943-1.553*k,8.69-1.034*k,.199,'teak')
        if art.mid:
            for i in range(15):
                f.block(0,v-2.721+.196*i,h-.009,22.619-1.437*k,.187,.048,'timber' if i%4 else 'teak')
        for i in range(-5,6):
            u=i*2.14
            f.block(u,v,h+.527,.123,.126,1.105,'wood')
            f.block(u,v,h+1.085,.183,.189,.082,'timber')
            if i<5 and art.mid:
                for j in range(9):
                    x=u+.214*(j+1)
                    f.block(x,v,h+.566,.049,.063,.788,'teak')
                    if art.high:f.block(x,v,h+.744,.089,.076,.091,'timber')
        for height in [.167,.942,1.013]:
            f.block(0,v,h+height,21.527,.141,.083,'wood')
            for side in [-1,1]:f.block(side*10.692,(v+2.84)*.5,h+height,.13,v-2.84,.084,'wood')
    for k in [-1,0,1]:
        segment(['西厢临水双层木窗','中楼高窗与廊门','东厢临水双层木窗'][k+1])
        x=k*6.78
        h=5.823+(.861 if k==0 else 0)
        f.block(x,0,h/2,6.771,6.78,h,'sandstone' if k==0 else 'silts')
        for j in [0,1]:
            a=1.476+2.904*j
            for s in [-1,0,1]:
                u=x+1.963*s
                for q in [-1,1]:
                    g=Facade(0 if q==1 else pi,3.409)
                    door=q>0 and s==0
                    ht=2.327 if door else 1.747
                    z=a-.262 if door else a
                    g.block(u,0,z,1.531,.119,ht,'glass' if q==1 else 'iron')
                    for side in [-1,1]:
                        g.block(u+side*.789,.064,z,.117,.162,ht+.166,'teak')
                        g.block(u,.083,z+side*ht*.5,1.699,.209,.128,'wood')
                    g.block(u,.119,z,.073,.097,ht,'wood')
                    if art.mid:
                        for m in [-1,1]:
                            g.block(u,.126,z+.32*m*ht,1.522,.081,.067,'timber')
                            g.block(u+.388*m,.139,z,.042,.061,ht,'teak')
                            if door:g.block(u+.391*m,.105,z-.694,.704,.069,.693,'wood')
                        if art.high and q==1:g.block(u,.193,z+ht*.5+.082,1.917,.379,.103,'timber')
        for u in [-3.19,-.982,.982,3.19]:f.block(x+u,3.49,h/2,.143,.224,h,'timber')
        for z in [2.758,3.031,h-.243]:f.block(x,3.473,z,6.787,.334,.151,'teak')
        if art.mid:
            for u in [-2.701,2.701]:art.lantern(Facade(0,4.848),x+u,2.686,.478)
        segment(('中楼' if k==0 else '西厢' if k<0 else '东厢')+' · 木山花和悬山屋面')
        for side in [-1,1]:
            def pt(u,t,l=0):return f(x+side*u*3.667,t,h+1.991-u*2.209+l)
            for q in [-1,1]:
                panel([[f(x,q*3.395,h-.311),f(x+side*3.397,q*3.395,h-.311)],[f(x,q*3.395,h+1.963),f(x+side*3.397,q*3.395,h-.051)]],'umber',q*side<0)
                f.beam((x,q*3.553,h+1.851),(x+side*3.477,q*3.553,h-.281),.147,'wood')
                for j in range(1,5):
                    z=(1-j/5)*1.932
                    f.block(x+side*j*.609,q*3.456,h+z*.5-.077,.106,.121,z,'timber')
            panel([[pt(u,t) for u in [0,1]] for t in [4.61,-4.293]],'tilegrey',side<0)
            for end in [-4.249,4.602]:rod(pt(0,end),pt(1,end),.152,'teak')
            rod(pt(1,-4.283),pt(1,4.623),.169,'wood')
            if art.mid:
                n=46 if art.high else 23
                for i in range(n):
                    t=-4.231+8.754*i/(n-1)
                    tube(pt(0,t,.036),pt(1,t,.036),.064,'ash' if i%3 else 'silts',7)
                    if art.high:rod(pt(.37,t,-.103),pt(.99,t,-.103),.081,'wood')
        f.block(x,.119,h+2.04,.284,9.203,.213,'ash')
        f.block(x,3.561,h+.742,.147,.159,2.139,'wood')
        if k==0:art.plaque(Facade(0,3.729),'清源天湖',0,h+.418,2.41,.569,'teak','cream')
