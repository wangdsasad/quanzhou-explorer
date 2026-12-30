"""The planted deck of Zhenzhong Road in Shishi. A shared high point
ties the hillside stairs, three red-brick halls and paths together."""
from craft import *
import ornament as art
from bagua import apron,pillar,steps,ringwindow
from xiyue import wellring
from harbours import place_plan
from shisun import palette,stonepost,pave
from residences import redstone,brick_relief,drum,sparrow,pendant
from xiangfeng import brick
site=[4028.753,19287.316]
deck=2.486

def garden(key,level):
    palette(level)
    for name,tone in [('lightstone','c9c5b7'),('basalt','464b46'),('pink','e8b69b'),('marble','fff2db'),('shell','efede3'),('sandstone','cba593'),('cobalt','335a59'),('fern','58763f'),('shoot','909742'),('woodlit','95432b'),('paving','c0baa9'),('plinth','7e8079'),('granite','aaa293'),('fired','bb5434'),('burnt','813127'),('joint','c7aa8a'),('pave','c56542'),('greyrock','77766d'),('ash','817c70'),('paper','efe2bf'),('shade','322624'),('diabase','657569'),('ridge','bf5c3c'),('tilewarm','d57850'),('auburn','9c4236')]:
        material(name,tone,.848)
    if key=='terrace':terrace();return '镇中路停车楼屋顶花园平台'
    return villages(key)

def rail(g,a,b,z):
    w=b-a
    if w<.01:return
    for y,d,r in [(.054,.133,.117),(.917,.111,.108)]:
        g.block((a+b)*.5,0,z+y,w,d,r,'stone')
    n=max(1,round(w/2.244))
    for i in range(n+1):
        u=a+w*i/n
        g.block(u,0,z+.541,.191,.194,1.146,'stone')
        if art.mid:g.ball(u,0,z+1.164,.146,.143,.138,'taupe',8,4)
        if i==n:continue
        if art.mid:
            for j in range(8):
                x=u+(j+.5)*w/(8*n)
                g.block(x,0,z+.462,.048,.077,.847,'cobalt')
            g.block(u+.5*w/n,0,z+.689,w/n,.062,.051,'cobalt')

def terrace():
    z=deck;f=Facade(0,0)
    parts=[];walks=[[0,-24.62,24.62,74.612,z,z]]
    segment('镇中路 · 地下停车楼挡墙及上盖花园')
    f.block(0,0,z-3.284,74.598,49.012,6.296,'rock')
    f.block(0,0,z-.119,74.6,49.199,.225,'paving')
    for a in [0,pi]:
        g=Facade(a,24.511)
        for i in range(21):
            x=(i-10)*3.535
            g.block(x,0,z-1.614 if a else z-2.891,3.47,.162,3.131 if a else 5.664,'stone' if i%3==0 else 'taupe')
            if not a and art.mid:
                for j in range(9):
                    g.block(x,.078,z-.515-j*.506,3.432,.053,.027,'mould')
        g.block(0,.062,z-.201,74.591,.321,.266,'slate')
    for t in [-1,1]:
        rail(Facade(t*pi*.5,37.137),-24.387,24.381,z)
        parts.append([t*37.165,0,.271,49.16,0,z+.976])
    segment('双向车道 · 停车指示、卷闸与通风带')
    for u in [-12.253,12.253]:
        g=Facade(0,24.612,0,u,0)
        g.block(0,.062,-.544,8.663,.294,4.177,'slate')
        g.block(0,.238,-.832,7.688,.116,3.885,'ink')
        if art.mid:
            for i in range(22):
                h=-2.216+i*.142
                g.block(0,.311,h,7.527,.076,.086,'mould')
                g.block(0,.358,h-.036,7.527,.034,.029,'sage')
        g.block(0,.262,1.329,8.626,.454,.856,'cobalt')
        g.block(-3.532,.526,1.309,.69,.089,.687,'blue')
        art.lettering(g,'P',-3.532,.583,1.319,.544,.573,'marble')
        art.lettering(g,'鎮中路停車場',-.376,.503,1.361,4.063,.466,'shell')
        art.lettering(g,'入口' if u>0 else '出口',2.997,.514,1.326,1.103,.471,'gold')
        for t in [-1,1]:
            g.block(t*4.114,.228,-.632,.418,.313,3.885,'bluegrey')
            if art.mid:
                for j in range(6):
                    g.block(t*4.116,.41,-1.938+j*.362,.366,.086,.199,'amber')
        parts.append([u,24.897,8.739,.598,0,z-.62])
    for u in [-33,-19.6,-5.61,0,5.61,19.6,33]:
        f.block(u,24.64,1.037,4.378,.128,.976,'slate')
        for j in range(6):f.block(u,24.733,.702+.135*j,4.371,.112,.044,'bronze')
    segment('四道登台石阶 · 低处接镇中路，高处通老街')
    for rear in (False,True):
        k=-1 if rear else 1
        rot=pi if rear else 0
        w=5.347 if rear else 6.248
        length=4.286 if rear else 7.843
        limit=24.612+length
        gap=18.91 if rear else 25.671
        for i in [-1,1]:
            u=i*gap
            end=(1.42 if i==1 else 2.013) if rear else (-2.754 if i==1 else -2.846)
            g=Facade(rot,0,0,u,0)
            steps(g,0,w,24.584,limit,z,end,7 if rear else 28)
            walks.append([u,-limit-.043,-24.588,w,end,z] if rear else [u,24.588,limit+.043,w,z,end])
            for t in [-1,1]:
                x=t*(w*.5-.061)
                g.line((x,24.584,z+.881),(x,limit,end+.871),.082,'salt',8)
                count=5 if rear else 9
                for j in range(count+1):
                    v=24.612+j*length/count;y=z+(end-z)*j/count
                    g.block(x,v,y+.294,.179,.179,1.027,'stone')
                    if not j%3:g.ball(x,v,y+.916,.148,.14,.166,'salt')
                parts.append([u+x,(24.61+limit)*.5*k,.192,length,0,z+.881])
        for a,b in [(-37.089,-gap-w*.5),(-gap+w*.5,gap-w*.5),(gap+w*.5,37.089)]:
            rail(Facade(rot,24.474),a,b,z)
            parts.append([(a+b)*.5,k*24.474,b-a,.257,0,z+.971])
    place_plan('zhenzhong-terrace',parts,[],walks,site)

def villages(k):
    if k=='north':north();return '镇中路北厝 · 五开间红砖厅'
    return southern(k)

def swallow(w,d,h,rise,sweep=.764,plain=False):
    segment('暖红筒瓦 · 双坡燕尾脊' if not plain else '双坡板瓦 · 马背脊')
    half=w*.5
    for j in (0,1):
        f=Facade(pi*j,0,h)
        def roof(x,k):
            end=(abs(x)/half)**5
            return f(x,(1-k)*d*.5,rise*(.682*k+.318*k*k)+end*sweep*(.221+.407*k))
        rows=6 if art.high else 4
        n=max(14,round(w/.238))
        m=n if art.mid else 12
        strips=[[roof((i/m-.5)*w,b/rows) for i in range(m+1)] for b in range(rows+1)]
        panel(strips,'ridge')
        panel([[p-ez*.115 for p in row] for row in strips],'cedar',True)
        panel([[p-ez*.129 for p in strips[0]],strips[0]],'auburn')
        for s in [-1,1]:
            for offset in [.009,.286]:
                pts=[roof(s*(half-offset),b/rows)+ez*.137 for b in range(rows+1)]
                for a,b in zip(pts,pts[1:]):tube(a,b,.115,'lightstone' if offset>.1 else 'burnt',7)
        if art.mid:
            for i in range(n+1):
                u=(i/n-.5)*w
                pts=[roof(u,k/rows) for k in range(rows+1)]
                for a,b in zip(pts,pts[1:]):tube(a,b,.064,'tilewarm' if i%5 else 'fired',7 if art.high else 5,caps=False)
                oval(pts[0]-ez*.047,(.089,.106,.113),'ridge',7,4)
                if art.high:
                    f.ball(u,.5*d+.098,pts[0].z-h-.021,.037,.021,.042,'fired')
                    if i%2==0:tube(pts[0]-ez*.191,pts[2]-ez*.192,.051,'cedar',6)
            if art.high:
                for b in range(1,17):
                    k=b/17
                    pts=[roof((i/12-.5)*w,k) for i in range(13)]
                    for a,c in zip(pts,pts[1:]):tube(a,c,.012,'auburn',4,caps=False)
        # The masonry behind the rising roof edges closes both gable ends.
        for s in [-1,1]:
            x=s*(half-.588)
            panel([[f(x,(1-i/rows)*d*.5,-.272) for i in range(rows+1)],[roof(x,i/rows) for i in range(rows+1)]],'fired',s<0)
    for t in [-1,1]:
        def ridge(k,y=0):
            a=k**5
            return V((t*(half*k+.394*a),y,h+rise+.07+.765*sweep*a))
        n=14 if art.mid else 6
        for k in range(n):
            a=ridge(k/n);b=ridge((k+1)/n)
            tube(a,b,.203,'burnt',8)
            tube(a+ez*.216,b+ez*.216,.107,'lightstone',8)
            for s in [-1,1]:
                off=V((0,.161*s,.097))
                tube(a+off,b+off,.052,'cobalt',7)
        if plain:
            p=ridge(1)
            tube(p,p+ez*.279,.319,'ridge',9,.212)
        else:
            for s in [-1,1]:
                pts=[ridge(1)+V((t*(.651*i/9),s*.481*(i/9)**1.371,(i/9)**1.412*.93)) for i in range(10)]
                for i,(a,b) in enumerate(zip(pts,pts[1:])):
                    tube(a,b,.163-.014*i,'burnt',8,.15-.014*i)
                    if art.mid:tube(a+ez*.069,b+ez*.069,.043,'salt',6)
    for i in range(-1,2):
        f=Facade(0,0)
        f.block(i*.582,0,h+rise+.393,.452,.308,.219,'cobalt')
        f.ball(i*.582,0,h+rise+.511,.127,.124,.152,'tilewarm',8,5)

def wall_end(f,L,b,h,flower=True):
    mid=(h+b)*.5
    f.block(0,-.184,mid,L,.371,h-b,'brick')
    redstone(f,0,b+.603,L,1.185)
    f.block(0,.093,b+1.238,L,.136,.097,'stone')
    if flower:
        for x in [-.291*L,.291*L]:ringwindow(f,x,b+(h-b)*.57,.931)
        brick_relief(f,0,b+(h-b)*.631,.917)
    if art.mid:
        for x in [-.5*L+.169,.5*L-.169]:f.block(x,.073,mid,.348,.129,h-b,'fired')
        for i in range(9):
            y=b+1.389+.311*i
            if y<h:f.block(0,.014,y,L-.417,.019,.023,'pink')

def beamset(f,b,h,v,posts,parts,stone=False):
    edge=max(abs(x) for x in posts)
    f.block(0,v,h-.242,edge*2+.613,.36,.405,'cedar')
    f.block(0,v,h-.586,edge*2+.409,.252,.195,'red')
    g=Facade(0,v+.119)
    for u in posts:
        if stone:stonepost(f,u,v,b,h-.201,.154)
        else:art.column(f(u,v,b),h-b-.251,.159,False)
        parts.append([u,v,.467,.467,0,h-.151])
        if art.mid:
            for t in [-1,1]:
                if abs(u+t*.991)<edge+.334:sparrow(g,u,h-.591,t)
            if abs(u)<edge:pendant(g,u+.591,h-.476,.62)
    if art.mid:
        for x,y in zip(posts,posts[1:]):
            g.block((x+y)*.5,.062,h-.284,y-x-.539,.094,.216,'cobalt')
            if art.high:
                for j in range(5):
                    g.ball(x+(y-x)*(.181+j*.159),.144,h-.291,.056,.052,.061,'oldgold',7,4)

def tea_table(f,x,v,b,parts,size=1):
    s=size
    for t in [-1,1]:
        for k in [-1,1]:
            f.block(x+t*.827*s,v+k*.377*s,b+.344,.084,.077,.693,'cedar')
    f.block(x,v,b+.734,2.028*s,1.046*s,.127,'wood')
    for t in [-1,1]:
        f.block(x,v+t*.828*s,b+.367,1.559*s,.353,.119,'cedar')
        for k in [-1,1]:f.block(x+k*.619*s,v+t*.828*s,b+.178,.079,.269,.358,'wood')
    if art.mid:
        f.block(x,v,b+.811,1.106*s,.639*s,.047,'burnt')
        for u,k in [(-.302,.152),(-.089,.152),(.131,.152),(.338,.152),(-.301,-.162),(.303,-.162)]:
            p=f(x+u*s,v+k*s,0)
            lathe(p.x,p.y,[(b+.831,.041),(b+.876,.072),(b+.929,.076),(b+.931,.062),(b+.871,.056)],'marble',12)
        f.ball(x,v-.094*s,b+.942,.157,.142,.109,'auburn',12,6)
        f.line((x,v-.103*s,b+.936),(x+.194,v-.103*s,b+1.053),.056,'auburn',9,.024)
        f.ball(x,v-.094*s,b+1.054,.056,.052,.027,'burnt')
    parts.append([x,v,2.056*s,2.068*s,0,b+.801])

def north():
    f=Facade(0,0);z=deck+.383;h=z+4.719;w=18.871;d=12.268
    segment('北厝五开间 · 门前石埕与砖石基座')
    parts=[];walks=[[0,-6.151,6.162,w,z,z],[0,6.113,7.486,9.481,z,deck]]
    apron(f,w,d,z)
    steps(f,0,9.463,6.134,7.469,z,deck,3)
    for s in [-1,1]:
        wall_end(Facade(s*pi/2,w*.5),d,z,h)
        parts.append([s*(w*.5-.161),0,.411,d,0,h])
    wall_end(Facade(pi,d*.5),w,z,h,False)
    parts.append([0,-5.94,w,.366,0,h])
    for i in range(-2,3):
        g=Facade(pi,6.159)
        brick_relief(g,i*3.599,z+2.916,.971)
    segment('前廊 · 燕尾檐下垂花与抱鼓石')
    beamset(f,z,h,5.531,[-8.884,-5.571,-2.13,2.13,5.571,8.884],parts,True)
    for s in [-1,1]:
        g=Facade(0,3.581)
        for u,n in [(4.161,3.654),(7.571,3.091)]:
            x=u*s
            f.block(x,3.431,z+2.343,n,.332,4.694,'brick')
            redstone(g,x,z+.514,n,1.045)
            art.lattice(Facade(0,3.647),x,z+2.374,n-.336,2.52,5)
            f.block(x,3.821,z+1.132,n-.181,.339,.163,'lightstone')
            f.block(x,3.783,z+3.796,n-.182,.273,.189,'cedar')
            art.lantern(Facade(0,5.551),x+(.819 if u<6 else 0)*s,h-.718,.624)
            parts.append([x,3.435,n,.394,0,h])
        drum(g,s*2.63,z,.882)
        f.block(s*2.249,3.382,z+1.916,.314,.649,3.851,'granite')
        parts.append([2.283*s,3.396,.411,.622,0,h])
        art.lattice(Facade(-s*pi/2,-2.118,0,0,-2.568),0,z+1.739,1.588,3.418,2)
        parts.append([s*2.029,2.55,.317,1.667,0,h-.842])
    f.block(0,3.501,h-.535,4.832,.477,1.114,'cedar')
    art.plaque(Facade(0,3.821),'清茶雅敘',0,h-.571,3.136,.876,'board','gold')
    segment('茶厅 · 八席茶案与内檐明柱')
    beamset(f,z,h,-1.276,[-8.682,-5.781,-2.224,2.224,5.781,8.682],parts)
    for t in [-1,1]:
        for i in range(2):
            for v in [-3.516,1.124]:tea_table(f,t*(3.801+i*3.583),v,z,parts,.964)
        f.block(t*6.219,-5.286,z+1.418,4.886,.667,2.832,'wood')
        art.lattice(Facade(0,-4.92),t*6.219,z+1.449,4.772,2.83,6)
        parts.append([6.217*t,-5.267,4.881,.782,0,z+2.863])
    art.plaque(Facade(0,-5.682),'茶',0,z+2.753,1.586,1.792,'burnt','gold')
    f.block(0,-4.021,z+.437,4.669,1.014,.873,'cedar')
    f.block(0,-4.021,z+.942,4.773,1.148,.147,'woodlit')
    parts.append([0,-4.02,4.78,1.149,0,z+1.013])
    for x in [-8.831,-5.721,-2.128,2.128,5.721,8.831]:
        f.block(x,0,h-.231,.299,12.491,.424,'cedar')
    swallow(w+1.197,d+1.726,h,2.683)
    place_plan('zhenzhong-north',parts,[[0,0,w+1.181,d+1.772,0,h+2.641]],walks,site)

def southern(key):
    if key=='middle':middle();return '镇中路中厝 · 三间张手作厅'
    return southern_assembly(key)

def print_set(f,u,v,z,w,h,ink):
    # Paired linocut blocks and fresh prints of a flowering branch.
    f.block(u,v,z,w,.08,h,'wood' if ink else 'paper')
    for i in [-1,1]:
        f.line((u,v+.022,z+i*h*.5),(u+i*w*.576,v+.022,z+i*h*.5),.043,'cedar')
        f.line((u,v+.022,z+i*h*.5),(u-i*w*.576,v+.022,z+i*h*.5),.043,'cedar')
    if art.mid:
        m='amber' if ink else 'ink'
        for i in range(5):
            k=i/5
            x=u+w*(k-.526)*.797;y=z+h*(k**1.528-.363)*.87
            x1=x+.157*w;y1=z+h*((k+.2)**1.528-.363)*.87
            f.line((x,v+.067,y),(x1,v+.067,y1),.032,m,5,.023)
            s=1 if i%2 else -1
            p=x+s*.154*w;q=y+.237*h
            f.line((x,v+.073,y),(p,v+.073,q),.019,m,5,.012)
            for j in range(5):
                a=j*tau/5
                f.ball(p+.072*cos(a),v+.079,q+.071*sin(a),.059,.024,.06,m if ink else 'carmine',6,3)
            f.ball(p,v+.095,q,.049,.029,.053,'gold',6,3)
        f.block(u+w*.335,v+.056,z-.352*h,.14,.019,.166,'red')

def middle():
    from residences import scholar_desk
    f=Facade(0,0);w=15.736;d=11.313
    z=deck+.272;h=z+4.257
    parts=[];walks=[[0,-5.671,5.678,w,z,z],[0,5.614,6.684,7.227,z,deck]]
    segment('中厝 · 石墙裙、三开间凹门和山花窗')
    apron(f,w,d,z)
    steps(f,0,7.217,5.655,6.662,z,deck,2)
    wall_end(Facade(pi,5.656),w,z,h)
    parts.append([0,-5.466,w,.381,0,h])
    for t in [-1,1]:
        wall_end(Facade(t*pi*.5,w*.5),d,z,h)
        parts.append([t*7.686,0,.389,d,0,h])
        g=Facade(0,5.35)
        brick(g,5.002,z+2.128,h-z,5.249*t)
        redstone(g,5.25*t,z+.511,5.027,1.018)
        f.block(t*5.247,5.129,z+2.132,5.013,.378,h-z,'clay')
        parts.append([t*5.251,5.179,5.014,.432,0,h])
        for i in [-1,1]:
            brick_relief(g,t*(5.239+1.668*i),z+2.743,.608)
        ringwindow(g,5.239*t,z+2.618,.956)
        f.block(2.84*t,4.219,z+2.121,.32,1.958,h-z,'brick')
        redstone(Facade(-t*pi*.5,-2.661,0,0,-4.236),0,z+.827,1.959,1.653)
        parts.append([t*2.846,4.241,.349,2.001,0,h])
        stonepost(f,t*2.434,5.213,z,h,.163)
        drum(Facade(0,5.268),t*2.371,z,.783)
        parts.append([t*2.426,5.356,.552,.683,0,h])
        f.block(t*2.172,3.194,z+1.896,.962,.408,3.822,'carmine')
        parts.append([t*2.172,3.188,.992,.463,0,h])
        art.lantern(Facade(0,5.717),t*1.727,h-.572,.588)
        if art.mid:sparrow(Facade(0,5.279),t*2.418,h-.246,-t)
    f.block(0,5.273,h-.206,5.871,.385,.378,'cedar')
    f.block(0,3.157,h-.596,5.527,.411,1.243,'brick')
    art.plaque(Facade(0,3.432),'木版印花',0,h-.672,2.97,.818,'board','gold')
    segment('手作间 · 对照印版与纸本、书案和晾纸架')
    beamset(f,z,h,-.447,[-7.041,-2.513,2.513,7.041],parts)
    for j in range(6):
        print_set(f,(j-2.5)*2.29,-5.192,z+2.231,1.379,2.138,j%2==0)
    for t in [-1,1]:
        for i in [0,1]:
            for v in [-2.691,1.619]:
                u=t*(2.929+i*2.824)
                scholar_desk(f,u,v,z,2.182,True)
                parts.append([u,v,2.146,.926,0,z+1.021])
                if art.mid:
                    f.block(u-.53,v+.05,z+1.336,.709,.517,.083,'shade')
                    for j in range(6):f.block(u-.538+.075*sin(j),v-.132+.068*j,z+1.387,.483-.061*(j%3),.027,.029,'ochre')
        f.block(t*7.102,-.393,z+1.381,.552,6.848,2.762,'cedar')
        parts.append([t*7.088,-.395,.581,6.877,0,z+2.778])
        if art.mid:
            g=Facade(-t*pi*.5,-6.829,0,0,.418)
            for k in range(5):
                u=1.324*(k-2)
                for j in range(6):
                    y=z+.346+j*.391
                    g.block(u,.04,y,1.262,.135,.336,'woodlit' if (k+j)%2 else 'burnt')
                    g.block(u,.11,y+.042,.215,.027,.091,'shell')
                    g.ball(u,.197,y-.065,.036,.057,.041,'gold')
    swallow(w+1.223,d+1.522,h,2.152,.521,True)
    place_plan('zhenzhong-middle',parts,[[0,0,w+1.117,d+1.576,0,h+1.458]],walks,site)

southX=22.476
southZ=deck+.286
def southern_assembly(k):
    if k=='south-entry':south_entry();return '镇中路南厝 · 门厅'
    return inner_rooms(k)

def south_entry():
    from residences import lintel
    f=Facade(0,0);w=19.587;d=5.639;z=southZ;h=z+3.908
    segment('下落 · 双面门厅、石抱鼓与砖雕窗')
    parts=[];walks=[[0,-2.848,2.841,w,z,z],[0,2.8,3.826,7.014,z,deck]]
    apron(f,w,d,z)
    steps(f,0,7.012,2.818,3.812,z,deck,2)
    for t in [-1,1]:
        wall_end(Facade(t*pi/2,w/2),d,z,h,False)
        parts.append([t*9.628,0,.368,d,0,h])
        for i in (0,1):
            x=t*(4.246+3.545*i)
            g=Facade(0,2.564)
            f.block(x,2.379,z+1.959,3.541,.375,h-z,'fired')
            parts.append([x,2.385,3.553,.393,0,h])
            redstone(g,x,z+.452,3.514,.913,2*i)
            art.lattice(g,x,z+2.096,2.68,1.899,4)
            for k in [-1,1]:
                g.block(x+k*1.423,.183,z+2.048,.143,.148,2.266,'granite')
                g.block(x,.17,z+2.063+k*1.081,3.093,.194,.17,'lightstone')
            if art.mid:art.lantern(Facade(0,2.993),x,h-.377,.483)
            art.lattice(Facade(pi,2.027),x,z+1.894,3.313,3.547,5)
            parts.append([x,-1.89,3.548,.412,0,h])
            f.block(x,-1.814,z+1.957,3.514,.349,h-z,'wood')
            f.block(x,0,h-.221,.229,d+.117,.297,'cedar')
        for j in [-1,1]:
            f.block(t*2.581,j*1.133,z+1.921,.369,2.311,h-z,'clay')
        parts.append([t*2.565,0,.389,4.662,0,h])
        g=Facade(-t*pi*.5,-2.353)
        brick_relief(g,-1.214*t,z+2.239,.801)
        f.block(t*2.163,.134,z+1.751,.704,.254,3.531,'red')
        parts.append([t*2.149,.134,.711,.268,0,h])
        art.column(f(t*2.462,2.524,z),3.728,.156)
        parts.append([t*2.441,2.484,.469,.469,0,h])
        if art.mid:
            for k in range(4):
                f.ball(t*2.194,.292,z+.619+k*.591,.061,.046,.061,'gold')
            sparrow(Facade(0,2.554),t*2.453,h-.307,-t)
            pendant(Facade(0,2.637),t*1.273,h-.253,.669)
    lintel(Facade(0,.144),3.357,z,2.96)
    f.block(0,2.521,h-.232,19.782,.284,.389,'cedar')
    art.plaque(Facade(0,2.799),'南音雅集',0,h-.334,2.524,.711,'board','gold')
    swallow(w+1.207,d+1.192,h,1.488,.534)
    place_plan('zhenzhong-south-entry',parts,[[0,0,w+1.133,d+1.163,0,h+1.494]],walks,site)

def inner_rooms(k):
    if k=='south-hall':south_hall();return '镇中路南厝 · 南音正厅'
    return others(k)

def south_hall():
    from nanyin import recital_chair
    for k,c in [('brass','c7994e'),('ebony','34241b'),('felt','9f2836'),('pearl','ede4d1'),('reed','ae9258'),('teak','764632'),('teawood','8b3d29'),('varnish','bd6d3e')]:material(k,c,.648)
    w=19.587;d=10;z=southZ+.187;h=z+4.878
    f=Facade(0,0)
    parts=[];walks=[[0,-5.022,5.029,w,z,z],[0,4.977,5.756,9.127,z,southZ]]
    segment('上落 · 穿斗架与全开式檐廊')
    apron(f,w,d,z)
    steps(f,0,9.116,5.001,5.737,z,southZ,2)
    wall_end(Facade(pi,5),w,z,h)
    parts.append([0,-4.816,w,.389,0,h])
    beamset(f,z,h,4.378,[-9.097,-5.644,-2.081,2.081,5.644,9.097],parts,True)
    for t in [-1,1]:
        wall_end(Facade(t*pi*.5,w*.5),d,z,h)
        parts.append([t*9.612,0,.371,d,0,h])
        x=7.463*t
        for v in [-3.101,.989]:
            art.lattice(Facade(0,v),x,z+2.188,3.931,4.371,6)
            parts.append([x,v,3.926,.497,0,h])
        f.block(x,-.994,z+2.364,3.89,3.991,4.731,'cedar')
        parts.append([x,-.996,3.869,4.068,0,h])
        for k in (-1,1):art.lantern(Facade(0,4.513),t*(5.577+k*.944),h-.712,.712)
        for x1 in [2.161,5.191,8.923]:
            f.block(t*x1,0,h-.215,.229,10.422,.389,'cedar')
            if art.mid:
                f.block(t*x1,0,h+.861,.174,7.316,.173,'wood')
                for v in [-2.988,0,2.988]:f.block(t*x1,v,h+.381,.229,1.041 if v else .482,.951,'timber')
        for k in [-1,1]:
            u=t*(3.641+1.633*k)
            f.block(u,-4.221,z+1.952,3.178,.448,3.816,'wood')
            art.lattice(Facade(0,-3.968),u,z+2.041,3.067,3.531,5)
            parts.append([u,-4.211,3.181,.522,0,h])
    segment('南音坐堂 · 五件乐器和两侧听席')
    f.block(0,-1.967,z+.073,10.331,3.457,.151,'wood')
    f.block(0,-1.967,z+.153,10.178,3.32,.03,'felt')
    walks.append([0,-3.711,-.221,10.319,z+.177,z+.177])
    for i in range(-2,3):
        a=i*.287;x=i*1.785;v=-2.078+.266*i*i
        with section_at('弦管第'+str(i+3)+'席',x,-v,z+.175,a):
            recital_chair(i)
        parts.append([x,v,.694,.667,a,z+1.121])
    segment('中堂题额与左右长凳')
    art.plaque(Facade(0,-3.483),'絲竹和鳴',0,z+2.996,3.616,.938,'burnt','gold')
    for t in [-1,1]:
        for j in range(2):
            u=t*(2.946+1.751*j)
            f.block(u,2.236,z+.447,.474,2.467,.123,'cedar')
            for k in [-1,1]:
                f.block(u,2.238+k*.839,z+.204,.339,.115,.413,'wood')
            parts.append([u,2.236,.471,2.464,0,z+.511])
    swallow(w+1.146,d+1.336,h,2.514,.826)
    place_plan('zhenzhong-south-hall',parts,[[0,0,w+1.139,d+1.338,0,h+2.511]],walks,site)

def others(k):
    if k=='south-court':yard();return '镇中路南厝 · 天井和双廊'
    return pathways(k)

def yard():
    from xiangfeng import jar
    f=Facade(0,0);w=19.587;d=5.562;z=southZ;h=z+3.203
    segment('天井 · 条石步边、红砖拼花和井栏')
    f.block(0,0,z-.174,w,d,.331,'paving')
    walks=[[0,-2.801,2.803,w,z,z]]
    parts=[];heads=[]
    for t in [-1,1]:
        f.block(t*3.71,0,z,.314,d,.071,'rock')
        f.block(0,t*2.537,z,7.124,.284,.052,'stone')
    for j in range(15):
        for k in range(10):
            f.block((j-7)*.467,(k-4.5)*.467,z,.457,.458,.021,'fired' if (j+k)%2 else 'ridge')
            if art.high and j%3==1 and k%3==1:
                box(f((j-7)*.467,(k-4.5)*.467,z+.012),(.266,.266,.012),'burnt',pi/4)
    wellring(-2.463,.016,z+.011,.838)
    parts.append([-2.466,.017,1.386,1.378,0,z+.826])
    for t in [-1,1]:
        segment(('左' if t<0 else '右')+'廊 · 山墙、花砖和木窗')
        f.block(t*7.882,0,z+1.631,3.778,d,3.269,'brick')
        parts.append([t*7.866,0,3.812,d,0,h])
        g=Facade(-t*pi*.5,-5.982)
        redstone(g,0,z+.399,d,.785)
        art.lattice(g,0,z+1.801,5.318,1.958,8)
        wall_end(Facade(t*pi*.5,9.791),d,z,h,False)
        for v in [-1.866,1.866]:
            stonepost(f,4.338*t,v,z,h,.127)
            parts.append([t*4.338,v,.342,.359,0,h])
        f.block(t*4.341,0,h-.146,.252,d,.244,'wood')
        f.block(t*6.677,0,h,6.313,d,.213,'wood')
        panel([[f(t*x,v,h+y) for x,y in [(3.523,.116),(9.872,1.207)]] for v in [-2.716,2.716]],'ridge',t>0)
        n=23 if art.mid else 7
        for i in range(n):
            v=4.989*(i/(n-1)-.5)
            f.line((3.511*t,v,h+.111),(9.932*t,v,h+1.218),.071,'tilewarm',7)
            if art.mid:f.ball(3.511*t,v,h+.083,.079,.089,.117,'tilewarm',8,5)
        f.block(t*9.803,0,h+.577,.197,5.214,1.169,'brick')
        f.block(t*9.819,0,h+1.273,.363,5.229,.193,'lightstone')
        heads.append([t*6.734,0,6.221,d,0,h+.691])
    for i in range(3):
        jar(f,2.891,i*.952-.937,z,.321+i*.036,'clay' if i==1 else 'green')
    parts.append([2.887,0,.779,2.692,0,z+1.06])
    place_plan('zhenzhong-south-court',parts,heads,walks,site)

def pathways(k):
    if k=='walk':promenade();return '镇中路屋顶花园步道和树池'
    raise ValueError(k)

def promenade():
    from zuchang import palm
    for k,c in [('frond','597447'),('sunleaf','7e8a4d'),('olive','5b6938'),('stem','685a41'),('thatch','988067')]:material(k,c,.95)
    z=deck;parts=[];heads=[]
    f=Facade(0,0)
    segment('上盖绿地 · 前后主路和红砖引路带')
    def path(u,v,w,d,level):
        y=z+level*.006
        f.block(u,v,y,w,d,.037,'salt')
        s=w>d
        for t in [-1,1]:
            f.block(u if s else u+t*(w-.272)*.5,v+t*(d-.272)*.5 if s else v,y+.021,w if s else .127,.127 if s else d,.025,'ridge')
        if art.high:
            n=max(2,round((w if s else d)/1.312))
            for i in range(n):
                off=(i/n-.5)
                f.block(u+(off*w if s else 0),v+(0 if s else off*d),y+.018,.021 if s else w-.419,d-.419 if s else .021,.012,'taupe')
    path(0,10.413,71.609,4.233,3)
    path(0,-20.943,70.518,3.278,3)
    for t in [-1,1]:
        path(t*25.67,18.457,5.984,11.998,1)
        path(t*18.91,-23.352,5.017,1.94,1)
        path(t*34.617,-5.116,2.413,28.617,1)
    for u in [-11.566,9.487]:path(u,-5.477,3.763,27.738,1)
    for u,v in [(-23.247,.25),(-1.179,-3.637),(22.476,4.939)]:path(u,(8.333+v)*.5,4.741,8.333-v,1)
    segment('棕榈树池、灌木球和暖光矮灯')
    for i,(x,v,w,d) in enumerate([(-31.754,4.331,3.603,3.886),(-16.936,4.212,4.019,4.027),(-6.212,2.438,3.346,7.675),(4.671,2.326,3.747,7.84),(15.154,6.27,5.813,2.369),(29.681,6.284,4.31,2.284),(-15.381,18.306,12.408,7.501),(13.489,18.312,15.589,7.491),(-32.22,18.139,4.924,7.207),(32.307,18.256,4.91,7.481),(-28.122,-16.832,6.471,2.414),(-17.512,-16.826,7.03,2.321)]):
        f.block(x,v,z+.172,w,d,.343,'rock')
        f.block(x,v,z+.35,w+.088,d+.088,.117,'salt')
        f.block(x,v,z+.385,w-.401,d-.395,.103,'fern')
        parts.append([x,v,w+.118,d+.111,0,z+.496])
        n=3 if w>11 else 1
        for j in range(n):
            u=x+((j+.5)/n-.5)*w
            high=3.597+1.242*(1+sin(i*2.912+j))
            palm(u,v,z+.441,high,i+j*.923)
            if art.mid:
                for l in range(13):
                    a=tau*l/13
                    b=(w/n-.75)*.424*cos(a)
                    q=(d-.89)*.445*sin(a)
                    h=.371+.132*cos(a*4+i)
                    f.ball(u+b,v+q,z+h+.311,.491,.487,h,'shoot' if l%3==0 else 'fern',7,4)
                    if art.high:
                        for m in range(4):
                            g=a+m*1.861
                            f.ball(u+b+.247*cos(g),v+q+.248*sin(g),z+h*1.79+.311,.089,.084,.088,'tilewarm' if j%2 else 'cream',6,3)
        for t in [-1,1]:
            u=x+t*(w*.5-.283)
            y=v+.5*d-.273
            f.block(u,y,z+.719,.237,.216,.667,'cobalt')
            f.block(u,y,z+1.154,.227,.212,.257,'opal')
            f.block(u,y,z+1.315,.288,.268,.094,'ink')
    segment('看厝长凳和园心圆形花坛')
    for u in [-18.912,-12.032,9.613,17.388]:
        for t in [-1,1]:
            f.block(u+t*1.291,13.794,z+.246,.19,.521,.492,'cobalt')
            f.block(u+t*1.291,14.099,z+.641,.118,.117,.806,'bronze')
        for i in range(4):
            f.block(u,13.553+i*.128,z+.531,3.293,.104,.068,'woodlit')
            f.block(u,14.094,z+.694+i*.119,3.304,.107,.091,'cedar')
        parts.append([u,13.816,3.36,.74,0,z+1.045])
    for b,r,tint in [(.434,3.306,'taupe'),(.563,3.433,'salt'),(.611,3.073,'fern')]:
        lathe(-1.621,-18.143,[(z,r),(z+b,r)],tint,32 if art.mid else 14)
    for i in range(19):
        a=i*2.377;r=.614+1.811*i/19
        f.ball(-1.621+r*cos(a),18.143+r*sin(a),z+.968,.696,.637,.651,'shoot' if i%4 else 'fern',8,5)
    parts.append([-1.621,18.143,5.836,5.796,0,z+1.646])
    place_plan('zhenzhong-walk',parts,heads,[],site)
