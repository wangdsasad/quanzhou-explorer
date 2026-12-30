"""Old city gates. Never supply an additional footprint over a ride
passage. Opening, piers and column locations correspond to the game walls."""
from craft import *
import craft
import ornament as art
from oldtown import colours,gable as plain
from residences import pendant,sparrow
from streets import rosace
from halls import hip,gable
from ancestral import paired
from math import ceil

def tower(name,level):
    colours(level)
    for m,c in [('burnt','8c3423'),('shade','382926'),('ashlar','a6a293'),('joint','706c61'),('darkrock','777972'),('paving','b5ae9b'),('marble','e5decf'),('plaster','e1d9c6'),('lightstone','c5bfae'),('granite','918f85'),('brick','a44936'),('fired','c36549'),('sand','e2c49a'),('basalt','4d524e'),('shale','717674'),('bluegrey','626762'),('cloud','c4c6bf'),('cedar','8b4026'),('eaves','aa5c42'),('paint','395952'),('soot','434543'),('coral','be5233'),('white','e2dec7'),('char','353433'),('bronzered','854534'),('roofgrey','535756')]:
        material(m,c,.847,stone=('北门石城',c,761,.517) if art.high and m in ['granite','ashlar','bluegrey'] else None)
    key=name[10:]
    if key=='weiyuan':weiyuan();return '威远楼'
    if key=='quanshan':quanshan();return '泉山门'
    if key=='chaotian':chaotian();return '朝天门'
    if key=='earth':earth();return '泉山土地公宫'
    raise ValueError(key)

def ashlar(w,d,h,r,spring,grey=False,base=-.119):
    """Round-headed barrel vault with radial voussoirs and bonded masonry."""
    f=Facade(0,0)
    field='shale' if grey else 'ashlar'
    colors=['bluegrey','shale','darkrock','bluegrey','shale'] if grey else ['granite','stone','ashlar','lightstone','ashlar']
    rim='ashlar' if grey else 'lightstone'
    n=40 if art.high else 24 if art.mid else 12
    segment('墩台与通行券洞')
    for s in [-1,1]:
        f.block(s*(r+w*.5)/2,0,(base+h)*.5,w*.5-r,d,h-base,field)
        f.block(s*(r+w*.5)/2,0,.18,w*.5-r+.003,d+.099,.397,'granite')
    def arc(i,v,dr=0):
        a=pi*(1-i/n)
        return f((r+dr)*cos(a),v,spring+(r+dr)*sin(a))
    for s in [-1,1]:
        v=s*d*.5
        panel([[arc(j,v) if not k else f(r*cos(pi*(1-j/n)),v,h) for j in range(n+1)] for k in (0,1)],field,s<0)
    panel([[arc(j,v) for j in range(n+1)] for v in (-d*.5,d*.5)],field)
    f.block(0,0,h-.077,w+.195,d+.153,.163,rim)
    if art.mid:
        for row in range(11 if art.high else 5):
            m=11 if art.high else 5;v0=d*(row/m-.5);v1=v0+d/m
            for j in range(n):
                if not art.high and j%2:continue
                a=arc(j,v0+.014,-.022);b=arc(j,v1-.014,-.022)
                tube(a,b,.015,'joint',4,caps=False)
                if art.high:tube(a,arc(j+1,v0+.014,-.022),.014,'joint',4,caps=False)
    segment('错缝砌面与放射状券石')
    for s in [-1,1]:
        g=Facade(pi if s==-1 else 0,d*.5)
        for k in [-1,1]:
            x=k*(r+.268)
            g.block(x,.091,spring*.5,.535,.257,spring,rim)
            g.block(x,.161,spring,.736,.356,.212,'granite')
            if art.mid:
                for j in range(6):g.block(x,.226,(j+.5)*spring/6,.517,.046,spring/6-.033,colors[(j+2)%len(colors)])
        count=25 if art.high else 15 if art.mid else 9
        for j in range(count):
            a=pi*(j+.014)/count;b=pi*(j+.986)/count
            span=.743 if j==count//2 else .526
            def wedge(v,a,d):return g((r+d)*cos(a),v,spring+(r+d)*sin(a))
            verts=[wedge(v,t,u) for v in (.057,.264) for u in (-.023,span) for t in (a,b)]
            craft.part.add(verts,[(4,6,7,5),(0,4,5,1),(2,3,7,6),(1,5,7,3),(0,2,6,4)],rim if j%3 else 'granite')
        if not art.mid:continue
        rows=round(h/(.388 if grey else .527))
        dy=h/rows
        for row in range(rows):
            a=row*dy
            width=r+.549
            lo=width if a<spring else sqrt(max(0,width**2-(a-spring)**2))
            for k in [-1,1]:
                step=.921 if grey else 1.577
                u=lo
                while u<w*.5-.031:
                    length=min(w*.5-u,step*(.517 if row%2 and u==lo else rng.uniform(.827,1.167)))
                    if art.high:g.block((u+length/2)*k,.034,a+dy*.5,length-.022,.091,dy-.023,rng.choice(colors))
                    u+=length
                if not art.high:g.block((lo+w*.5)*.5*k,.027,a+.032,w*.5-lo,.089,.043,'joint')
        g=Facade(s*pi/2,w/2)
        for j in range(rows):
            count=round(d/1.501)+j%2
            if art.high:
                for i in range(count):
                    g.block(d*((i+.5)/count-.5),.036,(j+.5)*dy,d/count-.026,.088,dy-.024,rng.choice(colors))
            else:g.block(0,.061,j*dy,d,.049,.041,'joint')
            for side in [s]:
                q=Facade(pi/2 if side<0 else -pi/2,-r)
                if j*dy<spring and art.high:
                    for i in range(count):
                        q.block(d*((i+.5)/count-.5),.008,(j+.5)*dy,d/count-.031,.041,min(dy-.021,2*(spring-(j+.5)*dy)) if (j+.5)*dy<spring else .016,rng.choice(colors))

def upper_room(w,d,base,height,n,colour='cedar',trim=True):
    segment('木楼阁 · 柱网和格扇')
    box((0,0,base+height*.481),(w-.817,d-.756,height*.961),colour)
    for j in range(4):
        side=j%2
        width,depth,m=(d,w,3) if side else (w,d,n)
        g=Facade(j*pi/2,depth/2)
        for i in range(m):
            x=width*((i+.5)/m-.5)
            if art.high and not side:
                art.lattice(Facade(j*pi/2,depth/2-.347),x,base+height*.45,width/m-.443,height*.77,4)
            else:
                g.block(x,-.22,base+.52*height,width/m-.467,.314,height*.556,'shade')
                if art.mid:
                    for k in range(6):g.block(x+(k-2.5)*(width/m-.526)/6,-.054,base+.526*height,.063,.104,height*.543,'timber')
            g.block(x,-.201,base+.407,width/m-.26,.294,.441,'bronzered')
        for i in range(m+1):
            x=width*(i/m-.5)
            if i<m:art.column(g(x,.06,base),height-.262,.182 if height>4 else .149,False)
            if art.mid:
                art.bracket(g,x,base+height-.659,.788 if height>4 else .606)
                if art.high and i<m:sparrow(g,x,base+height-.837,1)
        g.block(0,0,base+height-.537,width+.303,.466,.427,'timber')
        if trim and not side:art.frieze(g,width-.192,base+height-.524,.254)
    box((0,0,base+height-.129),(w+.315,d+.175,.222),'wood')

def lowrail(f,width,n,z):
    for dz in [.123,.911]:f.block(0,0,z+dz,width,.174,.171,'lightstone')
    for i in range(n+1):
        x=width*(i/n-.5)
        f.block(x,0,z+.487,.234,.228,1.216,'granite')
        if art.mid:
            f.block(x,0,z+1.094,.307,.286,.157,'marble')
            f.ball(x,0,z+1.247,.107,.111,.163,'lightstone',7,4)
            if i!=n:
                u=x+.5*width/n
                f.block(u,0,z+.463,width/n-.127,.128,.421,'stone')
                if art.high:
                    rosace(f,u,.091,z+.475,.164,'granite')
                    for s in (-1,1):
                        for k in (0,1):f.block(u+s*width/n*.297,.083,z+.387+k*.176,width/n*.193,.064,.047,'lightstone')

def gate_roof(w,d,h,rise,ridge,ridge_d,curve,cap):
    # No paired temple dragons. A short ceramic crest retains the silhouette.
    import halls
    def spine(g,width,z,_):
        art.crest(g,width,z,curve*.54,False)
    previous=halls.crest
    try:
        halls.crest=spine
        hip(w,d,h,rise,ridge,ridge_d,curve,cap)
    finally:halls.crest=previous

def weiyuan():
    ashlar(35.6,15.1,6.479,2.5,2.38)
    segment('筒拱底面、两侧展厅门与二层石栏')
    f=Facade(0,0)
    f.block(0,0,-.035,4.979,15.654,.108,'paving')
    for s in (-1,1):
        g=Facade(pi if s==-1 else 0,7.688)
        for k in [-1,1]:
            for j in range(3):
                x=k*(5.499+4.33*j)
                g.block(x,.09,2.378,3.021,.241,4.236,'lightstone')
                art.lattice(Facade(pi if s==-1 else 0,7.919),x,2.413,2.606,3.692,4)
                if art.mid:
                    g.block(x,.268,4.492,3.16,.344,.221,'granite')
                    g.block(x,.313,.308,3.104,.381,.238,'granite')
        g.block(0,.108,6.288,35.96,.379,.276,'granite')
        lowrail(Facade(pi if s==-1 else 0,7.452),35.577,17,6.532)
        lowrail(Facade(s*pi/2,17.638),14.816,7,6.532)
    segment('围廊石柱 · 柱心沿原有阻挡点')
    for j in range(4):
        a=j*pi/2
        side=j%2
        width,r=((18.486,18.92) if side else (35.592,9.05))
        g=Facade(a,r)
        axes=[(k-2.5)*2.73 for k in range(6)] if side else [k*2.818 for k in range(-6,7) if k]
        for x in axes:
            art.column(g(x,0,0),5.658,.254,True,True)
            if art.mid:
                g.block(x,0,5.398,.824,.821,.217,'granite')
                g.block(x,0,5.551,1.081,.919,.147,'lightstone')
                if not side and abs(x)<15:
                    art.lantern(g,x,5.319,.656)
        g.block(0,0,5.675,width,.441,.293,'granite')
        g.block(0,-.415,5.838,width,.284,.239,'timber')
        x1=width/2+.591
        def roof(t,h):return [g(x,t,h) for x in (-x1,x1)]
        panel([roof(-1.511,6.378),roof(.793,5.714)],'tea',True)
        panel([roof(-1.511,6.236),roof(.793,5.552)],'wood')
        g.block(0,.787,5.63,2*x1,.154,.166,'umber')
        if art.mid:
            n=round(width/(.212 if art.high else .543))
            for i in range(n):
                x=(i+.5-n*.5)*2*x1/n
                g.line((x,-1.511,6.372),(x,.839,5.702),.071,'grey',5)
    upper_room(28.35,11.97,6.618,4.382,7)
    segment('两侧小檐与楼额')
    for s in (-1,1):
        g=Facade(s*pi/2,14.149)
        for h,x in [(9.816,.183),(9.524,1.814)]:g.block(0,x,h,11.693,.168,.172,'wood')
        panel([[g(x,t,h) for x in (-5.924,5.924)] for t,h in [(.056,10.069),(1.865,9.632)]],'roof',True)
        if art.mid:
            for k in range(47):
                x=(k-23)*.252
                g.line((x,.056,10.072),(x,1.905,9.643),.082,'tile')
    art.plaque(Facade(0,6.666),'威遠樓',0,9.546,6.592,1.764,'ink','gold')
    segment('七间楼身 · 单檐歇山与筒瓦')
    gate_roof(34.511,17.247,11.002,3.33,23.436,6.753,.932,1.524)

def merlons(f,w,n,z,bricks=True):
    step=w/n
    f.block(0,0,z+.173,w,.659,.384,'shale' if bricks else 'stone')
    for i in range(n):
        x=(i+.5-n/2)*step
        f.block(x,0,z+.666,step*.679,.591,.707,'bluegrey' if bricks else 'ashlar')
        f.block(x,0,z+1.021,step*.713,.638,.125,'darkrock')
        if art.high:
            for k in range(2):f.block(x,.308,z+.473+.229*k,step*.661,.021,.019,'joint')
            f.block(x,.323,z+.598,.354,.108,.269,'shale' if bricks else 'granite')

def woodrail(g,x,z,w,n):
    for h in [.167,.782]:g.block(x,0,z+h,w,.134,.127,'cedar')
    if art.mid:
        for j in range(n+1):
            u=x+w*(j/n-.5)
            g.block(u,0,z+.496,.148,.161,1.038,'wood')
            g.block(u,0,z+1.032,.173,.198,.129,'gold' if j%3==0 else 'timber')
            if j==n:continue
            for k in range(4):g.block(u+(k+.5)*w/n/4,0,z+.489,.054,.081,.604,'cedar')

def quanshan():
    for m,col in [('roof','545953'),('ridge','676e69'),('tile','787d76')]:material(m,col,.859)
    ashlar(34.66,7.33,6.24,2.23,2.38,True)
    segment('青砖折墙 · 北面城垛与转角')
    f=Facade(0,0)
    merlons(Facade(pi,3.482),34.652,19,6.24)
    for s in (-1,1):
        length=21.7 if s>0 else 12.12;th=4.86 if s>0 else 5.54
        v=(length+7.33)*.5;x=(34.66-th)*s*.5
        f.block(x,v,3.051,th,length,6.342,'shale')
        f.block(x,v,6.246,th+.138,length+.146,.181,'stone')
        f.block(x,v,.201,th+.157,length+.096,.386,'basalt')
        for k in (-1,1):
            g=Facade(k*s*pi/2,k*s*x+th/2)
            u=k*s*v
            if art.mid:
                for i in range(16):
                    n=round(length/(1.194 if art.high else 3.409))+i%2
                    for j in range(n):
                        g.block(u+length*((j+.5)/n-.5),.031,.202+i*.385,length/n-.022,.093,.366,rng.choice(['shale','bluegrey','darkrock']))
        with section_at(('东' if s>0 else '西')+'垛口',x,-v):
            merlons(Facade(0,length*.5-.268),th-.363,3,6.286)
        with section_at(('东' if s>0 else '西')+'外沿城垛',s*17.018,-length*.5):
            merlons(Facade(s*pi*.5,0),length+6.552,round((length+6.55)/1.94),6.263)
        g=Facade(0,3.526)
        for j in range(6):
            u=s*(2.649+j*1.743)
            g.block(u,.011,6.976,1.03,.441,1.096,'bluegrey')
            g.block(u,.013,7.548,1.106,.529,.135,'shale')
        g.block(s*7.337,0,6.396,10.813,.536,.272,'shale')
        # Stone game table and stools atop the two return walls.
        for i in range(2 if s>0 else 1):
            y=-(7.635+i*8.811)
            lathe(x,y,[(6.287,.436),(6.49,.304),(7.069,.281),(7.169,.486)],'granite',10)
            lathe(x,y,[(7.139,.871),(7.309,.864)],'lightstone',17)
            for j in range(4):
                a=j*pi/2
                lathe(x+1.352*cos(a),y+1.352*sin(a),[(6.262,.249),(6.523,.281),(6.733,.233),(6.796,.253)],'granite',9)
    segment('门额与木栏')
    for a in (0,pi):
        art.plaque(Facade(a,3.925),'泉山門',0,5.779,3.881,.774,'stone','ink')
        woodrail(Facade(a,3.461),0,6.453,10.333,9)
    for s in (-1,1):woodrail(Facade(s*pi/2,5.163),0,6.451,6.947,6)
    upper_room(9.46,5.804,6.397,3.871,3,'red',False)
    art.plaque(Facade(0,3.358),'萬井煙景',0,9.327,3.451,.877,'board','gold')
    art.plaque(Facade(pi,3.358),'三臺拱秀',0,9.327,3.451,.877,'board','gold')
    for a in (0,pi):
        for k in (-1,1):art.lantern(Facade(a,3.192),2.865*k,9.407,.843)
    segment('仿古灰瓦与九脊')
    gate_roof(12.54,9.369,10.266,1.611,7.936,4.385,.528,.926)

def chaotian():
    for m,col in [('ashlar','87877e'),('stone','a5a394'),('lightstone','bab5a4'),('roof','41524e'),('tile','64726a'),('ridge','80877a')]:material(m,col,.883)
    ashlar(26.,13.2,8.512,2.87,3.57,False,.172)
    segment('环岛门道 · 路缘与纵铺条石')
    f=Facade(0,0)
    f.block(0,0,.295,5.762,33.27,.046,'paving')
    if art.high:
        for j in range(38):
            y=(j-18.5)*.871
            for i in range(5):
                f.block((i-2)*1.126,y,.322,1.113,.857,.011,rng.choice(['paving','stone','lightstone']))
    for s in [-1,1]:
        a=0 if s==1 else pi
        g=Facade(a,6.532)
        g.block(0,.008,8.513,26.516,.512,.276,'lightstone')
        merlons(g,26.096,17,8.445,False)
        merlons(Facade(s*pi/2,12.829),11.938,7,8.461,False)
        art.plaque(Facade(a,6.917),'朝天門',0,7.774,4.121,1.078,'ashlar','ink')
        for k in [-1,1]:
            g.block(k*8.017,.083,.603,10.132,.414,.31,'darkrock')
            if art.mid:
                g.block(k*8.017,.163,.798,10.017,.221,.131,'ashlar')
                for j in range(4):
                    x=k*(4.997+j*2.234)
                    g.block(x,.188,8.233,.268,.541,.247,'darkrock')
                    g.line((x,.229,8.238),(x,.592,8.238),.086,'basalt')
    f.block(0,0,8.673,24.231,12.337,.187,'lightstone')
    upper_room(21.296,10.048,8.767,3.946,5,'coral')
    segment('腰檐与灯笼')
    for s in [-1,1]:
        g=Facade(0 if s>0 else pi,5.598)
        for k in (-1,1):art.lantern(g,k*4.24,11.764,1.003)
    hip(24.836,13.318,12.757,1.029,17.473,7.941,.801,0)
    upper_room(17.963,8.055,13.623,3.848,5,'brick')
    segment('上层美人靠与柱间垂花')
    for s in (-1,1):
        for a,d,w in [(0 if s>0 else pi,4.496,18.899),(s*pi/2,9.391,8.972)]:
            g=Facade(a,d)
            woodrail(g,0,13.933,w,round(w/1.914))
            if art.mid:
                for j in range(5 if w>10 else 3):
                    u=w*((j+.5)/(5 if w>10 else 3)-.5)
                    pendant(g,u,16.996,.704)
                if w>10:
                    for j in [-1,1]:art.lantern(g,j*3.608,16.682,.929)
    segment('五开间木楼 · 双坡升檐与脊端')
    gate_roof(22.61,11.829,17.512,2.164,15.337,5.091,.954,1.131)

def earth():
    # Street-front shrine only. Retain the two isolated posts of the
    # original north-facing gate so the Aiguo Road path stays continuous.
    from residences import drum
    material('diabase','62786e',.834)
    segment('爱国路临街门脸 · 福德祠红墙与石柱')
    f=Facade(0,0)
    f.block(0,0,1.856,8.321,5.243,4.049,'brick')
    f.block(0,0,.345,8.436,5.371,.717,'granite')
    f.block(0,0,3.658,8.596,5.47,.358,'burnt')
    g=Facade(0,2.643)
    paired(g,2.622,2.66,1.553,'cinnabar')
    for s in (-1,1):
        x=2.737*s
        g.block(x,.042,1.87,2.096,.261,2.402,'lightstone')
        g.block(x,.169,1.87,1.914,.157,2.243,'diabase')
        g.block(x,.229,1.986,1.701,.163,1.718,'shade')
        if art.mid:
            for j in (-1,1):
                for k in (-1,1):
                    g.beam((x+.727*j,.326,1.986),(x,.332,1.986+.727*k),.089,'marble')
                    g.beam((x+.311*j,.332,1.986+.711*k),(x+.711*j,.332,1.986+.304*k),.081,'granite')
            rosace(g,x,.396,1.986,.359,'cream')
        if art.high:drum(g,1.749*s,.117,.716)
        art.column(f(3.531*s,3.236,.016),3.832,.189,True)
        art.bracket(Facade(0,3.235),3.531*s,3.46,.579)
        art.lantern(Facade(0,3.317),2.673*s,3.296,.86)
        q=Facade(pi/2*s,4.212)
        for j in range(-2,3):q.block(1.013*j,.093,1.948,.924,.126,2.183,'red')
        q.line((0,.142,2.038),(0,.251,2.038),.911,'lightstone',21)
        q.line((0,.221,2.038),(0,.283,2.038),.803,'jade',21)
        if art.mid:rosace(q,0,.312,2.039,.742,'gold')
    for j in range(3):f.block(0,2.987+j*.121,.108-j*.049,3.307,.733+.244*j,.216-j*.069,'stone')
    f.block(0,3.235,3.76,8.815,.376,.325,'wood')
    art.frieze(Facade(0,3.239),8.36,3.696,.226)
    art.plaque(Facade(0,3.581),'泉山土地公宫',0,3.357,4.161,.866,'board','gold')
    segment('护脊与瓦当')
    hip(10.419,7.716,3.942,1.206,6.791,2.962,.679,.698)
