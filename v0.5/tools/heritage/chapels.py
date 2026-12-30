"""Mapped worship buildings in Shishi. The rings are surveys; the
sanctuaries, window tracery and furnishings are game interpretations."""
from craft import *
import craft
import ornament as art
from harbours import place_plan
from oldtown import colours,arch_band
from lanes import rose
from xiyue import steps

def church(key,level):
    colours(level)
    for m,c in [('ruby','a6453f'),('golden','d2a14f'),('lake','3b6a7a'),('shell','e6decd'),('pur','713449'),('pool','508a91'),('navy','27465e'),('pewter','777e81'),('lettuce','617772'),('pearl','e7d9cf'),('terra','a7684f'),('lead','354148'),('carpet','853830'),('oak','83523b'),('beech','a67956'),('taupe','bdb6ab'),('salt','d1ccbf'),('bluegrey','858780'),('bluebell','445f79'),('bell','966634')]:
        material(m,c,.363 if m in ['lake','pool','navy','bell'] else .791,.402 if m=='bell' else .021)
    if key=='fengli':fengli();return '石狮堂礼拜厅'
    return other(key)

def base(f,w,d,z,rear=0,thick=2.824):
    f.block(0,rear,z-thick*.5,w,d,thick,'grey')
    f.block(0,rear,z-.62,w+.124,d+.123,.32,'taupe')
    f.block(0,rear,z-.161,w+.293,d+.294,.326,'stone')
    if art.mid:
        for j in range(17):
            x=w*((j+.5)/17-.5)
            f.block(x,rear,z-.013,w/17-.013,d-.036,.044,'pale' if j%4==2 else 'taupe')

def cross(f,x,v,z,h,w,col='ruby'):
    f.block(x,v,z,.164*w,.169*w,h,col)
    f.block(x,v,z+h*.191,w,.164*w,.165*w,col)
    if art.mid:
        f.block(x,v+.081*w,z,.039*w,.026*w,h*.971,'shrine')
        f.block(x,v+.089*w,z+h*.191,w*.961,.033*w,.041*w,'shrine')

def glazing(g,u,bottom,w,h,bands=3,inside=False):
    height=h-w*.5;z=bottom+height
    g.block(u,.036,bottom+height*.5,w+.131,.168,height+.067,'lead')
    g.block(u,.118,bottom+height*.5,w,.055,height,'lake')
    m=18 if art.high else 10 if art.mid else 6
    points=[g(u+.5*w*cos(j*pi/m),.149,z+.5*w*sin(j*pi/m)) for j in range(m+1)]
    craft.part.add(points,[tuple(range(m))],'navy' if inside else 'lake')
    for s in [-1,1]:
        g.block(u+s*(w*.5+.082),.137,bottom+height*.5,.161,.269,height+.111,'ivory')
    arch_band(g,u,.276,z,w,w*.5,.167,'shell',17)
    g.block(u,.148,bottom-.128,w+.519,.408,.197,'pale')
    if not art.mid:return
    count=6 if art.high else 3
    for j in range(bands):
        x=u+((j+.5)/bands-.5)*w
        for k in range(count):
            t=(k+j)%3
            c=(['bluebell','lake','pool'] if inside else ['lake','pool','navy'])[t]
            g.block(x,.142,bottom+height*(k+.5)/count,w/bands-.051,.019,height/count-.061,c)
        if j:g.block(x-w*.5/bands,.188,bottom+height*.5,.058,.082,height,'dove')
    for j in range(count+1):g.block(u,.182,bottom+j*height/count,w,.073,.041,'dove')
    for k in range(1,6):
        a=k*pi/6
        g.line((u,.186,z),(u+.504*w*cos(a),.184,z+.504*w*sin(a)),.033,'pearl',6)
        if art.high:
            x=u+.277*w*cos(a);y=z+.277*w*sin(a)
            g.line((x,.159,y),(x,.221,y),w*.066,'ruby' if k%2 else 'golden',8)

def roof(f,w,d,eave,rise,v=0,mat='roof',tiles=True):
    segment('双坡屋顶 · 分水脊和檐沟')
    h=eave+rise
    f.line((0,v-d*.5,h),(0,v+d*.5,h),.168,mat,10)
    for t in [-1,1]:
        x=w*.5*t
        a=f(x,v+d*.5,eave);b=f(x,v-d*.5,eave)
        p=f(0,v+d*.5,h);q=f(0,v-d*.5,h)
        panel([[a,b],[p,q]],mat,t<0)
        panel([[a-ez*.216,b-ez*.216],[p-ez*.216,q-ez*.216]],'oak',t>0)
        f.line((x,v-d*.5,eave-.098),(x,v+d*.5,eave-.098),.158,'pewter',8)
        for s in [-1,1]:
            y=v+s*d*.5
            f.beam((0,y,h-.039),(x,y,eave-.039),.237,'ivory')
            y-=s*.591
            pts=[f(0,y,h-.126),f(x,y,eave-.118),f(0,y,eave-.138)]
            craft.part.add(pts,[(2,1,0) if s*t>0 else (0,1,2)],'shell')
            inside=[p+V((0,.233*s,0)) for p in pts]
            craft.part.add(inside,[(0,1,2) if s*t>0 else (2,1,0)],'ivory')

        if art.mid:
            n=round(d/(.186 if art.high and tiles else .728 if tiles or art.high else 1.482))
            for j in range(n):
                y=v+d*((j+.5)/n-.5)
                f.line((x,y,eave+.015),(0,y,h+.014),.058 if tiles else .041,'tile' if tiles else 'pewter',6)
                if art.high and tiles:
                    f.line((x,y,eave+.008),(x+.112*t,y,eave-.021),.063,'terracotta',7,.077)
            if art.high and tiles:
                for j in range(31):
                    u=x*(j+.5)/31;z=h-rise*abs(u/x)
                    f.line((u,v-d*.494,z+.012),(u,v+d*.494,z+.012),.013,'terra',5)

def sides(f,parts,w,d,z,eave,n,outside='shrine'):
    bay=(d-.581)/n
    for t in [-1,1]:
        segment(('右侧' if t>0 else '左侧')+'长墙 · 拱窗和内侧窗框')
        x=t*(w*.5-.254)
        h=eave-z
        f.block(x,0,z+h*.5,.508,d,h+.062,outside)
        f.block(x,0,z+.661,.571,d,1.372,'taupe')
        parts.append([x,0,.526,d,0,eave])
        for a in [-1,1]:
            g=Facade(t*a*pi*.5,(w*.5-.265)*a+.266)
            g.block(0,.034,z+1.367,d,.191,.144,'ivory')
            g.block(0,.044,eave-.352,d+.177,.382,.429,'shell')
            g.block(0,.084,eave-.126,d+.267,.487,.173,'pale')
            for j in range(n):
                u=bay*(j+.5-n/2)
                glazing(g,u,z+1.745,bay*.515,h-3.107,3,a<0)
            for j in range(n+1):
                u=bay*(j-n*.5)
                g.block(u,.068,z+h*.5,.451,.454,h,'shell')
                g.block(u,.112,z+.538,.673,.557,1.093,'stone')
                for b in [eave-1.162,eave-.917]:
                    g.block(u,.101,b,.667,.597,.144,'ivory')
                if art.high and a>0:
                    g.block(u,.308,z+h*.528,.227,.047,h-2.724,'dove')
            if art.mid and a>0:
                for k in range(round(d/.476)):
                    u=d*((k+.5)/round(d/.476)-.5)
                    g.block(u,.185,eave-.621,.194,.228,.226,'pearl')
    segment('明梁屋架 · 拉杆和三角撑')
    for j in range(n+1):
        v=(j-.5*n)*bay
        f.block(0,v,eave-.417,w-.274,.256,.314,'oak')
        if art.mid:
            for t in [-1,1]:
                f.beam((w*.468*t,v,eave-.396),(0,v,eave+2.617),.231,'teak')
                f.beam((w*.291*t,v,eave+.186),(0,v,eave-.37),.163,'oak')
                f.block(w*.231*t,v,eave+.181,.134,.189,1.379,'teak')
            f.block(0,v,eave+.987,.157,.189,2.726,'teak')
        if j%2==1:
            f.line((0,v,eave-.371),(0,v,eave-1.818),.023,'bronze',6)
            for i in range(6 if art.mid else 1):
                t=i*pi/3
                u=.607*cos(t);y=v+.607*sin(t)
                f.line((0,v,eave-1.813),(u,y,eave-1.641),.034,'brass',6)
                f.ball(u,y,eave-1.529,.109,.107,.141,'opal',8,5)

def pew(g,x,v,w,z):
    g.block(x,v,z+.447,w,.493,.111,'beech')
    g.block(x,v+.23,z+.722,w,.089,.461,'oak')
    g.block(x,v+.224,z+.952,w+.039,.161,.106,'teak')
    if not art.mid:return
    g.block(x,v+.281,z+.624,w-.533,.131,.056,'beech')
    g.block(x,v+.337,z+.674,w-.496,.046,.109,'oak')
    for u in [-w*.5+.064,0,w*.5-.064]:
        g.block(x+u,v,z+.227,.097,.399,.462,'teak')
        g.block(x+u,v,z+.074,.141,.537,.113,'wood')
        if not u:continue
        g.block(x+u,v,z+.634,.119,.539,.367,'oak')
        g.block(x+u,v,z+.809,.153,.541,.092,'beech')
        if art.high:g.line((x+u-.079,v-.032,z+.646),(x+u+.079,v-.032,z+.646),.077,'brass',8)

def benches(f,parts,width,n,first,z):
    segment('木长椅 · 中路和横向走道')
    for j in range(n):
        y=first+1.094*j+(1.039 if j>=n//2 else 0)
        for s in [-1,1]:
            x=s*(width*.5+1.126)
            pew(f,x,y,width,z)
            parts.append([x,y,width,.557,0,z+1.014])
    f.block(0,.5*(first+y),z+.019,1.846,y-first+3.529,.029,'carpet')
    for t in [-1,1]:
        f.block(t*.848,.5*(first+y),z+.039,.037,y-first+3.48,.013,'golden')

def rear(f,parts,walks,w,d,z,eave,theme):
    v=-d*.5+.263
    f.block(0,v,(eave+z)*.5,w,.508,eave-z,'pale')
    parts.append([0,v,w,.542,0,eave])
    g=Facade(pi,d*.5)
    for x in [-.33*w,-.166*w,0,.166*w,.33*w]:
        glazing(g,x,z+1.803,1.748,eave-z-3.456,3)
    segment('讲台 · 抬高平面、十字架和两侧踏步')
    y=v+3.069
    stage=z+.709
    f.block(0,y,z+.338,w-.873,5.529,.699,'teak')
    f.block(0,y,stage-.045,w-.684,5.618,.114,'beech')
    walks.append([0,v+.203,y+2.819,w-.882,stage,stage])
    for s in [-1,1]:
        x=s*w*.347
        steps(f,x,w*.155,y+2.813,y+4.37,stage,z,5)
        walks.append([x,y+2.804,y+4.371,w*.154,stage,z])
        g=Facade(0,v+.316)
        g.block(w*.329*s,0,z+4.088,w*.228,.239,5.479,theme)
        for i in range(9):
            t=w*s*(.246+i*.021)
            h=2.347+1.381*abs((4-i)/4)
            g.block(t,.142,stage+.71+h*.5,.226,.223,h,'oak' if i%2 else 'beech')
            if art.high:g.block(t,.259,stage+.664+h*.5,.127,.041,h-.328,'teak')
    f.block(0,v+.344,z+4.377,w*.319,.47,7.586,theme)
    cross(f,0,v+.601,z+5.247,4.161,2.411,'shell' if theme=='shrine' else 'ruby')
    g=Facade(0,y+.911)
    g.block(0,0,stage+.522,1.411,.741,1.064,'teak')
    g.block(0,0,stage+1.133,1.754,.912,.186,'oak')
    g.block(0,.396,stage+.562,1.153,.092,.811,'beech')
    cross(g,0,.45,stage+.562,.623,.357,'shell')
    parts.append([0,y+.91,1.638,.844,0,stage+1.21])
    if art.mid:
        for t in [-1,1]:
            g.line((.504*t,0,stage+1.211),(.283*t,.046,stage+1.541),.023,'iron',6)
            g.line((.284*t,.046,stage+1.541),(.213*t,-.071,stage+1.569),.039,'lead',8)
        for j in [-1,1]:
            g.block(.172*j,0,stage+1.251,.311,.444,.034,'ivory')

def facade(f,parts,w,d,z,eave,mat):
    y=d*.5-.294
    gap=4.664
    for t in [-1,1]:
        x=(w+gap)*.25*t
        span=(w-gap)*.5
        f.block(x,y,(z+eave)*.5,span,.562,eave-z,mat)
        parts.append([x,y,span,.576,0,eave])
        f.block(x,y,z+.616,span,.664,1.243,'taupe')
        f.block(gap*.5*t,y-1.049,z+1.938,.164,2.282,3.917,'wood')
        parts.append([gap*.5*t,y-1.059,.179,2.293,0,z+3.946])
        g=Facade(0,d*.5)
        for i in range(2):
            u=t*(gap*.5+span*(.317+i*.416))
            glazing(g,u,z+1.711,span*.231,eave-z-2.934)
            glazing(Facade(pi,-d*.5+.61),-u,z+1.734,span*.226,eave-z-2.963,2,True)
        for u in [t*(gap*.5+.211),t*(w*.5-.429)]:
            g.block(u,.093,(eave+z)*.5,.561,.472,eave-z,'ivory')
    f.block(0,y,(z+4.097+eave)*.5,gap,.56,eave-z-4.097,mat)
    f.block(0,y,z+4.166,gap+.325,.852,.301,'pale')
    f.block(0,y,eave-.19,w+.359,.918,.478,'ivory')

def fengli():
    f=Facade(0,0)
    z=1.239;w=21.786;d=33.59;eave=9.677
    segment('镇中路 · 坡地基座与礼拜厅')
    parts=[];walks=[[0,-16.806,16.824,w,z,z]]
    base(f,w,d,z)
    sides(f,parts,w,d,z,eave,8)
    roof(f,w+1.172,d+1.207,eave,3.224)
    segment('前山墙 · 拱券和玫瑰窗')
    facade(f,parts,w,d,z,eave,'shrine')
    rose(Facade(pi,-16.177),0,0,8.096,1.453)
    rear(f,parts,walks,w,d,z,eave,'shrine')
    benches(f,parts,7.221,15,-7.412,z)
    place_plan('shishi-hall-fengli',parts,[[0,0,22.942,34.811,0,12.91]],walks)

def other(key):
    if key=='steeple':steeple();return '石狮堂门廊与钟塔'
    return second(key)

def incline(f,walks,w,a,b,z,m,k,n=8):
    # Steps fan towards the cross slope, with parallel grounded strips.
    def level(i,x):
        return z+(m+k*x-z)*(i/n)
    count=10
    for j in range(count):
        x=w*((j+.5)/count-.5)
        walks.append([x,a-.022,b+.012,w/count+.01,z,m+k*x])
    for i in range(n):
        v=a+(b-a)*i/n
        y=a+(b-a)*(i+1)/n
        def edge(v,at):
            return [f(x,v,level(at,x)) for x in [-w*.5,w*.5]]
        panel([edge(v,i+.718),edge(y,i+.718)],'salt' if i%2==0 else 'taupe',True)
        panel([edge(v,i+.718),edge(v,max(.0,i-.282))],'stone')
        for t in [-1,1]:
            x=w*.5*t
            p=f(x,v,level(i+.718,x));q=f(x,y,level(i+.718,x))
            panel([[p-ez*1.668,q-ez*1.668],[p,q]],'stone',t<0)
            f.beam((x*.984,v,level(i+.668,x)),(x*.984,y,level(i+.668,x)),.094,'pale')
        if art.mid:
            for j in range(5):
                x=(j-2)*1.202
                f.line((x,v,level(i+.718,x)+.003),(x,y,level(i+.718,x)+.003),.01,'grey',4)

def arch_open(g,u,v,z,w,h,cap,d,col):
    n=18 if art.high else 10 if art.mid else 6
    def edge(i,r,t):
        a=i*pi/n
        return g(u+r*w*.5*cos(a),v+t,z+r*h*sin(a))
    for i in range(n):
        def top(p):return V((p.x,p.y,cap))
        a=edge(i,1,0);b=edge(i+1,1,0);c=edge(i,1,-d);p=edge(i+1,1,-d)
        panel([[a,b],[top(a),top(b)]],col,True)
        panel([[c,p],[top(c),top(p)]],col)
        panel([[a,b],[c,p]],'ivory',True)
    arch_band(g,u,v+.077,z,w,h,.188,'ivory',18)
    if art.mid:
        for i in range(1,n):
            p=edge(i,1.056,.144)
            oval(p,(.041,.037,.049),'pale',7,4)

def bell(f,y,z,s):
    n=24 if art.high else 12 if art.mid else 8
    profile=[(-.716,.76),(-.576,.753),(-.422,.626),(-.167,.511),(.317,.42),(.481,.403),(.578,.339),(.634,.179)]
    lathe(0,-y,[(z+s*t,s*r) for t,r in profile],'bell',n,caps=False)
    lathe(0,-y,[(z+s*t,s*r*.917) for t,r in profile[::-1]],'bronze',n,caps=False)
    f.line((0,y,z-.739*s),(0,y,z+.829*s),.048*s,'iron',10)
    f.ball(0,y,z-.734*s,.137*s,.137*s,.147*s,'brass',10,5)
    for t,r in [(-.578,.774),(.321,.432)]:
        lathe(0,-y,[(z+s*t,s*r),(z+s*t+.047,s*r)],'brass',n)

def steeple():
    f=Facade(0,0)
    z=1.239;w=6.46;y=1.399
    segment('门廊 · 拱券和坡地收边')
    base(f,10.824,3.954,z,.089,2.353)
    parts=[];walks=[[0,-1.943,2.091,10.821,z,z]]
    incline(f,walks,8.899,2.058,5.038,z,.153,-.066,8)
    for s in [-1,1]:
        x=s*2.797
        for t in [-1,1]:
            v=y*t
            f.block(x,v,3.638,.837,.846,4.872,'pearl')
            f.block(x,v,1.913,1.111,.994,1.354,'taupe')
            f.block(x,v,2.559,1.174,1.056,.17,'shell')
            f.block(x,v,4.823,1.101,1.069,.211,'pale')
            parts.append([x,v,.911,.907,0,6.318])
            for a in [-1,1]:
                f.block(x+.164*a,v+.441,3.673,.087,.116,1.988,'dove')
        x=s*4.127
        q=(x,2.173,z+.918)
        b=(x,4.686,.958+.152-.066*x)
        f.line(q,b,.049,'iron',8)
        for j in range(4):
            u=j/3
            v=q[1]*(1-u)+b[1]*u
            h=q[2]*(1-u)+b[2]*u
            f.line((x,v,h-.961),(x,v,h),.034,'pewter',7)
        parts.append([x,3.427,.147,2.713,0,1.926])
    arch_open(f,0,1.827,4.874,4.791,.897,6.26,.855,'shrine')
    for t in [-1,1]:arch_open(Facade(t*pi/2,0),0,3.214,4.873,1.962,.632,6.263,.843,'shrine')
    f.block(0,-1.402,5.517,5.139,.874,1.46,'shrine')
    segment('前塔 · 白色束柱、花窗和题名')
    f.block(0,0,9.885,w,3.709,7.558,'shrine')
    for j in range(4):
        g=Facade(j*pi*.5,1.853 if j%2==0 else w*.5)
        width=w if j%2==0 else 3.708
        for t in [-1,1]:
            g.block(t*(width*.5-.363),.114,9.863,.473,.316,7.32,'ivory')
            if art.mid:g.block(t*(width*.5-.363),.281,9.866,.141,.071,6.294,'pale')
        if j==0:
            rose(g,0,0,10.346,1.721)
            g.block(0,.042,7.096,4.892,.252,1.194,'ivory')
            g.block(0,.168,7.096,4.683,.079,1.012,'rose')
            art.lettering(g,'石狮堂',0,.217,7.101,3.498,.946,'shell')
        elif j%2:
            glazing(g,0,7.441,1.24,4.219,2)
        for z0 in [6.134,8.046,12.961,13.511]:
            g.block(0,.132,z0,width+.419,.437,.21,'shell' if z0!=12.961 else 'pale')
    segment('敞钟室 · 铜钟和百叶窗')
    f.block(0,0,13.89,6.961,4.282,.528,'shell')
    f.block(0,0,14.164,6.236,3.907,.237,'pewter')
    for x in [-2.562,2.562]:
        for v in [-1.358,1.358]:
            f.block(x,v,15.913,.689,.647,3.494,'shrine')
            f.block(x,v,14.527,.856,.883,.478,'ivory')
            f.block(x,v,16.784,.842,.817,.219,'ivory')
    for j in range(4):
        g=Facade(j*pi/2,0)
        a=4.427 if j%2==0 else 2.067
        depth=1.689 if j%2==0 else 2.907
        arch_open(g,0,depth,16.798,a,.647,17.579,.65,'shrine')
        if j%2:
            for k in range(9):
                g.block(0,depth-.387,14.577+.217*k,a+.014,.118,.096,'teak')
        elif art.mid:
            for i in range(13):g.block((i-6)*.341,depth-.127,14.696,.043,.053,.768,'iron')
            g.block(0,depth-.128,15.081,4.414,.083,.066,'pewter')
    f.block(0,0,17.269,.327,3.241,.218,'wood')
    bell(f,0,15.944,1.479)
    segment('塔顶 · 四坡攒尖与竖缝')
    f.block(0,0,17.691,6.354,3.997,.307,'shell')
    corners=[(3.434,-2.24),(3.434,2.24),(-3.434,2.24),(-3.434,-2.24)]
    for i,p in enumerate(corners):
        q=corners[(i+1)%4]
        a=f(*p,17.818);b=f(*q,17.818);tip=f(0,0,21.787)
        craft.part.add([a,b,tip],[(1,0,2)],'roof')
        tube(a,tip,.081,'tile',7)
        if art.mid:
            for k in range(1,15):tube(a.lerp(b,k/15),tip,.018,'terra',4,.01)
    cross(f,0,0,22.574,2.37,1.429,'ruby')
    place_plan('shishi-hall-steeple',parts,[[0,0,w,3.717,0,21.77]],walks,[3916.71,19382.17])

hjbase=[10711.78,14028.25]

def second(key):
    if key=='hanjiang':hanjiang();return '基督教蚶江堂礼拜厅'
    if key=='court':schoolhouse();return '蚶江堂前庭与教室'
    raise KeyError(key)

def seating(f,parts,z):
    segment('一百八十席 · 十行双列、每列九席')
    for row in range(10):
        v=-5.286+row*1.391+(1.276 if row>=5 else 0)
        for s in [-1,1]:
            x=4.118*s
            parts.append([x,v,5.761,.686,0,z+1.046])
            if not art.mid:
                pew(f,x,v,5.748,z)
                continue
            f.block(x,v,z+.311,5.649,.157,.159,'teak')
            for i in range(9):
                u=x+(i-4)*.637
                f.block(u,v,z+.44,.604,.48,.109,'beech')
                f.block(u,v+.241,z+.731,.581,.121,.51,'oak')
                f.block(u,v+.226,z+.974,.594,.153,.071,'teak')
                if art.high:
                    for j in [-1,1]:
                        f.block(u+.227*j,v,z+.213,.071,.328,.426,'wood')
                        f.block(u+.252*j,v+.239,z+.738,.062,.164,.4,'teak')
                    f.block(u,v+.314,z+.721,.376,.032,.244,'beech')
                    f.block(u,v+.346,z+.668,.355,.101,.036,'oak')
    f.block(0,1.461,z+.026,1.867,17.772,.043,'bluebell')
    for t in [-1,1]:f.block(t*.871,1.461,z+.053,.031,17.74,.016,'pearl')

def hanjiang():
    f=Facade(0,0)
    z=.751;w=19.818;d=29.05;eave=9.234
    segment('蚶江堂 · 坡屋面长厅')
    parts=[];walks=[[0,-14.539,14.546,w,z,z]]
    base(f,w,d,z)
    sides(f,parts,w,d,z,eave,7,'limewash')
    roof(f,w+1.224,d+1.223,eave,3.161,mat='bluebell',tiles=False)
    facade(f,parts,w,d,z,eave,'ivory')
    rear(f,parts,walks,w,d,z,eave,'limewash')
    seating(f,parts,z)
    segment('山墙和高侧窗 · 线脚和圆眼')
    for a in [0,pi]:
        g=Facade(a,14.579)
        rose(g,0,.019,10.443,.877)
        for t in [-1,1]:
            g.beam((0,.111,12.179),(9.48*t,.111,9.28),.137,'bluebell')
            g.block(7.641*t,.211,9.107,4.192,.408,.169,'bluebell')
    art.lettering(f,'蚶江堂',0,14.671,7.193,4.101,1.214,'navy')
    art.lettering(Facade(pi,-13.943),'蚶江堂',0,.086,6.608,3.621,1.119,'bronze')
    place_plan('shishi-hall-hanjiang',parts,[[0,0,w,d,0,12.476]],walks,hjbase)

def desks(f,x,parts,z):
    segment(('北' if x<0 else '南')+'侧课室 · 双人木桌、条凳和黑板')
    for row in range(4):
        v=-1.871+1.593*row
        for t in [-1,1]:
            u=x+t*1.177
            f.block(u,v,z+.753,1.643,.585,.088,'beech')
            f.block(u,v,z+.598,1.546,.431,.217,'oak')
            f.block(u,v+.57,z+.413,1.541,.309,.082,'beech')
            for q in [-1,1]:
                f.block(u+q*.684,v,z+.319,.093,.39,.677,'teak')
                f.block(u+q*.633,v+.572,z+.201,.104,.248,.409,'oak')
            parts.append([u,v+.186,1.627,1.022,0,z+.803])
            if art.high and row%2==1:
                f.block(u+.211,v,z+.837,.363,.266,.084,'bluebell')
                f.block(u+.212,v,z+.844,.367,.268,.047,'ivory')
    f.block(x,-5.526,z+2.043,4.539,.117,1.563,'oak')
    f.block(x,-5.441,z+2.043,4.384,.064,1.452,'deep')
    f.block(x,-5.364,z+1.269,4.336,.238,.071,'beech')
    if art.mid:
        for i in range(9):
            u=x-1.786+.419*i
            for q in [-1,1]:
                f.beam((u-.126,-5.402,z+2.231+q*.137),(u+.121,-5.402,z+2.223-q*.146),.016,'pale')
            f.block(u,-5.4,z+1.841,.157,.021,.018,'pale')

def schoolhouse():
    f=Facade(0,0);z=.751;d=11.39;w=19.815
    parts=[];walks=[[0,-5.729,5.708,w,z,z]]
    segment('前院 · 临路低台和两侧教室')
    base(f,w,d,z)
    incline(f,walks,9.966,5.683,8.733,z,-.238,.029,7)
    for s in [-1,1]:
        x=s*6.614
        f.block(x,0,5.023,6.617,d,.325,'bluebell')
        f.block(x,0,4.866,6.777,d+.229,.181,'ivory')
        for t in [-1,1]:
            v=t*5.508
            f.block(x,v,2.837,6.447,.369,4.228,'shell')
            parts.append([x,v,6.42,.383,0,4.88])
        g=Facade(0,5.706)
        for j in [-1,1]:glazing(g,x+j*1.442,1.764,1.706,2.314,2)
        u=9.693*s
        f.block(u,0,2.841,.371,d,4.218,'shell')
        parts.append([u,0,.397,d,0,5.164])
        g=Facade(s*pi/2,9.886)
        for i in [-1,0,1]:
            glazing(g,i*3.624,1.799,1.781,2.324,3)
            glazing(Facade(-s*pi/2,-9.492),i*3.624,1.799,1.712,2.292,3,True)
        u=3.57*s
        for v,span in [(-5.062,1.266),(.409,5.379),(5.367,.664)]:
            f.block(u,v,2.83,.388,span,4.214,'pearl')
            parts.append([u,v,.41,span,0,4.877])
        f.block(u,0,4.437,.463,d,.987,'ivory')
        for j in [-1,1]:glazing(Facade(-s*pi/2,-3.365),j*1.219+.425*s,1.676,1.514,2.259,2)
        for v in [-4.353,-2.361,3.19,4.943]:
            f.block(u,v,2.348,.426,.149,3.271,'oak')
        desks(f,x,parts,z)

    segment('前院入口 · 两柱方廊和蓝灰色小尖顶')
    v=4.164
    for t in [-1,1]:
        for a in [-1,1]:
            x=t*2.397;y=v+a*1.303
            f.block(x,y,3.313,.407,.429,5.143,'ivory')
            f.block(x,y,1.316,.703,.708,1.148,'stone')
            f.block(x,y,5.096,.694,.709,.223,'bluebell')
            parts.append([x,y,.644,.666,0,5.963])
    arch_open(f,0,v+1.547,4.021,4.413,1.049,5.681,.456,'ivory')
    arch_open(f,0,v-1.089,4.021,4.413,1.049,5.681,.451,'ivory')
    f.block(0,v,5.894,5.861,3.618,.511,'pale')
    with section_at('门楣和灰蓝色披檐',0,-v):
        g=Facade(0,0)
        for i in range(4):
            a=pi/4+i*pi/2;b=a+pi/2
            pts=[g(4.528*cos(a),2.907*sin(a),6.135),g(4.528*cos(b),2.907*sin(b),6.135),g(0,0,7.674)]
            craft.part.add(pts,[(2,1,0)],'bluebell')
            tube(pts[0],pts[2],.059,'pewter',7)
    cross(f,0,v,8.376,1.831,1.003)
    place_plan('shishi-hall-court',parts,[[-6.608,0,6.619,d,0,5.194],[6.608,0,6.619,d,0,5.194],[0,v,5.862,3.666,0,6.233]],walks,hjbase)
