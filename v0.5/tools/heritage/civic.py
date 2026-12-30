"""Old city venues outside the first West Street arcade."""
from craft import *
import craft
import ornament as art
from oldtown import colours,brickwork,shutter,gable,arch_band
from streets import casing,fanlight,rosace
from workshops import factory_window
from lanes import rose,lancet
from halls import hip

def core(name,level):
    colours(level)
    for key,col in [('render','ccbfa6'),('dust','918b82'),('concrete','c8c4b8'),('oxide','954638'),('soot','564b3e'),('putty','e3dac7'),('bottle','495b56'),('glazed','748783'),('lake','4b6f77'),('shell','d7cdaf'),('ruby','a34c3a'),('golden','d49946'),('chalk','ede7d5'),('apricot','d6b578'),('sign','b91f17'),('bronzed','786755')]:
        material(key,col,.817,stone=('抹灰墙',col,674,.204) if art.high and key in ['concrete','render'] else None)
    if name=='puppet':puppet();return '泉州木偶剧院'
    if name=='dance':dance();return '泉州歌舞剧院'
    if name=='cinema':cinema();return '西街泉州影剧院'
    if name=='quannan':quannan();return '中山路泉南堂'
    if name=='beidi':beidi();return '北帝庙'
    if name=='zuge':zuge();return '祖阁苏民居'
    raise ValueError(name)

def cinema():
    segment('剧场 · 观众厅与舞台后楼')
    box((0,1.013,5.557),(35.792,60.973,11.226),'concrete')
    box((0,.104,.542),(36.029,63.448,1.134),'grey')
    box((0,21.033,9.695),(31.414,20.435,8.197),'dust')
    box((0,21.017,13.818),(32.007,20.884,.395),'putty')
    box((0,-.162,11.283),(34.221,20.464,.507),'grey')
    box((0,-25.674,8.032),(35.679,7.954,7.737),'render')
    box((0,-25.674,11.917),(36.114,8.463,.257),'chalk')
    for s in [-1,1]:
        f=Facade(s*pi*.5,17.901,0,0,.896)
        segment(('西' if s<0 else '东')+'侧墙 · 扶壁与通风口')
        f.block(0,.054,10.971,60.647,.259,.344,'putty')
        for k in range(13):
            x=(k-6)*4.728
            f.block(x,.015,5.649,.403,.267,10.593,'dust')
            f.block(x,.116,.709,.648,.291,1.405,'grey')
            if k%3==0:
                f.block(x,.099,1.596,1.788,.255,3.239,'iron')
                if art.mid:
                    for j in range(3):f.block(x+(j-1)*.522,.246,1.611,.451,.118,2.81,'bottle')
                    f.block(x,.259,3.284,2.384,.459,.181,'putty')
            if k==12:continue
            u=x+2.364
            if art.mid:
                factory_window(f,u,7.868,2.871,1.823,4,4)
                f.block(u,.065,4.583,2.978,.144,1.237,'grey')
                for j in range(7 if art.high else 2):f.block(u,.161,4.064+j*.153,2.744,.141,.081,'concrete')
            else:f.block(u,.097,7.868,2.889,.147,1.864,'glass')
        if art.high:
            for x in [-25.581,-6.239,13.113,27.667]:
                f.line((x,.208,.273),(x,.208,11.34),.095,'grey',9)
                for j in range(9):f.line((x,.208,1.048+j),(x,.208,1.157+j),.129,'iron',9)
    segment('前厅 · 门廊与主雨棚')
    f=Facade(0,29.711)
    f.block(0,.116,5.712,27.963,.311,10.921,'render')
    for j in range(7):
        u=(j-3)*3.661
        f.block(u,.217,2.025,3.21,.182,4.025,'dark')
        f.block(u,.311,7.491,3.191,.117,4.688,'glass')
        if art.mid:
            for k in range(4):
                x=u+(k-1.5)*.764
                f.block(x,.342,2.062,.702,.181,3.701,'glass' if k%3 else 'glasslit')
                f.block(x,.444,.591,.718,.069,.784,'bronzed')
                f.block(x,.474,2.029,.705,.077,.051,'brass')
                if art.high:
                    f.block(x+.219,.471,1.681,.05,.047,.536,'brass')
                    for b in range(6):f.block(x,.382,5.603+.72*b,.715,.067,.648,'glazed' if (b+k)%4 else 'skyglass')
            for k in range(8):f.block(u+(k-3.5)*.398,.483,7.571,.064,.246,4.63,'concrete')
    for j in range(8):
        u=(j-3.5)*3.661
        f.block(u,1.398,5.495,.527,1.138,10.687,'putty')
        f.block(u,1.382,.711,.753,1.377,1.433,'grey')
        f.block(u,1.467,10.619,.719,1.333,.281,'concrete')
        if art.high:
            for t in [-1,1]:
                f.block(u+t*.194,1.974,5.979,.031,.036,8.969,'dust')
            for k in range(8):f.block(u,1.978,1.742+k*1.117,.512,.029,.022,'dust')
    f.block(0,1.062,4.444,29.217,2.882,.511,'concrete')
    f.block(0,2.518,4.584,29.291,.161,.294,'putty')
    if art.mid:
        for j in range(28):f.block((j-13.5)*.974,1.372,4.169,.423,1.327,.103,'opal')
    segment('剧院门头 · 红色立体字')
    f.block(0,1.041,10.983,30.844,2.371,.748,'chalk')
    f.block(0,1.033,11.594,31.835,2.469,.526,'putty')
    f.block(0,1.026,11.954,32.411,2.557,.213,'grey')
    for s in [-1,1]:
        f.block(s*15.518,.074,5.354,3.503,.387,10.677,'concrete')
        for j in range(3):casing(f,s*15.511,2.116+j*3.163,2.283,1.91,4,False)
    if art.mid:
        for j in range(5):
            x=(j-2)*3.864
            f.block(x,.913,13.308,.078,.083,2.484,'iron')
            f.beam((x,.882,13.716),(x,-.964,12.055),.084,'iron')
        f.block(0,.977,12.448,18.948,.099,.084,'iron')
        art.lettering(f,'泉州影剧院',0,1.114,13.763,18.662,3.211,'sign')
    segment('后场出口与屋面设备')
    f=Facade(pi,31.529)
    for j in range(7):
        for z in [3.149,7.687]:casing(f,(j-3)*4.893,z,2.116,1.774,3,False)
    if art.mid:
        for s in [-1,1]:
            for j in range(6):
                x=12.816*s;y=(j-2.5)*3.331
                box((x,y,12.069),(2.714,2.44,1.116),'putty')
                tube((x,y,12.603),(x,y,12.752),.948,'iron',14)
                if art.high:
                    for k in range(14):
                        a=k*pi/7
                        rod((x,y,12.778),(x+.873*cos(a),y+.873*sin(a),12.778),.047,'grey')

def quannan():
    def pane(f,x,z,w,h,n,warm):
        if art.high:
            casing(f,x,z,w,h,n,warm)
        else:
            f.block(x,.083,z,w,.181,h,'lake')
            if art.mid:
                f.block(x,.174,z-h*.5,w+.222,.223,.115,'chalk')
                f.block(x,.181,z,.081,.061,h,'putty')
    def arch(f,x,z,w,h,tint='lake'):
        if art.high:
            lancet(f,x,z,w,h,tint);return
        f.block(x,.104,z,w,.229,h,tint)
        craft.part.add([f(x-w*.5,.217,z+h*.5),f(x+w*.5,.217,z+h*.5),f(x,.217,z+h*.5+w*.67)],[(0,1,2)],tint)
        if art.mid:
            f.block(x,.226,z,.074,.076,h,'ivory')
            for s in [-1,1]:
                f.beam((x+w*.5*s,.226,z+h*.5),(x,.226,z+h*.5+w*.673),.092,'ivory')
                f.block(x+w*.53*s,.172,z,.093,.136,h,'ivory')
    # The main footprint has a narrower stepped entrance towards Zhongshan
    # Road. Keep each step within its own section of the source ring.
    segment('礼拜厅 · 六层主体与石材基座')
    box((0,6.95,1.774),(35.395,31.001,3.658),'grey')
    box((0,6.95,11.733),(35.368,30.938,16.435),'render')
    box((0,6.95,21.734),(29.974,28.719,4.335),'putty')
    for z,h,d,m in [(3.382,.352,.477,'chalk'),(7.612,.451,.321,'chalk'),(16.114,.493,.34,'shell'),(19.668,.502,.622,'ivory')]:
        box((0,6.95,z),(35.36+d,30.938+d,h),m)
    for i in range(4):
        f=Facade(i*pi*.5,15.479 if i%2==0 else 17.689,0,0,6.95)
        n=9 if not i%2 else 8
        gap=3.778
        segment('主体'+str(i+1)+'面 · 长窗和竖向线脚')
        for k in range(n):
            u=(k-(n-1)*.5)*gap
            if not i and abs(u)<10.1:continue
            f.block(u,.071,1.714,2.632,.136,2.581,'soot')
            if art.mid:
                for j in range(8):f.block(u,.161,.689+j*.273,2.521,.081,.095,'dust')
            for z in [5.528,17.971]:pane(f,u,z,2.014,1.916,3,False)
            f.block(u,.12,11.297,2.428,.255,5.81,'chalk')
            f.block(u,.219,11.31,2.223,.213,5.682,'lake')
            if art.mid:
                fanlight(f,u,14.071,2.266,1.157,'chalk',False)
                arch_band(f,u,.267,14.086,2.301,1.151,.173,'chalk',14)
                for j in range(3):
                    f.block(u+(j-1)*.547,.332,11.324,.046,.076,5.638,'ivory')
                for j in range(7):f.block(u,.326,8.824+j*.829,2.237,.074,.056,'ivory')
                if art.high:
                    for s in [-1,1]:
                        for j in range(6):
                            v=9.211+j*.851
                            for k1 in [-1,1]:f.beam((u+s*.545,.359,v+k1*.338),(u+s*.992,.359,v),.025,'brass')
        for k in range(n+1):
            x=(k-n*.5)*gap
            if not i and abs(x)<10:continue
            f.block(x,.114,10.016,.454,.451,19.031,'putty')
            f.block(x,.174,2.081,.627,.569,3.817,'pale')
            if art.mid:
                for z in [3.964,7.899,15.877,19.32]:f.block(x,.171,z,.678,.599,.236,'chalk')
                if art.high:
                    for j in [-1,1]:f.block(x+j*.13,.349,11.803,.052,.028,7.504,'oyster')
    segment('屋面 · 十字形采光天窗')
    box((0,6.949,23.979),(30.213,28.877,.282),'chalk')
    for a in [0,pi*.5]:
        f=Facade(a,0,0,0,6.949)
        f.block(0,0,24.184,27.393,2.671,.309,'lake')
        for s in [-1,1]:f.block(0,1.252*s,24.407,27.441,.102,.152,'chalk')
        if art.mid:
            for j in range(35):f.block((j-17)*.775,0,24.373,.056,2.53,.112,'putty')
    for k in [-1,1]:
        f=Facade(k*pi*.5,15.011,0,0,6.95)
        for i in range(9):pane(f,(i-4)*3.031,21.945,1.936,2.383,3,False)
    segment('中山路 · 阶梯式门廊')
    for u,v,w,d,h in [(-.316,10.91,20.901,4.791,18.421),(-.587,16.44,15.196,6.473,15.371),(-1.191,20.093,10.842,4.636,13.394)]:
        box((u,-v,h*.5),(w,d,h),'shell')
        box((u,-v,h+.088),(w+.27,d+.219,.286),'chalk')
        for s in [-1,1]:
            g=Facade(s*pi*.5,w*.5+.013,0,u,-v)
            for j in range(3):
                for x in [-d*.23,d*.23]:pane(g,x,2.553+4.157*j,1.193,2.445,2,False)
    f=Facade(0,22.394,0,-1.197)
    for i in [-1,0,1]:
        x=i*3.209
        f.block(x,.064,2.127,2.714,.15,4.116,'back')
        f.block(x,.161,2.143,2.401,.151,3.834,'teak')
        if art.mid:
            fanlight(f,x,4.176,2.717,1.368,'chalk')
            arch_band(f,x,.291,4.176,2.715,1.376,.251,'chalk',16)
            for s in [-1,1]:
                f.block(x+s*.577,.249,2.723,.987,.071,2.237,'glass')
                for j in range(5):f.block(x+s*.577,.304,1.792+j*.431,.973,.051,.048,'timber')
                f.block(x+s*.114,.292,1.379,.048,.088,.781,'brass')
    for j in range(4):
        u=(j-1.5)*3.187
        f.block(u,.184,2.667,.469,.506,5.41,'chalk')
        f.block(u,.201,4.112,.579,.606,.247,'dove')
    for h in [5.886,7.625,12.942]:f.block(0,.124,h,10.964,.486,.247,'chalk')
    if art.mid:art.lettering(f,'基督教泉南堂',0,.213,6.759,7.941,1.152,'teak')
    for k in [-1,0,1]:arch(f,k*3.106,9.778,1.661,2.913)
    segment('钟楼 · 拱窗、檐口与十字架')
    for z,sz,h,m in [(17.38,9.677,9.279,'render'),(22.002,10.263,.532,'chalk'),(25.847,7.984,7.257,'shell'),(29.421,8.221,.523,'chalk'),(31.976,6.741,4.716,'putty'),(34.433,7.314,.324,'chalk')]:
        box((-.694,-15.226,z),(sz,sz,h),m)
    for i in range(4):
        f=Facade(i*pi*.5,4.839,0,-.694,-15.226)
        if i!=2:
            if art.mid:rose(f,0,.113,18.931,1.946)
            else:f.line((0,0,18.931),(0,.181,18.931),1.949,'lake',8)
        g=Facade(i*pi*.5,4.003,0,-.694,-15.226)
        h=Facade(i*pi*.5,3.384,0,-.694,-15.226)
        for j in [-1,0,1]:
            arch(g,j*2.096,25.266,1.399,4.26,'lake')
            arch(h,j*1.801,31.479,1.111,2.655,'dark')
        for s in [-1,1]:g.block(3.714*s,.076,25.793,.303,.286,6.674,'chalk')
    lathe(-.694,-15.226,[(34.557,5.087),(34.82,4.827),(37.584,1.09),(37.876,.663)],'grey',4,pi/4)
    box((-.694,-15.226,39.602),(.272,.291,3.796),'sign')
    box((-.694,-15.226,40.221),(2.601,.291,.245),'sign')

def beidi():
    from halls import gable as raised_roof
    segment('北帝庙 · 石埕与五间灰砖墙')
    box((0,0,.165),(20.804,8.503,.584),'grey')
    box((0,0,.481),(20.866,8.536,.112),'stone')
    box((0,.558,2.752),(20.051,6.821,4.593),'dust')
    for i in range(3):
        box((0,-4.472+i*.224,.081+.089*i),(5.324-.256*i,.882,.185+i*.176),'stone')
    for s in [-1,1]:
        box((s*9.807,0,2.721),(.422,8.047,4.555),'dust')
        box((s*9.827,0,.941),(.493,8.114,.849),'stone')
    for a,d,w in [(pi,3.97,20.027),(pi*.5,10.025,8.021),(-pi*.5,10.025,8.021)]:
        f=Facade(a,d)
        f.block(0,.013,.955,w,.102,.808,'stone')
        f.block(0,.038,1.367,w,.146,.132,'grey')
        for i in range(5 if art.high else 0):
            f.block(0,.019,1.867+i*.594,w,.053,.048,'grey')
        for i in range(5 if a==pi else 2):
            x=(i-2)*3.978 if a==pi else (i-.5)*3.576
            f.block(x,.057,3.246,1.337,.101,1.195,'stone')
            f.block(x,.124,3.246,1.104,.083,.933,'charcoal')
            if art.mid:
                for k in range(5):f.block(x+(k-2)*.19,.193,3.246,.063,.079,.996,'lime')
    segment('门内 · 朱门、石窗与圆形漏花')
    f=Facade(0,2.856)
    f.block(0,.061,1.054,19.504,.168,1.05,'stone')
    for s in [-1,1]:
        x=s*.974
        f.block(x,.128,2.106,1.935,.227,3.225,'red')
        f.block(x,.254,2.096,1.641,.066,2.89,'cinnabar')
        if art.mid:
            for j in range(5):
                for k in range(7):f.ball(x+(j-2)*.351,.314,2.09+(k-3)*.434,.054,.039,.054,'gold',7,3)
            f.ball(s*.288,.344,2.048,.178,.068,.185,'bronze',9,5)
            for k in range(14):
                u=tau*k/14;v=tau*(k+1)/14
                f.line((s*.288+.142*cos(u),.425,1.942+.142*sin(u)),(s*.288+.142*cos(v),.425,1.942+.142*sin(v)),.024,'gold')
        f.block(s*2.024,.215,2.188,.188,.31,3.457,'wood')
        art.lattice(f,s*4.131,2.189,2.982,3.347,4)
        x=s*7.931
        f.block(x,.038,2.762,3.395,.185,2.745,'stone')
        f.block(x,.123,2.762,3.165,.14,2.551,'grey')
        if art.mid:
            for k in range(32):
                a=tau*k/32;b=tau*(k+1)/32
                for r,th,m in [(1.102,.114,'lime'),(.947,.048,'stone'),(.354,.058,'stone')]:
                    f.line((x+r*cos(a),.265,2.762+r*sin(a)),(x+r*cos(b),.265,2.762+r*sin(b)),th,m,7)
                if k%2==0:
                    b=a+pi/8
                    f.line((x+.355*cos(b),.26,2.762+.355*sin(b)),(x+.925*cos(a),.26,2.762+.925*sin(a)),.044,'stone',6)
    f.block(0,.173,3.785,4.377,.433,.228,'wood')
    segment('外檐 · 门廊、石础、雕花门楣')
    c=Facade(0,3.855)
    for u in [-9.637,-5.972,-2.341,2.341,5.972,9.637]:
        art.column(c(u,0,.518),3.996,.201,abs(u)>5)
        if art.mid:art.bracket(c,u,4.361,.615)
    c.block(0,.031,4.286,19.872,.35,.493,'red')
    art.frieze(c,19.741,4.222,.165)
    if art.mid:
        for s in [-1,1]:
            art.lantern(c,s*3.215,3.871,.712)
            art.lantern(c,s*7.964,3.913,.581)
    art.plaque(Facade(0,4.331),'北帝庙',0,4.12,3.367,.979,'ink','gold')
    raised_roof(20.588,9.407,5.041,2.037,.547,True)

def zuge():
    from halls import gable as lifted
    segment('石铺内埕 · 级石与排水槽')
    box((0,0,.073),(32.732,14.036,.296),'grey')
    if art.mid:
        for i in range(15):
            for j in range(8):
                box(((i-7)*1.287,-1.712-j*.691,.219),(1.27,.677,.048),rng.choice(['pale','stone','pale','ivory']))
        for s in [-1,1]:
            box((s*9.426,-4.274,.23),(.223,5.534,.041),'charcoal')
            for j in range(32 if art.high else 0):box((s*9.426,-1.625-j*.173,.269),(.248,.057,.039),'grey')
    def wall(f,w,h,slots):
        f.block(0,0,.712,w,.143,.996,'stone')
        f.block(0,.055,1.209,w+.058,.155,.132,'grey')
        f.block(0,.031,1.296,w+.033,.184,.054,'lime')
        brickwork(f,0,(h+1.317)/2,w-.017,h-1.317,slots,.413)
        f.block(0,.041,h-.203,w,.147,.263,'lime')
        if art.high:
            for i in range(round(w/1.423)):
                f.block((i+.5)*1.423-w/2,.087,.727,.018,.022,.882,'dust')
    def carved(f,u,z,w):
        f.block(u,.085,z,w+.231,.204,1.927,'ivory')
        f.block(u,.196,z,w,.129,1.658,'back')
        if art.mid:
            n=6 if art.high else 3
            for k in range(n):
                x=u+w*((k+.5)/n-.5)
                f.block(x,.276,z,.065,.075,1.683,'teak')
                if art.high:
                    for s in [-1,1]:
                        f.beam((x,.297,z+s*.737),(x+w/n*.51,.297,z+s*.445),.038,'timber')
                        f.beam((x,.297,z+s*.737),(x-w/n*.51,.297,z+s*.445),.038,'timber')
            for s in [-1,1]:
                f.block(u,.313,z+.842*s,w+.212,.18,.108,'wood')
                f.block(u,.32,z+s*.381,w,.122,.078,'timber')
        f.block(u,.217,z-.964,w+.407,.453,.114,'stone')
    segment('正厝 · 五开间砖木厅堂')
    box((0,3.048,.414),(20.246,8.476,.479),'stone')
    box((0,3.587,2.793),(19.969,7.169,4.312),'mortar')
    for i in range(3):
        box((0,-1.497+i*.199,.268+.065*i),(5.223-.343*i,.694,.19+.137*i),'stone')
    f=Facade(0,0)
    slots=[(0,2.362,4.546,3.391)]+[(s*x,2.654,2.736,2.479) for s in [-1,1] for x in [4.251,7.875]]
    wall(f,19.934,4.799,slots)
    art.lattice(f,0,2.361,4.572,3.458,6)
    for s in [-1,1]:
        art.lattice(f,s*4.247,2.657,2.836,2.544,4)
        carved(f,s*7.864,2.567,2.225)
        f.block(s*2.385,.211,2.331,.183,.23,3.604,'wood')
    f=Facade(0,.97)
    for x in [-9.677,-6.048,-2.421,2.421,6.048,9.677]:
        art.column(f(x,0,.637),3.81,.176,True,True)
        if art.mid:art.bracket(f,x,4.217,.493)
    f.block(0,.066,4.272,19.732,.283,.379,'wood')
    if art.mid:
        for s in [-1,1]:
            art.lantern(f,s*1.742,3.991,.562)
            for k in range(5):
                f.block(s*(2.87+k*1.405),.198,4.276,1.256,.059,.226,'timber')
                if art.high:f.ball(s*(2.87+k*1.405),.232,4.276,.147,.028,.09,'cream',8,3)
    f=Facade(pi,7.177)
    wall(f,19.975,4.761,[(u,2.69,1.746,1.983) for u in [-7.591,-3.8,0,3.8,7.591]])
    for u in [-7.591,-3.8,0,3.8,7.591]:carved(f,u,2.69,1.488)
    with section_at('正厝 · 燕尾脊',0,2.984):
        lifted(20.384,9.106,4.991,2.122,.501,False)
    for s in [-1,1]:
        with section_at(('左' if s<0 else '右')+'护厝',s*13.111,0):
            segment('外墙 · 红砖与花岗岩石窗')
            box((0,0,2.131),(6.077,13.993,3.941),'mortar')
            f=Facade(0,7.001)
            wall(f,6.067,4.02,[(-1.35,2.411,1.783,1.967),(1.35,2.411,1.783,1.967)])
            for x in [-1.35,1.35]:carved(f,x,2.411,1.544)
            f=Facade(pi,7.002)
            wall(f,6.023,4.018,[(0,2.377,2.07,2.012)])
            carved(f,0,2.377,1.781)
            f=Facade(s*pi*.5,3.041)
            wall(f,13.958,3.947,[(u,2.354,1.573,1.971) for u in [-4.48,0,4.48]])
            for u in [-4.48,0,4.48]:carved(f,u,2.354,1.294)
            segment('内埕 · 侧门与连廊')
            f=Facade(-s*pi*.5,3.041)
            wall(f,13.978,3.937,[(s*2.334,1.897,2.223,3.042),(s*5.262,2.356,1.801,2.086)])
            art.lattice(f,s*2.334,1.898,2.207,3.087,3)
            carved(f,s*5.262,2.356,1.541)
            f.block(s*2.334,.236,.355,2.566,.63,.242,'stone')
            with section_at('灰瓦与山墙',0,0,0,pi*.5):
                gable(14.622,6.647,4.099,1.829,'tea','grey','dust',.191)
    segment('前埕 · 瓦顶院墙与门框')
    f=Facade(0,6.681)
    for s in [-1,1]:
        x=s*5.988
        f.block(x,0,1.086,8.088,.396,1.901,'mortar')
        f.block(x,.017,.446,8.14,.472,.641,'stone')
        if art.high:brickwork(Facade(0,6.893),x,1.399,8.033,1.214,(),.408)
        f.block(x,0,2.04,8.187,.571,.154,'tea')
        f.block(x,0,2.194,8.183,.435,.147,'umber')
        if art.high:
            for j in range(45):
                u=x+(j-22)*.179
                f.line((u,-.224,2.276),(u,.26,2.177),.076,'tile',6)
        f.block(s*1.914,.019,1.584,.441,.669,3.072,'stone')
        f.block(s*1.914,.039,.522,.622,.831,.777,'grey')
    f.block(0,0,3.263,4.226,.606,.482,'teak')
    if art.mid:art.frieze(f,4.346,3.332,.353)
    with section_at('埕门 · 瓦盖',0,-6.643):
        gable(4.855,1.466,3.637,.507,'tea','roof','tile',.156)

def theatre_lobby(f,w,bays,h,canopy=2.947):
    f.block(0,0,.063,w+.608,.637,.198,'stone')
    f.block(0,.041,h*.5,w,.191,h,'glass')
    pitch=w/bays
    for i in range(bays):
        u=(i-(bays-1)*.5)*pitch
        f.block(u,.186,h*.524,pitch-.153,.147,h*.921,'glass' if i%3 else 'glazed')
        if art.mid:
            for t in [-1,1]:
                x=u+t*pitch*.232
                f.block(x,.266,1.792,pitch*.451,.118,3.462,'bottle' if (i+t)%3 else 'glasslit')
                f.block(x,.364,.352,pitch*.456,.079,.533,'bronzed')
                f.block(x,.372,3.412,pitch*.462,.084,.132,'iron')
                f.block(x-t*.22*pitch,.363,1.746,.068,.118,3.369,'iron')
                if art.high:
                    f.block(x-t*pitch*.143,.466,1.61,.047,.063,.853,'brass')
                    for z in [1.243,1.989]:f.block(x-t*pitch*.143,.424,z,.047,.158,.049,'brass')
            f.block(u,.291,(h+3.523)/2,.082,.153,h-3.446,'iron')
        f.block(u-pitch*.5,.306,h*.5,.139,.294,h,'iron')
    f.block(w*.5,.306,h*.5,.139,.294,h,'iron')
    for i in range(5):
        f.block(0,.34,3.481+(h-3.548)*i/4,w,.161,.111,'iron')
    f.block(0,canopy*.5,4.101,w+.642,canopy,.183,'skyglass')
    f.block(0,canopy,4.093,w+.841,.183,.339,'putty')
    if art.mid:
        for i in range(bays+1):
            u=(i-bays*.5)*pitch
            f.block(u,canopy*.5,3.978,.121,canopy,.158,'iron')
            if i%2==0:f.line((u,.344,5.653),(u,canopy-.166,4.199),.042,'iron',6)
            if art.high:
                for k in range(4):f.block(u,canopy*(.111+.21*k),3.884,.077,.25,.046,'opal')

def puppet():
    # The local facade is on the side facing Quanshan Road. A pair of curved
    # brick sails frames the glazed entrance, with a smaller fly tower behind it.
    segment('红砖剧场 · 大小剧场与白石勒脚')
    box((0,1.531,4.964),(54.093,27.961,10.072),'oxide')
    box((0,1.531,.811),(54.237,28.084,1.68),'stone')
    box((-8.536,4.634,13.533),(25.572,20.823,7.769),'rough')
    box((-8.536,4.627,17.491),(25.82,20.994,.312),'putty')
    box((-10.411,7.712,19.644),(18.723,11.343,4.444),'oxide')
    box((-10.411,7.712,21.931),(19.084,11.651,.278),'stone')
    box((16.033,5.314,11.198),(19.374,17.184,2.832),'dust')
    for x,w,h,y in [(-10.41,18.775,21.764,13.425),(16.037,19.453,12.615,13.954)]:
        f=Facade(pi,y,0,x)
        for j in range(8):
            u=(j-3.5)*w/8
            f.block(u,.031,h-1.644,w*.092,.137,1.966,'iron')
            if art.mid:
                for k in range(8):f.block(u,.154,h-2.491+k*.241,w*.094,.115,.066,'grey')
    segment('后台 · 出入口、窗列与墙垛')
    for a in [pi,pi*.5,-pi*.5]:
        rear=a==pi
        f=Facade(a,15.525 if rear else 27.053,0,0,0 if rear else 1.531)
        w=54.103 if rear else 27.988
        f.block(0,.141,9.988,w+.265,.42,.267,'putty')
        n=13 if rear else 7
        for j in range(n):
            x=(j-(n-1)*.5)*w/n
            f.block(x-w/n*.5,.128,5.059,.333,.393,9.907,'rough')
            if rear and j in [1,5,6,11]:
                f.block(x,.044,2.802,3.62,.172,5.629,'iron')
                f.block(x,.426,5.73,4.01,1.732,.283,'stone')
                if art.high:
                    for k in range(22):f.block(x,.187,.226+.233*k,3.381,.078,.051,'dust')
            elif art.mid:factory_window(f,x,3.781,w/n-.931,3.437,4,5)
            else:f.block(x,.071,3.781,2.786,.169,3.411,'glass')
            if art.mid:factory_window(f,x,7.866,w/n-.946,1.84,4,2)
    segment('巨帆 · 两片砖幕曲墙和金属压边')
    def sail(left,right,a,b,bow):
        n=40 if art.high else 16 if art.mid else 6
        def height(t):return a+(b-a)*t-3.774*sin(pi*t)
        def pt(t,u,back=0):
            return V((left+(right-left)*t,-13.123-bow*sin(pi*t)+back,9.166+u*(height(t)-9.166)))
        lower=[pt(i/n,0) for i in range(n+1)]
        top=[pt(i/n,1) for i in range(n+1)]
        back=[pt(i/n,1,.573) for i in range(n+1)]
        base=[pt(i/n,0,.573) for i in range(n+1)]
        panel([lower,top],'oxide');panel([base,back],'rough',True)
        panel([top,back],'putty');panel([base,lower],'dust',True)
        for k in [0,-1]:panel([[lower[k],base[k]],[top[k],back[k]]],'putty',k==0)
        for i in range(n):
            tube(top[i],top[i+1],.136,'chalk',7)
            tube(lower[i],lower[i+1],.12,'putty',6)
        if art.mid:
            for i in range(1,n):
                x=i/n
                rod(pt(x,0,-.042),pt(x,1,-.042),.066,'baked')
                if art.high:
                    j=1
                    while 9.166+.223*j<min(height(x),height(x-1/n)):
                        a0=pt(x-1/n,0,-.032)+ez*(.223*j)
                        b0=pt(x,0,-.032)+ez*(.223*j)
                        rod(a0,b0,.028,'tea');j+=1
        if art.high:
            for i in range(0,n+1,4):
                u=i/n
                rod(pt(u,.861,.559),pt(u,0,3.319),.17,'dust')
    sail(-27.022,-4.189,24.616,10.362,2.21)
    sail(-3.739,26.955,11.953,21.489,1.939)
    segment('临街门厅 · 玻璃雨棚和剧院字牌')
    theatre_lobby(Facade(0,12.49,0,5.425),20.294,7,9.474,3.426)
    for x,w in [(-24.248,5.737),(21.331,11.426)]:
        f=Facade(0,12.491,0,x)
        for k in range(3 if x<0 else 5):
            u=(k-1)*1.61 if x<0 else (k-2)*1.979
            f.block(u,.197,5.212,.771,.427,7.016,'back')
            if art.mid:
                for j in range(7):f.block(u,.433,2.171+j,.687,.076,.927,'skyglass')
    screen=Facade(0,15.227)
    screen.block(5.351,0,10.354,16.476,.193,2.129,'oxide')
    if art.mid:
        for u in [-2.4,1.5,5.4,9.3,13.2]:screen.block(u,-1.022,10.22,.173,2.12,.169,'iron')
    art.lettering(screen,'泉州木偶剧院',5.351,.139,10.354,15.875,1.63,'gold')
    segment('原创浮雕 · 提线、帆影与波纹')
    v=Facade(0,12.551,0,-12.998)
    v.block(0,.042,4.881,15.878,.328,7.776,'tea')
    v.block(0,.238,4.881,15.531,.131,7.415,'shell')
    if art.mid:
        for i in range(6):
            for j in range(49):
                def p(k):return (-7.428+.303*k,.34,1.739+i*.238+.332*sin(.419*k+.48*i))
                v.line(p(j),p(j+1),.064,'bronzed',6)
        for u in [-4.301,0,4.301]:
            v.beam((u-1.534,.399,7.781),(u+1.498,.399,7.486),.142,'bronzed')
            for j in range(5):
                x=(j-2)*.648
                v.line((u+x,.396,7.626-.096*x),(u+.84*x,.402,4.613+.584*cos(j)),.031,'bronzed',5)
            v.line((u,.334,5.77),(u,.573,5.77),.519,'bronzed',18)
            v.ball(u,.508,4.277,.586,.226,.986,'bronzed',9,5)
            for s in [-1,1]:
                v.line((u+.292*s,.472,4.732),(u+1.266*s,.451,4.553+s*.408),.192,'bronzed',8,.109)
                v.line((u+s*.249,.471,3.821),(u+s*.561,.47,2.979),.107,'bronzed',7)

def dance():
    segment('白石基 · 西侧观众入口和侧廊')
    box((0,0,.479),(35.774,73.891,1.101),'pale')
    for i in range(6):box((0,-38.099+.316*i,.079*(i+1)),(19.978,.467,.168*(i+1)),'stone')
    for s in [-1,1]:
        box((s*13.967,-36.887,.608),(7.688,2.266,1.286),'putty')
        box((s*13.967,-36.997,1.297),(7.742,2.277,.155),'chalk')
        box((s*13.904,-30.982,6.527),(7.437,10.114,11.268),'oxide')
    segment('主剧场 · 观众厅、舞台后区及设备屋')
    box((0,-11.637,6.589),(34.844,35.677,11.39),'rough')
    box((0,-2.027,13.676),(20.647,14.639,4.321),'oxide')
    box((0,-2.008,15.874),(20.938,14.887,.229),'putty')
    box((0,-31.673,6.419),(20.389,5.066,11.1),'glass')
    theatre_lobby(Facade(0,34.211,.998),19.897,8,10.782,3.223)
    f=Facade(0,36.083)
    for s in [-1,1]:
        x=s*13.899
        f.block(x,.033,1.634,7.571,.312,.979,'chalk')
        if art.high:
            for k in range(51):f.block(x,.043,2.28+k*.183,7.339,.058,.027,'mortar')
        for j in range(5):
            u=x+(j-2)*1.125
            f.block(u,.058,6.636,.575,.194,6.145,'iron')
            if art.mid:
                f.block(u,.196,6.723,.489,.104,5.804,'glass')
                for k in range(6):f.block(u,.284,4.169+k*1.011,.535,.071,.069,'bronzed')
    f.block(0,.065,11.48,21.058,.616,2.331,'oxide')
    art.lettering(f,'泉州歌舞剧院',0,.421,11.468,14.113,1.614,'gold')
    segment('长侧墙 · 错落竖向格栅和排练厅天井')
    for s in [-1,1]:
        f=Facade(s*pi*.5,17.469,0,0,-12.371)
        for i in range(23):
            u=(i-11)*1.522
            h=4.177+2.477*(.5+.5*cos(i*.769))+.529*(i%3)
            z=6.523+.944*sin(.671*i)
            f.block(u,.121,z,.932,.358,h+.317,'putty')
            f.block(u,.304,z,.68,.143,h,'glass')
            if art.mid:
                for j in range(7):f.block(u,.419,z+h*(j-3)/7,.539,.084,h/7-.059,'glazed' if j in [3,5] else 'bottle')
                f.block(u-.437,.373,z,.104,.498,h+.315,'ivory')
                if art.high:
                    for k in range(32):f.block(u+.611,.047,2.415+k*.279,.536,.11,.049,'baked')
        f.block(0,.011,1.58,35.551,.308,1.244,'chalk')
        f.block(0,.166,2.275,35.597,.451,.144,'putty')
        f.block(0,.144,12.181,35.593,.442,.371,'putty')
        for x in [-16.749,16.717]:
            f.block(x,.272,3.016,1.753,.359,4.118,'iron')
            f.block(x,.701,5.189,2.028,1.92,.198,'chalk')
        with section_at('南排练楼' if s>0 else '北排练楼',s*13.367,18.024):
            box((0,0,5.353),(8.38,24.051,8.788),'oxide')
            box((0,0,9.742),(8.624,24.329,.251),'putty')
            for k in [-1,1]:
                v=Facade(k*pi*.5,4.197)
                v.block(0,.04,1.631,24.122,.217,1.182,'pale')
                for j in range(8):
                    u=(j-3.5)*2.973
                    for z in [3.779,7.515]:
                        if art.mid:factory_window(v,u,z,2.131,2.513,3,3)
                        else:v.block(u,.115,z,2.164,.208,2.501,'glass')
                    v.block(u-1.483,.126,5.918,.314,.327,7.431,'brick')
            for j in range(2):
                x=(j-.5)*4.233
                box((x,0,9.951),(1.904,20.931,.295),'skyglass')
                if art.mid:
                    for k in range(19):box((x,(k-9)*1.126,10.102),(1.988,.091,.076),'putty')
    segment('后楼、两道天井与空中连廊')
    box((0,33.399,5.502),(35.342,6.834,9.243),'brick')
    box((0,33.443,10.118),(35.629,7.084,.232),'putty')
    box((0,18.039,6.485),(18.576,3.572,3.114),'glass')
    box((0,18.039,8.099),(18.715,3.816,.267),'putty')
    box((0,18.039,4.889),(18.673,3.737,.232),'putty')
    for a,y,n in [(pi,36.838,11),(0,-30.041,6),(pi,6.225,6)]:
        f=Facade(a,abs(y))
        for i in range(n):
            u=(i-(n-1)/2)*3.072
            for z in [3.596,7.516]:
                if art.mid:factory_window(f,u,z,2.288,2.412,3,3)
                else:f.block(u,.065,z,2.281,.181,2.352,'glass')
    if art.mid:
        for i in range(13):box(((i-6)*1.478,18.039,6.487),(.093,3.726,3.157),'bronzed')
        for i in [-1,1]:
            for y in [11.014,24.614]:
                box((i*5.373,y,1.166),(4.956,6.489,.363),'pale')
                box((i*5.373,y,1.361),(4.538,6.148,.085),'leaf')
    segment('红色折坡屋面、檐口与天沟')
    def sheet(left,right,z0,z1,start,end):
        p=V((left,start,z0));q=V((right,start,z1))
        shift=ey*(end-start)
        panel([[p,q],[p+shift,q+shift]],'roof')
        panel([[p-.244*ez,q-.244*ez],[p,q]],'putty')
        panel([[p+shift,q+shift],[p+shift-.244*ez,q+shift-.244*ez]],'dust')
        for tip in [p,q]:
            panel([[tip-.246*ez,tip+shift-.246*ez],[tip,tip+shift]],'chalk',tip==p)
            rod(tip,tip+shift,.133,'putty')
        if art.mid:
            n=round((end-start)/(.294 if art.high else .967))
            for k in range(n):
                off=ey*((k+.5)*(end-start)/n)
                tube(p+off,q+off,.049,'tile',5,caps=False)
    sheet(-18.195,-5.066,12.502,14.711,-36.596,-9.187)
    sheet(-5.066,18.195,14.711,12.498,-36.596,-9.187)
    for s in [-1,1]:
        if s<0:sheet(-18.193,-9.875,12.497,14.116,-9.189,6.488)
        else:sheet(9.875,18.193,14.116,12.497,-9.189,6.488)
    sheet(-18.163,5.427,10.322,11.569,30.067,37.217)
    sheet(5.427,18.163,11.569,10.322,30.067,37.217)
    for a,y in [(0,36.251),(pi,9.304)]:
        v=Facade(a,y if not a else -y)
        l=-1 if a else 1
        panel([[v(-18.123*l,0,12.188),v(-5.066*l,0,12.188),v(18.123*l,0,12.188)],[v(-18.123*l,0,12.496),v(-5.066*l,0,14.699),v(18.123*l,0,12.496)]],'oxide',bool(a))
