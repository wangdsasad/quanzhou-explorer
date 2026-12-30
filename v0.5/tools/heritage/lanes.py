"""Independent structures tied to the lc street survey."""
from craft import *
import craft
import ornament as art
from oldtown import colours,spindle,arch_band,gable,shutter
from streets import rosace,fanlight
from halls import hip,gable as xieshan

def lanes(name,level):
    colours(level)
    if name=='cangjing':cangjing();return '开元寺藏经阁'
    if name=='shijing':shijing();return '安海石井书院'
    if name=='shuixin':shuixin();return '安海水心禅寺'
    if name=='hongyi':hongyi();return '开元寺弘一法师纪念馆'
    if name=='huaxiang':huaxiang();return '花巷天主教堂'
    if name=='zhenji':zhenji();return '花巷真济宫'
    raise ValueError(name)

def gallery(w,d,h,doors=3,plaque=None,depth=1.387):
    segment('墙基与木隔扇')
    box((0,0,.206),(w,d,.493),'stone')
    box((0,depth*.5,h*.5+.17),(w-.327,d-depth-.227,h-.127),'plaster')
    box((0,0,h-.117),(w-.093,d-.095,.254),'wood')
    f=Facade(0,d*.5-depth-.091)
    spacing=(w-.913)/doors
    for j in range(doors):
        u=(j-(doors-1)*.5)*spacing
        if plaque and abs(u)<.001:
            art.lattice(f,u,h*.402+.194,spacing-.268,h*.789,4)
        elif art.mid:
            f.block(u,.092,h*.505+.252,spacing-.473,.128,h*.529,'back')
            for k in [-1,1]:f.block(u+k*(spacing*.5-.283),.193,h*.503+.238,.105,.138,h*.561,'wood')
            for z in [.234,.74]:f.block(u,.183,h*z+.259,spacing-.422,.103,.127,'timber')
            for k in range(7 if art.high else 3):
                n=7 if art.high else 3
                x=u+(k-(n-1)*.5)*(spacing-.536)/n
                f.block(x,.165,h*.482+.24,.058,.092,h*.529,'teak')
                if art.high:
                    f.beam((x-.126,.18,h*.569),(x,.18,h*.613),.032,'teak')
                    f.beam((x,.18,h*.613),(x+.126,.18,h*.569),.032,'teak')
        else:f.block(u,.127,h*.501,spacing-.374,.131,h*.641,'wood')
    segment('前廊 · 柱与横梁')
    f=Facade(0,d*.5-.317)
    for j in range(doors+1):
        u=(j-doors*.5)*spacing
        if art.high:art.column(f(u,0,.407),h-.554,.132,False)
        elif art.mid:
            f.block(u,0,.627,.429,.429,.456,'stone')
            f.line((u,0,.823),(u,0,h-.118),.146,'cinnabar',7,.119)
        else:f.block(u,0,h*.5,.259,.263,h-.064,'cinnabar')
        if art.mid:
            for s in [-1,1]:
                f.beam((u,0,h-.912),(u+.374*s,0,h-.286),.119,'wood')
            f.block(u,0,h-.387,.458,.302,.135,'timber')
    f.block(0,0,h-.338,w-.407,.347,.289,'wood')
    if plaque:
        art.plaque(Facade(0,d*.5-.057),plaque,0,h-.675,5.212,1.013,'ink','gold')
        if art.mid:
            for s in [-1,1]:art.lantern(f,3.227*s,h-.437,.537)
    for a in [-pi*.5,pi*.5,pi]:
        rear=a==pi
        f=Facade(a,(d if rear else w)*.5-.141)
        length=w-.392 if rear else d-depth-.294
        off=0 if rear else (depth*.5 if a>0 else -depth*.5)
        f.block(off,.041,.572,length,.163,.577,'stone')
        f.block(off,.092,.913,length,.185,.106,'grey')
        if art.mid:
            for j in range(max(1,int(length/3.303))):
                u=(j-(int(length/3.303)-1)*.5)*3.261+off
                f.block(u,.093,h*.547,1.564,.111,.922,'grey')
                f.block(u,.151,h*.547,1.399,.081,.768,'back')
                if art.high:
                    for k in range(7):f.block(u+(k-3)*.188,.203,h*.547,.046,.072,.73,'stone')
    segment('硬山顶 · 素瓦与正脊')
    gable(w+.496,d+.661,h,1.323 if d>6 else .881,'charcoal','grey','grey',.27,1.12 if plaque=='大成殿' else .62)

def bamboo(x,y,height):
    if not art.mid:return
    for j in range(5 if art.high else 2):
        jx=x+rng.uniform(-.302,.302);jy=y+rng.uniform(-.22,.22)
        h=height*rng.uniform(.693,1.153)
        a=rng.random()*tau
        d=V((cos(a),sin(a),0))
        def pt(j):return V((jx,jy,.32))+ez*h*j/9+d*.467*(j/9)**2
        for k in range(9):
            tube(pt(k),pt(k+1),.038,'olive',6,.03)
            if k>3:
                v=V((cos(k*3.91+a),sin(k*3.91+a),0))
                tube(pt(k),pt(k)+v*.503+ez*.21,.016,'leaf',5)
                for m in [-1,1]:
                    p=pt(k)+v*.49+ez*.21
                    u=V((v.y,-v.x,0))
                    end=p+v*.396+u*.193*m-ez*.232
                    craft.part.add([p,p+v*.253+u*m*.14+ez*.026,end,p+v*.181+u*m*.027],[(0,1,2,3),(3,2,1,0)],'leaf')

def hongyi():
    segment('准提禅林 · 院落石路和矮墙')
    box((0,0,.036),(29.734,55.455,.137),'stone')
    for s in [-1,1]:
        box((s*14.643,0,1.331),(.332,55.457,2.719),'plaster')
        box((s*14.643,0,2.731),(.526,55.566,.226),'charcoal')
    for x in [-7.769,7.769]:
        box((x,-10.779,.132),(6.71,9.538,.111),'grey')
        box((x,-10.779,.198),(6.351,9.134,.063),'olive')
        box((x,11.268,.139),(6.016,7.977,.167),'grey')
        box((x,11.268,.204),(5.721,7.651,.047),'olive')
        if art.mid:
            for j in [-1,0,1]:
                bamboo(x+.716*j,-11.968+j*.97,4.377)
                bamboo(x+j*.68,10.61+j*.819,4.682)
    if art.high:
        for i in range(3):
            for j in range(54):
                box(((i-1)*1.863,(j-26.5)*1.019,.105),(1.841,1.009,.052),'pale' if j%5 else 'stone')
    for y,w,d,h,n,title,key in [(-23.1,28.75,8.162,4.572,7,'弘一法师纪念馆','前厅'),(-.963,24.426,10.391,5.332,7,None,'中厅'),(21.244,27.449,11.723,5.659,7,None,'后厅')]:
        with section_at(key,0,y):gallery(w,d,h,n,title)
    for s in [-1,1]:
        for k,y in enumerate([-11.706,10.237]):
            with section_at(('东' if s>0 else '西')+'厢'+str(k+1),s*12.126,y,0,-s*pi*.5):
                gallery(13.63 if k==0 else 10.682,4.474,3.894,4 if k==0 else 3,None,.992)

def rose(f,u,v,z,r):
    n=36 if art.high else 16 if art.mid else 9
    for j,m,t in [(1.125,'shell',0),(1.031,'ivory',.063),(.946,'ink',.121)]:
        f.line((u,v+t-.035,z),(u,v+t+.083,z),j*r,m,n)
    if not art.mid:return
    v+=.218
    for j in range(12):
        a=j*pi/6
        def p(h,x,depth=0):return f(u+r*(h*cos(a)-x*sin(a)),v+depth,z+r*(h*sin(a)+x*cos(a)))
        b=[p(.108,0),p(.45,-.098),p(.729,-.146),p(.872,0),p(.729,.146),p(.45,.098)]
        craft.part.add(b,[(0,1,2,3,4,5)],['ruby','golden','lake'][j%3])
        for k in range(6):tube(b[k],b[(k+1)%6],.025*r,'dove',4)
        if art.high:
            tube(p(.612,-.111,.019),p(.612,.111,.019),.025*r,'iron',5)
            f.ball(u+r*.588*cos(a),v+.004,z+r*.588*sin(a),r*.059,.043,r*.059,'ivory',6,4)
    f.line((u,v,z),(u,v+.129,z),.165*r,'golden',14)

def lancet(f,u,z,w,h,kind='lake'):
    if not art.mid:
        f.block(u,.126,z,w,.259,h,kind)
        craft.part.add([f(u-w*.5,.247,z+h*.5),f(u+w*.5,.247,z+h*.5),f(u,.247,z+h*.5+w*.67)],[(0,1,2)],kind)
        return
    f.block(u,.077,z,w+.221,.129,h+.065,'shell')
    f.block(u,.175,z,w,.103,h,kind)
    bottom=z-.5*h;top=z+.5*h
    f.block(u,.179,bottom-.092,w+.394,.277,.151,'ivory')
    for s in [-1,1]:
        f.block(u+s*(w*.5+.049),.235,z,.132,.155,h+.016,'ivory')
    n=12 if art.high else 5 if art.mid else 3
    def point(t,k,v):
        return f(u+(w*.5+k)*t,v,top+(w*.671+k)*(1-abs(t))**.615)
    ring=[point(j/n,0,.219) for j in range(-n,n+1)]
    craft.part.add([f(u,.219,top-.001)]+ring,[(0,j+2,j+1) for j in range(2*n)],kind)
    panel([ring,[point(j/n,.145,.238) for j in range(-n,n+1)]],'ivory')
    if not art.mid:return
    for a,b in zip(ring,ring[1:]):tube(a,b,.035,'ivory',5)
    f.block(u,.263,z+.318*w,.066,.07,h+.644*w,'ivory')
    for k in range(4):f.block(u,.238,z+h*(k-1.5)*.211,w,.074,.041,'iron')
    if art.high:
        for j in [-1,1]:
            for k in range(5):
                v=bottom+h*(k+.5)/5
                for s in [-1,1]:
                    for m in [-1,1]:
                        f.beam((u+w*(j*.249+.205*m),.259,v),(u+w*j*.249,.26,v+h*.097*s),.021,'iron')
            f.block(u+w*j*.245,.251,z,.019,.044,h,'brass')
            f.ball(u+w*.248*j,.252,top+.213*w,.089,.031,.104,'golden')
    f.block(u,.259,top,w,.056,.083,'ivory')

def rail(f,x,w,z):
    f.block(x,0,z+.079,w,.253,.163,'dove')
    f.block(x,0,z+.951,w+.042,.248,.166,'ivory')
    if art.mid:
        n=round(w/.273)
        for k in range(n):spindle(f,x+(k+.5-n*.5)*w/n,z+.143,.763,'ivory')
    else:f.block(x,0,z+.512,w,.096,.586,'dove')
    for j in [-1,1]:
        f.block(x+j*w*.484,0,z+.489,.382,.352,1.053,'ivory')
        f.block(x+j*w*.484,0,z+1.079,.456,.493,.154,'pale')

def huaxiang():
    for k,col in [('blush','e9a6a1'),('pink','dc8b86'),('shell','f3c2b8'),('berry','b96362'),('lake','45748b'),('ruby','af3c54'),('golden','d3984d'),('brickred','ae4840')]:
        material(k,col,.77 if k!='lake' else .28,stone=('风化粉墙',col,519,.18) if art.high and k=='blush' else None)
    segment('弧形后殿与礼拜厅')
    box((0,.742,5.375),(14.889,30.442,10.882),'blush')
    box((0,-1.262,.509),(15.023,34.489,1.135),'stone')
    box((0,-5.66,1.97),(14.991,26.124,1.943),'pink')
    lathe(.135,15.111,[(.02,3.792),(1.112,3.798),(1.137,3.682),(7.846,3.692)],'blush',26)
    lathe(.135,15.111,[(7.652,3.84),(7.913,3.913),(9.626,1.297),(9.888,.142)],'brickred',26)
    for i in range(-2,3):
        f=Facade(pi+i*.533,3.663,0,.135,15.111)
        lancet(f,0,4.882,.92,2.784,'lake')
    for s in [-1,1]:
        segment(('东' if s>0 else '西')+'侧 · 连续尖券与扶壁')
        f=Facade(s*pi*.5,7.452,0,0,.728)
        for z,d,h,m in [(1.124,.369,.243,'shell'),(3.057,.256,.163,'ivory'),(9.834,.203,.181,'pink'),(10.33,.362,.292,'shell'),(10.59,.485,.178,'ivory')]:
            f.block(0,.078,z,30.635,d,h,m)
        for i in range(7):
            x=(i-3)*4.195
            for j in [-1,1]:lancet(f,x+j*.608,6.115,.917,4.123,'lake' if (i+j)%3 else 'river')
            f.block(x,.052,2.118,2.714,.141,1.104,'pink')
            if art.mid:
                for j in [-1,0,1]:
                    f.line((x+j*.713,.117,2.087),(x+j*.713,.201,2.087),.347,'ivory',6)
                    f.line((x+j*.713,.196,2.087),(x+j*.713,.221,2.087),.249,'deep',6)
        for i in range(8):
            x=(i-3.5)*4.195
            f.block(x,.138,5.127,.467,.383,10.307,'pink')
            for z in [1.017,3.13,8.893,9.839]:f.block(x,.198,z,.664,.431,.205,'shell')
            if art.mid:
                f.block(x,.292,5.552,.227,.18,4.221,'shell')
                for k in range(4):f.block(x,.286,9.132+.153*k,.24+.049*k,.196,.12,'blush')
    segment('正面 · 两侧半山墙与圆窗')
    f=Facade(0,14.499)
    for s in [-1,1]:
        craft.part.add([f(0,0,10.457),f(s*7.443,0,10.457),f(0,0,14.305)],[(0,1,2) if s>0 else (2,1,0)],'pink')
        for i in range(2):
            f.beam((s*7.537,.161,10.56+i*.191),(s*2.121,.161,13.301+i*.191),.158,'ivory' if i else 'shell')
        for j in [-1,1]:lancet(f,s*5.137+j*.761,5.626,1.131,3.592)
        rose(f,s*5.144,.12,9.411,1.08)
        f.block(s*7.039,.112,6.884,.476,.636,7.778,'pink')
        for z in [3.438,7.647,10.694]:f.block(s*7.039,.185,z,.642,.688,.176,'ivory')
        x,y,_=f(s*7.039,.096,10.72)
        lathe(x,y,[(10.749,.424),(11.016,.365),(12.712,.083)],'pink',4)
        f.ball(s*7.039,.096,12.762,.129,.129,.136,'ivory',8)
    with section_at('教堂长坡顶',0,.738,0,pi*.5):
        gable(30.783,15.636,10.544,3.929,'berry','brickred','rough',.241)
    segment('石阶和白色石栏台地')
    f=Facade(0,18.681)
    f.block(0,-1.861,2.958,15.234,4.033,.295,'ivory')
    for i in range(18):
        u=-6.924+i*.233;h=.171*(i+1)
        f.block(u,.035,h*.5,.253,.837,h,'stone')
    rail(Facade(0,18.853),2.384,9.918,3.084)
    rail(Facade(0,18.853),-5.038,4.739,3.084)
    for s in [-1,1]:
        rail(Facade(s*pi*.5,7.367,0,0,-16.654),0,4.372,3.084)
    segment('钟楼 · 门洞与彩绘圆窗')
    box((0,-14.254,9.609),(5.462,5.275,13.172),'blush')
    f=Facade(0,16.903)
    f.block(0,.137,4.691,2.653,.335,3.037,'back')
    for j in [-1,1]:
        f.block(j*.618,.253,4.688,1.14,.157,2.974,'teak')
        if art.mid:
            for k in [-1,1]:
                f.block(j*.62,.346,4.698+k*.698,.977,.137,1.163,'wood')
                if art.high:rosace(f,j*.62,.423,4.698+k*.698,.216,'brass')
        f.block(j*1.522,.202,4.648,.342,.221,3.174,'ivory')
    fanlight(f,0,6.161,2.787,1.094,'ivory')
    arch_band(f,0,.333,6.143,2.742,1.127,.276,'shell')
    rose(f,0,.163,10.398,1.642)
    f.block(0,.056,8.246,4.257,.177,1.242,'shell')
    if art.mid:
        art.lettering(f,'天主教堂',0,.187,8.459,2.936,.527,'berry')
        art.lettering(f,'ECCLESIA CATHOLICA',0,.189,7.954,3.994,.294,'berry')
    for s in [-1,1]:
        f.block(s*2.398,.102,9.635,.399,.352,12.928,'pink')
        for z in [3.511,8.898,12.554,15.912]:f.block(s*2.398,.226,z,.597,.432,.212,'shell')
    segment('钟楼 · 四面拱窗与金色十字')
    for z,w,h,m in [(12.812,5.737,.334,'shell'),(13.044,5.982,.149,'ivory'),(16.076,5.911,.263,'shell'),(16.231,6.084,.156,'ivory'),(17.875,4.641,3.226,'pink'),(19.505,4.956,.205,'ivory')]:
        box((0,-14.267,z),(w,w,h),m)
    for j in range(4):
        f=Facade(j*pi*.5,2.332,0,0,-14.269)
        for s in [-1,1]:lancet(f,s*.846,17.603,1.148,1.772,'back')
        if j!=2:
            f=Facade(j*pi*.5,2.642 if not j else 2.754,0,0,-14.266)
            for x in [-1.316,0,1.316]:lancet(f,x,14.23,.767,1.55,'ink')
    lathe(0,-14.266,[(19.585,3.608),(19.776,3.494),(20.192,2.844),(22.842,.299)],'brickred',4,pi*.25)
    for j in range(4):
        a=(j+.5)*pi*.5
        tube((3.517*cos(a),-14.266+3.517*sin(a),19.714),(.19*cos(a),-14.266+.19*sin(a),22.889),.096,'berry')
    box((0,-14.26,23.799),(.144,.151,2.315),'gold')
    box((0,-14.26,24.137),(1.362,.151,.141),'gold')

def shrine_hall(w,d,h,gate):
    segment('石作 · 檐柱与垂花')
    box((0,0,.282),(w,d,.669),'stone')
    box((0,.676,h*.476),(w-.631,d-1.612,h*.886),'wall')
    box((0,0,h-.242),(w-.189,d-.293,.574),'wood')
    f=Facade(0,d*.5-.369)
    f.block(0,0,h-.521,w,.533,.477,'teak')
    if art.mid:art.frieze(f,w-.79,h-.585,.248)
    for s in [-1,1]:
        art.column(f(s*w*.409,0,.539),h-.953,.221,True)
        art.column(f(s*w*.219,0,.539),h-.953,.214,False)
        if art.mid:
            for t in [.409,.219]:art.bracket(f,s*w*t,h-.868,.627)
            art.lantern(f,s*w*.309,h-.854,.694)
        if art.high:
            for k in range(11):
                u=w*.219*s
                f.block(u,.221,1.221+k*.259,.15,.062,.173,'red')
                f.ball(u,.257,1.222+k*.259,.045,.021,.056,'gold')
    f=Facade(0,d*.5-1.45)
    art.lattice(f,0,h*.46,3.963,h*.719,6)
    for s in [-1,1]:
        u=s*w*.316
        f.block(u,.039,2.239,2.368,.147,3.207,'stone')
        f.block(u,.147,2.305,2.111,.166,2.906,'red')
        if art.mid:
            f.line((u,.226,2.521),(u,.322,2.521),.769,'grey',16)
            f.line((u,.327,2.521),(u,.364,2.521),.654,'blue',16)
            for k in range(8):
                a=k*pi/4
                f.line((u,.401,2.521),(u+.615*cos(a),.401,2.521+.615*sin(a)),.036,'yellow',5)
                f.ball(u+.583*cos(a),.392,2.521+.583*sin(a),.112,.079,.129,'tile')
        f.block(u,.297,1.193,1.952,.182,.494,'cream')
        if art.high:
            for j in [-1,0,1]:rosace(f,u+j*.593,.373,1.193,.171,'jade')
    if gate:art.plaque(Facade(0,d*.5+.026),'真济宫',0,h-1.188,3.212,1.067,'board','gold')
    for a in [-pi*.5,pi*.5,pi]:
        f=Facade(a,(w-.631)*.5 if a!=pi else d*.5-.13)
        width=d-1.666 if a!=pi else w-.741
        u=(.66 if a>0 else -.66) if a!=pi else 0
        f.block(u,.019,.866,width,.142,1.118,'stone')
        f.block(u,.075,1.466,width,.201,.139,'grey')
        if art.mid:
            for i in range(4):
                f.block(u+width*(i-1.5)/4,.084,h*.509,.227,.192,h-.36,'red')
    segment('歇山屋面 · 燕尾和双龙')
    hip(w+.812,d+.884,h,1.461,w*.617,d*.336,.662,1.126)

def zhenji():
    segment('花巷 · 两进之间的天井和边墙')
    box((0,.1,.062),(14.814,30.462,.188),'stone')
    for j in [-1,1]:
        box((j*7.273,0,1.617),(.341,29.913,3.319),'wall')
        box((j*7.273,0,3.35),(.533,30.201,.201),'tile')
        if art.mid:
            for k in range(66):
                tube((j*7.041,(k-32.5)*.451,3.465),(j*7.527,(k-32.5)*.451,3.465),.079,'roof',5)
    with section_at('前殿',0,-9.066):shrine_hall(13.31,10.351,4.861,True)
    with section_at('正殿',0,8.108):shrine_hall(13.513,12.195,5.417,False)
    segment('天井石香炉')
    lathe(0,.621,[(.128,1.104),(.263,1.104),(.363,.972),(.411,.946)],'grey',8)
    lathe(0,.621,[(.37,.426),(.604,.319),(.674,.633),(.891,.737),(1.164,.836),(1.24,.928),(1.339,.789)],'bronze',18)
    if art.mid:
        for i in range(12):
            a=i*pi/6
            tube((.332*cos(a),.621+.332*sin(a),1.326),(.476*cos(a),.621+.476*sin(a),1.981),.017,'cinnabar')
        for s in [-1,1]:
            tube((s*.692,.621,1.101),(s*1.132,.621,1.418),.077,'bronze',8)
            tube((s*1.132,.621,1.418),(s*.957,.621,1.582),.085,'bronze',8,.056)

def shijing():
    material('vermillion','985e52',.899,stone=('砖垒','985e52',474,.097) if art.high else None)
    material('sill','81776b',.86)
    material('slate','b8715e',.793)
    segment('书院石埕与红砖围墙')
    box((-.388,0,.03),(23.982,36.662,.137),'stone')
    for s in [-1,1]:
        u=s*11.711-.367
        box((u,.629,1.495),(.354,32.819,3.056),'vermillion')
        box((u,.629,.352),(.43,32.831,.707),'sill')
        box((u,.629,3.091),(.477,32.861,.198),'grey')
    if art.high:
        for k in range(19):
            for j in range(7):
                box(((j-3)*1.689-.473,-15.266+k*.897,.084),(1.673,.879,.046),'pale' if (j+k)%3 else 'stone')
    segment('仪门 · 三跨石柱与两侧短墙')
    f=Facade(0,16.747,0,-1.717)
    f.block(0,-1.499,.252,19.803,4.719,.377,'stone')
    f.block(0,-.971,4.364,12.101,3.441,.296,'wood')
    for j in range(4):
        x=(j-1.5)*3.611
        for v in [.178,-2.62]:
            if art.high:art.column(f(x,v,.399),3.823,.157,True)
            else:f.line((x,v,.399),(x,v,4.193),.172,'stone',7,.152)
            if art.mid:
                art.bracket(f,x,3.794,.599)
                for s in [-1,1]:f.beam((x,v,3.224),(x+.631*s,v,3.929),.152,'timber')
    f.block(0,.186,3.887,11.811,.411,.37,'wood')
    if art.mid:art.frieze(f,10.913,3.923,.246)
    for j in [-1,0,1]:
        u=j*3.616
        g=Facade(0,14.123,0,-1.717)
        art.lattice(g,u,2.095,3.311,3.384,4)
        if j and art.mid:art.lantern(f,u,3.812,.643)
    art.plaque(Facade(0,17.258,0,-1.717),'石井书院',0,3.555,3.316,.974,'teak','gold')
    with section_at('仪门中脊',-1.717,-15.5):
        gable(12.17,5.368,4.309,1.749,'grey','slate','tile',.179,1.13)
        art.crest(Facade(0,0),12.293,6.071,.42,False)
    for s in [-1,1]:
        x=-1.717+s*7.878
        with section_at(('左' if s<0 else '右')+'仪门',x,-15.431):
            box((0,0,1.993),(3.786,4.806,3.798),'vermillion')
            f=Facade(0,2.428)
            f.block(0,0,.477,3.801,.143,.872,'stone')
            f.block(0,.066,2.326,1.322,.166,1.186,'sill')
            f.block(0,.132,2.326,1.127,.111,.982,'back')
            if art.mid:
                for t in range(5):f.block((t-2)*.183,.239,2.336,.071,.103,.964,'stone')
                for i in range(18):f.block(0,.003,1.048+i*.149,3.754,.043,.017,'mortar')
            gable(4.026,5.279,3.762,1.138,'grey','slate','tile',.184,1.13)
            art.crest(Facade(0,0),4.134,4.904,.281,False)
        with section_at(('东' if s>0 else '西')+'庑',s*9.016-.412,-3.684,0,-s*pi/2):
            gallery(17.601,4.794,3.819,5,None,1.028)
    with section_at('拜亭',-.392,1.253):
        box((0,0,.222),(8.971,6.519,.517),'stone')
        for j in [-1,1]:
            for k in [-1,1]:
                art.column((j*3.667,k*2.291,.477),4.269,.205,True)
            f=Facade(0 if j>0 else pi,2.294)
            f.block(0,0,4.381,8.254,.326,.334,'wood')
            if art.mid:
                art.frieze(f,7.69,4.341,.167)
                for m in [-1,1]:art.bracket(f,m*3.655,4.203,.642)
        if art.high:hip(9.351,7.134,4.837,1.268,5.144,2.375,.511,.901)
        else:
            gable(9.351,7.134,4.837,2.116,'ridge','roof','tile',.266,.946)
            art.crest(Facade(0,0),9.366,6.921,.398,False)
    with section_at('大成殿',-.409,11.14):
        gallery(21.113,12.457,5.756,5,'大成殿',2.143)
        art.crest(Facade(0,0),21.706,7.119,.461,False)

def shuixin():
    # The recorded footprint describes the single hall seen beside the tower.
    material('wall','9d5744',.844,stone=('寺墙','9d5744',192,.171) if art.high else None)
    material('roof','b65f42',.782)
    segment('临塔一面 · 红色山墙与橙瓦')
    box((0,0,.34),(19.068,15.481,.836),'stone')
    box((0,1.044,2.612),(18.358,12.682,4.558),'wall')
    box((0,0,4.752),(18.629,14.264,.501),'wood')
    for a in [pi*.5,-pi*.5,pi]:
        f=Facade(a,9.185 if a!=pi else 7.407)
        x=0 if a==pi else (1.042 if a>0 else -1.042)
        w=18.471 if a==pi else 12.612
        f.block(x,.047,.993,w,.124,.614,'stone')
        f.block(x,.097,1.351,w,.223,.139,'grey')
        for j in range(4):
            u=x+w*(j-1.5)/4
            f.block(u,.031,2.812,2.093,.151,1.364,'stone')
            f.block(u,.122,2.819,1.912,.121,1.203,'back')
            if art.mid:
                for k in range(8):f.block(u+(k-3.5)*.217,.194,2.82,.072,.098,1.219,'stone')
                for s in [-1,1]:
                    f.block(u,.21,2.82+s*.319,1.99,.088,.051,'grey')
            if art.high:
                for k in range(16):
                    z=1.482+k*.176
                    f.block(u,.019,z,w/4-.018,.044,.017,'teak')
                    for p in range(6):f.block(u+(p-2.47+.241*(k%2))*w/24,.019,z+.084,.018,.044,.169,'teak')
    segment('廊前木扇与花岗岩柱')
    f=Facade(0,5.329)
    for i in range(-2,3):
        art.lattice(f,i*3.372,2.423,3.039,3.187,4)
    f=Facade(0,6.999)
    for i in range(6):
        u=(i-2.5)*3.373
        art.column(f(u,0,.677),4.094,.191,True)
        if art.mid:
            art.bracket(f,u,4.279,.599)
            for k in [-1,1]:f.beam((u,0,3.581),(u+k*.687,0,4.41),.128,'wood')
    f.block(0,0,4.478,18.842,.46,.412,'timber')
    if art.mid:
        art.frieze(f,17.604,4.422,.247)
        for s in [-1,1]:art.lantern(f,s*3.275,4.225,.758)
    art.plaque(Facade(0,7.288),'水心禅寺',0,3.924,4.089,1.081,'teak','gold')
    segment('侧墙橙瓦与脊饰')
    xieshan(19.652,15.968,5.031,2.554,.704,False)

def cangjing():
    # Centreline alignment is inferred from the footprint behind the altar.
    segment('法堂 · 花岗石须弥座与踏道')
    box((0,0,.359),(21.039,16.617,.784),'grey')
    box((0,0,.767),(21.278,16.781,.194),'stone')
    for side in [-1,1]:
        f=Facade(0 if side==1 else pi,8.014)
        for k in range(5):
            f.block(0,.737-.226*k,.089+k*.17,6.497-.15*k,.39,.179,'pale')
    for j in range(2):
        y=.826+j*4.926
        w=20.322-.765*j;d=15.83-.737*j;h=4.77-.217*j
        segment(('法堂' if not j else '藏经阁')+' · 红砖白石五开间')
        box((0,.367,y+h*.5),(w-1.152,d-2.744,h),'rough')
        box((0,0,y+h+.018),(w+.496,d+.494,.293),'concrete' if 'concrete' in mats else 'pale')
        for i in range(4):
            front=i==0;back=i==2
            width=(w if front or back else d)
            depth=(d if front or back else w)
            r=depth*.5-(1.702 if front else .982 if back else .545)
            f=Facade(i*pi*.5,r,y)
            g=Facade(i*pi*.5,depth*.5-.113,y)
            n=5 if front or back else 4
            span=(width-1.737)/n
            f.block(0,.017,.488,width-1.16,.19,.989,'stone')
            f.block(0,.074,.998,width-1.039,.29,.144,'pale')
            g.block(0,0,h-.183,width+.156,.367,.344,'wood')
            g.block(0,.093,h-.444,width-.462,.253,.147,'timber')
            for k in range(n):
                u=(k-(n-1)*.5)*span
                if front and abs(k-2)<=1:
                    art.lattice(f,u,h*.409,span-.195,h*.777,5)
                else:
                    f.block(u,.064,h*.502,span*.662,.215,h*.51,'stone')
                    f.block(u,.17,h*.511,span*.568,.116,h*.466,'back')
                    if art.mid:
                        for l in range(7):f.block(u+(l-3)*span*.077,.239,h*.511,.066,.059,h*.454,'teak')
                        for a in [-1,0,1]:f.block(u,.244,h*(.517+a*.145),.591*span,.057,.064,'timber')
                    if art.high:
                        for l in range(16):
                            z=1.151+.147*l
                            for sign in [-1,1]:
                                f.block(u+sign*span*.415,.045,z,span*.153,.119,.127,'baked' if (l+k)%4 else 'oxide' if 'oxide' in mats else 'wood')
                if j and i!=2:
                    g.block(u,0,.768,span,.224,.144,'stone')
                    g.block(u,0,.137,span,.164,.177,'grey')
                    if art.mid:
                        for l in range(10):g.block(u+(l-4.5)*span*.097,0,.454,.085,.133,.568,'pale')
            for k in range(n+1):
                u=(k-n*.5)*span
                if i%2 and k in [0,n]:continue
                art.column(g(u,0,.063),h-.331,.185 if not j else .155,True)
                if art.mid:
                    art.bracket(g,u,h-.781,.601)
                    if i==0:
                        for s in [-1,1]:g.beam((u,0,h-1.262),(u+.585*s,0,h-.345),.114,'wood')
        front=Facade(0,d*.5+.19,y)
        art.plaque(front,'法堂' if not j else '藏经阁',0,h-.793,3.591,1.031,'ink','gold')
        if art.mid:
            for s in [-1,1]:art.lantern(front,s*4.639,h-.676,.657)
    segment('两层之间 · 披檐与水口')
    for j in range(4):
        f=Facade(j*pi*.5,0)
        w,d=(21.804,17.323) if j%2==0 else (17.323,21.804)
        rows=[[f(s*w*.5,d*.5,5.146) for s in [-1,1]],[f(s*(w*.5-1.241),d*.5-1.241,5.786) for s in [-1,1]]]
        panel(rows,'roof')
        f.block(0,d*.5,5.121,w,.153,.146,'timber')
        if art.mid:
            n=round(w/(.186 if art.high else .476))
            for k in range(n):
                t=(k+.5)/n-.5
                f.line((t*w,d*.5+.046,5.141),(t*(w-2.482),d*.5-1.251,5.773),.071,'tile',6)
    segment('阁顶 · 屋面与正脊')
    hip(21.918,17.124,10.581,2.559,14.379,5.964,.81,1.324)
