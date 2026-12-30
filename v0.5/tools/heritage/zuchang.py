"""Qingyang stadium precinct. Ring and north annex on OSM 754698891,
754698892. The athletics geometry uses pitch 754698890 as the reference."""
from craft import *
import ornament as art
from sportspark import palette
from railway import curtain,portals
from harbours import place_plan
from math import atan2,ceil,asin
datum=[-2317.187,11653.857]
grass=[-2165.52,11772.126]

def centre(key,level):
    palette(level)
    for k,c in [('bluepane','386988'),('seapane','6093a8'),('dimpane','2b5064'),('stem','8b6945'),('thatch','b39b6c'),('frond','42693d'),('sunleaf','688d4b'),('champagne','f5c856'),('medium','aeafa8'),('stripe','f9f5e9'),('oxide','b4513c'),('tileblue','588aab'),('moss','618a4b'),('sod','689754'),('greyblue','8eabba'),('scarlet','c95043'),('royal','2a5e9b'),('bronze','7e5735'),('meniscus','83abb6')]:
        material(k,c,.22 if k.endswith('pane') else .685,.47 if k.endswith('pane') or k=='champagne' else .032)
    if key=='zuchang':gym();return '晋江祖昌体育馆'
    if key=='annex':annex();return '祖昌体育馆北侧附楼'
    return athletics(key)

def palm(x,v,z,h,k):
    t=k*2.76
    def stem(a):return V((x+.382*sin(t)*a*a,-v-.361*cos(t)*a*a,z+h*a))
    for j in range(6):
        tube(stem(j/6),stem((j+1)/6),.221-j*.015,'stem',9,.212-j*.015)
        if art.high:
            for m in [0,1,2]:tube(stem(j/6+m/18),stem(j/6+(m+.177)/18),.228-j*.015,'thatch',8)
    oval(stem(.969),(.357,.34,.687),'olive',8,5)
    for i in range(13 if art.mid else 7):
        ang=i*2.4+t
        outward=V((cos(ang),sin(ang),0))
        cross=V((-sin(ang),cos(ang),0))
        def mid(s):
            return stem(1)+outward*(3.156-.093*i)*s+ez*(3.782*s-(5.28-i*.311)*s*s)
        for j in range(5):
            a=j/5;b=(j+1)/5
            if art.mid:rod(mid(a),mid(b),.054,'olive')
            for q in (-1,1):
                n=3 if art.high else 1
                for m in range(n):
                    lo=a+(b-a)*m/n;hi=a+(b-a)*(m+.881)/n
                    def blade(s):return mid(s)+(.459*cross*q+.428*outward-.327*ez)*sin(pi*s)**.67
                    panel([[mid(s),blade(s)] for s in (lo,hi)],'frond' if i%3 else 'sunleaf',q==1)

def gym():
    f=Facade(0,0)
    parts=[];heads=[];walks=[]
    h=2.541
    n=144 if art.high else 72 if art.mid else 36
    segment('观众厅圆筒 · 环形基座和二层平台')
    lathe(0,0,[(-4.761,38.613),(.57,38.612),(.753,38.849),(1.178,38.846),(1.861,40.195),(2.429,40.197),(h,40.114)],'slab',n)
    lathe(0,0,[(h,35.752),(4.743,35.811),(14.561,37.821),(15.293,37.821)],'dimpane',n)
    def p(a,r,y):return f(sin(a)*r,cos(a)*r,y)
    for i in range(19):
        v=(i-9)*4.027
        w=max(6,2*(38.61**2-max(0,abs(v)-.341)**2)**.5)
        parts.append([0,v,w,4.092,0,15.389])
    heads.append([0,0,78.72,78.72,0,21.357])
    segment('环形反射玻璃 · 挑出竖梃和通高窗')
    for i in range(n):
        a=i*tau/n;b=(i+1)*tau/n
        for y,r,w,mat in [(1.289,38.919,.169,'brushed'),(2.227,40.229,.212,'chalk'),(14.569,38.047,.439,'pewter'),(15.159,38.348,.354,'clad')]:
            rod(p(a,r,y),p(b,r,y),w,mat)
        if art.mid:
            levels=7 if art.high else 4
            def window(t,v,dr=0):
                return p(t,35.837+2.218*v+dr,h+(14.677-h)*v)
            for j in range(levels):
                ca=j/levels;cb=(j+1)/levels
                tint=['dimpane','bluepane','teal','bluepane','seapane','azure','bluepane'][(i+i//7+j//2)%7]
                panel([[window(t,s) for t in [a,b]] for s in [ca,cb]],tint)
                rod(window(a,ca,.129),window(b,ca,.129),.094,'silver')
                if art.high:
                    rod(window(a,ca,.077),window(a,cb,.077),.114,'pewter')
                    if i%4==0:rod(window(a,ca,.202),window(a,cb,.202),.197,'chalk')
                    if j%2:rod(window(a,cb,.209),window(b,cb,.209),.055,'rib')
            rod(window(a,0,.186),window(a,1,.186),.088,'silver')
        if i%(n//24)==0:
            if min(i,n-i)>n/16:
                tube(p(a,38.101,h),p(a,39.261,15.974),.324,'pearl',8,.516)
                rod(p(a,38.951,13.664),p(a,41.933,15.931),.297,'ivory')
            if art.mid:
                rod(p(a,39.415,-1.279),p(a,39.513,1.56),.423,'silver')
    segment('浅穹窿 · 压型金属板、挑檐及检修天窗')
    profile=[(35.948,14.797),(41.896,15.872),(42.179,16.416),(42.136,16.982),(40.473,17.185),(38.963,17.282)]
    def crown(r):return 23.637-6.355*(r/38.963)**2
    def roof(r,t):return p(t,r,crown(r))
    for i in range(n):
        a=i*tau/n;b=(i+1)*tau/n
        for j,((r,y),(r1,y1)) in enumerate(zip(profile,profile[1:])):
            panel([[p(t,r,y) for t in (a,b)],[p(t,r1,y1) for t in (a,b)]],['ivory','silver','chalk','clad','titanium'][j])
            if j in (1,2,3):rod(p(a,r,y),p(b,r,y),.139,'pewter' if j!=3 else 'pearl')
        if art.mid:rod(p(a,36.401,14.798),p(a,41.709,15.752),.189,'brushed')
    layers=16 if art.high else 10 if art.mid else 6
    for j in range(layers):
        r=38.963-j*35.131/layers
        r1=38.963-(j+1)*35.131/layers
        panel([[roof(v,i*tau/n) for i in range(n+1)] for v in (r,r1)],'clad' if j%3 else 'glacier')
        if art.mid:
            for i in range(n):
                a=i*tau/n;b=(i+1)*tau/n
                rod(roof(r,a)+ez*.066,roof(r1,a)+ez*.066,.084,'silver')
                if j in [4,10]:rod(roof(r,a)+ez*.064,roof(r,b)+ez*.064,.116,'pewter')
    lathe(0,0,[(23.311,3.937),(23.93,3.951),(24.226,3.313)],'rib',36)
    lathe(0,0,[(24.218,3.323),(24.554,.781)],'sky',36)
    entry(parts,heads,walks,h)
    place_plan('qingyang-zuchang',parts,heads,walks,datum)

def entry(parts,heads,walks,h):
    f=Facade(0,0)
    segment('主入口 · 内凹玻璃门与金色馆名')
    f.block(0,36.015,4.846,31.172,4.282,5.31,'dimpane')
    f.block(0,39.411,h-.917,35.141,7.877,1.828,'slab')
    parts.append([0,35.989,31.252,4.435,0,7.481])
    walks.append([0,38.098,43.413,35.117,h,h])
    g=Facade(0,38.221)
    curtain(g,0,5.271,30.961,5.277,16,3)
    for k in range(-2,3):
        portals(g,k*5.865,5.287,h,2)
    g.block(0,2.155,h+4.34,32.142,4.874,.431,'pewter')
    g.block(0,4.544,h+4.716,32.236,.29,1.415,'deep')
    g.block(0,4.642,h+5.483,32.561,.42,.162,'silver')
    for k,ch in enumerate('祖昌体育馆'):
        art.lettering(g,ch,(k-2)*3.281,4.721,h+4.753,1.442,1.303,'champagne')
    for k in range(-7,8):
        x=k*2.067
        if art.mid:
            g.block(x,2.388,h+4.076,.098,4.214,.192,'brushed')
            g.block(x,3.997,h+3.969,.503,.188,.087,'opalwhite')
            if k%2==0:g.line((x,-3.64,10.873),(x,3.379,h+4.591),.062,'rib',8)
    for s in [-1,1]:
        g.block(15.244*s,3.438,h+2.171,.675,.739,4.342,'limestone')
        parts.append([15.244*s,41.691,.687,.726,0,h+4.352])

    segment('大台阶 · 平台、双层扶手和棕榈树')
    lo=-5.729
    n=47
    def t(i):return 43.319+.414*i+(i>=16)*1.37+(i>=32)*1.37
    def level(i):return h+(lo-h)*i/n
    for i in range(n):
        z=level(i+.892)
        v=(t(i)+t(i+1))*.5;d=t(i+1)-t(i)
        f.block(0,v,(z-6.663)*.5,32.756,d+.047,z+6.671,'cement')
        f.block(0,v,z-.071,32.894,d+.051,.149,'slab' if i%16!=15 else 'pearl')
        if art.high:
            f.block(0,v+d*.456,z-.021,32.785,.051,.053,'limestone')
            for k in range(-9,10):f.block(k*1.71,v,z-.004,.018,d-.011,.033,'ashlar')
        walks.append([0,t(i)-.009,t(i+1)+.007,32.855,level(i),level(i+1)])
    for u in [-16.3,-8.173,8.173,16.3]:
        parts.append([u,(t(n)+t(0))/2,.193,t(n)-t(0),0,h+1.117])
        for start,end in [(0,16),(16,32),(32,n)]:
            for z in [.481,1.087]:
                f.line((u,t(start),level(start)+z),(u,t(end),level(end)+z),.054,'silver',8)
            for k in range(start,end,3):
                f.block(u,t(k),level(k)+.399,.096,.106,1.374,'brushed')
    for s in [-1,1]:
        for i in range(4):
            v=45.762+i*5.477
            x=19.712*s;z=level(6.682+i*11.529)-.428
            f.block(x,v,(z-7.118)*.5,5.854,5.479,z+7.119,'cement')
            f.block(x,v,z+.254,6.029,5.482,.551,'chalk')
            f.block(x,v,z+.563,5.461,4.927,.184,'fern')
            parts.append([x,v,5.94,5.485,0,max(1.118,z+.792)])
            palm(x+.177*s,v,z+.556,7.01-i*.321+s*.479,i+3*s)
            if art.mid:
                for k in range(8):
                    a=tau*k/8
                    f.ball(x+1.993*cos(a),v+1.869*sin(a),z+.773,.722,.694,.491,'olive' if k%3 else 'clover',7,4)

def annex():
    f=Facade(0,0);base=1.969
    segment('北侧附楼 · 低层门厅与上部窗带')
    parts=[[0,0,39.479,32.393,0,13.83]]
    heads=[];walks=[]
    for z,h,w,d,col in [(-.48,4.889,39.489,32.415,'slab'),(7.643,11.416,38.994,32.043,'ivory'),(6.429,.421,39.519,32.543,'silver'),(13.287,.46,39.522,32.643,'chalk')]:
        f.block(0,0,z,w,d,h,col)
    for i in range(4):
        g=Facade(i*pi/2,16.033 if i%2==0 else 19.538)
        w=38.924 if i%2==0 else 31.866
        curtain(g,0,4.094,w-.492,4.017,16 if not i%2 else 14,3)
        curtain(g,0,9.954,w-1.763,5.414,18 if not i%2 else 16,4)
        for k in range(9):
            x=(k-4)*(w-.976)/8
            g.block(x,.297,7.522,.544,.646,11.012,'limestone')
            if art.mid:
                for l in range(4):g.block(x,.679,6.674+l*1.803,.181,.194,.371,'brushed')
        if i%2==1:
            portals(g,0,7.688,base,3)
            g.block(0,1.615,6.281,10.376,3.466,.353,'rib')
            for s in [-1,1]:
                g.block(s*4.697,2.526,3.735,.297,.349,5.173,'chalk')
                parts.append([(19.548+2.533)*(1 if i==1 else -1),4.686*s,.365,.359,0,6.266])
            for k in range(6 if i==3 else 2):
                g.block(0,.767+k*.476,base-.348-k*.156,8.983,.487,.567,'slab')
    segment('浅拱铝屋面 · 南北两道高侧窗')
    def top(x,v):return f(x,v,13.631+1.892*(1-(v/16.731)**2))
    for i in range(20):
        v=-16.731+1.6731*i
        panel([[top(x,t) for x in [-20.021,20.021]] for t in [v,v+1.6731]],'glacier' if i%3 else 'clad',True)
        for s in [-1,1]:
            x=20.021*s
            panel([[f(x,t,13.276),top(x,t)] for t in [v,v+1.6731]],'sky' if abs(v)<13 else 'ivory',s>0)
            rod(top(x,v),top(x,v+1.6731),.207,'silver')
        if art.mid:
            for k in range(-15,16):
                x=k*1.261
                rod(top(x,v),top(x,v+1.6731),.099,'pewter')
    for s in [-1,1]:
        f.block(0,s*16.552,13.576,40.109,.458,.448,'pewter')
    place_plan('qingyang-annex',parts,heads,walks,datum)

turf=4.63

def athletics(key):
    if key=='pitch':
        from stadium import field,sports_palette
        sports_palette(0 if art.high else 1 if art.mid else 2)
        field('qingyang-pitch',grass,turf,True)
        return '晋江宝龙体育场草坪与八道跑道'
    return stands(key)

def stands(key):
    if key in ('west-stand','east-stand'):
        west=key.startswith('w')
        side_stand(west)
        return '晋江宝龙体育场'+('西侧主席台' if west else '东看台')
    if key in ('north-end','south-end'):
        end_stand(key=='south-end')
        return '晋江宝龙体育场'+('南' if key=='south-end' else '北')+'弧形看台'
    return lights(key)

def side_stand(west):
    # Both sides face the pitch with their backs towards positive local v.
    f=Facade(0,0)
    parts=[];heads=[];walks=[]
    n=28 if west else 24
    end=1.291 if west else 2.421
    depth=.856
    def base(k):return turf+.613+.381*k
    def dist(k):return -13.227+depth*k
    top=base(n)
    segment('运动员入场通道与两侧架空层')
    for s in (-1,1):
        x=22.763*s
        f.block(x,-.121,-.086,38.761,26.491,8.509,'cement')
        f.block(x,5.183,6.818,38.776,15.997,5.68,'ashlar')
        f.block(x,11.194,(top+6.783)*.5,38.784,3.867,top-6.459,'ivory')
        parts.append([x,-.099,38.786,26.627,0,top+.366])
        f.block(s*3.385,0,5.853,.274,26.531,7.217,'ivory')
        f.block(s*3.182,.007,5.327,.227,26.429,.608,'deep')
        for j in range(8):
            u=s*(5.884+j*4.871)
            f.block(u,13.397,7.331,4.397,.474,11.864,'dimpane')
            f.block(u-2.271*s,13.511,7.428,.653,1.317,13.941,'ivory')
            if art.mid:
                for h in [3.577,5.876,9.382,12.496]:
                    f.block(u,13.681,h,4.569,.417,.185,'pewter')
                for k in range(3):
                    f.block(u+(k-1)*1.101,13.692,7.577,.081,.19,10.571,'silver')
                if j in (1,6):portals(Facade(0,13.839),u,3.837,end,2)
    f.block(0,0,turf+4.153,6.825,26.607,.751,'limestone')
    heads.append([0,0,6.801,26.662,0,turf+4.493])
    move=26.838
    target=22.605 if not west else 26.872
    f.block(0,-7.415,turf-1.939,6.73,12.196,3.867,'slab')
    walks.extend([[0,-13.617,-1.37,6.714,turf,turf],[0,-1.408,target,6.714,turf,end]])
    for k in range(18):
        t=(k+.5)/18;v=-1.37+t*(target+1.37);h=turf+(end-turf)*t
        f.block(0,v,(h-1.812)*.5,6.707,(target+1.37)/18+.02,h+1.792,'slab')
    for k in range(6):f.block(0,k*4.416-10.883,turf+3.729,1.623,.49,.179,'opalwhite')
    segment('阶梯看台 · 分色座席和疏散梯口')
    for row in range(n):
        v=dist(row+.5);h=base(row+.97)
        for s in (-1,1):
            for b in range(4):
                x=s*(8.216+9.704*b)
                width=8.508
                gap=row in (12,13,14,15,16) and b in (0,3)
                f.block(x,v,h-.428,9.724,depth+.009,.863,'slab')
                if gap:
                    f.block(x,v,h+.014,3.051,depth+.018,.104,'shadow')
                    for d in [-1,1]:
                        f.block(x+1.568*d,v,h+.291,.152,depth+.025,.74,'limestone')
                colour=('scarlet' if b in (0,3) else 'royal') if row<9 or row>17 else ('tileblue' if b%2 else 'greyblue')
                if west and b<2 and 12<row<22:colour='scarlet'
                if art.high:
                    for k in range(16):
                        u=x+(k-7.5)*.528
                        if gap and abs(u-x)<1.884:continue
                        f.block(u,v-.053,h+.307,.464,.429,.115,colour)
                        f.block(u,v+.149,h+.517,.459,.087,.391,colour)
                elif art.mid:
                    f.block(x,v-.023,h+.264,width,.468,.112,colour)
                    f.block(x,v+.149,h+.428,width,.117,.361,colour)
                elif row%2==0:f.block(x,v,h+.138,width,.624,.357,colour)
                if art.mid:
                    u=x+4.838*s
                    f.block(u,v-.196,h-.176,1.162,.406,.404,'limestone')
                    f.block(u,v+.243,h+.022,1.162,.398,.064,'chalk')
                    if row%4==0:
                        f.block(u,v,h+.437,.113,.128,1.097,'brushed')
        if row>=11:
            f.block(0,v,h-.279,6.811,depth+.025,.579,'cement')
            if art.mid:
                for k in range(11):
                    f.block((k-5)*.552,v,h+.376,.484,.392,.209,'scarlet' if west else 'royal')
    for s in [-1,1]:
        for k in range(4):
            x=s*(13.054+9.704*k)
            f.line((x,dist(0),base(0)+.948),(x,dist(n),base(n)+.948),.067,'silver',7)
        f.block(22.591*s,-13.263,turf+.517,38.876,.512,1.112,'limestone')
        f.block(22.626*s,11.846,top-.35,39.119,2.66,.648,'slab')
    f.block(0,13.378,top-.133,84.523,.672,1.699,'limestone')
    f.block(0,13.485,top+.739,84.615,.831,.122,'silver')
    if west:press_box(f,heads,top)
    place_plan('qingyang-'+('west' if west else 'east')+'-stand',parts,heads,walks,grass)

def press_box(f,heads,h):
    segment('主看台 · 转播席、后排服务间')
    f.block(0,9.491,h+1.336,39.277,5.616,3.891,'pewter')
    f.block(0,9.152,h+3.214,40.341,6.811,.478,'chalk')
    curtain(Facade(pi,-6.676),0,h+1.649,38.932,2.53,24,2)
    curtain(Facade(0,12.349),0,h+1.699,38.797,2.633,21,2)
    if art.mid:
        for i in range(-4,5):
            f.block(i*4.256,9.251,h+3.543,2.624,1.784,.38,'silver')
    heads.append([0,9.218,40.191,6.75,0,h+3.748])
    segment('主席台雨棚 · 弧形钢架悬挑梁')
    def z(u,v):return h+6.31+2.674*cos(u*.038)-.057*v+.00481*v*v
    n=40 if art.high else 20 if art.mid else 12
    for k in range(n):
        a=-36.283+72.566*k/n;b=-36.283+72.566*(k+1)/n
        for level,m in [(0,'chalk'),(-.385,'glacier')]:
            panel([[f(x,v,z(x,v)+level) for x in [a,b]] for v in [-15.637+i*3.026 for i in range(11)]],m,level==0)
        for v in [-15.638,14.622]:
            f.beam((a,v,z(a,v)-.159),(b,v,z(b,v)-.159),.461,'silver')

        if art.mid:
            for i in range(10):
                v=-15.638+i*3.026
                f.beam((a,v,z(a,v)+.037),(a,v+3.026,z(a,v+3.026)+.037),.096,'rib')
    for i in range(-5,6):
        u=i*7.221
        f.block(u,12.737,(h+z(u,12.737))*.5,.579,.743,z(u,12.737)-h+.135,'silver')
        f.beam((u,12.883,h+1.163),(u,4.135,z(u,4.135)-.897),.441,'pewter')
        for j in range(10):
            v=-15.666+3.023*j;t=v+3.023
            f.beam((u,v,z(u,v)-.473),(u,t,z(u,t)-.473),.289,'ivory')
            if art.mid:
                f.beam((u,v,z(u,v)-1.633),(u,t,z(u,t)-1.633),.193,'pewter')
                f.beam((u,v,z(u,v)-1.633),(u,v+1.523,z(u,v+1.523)-.488),.144,'silver')
                f.beam((u,v+1.523,z(u,v+1.523)-.488),(u,t,z(u,t)-1.633),.144,'silver')
        if art.mid:
            for q in [-1,1]:
                f.block(u+q*.515,-14.871,z(u,-14.871)-1.978,.762,.591,.447,'brushed')
                f.block(u+q*.515,-15.153,z(u,-14.871)-1.987,.616,.104,.39,'opalwhite')
    heads.append([0,-.481,72.617,30.294,0,h+9.822])

def end_stand(south):
    # Origin lies 38 m beyond the tangent of the two straight stands.
    f=Facade(0,0);parts=[];heads=[];walks=[]
    n=21;lo=51.041;dr=.941
    def p(a,r,z):return f(r*sin(a),r*cos(a)-38,z)
    def radius(k):return lo+k*dr
    def rise(k):return turf+.466+.382*k
    outer=76.762;high=rise(n)
    segment('半圆看台 · 分区梯田与彩色座椅')
    for s in (-1,1):
        a0=.095
        unit=(pi*.5-a0)/9
        for k in range(9):
            a=a0+k*unit;b=a+unit
            mid=(a+b)*.5*s
            count=5 if art.high else 3 if art.mid else 2
            def row(a,b,r,z,m=count):
                return [p((a+(b-a)*j/m)*s,r,z) for j in range(m+1)]
            def band(r,z,t,y,mat,l=.0,g=.0):
                panel([row(a+l,b-g,r,z),row(a+l,b-g,t,y)],mat,s>0)
            band(lo,-2.973,lo,rise(1),'cement')
            band(outer,high+.678,outer,-3.467,'ivory')
            band(radius(n),high,outer,high,'slab')
            band(outer-.564,high,outer-.564,high+.943,'ivory')
            band(outer-.633,high+.946,outer+.057,high+.946,'pewter')
            r=(outer+lo)*.5
            parts.append([r*sin(mid),r*cos(mid)-38,r*unit+.123,outer-lo,-mid,high+.977])
            nrow=n
            for i in range(nrow):
                r=radius(i);t=radius(i+1)
                z=rise(i+1)
                band(r,rise(i),r,z,'cement')
                band(r,z,t,z,'slab')
                mat=('royal' if k%3!=1 else 'scarlet') if i<8 or i>13 else 'greyblue'
                l=.011+.007*(i%2)
                gate=k in (1,4,7) and i in range(8,13)
                if not art.high:
                    if art.mid or i%2==0:
                        band(r+.168,z+.276,r+.769,z+.285,'dusk' if gate else mat,.009,.009)
                        if art.mid:band(r+.768,z+.281,r+.768,z+.606,'shadow' if gate else mat,.009,.009)
                else:
                    nums=round((unit-.019)*(r+.5)/.539)
                    for j in range(nums):
                        a1=s*(a+.01+(unit-.02)*(j+.5)/nums)
                        if gate and abs(a1-mid)<.027:
                            if i in (8,12):rod(p(a1-.004,r+.401,z+.051),p(a1+.004,r+.401,z+.051),.183,'shadow')
                            continue
                        box(p(a1,r+.458,z+.314),(.469,.39,.091),mat,a1)
                        box(p(a1,r+.671,z+.489),(.461,.092,.353),mat,a1)
                if art.mid:
                    box(p(a*s,r+.319,z-.103),(.927,.411,.258),'limestone',a*s)
                    if i%3==0:rod(p(a*s,r+.382,z),p(a*s,r+.382,z+1.06),.074,'brushed')
            rod(p(a*s,lo,rise(0)+1.164),p(a*s,radius(n),high+1.164),.086,'brushed')
            for j in range(count):
                aa=(a+j*unit/count)*s;bb=(a+(j+1)*unit/count)*s
                rod(p(aa,outer,high+.941),p(bb,outer,high+.941),.224,'silver')
                for z in [turf+3.127,high-.159]:
                    rod(p(aa,outer+.118,z),p(bb,outer+.118,z),.289,'pewter')
                if art.mid:
                    rod(p(aa,outer+.081,-1.843),p(aa,outer+.081,high+.571),.393,'chalk')
                    for z in [turf+1.415,turf+5.493]:
                        panel([[p(t,outer+.177,h) for t in [aa,bb]] for h in [z-1.051,z+1.051]],'teal',s<0)
                        if art.high:
                            rod(p(aa,outer+.261,z),p(bb,outer+.261,z),.093,'rib')
                            rod(p((aa+bb)/2,outer+.259,z-1.059),p((aa+bb)/2,outer+.259,z+1.059),.123,'silver')
        for a in [pi*.5]:
            panel([[p(a*s,r,z) for r in [lo,outer]] for z in [-3.084,high-.251]],'cement',(s<0)^(a<1))
        # Solid reveal at the opening. A sloping top follows the seating.
        for i in range(n):
            r=radius(i);t=radius(i+1)
            panel([[p(s*.095,u,z) for u in [r,t]] for z in [-3.191,rise(i+1)]],'pearl',s>0)
    segment('看台下的拱门 · 连接跑道与馆外广场')
    low=16.21
    end=52.272 if south else 42.013
    outside=-.769 if south else 6.377
    def grade(t):return turf+(outside-turf)*t
    f.block(0,14.12,turf-3.125,13.477,5.307,6.216,'slab')
    walks.extend([[0,11.73,16.313,13.508,turf,turf],[0,low,end,9.536,turf,outside]])
    count=34 if south else 14
    for i in range(count):
        t=(i+.5)/count;v=low+(end-low)*t
        h=grade(t)
        f.block(0,v,(h-2.23)*.5,9.557,(end-low)/count+.037,h+2.24,'cement')
        f.block(0,v,h-.043,9.562,(end-low)/count+.067,.103,'slab')
        if art.mid:
            for k in [-1,1]:f.block(4.298*k,v,h+.012,.144,(end-low)/count,.041,'limestone')
    for s in [-1,1]:
        f.block(s*5.034,25.771,5.537,.687,25.636,16.16,'ivory')
        parts.append([s*5.021,25.771,.686,25.633,0,high])
        f.block(5.888*s,32.106,6.314,1.452,12.244,13.952,'slab')
        for z in (.413,1.056):
            f.line((s*4.296,low,turf+z),(s*4.296,end,outside+z),.061,'silver',8)
        for k in range(13):
            t=k/12
            f.block(s*4.296,low+(end-low)*t,grade(t)+.421,.1,.101,1.356,'brushed')
    f.block(0,25.772,high-1.386,12.839,25.737,2.767,'slab')
    heads.append([0,25.777,12.831,25.721,0,high])
    for i in range(8):
        a=pi*i/8;b=pi*(i+1)/8
        f.beam((4.726*cos(a),38.544,high-3.669+1.369*sin(a)),(4.726*cos(b),38.544,high-3.669+1.369*sin(b)),.486,'chalk')
    for k in range(7):f.block(0,14.352+k*3.742,high-2.856,1.967,.671,.228,'opalwhite')
    place_plan('qingyang-'+('south-end' if south else 'north-end'),parts,heads,walks,grass)

def lights(key):
    if key=='score':
        f=Facade(0,0)
        segment('北侧电子记分屏 · 机架、背面钢梯与步道')
        for i in [-1,1]:
            x=i*7.34
            f.block(x,0,15.933,.827,1.093,7.841,'brushed')
            for s in [-1,1]:
                f.beam((x,-.133,17.14),(x+s*3.524,-.181,19.446),.428,'silver')
            f.beam((x,-.093,17.342),(x,-3.284,13.004),.521,'pewter')
        f.block(0,-1.209,18.832,24.653,2.914,.328,'silver')
        if art.mid:
            for k in range(-9,10):
                x=k*1.296
                f.block(x,-2.586,19.487,.081,.117,1.245,'brushed')
                f.block(x,-.668,22.97,.125,.326,8.25,'brushed')
                if k<9:
                    f.beam((x,-.681,19.368),(x+1.296,-.681,22.397),.094,'pewter')
                    f.beam((x+1.296,-.681,22.397),(x,-.681,26.776),.094,'pewter')
            for s in [-1,1]:f.block(-9.852+s*.387,-2.181,16.134,.091,.121,6.571,'brushed')
            for k in range(19):f.block(-9.852,-2.183,13.146+k*.32,.797,.103,.076,'pewter')
            f.block(0,-2.582,20.092,24.427,.12,.119,'pewter')
        segment('电子屏 · 晋江宝龙体育场')
        f.block(0,0,23.014,24.074,1.024,8.533,'shadow')
        f.block(0,.539,23.016,23.46,.094,7.866,'cove')
        f.block(0,.604,25.57,23.28,.095,2.517,'deep')
        art.lettering(f,'晋江宝龙体育场',0,.66,25.586,15.317,1.51,'stripe')
        for s in [-1,1]:
            f.block(s*7.693,.641,21.695,6.342,.148,2.862,'scarlet' if s==-1 else 'royal')
            art.lettering(f,'主队' if s<0 else '客队',s*7.693,.732,21.81,4.376,1.527,'stripe')
            for k in range(6):
                x=s*2.032
                if k<4:f.block(x+(-1)**k*.807,.706,21.734+(1 if k<2 else -1)*.832,.278,.176,1.492,'opalwhite')
                else:f.block(x,.706,21.734+(-1)**k*1.611,1.67,.177,.261,'opalwhite')
            f.block(0,.698,21.745+s*.722,.372,.179,.372,'opalwhite')
        place_plan('qingyang-score',[],[[0,-.743,24.479,3.591,0,27.294]],[],grass)
        return '晋江宝龙体育场电子记分屏'
    if key.startswith('mast'):
        m=int(key[-1]);side=['西北','东北','东南','西南'][m-1]
        floodlight(m,side)
        return '晋江宝龙体育场'+side+'角灯塔'
    return extras(key)

def floodlight(m,name):
    f=Facade(0,0)
    base=[5.67,5.10,-.60,.81][m-1]
    top=turf+40.216
    segment(name+' · 四肢钢桁架与混凝土承台')
    f.block(0,0,base-.64,5.724,5.534,2.874,'cement')
    f.block(0,0,base+.856,5.44,5.296,.217,'limestone')
    def slot(t,x,y):
        r=2.137-t*1.002
        return (r*x,r*y,base+.936+t*(top-base-.936))
    for x in [-1,1]:
        for y in [-1,1]:
            f.line(slot(0,x,y),slot(1,x,y),.232,'silver',10,.136)
            f.block(2.14*x,2.14*y,base+1.187,.743,.741,.633,'pewter')
            if art.high:
                for u in [-1,1]:
                    for v in [-1,1]:
                        f.block(2.14*x+u*.271,2.14*y+v*.271,base+1.523,.097,.1,.144,'brushed')
            for i in range(12):
                a=i/12;b=(i+1)/12
                s=(x,y);e=(-y,x)
                f.beam(slot(a,*s),slot(a,*e),.174,'silver')
                f.beam(slot(a,*s),slot(b,*e),.146,'brushed')
                if art.mid:f.beam(slot(a,*e),slot(b,*s),.119,'pewter')
    if art.mid:
        segment(name+' · 爬梯、隔层休息台和检修栏')
        for i in range(4):
            h=slot((i+1)/4,1,1)[2]
            f.block(0,.37,h-.241,3.194,1.712,.117,'brushed')
            for u in range(8):
                f.block((u-3.5)*.424,1.276,h+.327,.074,.084,1.059,'silver')
            f.block(0,1.278,h+.853,3.171,.088,.103,'pewter')
        for q in [-1,1]:
            f.block(q*.403,-.653,(top+base+2.012)*.5,.097,.108,top-base+1.455,'brushed')
        for i in range(97):
            f.block(0,-.661,base+1.73+(top-base)*i/97,.82,.089,.071,'silver')
    segment(name+' · 倾斜灯盘和分组反射罩')
    for x in [-3.9,-1.309,1.309,3.9]:
        f.beam((x,-.579,top-.219),(x,1.699,top+5.432),.248,'brushed')
        f.beam((x,.401,top+.383),(0,-.639,top-3.25),.279,'silver')
    f.block(0,-.504,top-.291,11.776,3.298,.359,'silver')
    for j in range(5):
        v=-.267+.442*j
        h=top+.566+j*1.109
        f.block(0,v,h,11.664,.369,.238,'brushed')
        if art.mid:
            for k in range(10):
                u=(k-4.5)*1.132
                f.line((u,v+.137,h+.167),(u,v+.777,h-.089),.233,'slate',10,.514)
                f.line((u,v+.776,h-.087),(u,v+.911,h-.142),.49,'silver',12)
                f.line((u,v+.909,h-.142),(u,v+.962,h-.159),.431,'opalwhite',12)
                if art.high:
                    f.line((u,v+.957,h-.162),(u,v+1.021,h-.191),.119,'stripe',8)
                    f.block(u,v-.221,h+.372,.537,.426,.419,'brushed')
        else:f.block(0,v+.419,h-.067,11.221,.647,.816,'chalk')
    place_plan('qingyang-mast'+str(m),[[0,0,5.332,5.269,0,top]],[[0,0,11.707,4.765,0,top+5.523]],[],grass)
