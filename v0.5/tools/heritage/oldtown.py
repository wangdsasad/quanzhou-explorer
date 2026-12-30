"""Mapped buildings. Keep the photographed edge on local +Z in the game.
Outside the recorded view, volume, spacing and ornament are interpretations."""
from craft import *
import craft
import ornament as art
from streets import shop_palette,casing,fanlight,rosace

def colours(level):
    art.palette(level);shop_palette(level)
    for m,col in [('teak','634a45'),('board','7b3830'),('back','2f211f'),('rough','944832'),('limewash','e7eaf1'),('pale','cac8b9'),('river','729395'),('leaf','477062'),('deep','294542'),('tea','72524a'),('umber','7f594e'),('dove','c6c5c5'),('ivory','e3daca'),('shrine','b77e6f'),('mortar','ceab93'),('baked','a96754'),('rose','bf8372'),('oyster','a58970')]:
        material(m,col,.79)
    if art.high:
        material('stone','b9b3a6',.89,stone=('青灰石','b9b3a6',412,.34))
        material('shrine','b77e6f',.81,stone=('红砖','b77e6f',917,.16))

def oldtown(name,level):
    colours(level)
    if name=='xilan':xilan();return '锡兰世家门楼与涂门街沿街厝'
    if name=='fuzhai':fuzhai();return '花巷傅宅南洋楼'
    if name=='quanxi':quanxi();return '泉西堂'
    if name=='shiphall':shiphall();return '泉州湾古船陈列馆'
    raise ValueError(name)

def gable(w,d,base,rise,ridge='tea',fields='tea',clay='umber',spacing=.217,mid_pitch=.62):
    # Symmetric tile courses over the purlins with separate verge and drip lines.
    for side in [-1,1]:
        f=Facade(pi if side<0 else 0,0)
        def row(t):
            return (t*d*.5,base+rise*(1-t)*(1-.224*t))
        steps=6 if art.high else 3 if art.mid else 1
        rows=[row(j/steps) for j in range(steps+1)]
        surf=[[f(x,v,h) for x in [-w*.5,w*.5]] for v,h in rows]
        panel(surf,fields,True)
        panel([[p-.127*ez for p in a] for a in surf], 'wood')
        for k in [-1,1]:
            for (v,h),(q,r) in zip(rows,rows[1:]):
                f.line((k*(w*.5-.024),v,h),(k*(w*.5-.024),q,r),.125,ridge,7)
            x=k*(w*.5-.27)
            panel([[f(x,v,base-.14) for v,h in rows],[f(x,v,h) for v,h in rows]],'plaster',k>0)
        f.block(0,d*.5,base-.085,w,.135,.196,ridge)
        if art.mid:
            num=round(w/spacing) if art.high else round(w/mid_pitch)
            for j in range(num):
                x=w*((j+.5)/num-.5)
                for (v,h),(q,r) in zip(rows,rows[1:]):
                    tube(f(x,v,h),f(x,q,r),.061 if art.high else .053,clay,5,caps=False)
                if art.high:f.line((x,d*.5-.06,base),(x,d*.5+.093,base-.041),.076,ridge,8)
            if art.high:
                for j in range(1,round(d*1.45)):
                    v,h=row(j/round(d*1.45))
                    f.block(0,v,h+.012,w-.225,.058,.037,ridge)
    box((0,0,base+rise+.038),(w+.25,.3,.24),ridge)
    if art.mid:tube((-w*.5-.18,0,base+rise+.17),(w*.5+.18,0,base+rise+.17),.109,clay,9)

def xilan():
    # Preserve the shop-house row sharing the same 67 m polygon. The modest
    # entry sits between shops. Keep the sign at the original survey offset.
    segment('沿街排屋 · 旧居入口两翼')
    entry=14.963
    for side in [-1,1]:
        length=29.97-side*entry
        count=round(length/3.747)
        x=side*18.27+.5*entry
        box((x,.01,3.48),(length,20.98,7.04),'plaster')
        box((x,.01,7.024),(length+.08,21.12,.211),'grey')
        for direction in [0,pi]:
            f=Facade(direction,10.5,0,x)
            f.block(0,0,.27,length,.13,.59,'stone')
            f.block(0,.03,7.194,length,.214,.43,'sand')
            f.block(0,.086,7.434,length,.308,.115,'lime')
            f.block(0,.16,3.713,length,.56,.218,'crust')
            f.block(0,.214,3.885,length,.71,.112,'cream')
            for k in range(count):
                u=(k+.5-count*.5)*length/count
                if direction==0:
                    f.block(u,.021,1.507,3.39,.096,2.91,'back')
                    f.block(u,.063,3.116,3.59,.184,.756,['board','deep','wood','teak','blue'][(k+side)%5])
                    if art.mid:
                        f.block(u,.151,3.519,3.616,.313,.116,'sand')
                        for j in range(4):
                            a=u+(j-1.5)*.787
                            f.block(a,.099,1.494,.721,.056,2.348,'glasslit' if (k+side)%4==1 else 'glass')
                            f.block(a,.127,.406,.713,.087,.501,'teak')
                            if art.high:
                                for z in [.711,2.351,1.446]:f.block(a,.142,z,.715,.079,.061,'bronze')
                                for s in [-1,1]:f.block(a+s*.349,.161,1.52,.044,.074,2.45,'wood')
                        f.block(u-1.771,.2,1.777,.212,.35,3.57,'lime')
                        f.block(u-1.771,.225,.294,.294,.38,.604,'stone')
                elif art.mid:casing(f,u,1.79,1.55,1.45,2,False)
                casing(f,u,5.438,2.027,1.712,3,(k+side)%5==2,not direction)
                if direction==0 and art.high:
                    for j in range(9):f.block(u+(j-4)*.249,.403,4.824,.026,.045,.764,'iron')
                    for z in [4.49,5.178]:f.block(u,.396,z,2.155,.073,.059,'iron')
        if art.mid:
            f=Facade(side*pi*.5,33.254)
            for j in range(5):
                for z in [1.81,5.41]:casing(f,(j-2)*3.765,z,1.5,1.62,2,False)
    with section_at('锡兰世家',entry,0):
        xilan_gate()

def xilan_gate():
    segment('门楼 · 石踏跺和边框')
    f=Facade(0,10.50)
    box((0,0,2.036),(6.65,20.865,4.182),'plaster')
    for j in range(2):f.block(0,.239-j*.148,.046+.092*j,4.874-j*.18,.595,.101,'stone')
    for s in [-1,1]:
        f.block(s*2.77,.012,1.96,1.056,.279,3.97,'stone')
        f.block(s*1.813,.064,1.521,1.119,.169,2.825,'rough')
        f.block(s*1.586,.129,.487,.802,.27,.913,'stone')
        if art.high:
            for j in range(13):f.block(s*1.773,.164,.991+j*.133,1.026,.044,.019,'mortar')
        for i in [1.222,2.275]:
            f.block(s*i,.194,1.499,.215,.29,2.876,'teak')
            f.block(s*i,.228,.228,.278,.341,.473,'stone')
    segment('木门 · 门簪及铜环')
    f.block(0,.053,1.435,2.27,.213,2.597,'back')
    for i in range(10):
        u=(i-4.5)*.217
        f.block(u,.156,1.407,.21,.041,2.426,'teak' if i%3 else 'wood')
        if art.high:
            for j in range(4):f.block(u+rng.uniform(-.083,.083),.18,1.411,.006,.011,rng.uniform(1.92,2.342),'umber')
    for s in [-1,1]:
        for z in [.336,.877,2.37]:
            f.block(s*.552,.192,z,1.062,.102,.097,'back')
            if art.high:
                for j in range(5):f.ball(s*(.154+.197*j),.251,z,.026,.018,.026,'bronze')
        f.line((s*.233,.221,1.479),(s*.233,.263,1.479),.104,'bronze',13)
        if art.mid:
            for j in range(16):
                def point(k):return (s*.233+.078*cos(k*pi/8),.293,1.418+.09*sin(k*pi/8))
                f.line(point(j),point(j+1),.014,'brass')
    segment('朱红横匾 · 右起锡兰世家')
    f.block(0,.184,3.16,4.629,.315,1.085,'back')
    f.block(0,.377,3.214,3.878,.092,.791,'board')
    for s in [-1,1]:
        f.block(s*1.92,.431,3.214,.041,.053,.778,'brass')
        f.block(0,.435,3.214+.367*s,3.85,.042,.032,'brass')
        f.line((s*1.634,.253,2.754),(s*1.634,.579,2.754),.145,'wood',16 if art.mid else 6)
        if art.mid:
            f.line((s*1.634,.58,2.754),(s*1.634,.604,2.754),.112,'bronze',16)
            rosace(f,s*1.634,.601,2.754,.094,'brass')
    if art.mid:art.lettering(f,'家世兰锡',0,.434,3.215,3.236,.674,'gold')
    segment('门楼硬山与后部屋脊')
    for i,y in enumerate([-7.31,-.113,7.128]):
        with section_at('屋面'+str(i+1),0,y):
            gable(6.958,7.71,4.049,1.499,'charcoal','tea','grey',.176)

def spindle(f,u,z,h=.76,mat='limewash'):
    x,y,_=f(u,0,0)
    if art.high:
        lathe(x,y,[(z+h*a,b) for a,b in [(0,.093),(.09,.092),(.14,.071),(.17,.043),(.33,.091),(.42,.088),(.61,.047),(.79,.029),(.84,.06),(.9,.046),(.92,.085),(1,.085)]],mat,7)
    else:f.block(u,0,z+h*.5,.096,.096,h,mat)

def brickwork(f,x,z,w,h,voids=(),unit=.40):
    if not art.high:return
    rows=round(h/(unit*.405));ht=h/rows
    for k in range(rows):
        y=z-h*.5+ht*(k+.5)
        left=x-w*.5
        j=0
        while left<x+w*.5-.015:
            length=min(unit*(.5 if not j and k%2 else 1),x+w*.5-left)
            a=left+length*.5
            if length>.03 and not any(abs(a-u)<(length+W)*.5-.032 and abs(y-v)<(ht+H)*.5-.021 for u,v,W,H in voids):
                f.block(a,.008,y,length-.014,.019,ht-.011,rng.choice(['shrine']*7+['rose']*3+['baked']))
            j+=1;left+=length

def shutter(f,u,z,w,h):
    f.block(u,.08,z,w,.144,h,'deep')
    for s in [-1,1]:
        f.block(u+s*(w*.5-.034),.166,z,.069,.098,h,'leaf')
        f.block(u,.166,z+s*(h*.5-.048),w,.104,.098,'leaf')
    if art.high:
        count=round(h/.098)
        for k in range(count-1):
            f.block(u,.183,z+h*((k+1)/count-.5),w-.126,.081,.064,'leaf')
    f.block(u,.195,z-.036,w,.119,.091,'leaf')

def fu_window(f,u,z,top):
    f.block(u,.074,z,1.968,.164,2.363,'dove')
    for s in [-1,1]:
        if art.mid:shutter(f,u+s*.43,z,.835,1.98)
        else:f.block(u+s*.43,.168,z,.824,.086,2,'leaf')
        f.block(u+s*.977,.17,z,.174,.24,3.691,'limewash')
        if art.high:
            for i in range(6):
                h=z+(i-2.5)*.565
                for j in range(9):
                    def cur(t):return (u+s*.977+.061*sin(t*tau),.305,h+.487*(t-.5))
                    f.line(cur(j/9),cur((j+1)/9),.016,'oyster',5)
                for k in [-1,1]:f.ball(u+s*.977+k*.032,.315,h+k*.087,.033,.018,.046,'ivory')
    f.block(u,.187,z-1.131,2.29,.502,.126,'limewash')
    if top and art.mid:fanlight(f,u,z+1.071,1.98,.506,'limewash',False)
    if art.high:
        for s in [-1,1]:
            f.line((u+s*.743,.263,z+1.168),(u+s*.743,.267,z+.229),.012,'brass')
            for j in range(4):
                f.ball(u+s*.743,.268,z+1.114-j*.272,.039,.043,.048,'brass')
        f.block(u,.19,z-1.427,1.67,.115,.35,'pale')
        for s in [-1,1]:
            for j in range(8):
                r=.076+j*.01;t=j*.79
                f.ball(u+s*(.467+r*cos(t)),.271,z-1.424+sin(t)*r,.059,.044,.033,'ivory')
        rosace(f,u,.22,z-1.431,.135,'limewash')

def circular_lip(x,v,r,z,h,m,steps,solid=False):
    def p(i,k,y):return (x+k*sin(pi*(i/steps-.5)),-v-k*cos(pi*(i/steps-.5)),y)
    for i in range(steps):
        points=[p(i,r,z),p(i+1,r,z),p(i+1,r,z+h),p(i,r,z+h)]
        faces=[(0,1,2,3)]
        if solid:
            points.extend([(x,-v,z),(x,-v,z+h)])
            faces.extend([(4,1,0),(5,3,2)])
        craft.part.add(points,faces,m)

def fu_column(x,y,z,h):
    box((x,y,z+.252),(.574,.574,.504),'pale')
    if art.mid:
        profile=[(z+a,b) for a,b in [(.48,.323),(.55,.323),(.56,.281),(.62,.283),(.67,.242),(.734,.239),(.796,.204),(1.08,.209),(h- .56,.169),(h-.454,.199),(h-.431,.176),(h-.356,.193),(h-.292,.265),(h-.214,.271)]]
        lathe(x,y,profile,'limewash',18 if art.high else 9)
        if art.high:
            for j in range(12):
                a=j*tau/12
                tube((x+.202*cos(a),y+.202*sin(a),z+.819),(x+.168*cos(a),y+.168*sin(a),z+h-.501),.011,'dove',4)
    else:box((x,y,z+h*.5),(.32,.32,h),'limewash')
    box((x,y,z+h-.162),(.571,.571,.13),'dove')
    box((x,y,z+h-.076),(.647,.647,.165),'limewash')

def fuzhai():
    segment('南洋楼 · 花岗岩承台与砖体')
    box((0,1.11,.242),(14.374,18.398,.604),'stone')
    box((0,1.53,4.276),(14.244,16.994,7.574),'mortar' if art.high else 'shrine')
    front=Facade(0,6.97)
    back=Facade(pi,10.03)
    for f in (front,back):
        for z,t,d,materialName in [(.568,.149,.342,'dove'),(4.057,.112,.21,'ivory'),(4.184,.175,.412,'limewash'),(7.815,.153,.32,'dove'),(8.014,.248,.592,'limewash')]:
            f.block(0,.046,z,14.579,d,t,materialName)
    box((0,1.524,8.104),(14.857,17.571,.172),'limewash')
    box((0,1.524,8.228),(14.657,17.301,.092),'grey')
    for s in [-1,1]:
        f=Facade(s*pi/2,7.123,0,0,1.532)
        segment(('东' if s>0 else '西')+'侧 · 砖缝和窗楣')
        for z in [4.18,7.99,8.383]:f.block(0,.035,z,17.297,.293,.179,'dove')
        for j in range(5):
            u=(j-2)*3.29
            for z in [2.314,5.955]:
                casing(f,u,z,1.566,1.947,2,False)
                if art.mid:
                    for k in [-1,1]:
                        f.beam((u+k*.994,.218,z+1.167),(u,.218,z+1.511),.131,'limewash')
                        if art.high:shutter(f,u+k*.43,z,.83,1.85)
                    rosace(f,u,.246,z+1.282,.107,'ivory')
        brickwork(f,0,4.142,16.989,7.218,[(u*3.29,z,1.59,2.014) for u in range(-2,3) for z in [2.314,5.955]],.49)
    segment('花巷正面 · 绿百叶与连续涡卷窗饰')
    brickwork(front,0,4.193,14.232,7.168,[(x,z,1.966,2.336) for x in [-5.21,5.21] for z in [2.346,5.997]],.358)
    for s in [-1,1]:
        for z in [2.346,5.997]:fu_window(front,5.21*s,z,z>4)
    for f in [front,back]:
        for z in [1.973,5.593]:
            f.block(0,.056,z,1.944,.154,2.806,'back')
            for s in [-1,1]:
                f.block(s*.427,.147,z,.791,.09,2.507,'teak')
                if art.mid:
                    f.block(s*.427,.209,z+.324,.635,.082,1.458,'glass')
                    f.block(s*.427,.205,z-.819,.636,.079,.607,'wood')
                    shutter(f,s*1.888,z+.257,.974,1.893)
                if art.high:
                    for j in range(4):f.block(s*.427,.268,z-.16+.315*j,.607,.047,.035,'brass')
            if art.mid:fanlight(f,0,z+1.391,1.894,.481,'ivory')
    segment('北面 · 半圆台阶和双层弧廊')
    steps=54 if art.high else 24 if art.mid else 10
    for i in range(4):
        circular_lip(0,6.995,3.748-i*.179,i*.144,.147,'stone' if i<3 else 'dove',steps,True)
    for z in [4.035,7.694]:
        for dz,r,t,m in [(0,3.217,.101,'dove'),(.091,3.297,.143,'limewash'),(.234,3.383,.067,'pale'),(.295,3.438,.093,'limewash')]:
            circular_lip(0,6.995,r,z+dz,t,m,steps,True)
    for j in [-1,1]:
        for a in [.439,1.262]:
            for z,h in [(.556,3.495),(4.409,3.31)]:fu_column(j*2.899*sin(a),-6.995-2.899*cos(a),z,h)
    for z in [.585,4.412]:
        for j in range(33):
            a=pi*(j/32-.5)
            if z<1 and abs(a)<.419:continue
            f=Facade(a,2.973,0,0,-6.995)
            f.block(0,0,z+.856,.314,.193,.114,'limewash')
            f.block(0,0,z+.067,.31,.182,.142,'dove')
            if art.mid:spindle(f,0,z+.122,.699)
    segment('南面 · 瓶栏外廊与两侧双窗')
    brickwork(back,0,4.128,14.204,7.131,(),.43)
    for k in [-1,1]:
        for z in [2.346,5.997]:
            for j in [-1,1]:casing(back,k*5.08+j*.574,z,.916,1.855,2,False)
            if art.mid:
                for t in [-1,1]:
                    back.beam((k*5.08+t*1.253,.276,z+1.042),(k*5.08,.276,z+1.634),.115,'limewash')
                if art.high:art.lettering(back,'1937',k*5.08,.291,z+1.244,.724,.213,'back')
    for z in [4.166,7.942]:
        back.block(0,.211,z,6.66,.982,.286,'ivory')
        for x in [-3,-1.231,1.231,3]:fu_column(-x,10.251,z-3.637,3.528)
    rail=Facade(pi,10.589)
    rail.block(0,0,5.189,6.342,.288,.158,'limewash')
    if art.mid:
        for j in range(23):spindle(rail,(j-11)*.267,4.291,.864)

def arch_band(f,x,v,spring,w,rise,depth,mat='ivory',n=19):
    count=n if art.high else 9 if art.mid else 5
    def point(j,k,d=.0):
        a=j*pi/count
        return f(x+(w*.5+k)*cos(a),v+d,spring+(rise+k)*sin(a))
    rows=[[point(i,k) for i in range(count+1)] for k in [0,depth]]
    panel(rows,mat,True)
    panel([rows[0],[point(i,0,-.187) for i in range(count+1)]], 'pale')
    if art.mid:
        for i in range(count):
            for k in [0,depth]:
                tube(point(i,k,.012),point(i+1,k,.012),.036,mat,6,caps=False)
            if art.high:
                tube(point(i,.007,.014),point(i,depth-.007,.014),.012,'crust',4)
    f.block(x,v+.01,spring+rise+depth*.49,.185,.104,depth+.119,mat)

def chapel_window(f,x,z,width,height):
    f.block(x,.057,z,width+.242,.159,height+.164,'pale')
    if art.mid:
        for s in [-1,1]:shutter(f,x+s*width*.249,z,width*.487,height)
        fanlight(f,x,z+height*.499,width,width*.389,'ivory',False)
        arch_band(f,x,.265,z+height*.499,width+.07,width*.409,.151,'lime')
    else:f.block(x,.157,z,width,.079,height,'deep')
    f.block(x,.161,z-height*.5-.126,width+.557,.415,.164,'dove')
    for s in [-1,1]:f.block(x+s*(width*.5+.081),.146,z,.14,.19,height+.093,'ivory')

def quanxi():
    segment('礼拜厅 · 砖砌山墙与侧墙')
    box((0,2.491,1.129),(20.34,23.275,2.351),'stone')
    box((0,2.456,5.362),(20.11,23.19,6.469),'baked')
    box((0,2.46,2.312),(20.47,23.466,.317),'ivory')
    for s in [-1,1]:
        f=Facade(s*pi*.5,10.073,0,0,2.456)
        for z,t,d,m in [(8.448,.34,.503,'shrine'),(8.176,.183,.401,'lime'),(7.867,.142,.251,'pale')]:
            f.block(0,.049,z,23.471,d,t,m)
        segment(('东' if s>0 else '西')+'侧 · 弧拱百叶窗及马齿檐')
        voids=[]
        for j in range(6):
            u=(j-2.5)*3.744
            chapel_window(f,u,4.83,1.652,3.375)
            voids.append((u,4.83,1.792,3.416))
            for z,h,w,m in [(1.172,1.369,1.062,'grey'),(1.162,1.16,.809,'iron')]:
                f.block(u,.165 if m=='grey' else .237,z,w,.084,h,m)
        for j in range(7):
            u=(j-3)*3.744
            f.block(u,.123,5.119,.43,.454,5.68,'rough')
            for z in [2.643,7.613]:f.block(u,.129,z,.613,.563,.36,'ivory')
        if art.mid:
            for j in range(76):f.block((j-37.5)*.301,.22,8.021,.163,.216,.193,'rose')
        brickwork(f,0,5.189,23.126,5.411,voids,.475)
    segment('礼拜厅 · 西街山墙及后墙')
    for v,a in [(9.154,0),(14.058,pi)]:
        f=Facade(a,v)
        craft.part.add([f(-10.082,0,8.448),f(10.082,0,8.448),f(0,0,12.993)],[(0,1,2)],'shrine')
        for s in [-1,1]:
            for dy,col in [(0,'dove'),(-.271,'baked')]:
                f.beam((s*10.22,.081,8.537+dy),(0,.081,13.124+dy),.241,col)
        for u in [-8.313,-5.778,5.778,8.313]:chapel_window(f,u,4.892,1.34,3.11)
        if a:
            for u in [-2.78,0,2.78]:chapel_window(f,u,4.89,1.42,3.35)
            rosace(f,0,.163,9.794,.984,'ivory')
        brickwork(f,0,5.366,20.031,5.764,(),.474)
    with section_at('红棕色礼拜厅坡顶',0,2.459,0,pi*.5):
        gable(23.854,21.127,8.521,4.547,'tea','tea','umber',.214)
    segment('十六级石阶 · 三级拱廊')
    f=Facade(0,9.168)
    f.block(0,.897,1.137,9.66,2.018,2.369,'stone')
    for j in range(16):
        h=.145*(j+1)
        f.block(0,5.151-j*.213,h*.5,9.122,.217,h,'stone')
        if art.mid:f.block(0,5.247-j*.213,h-.018,9.147,.065,.048,'pale')
    for s in [-1,1]:
        f.beam((s*4.653,5.25,.124),(s*4.653,1.811,2.427),.256,'grey')
        if art.mid:
            for j in range(5):
                y=5.151-j*.817
                f.block(s*4.626,y,.632+j*.547,.139,.147,.986,'iron')
            f.beam((s*4.626,5.151,1.131),(s*4.626,1.852,3.321),.101,'iron')
    f.block(0,1.121,6.507,9.494,2.504,.481,'baked')
    f.block(0,1.191,6.806,9.781,2.624,.167,'ivory')
    for i in range(4):
        x=(i-1.5)*2.963
        f.block(x,1.934,4.287,.614,.729,3.967,'baked')
        for z in [2.644,4.879]:f.block(x,1.947,z,.827,.836,.346,'pale')
        if art.high:
            for j in range(11):
                f.block(x,2.304,2.902+j*.172,.613,.044,.147,'shrine' if j%4 else 'rough')
    for x in [-2.963,0,2.963]:
        f.block(x,.031,3.627,2.147,.191,2.641,'teak')
        if art.mid:
            art.lattice(f,x,3.591,1.878,2.443,4)
            fanlight(f,x,4.903,2.107,.756,'pale')
        arch_band(f,x,2.334,4.98,2.362,1.104,.212,'ivory')
        if art.mid:
            for s in [-1,1]:f.block(x+s*1.165,2.133,4.016,.134,.356,1.855,'pale')
    segment('钟楼 · 砖身与白色百叶层')
    box((0,-9.318,9.114),(4.309,4.314,4.786),'baked')
    for z,d,h,m in [(6.96,4.737,.329,'stone'),(10.914,4.478,.209,'lime'),(11.31,4.874,.401,'dove'),(13.826,4.029,4.769,'dove'),(16.087,4.382,.252,'ivory'),(16.307,4.675,.22,'pale')]:
        box((0,-9.319,z),(d,d,h),m)
    for j in range(4):
        f=Facade(j*pi*.5,2.021,0,0,-9.319)
        for x in [-.766,.766]:chapel_window(f,x,13.301,.958,2.384)
        for s in [-1,1]:f.block(s*1.829,.071,13.79,.329,.357,4.353,'ivory')
        if not j:
            rosace(f,0,.173,9.091,.992,'cream')
            f.block(0,.185,7.594,3.047,.21,.684,'ivory')
            if art.mid:art.lettering(f,'泉西堂',0,.299,7.626,2.36,.535,'teak')
    segment('尖顶与十字架')
    lathe(0,-9.318,[(16.384,3.288),(16.799,2.682),(17.627,2.218),(21.708,.21)],'ivory',4,pi*.25)
    for k in range(4):
        a=pi*.25+k*pi*.5
        tube((2.312*cos(a)*1.414,-9.318+2.312*sin(a)*1.414,16.415),(.133*cos(a),-9.318+.133*sin(a),21.681),.085,'grey',5)
    box((0,-9.318,22.541),(.163,.165,2.37),'red')
    box((0,-9.318,22.852),(1.536,.163,.159),'red')

def shiphall():
    # Footprint from the temple's east side. The roof outlines and the
    # relief at the entrance are interpretive details for this game.
    from halls import hip
    segment('展厅 · 石台明和红墙')
    box((0,.852,.327),(23.97,30.206,.831),'stone')
    box((0,1.355,3.761),(23.277,29.044,6.08),'wall')
    box((0,1.355,6.86),(23.491,29.339,.48),'wood')
    box((0,1.355,7.168),(23.897,29.514,.169),'tile')
    for j in range(5):
        f=Facade(0,16.018-j*.291)
        f.block(0,-.119,.075+j*.145,12.422-j*.078,.332,.156,'stone')
    for s in [-1,1]:
        f=Facade(s*pi*.5,11.645,0,0,1.352)
        segment(('东' if s>0 else '西')+'侧 · 石勒脚与高窗')
        f.block(0,.012,1.332,28.991,.21,1.26,'stone')
        f.block(0,.057,1.926,29.116,.312,.164,'grey')
        f.block(0,.016,5.118,28.782,.095,2.219,'cream')
        for i in range(9):
            x=(i-4)*3.164
            f.block(x,.124,5.116,2.782,.128,1.871,'blue')
            f.block(x,.103,3.076,2.776,.089,1.873,'rough')
            if art.mid:
                for k in range(9):
                    u=x+(k-4)*.296
                    f.block(u,.233,5.121,.052,.09,1.773,'wood')
                    if art.high:
                        for z in [4.554,5.683]:
                            f.beam((u-.144,.254,z),(u,.254,z+.226),.024,'timber')
                            f.beam((u,.254,z+.226),(u+.144,.254,z),.024,'timber')
                for z in [4.334,4.781,5.537,5.913]:f.block(x,.213,z,2.66,.091,.057,'teak')
                if art.high:
                    for j in range(16):
                        f.block(x,.166,2.192+j*.11,2.754,.012,.014,'mortar')
            f.block(x-1.488,.099,3.7,.212,.354,6.263,'cinnabar')
        for z in [4.073,6.173]:f.block(0,.126,z,29.003,.437,.162,'wood')
    segment('门廊 · 木隔扇和悬匾')
    for a,r in [(0,13.182),(pi,15.902)]:
        f=Facade(a,r)
        for i in range(-3,4):
            if a==0 and abs(i)<=1:
                art.lattice(f,i*3.209,2.566,3.124,3.669,5)
                f.block(i*3.209,.089,4.92,3.131,.148,.833,'wood')
            else:
                f.block(i*3.209,.019,2.362,2.944,.127,3.126,'rough')
                f.block(i*3.209,.069,4.968,2.813,.124,1.781,'blue')
                if art.mid:
                    for j in range(10):f.block(i*3.209+(j-4.5)*.252,.156,4.97,.063,.115,1.763,'timber')
            if art.mid:
                f.block(i*3.209,.191,5.928,3.18,.22,.124,'timber')
                for j in [-1,1]:f.block(i*3.209+j*1.543,.131,3.562,.148,.233,5.736,'cinnabar')
    f=Facade(0,14.673)
    for i in range(8):
        u=(i-3.5)*3.192
        art.column(f(u,0,.729),5.571,.201,True)
        if art.mid:art.bracket(f,u,6.043,.515)
    f.block(0,0,5.977,23.683,.555,.518,'timber')
    if art.mid:art.frieze(f,23.318,5.884,.228)
    segment('题字与木船浮雕')
    art.plaque(Facade(0,15.154),'泉州湾古船陈列馆',0,5.371,8.22,1.184,'teak','gold')
    for side in [-1,1]:
        f=Facade(0,13.32,0,side*8.141)
        f.block(0,0,2.851,5.671,.181,1.932,'stone')
        if art.mid:
            for i in range(20):
                def hull(j,h):
                    t=j/10-1
                    return (t*2.128,.143,2.436+h+.391*t*t)
                for h in [0,.097,.185]:f.line(hull(i,h),hull(i+1,h),.056,'grey')
            for x in [-.85,.44]:
                f.line((x,.15,2.527),(x,.15,3.636),.047,'grey')
                for j in range(7):f.line((x,.144,2.818+j*.104),(x+.863-j*.046,.144,2.824+j*.106),.054,'grey',5)
    with section_at('主展厅长跨屋面',0,.421,0,pi*.5):
        hip(33.716,25.423,7.051,2.537,19.819,6.721,.513,1.288)
