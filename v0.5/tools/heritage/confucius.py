"""Prefectural Confucius Temple. Survey way 905662235 supplies the footprint.
Seven by five bays, six dragon columns, two layers of four-sided hip roofs."""
from craft import *
import ornament as art
from ornament import column,bracket,frieze,crest,lattice,plaque
from halls import hip
from south import winding,platform

def dacheng(level):
    art.palette(level)
    for k,c in [('basalt','566b69'),('carving','73847d'),('white','e5d8bf'),('ochre','ba6a29'),('charred','4c332c'),('sun','dda555'),('jadeite','50897d')]:material(k,c)
    platform(37.163,23.123,1.292)
    segment('01 朱墙与石砌墙裙')
    box((0,.316,4.155),(33.151,15.717,5.811),'wall')
    box((0,0,7.585),(35.314,20.698,.4),'wood')
    xgrid=[-17.601,-12.823,-7.921,-2.951,2.951,7.921,12.823,17.601]
    ys=[-10.4,-6.989,-2.618,2.618,6.989,10.4]
    for k,y in enumerate(ys):
        segment('02 柱网 · 第'+str(k+1)+'列石柱')
        for i,x in enumerate(xgrid):
            if k==0 and 1<=i<=6:
                segment('03 盘龙檐柱 · '+str(i))
                winding(x,y,1 if x>0 else -1,1.292)
                continue
            if not art.high and 0<k<5 and 0<i<7:continue
            column((x,y,1.292),5.772,.288 if k==0 else .266,True)
    segment('04 前殿 · 七开间木隔扇')
    for a in [0,pi]:
        f=Facade(a,10.391)
        door=Facade(a,7.613 if not a else 8.223)
        for i,(l,r) in enumerate(zip(xgrid,xgrid[1:])):
            span=r-l
            t=(l+r)/2
            door.block(l,0,4.161,.311,.531,5.727,'cinnabar')
            if a==0 or i%2:
                lattice(door,t,3.755,span-.39,4.812,6 if i==3 else 4)
            else:
                door.block(t,0,4.219,span,.412,5.886,'wall')
                door.block(t,.226,1.887,span,.317,1.206,'stone')
            door.block(t,.109,6.195,span-.052,.416,.114,'yellow')
            if art.high:
                for j in range(9):
                    door.block(t+(j-4)*span/10,.16,6.548,.072,.249,.571,'charred')
        if art.mid:
            for x in xgrid:bracket(f,x,7.289,1.461)
            for i in range(7):
                x=(xgrid[i]+xgrid[i+1])*.5
                bracket(f,x,7.528,.879)
            frieze(f,36.497,7.274,.316)
            frieze(f,37.199,8.034,.802)
        f.block(0,0,7.173,36.626,.784,.487,'red')
        f.block(0,.771,8.501,37.097,.784,.478,'timber')
    segment('05 两山 · 石窗与雀替')
    for a in [pi/2,-pi/2]:
        f=Facade(a,17.592)
        f.block(0,0,7.19,21.651,.78,.453,'red')
        f.block(0,-.951,1.742,16.158,.433,.976,'stone')
        if art.mid:
            frieze(f,21.582,7.188,.324)
            for x in ys:bracket(f,x,7.249,1.334)
            for x in [-5.201,0,5.201]:
                f.block(x,-.895,4.297,3.006,.572,3.306,'grey')
                f.block(x,-.575,4.297,2.712,.071,3.097,'ink')
                for i in range(-4,5):f.block(x+i*.273,-.467,4.297,.091,.14,3.017,'stone')
                for i in range(-2,3):f.block(x,-.476,4.297+i*.521,2.699,.11,.089,'stone')
    segment('06 重檐庑殿顶 · 下檐')
    hip(40.613,25.588,8.709,2.382,30.162,15.066,.904,0)
    segment('07 腰檐额枋与斗拱铺作')
    box((0,0,11.198),(30.376,15.26,2.397),'cinnabar')
    for i in range(4):
        w,d=(15.273,30.417) if i%2 else (30.417,15.273)
        f=Facade(i*pi/2,d/2)
        n=5 if i%2 else 7
        f.block(0,.176,11.742,w+.376,.48,.431,'red')
        if art.mid:
            for k in range(n):
                x=((k+.5)/n-.5)*w
                f.block(x,.042,11.443,w/n-.279,.196,.634,'charred')
                for j in range(-3,4):
                    f.block(x+j*w/(n*8),.166,11.463,.053,.081,.596,'ochre')
            for k in range(n+1):bracket(f,w*(k/n-.5),11.726,1.138)
            frieze(f,w+.456,12.463,.753)
    if art.mid:
        plaque(Facade(0,12.164),'大成殿',0,7.588,5.319,1.639,'blue')
    segment('08 重檐庑殿顶 · 正脊与四垂脊')
    hip(34.418,19.457,12.762,5.017,15.044,.19,1.116,0)
    crest(Facade(0,0),15.372,17.832,.576,False)
    if art.mid:
        for j in [-1,1]:
            f=Facade(0,0,18.159)
            f.ball(j*7.39,0,.245,.363,.231,.425,'ridge',10,6)
            for k in range(5):
                f.line((j*(7.268+.11*k),0,.516),(j*(7.453+.116*k),0,.871+.163*k),.107,'tile' if k%2 else 'jade',7,.019)
    return '泉州府文庙大成殿'
