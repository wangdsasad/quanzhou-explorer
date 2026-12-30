"""Western gate of Quanzhou. Paired stone terraces above an open vault.
Datum placed at the centre of way 1220475173. Local front points towards
the western bridge. Main wall dimensions follow the published dimensions.
Upper decks stop at the central passage, keeping the old trail walkable."""
from craft import *
import ornament as art
from oldtown import colours
from harbours import place_plan
from halls import hip
from math import asin,ceil
origin=[-1699.662,-138.485]
crest=8.25
front=13.213
back=14.271
def fortification(key,level):
    colours(level)
    for k,t in [('ash','94928a'),('greyrock','97938a'),('salt','c6c2b7'),('tarnish','82837f'),('sandstone','bda895'),('darkrock','6c6b67'),('shade','494c47'),('lin','aaaca5'),('crimson','862b25'),('brass','b39059'),('vermilion','a73e2b'),('aged','442e27'),('lightstone','c1bbaa'),('frond','50633c'),('moss','79865c'),('lake','678880'),('sea','536f68'),('brown','5e4732')]:
        material(k,t,.861 if k!='brass' else .371,stone=('临漳城石',t,402,.29) if k in ('greyrock','salt','darkrock') and art.high else None)
    if key=='rampart':rampart();return '临漳门石砌城台与券洞'
    if key=='hall':gatehouse();return '临漳门七开间城楼'
    if key in ('left','right'):
        wing(key=='left')
        return '临漳门'+('东北' if key=='left' else '西南')+'城墙'
    if key in ('steps-l','steps-r'):
        steps(key=='steps-l')
        return '临漳门'+('东北' if key=='steps-l' else '西南')+'登城道'
    return waterworks(key)

def granite(g,x,z,w,h,course=.472,projection=.088):
    if not art.mid:return
    nrows=round(h/course) if art.high else round(h/course*.55)
    for k in range(nrows):
        n=max(1,round(w/(1.416 if art.high else 2.74)))
        offset=(k%2)*.5
        xs=[0]+[(j+1-offset)*w/n for j in range(n) if (j+1-offset)<n]+[w]
        for a,b in zip(xs,xs[1:]):
            tint=rng.choice(['ash','lin','greyrock','greyrock','tarnish','lin','salt','greyrock'])
            d=rng.uniform(.109,.178)
            g.block(x-w*.5+(a+b)*.5,projection-d*.5+rng.uniform(-.017,.008),z+((k+.5)/nrows-.5)*h,b-a-.023,d,h/nrows-.022,tint)

def parapet(g,c,w,merlons=True,start=crest):
    g.block(c,0,start+.286,w,.656,.689,'ash')
    g.block(c,0,start+.557,w+.087,.711,.149,'salt')
    if not merlons:
        g.block(c,0,start+.79,w,.564,.391,'lin')
        g.block(c,0,start+1.021,w+.061,.647,.144,'salt')
        if art.mid:
            n=max(1,round(w/1.493))
            for i in range(n):
                x=c+w*((i+.5)/n-.5)
                g.block(x,.35,start+.336,w/n-.028,.073,.31,'greyrock')
        return
    n=max(1,round(w/1.961))
    for j in range(n):
        x=c+((j+.5)/n-.5)*w;l=w*.659/n
        g.block(x,0,start+1.318,l,.674,.261,'lin')
        g.block(x,0,start+1.463,l+.073,.776,.128,'salt')
        for q in [-1,1]:
            g.block(x+q*(l*.25+.049),0,start+.922,l*.5-.097,.667,.614,'greyrock')
        if art.high:
            g.block(x,0,start+.716,l,.683,.174,'ash')
            for q in [-1,1]:g.block(x+l*.277*q,.351,start+.953,l*.419,.047,.278,'lin')
def rampart():
    f=Facade(0,0)
    d=front+back
    c=(front-back)*.5
    radius=2.703;spring=3.363
    w=19.5
    parts=[];heads=[];walks=[]
    segment('城台 · 花岗石错缝与收分基脚')
    for s in [-1,1]:
        x=(w+radius)*.5*s
        width=w-radius
        f.block(x,c,3.392,width,d,9.66,'darkrock')
        f.block(x,c,.087,width+.037,d+.33,1.07,'greyrock')
        f.block(x,c,.669,width+.072,d+.28,.184,'salt')
        f.block(x,c,7.826,width+.036,d+.158,.592,'ash')
        f.block(x,c,8.142,width+.037,d+.36,.213,'salt')
        heads.append([x,c,width,d,0,crest])
        parts.append([s*(radius+.35),c,.714,d,0,crest])
        walks.append([s*(w+3.405)*.5,-back,front,w-3.405,crest,crest])
        g=Facade(s*pi/2,w)
        granite(g,-c*s,4.141,d,7.588)
        for k in (0,1):
            g=Facade(k*pi,front if k==0 else back)
            granite(g,x,4.088,width,7.273)
        g=Facade(-pi/2*s,-radius)
        granite(g,s*c,1.61,d,3.423,.484,.037)
    segment('半圆筒券 · 门洞、楔石和拱顶分环')
    def arch(a,v,r=radius):
        return f(cos(a)*r,v,spring+sin(a)*r)
    n=36 if art.high else 24 if art.mid else 12
    for i in range(n):
        a=pi*i/n;b=pi*(i+1)/n
        panel([[arch(t,v) for t in (a,b)] for v in [-back,front]],'tarnish' if i%3 else 'greyrock',True)
        for side in (-1,1):
            v=front if side>0 else -back
            panel([[arch(t,v),f(radius*cos(t),v,crest-.184)] for t in (a,b)],'greyrock',side<0)
            aa=a+.0019;bb=b-.0019
            col=['salt','lin','ash','greyrock'][i%4]
            for r,h,lo in [(radius,.564,.144),(radius+.571,.19,.096)]:
                panel([[arch(t,v+lo*side,w) for w in (r,r+h)] for t in [aa,bb]],col if r==radius else 'salt',side<0)
                panel([[arch(t,y,r) for y in [v-.035*side,v+lo*side]] for t in [aa,bb]],'ash',side>0)
                panel([[arch(t,y,r+h) for y in [v-.035*side,v+lo*side]] for t in [aa,bb]],'ash',side<0)
            if art.mid:
                rod(arch(a,v+side*.152,radius+.766),arch(b,v+side*.152,radius+.766),.069,'lightstone')
        if art.mid:
            for k in range(15):
                v=front-.397-k*(d-.795)/14
                rod(arch(a,v,radius-.036),arch(b,v,radius-.036),.099,'darkrock' if k%4 else 'salt')
    for k in (0,1):
        g=Facade(k*pi,front if k==0 else back)
        g.block(0,.058,7.632,5.499,.147,.971,'lin')
        g.block(0,.137,7.231,3.511,.329,1.163,'salt')
        g.block(0,.314,7.22,3.213,.084,.974,'greyrock')
        for i,ch in enumerate('門漳臨'):
            art.lettering(g,ch,(i-1)*.908,.362,7.232,.714,.689,'shade')
        for s in [-1,1]:
            g.block(s*(radius+.354),.072,spring*.5,.703,.193,spring,'salt')
            if art.mid:
                for j in range(7):g.block(s*(radius+.357),.169,(j+.5)*spring/7,.697,.076,spring/7-.016,'lin' if j%3 else 'greyrock')
    for side in [-1,1]:
        g=Facade(0,0)
        for k in range(13):
            v=front-.516-k*.293
            g.block(side*2.526,v,1.637,.155,.282,3.268,'crimson' if k%2 else 'vermilion')
            if art.high:
                for j in range(7):g.ball(side*2.426,v,.321+j*.442,.068,.065,.068,'brass',7,4)
        for h in [.289,1.541,2.882]:
            f.block(2.426*side,front-2.219,h,.117,3.844,.183,'bronze')
        f.block(2.41*side,front-.579,1.636,.19,.221,3.358,'aged')
    heads.append([0,c,5.445,d,0,8.252])
    f.block(0,c,7.995,5.436,d+.134,.487,'salt')
    f.block(0,c,-.279,5.427,d+.894,.647,'ash')
    walks.append([0,-back-.466,front+.446,5.415,.053,.053])
    walks.append([0,-back-5.417,-back-.432,5.412,-.29,.053])
    walks.append([0,front+.426,front+3.651,5.412,.053,-.03])
    if art.mid:
        for j in range(23):
            v=c+(j-11)*1.219
            for k in range(-2,3):f.block(k*1.077,v,.058,1.059,1.204,.024,'lin' if (j+k)%4 else 'ash')
    segment('城台压顶、雉堞与内侧女墙')
    parapet(Facade(0,front-.217),0,39.073)
    for s in [-1,1]:
        for a,b in [(3.392,8.581),(12.941,19.442)]:
            parapet(Facade(pi,back-.21),s*(a+b)*.5,b-a,False)
            parts.append([s*(a+b)*.5,-back+.211,b-a,.552,0,crest+1.066])
        parts.append([s*(w+3.413)*.5,front-.211,w-3.413,.55,0,crest+1.41])
        for a,b in [(-back,-4.969),(6.19,front)]:
            parapet(Facade(s*pi*.5,w-.282),-s*(a+b)*.5,b-a,False)
            parts.append([s*(w-.282),(a+b)*.5,.56,b-a,0,crest+1.044])
    parapet(Facade(pi,back-.21),0,6.797,False)
    place_plan('linzhang-rampart',parts,heads,walks,origin)

def willow(g,x,z,w,h,n):
    g.block(x,.087,z,w,.189,h,'aged')
    g.block(x,.195,z,w-.131,.049,h-.142,'back')
    for q in [-1,1]:
        g.block(x+q*(w/2-.07),.231,z,.138,.198,h,'vermilion')
        g.block(x,.241,z+q*(h/2-.081),w,.205,.166,'red')
        if art.mid:
            g.block(x,.328,z+q*(h/2-.174),w-.176,.089,.047,'brass')
    if art.mid:
        for i in range(n):
            u=x+(i-(n-1)/2)*(w-.321)/n
            g.block(u,.275,z,.047,.087,h-.396,'timber' if i%2 else 'red')
            if art.high:
                for s in [-1,1]:
                    a=z+s*(h*.5-.347)
                    g.beam((u,.292,a),(u-.078,.297,a-.126*s),.036,'brass')
                    g.beam((u,.292,a),(u+.078,.297,a-.126*s),.036,'brass')
        for s in [-1,1]:g.block(x,.305,z+s*h*.312,w-.238,.143,.077,'red')

def gatehouse():
    f=Facade(0,0)
    w=28.978;d=18.269
    h=crest
    mid=12.947;eave=17.927
    parts=[[s*8.886,0,11.199,18.611,0,eave] for s in (-1,1)]
    heads=[[0,0,33.313,22.15,0,24.3]]
    segment('七开间木楼 · 石阶座与梁架')
    for level,ww,dd,t,m in [(h+.186,w+.438,d+.483,.374,'salt'),(h+.436,w+.217,d+.281,.164,'greyrock'),(mid-.294,w+.54,d+.61,.357,'aged'),(mid,w+1.122,d+1.197,.244,'red'),(mid+.148,w+1.214,d+1.287,.158,'timber'),(eave-.573,w+.787,d+.774,.599,'wood')]:
        f.block(0,0,level,ww,dd,t,m)
    f.block(0,0,13.122,w-.403,d-.368,8.74,'aged')
    f.block(0,0,8.872,w+.093,d+.006,.571,'ash')
    f.block(0,0,9.194,w+.144,d+.071,.102,'salt')
    # Seven uneven bays across the long face; five on the returns.
    for side in range(4):
        segment(['城外向 · 额枋与明间','西南山面 · 柳条窗','城内向 · 门扇与梁架','东北山面 · 柳条窗'][side])
        long=side%2==0
        width=w if long else d
        g=Facade(side*pi*.5,(d if long else w)*.5-.019)
        axes=[-14.489,-10.938,-6.905,-2.415,2.415,6.905,10.938,14.489] if long else [-9.134,-5.668,-1.967,1.967,5.668,9.134]
        for k,x in enumerate(axes):
            if k==len(axes)-1:continue
            art.column(g(x,.124,h+.414),4.058,.246,True)
            art.column(g(x,.124,mid+.236),4.273,.237,False)
            if art.mid:
                for y in [9.426,12.274,13.496,16.586]:
                    g.line((x,.124,y),(x,.124,y+.071),.256,'brass',10)
            art.bracket(g,x,eave-1.287,1.017)
            if art.mid:art.bracket(g,x,mid-.939,.792)
            u=(x+axes[k+1])*.5
            l=axes[k+1]-x
            centre=abs(u)<.3
            if long and (abs(u)<6.77):
                art.lattice(g,u,10.801,l-.534,3.793,6 if centre else 4)
                if art.mid:
                    for q in [-1,1]:
                        g.line((u+q*.144,.392,10.565),(u+q*.144,.494,10.565),.087,'bronze',9)
                        g.block(u+q*.138,.499,10.464,.081,.038,.221,'brass')
            else:
                g.block(u,-.006,10.548,l-.184,.237,2.936,'wall')
                g.block(u,.172,9.341,l-.314,.268,.371,'red')
                willow(g,u,10.937,l-.774,2.197,12 if art.high else 8)
            g.block(u,.153,13.773,l-.269,.259,1.145,'vermilion')
            g.block(u,.293,14.222,l-.338,.311,.178,'timber')
            count=3 if centre else 2
            for j in range(count):
                span=(l-.47)/count
                xx=u+span*(j+.5-count*.5)
                willow(g,xx,15.449,span-.069,2.148,8 if art.high else 4)
                if art.mid:
                    g.block(xx,.306,13.697,span-.146,.069,.604,'aged')
                    g.block(xx,.358,13.694,span-.241,.071,.481,'crimson')
                    g.ball(xx,.397,13.691,.129,.057,.126,'gold',8,4)
                    if art.high:
                        for s in [-1,1]:
                            g.beam((xx+.125*s,.398,13.689),(xx+.421*s,.39,13.821),.051,'brass')
                            g.beam((xx+.125*s,.398,13.689),(xx+.422*s,.39,13.571),.048,'brass')
            if art.mid:
                art.bracket(g,u,16.796,.711)
                for q in [-1,1]:
                    g.beam((u+q*(l/2-.18),.196,16.244),(u+q*(l/2-.893),.216,16.877),.119,'wood')
                if long and not centre:art.lantern(g,u,12.501,.842)
        for y,t,r,c in [(mid-.142,.268,.617,'timber'),(mid+.264,.185,.587,'red'),(eave-.531,.296,.776,'vermilion'),(eave-.268,.165,.826,'wood')]:
            g.block(0,.106,y,width+.378,r,t,c)
        art.frieze(g,width-.018,16.838,.264)
        if long:
            art.plaque(Facade(side*pi*.5,d*.5+.478),'門漳臨',0,12.692,4.481,1.102,'ink','gold')
    segment('歇山顶 · 燕尾与筒瓦')
    hip(33.124,22.378,eave,2.663,24.21,11.413,1.086,1.692)
    place_plan('linzhang-hall',parts,heads,[],origin)

def wing(left):
    f=Facade(0,0)
    s=-1 if left else 1
    w=15.6;d=11.041
    parts=[];walks=[[0,-d*.5,d*.5,w+.095,crest,crest]]
    segment('雉堞 · 外沿箭窗与过道')
    for z,h,dw,dd,m in [(3.382,9.646,0,0,'darkrock'),(.213,1.176,.197,.221,'greyrock'),(.827,.219,.146,.243,'salt'),(7.835,.411,.123,.193,'ash'),(8.132,.224,.238,.318,'salt')]:
        f.block(0,0,z,w+dw,d+dd,h,m)
    for a,width,depth in [(0,w,d),(pi,w,d),(s*pi*.5,d,w)]:
        g=Facade(a,depth*.5)
        granite(g,0,4.315,width,6.889,.404,.082)
        parapet(Facade(a,depth*.5-.227),0,width,a!=pi)
        if abs(a)==pi*.5:parts.append([s*(w*.5-.227),0,.56,d,0,crest+1.54])
        else:parts.append([0,(d*.5-.226)*(1 if a==0 else -1),w,.551,0,crest+1.535])
        if art.mid:
            for i in range(4):
                x=(i-1.5)*width*.241
                g.block(x,.181,7.499,.424,.585,.257,'salt')
                g.block(x,.479,7.482,.321,.051,.112,'shade')
                if art.high:g.block(x,-.093,1.339,.567,.558,.361,'greyrock')
    if art.mid:
        segment('城墙顶面 · 灰白条石铺装')
        for j in range(17):
            v=(j-8)*.584
            for k in range(10):
                x=(k-4.5)*1.547
                f.block(x,v,8.234,1.525,.562,.063,'ash' if (k+3*j)%5==0 else 'lin')
    place_plan('linzhang-'+('left' if left else 'right'),parts,[[0,0,w,d,0,crest]],walks,origin)

def steps(left):
    f=Facade(0,0)
    widths=4.357;half=widths*.5
    span=20.341
    foot=-.561
    count=51
    def pos(i):return -span*.5+(.3471*i)+(1.319 if i>=17 else 0)+(1.319 if i>=34 else 0)
    def z(i):return foot+(crest-foot)*i/count
    parts=[];walks=[];heads=[]
    segment('登城石梯 · 三跑踏面与休息台')
    for i in range(count):
        a=pos(i);b=pos(i+1)
        h=z(i+1)
        v=(a+b)*.5
        f.block(0,v,(h-1.144)*.5,widths-.37,b-a+.017,h+1.126,'darkrock')
        f.block(0,v,h-.102,widths-.357,b-a+.034,.216,'ash')
        walks.append([0,a-.008,b+.009,widths-.351,z(i),h])
        if art.mid:
            for k in range(3):
                u=1.319*(k-1)
                f.block(u,v,h-.048,1.299,b-a+.024,.119,'lin' if (i+k)%3 else 'salt')
            f.block(0,a+.016,h-.159,widths-.371,.064,.043,'salt')
        if i%5==0:heads.append([0,v,widths,b-a,0,max(.261,h)])
    segment('斜砌扶壁 · 通长压条和方形石望柱')
    for s in [-1,1]:
        u=s*2.014
        for i in range(count):
            a=pos(i);b=pos(i+1)
            h=z(i+1)
            top=h+.622
            f.block(u,(a+b)*.5,(top-1.176)*.5,.347,b-a+.021,top+1.161,'greyrock')
            if art.mid:
                for j in range(1,ceil((top+.558)/.438)):
                    y=top-.438*j
                    f.block(u+s*.173,(a+b)*.5,y,.016,b-a+.01,.016,'tarnish')
                    if art.high and (i+j)%3==0:f.block(u+s*.172,a,y+.221,.029,.015,.439,'tarnish')
        for i,j in [(0,16),(16,17),(17,33),(33,34),(34,51)]:
            f.beam((u,pos(i),z(i)+.718),(u,pos(j),z(j)+.718),.416,'salt')
            f.beam((u,pos(i),z(i)+.921),(u,pos(j),z(j)+.921),.189,'greyrock')
        for k in (0,8,16,17,25,33,34,42,51):
            v=pos(k);h=z(k)
            f.block(u,v,h+.624,.458,.421,1.334,'lin')
            f.block(u,v,h+1.203,.487,.453,.12,'salt')
            f.block(u,v,h+1.286,.389,.361,.091,'greyrock')
            if art.mid:
                f.line((u,v,h+1.298),(u,v,h+1.421),.207,'salt',8,.094)
                f.ball(u,v,h+1.447,.141,.141,.148,'salt',8,4)
        parts.append([u,0,.399,span,0,crest+1.198])
    place_plan('linzhang-'+('steps-l' if left else 'steps-r'),parts,heads,walks,origin)

def waterworks(key):
    if key=='drawbridge':drawbridge();return '临漳门新门吊桥'
    if key=='moat':moat();return '临漳门护城河遗迹展示段'
    return gardens(key)

def drawbridge():
    f=Facade(0,0)
    parts=[];heads=[];walks=[]
    segment('杉木桥 · 台基、木包梁和桥面钉排')
    f.block(0,0,.382,4.858,14.71,.408,'darkrock')
    f.block(0,0,.623,4.811,14.779,.172,'tea')
    for s in [-1,1]:
        f.block(0,s*7.131,.059,6.647,1.742,.956,'greyrock')
        f.block(0,s*7.11,.448,6.733,1.762,.254,'salt')
        g=Facade(0 if s>0 else pi,8.023)
        granite(g,0,.113,6.623,.782,.286,.057)
        for u in [-1,1]:
            f.block(u*2.255,0,.529,.371,15.864,.581,'timber')
            f.block(u*2.384,0,.393,.137,15.871,.186,'aged')
    for i in range(47):
        v=(i-23)*.318
        f.block(0,v,.697,4.737,.306,.141,'tea' if i%4 else 'umber')
        if art.high:
            for u in [-2.116,-.794,.794,2.116]:
                f.line((u,v,.761),(u,v,.782),.033,'bronze',7)
    walks.append([0,-7.508,7.511,4.733,.772,.772])
    heads.append([0,0,4.746,14.951,0,.751])
    for s in [-1,1]:
        n=6 if s>0 else 5
        end=-.147 if s>0 else -.027
        for j in range(n):
            v=s*(7.514+.669*(j+.5))
            h=.772+(end-.772)*(j+.812)/n
            f.block(0,v,(h-.871)*.5,4.691,.687,h+.867,'ash')
            f.block(0,v,h-.07,4.728,.722,.138,'salt' if j%2 else 'lin')
        stop=7.516+n*.669
        walks.append([0,7.485,stop,4.711,.773,end] if s>0 else [0,-stop,-7.481,4.711,end,.773])
    segment('桥侧栏木与门式提梁 · 铁索和卷扬轴')
    for u in [-1,1]:
        x=u*2.19
        parts.append([x,0,.267,15.613,0,1.985])
        for k in range(11):
            v=(k-5)*1.503
            f.block(x,v,1.288,.226,.232,1.569,'aged')
            f.block(x,v,2.066,.311,.313,.183,'tea')
            if art.mid:
                f.block(x,v,.922,.264,.276,.183,'bronze')
                if k<10:
                    f.beam((x,v,1.082),(x,v+1.5,1.697),.092,'timber')
                    f.beam((x,v,1.697),(x,v+1.5,1.082),.092,'timber')
        for h,r in [(1.06,.128),(1.699,.116),(1.883,.158)]:f.block(x,0,h,r,15.071,r,'timber')
        x=2.633*u
        f.block(x,-6.383,3.241,.397,.461,6.121,'timber')
        f.block(x,-6.386,.744,.646,.611,1.036,'greyrock')
        f.beam((x,-8.933,.482),(x,-6.38,4.54),.263,'aged')
        for y in [.981,3.031,5.381,5.93]:f.block(x,-6.383,y,.447,.521,.151,'bronze')
        parts.append([x,-6.484,.423,.472,0,6.326])
        for v in [2.994,6.715]:
            def cord(t):return f(x,-6.371+t*(v+6.371),5.511-4.283*t-.478*t*(1-t))
            n=72 if art.high else 23 if art.mid else 7
            for j in range(n):
                a=cord(j/n);b=cord((j+1)/n)
                tube(a,b,.042 if j%2 else .058,'charcoal',6)
                if art.high:
                    mid=(a+b)*.5
                    off=(ex if j%2 else ez)*.056
                    for s in [-1,1]:
                        tube(a,mid+off*s,.022,'bronze',5)
                        tube(mid+off*s,b,.022,'charcoal',5)
            f.beam((x,v,1.263),(2.193*u,v,.544),.114,'bronze')
    f.block(0,-6.391,6.063,6.221,.501,.397,'aged')
    f.line((-3.137,-6.381,5.424),(3.137,-6.381,5.424),.142,'bronze',10)
    for s in [-1,1]:
        f.line((s*2.375,-6.381,5.424),(s*2.876,-6.381,5.424),.287,'charcoal',12)
    heads.append([0,-6.381,6.214,.546,0,6.263])
    place_plan('linzhang-drawbridge',parts,heads,walks,origin)

def moat():
    f=Facade(0,0)
    parts=[];heads=[];walks=[]
    material('ripple','729490',.333,.174)
    material('olivewater','627f78',.271,.148)
    material('gleam','a0b5a6',.248,.157)
    material('willow','607044')
    material('reed','807f4c')
    segment('护城河展示段 · 双侧曲岸和水面')
    def limits(t):
        return .474*sin(t*5)-1.328*t*t,6.224*(1-.586*abs(t)**3)
    def coord(t,s,h=0,o=0):
        y,r=limits(t)
        return f(34*t,y+s*r+o,h)
    n=44 if art.high else 30 if art.mid else 18
    for i in range(n):
        a=2*i/n-1;b=2*(i+1)/n-1
        panel([[coord(t,s,.121) for t in [a,b]] for s in [-1,1]],'olivewater',True)
        for s in [-1,1]:
            p=coord(a,s);q=coord(b,s)
            mid=(p+q)*.5;d=q-p
            for h,hh,w,c in [(-.147,.924,.697,'greyrock'),(.287,.392,.581,'lin'),(.468,.173,.758,'salt')]:
                box(mid+ez*h,(d.length+.037,w,hh),c,math.atan2(d.y,d.x))
            if art.mid:
                for k in range(3):
                    pos=mid+d*(k-1)*.333
                    box(pos+ez*.506,(d.length*.329,.736,.107),'ash' if i%4==1 else 'lin',math.atan2(d.y,d.x))
    for s in [-1,1]:
        c,r=limits(s)
        f.block(34*s,c,-.363,.694,2*r+.336,1.783,'greyrock')
        f.block(34*s,c,.474,.794,2*r+.503,.183,'salt')
        for k in range(8):
            a=s*(.1+k*.1125);b=a+s*.1125
            u=(a+b)*.5
            v,w=limits(u)
            parts.append([34*u,v,3.827,2*w+.223,0,.594])
            heads.append([34*u,v,3.836,2*w,0,.122])
        parts.append([3.052*s,0,.782,12.047,0,.63])
    if art.mid:
        segment('石岸水草 · 浮叶和帆影波纹')
        for j in range(258 if art.high else 52):
            t=rng.uniform(-.978,.978);s=rng.uniform(-.933,.933)
            if abs(t)<.097:continue
            centre=coord(t,s,.139)
            length=rng.uniform(.212,1.117);w=rng.uniform(.014,.058)
            panel([[centre+ex*(x*length)+ey*(v*w+.087*sin(x*2.134)) for x in [-.65,-.31,0,.37,.664]] for v in [-1,1]],rng.choice(['ripple','ripple','sea','gleam']))
        for i in range(38):
            t=rng.choice([-1,1])*rng.uniform(.213,.976)
            s=rng.choice([-1,1])*rng.uniform(.729,.907)
            p=coord(t,s,.143)
            if i%2:
                for j in range(6):
                    q=p+ex*rng.uniform(-.251,.251)+ey*rng.uniform(-.437,.437)
                    oval(q,(rng.uniform(.089,.214),.142,.022),'willow',7,3)
                continue
            oval(p,(.734,.412,.342),rng.choice(['ash','greyrock','darkrock']),7,4)
            if art.high:
                for k in range(21):
                    a=rng.random()*tau
                    base=p+.691*cos(a)*ex+.383*sin(a)*ey
                    tip=base-ex*(.094*cos(a))+ey*(.174*sin(a))+ez*rng.uniform(.315,.839)
                    tube(base,tip,.019,'reed' if k%4==0 else 'willow',4,.003)
    place_plan('linzhang-moat',parts,heads,walks,origin)
