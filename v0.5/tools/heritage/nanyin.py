"""XINMEN STREET | Nanyin arts hall. Way 1094655263, front towards
New Gate Street. Three authored layers around the same axis and hall floor.
The adjoining rehearsal and office wings remain closed. Geometry only.
"""
from craft import *
import ornament as art
from oldtown import colours,gable as tile_roof
from harbours import place_plan
from shaolin import stage as steps,gable
from halls import hip

floor=.663

def music_hall(key,level):
    colours(level)
    for k,col in [('marble','e1d9c8'),('granite','aaa08e'),('lightstone','cdc4b4'),('plinth','817a6a'),('paving','beb9ad'),('block','978b7f'),('pearl','e4d7c1'),('ash','71675c'),('teawood','83503a'),('porcelain','eee4cb'),('screens','382327'),('paint','7c342a'),('reed','ada885'),('ochre','b09254'),('umber','6c483b'),('ebony','361d1b'),('ceramic','42746b'),('varnish','925637'),('clay','b95839'),('paper','e2ce98'),('seat','812530'),('felt','9e3034'),('velvet','5d2325'),('brass','c19754'),('opal','fee2b5'),('stain','55403c'),('bazaar','285254')]:
        mat=(key=='house' and k in ['clay','granite'])
        material(k,col,.724,stone=('新门街·'+k,col,512,.196) if art.high and mat else None)
    if key=='house':house();return '泉州南音艺苑'
    if key=='stage':dais();return '南音艺苑中心舞台'
    if key=='seats':balcony();return '南音艺苑双层观众席'
    raise ValueError(key)

def moon(g,x,h,r):
    g.line((x,-.056,h),(x,.098,h),r+.154,'lightstone',24)
    g.line((x,.098,h),(x,.142,h),r,'screens',24)
    if not art.mid:return
    n=32 if art.high else 16
    for i in range(n):
        def pt(a,d,v=.182):return (x+cos(tau*a/n)*d,v,h+sin(tau*a/n)*d)
        for d in [r+.019,r*.309]:g.line(pt(i,d),pt(i+1,d),.041,'granite')
        if i%2==0:
            g.line(pt(i,r*.299),pt(i+1,r*.694),.036,'teawood')
            g.line(pt(i+1,r*.694),pt(i,r*.99),.032,'teawood')
            g.line(pt(i+1,r*.694),pt(i+2,r*.299),.032,'teawood')
            g.line(pt(i+1,r*.694),pt(i+2,r*.984),.032,'teawood')
    for i in range(6):
        a=i*pi/3
        g.line((x,.178,h),(x+.29*r*cos(a),.178,h+.29*r*sin(a)),.035,'granite')

def paper_screen(g,x,h,w,d,n=5):
    g.block(x,.064,h,w+.177,.247,d+.223,'ebony')
    g.block(x,.211,h,w,.114,d,'screens')
    g.block(x,.273,h,w-.217,.063,d-.202,'paper')
    for q in [-1,1]:
        g.block(x+.5*w*q,.228,h,.126,.201,d+.231,'wood')
        g.block(x,.24,h+q*.5*d,w+.302,.231,.156,'teawood')
    if art.mid:
        for i in range(n+1):g.block(x+w*(i/n-.5),.341,h,.053,.084,d,'paint')
        for z in [-.315,0,.315]:g.block(x,.345,h+d*z,w,.082,.063,'teawood')
        if art.high:
            for j in range(n):
                u=x+w*((j+.5)/n-.5)
                for q in [-1,1]:
                    g.beam((u-q*.46*w/n,.35,h),(u,.35,h+.317*d),.034,'teawood')
                    g.beam((u-q*.46*w/n,.35,h),(u,.35,h-.317*d),.034,'teawood')

def house():
    f=Facade(0,0)
    parts,walks=steps(floor,0,30.754,-20.04,21.331,24.31,9.223,.81,False)
    heads=[[0,0,30.2,39.674,0,10.687],[0,19.427,5.624,.493,0,5.943]]
    segment('两侧展演与排练厢房 · 红砖石脚')
    parts.append([0,-18.585,30.142,2.799,0,9.711])
    f.block(0,-18.585,5.153,30.142,2.781,9.042,'clay')
    f.block(0,-18.585,1.319,30.282,2.969,1.469,'granite')
    for side in [-1,1]:
        parts.append([side*13.004,0,4.204,39.676,0,9.392])
        parts.append([side*6.746,19.119,8.352,.589,0,9.419])
        f.block(side*13.004,0,5.109,4.182,39.687,8.937,'clay')
        f.block(side*13.004,0,1.218,4.222,39.768,1.279,'granite')
        f.block(side*6.746,19.119,5.04,8.352,.594,8.974,'clay')
        f.block(side*6.746,19.119,1.173,8.357,.786,1.144,'granite')
        f.block(side*6.746,19.119,1.706,8.462,.819,.141,'lightstone')
        g=Facade(side*pi/2,15.112)
        for z,t,m in [(1.911,.14,'lightstone'),(4.884,.229,'pearl'),(5.163,.117,'teawood'),(8.78,.232,'teawood'),(9.09,.166,'pearl')]:
            g.block(0,0,z,39.714,.296,t,m)
        for j in range(-4,5):
            x=4.328*j
            for z in [3.283,6.963]:
                if z>4 and j%3==0:moon(g,x,z,.812)
                else:
                    g.block(x,.051,z,2.285,.134,2.284,'lightstone')
                    g.block(x,.145,z,2.076,.112,2.103,'glass')
                    if art.mid:
                        for k in [-1,0,1]:g.block(x+.581*k,.24,z,.084,.078,2.135,'wood')
                        g.block(x,.244,z+.48,2.09,.066,.075,'wood')
        front=Facade(0,19.862)
        moon(front,side*12.983,3.271,1.04)
        paper_screen(front,side*12.983,6.913,2.512,2.164,6)
        if art.high:
            for i in range(12):
                for j in range(9):
                    p=side*(11.093+j*.467+.106*(i%2))
                    z=2.023+.22*i
                    if (abs(p)-12.983)**2+(z-3.27)**2<1.341**2:continue
                    front.block(p,.013,z,.444,.033,.205,['baked','brick','rough','shrine'][(i*5+j*7)%4])
        inside=Facade(-side*pi/2,-10.893)
        for z in [1.076,4.392,5.424,8.116,9.396]:
            inside.block(0,0,z,37.22,.265,.228,'wood')
        for j in range(-4,5):
            u=j*4.025
            inside.block(u,.051,5.183,.248,.332,9.093,'ebony')
            if j==4:continue
            paper_screen(inside,u+2,2.768,2.722,2.117,6)
            paper_screen(inside,u+2,6.795,2.722,1.887,6)
    f.block(0,19.119,7.043,5.244,.594,5.213,'clay')
    segment('朱门与门厅 · 中轴留空')
    g=Facade(0,19.498)
    for side in [-1,1]:
        for x in [4.696,8.749]:
            art.lattice(g,x*side,2.624,3.528,3.511,5)
            paper_screen(g,x*side,6.785,3.333,2.184,7)
        f.block(side*2.655,19.388,2.694,.276,.713,4.032,'granite')
        f.block(side*2.714,18.269,2.601,.262,1.884,3.857,'wood')
        parts.append([side*2.682,18.471,.278,2.638,0,4.772])
        for j in range(7):f.block(side*2.552,17.512+.251*j,2.621,.051,.231,3.696,'paint')
        for z in [1.243,2.641,4.014]:f.block(side*2.52,18.277,z,.122,1.796,.163,'ebony')
        for x in [3.364,7.062,10.533]:
            art.column((x*side,-20.834,floor),4.176,.185,True)
            parts.append([x*side,20.834,.453,.451,0,4.87])
            art.bracket(Facade(0,20.834),x*side,4.482,.492)
        for j in range(3):art.lantern(Facade(0,20.929),side*(4.257+j*2.725),4.347,.852)
    f.block(0,20.763,4.749,22.546,.556,.466,'wood')
    f.block(0,20.055,5.075,22.649,2.43,.349,'timber')
    art.plaque(Facade(0,21.128),'泉州南音艺苑',0,4.369,5.158,1.106,'ebony','gold')
    paper_screen(Facade(0,19.471),0,7.238,4.103,1.782,9)
    with section_at('门廊燕尾脊',0,-19.937):gable(22.895,4.267,5.24,1.313,.423,False)
    segment('室内天井 · 声学格栅与藻井')
    f.block(0,.643,9.893,23.268,38.034,.514,'teawood')
    f.block(0,1.072,floor+.014,22.12,35.692,.046,'stain')
    for q in [-1,1]:
        f.block(q*6.835,1.228,floor+.042,7.978,34.612,.035,'varnish')
        f.block(q*1.557,1.239,floor+.04,.062,34.701,.038,'ochre')
    if art.mid:
        for j in range(-5,6):f.block(0,.981+j*3.228,9.491,22.046,.167,.291,'ebony')
        for j in range(-4,5):f.block(2.433*j,.767,9.316,.192,37.532,.167,'wood')
        for j in range(-3,4):
            for i in range(-2,3):f.block(i*2.433,j*3.228+.981,9.188,.711,.713,.106,'opal')
    segment('正脊挑檐和两坡厢屋')
    for q in [-1,1]:
        with section_at(('左' if q<0 else '右')+'厢屋面',q*12.784,0,0,pi/2):
            tile_roof(40.796,6.037,9.597,1.482,'ridge','roof','tile',.323)
    f.block(0,0,10.323,22.36,39.636,1.121,'clay')
    with section_at('正厅悬山屋面',0,0,0,pi/2):
        gable(40.817,24.397,10.818,3.817,.723,False)
    place_plan('nanyin-house',parts,heads,walks)

def recital_chair(i):
    f=Facade(0,0)
    segment('圆背红木椅')
    f.block(0,0,.447,.573,.569,.09,'teawood')
    f.block(0,0,.49,.51,.512,.038,'felt')
    for q in [-1,1]:
        for s in [-1,1]:
            f.line((q*.242,s*.233,.016),(q*.216,s*.212,.432),.033,'wood',8,.028)
        f.line((q*.221,-.218,.461),(q*.218,-.223,.906),.033,'wood',8)
        f.line((q*.237,.191,.451),(q*.239,.199,.721),.029,'teawood')
        f.line((q*.227,-.226,.718),(q*.246,.224,.723),.03,'teawood')
        f.line((q*.237,-.221,.183),(q*.237,.221,.183),.021,'wood')
        f.line((-.219,q*.222,.197),(.219,q*.222,.197),.021,'wood')
    for j in range(-4,5):
        f.block(j*.042,-.232,.682,.017,.03,.396,'timber')
    for j in range(12):
        a=lambda k:(.251*cos(k*pi/12),-.201-.087*sin(k*pi/12),.888+.054*sin(k*pi/12))
        f.line(a(j),a(j+1),.027,'teawood',8)
    if not art.mid:return
    if i==0:
        segment('中席 · 拍板')
        for k in range(5):
            u=(k-2)*.059
            f.beam((u,-.207,.552),(u*.931,.156,.552),.049,'timber' if k%2 else 'wood')
            f.ball(u,.14,.553,.025,.031,.024,'teawood')
        f.line((-.144,-.161,.577),(.144,-.161,.577),.013,'red')
        return
    segment({-1:'横抱琵琶',-2:'三弦',1:'洞箫',2:'二弦'}[i])
    if i==-1:
        # The belly and the bent neck are modelled separately. Four strings
        # lie on the soundboard without any timed audio or tune data.
        for k,y in enumerate([.11,.144]):
            def cross(h,x,r):
                return [f(x+r*0,y+r*.39*cos(tau*j/18),h+r*sin(tau*j/18)) for j in range(19)]
            rows=[(-.467,.016),(-.434,.089),(-.364,.143),(-.263,.169),(-.179,.159),(-.014,.104),(.096,.062),(.124,.041)]
            if k==0:
                panel([cross(.691+.138*x,x,r) for x,r in rows],'varnish')
            else:
                panel([[f(x,.184,.691+.138*x+side*r*.946) for side in [-1,1]] for x,r in rows],'paper',True)
        f.line((.041,.134,.697),(.497,.134,.76),.034,'teawood',9,.024)
        f.line((.484,.133,.762),(.561,.016,.818),.032,'wood',9,.024)
        f.block(-.312,.203,.654,.021,.041,.136,'teak')
        for k in range(4):
            f.line((-.319,.223,.638+.013*k),(.493,.173,.741+.011*k),.0025,'pearl',5)
            f.line((.492+.014*k,.129-.023*k,.777),(.491+.014*k,.131-.023*k,.777+(-1)**k*.072),.011,'wood',6,.015)
        for k in range(11):f.block(.099+.028*k,.177,.708+k*.004,.008,.024,.082,'pearl')
    elif i==-2:
        f.block(-.281,.056,.611,.226,.137,.212,'wood')
        f.block(-.282,.133,.611,.191,.021,.176,'reed')
        f.line((-.312,.052,.612),(.594,.052,.849),.026,'wood',9,.017)
        f.line((.589,.051,.847),(.648,.038,.911),.023,'timber',7,.036)
        for j in range(3):
            f.line((-.342,.156,.585+j*.014),(.614,.096,.857+j*.012),.002,'porcelain',5)
            f.line((.542+.033*j,.057,.832+.013*j),(.542+.033*j,.064,.832+.016*j+(-1)**j*.064),.009,'ebony',6,.016)
    elif i==1:
        f.line((-.284,.211,.528),(.232,-.026,1.145),.021,'teawood',11,.018)
        for k in range(6):
            t=.247+k*.077
            f.ball(-.284+.516*t,.23-.237*t,.527+.617*t,.007,.005,.007,'ebony')
        for t in [.085,.179,.82,.917]:f.line((-.284+.516*t,.211-.237*t,.528+.617*t),(-.276+.516*t,.207-.237*t,.537+.617*t),.022,'brass',9)
    else:
        f.line((-.112,-.027,.586),(-.112,.173,.586),.082,'teak',12)
        f.line((-.112,.164,.586),(-.112,.186,.586),.069,'paper',12)
        f.line((-.112,.046,.587),(.111,-.048,1.451),.018,'wood',9)
        for i in range(2):
            f.line((-.112+i*.013,.194,.562),(.087+i*.018,-.03,1.334),.002,'pearl',5)
            f.line((.076+.021*i,-.027,1.342+i*.052),(.192+.021*i,-.027,1.342+i*.052),.008,'teak',6,.016)
        f.line((-.391,.198,.556),(.399,.097,.811),.009,'wood')
        f.line((-.379,.19,.533),(.392,.107,.768),.005,'porcelain')

def dais():
    f=Facade(0,0)
    base=floor+.777
    a,b=-16.287,-5.287
    parts=[];heads=[[0,-5.889,12.43,3.849,0,8.438]]
    walks=[[0,a,b,10,base,base],[0,b-.012,b+1.927,4.423,base,floor]]
    segment('十米台口 · 榫接木台和五级踏步')
    f.block(0,(a+b)/2,floor+.327,9.998,11,.699,'ebony')
    f.block(0,(a+b)/2,base-.058,10.074,11.031,.127,'teawood')
    if art.mid:
        for i in range(35):f.block((i-17)*.285,(a+b)/2,base-.006,.28,10.984,.042,'varnish' if i%3 else 'teawood')
    for side in [-1,1]:
        f.block(3.601*side,b+.037,floor+.349,2.819,.117,.544,'paint')
        f.block(3.601*side,b+.077,floor+.349,2.605,.068,.411,'teawood')
        parts.append([side*3.605,b-.022,2.785,.188,0,base+.053])
        parts.append([side*4.978,(a+b)/2,.156,10.999,0,base+.036])
    for j in range(5):
        z=floor+(5-j)*.777/5
        f.block(0,b+.191+j*.381,(floor+z)/2,4.446,.385,z-floor,'wood')
        f.block(0,b+.217+j*.381,z-.044,4.479,.412,.087,'varnish')
        f.block(0,b+.419+j*.381,z-.067,4.497,.036,.019,'ochre')
    segment('反声板 · 折面与木饰')
    f.block(0,a+.274,5.111,10.384,.547,7.412,'teak')
    f.block(0,a+.592,4.779,9.23,.172,6.311,'paper')
    parts.append([0,a+.281,10.282,.636,0,8.756])
    for q in [-1,1]:
        g=Facade(-q*pi/2,-5.08)
        for j in range(5):
            u=q*(a+1.224+j*2.145)
            g.block(u,0,4.744,2.054,.217,6.611,'wood')
            g.block(u,.136,4.772,1.948,.11,6.39,'teawood')
            for side in [-1,1]:
                x=u+side*.459
                panel([[g(x-side*.46,.333,z),g(x+side*.46,.162,z)] for z in [1.702,7.766]],'paper' if j%2 else 'pearl',side<0)
                g.block(x+side*.467,.208,4.74,.057,.119,6.104,'ochre')
        f.block(7.755*q,-10.961,4.654,5.382,10.486,7.991,'wood')
        parts.append([7.785*q,-10.942,5.403,10.521,0,8.624])
        art.lattice(Facade(0,-5.676),q*7.758,3.233,4.629,4.693,7)
        f.block(7.777*q,-5.654,6.863,5.316,.37,2.566,'ebony')
    segment('背景屏风 · 曲线花饰')
    g=Facade(0,a+.689)
    for side in [-1,1]:
        g.block(side*4.416,.079,4.813,.124,.155,6.263,'ochre')
        g.block(0,.08,4.813+3.038*side,8.941,.166,.108,'ochre')
    for i in range(-5,6):
        g.block(i*.783,.009,4.781,.039,.067,5.967,'ochre')
    g.line((0,.067,4.984),(0,.204,4.984),1.619,'ochre',42)
    g.line((0,.207,4.984),(0,.237,4.984),1.533,'paint',42)
    art.lettering(g,'南音',0,.242,5,1.191,2.418,'paper',True)
    if art.mid:
        for q in [-1,1]:
            for k in range(4):
                for i in range(32):
                    def t(j):
                        x=j/32
                        return (q*(1.812+2.315*x),.12,2.302+k*1.425+.73*sin(x*3.063+.494*k)+.16*sin(x*12.186+.631*k))
                    g.line(t(i),t(i+1),.024,'ochre')
    segment('台口飞檐 · 红柱和挑梁')
    for q in [-1,1]:
        for v in [-5.597,-9.331,-13.271]:
            art.column(f(5.263*q,v,floor),5.703,.216,False)
            parts.append([5.263*q,v,.493,.493,0,6.953])
            art.bracket(Facade(0,v),q*5.263,6.136,.527)
        art.lantern(Facade(0,-5.056),4.453*q,6.043,.911)
    f.block(0,-5.531,6.514,11.575,.521,.627,'wood')
    art.frieze(Facade(0,-5.223),11.198,6.491,.034)
    with section_at('舞台上檐',0,5.742):gable(12.829,4.55,6.972,1.284,.316,False)
    for i in range(6):
        v=-7.649-i*1.314
        f.block(0,v,7.867+.171*i,10.251,1.411,.203,'wood')
        for j in range(-3,4):f.block(j*1.45,v,7.749+.171*i,1.391,1.243,.078,'pearl')
    for i in range(-2,3):
        x=i*1.267;v=-8.799+.493*abs(i)+.156*i*i
        with section_at('第'+str(i+3)+'席',x,-v,base+.038,-.33*i):recital_chair(i)
        parts.append([x,v,.712,.739,.33*i,base+.982])
    place_plan('nanyin-stage',parts,heads,walks)

def balcony():
    f=Facade(0,0);parts=[]
    high=5.174
    heads=[[0,12.58,17.31,6.33,0,5.191]]
    def chair(x,v,z,b):
        f.block(x,v+.222,z+.521,.607,.133,.849,'velvet')
        f.block(x,v-.022,z+.44,.579,.436,.128,'felt')
        if art.high:
            f.block(x,v+.146,z+.686,.553,.063,.427,'seat')
            f.block(x,v+.228,z+.951,.571,.139,.063,'teawood')
            f.block(x,v+.15,z+.216,.138,.174,.424,'ebony')
            for s in [-1,1]:
                f.block(x+s*.309,v-.026,z+.603,.051,.459,.066,'wood')
                f.block(x+s*.309,v-.16,z+.331,.046,.064,.502,'teawood')
            if b:f.block(x,v+.306,z+.814,.093,.014,.049,'brass')
    segment('下层池座 · 8排共160席')
    for q in [-1,1]:
        for row in range(8):
            h=.12+row*.168;v=2.614+row*1.139;x=4.89*q
            f.block(x,v,floor+h/2,7.073,1.142,h,'teawood')
            f.block(x,v,floor+h-.032,7.114,1.153,.076,'paint')
            if art.mid:
                for j in range(10):chair(x+(j-4.5)*.675,v,floor+h,False)
            else:f.block(x,v,floor+h+.393,6.693,.622,.789,'seat')
        parts.append([q*4.89,6.604,7.076,9.104,0,3.136])
    segment('台前茶桌 · 白瓷盖碗与茶盘')
    for q in [-1,1]:
        for j in range(2):
            x=q*(3.106+3.049*j);v=-.197+.193*j
            parts.append([x,v,2.132,1.118,0,1.738])
            f.block(x,v,floor+.776,2.133,1.107,.092,'timber')
            f.block(x,v,floor+.697,1.938,.932,.107,'teawood')
            for a in [-1,1]:
                for b in [-1,1]:f.block(x+.907*a,v+.373*b,floor+.332,.093,.103,.678,'wood')
            if art.mid:
                f.block(x,v,floor+.847,.963,.524,.054,'ebony')
                for k in [-1,0,1]:
                    X=x+.287*k;Y=-v-.038
                    lathe(X,Y,[(floor+.875,.052),(floor+.907,.058),(floor+.946,.091),(floor+.972,.089),(floor+.983,.065),(floor+1.007,.032),(floor+1.028,.029)],'porcelain',12)
                    lathe(X,Y,[(floor+.88,.105),(floor+.893,.119)],'porcelain',10)
                    if art.high:lathe(X,Y,[(floor+.949,.093),(floor+.958,.093)],'ceramic',10)
    segment('楼座与木雕栏板 · 4排共76席')
    f.block(0,12.586,high-.227,17.569,6.476,.458,'ebony')
    f.block(0,12.586,high-.079,17.582,6.482,.147,'teawood')
    f.block(0,9.359,high+.381,17.619,.228,.865,'paint')
    f.block(0,9.359,high+.846,17.799,.279,.127,'timber')
    f.block(0,9.346,high-.104,17.737,.279,.074,'ochre')
    for j in range(15):
        x=(j-7)*1.161
        f.block(x,9.221,high+.381,1.055,.081,.653,'timber')
        f.block(x,9.171,high+.381,.921,.047,.538,'paint')
        if art.mid:
            for q in [-1,1]:
                f.beam((x-.351,9.12,high+.367),(x,9.12,high+.371+.175*q),.034,'ochre')
                f.beam((x+.351,9.12,high+.367),(x,9.12,high+.371+.175*q),.034,'ochre')
            f.ball(x,9.09,high+.371,.086,.04,.091,'brass')
    for q in [-1,1]:
        for row,n in enumerate([9,9,10,10]):
            h=.114+.247*row;v=10.594+row*1.308
            f.block(4.607*q,v,high+h/2,7.829,1.314,h,'teawood')
            if art.mid:
                for j in range(n):chair(q*(4.607+.733*(j-(n-1)*.5)),v,high+h,True)
            else:f.block(4.607*q,v,high+h+.37,6.773,.71,.721,'seat')
        for z in [9.668,15.571]:
            f.block(q*8.516,z,(high+floor)/2,.317,.38,high-floor,'teawood')
            parts.append([q*8.516,z,.332,.391,0,high])
    if art.mid:
        for i in range(-3,4):
            f.block(i*2.388,12.584,high-.467,.222,6.421,.224,'wood')
            for j in [-1,1]:f.block(i*2.388,12.584+j*1.667,high-.595,.437,.526,.095,'opal')
    segment('两侧观演梯 · 28级与观演平台')
    walks=[]
    for q in [-1,1]:
        x=q*9.701
        lo=-.652;end=12.333;n=28
        walks.extend([[x,lo,end,1.876,floor,high],[x,end,15.835,1.876,high,high]])
        for i in range(n):
            h=(high-floor)*(i+1)/n;z=lo+(end-lo)*(i+.5)/n
            f.block(x,z,floor+h/2,1.902,(end-lo)/n+.003,h,'wood')
            if art.mid:f.block(x,z,floor+h-.035,1.904,(end-lo)/n+.031,.073,'teawood')
        f.block(x,14.082,(high+floor)/2,1.897,3.499,high-floor,'teawood')
        f.block(x,15.785,high+.454,2.103,.133,.971,'teak')
        parts.append([x,15.776,1.964,.144,0,high+1])
        for s in [-1,1]:
            a=x+s*.9
            for h in [.159,.567,1.043]:
                f.beam((a,lo,floor+h),(a,end,high+h),.073,'teawood')
                f.block(a,14.083,high+h,.086,3.52,.083,'timber')
            for i in range(15):
                t=i/14
                f.block(a,lo+t*(end-lo),floor+t*(high-floor)+.554,.081,.083,1.087,'timber')
            for z in [13.42,14.55,15.766]:f.block(a,z,high+.557,.119,.112,1.123,'teawood')
            parts.append([a,7.584,.103,16.47,0,high+1.091])
    place_plan('nanyin-seats',parts,heads,walks)
