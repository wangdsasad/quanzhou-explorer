"""Longtoushan south slope. Courtyard and axes follow the published
sequence, adapted to old residential lots and the roundabout."""
from craft import *
import ornament as art
from harbours import place_plan
from halls import hip,gable,lion
from shisun import palette,pave,plate,timber_frame,stonepost,coiled,rolled,altar,icon,censer,peacock
datum=[-1618.047,-186.969]
rear=1.297
court=.264

def temple(key,level):
    palette(level)
    if key=='main':main();return '泉郡西岳宫正殿'
    return forecourt(key)

def star(f,x,v,z,s):
    segment('刘星主 · 冠、笏、垂带和髯须')
    icon(x,v,z,0,s,4,'星主')
    g=Facade(0,v,z,x=x)
    def leg(a,b,r,col,end=None):
        g.line(tuple(q*s for q in a),tuple(q*s for q in b),s*r,col,7,None if end==None else end*s)
    g.block(0,-.026*s,1.213*s,.352*s,.333*s,.164*s,'ink')
    g.block(0,-.021*s,1.315*s,.448*s,.464*s,.056*s,'cedar')
    g.block(0,-.021*s,1.346*s,.456*s,.47*s,.017*s,'gold')
    for a in [-1,1]:
        leg((a*.182,.047,.723),(a*.203,.268,.562),.122,'carmine',.101)
        leg((a*.203,.268,.562),(a*.058,.315,.63),.106,'red',.093)
        leg((a*.119,.291,.611),(a*.081,.316,.616),.102,'oldgold')
        leg((a*.083,.319,.631),(0,.317,.633),.059,'amber',.044)
        leg((a*.16,.023,1.154),(a*.327,.039,1.198),.031,'oldgold',.019)
        leg((a*.167,.024,1.157),(a*.195,-.181,.773),.037,'red',.054)
        for k in [-1,0,1]:
            u=a*(.037+.026*k)
            leg((u,.099,.978),(u*1.24,.18,.842),.039,'ink',.04)
            leg((u*1.24,.18,.842),(u*.27,.262,.681-.043*k),.042,'ink',.009)
    leg((0,.335,.584),(0,.396,.837),.043,'marble',.034)
    if art.mid:
        for i in range(9):
            x1=(i-4)*.044
            for d in [-.241,.205]:
                leg((x1,d,1.305),(x1,d,1.127),.006,'gold')
                for j in range(5):
                    g.ball(s*x1,d*s,s*(1.119+.033*j),.011*s,.012*s,.016*s,'jade' if j%2==0 else 'gold',5,3)

def main():
    f=Facade(0,0)
    eave=7.027
    axes=[-7.172,-2.684,2.684,7.172]
    segment('高台 · 正殿前檐与两侧踏跺')
    pave(f,15.82,11.458,0,rear)
    f.block(0,0,.168,15.891,11.51,.953,'bluegrey')
    walks=[[0,-5.735,5.741,15.838,rear,rear]]
    parts=[];heads=[[0,0,17.329,13.087,0,10.52]]
    for s in [-1,1]:
        u=s*7.49
        f.block(u,-.796,4.112,.534,9.73,5.639,'wall')
        f.block(u,-.796,1.976,.636,9.75,1.369,'taupe')
        f.block(u,-.796,2.68,.673,9.813,.149,'salt')
        f.block(u,-.796,6.473,.568,9.778,1.197,'red')
        parts.append([u,-.796,.555,9.713,0,eave])
        for a,r in [(1,7.787),(-1,-7.193)]:
            g=Facade(s*a*pi/2,r)
            for i in [-1,0,1]:
                t=(.893+i*3.044)*s*a
                g.block(t,0,4.116,2.603,.19,2.463,'cedar')
                art.lattice(g,t,4.136,2.446,2.291,6)
                if art.high:
                    for j in range(5):
                        g.block(t-1.042+.52*j,.062,2.061,.462,.093,.945,'stone')
        x=s*5.624
        walks.append([x,5.717,8.307,3.948,rear,court])
        for j in range(7):
            y=rear-(j+1)*(rear-court)/7
            f.block(x,5.909+.367*j,y-.339,3.981,.397,.678,'taupe')
            f.block(x,5.909+.367*j,y-.057,3.987,.409,.125,'salt')
    segment('前檐 · 青石盘龙柱、双层彩枋')
    for u in axes:
        coiled(f,u,4.725,rear,eave-.871,.251,1 if u<0 else -1)
        parts.append([u,4.725,.828,.794,0,eave])
        if abs(u)<5:
            stonepost(f,u,-1.83,rear,eave-.47,.248)
            parts.append([u,-1.83,.61,.61,0,eave])
        for v in [-4.811,1.139]:
            if art.mid:f.block(u,v,eave+.351,.304,.357,1.137,'red')
        f.block(u,-.196,eave-.272,.326,10.54,.442,'cedar')
        f.block(u,-.06,eave+.116,.354,10.719,.263,'red')
    timber_frame(f,4,14.986,eave,4.725,axes)
    timber_frame(f,2,14.986,eave,-1.834,axes)
    f.block(0,-5.387,4.126,15.231,.538,5.654,'clay')
    f.block(0,-5.397,2.038,15.316,.622,1.493,'taupe')
    parts.append([0,-5.381,15.241,.555,0,7.032])
    for x in [-4.918,4.918]:
        art.lantern(Facade(0,4.811),x,6.047,.857)
        f.block(x,-4.972,3.877,3.644,.266,3.973,'red')
        art.lattice(Facade(0,-4.793),x,3.903,3.237,3.626,7)
        f.block(x,-3.958,1.781,3.361,1.796,1.013,'cedar')
        f.block(x,-3.937,2.284,3.46,1.876,.166,'amber')
        parts.append([x,-3.931,3.435,1.882,0,3.141])
        for j in range(5):
            k=x+.562*(j-2)
            f.block(k,-4.139,2.904,.402,.181,1.113,'board')
            f.block(k,-4.132,3.461,.484,.25,.169,'oldgold')
            if art.mid:
                for i in range(5):
                    f.block(k,-4.034,2.637+.122*i,.109,.017,.07,'gold')
    segment('折枝龛罩 · 御案与铜炉')
    f.block(0,-3.154,1.963,4.769,3.578,1.341,'red')
    f.block(0,-3.154,2.495,4.836,3.653,.204,'oldgold')
    parts.append([0,-3.174,4.821,3.666,0,5.863])
    f.block(0,-4.954,4.072,4.763,.209,3.928,'board')
    f.line((0,-4.754,4.195),(0,-4.66,4.195),1.578,'oldgold',36)
    f.line((0,-4.649,4.195),(0,-4.628,4.195),1.491,'carmine',36)
    star(f,0,-3.171,2.619,2.111)
    for s in [-1,1]:
        x=s*2.23
        f.line((x,-1.49,2.507),(x,-1.49,5.829),.153,'oldgold',12)
        f.block(x,-1.485,4.538,.247,.337,1.882,'cedar')
        art.lantern(Facade(0,-1.362),s*1.762,5.577,.712)
    plate(Facade(0,-1.41),3.918,'镇国保民',5.718)
    altar(f,parts,4.217,.064,rear)
    hip(17.269,13.089,eave,1.893,12.479,6.031,1.071,1.188)
    place_plan('xiyue-main',parts,heads,walks,datum)

def forecourt(key):
    if key=='porch':porch();return '西岳龙山寺拜亭'
    return garden(key)

def steps(f,x,w,b,e,high,low,count):
    for j in range(count):
        v=b+(e-b)*(j+.5)/count
        d=(e-b)/count
        h=high-(high-low)*(j+.827)/count
        t=abs(high-low)+.222
        f.block(x,v,h-.5*t,w-.054,d+.024,t,'bluegrey')
        f.block(x,v,h-.04,w,d+.064,.093,'salt' if j%3==0 else 'taupe')
    if art.mid:
        for s in [-1,1]:
            u=x+w*.481*s
            f.beam((u,b,high),(u,e,low),.148,'stone')

def porch():
    f=Facade(0,0)
    segment('拜亭 · 七级石阶和银灰石地袱')
    pave(f,7.182,6.94,0,rear)
    f.block(0,0,.103,7.228,7.001,.823,'bluegrey')
    steps(f,0,7.239,3.47,6.259,rear,court,7)
    walks=[[0,-3.499,3.475,7.188,rear,rear],[0,3.467,6.281,7.217,rear,court]]
    parts=[];eave=5.745
    segment('石柱木梁 · 镂花枋和双排抬梁')
    for u in [-3.017,3.017]:
        for y in [-2.665,2.665]:
            stonepost(f,u,y,rear,eave-.683,.203)
            parts.append([u,y,.563,.561,0,eave])
        f.block(u,0,eave-.476,.384,5.776,.342,'red')
        f.block(u,0,eave-.173,.256,6.853,.22,'cedar')
        for y in [-1.392,1.392]:
            f.block(u,y,eave+.191,.261,.288,.731,'timber')
            f.block(u,y,eave+.526,.464,.428,.148,'amber')
        f.block(u,0,eave+.729,.249,3.579,.213,'carmine')
        g=Facade(pi*.5*u/abs(u),3.124)
        art.frieze(g,5.532,4.937,.041)
    for v in [-2.665,2.665]:
        timber_frame(f,2,6.828,eave,v,[-3.017,3.017])
        for x in [-2.162,2.162]:art.lantern(Facade(0,v),x,4.867,.738)
    segment('联板与卷棚顶')
    g=Facade(0,2.902)
    for s,t in [(-1,'山势迥环护寺门'),(1,'龙光绚烂腾佳气')]:
        x=3.017*s
        g.block(x,0,3.159,.354,.125,2.507,'red')
        g.block(x,.064,3.159,.313,.049,2.457,'ink')
        if art.mid:art.lettering(g,t,x,.095,3.159,.267,2.186,'gold',True)
    rolled(8.767,7.796,eave,1.198,6.273,3.913,.498)
    for a in [-1,1]:peacock(f,a*3.115,7.327,-a,.623)
    place_plan('xiyue-porch',parts,[[0,0,8.767,7.796,0,7.541]],walks,datum)

def garden(key):
    if key=='well':well();return '西岳龙山寺潮汐井与天井'
    return wings(key)

def wellring(x,v,z,s=1):
    n=32 if art.high else 16 if art.mid else 8
    def turn(profile,col,sides=8):
        lathe(x,-v,[(z+h*s,s*r) for h,r in profile],col,sides,pi/8,caps=False)
    turn([(-.022,1.219),(.061,1.219),(.103,1.14),(.11,.471),(-.062,.471)],'rock')
    turn([(.097,1.018),(.148,.959),(.164,.76),(.076,.58)],'taupe')
    turn([(.126,.804),(.247,.787),(.289,.726),(.781,.721),(.842,.755),(.898,.756),(.92,.723),(.915,.509),(.866,.483),(.059,.483)],'stone')
    turn([(.313,.667),(.381,.672),(.39,.654)],'slate',n)
    turn([(.874,.487),(.867,.48),(.107,.472)],'pit',n)
    lathe(x,-v,[(z+.137*s,.491*s),(z+.174*s,.491*s)],'pond',n)
    if art.mid:
        for j in range(8):
            g=Facade(tau*j/8,.673*s,z,x,-v)
            g.block(0,0,.531*s,.424*s,.034*s,.418*s,'taupe')
            for a in [-1,1]:
                g.block(.239*s*a,0,.529*s,.044*s,.048*s,.458*s,'mould')
                g.beam((0,.029*s,.422*s),(.146*s*a,.027*s,.554*s),.019*s,'bluegrey')
                g.beam((.146*s*a,.027*s,.554*s),(0,.029*s,.666*s),.019*s,'bluegrey')
            if art.high:
                g.ball(0,.027*s,.546*s,.054*s,.032*s,.053*s,'salt',7,4)
        for r in [.11,.212,.398]:
            turn([(.176,r),(.181,r+.006),(.175,r+.013)],'bluegrey',n)
        for j in [0,2,3,5]:
            g=Facade(tau*j/8,.491*s,z,x,-v)
            for u in [-.079,-.026,.021,.062]:
                g.line((u*s,.195*s,.917*s),(u*s,.015*s,.914*s),.009*s,'mould',4)
                g.line((u*s,.015*s,.914*s),(u*s,-.012*s,.818*s),.01*s,'mould',4)

def well():
    f=Facade(0,0)
    segment('三路石板 · 四水归堂')
    pave(f,14.978,19.618,-4.189,court)
    for x in [-6.383,-1.617,1.617,6.383]:
        f.block(x,-4.187,court+.014,.122,19.602,.023,'mould')
        if art.mid:
            for k in range(46):
                f.block(x,-13.807+.427*k,court+.026,.155,.028,.021,'taupe')
    for y in [-3.086,2.847]:
        f.block(0,y,court+.018,12.806,.113,.027,'bluegrey')
    segment('潮汐井 · 八面井圈、磨痕和内壁')
    wellring(0,0,court,1.067)
    place_plan('xiyue-well',[[0,0,1.568,1.561,0,1.246]],[[0,-4.189,14.978,19.624,0,court]],[[0,-14.017,5.637,14.978,court,court]],datum)

def wings(key):
    if key in ('east','west'):
        east=key=='east'
        passage(east)
        return '西岳龙山寺'+('东' if east else '西')+'廊庑'
    return entrance(key)

def passage(east):
    f=Facade(0,0);s=1 if east else -1
    eave=4.294
    segment('五开间 · 石柱、木穿枋与楣梁')
    pave(f,19.618,3.51,0,court+.127)
    walks=[[0,-1.761,1.796,19.619,court+.127,court+.127]]
    parts=[]
    axes=[-9.479,-5.711,-1.924,1.924,5.711,9.479]
    for u in axes:
        stonepost(f,u,1.336,court+.116,eave-.579,.182)
        parts.append([u,1.336,.488,.493,0,eave])
        f.block(u,-1.382,2.216,.333,.386,3.647,'cedar')
        f.block(u,-.029,eave-.308,.273,3.626,.279,'timber')
        if art.mid:
            for t in [-1,1]:f.beam((u,t*1.32,eave-1.244),(u,t*.386,eave-.251),.134,'wood')
            f.block(u,0,4.59,.223,.227,.888,'red')
            f.block(u,0,4.956,.509,.407,.167,'oldgold')
    timber_frame(f,2,19.127,eave,1.336,axes)
    f.block(0,-1.507,3.76,19.584,.364,1.057,'wall')
    f.block(0,-1.491,3.368,19.619,.516,.196,'salt')
    segment('外墙留巷口 · 碑龛和木坐凳')
    for i in range(5):
        x=(axes[i]+axes[i+1])*.5
        if (i==1 and east) or (i==2 and not east):
            for t in [-1,1]:
                f.block(x+t*1.451,-1.519,1.846,.862,.384,2.916,'clay')
                f.block(x+t*1.052,-1.517,1.82,.206,.487,2.88,'taupe')
                parts.append([x+1.451*t,-1.517,.937,.427,0,4.23])
            continue
        f.block(x,-1.526,1.868,3.807,.396,2.954,'wall')
        parts.append([x,-1.524,3.853,.406,0,4.278])
        f.block(x,-1.532,.867,3.841,.504,.946,'stone')
        if i%2==0:
            f.block(x,-1.262,2.257,2.698,.186,1.965,'taupe')
            f.block(x,-1.155,2.244,2.472,.132,1.763,'slate')
            if art.mid:
                for j in range(13):
                    v=x+.167*(j-6)
                    f.block(v,-1.083,2.187,.013,.033,1.394,'pit')
                    if art.high:
                        for k in range(8):
                            u=v+.062;z=1.626+k*.167
                            f.beam((u-.041,-1.077,z-.041),(u+.044,-1.071,z+.028),.019,'taupe')
                            f.block(u,-1.075,z,.019,.021,.125,'rock')
        else:
            art.lattice(Facade(0,-1.322),x,2.336,2.861,1.527,9)
        u=s*i
        if i in (0,4):
            for q in (-1,1):
                f.block(x+q*1.271,-.853,.639,.162,.443,.474,'taupe')
                f.block(x+q*1.271,-.853,.79,.228,.503,.104,'rock')
            f.block(x,-.853,.868,3.121,.566,.154,'cedar')
            parts.append([x,-.868,3.147,.571,0,.96])
        if art.mid and i%2==int(east):art.lantern(Facade(0,1.206),x,eave-.947,.621)
    gable(19.189,4.867,eave,1.248,.349,False)
    place_plan('xiyue-'+('east' if east else 'west'),parts,[[0,0,19.189,4.867,0,5.717]],walks,datum)

def guardians(scale):
    import craft
    from shaolin import dharma_king
    for m,col in [('lightstone','b9b8ab'),('granite','969a8f'),('sandstone','ac9d83'),('brass','98723f'),('gilt','d9a558')]:
        material(m,col,.761)
    with section_at('四天王 · 琵琶、宝剑、灵蛇与宝伞',0,1.36,court+.135):
        for k in range(4):
            dharma_king(Facade(0,0),[-9.561,-4.866,4.866,9.561][k],k)
        for m in craft.sections.values():m.vertices=[tuple(q*scale for q in p) for p in m.vertices]

def entrance(key):
    if key!='gate':raise KeyError(key)
    f=Facade(0,0)
    eave=5.93
    axes=[-10.53,-6.103,-2.291,2.291,6.103,10.53]
    parts=[]
    segment('前殿 · 五开间、三条入院通路')
    pave(f,21.997,7.92,0,court+.135)
    steps(f,0,12.812,3.959,5.486,court+.135,-.22,4)
    walks=[[0,-4.017,3.975,21.99,court+.135,court+.135],[0,3.964,5.501,12.79,court+.135,-.22]]
    for s in [-1,1]:
        f.block(s*10.744,-.532,3.058,.492,6.795,5.33,'wall')
        f.block(s*10.744,-.534,.983,.572,6.824,1.162,'taupe')
        parts.append([s*10.715,-.541,.501,6.817,0,eave])
        f.block(s*5.471,-1.398,2.704,7.058,.212,4.604,'red')
        parts.append([s*5.426,-.892,7.113,1.339,0,5.097])
        art.lattice(Facade(pi,1.571),s*5.466,2.74,6.721,3.955,12)
        for v in [-3.097,2.958]:
            for u in axes[:3]:
                x=u*s
                stonepost(f,x,v,court+.124,eave-.848,.208)
                parts.append([x,v,.59,.594,0,eave])
                if v>0:
                    f.block(x,-.045,eave-.288,.288,6.732,.337,'timber')
                    f.block(x,0,eave+.099,.241,6.779,.282,'red')
        g=Facade(0,2.573)
        for i in [0,1]:
            x=s*[4.187,8.309][i];w=[3.797,4.323][i]
            g.block(x,0,3.086,w,.466,5.31,'clay')
            g.block(x,0,1.059,w+.022,.54,1.34,'stone')
            g.block(x,.239,3.014,w-.32,.163,2.81,'salt')
            g.block(x,.326,3.016,w-.553,.096,2.637,'slate')
            parts.append([x,2.588,w,.683,0,eave])
            if art.mid:
                for j in range(7):
                    y=1.958+j*.347
                    for k in [-1,1]:
                        if i==0:
                            g.beam((x+k*1.272,.417,y-.102),(x+k*.893,.413,y+.153),.069,'taupe')
                        else:
                            g.block(x+k*1.316,.433,y,.853,.072,.137,'taupe')
                for k in range(12):
                    a=tau*k/12
                    g.line((x+.948*cos(a),.433,3.032+.972*sin(a)),(x+1.009*cos(a+.472),.431,3.032+1.007*sin(a+.472)),.049,'stone',8)
                lion(Facade(0,3.051),x,3.084,2.667,art.high)
        g.block(s*2.122,-.94,2.398,.16,1.808,3.999,'carmine')
        parts.append([s*2.122,1.574,.188,1.877,0,4.397])
        if art.mid:
            for j in range(7):
                for k in range(5):
                    g.ball(s*2.023,-.242-.344*k,.829+j*.48,.033,.043,.044,'gold',6,4)
        art.lantern(Facade(0,3.537),s*3.146,4.729,.839)
    for v in [-3.097,2.958]:timber_frame(f,3,21.596,eave,v,axes)
    plate(Facade(0,3.064),4.074,'西岳龙山寺',4.703)
    guardians(.742)
    gable(23.244,9.159,eave,2.137,.983)
    place_plan('xiyue-gate',parts,[[0,0,23.244,9.167,0,8.703]],walks,datum)
    return '西岳龙山寺天王殿'
