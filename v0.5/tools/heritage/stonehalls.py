"""Jinjiang and Fashi. Individual collision strips for open-front structures."""
from craft import *
import ornament as art
from oldtown import colours,brickwork
from harbours import place_plan,ringwindow
from halls import hip,gable
from streets import rosace

def sanctuary(name,level):
    colours(level)
    for key,col in [('greenstone','82836b'),('ironrock','6e7164'),('cliff','908475'),('moss','727857'),('lichen','979b7c'),('sandstone','b9aa92'),('pink','be9985'),('jadeite','8a9477'),('slate','615e56'),('lightstone','aaa999'),('marble','d3ccbd'),('basalt','48504d'),('carving','7d8683'),('white','e2ddcd'),('lake','6f9086'),('indigo','324864'),('brick','974937')]:
        material(key,col,.912,stone=('石壁',col,394,.627) if art.high and key in ['cliff','jadeite','lightstone'] else None)
    if name=='caoan-hall':
        with section_at('山坡石室',0,0,1.24):caoan()
        terrace()
        return '华表山草庵石室'
    if name=='caoan-mani':
        with section_at('草庵石刻',0,0,1.24):mani()
        return '草庵摩尼光佛与后壁'
    if name=='zhenwu-main':main();return '法石真武庙正殿'
    if name=='zhenwu-kiosk':kiosk();return '法石真武庙拜亭'
    if name=='zhenwu-stairs':steps();return '真武庙石阶与吞海碑'
    if name=='zhenwu-gate':gateway();return '真武庙武当山门'
    raise ValueError(name)

def rocktiles(f,x,z,w,h,unit=.839):
    if not art.high:return
    layers=max(1,round(h/.317))
    for k in range(layers):
        u=-w*.5
        y=z+(k+.5-layers*.5)*h/layers
        while u<w*.5-.044:
            length=min(w*.5-u,unit*rng.uniform(.771,1.216))
            if w*.5-u-length<.254:length=w*.5-u
            f.block(x+u+length*.5,.013,y,length-.015,rng.uniform(.039,.074),h/layers-.013,rng.choice(['stone','pale','lightstone','stone','lightstone']))
            u+=length

def caoan():
    segment('石室 · 三间门脸和侧墙')
    parts=[[0,-3.191,9.018,.361,0,3.969]]
    box((0,0,-.077),(9.502,7.783,.358),'grey')
    for s in [-1,1]:
        box((s*4.253,.236,1.931),(.424,6.496,4.156),'stone')
        parts.append([s*4.253,-.236,.428,6.496,0,4.17])
        f=Facade(s*pi*.5,4.471,0,0,.236)
        rocktiles(f,0,2.059,6.364,3.764)
        f.block(0,.037,.334,6.572,.156,.547,'grey')
        for i in [-1,1]:
            u=i*1.65
            f.block(u,.098,2.14,1.403,.178,1.591,'lightstone')
            f.block(u,.199,2.14,1.175,.079,1.323,'back')
            for j in range(5):f.block(u+(j-2)*.217,.286,2.137,.066,.107,1.386,'stone')
        x=s*2.774
        box((x,-1.873,1.881),(2.822,.397,3.944),'stone')
        parts.append([x,1.873,2.841,.412,0,3.923])
        for a,d in [(0,2.079),(pi,-1.663)]:
            v=Facade(a,d)
            rocktiles(v,x,2.032,2.788,3.786)
            v.block(x,.056,.447,2.829,.162,.746,'grey')
            v.block(x,.116,1.998,1.845,.167,1.995,'marble')
            v.block(x,.209,1.998,1.581,.107,1.767,'back')
            for j in range(7):v.block(x+(j-3)*.212,.301,1.998,.094,.096,1.804,'lightstone')
            v.block(x,.237,.979,1.994,.318,.134,'stone')
        box((1.268*s,-1.853,1.774),(.183,.577,3.553),'lightstone')
        if art.mid:
            for j in range(4):
                box((s*1.181,-1.149+.357*j,1.701),(.088,.337,3.216),'teak')
        box((3.388*s,-3.339,.164),(2.321,1.064,.312),'stone')
    box((0,-1.89,3.612),(3.02,.547,.824),'stone')
    box((0,3.151,1.961),(8.608,.396,4.119),'cliff')
    segment('石柱 · 外廊与横梁')
    f=Facade(0,3.21)
    for x in [-4.159,-1.354,1.354,4.159]:
        art.column(f(x,0,.087),3.581,.155,True,True)
        parts.append([x,3.21,.372,.372,0,3.639])
        f.block(x,0,3.544,.587,.681,.26,'grey')
        if art.mid:
            for j in [-1,1]:f.beam((x,.047,3.177),(x+j*.553,.064,3.683),.109,'lightstone')
    f.block(0,0,3.759,8.829,.416,.278,'teak')
    for i in range(4):box(((i-1.5)*2.725,.071,3.807),(.188,7.604,.307),'wood')
    if art.high:
        for j in range(35):box(((j-17)*.25,.088,3.97),(.092,7.446,.121),'teak')
    art.plaque(Facade(0,3.568),'草庵',0,3.494,2.045,.785,'wood','cream')
    segment('单檐歇山 · 石瓦与脊线')
    # A restrained stone roof, narrow ridge and no ornamental dragons.
    for side in range(4):
        f=Facade(side*pi*.5,0)
        front=side%2==0
        w,d=(5.093,4.283) if front else (4.283,5.093)
        a,b=(2.867,1.364) if front else (1.364,2.867)
        def pt(u,t):
            return f(u*(w+(a-w)*t),d+(b-d)*t,4.067+1.185*t*(.763+.237*t)+.259*u**6*(1-t)**2)
        def cap(u,t):
            return f(u*a,b*(1-t),5.252+.823*t+.111*u**6*t)
        def field(fun,m,length):
            n=12 if art.mid else 4
            pts=[[fun(i/n*2-1,j/m) for i in range(n+1)] for j in range(m+1)]
            low=[[p-ez*.172 for p in row] for row in pts]
            panel(pts,'slate');panel(low,'teak',True);panel([low[0],pts[0]],'grey')
            for k in range(m):
                for j in [0,-1]:tube(pts[k][j],pts[k+1][j],.093,'stone',6)
            if art.mid:
                N=round(length/(.147 if art.high else .379))
                for k in range(N):
                    u=(k+.5)*2/N-1
                    for j in range(m):tube(fun(u,j/m),fun(u,(j+1)/m),.054,'grey',6,caps=False)
                    if art.high:tube(fun(u,0),fun(u,0)+f.n*.092,.067,'stone',7)
        field(pt,5 if art.high else 2,w*2)
        if front:field(cap,3 if art.high else 1,a*2)
        else:panel([[f(-a,b,5.194),f(0,b,5.194),f(a,b,5.194)],[f(-a,b,5.256),f(0,b,6.146),f(a,b,5.256)]],'plaster')
    box((0,0,6.186),(5.971,.275,.249),'stone')
    for s in [-1,1]:tube((s*2.797,0,6.197),(s*3.23,0,6.54),.126,'lightstone',7,.052)
    for row in parts:row[5]+=1.24
    for s in [-1,1]:
        parts.append([s*1.727,8.086,.277,8.322,0,.761])
        parts.append([s*3.207,3.683,2.942,.294,0,2.026])
        parts.append([s*4.633,1.716,.214,4.174,0,2.045])
    place_plan('caoan-hall',parts,[[0,0,9.211,7.263,0,6.355]],[[0,-3.891,3.891,9.501,1.342,1.342],[0,3.888,12.291,3.373,1.342,-3.698]])

def mani():
    segment('花岗岩崖壁 · 石龛')
    box((0,2.846,1.853),(7.982,.498,3.854),'cliff')
    f=Facade(0,-2.588)
    for k in range(4):
        for j in range(8):
            x=j-3.5
            z=k+.446
            if abs(x)<1.82 and k in [0,1,2]:continue
            f.ball(x,-.142,z,.75,.486+rng.uniform(.055,.209),.694,rng.choice(['cliff','lightstone','ironrock']),8,4)
    if art.mid:
        for s in [-1,1]:
            for i in range(37):
                f.ball(s*rng.uniform(2.055,3.59),.34,rng.uniform(.289,3.36),rng.uniform(.045,.27),.083,rng.uniform(.072,.211),rng.choice(['moss','cliff','lichen','ironrock']),7,4)
            for j in range(3):
                x=s*(1.558+j*.334)
                for k in range(5):
                    f.line((x+.044,.042,.52+.432*k),(x-.117,.056,.951+.432*k),.021,'ironrock',5)
    z=1.891
    f.line((0,.006,z),(0,.104,z),1.042,'ironrock',64 if art.high else 28)
    f.line((0,.104,z),(0,.146,z),.953,'greenstone',64 if art.high else 28)
    def rim(r,v,t,material,n):
        for j in range(n):
            a=tau*j/n;b=tau*(j+1)/n
            f.line((r*cos(a),v,z+r*sin(a)),(r*cos(b),v,z+r*sin(b)),t,material,7)
    if art.mid:
        rim(1.017,.111,.052,'cliff',58)
        rim(.957,.153,.023,'sandstone',54)
    segment('十八道背光与莲台')
    for i in range(18):
        a=pi*(.012+i/17*.976)
        dx=cos(a);dy=sin(a)
        f.line((dx*.226,.202,z+.152+dy*.183),(dx*.914,.181,z+.119+dy*.769),.021,'sandstone',5,.009)
        if art.high:
            f.line((dx*.254+.023*dy,.196,z+.15+dy*.194),(dx*.913+.017*dy,.176,z+.108+dy*.768),.008,'lightstone',5,.005)
    f.ball(0,.243,1.109,.463,.105,.085,'lightstone',24,5)
    for i in range(11):
        u=(i-5)*.078
        f.ball(u,.331,1.172+.029*(u/.411)**2,.063,.079,.087,'stone' if i%2 else 'marble',9,5)
    segment('石刻 · 宽袖衣褶与交叠双手')
    f.ball(0,.243,1.373,.411,.137,.184,'stone',24,6)
    f.ball(0,.256,1.691,.277,.135,.397,'lightstone',18,7)
    f.ball(0,.273,1.945,.289,.128,.12,'stone',14,5)
    for s in [-1,1]:
        f.line((s*.216,.262,1.917),(s*.326,.266,1.428),.114,'stone',12,.079)
        f.line((s*.288,.283,1.522),(s*.123,.337,1.444),.096,'marble',12,.055)
        f.ball(s*.063,.379,1.472,.101,.055,.036,'pink',12,5)
        if art.mid:
            for i in range(5):
                r=.036+i*.026
                for k in range(7):
                    def fold(t):return (s*(.212+r*.501+.072*t),.366-.028*t,1.928-.386*t-.031*sin(pi*t)-i*.028)
                    f.line(fold(k/7),fold((k+1)/7),.009,'sandstone',5)
            for j in range(3):
                f.beam((s*(.165+j*.021),.372,1.993),(-s*.031,.395,1.781-j*.053),.019,'marble')
            for k in range(8):
                f.line((s*(.048+k*.031),.387,1.391),(s*(.091+k*.041),.338,1.282),.009,'sandstone',5)
    segment('面容、披发与双髯')
    f.ball(0,.214,2.171,.25,.117,.334,'ironrock',18,9)
    f.ball(0,.305,2.197,.172,.13,.218,'jadeite',24 if art.high else 10,14 if art.high else 6)
    f.ball(0,.425,2.181,.032,.027,.072,'jadeite',11,6)
    for s in [-1,1]:
        f.ball(s*.177,.292,2.138,.041,.062,.086,'jadeite',9,5)
        f.line((s*.172,.263,2.37),(s*.231,.245,1.961),.057,'ironrock',8,.033)
        f.line((s*.059,.37,2.036),(s*.047,.392,1.891),.031,'greenstone',7,.006)
        if art.high:
            for i in range(6):
                x=.025+.016*i
                f.line((x*s,.417,2.259+.017*sin(i*.628)),((x+.016)*s,.416,2.259+.017*sin((i+1)*.628)),.009,'ironrock',6)
                f.line((x*s,.427,2.215-.01*sin(i*.628)),((x+.016)*s,.425,2.215-.01*sin((i+1)*.628)),.006,'ironrock',6)
                f.line((s*(.143+.013*i),.317,2.336),(s*(.197+.016*i),.319,1.951+.011*i),.007,'greenstone',5)
            f.line((0,.416,2.092),(s*.054,.412,2.103),.008,'pink',6,.004)
    f.ball(0,.257,2.435,.178,.093,.116,'ironrock',16,5)
    segment('龛前 · 素石供台')
    for x in [-.738,.738]:f.block(x,.484,.493,.177,.369,.861,'stone')
    f.block(0,.462,.881,1.99,.638,.104,'marble')
    f.block(0,.489,.79,1.826,.489,.144,'stone')
    place_plan('caoan-mani',[[0,-2.682,7.985,.577,0,4.526],[0,-2.106,1.973,.633,0,2.098]],[])

def terrace():
    segment('华表山 · 依坡递进的石基')
    f=Facade(0,3.873)
    for i in range(8):
        t=3.897-i*.958
        h=1.414+.306*t
        box((0,.469-t,1.11-h*.5),(9.334,.996,h+.245),'grey')
    for s in [-1,1]:
        rocktiles(f,s*3.176,-.028,2.895,2.465,.791)
        f.block(s*3.177,0,-.011,2.913,.085,2.519,'stone')
        for i in range(4):
            x=s*(1.792+i*.96)
            f.block(x,-.142,1.714,.137,.172,.846,'stone')
            if art.mid:f.ball(x,-.142,2.182,.101,.112,.096,'marble')
        for z in [1.511,2.044]:
            f.block(s*3.21,-.142,z,2.987,.205,.138,'stone')
            box((s*4.636,-1.793,z),(.135,3.992,.135),'lightstone')
        for k in range(4):box((s*4.634,-3.724+k*1.274,1.743),(.193,.205,.867),'stone')
        if art.mid:
            for i in range(12):f.block(s*(1.889+i*.249),-.142,1.762,.065,.066,.623,'lightstone')
        for i in range(6):
            v=3.74-i*.625
            h=1.078+.308*v
            box((s*4.691,-v+.303,1.09-h/2),(.118,.646,h+.207),'stone')
    segment('顺坡石阶 · 望柱与扶栏')
    for k in range(28):
        t=4.041+k*.3;top=1.342-.18*(k+.5)
        h=max(.208,top+.301*t+.216)
        box((0,-t,top-h*.5),(3.285,.317,h),rng.choice(['lightstone','stone','pale']))
        box((0,-t-.132,top-.04),(3.325,.075,.08),'marble')
    for s in [-1,1]:
        x=s*1.727
        for i in range(8):
            t=3.891+i*1.2
            z=1.342-.72*i
            box((x,-t,z+.371),(.207,.219,.961),'stone')
            if art.mid:oval((x,-t,z+.899),(.131,.121,.128),'marble',9)
        for z in [1.439,2.088]:
            rod((x,-3.891,z),(x,-12.291,z-5.04),.137,'stone')
        if art.mid:
            for i in range(28):
                t=4.041+i*.3
                box((x,-t,1.783-.18*(i+.5)),(.075,.087,.659),'lightstone')

DECK=4.104
def main():
    segment('真武殿 · 石台、壁垛和两侧护栏')
    box((0,-4.878,1.579),(21.582,26.602,4.819),'grey')
    box((0,-4.879,4.014),(21.806,26.663,.18),'lightstone')
    parts=[[0,-1.14,16.178,9.421,0,10.031],[0,-8.054,21.674,.411,0,4.944]]
    for s in [-1,1]:
        f=Facade(s*pi*.5,10.797,0,0,-4.878)
        rocktiles(f,0,2.216,26.587,3.344,1.041)
        f.block(0,.057,3.826,26.684,.265,.212,'marble')
        f.block(0,.136,3.522,26.629,.259,.166,'stone')
        for j in range(12):
            u=(j-5.5)*2.312
            f.block(u,.105,2.08,.481,.28,3.376,'stone')
            f.block(u,-.086,4.547,.192,.242,.971,'lightstone')
            if art.mid:f.ball(u,-.086,5.116,.143,.129,.153,'marble',8,4)
            if j<11 and art.mid:
                for k in range(5):f.block(u+.392*(k+1),-.092,4.519,.086,.117,.734,'stone')
        for h in [4.291,4.942]:f.block(0,-.086,h,26.343,.169,.132,'stone')
        parts.append([s*10.72,4.878,.348,26.63,0,4.902])
    f=Facade(pi,8.194)
    rocktiles(f,0,2.139,21.586,3.496,1.234)
    for h in [4.29,4.92]:f.block(0,-.157,h,21.717,.196,.169,'stone')
    for j in range(11):f.block((j-5)*2.076,-.157,4.546,.197,.222,.939,'lightstone')
    f=Facade(0,18.188)
    for s in [-1,1]:
        rocktiles(f,s*6.717,2.124,8.167,3.596,.993)
        x=s*6.686
        for h in [4.255,4.952]:f.block(x,-.172,h,8.117,.193,.155,'stone')
        for j in range(5):
            u=x+(j-2)*1.893
            f.block(u,-.172,4.542,.181,.185,.888,'marble')
            if art.mid and j<4:f.block(u+.953,-.172,4.581,1.725,.149,.616,'stone')
        parts.append([x,18.066,8.231,.352,0,4.962])
    with section_at('真武殿',0,0,DECK):
        segment('侧山墙与檐廊')
        box((0,.131,.197),(16.875,11.963,.404),'stone')
        box((0,1.039,2.698),(16.21,9.361,4.652),'brick')
        box((0,1.043,.887),(16.247,9.388,1.167),'stone')
        box((0,1.051,1.478),(16.445,9.576,.171),'marble')
        for a in [pi,-pi*.5,pi*.5]:
            rear=a==pi
            f=Facade(a,5.731 if rear else 8.118,0,0,0 if rear else 1.037)
            w=16.161 if rear else 9.284
            f.block(0,.085,4.691,w,.127,.239,'lime')
            for j in range(5 if rear else 3):
                u=(j-(2 if rear else 1))*3.006
                f.block(u,.078,2.974,1.522,.174,1.734,'lightstone')
                f.block(u,.181,2.974,1.308,.11,1.517,'back')
                for k in range(5):f.block(u+.223*(k-2),.279,2.975,.096,.087,1.531,'stone')
                if art.high:
                    for s in [-1,1]:f.block(u+s*1.073,.041,3.042,.148,.131,3.164,'mortar')
        segment('双石窗 · 水波与花鸟纹样')
        f=Facade(0,3.668)
        art.lattice(f,0,2.317,4.267,3.873,6)
        for sign in [-1,1]:
            x=4.747*sign
            f.block(x,.044,2.433,4.471,.188,3.783,'stone')
            f.block(x,.161,2.754,2.815,.209,2.466,'marble')
            f.block(x,.239,2.758,2.526,.185,2.177,'basalt')
            if art.mid:
                for k in range(11):
                    u=x+(k-5)*.216
                    f.block(u,.363,2.754,.045,.097,2.166,'stone')
                    if art.high:
                        for j in range(6):
                            h=1.931+j*.329
                            f.beam((u-.103,.416,h),(u,.416,h+.134),.034,'marble')
                            f.beam((u+.103,.416,h),(u,.416,h+.134),.034,'marble')
                for s in [-1,1]:
                    f.block(x+s*1.366,.297,2.746,.17,.181,2.512,'carving')
                    f.block(x,.298,2.746+s*1.184,2.741,.192,.16,'carving')
                for i in range(5):rosace(f,x+(i-2)*.556,.321,1.116,.222,'carving')
            box((sign*8.011,-4.488,2.632),(.317,2.067,4.821),'stone')
        v=Facade(0,5.207)
        for u in [-7.575,-4.424,-2.355,2.355,4.424,7.575]:
            art.column(v(u,0,.384),4.312,.187,True,True)
            if art.mid:art.bracket(v,u,4.314,.609)
            parts.append([u,5.207,.434,.434,0,8.77])
        art.frieze(v,15.641,4.176,.139)
        art.plaque(Facade(0,5.605),'真武殿',0,4.113,3.45,1.034,'ink','gold')
        if art.mid:
            for s in [-1,1]:art.lantern(v,s*3.268,3.891,.639)
        gable(16.718,12.267,5.086,2.334,.586,True)
    place_plan('zhenwu-main',parts,[[0,4.974,16.277,2.139,0,10.033]],[[0,-8.318,18.213,21.796,DECK,DECK]])

def kiosk():
    parts=[]
    with section_at('真武庙拜亭',0,-10.697,DECK):
        segment('四方石柱与斗拱')
        box((0,0,.071),(8.452,8.452,.157),'stone')
        for s in [-1,1]:
            for t in [-1,1]:
                art.column((s*3.311,t*3.311,.143),4.088,.188,True)
                parts.append([s*3.311,10.697+t*3.311,.511,.511,0,8.322])
            box((s*3.311,0,4.113),(.422,7.452,.361),'wood')
            box((0,s*3.311,4.113),(7.452,.422,.361),'wood')
        for k in range(4):
            f=Facade(k*pi*.5,3.311)
            art.frieze(f,6.621,3.938,.176)
            for u in [-3.311,0,3.311]:
                if art.mid:art.bracket(f,u,4.12,.667)
            if art.mid:
                for j in range(7):
                    x=(j-3)*.932
                    f.block(x,.174,4.278,.267,1.328,.166,'teak')
                    if art.high:
                        rosace(f,x,.278,3.739,.121,'yellow')
                        f.beam((x-.409,.276,4.147),(x,.318,4.49),.087,'timber')
                        f.beam((x+.409,.276,4.147),(x,.318,4.49),.087,'timber')
            if art.mid:art.lantern(f,2.686,3.741,.679)
        segment('下檐与八边平座')
        hip(9.162,9.162,4.757,1.527,4.266,4.266,.876,0)
        lathe(0,0,[(5.934,2.713),(6.108,2.561),(6.883,2.562),(6.997,2.829)],'timber',8)
        for k in range(8):
            f=Facade(k*pi/4,2.366)
            f.block(0,.017,6.573,1.988,.156,.462,'blue')
            if art.mid:
                for j in range(9):f.block((j-4)*.207,.136,6.569,.061,.151,.505,'yellow')
                art.bracket(f,.911,6.63,.414)
        segment('八角攒尖顶、瓦垄与宝顶')
        for k in range(8):
            f=Facade(k*pi/4,0)
            def point(t,u):
                r=.191+3.476*(1-t)
                return f(u*r*sin(pi/8),r*cos(pi/8),7.041+2.813*t*(.515+.485*t)+.548*u**6*(1-t)**2)
            m=8 if art.high else 4 if art.mid else 2
            n=14 if art.high else 6 if art.mid else 2
            rows=[[point(j/m,i*2/n-1) for i in range(n+1)] for j in range(m+1)]
            bottom=[[p-ez*.165 for p in row] for row in rows]
            panel(rows,'roof');panel(bottom,'wood',True);panel([bottom[0],rows[0]],'tile')
            for j in range(m):
                tube(rows[j][0],rows[j+1][0],.136,'ridge',7)
                if art.mid:
                    for i in range(1,n):tube(rows[j][i],rows[j+1][i],.055,'tile',5,caps=False)
            tip=rows[0][0]
            tube(tip,tip+.414*ez+.135*f.n,.121,'ridge',8,.063)
            if art.high:
                tube(tip-.098*ez,tip-.401*ez,.014,'bronze',5)
                tube(tip-.401*ez,tip-.581*ez,.068,'bronze',7,.101)
                for i in range(1,n):
                    p=rows[0][i];tube(p,p+f.n*.109,.076,'ridge',7)
        lathe(0,0,[(9.423,.576),(9.812,.367),(9.868,.45),(10.079,.278),(10.251,.358),(10.543,.256),(10.681,.112),(10.851,.204),(11.154,.022)],'bronze',16)
    place_plan('zhenwu-kiosk',parts,[[0,10.697,8.055,8.056,0,9.907]],[[0,6.474,14.926,8.452,4.252,4.252]])

def guardian(f,x,z,s):
    f.block(x,0,z+.098,.41*s,.417*s,.196,'lightstone')
    f.ball(x,-.042*s,z+.369*s,.187*s,.165*s,.218*s,'stone',9,4)
    f.ball(x,.024*s,z+.574*s,.211*s,.186*s,.198*s,'stone',11,5)
    if not art.mid:return
    for j in [-1,1]:
        f.line((x+j*.102*s,.07*s,z+.382*s),(x+j*.131*s,.117*s,z+.203*s),.059*s,'lightstone',7)
        f.ball(x+j*.101*s,.171*s,z+.598*s,.048*s,.039*s,.042*s,'marble')
        f.ball(x+j*.126*s,.028*s,z+.715*s,.071*s,.069*s,.062*s,'lightstone')
    f.ball(x,.211*s,z+.537*s,.106*s,.066*s,.061*s,'lightstone')
    if art.high:
        for j in range(15):
            a=j*tau/15
            f.ball(x+.19*s*cos(a),-.067*s,z+s*(.581+.181*sin(a)),.052*s,.064*s,.047*s,'stone')
        for j in [-1,1]:
            f.ball(x+j*.101*s,.209*s,z+.608*s,.018*s,.014*s,.018*s,'grey')
            f.ball(x+j*.034*s,.272*s,z+.539*s,.012*s,.019*s,.009*s,'grey')

def steps():
    segment('香道 · 二十四级花岗岩条石')
    parts=[]
    start=18.204;run=.39;rise=.171
    f=Facade(0,0)
    for j in range(24):
        v=start+(j+.5)*run;z=DECK-(j+.5)*rise
        f.block(0,v,z*.5-.198,5.107,run+.017,z+.396,'grey')
        n=5 if j%2 else 4
        for k in range(n):
            x=(k-(n-1)*.5)*5.118/n
            f.block(x,v,z-.067,5.112/n-.009,run+.022,.143,rng.choice(['stone','lightstone','pale']))
            if art.mid:f.line((x-2.536/n,v+.195,z-.041),(x+2.536/n,v+.195,z-.041),.042,'stone',7)
    segment('石栏与望柱上的小石狮')
    for s in [-1,1]:
        x=s*2.393
        for k in range(7):
            v=start+4*k*run;z=DECK-4*k*rise
            f.block(x,v,z+.393,.274,.261,1.121,'lightstone')
            f.block(x,v,z+.856,.336,.341,.109,'marble')
            guardian(Facade(0,v),x,z+.903,.953 if k%3==0 else .715)
            if k==6:continue
            if art.mid:
                for j in range(5):
                    f.block(x,v+(j+.5)*.312,z+.442-(j+.5)*.1368,.132,.128,.737,'stone')
            parts.append([x,v+.778,.427,1.616,0,z+1.106])
        for h in [.154,.814]:f.beam((x,start,DECK+h),(x,start+24*run,h),.165,'stone')
    segment('龟蛇岩与吞海碑')
    for x,v,z,a,b,c in [(4.306,21.851,1.282,2.066,2.571,1.953),(5.962,20.34,1.34,1.795,2.532,1.723),(3.884,24.337,.767,1.166,1.776,1.031),(-3.929,20.283,1.524,1.521,2.126,1.863),(-5.663,18.974,1.511,1.638,1.569,2.088)]:
        f.ball(x,v,z,a,b,c,'cliff',12 if art.high else 7,6 if art.high else 4)
        if art.high:
            for i in range(17):
                t=tau*i/17
                f.ball(x+a*.753*cos(t),v+b*.73*sin(t),z+c*.417,.322,.262,.293,rng.choice(['ironrock','cliff','cliff','moss']))
        parts.append([x,v,a*1.63,b*1.733,0,z+c])
    v=Facade(0,21.76)
    v.block(4.569,0,3.199,1.736,.933,.416,'lightstone')
    v.block(4.569,0,4.303,1.302,.361,1.969,'stone')
    v.block(4.569,0,5.287,1.448,.488,.217,'grey')
    art.lettering(v,'吞海',4.569,.208,4.305,.773,1.517,'basalt',True)
    place_plan('zhenwu-stairs',parts,[],[[0,start-.006,start+run*24,4.661,DECK,0]])

def gateway():
    from oldtown import gable as plain
    from halls import lion
    v=33.664
    with section_at('牌坊式山门',0,-v):
        segment('石门框与红砖肩墙')
        for s in [-1,1]:
            u=3.835*s
            box((u,0,1.903),(4.117,.928,4.479),'mortar')
            box((u,0,.401),(4.196,1.167,1.377),'lightstone')
            box((u,0,1.103),(4.251,1.274,.206),'marble')
            for i,x in enumerate([1.887*s,5.782*s]):
                h=6.341 if not i else 4.576
                box((x,0,h*.483),(.493,1.116,h+.293),'stone')
                box((x,0,.323),(.779,1.459,1.226),'grey')
                box((x,0,1.121),(.717,1.28,.319),'marble')
                for k in range(3):box((x,0,h-.438+k*.155),(.611+k*.112,1.284+.118*k,.162),'brick')
            box((u,0,4.043),(4.313,1.558,.274),'stone')
            with section_at('次间 '+str(s),u,0):
                plain(4.584,2.069,4.38,.697,'tea','roof','tile',.143)
            for angle in [0,pi]:
                f=Facade(angle,.466)
                brickwork(f,u,2.573,3.367,2.689,(),.327)
                f.block(u,.044,2.553,2.945,.177,2.288,'brick')
                f.block(u,.127,2.553,2.737,.127,2.089,'rough')
                for j in [-1,1]:
                    f.block(u+j*1.421,.212,2.556,.091,.124,2.316,'shrine')
                    f.block(u,.199,2.552+j*1.117,2.991,.129,.098,'shrine')
                if art.mid:
                    for j in range(4):
                        x=u+(j-1.5)*.636
                        f.ball(x,.236,3.046,.154,.109,.175,'baked',8,4)
                        f.line((x,.234,1.919),(x,.227,2.897),.226,'baked',8,.117)
                        for t in [-1,1]:
                            f.line((x+t*.092,.292,2.812),(x+t*.213,.299,2.466),.085,'baked',7)
                            f.ball(x+t*.196,.363,2.503,.057,.036,.08,'rose')
                        if art.high:
                            for i in range(4):f.line((x-.112,.402,2.141+i*.134),(x+.103,.402,2.249+i*.134),.014,'shrine')
                            rosace(f,x,.219,1.72,.152,'shrine')
        segment('明间 · 武当山直匾与挑檐')
        box((0,0,4.903),(3.963,1.013,2.69),'brick')
        box((0,0,3.609),(4.149,1.341,.345),'stone')
        box((0,0,5.994),(4.416,1.614,.254),'teak')
        for a in [0,pi]:
            f=Facade(a,.641)
            art.plaque(f,'武当山',0,4.831,1.014,2.156,'basalt','gold',True)
            for s in [-1,1]:
                f.block(s*1.1,.047,4.831,.834,.202,2.019,'shrine')
                if art.mid:
                    for k in range(3):rosace(f,s*1.096,.186,4.228+k*.627,.214,'cream')
                    art.bracket(f,s*1.782,5.796,.611)
                    lion(f,s*1.211,3.661,.714,art.high)
        gable(4.951,2.209,6.441,.78,.361,False)
    segment('三蟹龙泉 · 石井与方形井台')
    x=7.267;y=-31.467
    box((x,y,-.041),(2.627,2.617,.587),'grey')
    lathe(x,y,[(.227,.941),(.377,.843),(.898,.769),(.944,.871),(1.066,.837),(1.078,.622),(.288,.611)],'stone',8,pi/8,False)
    lathe(x,y,[(.268,.588),(.307,.622)],'deep',12)
    if art.mid:
        for j in range(8):rosace(Facade(j*pi*.25,.725,0,x,y),0,.034,.613,.193,'lightstone')
    place_plan('zhenwu-gate',[[3.843*s,v,4.526,1.413,0,4.673] for s in [-1,1]]+[[x,-y,1.666,1.667,0,1.084]],[[0,v,4.274,1.144,0,5.117]],[])
