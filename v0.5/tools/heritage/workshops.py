"""Industrial heritage of the Yuanhe block. Preserve the existing game
yard and factory scale. Sawtooth lights and window grid use real geometry."""
from craft import *
import ornament as art
from oldtown import colours,brickwork,fanlight,gable

def mill(name,level):
    colours(level)
    for key,code in [('render','b4aa98'),('dust','918b82'),('concrete','aaa59b'),('oxide','874a3a'),('fired','7d392c'),('sheet','586668'),('putty','b9b4a4'),('canvas','dcc9b4'),('umberbrick','914033'),('soot','584841'),('bottle','486766'),('glazed','6b8885')]:
        material(key,code,.823,stone=('水泥',code,123,.241) if art.high and key=='concrete' else None)
    if name=='yuanhe-mill':factory();return '源和1916老厂房'
    if name=='yuanhe-stack':stack();return '源和1916砖烟囱'
    if name=='yuanhe-silo':silo();return '源和1916旧筒仓'
    if name=='yuanhe-east':shop(1);return '源和1916东车间'
    if name=='yuanhe-west':shop(-1);return '源和1916西车间'
    raise ValueError(name)

def factory_window(f,x,z,w,h,n,m,arch=False):
    f.block(x,.05,z,w+.192,.161,h+.197,'oxide')
    f.block(x,.164,z,w,.108,h,'glass')
    f.block(x,.188,z-h*.5-.11,w+.326,.421,.145,'concrete')
    if arch:fanlight(f,x,z+h*.5,w,.406,'oxide')
    if not art.mid:return
    for i in range(n):
        u=x+(i-(n-1)*.5)*w/n
        if art.high:
            for j in range(m):
                t=z+(j-(m-1)*.5)*h/m
                f.block(u,.219,t,w/n-.035,.022,h/m-.031,rng.choice(['bottle','glass','glazed','glass','skyglass']))
        f.block(u-w/n*.5,.244,z,.046,.072,h,'iron')
    f.block(x+w*.5,.244,z,.046,.072,h,'iron')
    for j in range(m+1):f.block(x,.232,z+h*(j/m-.5),w,.083,.039,'iron')
    if art.high:
        for t in [-1,1]:
            f.block(x+t*(w*.5+.059),.149,z,.092,.237,h+.254,'plaster')
            f.block(x,.14,z+t*(h*.5+.049),w+.217,.17,.078,'dust')
        for k in [-1,0,1]:f.ball(x+k*w*.364,.267,z+.021,.034,.022,.037,'bronze')

def door(f,x,z,w,h):
    f.block(x,.089,z,w,.159,h,'shadow' if 'shadow' in mats else 'dark')
    for side in [-1,1]:
        u=x+.247*w*side
        f.block(u,.181,z,w*.477,.142,h-.14,'deep')
        if art.mid:
            f.block(u,.237,z+.541,w*.428,.088,h*.404,'glass')
            for k in range(6):f.block(u+(k-2.5)*w*.072,.306,z+.552,.041,.093,h*.417,'iron')
            for t in [-1,1]:f.block(u,.264,z+.552+t*h*.093,w*.417,.106,.045,'iron')
            f.block(u,.27,z-.726,w*.394,.079,h*.309,'bottle')
            f.block(x+side*.112,.326,z-.216,.064,.126,.556,'bronze')
        if art.high:
            for t in [-1,1]:f.beam((u+t*w*.187,.321,z-1.178),(u-t*w*.187,.321,z-.241),.062,'iron')
            for j in range(3):f.block(x+side*w*.461,.322,z+(j-1)*1.138,.195,.056,.101,'bronze')

def factory():
    segment('主厂房 · 水泥柱网与红砖勒脚')
    box((0,0,3.874),(30.181,21.675,7.815),'concrete')
    box((0,0,.292),(30.441,22.074,.625),'grey')
    for side in [0,pi]:
        f=Facade(side,10.852)
        f.block(0,.015,1.317,30.123,.188,1.812,'fired')
        if side==0:brickwork(Facade(0,10.967),0,1.298,29.984,1.684,[(0,1.521,4.019,3.027)],.421)
        for k in range(10):
            u=(k-4.5)*3.295
            f.block(u,.123,3.924,.321,.352,7.737,'dust')
            f.block(u,.159,.598,.474,.466,1.199,'grey')
            f.block(u,.193,7.212,.474,.478,.523,'render')
        for k in range(9):
            u=(k-4)*3.295
            if not side and abs(k-4)<=1:continue
            factory_window(f,u,4.917,1.834,2.489,4,5,True)
            if art.mid:
                for i in range(6):
                    f.block(u+(i-2.5)*.303,.156,1.647,.167,.097,.196,'dark')
        f.block(0,.149,7.643,30.617,.602,.208,'grey')
        f.block(0,.219,7.849,30.848,.774,.17,'putty')
    segment('门厅 · 旧钢门与雨棚')
    f=Facade(0,10.976)
    door(f,0,1.814,4.836,3.516)
    for s in [-1,1]:factory_window(f,s*3.717,2.131,1.441,2.653,3,4)
    f.block(0,.901,3.781,10.012,2.204,.154,'sheet')
    if art.mid:
        for j in range(36):f.block((j-17.5)*.272,.962,3.876,.072,2.171,.072,'iron')
        for x in [-4.572,-2.449,2.449,4.572]:
            f.line((x,1.949,3.909),(x,.174,5.11),.033,'iron',7)
            f.ball(x,.197,5.127,.116,.041,.076,'oxide')
    f.block(0,.023,5.953,8.176,.262,1.433,'fired')
    art.lettering(f,'源和1916',0,.161,5.949,6.37,1.082,'cream')
    segment('锯齿屋顶 · 高侧采光带')
    for k in range(5):
        y=-10.853+4.321*k
        box((0,y+2.155,7.795),(30.529,4.333,.194),'sheet')
        for s in [-1,1]:
            pts=[(15.059*s,y,7.691),(15.059*s,y+4.312,7.691),(15.059*s,y+4.121,9.542)]
            import craft
            craft.part.add(pts,[(0,1,2) if s>0 else (2,1,0)],'dust')
        points=[(-15.296,y,7.922),(15.296,y,7.922),(15.296,y+4.216,9.606),(-15.296,y+4.216,9.606)]
        craft.part.add(points,[(0,1,2,3)],'sheet')
        box((0,y+4.204,8.691),(30.453,.119,1.693),'glazed')
        if art.mid:
            for j in range(27):
                x=(j-13)*1.164
                box((x,y+4.203,8.689),(.072,.166,1.791),'iron')
                rod((x,y,7.971),(x,y+4.213,9.636),.063,'iron')
            box((0,y+4.21,8.743),(30.519,.157,.082),'iron')
            box((0,y+4.179,9.602),(30.871,.298,.132),'grey')
        if art.high:
            for j in range(66):
                x=(j-32.5)*.462
                tube((x,y,7.928),(x,y+4.219,9.612),.039,'grey',5)
    segment('排水管与设备带')
    for x in [-14.652,14.652,-8.208,8.208]:
        f=Facade(0,11.293)
        f.line((x,0,.153),(x,0,7.821),.072,'iron',9)
        if art.high:
            for j in range(7):f.line((x,0,.71+j),(x,0,.779+j),.104,'bronze',8)

def shop(sign):
    segment('改造车间 · 砖山墙与天沟')
    west=sign<0
    box((0,0,2.734),(9.235,19.743,5.548),'render' if west else 'concrete')
    box((0,0,.388),(9.371,19.879,.816),'grey')
    with section_at('长向坡屋顶',0,0,0,pi*.5):
        gable(20.359,9.803,5.462,2.159,'grey','sheet' if west else 'tea','grey',.218)
    for direction in [0,pi]:
        f=Facade(direction,9.892)
        segment(('门楼' if not direction else '后立面')+' · 拱窗与砖细部')
        for j in [-1,1]:
            for t in [-1,1]:
                f.block(j*(2.192+1.845*t),.071,2.912,.201,.284,5.107,'oxide')
            f.beam((j*4.523,.128,5.506),(0,.128,7.548),.201,'oxide')
        f.block(0,.158,5.473,9.436,.443,.132,'concrete')
        if art.mid:
            f.line((0,.131,6.283),(0,.193,6.283),.688,'oxide',18)
            f.line((0,.199,6.283),(0,.246,6.283),.516,'dark',16)
            for j in range(7):
                x=(j-3)*.132
                f.block(x,.253,6.273,.073,.119,2*sqrt(.512*.512-x*x),'teak')
        if direction or west:
            for i in [-1,1]:factory_window(f,i*2.974,2.367,1.951,2.341,4,6,True)
            if not direction:door(f,0,1.743,3.151,3.377)
            else:factory_window(f,0,2.376,2.388,2.318,4,5,True)
        else:
            factory_window(f,-1.601,2.367,4.115,3.363,7,6)
            door(f,2.465,1.806,2.417,3.297)
            f.block(0,.428,4.216,8.002,1.16,.144,'sheet')
        if art.high:brickwork(f,0,4.792,9.112,.997,(),.327)
    segment('外侧 · 高窗、金属管线和壁灯')
    f=Facade(sign*pi*.5,4.628)
    for j in range(5):
        x=(j-2)*3.777
        factory_window(f,x,2.917,2.042 if west else 2.308,2.151,5,4,west)
        f.block(x-1.741,.048,2.757,.262,.259,5.419,'oxide')
        if art.mid:
            f.line((x-1.741,.249,3.137),(x-1.741,.621,3.137),.039,'iron')
            f.line((x-1.741,.58,3.177),(x-1.741,.58,3.047),.086,'iron',8,.202)
            f.ball(x-1.741,.58,3.039,.113,.112,.129,'opal',8)
            for k in range(6):f.block(x+(k-2.5)*.277,.056,1.272,.157,.054,.214,'dark')
    if art.high:
        brickwork(f,0,4.821,19.672,.751,(),.299)
        for h in [4.988,5.218]:
            f.line((-9.863,.243,h),(9.863,.243,h),.083,'iron',8)
            for k in range(10):f.line(((k-4.5)*2.102,.241,h),((k-4.5)*2.102+.091,.241,h),.118,'bronze',9)
        for s in [-1,1]:
            x=8.671*s
            f.line((x,.264,.332),(x,.264,5.413),.087,'iron',10)
            f.line((x,.264,.341),(x,.383,.193),.081,'iron',8)

def stack():
    import craft
    segment('旧红砖烟囱 · 方座与收分筒壁')
    box((0,0,1.022),(3.142,3.142,2.186),'oxide')
    box((0,0,2.124),(3.308,3.308,.289),'concrete')
    def radius(z):return 1.55-.0347*(z-2.22)
    rows=[(2.201,1.59),(3.019,radius(3.019)),(15.613,radius(15.613)),(15.881,1.078),(16.048,1.241),(16.846,1.237),(16.94,1.332),(17.018,1.327),(17.019,.769),(14.126,.738)]
    lathe(0,0,rows,'soot',48 if art.high else 22 if art.mid else 10,caps=False)
    lathe(0,0,[(13.949,.769),(14.199,.769)],'dark',23)
    if art.high:
        segment('红砖错缝与烟道内壁')
        for i in range(111):
            z=2.267+.12*i;r=radius(z)
            n=round(tau*r/.314)
            for j in range(n):
                a=tau*(j+.5*(i%2))/n
                pts=[((r+.018)*cos(a+u),(r+.018)*sin(a+u),z+v) for u,v in [(-.964*pi/n,0),(.964*pi/n,0),(.964*pi/n,.111),(-.964*pi/n,.111)]]
                craft.part.add(pts,[(0,1,2,3)],rng.choice(['oxide','oxide','fired','umberbrick','brick']))
        for i in range(7):
            for j in range(27):
                a=tau*(j+.5*(i%2))/27
                box((1.219*cos(a),1.219*sin(a),16.091+.114*i),(.086,.273,.101),'umberbrick' if (i+j)%4 else 'fired',a)
    if art.mid:
        segment('铁箍、检修爬梯与避雷杆')
        for k in range(8):
            z=3.238+k*1.753;r=radius(z)+.047
            lathe(0,0,[(z,r),(z+.092,r-.004)],'iron',43 if art.high else 14,caps=False)
            if art.high:
                for i in range(12):
                    a=tau*i/12
                    oval((r*cos(a),r*sin(a),z+.041),(.026,.025,.023),'bronze')
        for s in [-1,1]:
            tube((s*.261,-1.801,2.294),(s*.261,-1.479,17.574),.039,'iron',7)
        for k in range(49):
            z=2.424+k*.301;y=-1.801+(z-2.294)*.02108
            tube((-.27,y,z),(.27,y,z),.024,'iron',6)
            if art.high and k%4==1:
                for s in [-1,1]:tube((s*.258,y,z),(s*.258,-radius(z)+.092,z),.039,'iron',6)
        tube((.987,.397,15.314),(.987,.397,18.427),.028,'iron',6,.017)
        if art.high:
            for k in range(10):
                for i in range(12):
                    def pt(j):return (.412*cos(j*pi/12),-1.578-.412*sin(j*pi/12),10.164+.737*k)
                    tube(pt(i),pt(i+1),.019,'iron',5)
        lathe(0,0,[(16.839,1.272),(16.915,1.272)],'iron',38,caps=False)

def silo():
    segment('混凝土仓体 · 分仓腰线')
    n=72 if art.high else 28 if art.mid else 12
    lathe(0,0,[(-.038,3.171),(.471,3.195),(.606,3.082),(8.912,2.969),(9.019,3.112),(9.424,3.155)],'concrete',n)
    lathe(0,0,[(9.397,3.228),(9.586,3.205),(9.997,.892),(10.128,.772)],'sheet',n)
    lathe(0,0,[(10.13,.728),(10.427,.674),(10.529,.422)],'iron',n)
    if art.mid:
        for j in range(8):
            z=1.043+j*1.046;r=3.109-z*.012
            lathe(0,0,[(z,r),(z+.063,r)],'grey',n,caps=False)
        segment('仓顶 · 护栏和放射形板缝')
        for j in range(32):
            a=j*pi/16;c=cos(a);s=sin(a)
            tube((3.206*c,3.206*s,9.592),(.791*c,.791*s,10.064),.036,'iron',6)
            if j%2==0:
                tube((3.052*c,3.052*s,9.522),(3.052*c,3.052*s,10.562),.032,'iron',7)
        for k in range(3):
            for j in range(n):
                a=tau*j/n;b=tau*(j+1)/n;z=9.823+.367*k
                tube((3.052*cos(a),3.052*sin(a),z),(3.052*cos(b),3.052*sin(b),z),.025,'iron',5,caps=False)
        segment('输送管线 · 阀件与检修口')
        for k in range(4):
            a=k*pi*.5+.386;c=cos(a);s=sin(a)
            tube((3.191*c,3.191*s,.151),(3.191*c,3.191*s,10.77),.174,'grey',12)
            tube((3.191*c,3.191*s,10.77),(.492*c,.492*s,10.77),.176,'grey',12)
            tube((.492*c,.492*s,10.77),(.492*c,.492*s,10.274),.174,'grey',12)
            if art.high:
                for j in range(11):
                    z=.463+j*.914
                    tube((3.191*c,3.191*s,z),(3.191*c,3.191*s,z+.098),.238,'iron',12)
                    for i in range(8):
                        b=i*pi/4
                        tube((3.191*c+.207*cos(b),3.191*s+.207*sin(b),z+.096),(3.191*c+.207*cos(b),3.191*s+.207*sin(b),z+.134),.016,'bronze',5)
