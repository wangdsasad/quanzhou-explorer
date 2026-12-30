"""Terraced precinct on the game's Dongyue hillside. Heights in metres
below use the terrain sample at the anchor of each individual asset."""
from craft import *
import craft
import ornament as art
from harbours import place_plan,ringwindow as detailed_circle
from oldtown import colours,gable as plain
from halls import hip,gable as carved_gable,lion
from stonehalls import guardian
from streets import rosace
from luojia import balustrade
from mathutils import Vector
from math import ceil

def monastery(name,level):
    colours(level)
    for m,col in [('marble','dbd9cd'),('white','e1e0ce'),('carving','758e86'),('lightstone','b9b8ab'),('granite','969a8f'),('sandstone','ac9d83'),('paving','b0ada2'),('ash','666963'),('block','909086'),('plinth','817f77'),('scroll','959d91'),('paper','e5d49e'),('ochre','dba958'),('pine','315d52'),('orange','d57528'),('temple','b43c24'),('eaves','57423b'),('roof','a94c2c'),('ridge','c97039'),('tile','d0733b'),('brass','98723f'),('basalt','445855'),('gilt','d9a558'),('sand','b99b73'),('vermilion','922f26')]:
        material(m,col,.813,stone=('东岳山石',col,473,.449) if art.high and m in ['granite','paving','temple'] else None)
    key=name[8:]
    if key=='arch':arch();return '少林胜迹牌坊'
    if key=='gate':gate();return '少林寺山门'
    if key=='kings':kings();return '少林寺天王殿'
    if key=='main':main();return '少林寺大雄宝殿'
    if key=='lotus':lotus();return '少林寺观音阁'
    if key=='sutra':rear(True);return '少林寺藏经阁'
    if key=='dharma':rear(False);return '少林寺法堂'
    if key=='urn':urn();return '少林禅寺宝鼎'
    if key=='east':gallery(True);return '少林寺东长廊'
    if key=='west':gallery(False);return '少林寺西长廊'
    if key=='yard':yard();return '少林寺演武场'
    if key=='bell':tower(True);return '少林寺钟楼'
    if key=='drum':tower(False);return '少林寺鼓楼'
    if key=='zen':pavilion();return '少林寺禅亭'
    raise ValueError(key)

def record(key,parts,lintels=(),walks=(),anchor=None):
    place_plan('shaolin-'+key,parts,lintels,walks,anchor)

def stage(top,low,w,a,b,end,span,h=0,edges=True):
    # a and b are rear/front edges of the paved terrace. Toe is on the
    # previous terrace or the bare hillside. Stairs have a continuous floor.
    parts=[];walks=[[0,a-.028,b+.022,w,top,top],[0,b-.013,end+.029,span,top,low]]
    segment('坡地石台 · 包边与石板')
    f=Facade(0,0);rise=top-low
    depth=max(rise+.13,h);d=b-a;v=(a+b)/2
    f.block(0,v,top-depth*.5-.118,w-.12,d-.088,depth,'plinth')
    f.block(0,v,top-.156,w+.087,d,.296,'granite')
    f.block(0,v,top-.039,w-.316,d-.207,.073,'paving')
    if art.high:
        nx=max(2,round(w/2.83));ny=max(2,round(d/1.516))
        for i in range(nx):
            for j in range(ny):
                x=((i+.5)/nx-.5)*(w-.363);t=a+.129+(j+.5)*(d-.258)/ny
                f.block(x,t,top-.016,(w-.363)/nx-.019,(d-.258)/ny-.021,.039,rng.choice(['paving','paving','paving','stone','lightstone']))
    for s in [-1,1]:
        g=Facade(s*pi/2,w*.5-.058)
        if art.mid:
            for i in range(1,int(depth/.563)+1):
                if art.high:
                    count=max(3,round(d/2.36))
                    for j in range(count):
                        u=s*((j+.5)*d/count+a)
                        g.block(u,.019,top-.063-i*.556,d/count-.022,.139,.528,rng.choice(['plinth','block','grey']))
                else:g.block(s*v,.033,top-.117-i*.556,d-.113,.138,.103,'block')
        if edges:
            parts.append([s*(w*.5-.206),v,.318,d,0,top+.929])
            guard(Facade(s*pi/2,w*.5-.209),s*v,top,d,round(d/2.735))
        x=s*(w+span)*.25;length=(w-span)*.5
        parts.append([x,b-.147,length,.288,0,top+.902])
        guard(Facade(0,b-.224),x,top,length,round(length/2.414))
        for j in range(1,int(depth/.581)+1 if art.mid else 1):
            f.block(x,b-.023,top-.149-j*.556,length,.119,.528,'block' if j%2 else 'grey')
            if art.high:
                n=max(2,round(length/2.338))
                for t in range(n):
                    f.block(x+length*((t+.5)/n-.5),b+.047,top-.149-j*.556,length/n-.029,.087,.497,rng.choice(['grey','plinth','block']))
    segment('石阶、望柱与两侧扶手')
    run=end-b;n=max(1,ceil(rise/.179))
    if not art.mid:n=min(n,7)
    for i in range(n):
        v=b+(i+.5)*run/n;z=top-(i+.5)*rise/n;t=z-low+.22
        f.block(0,v,z-t*.5,span,run/n+.008,t,'block')
        if art.mid:
            count=max(1,round(span/2.186)) if art.high else 1
            for k in range(count):f.block(((k+.5)/count-.5)*span,v+.023,z-.052,span/count-.013,run/n+.051,.104,'lightstone' if (i+k)%3 else 'paving')
    for s in [-1,1]:
        x=s*(span*.5-.126);count=max(2,round(run/2.261))
        parts.append([x,(end+b)/2,.279,run,0,top+.79])
        for g in [.083,.876]:f.beam((x,b,top+g),(x,end,low+g),.169,'lightstone')
        for j in range(count+1):
            v=b+run*j/count;z=top-rise*j/count
            f.block(x,v,z+.44,.286,.298,1.154,'granite')
            if art.high:f.ball(x,v,z+1.08,.152,.152,.204,'lightstone',9,5)
    return parts,walks

def guard(f,u,z,w,n):
    n=max(n,1)
    for h,r in [(.101,.158),(.794,.143)]:f.block(u,0,z+h,w,.204,r,'lightstone')
    for j in range(n+1):
        x=u+w*(j/n-.5)
        f.block(x,0,z+.471,.226,.235,1.035,'granite')
        if art.high:
            f.block(x,0,z+.859,.276,.284,.129,'lightstone')
            f.ball(x,0,z+1.065,.129,.134,.183,'lightstone',8,4)
            if j<n and art.high:
                f.block(x+.5*w/n,0,z+.447,w/n-.171,.112,.506,'granite')
                rosace(f,x+.5*w/n,.074,z+.436,.171,'lightstone')

def ringwindow(f,x,z,r):
    if art.high:return detailed_circle(f,x,z,r)
    f.line((x,.01,z),(x,.188,z),r*1.079,'lightstone',12 if art.mid else 6)
    f.line((x,.167,z),(x,.225,z),r*.942,'basalt',12 if art.mid else 6)
    if art.mid:
        for j in range(4):
            a=pi*j/4
            f.line((x+.967*r*cos(a),.243,z+.967*r*sin(a)),(x-.967*r*cos(a),.243,z-.967*r*sin(a)),.047,'stone',4)
def gable(w,d,h,rise,sweep,dragons):
    if art.high or (dragons and art.mid):return carved_gable(w,d,h,rise,sweep,dragons)
    for a in [0,pi]:
        f=Facade(a,0,h)
        def pt(u,t):return f(u*w/2,(1-t)*d/2,rise*t*(.73+.27*t)+sweep*(u**4)*(.42+.58*t))
        m=12 if art.mid else 5
        grid=[[pt(i*2/m-1,t) for i in range(m+1)] for t in [0,.5,1]]
        panel(grid,'roof');panel([[p-ez*.21 for p in z] for z in grid],'wood',True)
        panel([[p-ez*.21 for p in grid[0]],grid[0]],'tile')
        for k in [-1,1]:
            ring=[pt(k,t) for t in [0,.5,1]]
            panel([[Vector((p.x,p.y,h-.127)) for p in ring],ring],'wall',k==1)
        if art.mid:
            for i in range(28):
                u=(i/27-.5)*2
                for t in [0,.5]:tube(pt(u,t),pt(u,t+.5),.078,'tile',4,caps=False)
            for p,q in zip(grid[-1],grid[-1][1:]):rod(p,q,.279,'ridge')

def arch():
    top=1.289
    parts,walks=stage(top,-1.912,26.936,-7.28,6.28,14,11.772,4.4,False)
    with section_at('少林胜迹',0,0,top):
        segment('四根方柱、夹杆石与门狮')
        for s in [-1,1]:
            for k,x in enumerate([4.39,10.562]):
                x*=s;h=10.171 if not k else 7.812
                parts.append([x,0,1.654,3.873,0,top+h+.456])
                for z,w,d,t,m in [(.219,2.283,4.262,.453,'block'),(.503,2.146,4.117,.17,'lightstone'),(.968,1.688,3.628,.798,'granite'),(1.43,1.836,3.854,.183,'lightstone')]:
                    box((x,0,z),(w,d,t),m)
                box((x,0,h*.5),(.938,.924,h),'granite')
                for z in [1.691,1.898,5.078,h-.372]:
                    box((x,0,z),(1.159,1.118,.143),'lightstone')
                for a in [0,pi]:
                    f=Facade(a,.516)
                    u=x if a==0 else -x
                    if art.mid:
                        f.block(u,.014,3.356,.709,.109,2.504,'scroll')
                        for j in range(4):
                            rosace(f,u,.092,2.441+.611*j,.223,'lightstone')
                            f.block(u,.081,2.149+.612*j,.582,.119,.051,'stone')
                        g=Facade(a,1.139)
                        g.line((u-.313,0,1.89),(u+.313,0,1.89),.537,'granite',16)
                        g.line((u-.37,0,1.89),(u+.37,0,1.89),.407,'lightstone',16)
                        g.line((u-.448,0,1.89),(u+.448,0,1.89),.181,'scroll',12)
            parts.append([s*5.238,4.158,1.984,2.136,0,top+3.533])
            f=Facade(0,4.158)
            for z,w,h,m in [(.157,2.13,.332,'granite'),(.391,2.017,.164,'marble'),(.837,1.748,.772,'carving'),(1.262,1.936,.167,'marble')]:
                f.block(s*5.238,0,z,w,w,h,m)
            guardian(f,s*5.238,1.118,3.285)
        for i,(x,w,h) in enumerate([(0,8.976,9.412),(-7.486,6.352,7.119),(7.486,6.352,7.119)]):
            segment(('明间','东次间','西次间')[i]+' · 镂雕梁枋')
            for delta,v,b,m in [(0,1.113,.491,'lightstone'),(-.61,.731,.746,'granite'),(-1.114,.933,.317,'lightstone'),(-2.333,.841,.279,'granite')]:
                box((x,0,h+delta),(w+.262,v,b),m)
            for side in [-1,1]:
                f=Facade(0 if side==1 else pi,.422)
                u=x*side
                for sign in [-1,1]:
                    f.beam((u+sign*(w*.5-.171),.046,h-3.936),(u+sign*(w*.5-1.871),.046,h-2.281),.447,'granite')
                    if art.mid:
                        f.line((u+sign*(w*.5-.283),.131,h-3.308),(u+sign*(w*.5-.97),.131,h-2.441),.191,'marble')
                        rosace(f,u+sign*(w*.5-.849),.247,h-2.699,.332,'lightstone')
                f.block(u,-.403,h-1.723,w,.694,1.13,'scroll')
                if i==0:art.plaque(Facade(f.a,.556),'少林胜迹',u,h-1.732,5.831,1.497,'granite','vermilion')
                elif art.mid:
                    for j in range(6):
                        t=u+(j-2.5)*.832
                        lion(f,t,h-1.831,1.276,art.high)
                        f.block(t,.09,h-2.139,.764,.117,.082,'lightstone')
                if art.mid:
                    for j in range(7 if not i else 5):
                        t=u+(j-(3 if not i else 2))*1.226
                        f.block(t,.101,h+.341,.294,.876,.495,'granite')
                        for k in range(2):
                            f.block(t,.196+.142*k,h+.449+k*.23,.578+k*.364,.917,.21,'lightstone')
                        if art.high:rosace(f,t,.117,h-.633,.294,'marble')
            with section_at('分级石檐'+str(i),x,0):
                material('roof','869588',.832);material('tile','98a59a',.816);material('ridge','aab4a8',.837)
                hip(w+1.591,4.967 if i==0 else 4.17,h+1.038,1.345 if i==0 else 1.084,w-1.957,1.497,.696,.628)
    record('arch',parts,[[0,0,10.481,2.762,0,top+11.64]]+[[s*7.56,0,6.866,2.667,0,top+8.377] for s in [-1,1]],walks)

def gate():
    top=2.04
    parts,walks=stage(top,-3.061,44.668,-12,9.19,22,13.262,6.041)
    heads=[]
    with section_at('山门',0,0,top):
        segment('五间三门 · 闽南红砖与白石抱框')
        for side in [-1,1]:
            for u,w,h in [(3.971,2.882,6.037),(10.418,4.564,5.06)]:
                x=u*side
                parts.append([x,0,w+.158,5.798,0,top+h+.531])
                box((x,0,h*.5),(w,5.427,h),'temple')
                box((x,0,.461),(w+.179,5.666,.964),'block')
                box((x,0,.996),(w+.294,5.712,.159),'lightstone')
                box((x,0,h-.326),(w+.163,5.776,.422),'wood')
                for a in [0,pi]:
                    f=Facade(a,2.724)
                    t=x if a==0 else -x
                    if u>5:
                        ringwindow(f,t,2.759,1.088)
                        if art.high:
                            for j in range(4):
                                for k in [-1,1]:f.block(t+1.587*k,.043,1.573+.693*j,.229,.131,.438,'lightstone')
                    elif art.mid:
                        for j in range(6):rosace(f,t,.057,1.38+.617*j,.231,'gilt')
                    for s in [-1,1]:
                        f.block(t+s*(w*.5-.141),.086,h*.49,.326,.364,h-.096,'marble')
                        if art.high:
                            for i in range(4):f.block(t+s*(w*.5-.141),.283,.234+.143*i,.443,.182,.096,'granite')
            x=side*17.125
            parts.append([x,0,8.959,1.449,0,top+3.591])
            box((x,0,1.81),(8.941,1.241,3.639),'temple')
            box((x,0,.638),(9.071,1.465,1.309),'granite')
            box((x,0,1.307),(9.132,1.512,.109),'lightstone')
            for a in [0,pi]:
                f=Facade(a,.624)
                for j in range(3):ringwindow(f,side*(1 if a==0 else -1)*(14.329+j*2.68),2.364,.674)
            with section_at('短垣'+str(side),x,0):
                plain(9.276,2.189,3.644,.61,'ridge','roof','tile')
            with section_at('次间'+str(side),side*9.372,0):
                gable(8.886,8.653,5.231,1.679,.458,False)
        segment('三门上枋、门楣与贴扇')
        for x,w,h in [(0,5.137,5.132),(-6.79,2.822,4.037),(6.79,2.822,4.037)]:
            box((x,0,h+.437),(w+.181,5.599,.936),'wood')
            heads.append([x,0,w+.118,6.618,0,top+h+1.246])
            for s in [-1,1]:
                t=x+s*(w*.5-.104)
                box((t,.344,h*.461),(.208,2.71 if x==0 else 1.366,h*.929),'red')
                if art.mid:
                    g=Facade(-s*pi/2,0,0,t-s*.109,.344)
                    for j in range(8):
                        for k in range(6 if x==0 else 3):
                            g.ball((k-(2.5 if x==0 else 1))*.41,.027,.417+j*(h-.761)/8,.064,.049,.064,'brass',6,3)
        segment('石柱与木作斗拱')
        for a in [0,pi]:
            f=Facade(a,3.156)
            for i in [-12.403,-8.443,-5.052,-2.813,2.813,5.052,8.443,12.403]:
                h=5.949 if abs(i)<5.08 else 4.939
                art.column(f(i,0,0),h,.237,True,abs(i)>5)
                parts.append([i,3.156 if not a else -3.156,.492,.493,0,top+h])
                if art.mid:art.bracket(f,i,h-.607,.892)
            art.frieze(f,10.466,5.723,.166)
            f.block(0,.057,6.171,10.882,.553,.421,'timber')
            art.plaque(Facade(a,3.609),'少林寺' if not a else '禅武',0,5.319,4.253,1.387,'ink','gold')
            for s in [-1,1]:
                art.frieze(Facade(a,3.103,0,s*9.236),7.618,4.395,.205)
                if art.mid:
                    for x in [4.128,10.496]:art.lantern(f,x*s,4.822 if x<5 else 4.043,.846)
        segment('居中歇山与双龙剪瓷')
        hip(12.227,9.642,6.667,2.016,6.481,3.457,.916,1.312)
    record('gate',parts,heads,walks)

def dharma_king(f,u,k):
    # Four coloured niches line the open central walk through the front hall.
    colour=['jade','cinnabar','blue','ochre'][k]
    f.block(u,.02,3.097,4.597,.184,5.651,'wood')
    f.block(u,.109,3.096,4.198,.117,5.38,'ink')
    f.block(u,.269,.444,3.949,.696,.824,'granite')
    f.line((u,.195,4.302),(u,.234,4.302),1.281,'bronze',24)
    f.line((u,.23,4.302),(u,.249,4.302),1.17,'red',24)
    if not art.mid:return
    f.ball(u,.316,2.712,.868,.33,1.072,colour,13,6)
    f.ball(u,.42,3.608,.73,.41,.754,'bronze',12,5)
    f.ball(u,.511,4.378,.428,.332,.528,'sandstone',16,9)
    f.ball(u,.47,4.784,.51,.371,.24,colour,11,5)
    for s in [-1,1]:
        f.line((u+s*.431,.491,2.027),(u+s*.72,.537,1.178),.323,colour,9,.208)
        f.ball(u+s*.786,.643,1.071,.418,.298,.177,'charcoal')
        f.ball(u+s*.743,.532,3.672,.493,.339,.331,colour,9,5)
        f.line((u+s*.784,.443,3.545),(u+s*.994,.519,2.952),.255,'bronze',8,.187)
        z=3.473 if s>0 else 2.757
        f.line((u+s*.994,.519,2.952),(u+s*.591,.952,z),.204,colour,9,.141)
        f.ball(u+s*.593,.958,z,.182,.156,.189,'sandstone')
        if art.high:
            f.ball(u+s*.163,.829,4.409,.066,.038,.043,'charcoal')
            f.line((u+s*.052,.826,4.511),(u+s*.313,.751,4.602),.049,'ink')
            f.line((u+s*.158,.849,4.226),(u+s*.305,.793,4.151),.047,'ink')
            f.ball(u+s*.354,.65,4.17,.078,.079,.135,'gold')
            f.line((u+s*.396,.456,4.868),(u+s*.527,.359,5.318),.137,'gilt',8,.014)
            for j in range(3):f.ball(u+s*(.376+.166*j),.747,3.633,.124,.086,.172,'gilt')
    if art.high:
        f.ball(u,.873,4.322,.079,.076,.136,'sandstone')
        f.ball(u,.754,4.072,.149,.103,.174,'ink')
        f.ball(u,.663,4.927,.101,.085,.142,'gilt')
        f.block(u,.842,3.169,1.426,.11,.187,'gold')
        for i in range(4):
            for j in range(7):f.ball(u+(j-3)*.198,.675+.114*cos((j-3)*.551),2.197+i*.218,.121,.076,.171,'gilt' if i%2 else 'brass')
    if k==0:
        f.ball(u-.202,1.025,2.861,.432,.159,.588,'gilt',12,6)
        f.line((u-.269,1.029,2.833),(u+.97,1.083,4.373),.148,'timber',9,.08)
        for i in range(4):f.line((u-.319+.044*i,1.191,2.591),(u+.841+.044*i,1.174,4.226),.014,'cream',4)
    if k==1:
        f.line((u-.691,1.021,2.289),(u+.223,1.042,3.283),.081,'timber',9)
        f.line((u-.082,1.062,3.502),(u+.541,1.062,2.997),.068,'gold')
        f.line((u+.229,1.055,3.264),(u+1.59,1.061,5.174),.173,'lightstone',4,.018)
    if k==2:
        for j in range(22):
            t=j*.389;t1=(j+1)*.389
            f.line((u-1.21+.312*cos(t),.831+.201*sin(t),2.219+.12*j),(u-1.21+.312*cos(t1),.831+.201*sin(t1),2.339+.12*j),.104,'jade',7)
        f.ball(u-1.412,1.041,4.961,.223,.144,.124,'jade')
    if k==3:
        f.line((u+.619,1.087,1.412),(u+1.163,1.156,5.364),.073,'gilt',7)
        x,y,z=f(u+1.152,1.153,5.188)
        lathe(x,y,[(z-.12,.823),(z,.836),(z+.249,.223),(z+.503,.041)],'gilt',12)
        for j in range(9):f.line((u+.407+j*.17,1.523,5.102),(u+.407+j*.17,1.543,4.889),.031,'gold')

def kings():
    top=3.18
    parts,walks=stage(top,-4.5,50.213,-15,15.739,38,14.473,8.318)
    with section_at('天王殿',0,0,top):
        segment('穿堂与四天王龛')
        for s in [-1,1]:
            x=10.433*s
            parts.append([x,0,13.38,12.951,0,top+7.706])
            box((x,0,3.475),(13.39,12.891,6.998),'temple')
            box((x,0,.607),(13.486,12.981,1.236),'block')
            box((x,0,1.273),(13.556,13.096,.164),'lightstone')
            f=Facade(-s*pi/2,-3.735)
            for i in [-1,1]:
                dharma_king(f,i*2.808,(s+1)+(1 if i>0 else 0))
            f=Facade(s*pi/2,17.148)
            for u in [-4.182,0,4.182]:
                ringwindow(f,u,3.733,1.45)
                f.block(u,.106,5.678,3.924,.246,.237,'timber')
            for u in [-5.826,0,5.826]:
                f=Facade(-s*pi/2,-3.198)
                art.column(f(u,0,-.032),6.543,.284,True)
                parts.append([s*3.199,s*u,.656,.654,0,top+6.665])
        segment('前后廊和花格门窗')
        for j in range(2):
            a=pi*j;f=Facade(a,6.466)
            for s in [-1,1]:
                for i in range(3):
                    u=(6.047+4.291*i)*s
                    art.lattice(f,u,3.146 if i==0 else 3.473,3.658,5.86 if i==0 else 4.168,5)
                    if art.high:
                        f.block(u,.019,5.927,3.925,.324,.286,'timber')
                        for k in range(5):rosace(f,u+(k-2)*.77,.236,5.948,.113,'gold')
            v=Facade(a,8.14)
            for u in [-16.814,-12.311,-7.754,-3.191,3.191,7.754,12.311,16.814]:
                art.column(v(u,0,-.017),6.606,.271,False)
                parts.append([u,(-1)**j*8.14,.602,.613,0,top+6.981])
                if art.mid:art.bracket(v,u,6.076,1.003)
            v.block(0,.037,6.666,34.173,.716,.562,'wood')
            art.frieze(v,33.968,6.086,.208)
            art.plaque(Facade(a,8.757),'天王殿' if not j else '护法安民',0,5.779,5.134,1.579,'ink','gold')
            if art.mid:
                for u in [-14.58,-10.113,-5.438,5.438,10.113,14.58]:art.lantern(v,u,5.718,1.073)
        box((0,0,6.986),(34.337,16.596,.453),'wood')
        segment('飞檐与红瓦歇山顶')
        hip(38.964,19.992,7.396,3.007,26.448,7.806,1.235,2.083)
    record('kings',parts,[[0,0,35.887,17.618,0,top+8.199]],walks)

def main():
    from south import winding
    top=4.97
    parts,walks=stage(top,-6,56.67,-20,21.258,40,15.767,11.716)
    with section_at('大雄宝殿',0,2.227,top):
        segment('正殿高台与须弥石座')
        for h,w,d,t,m in [(.113,40.372,26.683,.333,'block'),(.351,40.137,26.451,.151,'lightstone'),(.667,39.813,26.01,.542,'granite'),(.953,40.031,26.394,.144,'stone'),(1.108,40.306,26.662,.174,'lightstone')]:
            box((0,0,h),(w,d,t),m)
        f=Facade(0,13.326)
        for i in range(7):
            h=1.196-(i+.5)*.171
            f.block(0,.183+.364*i,h*.5,9.397,.382,h,'paving')
            if art.high:
                for k in range(7):f.block((k-3)*1.331,.194+.364*i,h-.042,1.311,.374,.089,'lightstone')
        for s in [-1,1]:
            for h in [1.344,2.157]:f.beam((4.622*s,0,h),(4.622*s,2.557,h-1.196),.173,'lightstone')
            for j in range(4):
                f.block(4.622*s,j*.841,1.696-j*.389,.259,.243,1.121,'granite')
                if art.high:f.ball(4.622*s,j*.841,2.335-j*.389,.148,.156,.198,'lightstone',9,5)
            parts.append([4.622*s,12.387,.357,2.561,0,top+2.319])
            guard(Facade(0,13.061),12.161*s,1.19,14.939,6)
            parts.append([12.163*s,10.834,14.953,.234,0,top+2.285])
        walks.extend([[0,-15.506,11.113,40.381,top+1.196,top+1.196],[0,11.096,13.715,9.329,top+1.196,top]])
        parts.append([0,-3.215,35.875,19.946,0,top+13.467])
        segment('红砖外墙、五间深廊与七开间隔扇')
        box((0,.984,4.851),(35.873,19.948,7.403),'temple')
        box((0,.984,1.881),(35.976,20.091,1.384),'granite')
        box((0,.984,2.589),(36.031,20.126,.139),'lightstone')
        for k in range(4):
            n=5 if k%2 else 7;length=19.948 if k%2 else 35.873
            f=Facade(k*pi/2,17.941 if k%2 else 9.986,0,0,.984)
            for j in range(n):
                u=(j+.5-n*.5)*length/n
                f.block(u-length/n*.5,.013,4.819,.399,.446,7.301,'red')
                if not k:
                    door=abs(u)<5.303
                    art.lattice(f,u,4.173 if door else 4.859,length/n-.67,5.888 if door else 4.331,6)
                    if art.high:
                        f.block(u,.144,7.439,length/n-.513,.268,.576,'blue')
                        for j in range(6):rosace(f,u+(j-2.5)*.73,.289,7.434,.168,'gold')
                elif k%2 and abs(u)>.435:
                    ringwindow(f,u,4.831,1.372)
                    if art.high:
                        for x in [-1.515,1.515]:
                            for t in range(5):f.block(u+x,.043,3.377+t*.802,.139,.118,.411,'paper')
                else:
                    f.block(u,.124,4.987,length/n-.673,.193,3.981,'board')
                    f.block(u,.228,5.103,length/n-1.054,.111,3.448,'back')
                    if art.mid:
                        for i in range(9):f.block(u+(i-4)*.37,.311,5.086,.119,.129,3.52,'timber')
                f.block(u,.192,7.971,length/n+.073,.592,.395,'wood')
        segment('盘龙青石柱和大额枋')
        f=Facade(0,11.724)
        for j in range(8):
            u=(j-3.5)*5.178
            if j in (3,4):
                winding(u,-11.724,-1 if j==3 else 1,1.196)
                lathe(u,-11.724,[(6.779,.553),(6.985,.431),(7.467,.487),(7.761,.686)],'granite',12)
            else:art.column(f(u,0,1.157),6.566,.313,True)
            parts.append([u,9.497,1.13 if j in (3,4) else .692,.813,0,top+8.083])
            if art.mid:art.bracket(f,u,7.249,1.193)
        f.block(0,.139,7.881,36.918,.857,.597,'wood')
        art.frieze(f,36.261,7.279,.274)
        art.plaque(Facade(0,12.517),'大雄宝殿',0,7.493,5.038,1.734,'ink','gold')
        if art.mid:
            for j in [-3,-2,-1,1,2,3]:art.lantern(f,j*5.178,7.01,1.244)
        box((0,0,8.387),(37.684,24.643,.578),'wood')
        segment('下重檐与腰窗')
        hip(41.936,28.847,8.868,3.084,30.671,17.322,1.342,0)
        box((0,0,12.761),(30.817,17.497,2.866),'wall')
        for j in range(4):
            w=17.497 if j%2 else 30.817;n=5 if j%2 else 9
            f=Facade(pi*j/2,15.443 if j%2 else 8.779)
            f.block(0,.092,12.936,w,.267,1.331,'teak')
            for k in range(n):
                u=(k+.5-n*.5)*w/n
                f.block(u,.215,12.889,w/n-.482,.165,.958,'pine')
                if art.mid:
                    f.block(u-w/n*.5,.26,12.982,.269,.396,2.252,'red')
                    if art.high:
                        for t in range(8):f.block(u+(t-3.5)*.322,.321,12.902,.068,.128,1.063,'paper')
                        art.bracket(f,u,13.613,.923)
        segment('上重歇山、红燕尾与双龙')
        hip(35.936,22.657,14.516,3.451,23.591,9.747,1.343,2.608)
    record('main',parts,[[0,-2.222,39.616,25.942,0,top+9.524]],walks)

def urn():
    top=4.97
    with section_at('少林禅寺宝鼎',0,0,top):
        f=Facade(0,0)
        segment('花岗石阶与兽足')
        lathe(0,0,[(-.033,1.622),(.152,1.621),(.166,1.426),(.341,1.426),(.381,1.291)],'lightstone',8)
        for a in [pi,pi/3,-pi/3]:
            g=Facade(a,.721)
            g.line((0,.131,.369),(0,.04,1.113),.116,'bronze',11,.199)
            g.ball(0,.177,.443,.188,.247,.128,'brass')
            g.ball(0,.12,1.068,.224,.198,.216,'brass')
            if art.mid:
                for k in [-1,1]:
                    g.ball(.095*k,.292,1.105,.043,.051,.048,'gold')
                    g.line((.044*k,.238,1.154),(.153*k,.152,1.344),.051,'brass',6,.012)
        segment('圆腹铜鼎、铭牌与双耳')
        n=44 if art.high else 24 if art.mid else 10
        lathe(0,0,[(.843,.58),(.939,.774),(1.217,.973),(1.576,1.088),(1.903,1.006),(2.037,.934),(2.146,1.138),(2.226,1.143),(2.259,.969)],'bronze',n)
        lathe(0,0,[(2.243,.961),(2.286,.976)],'ash',n)
        for z,r in [(1.066,.918),(1.28,1.041),(1.748,1.095),(2.168,1.163)]:
            lathe(0,0,[(z-.021,r-.022),(z,r+.028),(z+.046,r-.012)],'brass',n,caps=False)
        for a in [-pi/2,pi/2]:
            g=Facade(a,.929)
            for s in [-1,1]:
                p=[(s*.226,.028,1.678),(s*.218,.354,1.971),(s*.238,.396,2.583),(s*.238,.241,2.82),(s*.227,.073,2.798)]
                for a1,b1 in zip(p,p[1:]):g.line(a1,b1,.078,'brass',7)
            g.line((-.234,.072,2.798),(.234,.072,2.798),.084,'bronze',9)
            g.ball(0,.279,2.693,.204,.173,.194,'brass')
        art.plaque(Facade(0,1.103),'少林禅寺',0,1.541,1.117,.402,'bronze','gold')
        for j in range(6):
            g=Facade(j*pi/3,.893)
            g.line((0,0,2.184),(0,0,3.538),.065,'bronze',7)
            if art.mid:
                g.block(0,0,3.304,.761,.096,.198,'brass')
                rosace(g,0,.082,3.304,.087,'gold')
        if art.high:
            for i in range(33):
                a=i*2.371;r=.629*sqrt((i+1)/33)
                x=r*cos(a);y=r*sin(a)
                f.line((x,y,2.271),(1.123*x,1.123*y,2.763+.104*sin(a)),.011,'red')
        segment('六角攒尖炉盖与葫芦顶')
        lathe(0,0,[(3.479,.958),(3.578,1.437),(3.677,1.47),(3.894,.791),(4.279,.238)],'bronze',6,pi/6)
        for j in range(6):
            g=Facade(j*pi/3+pi/6,0)
            p=[(0,1.626,3.946),(0,1.532,3.756),(0,.798,3.944),(0,.223,4.296)]
            for a,b in zip(p,p[1:]):g.line(a,b,.051,'brass')
        lathe(0,0,[(4.196,.237),(4.328,.281),(4.463,.192),(4.598,.231),(4.813,.076),(4.924,.124),(5.211,.017)],'brass',12)
    record('urn',[[0,0,2.91,2.908,0,top+4.659]],anchor=[2290,-780])

def octagon(radius,core,h,rise,curve,count=8,fields='roof'):
    r=math.tan(pi/count)
    for j in range(count):
        f=Facade(j*tau/count,0,h)
        def pt(p,t):
            d=radius+(core-radius)*t
            return f(d*p*r,d,rise*t*(.519+.481*t)+curve*(p**6)*(1-t)**1.741)
        def slat(u,v,a,b,width,col):
            tube(pt(u,a),pt(v,b),width,col,6 if art.high else 4,caps=False)
        n=12 if art.high else 6 if art.mid else 4
        q=5 if art.high else 3 if art.mid else 2
        mesh=[[pt(i*2/n-1,k/q) for i in range(n+1)] for k in range(q+1)]
        soffit=[[p-ez*.177 for p in row] for row in mesh]
        panel(mesh,fields);panel(soffit,'eaves',True);panel([soffit[0],mesh[0]],'tile')
        if not art.mid:continue
        for k in range(q):slat(-1,-1,k/q,(k+1)/q,.148,'ridge')
        for k in range(n):rod(soffit[0][k],soffit[0][k+1],.127,'red')
        tip=mesh[0][0]
        tube(tip,tip+(tip-f(0,0,0))*.027+ez*.45,.137,'ridge',7,.036)
        if art.high:
            tube(tip-ez*.119,tip-ez*.651,.029,'bronze',6)
            lathe(tip.x,tip.y,[(tip.z-.823,.154),(tip.z-.77,.114),(tip.z-.598,.089),(tip.z-.536,.026)],'brass',8)
            rows=round(radius*r*2/.271)
            for i in range(rows):
                p=(i+.5)*2/rows-1
                for k in range(q):slat(p,p,k/q,(k+1)/q,.068,'tile' if i%5 else fields)
                e=pt(p,0)
                tube(e,e+f.n*.13,.096,'orange',7)
                if i%2:rod(e-ez*.227,pt(p,.612)-ez*.281,.108,'teak')

def wood_lotus():
    segment('荷瓶观音 · 木雕花座')
    for m,col in [('woodshade','774029'),('woodreddish','a1572e'),('woodlight','b46d3b'),('heartwood','8a4123')]:material(m,col,.549)
    m=32 if art.high else 18 if art.mid else 9
    lathe(0,0,[(-.033,2.181),(.291,2.168),(.324,1.913),(.632,1.821),(.874,1.423),(1.082,1.356),(1.293,1.664),(1.423,1.786),(1.556,1.791),(1.817,1.262),(2.193,1.456),(2.572,1.937),(2.982,1.714)],'heartwood',m)
    if not art.mid:
        lathe(0,0,[(2.954,1.219),(6.821,.69),(8.467,1.047),(9.323,.539),(10.564,.711),(12.004,.07)],'woodreddish',9)
        return
    for i in range(18):
        g=Facade(tau*i/18,1.379)
        g.ball(0,.081,1.024,.226,.134,.284,'woodlight',8,5)
        for j in range(2):
            g=Facade(pi*(i+j*.5)/9,1.56-.212*j)
            g.ball(0,.104,2.42+j*.289,.322,.242,.449,'woodlight',10,5)
            if art.high:
                for s in [-1,1]:g.line((s*.247,.16,2.479+j*.289),(0,.254,2.933+j*.164),.067,'woodreddish',7,.016)
    segment('木雕垂裳与莲花')
    f=Facade(0,0)
    rings=[(2.904,-.083,-.144,1.218,.783),(3.311,-.093,-.166,1.112,.724),(4.064,-.149,-.137,.986,.724),(5.223,-.042,-.041,.887,.596),(6.24,.04,-.074,.853,.58),(6.851,.076,.036,.746,.53),(7.31,.096,.024,.657,.481),(7.854,.079,.036,.724,.542),(8.352,.055,0,.929,.641),(8.713,0,-.03,.988,.477),(9.048,0,-.087,.42,.293),(9.724,-.024,.028,.357,.315)]
    def xyz(a,z,u,v,w,d):
        q=1+.062*sin(13*a+z*.79)+.031*cos(7*a+z*.67)
        return f(u+q*w*sin(a),v+q*d*cos(a),z+.038*sin(a*4+z))
    panel([[xyz(tau*i/m,*p) for i in range(m+1)] for p in rings],'woodreddish')
    for s in [-1,1]:
        f.ball(s*.343,.258,3.086,.293,.682,.149,'woodlight',13,6)
        f.line((s*.851,0,8.459),(s*1.118,.126,7.141),.39,'woodreddish',16,.324)
        f.line((s*1.119,.126,7.167),(s*.459,.812,7.054),.404,'woodreddish',14,.232)
        f.line((s*.508,.749,7.134),(s*.259,.989,7.149),.152,'woodlight',11,.124)
        f.ball(s*.193,1.051,7.164,.173,.119,.096,'woodlight',14,8)
        f.ball(s*1.128,.115,6.444,.398,.299,.947,'woodreddish',14,8)
        if art.high:
            for i in range(4):
                f.line((s*.251,1.081,7.193-.042*i),(s*.036,1.192,7.261-.036*i),.025,'woodlight',6)
            for i in range(3):
                pts=[(s*.457,.229,8.956),(s*(.712+i*.063),.397,8.579),(s*(.532+i*.089),.567,8.108),(s*.281,.601,7.938+i*.08),(-s*.581,.543,7.537+i*.103),(-s*.718,.324,6.759+i*.143)]
                for p,q in zip(pts,pts[1:]):f.line(p,q,.053,'woodlight')
            for i in range(14):
                a=i*pi/27
                f.ball(s*.471*cos(a),.456+.283*sin(a),8.927-1.141*sin(a),.061,.058,.068,'woodlight',7,4)
    lathe(0,-1.019,[(7.243,.174),(7.317,.178),(7.487,.214),(7.643,.227),(7.864,.081),(8.126,.068),(8.186,.127)],'woodlight',16)
    segment('木雕发髻、面部与冠饰')
    f.ball(-.084,.072,10.073,.529,.472,.711,'woodlight',m,15)
    f.ball(-.072,-.113,10.683,.614,.533,.611,'woodshade',m,10)
    f.ball(-.042,-.121,11.254,.337,.348,.377,'woodshade',18,9)
    for s in [-1,1]:
        f.ball(-.071+s*.503,.053,10.009,.09,.144,.226,'woodlight',9,6)
        f.ball(-.071+s*.539,.092,9.798,.065,.069,.113,'woodlight',9,6)
        f.line((-.067+s*.459,-.092,10.662),(s*.736,-.141,8.869),.171,'woodshade',11,.131)
        if art.high:
            for h in [10.138,10.269]:
                pts=[(-.071+s*(.071+.304*t),.546-.146*t**1.762,h+.036*t+(.047 if h>10.2 else -.047)*sin(pi*t)) for t in [i/8 for i in range(9)]]
                for p,q in zip(pts,pts[1:]):f.line(p,q,.018,'woodshade')
            f.line((-.076,.501,9.852),(-.076+s*.129,.462,9.881),.015,'woodshade')
    f.ball(-.086,.523,9.994,.068,.069,.131,'woodlight',12,6)
    for j in range(13):
        g=Facade(j*tau/13,.545)
        g.ball(0,0,10.859,.149,.122,.314,'woodlight',9,5)
        g.ball(0,.036,10.669,.112,.105,.107,'woodreddish')
    lathe(0,.134,[(11.389,.298),(11.464,.349),(11.564,.212),(11.733,.253),(11.912,.091),(12.013,.02)],'woodlight',18)

def lotus():
    top=5.71
    parts,walks=stage(top,-1.19,47.34,-17,14.893,28,11.762,8.762)
    with section_at('观音阁',0,0,top):
        wood_lotus()
        parts.append([0,0,4.146,4.153,0,top+11.986])
        segment('花砖地坪与八角回廊')
        lathe(0,0,[(-.129,11.537),(.037,11.537)],'stone',8,pi/8)
        if art.high:
            for i in range(8):
                f=Facade(i*pi/4,0)
                for r in [2.791,6.937,8.617,10.354]:
                    f.block(0,r,.035,r*.829,.112,.023,'granite')
                    f.beam((-r*.413,r,.038),(-.94,2.271,.038),.049,'lightstone')
        for k,(r,z,h,over,inner,rise) in enumerate([(8.447,0,5.613,10.941,7.382,2.271),(7.391,7.874,2.623,9.151,6.284,2.148),(6.283,12.638,2.773,8.111,.236,4.689)]):
            segment(['八角底层 · 对开门、透光圆窗','腰檐层 · 木格与回栏','顶层格心、藻井和攒尖'][k])
            w=r*2*math.tan(pi/8)
            for i in range(8):
                a=i*pi/4;f=Facade(a,r,z)
                if not k:
                    if i%2==0:
                        for sign in [-1,1]:
                            x=sign*(w*.25+1.085);span=w*.5-2.17
                            f.block(x,.022,h*.5,span,.453,h,'temple')
                            art.lattice(f,x,h*.447,span-.151,h*.83,2)
                            parts.append([x*cos(a)+r*sin(a),r*cos(a)-x*sin(a),span,.515,-a,top+h])
                    else:
                        f.block(0,0,h*.46,w,.486,h*.924,'temple')
                        parts.append([r*sin(a),r*cos(a),w,.53,-a,top+h])
                        f.block(0,.034,.646,w,.522,1.386,'granite')
                        ringwindow(Facade(a,r+.223),0,3.053,1.327)
                        ringwindow(Facade(a+pi,-r+.251),0,3.053,1.327)
                    for u in [-w*.5,-2.189,2.189]:
                        g=Facade(a,r+.486)
                        art.column(g(u,0,.021),h-.133,.237,False)
                        if art.mid:art.bracket(g,u,h-.717,.792)
                        parts.append([u*cos(a)+(r+.486)*sin(a),(r+.486)*cos(a)-u*sin(a),.558,.558,0,top+h])
                    if not i:art.plaque(Facade(0,r+1.096),'观音阁',0,h-.977,3.644,1.251,'ink','gold')
                    if art.mid:
                        for s in [-1,1]:art.lantern(f,2.686*s,h-1.412,.821)
                else:
                    f.block(0,0,h*.418,w+.063,.336,h+1.037,'red')
                    f.block(0,.177,h*.437,w-.394,.127,h*.661,'back')
                    if art.mid:
                        for j in range(12 if art.high else 5):
                            u=(j+.5-(6 if art.high else 2.5))*(w-.384)/(12 if art.high else 5)
                            f.block(u,.259,h*.449,.083,.103,h*.659,'paper')
                        f.block(0,.281,h*.491,w-.266,.123,.087,'paper')
                    f.block(-w*.5,.038,h*.327,.348,.414,h+1.276,'wood')
                    if art.high:art.bracket(f,-w*.5,h-.677,.771)
                f.block(0,.068,h-.481,w+.246,.694,.476,'timber')
                if art.high or not k:art.frieze(f,w,h-.751,.366)
                if k==1:balustrade(Facade(a,r+.414),w+.346,z,3)
                for sign in [-1,1]:
                    f.beam((sign*w*.5,-.008,h-.453),(sign*(w*.5-.541),-1.379,h+1.166),.269,'teak')
            octagon(over,inner,z+h,rise,.931 if k<2 else 1.183)
        lathe(0,0,[(19.953,.487),(20.221,.535),(20.463,.272),(20.696,.406),(21.016,.173),(21.222,.257),(21.396,.126),(22.034,.015)],'gilt',16)
    record('lotus',parts,[[0,0,15.982,15.953,0,top+15.444]],walks)

def rear(library):
    title='藏经阁' if library else '法堂'
    if library:
        top=6.554
        parts,walks=stage(top,-4.72,47.744,-18,14.838,36,13.946,14.46)
        width=32.091;depth=13.79;h=5.737;n=7
    else:
        top=5.28
        parts,walks=stage(top,-2.776,42.803,-13,10.686,27,12.024,13.261)
        width=28.824;depth=11.296;h=6.287;n=5
    d=depth*.5
    with section_at(title,0,0,top):
        segment('石裙与抱鼓')
        box((0,0,.271),(width+1.819,depth+4.956,.568),'granite')
        box((0,0,.622),(width+2.06,depth+5.06,.161),'lightstone')
        walks.extend([[0,-d-2.546,d+2.529,width+2.06,top+.701,top+.701],[0,d+2.52,d+3.971,5.62,top+.701,top]])
        for j in range(4):
            z=.702-(j+.5)*.175
            box((0,-d-2.701-.367*j,z*.5),(5.838,.376,z),'lightstone')
        for s in [-1,1]:
            f=Facade(0,d+2.817)
            f.block(s*3.175,0,.544,.578,1.12,1.131,'granite')
            f.line((s*2.842,0,1.243),(s*3.437,0,1.243),.537,'stone',20 if art.mid else 7)
            f.line((s*2.774,0,1.243),(s*3.519,0,1.243),.37,'marble',17 if art.mid else 7)
            parts.append([s*3.175,d+2.82,.741,1.15,0,top+1.819])
        parts.append([0,0,width+.121,depth+.07,0,top+(12.263 if library else 7.419)])
        for k in range(2 if library else 1):
            segment('经窗与重楼朱栏' if k else '罗汉间与花隔扇')
            w=width-k*3.093;l=depth-k*2.077
            base=.697 if k==0 else 8.468
            h1=h-.917*k
            box((0,0,base+h1*.5),(w,l,h1),'shrine' if not k else 'cinnabar')
            if not k:
                box((0,0,1.254),(w+.067,l+.093,1.238),'block')
                box((0,0,1.876),(w+.139,l+.167,.124),'stone')
            else:
                box((0,0,base-.225),(w+2.815,l+2.931,.462),'timber')
            for i in range(4):
                length=l if i%2 else w; r=(w if i%2 else l)*.5
                bays=3 if i%2 else n;pitch=length/bays
                f=Facade(i*pi/2,r,base)
                if k:
                    g=Facade(i*pi/2,r+1.281)
                    balustrade(g,length+2.565,base,bays+3)
                for j in range(bays):
                    u=(j+.5-.5*bays)*pitch
                    f.block(u-.5*pitch,.13,h1*.482,.346,.399,h1*.994,'red')
                    if i==0:
                        if k:
                            f.block(u,.057,h1*.459,pitch-.395,.193,h1-.983,'timber')
                            f.block(u,.171,h1*.487,pitch-.746,.153,h1-1.393,'ink')
                            if art.mid:
                                for a in range(9):f.block(u+(a-4)*.329,.25,h1*.489,.075,.107,h1-1.412,'ochre')
                                for y in [.983,1.281,3.563,3.863]:f.block(u,.261,y,pitch-.641,.122,.068,'timber')
                        else:art.lattice(f,u,h1*.441 if abs(u)<1.1*pitch else h1*.535,pitch-.517,h1*.836 if abs(u)<1.1*pitch else h1*.598,5)
                    elif i%2 and not k:ringwindow(f,u,h1*.521,1.239)
                    else:
                        f.block(u,.131,h1*.506,pitch-.661,.224,h1*.559,'teak')
                        f.block(u,.253,h1*.539,pitch-1.023,.12,h1*.464,'blue')
                        if art.high:
                            for t in range(6):f.block(u+(t-2.5)*.441,.326,h1*.526,.066,.115,h1*.49,'wood')
                f.block(0,.151,h1-.284,length+.177,.448,.373,'wood')
            segment('倚柱与梁架'+str(k+1))
            f=Facade(0,l*.5+(1.053 if k else 1.767),base)
            for j in range(n+1):
                u=(j/n-.5)*w
                art.column(f(u,0,0),h1-.117,.214 if library else .243,k==0 and not library)
                if not k:parts.append([u,d+1.767,.507,.527,0,top+h+.714])
                if art.mid:
                    art.bracket(f,u,h1-.611,.788 if library else .927)
                    if j not in [n//2,n//2+1]:art.lantern(f,u+.32,h1-.889,.769)
            f.block(0,.101,h1-.309,w+.543,.636,.393,'teak')
            art.frieze(f,w+.391,h1-.701,.208)
            if not library or k:
                art.plaque(Facade(0,l*.5+(1.623 if k else 2.41),base),title,0,h1-.945,3.981,1.427,'board','gold')
            segment('屋盖'+str(k+1))
            if not library:gable(w+3.77,l+6.312,base+h1+.241,3.394,.864,True)
            elif not k:hip(w+5.329,l+6.626,base+h1+.241,1.712,w-2.572,l-1.527,.863,0)
            else:hip(w+5.263,l+5.294,base+h1+.269,3.143,w-5.678,l-4.975,1.147,2.037)
        if not library:
            segment('法堂外石经幢')
            for s in [-1,1]:
                x=s*16.729
                lathe(x,-6.872,[(0,.831),(.338,.784),(.659,.447),(.779,.591),(.921,.419),(3.562,.424),(3.69,.547),(3.863,.883),(4.361,.271),(4.44,.395),(4.669,.114),(4.893,.179),(5.239,.023)],'carving',8)
                parts.append([x,6.872,1.482,1.486,0,top+4.027])
                if art.high:
                    for j in range(8):
                        g=Facade(pi*j/4,.407,0,x,-6.872)
                        for a in range(6):rosace(g,0,.051,1.263+a*.389,.108,'lightstone')
    record('sutra' if library else 'dharma',parts,[[0,d+1.481,width+.33,3.264,0,top+h+1.342]],walks)

def practitioner(f,u,z,i):
    # Sculpted silhouette per bay. The stance and sleeves vary with the pose.
    s=(-1)**i
    p=i%5
    def point(x,y,d=.168):return (u+s*x,d,z+y)
    def bone(a,b,r,c='granite',r2=None):f.line(a,b,r,c,9,r2)
    def bead(a,r,c='lightstone'):f.ball(*a,r,r*.816,r,c,10,5)
    hips=point(0,1.026);chest=point(.137 if p in [0,4] else .017,1.496)
    head=point(.163 if p in (0,4) else .016,1.868)
    bone(hips,chest,.197,'lightstone',.268)
    bone(chest,head,.103,'stone')
    bead(head,.18);bead(point((.312 if p in [0,4] else .156),1.862,.263),.043)
    for side in [-1,1]:
        a=point(side*.151,1.027)
        b=point(side*.54,.653)
        end=point(side*.713,.152)
        if side>0 and p==1:b=point(.459,1.219);end=point(.927,1.463)
        if side<0 and p==3:b=point(-.483,1.127);end=point(-.239,.777)
        bone(a,b,.161,'lightstone',.122);bone(b,end,.118,'granite',.089);bead(b,.133,'lightstone')
        bone(end,(end[0]+.19*s,end[1],end[2]+.021),.08,'stone')
        a=point(side*.183,1.539,.203)
        b=point(side*.435,1.313,.271)
        end=point(side*.633,1.678,.264)
        if side>0:
            b=point(.568,1.519+.104*p,.224);end=point(.994,1.454+.191*p,.248)
        elif p%2:b=point(-.527,1.81,.202);end=point(-.233,2.214)
        elif p==0:end=point(.061,1.211,.358)
        bone(a,b,.146,'lightstone',.124);bone(b,end,.117,'granite',.077);bead(end,.098)
        if p==4 and side==1:
            bone(point(1.228,2.374,.207),point(-1.081,1.206,.312),.042,'stone')
    f.block(u,.374,z+1.169,.477,.088,.091,'plinth')

def gallery(east):
    top=4.97
    length=32.419;parts=[]
    with section_at('东廊' if east else '西廊',0,0,top):
        segment('九间木构回廊')
        for s in [-1,1]:
            f=Facade(0,s*1.926)
            for j in range(10):
                x=(j/9-.5)*length
                art.column(f(x,0,-.021),4.153,.149,s<0)
                if art.mid:art.bracket(f,x,3.712,.583)
                parts.append([x,s*1.926,.334,.334,0,top+4.162])
            f.block(0,.054,3.993,length+.514,.347,.293,'teak')
            art.frieze(f,length,3.658,.17)
        segment('石屏 · 拳姿与器械浮雕')
        f=Facade(0,-1.931)
        for j in range(9):
            x=((j+.5)/9-.5)*length
            if j in (2,6):
                if art.mid:art.lantern(Facade(0,1.935),x,3.206,.752)
                continue
            f.block(x,0,1.842,3.56,.202,3.692,'stone')
            f.block(x,.097,1.953,3.167,.143,2.749,'carving')
            f.block(x,.146,1.953,2.973,.097,2.53,'basalt')
            parts.append([x,-1.931,3.589,.364,0,top+4.012])
            if art.high:
                practitioner(f,x,.707,j+(1 if east else 3))
                for t in [-1,1]:
                    for h in [.927,2.953]:rosace(f,x+t*1.238,.246,h,.124,'marble')
                for t in range(5):f.block(x+(t-2)*.565,.14,.413,.49,.117,.156,'lightstone')
                f.block(x,.113,3.467,3.059,.131,.163,'granite')
            elif art.mid:
                f.ball(x,.229,1.961,.536,.106,.961,'lightstone')
            if art.mid and j%2==0:art.lantern(Facade(0,1.892),x,3.369,.644)
        segment('直脊筒瓦与端头')
        if east:gable(33.915,5.594,4.393,1.233,.584,False)
        else:
            plain(33.814,5.676,4.423,1.261,'ridge','roof','tile',.199)
            if art.high:art.crest(Facade(0,0),33.69,5.758,.478,False)
    record('east' if east else 'west',parts,[[0,0,33.826,5.538,0,top+5.021]],anchor=[2290,-780])

def yard():
    top=3.989
    parts,walks=stage(top,-5.106,47.637,-24.166,18.914,40,13.846,10.413)
    with section_at('演武场',0,0,top):
        segment('青石演武坪与中圈')
        f=Facade(0,0)
        box((0,0,.022),(22.351,26.167,.051),'granite')
        for s in [-1,1]:
            f.block(s*10.981,0,.052,.157,25.769,.023,'sand')
            f.block(0,s*12.781,.052,22.073,.157,.023,'sand')
        for j in range(4 if art.mid else 1):
            r=[6.023,5.746,2.401,2.145][j]
            n=64 if art.high else 32 if art.mid else 14
            for k in range(n):
                a,b=k*tau/n,(k+1)*tau/n
                panel([[f(t*cos(v),t*sin(v),.065) for v in [a,b]] for t in [r,r+.107]],'sand')
        if art.high:
            for i in range(13):
                f.block(0,(i-6)*1.977,.048,21.677,.019,.009,'block')
                f.block((i-6)*1.68,0,.049,.018,25.451,.009,'block')
        segment('北侧照壁、瓦檐与题额')
        box((0,19.919,2.339),(23.248,.929,4.763),'temple')
        box((0,19.919,.624),(23.781,1.149,1.347),'block')
        box((0,19.919,1.267),(23.848,1.21,.156),'marble')
        parts.append([0,-19.919,23.763,1.18,0,top+5.456])
        f=Facade(0,-19.429)
        for s in [-1,1]:
            f.block(s*11.448,.009,2.393,.719,.939,4.959,'granite')
            for k in range(3):
                u=(5.037+k*2.399)*s
                f.block(u,.014,2.972,2.232,.129,2.793,'stone')
                f.block(u,.126,2.934,2.089,.129,2.453,'carving')
                if art.high:practitioner(f,u,1.801,k+(s+1))
        art.plaque(Facade(0,-19.215),'演武场',0,3.213,6.876,2.357,'board','gold')
        with section_at('照壁檐',0,19.919):
            gable(24.792,3.474,4.967,1.186,.81,False)
        segment('木桩、石锁与梅花桩')
        for i in range(5):
            x=-16.252;v=(i-2)*5.296
            parts.append([x,v,1.466,1.419,0,top+2.242])
            lathe(x,-v,[(-.035,.636),(.187,.686),(.368,.472),(.503,.219),(1.858,.231),(2.174,.17),(2.203,.149)],'timber',14 if art.mid else 6)
            if art.mid:
                for z in [.486,1.087,1.794,1.918]:lathe(x,-v,[(z,.236),(z+.075,.239)],'brass',12)
                for s in [-1,1]:
                    g=Facade(pi/2,0,0,x,-v)
                    g.line((0,0,1.474+s*.084),(s*.348,.847,1.538+s*.121),.079,'timber',9,.051)
                g.line((0,0,.818),(0,.433,.565),.106,'timber',8)
                g.line((0,.433,.565),(0,.784,.177),.107,'timber',8,.056)
                for h in [1.181,1.211,1.241,1.271,1.301]:
                    lathe(x,-v,[(h,.236),(h+.019,.241)],'sand',12)
        for k in range(3):
            for j in range(5):
                x=14.037+k*2.634;v=2.21+1.68*j+(k%2)*.834
                h=.745+.289*sin(j*1.47+k)
                lathe(x,-v,[(0,.428),(.164,.391),(.24,.214),(h,.228),(h+.058,.231)],'timber',12 if art.mid else 6)
                if art.mid:lathe(x,-v,[(h+.048,.233),(h+.093,.234)],'sand',12)
                parts.append([x,v,.553,.558,0,top+h])
        segment('双排兵器架')
        for k in range(2):
            x=15.143+4.28*k;v=-7.2
            parts.append([x,v,1.312,10.167,0,top+3.368])
            g=Facade(-pi/2,0,0,x,-v)
            for s in [-1,1]:
                g.block(4.817*s,0,.11,.32,1.45,.236,'teak')
                g.block(4.817*s,0,1.114,.184,.226,2.32,'red')
                g.ball(4.817*s,0,2.312,.119,.123,.166,'gilt')
            for h in [.277,1.797]:g.block(0,0,h,9.824,.218,.181,'red')
            for j in range(9):
                u=(j-4)*1.036;t=2.791+.312*cos(j*.946+k)
                g.line((u,.388,.145),(u,.079,t),.049,'timber',8)
                if not art.mid:continue
                g.line((u,.085,t-.089),(u,.071,t+.153),.084,'brass',9)
                g.line((u,.078,t+.094),(u,.047,t+.749),.139 if k else .097,'lightstone',5,.007)
                if k and j%2:
                    g.line((u,.078,t+.203),(u+.237,.074,t+.301),.087,'granite')
                    g.line((u+.237,.074,t+.301),(u+.248,.057,t+.676),.097,'lightstone',6,.021)
                if art.high:
                    for a in range(6):
                        g.line((u,.064,t-.063),(u+.091*cos(tau*a/6),.097+.124*sin(tau*a/6),t-.473),.037,'cinnabar',6,.014)
    record('yard',parts,[],walks)

def tower(east):
    from luojia import chime,temple_drum
    top=1.622 if east else 2.158
    parts,walks=stage(top,-1.672 if east else -1.928,13.98,-8.26,6.633,13,5.168,5.149)
    name='钟楼' if east else '鼓楼'
    with section_at(name,0,0,top):
        segment('红砖阁座与白石洞门')
        box((0,0,2.37),(8.996,9.193,4.78),'shrine')
        box((0,0,.478),(9.146,9.352,1.047),'granite')
        box((0,0,1.017),(9.312,9.428,.138),'marble')
        parts.append([0,0,9.163,9.35,0,top+6.942])
        for k in range(4):
            a=k*pi/2;f=Facade(a,4.539 if k%2 else 4.642)
            if k%2==0:
                art.lattice(f,0,1.891,2.523,3.704,4)
                for s in [-1,1]:
                    ringwindow(f,2.917*s,2.521,.732)
                    f.block(1.42*s,.103,1.849,.221,.321,3.903,'lightstone')
                if k==0:art.plaque(Facade(a,5.067),name,0,3.65,2.461,.936,'board','gold')
            else:
                for j in range(3):
                    ringwindow(f,(j-1)*2.669,2.558,.964)
            for s in [-1,1]:
                f.block(4.261*s,.122,2.264,.438,.336,4.511,'lightstone')
                if art.mid:art.bracket(f,4.267*s,3.948,.784)
            f.block(0,.122,4.437,9.562,.531,.296,'teak')
            art.frieze(f,9.197,4.098,.214)
        segment('底层四坡与平坐')
        hip(12.681,12.851,4.891,1.836,6.971,6.971,.769,0)
        lathe(0,0,[(6.48,3.926),(6.852,4.163),(7.04,4.038)],'wood',8,pi/8)
        segment('八角明楼与斜撑')
        for k in range(8):
            f=Facade(k*pi/4,3.093)
            art.column(f(-1.281,0,7.019),4.792,.233,False)
            f.block(0,0,11.799,2.762,.437,.417,'teak')
            f.beam((-1.273,0,10.893),(-.42,0,11.647),.162,'red')
            f.beam((1.273,0,10.893),(.42,0,11.647),.162,'red')
            if art.mid:
                art.frieze(f,2.613,11.557,.124)
                art.bracket(f,-1.279,11.484,.754)
            balustrade(Facade(f.a,3.617),2.999,7.024,2)
        if east:chime()
        else:temple_drum()
        segment('八角攒尖与宝顶')
        octagon(5.067,.262,12.158,3.137,.878)
        lathe(0,0,[(15.018,.436),(15.374,.463),(15.48,.289),(15.683,.327),(16.038,.139),(16.227,.231),(16.873,.016)],'gilt',12)
    record('bell' if east else 'drum',parts,[],walks)

def pavilion():
    top=2.059
    parts,walks=stage(top,-2.461,25.483,-10.764,7.667,18.24,6.673,5.68)
    with section_at('禅亭',0,0,top):
        segment('六角台座与靠凳')
        lathe(0,0,[(-.047,5.396),(.149,5.391),(.177,5.172),(.321,5.173),(.364,4.986),(.474,4.964)],'lightstone',6,pi/6)
        walks.append([0,-4.357,4.357,5.407,top+.474,top+.474])
        for s in [1,-1]:
            walks.append([0,4.312 if s==1 else -4.701,4.701 if s==1 else -4.312,5.389,top+.474 if s==1 else top,top if s==1 else top+.474])
        for i in range(6):
            a=i*pi/3;f=Facade(a,3.881)
            art.column(f(-2.24,0,.452),4.691,.195,True)
            parts.append([-2.24*cos(a)+3.881*sin(a),3.881*cos(a)+2.24*sin(a),.49,.492,0,top+5.097])
            if i%3:
                parts.append([3.812*sin(a),3.812*cos(a),4.436,.609,-a,top+1.61])
                f.block(0,-.143,.913,4.158,.583,.139,'timber')
                for j in range(4):f.block((j-1.5)*1.238,-.133,.716,.236,.479,.451,'granite')
                f.block(0,.184,1.475,4.336,.147,.132,'teak')
                if art.mid:
                    for j in range(13):f.beam(((j-6)*.316,.011,.897),((j-6)*.316,.184,1.5),.087,'red')
            for s in [-1,1]:
                f.beam((s*2.19,0,3.668),(s*1.067,0,4.664),.217,'timber')
                if art.high:
                    for j in range(7):f.ball(s*(1.241+j*.144),.053,4.634-.123*j,.146,.137,.18,'wood')
            f.block(0,.019,4.886,4.771,.471,.43,'wood')
            art.frieze(f,4.401,4.536,.213)
            if art.mid:
                for u in [-2.239,0]:art.bracket(f,u,4.899,.798)
                art.lantern(f,-1.534,4.263,.612)
        art.plaque(Facade(0,4.283),'禅亭',0,4.361,2.121,.859,'ink','gold')
        segment('六角绿瓦与藻井')
        lathe(0,0,[(5.012,4.737),(5.201,4.713)],'pine',6,pi/6)
        if art.high:
            for j in range(5):
                lathe(0,0,[(5.036-j*.027,3.881-j*.639),(4.985-j*.027,3.826-j*.639)],'gilt' if j%2 else 'timber',6,pi/6)
        material('tile','438672',.521);material('ridge','6c9980',.482)
        octagon(5.631,.236,5.527,2.961,1.103,6,'pine')
        lathe(0,0,[(8.371,.337),(8.676,.386),(8.812,.217),(9.18,.139),(9.353,.231),(9.699,.019)],'brass',16)
    record('zen',parts,[[0,0,9.972,8.956,0,top+6.89]],walks)
