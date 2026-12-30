"""Shishi pedestrian precinct, at the Jiu'er Road end.
Local +v points to the road. All cross-street spans clear its centreline."""
from craft import *
import ornament as art
from shisun import palette,pave
from harbours import place_plan
from bagua import pillar,balcony,clock_dials
from chapels import arch_open,incline
from oldtown import arch_band
from xiyue import steps

def landmark(key,level):
    palette(level)
    for name,c in [('lightstone','d4cab8'),('marble','e9e4d4'),('shell','f3eddd'),('basalt','3b4448'),('tarmac','657075'),('sandstone','bda687'),('cobalt','256364'),('navy','1d3a4f'),('eaves','477766'),('steelcase','76888a'),('ice','c3dcd5'),('tilewarm','d67946'),('olive','6c7336'),('stem','74634a'),('thatch','a99b79'),('frond','4f784c'),('sunleaf','869c50')]:
        material(name,c,.472 if name=='steelcase' else .805,.251 if name=='steelcase' else .019)
    if key=='arch':gateway();return '石狮市步行街南入口'
    return centre(key)

def gateway():
    f=Facade(0,0)
    parts=[];heads=[]
    segment('九二路端 · 双肢柱墩及弧形门楣')
    for t in [-1,1]:
        x=11.364*t
        for y,w,d,h,m in [(-.381,2.938,3.113,1.422,'rock'),(.417,2.747,2.931,.222,'bluegrey'),(1.412,2.277,2.189,1.832,'taupe'),(2.402,2.517,2.516,.167,'salt'),(4.443,1.133,1.763,4.156,'steelcase'),(6.39,2.37,2.388,.389,'shell')]:
            f.block(x,0,y,w,d,h,m)
        for j in [-1,1]:
            for k in [-1,1]:
                f.line((x+j*.714,.752*k,2.456),(x+j*.742,.752*k,6.249),.233,'marble',12)
                if art.mid:
                    for z in [2.537,2.82,5.697,6.027]:
                        f.line((x+j*.72,k*.752,z),(x+j*.726,k*.752,z+.124),.278,'sandstone',10)
            f.block(x,1.071*j,1.431,1.993,.115,1.361,'slate')
            f.block(x,1.143*j,1.424,1.857,.036,1.169,'basalt')
            f.line((x,.891*j,2.746),(x,.9*j,5.964),.117,'opal',7)
        parts.append([x,0,2.911,3.128,0,6.678])
    n=42 if art.high else 24 if art.mid else 14
    def y(x):return 10.472-.02643*x*x
    def row(v,offset):
        return [f(x,v,y(x)+offset) for x in [(i/n-.5)*24.86 for i in range(n+1)]]
    for t in [-1,1]:
        panel([row(t*1.114,-1.273),row(t*1.114,1.183)],'shell',t<0)
        panel([row(t*1.173,-.909),row(t*1.173,.913)],'lightstone',t<0)
        for offset,r,m in [(-1.289,.16,'steelcase'),(-1.027,.104,'gold'),(.991,.092,'gold'),(1.22,.213,'steelcase')]:
            p=row(t*1.184,offset)
            for a,b in zip(p,p[1:]):tube(a,b,r,m,9)
        x=12.429*t
        f.block(x,0,y(x),.187,2.437,2.554,'steelcase')
        g=Facade(pi if t<0 else 0,1.212)
        for i,c in enumerate('石狮市步行街'):
            x=(i-2.5)*2.68
            art.lettering(g,c,x+.027,0,y(x)-.057,1.93,1.726,'cedar')
            art.lettering(g,c,x,.047,y(x),1.895,1.706,'carmine')
        for k in [-1,1]:
            for i in range(3):
                x=k*(8.877+i*.819)
                g.ball(x,.033,y(x),.173,.079,.182,'oldgold',8,5)
    panel([row(1.134,1.172),row(-1.134,1.172)],'steelcase')
    panel([row(1.114,-1.251),row(-1.114,-1.251)],'navy',True)
    if art.mid:
        segment('双层钢管拱与连杆、嵌灯')
        for i in range(-13,14):
            x=i*.883
            f.line((x,-1.123,y(x)-1.269),(x,1.127,y(x)-1.269),.089,'steelcase')
            if i%2:f.ball(x,0,y(x)-1.337,.183,.176,.076,'opal',8,4)
            if i<13:f.line((x,-1.15,y(x)-1.272),(x+.883,1.132,y(x+.883)-1.276),.042,'mould')
    for j in range(-4,5):
        x=j*2.782
        heads.append([x,0,2.859,2.479,0,y(x)+.784])
    place_plan('xinhu-arch',parts,heads)

plaza=[4230.894,19845.535]

def centre(key):
    if key=='dial':high_tower();return '九二路步行街广场钟楼'
    return square(key)

def high_tower():
    segment('广场报时塔 · 四角石墩与空心门廊')
    z=.387;f=Facade(0,0)
    parts=[];walks=[[0,-3.821,3.829,7.647,z,z]]
    pave(f,7.623,7.624,0,z)
    for i in range(4):
        g=Facade(i*pi*.5,0)
        s=-1 if i==2 else 1
        target=[.119,.108,-.117,-.11][i]
        steps(g,0,5.614,3.809,4.978,z,target,3)
        if i%2==0:
            walks.append([0,3.8,4.993,5.619,z,target] if s==1 else [0,-4.991,-3.79,5.621,target,z])
        else:
            for j in range(6):
                x=(3.789+.2*(j+.5))*(1 if i==1 else -1)
                q=z+(target-z)*(j+.5)/6
                walks.append([x,-2.82,2.82,.236,q,q])
        for v,m in [(2.481,'marble'),(2.364,'sandstone')]:
            if m=='marble':arch_open(g,0,v,3.417,3.784,1.471,5.442,.708,m)
            else:arch_band(g,0,v+.286,3.417,3.769,1.518,.114,m,24)
        g.block(0,2.63,4.982,.373,.352,.496,'lightstone')
        for t in [-1,1]:
            g.block(t*2.198,2.542,2.077,.493,.232,2.563,'shell')
            g.block(t*2.202,2.669,2.258,.149,.081,1.922,'steelcase')
        g.block(0,2.484,5.412,5.562,.434,.197,'steelcase')
        if art.mid:
            for u in [-1.644,-.814,0,.814,1.644]:
                g.ball(u,2.759,5.415,.104,.073,.048,'opal')
    for t in [-1,1]:
        for k in [-1,1]:
            x=2.211*t;v=2.211*k
            pillar(f,x,v,z,5.526,.416)
            parts.append([x,v,1.067,1.069,0,5.55])
    segment('塔身 · 四列壁柱、透光百叶与两道挑台')
    for h,w,d,m in [(5.586,5.792,.248,'shell'),(5.846,6.14,.308,'steelcase'),(6.066,6.441,.154,'marble'),(8.756,4.424,5.307,'sandstone'),(11.377,5.633,.264,'shell'),(11.654,5.394,.319,'steelcase'),(11.824,4.986,.127,'marble'),(13.738,4.452,3.756,'ivory'),(15.635,4.746,.213,'lightstone'),(15.829,5.082,.227,'shell'),(16.007,5.304,.144,'steelcase')]:
        f.block(0,0,h,w,w,d,m)
    for t in [-1,1]:
        for k in [-1,1]:
            x=2.218*t;v=2.218*k
            pillar(f,x,v,6.136,11.249,.285)
            f.block(t*1.981,k*1.986,13.707,.754,.756,3.812,'marble')
    for j in range(4):
        g=Facade(j*pi*.5,0)
        balcony(Facade(j*pi*.5,2.989),6.022,6.117)
        g.block(0,2.269,8.811,3.162,.174,4.889,'navy')
        arch_band(g,0,2.427,9.577,2.682,1.094,.161,'shell')
        for k in [-1,1]:
            g.block(k*1.414,2.473,8.263,.151,.199,2.781,'shell')
            if art.mid:g.block(k*1.817,2.278,8.683,.126,.178,4.885,'lightstone')
        for k in range(11):
            x=(k-5)*.218
            a=1.152*sqrt(1-(x/1.312)**2)
            g.block(x,2.438,8.297+a*.5,.117,.125,2.681+a,'ice' if k%2 else 'eaves')
        g.block(0,2.468,7.037,3.211,.337,.193,'marble')
        if art.mid:
            g.block(0,2.686,8.603,1.906,.132,.631,'navy')
            art.lettering(g,'2005',0,2.793,8.611,1.617,.414,'gold')
        for k in [-1,1]:
            for t in [-1,1]:
                g.ball(t*1.62,2.286,13.714+k*1.448,.167,.18,.17,'bronze',9,4)
    clock_dials(2.253,13.724,1.719)
    segment('塔顶 · 折线金属檐、四瓣尖顶与顶珠')
    for j in range(4):
        g=Facade(j*pi*.5,0)
        panel([[g(u*w,w,y) for u in [-1,1]] for w,y in [(2.863,16.077),(1.687,16.932),(.394,19.219)]],'eaves')
        for k in range(9):
            u=k/4-1
            g.line((u*2.86,2.86,16.071),(u*1.678,1.678,16.931),.044,'cobalt',6)
            g.line((u*1.678,1.678,16.931),(u*.394,.394,19.216),.049,'steelcase',6)
        g.block(0,2.834,16.109,5.863,.14,.143,'bronze')
    lathe(0,0,[(19.199,.614),(19.358,.55),(19.581,.281),(19.689,.217),(19.869,.316),(20.124,.184),(20.897,.019)],'oldgold',14)
    place_plan('xinhu-dial',parts,[[0,0,5.678,5.673,0,5.683],[0,0,4.517,4.516,0,15.872]],walks,plaza)

def square(key):
    if key=='pool':pool();return '石狮步行街圆形水体广场'
    return arcade(key)

def pool():
    material('surface','407c82',.257,.214)
    material('ripples','76b2ac',.214,.101)
    z=.611
    segment('圆形水景 · 花岗岩步边和两环拼石')
    n=64 if art.high else 32 if art.mid else 18
    parts=[]
    def grade(a,r):return .043+.021*r*cos(a)+.019*r*sin(a)
    def pt(a,r,off=0):return V((r*cos(a),-r*sin(a),grade(a,r)+off))
    def ring(radius,h):
        return [V((radius*cos(tau*j/n),-radius*sin(tau*j/n),h)) for j in range(n+1)]
    for r,b,c in [(6.8,7.326,'bluegrey'),(7.323,8.973,'sandstone'),(8.972,9.226,'bluegrey'),(9.225,10.216,'lightstone'),(10.214,10.436,'taupe')]:
        for j in range(n):
            material_name=c if j%2 or b-r<1 else 'stone'
            panel([[pt(tau*k/n,v,.029) for v in [r,b]] for k in [j,j+1]],material_name,True)
    panel([[pt(tau*j/n,10.432,y) for j in range(n+1)] for y in [-.228,.027]],'taupe',True)
    if art.mid:
        for j in range(24):
            a=tau*j/24
            tube(pt(a,7.341,.036),pt(a,8.959,.036),.024,'lightstone',5)
    lathe(0,0,[(-.393,6.895),(.278,6.889),(.478,7.054),(.539,7.049)],'bluegrey',n)
    lathe(0,0,[(.536,7.142),(.679,7.142),(.726,7.013),(.732,6.638),(.711,6.58),(.562,6.579)],'salt',n,0,False)
    lathe(0,0,[(.582,6.603),(z,6.603)],'surface',n)
    for j in range(16):
        a=tau*j/16
        parts.append([6.867*cos(a),6.867*sin(a),.59,2.786,a,.756])
        if art.mid:
            g=Facade(a,6.884)
            g.block(0,0,.731,.024,.483,.017,'mould')
            g.ball(.624,0,.736,.071,.113,.034,'opal')
    segment('喷泉 · 双层叠水盘和环形出水口')
    lathe(0,0,[(z,1.62),(.819,1.619),(.9,1.296),(1.121,1.252),(1.212,1.111),(1.26,.72),(1.592,.613),(1.844,.537),(2.041,.734),(2.203,1.319),(2.292,1.672),(2.441,1.682),(2.46,1.533)],'stone',32 if art.mid else 12)
    lathe(0,0,[(2.462,1.544),(2.501,1.559)],'surface',32)
    for j in range(12):
        a=j*tau/12;g=Facade(a,0)
        g.line((0,4.971,z),(0,4.943,.788),.093,'bronze')
        if art.mid:
            def jet(k):
                return g(0,4.991-3.616*k,z+.18+k*(1-k)*4*2.386-.16*k)
            count=14 if art.high else 8
            for i in range(count):
                tube(jet(i/count),jet((i+1)/count),.038,'ice' if j%2 else 'ripples',6)
            g.line((0,1.601,2.452),(0,1.793,z+.039),.056,'ripples',6,.124)
            for i in range(7):
                g.ball(.144*sin(3*i),1.837+.16*cos(2*i),z+.108+.088*sin(i),.081,.069,.086,'ice',6,4)
    for k in [1.864,2.319,3.499,4.84,5.207]:
        panel([ring(k,z+.007),ring(k+.047,z+.009)],'ripples')
    lathe(0,0,[(2.449,.491),(2.66,.449),(2.828,.226),(3.416,.138),(3.591,.076)],'bronze',16)
    f=Facade(0,0)
    f.ball(0,0,3.732,.321,.32,.32,'oldgold',16,8)
    place_plan('xinhu-pool',parts,[[0,0,3.18,3.18,0,2.443]])

def arcade(key):
    if key=='grove':grove();return '石狮步行街棕榈绿廊'
    raise ValueError(key)

def grove():
    from zuchang import palm
    f=Facade(0,0);parts=[];heads=[]
    segment('绿廊 · 临街棕榈、弧形花池和坐凳')
    def h(x,v):return .018+.024*x+.0236*v
    for i in range(5):
        v=(i-2)*7.866
        x=-2.359
        y=h(x,v)
        lathe(x,-v,[(y-.483,1.576),(y+.381,1.582),(y+.404,1.719),(y+.551,1.722),(y+.577,1.431)],'stone',18)
        lathe(x,-v,[(y+.548,1.442),(y+.591,1.462)],'olive',18)
        palm(x,v,y+.591,5.517+.55*cos(i*2.47),i+4)
        parts.append([x,v,3.273,3.244,0,y+.712])
        for j in range(9):
            a=tau*j/9
            f.ball(x+.973*cos(a),v+sin(a),y+.623,.462,.486,.341,'sunleaf' if j%3==0 else 'frond',8,4)
            if art.high:
                for k in range(4):
                    u=x+1.114*cos(a+.167*k)
                    w=v+1.139*sin(a+.167*k)
                    f.ball(u,w,y+.864,.084,.081,.08,'tilewarm' if i%2 else 'marble')
        if i<4:
            u=v+3.929
            for k in [-1,1]:
                f.block(x,u+k*1.31,h(x,u)+.116,.634,.162,.716,'steelcase')
            for j in range(5):
                f.block(x+(j-2)*.123,u,h(x,u)+.509,.106,3.281,.071,'cedar')
                f.block(x-.371,u,h(x,u)+.573+j*.129,.076,3.281,.096,'wood')
            parts.append([x,u,.861,3.288,0,h(x,u)+1.116])
    segment('随坡顶架 · 薄钢柱、采光格栅与嵌灯')
    for side in [-1,1]:
        x=1.513+side*1.827
        for i in range(9):
            v=4.122*(i-4);z=h(x,v)
            f.block(x,v,z+.037,.359,.363,.618,'bluegrey')
            f.line((x,v,z+.316),(x,v,z+3.603),.088,'steelcase',9)
            f.block(x,v,z+3.418,.091,.976,.219,'lightstone')
            parts.append([x,v,.41,.413,0,z+3.529])
            for t in [-1,1]:f.line((x,v,z+2.881),(x,v+t*.747,z+3.607),.063,'steelcase')
        f.beam((x,-17.524,h(x,-17.524)+3.589),(x,17.523,h(x,17.523)+3.589),.213,'steelcase')
    n=96 if art.mid else 41
    for j in range(n+1):
        v=34.946*(j/n-.5)
        z=h(1.52,v)
        f.beam((-1.004,v,z+3.692),(4.159,v,z+3.826),.132,'eaves' if j%3 else 'steelcase')
        if j%4==0:f.block(1.534,v,z+3.667,2.462,.104,.114,'opal')
    heads.append([1.518,0,4.813,34.927,0,3.769])
    place_plan('xinhu-grove',parts,heads)
