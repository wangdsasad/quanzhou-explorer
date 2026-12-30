"""Liuye Pavilion in Houganbing. All blocks share a datum and a courtyard
grid. Door heights, the gradients and the stair landings are for game scale."""
from craft import *
import craft
import ornament as art
from shisun import palette,pave
from streets import rosace,fanlight
from wulin import pilaster,balustrade
from oldtown import spindle
from harbours import place_plan
from xiyue import steps
from chapels import arch_open,incline
from math import ceil
datum=[10870.403,22259.384]
base=2.579
pitch=4.176
top=base+3*pitch
ground=1.191
inner=2.348
def mansion(key,level):
    if key.startswith('house-'):craft.quarryResolution=224 if key.endswith(('gate','hall')) else 192
    if key.endswith('-stair') or key in ('well','pot','gatewest','gateeast','steeple','marker'):craft.quarryResolution=176
    palette(level)
    for m,t in [('rosewood','562d23'),('pith','976a42'),('plaster','dbd7c7'),('bone','e9e5d9'),('khaki','ae997a'),('warmcast','cbbba5'),('rawcast','b9ad96'),('stonecap','e6ddca'),('patina','958875'),('iron','394543'),('fan','609498'),('shell','dbd0b9'),('pine','374d41'),('mint','74947a'),('celadon','9bad88'),('tileblue','315e75'),('tilecream','e5daaf'),('rose','a65644'),('emerald','20504d'),('honey','dabb78'),('linen','c9b38d'),('ruby','803b32'),('ochrebrick','b1613e'),('cloud','bfc6b8'),('cacao','694737'),('espresso','463124'),('jewel','9b3540'),('tropic','317778'),('sky','92b6c5'),('violet','666784')]:
        material(m,t,.266 if m in ['fan','sky','violet','jewel','tropic'] else .823,stone=('南洋水刷石',t,703,.218) if m=='plaster' and art.high else None)
    if key=='front':front();return '杨家大楼六也亭前门楼'
    return towers(key)
def plan(k,parts,heads,walks=()):
    place_plan('liuye-'+k,parts,heads,walks,datum)
def window(g,x,z,w=1.433,h=2.146,arch=True,mat='pine',lit=False):
    g.block(x,.048,z,w+.258,.207,h+.234,'bone')
    g.block(x,.138,z,w,.128,h,'iron')
    g.block(x,.233,z-.5*h-.07,w+.387,.418,.134,'stonecap')
    if not art.mid:
        g.block(x,.218,z,w-.127,.059,h-.115,mat)
        return
    if arch:
        fanlight(g,x,z+h*.5+.038,w+.067,.418,'bone',False)
        for i in range(4):
            a=pi*(i+.5)/4
            g.line((x,.278,z+h*.5+.04),(x+cos(a)*w*.5,.278,z+h*.5+.017+sin(a)*.39),.024,'warmcast',5)
    else:g.block(x,.194,z+h*.5+.161,w+.397,.397,.14,'plaster')
    for s in [-1,1]:
        u=x+s*w*.249
        g.block(u,.217,z,.477*w,.128,h-.113,'sky' if lit else mat)
        for j in [-1,1]:g.block(u+j*w*.211,.289,z,.053,.063,h-.114,'mint' if mat=='pine' else 'cacao')
        if art.high:
            n=round(h/.131)
            for j in range(n):
                y=z+((j+.5)/n-.5)*(h-.169)
                if (not lit or j<n//2):
                    g.block(u,.306,y,.401*w,.088,.072,'mint' if mat=='pine' else 'rose')
            g.block(u,.34,z,.464*w,.104,.089,mat)
    g.block(x,.294,z,.073,.153,h,'emerald' if mat=='pine' else 'espresso')
    g.block(x,.291,z+.5*h-.032,w,.163,.113,'plaster')
def stained(g,x,z,w,h,n=5):
    g.block(x,0,z,w+.246,.164,h+.195,'bone')
    g.block(x,.111,z,w,.124,h,'iron')
    if not art.mid:return
    a=w/n
    for i in range(n):
        u=x+(i+.5-n*.5)*a
        g.block(u,.195,z,a-.059,.059,h-.111,['tropic','sky','honey','jewel','violet'][(i*3)%5])
        if art.high:
            for s in [-1,1]:
                g.beam((u-a*.42,.254,z),(u,.254,z+s*h*.423),.035,'bone')
                g.beam((u+a*.42,.254,z),(u,.254,z+s*h*.423),.035,'bone')
            g.block(u,.25,z,.148,.066,.148,'honey')
def awning(g,w,z):
    for dz,h,t,m in [(-.206,.174,.201,'patina'),(-.105,.113,.489,'bone'),(.084,.29,.291,'plaster'),(.227,.084,.477,'stonecap')]:
        g.block(0,t*.5,z+dz,w+.079,t,h,m)
def rail(g,x,w,z,h=.917,sp=.289):
    g.block(x,0,z+.097,w,.197,.19,'warmcast')
    g.block(x,0,z+h,w+.062,.236,.125,'stonecap')
    if not art.mid:
        g.block(x,0,z+h*.5,w,.101,h*.72,'plaster');return
    n=max(1,round(w/sp))
    for i in range(1,n):spindle(g,x+w*(i/n-.5),z+.144,h-.161,'rawcast')
    for i in [-1,1]:
        u=x+i*(w*.5-.083)
        g.block(u,0,z+h*.5,.226,.217,h,'rawcast')
        g.block(u,0,z+h+.062,.316,.291,.119,'bone')

def tiles(f,w,d,x,v,z):
    f.block(x,v,z-.075,w,d,.148,'tilecream')
    if not art.mid:return
    nx=round(w/.617);ny=round(d/.617)
    a=w/nx;b=d/ny
    for i in range(nx):
        for j in range(ny):
            u=x+a*(i+.5-nx*.5);t=v+b*(j+.5-ny*.5)
            edge=min(i,j,nx-i-1,ny-j-1)
            m='tileblue' if not edge else 'rose' if edge==1 else 'tilecream' if (i+j)%2 else 'linen'
            f.block(u,t,z-.013,a-.017,b-.017,.036,m)
            if art.high:
                points=[(u-.308*a,t),(u,t-.311*b),(u+.308*a,t),(u,t+.311*b)]
                panel([[f(*points[i],z+.009) for i in row] for row in [[0,1],[3,2]]],'tilecream' if edge<2 else 'tileblue' if (i+j)%2==0 else 'rose',True)
                f.block(u,t,z+.01,a*.108,b*.108,.007,'tilecream')
def plaster_rose(f,x,v,z,r):
    for rr,k,y,m in [(1,.019,.056,'warmcast'),(.842,.041,.049,'bone'),(.721,.08,.054,'plaster'),(.324,.127,.059,'stonecap')]:
        f.line((x,v,z-k),(x,v,z-k-y),r*rr,m,20 if art.high else 9)
    if art.mid:
        for j in range(12):
            u=x+.49*r*cos(tau*j/12);t=v+.49*r*sin(tau*j/12)
            f.ball(u,t,z-.139,r*.149,r*.149,.054,'bone' if j%2 else 'stonecap',7,4)
        f.ball(x,v,z-.213,r*.137,r*.137,.136,'bronze',8,4)
        f.ball(x,v,z-.382,r*.147,r*.147,.16,'cream',9,5)

def bow(f,z,rise,n):
    def arc(i,t=.0):
        a=pi*(i/n-.5)
        return (4.967+t)*sin(a),5.635+(3.972+t)*cos(a)
    def ring(t,y):return [f(*arc(i,t),z+y) for i in range(n+1)]
    def band(t,y,h,m):
        upper=ring(t,y+h);lower=ring(t,y)
        panel([lower,upper],m)
        craft.part.add(upper,[tuple(range(n+1))],m)
        craft.part.add(lower,[tuple(reversed(range(n+1)))],m)
    band(.022,-.235,.243,'plaster')
    band(.151,-.074,.151,'stonecap')
    if rise==0:band(-.154,-2.673,2.474,'stone')
    for i in range(n):
        a,b=arc(i);u,v=arc(i+1)
        if rise>0:
            for y,r,m in [(.11,.095,'warmcast'),(.951,.086,'plaster'),(1.039,.046,'bone')]:
                f.line((a,b,z+y),(u,v,z+y),r,m,6)
            if art.mid:
                for j in range(2 if art.high else 1):
                    x,q=arc(i+.5*j)
                    spindle(Facade(0,q),x,z+.182,.739,'plaster')
            else:
                panel([[f(x,q,z+y) for x,q in [(a,b),(u,v)]] for y in [.124,.941]],'plaster')
        if rise==3:continue
        if art.mid and i%2==0:
            f.block(a,b,z-.221,.181,.181,.223,'stonecap')
    if rise==3:return
    for t in [-1.388,-.956,-.515,.515,.956,1.388]:
        x,v=arc((t/pi+.5)*n,-.426)
        g=Facade(0,v)
        pilaster(g,x,0,z+.055,pitch-.207,.211 if not rise else .181,'bone')
    if art.mid:
        plaster_rose(f,0,7.658,z+pitch-.264,.611)

def sweep(f,parts,walks):
    segment('弧廊 · 三层水刷石与瓶式栏杆')
    for i in range(4):bow(f,base+pitch*i,i,26 if art.mid else 12)
    for t in [-1.388,-.956,-.515,.515,.956,1.388]:
        x=4.541*sin(t);v=5.635+3.546*cos(t)
        parts.append([x,v,.619,.624,0,top])
    segment('入口 · 弧形花岗岩踏跺')
    def edge(x):return 5.635+3.972*sqrt(max(0,1-(x/4.967)**2))
    n=28 if art.mid else 14
    for j in range(n):
        a=7.881*(j/n-.5);b=a+7.881/n
        for k in range(8):
            h=base-(base-ground)*(k+.711)/8
            def q(x,dy,y):return f(x,edge(x)+.351*dy,y)
            panel([[q(x,t,h) for x in [a,b]] for t in [k-.117,k+1.015]],'salt' if k%2 else 'limestone',True)
            panel([[q(x,k+1,y) for x in [a,b]] for y in [h-.216,h]],'bluegrey')
            if art.high:tube(q(a,k+.967,h),q(b,k+.967,h),.021,'stonecap',5)
            if j in [0,n-1]:
                x=a if not j else b
                panel([[q(x,i,t) for i in [k,k+1]] for t in [ground-.188,h]],'stone',j!=0)
    for i in range(24):
        u=9.92*((i+.5)/24-.5);v=edge(u)
        walks.append([u,5.59,v+.034,9.92/24+.009,base,base])
        if abs(u)<3.941:walks.append([u,v-.044,v+2.804,9.92/24+.015,base,ground])
    for s in [-1,1]:
        x=s*3.843
        for j in range(3):
            v=edge(x)+j*1.287
            h=base-(j*.446+.149)
            f.block(x,v,h+.269,.269,.269,.991,'rawcast')
            f.ball(x,v,h+.851,.156,.159,.168,'stonecap')
        f.beam((x,edge(x),base+.612),(x,edge(x)+2.686,base-.351),.124,'bone')

def doorway(g,x,z,w,label,parts,side):
    g.block(x,.137,z+3.549,w+1.513,.617,.926,'stone')
    g.block(x,.207,z+3.971,w+1.841,.784,.19,'bone')
    g.block(x,.399,z+3.441,w+1.167,.292,.763,'stonecap')
    art.lettering(g,label,x,.557,z+3.441,w-.116,.593,'espresso')
    for s in [-1,1]:
        u=x+s*(w*.5+.273)
        g.block(u,.142,z+1.612,.588,.592,3.189,'limestone')
        g.block(u,.46,z+1.65,.312,.061,2.657,'stonecap')
        g.block(u,.23,z+.218,.727,.788,.442,'stone')
        g.block(u,.316,z+3.056,.791,.682,.184,'rawcast')
        g.block(u,.212,z+.514,.681,.691,.16,'bone')
        g.block(x+s*(w*.5-.162),-.922,z+1.509,.193,2.027,3.044,'espresso')
        if art.mid:
            for i in range(4):
                g.block(x+s*(w*.5-.261),-.911,z+.464+i*.688,.07,1.706,.572,'cacao')
                g.block(x+s*(w*.5-.31),-.922,z+.464+i*.688,.051,1.568,.471,'wood')
            for j in range(7):
                rosace(g,u,.498,z+.733+j*.323,.095,'rawcast')
            rosace(g,u,.559,z+3.438,.213,'bone')
        p=g(x+s*(w*.5-.17),-.903,0)
        parts.append([p.x,-p.y,.299,2.063,0,z+3.105])
def suite(g,w,z,n,levels,omit=0):
    for k in range(levels):
        b=z+k*pitch
        for i in range(n):
            x=(i+.5-n*.5)*w/n
            if abs(x)<omit:continue
            window(g,x,b+1.926,1.436,2.126,k==levels-1,lit=(i+k*7)%6==2)
        awning(g,w,b+pitch)
    g.block(0,.174,z+.178,w,.446,.371,'taupe')
    for s in [-1,1]:
        g.block(s*(w*.5-.246),.134,z+pitch*levels*.5,.486,.368,pitch*levels,'bone')
        if art.mid:
            for j in range(levels*7):
                g.block(s*(w*.5-.327),.276,z+.274+j*pitch/7,.641,.171,.456,'shell')
def front():
    f=Facade(0,0);parts=[];walks=[];heads=[]
    segment('前门楼 · 三层横屋与贯通门厅')
    z=base
    for s in [-1,1]:
        f.block(10.487*s,0,(z-3.71)*.5,20.979,11.4,z+3.697,'stone')
        f.block(12.311*s,0,(z+top)*.5,17.327,11.4,3*pitch,'plaster')
        parts.append([s*12.311,0,17.327,11.402,0,top])
    f.block(0,0,z+2*pitch,7.371,11.398,2*pitch+.167,'plaster')
    heads.append([0,0,7.347,11.393,0,top])
    walks.append([0,-5.71,5.719,7.332,z,z])
    tiles(f,7.289,11.381,0,0,z)
    for s in [-1,1]:
        g=Facade(-s*pi*.5,-3.657)
        for i in [-1,0,1]:
            window(g,3.678*i,z+1.899,1.369,2.029,True,lit=True)
        g=Facade(pi*.5*s,20.972)
        suite(g,11.4,z,3,3)
        for v in [-4.177,-1.454,1.454,4.177]:
            f.block(0,v,z+pitch-.213,7.38,.239,.295,'warmcast')
    for v in [-2.764,0,2.764]:
        if art.mid:plaster_rose(f,0,v,z+pitch-.09,.917)
    for t in [-1,1]:
        g=Facade(0 if t>0 else pi,5.699)
        doorway(g,0,z,3.876,'弘农世家' if t>0 else '六也亭',parts,t)
        for s in [-1,1]:
            x=2.872*s
            g.block(x,.087,z+1.603,1.604,.248,3.268,'plaster')
            parts.append([x,t*5.633,1.652,.44,0,z+3.28])
            stained(g,x,z+1.902,1.091,1.461,3)
        if t>0:
            suite(g,28.639,z,8,3,4.852)
        else:
            suite(g,41.938,z,12,3,4.217)
        for j in range(1,3):
            y=z+j*pitch
            window(g,0,y+1.58,2.277,2.994,True,'cacao')
            for s in [-1,1]:
                stained(g,s*2.463,y+1.907,1.652,1.989)
        if t<0:
            for j in range(1,3):
                y=z+j*pitch
                g.block(0,1.065,y-.145,23.497,2.236,.292,'bone')
                rail(Facade(pi,7.728),0,23.084,y)
            for j in range(-3,4):
                if not j:continue
                x=3.743*j
                for i in range(3):
                    pilaster(g,x,1.903,z+i*pitch,pitch-.077,.164,'bone')
                parts.append([x,-7.611,.461,.471,0,top])
            g.block(0,1.023,top-.108,23.376,2.36,.351,'bone')
        else:
            for s in [-1,1]:
                for j in range(3):
                    y=z+j*pitch
                    for i in [5.226,9.267,13.364]:
                        pilaster(g,i*s,.384,y,pitch-.126,.163,'bone')
            for j in [0,1,2]:
                y=z+j*pitch+3.425
                for s in [-1,1]:rosace(g,s*2.691,.291,y,.221,'stonecap')
    segment('屋顶花栏与内院短阶')
    f.block(0,0,top-.107,42.497,11.941,.199,'rawcast')
    f.block(0,0,top+.029,42.236,11.773,.099,'stonecap')
    for s in [-1,1]:
        for u,p in ([(0,41.899)] if s<0 else [(-12.717,16.474),(12.717,16.474)]):
            f.block(u,s*5.623,top+.498,p,.288,.928,'plaster')
            f.block(u,s*5.623,top+.989,p+.166,.467,.096,'bone')
        f.block(s*20.815,0,top+.498,.282,11.045,.947,'plaster')
        if art.mid:
            for j in range(-9,10):
                if s>0 and abs(j)<=2:continue
                g=Facade(0 if s>0 else pi,5.761)
                g.block(2.114*j,.041,top+.554,1.689,.11,.548,'warmcast')
                rosace(g,2.114*j,.097,top+.547,.178,'bone')
    steps(Facade(pi,0),0,6.494,5.7,6.332,z,inner,2)
    walks.append([0,-6.338,-5.69,6.523,inner,z])
    sweep(f,parts,walks)
    plan('front',parts,heads,walks)

def towers(k):
    if k in ('left','right'):
        tower(k,1 if k=='right' else -1)
        return '杨家大楼六也亭'+('东' if k=='right' else '西')+'八角楼'
    if k=='crown':crown();return '杨家大楼六也亭屋顶凉亭'
    return compound(k)

def cartouche(g,v,y,left):
    # Shallow architectural relief between the windows. Wing feathers,
    # a folded robe and the two small lions are separate from the frame.
    g.block(0,v,y,2.834,.167,1.101,'stonecap')
    g.block(0,v+.091,y,2.637,.078,.914,'warmcast')
    for s in [-1,1]:
        g.block(0,v+.119,y+s*.483,2.719,.091,.054,'bone')
        g.block(s*1.307,v+.123,y,.069,.091,.91,'bone')
    if not art.mid:return
    def b(u,t,z,w,d,h,m='bone',n=7):
        g.ball(u,t+v,y+z,w,d,h,m,n,4)
    def line(u,q,r,m='bone',end=None):
        g.line((u[0],v+u[1],y+u[2]),(q[0],v+q[1],y+q[2]),r,m,6,end)
    b(0,.183,.214,.103,.061,.117)
    b(0,.151,.29,.106,.071,.071,'rawcast')
    b(0,.157,.027,.119,.08,.142)
    line((0,.174,-.029),(.047*left,.153,-.283),.098,'bone',.193)
    for s in [-1,1]:
        for j in range(5):
            line((s*.082,.146,.04-j*.033),(s*(.582-j*.046),.173,.377-j*.12),.054,'stonecap',.013)
        line((s*.071,.227,.097),(s*.24,.218,.043),.044,'bone',.035)
        line((s*.24,.218,.043),(s*.326,.219,.124),.037,'bone',.031)
        line((s*.043,.151,-.244),(s*.131,.144,-.391),.046)
        if art.high:
            for j in range(3):
                line((s*j*.021,.259,-.021),(s*j*.062+.023*left,.277,-.282),.013,'shell',.018)
            b(s*.042,.242,.232,.012,.011,.009,'patina')
        for i in range(14):
            def q(t):return (s*(.302+t*.88),.181,.154+.194*sin(2*pi*t+.116))
            line(q(i/14),q((i+1)/14),.019 if i%2 else .024,'shell')
        b(s*.827,.161,-.121,.201,.074,.142)
        b(s*.659,.177,-.042,.122,.083,.114)
        b(s*.588,.229,-.053,.064,.046,.048)
        b(s*.632,.25,.003,.014,.016,.012,'patina')
        for t in [-1,1]:
            line((s*(.835+.097*t),.174,-.17),(s*(.835+.157*t),.177,-.313),.054,'bone',.034)
        line((s*1.021,.193,-.14),(s*1.131,.186,.075),.029,'stonecap')
        b(1.094*s,.194,.117,.07,.03,.048)
        if art.high:
            for j in range(8):
                a=tau*j/8
                b(s*(.675+.118*cos(a)),.179,-.023+.112*sin(a),.051,.029,.046,'shell')
                b(s*(.56+.083*j),.163,-.333+.031*cos(j),.091,.031,.029,'rawcast')

def tower(k,s):
    r=3.817;b=base;h=top+.636
    ap=r*cos(pi/8);span=2*r*sin(pi/8)
    segment('八角楼 · 花岗石墙裙与三层窗格')
    lathe(0,0,[(-3.711,r+.04),(b-.146,r+.075),(b+.16,r+.213),(b+.264,r+.113)],'stone',8)
    lathe(0,0,[(b+.204,r),(h,r)],'plaster',8)
    for j in range(1,4):
        y=b+pitch*j
        lathe(0,0,[(y-.164,r+.06),(y-.076,r+.199),(y+.018,r+.189),(y+.114,r+.072)],'bone',8)
        lathe(0,0,[(y+.119,r+.117),(y+.177,r+.116)],'patina',8)
    for i in range(8):
        g=Facade(i*pi*.25,ap)
        a=i*pi*.25+pi*.125
        u=r*sin(a);v=r*cos(a)
        f=Facade(0,v)
        f.block(u,0,(b+h)*.5,.224,.227,h-b,'stonecap')
        if i in [3,4,5] or i==(6 if s==1 else 2):continue
        for j in range(3):
            y=b+pitch*j
            window(g,0,y+1.876,1.533,2.116,False if j==0 else True,'pine' if j!=1 else 'ruby')
            if j==0:
                g.block(0,.144,y+.523,1.781,.267,.424,'rawcast')
                if art.mid:
                    for q in [-1,0,1]:rosace(g,q*.529,.252,y+.53,.144,'shell')
            if i==0 and j==0:
                segment('立面石雕 · 西式翼饰、舞绸与双狮')
                cartouche(g,.208,y+3.554,s)
                segment('八角楼 · 花岗石墙裙与三层窗格')
            else:
                g.block(0,.117,y+3.536,2.331,.212,.356,'rawcast')
                if art.mid:
                    for q in [-1,0,1]:rosace(g,q*.77,.219,y+3.543,.146,'bone')
    segment('八面短栏与挑檐齿饰')
    lathe(0,0,[(h-.276,r+.14),(h-.144,r+.359),(h-.057,r+.371),(h+.029,r+.152)],'bone',8)
    for i in range(8):
        g=Facade(i*pi*.25,ap)
        rail(g,0,span,h,.971,.29)
        if art.mid:
            for j in range(-3,4):
                g.block(.395*j,.157,h-.407,.192,.338,.254,'warmcast')
            g.ball(span*.5,0,h+1.157,.154,.163,.214,'bone',9,6)
    # Union of crossed rectangular strips approximates a regular octagon.
    parts=[[0,0,ap*2,span,0,h],[0,0,span,ap*2,0,h]]
    for t in [-1,1]:parts.append([0,0,ap*2,span,t*pi/4,h])
    plan(k,parts,[])



def rooftop_lion(f,x,v,z,s):
    g=Facade(0,v,z,x)
    g.ball(0,0,.391,.294,.386,.372,'stone',11,6)
    g.ball(-s*.061,.093,.731,.316,.276,.268,'warmcast',11,6)
    for t in [-1,1]:
        g.line((t*.168,.171,.446),(t*.198,.32,.088),.099,'stone',8,.072)
        g.ball(t*.206,.325,.076,.097,.163,.074,'stonecap')
        g.ball(t*.191,-.132,.213,.143,.188,.169,'stone')
        g.ball(-s*.068+t*.126,.319,.769,.058,.065,.064,'bone')
        g.ball(-s*.093+t*.126,.371,.774,.022,.021,.026,'patina')
        g.ball(t*.16,.064,.911,.109,.077,.098,'warmcast')
    g.ball(-s*.09,.319,.681,.164,.088,.066,'stonecap')
    g.ball(-s*.09,.381,.702,.061,.059,.049,'rawcast')
    if art.mid:
        for j in range(14):
            t=tau*j/14
            g.ball(-s*.061+.306*cos(t),-.015,.741+.265*sin(t),.082,.092,.083,'stone',7,4)
def eagle(f,v,z):
    segment('屋脊 · 展翅雄鹰与双侧蹲狮')
    g=Facade(0,v,z)
    g.block(0,0,.211,2.114,1.319,.432,'warmcast')
    g.block(0,0,.454,2.221,1.393,.136,'stonecap')
    for s in [-1,1]:
        rooftop_lion(f,1.732*s,v,z,s)
        g.line((s*.269,.138,.543),(s*.211,.027,.896),.073,'rawcast',8,.127)
        g.ball(s*.257,.179,.574,.163,.207,.06,'stonecap')
        for i in range(3):
            g.line((s*.266+(i-1)*.06,.216,.61),(s*.266+(i-1)*.103,.41,.497),.031,'rawcast',6,.013)
    g.ball(0,0,1.226,.342,.374,.514,'stone',14,9)
    g.ball(0,.073,1.468,.422,.336,.329,'stone',14,8)
    g.line((0,.106,1.55),(-.104,.331,1.886),.237,'stonecap',10,.192)
    g.ball(-.114,.36,1.881,.227,.247,.22,'bone',12,8)
    g.line((-.223,.444,1.822),(-.431,.597,1.801),.094,'patina',8,.063)
    g.line((-.431,.597,1.801),(-.433,.606,1.716),.061,'patina',8,.015)
    for s in [-1,1]:
        g.ball(-.129+.146*s,.531,1.925,.042,.029,.036,'iron')
        g.line((s*.051,.026,1.389),(s*1.076,-.024,1.775),.222,'stone',10,.197)
        g.line((s*1.076,-.024,1.775),(s*1.771,.015,2.322),.197,'stone',10,.132)
        for i in range(11):
            t=i/10
            x=s*(.226+1.474*t);a=1.465+.542*t+.275*t*t
            y=.733+.891*t+.567*t*t
            b=(x,.007,a);q=(x+s*(.173+.82*t),-.299,y)
            g.line(b,q,.143 if i<8 else .123,'plaster' if i%2 else 'warmcast',9,.053)
            if art.mid:
                g.line((x,.116,a),(q[0],q[1]+.041,q[2]),.029,'stonecap',5,.013)
                g.line((x,.079,a+.027),((x+q[0])*.5,.012,(a+y)*.5),.107,'bone',7,.047)
        for i in range(5):
            g.line((s*(1.244+.131*i),-.046,2.013+.024*i),(s*(1.872+.166*i),-.163,2.872-.171*i),.112,'plaster',8,.043)
        for j in range(3):
            g.line((0,-.162,1.183),(s*(.138+.113*j),-.611,.522),.133,'stone',8,.071)

def crown():
    # The crowning rotunda follows the central bow. The household belfry
    # is a separate structure on the side block.
    f=Facade(0,0);z=top+.082;h=z+4.368
    segment('圆亭 · 承台与环形水刷石花栏')
    n=56 if art.high else 32 if art.mid else 16
    lathe(0,0,[(z-.118,3.979),(z+.077,4.146),(z+.289,4.121),(z+.343,3.952)],'plaster',n)
    for dz,r,t,m in [(.488,3.705,.076,'warmcast'),(1.213,3.705,.062,'stonecap'),(1.287,3.705,.042,'bone')]:
        for i in range(n):
            a=tau*i/n;b=tau*(i+1)/n
            f.line((r*cos(a),r*sin(a),z+dz),(r*cos(b),r*sin(b),z+dz),t,m,6)
    if art.mid:
        for j in range(80):
            t=tau*j/80
            spindle(Facade(t,3.702),0,z+.537,.638,'rawcast')
    segment('八柱环廊 · 楹联、拱券与额枋')
    for j in range(8):
        g=Facade(j*pi/4,3.315)
        u=3.315*math.tan(pi/8)
        if j in (0,7):
            q=Facade(0,3.315)
            x=u if j==0 else -u
            q.block(x,0,z+2.213,.443,.467,3.891,'plaster')
            q.block(x,0,z+.577,.576,.631,.529,'warmcast')
            q.block(x,0,h-.817,.61,.677,.347,'bone')
            q.block(x,.239,z+2.291,.312,.071,2.871,'bone')
            art.lettering(q,'只留清白遗子孙' if x<0 else '但得安闲消岁月',x,.297,z+2.248,.269,2.593,'espresso',True)
        else:pilaster(g,u,0,z+.306,3.681,.187,'bone')
        arch_open(g,0,.176,z+2.934,2*u-.296,.862,h-.137,.387,'plaster')
        g.block(0,0,h-.257,2*u+.407,.536,.413,'warmcast')
        if art.mid:
            for i in range(14):
                a=i*pi/14;b=(i+1)*pi/14
                g.line(((u-.164)*cos(a),.189,z+2.914+.861*sin(a)),((u-.164)*cos(b),.189,z+2.914+.861*sin(b)),.063,'bone',7)
            g.block(0,.218,h-.677,.177,.143,.384,'rawcast')
    segment('圆檐 · 卷草、花卉与盾徽')
    lathe(0,0,[(h-.262,3.834),(h-.211,4.172),(h-.037,4.27),(h+.031,4.171),(h+.495,4.149),(h+.608,4.339),(h+.696,4.367)],'plaster',n)
    lathe(0,0,[(h+.709,4.372),(h+.807,4.28),(h+.864,3.713)],'stonecap',n)
    if art.mid:
        for j in range(32):
            g=Facade(j*pi/16,4.144)
            g.block(0,.062,h-.302,.186,.213,.233,'rawcast')
            if j in (0,1,31):continue
            rosace(g,0,.034,h+.276,.214,'bone')
    g=Facade(0,4.132)
    g.block(0,.012,h+.249,3.451,.322,.871,'warmcast')
    g.block(0,.147,h+.247,3.147,.193,.689,'bone')
    art.lettering(g,'六也亭',0,.253,h+.266,2.736,.567,'espresso')
    for s in [-1,1]:
        for j in range(2):
            a=s*(.523+j*.077)
            p=Facade(a,4.149)
            for i in range(10):
                def tip(k):
                    t=.436*k;r=.318-.019*k
                    return (s*r*cos(t),.068,h+.276+r*sin(t))
                p.line(tip(i),tip(i+1),.028,'stonecap',6)
        g.beam((s*.211,.217,h+.768),(s*.185,.204,h+1.007),.086,'bone')
        g.beam((s*.197,.217,h+.747),(0,.216,h+.577),.081,'bone')
    eagle(f,2.975,h+.876)
    plan('crown',[],[[0,0,8.374,8.374,0,h+3.779]])

def compound(k):
    if k=='rear':rear();return '杨家大楼六也亭后厅楼'
    if k in ('east','west'):
        side(k,1 if k=='east' else -1)
        return '杨家大楼六也亭'+('东' if k=='east' else '西')+'边楼'
    return atrium(k)

def parlour(f,parts,z):
    from tanyue import table,armchair
    segment('后厅 · 花砖、灯花与红木桌椅')
    tiles(f,10.576,10.985,0,.108,z)
    for x in [-3.121,0,3.121]:
        for v in [-3.127,0,3.127]:
            if art.mid:plaster_rose(f,x,v,z+pitch-.215,.737 if x else .963)
    for s in [-1,1]:
        x=3.733*s
        for v in [-2.964,0,2.964]:
            pilaster(f,x,v,z,pitch-.108,.167,'bone')
            parts.append([x,v,.506,.511,0,z+pitch])
        g=Facade(-s*pi*.5,-5.294)
        for i in range(3):
            u=(i-1)*3.451
            window(g,u,z+1.776,1.517,2.63,arch=i!=1,mat='ruby' if i==1 else 'pine')
        for i in range(2):
            v=-1.654+i*3.254
            parts.append(table(f,x,v,.843,.818,z))
            for t in [-1,1]:
                y=v+t*.954
                armchair(Facade(s*pi*.5,0,z,x,-y))
                parts.append([x,y,.688,.682,0,z+1.143])
            if art.mid:
                lathe(x,-v,[(z+.927,.064),(z+.967,.073),(z+1.111,.11),(z+1.161,.061),(z+1.227,.055)],'tileblue',10)
                for j in range(3):
                    a=j*2.161
                    p=(x+.147*cos(a),v+.131*sin(a),z+1.478+.048*j)
                    f.line((x,v,z+1.194),p,.009,'leafdark')
                    f.ball(*p,.068,.074,.066,'rose' if j%2 else 'honey')
    g=Facade(0,-5.242)
    art.plaque(g,'清白传家',0,z+2.822,3.138,.831,'wood','gold')
    parts.append(table(f,0,-4.457,4.911,1.032,z))
    if art.mid:
        for j in range(-2,3):
            x=j*.878
            lathe(x,4.446,[(z+.923,.124),(z+1.077,.201),(z+1.249,.177),(z+1.326,.115),(z+1.374,.151)],'tropic' if j%2==0 else 'tilecream',12)
            lathe(x,4.446,[(z+1.264,.171),(z+1.284,.162)],'honey',12)
        for j in [-1,1]:
            stained(g,3.593*j,z+1.961,1.827,2.11,6)
    f.block(0,-5.524,z+pitch*.5,10.721,.396,pitch,'plaster')
    parts.append([0,-5.533,10.72,.39,0,z+pitch])
    for v in [-4.733,-1.589,1.589,4.733]:
        f.block(0,v,z+pitch-.276,10.592,.207,.389,'cacao')
def rear():
    f=Facade(0,0);z=base;parts=[];heads=[];walks=[]
    segment('后厅楼 · 七间格局与后窗')
    f.block(0,0,(z-3.414)*.5,41.956,11.479,z+3.293,'stone')
    f.block(0,0,z-.096,42.162,11.602,.171,'rawcast')
    for s in [-1,1]:
        x=s*13.136
        f.block(x,0,(z+top)*.5,15.684,11.4,3*pitch,'plaster')
        parts.append([x,0,15.684,11.4,0,top])
        suite(Facade(pi*.5*s,20.978),11.379,z,3,3)
    f.block(0,0,z+2*pitch-.069,10.618,11.407,2*pitch+.142,'plaster')
    heads.append([0,0,10.711,11.417,0,top])
    walks.append([0,-5.581,5.695,10.613,z,z])
    parlour(f,parts,z)
    suite(Facade(pi,5.702),41.957,z,12,3)
    segment('厅前 · 双层拱廊与三楼露台')
    g=Facade(0,5.701)
    for i in range(3):
        y=z+pitch*i
        for s in [-1,1]:
            for j in range(4):
                u=s*(7.246+j*3.319)
                if j==1:stained(g,u,y+2.042,1.646,1.913)
                else:window(g,u,y+1.928,1.676,2.052,i==2)
        if i:
            for u in [-3.462,0,3.462]:window(g,u,y+1.639,1.984,2.824,True,'ruby' if u==0 else 'pine')
        else:
            for s in [-1,1]:
                u=s*3.711
                g.block(u,0,z+1.998,3.376,.264,4.013,'plaster')
                parts.append([u,5.684,3.376,.304,0,z+4.015])
                stained(g,u,z+1.782,1.875,2.222,6)
            arch_open(g,0,.134,z+2.879,4.103,.983,z+pitch,.269,'warmcast')
        awning(g,41.939,y+pitch)
    col=Facade(0,7.679)
    for j in range(2):
        y=z+j*pitch
        for i in range(-3,4):
            u=i*3.431
            arch_open(col,u,.213,y+2.791,3.079,.926,y+pitch-.045,.411,'bone')
            if art.mid:
                for k in range(13):
                    a=pi*k/13;b=pi*(k+1)/13
                    col.line((u+cos(a)*1.529,.222,y+2.789+.921*sin(a)),(u+cos(b)*1.529,.222,y+2.789+.921*sin(b)),.071,'warmcast',6)
                col.block(u,.275,y+3.732,.247,.208,.353,'stonecap')
        for i in range(8):
            x=(i-3.5)*3.431
            pilaster(col,x,0,y,pitch-.289,.194,'plaster')
            col.block(x,0,y+3.248,.382,.448,1.169,'bone')
            if j==0:parts.append([x,7.672,.516,.517,0,z+pitch*2])
        col.block(0,-.821,y+pitch-.139,24.762,2.842,.299,'plaster')
        col.block(0,.521,y+pitch-.168,24.842,.217,.164,'stonecap')
        for i in range(-3,4):rail(col,3.431*i,2.978,y+pitch,.895)
    f.block(0,6.959,z-.426,24.741,2.735,.848,'stone')
    walks.append([0,5.618,8.357,24.786,z,z])
    f.block(0,7.013,z-.061,24.788,2.807,.125,'stonecap')
    steps(f,0,22.841,8.397,9.038,z,inner,2)
    walks.append([0,8.349,9.058,22.897,z,inner])
    for s in [-1,1]:
        f.block(0,s*5.539,top+.471,41.922,.268,.924,'warmcast')
        f.block(0,s*5.539,top+.961,42.101,.436,.113,'bone')
        f.block(s*20.793,0,top+.449,.31,11.293,.917,'plaster')
    f.block(0,0,top+.046,41.99,11.183,.108,'rawcast')
    segment('屋顶 · 线脚山花与瓶饰')
    f.block(0,5.492,top+1.165,10.102,.464,1.513,'plaster')
    for s in [-1,1]:
        f.beam((0,5.492,top+2.845),(5.261*s,5.492,top+1.875),.239,'bone')
        f.line((4.896*s,5.533,top+1.899),(4.896*s,5.533,top+2.289),.162,'bone',9,.077)
        f.ball(4.896*s,5.533,top+2.33,.156,.16,.18,'stonecap')
    craft.part.add([f(u,y,h) for u,y,h in [(-5,5.5,top+1.889),(5,5.5,top+1.889),(0,5.5,top+2.844)]],[(0,1,2),(2,1,0)],'plaster')
    rosace(Facade(0,5.671),0,.083,top+1.944,.592,'bone')
    plan('rear',parts,heads,walks)

def side(k,s):
    w=8.596;d=22.174;z=base;h=z+2*pitch
    f=Facade(0,0);parts=[];walks=[];heads=[]
    segment('二层边楼 · 绿百叶、石材窗套与暖灰线脚')
    f.block(0,0,(z-3.37)*.5,w,d,z+3.292,'stone')
    f.block(0,0,(z+h)*.5,w,d,h-z,'plaster')
    parts.append([0,0,w,d,0,h+.924])
    outer=Facade(s*pi*.5,w*.5)
    suite(outer,d,z,6,2)
    g=Facade(-s*pi*.5,w*.5)
    for j in range(2):
        y=z+pitch*j
        for i in range(6):
            v=(i-2.5)*3.452
            if i%3==1:
                window(g,v,y+1.578,1.694,3.014,True,'ruby')
            elif (i+s)%3==0:stained(g,v,y+1.859,1.743,1.835,5)
            else:window(g,v,y+1.932,1.482,2.077,j==1)
        awning(g,d,y+pitch)
    for t in [-1,1]:
        f.block(w*.465*t,0,h+.447,.284,d,.881,'rawcast')
        f.block(w*.465*t,0,h+.936,.431,d,.127,'bone')
    f.block(0,0,h+.059,w+.081,d,.161,'stonecap')
    segment('天井回廊 · 二层观景廊与旋梯接台')

    y=z+pitch
    lane=-5.74*s;edge=-7.24*s
    f.block(lane,0,y-.133,3.241,17.475,.286,'plaster')
    f.block(lane,0,h-.129,3.289,17.613,.264,'bone')
    col=Facade(-s*pi*.5,7.241)
    for v in [-8.234,-5.916,-4.02,-1.348,1.342,4.019,6.243,8.366]:
        for i in [0,1]:
            pilaster(f,edge,v,inner if not i else y,pitch+.164 if not i else pitch-.144,.143,'bone')
        parts.append([edge,v,.439,.467,0,h])
    for i,(a,b) in enumerate([(-8.218,-5.916),(-5.916,-4.028),(-1.348,1.347),(1.347,4.019),(4.019,6.243),(6.243,8.366)]):
        u=s*(a+b)*.5
        rail(col,u,b-a-.257,y,.968)
        if a<0:
            parts.append([edge,(a+b)*.5,.176,b-a,0,y+1.021])
        if art.mid:
            plaster_rose(f,lane,(a+b)*.5,h-.277,.442)
            col.block(u,.081,h-.42,b-a,.363,.358,'rawcast')
            rosace(col,u,.269,h-.412,.167,'bone')
    for a in [-8.343,-1.337]:
        g=Facade(0,a)
        rail(g,lane,2.936,y,.966)
        parts.append([lane,a,2.886,.167,0,y+1.033])
    walks.append([lane,-8.343,-1.337,3.244,y,y])
    # Ground-level side rooms and display cases underneath the upper landing.
    f.block(lane,-4.868,(y+inner)*.5,2.743,6.921,y-inner-.187,'warmcast')
    for a in [-1.368,-8.366]:
        g=Facade(0 if a>-2 else pi,abs(a))
        stained(g,lane*(1 if a>-2 else -1),z+1.985,1.729,1.702)
    for a in [-7.081,-4.867,-2.244]:
        u=s*a
        g=Facade(-s*pi*.5,7.129)
        window(g,u,z+1.91,1.151,2.116,True,'pine')
    heads.append([lane,0,3.11,17.452,0,h])
    plan(k,parts,heads,walks)

def atrium(k):
    if k in ('east-stair','west-stair'):
        s=1 if k=='east-stair' else -1
        spiral(k,s)
        return '杨家大楼六也亭'+('东' if s>0 else '西')+'旋梯'
    if k=='yard':yard();return '杨家大楼六也亭内天井'
    return neighbours(k)

def spiral(k,s):
    from math import atan2
    f=Facade(0,0)
    n=25;bottom=inner;y=base+pitch;dy=(y-bottom)/n
    r1=1.871;r2=3.519
    parts=[];walks=[]
    def xy(i,r):
        t=pi*i/n
        return (-s*r*sin(t),r*cos(t))
    def p(i,r,z):return f(*xy(i,r),z)
    def level(i):return bottom+i*dy
    segment('旋梯 · 放射式踏板与弧形梯梁')
    for i in range(n):
        high=level(i+.758)
        for j in range(2):
            a=i+j*.5;b=a+.5
            lo=[p(a,r1,level(a)-.337),p(a,r2,level(a)-.337)]
            hi=[p(b,r1,level(b)-.337),p(b,r2,level(b)-.337)]
            A=[p(a,r1,high),p(a,r2,high)];B=[p(b,r1,high),p(b,r2,high)]
            panel([A,B],'salt' if i%3 else 'limestone',s>0)
            panel([lo,hi],'warmcast',s<0)
            panel([[lo[0],hi[0]],[A[0],B[0]]],'rawcast',s>0)
            panel([[lo[1],hi[1]],[A[1],B[1]]],'plaster',s<0)
            if j==0:
                panel([lo,A],'bluegrey',s<0)
                if art.mid:tube(A[0],A[1],.029,'bone',6)
            if j==1 and i==n-1:panel([hi,B],'warmcast',s>0)
        segment('旋梯 · 内外花瓶柱与扶手')
        for r in (r1,r2):
            for delta,thick,m in [(-.228,.082,'stonecap'),(.147,.092,'plaster'),(1.114,.069,'stonecap')]:
                tube(p(i,r,level(i)+delta),p(i+1,r,level(i+1)+delta),thick,m,7)
            x,v=xy(i+.5,r)
            if art.mid:spindle(Facade(0,v),x,level(i+.5)+.164,.924,'warmcast')
            if r==r2 or i%2==0:parts.append([x,v,.233,.241,0,level(i+.5)+1.124])
        segment('旋梯 · 放射式踏板与弧形梯梁')
    for i in [0,n]:
        for r in [r1,r2]:
            x,v=xy(i,r);z=level(i)
            f.block(x,v,z+.427,.248,.232,1.4,'plaster')
            f.ball(x,v,z+1.181,.157,.156,.166,'bone')
    segment('旋梯 · 侧面圆拱与落地支柱')
    for i in [7.5,12.5,17.5]:
        x,v=xy(i,2.711)
        pilaster(f,x,v,bottom,level(i)-bottom-.279,.135,'warmcast')
    # Scan-convert the semicircular walk to narrow strips at the same angles
    # as the stone treads. There is no overlapping ceiling below this flight.
    count=11
    for j in range(count):
        x=(j+.5)*r2/count
        a=sqrt(max(0,r1*r1-x*x));b=sqrt(max(0,r2*r2-x*x))
        for t in [-1,1]:
            def h(v):return bottom+(y-bottom)*atan2(x,v)/pi
            u=t*a;v=t*b
            div=max(1,ceil(abs(h(u)-h(v))/.278))
            for q in range(div):
                m=min(u,v)+abs(v-u)*q/div
                e=m+abs(v-u)/div
                walks.append([-s*x,m-.011,e+.011,r2/count+.021,h(m),h(e)])
    plan(k,parts,[],walks)

def yard():
    z=inner;f=Facade(0,0)
    segment('内天井 · 水磨石板、明沟和回纹边饰')
    f.block(0,0,(z-3.15)*.5,24.793,22.207,z+2.946,'stone')
    f.block(0,0,z-.091,24.813,22.236,.161,'bluegrey')
    if not art.mid:
        f.block(0,0,z-.035,24.811,22.23,.078,'salt')
        lathe(0,0,[(z+.006,1.939),(z+.014,1.934)],'emerald',12)
        plan('yard',[],[],[[0,-11.122,11.116,24.792,z,z]])
        return
    if not art.high:f.block(0,0,z-.035,24.811,22.23,.078,'salt')
    for i in range(26 if art.high else 0):
        for j in range(23):
            x=.953*(i-12.5);v=.962*(j-11)
            if abs(x)<2.53 and abs(v)<2.644:continue
            c='warmcast' if i in [4,21] or j in [4,18] else ['salt','limestone','taupe','limestone'][(j*3+i*7)%4]
            f.block(x,v,z-.033,.937,.946,.071,c)
    for s in [-1,1]:
        f.block(0,6.22*s,z+.008,15.341,.236,.031,'grey')
        f.block(s*7.594,0,z+.008,.234,12.397,.032,'grey')
        for j in range(10 if art.mid else 0):
            x=(j-4.5)*1.439
            f.block(x,6.23*s,z+.027,.367,.179,.024,'iron')
            for q in range(-2,3):
                f.block(x+.064*q,6.23*s,z+.048,.025,.183,.023,'rawcast')
    segment('天井中心 · 八瓣拼花')
    f.block(0,0,z-.033,5.756,4.991,.077,'tilecream')
    for i in range(4):
        g=Facade(pi*i*.5,0)
        g.block(0,2.296,z+.011,4.772,.149,.016,'tileblue')
        for j in range(-5,6):
            g.block(.401*j,2.119,z+.015,.201,.144,.014,'rose')
    lathe(0,0,[(z+.013,1.958),(z+.027,1.957)],'emerald',32)
    lathe(0,0,[(z+.027,1.848),(z+.038,1.848)],'tilecream',32)
    for j in range(8):
        g=Facade(j*pi*.25,0)
        for s in [-1,1]:
            panel([[g(0,1.799,z+.049),g(s*.409,1.163,z+.049)],[g(0,.913,z+.049),g(s*.299,.731,z+.049)]],'rose' if j%2 else 'tileblue',s<0)
            panel([[g(0,.913,z+.053),g(s*.299,.731,z+.053)],[g(0,.277,z+.053),g(s*.076,.275,z+.053)]],'tropic',s<0)
    lathe(0,0,[(z+.051,.327),(z+.062,.327)],'honey',12)
    plan('yard',[],[],[[0,-11.122,11.116,24.792,z,z]])

def neighbours(k):
    if k=='well':well();return '杨家大楼天井古井'
    if k=='annex':annex();return '杨家大楼东副楼'
    return oldhouses(k)
def well():
    f=Facade(0,0);z=inner
    segment('井栏 · 花岗岩束腰、压口与绳痕')
    lathe(0,0,[(z+.014,1.102),(z+.113,1.131),(z+.178,.961),(z+.189,.642),(z+.194,.46)],'stone',8,caps=False)
    lathe(0,0,[(z+.163,.691),(z+.221,.724),(z+.278,.675),(z+.332,.633),(z+.689,.631),(z+.714,.738),(z+.872,.721),(z+.883,.531),(z+.828,.486),(z+.091,.481)],'taupe',18 if art.mid else 10,caps=False)
    lathe(0,0,[(z+.071,.478),(z+.149,.478)],'pond',18)
    if art.mid:
        for j in range(3):
            g=Facade(-.32+.177*j,0)
            g.line((0,.537,z+.878),(0,.715,z+.88),.018,'grey',5)
        for i in range(5):
            t=tau*i/5
            f.line((.261*cos(t),.261*sin(t),z+.15),(.257*cos(t+1.23),.257*sin(t+1.23),z+.15),.009,'tropic',5)
        segment('木桶 · 铁箍、绳结')
        x=-.915;v=.873
        lathe(x,-v,[(z+.017,.17),(z+.34,.219),(z+.351,.217),(z+.346,.19),(z+.051,.155)],'cacao',12,caps=False)
        lathe(x,-v,[(z+.018,.165),(z+.049,.165)],'espresso',12)
        for y,r in [(.09,.192),(.273,.22)]:
            lathe(x,-v,[(z+y-.018,r),(z+y+.013,r)],'iron',12,caps=False)
        for i in range(10):
            def p(j):return x+.23*cos(j*pi/10),v,z+.283+.32*sin(j*pi/10)
            f.line(p(i),p(i+1),.015,'iron',6)
        for i in range(62 if art.high else 12):
            def q(j):return x-.511+.201*cos(j*.488),v+.178*sin(j*.488),z+.039+.0017*j
            f.line(q(i),q(i+1),.017,'rope',6)
    plan('well',[[0,0,1.562,1.565,0,z+.915]],[])

def annex():
    f=Facade(0,0);z=3.121;h=z+2*pitch
    parts=[];walks=[]
    segment('东副楼 · 三座朝西的大门与共用前廊')
    f.block(0,0,(z-3.642)*.5,45.026,12.746,z+3.49,'stone')
    f.block(0,0,z-.116,45.283,12.931,.247,'taupe')
    f.block(0,-1.166,z+pitch*1.5,45.004,10.393,pitch,'plaster')
    f.block(0,-5.984,z+pitch*.5,45.015,.811,pitch,'plaster')
    parts.append([0,-5.984,45.015,.838,0,h])
    walks.append([0,4.014,6.443,45.076,z,z])

    for index,(x,t) in enumerate([(-15.,1.363),(0.,1.007),(15.,.756)]):
        segment(['北门 · 木隔扇与绣架','中门 · 会客厅','南门 · 书案'][index])
        floor=Facade(0,0,0,x)
        tiles(f,4.818,9.629,x,-.781,z+.013)
        walks.append([x,-5.567,4.103,4.921,z,z])
        for s in [-1,1]:
            u=x+s*4.946
            f.block(u,-1.077,z+pitch*.5,5.107,10.214,pitch,'plaster')
            parts.append([u,-1.077,5.106,10.218,0,h])
            for j in [-1,1]:
                g=Facade(0,4.042)
                window(g,u+j*1.169,z+1.901,1.354,2.294,False)
            f.block(x+s*2.072,3.912,z+1.858,.626,.529,3.781,'bone')
            parts.append([x+s*2.072,3.931,.668,.614,0,z+3.792])
            for j in range(3):
                f.block(x+s*1.792,3.156,z+.611+j*1.079,.213,1.486,1.081,'cacao')
                f.block(x+s*1.662,3.156,z+.611+j*1.079,.079,1.221,.863,'espresso')
            parts.append([x+s*1.792,3.176,.251,1.536,0,z+3.294])
            pilaster(f,x+s*2.003,4.287,z,pitch-.12,.161,'bone')
            g=Facade(0,5.934)
            for i in [1,2]:
                u=x+s*(1.991 if i==1 else 5.726)
                for j in range(2):pilaster(g,u,0,z+pitch*j,pitch-.17,.158,'bone')
                parts.append([u,5.961,.443,.457,0,h])
            if art.mid:
                g=Facade(-s*pi*.5,-2.386,0,x)
                for j in [-2.93,.993]:
                    stained(g,j*s,z+2.107,2.204,1.679)
        g=Facade(0,4.074)
        arch_open(g,x,.093,z+2.853,3.571,.786,z+pitch,.377,'plaster')
        g.block(x,.312,z+3.826,3.589,.251,.278,'warmcast')
        stained(Facade(0,-5.594),x,z+2.096,2.881,1.745,7)
        if art.mid:
            for q in [-2.87,1.187]:plaster_rose(f,x,q,z+pitch-.029,.843)
        from tanyue import table,armchair
        parts.append(table(f,x,-3.947,3.354,.931,z))
        if index==1:
            for s in [-1,1]:
                armchair(Facade(.571*s,-1.712,z,x+s*.499))
                parts.append([x+s*1.421,-1.396,.744,.794,0,z+1.164])
                if art.mid:
                    lathe(x+s*1.09,3.941,[(z+.922,.129),(z+1.165,.205),(z+1.251,.178),(z+1.424,.095)],'tileblue',14)
        elif index==2:
            armchair(Facade(pi,2.981,z,x))
            parts.append([x,-2.981,.741,.797,0,z+1.186])
            for j in range(4):
                f.block(x+1,-4,z+.983+.077*j,.472,.316,.074,'tileblue' if j%2 else 'tilecream')
            f.block(x-.481,-3.924,z+.945,.738,.513,.019,'bone')
            f.line((x+.46,-4.034,z+.941),(x+.46,-4.034,z+1.138),.084,'tropic',10)
            for j in range(4):
                f.line((x+.46,-4.034,z+1.062),(x+.367+.062*j,-4.081,z+1.351),.014,'cacao',6)
        else:
            for s in [-1,1]:f.block(x+.941*s,-3.914,z+1.514,.073,.089,1.172,'cacao')
            f.block(x,-3.914,z+2.074,2.048,.087,.095,'cedar')
            if art.mid:
                for j in range(7):
                    f.block(x+.261*(j-3),-3.915,z+1.661,.254,.031,.789,['tropic','rose','ochre','linen'][j%4])
        steps(f,x,3.409,6.422,10.463,z,t,[10,12,13][index])
        walks.append([x,6.41,10.481,3.418,z,t])
    segment('外窗 · 西阳台、后窗、檐廊和女儿墙')
    suite(Facade(pi,6.393),45.089,z,14,2)
    for s in [-1,1]:
        g=Facade(pi*.5*s,22.513)
        for i in range(3):
            for j in range(2):
                window(g,(i-1)*3.157-s*.982,z+j*pitch+1.947,1.661,2.249,True)
    g=Facade(0,4.064)
    for i in range(13):
        x=(i-6)*3.346
        if i%3==0:
            window(g,x,z+pitch+1.612,1.695,2.921,True,'ruby')
        else:window(g,x,z+pitch+1.994,1.633,2.092)
    f.block(0,5.179,z+pitch-.142,45.225,2.71,.282,'bone')
    rail(Facade(0,6.204),0,44.751,z+pitch,.964,.327)
    f.block(0,0,h,45.497,13.009,.27,'stonecap')
    f.block(0,0,h+.147,45.726,13.33,.136,'rawcast')
    for s in [-1,1]:
        f.block(0,s*6.293,h+.729,45.038,.371,1.087,'plaster')
        f.block(0,s*6.293,h+1.267,45.332,.517,.143,'bone')
        f.block(s*22.336,0,h+.704,.358,12.518,1.046,'plaster')
    for x in [-15,0,15]:
        f.block(x,6.316,h+1.393,5.316,.329,1.244,'plaster')
        f.block(x,6.316,h+2.013,5.663,.597,.127,'bone')
        if art.mid:
            for j in range(-2,3):rosace(Facade(0,6.487),x+.918*j,.056,h+1.572,.279,'shell')
    plan('annex',parts,[[0,0,45.116,12.784,0,h]],walks)

def oldhouses(k):
    if k.startswith('house-'):
        from yangyuan import ancestral
        return ancestral(k)
    return other(k)

def other(k):
    if k=='service':service();return '杨家大楼护厝'
    if k=='steeple':steeple();return '杨家大楼护厝钟楼'
    if k=='passage':longhouse();return '杨家大楼走马楼'
    if k in ('old','new'):
        rowhouse(k,k=='old')
        return '杨家大楼'+('旧' if k=='old' else '新')+'回向房'
    return garden(k)

def service():
    f=Facade(0,0);z=.765;h=z+2*3.436
    parts=[];walks=[];heads=[]
    segment('护厝 · 上下层佣房与中段穿门')
    for s in [-1,1]:
        v=s*11.286
        f.block(0,v,(h-3.231)*.5,5.118,19.314,h+3.231,'warmcast')
        f.block(0,v,z-.741,5.269,19.384,1.576,'stone')
        parts.append([0,v,5.169,19.322,0,h])
        g=Facade(0 if s>0 else pi,20.953)
        window(g,0,z+1.462,1.331,2.782,True,'ruby')
        window(g,0,z+5.121,1.389,1.813,False)
    f.block(0,0,z+5.129,5.124,3.361,3.516,'plaster')
    f.block(0,0,-1.619,5.115,3.361,3.312,'stone')
    walks.append([0,-1.636,1.636,5.182,.044,.044])
    heads.append([0,0,5.337,3.336,0,h])

    segment('护厝 · 通风窗、遮阳挑檐与踏级')
    for s in [-1,1]:
        g=Facade(s*pi*.5,2.562)
        arch_open(g,0,.151,z+2.18,3.252,.848,z+3.545,.26,'bone')
        for j in range(-6,7):
            v=3.215*j
            if j:
                window(g,v,z+1.645,1.247,1.887,j%3==0)
                if art.mid:
                    g.block(v,.218,z+2.823,1.982,.496,.141,'stonecap')
                    g.block(v,.11,z+.436,1.613,.258,.279,'rawcast')
            window(g,v,z+5.122,1.344,1.837,False,'pine' if (j+s)%4 else 'ruby')
        for y in [z+3.248,h-.079]:
            g.block(0,.185,y,42.213,.568,.343,'bone')
            g.block(0,.391,y-.066,41.99,.199,.094,'patina')
        for j in range(4):
            u=s*(2.709+.31*j);y=.046-(j+.54)*.135
            f.block(u,0,y-.191,.323,2.908,.361,'stone')
            f.block(u,0,y-.044,.333,2.991,.081,'salt')
            walks.append([u,-1.492,1.492,.312,y,y])
    f.block(0,0,h+.091,5.817,42.475,.267,'rawcast')
    for s in [-1,1]:
        f.block(s*2.452,0,h+.521,.234,41.715,.761,'plaster')
        f.block(s*2.452,0,h+.966,.316,42.02,.132,'bone')
        f.block(0,20.843*s,h+.551,5.116,.244,.79,'plaster')
    plan('service',parts,heads,walks)

def steeple():
    f=Facade(0,0);z=.765+2*3.436+.227;h=z+4.326
    segment('钟楼 · 旧石柱与空悬梁')
    for s in [-1,1]:
        for t in [-1,1]:
            u=s*1.846;v=t*1.833
            f.block(u,v,z+.263,.604,.617,.516,'stone')
            f.block(u,v,z+2.101,.364,.401,3.339,'limestone')
            f.block(u,v,h-.496,.583,.623,.421,'stone')
            f.block(u,v,h-.334,.701,.754,.147,'bone')
        f.block(0,1.831*s,h-.205,4.473,.47,.491,'stone')
        f.block(1.839*s,0,h-.218,.461,4.425,.544,'stone')
        f.beam((1.839*s,1.84,h-1.118),(.972*s,1.84,h-.241),.177,'taupe')
        f.block(0,1.858*s,z+.928,3.876,.169,.146,'rawcast')
        f.block(1.834*s,0,z+.928,.166,3.793,.145,'rawcast')
    f.block(0,0,h-.481,4.147,.262,.292,'cacao')

    if art.mid:
        for i in range(12):
            a=tau*i/12;b=a+tau/12
            f.line((.138*cos(a),0,h-.694+.164*sin(a)),(.138*cos(b),0,h-.694+.164*sin(b)),.029,'iron',7)
        for j in range(7):
            f.ball(1.839+.102*sin(j*4.72),2.036,z+.773+j*.421,.046,.014,.035,'taupe',6,3)
        for i in range(4):
            g=Facade(i*pi*.5,1.833)
            for j in range(-3,4):spindle(g,j*.462,z+.119,.751,'rawcast')
    segment('钟楼 · 四坡压顶与小脊')
    for i in range(4):
        g=Facade(i*pi*.5,0)
        g.block(0,2.411,h+.073,4.96,.227,.212,'bone')
        def p(t,r):return g(t*(2.49-r*2.32),2.49-r*2.32,h+.191+.884*r+.123*t**6)
        panel([[p(t,j) for t in [-1,-.75,-.5,-.25,0,.25,.5,.75,1]] for j in [0,.5,1]],'rawcast')
        tube(p(1,0),p(1,1),.087,'stonecap',7)
        if art.mid:
            for j in range(1,16):tube(p(j/8-1,0),p(j/8-1,1),.04,'plaster',6)
    lathe(0,0,[(h+1,.293),(h+1.289,.274),(h+1.431,.155),(h+1.572,.052)],'stone',8)
    plan('steeple',[],[[0,0,4.934,4.923,0,h+1.617]])

def longhouse():
    from oldtown import gable as simple
    f=Facade(0,0);z=2.862;h=z+7.402
    parts=[];walks=[]
    segment('走马楼 · 连排门扇与共享外廊')
    f.block(0,0,(z-3.357)*.5,50,10.369,z+3.218,'stone')
    f.block(0,-1.349,(z+h)*.5,49.968,7.681,h-z,'plaster')
    parts.append([0,-1.351,49.986,7.689,0,h])
    f.block(0,3.856,z-.079,50.163,2.936,.169,'limestone')
    walks.append([0,2.463,5.321,50.169,z,z])
    for i in range(14):
        x=(i-6.5)*3.556
        g=Facade(0,2.509)
        for j in range(2):
            b=z+j*3.701
            g.block(x,0,b+.248,3.556,.256,.493,'taupe')
            g.block(x-.547,.149,b+1.384,1.468,.259,2.777,'stonecap')
            g.block(x-.547,.236,b+1.278,1.242,.254,2.559,'espresso')
            for s in [-1,1]:
                u=x-.547+s*.291
                g.block(u,.327,b+1.296,.537,.159,2.465,'cacao')
                if art.mid:
                    g.block(u,.404,b+.631,.418,.066,.92,'espresso')
                    g.block(u,.41,b+1.757,.406,.057,1.045,'wood')
                    g.ball(u-.202*s,.487,b+1.277,.036,.037,.036,'bronze')
            window(g,x+.851,b+1.68,.843,1.297,False,'pine')
            if art.mid:stained(g,x-.547,b+2.936,1.107,.327,4)
            g=Facade(0,2.509)
            window(Facade(pi,5.212),x,b+1.775,1.288,1.62,False,mat='pine' if j else 'cacao')
    f.block(0,3.986,z+3.586,50.267,2.981,.241,'plaster')
    segment('走马楼 · 连廊柱脚与木栏')
    g=Facade(0,5.048)
    for i in range(15):
        u=(i-7)*3.556
        for j in range(2):
            b=z+j*3.701
            g.block(u,0,b+1.804,.236,.271,3.656,'cacao')
            g.block(u,0,b+.274,.356,.365,.574,'stone')
            for s in [-1,1]:
                if abs(u+s*1.011)<25:
                    g.beam((u,.037,b+2.795),(u+s*.713,0,b+3.505),.117,'wood')
        parts.append([u,5.06,.38,.398,0,h])
        if i==14:continue
        x=u+1.778
        g.block(x,.129,z+4.586,3.617,.139,.14,'cedar')
        g.block(x,.129,z+4.141,3.621,.099,.114,'wood')
        if art.mid:
            for j in range(7):
                g.block(x+.439*(j-3),.124,z+4.163,.059,.067,.871,'cacao')
    g.block(0,0,h-.108,50.277,.371,.314,'wood')
    f.block(0,0,h-.126,50.354,10.538,.261,'warmcast')
    for x,b,n in [(-15.996,-.041,16),(1.778,.543,13),(15.996,1.232,9)]:
        steps(f,x,3.032,5.295,5.295+n*.291,z,b,n)
        walks.append([x,5.274,5.313+n*.291,3.042,z,b])
    segment('走马楼 · 连脊红瓦')
    simple(50.682,11.798,h,2.416,'ridge','roof','tile',.328)
    plan('passage',parts,[[0,3.984,50.334,3.424,0,h+2.43]],walks)

def rowhouse(k,old):
    from oldtown import gable as simple
    w=49.608 if old else 48.774
    n=14 if old else 13
    z=.418 if old else 3.479
    h=z+(3.86 if old else 4.098)
    f=Facade(0,0);parts=[];walks=[]
    segment('北排 · 红砖小间与廊前铺地')
    f.block(0,0,(z-3.918)*.5,w,8.317,z+3.897,'stone')
    f.block(0,-1.086,(h+z)*.5,w,6.127,h-z,'wall' if old else 'plaster')
    f.block(0,3.121,z-.074,w+.122,2.43,.152,'limestone')
    parts.append([0,-1.078,w,6.167,0,h])
    walks.append([0,1.933,4.312,w,z,z])

    for i in range(n):
        x=(i+.5)*w/n-w*.5
        g=Facade(0,1.993)
        g.block(x,0,z+.441,w/n,.278,.944,'taupe')
        if old:
            g.block(x-.539,.094,z+1.428,1.609,.399,2.899,'stone')
            g.block(x-.539,.196,z+1.321,1.337,.368,2.728,'espresso')
            for j in range(6):g.block(x-.539+(j-2.5)*.209,.396,z+1.364,.194,.117,2.67,'cacao' if j%2 else 'wood')
            art.lattice(g,x+.924,z+1.792,.992,1.291,3)
            g.block(x-.539,.377,z+2.851,1.842,.451,.239,'cedar')
        else:
            window(g,x-.601,z+1.412,1.496,2.726,True,'ruby')
            stained(g,x+1.047,z+1.799,1.123,1.221,4)

        g=Facade(pi,4.164)
        window(g,x,z+1.936,1.359,1.429,False,'ruby' if old else 'pine')
    for i in range(n+1):
        x=(i/n-.5)*(w-.332)
        if old:art.column(f(x,3.889,z),h-z-.337,.128,True,True)
        else:pilaster(f,x,3.884,z,h-z-.182,.137,'bone')
        f.block(x,0,h-.331,.208,8.46,.354,'wood' if old else 'warmcast')
        parts.append([x,3.883,.454,.442,0,h])
        if not old and i<n:
            g=Facade(0,3.863)
            arch_open(g,x+(w-.332)*.5/n,.213,z+2.581,(w-.332)/n-.314,.947,h-.13,.399,'plaster')
            g.block(x,.019,z+3.364,.349,.368,1.277,'bone')
    f.block(0,3.898,h-.263,w+.17,.367,.404,'wood' if old else 'bone')
    f.block(0,0,h-.068,w+.064,8.428,.132,'cedar')
    segment('北排 · 随坡递减的踏步')
    for i,t in zip(([1,6,12] if old else [1,6,11]),([-1.479,-.992,-.63] if old else [.181,.933,1.931])):
        x=(i+.5-n*.5)*w/n
        nsteps=ceil((z-t)/.184)
        steps(f,x,2.984,4.238,4.238+.284*nsteps,z,t,nsteps)
        walks.append([x,4.199,4.259+.284*nsteps,2.989,z,t])
    if old:
        segment('旧屋 · 赤瓦硬山')
        simple(w+.712,9.782,h,2.281,'ridge','roof','tile',.274)
    else:
        segment('新屋 · 灰塑女儿墙与斜砌花砖')
        f.block(0,0,h+.039,w+.658,8.911,.236,'bone')
        for s in [-1,1]:
            f.block(0,4.114*s,h+.249,w,.289,.263,'rawcast')
            f.block(0,4.114*s,h+.838,w+.046,.349,.126,'stonecap')
            if art.mid:
                for i in range(78):
                    x=(i+.5-39)*w/78
                    for j in [-1,1]:f.beam((x,4.114*s,h+.811),(x+.308*j,4.114*s,h+.307),.124,'warmcast')
            f.block(w*.495*s,0,h+.496,.251,8.296,.774,'bone')
    plan(k,parts,[[0,3.092,w,2.513,0,h+1.171]],walks)

def garden(k):
    if k=='apron':apron();return '杨家大楼大石埕'
    if k=='pool':pool();return '杨家大楼祖厝园池'
    if k=='trees':trees();return '杨家大楼花园与步道'
    if k=='marker':inscription();return '杨家大楼街口题名石'
    raise KeyError(k)

def apron():
    z=ground;w=45.676;d=37.134
    f=Facade(0,0)
    segment('前埕 · 长条花岗石与石条分缝')
    f.block(0,0,z-1.59,w,d,3.092,'stone')
    f.block(0,0,z-.083,w,d,.147,'taupe')
    if art.mid:
        n=28 if art.high else 14
        m=44 if art.high else 22
        for i in range(n):
            for j in range(m):
                x=w*((i+.5)/n-.5);v=d*((j+.5)/m-.5)
                c='bluegrey' if i in [1,n-2] or j in [1,m-2] else ['limestone','taupe','salt','limestone','salt'][(j*7+i*(j+2))%5]
                f.block(x,v,z-.026,w/n-.016,d/m-.017,.056,c)
        for s in [-1,1]:
            for x in [4.279,4.525,14.916,15.207]:
                f.block(s*x,.042,z+.008,.113,d-.138,.019,'grey')
    walks=[[0,-d*.5,d*.5,w,z,z]];parts=[]
    segment('沿街整幅踏道与东西接巷阶梯')
    incline(f,walks,w,18.55,21.312,z,.133,.016,7)
    for s in [-1,1]:
        n=8 if s<0 else 4
        t=-.205 if s<0 else .617
        for j in range(n):
            x=s*(w*.5+.344*(j+.5));b=z+(t-z)*(j+.725)/n
            f.block(x,0,b-1.191,.357,d,2.367,'grey')
            f.block(x,0,b-.048,.366,d,.098,'salt' if j%2 else 'limestone')
            walks.append([x,-d*.5,d*.5,.361,b,b])
        for j in range(6):
            x=s*21.283;v=-11.514+j*5.271
            f.block(x,v,z+.228,.468,.477,.468,'stone')
            f.block(x,v,z+.497,.521,.51,.139,'limestone')
            f.ball(x,v,z+.704,.249,.246,.247,'stone',10,6)
            parts.append([x,v,.571,.583,0,z+.942])
            if art.mid and j%3<2:
                for q in range(9):
                    def p(i):
                        a=i/9
                        return (x,v+a*5.271,z+.655-.936*a*(1-a))
                    f.line(p(q),p(q+1),.024,'iron',6)
                parts.append([x,v+2.635,.106,5.304,0,z+.479])
    plan('apron',parts,[],walks)

def pool():
    f=Facade(0,0);z=.294;parts=[];walks=[]
    segment('重修园池 · 围石、井栏与水面')
    for s in [-1,1]:
        f.block(6.104*s,0,z+.083,10.471,11.531,.225,'stone')
        f.block(6.104*s,0,z+.218,10.517,11.516,.073,'pond')
        f.block(s*11.477,0,z+.216,.474,12.061,.47,'limestone')
        f.block(s*11.477,0,z+.499,.544,12.264,.135,'stone')
        for t in [-1,1]:
            f.block(6.272*s,5.931*t,z+.227,10.912,.397,.477,'taupe')
            f.block(6.272*s,5.931*t,z+.477,10.943,.515,.109,'stone')
        parts.append([s*6.517,0,10.42,12.197,0,z+.489])
        if art.mid:
            for j in range(18):
                x=s*(6.222+3.616*cos(j*4.712+.395*j))
                v=4.001*sin(j*2.234)
                r=.209+.059*(j%3)
                f.ball(x,v,z+.264,r,r*.877,.014,'leaf' if j%3 else 'leafdark',10,3)
                if j%4==1:
                    f.line((x,v,z+.247),(x,v,z+.491),.014,'leafdark',5)
                    for i in range(7):
                        a=i*tau/7
                        f.line((x,v,z+.416),(x+.096*cos(a),v+.096*sin(a),z+.557),.052,'rose' if i%2 else 'marble',6,.032)

    segment('水上步道 · 条石板桥与短柱')
    for j in range(14):
        v=j-6.5;y=z+.211+.58*(1-(v/7)**2)
        f.block(0,v,y-.146,2.429,1.017,.318,'stone' if j%3 else 'limestone')
        walks.append([0,v-.509,v+.509,2.447,z+.21+.58*(1-((v-.5)/7)**2),z+.21+.58*(1-((v+.5)/7)**2)])
    for s in [-1,1]:
        for j in range(8):
            x=1.143*s;v=j*2-7;y=z+.231+.58*(1-(v/7)**2)
            f.block(x,v,y+.313,.156,.178,.979,'taupe')
            f.ball(x,v,y+.837,.127,.137,.148,'stone',8,5)
            if j<7:
                for t in [.327,.714]:
                    f.beam((x,v,y+t),(x,v+2,z+t+.232+.58*(1-((v+2)/7)**2)),.112,'limestone')
    plan('pool',parts,[],walks)

def trees():
    f=Facade(0,0);z=.294;w=66.106;d=32.38
    segment('西园 · 石埕、十字园路与泄水边沟')
    f.block(0,0,z-.992,w,d,1.927,'taupe')
    f.block(0,0,z-.057,w,d,.109,'salt')
    walks=[[0,-d*.5,d*.5,w,z,z]];parts=[]
    if art.mid:
        for j in range(30):
            v=d*((j+.5)/30-.5)
            f.block(0,v,z,.995*w,.022,.015,'bluegrey')
        for i in range(36):
            x=w*((i+.5)/36-.5)
            f.block(x,0,z,.029,d,.018,'bluegrey')
        for s in [-1,1]:
            f.block(0,9.037*s,z+.012,w-.23,.238,.041,'limestone')
            f.block(0,9.415*s,z+.023,w-.24,.092,.044,'bluegrey')
            for u in [-1,1]:
                x=s*18.076+3.014*u
                f.block(x,0,z+.011,.183,d,.044,'limestone')
                f.block(x+.271,0,z+.008,.081,d,.053,'bluegrey')
    incline(f,walks,w,16.169,17.892,z,-.114,.0026,3)
    for s in [-1,1]:
        b=-.867 if s<0 else -.606
        steps(Facade(pi,0),-s*16.515,33.043,16.174,17.791,z,b,7 if s<0 else 6)
        walks.append([s*16.515,-17.813,-16.17,33.056,b,z])
        for j in range(4):
            x=s*(33.202+.219*j);t=z-(.511 if s>0 else .786)*(j+.752)/4
            f.block(x,0,t-.242,.246,d,.48,'taupe')
            walks.append([x,-16.164,16.162,.236,t,t])
    material('bark','76614b',.902)
    material('shadeleaf','476437',.91)
    material('flower','c95368',.74)
    material('rim','8d5332',.832)
    segment('西园 · 月桂、灌木与树池')
    for s in [-1,1]:
        for j in range(4):
            x=s*(24.423+6.137*(j%2));v=(j//2-.5)*10.553
            f.block(x,v,z+.183,4.157,5.444,.324,'rim')
            f.block(x,v,z+.329,4.321,5.627,.139,'stone')
            f.block(x,v,z+.443,3.984,5.168,.184,'grass')
            parts.append([x,v,4.277,5.617,0,z+.65])
            f.line((x,v,z+.437),(x+.151*s,v,z+3.817),.222,'bark',9,.125)
            for i in range(6):
                a=i*2.449+j
                u=x+cos(a)*(1.327-.094*i);q=v+sin(a)*(1.433-.102*i);h=z+3.389+i*.302
                f.line((x+.112*s,v,z+1.814+.25*i),(u,q,h),.123,'bark',7,.038)
                f.ball(u,q,h,1.194,1.311,1.046,'leaf' if i%3 else 'shadeleaf',8 if art.mid else 5,5 if art.mid else 3)
                if art.high:
                    for t in range(4):
                        b=t*1.713+i
                        f.ball(u+.816*cos(b),q+.719*sin(b),h+.381,.723,.687,.69,'leaf' if t%2 else 'shadeleaf',7,4)
            if art.mid:
                for i in range(10):
                    a=tau*i/10;u=x+1.492*cos(a);q=v+2.131*sin(a)
                    f.ball(u,q,z+.638,.414,.434,.391,'leafdark',7,4)
                    if art.high:
                        for n in [-1,0,1]:f.ball(u+n*.167,q+.17*cos(i+n),z+.947,.061,.063,.059,'flower',6,4)
        for j in [-1,1]:
            x=s*12.987;v=j*4.071
            f.block(x,v,z+.361,.718,3.104,.128,'limestone')
            for a in [-1,1]:f.block(x,v+a*1.261,z+.173,.506,.194,.341,'stone')
            parts.append([x,v,.738,3.083,0,z+.438])
    plan('trees',parts,[],walks)

def inscription():
    z=ground;g=Facade(0,0)
    segment('入口 · 游戏导览题名石')
    g.block(0,0,z+.121,4.243,1.223,.241,'stone')
    g.block(0,0,z+.276,3.988,1.127,.127,'taupe')
    g.block(0,0,z+.787,3.686,.616,1.063,'bluegrey')
    g.block(0,0,z+1.362,3.913,.828,.123,'stone')
    for s in [-1,1]:
        p=Facade(0 if s==1 else pi,.321)
        art.lettering(p,'杨家大楼',0,.031,z+.947,2.837,.504,'tilecream')
        if art.high:art.lettering(p,'后杆柄村',0,.034,z+.498,1.561,.206,'stonecap')
        if art.mid:
            for t in [-1,1]:
                p.block(0,.006,z+.815+t*.489,3.484,.044,.037,'stonecap')
                p.block(t*1.722,.006,z+.825,.043,.046,.994,'stonecap')
    plan('marker',[[0,0,4.317,1.259,0,z+1.435]],[])
