"""Five historic features in Xiaoshan park. Approximate courtyard arrangement
within the game paths. Terraces and stairs use the local hillside."""
from craft import *
import craft
import ornament as art
from oldtown import colours,brickwork,gable as narrow
from residences import scholar_desk,redstone,sparrow,drum
from halls import gable,hip
from shaolin import stage
from harbours import place_plan
from streets import rosace

def academy(name,level):
    colours(level)
    for key,tone in [('lightstone','cfcbbf'),('granite','a09d90'),('block','878278'),('paving','b9b4a7'),('plinth','7b786e'),('marble','e5e0d2'),('cedar','75422d'),('plaster','e9dfcd'),('brick','af4c35'),('pave','b55a45'),('burnt','8b3022'),('fired','bd6542'),('paper','e8dfc6'),('shade','33251f'),('bluebook','434964'),('joint','d8aa83'),('ash','7a7567'),('diabase','59746c'),('basalt','44514d'),('greyrock','7b7b73'),('lake','3a5344'),('woodlit','87513b'),('bamboo','948953'),('knuckle','6c8245'),('tip','798843'),('shoot','39683a'),('inkslab','3c4540'),('straw','ac905f'),('quilt','b9b097'),('charred','524a41')]:
        material(key,tone,.838,stone=('小山石构',tone,417,.327) if art.high and key in ['granite','brick','pave'] else None)
    k=name.split('-')[1]
    if k=='hall':reading();return '小山书院诚正堂'
    if k=='shrine':poet();return '小山丛竹不二祠'
    if k=='room':sunset();return '小山丛竹晚晴室'
    if k=='pavilion':pavilion();return '小山丛竹过化亭'
    if k=='arch':arch();return '小山丛竹石坊'
    if k=='bamboo':grove();return '小山丛竹竹径'
    raise ValueError(k)

def tiles(f,z,w,d,pitch,m='pave'):
    f.block(0,0,z-.052,w,d,.089,m)
    if not art.high:return
    nx=round(w/pitch);ny=round(d/pitch)
    for i in range(nx):
        f.block((i+.49-nx/2)*w/nx,0,z-.004,.011,d,.012,'joint')
    for j in range(ny):
        f.block(0,(j+.486-ny/2)*d/ny,z-.005,w,.013,.012,'joint')

def timber_grid(f,z,w,d,h,rise,xs):
    segment('穿斗梁架与脊檩')
    for x in xs:
        f.block(x,0,z+h-.29,.213,d-.576,.317,'wood')
        if art.mid:
            for i in range(3):
                v=d*(.367-i*.124);q=rise*((i+1)/4)**1.38
                f.block(x,0,z+h+q-.102,.202,2*v,.177,'timber')
                if i==0:continue
                for s in (-1,1):f.block(x,s*v,z+h+q-.294,.144,.129,.613,'board')
            f.block(x,0,z+h+rise*.793,.241,.249,rise*.401,'wood')
    for j in range(-4,5):
        t=1-abs(j)/4
        f.line((-w*.49,j*d*.117,z+h+rise*(.643*t+.357*t*t)-.11),(w*.49,j*d*.117,z+h+rise*(.643*t+.357*t*t)-.11),.111,'wood',8)
    if art.high:
        for j in range(1,53):
            x=(j-26.5)*w/54
            for s in (-1,1):
                f.beam((x,s*d*.469,z+h+.013),(x,s*d*.249,z+h+.364*rise-.023),.071,'cedar')
                f.beam((x,s*d*.249,z+h+.364*rise-.023),(x,0,z+h+.989*rise),.068,'cedar')

def shelf(g,u,z,w,h,bays):
    g.block(u,.073,z+h*.5,w,.114,h,'shade')
    for j in range(bays+1):
        g.block(u+(j/bays-.5)*w,.255,z+h*.5,.097,.499,h+.065,'cedar')
    for j in range(7):
        q=z+.103+j*(h-.152)/6
        g.block(u,.294,q,w+.102,.519,.072,'wood')
        if j==6 or not art.mid:continue
        for k in range(bays):
            x=u+((k+.5)/bays-.5)*w
            if not art.high:
                g.block(x,.329,q+.206,w/bays-.198,.294,.306,rng.choice(['paper','bluebook','teak']))
                continue
            n=round(w/bays/.114)
            for i in range(n):
                if (i*3+j+k*11)%19==8:continue
                a=x+((i+.5)/n-.5)*(w/bays-.139)
                ht=rng.uniform(.247,.399)
                g.block(a,.379,q+ht*.5+.031,(w/bays-.152)/n-.006,.307,ht,rng.choice(['inkslab','paper','paper','bluebook','board','straw','diabase']))
                if (i+j)%3:g.block(a,.535,q+ht*.761,.048,.009,.067,'cream')

def reading():
    z=.739;h=5.083;w=18.043;d=10.673;rise=2.462
    f=Facade(0,0)
    parts,walks=stage(z,-.651,19.492,-5.878,6.782,10.884,5.839,1.967)
    segment('诚正堂 · 五开间、两廊书窗')
    tiles(f,z,w,d,.399)
    f.block(0,-5.056,z+h*.497,w,.466,h,'plaster')
    parts.append([0,-5.056,w,.469,0,z+h])
    for s in [-1,1]:
        x=s*8.742
        f.block(x,-.866,z+h*.5,.479,8.967,h,'brick')
        f.block(x,-.866,z+.393,.593,9.057,.779,'granite')
        parts.append([x,-.866,.492,8.921,0,z+h])
        g=Facade(s*pi/2,8.991)
        redstone(g,-s*.864,z+2.803,8.836,3.967)
        for i in [-1,0,1]:
            a=i*2.604-s*.937
            g.line((a,.079,z+2.485),(a,.186,z+2.485),.759,'lightstone',16)
            g.line((a,.179,z+2.485),(a,.213,z+2.485),.586,'deep',16)
            if art.mid:rosace(g,a,.251,z+2.491,.499,'plaster')
        g=Facade(0,3.383)
        for j in (1,2):
            u=(1.273+3.096*j)*s
            art.lattice(g,u,z+2.269,3.095,4.311,6)
            g.block(u,0,z+.321,3.142,.322,.66,'wood')
            g.block(u,0,z+h-.309,3.142,.252,.894,'cedar')
        parts.append([s*5.876,3.395,6.322,.321,0,z+h])
        for j in range(3):g.block(s*(2.461-j*.071),-.291-j*.352,z+2.047,.111,.698,4.087,'timber')
        shelf(Facade(-s*pi/2,-8.431),s*.633,z,7.794,3.041,5)
        parts.append([s*8.175,-.647,.748,7.901,0,z+3.071])
        for v in [-1.503,.123,1.761]:
            for j in range(2):
                u=s*(2.628+j*2.397)
                scholar_desk(f,u,v,z,2.016)
                for a in [-1,1]:
                    b=u+a*.515
                    f.block(b,v+.536,z+.463,.509,.491,.096,'cedar')
                    f.block(b,v+.736,z+.746,.503,.083,.502,'wood')
                    if art.mid:
                        for i in [-1,1]:
                            for k in [-1,1]:f.block(b+i*.172,v+.531+k*.156,z+.218,.062,.068,.437,'wood')
            parts.append([s*3.755,v+.174,4.698,1.077,0,z+1.037])
    segment('学堂讲席与瓷青书架')
    scholar_desk(f,0,-3.394,z,3.839,True)
    parts.append([0,-3.392,3.906,.968,0,z+1.281])
    g=Facade(0,-4.746)
    g.block(0,0,z+2.592,4.96,.198,3.67,'wood')
    g.block(0,.137,z+2.592,4.674,.134,3.442,'paper')
    art.lettering(g,'小山书院',0,.221,z+2.958,3.676,.872,'ink')
    for s in [-1,1]:
        shelf(g,s*5.474,z,5.171,3.117,4)
        parts.append([s*5.48,-4.417,5.27,.62,0,z+3.094])
        for i in range(2):art.lattice(Facade(pi,5.337),s*(3.817+i*2.671),z+2.523,2.33,2.624,4)
        for i in range(2):art.lantern(Facade(0,2.812),s*(2.064+i*4.524),z+h-.351,.633)
    segment('抱柱和外廊')
    g=Facade(0,4.976)
    xs=[-8.624,-5.628,-2.549,2.549,5.628,8.624]
    for x in xs:
        art.column(g(x,0,z),h-.276,.176,True)
        parts.append([x,4.976,.448,.442,0,z+h])
        if art.mid:
            art.bracket(g,x,z+h-.45,.63)
            for s in [-1,1]:
                if abs(x)<8 or x*s<0:sparrow(g,x,z+h-.729,s)
    g.block(0,0,z+h-.342,w,.316,.426,'wood')
    art.plaque(Facade(0,5.209),'诚正堂',0,z+h-1,3.467,1.089,'ink','gold')
    timber_grid(f,z,w,d,h,rise,xs)
    gable(w+.346,d+1.488,z+h,rise,.627,False)
    place_plan('xiaoshan-hall',parts,[[0,0,w,d,0,z+h]],walks)

def scholar(f,u,v,z):
    segment('祠中欧阳詹像 · 束冠、袍服与笏板')
    f.block(u,v,z+.136,1.862,1.673,.264,'granite')
    f.block(u,v,z+.339,1.653,1.487,.176,'diabase')
    f.block(u,v,z+.485,1.767,1.56,.146,'basalt')
    n=23 if art.high else 13 if art.mid else 8
    def ring(a,w,h,y):
        return [f(u+w*cos(2*pi*i/n),v+y+h*sin(2*pi*i/n),z+a) for i in range(n+1)]
    profile=[(.544,.581,.396,.055),(.694,.537,.352,.037),(1.519,.423,.311,0),(1.968,.384,.279,0),(2.324,.487,.281,-.018),(2.521,.323,.169,-.029),(2.549,.174,.157,-.028)]
    panel([ring(*row) for row in profile],'bronze')
    f.ball(u,v,z+2.765,.234,.239,.337,'bronze',n,10 if art.mid else 5)
    f.ball(u,v-.052,z+3.063,.257,.297,.16,'charred',n,7)
    f.block(u,v-.121,z+3.14,.411,.248,.227,'charred')
    f.ball(u,v+.214,z+2.768,.054,.062,.097,'bronze')
    f.line((u,v+.174,z+2.609),(u,v+.276,z+2.255),.153,'charred',10,.041)
    for s in [-1,1]:
        f.line((u+s*.411,v,z+2.315),(u+s*.482,v+.09,z+1.861),.179,'bronze',n,.224)
        f.line((u+s*.482,v+.083,z+1.881),(u+s*.102,v+.414,z+2.083),.273,'bronze',n,.153)
        f.ball(u+s*.097,v+.414,z+2.127,.096,.102,.127,'bronze',11,6)
        f.line((u+s*.176,v-.073,z+3.101),(u+s*.399,v-.327,z+3.047),.042,'charred',8,.064)
        f.ball(u+s*.219,v+.018,z+2.785,.052,.061,.113,'bronze',8,5)
        if art.mid:
            f.line((u+s*.05,v+.224,z+2.824),(u+s*.146,v+.186,z+2.818),.017,'charred')
            f.line((u+s*.037,v+.219,z+2.871),(u+s*.147,v+.174,z+2.89),.022,'charred')
            f.line((u+s*.216,v+.119,z+2.516),(u-s*.169,v+.244,z+2.134),.032,'brass',6)
            for i in range(4):f.line((u+s*(.046+.096*i),v+.287,z+1.78),(u+s*(.073+.126*i),v+.458-.076*i,z+.636),.027,'bronze',6)
    f.beam((u,v+.458,z+1.945),(u,v+.604,z+2.514),.097,'paper')

def poet():
    f=Facade(0,0)
    z=.687;w=12.713;d=8.91;h=4.772;rise=2.231
    parts,walks=stage(z,-.543,14.251,-4.951,5.732,9.194,4.691,1.642)
    segment('不二祠 · 墙裙、红砖山墙与封檐')
    tiles(f,z,w,d,.356)
    f.block(0,-4.139,z+h*.5,w,.51,h,'plaster')
    parts.append([0,-4.139,w,.512,0,z+h])
    for s in [-1,1]:
        x=6.113*s
        f.block(x,-.554,z+h*.48,.447,7.78,h+.117,'brick')
        f.block(x,-.561,z+.453,.596,7.874,.909,'granite')
        redstone(Facade(s*pi/2,6.341),-s*.543,z+2.743,7.753,3.544)
        parts.append([x,-.554,.518,7.78,0,z+h])
        g=Facade(0,3.127)
        x=s*4.219
        g.block(x,0,z+h*.487,4.253,.366,h,'brick')
        g.block(x,.027,z+.507,4.216,.517,1.015,'lightstone')
        brickwork(g,x,z+2.832,4.086,3.449,[(x,z+2.367,2.211,2.388)],.377)
        g.block(x,.221,z+2.362,2.332,.147,2.577,'lightstone')
        art.lattice(Facade(0,3.478),x,z+2.362,2.024,2.261,4)
        g.block(2.173*s,.053,z+1.973,.28,.528,3.969,'lightstone')
        g.block(2.173*s,.144,z+2.034,.159,.553,3.816,'wood')
        if art.mid:
            for i in range(3):
                u=(1.796-.106*i)*s
                g.block(u,-.156-.519*i,z+1.736,.139,.598,3.455,'cedar')
                g.block(u-.082*s,-.146-.531*i,z+1.874,.053,.452,1.848,'board')
            drum(g,s*2.283,z,.912)
        parts.append([x,3.146,4.361,.788,0,z+h])
        g=Facade(-s*pi/2,-5.823)
        for j in [-1,0,1]:
            u=j*1.676
            g.block(u,.087,z+2.201,1.311,.175,2.403,'cedar')
            g.block(u,.184,z+2.201,1.176,.067,2.221,'paper')
            if art.high:
                for k in range(7):
                    a=u+.46-k*.148
                    bottom=z+1.348+(.321 if k==6 else .017*(k%3))
                    g.line((a,.223,bottom),(a,.224,z+3.02),.013,'ash',4)
    g=Facade(0,-3.791)
    g.block(0,.071,z+2.242,5.636,.196,4.516,'wood')
    g.block(0,.197,z+2.212,5.382,.139,4.177,'board')
    for s in [-1,1]:
        art.lattice(Facade(0,-3.668),s*4.222,z+2.154,2.301,3.695,5)
        g.block(s*1.646,.286,z+2.092,.521,.129,3.111,'ink')
        if art.mid:art.lettering(g,'文章华国温陵甲第破天荒' if s<0 else '事业经邦闽海贤才开气运',s*1.646,.361,z+2.086,.278,2.973,'gold',True)
    art.plaque(Facade(0,-3.486),'不二',0,z+3.942,2.51,.922,'ink','gold')
    scholar(f,0,-2.293,z)
    parts.append([0,-2.282,1.899,1.667,0,z+3.243])
    scholar_desk(f,0,-.852,z,2.815,True)
    parts.append([0,-.839,2.862,.943,0,z+1.236])
    segment('石柱门廊、彩绘梁枋与燕尾脊')
    g=Facade(0,4.013)
    xs=[-5.927,-2.273,2.273,5.927]
    for x in xs:
        art.column(g(x,0,z),h-.34,.184,True)
        parts.append([x,4.013,.437,.439,0,z+h])
        if art.mid:
            art.bracket(g,x,z+h-.588,.603)
            for s in [-1,1]:
                if x*s<0 or abs(x)<3:sparrow(g,x,z+h-.777,s)
    for s in [-1,1]:art.lantern(g,s*3.646,z+h-.689,.686)
    g.block(0,0,z+h-.347,w,.348,.505,'cedar')
    g.block(0,-.974,z+3.996,5.125,.558,.702,'wood')
    art.frieze(g,w-.438,z+h-.434)
    art.plaque(Facade(0,4.342),'不二祠',0,z+h-.911,3.167,1.093,'board','gold')
    timber_grid(f,z,w,d,h,rise,xs)
    gable(w+.464,d+1.232,z+h,rise,.573,False)
    place_plan('xiaoshan-shrine',parts,[[0,0,w,d,0,z+h]],walks)

def sunset():
    f=Facade(0,0)
    z=.413;w=11.056;d=6.478;h=3.464;rise=1.514
    parts,walks=stage(z,-.467,12.179,-3.768,4.783,7.321,4.358,1.329)
    segment('晚晴室 · 青砖、灰墙与三开间老屋')
    tiles(f,z,w,d,.298,'greyrock')
    f.block(0,-3.022,z+h*.49,w,.387,h,'plaster')
    parts.append([0,-3.022,w,.389,0,z+h])
    g=Facade(0,2.497)
    for s in [-1,1]:
        f.block(5.334*s,-.043,z+1.733,.35,6.348,3.475,'plaster')
        f.block(5.337*s,-.043,z+.329,.421,6.372,.672,'granite')
        parts.append([5.334*s,-.043,.402,6.372,0,z+h])
        for x in [1.856,5.211]:
            g.block(s*x,.119,z+h*.492,.239,.456,h,'wood')
            g.block(s*x,.166,z+.276,.336,.491,.541,'lightstone')
        g.block(1.389*s,0,z+1.662,1.112,.217,3.283,'plaster')
        g.block(s*3.659,0,z+1.681,3.275,.294,3.367,'brick')
        g.block(s*3.659,.016,z+.403,3.344,.331,.786,'granite')
        brickwork(g,s*3.641,z+1.981,3.221,2.377,[(s*3.641,z+1.806,1.83,1.568)],.364)
        parts.append([s*3.048,2.521,4.529,.299,0,z+3.37])
        for a in [0,pi]:
            t=Facade(a,2.691 if a==0 else 3.22)
            u=s*3.597;q=z+1.849
            t.block(u,0,q,1.884,.176,1.681,'lightstone')
            t.block(u,.107,q,1.626,.131,1.52,'lake')
            for j in range(5):t.block(u+(j-2)*.412,.207,q,.059,.093,1.581,'wood')
            for j in [-1,0,1]:t.block(u,.201,q+.692*j,1.741,.116,.059,'timber')
            t.block(u,.098,q-.856,2.019,.554,.147,'granite')
        for v,length in [(-1.987,1.934),(1.687,1.585)]:
            f.block(s*1.823,v,z+1.643,.147,length,3.389,'plaster')
            parts.append([s*1.823,v,.169,length,0,z+3.41])
        for v in [-1.011,.867]:f.block(s*1.82,v,z+1.227,.22,.185,2.461,'timber')
        f.block(s*1.826,-.063,z+2.908,.204,2.084,1.024,'wood')
        g.block(s*.867,.044,z+1.283,.164,.379,2.558,'cedar')
        g.block(s*.894,-.426,z+1.172,.118,.844,2.358,'teak')
        if art.mid:
            for k in [0,1]:
                f.block(s*.827,2.041,z+.612+k*1.133,.098,.678,.911,'wood')
            g.ball(s*.811,-.731,z+1.167,.077,.069,.074,'iron')
        for j in range(2):
            u=s*(.991+j*3.691)
            f.block(u,3.069,z+h-.21,.134,.672,.271,'cedar')
    g.block(0,.014,z+2.916,1.991,.462,.973,'plaster')
    g.block(0,.119,z+2.394,2.061,.513,.169,'cedar')
    art.plaque(Facade(0,2.867),'晚晴室',0,z+2.878,1.985,.654,'ink','cream')
    segment('东间 · 木床、草席、布枕和书案')
    f.block(4.527,-1.421,z+.432,1.108,2.317,.157,'wood')
    for s in [-1,1]:
        for t in [-1,1]:f.block(4.527+s*.469,-1.421+t*1.032,z+.243,.134,.149,.481,'timber')
        if art.mid:f.ball(3.671+s*.108,-.534,z+.067,.081,.165,.048,'straw',9,4)
    f.block(4.527,-1.426,z+.541,1.023,2.218,.071,'straw')
    f.ball(4.527,-2.181,z+.659,.397,.223,.123,'quilt',13,6)
    f.block(4.523,-.617,z+.68,.941,.485,.207,'quilt')
    if art.high:
        for i in range(43):f.block(4.518,-1.392+(i-21)*.049,z+.576,1.017,.012,.009,'joint')
    parts.append([4.529,-1.42,1.128,2.339,0,z+.752])
    scholar_desk(f,3.614,1.922,z,1.943)
    parts.append([3.613,1.933,1.979,.691,0,z+.867])
    segment('西间与明间展陈')
    g=Facade(0,-2.786)
    for x in [-4.185,-2.957,0]:
        g.block(x,0,z+1.816,1.131,.121,1.925,'teak')
        g.block(x,.094,z+1.818,1.019,.091,1.789,'paper')
        if x==0:art.lettering(g,'人间爱晚晴',0,.154,z+1.814,.346,1.534,'ink',True)
        elif art.high:
            for i in range(6):g.block(x+(i-2.5)*.118,.142,z+1.817,.041,.012,1.261-.178*(i%2),'greyrock')
    scholar_desk(f,-3.726,-1.861,z,1.994)
    parts.append([-3.722,-1.862,2.061,.638,0,z+.913])
    timber_grid(f,z,w,d,h,rise,[-5.328,-1.833,1.833,5.328])
    gable(w+.348,d+.996,z+h,rise,.347,False)
    place_plan('xiaoshan-room',parts,[[0,0,w,d,0,z+h]],walks)

def pavilion():
    f=Facade(0,0)
    z=.681
    parts,walks=stage(z,-.431,8.433,-4.106,4.11,7.039,3.957,1.468)
    segment('过化亭 · 石柱、雀替、栏凳')
    for a in [0,pi/2,pi,3*pi/2]:
        g=Facade(a,2.484)
        x=2.484
        art.column(g(x,0,z),3.296,.224,True)
        parts.append([g(x,0,0).x,-g(x,0,0).y,.527,.527,0,3.959])
        g.block(0,0,z+3.303,5.496,.386,.414,'granite')
        g.block(0,.018,z+3.535,5.649,.538,.121,'lightstone')
        for s in [-1,1]:
            g.beam((s*2.498,0,z+2.458),(s*1.706,0,z+3.269),.176,'granite')
            if art.mid:
                g.block(s*2.258,0,z+2.914,.318,.206,.38,'paving')
                g.line((s*2.081,-.177,z+2.944),(s*2.081,.179,z+2.944),.141,'lightstone',13)
                rosace(g,s*2.082,.191,z+2.944,.133,'granite')
        if a==0:continue
        g.block(0,0,z+.473,4.734,.442,.146,'lightstone')
        g.block(0,0,z+.937,4.77,.164,.131,'granite')
        for j in range(-2,3):
            g.block(j*.843,0,z+.209,.273,.421,.418,'granite')
            g.block(j*.843,0,z+.707,.133,.136,.377,'granite')
        parts.append([g(0,0,0).x,-g(0,0,0).y,4.793,.453,-a,z+1.017])
    segment('讲学圆座与中央藻井')
    lathe(0,0,[(z,.869),(z+.117,.862),(z+.176,.706),(z+.203,.676),(z+.371,.653),(z+.434,.776),(z+.511,.806),(z+.559,.76)],'granite',32 if art.mid else 12)
    lathe(0,0,[(z+.559,.832),(z+.651,.826),(z+.68,.774)],'lightstone',32 if art.mid else 12)
    parts.append([0,0,1.542,1.548,0,z+.688])
    if art.high:
        for k in range(16):
            a=k*pi/8
            rosace(Facade(a,.682),0,.003,z+.287,.088,'stone')
    art.plaque(Facade(0,2.727),'过化亭',0,z+3.061,2.164,.763,'diabase','paper')
    for j in range(4):
        a=pi/4+j*pi/2
        f.line((3.678*cos(a),3.678*sin(a),z+3.528),(0,0,z+4.688),.135,'wood',8)
    for j in range(3):
        lathe(0,0,[(z+3.997+j*.165,1.457-.308*j),(z+4.149+j*.165,1.426-.308*j)],'cedar' if j!=1 else 'timber',8)
    segment('石构歇山顶 · 素脊与垂脊')
    for k,tone in [('wall','9d9d94'),('tile','86877d'),('ridge','a8a69b'),('roof','81887e'),('timber','848079'),('yellow','b7b7a2'),('jade','8a897b')]:material(k,tone,.901)
    hip(7.327,6.976,z+3.941,1.132,3.866,2.934,.619,0)
    for a in [0,pi]:
        g=Facade(a,0)
        def point(t,s):
            return g(t*1.933,(1-s)*1.467,z+5.073+.939*s+.243*s*t**4)
        panel([[point(2*i/12-1,k) for i in range(13)] for k in [0,.5,1]],'block')
        if art.mid:
            for j in range(20):
                t=j/9.5-1
                tube(point(t,0),point(t,1),.075,'granite',6)
        for s in [-1,1]:
            tube(point(s,0),point(s,1),.111,'lightstone',8)
            p=point(s,1);q=p.copy();q.z-=1.194
            craft.part.add([q,point(s,0),p],[(0,1,2)],'granite')
    for j in range(14):
        a=2*j/14-1;b=a+2/14
        f.line((a*2.037,0,z+6.093+.316*a**4),(b*2.037,0,z+6.093+.316*b**4),.128,'lightstone',8)
    place_plan('xiaoshan-pavilion',parts,[[0,0,6.929,6.897,0,z+4.862]],walks)

def arch():
    f=Facade(0,0);parts=[]
    segment('小山丛竹坊 · 双石柱与夹杆石')
    for s in [-1,1]:
        x=1.498*s
        f.block(x,0,.017,.748,1.797,.681,'block')
        f.block(x,0,.334,.721,1.699,.135,'lightstone')
        f.block(x,0,1.791,.365,.39,3.331,'granite')
        parts.append([x,0,.72,1.755,0,3.592])
        for k in [-1,1]:
            f.block(x,.417*k,.585,.533,.409,.584,'granite')
            f.line((x-.262,.405*k,.891),(x+.262,.405*k,.891),.229,'granite',13)
            if art.mid:
                f.line((x-.286,.404*k,.891),(x+.286,.404*k,.891),.112,'lightstone',13)
                f.block(x,.203*k,1.93,.252,.053,1.402,'stone')
        f.block(x,0,3.239,.446,.45,.095,'lightstone')
        lathe(x,0,[(3.279,.114),(3.343,.147),(3.427,.139),(3.487,.079),(3.565,.107),(3.633,.078),(3.703,.023)],'granite',12)
        f.beam((x,0,1.871),(x-s*.621,0,2.446),.154,'granite')
        f.block(x-s*.231,0,2.227,.347,.167,.235,'lightstone')
        if art.mid:
            for a in (0,pi):
                g=Facade(a,.119)
                for j in range(3):
                    u=(1.287-j*.181)*s;z=2.153+.074*j
                    g.line((u,-.211,z),(u,.036,z),.13-j*.017,'granite',11)
                    for i in range(12):
                        def spiral(i):
                            r=.111*(1-i/13)*(1-.13*j);t=.676*i
                            return (u+s*r*cos(t),.053,z+r*sin(t))
                        g.line(spiral(i),spiral(i+1),.019,'lightstone')
    segment('花岗岩横梁、辉绿岩石额与落款')
    for z,w,d,h in [(2.431,3.733,.448,.228),(3.21,3.763,.49,.206)]:
        f.block(0,0,z,w,d,h,'granite')
        f.block(0,0,z+.109,w-.088,d+.072,.047,'lightstone')
    f.block(0,0,2.83,2.754,.298,.713,'diabase')
    for s in [-1,1]:
        f.block(s*1.269,0,2.831,.112,.341,.687,'granite')
        if art.mid:
            f.block(0,s*.163,2.832,2.26,.041,.532,'basalt')
    art.lettering(f,'竹叢山小',.092,.194,2.838,1.956,.443,'paper')
    if art.high:
        art.lettering(f,'晦翁書',-1.034,.194,2.803,.104,.346,'paper',True)
        g=Facade(pi,.189)
        for i in range(23):
            for j in range(6-(2 if i==22 else 0)):g.block((i-11)*.089,.003,3.006-j*.074,.041,.019,.054,'diabase')
    g=Facade(0,1.071)
    g.block(2.835,0,.046,.959,.731,.389,'granite')
    g.block(2.835,0,.842,.739,.208,1.291,'block')
    g.block(2.835,0,1.531,.879,.326,.129,'stone')
    art.lettering(g,'小山丛竹坊',2.835,.119,.891,.203,1.126,'paper',True)
    parts.append([2.835,1.067,.916,.718,0,1.623])
    place_plan('xiaoshan-arch',parts,[[0,0,2.672,.406,0,3.297]])

def cane(f,x,v,z,h,k):
    phase=rng.random()*6.28
    dx=.378*cos(phase);dy=.518*sin(phase)
    base=.047+h*.00276
    def at(t):return f(x+dx*t*t,v+dy*t*t,z-.369+h*t)
    n=round(h/.509) if art.high else (6 if art.mid else 2)
    color='bamboo' if k%4 else 'knuckle'
    for i in range(n):
        p,q=at(i/n),at((i+1)/n)
        r=base*(1-.63*i/n)
        tube(p,q,r,color,6 if art.mid else 4,r-.62*base/n,caps=False)
        if art.high:tube(q-ez*.033,q+ez*.012,r*1.129,'knuckle',7,r*1.171)
    if not art.mid:
        f.ball(x+dx,v+dy,z+h*.77,.967,.774,h*.25,'shoot' if k%2 else 'tip',5,3)
        return
    for i in range(7 if art.high else 4):
        t=.496+.072*i if art.high else .565+.124*i
        a=i*2.399+phase
        length=(1.748-t)*rng.uniform(.74,1.246)
        p=at(t);r=V((cos(a),sin(a),0));right=V((-sin(a),cos(a),0))
        q=p+length*r+ez*rng.uniform(.331,.798)
        tube(p,q,.021,'knuckle',5,.009)
        for j in range(3 if art.high else 2):
            p0=p.lerp(q,(j+1)/(3 if art.high else 2))
            side=(-1 if (j+i)%2==0 else 1)
            p1=p0+right*side*.379+ez*.117+r*.29
            if art.high:tube(p0,p1,.009,'knuckle',4,.004)
            for b in range(5 if art.high else 3):
                t=1.39-(b*.531 if art.high else b*1.12)
                forward=r*cos(t)+right*sin(t)*side
                normal=(right*cos(t)-r*sin(t)*side)*(.078 if art.high else .147)
                o=p0.lerp(p1,(b+.46)/(5 if art.high else 3))
                end=o+forward*rng.uniform(.36,.686)-ez*rng.uniform(.102,.376)
                mid=o.lerp(end,.45)+ez*.126
                points=[o,mid+normal,mid+ez*.049,end,mid-normal]
                craft.part.add(points,[(0,1,3),(0,3,4)] if not art.high else [(0,1,2),(1,3,2),(2,3,4),(0,2,4)],rng.choice(['tip','shoot','shoot','knuckle']))

def grove():
    # Offsets in the park's local coordinates. Each clump has its own terrain
    # level. The two staggered edges leave a winding route through the grove.
    f=Facade(0,0);parts=[]
    stations=[(13,-18,7.27),(14,-24,7.61),(18,-22,7.41),(26,-24,7.36),(32,-22,7.11),(32,-17,6.81),(34,-12,6.47),(33,-9,6.32),(29,-7,6.28),(19,-7,6.49),(18,-14,6.93),(23,-12,6.7),(26,-14,6.76)]
    for j,(u,v,h) in enumerate(stations):
        if j in (0,5,9):segment('坡地竹径 · '+['亭东','东坡','书院后'][[0,5,9].index(j)])
        x,y,z=u-21.6,v+14.4,h-6.88
        parts.append([x,y,1.698,1.63,0,3.284+z])
        for k in range(5 if art.high else 4 if art.mid else 3):
            a=k*2.4+.771*j
            cane(f,x+.693*sin(a),y+.674*cos(a),z,rng.uniform(4.161,7.543),k+j)
        for k in range(7 if art.mid else 3):
            a=2*pi*k/7+.278*j
            u=x+.838*sin(a);v=y+.789*cos(a)
            f.ball(u,v,z-.058,.423,.401,rng.uniform(.256,.604),'greyrock' if (j+k)%3 else 'granite',8 if art.mid else 5,4)
            if art.high:
                for i in range(5):
                    a=i*1.26
                    f.line((u,v,z+.082),(u+.506*cos(a),v+.484*sin(a),z+.453+.32*cos(2*a)),.078,'shoot',5,.013)
    place_plan('xiaoshan-bamboo',parts,[])
