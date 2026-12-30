"""The white brick tower at the Anhai end of the bridge. Six sides,
five successive eaves, west-facing openings and a double-gourd finial."""
from craft import *
import craft
import ornament as art
from oldtown import colours,arch_band

def hexprofile(rows,m):
    lathe(0,0,[(z,r/cos(pi/6)) for z,r in rows],m,6,0)

def eave(top,ap,upper,level):
    outer=ap+.496
    bottom=top-.491
    for k in range(6):
        f=Facade(k*pi/3,0)
        def pt(t,v):
            r=outer+(upper-outer)*v
            return f(r*t/math.sqrt(3),r,bottom+.117*abs(t)**4*(1-v)+.482*v*(.769+.231*v))
        n=18 if art.high else 8 if art.mid else 4
        m=4 if art.high else 2
        rows=[[pt(j*2/n-1,q/m) for j in range(n+1)] for q in range(m+1)]
        under=[[w-ez*.124 for w in row] for row in rows]
        panel(rows,'pale')
        panel(under,'chalk',True)
        panel([under[0],rows[0]],'ivory')
        tube(rows[0][0],rows[-1][0],.062,'dove',7 if art.mid else 4)
        if not art.mid:continue
        tiles=round(outer*1.1547/(.137 if art.high else .312))
        for i in range(tiles):
            t=(2*i+1)/tiles-1
            tile='porcelain' if i%4==1 else 'dove'
            for j in range(m):tube(pt(t,j/m),pt(t,(j+1)/m),.037,tile,5,caps=False)
            p=pt(t,0)
            if art.high:
                tube(p,p+f.n*.066-ez*.024,.053,'chalk',7)
                tube(p+f.n*.069-ez*.022,p+f.n*.082-ez*.022,.026,'pale',6)
        for i in range(6):
            x=(i-2.5)*ap*.176
            f.block(x,ap+.112,bottom-.309,.168,.223,.228,'chalk')
            f.block(x,ap+.191,bottom-.213,.222,.323,.103,'ivory')
            if art.high:
                f.block(x,ap+.132,bottom-.447,.116,.112,.081,'pale')
                for s in [-1,1]:f.beam((x,ap+.106,bottom-.356),(x+s*.112,ap+.201,bottom-.205),.043,'dove')
    hexprofile([(bottom-.16,ap+.286),(bottom-.071,outer-.052),(bottom+.048,outer-.052)],'ivory')

def niche(f,w,sill,spring,openDoor):
    rise=w*.516
    shade='cavity' if openDoor else 'porcelain'
    n=18 if art.high else 9 if art.mid else 5
    if not art.mid:
        f.block(0,.032,(spring+sill)*.5,w,.071,spring-sill,shade)
        return
    f.block(0,.016,(spring+sill)*.5,w,.063,spring-sill,shade)
    points=[f(.5*w*cos(j*pi/n),.052,spring+rise*sin(j*pi/n)) for j in range(n+1)]
    craft.part.add([f(0,.052,spring)]+points,[(0,j+1,j+2) for j in range(n)],shade)
    arch_band(f,0,.182,spring,w,rise,.14,'chalk',17)
    for j in [-1,1]:
        f.block(j*(w*.5+.074),.102,(spring+sill)*.5,.148,.186,spring-sill,'chalk')
        f.block(j*(w*.5+.081),.134,spring,.229,.194,.093,'dove')
        if art.high:
            f.block(j*(w*.5+.014),.179,(spring+sill)*.5,.023,.056,spring-sill,'grey')
    f.block(0,.148,sill,w+.338,.274,.112,'dove')
    if openDoor and art.high:
        for i in range(5):
            x=(i-2)*w*.167
            f.block(x,.096,(spring+sill)*.5,.03,.033,spring-sill-.028,'iron')
        for z in [.201,.612]:f.block(0,.108,sill+z*(spring-sill),w,.032,.038,'iron')

def ruiguang(level):
    colours(level)
    material('chalk','e5e0d3',.86,stone=('白灰','e5e0d3',196,.221) if art.high else None)
    material('porcelain','a8aaa2',.78)
    material('cavity','343738',.89)
    segment('六角花岗石基座')
    hexprofile([(-.181,3.342),(.199,3.342),(.242,3.216),(.319,3.216),(.367,3.068),(.606,2.844),(.726,2.792)],'stone')
    for j in range(3):
        f=Facade(0,3.434-j*.232)
        f.block(0,0,.096+.19*j,2.471-j*.179,.456,.198,'stone')
    if art.mid:
        for j in range(6):
            f=Facade(j*pi/3,3.224)
            for i in range(6):f.block((i-2.5)*.571,0,.227,.552,.103,.088,'pale')
    levels=[.697,4.518,8.128,11.558,14.749,17.875]
    spans=[2.591,2.332,2.083,1.843,1.61,1.081]
    for k in range(5):
        lo,top=levels[k:k+2];ap,upper=spans[k:k+2]
        segment(f'第{k+1}层 · 六面塔身与拱龛')
        hexprofile([(lo-.042,ap+.122),(lo+.042,ap+.107),(lo+.129,ap+.073),(lo+.211,ap+.064)],'dove')
        hexprofile([(lo+.183,ap),(top-.501,ap)],'chalk')
        hexprofile([(top-.977,ap+.032),(top-.881,ap+.049)],'pale')
        hexprofile([(top-.769,ap+.141),(top-.636,ap+.235),(top-.551,ap+.282)],'chalk')
        for j in range(6):
            f=Facade(j*pi/3,ap)
            w=1.119-.085*k;sill=lo+.253
            spring=top-1.263-w*.492
            if k==0 and not j:sill=lo+.04
            niche(f,w,sill,spring,j==0 or k==4)
            x=ap/math.sqrt(3)-.134
            for s in [-1,1]:
                f.block(s*x,.049,(lo+top-.578)*.5,.181,.127,top-lo-.808,'ivory')
                if art.mid:
                    f.block(s*x,.094,lo+.355,.262,.195,.317,'pale')
                    f.block(s*x,.068,top-1.168,.238,.169,.126,'dove')
                    if art.high:
                        for n in range(3):f.block(s*x,.107,lo+.232+n*.117,.269,.193,.027,'ivory')
                        for n in range(7):
                            u=(w*.5+.187+x)*.5
                            f.block(s*u,.003,lo+.533+n*(top-lo-1.812)/7,max(.031,x-w*.5-.246),.012,.013,'pale')
        segment(f'第{k+1}层 · 砖叠涩与仿木挑檐')
        eave(top,ap,upper,k)
    segment('塔顶 · 仰莲座与葫芦刹')
    hexprofile([(17.821,1.193),(17.984,1.207),(18.112,.817),(18.246,.617)],'chalk')
    if art.mid:
        for j in range(12):
            a=j*pi/6
            oval((.612*cos(a),.612*sin(a),18.178),(.254,.151,.193),'ivory',7,4,a)
    lathe(0,0,[(18.146,.382),(18.343,.494),(18.481,.482),(18.611,.604),(18.831,.637),(19.019,.595),(19.213,.426),(19.331,.206),(19.434,.169),(19.532,.267),(19.638,.373),(19.828,.404),(20.031,.321),(20.202,.133),(20.372,.071),(20.55,.029)],'chalk',24 if art.mid else 9)
    return '安平桥瑞光塔'
