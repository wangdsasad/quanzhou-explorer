"""Survey parcel alignments, with interior spaces interpreted for aerial views."""
from craft import *
import ornament as art
from halls import gable,hip
from oldtown import gable as plain,brickwork,colours
from lanes import gallery
from streets import rosace
from harbours import ringwindow

def temple(name,level):
    colours(level)
    for key,col in [('lightstone','aaa695'),('marble','d7d8ce'),('basalt','444c49'),('carving','7f8f8a'),('white','e3ddce'),('lake','6f9086'),('indigo','324864'),('brick','9b4e3a'),('walnut','4e3128'),('sandstone','c9b596')]:
        material(key,col,.788)
    if name=='dingci':dingci();return '陈埭丁氏宗祠'
    if name=='fumei':fumei();return '泉郡富美宫'
    if name=='baoen':baoen();return '安海报恩禅寺'
    if name=='longshan':longshan();return '安海龙山寺中轴'
    if name=='honglai':honglai();return '洪濑关帝庙'
    raise ValueError(name)

def paired(f,width,h,z,leaf='red'):
    for s in [-1,1]:
        x=s*width*.246
        f.block(x,.119,z,width*.488,.202,h,leaf)
        if art.mid:
            f.block(x,.227,z,width*.431,.084,h-.347,'board')
            for e in [-1,1]:
                f.block(x+e*width*.217,.281,z,.074,.064,h-.193,'timber')
                for i in range(3):
                    f.block(x,.286,z+e*(h*.5-.136-.164*i),width*.456,.048,.052,'wood')
            f.ball(s*.244,.302,z+.044,.164,.068,.158,'bronze')
            for k in range(14):
                a=k*pi/7;b=(k+1)*pi/7
                f.line((s*.244+.144*cos(a),.366,z-.06+.144*sin(a)),(s*.244+.144*cos(b),.366,z-.06+.144*sin(b)),.021,'gold')
            if art.high:
                for t in [-1,1]:
                    for k in range(5):
                        f.ball(x+(k-2)*width*.077,.294,z+t*(h*.5-.314),.042,.031,.042,'bronze',7,3)
    for s in [-1,1]:
        f.block(s*(width*.5+.087),.214,z,.205,.338,h+.248,'stone')
        f.block(0,.214,z+s*(h*.5+.071),width+.47,.313,.159,'marble')

def dingci():
    segment('围廊 · 庭院地坪及两侧石沟')
    box((0,0,.111),(20.657,40.851,.306),'grey')
    if art.high:
        for k in range(12):
            for j in range(7):
                for y in [-11.312,10.619]:
                    box(((k-5.5)*1.148,y+(j-3)*.792,.267),(1.127,.773,.032),rng.choice(['stone','lightstone','pale']))
    with section_at('前落',0,-17.131):
        segment('门厅 · 塌寿门与石雕裙堵')
        box((0,0,.319),(20.758,6.213,.348),'stone')
        box((0,.954,2.549),(20.481,4.281,4.057),'mortar')
        box((0,.964,1.021),(20.536,4.326,1.166),'stone')
        box((0,0,4.593),(20.677,6.018,.264),'wood')
        f=Facade(0,1.201)
        paired(f,3.504,3.197,2.156,'walnut')
        for s in [-1,1]:
            box((s*7.757,-2.012,2.524),(4.979,1.76,4.084),'mortar')
            box((s*7.764,-2.034,.937),(5.013,1.829,1.078),'stone')
            v=Facade(0,2.894)
            brickwork(v,7.762*s,2.962,4.971,2.937,[(s*7.734,2.676,2.26,2.469)],.387)
            v.block(s*7.734,.057,2.676,2.281,.167,2.492,'marble')
            v.block(s*7.734,.156,2.676,1.968,.097,2.186,'walnut')
            for k in range(7):v.block(s*7.734+(k-3)*.257,.258,2.676,.078,.151,2.174,'stone')
            if art.high:
                for k in range(4):
                    u=s*7.741+(k-1.5)*1.182
                    v.block(u,.094,.97,1.093,.151,.735,'grey')
                    v.block(u,.182,.97,.996,.049,.612,'lightstone')
                    rosace(v,u,.229,.97,.209,'marble')
            art.lattice(f,3.491*s,2.406,2.572,3.273,4)
            for u in [2.267,4.821]:
                art.column(v(s*u,0,.453),3.858,.195,True,True)
                if art.mid:art.bracket(v,s*u,3.955,.561)
            v.block(s*2.213,.288,.658,.482,.853,.557,'grey')
            if art.mid:
                v.line((s*2.213-.169,.371,1.146),(s*2.213+.169,.371,1.146),.39,'stone',18)
                art.lantern(v,s*3.393,3.798,.616)
        v=Facade(0,2.926)
        art.frieze(v,10.517,4.089,.112)
        art.plaque(Facade(0,3.302),'丁氏宗祠',0,3.979,3.537,.873,'ink','gold')
        gable(20.902,6.617,4.819,1.791,.557,False)
    with section_at('独立正厅',0,.49):
        segment('三间五进深 · 石柱及抬梁')
        box((0,0,.486),(12.777,14.013,.469),'lightstone')
        box((0,0,.753),(12.933,14.089,.122),'marble')
        box((0,1.16,3.027),(12.047,11.118,4.671),'brick')
        for i in range(4):box((0,-7.763+.245*i,.307+i*.071),(4.302,.382,.153+.141*i),'stone')
        for a in [0,pi]:
            f=Facade(a,4.404 if not a else 6.731)
            for i in range(3):art.lattice(f,(i-1)*3.782,2.733,3.589,3.876,6)
        f=Facade(0,6.473)
        for x in [-5.765,-1.972,1.972,5.765]:
            art.column(f(x,0,.782),4.386,.219,True)
            if art.mid:art.bracket(f,x,4.806,.72)
        art.frieze(f,12.234,4.585,.135)
        for s in [-1,1]:
            f=Facade(s*pi*.5,6.042,0,0,1.141)
            f.block(0,.06,1.254,11.225,.204,.99,'stone')
            for i in range(5):
                ringwindow(f,(i-2)*2.198,2.935,.612)
                art.column((s*6.148,(i-2)*2.514,.796),4.278,.145,True)
        gable(13.265,14.573,5.614,2.321,.637,False)
    with section_at('后厅',0,17.187):
        gallery(20.364,6.579,4.718,5,None,1.649)
    for s in [-1,1]:
        with section_at('东庑' if s>0 else '西庑',s*8.979,.018,0,-s*pi*.5):
            segment('通长廊庑、窗楣与束腰')
            box((0,0,.324),(28.083,2.799,.197),'stone')
            box((0,1.251,1.946),(28.044,.274,3.231),'brick')
            box((0,1.198,.759),(28.155,.414,.841),'grey')
            for k in range(9):
                x=(k-4)*3.373
                art.column((x,-1.151,.387),3.019,.114,True)
                box((x,1.144,2.003),(.144,.511,3.199),'stone')
                if k<8:ringwindow(Facade(pi,1.389),x+1.686,2.306,.661)
            plain(28.456,3.201,3.524,.696,'tea','roof','tile',.236)

def fumei():
    from south import wave
    segment('富美渡头 · 石阶与门前墀台')
    box((0,0,.133),(15.433,12.193,.427),'stone')
    for i in range(2):
        box((1.911,-6.394+i*.258,.076*(i+1)),(3.483,.332,.157*(i+1)),'lightstone')
    with section_at('山门 · 临水正面',1.949,-4.309):
        segment('石墙、雕窗和三开间红门')
        box((0,.272,2.016),(11.284,2.678,3.696),'brick')
        box((0,.272,.721),(11.401,2.75,.913),'grey')
        box((0,0,3.927),(11.216,3.493,.313),'wood')
        f=Facade(0,1.071)
        paired(f,2.625,2.833,1.815)
        v=Facade(0,1.686)
        for s in [-1,1]:
            f.block(s*3.539,.097,1.988,3.615,.163,3.124,'stone')
            f.block(s*3.539,.177,2.266,2.328,.074,2.043,'red')
            ringwindow(f,3.539*s,2.267,.887)
            f.block(s*3.539,.228,.891,3.266,.105,.658,'marble')
            if art.high:
                for i in range(5):
                    rosace(f,3.54*s+(i-2)*.607,.317,.887,.212,'carving')
            for u in [1.683,5.313]:
                art.column(v(s*u,0,.328),3.313,.166,True)
                if art.mid:art.bracket(v,s*u,3.368,.512)
            if art.mid:art.lantern(v,2.214*s,3.171,.556)
            if art.high:
                for k in range(42):
                    a=k*.28;b=a+.28
                    v.line((s*(1.683+.171*sin(a)),.181*cos(a),.872+k*.051),(s*(1.683+.171*sin(b)),.181*cos(b),.923+k*.051),.043,'carving',6)
        wave(v,11.036,3.481,.172,.687)
        art.plaque(Facade(0,2.069),'富美宫',0,3.391,2.839,.88,'ink','gold')
        gable(11.438,4.006,4.167,1.246,.439,True)
    with section_at('大殿 · 硬山三开间',1.973,3.566):
        segment('后墙及梁架')
        box((0,.467,2.632),(11.225,4.252,4.763),'brick')
        box((0,.461,.723),(11.284,4.332,.879),'grey')
        for angle in [pi*.5,-pi*.5,pi]:
            rear=angle==pi
            f=Facade(angle,2.608 if rear else 5.613,0,0,0 if rear else .464)
            f.block(0,.082,1.234,11.218 if rear else 4.3,.149,.145,'stone')
            for u in ([-3.68,0,3.68] if rear else [0]):ringwindow(f,u,2.704,.862)
        f=Facade(0,1.667)
        for u in [-3.498,0,3.498]:art.lattice(f,u,2.312,3.238,3.683,4)
        v=Facade(0,2.445)
        for u in [-5.22,-1.763,1.763,5.22]:
            art.column(v(u,0,.336),4.273,.17,True)
            if art.mid:art.bracket(v,u,4.155,.631)
        art.frieze(v,10.89,4.211,.146)
        gable(11.443,5.752,5.028,1.477,.416,True)
    with section_at('拜亭',1.963,-.81):
        for s in [-1,1]:
            for t in [-1,1]:
                art.column((s*1.939,t*1.278,.274),3.637,.147,True)
            box((s*1.939,0,3.757),(.315,2.813,.317),'wood')
            box((0,s*1.278,3.757),(4.311,.317,.317),'teak')
        hip(4.92,3.718,4.093,.686,2.604,1.116,.438,.497)
    for s in [-1,1]:
        with section_at('廊房 '+str(s),1.948+s*4.763,-.842,0,-s*pi*.5):
            box((0,.609,1.713),(3.891,.229,3.161),'wall')
            for i in range(3):art.column(((i-1)*1.737,-.62,.312),3.154,.126,True)
            plain(4.122,1.837,3.527,.577,'tea','roof','tile')
    with section_at('西侧 · 夫人妈宫',-5.688,0):
        box((0,.348,2.052),(3.669,11.276,3.706),'wall')
        box((0,.353,.742),(3.743,11.292,.848),'stone')
        f=Facade(0,5.311)
        art.lattice(f,0,1.871,2.653,2.924,4)
        for s in [-1,1]:art.column((s*1.564,-5.856,.329),3.201,.168,True)
        art.plaque(Facade(0,6.062),'夫人妈宫',0,3.231,2.877,.744,'board','gold')
        with section_at('前落',0,-3.289):
            gable(3.836,5.991,3.94,1.166,.354,False)
        with section_at('后落',0,2.938):
            gable(3.868,6.321,3.964,1.443,.412,False)

def baoen():
    # Follow the game base lot, with a central porch on the projecting bay.
    segment('石台 · 中间踏道及灯座')
    box((0,1.942,.306),(19.336,16.979,.737),'grey')
    box((0,1.942,.732),(19.435,17.189,.141),'stone')
    box((0,-8.247,.293),(8.633,4.556,.735),'grey')
    box((0,-8.247,.718),(8.683,4.692,.178),'stone')
    for k in range(5):
        box((0,-11.024+.261*k,.078*(k+1)),(4.663,.355,.158*(k+1)),'marble')
    for s in [-1,1]:
        for i in range(4):
            u=s*(4.361+1.667*i)
            box((u,-6.422,1.319),(.22,.241,1.086),'stone')
            if art.mid:oval((u,-6.422,1.938),(.156,.158,.215),'marble',8)
        for h in [.93,1.724]:box((6.837*s,-6.422,h),(5.106,.21,.174),'stone')
        if art.high:
            for k in range(3):
                u=s*(5.194+1.667*k)
                box((u,-6.422,1.319),(1.464,.181,.671),'lightstone')
                rosace(Facade(0,6.523),u,0,1.331,.241,'marble')
    with section_at('主体 · 殿身',0,1.936):
        segment('围墙、红窗和门前排扇')
        box((0,1.19,3.362),(18.562,13.826,5.227),'wall')
        box((0,1.19,1.257),(18.682,13.988,1.06),'stone')
        box((0,1.19,1.811),(18.806,14.132,.151),'marble')
        for a in [pi,pi*.5,-pi*.5]:
            f=Facade(a,8.122 if a==pi else 9.302,0,0,0 if a==pi else 1.191)
            n=5 if a==pi else 4
            for k in range(n):
                u=(k-(n-1)*.5)*3.325
                f.block(u,.046,3.349,2.079,.164,2.351,'stone')
                f.block(u,.169,3.349,1.86,.111,2.109,'teak')
                if art.mid:
                    for j in range(9):f.block(u+(j-4)*.202,.261,3.349,.084,.143,2.136,'wood')
                    f.block(u,.217,2.141,2.321,.355,.115,'marble')
                    f.block(u,.133,4.636,2.481,.462,.199,'stone')
        f=Facade(0,5.739)
        for i in range(5):art.lattice(f,(i-2)*3.614,2.988,3.335,4.242,5)
        v=Facade(0,7.639)
        for k in range(6):
            u=(k-2.5)*3.616
            art.column(v(u,0,.789),4.716,.216,True)
            if art.mid:art.bracket(v,u,5.134,.764)
        art.frieze(v,18.56,5.134,.186)
        segment('檐下斗拱与歇山顶')
        hip(19.988,17.616,6.025,2.651,12.828,6.18,1.007,1.881)
    with section_at('门前拜廊',0,-8.074):
        for s in [-1,1]:
            for t in [-1,1]:
                art.column((s*3.636,t*1.793,.805),4.053,.216,False)
                if art.mid:art.bracket(Facade(0 if t<0 else pi,1.793),s*3.636,4.638,.572)
            box((s*3.636,0,4.528),(.36,4.163,.428),'timber')
            box((0,s*1.793,4.528),(7.624,.321,.428),'timber')
        v=Facade(0,1.798)
        art.frieze(v,7.637,4.461,.168)
        if art.mid:
            for s in [-1,1]:art.lantern(v,s*2.477,4.149,.876)
        art.plaque(Facade(0,2.252),'报恩禅寺',0,4.237,3.671,1.094,'ink','gold')
        hip(8.836,5.357,5.203,.841,5.142,1.781,.462,.739)

def honglai():
    segment('临街短埕 · 台阶与石栏')
    box((0,.076,.21),(13.184,12.038,.562),'grey')
    box((0,.076,.558),(13.238,12.163,.159),'marble')
    for i in range(4):
        box((0,-6.585+i*.241,.078*(i+1)),(4.184,.352,.159*(i+1)),'stone')
    for s in [-1,1]:
        for j in range(4):
            x=s*(2.264+j*1.313)
            box((x,-5.718,1.069),(.214,.226,1.104),'stone')
            if art.mid:oval((x,-5.718,1.727),(.127,.134,.169),'marble',9)
        for h in [.811,1.445]:box((s*4.213,-5.721,h),(4.122,.152,.114),'stone')
        if art.high:
            for k in range(3):
                u=s*(2.932+k*1.301)
                f=Facade(0,5.712)
                for side in [-1,1]:
                    f.beam((u+side*.482,0,1.13),(u,0,.827),.079,'grey')
                    f.beam((u+side*.482,0,1.13),(u,0,1.429),.079,'grey')
    segment('砖石硬山墙、石雕花窗')
    box((0,.948,2.973),(12.823,9.887,4.953),'brick')
    for a in [-pi*.5,pi*.5,pi]:
        rear=a==pi
        span=12.825 if rear else 9.858
        f=Facade(a,5.907 if rear else 6.422,0,0,0 if rear else .94)
        f.block(0,0,1.041,span,.115,.914,'stone')
        f.block(0,.041,1.52,span,.192,.169,'marble')
        f.block(0,.059,5.016,span,.198,.298,'lime')
        for x in [-span*.315,0,span*.315]:
            ringwindow(f,x,3.117,.785)
            if art.high:
                for s in [-1,1]:f.block(x+s*span*.124,.061,3.197,.13,.166,3.414,'grey')
        if art.high:
            for k in range(15):
                f.block(0,.012,1.736+k*.214,span,.046,.017,'mortar')
    segment('朱扉、青石抱鼓、剪瓷裙堵')
    f=Facade(0,4.012)
    paired(f,3.417,3.515,2.413)
    for s in [-1,1]:
        art.lattice(f,s*4.157,2.989,3.311,2.646,5)
        f.block(s*4.134,.093,1.153,3.621,.213,.996,'stone')
        if art.mid:
            for i in range(5):rosace(f,s*(2.84+.647*i),.241,1.142,.208,'carving')
        f.block(s*2.219,.611,.891,.587,.917,.671,'stone')
        f.line((s*2.219-.211,.714,1.502),(s*2.219+.211,.714,1.502),.459,'grey',18)
        if art.high:
            for j in [-1,1]:
                a=s*2.219+j*.227
                f.line((a,.714,1.502),(a+j*.093,.714,1.502),.346,'stone',16)
                for i in range(8):f.ball(a+j*.107,.714+.21*cos(i*pi/4),1.502+.21*sin(i*pi/4),.046,.062,.064,'lightstone')
    v=Facade(0,5.442)
    for u in [-5.969,-2.079,2.079,5.969]:
        art.column(v(u,0,.599),4.573,.222,abs(u)>3)
        if art.mid:art.bracket(v,u,4.767,.69)
    art.frieze(v,12.621,4.636,.146)
    art.plaque(Facade(0,5.869),'关帝庙',0,4.537,3.488,.972,'ink','gold')
    if art.mid:
        for s in [-1,1]:art.lantern(v,s*3.216,4.271,.769)
    gable(13.248,12.907,5.622,2.163,.767,True)

def longshan():
    from south import winding
    # The original map has two coincident base lots. The whole central axis
    # below replaces both without altering any nearby house or street.
    segment('台地 · 前后天井与条石铺地')
    box((0,0,.096),(22.49,39.335,.279),'lightstone')
    if art.high:
        for side in [-1,1]:
            for k in range(5):
                for i in range(15):
                    box((side*(4.393+k*1.134),-11.729+i*.783,.247),(1.119,.766,.039),rng.choice(['stone','pale','lightstone']))
    with section_at('前殿 · 金刚殿',0,-15.94):
        segment('面墙、门扇和螭虎窗')
        box((0,0,.422),(22.15,6.731,.438),'stone')
        box((0,.628,2.712),(21.927,5.127,4.302),'marble')
        box((0,.662,1.022),(22.069,5.247,.93),'stone')
        for s in [-1,1]:
            box((10.756*s,-.084,2.646),(.474,6.456,4.374),'lightstone')
            box((6.121*s,-.084,2.717),(.27,6.496,4.618),'grey')
        box((0,.113,5.137),(12.271,6.499,.844),'teak')
        f=Facade(0,1.954)
        paired(f,3.414,3.561,2.526)
        for s in [-1,1]:
            x=s*4.242
            f.block(x,.076,2.826,2.796,.247,2.495,'stone')
            f.block(x,.212,2.826,2.539,.171,2.233,'basalt')
            if art.mid:
                for j in [-1,1]:
                    f.block(x+1.237*j,.336,2.83,.105,.111,2.212,'carving')
                    f.block(x,.336,2.829+1.071*j,2.557,.111,.103,'carving')
                    for k in range(28):
                        def p(i):
                            t=i*.176
                            return (x+j*(.376+.647*cos(t)),.399+.044*sin(2*t),2.821+j*(.277+.615*sin(t)))
                        f.line(p(k),p(k+1),.062+.0023*k,'carving',7)
                    f.ball(x+j*.584,.436,2.821-j*.291,.189,.129,.137,'stone',8,4)
                    f.ball(x+j*.534,.54,2.832-j*.282,.051,.046,.051,'ink',7,3)
            art.lattice(f,s*8.508,2.592,3.115,3.547,5)
            f.block(s*4.17,.184,1.193,3.028,.311,.768,'lightstone')
            if art.high:
                for k in range(4):
                    u=s*(3.127+k*.704)
                    f.block(u,.341,1.194,.627,.085,.566,'grey')
                    rosace(f,u,.389,1.186,.225,'stone')
            u=2.259*s
            if art.high:winding(u,-2.876,s,.153)
            else:art.column((u,-2.877,.343),5.12,.324,True)
            if art.mid:
                art.lantern(Facade(0,3.109),3.706*s,4.523,.776)
                art.column((s*10.34,-2.855,.47),3.955,.206,True)
        v=Facade(0,3.123)
        art.frieze(v,12.124,4.727,.193)
        art.plaque(Facade(0,3.652),'龙山寺',0,4.476,3.734,1.117,'ink','gold')
        for s in [-1,1]:
            with section_at('次脊 '+str(s),s*8.601,0):
                gable(4.928,7.021,4.758,1.456,.342,False)
        with section_at('当心间',0,0):gable(12.423,7.777,5.691,1.923,.533,True)
    with section_at('正殿 · 圆通宝殿',0,4.183):
        segment('五间台明与前檐')
        box((0,0,.482),(21.634,12.486,.561),'stone')
        box((0,.869,3.243),(21.24,10.271,5.385),'wall')
        box((0,.869,1.198),(21.425,10.504,.969),'lightstone')
        f=Facade(0,4.284)
        for j in range(5):art.lattice(f,(j-2)*4.02,2.811,3.744,4.011,5)
        v=Facade(0,5.926)
        for i in range(6):
            x=(i-2.5)*4.059
            art.column(v(x,0,.694),4.917,.222,True)
            if art.mid:art.bracket(v,x,5.26,.641)
        art.frieze(v,20.942,5.071,.142)
        art.plaque(Facade(0,6.292),'圆通宝殿',0,4.907,3.623,1.025,'board','gold')
        for s in [-1,1]:
            f=Facade(s*pi*.5,10.631,0,0,.872)
            for u in [-3.484,0,3.484]:ringwindow(f,u,3.342,.968)
        segment('正殿屋面与雕饰')
        hip(22.696,13.02,6.069,2.671,14.154,4.132,.849,1.12)
    with section_at('拜亭',0,-5.49):
        for s in [-1,1]:
            for t in [-1,1]:art.column((s*2.647,t*2.139,.307),4.63,.181,True)
            box((0,s*2.139,4.784),(5.735,.411,.379),'timber')
            box((s*2.649,0,4.784),(.411,4.74,.379),'timber')
        hip(7.242,6.049,5.067,1.021,4.117,2.085,.655,.797)
    with section_at('后殿 · 大雄宝殿',0,15.589):
        gallery(21.592,7.621,5.01,5,'大雄宝殿',1.54)
    for s in [-1,1]:
        with section_at('东庑' if s>0 else '西庑',9.827*s,-7.335,0,-s*pi*.5):
            box((0,0,.307),(10.696,2.609,.275),'stone')
            box((0,1.104,2.018),(10.728,.238,3.593),'wall')
            for k in range(5):art.column(((k-2)*2.537,-1.049,.432),3.27,.148,True)
            plain(11.17,2.926,3.805,.77,'tea','roof','tile')
