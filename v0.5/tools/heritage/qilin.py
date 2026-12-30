"""West pagoda screen. Free reliefs following the materials and
iconography described by Hu Xiaowei. Coordinates are in metres."""
from craft import *
from harbours import place_plan
from shisun import palette
import ornament as art

def mural(level):
    palette(level)
    material('plaster','e3dbc0',.946,stone=('粉墙','e3dbc0',268,.117) if art.high else None)
    material('tea','974c31',.842)
    material('clayedge','cf7951',.829)
    material('shadowred','73392a',.792)
    for m,c in [('aqua','337379'),('indigo','344861'),('blueglaze','528198'),('emerald','27725c'),('sea','438878'),('limegreen','83a256'),('peony','c05a57'),('blush','d9937d'),('honey','d1984e'),('husk','f3cf76'),('shell','f1dcb5'),('plum','7d4351')]:
        material(m,c,.276,.038)
    f=Facade(0,0)
    segment('须弥座与红砖压边')
    f.block(0,0,2.313,19,.7,4.167,'clay')
    for z,d,h,t in [(.102,1.039,.402,'bluegrey'),(.313,.912,.139,'taupe'),(.571,.789,.428,'stone'),(.837,.911,.113,'salt'),(.944,.931,.111,'rock'),(4.242,.889,.173,'shadowred'),(4.359,1.087,.117,'taupe')]:
        f.block(0,0,z,19.069,d,h,t)
    parts=[[0,0,19,.782,0,5]]
    for j in range(15):
        x=(j-7)*1.253
        f.block(x,.381,.577,1.217,.096,.347,'taupe' if j%2 else 'stone')
        f.block(x,-.381,.577,1.217,.096,.347,'stone')
    for x,w in [(-6.368,5.146),(0,7.132),(6.368,5.146)]:
        frame(f,x,.351,2.581,w,2.892)
    for s in [-1,1]:
        x=9.136*s
        f.block(x,.743,2.214,.747,1.524,4.434,'clay')
        f.block(x,.744,.487,.891,1.654,.983,'taupe')
        f.block(x,.744,.969,.99,1.698,.119,'rock')
        f.block(x,.756,4.314,.984,1.738,.156,'tea')
        parts.append([x,.75,.77,1.542,0,4.971])
        g=Facade(-s*pi/2,-8.761)
        frame(g,.942*s,0,2.548,.828,2.826)
        f.block(x,1.528,2.614,.577,.136,2.736,'plaster')
        attendant(Facade(0,1.606,x=x),s)
    with section_at('主墙筒瓦',0,0):cap(19.387,1.514,4.447,.289,.167)
    for s in [-1,1]:
        with section_at(('左' if s<0 else '右')+'耳屏压顶',s*9.134,-.973,0,pi/2):
            cap(1.673,1.249,4.428,.261,.154)
    beast(Facade(0,.432))
    treasure(Facade(0,.432))
    sidepanel(Facade(0,.432,x=-6.368),-1)
    sidepanel(Facade(0,.432,x=6.368),1)
    place_plan('qilin-wall',parts,[])
    return '开元寺麒麟壁'

def frame(f,x,v,z,w,h):
    f.block(x,v+.019,z,w+.087,.082,h+.113,'shadowred')
    f.block(x,v+.063,z,w-.099,.042,h-.083,'plaster')
    for t in [-1,1]:
        f.block(x+t*w*.5,v+.083,z,.123,.113,h+.063,'tea')
        f.block(x,v+.077,z+h*.5*t,w+.127,.111,.127,'tea')
        f.block(x+t*(w*.5-.077),v+.099,z,.036,.086,h-.136,'clayedge')
        f.block(x,v+.106,z+(h*.5-.077)*t,w-.142,.089,.04,'clayedge')
    if art.high:
        for t in [-1,1]:
            for j in range(round(w/.258)):
                f.block(x-w*.5+.136+.259*j,v+.143,z+t*h*.5,.214,.041,.077,'russet')
            for j in range(10):
                f.block(x+w*t*.5,v+.142,z+(j-4.5)*.268,.089,.042,.206,'russet')

def cap(w,d,z,rise,up):
    segment('筒瓦 · 直脊和收梢')
    for a in [0,pi]:
        g=Facade(a,0)
        def pos(x,t):return g(x,(1-t)*d*.5,z+rise*t+up*(abs(x)*2/w)**6)
        n=round(w/(.172 if art.high else .393 if art.mid else .728))
        roof=[[pos(w*(j/n-.5),t) for j in range(n+1)] for t in (0,1)]
        panel(roof,'roof')
        panel([[p-ez*.149 for p in row] for row in roof],'tea',True)
        panel([[p-ez*.149 for p in roof[0]],roof[0]],'tea')
        for i in range(n):
            v=roof[0][i]
            tube(roof[1][i],roof[1][i+1],.087,'ridge',7)
            if art.mid:
                tube(v,roof[1][i],.062,'tile',7)
                tube(v,v+g.n*.084,.071,'tea',8,.083)
                if art.high:tube(v+g.n*.084,v+g.n*.097,.052,'clayedge',8)

def sweep(g,path,v,r,tint,end=None):
    if end==None:end=r
    n=len(path)-1
    for j in range(n):
        x,z=path[j];u,y=path[j+1]
        a=r+(end-r)*j/n;b=r+(end-r)*(j+1)/n
        g.line((x,v,z),(u,v,y),a,tint,8 if art.high else 6,b)
        if art.mid and j<n-1:g.ball(u,v,y,b,b,b,tint,7,4)

def bead(g,x,z,v,r,t,col='honey'):
    m=12 if art.high else 8 if art.mid else 6
    g.line((x,v,z),(x,v+.029,z),r,t,m)
    g.line((x,v+.027,z),(x,v+.041,z),r*.78,col,m)

def beast(g):
    segment('交趾陶 · 四蹄与云火')
    feet=[
        [(-1.023,2.403),(-1.468,2.157),(-1.864,2.251),(-2.217,1.948),(-2.316,1.749)],
        [(-.723,2.417),(-.879,2.093),(-.776,1.885),(-1.005,1.679),(-1.238,1.546)],
        [(.728,2.437),(.636,2.201),(.309,1.999),(.374,1.709),(.17,1.49)],
        [(1.231,2.427),(1.444,2.167),(1.937,1.997),(2.075,1.627),(1.927,1.518)]
    ]
    for i,path in enumerate(feet):
        v=.133 if i in (1,3) else .065
        x,z=path[-1]
        sweep(g,path,v,.166,'emerald' if i%2 else 'aqua',.079)
        sweep(g,[(u+.043,h-.032) for u,h in path],v+.064,.082,'limegreen',.029)
        g.ball(x-.069,v+.072,z-.004,.167,.106,.078,'indigo',9,4)
        if art.mid:
            g.line((x-.103,v+.177,z+.014),(x-.178,v+.172,z-.038),.019,'shell',6)
            for j in range(3):
                a=x+.046*j;h=z+.083+.054*j
                sweep(g,[(a,h),(a+.153,h+.047),(a+.223,h+.106),(a+.201,h+.182)],v+.104,.052,['honey','peony','shell'][j],.008)
    segment('蓬尾 · 翻卷的三色鬃毛')
    for j,col in enumerate(['indigo','aqua','limegreen','honey','peony','blush']):
        x=1.079+.028*j;z=2.616-.069*j
        path=[(x,z),(1.63,2.451+.072*j),(2.026,.056*j+2.91),(2.554,3.093+.08*j),(2.821+.071*j,2.762+.088*j),(2.657+.124*j,2.363+.084*j),(2.343+.081*j,2.403+.051*j)]
        sweep(g,path,.089+.016*j,.114,col,.026)
        if art.high:
            sweep(g,[(u,y+.025) for u,y in path[1:]],.211+.016*j,.021,'husk',.006)
    segment('鹿身 · 鱼鳞与铜钱甲')
    g.ball(0,.078,2.526,1.492,.238,.501,'emerald',26,10)
    g.ball(.938,.119,2.5,.582,.246,.502,'aqua',16,8)
    g.ball(-.939,.139,2.551,.563,.254,.554,'sea',16,8)
    if art.mid:
        for j in range(6):
            for i in range(18):
                t=(i-8.5+.375*(j%2))*.15
                y=(j-2.5)*.137
                z=2.507+y+.069*t*t
                x=t
                q=1-(t/1.418)**2-(y/.488)**2
                if q<0:continue
                v=.184+.171*sqrt(q)+.033*abs(x)
                c=['emerald','sea','limegreen','aqua','blueglaze','emerald'][(2*i+j)%6]
                g.ball(x,v,z,.131,.051,.125,'indigo',8,4)
                g.ball(x-.017,v+.036,z+.014,.1,.036,.097,c,8,4)
                if (i+j*2)%4==2:
                    bead(g,x,v= v+.059,z=z,r=.067,t='husk',col='honey')
                    g.block(x,v+.104,z,.031,.013,.031,'plum')
                elif art.high:
                    g.ball(x+.031,v+.079,z+.014,.016,.011,.024,'husk',6,3)
        for i in range(15):
            x=(i-7)*.149;z=2.956+.048*x*x
            sweep(g,[(x,z),(x+.119,z+.106),(x+.197,z+.084),(x+.254,z+.164)],.171,.056,'peony' if i%2 else 'honey',.009)
    segment('回首龙头 · 额角、眼、长须、张口与齿')
    sweep(g,[(-1.107,2.603),(-1.491,2.819),(-1.623,3.167),(-1.388,3.389)],.184,.314,'sea',.229)
    for j in range(8 if art.mid else 4):
        t=j*.118;z=2.655+.099*j;x=-1.37-.247*sin(j*.436)
        sweep(g,[(x,z),(x-.2,z+.13),(x-.427,z+.164),(x-.602,z+.06),(x-.723,z+.113)],.216+.011*j,.096,['honey','peony','blush','emerald'][j%4],.011)
    g.ball(-1.337,.268,3.296,.379,.243,.318,'aqua',15,8)
    g.ball(-1.073,.267,3.34,.275,.193,.179,'limegreen',13,6)
    g.ball(-.925,.351,3.378,.154,.131,.109,'sea',13,6)
    g.ball(-1.052,.351,3.213,.269,.121,.097,'plum',13,6)
    sweep(g,[(-1.27,3.182),(-1.071,3.099),(-.917,3.098),(-.809,3.149)],.391,.072,'honey',.031)
    sweep(g,[(-1.431,3.501),(-1.661,3.667),(-1.94,3.729),(-2.081,3.818)],.248,.083,'husk',.006)
    sweep(g,[(-1.49,3.395),(-1.749,3.493),(-1.89,3.46)],.337,.074,'peony',.016)
    if art.mid:
        for j in range(4):
            x=-1.167+.069*j
            g.line((x,.463,3.272),(x+.018,.472,3.197),.023,'shell',7,.003)
        bead(g,-1.287,3.377,.496,.107,'honey','shell')
        g.ball(-1.268,.558,3.391,.057,.027,.056,'indigo')
        g.ball(-1.256,.576,3.408,.021,.009,.019,'shell')
        g.ball(-.888,.473,3.412,.037,.019,.022,'indigo')
        sweep(g,[(-1.185,3.492),(-1.363,3.533),(-1.482,3.617),(-1.625,3.532)],.482,.043,'peony',.009)
        for j in range(4):
            x=-.897+.017*j;v=.459+.014*j
            sweep(g,[(x,3.33),(-.793,3.372-.027*j),(-.593,3.343-.057*j),(-.477+.041*j,3.427-.053*j)],v,.014,'husk',.005)
            sweep(g,[(-1.171+j*.071,3.121),(-1.043+.116*j,3.016),(-1.023+.087*j,2.883),(-.892+.101*j,2.789)],.433,.031,'peony' if j%2 else 'honey',.007)
    bead(g,-.417,3.687,.018,.198,'honey','husk')
    g.line((-.359,.065,3.747),(-.359,.092,3.747),.166,'plaster',20)

def treasure(g):
    segment('八宝 · 彩带、绣球和云纹')
    points=[(-2.731,1.839),(-1.924,1.554),(-1.038,1.367),(-.449,1.419),(.282,1.347),(1.074,1.479),(1.854,1.351),(2.67,1.833)]
    for j,(x,z) in enumerate(points):
        for t in [-1,1]:
            if art.mid:
                sweep(g,[(x,z),(x+.117*t,z+.068),(x+.247*t,z-.022),(x+.316*t,z+.027)],.068,.024,'peony' if j%2 else 'blueglaze',.009)
        if j==0:
            g.ball(x,.127,z,.269,.069,.098,'honey')
            g.ball(x,.142,z+.074,.11,.084,.123,'husk')
            for t in [-1,1]:g.line((x+t*.143,.172,z),(x+t*.268,.159,z+.178),.081,'honey',7,.008)
        elif j==1:
            sweep(g,[(x-.249,z-.059),(x-.061,z-.072),(x+.081,z+.079),(x+.181,z+.092)],.129,.038,'sea')
            g.ball(x+.176,.166,z+.121,.096,.079,.063,'limegreen')
        elif j==2:
            for i in [-1,0,1]:
                g.line((x,.17,z-.053),(x+.128*i,.184,z+.081),.023,'sea')
                g.ball(x+.128*i,.186,z+.073,.102,.053,.037,'peony' if i else 'blush')
        elif j==3:
            g.line((x-.036,.182,z-.124),(x+.047,.183,z+.072),.019,'honey')
            bead(g,x+.047,z+.077,.173,.123,'sea','shell')
        elif j==4:
            for i in [-1,1]:
                g.line((x-.116,.181,z+.039*i-.021),(x+.141,.181,z+.039*i+.047),.024,'husk')
                g.line((x+.136,.181,z+.039*i+.047),(x+.203,.182,z+.039*i+.072),.029,'ink',6,.004)
        elif j==5:
            sweep(g,[(x-.171,z-.074),(x+.108,z+.013),(x+.169,z+.159)],.184,.102,'amber',.008)
        elif j==6:
            for k in [0,1]:g.ball(x+.086*k,.165,z+.113*k,.095-.024*k,.062,.09,'honey' if k==0 else 'husk')
        else:
            for i in [-1,1]:
                bead(g,x+.117*i,z+.084*i,.183,.164,'honey','husk')
                g.block(x+.117*i,.239,z+.084*i,.089,.019,.088,'tea')
    if art.mid:
        for j in range(6):
            x=[-2.98,-2.832,-.058,.857,1.213,2.863][j]
            z=[2.36,3.215,3.46,3.596,3.368,3.686][j]
            for k in range(4):
                g.ball(x+(k-1)*.106,.053,z+.051*sin(k),.112,.054,.093,'blueglaze' if k%2 else 'sea',8,4)

def attendant(g,t):
    segment(('左' if t<0 else '右')+'耳屏 · 持芭蕉童子')
    g.ball(0,.024,2.733,.154,.094,.177,'clay',10,6)
    g.ball(-.016,.027,2.351,.173,.091,.274,'tea',10,5)
    for s in [-1,1]:
        sweep(g,[(s*.102,2.489),(s*.164,2.378),(s*.129,2.199)],.091,.052,'clay',.035)
        sweep(g,[(s*.084,2.195),(s*.121,1.899),(s*.18,1.873)],.067,.075,'clayedge',.034)
        if art.mid:
            g.ball(.059*s,.117,2.754,.021,.012,.017,'shadowred')
            g.ball(.107*s,.051,2.878,.076,.069,.081,'tea')
    g.line((t*.134,.152,2.177),(t*.192,.149,3.42),.019,'shadowred')
    for j in range(11):
        for s in [-1,1]:
            y=2.954+.043*j
            g.line((t*.17,.136,y),(t*(.166+s*.086*sin(.284*j)),.137,y+.078),.027,'clay',5)

def sidepanel(g,t):
    segment('松竹、鹿鹤与喜鹊' if t<0 else '双象、宝瓶和牡丹')
    def dot(u,z,x,y,m='clay',v=.081):
        g.ball(u,v,z,x,.061,y,m,9 if art.high else 6,5 if art.high else 3)
    def floret(u,z,r,m):
        for j in range(8):
            a=j*pi/4
            dot(u+r*.694*cos(a),z+r*.694*sin(a),r*.321,r*.319,m,.107)
        dot(u,z,r*.474,r*.402,'clayedge',.145)
    def leaf(x,z,s,y):
        sweep(g,[(x,z),(x+.253*s,z+.153),(x+.447*s,z+.089)],y,.043,'tea',.012)
        if not art.mid:return
        for k in range(5):
            x0=x+.095*k*s
            for q in [-1,1]:
                g.line((x0,y,z+.069),(x0+.147*s,y+.024,z+.132+q*.174),.043,'clay' if q==1 else 'clayedge',6,.006)
    for i in range(7):
        u=-1.989+.644*i
        dot(u,1.485,.346,.113,'tea')
        dot(u+.127,1.572,.262,.121)
        if art.mid:
            for j in range(4):
                dot(u-.184+j*.084,1.579+.026*j,.086,.052,'clayedge',.147)
    for s in [-1,1]:
        x=s*1.766
        sweep(g,[(x,1.506),(x+.107*s,2.117),(x-.084*s,2.604),(x+.118*s,3.042),(x-.333*s,3.597)],.063,.101,'tea',.038)
        for j in range(5):
            h=2.194+j*.309
            u=x+sin(j*1.517)*.129
            leaf(u,h,-s,.136)
            leaf(u,h+.022,s,.161)
            if j%2==0:floret(u-s*.447,h+.138,.144,'clay')
        if art.mid:
            sweep(g,[(x,1.577),(x+s*.094,2.086),(x-.081*s,2.642),(x+.136*s,3.051)],.149,.027,'clayedge',.009)
    if t<0:
        # Deer with branching antlers.
        dot(-.634,2.118,.491,.226,'tea')
        dot(-.655,2.143,.463,.193,'clay',.142)
        sweep(g,[(-.341,2.094),(-.151,2.473),(.054,2.618)],.105,.153,'clay',.071)
        dot(.027,2.601,.159,.104,'clayedge',.174)
        dot(.024,2.632,.03,.026,'shadowred',.231)
        dot(.172,2.582,.031,.032,'shadowred',.217)
        for j in range(4):
            x=-1.032+j*.241
            sweep(g,[(x,2.028),(x+.113,1.823),(x+.039,1.657),(x+.122,1.629)],.106+.019*j,.061,'tea',.029)
        for s in [-1,1]:
            sweep(g,[(-.067,2.663),(-.178+s*.139,2.897),(-.282+.239*s,3.037),(-.172+.348*s,3.23)],.127,.031,'tea',.013)
            for k in range(3):
                x=-.204+s*.197
                sweep(g,[(x,2.882+.087*k),(x+s*.142,2.991+.119*k)],.149,.024,'clay',.003)
        for k in range(9):dot(-.991+.076*k,2.168+.063*cos(k*2),.032,.031,'clayedge',.206)
        dot(.826,2.329,.316,.147,'clay')
        for s in [-1,1]:
            sweep(g,[(.774+.094*s,2.337),(.823+.132*s,1.985),(.687+.147*s,1.608)],.071,.023,'tea')
        sweep(g,[(.649,2.342),(.476,2.632),(.666,2.833),(.561,3.114),(.407,3.144)],.081,.069,'tea',.038)
        dot(.431,3.125,.091,.071)
        g.line((.407,.142,3.14),(.118,.118,3.091),.039,'shadowred',7,.004)
        for k in range(5):
            g.line((.712,.135,2.353),(1.228-.043*k,.144,2.198+.065*k),.051,'clayedge',7,.013)
    else:
        for s in [-1,1]:
            x=.801*s
            dot(x,2.072,.524,.369,'tea')
            dot(x,2.103,.499,.299,'clay',.163)
            dot(x-.447*s,2.205,.236,.282,'clayedge',.183)
            dot(x-.321*s,2.205,.171,.226,'clay',.258)
            dot(x-.564*s,2.248,.03,.026,'shadowred',.239)
            path=[(x-.578*s,2.202),(x-.623*s,1.993),(x-.568*s,1.826),(x-.667*s,1.749),(x-.717*s,1.817)]
            sweep(g,path,.224,.085,'clayedge',.039)
            g.line((x-.535*s,.212,2.117),(x-.731*s,.235,2.168),.051,'shell',7,.007)
            for i in range(4):
                u=x+(i-1.5)*.209
                g.line((u,.122,2.011),(u+.046,.133,1.676),.102,'tea',8,.082)
                dot(u+.041,1.692,.108,.048,'clayedge',.144)
            g.block(x,.186,2.411,.483,.106,.198,'shadowred')
            g.block(x,.19,2.54,.418,.136,.103,'tea')
            if s==1:
                dot(x,2.821,.224,.287,'clay')
                g.block(x,.11,3.04,.266,.078,.264,'tea')
                g.block(x,.121,3.193,.396,.101,.074,'clayedge')
                for k in [-1,0,1]:
                    g.line((x,.104,3.18),(x+k*.237,.107,3.564-.027*k),.015,'tea',5)
                    floret(x+.237*k,3.562-.031*k,.12,'clay')
            else:
                for j in range(3):
                    g.line((x-.248,.126,2.639+j*.077),(x+.253,.134,2.639+j*.077),.037,'clay',8)
                floret(x,3.136,.315,'tea')
    if art.mid:
        for j in range(6):
            u=(j-2.5)*.492
            floret(u,3.686+.056*sin(j*1.173),.114,'tea')
