"""Maritime Trade Office and Southern Branch of the Imperial Clan Court.
Both sites present archaeological remains and modern interpretation."""
from craft import *
import craft
import ornament as art
from oldtown import colours,gable as plain
from shaolin import ringwindow,gable
from streets import rosace
from harbours import place_plan
from stonehalls import guardian
from halls import hip

ORIGIN=[-460.33,885.65]
def sites(name,level):
    colours(level)
    for k,c in [('lightstone','c0bcaa'),('marble','dbd7c9'),('granite','9d988a'),('rock','79756c'),('ash','686868'),('basalt','364543'),('copper','947149'),('soil','916b4d'),('silt','ac815e'),('sand','bd9774'),('brick','a36443'),('earth','ac825f'),('jadejar','94aa98'),('flame','ae2f1d'),('paper','e9d9b4'),('carving','899d91'),('steel','435047'),('beam','322927'),('glasslit','607e7a'),('silver','95aea7'),('cement','b1b3a9'),('shadow','293632'),('pearl','fcdf93'),('building','d4c9b8'),('matte','dfd2b9')]:
        material(k,c,.48 if k in ['glasslit','jadejar','silver'] else .83,.2 if k in ['silver','steel','copper'] else 0,stone=('市舶司遗址',c,773,.551) if art.high and k in ['earth','granite','soil'] else None)
    key=name[8:]
    if key=='trade':trade();return '泉州市舶司遗址碑与遗迹展示'
    if key=='shui-front':front();return '水仙宫前殿'
    if key=='shui-rear':rear();return '水仙宫后殿'
    if key=='shui-east':wing();return '水仙宫东大厅'
    if key=='clan':clan();return '南外宗正司遗址陈列馆'
    raise ValueError(key)

def trenches(w,d):
    segment('探方 · 石铺地面、柱墩、卵石与散砖')
    box((0,0,.193),(w,d,.386),'soil')
    for s in [-1,1]:
        box((s*(w*.5-.12),0,.281),(.25,d,.523),'earth')
        box((0,s*(d*.5-.09),.257),(w-.472,.181,.471),'silt')
    if not art.mid:
        box((.517,0,.573),(.828,d-.169,.419),'rock')
        return
    for j in range(2):
        n=int(d/.681)
        for i in range(n):
            if j and i%7==0:continue
            y=(i+.5-.5*n)*d/n
            box((.393+.081*sin(i),y,.516+j*.197),(.777+rng.random()*.107,d/n-.027,.231),rng.choice(['rock','granite','stone']),.079*cos(i))
    for j in range(3):
        y=d*(j-1)*.333
        x=-w*.222+.138*sin(j*.99)
        box((x,y,.512),(1.341,1.272,.259),'rock',.092)
        lathe(x,y,[(.601,.569),(.729,.564),(.779,.463),(.901,.457),(.947,.392)],'granite',12)
    if art.high:
        for i in range(int(w*.651/.369)):
            for j in range(int((d-.54)/.247)):
                x=-w*.5+.42+i*.362+.122*(j%2);y=j*.247-(d-.718)*.5
                if x>-.09 or sin(i*3.17+j*.436)<-.843:continue
                box((x,y,.391+rng.random()*.012),(.348,.224,.067),rng.choice(['silt','brick','earth']),rng.uniform(-.085,.085))
        for i in range(297):
            x=rng.uniform(1.,w*.5-.336);y=rng.uniform(-d*.471,d*.471)
            oval((x,y,.418),(rng.uniform(.046,.154),rng.uniform(.046,.105),rng.uniform(.023,.074)),rng.choice(['block' if 'block' in craft.mats else 'rock','granite','earth','stone']),7,3,rng.random()*pi)
        for j in range(36):
            a=2.397*j
            box((1.273+.356*cos(a),.101*j-d*.39,.504),(.219,.129,.042),'brick',a)

def trade():
    parts=[];walks=[[0,-4.498,4.979,19.857,.323,.323],[0,4.94,6.732,10.874,.323,.046]]
    segment('石埕与两方保护碑')
    box((0,-.196,.033),(19.869,9.588,.573),'granite')
    if art.high:
        for j in range(12):
            for k in range(15):
                box(((k-7)*1.324,(j-5.5)*.796-.196,.301),(1.308,.781,.054),rng.choice(['granite','stone','lightstone']))
    for i in range(3):
        h=.323-(i+.5)*.089
        box((0,-5.259-.571*i,h-.201),(10.937,.591,.392),'lightstone')
    for j,(x,v,w,h) in enumerate([(-6.842,3.931,2.909,1.96),(-3.374,3.961,2.947,2.096)]):
        f=Facade(0,v,.323,x)
        f.block(0,0,.153,w+.509,.848,.334,'rock')
        f.block(0,0,.351,w+.166,.699,.131,'granite')
        f.block(0,0,.342+h*.5,w,.362,h,'lightstone')
        f.block(0,0,.344+h,w+.123,.439,.103,'granite')
        for s in [-1,1]:
            f.block(s*(w*.5-.097),.193,.357+h*.5,.021,.019,h-.168,'rock')
            f.block(0,.196,.349+h*.5+s*(h*.5-.096),w-.176,.021,.021,'rock')
        art.lettering(f,'泉州市舶司遗址',0,.214,.328+h*.57,w-.336,.391,'flame')
        if art.mid:
            if j==0:rosace(f,0,.208,1.912,.187,'rust' if 'rust' in craft.mats else 'copper')
            else:art.lettering(f,'宋元泉州',0,.213,2.047,1.136,.168,'copper')
            f.block(0,.211,.863,w*.377,.016,.018,'copper')
        parts.append([x,v,w+.46,.828,0,h+.693])
    with section_at('市舶司展示区',-5.713,.967,.323):
        trenches(7.294,5.096)
        parts.append([-5.713,-.967,7.568,5.388,0,1.432])
        segment('保护顶棚与格栅')
        for j in range(4):
            x=(j-1.5)*2.616
            for s in [-1,1]:
                box((x,2.875*s,1.671),(.122,.132,3.448),'steel')
                box((x,2.875*s,.251),(.313,.302,.511),'granite')
                parts.append([x-5.713,-.967-2.875*s,.326,.318,0,3.819])
            box((x,0,3.347),(.157,6.394,.181),'steel')
        for s in [-1,1]:
            box((0,2.875*s,3.309),(8.694,.131,.194),'steel')
            box((0,2.674*s,1.139),(7.922,.096,.088),'steel')
        for s in [-1,1]:
            f=Facade(pi/2*s,3.786)
            f.block(0,0,1.13,5.28,.097,.106,'steel')
            for j in range(6):f.block((j-2.5)*1.038,0,.612,.079,.074,1.139,'steel')
        box((0,0,3.503),(8.792,6.534,.129),'silver')
        if art.mid:
            for j in range(22):
                box(((j-10.5)*.398,0,3.608),(.056,6.586,.126),'steel')
            for j in range(4):box((0,(j-1.5)*2.133,3.621),(8.832,.062,.097),'steel')
        segment('展示铭牌')
        art.plaque(Facade(0,3.059),'市舶司遗址',0,2.964,3.042,.64,'steel','paper')
    place_plan('offices-trade',parts,[[-5.713,-.967,8.792,6.534,0,3.997]],walks,ORIGIN)

def front():
    top=.353
    parts=[]
    with section_at('水仙宫前殿',0,0,top):
        segment('中门、边墙与花窗')
        for s in [-1,1]:
            x=s*3.151
            box((x,0,2.202),(2.947,4.886,4.477),'wall')
            box((x,0,.579),(3.024,4.997,1.165),'granite')
            box((x,0,1.161),(3.081,5.082,.14),'lightstone')
            parts.append([x,0,3.018,4.99,0,top+5.374])
            for a in [0,pi]:
                f=Facade(a,2.459)
                u=x if not a else -x
                ringwindow(f,u,2.476,.813)
                for k in [-1,1]:
                    f.block(u+k*1.274,.076,2.127,.216,.233,4.324,'lightstone')
                    if art.high:
                        for j in range(3):f.block(u+k*1.274,.208,.241+j*.297,.361,.131,.146,'granite')
                if art.high:
                    f.block(u,.102,1.517,2.187,.144,.209,'carving')
                    f.block(u,.114,3.451,2.136,.113,.213,'carving')
                    for i in range(5):rosace(f,u+(i-2)*.402,.197,3.465,.098,'gold')
            g=Facade(-s*pi/2,-1.657)
            for i in range(4):
                u=(i-1.5)*1.121
                g.block(u,.066,1.896,1.049,.158,3.806,'board')
                g.block(u,.147,1.967,.852,.088,3.367,'red')
                if art.mid:
                    for j in range(6):
                        for k in range(3):g.ball(u+(k-1)*.277,.219,.583+j*.554,.044,.044,.051,'bronze',8,4)
            f=Facade(s*pi/2,4.632)
            for j in range(5):
                f.block((j-2)*.857,.069,2.261,.407,.152,.769,'marble')
                f.block((j-2)*.857,.118,2.261,.271,.149,.624,'wall')
        segment('灯笼、石狮与门额')
        box((0,0,4.132),(9.491,5.207,.673),'timber')
        for j in range(2):
            f=Facade(pi*j,2.574)
            art.frieze(f,9.403,3.863,.14)
            for u in [-4.457,-1.753,1.753,4.457]:
                art.column(f(u,0,0),3.958,.145,True,True)
                if art.mid:art.bracket(f,u,3.582,.549)
            if j==0:art.plaque(Facade(0,3.024),'水仙宫',0,3.681,2.531,.961,'board','gold')
            if art.mid:
                for s in [-1,1]:art.lantern(f,2.313*s,3.602,.559)
        for s in [-1,1]:
            x=2.411*s
            f=Facade(0,3.372)
            f.block(x,0,.324,.933,.944,.687,'granite')
            f.block(x,0,.707,1.021,.993,.107,'lightstone')
            guardian(f,x,.594,1.516)
            parts.append([x,3.372,1.012,.991,0,top+1.822])
        segment('脊花、燕尾和封檐')
        gable(10.387,6.548,4.653,1.684,.972,True)
    place_plan('offices-shui-front',parts,[[0,0,10.018,5.997,0,top+5.292]],[[0,-4.84,4.526,9.598,top,top]],ORIGIN)

def rear():
    top=.482
    parts=[[0,-.775,10.003,6.974,0,7.233]]
    walks=[[0,-4.611,4.812,10.456,top+.387,top+.387],[0,4.799,6.312,4.884,top+.387,.347],[0,4.8,7.041,11.162,.351,.347]]
    with section_at('水仙宫后殿',0,0,top):
        segment('天井、石裙与海棠窗')
        box((0,0,-.186),(10.477,9.591,.997),'granite')
        box((0,0,.334),(10.583,9.631,.122),'lightstone')
        box((0,-5.932,-.429),(11.172,2.319,.586),'stone')
        for j in range(3):
            h=.386-(j+.5)*.174
            box((0,-5.062-.481*j,h-.309),(4.893,.498,.618),'lightstone')
        box((0,.777,2.731),(9.986,6.943,4.777),'shrine')
        box((0,.777,.997),(10.081,7.027,1.214),'granite')
        box((0,.777,1.614),(10.142,7.132,.137),'marble')
        for s in [-1,1]:
            f=Facade(s*pi*.5,5.029,0,0,.777)
            ringwindow(f,0,3.063,.966)
            for k in [-1,1]:
                f.block(k*2.898,.042,2.806,.326,.181,4.388,'lightstone')
                f.block(k*1.901,.087,2.918,.461,.199,1.804,'rock')
                for j in range(4):f.block(k*1.901,.188,2.258+.417*j,.353,.127,.182,'marble')
        f=Facade(0,2.731)
        art.lattice(f,0,2.436,3.659,4.034,4)
        for s in [-1,1]:
            art.lattice(f,s*3.377,2.846,2.263,2.836,3)
            f.block(s*3.377,.147,1.15,2.256,.172,.854,'carving')
            if art.high:
                for j in range(3):rosace(f,s*3.377+(j-1)*.692,.271,1.163,.279,'lightstone')
        segment('拜廊、石雕卷草与鱼龙')
        f=Facade(0,4.036)
        for s in [-1,1]:
            for x in [s*4.73,s*1.89]:
                art.column(f(x,0,.387),4.603,.192,True)
                parts.append([x,4.036,.451,.438,0,top+5.112])
                if art.mid:art.bracket(f,x,4.427,.834)
                if art.high and abs(x)<3:
                    p=f(x+.236,0,.945)
                    for j in range(48):
                        a=j*.256
                        q=f(x+.243*cos(a),.243*sin(a),.947+.068*j)
                        tube(p,q,.054,'carving',7)
                        if j%3==0:oval(q,(.069,.069,.123),'lightstone',7,4)
                        p=q
                    f.ball(x,.221,4.176,.145,.143,.118,'lightstone',8,5)
                    for k in [-1,1]:f.line((x+k*.067,.216,4.176),(x+k*.171,.151,4.458),.044,'carving',6,.009)
            art.lantern(f,3.391*s,4.08,.671)
        f.block(0,0,4.868,10.298,.449,.327,'wood')
        art.frieze(f,10.019,4.519,.149)
        art.plaque(Facade(0,4.477),'水仙宫',0,4.336,2.578,.973,'ink','gold')
        segment('红瓦歇山顶')
        hip(12.105,10.628,5.416,1.747,6.83,5.156,.886,1.443)
    place_plan('offices-shui-rear',parts,[[0,3.727,10.522,2.971,0,top+5.569]],walks,ORIGIN)

def wing():
    parts=[[0,-.731,10.088,3.736,0,4.841]]
    top=.449
    with section_at('东大厅',0,0,top):
        segment('墙身、石台与红砖脚')
        box((0,0,-.262),(10.514,5.328,.566),'granite')
        box((0,.726,1.948),(10.066,3.734,3.944),'shrine')
        box((0,.726,.418),(10.179,3.864,.91),'granite')
        box((0,.726,.919),(10.237,3.92,.119),'lightstone')
        for a in [pi/2,-pi/2]:ringwindow(Facade(a,5.058,0,0,.726),0,2.281,.816)
        f=Facade(0,1.147)
        for j in [-1,0,1]:
            art.lattice(f,3.322*j,1.538 if not j else 2.043,2.797,3.082 if not j else 2.039,4)
            if art.mid:
                f.block(3.322*j,.061,3.342,3.021,.163,.387,'jade')
                if art.high:
                    for k in range(4):rosace(f,3.322*j+(k-1.5)*.683,.192,3.342,.122,'gold')
        segment('短廊和硬山脊')
        f=Facade(0,2.338)
        for j in range(4):
            u=(j-1.5)*3.239
            art.column(f(u,0,-.031),3.818,.126,True,True)
            parts.append([u,2.338,.367,.369,0,top+3.931])
            if art.mid:art.bracket(f,u,3.452,.527)
        art.frieze(f,9.924,3.391,.118)
        f.block(0,.065,3.815,10.279,.381,.267,'wood')
        for s in [-1,1]:art.lantern(f,3.26*s,3.279,.582)
        gable(11.014,6.134,4.118,1.394,.519,False)
    place_plan('offices-shui-east',parts,[[0,1.997,10.376,1.731,0,top+4.375]],[[0,-2.67,2.67,10.478,top+.024,top+.024]],ORIGIN)

def clan():
    # Three sections follow the four fitted west-house rectangles and the
    # overlapping infill facade. Local south v=17.9 is the public street.
    segment('古榕巷 · 旧剧场临街展厅')
    f=Facade(0,0)
    f.block(1.212,9.149,4.873,15.783,10.514,9.824,'building')
    f.block(1.212,9.293,.378,15.964,10.89,.777,'granite')
    f.block(1.212,9.238,4.69,16.012,10.808,.291,'sand')
    f.block(1.212,9.226,9.62,15.981,10.944,.471,'earth')
    f.block(1.212,9.226,9.929,16.021,11.021,.207,'cement')
    segment('夯土立面 · 水平夯层和疏密砖带')
    g=Facade(0,14.506)
    g.block(1.211,.128,6.984,15.879,.374,4.357,'earth')
    for s in [-1,1]:
        u=1.211+s*6.282
        g.block(u,.091,2.341,3.309,.405,4.612,'earth')
        g.block(u,.115,.414,3.428,.554,.828,'granite')
        g.block(u,.19,4.806,3.43,.511,.198,'sand')
        if art.high:
            for j in range(15):
                h=.86+j*.252
                g.block(u,.303,h,3.196,.045,.013,'soil')
            for k in range(4):
                for j in range(4):
                    x=u+(k-1.5)*.697
                    g.ball(x,.334,1.248+j*.885,.029,.018,.034,'soil')
    if art.mid:
        for j in range(15):
            g.block(1.211,.331,5.089+.273*j,15.735,.029,.014,'silt')
        if art.high:
            for k in range(19):
                x=1.211+(k-9)*.813
                for j in range(4):
                    g.ball(x,.352,5.573+j*.977,.031,.018,.033,'soil')
    segment('朱廊、入口玻璃与馆名')
    g.block(1.211,.072,2.132,9.344,.346,4.126,'beam')
    for j in range(6):
        x=1.211+(j-2.5)*1.443
        g.block(x,.247,2.064,1.359,.111,3.614,'glasslit' if j in (2,3) else 'shadow')
        if art.mid:
            g.block(x,.313,3.414,1.399,.074,.072,'steel')
            g.block(x,.327,.486,1.389,.081,.136,'silver')
            if j in (2,3):
                k=1 if j==2 else -1
                g.block(x+k*.585,.392,1.528,.056,.108,1.294,'copper')
            else:
                for k in range(5):g.block(x+(k-2)*.264,.351,2.048,.074,.11,3.298,'cinnabar')
    for j in range(3):
        g.block(1.211,.087+j*.377,.1-.033*j,9.616,.421,.209-.063*j,'lightstone')
    for s in [-1,1]:
        g.block(1.211+s*4.487,.498,2.362,.326,.563,4.717,'red')
        g.block(1.211+s*4.487,.527,.296,.417,.649,.646,'granite')
        g.block(1.211+s*4.487,.573,4.287,.583,.698,.184,'cinnabar')
    g.block(1.211,.856,4.513,10.058,2.04,.262,'red')
    g.block(1.211,.997,4.731,10.499,2.207,.203,'beam')
    g.block(1.211,1.886,4.462,10.026,.081,.063,'copper')
    if art.mid:
        for j in range(13):g.block(1.211+(j-6)*.789,.981,4.343,.159,1.731,.132,'timber')
        for j in range(7):g.block(1.211+(j-3)*1.229,1.779,4.291,.424,.152,.061,'pearl')
    g.block(1.211,.403,6.171,12.63,.176,1.375,'red')
    art.lettering(g,'泉州南外宗正司遗址陈列馆',1.211,.511,6.171,11.519,.862,'paper')
    g.block(1.211,.382,8.261,14.719,.205,1.547,'copper')
    for i in range(9):
        x=1.211+(i-4)*1.589
        g.block(x,.49,8.231,1.457,.11,1.329,'shadow')
        if art.mid:
            for j in range(6):g.block(x+(j-2.5)*.231,.597,8.229,.056,.123,1.342,'timber')
            for s in [-1,1]:g.block(x,.627,8.238+.374*s,1.473,.084,.071,'timber')
    for a in [-pi/2,pi/2]:
        g=Facade(a,7.916,0,1.212,-9.303)
        for j in range(5):
            x=(j-2)*1.923
            g.block(x,.083,7.071,1.316,.22,3.719,'sand')
            g.block(x,.165,7.083,1.094,.153,3.46,'shadow')
            if art.mid:
                for k in range(4):g.block(x+(k-1.5)*.245,.236,7.051,.066,.092,3.498,'red')
    segment('剧场跨间、采光高窗与侧廊')
    f.block(3.821,-3.073,5.191,11.072,14.159,10.457,'matte')
    f.block(3.821,-3.073,10.294,11.413,14.478,.448,'steel')
    f.block(3.821,-3.073,11.058,10.028,13.816,1.389,'building')
    for a in [-pi/2,pi/2]:
        g=Facade(a,5.016,0,3.821,3.073)
        for j in range(8):
            x=(j-3.5)*1.681
            g.block(x,.059,11.09,1.492,.168,.997,'glasslit')
            if art.mid:g.block(x,.135,11.089,.077,.113,.998,'steel')
    for s in [1,-1]:
        g=Facade(s*pi/2,0,0,3.821,3.073)
        mesh=[[g(u,v,z) for u in [-7.189,7.189]] for v,z in [(5.633,11.81),(0,13.761)]]
        panel(mesh,'ash')
        panel([[p-ez*.142 for p in row] for row in mesh],'steel',True)
        if art.mid:
            for j in range(27):
                x=(j-13)*.537
                g.beam((x,5.671,11.879),(x,0,13.803),.083,'silver')
        for u in [-7.133,7.133]:panel([[g(u,v,11.649) for v in [5.618,0]],[g(u,5.618,11.796),g(u,0,13.742)]],'cement',u>0)
    g=Facade(-pi/2,1.734,0,0,3.09)
    for j in range(6):
        u=(j-2.5)*2.263
        g.block(u,.171,2.428,2.058,.198,4.291,'red')
        g.block(u,.289,2.659,1.712,.195,3.25,'glasslit')
        if art.mid:
            for t in range(4):g.block(u+(t-1.5)*.407,.436,2.725,.084,.124,3.262,'red')
        g.block(u,.448,6.732,2.186,.951,3.936,'earth')
        g.block(u,.921,7.074,1.139,.042,2.516,'shadow')
    g.block(0,1.506,4.71,14.057,3.821,.316,'red')
    g.block(0,1.508,4.982,14.251,3.928,.209,'steel')
    segment('后部展厅与屋面设备')
    f.block(-1.548,-15.376,3.745,7.316,8.013,7.526,'building')
    f.block(-1.548,-15.376,7.636,7.665,8.264,.303,'cement')
    f.block(-1.548,-10.828,2.697,4.419,1.518,5.43,'red')
    for j in range(4):
        u=-1.548+(j-1.5)*1.738
        f.block(u,-19.397,4.086,1.229,.147,5.032,'glasslit')
        f.block(u,-19.473,3.682,1.245,.097,.276,'paper')
        if art.mid:
            for k in range(3):f.block(u+(k-1)*.41,-19.495,4.095,.097,.114,5.078,'teak')
    if art.mid:
        for j in range(4):
            u=-1.54+.935*(j-1.5)
            f.block(u,-15.701,8.242,.823,1.172,.917,'cement')
            if art.high:
                for t in range(9):f.block(u,-15.083,7.932+t*.077,.702,.074,.042,'steel')
