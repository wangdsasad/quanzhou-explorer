"""Masonry gateways and seaside halls of Hui'an and Quangang."""
from craft import *
import ornament as art
from halls import hip,gable
from oldtown import colours,brickwork
from south import wave
from streets import rosace

def coastal(name,level):
    colours(level)
    for key,col in [('basalt','505e5b'),('carving','718882'),('white','dcd9c9'),('sea','246773'),('coral','a2493e'),('indigo','26405c'),('lake','66998d'),('mallow','b29b91'),('brick','b16147'),('greyTile','575853'),('marble','d2d3c6'),('lightstone','aaa997')]:
        material(key,col,.71)
    if name=='gangma':gangma();return '崇武天后宫山门'
    if name=='xishawan':xishawan();return '西沙湾解放军烈士庙正殿'
    if name=='xishawan-gate':memorial_gate();return '西沙湾烈士庙山门'
    if name=='qingshan':qingshan();return '惠安青山宫'
    if name=='shage':shage();return '沙格灵慈宫'
    raise ValueError(name)

def ringwindow(f,u,z,r):
    f.line((u,.043,z),(u,.197,z),r*1.139,'marble',24 if art.mid else 8)
    f.line((u,.171,z),(u,.208,z),r,'basalt',24 if art.mid else 8)
    if art.mid:
        for k in range(12):
            a=k*pi/6;b=a+pi/6
            def p(a,m):return (u+m*r*cos(a),.263,z+m*r*sin(a))
            f.line(p(a,.992),p(b,.992),.047,'lightstone',6)
            f.line(p(a,.995),p(b,.479),.052,'stone',5)
            f.line(p(a,.479),p(b,.479),.036,'marble',6)
            if art.high:
                f.line(p(a,.477),p(b,.069),.036,'marble',6)
                f.ball(u+.763*r*cos(a),.282,z+.763*r*sin(a),.056,.041,.054,'gold')
        f.line((u,.242,z),(u,.302,z),.112,'stone',9)

def gangma():
    segment('环港山门 · 五开间与近海石基')
    for s in [-1,1]:
        x=s*4.227
        box((x,0,.279),(5.207,8.568,.723),'grey')
        box((x,0,.68),(5.231,8.582,.125),'marble')
        box((x,.094,2.667),(5.128,6.167,4.121),'brick')
        box((s*6.573,0,2.671),(.449,8.234,4.132),'stone')
        box((x,0,1.039),(5.177,6.497,.756),'stone')
        for a in [0,pi]:
            f=Facade(a,3.0 if a==0 else 3.191)
            f.block(x,.024,2.624,5.055,.184,3.816,'stone')
            f.block(x,.138,1.388,5.11,.218,.163,'grey')
            f.block(s*5.411,.077,2.561,1.921,.156,2.045,'wall')
            art.lattice(f,s*3.016,2.298,2.043,3.167,3)
            ringwindow(f,s*5.411,2.599,.797)
            if art.high:
                for i in range(3):
                    rosace(f,s*(4.788+i*.622),.288,1.098,.201,'sea')
        f=Facade(s*pi*.5,6.807)
        f.block(0,0,1.256,8.309,.16,1.092,'lightstone')
        f.block(0,.073,1.851,8.403,.171,.168,'marble')
        f.block(0,.01,3.056,8.217,.08,2.218,'brick')
        if art.mid:
            for k in range(5):f.block((k-2)*1.813,.072,3.071,.158,.181,2.224,'white')
        box((s*1.728,0,2.238),(.218,6.502,4.632),'marble')
        if art.high:
            for i in range(8):
                box((s*1.608,-2.858+i*.812,2.238),(.057,.716,2.551),'grey')
                box((s*1.573,-2.858+i*.812,2.238),(.041,.596,2.317),'lightstone')
    segment('穿门廊 · 石刻、海浪彩枋与双灯')
    box((0,0,4.712),(13.539,8.327,.31),'teak')
    for j in range(4):box((0,-3+j*2,4.472),(4.042,.314,.331),'timber')
    for angle in [0,pi]:
        f=Facade(angle,3.926)
        for u in [-6.567,-4.23,-1.852,1.852,4.23,6.567]:
            art.column(f(u,0,.477),3.919,.192,True)
            if art.mid:
                art.bracket(f,u,4.157,.597)
                if art.high and angle==0 and abs(u)<2:
                    for k in range(33):
                        a=k*.321;b=a+.321
                        f.line((u+.205*sin(a),.218*cos(a),1.086+k*.081),(u+.205*sin(b),.218*cos(b),1.167+k*.081),.052,'carving',6)
        wave(f,13.432,4.053,.176,.774)
        if art.mid:
            for s in [-1,1]:
                art.lantern(f,s*2.648,3.673,.688)
                f.block(s*1.98,.188,.424,.589,.684,.846,'lightstone')
    art.plaque(Facade(0,4.383),'天后宫',0,4.067,3.098,.924,'indigo','gold')
    if art.mid:
        segment('山门外 · 双碑和碑座')
        for s in [-1,1]:
            f=Facade(0,4.556)
            u=5.368*s;h=1.671 if s<0 else 1.488
            f.block(u,0,.169,1.211,.555,.373,'grey')
            f.block(u,0,h*.5+.357,.916,.205,h,'lightstone')
            f.block(u,0,h+.367,1.031,.302,.135,'stone')
            f.block(u,.112,.384+.5*h,.759,.044,h-.134,'grey')
            if art.high:
                for j in range(9):
                    f.block(u+(j-4)*.079,.141,.389+.5*h,.027,.044,h-.329,'lightstone')
    segment('闽南歇山 · 滴水、飞檐和脊饰')
    hip(14.537,9.335,4.87,1.394,8.81,3.113,.763,.947)

def xishawan():
    segment('海岸台地 · 花岗岩栏杆和石级')
    box((0,.076,.293),(21.343,16.178,.925),'grey')
    box((0,.076,.813),(21.542,16.341,.136),'stone')
    for i in range(6):
        box((0,-9.324+i*.283,.07*(1+i)),(6.662,.344,.148*(i+1)),'lightstone')
    for s in [-1,1]:
        f=Facade(0,8.011)
        for i in range(6):
            u=s*(3.48+i*1.404)
            f.block(u,0,1.287,.212,.264,1.087,'stone')
            if art.mid:f.ball(u,0,1.914,.16,.147,.166,'marble',7,4)
        for z in [.997,1.703]:f.block(s*6.992,0,z,7.113,.208,.154,'stone')
        if art.mid:
            for i in range(5):
                u=s*(4.184+i*1.4)
                f.block(u,0,1.307,1.211,.098,.579,'grey')
                f.block(u,.044,1.326,1.09,.051,.426,'stone')
                if art.high:
                    for t in [-1,1]:
                        f.beam((u+t*.478,.1,1.326),(u,.101,1.486),.043,'marble')
                        f.beam((u+t*.478,.1,1.326),(u,.101,1.166),.043,'marble')
        f.beam((s*3.472,.034,1.689),(s*3.472,1.573,.914),.15,'marble')
        for j in range(6):f.block(s*3.474,1.557-j*.283,.513+j*.136,.149,.151,.795,'stone')
    segment('正殿 · 砖石山墙和回廊')
    box((0,1.361,3.414),(20.108,12.157,5.236),'wall')
    box((0,1.361,1.41),(20.286,12.278,1.081),'stone')
    box((0,1.361,1.978),(20.401,12.372,.173),'lightstone')
    for s in [-1,1]:
        f=Facade(s*pi*.5,10.051,0,0,1.361)
        slots=[(u,3.614,2.032,2.113) for u in [-4.07,0,4.07]]
        brickwork(f,0,3.978,11.973,3.808,slots,.441)
        for u,z,w,h in slots:ringwindow(f,u,z,.908)
        f.block(0,.044,5.647,12.341,.251,.394,'lime')
        f.block(-s*6.923,.041,3.437,1.669,.279,5.13,'wall')
        f.block(-s*6.923,.146,1.371,1.686,.291,1.003,'grey')
    for a,d in [(0,4.737),(pi,7.458)]:
        f=Facade(a,d)
        for x in [-8.96,-6.352,-3.003,3.003,6.352,8.96]:
            art.column(f(x,0,.883),4.886,.19,True,True)
        f.block(0,.117,5.565,20.148,.368,.394,'wood')
        if not a:
            art.lattice(f,0,2.99,5.565,4.141,8)
            for s in [-1,1]:
                art.lattice(f,s*4.589,3.003,2.95,4.051,4)
                art.lattice(f,s*7.637,3.376,2.086,2.64,3)
        else:
            for j in range(5):art.lattice(f,(j-2)*3.614,3.495,2.349,2.337,3)
    segment('红柱明廊与门额')
    f=Facade(0,6.957)
    for x in [-9.489,-6.281,-3.011,3.011,6.281,9.489]:
        art.column(f(x,0,.86),4.805,.238,False)
        if art.mid:art.bracket(f,x,5.212,.591)
    f.block(0,0,5.025,19.782,.382,.501,'red')
    art.frieze(f,19.627,5.036,.251)
    art.plaque(Facade(0,7.429),'解放军烈士庙',0,4.852,5.323,1.163,'board','gold')
    if art.mid:
        for x in [-7.992,-4.858,4.858,7.992]:art.lantern(f,x,4.596,.704)
    with section_at('正殿屋顶',0,.016):
        gable(20.736,15.802,6.021,2.884,.592,False)

def memorial_gate():
    import craft,json
    segment('四柱三间 · 柱脚、暗红石柱与额枋')
    pillars=[]
    for s in [-1,1]:
        for x,h in [(s*2.956,5.924),(s*6.831,4.654)]:
            pillars.append([x,0,1.06,1.057,0,h])
            box((x,0,.189),(1.154,1.189,.501),'grey')
            box((x,0,.533),(1.016,1.047,.278),'stone')
            box((x,0,.733),(.895,.934,.143),'grey')
            box((x,0,h*.5+.39),(.695,.734,h-.744),'board')
            for y in [.862,1.019,h-.611,h-.392]:
                box((x,0,y),(.746,.782,.092),'red')
            if art.mid:
                for t in [-1,1]:
                    for i in [-1,1]:box((x+t*.329,i*.357,h*.5+.216),(.037,.058,h-1.235),'bronze')
                for i in range(3):box((x,0,.274+i*.197),(1.18-i*.091,1.23-i*.091,.071),'marble')
        box((s*4.896,0,4.232),(3.962,.554,.648),'wall')
        box((s*4.897,0,3.771),(3.937,.641,.293),'lightstone')
        for i in range(3):
            box((s*4.9,0,4.575+i*.127),(4.612+i*.273,.992+i*.412,.134),'stone' if i<2 else 'grey')
    box((0,0,5.127),(6.072,.656,1.138),'board')
    box((0,0,4.48),(6.46,.879,.19),'grey')
    for j in range(4):box((0,0,5.696+j*.134),(6.716+j*.289,1.127+j*.394,.162),'stone' if j<3 else 'grey')
    for a in [0,pi]:
        f=Facade(a,0)
        art.plaque(Facade(a,.431),'解放军烈士庙',0,5.115,4.953,1.019,'red','gold')
        if art.mid:
            for s in [-1,1]:
                for k in range(8):
                    rosace(f,s*(3.634+k*.356),.308,4.172,.124,'gold')
    segment('门楣 · 五星与六面红旗')
    f=Facade(0,0)
    def tip(i,y):
        a=pi*.5+i*pi/5;r=.591 if i%2 else 1.404
        return f(r*cos(a),y,7.15+r*sin(a))
    for i in range(10):
        panel([[tip(i,.155),tip(i+1,.155)],[f(0,.398,7.15),f(.0001,.398,7.15)]],'wall',True)
        panel([[tip(i,-.155),tip(i+1,-.155)],[f(0,-.398,7.15),f(.0001,-.398,7.15)]],'red')
        panel([[tip(i,.155),tip(i+1,.155)],[tip(i,-.155),tip(i+1,-.155)]],'red')
        if art.mid:tube(tip(i,.16),tip(i+1,.16),.025,'gold',6)
    art.lettering(f,'八一',0,.418,7.148,.452,.684,'gold',True)
    for s in [-1,1]:
        for k in range(3):
            start=V((s*(.378+k*.328),.031*k,6.152))
            end=V((s*(1.455+k*.865),.031*k,7.827-k*.334))
            tube(start,end,.048,'bronze',8)
            oval(end,(.075,.075,.082),'gold',8)
            steps=16 if art.high else 6
            rows=[]
            for j in range(5):
                t=j/4
                row=[]
                for i in range(steps+1):
                    u=i/steps
                    row.append(end.lerp(start,.083+.372*t)+V((s*1.199*u,.162*sin(6.89*u+.629*t+k)*u,.13*sin(6.53*u+t)*u-.176*u)))
                rows.append(row)
            panel(rows,'cinnabar',s<0)
            if art.high:
                for j in [0,-1]:
                    for a,b in zip(rows[j][:-1],rows[j][1:]):tube(a,b,.017,'yellow',5)
    if art.high:
        (craft.out/'xishawan-gate-placement.json').write_text(json.dumps(dict(segments=pillars,lintels=[[0,0,7.46,1.21,0,6.17],[-4.87,0,4.936,1.06,0,4.93],[4.87,0,4.936,1.06,0,4.93]])),encoding='utf-8')

def frontgate(width,d,h,title,sea=False):
    segment('石框穿廊与五开间门面')
    w=(width-3.17)*.5
    for s in [-1,1]:
        x=s*(w*.5+1.585)
        box((x,0,.204),(w,d,.467),'grey')
        box((x,.126,h*.5),(w-.12,d-1.71,h),'brick' if not sea else 'stone')
        box((x,.126,.918),(w-.047,d-1.593,1.113),'lightstone')
        box((s*(width*.5-.18),0,h*.516),(.37,d-.187,h-.184),'stone')
        box((s*1.683,0,h*.5),(.211,d-.874,h-.215),'marble')
    box((0,0,h-.067),(width,d,.186),'teak')
    for a in (0,pi):
        f=Facade(a,d*.5-(.714 if a else .984))
        v=Facade(a,d*.5-.258)
        for s in [-1,1]:
            x=s*(width*.5-1.644)
            ringwindow(f,x,2.193,.792 if sea else .827)
            art.lattice(f,s*3.38,1.926,2.384,3.052,3)
            f.block(x,.137,1.064,2.298,.147,.398,'marble')
            if art.high:
                for j in range(5):rosace(f,x+(j-2)*.414,.234,1.063,.133,'carving')
            for u in [1.826,4.884,width*.5-.364]:
                art.column(v(s*u,0,.343),h-.702,.175,True,not sea)
                if art.mid:art.bracket(v,s*u,h-.764,.563)
            if art.mid:art.lantern(v,s*3.234,h-.933,.611)
        if sea:wave(v,width-.411,h-.526,.132,.741)
        else:art.frieze(v,width-.261,h-.522,.181)
        v.block(0,-.242,h-.881,3.767,.664,.269,'wood')
    art.plaque(Facade(0,d*.5+.112),title,0,h-.855,3.393,1.056,'indigo' if sea else 'ink','gold')
    if sea:hip(width+.43,d+.522,h+.076,.998,width*.642,d*.318,.627,.877)
    else:gable(width+.299,d+.496,h+.119,1.509,.497,True)

def place_plan(id,segments,lintels,walks=(),datum=None):
    if not art.high:return
    import craft,json
    (craft.out/(id+'-placement.json')).write_text(json.dumps(dict(segments=segments,lintels=lintels,walks=walks,datum=datum)),encoding='utf-8')

def qingshan():
    from south import winding
    from oldtown import gable as simple
    segments=[];lintels=[]
    with section_at('临街山门',0,-16.383):
        frontgate(15.703,6.231,4.323,'青山宫')
    for s in [-1,1]:
        segments.append([s*4.708,16.383,6.271,6.021,0,5.61])
    lintels.append([0,16.383,3.236,6.041,0,5.582])
    for front in [True,False]:
        z=1.497 if front else -14.94
        d=11.811 if front else 10.177
        w=16.933 if front else 18.293
        h=5.811 if front else 5.241
        with section_at('前殿' if front else '后殿',0,-z):
            segment('条石台明、红砖山墙')
            box((0,0,.217),(w,d,.524),'stone')
            box((0,.713,h*.5+.217),(w-.486,d-1.685,h-.338),'brick')
            box((0,.713,.913),(w-.315,d-1.491,.901),'stone')
            box((0,.713,1.418),(w-.188,d-1.446,.177),'marble')
            box((0,0,h-.176),(w,d,.323),'teak')
            for a in [pi*.5,-pi*.5,pi]:
                rear=a==pi
                f=Facade(a,w*.5-.237 if not rear else d*.5-.118,0,0,.711 if not rear else 0)
                span=w-.55 if rear else d-1.776
                f.block(0,.031,h-.323,span,.151,.332,'lime')
                for k in [-1,0,1]:
                    x=span*.341*k
                    f.block(x,.063,2.873,1.639,.165,1.719,'stone')
                    f.block(x,.174,2.873,1.445,.092,1.497,'basalt')
                    if art.mid:
                        for i in range(6):f.block(x+(i-2.5)*.239,.267,2.873,.079,.113,1.527,'marble')
                if art.high:
                    for k in range(13):f.block(0,.018,1.671+k*.217,span,.046,.021,'mortar')
            segment('五间隔扇、檐柱与枋下木雕')
            f=Facade(0,d*.5-1.546)
            span=(w-.961)/5
            for i in range(5):
                u=(i-2)*span
                if i==2:art.lattice(f,u,2.453,span-.147,3.995,5)
                elif i in [1,3]:art.lattice(f,u,2.711,span-.252,3.247,4)
                else:ringwindow(f,u,2.828,.958)
            v=Facade(0,d*.5-.36)
            for i in range(6):
                x=(i-2.5)*span
                art.column(v(x,0,.44),h-.775,.198,True,i in [0,5])
                if art.mid:art.bracket(v,x,h-.824,.72)
            art.frieze(v,w-.425,h-.583,.231)
            if front:
                for s in [-1,1]:
                    if art.high:winding(s*2.327,-d*.5-.491,s,.29)
                    else:art.column((s*2.327,-d*.5-.491,.29),5.657,.368,True)
                    segments.append([s*2.327,z+d*.5+.491,1.07,1.07,0,5.928])
                art.plaque(Facade(0,d*.5+.894),'青山宫',0,5.176,3.376,1.006,'ink','gold')
                box((0,-d*.5-.423,5.9),(5.635,2.031,.247),'timber')
            segment('硬山屋面、垂脊与剪瓷')
            gable(w+.31,d+(.944 if front else .659),h+.119,2.177,.62,front)
        segments.append([0,z,w-.361,d-.416,0,h+1.451])
    with section_at('前后殿间 · 拱亭',0,7.105):
        for s in [-1,1]:
            for t in [-1,1]:
                art.column((2.66*s,1.796*t,.064),4.288,.197,True)
                segments.append([s*2.66,-7.105-t*1.796,.534,.534,0,4.556])
            box((0,s*1.796,4.226),(5.714,.344,.37),'wood')
            box((s*2.66,0,4.227),(.372,4.166,.384),'wood')
        hip(7.213,5.883,4.675,1.01,3.244,1.732,.669,.753)
    lintels.append([0,-7.105,6.93,5.591,0,5.977])
    for s in [-1,1]:
        with section_at('东侧廊' if s>0 else '西侧廊',s*6.708,-10.392,0,pi*.5):
            box((0,0,.169),(5.692,2.317,.381),'stone')
            box((0,-s*1.057,1.829),(5.7,.229,3.526),'brick')
            for i in range(3):art.column(((i-1)*2.576,s*.942,.316),3.216,.135,True)
            simple(5.906,2.748,3.581,.824,'tea','roof','tile')
            segments.append([s*7.719,10.392,.319,5.698,0,3.623])
    place_plan('qingshan',segments,lintels)

def shage():
    from oldtown import gable as lean
    from south import winding
    segments=[];lintels=[]
    with section_at('山门 · 临海前落',0,-10.016):
        frontgate(15.823,5.781,4.346,'灵慈宫',True)
    lintels.append([0,10.016,3.322,5.776,0,5.783])
    for s in [-1,1]:
        segments.append([s*4.776,10.016,6.362,5.577,0,5.576])
        with section_at('东廊' if s>0 else '西廊',s*6.573,-2.622,0,pi*.5):
            box((0,0,.121),(9.532,2.698,.344),'stone')
            box((0,-s*1.194,1.864),(9.438,.274,3.399),'brick')
            for k in range(5):
                x=(k-2)*2.28
                art.column((x,s*1.1,.289),3.276,.135,True)
                box((x,-s*1.183,1.867),(.211,.382,3.237),'lightstone')
            for k in range(4):
                x=(k-1.5)*2.28
                box((x,-s*1.172,1.884),(1.848,.364,1.742),'marble')
                box((x,-s*1.158,1.884),(1.553,.429,1.409),'basalt')
                if art.high:
                    for j in range(7):box((x+.223*(j-3),-s*.913,1.884),(.063,.078,1.444),'stone')
            lean(9.847,3.364,3.616,1.047,'tea','roof','tile',.212)
        segments.append([s*7.81,2.622,.39,9.461,0,3.991])
        for k in range(5):segments.append([s*5.473,2.622-(k-2)*2.28,.334,.334,0,3.464])
    with section_at('内殿 · 双层歇山顶',0,7.631):
        segment('三进深 · 大殿台基、侧墙与窗棂')
        box((0,0,.226),(15.723,11.368,.576),'grey')
        box((0,0,.556),(15.845,11.481,.148),'stone')
        box((0,.998,2.717),(15.17,9.004,4.633),'brick')
        for a in [-pi*.5,pi*.5,pi]:
            rear=a==pi
            w=15.173 if rear else 8.914
            f=Facade(a,5.507 if rear else 7.597,0,0,0 if rear else .992)
            f.block(0,.029,.958,w,.139,.771,'marble')
            f.block(0,.082,1.385,w,.177,.166,'grey')
            n=5 if rear else 3
            for j in range(n):
                u=(j-(n-1)*.5)*w/n
                ringwindow(f,u,2.867,.716)
                if art.high:
                    for s in [-1,1]:f.block(u+s*w/n*.427,.032,2.939,.174,.181,3.139,'white')
        segment('五开间 · 石柱与双龙抱柱')
        f=Facade(0,3.516)
        for i in range(5):art.lattice(f,(i-2)*2.881,2.459,2.742,3.586,4 if i!=2 else 5)
        v=Facade(0,5.18)
        for u in [-7.254,-4.322,-1.697,1.697,4.322,7.254]:
            art.column(v(u,0,.592),4.116,.201,True)
            if art.mid:art.bracket(v,u,4.252,.637)
        wave(v,14.926,4.207,.188,.718)
        if art.mid:
            for s in [-1,1]:art.lantern(v,s*3.399,3.937,.627)
        art.plaque(Facade(0,5.638),'海天元后',0,4.002,2.918,.904,'board','gold')
        segment('下檐、上层梁架与燕尾脊')
        hip(16.371,12.166,4.978,1.647,11.336,7.051,.744,0)
        box((0,0,6.973),(11.421,7.157,1.272),'red')
        for i in range(4):
            w=7.158 if i%2 else 11.415
            f=Facade(i*pi*.5,5.717 if i%2 else 3.584)
            f.block(0,0,7.22,w,.144,.486,'wood')
            if art.mid:
                for k in range(5 if i%2 else 7):
                    n=5 if i%2 else 7
                    x=w*((k+.5)/n-.5)
                    f.block(x,.084,6.996,w/n-.195,.141,.492,'teak')
                    if art.high:art.bracket(f,x,6.978,.568)
        hip(13.31,9.165,7.602,1.303,7.901,3.078,.715,.945)
    segments.append([0,-8.554,15.368,9.389,0,8.51])
    for u in [-7.254,-4.322,-1.697,1.697,4.322,7.254]:segments.append([u,-2.451,.505,.505,0,4.733])
    with section_at('拜亭',0,-2.399):
        segment('抱柱与石梁')
        for s in [-1,1]:
            for t in [-1,1]:
                x=3.032*s;y=2.433*t
                if t<0 and art.high:winding(x,y,s,.042)
                else:art.column((x,y,.043),5.598,.273,True)
                segments.append([x,2.399-y,.877,.877,0,5.725])
            box((0,2.433*s,5.357),(6.514,.41,.537),'wood')
            box((s*3.032,0,5.365),(.423,5.139,.552),'wood')
            if art.mid:art.lantern(Facade(0,2.431),s*2.032,5.174,.659)
        segment('八角藻井 · 逐层收分和枋心')
        for i in range(6 if art.mid else 2):
            h=5.443+i*.129;r=2.562-.333*i
            lathe(0,0,[(h,r),(h+.145,r-.312)],['indigo','red','jade'][i%3],8,pi/8,False)
            if art.high:
                for j in range(8):
                    f=Facade(j*pi*.25,0,h)
                    for k in range(5):
                        u=.13*(k-2)
                        f.beam((u*r,r*.93,-.039),(u*(r-.36),(r-.36)*.925,.085),.09,'gold' if k==2 else 'cream')
        lathe(0,0,[(6.151,.738),(6.312,.841)],'gold',16)
        segment('拜亭重檐')
        hip(7.966,7.422,5.761,1.192,4.831,4.093,.615,0)
        box((0,0,7.009),(4.902,4.145,.652),'wood')
        hip(6.074,5.487,7.427,.741,3.591,1.77,.537,.628)
    lintels.append([0,2.399,7.515,6.943,0,6.816])
    place_plan('shage',segments,lintels)
