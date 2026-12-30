"""The screen and the courtyards of Kaiyuan. Keep West Street clear
and align the short side of the screen to the arcade shopfronts."""
from craft import *
import craft
import ornament as art
from harbours import place_plan,ringwindow
from shisun import palette,stonepost,timber_frame,coiled,pave,rolled
from halls import hip,gable
from xiyue import steps

def monastic(key,level):
    # Small isolated stone carvings use compact baked mineral maps.
    craft.quarryResolution=160 if key.startswith(('pillar-','stupa-','burner-','fig-')) else 384
    palette(level)
    for name,rgb in [('limewash','dbd3b8'),('oxblood','973425'),('peach','d9836a'),('tileend','a45337'),('pale','cec8bb'),('shadow','625c54'),('lightstone','b9b8ab'),('basalt','484547')]:
        material(name,rgb,.84,stone=('旧石灰面',rgb,526,.183) if art.high and name in ('oxblood','pale') else None)
    if key=='screen':screen();return '开元寺紫云屏'
    return grounds(key)

def screen():
    segment('须弥石座 · 分缝、跳出与勒脚')
    f=Facade(0,0)
    for z,w,d,h,t in [(.034,15.119,1.079,.372,'bluegrey'),(.236,15.041,1.034,.114,'stone'),(.331,14.932,1.003,.133,'taupe'),(.52,14.906,.957,.289,'rock'),(.711,14.976,1.061,.139,'pale'),(.819,15.008,1.079,.104,'stone')]:
        f.block(0,0,z,w,d,h,t)
    segment('朱墙 · 15 米宽和 85 厘米墙身')
    f.block(0,0,2.786,15,.85,3.876,'oxblood')
    for v in [0,pi]:
        g=Facade(v,.425)
        if art.mid:
            for j in range(11):
                x=(j-5)*1.34
                g.block(x,.066,.511,1.312,.101,.244,'taupe' if j%3 else 'stone')
                if art.high:
                    for s in [-1,1]:
                        g.line((x+.543*s,.118,.509),(x+.487*s,.132,.511),.027,'mould',6)
        for s in [-1,1]:
            g.block(7.313*s,.018,2.683,.337,.061,3.648,'carmine')
            g.block(7.172*s,.042,2.687,.047,.039,3.707,'peach')
        for h,d,w,t in [(4.347,.041,.128,'carmine'),(4.494,.094,.166,'limewash'),(4.634,.162,.151,'stone'),(4.736,.217,.087,'tileend')]:
            g.block(0,d*.5,h,15.068,d+.031,w,t)
    segment('三块方石 · 每字五十厘米见方')
    for i,ch in enumerate('屏雲紫'):
        x=.514*(i-1)
        f.block(x,.413,2.84,.5,.094,.5,'pale')
        f.block(x,.46,2.84,.473,.015,.473,'limewash')
        if art.mid:
            n=len(craft.part.vertices)
            art.lettering(f,ch,x,.473,2.84,.456,.439,'ink')
            # Broader proportions on the inscription than on the shop signs.
            for j in range(n,len(craft.part.vertices)):
                a,b,c=craft.part.vertices[j]
                craft.part.vertices[j]=(x+(a-x)*1.039,b,2.84+(c-2.84)*.857)

    segment('覆瓦压顶 · 勾头、滴水和翘脊')
    for a in [0,pi]:
        g=Facade(a,0)
        def point(x,t):
            leaf=(abs(x)/7.59)**8
            return g(x,.841*(1-t),4.885+.509*(.713*t+.287*t*t)+.364*leaf)
        count=92 if art.high else 44 if art.mid else 18
        m=6 if art.high else 3
        surf=[[point(15.18*(k/count-.5),r/m) for k in range(count+1)] for r in range(m+1)]
        panel(surf,'tileend')
        panel([[p-ez*.181 for p in row] for row in surf],'wood',True)
        panel([[p-ez*.181 for p in surf[0]],surf[0]],'tile')
        for side in [0,-1]:
            for j in range(m):
                u=surf[j][side];v=surf[j+1][side]
                tube(u,v,.074,'ridge',8)
                p=u.copy();q=v.copy();p.z=q.z=4.648
                panel([[p,q],[u,v]],'limewash',side==0)
        for j in range(count):
            p=surf[0][j];q=surf[0][j+1]
            tube(p-ez*.157,q-ez*.157,.049,'timber',6)
            if not art.mid:continue
            for k in range(m):
                tube(surf[k][j],surf[k+1][j],.054,'tile',6,caps=False)
            tube(p,p+g.n*.117,.068,'tileend',8,.078)
            if art.high:
                tube(p+g.n*.117,p+g.n*.129,.053,'amber',9)
                oval((p+q)*.5+g.n*.031-ez*.064,(.068,.047,.087),'roof',7,4,a)
    for s in [-1,1]:
        def ridge(t,h=0):return f(s*t*7.632,0,5.455+.426*t**8+h)
        for i in range(28):
            t=i/28;q=(i+1)/28
            p=ridge(t);r=ridge(q)
            tube(p,r,.119,'tile',8)
            panel([[p-ez*.141,r-ez*.141],[p,r]],'roof')
            if art.mid:
                for a in [-1,1]:
                    off=V((0,.094*a,0))
                    tube(p+off,r+off,.031,'ridge',5)
        f.ball(7.622*s,0,5.843,.162,.178,.153,'tileend',11,5)

def grounds(key):
    if key=='bai':worship();return '开元寺拜圣亭'
    return plaza(key)

def worship():
    f=Facade(0,0)
    segment('一开间拜亭 · 低石台、梭柱和枋木')
    eave=3.527
    parts=[]
    pave(f,5.487,5.021,0,.124)
    for s in [-1,1]:
        u=s*2.281
        f.block(u,0,3.119,.302,4.348,.288,'wood')
        f.block(u,0,3.344,.255,4.691,.153,'carmine')
        f.block(0,s*2.016,3.126,4.894,.342,.286,'wood')
        f.block(0,s*2.016,3.336,4.991,.294,.161,'red')
        for t in [-1,1]:
            y=t*2.016
            stonepost(f,u,y,.123,2.977,.197)
            parts.append([u,y,.49,.488,0,3.139])
            f.beam((u,y,2.412),(u-s*.722,y,3.037),.122,'cedar')
            f.beam((u,y,2.412),(u,y-.726*t,3.027),.125,'wood')
            f.block(u,y,3.073,.599,.599,.167,'red')
            art.bracket(Facade(0 if t==1 else pi,2.016),u,2.875,.52)

    segment('卷棚下 · 明梁与交叉角梁')
    for i in range(5):
        x=(i-2)*1.131
        f.block(x,0,3.492,.224,4.607,.226,'timber')
        for s in [-1,1]:
            f.block(x,s*1.076,3.798,.217,.316,.488,'red')
            f.block(x,s*1.076,3.982,.494,.432,.167,'cedar')
            f.beam((x,2.214*s,3.459),(x,.844*s,4.138),.115,'wood')
        f.block(x,0,4.156,.19,2.843,.218,'timber')
    for s in [-1,1]:
        for t in [-1,1]:
            f.beam((s*1.35,t*1.14,3.935),(s*3.015,t*2.776,3.547),.185,'cedar')
        f.block(0,s*.661,4.312,4.176,.183,.181,'timber')
    for j in range(11):
        y=(j-5)*.388
        f.block(0,y,3.445,4.851,.091,.101,'wood')
    rolled(6.475,6.133,eave,.936,4.048,2.706,.397,False)
    place_plan('ziyun-bai',parts,[[0,0,6.475,6.133,0,4.985]],[[0,-2.532,2.532,5.502,.125,.125]])

court=.065
def plaza(key):
    if key=='court':forecourt();return '开元寺花岗岩拜庭'
    return reliquaries(key)

def forecourt():
    # Area is 2800 m². The small changes of width save existing garden beds.
    rows=[(-187,-172.5,-585.5,-585.5+623.75/14.5),(-172.5,-159,-587,-545.5),(-159,-132,-588,-540),(-132,-124,-585,-545)]
    f=Facade(0,0)
    walks=[]
    for i,(a,b,left,right) in enumerate(rows):
        segment(['大雄宝殿前 · 北石铺','香炉两侧条石','横贯东西塔的石路','拜圣亭外的花岗岩'][i])
        u=564+(left+right)*.5;v=155.5+(a+b)*.5
        w=right-left;d=b-a
        f.block(u,v,court-.088,w,d,.147,'taupe')
        walks.append([u,a+155.5,b+155.5,w,court,court])
        if art.mid:
            count=max(3,round(d/(.79 if art.high else 1.535)))
            wide=round(w/(2.516 if art.high else 3.033))
            for j in range(count):
                y=a+155.5+(j+.5)*d/count
                cuts=[0]+[(k-.5*(j%2))/wide for k in range(1,wide)]+[1]
                for k in range(wide):
                    x=564+left+w*(cuts[k+1]+cuts[k])*.5
                    width=w*(cuts[k+1]-cuts[k])
                    m=['salt','pale','limestone','pale','pale','salt'][(j*13+k*17+i+j*k)%6]
                    f.block(x,y,court-.013,width-.02,d/count-.019,.029,m)
                    if art.high and (3*j+k)%9==3:
                        f.block(x-.31*width,y-.137,court+.003,.104,.056,.012,'taupe')
    segment('中线 · 条石拼缝和两侧浅水槽')
    for s in [-1,1]:
        for x in [2.683,8.881]:
            f.block(s*x,.004,court+.006,.122,62.877,.018,'bluegrey')
            if art.mid:
                for j in range(77):
                    f.block(s*x,-30.864+.813*j,court+.014,.159,.058,.019,'pale')
    place_plan('ziyun-court',[],[],walks)

def reliquaries(key):
    if key in ('box-e','box-w'):
        east=key=='box-e'
        square(east)
        return '开元寺宝箧印经'+('东' if east else '西')+'塔'
    return stonecourt(key)

def seated(g,u,v,z,r,kind,tone):
    fac='rock' if tone=='taupe' else 'taupe'
    def p(x,b,h):return (u+x*r,v+b*r,z+h*r)
    def ball(x,b,h,a,d,c,col):g.ball(*p(x,b,h),a*r,d*r,c*r,col,8 if art.high else 6,5 if art.high else 3)
    def pipe(x,y,w,d=None,col=tone):g.line(p(*x),p(*y),r*w,col,6,None if d is None else r*d)
    g.line(p(0,.019,.827),p(0,.071,.827),r*.231,fac,13)
    ball(0,.023,.181,.334,.109,.158,tone)
    ball(0,.032,.471,.217,.126,.248,tone)
    ball(0,.069,.746,.138,.118,.161,tone)
    if not art.high:return
    ball(0,.052,.861,.132,.097,.093,fac)
    ball(0,.051,.962,.058,.047,.049,fac)
    for t in [-1,1]:
        ball(t*.131,.081,.716,.024,.033,.062,tone)
        ball(t*.047,.183,.764,.031,.013,.011,'slate')
        pipe((t*.162,.048,.584),(t*.248,.092,.335),.077,.061)
        if (kind+t)%3==0:
            pipe((t*.248,.091,.335),(t*.145,.186,.461),.062,.042)
            ball(t*.145,.19,.495,.052,.029,.074,tone)
        else:pipe((t*.245,.09,.332),(t*.025,.184,.283),.063,.049)
        pipe((t*.293,.061,.175),(t*.079,.13,.105),.083)
    pipe((-.13,.123,.633),(.12,.149,.358),.022,.016,fac)
    ball(0,.181,.733,.017,.018,.033,tone)
    for k in range(6):
        a=(k-2.5)*.094
        ball(a,.097,.041,.056,.043,.064,'stone')

def niche(g,u,v,z,w,h):
    r=w*.5
    y=z+h-r
    n=14 if art.high else 8
    g.block(u,v,z+(h-r)*.5,w,.072,h-r,'shadow')
    g.line((u,v-.011,y),(u,v+.034,y),r,'shadow',2*n)
    for t in [-1,1]:
        g.line((u+t*r,v+.049,z),(u+t*r,v+.049,y),.052*w,'pale',7)
        g.block(u+t*r,v+.041,y-r*.04,.152*w,.127,.106*w,'taupe')
    for i in range(n):
        a=i*pi/n;b=(i+1)*pi/n
        def p(t,m):return (u+r*m*cos(t),v+.047,y+r*m*sin(t))
        g.line(p(a,1),p(b,1),.057*w,'stone',7)
        if art.high:g.line(p(a,1.185),p(b,1.185),.024*w,'taupe',6)

def lotus(z,r,up,count=16,tint='stone'):
    lathe(0,0,[(z,r*.761),(z+up*.41,r*.978),(z+up*.73,r),(z+up,r*.553)],tint,count)
    if art.mid:
        for j in range(count):
            a=tau*j/count
            g=Facade(a,r*.824)
            g.ball(0,.024,z+up*.473,.208*r,.244*r,.456*up,'taupe' if j%2 else 'salt',7,4)
            if art.high:g.line((0,.244*r,z+.432*up),(0,.079*r,z+.971*up),.028*r,'bluegrey',5,.011*r)

def finial(z,top,r,n=7):
    d=top-z
    count=20 if art.high else 12 if art.mid else 8
    lathe(0,0,[(z,r*.8),(z+.228*d,r*.654),(z+.782*d,.344*r),(z+.884*d,.198*r)],'slate',count)
    for i in range(n):
        h=z+d*(.041+.697*i/n);q=r*(1-.571*i/n)
        lathe(0,0,[(h,q*.631),(h+.012*d,q),(h+.048*d,q),(h+.071*d,q*.633)],'taupe' if i%2 else 'stone',count)
    lathe(0,0,[(top-.238*d,r*.321),(top-.197*d,r*.501),(top-.163*d,r*.378),(top-.107*d,r*.394),(top-.044*d,r*.137),(top,.035*r)],'stone',count)

def banana(g,z,tone):
    # Four free-standing carved corner fins with winged reliefs.
    for s in [-1,1]:
        def edge(t,v):
            return (s*(.211+.121*sin(1.11*pi*t)-.17*t*t),v-.191*t*t,z+t*.909)
        for j in range(11):
            a=j/11;b=(j+1)/11
            g.line(edge(a,0),edge(b,0),.043,tone,7)
            if art.mid:
                for v in [-.048,.039]:
                    def mid(t):return g(0,v-.19*t*t,z+t*.91)
                    panel([[g(*edge(a,v)),mid(a)],[g(*edge(b,v)),mid(b)]],tone,s*v>0)
                if art.high and j<8:
                    g.line((0,.074-a*a*.191,z+.691*a),edge(a,.031),.027,'taupe',6,.011)
    g.ball(0,.038,z+.227,.127,.108,.204,'rock',9,5)
    if not art.mid:return
    g.ball(0,.106,z+.422,.12,.122,.132,'stone',10,5)
    for t in [-1,1]:
        g.ball(t*.041,.22,z+.434,.023,.016,.017,'slate')
        g.line((t*.066,.169,z+.494),(t*.14,.154,z+.629),.047,'rock',6,.011)
        for i in range(4):
            g.line((t*.083,.133,z+.121+.053*i),(t*(.277+.027*i),.054,z+.271+.092*i),.046,'stone',7,.015)
    g.ball(0,.219,z+.382,.053,.054,.037,'taupe')

def square(east):
    f=Facade(0,0)
    tone='bluegrey' if east else 'rock'
    stone='taupe' if east else 'stone'
    segment('方石函 · 束腰和四面莲座')
    def step(z,a,w,m):f.block(0,0,court+z+a*.5,w,w,a,m)
    for z,a,w,m in [(-.084,.293,2.417,'rock'),(.2,.129,2.246,stone),(.325,.112,2.071,'slate'),(.423,.139,2.179,'stone'),(.552,.379,1.836,tone),(.921,.083,2.03,'taupe'),(1,.164,2.209,'pale'),(1.156,.138,1.961,'bluegrey'),(1.284,.631,1.734,tone),(1.899,.068,1.889,stone),(1.961,.123,1.963,'stone'),(2.071,.129,1.761,tone)]:
        step(z,a,w,m)
    if art.mid:
        for j in range(4):
            g=Facade(j*pi/2,.918)
            for i in range(5):
                x=(i-2)*.342
                g.block(x,.022,.803,.313,.077,.238,'taupe')
                if art.high:
                    for t in [-1,1]:
                        g.beam((x+t*.133,.068,.809),(x,.071,.893),.022,'rock')
                        g.beam((x+t*.133,.068,.809),(x,.071,.705),.023,'rock')
                g.ball(x,.079,.816,.056,.031,.053,'rock')
            g=Facade(j*pi/2,.866)
            for k in range(4):
                x=(k-1.5)*.413
                g.block(x,.014,1.673,.394,.045,.548,'shadow')
                seated(g,x,.05,1.407,.481,k+j,stone)
    segment('塔柱 · 四面圆拱龛和石刻故事')
    step(2.191,1.361,1.582,tone)
    for j in range(4):
        g=Facade(j*pi/2,.791)
        niche(g,0,.019,2.341,.944,1.064)
        seated(g,0,.071,2.434,.753,j+int(east),stone)
        if art.mid:
            for t in [-1,1]:
                g.line((t*.718,.036,2.269),(t*.718,.036,3.563),.061,'stone',8)
                g.block(.709*t,.071,3.416,.176,.168,.144,'pale')
                seated(g,t*.342,.057,2.379,.312,j,'rock')
    segment('方盖和四角山花蕉叶')
    for z,a,w,m in [(3.541,.108,1.849,stone),(3.642,.139,2.013,tone),(3.779,.081,2.171,'stone'),(3.852,.131,2.052,stone)]:
        step(z,a,w,m)
    for i in range(4):
        banana(Facade(i*pi/2+pi/4,1.112),4.027,tone)
    segment('覆莲盆 · 七道相轮和宝珠')
    lotus(4.041,.662,.426,16)
    finial(4.439,5.48+court,.41)
    place_plan('ziyun-box-'+('e' if east else 'w'),[[0,0,2.376,2.376,0,5.545]],[])

pillar_specs={
 'e1':('东一',3.786,.401,8,0,'rock','stone'),
 'w1':('西一',4.226,.413,8,1,'taupe','pale'),
 'e2':('东二',4.311,.398,6,2,'rock','limestone'),
 'w2':('西二',3.812,.423,8,3,'stone','pale'),
 'e3':('东三',4.858,.464,8,4,'bluegrey','taupe'),
 'w3':('西三',4.661,.437,6,5,'rock','stone')
}

def stonecourt(key):
    if key.startswith('pillar-'):
        opt=pillar_specs[key[7:]]
        column(key,*opt[1:])
        return '开元寺拜庭石经幢'+opt[0]
    return stupas(key)

def column(key,high,r,n,k,tone,trim):
    segment('经幢 · 花岗岩台基与覆莲')
    def lat(rows,mat):lathe(0,0,rows,mat,n,-pi/2-pi/n)
    h0=.919+.066*(k%2)
    c=cos(pi/n);c0=2*r*sin(pi/n)
    lat([(-.163,r*2.292),(.171,r*2.292),(.264,r*2.171),(.307,r*2.171)],tone)
    lat([(.304,2.017*r),(.421,2.007*r),(.451,1.633*r),(.611,1.623*r),(.66,1.903*r),(.731,1.988*r)],trim)
    lotus(.713,r*1.944,h0-.629,n*2,tone)
    lat([(h0+.032,1.437*r),(h0+.126,1.439*r),(h0+.196,1.192*r)],trim)
    if art.mid:
        for i in range(n):
            g=Facade(tau*i/n,r*1.616*c)
            g.block(0,.022,.533,c0*1.388,.074,.132,tone)
            g.ball(0,.088,.533,.093,.042,.056,trim)
    segment('幢身 · 分面线刻和微型坐佛龛')
    top=high-(1.333 if k%2==0 else 1.188)
    bottom=h0+.171
    lat([(bottom,r),(top,r*.966)],tone)
    for j in range(n):
        g=Facade(j*tau/n,c*r)
        w=c0*.819;end=top-.53
        if art.mid:
            g.block(0,.004,(bottom+end)*.5,w,.023,end-bottom,trim)
            if art.high:
                m=3 if n==8 else 4
                l=max(5,round((end-bottom)/.063))
                for i in range(m):
                    x=w*((i+.5)/m-.5)
                    for a in range(l):
                        z=bottom+(end-bottom)*(a+.5)/l
                        g.block(x,.018,z,.009,.008,.035,'shadow')
                        g.block(x,.019,z+.005*(i%3),.031,.008,.006,'shadow')
                        if (i+j+a)%2==0:g.beam((x-.014,.018,z-.017),(x+.013,.018,z+.016),.005,'slate')
            g.block(0,.026,top-.482,c0*.966,.07,.062,trim)
            g.block(0,.007,top-.238,c0*.986,.039,.41,'shadow')
            seated(g,0,.029,top-.418,.351,j+k,'taupe')
    segment('幢盖 · 宝盖、璎珞和顶珠')
    lat([(top-.055,1.126*r),(top+.024,1.439*r),(top+.158,1.689*r),(top+.203,1.673*r)],trim)
    lat([(top+.196,1.727*r),(top+.291,1.728*r),(top+.463,1.035*r),(top+.507,.943*r)],tone)
    if art.mid:
        for i in range(n):
            g=Facade(tau*i/n,1.641*r*c)
            for j in range(6):
                x=(j/6-.5)*c0*1.641;q=((j+1)/6-.5)*c0*1.641
                z=top+.192-.147*sin(j*pi/6)
                g.line((x,.031,z),(q,.031,top+.192-.147*sin((j+1)*pi/6)),.019,'stone',6)
                if art.high:g.ball(x,.047,z,.032,.031,.042,'pale',6,4)
            if k%2==0:
                g.line((0,.023,top+.079),(0,.028,top-.186),.019,'taupe')
                g.line((0,.026,top-.139),(0,.027,top-.231),.042,'rock',7,.092)
                g.ball(0,.027,top-.264,.031,.034,.038,'stone')
    if k%3==1:
        lat([(top+.494,r*1.114),(top+.621,r*.88),(top+.76,r*.948)],trim)
        lathe(0,0,[(top+.745,r*.471),(high-.138,r*.641),(high-.072,r*.349),(high+court,r*.073)],tone,14)
    else:
        lotus(top+.454,.431,.237,n*2,trim)
        finial(top+.679,high+court,.321,4+(k%3))
    place_plan('ziyun-'+key,[[0,0,r*4.311,r*4.311,0,high+court]],[])

bowls={
 'e1':('东一',3.272,.781,8,0,'rock'),
 'e2':('东二',3.863,.842,4,1,'taupe'),
 'e3':('东三',4.078,.929,12,2,'stone'),
 'w1':('西一',3.697,.796,4,3,'bluegrey'),
 'w2':('西二',3.439,.867,8,4,'limestone')
}

def stupas(key):
    if key.startswith('stupa-'):
        opt=bowls[key[6:]]
        dome(key,*opt[1:])
        return '开元寺拜庭覆钵塔'+opt[0]
    return grove(key)

def face(g,u,z,s,trim,tone):
    g.ball(u,0,z,.251*s,.137*s,.314*s,trim,10,6)
    g.ball(u,0,z+.205*s,.266*s,.139*s,.209*s,tone,10,5)
    if not art.high:return
    g.ball(u,.038*s,z+.418*s,.093*s,.091*s,.099*s,tone,8,4)
    for t in [-1,1]:
        g.ball(u+.247*t*s,.041*s,z-.04*s,.041*s,.034*s,.117*s,trim,7,4)
        g.line((u+t*.047*s,.139*s,z+.014*s),(u+.147*t*s,.126*s,z+.016*s),.011*s,'slate')
        g.line((u+t*.023*s,.142*s,z+.048*s),(u+.161*t*s,.12*s,z+.083*s),.015*s,tone)
        g.line((u,.132*s,z-.119*s),(u+.064*t*s,.119*s,z-.109*s),.01*s,'slate')
    g.ball(u,.151*s,z-.034*s,.027*s,.022*s,.067*s,trim)
    for i in range(5):
        for j in range(3):
            g.ball(u+(i-2)*.082*s,(.139-.021*abs(i-2))*s,z+(.168+.063*j-.007*(i-2)**2)*s,.038*s,.031*s,.039*s,'rock',6,4)

def dome(key,high,r,n,k,tone):
    segment('石函座 · 方、八角和多边形台基')
    trim='pale' if k in (1,3) else 'taupe'
    base=court+.863+r*.077
    def ring(rows,mat):
        lathe(0,0,[(z,q*r/cos(pi/n)) for z,q in rows],mat,n,-pi/2-pi/n)
    ring([(-.091,1.208),(.182,1.208),(.276,1.127)],tone)
    ring([(.26,1.109),(.338,1.127),(.412,.979),(.738,.979),(.829,1.103),(.868,1.104)],trim)
    ring([(.852,1.13),(.924,1.188),(base+.023,1.077)],tone)
    if art.mid:
        for i in range(n):
            g=Facade(tau*i/n,.979*r)
            d=1.907*r*sin(pi/n)/cos(pi/n)
            count=5 if n==4 else 3 if n==8 else 1
            for j in range(count):
                x=d*((j+.5)/count-.5)
                g.block(x,.002,.564,d/count*.928,.057,.276,'rock')
                g.block(x,.044,.564,d/count*.806,.051,.231,trim)
                if art.high:
                    for t in range(6):
                        a=t*pi/3
                        g.ball(x+.068*cos(a),.063,.564+.068*sin(a),.04,.037,.037,tone,7,4)
    segment('覆钵 · 圆鼓腹与四向佛面')
    lotus(base,r*1.037,.319,16,tone)
    start=base+.247
    up=high*.369
    m=28 if art.high else 18 if art.mid else 10
    def profile(i):
        t=i/16
        a=-.739+2.039*t
        return (start+up*(sin(a)+sin(.739))/(sin(.739)+sin(1.3)),r*(.118+.879*cos(a)))
    lathe(0,0,[profile(i) for i in range(0,17,1 if art.mid else 2)],tone,m)
    if art.mid:
        for a in range(4):
            g=Facade(a*pi/2,r*.966)
            face(g,0,start+up*.437,.961*up,trim,'rock')
        if art.high and k%2:
            for i in range(4):
                g=Facade(i*pi/2+pi/4,r*.978)
                niche(g,0,-.01,start+up*.231,.367,.553)
                seated(g,0,.039,start+.284*up,.412,k,trim)
    cap=start+up
    segment('方形平头与石质相轮')
    for z,w,d,mat in [(cap-.067,.872,.126,'bluegrey'),(cap+.043,.779,.164,trim),(cap+.199,.93,.104,tone)]:
        box((0,0,z+d/2),(w*r,w*r,d),mat)
    finial(cap+.288,high+court,r*.402,3+(k%3)*2)
    place_plan('ziyun-'+key,[[0,0,2.351*r,2.351*r,0,high+court]],[])

figspec={
 'e1':('东一',1.041,1.3,7102),'w1':('西一',1.124,2.6,5146),
 'e2':('东二',.991,4.53,1892),'w2':('西二',1.092,3.18,6185),
 'e3':('东三',1.131,2.987,4257),'w3':('西三',1.168,.083,3889),
 'e4':('东四',1.017,4.713,8309),'w4':('西四',1.195,5.188,1623)
}

def grove(key):
    if key.startswith('fig-'):
        label,s,phase,seed=figspec[key[4:]]
        banyan(key,s,phase,seed)
        return '开元寺拜庭古榕'+label
    return terrace(key)

def banyan(key,s,phase,seed):
    # Generate main branches independently of leaf detail, so the crown
    # keeps its profile when the player crosses the detail threshold.
    from random import Random
    geom=Random(seed);detail=Random(seed+51311)
    for name,c in [('bark','675540'),('auburn','755c43'),('burr','8b7358'),('shadowleaf','2e4833'),('deep','395331'),('oliveleaf','4a6c36'),('shoot','779545'),('moss','61743f')]:
        material(name,c,.93)
    parts=[[0,0,2.351*s,2.326*s,0,s*4.612]]
    def p(x,y,z):return V((s*x,s*y,s*z+court))
    def radial(a,r,h):return p(r*cos(a),r*sin(a),h)
    def limb(a,b,r,t,col='bark'):
        tube(a,b,r*s,col,9 if art.high else 6,t*s)
    segment('盆缘石 · 浅盘根与愈合的树干')
    count=18 if art.mid else 10
    for j in range(count):
        a=tau*j/count
        g=Facade(a,1.662*s)
        g.block(0,0,.149,3.292*s*sin(pi/count),.224,.222,'mould' if j%6==0 else 'stone')
        if art.high:g.block(0,.02,.258,3.282*s*sin(pi/count),.207,.041,'taupe')
    lathe(0,0,[(.054,1.632*s),(.166,1.612*s)],'moss',count)
    cap=radial(phase,.444,4.857)
    elbow=radial(phase-.71,.261,2.473)
    limb(p(0,0,-.076),elbow,.819,.661)
    limb(elbow,cap,.7,.581)
    for j in range(10):
        a=j*tau/10+phase
        root=radial(a,1.597,.089)
        lower=radial(a-.217,.756,.325)
        upper=elbow+radial(a-.312,.522,.118)-p(0,0,0)
        limb(root,lower,.107,.294,'auburn')
        limb(lower,upper,.332,.176,'bark' if j%3 else 'burr')
        limb(upper,cap,.181,.293,'auburn')
        if art.mid:
            for k in [-1,1]:
                v=radial(a+.193*k,1.419,.144)
                limb(v,lower,.041,.136,'burr')
                limb(v,radial(a+.472*k,1.558,.118),.041,.022,'auburn')
    segment('侧枝 · 风向和气生根')
    twigs=[]
    for i in range(17):
        a=phase+i*2.399963
        d=geom.uniform(3.941,5.73)*(1-.817*(i/17)**2.27)
        z=geom.uniform(6.426,7.741)+.23*i
        A=elbow.lerp(cap,geom.uniform(.32,.988))
        B=radial(a-.3,d*.428,z*.66)
        C=radial(a+.134,d*.688,z*.757)
        D=radial(a,d,z)
        limb(A,B,.351,.227)
        limb(B,C,.248,.161,'auburn')
        limb(C,D,.171,.062,'auburn')
        for t in [-1,1]:
            branch=radial(a+t*.387,d*geom.uniform(.883,1.146),z+geom.uniform(-.789,.83))
            limb(C,branch,.133,.043,'burr')
            twigs.append((branch,i,t))
        twigs.append((D,i,0))
        if art.mid and i<12:
            for j in range(5):
                u=B.lerp(C,detail.uniform(.023,.81))
                drop=detail.uniform(1.237,2.846)
                bend=V((.095*cos(a),.113*sin(a),-s*drop))
                v=u+bend
                limb(u,v,.022,.008,'auburn')
                if art.high:limb(u+V((.055,-.019,-.009)),v+V((.065,.161,.338)),.014,.004,'burr')
        if i in (2,5,9):
            u=A.lerp(B,.414)
            v=V((u.x*.849,u.y*.849,.163))
            limb(u,v,.097,.176)
    segment('树冠 · 阴面密叶与梢头嫩枝')
    for tip,i,t in twigs:
        if not art.mid and t:continue
        col=['shadowleaf','deep','oliveleaf','moss','oliveleaf'][(i+t+seed)%5]
        radius=1.712 if art.mid else 2.573
        oval(tip,(s*radius*1.123,s*radius,s*radius*.782),col,9 if art.mid else 7,6 if art.mid else 4,phase+i)
        if not art.high:continue
        for k in range(6):
            a=tau*k/6+phase
            u=tip+s*V((1.446*cos(a),1.389*sin(a),detail.uniform(-1.166,.959)))
            limb(tip,u,.057,.016,'auburn')
            oval(u,(1.052*s,.763*s,.72*s),detail.choice(['oliveleaf','moss','deep','leafdark']),7,4,a)
            for l in range(6):
                b=a+detail.uniform(-1.143,1.143)
                v=u+s*V((.646*cos(b),.563*sin(b),detail.uniform(-.469,.547)))
                end=v+s*V((.582*cos(b),.394*sin(b),.187))
                limb(v,end,.017,.006,'burr')
                for q in [-1,1]:
                    e=b+.986*q
                    p0=v.lerp(end,.616)+s*V((.121*cos(e),.111*sin(e),.021))
                    oval(p0,(.198*s,.069*s,.031*s),detail.choice(['shoot','oliveleaf','sage']),5,3,e)
    place_plan('ziyun-'+key,parts,[[0,0,6.38*s,6.383*s,0,9.611*s]],[])

def terrace(key):
    if key=='platform':dais();return '开元寺大雄宝殿前石台'
    if key=='portico':portico();return '开元寺大雄宝殿外檐龙柱廊'
    return shelters(key)

def dais():
    f=Facade(0,0)
    top=.484
    segment('拜庭北首 · 四周叠涩出挑条石')
    walks=[[0,-4.803,4.824,14.193,top,top]]
    pave(f,14.19,9.61,0,top)
    for y,width,depth,m in [(.124,14.392,9.782,'rock'),(.231,14.297,9.713,'bluegrey'),(.333,14.228,9.653,'taupe'),(.414,14.317,9.727,'stone')]:
        f.block(0,0,y,width,depth,.093,m)
    for t in [-1,1]:f.block(6.946*t,0,.471,.299,9.556,.076,'pale')
    steps(f,0,8.431,4.812,6.381,top,court,3)
    walks.append([0,4.795,6.397,8.426,top,court])

    segment('东、西踏跺与边石卷草')
    for t in [-1,1]:
        g=Facade(t*pi/2,0)
        steps(g,0,4.523,7.096,8.391,top,court,3)
        for j in range(3):
            y=top-(top-court)*(j+.813)/3
            walks.append([t*(7.096+1.295*(j+.5)/3),-2.267,2.267,.436,y,y])
        for i in [-1,1]:
            y=3.554*i
            g.block(y,7.1,.261,2.472,.083,.179,'slate')
            if art.mid:
                for j in range(22):
                    a=y-1.143+.106*j
                    g.line((a,7.147,.261+.047*sin(j*.77)),(a+.106,7.147,.261+.047*sin((j+1)*.77)),.016,'pale',6)
                    if j%4==0:g.ball(a,7.168,.263,.038,.033,.053,'taupe')
        f.block(t*5.731,4.812,.264,2.669,.056,.181,'taupe')
        for k in range(4):
            u=t*(4.697+.661*k)
            f.block(u,4.862,.271,.594,.056,.153,'rock')
    place_plan('ziyun-platform',[],[],walks)

def portico():
    f=Facade(0,0)
    parts=[];top=.964
    segment('旧殿台帮前 · 中路石阶与檐下铺地')
    # The base hall already has its own side columns and front beam.
    # The new portico meets them just ahead of the carved lion frieze.
    pave(f,16.186,2.085,-.741,top)
    f.block(0,-.723,.382,16.217,2.096,.843,'rock')
    walks=[[0,-1.801,.327,16.19,top,top]]
    steps(f,0,13.989,.301,1.375,top,.484,3)
    walks.append([0,.293,1.391,13.99,top,.484])
    segment('四根外檐龙柱 · 鳞、爪、云头与龙须')
    for x in [-7.04,-3.4,3.4,7.04]:
        s=1 if x<0 else -1
        coiled(f,x,0,top,9.321,.358,s)
        parts.append([x,0,1.044,1.058,0,9.342])
        f.block(x,0,9.307,1.051,.988,.199,'cedar')
        f.block(x,0,9.466,1.313,1.316,.177,'carmine')
        f.block(x,0,9.793,1.279,.867,.493,'timber')

        if art.mid:
            for j in range(7):
                y=top+1.035*j+.827
                a=j*1.91
                for t in [-1,1]:
                    u=x+t*.343*sin(a);v=t*.354*cos(a)
                    f.line((u,v,y),(u+.171*t,v+.123,y+.137),.063,'rock',7,.043)
                    f.ball(u+.16*t,v+.117,y+.136,.123,.092,.078,'stone',8,4)
                    if art.high:
                        for k in range(3):
                            f.line((u+.16*t,v+.124,y+.132),(u+(.242+.043*k)*t,v+.212,y+.276-.08*k),.026,'pale',6,.006)
    place_plan('ziyun-portico',parts,[],walks)

def shelters(key):
    if key in ('relief-e','relief-w'):
        east=key.endswith('-e')
        myth(east)
        return '开元寺后檐十六棱石柱'+('东' if east else '西')
    return sides(key)

def relief(g,kind,mirror):
    tone='stone' if kind%2 else 'taupe'
    dark='rock' if kind%3 else 'bluegrey'
    def pt(x,y,h):return (x*mirror,.086+y,h)
    def pad(x,y,h,w,d,t,col=tone):
        g.ball(*pt(x,y,h),w,d,t,col,9 if art.high else 6,5 if art.high else 3)
    def line(x,z,u,h,r,t=None,col=tone,y=.02):
        g.line(pt(x,y,z),pt(u,y,h),r,col,6,r if t==None else t)
    def curve(points,r,col=tone,y=.023):
        for (x,z),(u,h) in zip(points,points[1:]):
            line(x,z,u,h,r,None,col,y)
    def flower(x,z,r,n,c):
        for i in range(n):
            a=tau*i/n
            line(x+.21*r*cos(a),z+.21*r*sin(a),x+.733*r*cos(a+.191),z+.733*r*sin(a+.191),r*.167,r*.094,c,.04)
            pad(x+.707*r*cos(a+.191),.044,z+.707*r*sin(a+.191),.177*r,.033,.177*r,c)
        pad(x,.07,z,.233*r,.048,.233*r,'pale')
    g.line((0,-.014,0),(0,.069,0),.479,'rock',32 if art.high else 14)
    g.line((0,.065,0),(0,.074,0),.453,'slate',32 if art.high else 14)
    if not art.mid:return
    for j in range(4):
        a=tau*j/4+pi/4
        pad(.596*cos(a),-.037,.596*sin(a),.042,.028,.04,'taupe')
    if kind in [0,6]:
        # Paired long-tailed birds and blossom.
        for s in [-1,1]:
            pad(.221*s,.032,-.04,.079,.054,.131)
            curve([(.212*s,.041),(.228*s,.143),(.139*s,.182)],.033)
            pad(.117*s,.046,.179,.049,.037,.046,'pale')
            line(.093*s,.175,.039*s,.139,.024,.003)
            for k in range(4):
                u=.264+.035*k
                line(.224*s,-.04,u*s,.097-.052*k,.041,.012,dark,.076)
                if art.high:curve([(.234*s,-.121),((.316-.034*k)*s,-.178),((.158-.023*k)*s,-.298),((.035+.044*k)*s,-.344)],.012,tone,.048)
        flower(0,-.023,.131 if kind==0 else .097,7,'pale')
        if art.high:flower(0,.287,.095,6,tone)
    elif kind in [1,4,8,11]:
        elephant=kind==1
        lion=kind==8
        pad(.066,.017,-.02,.224,.051,.144 if elephant else .097)
        pad(-.163,.033,.076,.112 if elephant or lion else .063,.061,.126 if elephant else .071)
        pad(-.19,.095,.109,.014,.011,.012,'ink')
        line(-.046,-.002,-.128,.087,.077,.043)
        for i in range(4):
            x=-.09+.097*i
            u=x+(.049 if i%2 else -.01)
            line(x,-.041,u,-.239,.037 if elephant else .028,.026 if elephant else .017)
            line(u,-.238,u-.048,-.238,.026,.018)
        if elephant:
            pad(-.081,.074,.077,.084,.032,.123,'pale')
            curve([(-.228,.069),(-.273,-.042),(-.274,-.152),(-.328,-.16),(-.368,-.079)],.032)
            line(-.208,.023,-.338,-.02,.027,.004,'pale',.082)
        elif lion:
            for k in range(9):
                a=tau*k/9
                pad(-.148+.118*cos(a),.041,.075+.108*sin(a),.036,.033,.034,dark)
            pad(-.254,.066,-.169,.081,.068,.091,'pale')
        else:
            line(-.17,.103,-.226,.243,.018,.008)
            line(-.143,.097,-.093,.264,.018,.007)
            line(-.169,.142,-.121,.212,.014,.006)
        curve([(.201,.029),(.274,.081),(.353,.041),(.336,-.087)],.017)
        if art.high:flower(.141,.22,.121,5+kind%4,dark)

    elif kind in [2,5,9]:
        pad(0,.032,.018,.086,.059,.131)
        pad(0,.039,.216,.079,.068,.092)
        pad(0,.022,.296,.081,.064,.069,dark)
        if art.high:
            for s in [-1,1]:
                line(s*.019,.239,s*.052,.238,.007,.006,'slate',.105)
                pad(.083*s,.061,.19,.018,.019,.032,'pale')
            line(-.024,.184,.024,.189,.007,.006,'slate',.112)
        for s in [-1,1]:
            line(s*.049,.093,s*.146,.024,.042,.033)
            line(s*.146,.024,s*.232,.139,.035,.028)
            pad(s*.234,.066,.168,.037,.037,.056)
            if kind==2:
                line(s*.061,.061,s*.211,-.063,.033,.024)
                line(s*.211,-.063,s*.309,.014,.029,.02)
                pad(s*.329,.034,.017,.037,.031,.027)
            if kind!=5:
                line(s*.051,-.094,s*.183,-.196,.063,.05)
                line(s*.184,-.191,s*-.037,-.188,.048,.042)
            else:
                line(s*.033,-.074,s*.098,-.162,.057,.049)
                line(s*.098,-.162,s*.147,-.314,.041,.027)
        if kind==9:
            line(.285,-.227,.285,.237,.017,.013,'pale',.06)
            line(.224,.14,.338,.14,.016,.011,'pale',.069)
        if kind!=5:
            for j in range(7):
                x=(j-3)*.068
                pad(x,.057,-.312+x*x,.048,.031,.072,tone if j%2 else 'pale')
        else:flower(-.281,-.109,.097,6,tone)
    else:
        flower(0,0,.28,6+kind%6,tone)
        for j in range(8):
            a=tau*j/8
            flower(.333*cos(a),.333*sin(a),.074,5,dark)

def myth(east):
    col='bluegrey' if east else 'rock'
    segment('青石十六棱柱 · 花瓣础与腰线')
    lathe(0,0,[(-.088,.843),(.218,.829),(.307,.762),(.395,.73),(.479,.565)],'rock',16)
    lotus(.421,.696,.36,16,'stone')
    lathe(0,0,[(.736,.581),(.893,.563),(1.067,.47),(3.949,.485),(6.97,.463),(8.463,.419),(8.737,.538)],col,16,pi/16)
    for i,z in enumerate([1.788,4.449,7.073]):
        segment(['下段 · 四方浮雕','中段 · 四方浮雕','上段 · 四方浮雕'][i])
        box((0,0,z),(1.066,1.066,1.106),col)
        for s in [-1,1]:
            box((0,0,z+.578*s),(1.126,1.126,.087),'taupe')
            lathe(0,0,[(z+s*.676-.049,.54),(z+s*.676,.597),(z+s*.676+.049,.54)],'stone',16)

        for j in range(4):
            g=Facade(j*pi/2,.533,z)
            kind=(i*4+j+(0 if east else 5))%12
            relief(g,kind,1 if east else -1)
    segment('覆莲托木 · 接檐斗栱')
    lotus(8.694,.731,.362,16,col)
    for z,w,d,h,m in [(9.061,1.163,1.174,.163,'stone'),(9.219,1.268,1.238,.186,'cedar'),(9.481,1.445,1.21,.383,'red'),(9.799,1.63,1.473,.262,'timber')]:
        box((0,0,z),(w,d,h),m)
    place_plan('ziyun-relief-'+('e' if east else 'w'),[[0,0,1.398,1.408,0,9.993]],[])

def shelters_at_side(name):
    return {'ew':'东廊南折段','ec':'东廊中段','en':'东廊北段','ww':'西廊南折段','wc':'西廊中段','wn':'西廊北段'}[name]

def sides(key):
    if key.startswith('wing-'):
        name=key[5:]
        if name.endswith('w'):corner(name)
        else:arcade(name)
        return '开元寺'+shelters_at_side(name)
    return yard_items(key)

def bench(f,u,v,w,z):
    f.block(u,v,z+.484,w,.591,.117,'stone')
    for t in [-1,1]:
        x=u+t*(w*.5-.262)
        f.block(x,v,z+.209,.253,.463,.451,'rock')
        f.block(x,v,z+.077,.321,.508,.142,'taupe')
        f.block(x,v,z+.379,.319,.537,.112,'stone')

def corner(name):
    f=Facade(0,0);east=name[0]=='e'
    w=14.89 if east else 13.187
    d=6.436;top=.263;eave=4.637
    parts=[];walks=[[0,-3.231,3.234,w,top,top]]
    segment('山门两侧 · 折角廊和浅阶')
    pave(f,w,d,0,top)
    n=4
    axes=[(i/n-.5)*(w-.847) for i in range(n+1)]
    for s in [-1,1]:
        g=Facade(0 if s==1 else pi,0)
        steps(g,0,w,3.207,3.963,top,0,2)
        if s>0:walks.append([0,3.181,3.973,w,top,0])
        else:walks.append([0,-3.973,-3.184,w,0,top])
        y=s*2.71
        for x in axes:
            stonepost(f,x,y,top,eave-.732,.203)
            parts.append([x,y,.557,.557,0,4.083])
        timber_frame(f,2,w-.54,eave,y,axes)
    for u in axes:
        f.block(u,0,eave-.491,.277,5.836,.348,'wood')
        f.block(u,0,eave-.091,.241,6.108,.229,'red')
        f.block(u,0,eave+.522,.207,.269,1.476,'cedar')
        f.block(u,0,eave+1.117,.464,.331,.196,'carmine')
        for v in [-2.626,2.626]:
            f.beam((u,v,eave-1.196),(u,v*.68,eave-.509),.143,'wood')
    segment('朱墙内嵌石窗与背阴长凳')
    s=-1 if east else 1
    f.block(s*(w*.5-.361),0,2.412,.505,5.457,4.329,'wall')
    f.block(s*(w*.5-.361),0,.771,.576,5.503,1.065,'taupe')
    parts.append([s*(w*.5-.357),0,.534,5.457,0,eave])
    for j in [-1,1]:
        g=Facade(j*s*pi/2,((w*.5-.36)*j+.234))
        ringwindow(g,0,2.559,1.047)
    for i in range(n):
        if i in (1,2):continue
        x=(axes[i]+axes[i+1])*.5
        f.block(x,-2.648,2.375,axes[i+1]-axes[i],.26,4.327,'wall')
        f.block(x,-2.648,.858,axes[i+1]-axes[i],.375,1.195,'rock')
        parts.append([x,-2.651,axes[i+1]-axes[i],.329,0,4.473])
        art.lattice(Facade(0,-2.487),x,2.598,w*.193,2.238,7)
        art.lattice(Facade(pi,2.809),-x,2.598,w*.193,2.238,7)
        bench(f,x,-1.934,w*.187,top)
        parts.append([x,-1.939,w*.187,.603,0,.874])
        if art.mid:art.lantern(Facade(0,2.812),x,3.731,.617)
    gable(w+.927,d+1.324,eave,1.625,.516,False)
    place_plan('ziyun-wing-'+name,parts,[[0,0,w+.927,d+1.327,0,6.681]],walks)

def scrollwork(g,x,z,w,i):
    # A relief of a stem with folded petals, inset on the stone backing.
    g.block(x,.062,z,w,.204,1.934,'rock')
    g.block(x,.172,z,w-.131,.107,1.803,'taupe')
    g.block(x,.218,z,w-.249,.061,1.684,'stone')
    if not art.mid:return
    a=i*.97;lean=.416*sin(a)
    g.line((x-.128,.278,z-.628),(x+.019,.293,z-.174),.044,'slate',7)
    g.line((x+.019,.293,z-.174),(x+lean,.296,z+.443),.036,'rock',7,.021)
    for t in [-1,1]:
        g.line((x-.041,.296,z-.411),(x+t*.56,.287,z-.092),.041,'rock',6,.017)
        g.ball(x+t*.653,.302,z-.094,.394,.047,.191,'bluegrey',10,4)
        for j in range(5):
            y=z+.38-.018*j*j
            g.line((x+lean,.313,z+.266),(x+lean+t*(.12+.053*j),.324,y+.206),.04,'pale',7,.083)
            g.ball(x+lean+t*(.12+.054*j),.319,y+.204,.071,.052,.104,'pale')
            if art.high:
                g.line((x+t*.624,.349,z-.176),(x+t*(.381+.109*j),.354,z+.027-.01*j),.008,'taupe')
    g.ball(x+lean,.362,z+.46,.167,.041,.117,'rock',9,5)

def arcade(name):
    east=name[0]=='e'
    crossing=name[1]=='c'
    w,n,d={'ec':(24.36,6,6.227),'en':(63.437,16,6.274),'wc':(29.261,7,5.061),'wn':(53.743,13,5.153)}[name]
    eave=4.534 if east else 4.637
    f=Facade(0,0)
    top=.205
    parts=[];walks=[[0,-d*.5-.057,d*.5+.055,w+.026,top,top]]
    segment('长廊地面 · 低槛与两排梭柱')
    pave(f,w,d,0,top)
    pitch=(w-.626)/n
    y=d*.5-.399
    axes=[(j-n*.5)*pitch for j in range(n+1)]
    for t in [-1,1]:
        f.block(0,(d*.5+.177)*t,.016,w,.427,.179,'taupe')
        for x in axes:
            stonepost(f,x,t*y,top,eave-.742,.178)
            parts.append([x,t*y,.497,.504,0,eave])
        g=Facade(0 if t>0 else pi,y)
        g.block(0,0,eave-.178,w+.169,.341,.216,'red')
        g.block(0,0,eave-.462,w+.156,.281,.338,'wood')
        g.block(0,.018,eave-.674,w+.156,.363,.117,'cedar')
        for x in axes:art.bracket(g,x,eave-.944,.786)
    segment('纵架抬梁 · 穿枋和斜撑')
    for x in axes:
        f.block(x,0,eave-.46,.24,d-.256,.313,'timber')
        f.block(x,0,eave-.151,.262,d+.037,.218,'red')
        if art.mid:
            for t in [-1,1]:
                f.beam((x,t*y,eave-1.354),(x,t*(y-.902),eave-.479),.148,'timber')
                f.block(x,y*.461*t,eave+.237,.237,.229,.746,'wood')
                f.block(x,y*.461*t,eave+.594,.477,.326,.142,'red')
            f.block(x,0,eave+.732,.264,y*1.131,.244,'cedar')
            f.block(x,0,eave+1.033,.19,.193,.471,'timber')
    for i in [-1,0,1]:
        f.block(0,i*y*.63,eave+(.402 if i else 1.201),w,.207,.214,'cedar')

    segment('留过廊 · 石花板和长凳')
    for j in range(n):
        x=axes[j]+.5*pitch
        bypass=crossing and abs(x-(2.217 if east else -1.146))<6.371
        portal=not crossing and j in (1,n//2,n//2+1,n-2)
        g=Facade(0,y)
        if art.mid:
            g.block(x,0,eave-.935,pitch-.429,.154,.249,'carmine')
            if j%3==1 and not bypass:art.lantern(g,x,eave-1.093,.614)
        if bypass or portal:continue
        f.block(x,-y,2.162,pitch,.337,3.964,'wall')
        f.block(x,-y,.737,pitch+.012,.461,1.134,'rock')
        f.block(x,-y,1.336,pitch,.498,.126,'salt')
        parts.append([x,-y,pitch,.387,0,eave])
        g=Facade(0,-y+.168)
        if j%3==0:
            art.lattice(g,x,2.512,pitch-.598,1.872,8)
        else:
            scrollwork(g,x,2.546,pitch-.728,j+(2 if east else 0))
        if art.mid:ringwindow(Facade(pi,y+.161),-x,2.519,.879)
        if j%2==0:
            bench(f,x,-y+.76,pitch-.674,top)
            parts.append([x,-y+.76,pitch-.655,.605,0,.784])
    gable(w+.393,d+1.632,eave,1.598,.415,False)
    place_plan('ziyun-wing-'+name,parts,[[0,0,w+.392,d+1.617,0,6.431]],walks)
