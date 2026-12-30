"""East Lake theatrical compound. The forecourt opens onto the eastern
lane; both short wings follow the long sides of the mapped indent."""
from craft import *
import craft
import ornament as art
from oldtown import colours,gable as plain
from harbours import place_plan
from stadium import curtain
from streets import rosace

def theatre(name,level):
    colours(level)
    for k,c in [('plaster','dbd8c9'),('brick','b35136'),('redbrick','99412e'),('warm','efcc93'),('granite','aaa694'),('marble','ddd9cd'),('lightstone','beb9ac'),('limestone','c5bbab'),('light','f4e3bc'),('sky','6d8990'),('shadow','293740'),('glasslit','819696'),('rail','746b62'),('shell','dfd8cc'),('steel','70685d'),('copper','aa7a44'),('hinge','59504c'),('makeup','f9e8ce'),('mouth','c43834'),('black','211c21'),('fan','dbad6d')]:
        material(k,c,.883 if k not in ['glasslit','sky','rail','steel'] else .481,stone=('戏院红砖',c,847,.212) if art.high and k in ['brick','limestone'] else None)
    key=name[7:]
    if key=='hall':theatre_hall();return '泉州高甲剧院剧场'
    if key=='office':office();return '高甲剧院办公楼'
    if key=='wing':wing();return '高甲剧院南翼'
    raise ValueError(key)

def fan(f,u,z,r,paint):
    # Original fan medallion with an incised arc, coloured ribs and tassel.
    def p(a,b):return f(u+b*r*sin(a),.218,z+b*r*cos(a))
    for j in range(14):
        a=-1.139+2.278*j/14;b=a+2.278/14
        panel([[p(t,h) for t in [a,b]] for h in [.361,1]],paint if j%2 else 'warm')
        if art.high:
            tube(p(a,.03)+f.n*.037,p(a,1.014)+f.n*.037,.018*r,'timber',6)
            tube(p(a,.946)+f.n*.056,p(b,.946)+f.n*.056,.023*r,'copper',6)
    f.ball(u,.266,z,.074*r,.056*r,.069*r,'gold')
    f.line((u,.226,z),(u,.226,z-.228*r),.021*r,'red')
    f.line((u,.226,z-.167*r),(u,.231,z-.487*r),.036*r,'lantern',8,.074*r)

def mask(f,u,z,wide):
    # A stylised clown-mask relief, with a white nose patch. No portrait.
    f.ball(u,.121,z,.874,.162,1.046,'black',26,12)
    f.ball(u,.266,z-.064,.701,.218,.881,'makeup',27,11)
    f.ball(u,.461,z-.028,.312,.066,.387,'marble',16,8)
    f.ball(u,.536,z-.159,.136,.103,.079,'mouth',11,7)
    for s in [-1,1]:
        f.ball(u+s*.718,.237,z-.014,.138,.116,.22,'makeup',11,7)
        f.ball(u+s*.293,.439,z+.108,.093,.041,.046,'black',11,5)
        f.ball(u+s*.342,.419,z-.213,.156,.055,.137,'mouth',13,6)
        pts=[(u+s*(.094+.467*j/12),.487-.153*(j/12)**2,z+.307+.097*sin(j*pi/12)+(.102 if wide else -.062)*j/12) for j in range(13)]
        for j,(a,b) in enumerate(zip(pts,pts[1:])):f.line(a,b,.051-.0027*j,'black',7)
        pts=[(u+s*(.024+.249*j/7),.464-.067*(j/7)**2,z-.513+(.082 if wide else -.067)*j/7) for j in range(8)]
        for a,b in zip(pts,pts[1:]):f.line(a,b,.034,'red')
        f.line((u+.17*s,.249,z+.746),(u+.898*s,.286,z+1.216),.143,'black',9,.056)
        f.ball(u+s*.964,.29,z+1.288,.167,.144,.164,'lantern')
    f.block(u,.312,z+.763,1.436,.198,.199,'red')
    f.ball(u,.346,z+.978,.65,.111,.236,'black',22,7)
    rosace(f,u,.517,z+.841,.125,'gold')

def theatre_hall():
    from shaolin import stage
    for m,col in [('paving','c8c1ab'),('block','8a867d'),('plinth','86817e')]:material(m,col,.814)
    parts,walks=stage(1.257,-.263,23.414,9.18,12.059,15.113,14.42,2.62)
    parts.append([0,0,55.18,18.91,0,12.22])
    f=Facade(0,9.371)
    segment('排演厅 · 压顶与勒脚')
    box((0,0,4.747),(55,18.712,12.651),'brick')
    box((0,0,-.168),(55.203,18.9,2.82),'granite')
    box((0,0,10.858),(55.617,19.174,.556),'plaster')
    box((0,0,11.185),(55.146,18.868,.221),'redbrick')
    for i,(x,w,h) in enumerate([(-21.513,11.91,2.478),(-2.1,26.437,5.897),(19.414,15.844,1.444)]):
        with section_at(['后台器材间','舞台上空 · 吊杆层','侧厅'][i],x,0):
            top=11.293+h
            box((0,0,11.172+h/2),(w,17.84,h+.228),'redbrick' if i==1 else 'shell')
            box((0,0,top+.037),(w+.462,18.278,.298),'shell')
            box((0,0,top+.207),(w-.282,17.567,.091),'rail')
            if art.mid:
                for a in (0,pi):
                    g=Facade(a,8.901)
                    for j in range(round(w/3.2)):
                        k=round(w/3.2);xx=w*((j+.5)/k-.5)
                        g.block(xx,.069,top-.887,w/k-.628,.241,1.1 if i==1 else .585,'shadow')
                        if art.high:
                            for l in range(7 if i==1 else 3):g.block(xx,.207,top-.451-l*.134,w/k-.698,.092,.044,'steel')
                    if i==1:
                        for j in range(9):g.block((j-4)*3.211,.028,top-h*.505,.283,.363,h,'brick')
    segment('红砖侧墙与后勤门')
    for g,w,n in [(Facade(pi,9.356),55,15),(Facade(pi/2,27.49),18.712,5),(Facade(-pi/2,27.49),18.712,5)]:
        for j in range(n):
            x=w*((j+.5)/n-.5)
            if art.mid:g.block(x-w/(2*n),.019,5.924,.351,.396,9.538,'shell')
            curtain(g,x,8.665,2.577,1.737,3,2,'sky','plaster')
            if j%5==2:curtain(g,x,2.693,2.754,3.674,3,2,'shadow','rail')
            elif art.mid:
                g.block(x,.086,3.965,1.953,.224,1.05,'steel')
                if art.high:
                    for k in range(7):g.block(x,.222,3.541+.145*k,1.988,.094,.071,'granite')
        g.block(0,.134,6.707,w,.475,.318,'limestone')
    segment('前廊 · 玻璃排门与雨棚')
    curtain(f,0,3.094,15.926,3.702,12,2,'sky','rail')
    if art.high:
        for i in range(-3,4):
            for s in [-1,1]:
                x=i*2.65+s*.163
                f.line((x,.694,2.124),(x,.694,3.023),.031,'gold')
                for z in (2.145,3.002):f.line((x,.381,z),(x,.708,z),.028,'gold')
    for z,d,h,m in [(5.379,3.842,.741,'board'),(5.761,3.94,.121,'copper'),(4.984,3.873,.139,'gold')]:
        f.block(0,1.82,z,21.944,d,h,m)
    if art.mid:
        for i in range(-4,5):
            f.line((i*2.31,3.437,5.828),(i*2.31,.216,7.007),.047,'steel')
            f.block(i*2.31,1.88,4.899,1.345,.674,.109,'warm')
    for s in [-1,1]:
        x=s*9.476
        f.block(x,1.934,3.101,.698,.781,3.79,'redbrick')
        f.block(x,1.934,1.692,.827,.925,.931,'shell')
        parts.append([x,11.305,.701,.786,0,5.65])
    segment('高甲戏主题墙 · 丑角、折扇与戏牌')
    f.block(0,.184,8.464,14.031,.457,3.373,'redbrick')
    art.lettering(f,'泉州高甲剧院',0,.458,8.474,11.82,1.682,'warm')
    for s in [-1,1]:
        for j in range(4):
            x=s*(12.823+j*4.115)
            f.block(x,.135,5.853,.583,.517,10.076,'shell')
            if j<3:
                curtain(f,x+s*2.05,3.72,2.623,2.636,3,2,'sky','rail')
                if art.mid:fan(f,x+s*2.05,7.114,1.611,'mouth' if j%2 else 'fan')
        x=s*9.714
        f.block(x,.076,8.54,3.317,.257,3.532,'board')
        if art.mid:
            mask(Facade(0,9.621),x,8.383,s<0)
            if art.high:
                f.block(x,.301,3.081,2.357,.332,3.375,'rail')
                f.block(x,.529,3.081,2.111,.146,3.14,'light')
                art.lettering(f,'连升三级' if s<0 else '高甲戏',x,.612,3.081,.584,2.765,'red',True)
        if art.high:
            for j in range(29):
                f.block(s*19.988,.047,1.477+.308*j,14.719,.049,.026,'redbrick')
    place_plan('gaojia-hall',parts,[[0,11.18,21.991,3.946,0,5.811]],walks)

def office():
    w=16.65;d=10.97
    segment('三层团部 · 框架与顶层设备间')
    box((0,0,5.176),(w,d,11.923),'plaster')
    box((0,0,.018),(w+.197,d+.214,1.159),'granite')
    for z in (3.793,7.382,10.936):
        box((0,0,z),(w+.443,d+.58,.348),'marble')
        box((0,0,z+.203),(w+.362,d+.48,.116),'redbrick')
    box((0,0,11.307),(w+.072,d+.064,.37),'brick')
    box((0,0,11.493),(w-.227,d-.241,.093),'granite')
    box((4.617,2.6,12.419),(5.18,4.375,2.143),'shell')
    box((4.617,2.6,13.494),(5.51,4.729,.171),'limestone')
    for j in range(2):curtain(Facade(pi,4.797),-3.537-2.339*j,12.539,1.797,.799,3,1)
    segment('白框排窗与砖饰壁柱')
    for side in range(4):
        front=side==0;n,width,depth=(5,w,d) if side%2==0 else (3,d,w)
        f=Facade(side*pi/2,depth/2)
        for i in range(n):
            u=width*((i+.5)/n-.5)
            for j in range(3):
                z=2.134+j*3.53
                if i==n//2 and side%2==0 and j==0:
                    curtain(f,u,1.899,2.925,2.865,4,2,'sky','rail')
                elif side!=1 or i!=1:
                    curtain(f,u,z,2.318,1.774,3,2,'sky','plaster')
                    if art.mid:f.block(u,.247,z-.94,2.612,.714,.136,'limestone')
                elif art.mid:
                    for k in range(3):f.block(u+(k-1)*.471,.091,z,.318,.218,2.532,'shadow')
            if art.mid:
                f.block(u-width/n*.5,.081,5.804,.518,.526,10.617,'brick')
                if art.high:
                    for k in range(47):f.block(u-width/n*.5,.352,.674+.219*k,.491,.045,.022,'rough')
        if front:
            segment('外挑门楣与剧团竖牌')
            f.block(0,.954,3.627,5.797,2.182,.412,'board')
            f.block(0,.957,3.878,5.978,2.26,.133,'shell')
            f.block(1.882,.392,2.027,.601,.368,2.383,'warm')
            art.lettering(f,'泉州市高甲戏剧团',1.882,.586,2.027,.368,2.219,'board',True)
            for s in [-1,1]:
                f.line((s*2.518,.31,4.649),(s*2.518,1.834,3.952),.049,'copper')
                if art.mid:art.lantern(Facade(0,d/2+1.436),s*2.437,3.489,.851)
            for j in range(4):f.block(0,.775+.169*j,.153-.1*j,4.184,1.723+.34*j,.696-.185*j,'limestone')
    place_plan('gaojia-office',[[0,0,w+.185,d+.27,0,11.49]],[[0,6.374,5.978,2.26,0,3.926]],[[0,5.438,7.044,4.166,.501,.501],[0,7.043,8.127,4.166,.501,-.082]])

def wing():
    segment('南翼 · 双坡顶与挑檐')
    w=17.77;d=11.766
    box((0,.674,3.204),(w,d-1.348,7.917),'plaster')
    box((0,.674,.134),(w+.182,d-1.188,1.005),'granite')
    box((0,0,7.264),(w+.471,d+.278,.483),'redbrick')
    plain(18.693,12.62,7.587,2.516,'grey','tea','rough',.249)
    segment('临院长廊 · 竖格栏杆与灯笼')
    f=Facade(0,d/2-1.348)
    for i in range(6):
        x=(i-2.5)*w/5
        f.block(x,1.224,3.724,.398,.46,6.844,'brick')
        f.block(x,1.224,.804,.479,.532,1.062,'lightstone')
        if art.mid:
            for z in (3.186,6.602):
                f.block(x,1.224,z,.638,.585,.337,'redbrick')
                for s in [-1,1]:
                    if (i==0 and s<0) or (i==5 and s>0):continue
                    f.beam((x,1.224,z-.447),(x+.738*s,1.224,z+.277),.143,'timber')
        if i<5:
            x+=.5*w/5
            for j in range(2):
                curtain(f,x,1.935+j*3.217,2.468,2.571,3,2,'sky','rail')
            if art.mid:
                art.lantern(Facade(0,d/2-.166),x,6.737,.815)
                art.lantern(Facade(0,d/2-.166),x,3.412,.698)
    for z in (.356,3.758):f.block(0,.709,z,w+.371,1.969,.343,'limestone')
    f.block(0,1.349,.021,w+.218,1.379,.533,'granite')
    for i in range(3):f.block(0,1.864+.366*i,.164-.103*i,6.285,1.593-.366*i,.41-.093*i,'lightstone')
    for z in (4.059,4.906):f.block(0,1.223,z,w,.138,.094,'rail')
    for i in range(91 if art.mid else 0):f.block(w*(i/90-.5),1.223,4.464,.057,.096,.879,'rail')
    segment('后窗、山墙与落水管')
    for g,count,width,shift in [(Facade(pi,d/2),5,w,0),(Facade(-pi/2,w/2),3,d-1.348,.674),(Facade(pi/2,w/2),3,d-1.348,-.674)]:
        for j in range(count):
            u=shift+width*((j+.5)/count-.5)
            for z in (2.342,5.649):
                curtain(g,u,z,2.099,1.736,3,2,'glasslit','shell')
        if art.mid:
            g.block(shift,.052,3.717,width+.058,.258,.293,'brick')
            for s in (-1,1):
                g.line((shift+s*(width/2-.427),.174,.5),(shift+s*(width/2-.427),.174,7.517),.086,'limestone',7)
    parts=[[0,-.674,w,d-1.348,0,7.55]]+[[w*(i/5-.5),5.759,.453,.51,0,7.19] for i in range(6)]
    place_plan('gaojia-wing',parts,[[0,5.212,w+.373,1.941,0,3.931]],[[0,4.389,6.211,w,.528,.528],[0,6.193,7.564,6.261,.528,-.187]])
