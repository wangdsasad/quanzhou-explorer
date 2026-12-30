"""Shrines in the northern part of the historic centre. The city god and
the county god are separate places, with distinct ground plans."""
from craft import *
import craft
import ornament as art
from oldtown import colours,brickwork,gable as plain
from residences import drum,redstone,sparrow,brick_relief
from streets import rosace
from halls import gable,hip,lion
from harbours import ringwindow,place_plan
from shaolin import stage

def north_town(name,level):
    colours(level)
    for key,tone in [('lightstone','c8c7b9'),('granite','9b9b8f'),('block','837d73'),('paving','b4ae9d'),('plinth','827d72'),('marble','e5dfcb'),('cedar','76412c'),('plaster','e8dece'),('brick','af5038'),('pave','b85a44'),('burnt','8d341e'),('fired','bd6542'),('paper','e8dfc6'),('shade','33251f'),('joint','d8aa83'),('ash','7a7567'),('diabase','59746c'),('basalt','3d4f4c'),('greyrock','807b72'),('lake','365350'),('woodlit','905239'),('iron','3c4240'),('bluebook','3e5060'),('indigo','21465a'),('yellowclay','e39d39'),('sea','2f6772'),('carving','80968a'),('ceramic','368f76')]:
        material(key,tone,.831,stone=('府城旧砖',tone,391,.36) if art.high and key in ['granite','diabase','brick'] else None)
    key=name[9:]
    if key=='fu':prefecture();return '模范巷泉州府城隍庙'
    if key=='men':county_gate();return '小城隍山门'
    if key=='jingzi':paper_tower();return '白耉庙敬字亭'
    if key=='xian':county();return '晋江县城隍庙'
    if key=='baigou':baigou();return '模范巷白耇庙正殿'
    if key=='baigoumen':baigou_gate();return '白耇庙门厅与天井'
    if key=='jinsu':jinsu();return '北山巷金粟古寺大殿'
    if key=='jinsuqian':jinsu_front();return '金粟古寺前殿'
    if key=='jinsuxia':jinsu_low();return '金粟古寺下殿'
    if key=='jinsudoor':jinsu_entry();return '金粟古寺东南门'
    if key=='beishan':beishan();return '北山宫正殿'
    if key=='well':well();return '北山宫拜亭与井'
    if key=='wenling':wenling();return '温陵书院'
    raise ValueError(key)

def scrollcolumn(g,x,z,h,r,mirror):
    art.column(g(x,0,z),h,r,True)
    if not art.mid:return
    n=57 if art.high else 23
    def point(i):
        a=i*mirror*3.69*pi/n+pi*.42
        return (x+(r+.054)*cos(a),(r+.064)*sin(a),z+h*(.244+.562*i/n))
    for j in range(n):
        u,v,t=point(j)
        g.line(point(j),point(j+1),.036+.047*j/n,'diabase',6)
        if art.high and j%2==0:g.ball(u,v,t,.089,.088,.089,'carving',7,4)
    u,v,t=point(n)
    g.ball(u,v,t,.151,.176,.145,'diabase',12,7)
    for s in [-1,1]:
        g.line((u+.077*s,v,t+.097),(u+.193*s,v-.152,t+.252),.042,'diabase',6,.012)
        g.ball(u+s*.071,v+.129,t+.022,.031,.026,.034,'granite')
    g.ball(u,v+.132,t-.04,.124,.094,.063,'carving',8,4)

def painted_door(g,x,z,w,h):
    g.block(x,.067,z+h*.5,w+.438,.332,h+.347,'granite')
    g.block(x,.221,z+h*.5,w+.199,.247,h+.193,'wood')
    for s in [-1,1]:
        u=x+w*.25*s
        g.block(u,.354,z+h*.5,w*.491,.129,h,'red')
        g.block(u,.429,z+h*.513,w*.404,.05,h*.873,'cinnabar')
        if not art.mid:continue
        for j in range(6):
            for i in range(3):
                g.ball(u+(i-1)*w*.132,.47,z+h*(.161+j*.14),.039,.044,.04,'gold',7,4)
        g.ball(x+s*.223,.468,z+h*.454,.136,.059,.138,'brass',11,6)
        if art.high:
            for k in range(14):
                def handle(j):
                    return (x+s*.224+.115*cos(j*pi/7),.551,z+h*.43+.115*sin(j*pi/7))
                g.line(handle(k),handle(k+1),.023,'bronze')
    g.block(x,.361,z+.099,w+.152,.427,.187,'diabase')

def prefecture():
    # One mapped solid contains the surviving hall and both side rooms.
    f=Facade(0,0)
    segment('府城隍 · 石台、前阶与双翼墙脚')
    f.block(0,0,-.141,22.183,12.684,1.472,'block')
    f.block(0,0,.576,22.259,12.783,.184,'granite')
    f.block(0,0,.682,22.091,12.605,.071,'pave')
    for k in range(6):
        f.block(0,6.416+.262*k,.074-k*.079,5.151+.144*k,.413,1.139-.153*k,'granite')
        if art.mid:f.block(0,6.446+.262*k,.606-k*.156,5.191+.141*k,.381,.077,'lightstone')
    for s in [-1,1]:
        with section_at('东厢' if s>0 else '西厢',8.889*s,.166):
            f.block(0,0,2.797,4.283,11.813,4.338,'brick')
            f.block(0,0,1.081,4.364,11.932,.843,'granite')
            g=Facade(0,5.904)
            painted_door(g,0,.715,1.69,2.686)
            for t in [-1,1]:
                g.block(t*1.833,.011,2.751,.326,.385,4.162,'lightstone')
                g.block(t*1.834,.089,2.812,.192,.288,3.452,'brick')
            art.lattice(g,0,4.149,2.507,.711,6)
            g=Facade(s*pi/2,2.142)
            redstone(g,0,3.109,11.821,3.191)
            for i in [-1,0,1]:
                ringwindow(Facade(s*pi/2,2.262),i*3.467,2.972,.777)
            ringwindow(Facade(pi,5.915),0,2.925,.936)
            gable(4.682,12.779,4.948,1.329,.316,False)
    segment('三开间后殿 · 砖石对看与木门')
    f.block(0,-.09,3.39,13.283,6.427,5.54,'brick')
    f.block(0,-4.822,3.467,13.358,3.074,5.706,'brick')
    f.block(0,-1.62,1.133,13.511,9.53,.903,'granite')
    g=Facade(0,3.124)
    painted_door(g,0,.72,3.229,3.738)
    for s in [-1,1]:
        g.block(s*2.289,.06,3.394,.411,.519,5.423,'stone')
        g.block(s*2.291,.34,3.515,.294,.142,4.167,'diabase')
        drum(g,s*2.126,.73,1.043)
        brick_relief(g,4.539*s,2.014,1.12)
        ringwindow(Facade(0,3.297),4.532*s,4.037,1.009)
        brickwork(g,s*4.538,3.512,4.013,4.021,[(s*4.537,2.146,2.751,1.92),(s*4.537,4.061,2.372,2.278)],.397)
        art.lattice(Facade(pi,6.361),s*4.487,3.241,2.537,2.784,5)
    brickwork(Facade(pi,6.379),0,3.603,13.16,4.141,[(-4.487,3.241,2.766,3.037),(4.487,3.241,2.766,3.037)],.48)
    segment('披檐廊 · 双盘龙柱、雕花雀替')
    g=Facade(0,5.773)
    for x in [-6.133,-2.489,2.489,6.133]:
        if abs(x)<3:scrollcolumn(g,x,.677,4.871,.211,1 if x>0 else -1)
        else:art.column(g(x,0,.679),4.971,.214,True)
        if art.mid:
            art.bracket(g,x,5.436,.83)
            for s in [-1,1]:
                if x*s<0 or abs(x)<3:sparrow(g,x,5.067,s)
        f.block(x,4.317,5.699,.256,3.774,.318,'wood')
    g.block(0,0,5.784,13.48,.517,.486,'wood')
    art.frieze(g,12.613,5.623,.286)
    art.plaque(Facade(0,6.212),'泉州府城隍庙',0,5.093,4.363,1.034,'ink','gold')
    for s in [-1,1]:
        art.lantern(g,s*3.636,5.317,.915)
        art.lantern(g,s*5.016,5.315,.776)
        lion(g,4.995*s,.704,.916,art.high)
    segment('前后两进与落水天井')
    for s in [-1,1]:
        with section_at('后殿屋面' if s<0 else '前殿屋面',0,-s*3.595):
            gable(13.997,6.762,6.082 if s<0 else 5.987,2.13 if s<0 else 1.807,.637,s<0)
    f.block(0,0,6.03,13.357,.744,.148,'greyrock')

def county():
    # The original three lots have two narrow passages. The upper stories and
    # tie beams may extend across them. All low surfaces stop at their edges.
    f=Facade(0,0)
    segment('小城隍 · 大殿石砌台明与门庭')
    f.block(0,0,.161,9.941,14.769,.821,'granite')
    f.block(0,0,.628,9.925,14.795,.139,'lightstone')
    f.block(0,-.722,3.117,9.677,13.204,5.07,'brick')
    f.block(0,-.702,1.173,9.847,13.286,.928,'stone')
    for j in range(3):
        f.block(0,7.513+.273*j,.28-.117*j,5.316+.247*j,.339,.603-.196*j,'granite')
    for s in [-1,1]:
        g=Facade(s*pi/2,4.846)
        redstone(g,-s*.662,3.443,13.121,3.563)
        for j in [-1,0,1]:
            ringwindow(Facade(s*pi/2,4.971),s*(j*4.134-.689),3.133,.859)
        art.lattice(Facade(pi,7.375),s*2.211,3.368,2.608,2.681,4)
    g=Facade(0,5.889)
    painted_door(g,0,.723,3.446,3.581)
    for s in [-1,1]:
        u=3.563*s
        art.lattice(g,u,3.502,1.971,2.517,4)
        brick_relief(g,u,1.673,.751)
        drum(g,s*2.213,.706,1.042)
    segment('五开间前廊 · 通道两侧的檐柱')
    for j in [-1,1]:
        back=j<0
        g=Facade(pi if back else 0,7.047)
        g.block(0,0,5.669,23.772,.515,.749,'wood')
        art.frieze(g,23.576,5.463,.29)
        for s in [-1,1]:
            for u in [2.596,4.58,11.241]:
                x=s*u
                if u>10:continue
                if not back and u<3:scrollcolumn(g,x,.697,4.677,.189,s)
                else:art.column(g(x,0,.682),4.667,.19,True)
                if art.mid:
                    for k in [-1,1]:sparrow(g,x,5.072,k)
                    art.bracket(g,x,5.367,.661)
            if not back:
                art.lantern(g,3.787*s,5.152,.813)
                art.lantern(g,7.483*s,5.152,.776)
    art.plaque(Facade(0,7.521),'晋江县城隍庙',0,4.921,4.021,.969,'ink','gold')
    segment('东西廊屋 · 红墙、花窗与木百叶')
    for s in [-1,1]:
        w,d=(9.758,9.762) if s<0 else (12.159,11.659)
        with section_at('东配殿' if s>0 else '西配殿',15.181*s,0):
            f.block(0,0,.249,w,d,.924,'granite')
            f.block(0,-.548,2.881,w-.208,d-1.163,4.677,'brick')
            f.block(0,-.547,1.132,w-.087,d-1.079,.966,'granite')
            for j in [-1,1]:
                g=Facade(pi if j<0 else 0,d/2-(.05 if j<0 else 1.125))
                for i in [-1,0,1]:
                    x=i*(w-.612)/3
                    if j==1 and i==0:painted_door(g,0,.696,2.006,3.087)
                    elif j>0:ringwindow(g,x,2.978,.931)
                    else:art.lattice(g,x,3.124,2.134,2.35,4)
            for k in [-1,1]:redstone(Facade(k*pi/2,(w-.196)*.5),-.549*k,3.271,d-1.224,3.292)
            g=Facade(0,d*.5-.213)
            for i in range(4):
                x=(i/3-.5)*(w-.729)
                art.column(g(x,0,.703),4.146,.181,True)
                if art.mid:art.bracket(g,x,4.701,.517)
            art.frieze(g,w,4.771,.082)
            gable(w+.628,d+.848,5.129,1.753,.426,False)
    segment('重檐歇山 · 下檐和五间鼓座')
    f.block(0,0,6.29,23.167,13.955,1.034,'timber')
    hip(25.019,16.466,6.125,1.57,20.627,11.657,.704,0)
    f.block(0,0,8.011,20.682,11.796,1.961,'board')
    for i in range(4):
        u,d,n=(20.519,5.923,5) if not i%2 else (11.721,10.359,3)
        g=Facade(i*pi/2,d)
        for j in range(n):
            x=u*((j+.5)/n-.5)
            if art.mid:art.lattice(g,x,8.338,u/n-.539,1.209,5)
            else:g.block(x,.068,8.319,u/n-.429,.181,1.181,'wood')
        for j in range(n+1):
            x=u*(j/n-.5)
            g.block(x,0,8.473,.347,.438,1.801,'cinnabar')
            if art.mid:art.bracket(g,x,8.941,.749)
        art.frieze(g,u,9.171,.31)
    hip(23.608,14.499,9.512,2.006,14.172,7.996,.911,1.542)

def county_gate():
    # The central game lot has no pass-through. Both side lanes stay open.
    f=Facade(0,0)
    segment('小城隍山门 · 前后石台、条石墙裙')
    f.block(0,0,.241,13.511,13.091,.847,'granite')
    f.block(0,0,.695,13.538,13.114,.135,'lightstone')
    f.block(0,0,2.893,13.309,10.248,4.643,'brick')
    f.block(0,0,1.083,13.422,10.283,.832,'granite')
    for s in [-1,1]:
        a=s*pi*.5
        f.block(6.557*s,.1,2.861,.371,12.801,4.682,'brick')
        redstone(Facade(a,6.744),s*.093,3.053,12.709,3.486)
        for j in [-1,0,1]:ringwindow(Facade(a,6.839),j*3.715,2.762,.757)
        with section_at('门房瓦顶'+str(s),4.721*s,0):gable(4.573,13.581,5.044,1.563,.316,False)
    segment('门额、石窗和门枕')
    for a in (0,pi):
        g=Facade(a,5.172)
        painted_door(g,0,.756,3.233,3.351)
        for s in (-1,1):
            x=s*4.497
            ringwindow(g,x,3.567,.922)
            brick_relief(g,x,1.957,1.049)
            g.block(2.285*s,0,2.761,.47,1.916,4.167,'brick')
            g.block(2.283*s,.989,2.761,.547,.112,4.083,'granite')
            g.block(2.287*s,1.073,2.784,.378,.112,3.773,'diabase')
            drum(g,s*1.931,.733,.886)
            art.column(g(6.039*s,.902,.721),3.842,.187,True)
            art.bracket(g,s*6.031,4.472,.477)
            art.lantern(Facade(a,6.267),s*3.342,4.667,.749)
        g.block(0,.266,4.852,5.01,1.624,.512,'timber')
        art.frieze(Facade(a,6.231),12.862,4.744)
        if a==0:art.plaque(Facade(0,6.469),'小城隍',0,4.122,2.83,.91,'board','gold')
    segment('中路高脊与琉璃花饰')
    f.block(0,0,5.266,4.682,12.372,1.357,'board')
    for s in [-1,1]:
        g=Facade(pi if s<0 else 0,6.207)
        for k in range(-2,3):
            g.block(k*.837,0,5.457,.739,.141,.743,'lake')
            if art.mid:rosace(g,k*.837,.149,5.487,.287,'gold')
    gable(5.96,13.806,5.877,1.94,.538,True)

def white_effigy(f,x,v,z):
    segment('堂内白色泥塑 · 立耳与收口长吻')
    f.block(x,v,z+.175,1.581,1.657,.354,'wood')
    f.block(x,v,z+.378,1.762,1.783,.096,'gold')
    f.block(x,v,z+.477,1.724,1.766,.117,'board')
    def at(u,y,h):return (u+x,v+y,h+z)
    n=16 if art.high else 9 if art.mid else 6
    for u,y,h,w,d,t in [(0,-.104,.902,.351,.433,.397),(0,.031,1.189,.302,.352,.453),(0,.167,1.488,.243,.252,.307),(0,.216,1.709,.239,.279,.265),(0,.448,1.648,.14,.208,.101)]:
        f.ball(*at(u,y,h),w,d,t,'marble',n,n//2+1)
    f.ball(*at(0,.632,1.672),.076,.061,.053,'ink',9,4)
    for s in [-1,1]:
        f.ball(*at(.257*s,-.199,.768),.199,.272,.26,'marble',n,n//2+1)
        f.line(at(.193*s,.23,1.207),at(.183*s,.357,.6),.11,'marble',10,.07)
        f.ball(*at(.183*s,.433,.597),.097,.155,.077,'marble',10,5)
        f.line(at(.139*s,.195,1.861),at(.21*s,.056,2.12),.116,'marble',9,.009)
        f.ball(*at(.127*s,.432,1.788),.039,.032,.043,'ink',9,4)
        if art.mid:
            f.line(at(.146*s,.278,1.871),at(.209*s,.084,2.079),.033,'oyster',8,.006)
            f.line(at(.059*s,.592,1.583),at(.136*s,.415,1.592),.008,'grey')
            for j in [-1,1]:f.line(at(.188*s+j*.035,.573,.593),at(.188*s+j*.035,.547,.628),.005,'ash')
    last=at(.217,-.197,.774)
    for i in range(15):
        a=i*.341
        p=at(.251+.217*sin(a),-.438-.14*sin(a),.984-.249*cos(a))
        f.line(last,p,.083-.0032*i,'marble',7)
        last=p
    f.line(at(0,.089,1.296),at(0,.111,1.383),.312,'red',16,.284)
    f.ball(*at(0,.397,1.291),.049,.043,.066,'brass')

def baigou():
    from bamboohill import tiles,timber_grid
    f=Facade(0,0)
    z=.502;h=5.338;w=16.871;d=11.513
    parts=[];walks=[[0,-5.887,6.283,17.041,z,z]]
    segment('白耇庙 · 后殿红砖地坪与石脚')
    f.block(0,.196,.066,17.067,12.15,.747,'granite')
    f.block(0,.183,.379,17.199,12.213,.17,'lightstone')
    tiles(f,z,16.94,11.748,.384)
    f.block(0,6.055,z-.053,16.97,.461,.093,'granite')
    f.block(0,-5.49,z+h*.5,w,.506,h,'plaster')
    parts.append([0,-5.483,w,.511,0,z+h])
    for s in [-1,1]:
        u=8.196*s
        f.block(u,-.314,z+h*.492,.449,10.93,h,'brick')
        f.block(u,-.314,z+.64,.521,10.948,1.284,'granite')
        redstone(Facade(s*pi/2,8.438),s*-.314,z+3.174,10.887,3.726)
        for j in [-1,1]:ringwindow(Facade(s*pi/2,8.56),j*2.923,z+2.835,1.106)
        parts.append([u,-.317,.489,10.928,0,z+h])
        g=Facade(-s*pi/2,-7.963)
        for j in [-1,0,1]:
            x=3.046*j
            g.block(x,.077,z+2.576,2.926,.169,4.186,'wood')
            art.lattice(Facade(-s*pi/2,-7.786),x,z+2.566,2.569,3.611,5)
            art.lantern(Facade(-s*pi/2,-7.218),x,z+h-.743,.732)
        art.lattice(Facade(pi,5.791),4.926*s,z+2.701,3.59,3.126,6)
    segment('庙中神龛 · 斗拱、挂屏、木雕供桌')
    f.block(0,-3.391,z+.465,12.759,3.371,.967,'board')
    f.block(0,-3.483,z+1.018,12.886,3.703,.164,'cedar')
    parts.append([0,-3.382,12.897,3.582,0,z+4.843])
    g=Facade(0,-4.971)
    for j in range(-1,2):
        u=j*4.162
        g.block(u,0,z+2.912,4.041,.467,4.257,'wood')
        g.block(u,.317,z+2.847,3.719,.329,3.919,'board')
        if art.mid:
            for i in range(24):
                a=i*pi/12
                g.line((u+.812*cos(a),.493,z+3.42+.812*sin(a)),(u+1.284*cos(a),.493,z+3.42+1.284*sin(a)),.026,'brass',5)
            rosace(g,u,.552,z+3.42,.791,'gold')
        for s in [-1,1]:
            x=u+s*1.781
            scrollcolumn(Facade(0,-1.934),x,z+1.031,3.379,.139,s)
            if art.mid:art.bracket(Facade(0,-1.934),x,z+4.337,.554)
        if j:
            for i in range(3):
                x=u+(i-1)*.647
                f.block(x,-3.211,z+1.213,.483,.753,.326,'gold')
                f.block(x,-3.216,z+1.852,.39,.347,1.073,'board')
                f.ball(x,-3.223,z+2.382,.236,.18,.181,'brass',9,5)
                f.block(x,-3.022,z+1.931,.249,.058,.651,'brass')
        for k in range(3):
            f.block(u,-2.992,z+4.362+.163*k,4.324+.256*k,2.212+.371*k,.204,['red','timber','brass'][k])
    white_effigy(f,0,-3.064,z+1.099)
    f.block(0,-.594,z+1.036,5.307,1.132,.163,'timber')
    f.block(0,-.594,z+.743,5.119,.927,.525,'red')
    for s in [-1,1]:
        for k in [-1,1]:f.block(s*2.389,-.614+k*.397,z+.492,.147,.157,1.063,'wood')
        for i in [1,2]:rosace(Facade(0,-.086),s*i*.929,.046,z+.761,.201,'brass')
        f.line((s*1.732,-.491,z+1.13),(s*1.732,-.491,z+1.914),.087,'cinnabar',10)
        f.line((s*1.732,-.491,z+1.132),(s*1.732,-.491,z+1.381),.171,'bronze',11,.123)
    parts.append([0,-.646,5.313,1.18,0,z+1.377])
    g=Facade(0,5.194)
    xs=[-7.783,-4.961,-2.308,2.308,4.961,7.783]
    for x in xs:
        scrollcolumn(g,x,z,h-.366,.192,1 if x>0 else -1)
        parts.append([x,5.179,.491,.491,0,z+h])
        if art.mid:
            art.bracket(g,x,z+h-.58,.733)
            for s in [-1,1]:
                if abs(x)<7 or s*x<0:sparrow(g,x,z+h-.813,s)
    g.block(0,0,z+h-.372,w,.486,.536,'wood')
    art.frieze(g,w,z+h-.427,.282)
    art.plaque(Facade(0,5.666),'白耇古庙',0,z+h-.994,3.812,.982,'board','gold')
    for s in [-1,1]:art.lantern(g,s*3.683,z+h-.842,.834)
    timber_grid(f,z,w,d,h,2.527,xs)
    gable(w+.68,12.283,z+h,2.527,.67,True)
    place_plan('beicheng-baigou',parts,[[0,0,w,d,0,h+z]],walks)

def baigou_gate():
    from harbours import frontgate
    f=Facade(0,0);z=.502
    parts,walks=stage(z,-.031,17.08,-6.861,4.327,5.936,4.95,.925,False)
    segment('门厅与天井地坪')
    f.block(0,-5.109,z-.063,12.509,3.316,.11,'pave')
    if art.high:
        for j in range(11):f.block(0,-3.577-.314*j,z-.004,12.5,.019,.014,'joint')
        for i in range(-19,20):f.block(i*.319,-5.106,z-.004,.015,3.292,.016,'joint')
    with section_at('入巷门厅',0,0,z):
        frontgate(16.77,6.94,4.575,'白耇庙')
        for s in [-1,1]:
            drum(Facade(0,3.154),s*1.976,0,.784)
            redstone(Facade(s*pi/2,8.394),0,2.524,6.524,3.214)
            brick_relief(Facade(0,2.513),s*6.754,3.483,.654)
            for j in range(2):
                g=Facade(s*pi/2,-1.548)
                g.block(s*(1.113-j*2.178),.071,2.073,1.805,.185,3.283,'board')
                art.lattice(g,s*(1.108-j*2.178),2.103,1.596,2.933,4)
    segment('短廊、侧墙、梁头与红灯')
    for s in [-1,1]:
        parts.append([s*4.968,0,6.773,6.923,0,z+4.749])
        f.block(s*8.162,-5.083,2.531,.389,3.496,4.424,'brick')
        f.block(s*8.169,-5.083,.862,.461,3.482,.93,'granite')
        parts.append([s*8.162,-5.088,.437,3.512,0,4.719])
        for j in [-6.457,-3.931]:
            art.column(f(s*5.49,j,z),3.816,.173,True)
            parts.append([s*5.49,j,.439,.429,0,4.84])
        g=Facade(-s*pi/2,-5.434)
        g.block(s*5.176,0,4.421,4.008,.412,.341,'timber')
        art.lantern(g,5.076*s,4.297,.563)
        with section_at('东侧短廊' if s>0 else '西侧短廊',s*6.797,5.131,0,pi/2):
            plain(3.683,3.449,4.637,.773,'ridge','roof','tile')
    place_plan('beicheng-baigoumen',parts,[[0,0,3.161,6.929,0,5.08],[-6.79,-5.191,3.212,3.447,0,4.951],[6.79,-5.191,3.212,3.447,0,4.951]],walks,[275.708,-605.143])

def legend(g,elephant):
    # Original bas-relief composed from motifs recorded on the two panels,
    # not a facsimile of the stones.
    g.block(0,.049,1.82,1.513,.181,1.242,'granite')
    g.block(0,.157,1.822,1.348,.084,1.067,'diabase')
    if not art.mid:return
    for s in [-1,1]:
        g.block(0,.184,1.825+.553*s,1.454,.123,.078,'lightstone')
        g.block(.683*s,.181,1.821,.062,.102,1.132,'lightstone')
    g.ball(-.278,.212,1.863,.304,.12,.177,'carving',16,7)
    g.ball(-.061,.272,1.969,.162,.108,.156,'granite',12,7)
    for x in [-.503,-.416,-.191,-.112]:
        g.line((x,.214,1.831),(x,.226,1.471),.055,'carving',8,.041)
        g.ball(x,.242,1.466,.061,.055,.035,'lightstone')
    g.ball(.018,.371,2.003,.018,.023,.019,'basalt')
    g.line((-.513,.229,1.927),(-.592,.243,1.661),.022,'granite',6)
    g.line((.32,.213,1.555),(.32,.329,1.555),.136,'lightstone',16)
    g.line((.32,.324,1.555),(.32,.351,1.555),.067,'diabase',14)
    g.block(.34,.24,1.412,.552,.123,.072,'granite')
    g.block(.442,.263,1.761,.367,.157,.067,'stone')
    g.block(.464,.237,1.855,.176,.139,.157,'carving')
    g.ball(.464,.232,1.929,.09,.084,.092,'carving',9,5)
    if elephant:
        g.ball(-.149,.39,1.964,.086,.03,.151,'lightstone',12,6)
        pts=[(.046,.331,1.981),(.115,.341,1.904),(.124,.349,1.754),(.172,.354,1.697),(.221,.35,1.766)]
        for i,(p,q) in enumerate(zip(pts,pts[1:])):g.line(p,q,.065-i*.011,'granite',8,.054-i*.011)
        g.line((.062,.398,1.919),(.189,.401,1.968),.027,'marble',7,.006)
        g.ball(.294,.258,2.158,.057,.067,.071,'lightstone',9,5)
        for k in range(8):
            a=k*pi/4
            g.line((.294,.26,2.159),(.294+.157*cos(a),.281,2.154+.123*sin(a)),.013,'stone')
    else:
        for s in [-1,1]:g.line((-.051+.077*s,.315,2.036),(-.058+.155*s,.296,2.192),.039,'lightstone',7,.007)
        g.ball(.211,.248,2.154,.067,.078,.078,'stone',10,5)
        g.line((.212,.237,2.107),(.211,.253,1.871),.059,'lightstone',8,.107)
        for s in [-1,1]:g.line((.21,.268,2.081),(.209+s*.103,.329,1.977),.026,'stone',7)

def paper_tower():
    segment('敬字亭 · 石须弥座与红砖炉身')
    f=Facade(0,0)
    for w,z,h,m in [(2.643,.045,.414,'granite'),(2.466,.298,.156,'lightstone'),(2.207,.497,.286,'block'),(2.414,.689,.164,'granite'),(2.084,1.892,2.277,'brick'),(2.331,3.091,.197,'lightstone'),(2.488,3.262,.182,'brick'),(2.787,3.399,.149,'burnt')]:
        f.block(0,0,z,w,w,h,m)
    for i in range(4):
        g=Facade(i*pi/2,1.046)
        brickwork(g,0,1.871,2.038,2.199,(),.328)
        g.block(.958,.043,1.903,.149,.146,2.202,'lightstone')
        if i==0:
            g.block(0,.076,1.878,1.182,.148,1.437,'granite')
            g.block(0,.177,1.787,.922,.093,1.176,'shade')
            g.block(0,.259,1.189,1.117,.529,.106,'lightstone')
            for j in range(9):g.block((j-4)*.096,.278,1.599,.034,.046,.792,'iron')
            g.block(0,.278,1.832,.966,.049,.058,'iron')
            art.plaque(Facade(0,1.191),'敬字亭',0,2.762,1.239,.421,'diabase','paper')
        elif i==2:ringwindow(g,0,1.936,.651)
        else:legend(g,i==1)
        if art.mid:
            for j in range(8):g.block((j-3.5)*.308,.16,3.164,.164,.412,.177,'brick')
    segment('四角攒尖顶 · 垂脊、滴水和葫芦刹')
    hip(3.672,3.672,3.61,1.698,.219,.219,.463,0)
    lathe(0,0,[(5.276,.27),(5.479,.258),(5.521,.169),(5.719,.218),(5.861,.093),(6.073,.018)],'lightstone',16 if art.mid else 8)
    place_plan('beicheng-jingzi',[[0,0,2.623,2.624,0,5.529]],[])

# The three halls, entrance, neighbouring temple and well share the upper
# hall datum in metres. This avoids discontinuities at the covered thresholds.
jin_anchor=[-203.473,-956.888]

def tablets(g,x,z,tall,words):
    art.column(g(x,0,z),tall,.197,True,True)
    g.block(x,.172,z+tall*.5,.339,.113,tall-.826,'lightstone')
    g.block(x,.231,z+tall*.5,.261,.019,tall-1.011,'granite')
    art.lettering(g,words,x,.253,z+tall*.5,.241,tall-1.343,'ink',True)

def hallfloor(f,z,w,a,b,parts,walks):
    v=(a+b)/2
    f.block(0,v,z-.481,w-.041,b-a,.893,'granite')
    f.block(0,v,z-.112,w,b-a,.216,'lightstone')
    f.block(0,v,z-.032,w-.327,b-a-.113,.067,'pave')
    if art.high:
        n=round(w/.356);m=round((b-a)/.356)
        for k in range(1,n):f.block(w*(k/n-.5),v,z+.002,.013,b-a-.121,.011,'joint')
        for k in range(1,m):f.block(0,a+(b-a)*k/m,z+.001,w-.331,.011,.011,'joint')
    walks.append([0,a-.013,b+.012,w-.041,z,z])

def link(f,w,v,end,z,lo,n,walks):
    for i in range(n):
        r=z-(z-lo)*(i+.507)/n
        y=v+(end-v)*(i+.499)/n
        f.block(0,y,r-.266,w,(end-v)/n+.026,.529,'granite')
        if art.mid:f.block(0,y+.013,r-.014,w+.048,(end-v)/n+.038,.062,'lightstone')
    walks.append([0,v-.011,end+.019,w,z,lo])

def gilt_lotus(g,x,z,s):
    # Gilded seated figure for a game altar. All drapery stays inside the niche.
    n=18 if art.high else 10 if art.mid else 6
    def p(u,v,h):return (x+u*s,v*s,z+h*s)
    def ball(u,v,h,a,b,c,m='gold'):
        g.ball(*p(u,v,h),a*s,b*s,c*s,m,n,n//2+1)
    g.line(p(0,-.438,1.79),p(0,-.316,1.79),s*.937,'brass',n*2)
    g.line(p(0,-.314,1.79),p(0,-.274,1.79),s*.863,'red',n*2)
    g.line(p(0,-.274,1.89),p(0,-.211,1.89),s*.654,'brass',n*2)
    ball(0,0,.265,.881,.71,.224,'brass')
    ball(0,0,.672,.762,.531,.314)
    ball(0,0,1.196,.458,.314,.689,'yellowclay')
    ball(0,-.01,1.974,.309,.289,.379)
    ball(0,-.044,2.213,.332,.303,.231,'bronze')
    ball(0,-.067,2.401,.143,.139,.146,'bronze')
    for k in [-1,1]:
        ball(k*.291,.004,1.908,.057,.112,.157)
        g.line(p(.374*k,0,1.563),p(.56*k,.163,1.001),.176*s,'gold',n,.129*s)
        g.line(p(.56*k,.163,1.001),p(.081*k,.423,.849),.152*s,'gold',n,.082*s)
        ball(.097*k,.438,.867,.139,.114,.069)
        if art.mid:g.line(p(.047*k,.281,1.979),p(.174*k,.248,1.965),.014*s,'burnt',6)
    if not art.mid:return
    ball(0,.283,1.921,.056,.052,.087)
    ball(0,.297,2.085,.025,.016,.025,'red')
    for j in range(12):
        a=j*pi/11
        ball(.813*cos(a),.647*sin(a),.306,.107,.079,.169)
    if art.high:
        for j in range(29):
            a=j*pi/28
            ball(.85*cos(a),-.222,1.791+.85*sin(a),.037,.04,.046)
        for i in range(4):
            q=1.257+.083*i
            g.line(p(-.318,.184,q+.162),p(.246,.276,q-.208),.023*s,'gold')

def jinsu():
    from bamboohill import timber_grid
    f=Facade(0,0);parts=[];walks=[]
    w=14.461;d=8.481;h=5.03;z=.558
    segment('金粟古寺大殿 · 青石台基与三开间')
    hallfloor(f,z,14.887,-4.5,5.333,parts,walks)
    link(f,5.411,5.324,6.339,z,.211,2,walks)
    f.block(0,-3.938,z+h*.499,w,.472,h,'plaster')
    parts.append([0,-3.931,w,.477,0,z+h])
    for s in [-1,1]:
        x=s*7.013
        f.block(x,.016,z+h*.5,.431,8.426,h,'brick')
        f.block(x,.411,z+.506,.513,9.227,1.025,'granite')
        parts.append([x,.472,.49,9.331,0,z+h])
        redstone(Facade(s*pi/2,7.237),s*.004,z+2.89,8.293,3.464)
        for j in [-1,1]:ringwindow(Facade(s*pi/2,7.364),j*1.83,z+2.773,.862)
        g=Facade(-s*pi/2,-6.769)
        for i in [-1,0,1]:
            g.block(i*2.436,0,z+2.242,2.333,.153,3.761,'timber')
            art.lattice(g,i*2.436,z+2.23,2.061,3.513,5)
        art.lattice(Facade(pi,4.217),s*4.763,z+2.683,2.641,2.81,4)
        for j in range(3):
            u=s*(6.314-j*.598)
            g=Facade(0,3.118)
            g.block(u,0,z+1.952,.571,.18,3.811,'board')
            art.lattice(g,u,z+2.478,.486,2.204,2)
        parts.append([s*5.797,3.104,1.837,.204,0,z+h])
    segment('莲座、背光与三龛')
    f.block(0,-2.463,z+.57,11.468,2.294,1.151,'board')
    f.block(0,-2.431,z+1.164,11.629,2.493,.119,'brass')
    parts.append([0,-2.417,11.609,2.505,0,z+4.644])
    g=Facade(0,-3.457)
    for i in [-1,0,1]:
        u=i*3.768
        g.block(u,.034,z+2.788,3.686,.369,4.263,'red')
        g.block(u,.242,z+2.754,3.481,.243,3.627,'board')
        gilt_lotus(Facade(0,-2.423),u,z+1.179,1.029 if i else 1.258)
        for s in [-1,1]:
            x=u+s*1.625
            art.column(f(x,-1.441,z+1.163),3.426,.123,False)
            if art.mid:
                art.bracket(Facade(0,-1.458),x,z+4.499,.442)
                for j in range(7):f.ball(x,-1.281,z+1.467+j*.379,.05,.067,.056,'gold')
        f.block(u,-2.112,z+4.61,3.813,1.994,.237,'timber')
        f.block(u,-2.127,z+4.792,3.944,2.081,.098,'brass')
    f.block(0,-.512,z+1.089,4.583,.951,.134,'wood')
    f.block(0,-.514,z+.712,4.336,.724,.691,'red')
    parts.append([0,-.52,4.601,.976,0,z+1.127])
    for s in [-1,1]:
        for x in [.696,1.472]:
            f.block(s*x,-.413,z+.182,.161,.478,.397,'teak')
            rosace(Facade(0,-.119),s*x,.01,z+.743,.201,'gold')
        f.line((s*1.687,-.523,z+1.158),(s*1.687,-.523,z+1.841),.087,'cinnabar',12)
    segment('金粟古寺石柱楹联、柱头与瓦口')
    g=Facade(0,3.864);xs=[-6.661,-2.484,2.484,6.661]
    for x in xs:
        if abs(x)<4:tablets(g,x,z,h-.287,'北山环翠安心地' if x>0 else '金粟无言树法幢')
        else:art.column(g(x,0,z),h-.337,.219,True)
        parts.append([x,3.864,.497,.482,0,z+h])
        if art.mid:
            art.bracket(g,x,z+h-.528,.651)
            for s in [-1,1]:
                if x*s<0 or abs(x)<4:sparrow(g,x,z+h-.763,s)
    g.block(0,0,z+h-.476,w,.442,.494,'wood')
    art.frieze(g,w-.166,z+h-.459,.26)
    art.plaque(Facade(0,4.361),'金粟古寺',0,z+h-.894,3.527,1.039,'ink','gold')
    for s in [-1,1]:art.lantern(g,s*3.948,z+h-.72,.787)
    timber_grid(f,z,w,d,h,2.245,xs)
    gable(w+.562,d+1.133,z+h,2.245,.653,True)
    place_plan('beicheng-jinsu',parts,[[0,0,w,d,0,z+h]],walks,jin_anchor)

def jinsu_front():
    from bamboohill import timber_grid
    f=Facade(0,0);parts=[];walks=[];z=.211;w=14.453;d=7.369;h=4.443
    hallfloor(f,z,14.873,-4.183,4.436,parts,walks)
    link(f,5.394,4.425,5.553,z,-.131,2,walks)
    segment('牵手规 · 两落相连的山墙与石阶')
    for s in [-1,1]:
        x=s*7.014
        f.block(x,-1.454,z+2.097,.441,10.815,4.188,'brick')
        f.block(x,-1.463,z+.49,.537,10.808,.973,'granite')
        f.block(x,-1.462,z-.522,.502,10.849,1.063,'granite')
        for i in range(8):
            v=-6.883+(i+.5)*.431
            y=z+h+.312+.396*cos(pi*i/7)
            f.block(x,v,y-.343,.44,.458,1.217,'brick')
            f.block(x,v,y+.292,.553,.524,.146,'tile')
        parts.append([x,-1.453,.526,10.827,0,z+h])
        redstone(Facade(s*pi/2,7.239),-s*1.452,z+2.55,10.806,2.994)
        for i in range(3):ringwindow(Facade(s*pi/2,7.377),s*(1.933-3.236*i),z+2.624,.705)
        f.block(s*4.753,0,z+.245,3.966,6.342,.497,'granite')
        parts.append([s*4.733,0,4.017,6.418,0,z+h])
        with section_at('东龛' if s>0 else '西龛',s*5.244,0,0,-s*pi/2):
            g=Facade(0,0)
            g.block(0,-.915,z+2.084,5.949,.467,3.479,'wood')
            g.block(0,.121,z+.703,5.209,1.735,.489,'board')
            g.block(0,.128,z+.991,5.326,1.892,.128,'brass')
            for j in range(-1,2):
                g.block(j*1.649,-.641,z+2.213,1.576,.235,2.614,'cinnabar')
                gilt_lotus(g,j*1.649,z+1.06,.763)
            for k in [-1,1]:
                art.column(g(k*2.742,.723,z+.476),3.109,.146,False)
                art.lantern(Facade(0,1.378),1.683*k,z+3.596,.497)
            art.frieze(Facade(0,.996),5.708,z+3.611)
    segment('前殿穿廊 · 两侧木窗与书联')
    xs=[-6.634,-2.461,2.461,6.634]
    for a in (0,pi):
        g=Facade(a,3.268)
        for s in [-1,1]:
            x=4.452*s
            g.block(x,0,z+.587,3.907,.393,1.124,'brick')
            art.lattice(g,x,z+2.293,3.739,2.497,7)
            g.block(x,0,z+3.833,4.821,.281,.584,'wood')
        for x in xs:
            if a==0 and abs(x)<4:tablets(g,x,z,h-.212,'戒是无上菩提本' if x>0 else '佛为人间智慧灯')
            else:art.column(g(x,0,z),h-.287,.193,True)
            if art.mid:art.bracket(g,x,z+h-.526,.584)
            parts.append([x,3.268*cos(a),.462,.477,0,z+h])
        g.block(0,0,z+h-.296,w,.342,.428,'wood')
        art.frieze(g,w-.127,z+h-.609,.193)
        for i in [-1,1]:art.lantern(g,i*1.688,z+h-.809,.726)
    timber_grid(f,z,w,d,h,1.941,xs)
    gable(w+.493,d+.924,z+h,1.941,.536,False)
    place_plan('beicheng-jinsuqian',parts,[[0,0,w,d,0,z+h]],walks,jin_anchor)

def jinsu_low():
    from bamboohill import timber_grid
    f=Facade(0,0);parts=[];walks=[];z=-.131;w=13.266;d=6.426;h=4.047
    segment('下殿 · 青石长阶与赤砖廊地')
    hallfloor(f,z,13.959,-4.659,3.722,parts,walks)
    link(f,4.731,3.711,5.256,z,-.639,3,walks)
    for s in [-1,1]:
        x=s*4.493
        f.block(x,-.221,z+h*.49,4.202,5.593,h,'brick')
        f.block(x,-.176,z+.461,4.314,5.66,.922,'granite')
        parts.append([x,-.179,4.263,5.674,0,z+h])
        g=Facade(s*pi/2,6.594)
        redstone(g,-.221*s,z+2.324,5.574,2.676)
        ringwindow(Facade(s*pi/2,6.718),0,z+2.293,.698)
        g=Facade(-s*pi/2,-2.37)
        g.block(.224*s,0,z+2.087,5.552,.162,3.953,'wood')
        for j in [-1,0,1]:
            a=j*1.761+s*.221
            g.block(a,.101,z+2.01,1.677,.141,2.963,'red')
            art.lattice(Facade(-s*pi/2,-2.193),a,z+2.084,1.574,2.66,4)
        art.lattice(Facade(pi,3.039),x,z+2.252,3.473,2.391,6)
        g=Facade(0,2.587)
        ringwindow(g,x,z+2.283,1.011)
        brick_relief(g,x,z+.892,.611)
        for k in [-1,1]:
            ring=g(x+k*1.682,.043,z)
            art.column(ring,3.554,.126,True)
            g.block(x+k*1.407,.003,z+2.177,.147,.157,1.973,'timber')
    segment('门屏、楹联、木鱼与悬钟')
    xs=[-6.276,-2.192,2.192,6.276]
    for a,r in [(0,3.032),(pi,3.039)]:
        g=Facade(a,r)
        for x in xs:
            if a==0 and abs(x)<3:tablets(g,x,z,h-.247,'一池荷花衣无尽' if x>0 else '几处松花食有余')
            else:art.column(g(x,0,z),h-.276,.175,True)
            if art.mid:art.bracket(g,x,z+h-.521,.482)
            parts.append([x,r*cos(a),.429,.474,0,z+h])
        g.block(0,0,z+h-.272,w,.38,.404,'wood')
        art.frieze(g,w-.198,z+h-.476,.246)
        for s in [-1,1]:art.lantern(g,s*3.135,z+h-.724,.698)
    for s in [-1,1]:
        for i in range(2):
            x=s*(1.845-.113*i)
            f.block(x,2.223-i*.627,z+1.457,.143,.744,2.954,'red')
            if art.mid:
                for j in range(4):
                    for k in range(2):
                        f.ball(x-.079*s,2.042-i*.627+k*.338,z+.421+.711*j,.021,.038,.041,'brass')
        parts.append([1.797*s,1.924,.267,1.441,0,z+3.087])
        f.line((s*1.765,-1.292,z+3.668),(s*1.765,-1.292,z+2.84),.033,'bronze')
    lathe(1.765,1.292,[(z+2.201,.343),(z+2.292,.352),(z+2.38,.273),(z+2.767,.214),(z+2.852,.157),(z+2.903,.071)],'bronze',18)
    f.ball(-1.765,-1.292,z+2.558,.328,.29,.364,'wood',12,7)
    if art.mid:f.line((-2.055,-1.218,z+2.393),(-1.512,-1.164,z+2.396),.061,'shade')
    timber_grid(f,z,w,d,h,1.674,xs)
    gable(w+.572,d+.924,z+h,1.674,.433,False)
    place_plan('beicheng-jinsuxia',parts,[[0,0,w,d,0,h+z]],walks,jin_anchor)

def jinsu_entry():
    f=Facade(0,0);parts=[];walks=[]
    z=-.417;h=3.997
    segment('金粟寺 · 东南角门与两侧门楼')
    hallfloor(f,z,6.213,-1.916,1.913,parts,walks)
    link(f,3.935,1.906,2.707,z,-.618,2,walks)
    for s in [-1,1]:
        u=2.278*s
        f.block(u,0,z+1.923,1.576,3.395,3.943,'brick')
        f.block(u,0,z+.441,1.647,3.491,.873,'granite')
        parts.append([u,0,1.605,3.415,0,z+h])
        f.block(s*1.503,.061,z+1.58,.267,3.646,3.251,'lightstone')
        redstone(Facade(s*pi/2,3.079),0,z+2.313,3.355,2.789)
        drum(Facade(0,1.61),s*1.795,z,.772)
        for a in [0,pi]:
            g=Facade(a,1.717)
            ringwindow(g,s*2.282,z+2.073,.477)
            g.block(s*2.948,.044,z+1.961,.254,.291,3.779,'lightstone')
            art.lantern(g,s*1.667,z+h-.76,.594)
            if art.mid:art.bracket(g,s*1.454,z+h-.496,.406)
    f.block(0,0,z+3.539,3.062,3.412,1.194,'wood')
    for a in [0,pi]:art.frieze(Facade(a,1.764),6.323,z+3.639)
    art.plaque(Facade(0,2.041),'金粟寺',0,z+3.318,2.462,.763,'red','gold')
    gable(6.64,4.631,z+h,1.286,.473,False)
    place_plan('beicheng-jinsudoor',parts,[[0,0,2.989,3.415,0,3.631]],walks,jin_anchor)

def raised_litter(f,x,v,z):
    segment('殿内仪仗 · 木辇与抬杆')
    f.block(x,v,z+.252,1.114,1.218,.211,'timber')
    for s in [-1,1]:
        f.line((x+s*.432,v-1.991,z+.236),(x+s*.432,v+1.991,z+.236),.057,'red',10)
        for t in [-1,1]:
            f.block(x+s*.404,v+t*.414,z+.844,.081,.08,1.647,'red')
            f.block(x+s*.403,v+t*.418,z+1.476,.125,.129,.082,'brass')
        f.block(x+s*.427,v,z+.626,.095,.892,.488,'red')
        if art.high:
            for j in [-1,0,1]:f.ball(x+s*.501,v+j*.24,z+.633,.04,.087,.121,'brass',8,5)
    f.block(x,v-.447,z+.93,.847,.122,1.058,'board')
    f.block(x,v,z+1.588,1.158,1.132,.166,'gold')
    for i in range(5):f.block(x,v,z+1.706+i*.077,1.183-.172*i,1.137-.164*i,.087,'red' if i%2 else 'brass')
    f.ball(x,v,z+2.107,.118,.118,.167,'gold',10,5)

def beishan():
    from bamboohill import timber_grid
    f=Facade(0,0);parts=[];walks=[]
    z=.478;h=4.677;w=7.499;d=9.673
    segment('北山宫 · 单开间宫殿与拼砖山墙')
    hallfloor(f,z,8.073,-5.036,5.42,parts,walks)
    link(f,4.721,5.409,6.644,z,.139,2,walks)
    f.block(0,-4.621,z+h*.5,w,.387,h,'plaster')
    parts.append([0,-4.616,w,.397,0,z+h])
    for s in [-1,1]:
        x=s*3.543
        f.block(x,-.431,z+h*.5,.392,8.772,h,'brick')
        f.block(x,-.453,z+.454,.484,8.783,.962,'granite')
        parts.append([x,-.442,.434,8.769,0,z+h])
        g=Facade(s*pi*.5,3.747)
        g.block(-s*.428,.027,z+2.713,8.491,.071,3.267,'burnt')
        if art.high:
            for i in range(15):
                for j in range(6):
                    u=(i-7)*.556-s*.422;y=z+1.344+j*.535
                    for k in [-1,1]:
                        g.block(u+.079*k,.082,y+.17*k,.348,.068,.094,'brick')
                        g.block(u-.171*k,.082,y+.083*k,.092,.071,.349,'fired')
                    g.block(u,.081,y,.207,.084,.196,'joint')
        else:brick_relief(g,-s*.413,z+2.694,1.243)
        g=Facade(-s*pi/2,-3.313)
        for i in [-1,1]:
            u=1.92*i+s*.497
            g.block(u,0,z+2.287,3.384,.137,3.519,'timber')
            g.block(u,.073,z+2.309,3.158,.124,3.279,'board')
            if art.mid:
                g.line((u,.141,z+2.723),(u,.276,z+2.723),.966,'bronze',24)
                g.ball(u,.321,z+2.9,.302,.122,.382,'granite',13,7)
                g.ball(u,.332,z+2.115,.534,.127,.579,'brass',15,6)
                g.block(u,.326,z+3.221,.669,.143,.073,'brass')
                for t in [-1,1]:
                    g.line((u+t*.402,.279,z+2.67),(u+t*.812,.248,z+1.793),.116,'gold',9,.063)
                    g.line((u+t*.219,.263,z+1.74),(u+t*.354,.219,z+1.131),.097,'bronze',8)
                g.line((u+i*1.14,.241,z+1.009),(u+i*.567,.326,z+3.511),.044,'stone')
    segment('描金供案、木龛与题额')
    f.block(0,-3.037,z+.524,5.261,2.217,1.101,'board')
    f.block(0,-2.992,z+1.079,5.377,2.393,.127,'brass')
    parts.append([0,-3.031,5.397,2.391,0,z+h])
    g=Facade(0,-4.081)
    g.block(0,0,z+2.881,5.517,.424,3.758,'red')
    for i in [-1,0,1]:
        u=i*1.71
        if i==0:
            g.block(0,.326,z+2.387,1.443,.49,2.202,'wood')
            g.block(0,.628,z+2.51,1.199,.221,1.954,'red')
            art.lettering(g,'保生大帝',0,.755,z+2.497,.38,1.682,'gold',True)
        else:art.lattice(Facade(0,-3.711),u,z+2.659,1.507,2.736,3)
        for s in [-1,1]:
            f.line((u+s*.712,-1.957,z+1.153),(u+s*.712,-1.957,z+3.854),.077,'cinnabar',10)
            for j in [1.169,3.611]:f.line((u+s*.712,-1.957,z+j),(u+s*.712,-1.957,z+j+.174),.103,'brass',9)
    f.block(0,-2.703,z+3.884,5.56,2.217,.254,'gold')
    art.plaque(Facade(0,-1.528),'医灵真人',0,z+3.659,2.723,.785,'ink','gold')
    raised_litter(f,-2.317,.563,z)
    parts.append([-2.306,.543,1.149,3.951,0,z+2.097])
    xs=[-3.167,3.167]
    g=Facade(0,4.326)
    for x in xs:
        scrollcolumn(g,x,z,h-.282,.216,1 if x>0 else -1)
        parts.append([x,4.325,.491,.491,0,z+h])
        if art.mid:
            art.bracket(g,x,z+h-.534,.828)
            sparrow(g,x,z+h-.757,-1 if x>0 else 1)
        art.lantern(g,.678*x,z+h-.842,.752)
    g.block(0,0,z+h-.331,w,.464,.461,'wood')
    art.frieze(g,w,z+h-.437,.228)
    art.plaque(Facade(0,4.722),'妙道真君',0,z+h-.946,3.191,.889,'board','gold')
    art.plaque(Facade(pi,-4.007),'北山古地',0,z+h-1.079,3.266,.854,'ink','gold')
    timber_grid(f,z,w,d,h,2.273,xs)
    gable(w+.379,d+.899,z+h,2.273,.74,True)
    place_plan('beicheng-beishan',parts,[[0,0,w,d,0,h+z]],walks,jin_anchor)

def well():
    f=Facade(0,0);parts=[];walks=[];z=.139
    segment('北山宫拜亭 · 望柱与前阶')
    hallfloor(f,z,7.712,-3.37,3.439,parts,walks)
    link(f,5.179,3.431,5.469,z,-.481,4,walks)
    for a in [0,pi,pi/2,3*pi/2]:
        r,w=(2.699,6.149) if a%pi==0 else (3.074,5.398)
        g=Facade(a,r)
        if a in (0,pi):
            for s in [-1,1]:
                x=s*3.074
                art.column(g(x,0,z),3.611,.185,True)
                parts.append([x,r*cos(a),.44,.44,0,z+3.884])
        else:
            g.block(0,0,z+.447,5.079,.485,.152,'stone')
            for j in [-1,1]:g.block(j*1.707,0,z+.217,.363,.489,.455,'granite')
            parts.append([3.074*sin(a),0,.491,5.102,0,z+.57])
        g.block(0,0,z+3.657,w+.653,.432,.451,'red')
        art.frieze(g,w+.483,z+3.559,.193)
        for s in [-1,1]:
            if art.mid:
                art.bracket(g,s*w*.5,z+3.563,.714)
                sparrow(g,s*w*.5,z+3.245,-s)
    g=Facade(0,2.719)
    for s in [-1,1]:art.lantern(g,s*2.087,z+3.359,.661)
    art.plaque(Facade(0,3.144),'真人所居',0,z+3.134,2.766,.746,'ink','gold')
    segment('亭中石井 · 中空井圈与水面')
    x=-.723;y=-.073
    lathe(x,y,[(z,.839),(z+.107,.847),(z+.192,.729),(z+.481,.708),(z+.506,.781),(z+.624,.778),(z+.648,.571),(z+.124,.573)],'granite',8,pi/8,False)
    lathe(x,y,[(z+.069,.589),(z+.154,.587)],'deep',16)
    if art.mid:
        for i in range(8):
            a=i*pi/4
            rosace(Facade(a,.673,0,x,y),0,.011,z+.341,.126,'lightstone')
    parts.append([x,-y,1.592,1.577,0,z+.676])
    hip(7.862,7.173,z+4.166,1.066,4.289,3.143,.633,.752)
    place_plan('beicheng-well',parts,[[0,0,7.612,6.617,0,z+4.775]],walks,jin_anchor)
