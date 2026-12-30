"""Qingjing Mosque. Local +depth faces the surveyed edge (footage 12).
Use geometry for the vaults and leave the original navigation mask in place."""
from craft import *
import ornament as art
from ornament import lettering,lattice,bracket,column
from halls import gable

def qingjing(name,level):
    art.palette(level)
    for k,c in [('basalt','656760'),('shadow','353935'),('slate','777b73'),('greenstone','84867c'),('cloud','b0aa9e'),('marble','cac3b6'),('dust','948977'),('warm','aa9a8c'),('joint','4a4d49'),('teal','495e57'),('green','235749'),('umber','452c28'),('glass','273731'),('ivory','d9d3c8'),('copper','655d48'),('terracotta','714a41')]:
        material(k,c,.81 if k!='glass' else .35)
    if name=='qingjing-gate':gate();return '清净寺门楼与望月台'
    if name=='qingjing-mingshan':mingshan();return '清净寺明善堂'
    if name=='qingjing-prayer':prayer();return '清净寺新礼拜堂'
    raise ValueError(name)

def arch(f,x,width,sill,spring,crest,top,half,depth,band,border='cloud',wall='slate',shade='basalt',recess=False):
    # A pointed two-centred vault with a distinct intrados. Spring and crest
    # heights are shared by the ashlar and the radial voussoirs.
    n=18 if art.high else 9 if art.mid else 4
    def halfarch(j,k):
        pts=[]
        for i in range(n+1):
            t=i/n
            u=j*(width*.5+k)*(1-t*t)
            h=spring+(crest-spring+k)*t*(1.145-.145*t)
            pts.append((x+u,h))
        return pts
    def arc(k):return halfarch(-1,k)+halfarch(1,k)[-2::-1]
    def ring(k):return [(x-width*.5-k,sill)]+arc(k)+[(x+width*.5+k,sill)]
    def curve(k,v):return [f(u,v,z) for u,z in ring(k)]
    a=curve(0,0);b=curve(0,-depth)
    panel([a,b],shade,True)
    c=curve(band,0)
    panel([a,c],border)
    crown=arc(band)
    panel([[f(u,0,z) for u,z in crown],[f(u,0,top) for u,z in crown]],wall)
    if recess:
        inner=arc(0)
        panel([[f(u,-depth,sill) for u,z in inner],[f(u,-depth,z) for u,z in inner]],'shadow')
    for j in [-1,1]:
        w=half-band-width*.5
        f.block(x+j*(half-.5*w),-.5*depth,(sill+top)*.5,w,depth,top-sill,wall)
        f.block(x+j*(width+band)*.5,-depth*.5,(spring+sill)*.5,band,depth,spring-sill,border)
    if not art.mid:return
    for offset,v,r,col in [(0,.018,.033,border),(band,.024,.036,shade)]:
        path=curve(offset,v)
        for p,q in zip(path,path[1:]):tube(p,q,r,col,6,caps=False)
    if art.high:
        inner=curve(.012,.011)
        outer=curve(band-.014,.011)
        for k in range(1,len(inner)-1):
            tube(inner[k],outer[k],.009,shade,4)
            tube(a[k],b[k],.012,'joint',4)
        for i in range(1,6):
            path=curve(.003,-i*depth/6)
            for p,q in zip(path,path[1:]):tube(p,q,.013,'joint',4,caps=False)

def stoneface(f,x,w,v,bottom,top,course,colors):
    if not art.mid:return
    rows=max(1,round((top-bottom)/course))
    t=(top-bottom)/rows
    for k in range(rows):
        left=x-w*.5
        while left<x+w*.5-.061:
            length=rng.uniform(2.24,3.979)*course
            if not art.high:length*=2.4
            if left+length+.287>x+w*.5:length=x+w*.5-left
            f.block(left+length*.5,v+.016,bottom+(k+.5)*t,length-.017,rng.uniform(.042,.068),t-.015,rng.choice(colors))
            left+=length

def parapet(f,w):
    f.block(0,0,10.545,w,.587,.219,'basalt')
    f.block(0,0,10.775,w+.169,.796,.164,'cloud')
    f.block(0,0,11.077,w,.458,.559,'slate')
    n=round(w/1.285)
    for i in range(n):
        u=w*((i+.5)/n-.5)
        f.block(u,0,11.781,.824,.497,.902,'slate')
        if art.mid:
            f.block(u,0,12.243,.904,.559,.114,'cloud')
            f.block(u,.251,11.788,.577,.034,.555,'shadow')
            f.block(u,.273,11.788,.457,.037,.421,'greenstone')
            f.block(u,.291,11.788,.298,.022,.29,'joint')
            f.block(u,.311,11.788,.182,.026,.172,'slate')
        if art.high:
            for j in [-1,1]:f.block(u+j*.364,.237,11.798,.056,.101,.775,'cloud')
            f.block(u,.273,11.396,.773,.051,.046,'basalt')

def gate():
    stones=['stone','basalt','slate','greenstone','slate','grey']
    segment('通廊 · 花岗岩与辉绿岩墙体')
    box((0,0,.062),(7.196,12.693,.147),'grey')
    box((0,0,10.286),(7.195,12.602,.457),'slate')
    for j in [-1,1]:
        f=Facade(j*pi/2,3.566)
        f.block(0,-.631,5.193,12.638,1.304,10.403,'slate')
        f.block(0,-.022,.242,12.661,.176,.451,'stone')
        stoneface(f,0,12.6,.028,.461,10.426,.347,stones)
        parapet(f,12.798)
    for j,(a,r,w,top,dep) in enumerate([(0,6.329,3.8,10.,2.872),(0,3.46,3.37,8.761,3.46),(pi,6.325,3.574,8.522,2.845),(pi,3.482,3.18,7.98,3.482)]):
        segment(['涂门街首拱','内券拱','望月台北拱','内院券拱'][j])
        f=Facade(a,r)
        rise=w*.692
        arch(f,0,w,.112,top-rise,top,10.47,3.59,dep,.234,'cloud','basalt','slate',j%2==1)
        if j%2==1:
            f.block(0,-.036,(top+10.425)*.5,5.779,.063,10.437-top,'slate')
        if not art.mid:continue
        for side in [-1,1]:
            outer=w/2+.268
            x=(outer+3.581)*.5*side
            stoneface(f,x,3.577-outer,0,.067,10.422,.339,stones)
            f.block(x,.049,.315,3.598-outer,.137,.369,'dust')
            if j%2==0:
                f.block(side*2.793,.076,2.001,.781,.102,1.356,'cloud')
                f.block(side*2.793,.133,2.001,.658,.051,1.222,'shadow')
                if j==0 and side==1:lettering(f,'清净寺',2.793,.167,2.013,.317,1.127,'cream',True)
                elif j==2:lettering(f,'月' if side<0 else '台',side*2.793,.167,2.013,.56,.69,'cream')
            if j%2==1:
                f.block(side*w*.407,-.266,2.124,w*.173,.174,4.026,'umber')
                for k in range(4):
                    u=side*(.337+k*.042)*w
                    f.block(u,-.162,2.124,.046,.061,3.979,'timber')
                    for z in [1.24,2.877]:f.ball(u,-.121,z,.039,.022,.039,'bronze')
        if j%2==0:stoneface(f,0,w+.431,.018,top+.268,10.419,.331,stones)
    segment('望月台 · 四周回纹垛')
    for a in [0,pi]:parapet(Facade(a,6.221),7.286)
    if art.mid:
        for i in range(-3,4):
            for k in range(-5,6):
                box((i*.906,k*1.034,10.531),(.895,1.026,.078),'grey' if (i+k)%3 else 'cloud')

def mingshan():
    # The survey is an L. Keep the front hall's east-facing 9.68 m edge,
    # then widen around the return only beyond the inside corner.
    segment('明善堂 · 曲尺形院墙')
    ring=[(-6.688,-10.822),(-6.032,11.002),(3.644,11.002),(2.809,.904),(6.381,.585),(5.458,-11.272)]
    for k,((x,z),(u,v)) in enumerate(zip(ring,ring[1:]+ring[:1])):
        if k==1:continue
        a=atan2(z-v,u-x);w=math.hypot(u-x,v-z)
        f=Facade(a,-.115,0,(x+u)*.5,-(z+v)*.5)
        h=4.701 if k in [0,2] else 4.573
        f.block(0,0,h/2,w+.099,.26,h,'terracotta')
        f.block(0,.02,.511,w+.12,.324,1.051,'stone')
        f.block(0,.124,h-.312,w+.12,.181,.318,'cream')
        if art.mid:
            stoneface(f,0,w,.127,1.02,h-.521,.232,['terracotta','timber','roof','wall','terracotta'])
            n=round(w/3.97)
            for i in range(n):
                x=(i+.5-n/2)*w/n
                f.block(x,.204,2.808,1.361,.237,1.541,'stone')
                f.block(x,.35,2.806,1.219,.097,1.394,'ink')
                for k in [-2,-1,0,1,2]:f.block(x+k*.219,.411,2.802,.052,.075,1.403,'wood')
    segment('明善堂 · 三开间与木隔扇')
    f=Facade(0,11.002,0,-1.194)
    f.block(0,-4.94,.213,9.6,9.935,.453,'stone')
    f.block(0,-2.865,2.53,9.401,.259,4.593,'umber')
    f.block(0,-1.332,4.559,9.624,2.991,.177,'wood')
    f.block(0,-2.708,2.191,3.74,.116,3.514,'ink')
    for k in range(3):f.block(0,.666-k*.21,.081+k*.119,3.872-.125*k,.392,.161,'grey' if k==1 else 'stone')
    f.block(0,0,4.205,9.66,.329,.369,'wood')
    if art.mid:
        for i in (-1,1):
            lattice(f,i*3.456,2.196,2.493,3.555,4)
            f.block(i*3.316,.301,.542,2.663,.122,.202,'stone')
            for x in (2.13,4.691):
                column(f(i*x,.169,.346),3.928,.14,True,True)
                f.block(i*x,.172,4.463,.358,.482,.352,'timber')
                f.beam((i*x,.118,3.653),(i*(x-.43),.118,4.18),.095,'timber')
            for k in range(3):f.block(i*(1.715+k*.118),-1.245,2.13,.11,2.222,3.463,'wood')
        f.block(0,.234,4.054,2.431,.154,.527,'umber')
        lettering(f,'明善堂',0,.314,4.067,1.564,.421,'cream')
    with section_at('明善堂前厅',-1.311,-5.893):
        box((0,0,4.547),(9.891,10.32,.421),'wood')
        gable(10.262,11.537,4.829,1.768,.603,False)
    with section_at('内院后厅',-.177,5.293):
        box((0,0,4.476),(12.027,11.651,.321),'timber')
        gable(12.821,12.382,4.753,1.779,.365,False)
    for g in sections.values():
        if 'roof' in g.paint:g.paint[:]=['terracotta' if m=='roof' else m for m in g.paint]

def prayer():
    mid,high=art.mid,art.high
    segment('新礼拜堂 · 石砌厅身')
    box((0,1.486,3.462),(17.776,19.551,6.924),'slate')
    box((0,0,.051),(17.926,22.579,.175),'cloud')
    box((0,0,6.789),(17.918,22.555,.546),'greenstone')
    for i in range(4):
        w=22.538 if i%2 else 17.927
        f=Facade(i*pi/2,8.891 if i%2 else 11.262)
        for z,h,d,mat in [(6.143,.121,.247,'cloud'),(6.47,.522,.382,'teal'),(6.809,.161,.585,'marble'),(6.986,.171,.435,'stone'),(7.198,.32,.287,'slate'),(7.394,.079,.366,'cloud')]:
            f.block(0,0,z,w+.109,d,h,mat)
        if mid:
            n=round(w/.584)
            for k in range(n):
                u=(k+.5-n*.5)*w/n
                f.block(u,.204,6.464,.236,.062,.221,'slate')
                if high:
                    for j in [-1,1]:f.beam((u-j*.126,.243,6.344),(u+j*.126,.243,6.59),.037,'marble')
            if i==0:continue
            stoneface(f,-1.473 if i==1 else 1.473 if i==3 else 0,w-2.995 if i%2 else w,0,.167,6.069,.518,['greenstone','slate','slate','grey'])
            for k in range(4):
                u=(k-1.5)*4.119+(-1.463 if i==1 else 1.463 if i==3 else 0)
                f.block(u,.112,2.917,2.599,.197,3.847,'cloud')
                f.block(u,.237,2.921,2.397,.122,3.626,'green')
                for j in [-1,1]:
                    f.block(u+j*.576,.318,2.987,1.054,.085,3.302,'glass')
                    if high:
                        for x in (-.255,0,.255):f.block(u+j*.576+x,.389,2.971,.035,.059,3.264,'green')
                        for z in range(5):f.block(u+j*.576,.379,1.652+.651*z,1.061,.043,.042,'teal')
                f.block(u,.232,.929,2.763,.695,.127,'marble')
                f.block(u,.224,4.899,2.752,.428,.164,'ivory')
    segment('朝南前坪 · 五道尖拱与六柱')
    f=Facade(0,11.201)
    bay=3.163
    f.block(0,.063,.173,17.864,.818,.182,'marble')
    for j in [-1,1]:
        f.block(j*8.368,-1.43,3.194,1.074,2.961,6.411,'slate')
        stoneface(f,j*8.372,1.053,.063,.284,6.153,.459,['slate','grey','greenstone'])
    for i in range(5):
        u=(i-2)*bay
        arch(f,u,2.845,.248,3.738,5.557,6.606,bay*.5,1.083,.132,'cloud','slate','slate')
        f.block(u,-2.81,2.189,2.799,.229,4.123,'green')
        for j in [-1,1]:
            f.block(u+.633*j,-2.651,2.128,1.136,.134,3.563,'glass')
            if mid:
                for k in range(5):f.block(u+.633*j,-2.568,.927+.563*k,1.141,.041,.051,'teal')
                f.block(u+j*.217,-2.493,1.594,.073,.174,.618,'bronze')
    for j in range(6):
        x=(j-2.5)*bay
        lathe(x,-11.298,[(.244,.351),(.592,.328),(.707,.25),(.781,.211),(3.522,.184),(3.653,.239),(3.708,.288),(3.804,.319),(3.869,.381)],'marble',22 if high else 10)
        if mid:
            for z,r in [(.573,.341),(.681,.306),(3.59,.231),(3.794,.327)]:lathe(x,-11.298,[(z,r),(z+.033,r)],'cloud',16)
            for i in range(12 if high else 6):
                a=i*pi/(6 if high else 3)
                oval((x+.288*cos(a),-11.298+.288*sin(a),3.739),(.064,.072,.099),'ivory',6,3)
    segment('中央圆顶 · 鼓座与放射肋')
    sides=56 if high else 28 if mid else 12
    lathe(0,1.484,[(7.022,4.427),(7.222,4.527),(7.32,4.26),(8.166,4.216),(8.279,4.344),(8.371,4.202)],'slate',sides)
    def dome(a):return (8.337+3.477*sin(a),4.179*cos(a))
    steps=14 if high else 8 if mid else 5
    rows=[dome(i*1.549/steps) for i in range(steps+1)]
    lathe(0,1.484,rows,'teal',sides)
    lathe(0,1.484,[(11.783,.283),(11.943,.179),(12.06,.061),(12.598,.029)],'bronze',12)
    if mid:
        for i in range(24):
            f=Facade(tau*i/24,0,0,0,1.484)
            f.block(0,4.19,7.731,.416,.134,.567,'glass')
            for (z,r),(h,d) in zip(rows,rows[1:]):
                f.line((0,r,z),(0,d,h),.041,'greenstone',5)
    for j in [-1,1]:
        segment(('东' if j==1 else '西')+'端 · 八角小尖塔')
        x=j*7.73;y=-9.793
        lathe(x,y,[(6.978,.839),(7.316,.87),(7.421,.72),(8.578,.634),(8.721,.756),(8.791,.766)],'slate',8)
        lathe(x,y,[(8.772,.784),(9.727,.071),(10.093,.026)],'teal',8)
        if mid:
            for i in range(8):
                f=Facade(i*pi/4,.631,0,x,y)
                f.block(0,.017,8.01,.287,.084,.794,'shadow')
                f.block(0,.073,8.436,.354,.091,.077,'cloud')
            for h in [7.449,8.581]:lathe(x,y,[(h,.733),(h+.076,.77)],'marble',8)
