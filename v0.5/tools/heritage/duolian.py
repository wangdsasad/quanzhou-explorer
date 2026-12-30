"""Riverside tea pavilion on the exterior footpath. The base game
represents the enclosed site with one solid polygon. Preserve that lot."""
from craft import *
import craft
from math import atan2
import ornament as art
from oldtown import colours,gable as plain
from halls import hip,gable
from residences import redstone,lintel,sparrow
from ancestral import paired
from harbours import place_plan
from streets import rosace

def riverside(name,level):
    colours(level)
    for k,c in [('cedar','804127'),('marble','e3ded3'),('plaster','ece3d0'),('lightstone','cbc6bb'),('granite','97968c'),('paving','b8ae9b'),('greyrock','737973'),('block','9e9381'),('basalt','536259'),('diabase','71887a'),('brick','af5434'),('burnt','933029'),('fired','cd6748'),('shade','292528'),('saffron','dfb55d'),('kettle','979faa'),('steel','b5bfc2'),('gloss','eee7d9'),('pottery','8f4e33'),('green','385738'),('bark','584235'),('water','794119'),('sand','dec194')]:
        material(k,c,.368 if k in ['steel','kettle','gloss'] else .795,.611 if k in ['steel','kettle'] else 0.,stone=('晋江岸墙',c,486,.365) if art.high and k in ['granite','brick'] else None)
    if name=='duolian-gate':enclosure();return '朵莲寺山门与寺墙'
    if name=='duolian-hall':hall();return '朵莲寺大殿'
    if name=='duolian-tea':tea();return '朵莲寺奉茶亭'
    raise ValueError(name)

def enclosure():
    f=Facade(0,0);z=.861
    segment('沿原街区地块的折线围墙')
    ring=[(-46.78,-78.54),(-53.51,-17.8),(-15.56,4.68),(-9.44,4.69),(9.44,4.69),(14.53,4.69),(68.79,-56.87),(65.36,-65.75),(-46.78,-78.54)]
    def level(v):return .439-.0132*v
    for j,((u,v),(x,y)) in enumerate(zip(ring,ring[1:])):
        # The site rises towards the river; the coping follows the paved datum.
        p=f(u,v,level(v));q=f(x,y,level(y));centre=f(0,-34,level(-34))
        craft.part.add([p,q,centre],[(0,1,2)],'paving')
        if j==3:continue
        n=max(1,round((p-q).length/4.163))
        for k in range(n):
            a=p.lerp(q,k/n);b=p.lerp(q,(k+1)/n);c=a.lerp(b,.5)
            rot=atan2(b.y-a.y,b.x-a.x);w=(b-a).length
            box(c-.249*ez,(w+.041,.682,1.916),'granite',rot)
            box(c+ez*1.537,(w+.038,.434,1.91),'saffron',rot)
            box(c+ez*2.561,(w+.071,.741,.203),'tea',rot)
            box(c+ez*2.722,(w+.065,.431,.164),'umber',rot)
            if art.mid:
                box(a+1.374*ez,(.417,.649,2.669),'brick',rot)
                box(a+2.754*ez,(.604,.868,.223),'tea',rot)
                if art.high:
                    g=Facade(rot,0,c.z,c.x,c.y)
                    for s in (-1,1):
                        g.block(0,s*.258,2.339,w,.087,.073,'plaster')
                        g.block(0,s*.258,.862,w,.087,.093,'plaster')
                    for l in range(round(w/.329)):
                        xx=w*((l+.5)/round(w/.329)-.5)
                        g.line((xx,-.426,2.616),(xx,.396,2.616),.069,'tea')
    segment('山门 · 红扉、石门枕和莲花墙心')
    f.block(0,0,z-.957,20.045,9.349,1.926,'granite')
    f.block(0,0,z+2.893,19.551,7.123,5.831,'saffron')
    for j in range(5):f.block(0,5.397+j*.21,z-.687-j*.099,11.873,2.142+.408*j,1.129-j*.226,'lightstone')
    for s in (-1,1):
        redstone(Facade(s*pi/2,9.823),0,z+2.84,7.039,5.212)
        for u in (5.646,):
            g=Facade(0,3.634);x=s*u
            g.block(x,.064,z+2.363,4.648,.236,3.857,'burnt')
            g.block(x,.182,z+2.363,4.417,.166,3.609,'marble')
            g.line((x,.242,z+2.417),(x,.311,z+2.417),1.445,'diabase',26)
            if art.mid:
                for j in range(7):
                    t=j*pi/6
                    g.beam((x,.402,z+1.524),(x+cos(t)*1.033,.432,z+1.679+sin(t)*1.724),.147,'cream')
                    g.ball(x+.683*cos(t),.391,z+1.827+sin(t)*.653,.251,.116,.515,'saffron',11,6)
                g.ball(x,.563,z+1.941,.785,.189,.247,'gold',14,6)
    paired(Facade(0,3.636),3.971,3.505,z+1.974,'red')
    lintel(Facade(0,3.854),4.07,z,3.729)
    g=Facade(0,4.472)
    for s in [-1,1]:
        for u in [2.535,5.518,8.69]:
            art.column(g(u*s,0,z),5.443,.189,True,True)
            if art.mid:art.bracket(g,u*s,z+5.256,.734)
        g.block(s*2.534,.193,z+2.243,.421,.176,3.686,'granite')
        art.lettering(g,'朵云永覆祥天荫' if s>0 else '莲露均沾法界香',s*2.534,.299,z+2.241,.322,3.311,'ink',True)
        art.lantern(g,4.031*s,z+5.151,1.139)
    art.frieze(g,18.984,z+5.358,.089)
    art.plaque(Facade(0,4.838),'朵莲寺',0,z+4.777,3.935,1.382,'board','gold')
    with section_at('山门红瓦与脊饰',0,-.358):
        hip(21.714,11.296,z+5.871,2.124,15.096,4.136,.83,1.071)

def hall():
    f=Facade(0,0);z=1.713
    segment('大殿 · 石阶与莲花须弥座')
    for a,w,d,h,m in [(-.411,37.551,25.399,1.931,'granite'),(.502,37.957,25.632,.389,'marble'),(.876,37.379,25.221,.566,'lightstone'),(1.228,37.627,25.476,.221,'granite'),(1.507,38.032,25.755,.413,'lightstone')]:
        f.block(0,0,a,w,d,h,m)
    for j in range(9):
        f.block(0,13.031+.38*j,1.449-.173*j,13.719,.399,.399,'marble')
    for s in [-1,1]:
        for k in range(2):
            x=s*(6.931+k*.261)
            f.beam((x,12.772,1.887+.191*k),(x,16.527,.442+.174*k),.257,'stone')
        for j in range(4):
            x=s*(8.778+j*2.847)
            g=Facade(0,12.732)
            g.block(x,.146,2.062,2.742,.303,.801,'granite')
            g.block(x,.146,2.533,2.781,.352,.149,'lightstone')
            if art.mid:
                rosace(g,x,.319,2.064,.329,'marble')
                g.block(x+s*1.311,.122,2.178,.318,.337,1.228,'lightstone')
    segment('七间长面 · 殿门与柱联')
    f.block(0,0,z+3.317,30.508,18.116,6.696,'saffron')
    f.block(0,0,z+.517,30.659,18.227,1.061,'granite')
    for j in range(4):
        side=j%2
        a=j*pi/2
        w,d=(18.12,30.562) if side else (30.562,18.12)
        n=5 if side else 7
        g=Facade(a,d*.5+.087)
        for i in range(n):
            x=(i+.5-n*.5)*w/n
            if j==0 and abs(x)<5:
                art.lattice(g,x,z+2.835,w/n-.267,5.227,6)
            else:
                g.block(x,.067,z+3.21,w/n-.684,.186,4.01,'brick')
                art.lattice(Facade(a,d*.5+.293),x,z+3.407,w/n-1.127,2.852,4)
        g=Facade(a,d*.5+2.428)
        for k in range(n+1):
            x=(w+3.423)*(k/n-.5)
            art.column(g(x,0,z),6.139,.231,True)
            if art.mid:
                art.bracket(g,x,z+5.941,.887)
                for s in [-1,1]:
                    if k==0 and s<0 or k==n and s>0:continue
                    sparrow(g,x,z+5.392,s)
            if k<n and j==0 and k!=3:art.lantern(g,x+2.424,z+5.381,1.209)
        g.block(0,0,z+5.728,w+4.325,.486,.557,'timber')
        art.frieze(g,w+3.687,z+5.754,.258)
    for s in [-1,1]:
        f.block(2.434*s,11.806,z+3.145,.472,.188,4.426,'basalt')
        art.lettering(f,'阅世休嫌眼孔小' if s>0 else '容从须放肚皮宽',2.434*s,11.931,z+3.159,.361,4.062,'cream',True)
    segment('重檐、交接檩和上层槅窗')
    hip(38.214,26.462,8.271,2.376,29.468,17.929,.961,0)
    box((0,0,11.126),(29.828,18.316,1.663),'red')
    for j in range(4):
        g=Facade(j*pi/2,14.948 if j%2 else 9.176)
        w=18.218 if j%2 else 29.687
        g.block(0,.076,11.207,w,.127,1.023,'deep')
        if art.mid:
            n=round(w/.383)
            for i in range(n):g.block(w*((i+.5)/n-.5),.144,11.21,.086,.228,1.114,'timber')
            for i in range(7):art.bracket(g,(i-3)*w/7,11.352,.606)
    hip(32.54,21.112,12.011,2.711,22.275,9.153,1.193,1.414)
    place_plan('duolian-hall',[[0,0,38.041,25.802,0,12.237],[0,14.667,14.107,3.857,0,1.476]],[])

def tea():
    segment('奉茶亭 · 条石座面与梁架')
    f=Facade(0,0);parts=[];z=.292
    f.block(0,0,-.191,7.641,5.452,.846,'granite')
    f.block(0,0,.214,7.735,5.617,.158,'lightstone')
    for s in [-1,1]:
        f.block(3.091*s,0,.686,.46,3.931,.173,'stone')
        parts.append([3.091*s,0,.529,4.021,0,.776])
        for k in [-1,1]:
            f.block(3.091*s,k*1.53,.476,.328,.281,.415,'grey')
            x=s*3.293;v=2.267*k
            art.column(f(x,v,z),3.391,.141,True,True)
            parts.append([x,v,.38,.401,0,3.92])
            if art.mid:art.bracket(Facade(0 if k>0 else pi,2.268),x*k,z+3.187,.48)
        f.block(s*3.293,0,3.514,.173,4.933,.238,'timber')
        f.block(0,s*2.263,3.583,7.342,.182,.328,'wood')
        f.block(s*3.294,2.457,1.894,.279,.127,2.571,'diabase')
        art.lettering(f,'行路艰难受尽许多暑气' if s>0 else '佛门方便饮他些少清茶',s*3.294,2.53,1.894,.209,2.364,'marble',True)
    art.plaque(Facade(0,2.476),'奉茶亭',0,3.293,2.362,.726,'board','cream')
    with section_at('亭檐 · 筒瓦与四脊',0,0):
        hip(8.038,6.312,3.824,1.162,4.156,1.493,.516,.449)
    segment('保温茶桶、龙头与搪瓷茶杯')
    v=-.874
    f.block(0,v,1.133,3.682,.866,.131,'granite')
    parts.append([0,v,3.671,.869,0,1.226])
    for x in (-1.446,0,1.446):f.block(x,v,.716,.168,.714,.854,'lightstone')
    x=-.826
    lathe(x,-v,[(1.197,.336),(1.248,.372),(1.306,.372),(1.329,.356),(2.023,.356),(2.047,.392),(2.118,.373),(2.162,.141)],'steel',28 if art.high else 12)
    lathe(x,-v,[(1.332,.363),(1.846,.363)],'burnt',25 if art.mid else 9)
    art.lettering(f,'茶',x,v+.372,1.655,.263,.203,'cream')
    lathe(x,-v,[(2.152,.067),(2.249,.064)],'shade',9)
    if art.mid:
        f.line((x,v+.322,1.343),(x,v+.532,1.343),.039,'kettle',8)
        f.line((x,v+.505,1.343),(x,v+.505,1.263),.035,'kettle',8)
        f.line((x,v+.468,1.368),(x,v+.548,1.419),.029,'red')
        for s in [-1,1]:f.block(x+.37*s,v,1.859,.152,.137,.082,'shade')
        f.block(.629,v,1.234,1.467,.685,.072,'kettle')
        for i in range(6):
            x=.175+(i%3)*.394;y=-v+.127*(1 if i<3 else -1)
            lathe(x,y,[(1.264,.069),(1.416,.08),(1.431,.08),(1.431,.064),(1.298,.059)],'gloss',15)
            lathe(x,y,[(1.417,.084),(1.434,.084)],'blue',14,caps=False)
            lathe(x,y,[(1.364,.07),(1.372,.07)],'water',14)
            for j in range(7):
                def handle(k):return V((x+.068+.074*sin(pi*k/7),y,1.343+.049*cos(pi*k/7)))
                tube(handle(j),handle(j+1),.012,'gloss',6)
        f.block(1.518,v,1.427,.556,.066,.431,'marble')
        art.lettering(f,'免费',1.518,v+.042,1.438,.479,.217,'red')
    segment('亭边树荫')
    x=-4.781;v=-1.093
    f.line((x,v,-.768),(x+.143,v,4.241),.366,'bark',9,.246)
    parts.append([x,v,.652,.682,0,6.455])
    for j in range(8 if art.mid else 4):
        a=j*2.407;dx=2.31*cos(a);dv=1.957*sin(a);h=6.493+.863*sin(a*2)
        f.line((x+.085,v,2.441+j*.244),(x+dx,v+dv,h),.163,'bark',6,.063)
        f.ball(x+dx,v+dv,h,2.247,1.927,1.691,'leaf' if j%3 else 'green',10,6)
        if art.high:
            for k in range(12):
                f.ball(x+dx+rng.uniform(-1.387,1.387),v+dv+rng.uniform(-1.218,1.218),h+rng.uniform(-.912,1.323),.936,.873,.769,'leaf' if k%3 else 'green',7,4)
    place_plan('duolian-tea',parts,[[0,0,8.07,6.33,0,4.799]],[[0,-2.823,2.812,7.723,z,z],[0,2.809,3.426,7.47,z,-.079]])
