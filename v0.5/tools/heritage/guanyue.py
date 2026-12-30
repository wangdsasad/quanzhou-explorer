"""Tonghuai. Three separately placeable halls sharing a narrow street frontage.
The rear is shortened to stay between the mapped alley and lots 3884/3885."""
from craft import *
import ornament as art
from ornament import lettering,lattice,column,bracket,frieze,lantern,plaque
from halls import gable
from south import platform,winding

def palette(level):
    art.palette(level)
    for key,col in [('basalt','586969'),('carving','79908a'),('white','ebe2cf'),('cyan','328284'),('ultramarine','24456c'),('rose','c8423b'),('emerald','2a6e57'),('orange','d08433'),('black','1e1919'),('malachite','276452'),('pink','cf8d78')]:
        material(key,col,.72)

def scroll(f,span,h,pattern):
    f.block(0,0,h,span,.183,.718,'ultramarine')
    for j in [-1,1]:
        f.block(0,.113,h+.342*j,span,.067,.053,'gold')
        f.block(0,.119,h+.294*j,span,.069,.056,'emerald')
    n=round(span/.987)
    for i in range(n):
        x=(i+.5-n/2)*span/n
        f.ball(x,.102,h,.157,.068,.143,'rose' if i%2 else 'jade',7)
        if not art.high:continue
        for k in range(6):
            s=k*pi/3
            f.ball(x+.155*cos(s),.171,h+.141*sin(s),.071,.046,.069,pattern[k%3],6,3)
        f.ball(x,.216,h,.089,.055,.086,'gold')
        for j in [-1,1]:
            f.line((x+j*.115,.155,h-.166),(x+j*.351,.164,h-.105),.031,'emerald',5)
            f.line((x+j*.351,.164,h-.105),(x+j*.434,.164,h+.115),.031,'cyan',5)
            f.ball(x+j*.369,.174,h+.104,.058,.041,.088,'white',6,3)

def stonebank(f,x,z,w,design):
    f.block(x,0,z,w,.227,1.671,'stone')
    f.block(x,.128,z,w-.141,.077,1.428,'basalt')
    for j in [-1,1]:
        f.block(x+j*(w/2-.12),.173,z,.083,.082,1.577,'grey')
        f.block(x,.161,z+j*.714,w-.14,.073,.093,'grey')
    if not art.mid:return
    for i in range(13):
        a=(i/12-.5)*2
        u=x+a*w*.366
        v=z+.361*sin(1.39*pi*a+design)
        f.ball(u,.179,v,.118,.069,.11,'carving',7,3)
        if art.high:
            for j in [-1,1]:
                f.line((u,.191,v),(u+.083*j,.218,v+.161*j),.076,'stone',6,.008)
            f.ball(u,.251,v,.058,.044,.057,'grey')
    if art.high:
        for i in range(3):
            u=x+(i-1)*w*.263
            f.ball(u,.222,z-.511,.146,.061,.073,'stone',9,4)
            f.ball(u+.077,.228,z-.476,.087,.062,.085,'stone',8)

def temple(name,level):
    palette(level);mid=art.mid;high=art.high
    label,w,wallH,sweep,pattern,sign={
      'guanyue-wucheng':('武成殿',13.18,8.29,1.116,['yellow','cream','rose'],'正气'),
      'guanyue-chongxian':('崇先殿',10.92,7.07,.776,['rose','pink','white'],'崇先殿'),
      'guanyue-sanyi':('三义庙',10.92,7.07,.709,['white','cyan','yellow'],'三义庙')
    }[name]
    center=name=='guanyue-wucheng';left=name=='guanyue-chongxian'
    d=12.884;h=.851 if center else .674
    platform(w-.24,d,h,False)
    segment(label+' · 前埕台阶 石鼓与门庭')
    f=Facade(0,d/2)
    for k in range(5):
        z=(k+1)*h/5
        f.block(0,1.184-.264*k,z*.5,5.119-.046*k,.347,z,'grey' if k%2 else 'stone')
    for j in [-1,1]:
        f.beam((j*2.574,1.307,.141),(j*2.469,.054,h+.121),.254,'stone')
        f.block(j*2.604,.421,h-.144,.476,.706,.627,'grey')
        f.ball(j*2.604,.421,h+.344,.236,.311,.259,'stone',12)
    box((0,1.142,(h+wallH-.38)*.5),(w-.608,d-2.811,wallH-h-.38),'wall')
    box((0,0,wallH-.319),(w-.331,d-.318,.38),'wood')
    edge=w*.5-.532;inner=2.346 if center else 1.886
    segment(label+' · 穿斗梁柱与抬枋')
    for j in [-1,1]:
        for i in range(6):
            y=-5.831+2.314*i
            column((j*edge,y,h),wallH-h-1.104,.222,True,True)
        f=Facade(j*pi*.5,edge+.194)
        f.block(0,0,1.21,d-.247,.268,1.461,'stone')
        if mid:
            for i in range(5):
                p=(i-2)*2.351
                f.block(p,0,3.896,1.991,.278,3.767,'cinnabar')
                if i%2:lattice(f,p,3.964,1.581,2.228,3)
    f=Facade(0,5.865)
    for j in [-1,1]:
        x=j*inner
        segment(('左' if j==-1 else '右')+'檐柱与门联')
        if center:winding(x,-5.865,j,h)
        else:
            column(f(x,0,h),wallH-h-1.02,.268,True)
            if mid:
                f.block(x,.273,3.362,.281,.135,3.933,'red')
                for i in range(8):f.ball(x,.362,1.795+i*.452,.071,.041,.074,'gold',7,4)
        if mid:
            for t in [edge,inner]:
                bracket(f,j*t,wallH-1.096,1.352)
                f.beam((j*t,0,wallH-1.902),(j*(t-.974),.15,wallH-1.084),.122,'timber')
            bracket(f,j*(inner+edge)*.5,wallH-1.022,.891)
    segment(label+' · 木隔扇与浅浮雕裙板')
    door=Facade(0,4.113)
    for j in [-1,1]:
        u=j*(edge+inner)*.5;span=edge-inner-.115
        stonebank(door,u,h+.876,span,0 if center else 1.57 if left else -1.57)
        lattice(door,u,(h+wallH)*.5+.296,span,wallH-h-2.711,4)
        door.block(u,.142,h+1.729,span+.15,.382,.116,'stone')
        if mid:
            lantern(Facade(0,6.476),u,wallH-1.283,1.246 if center else .993)
            for k in range(3):
                lantern(Facade(0,5.214-k*.428),u+j*.615,wallH-1.618,.447)
    door.block(0,.037,h+2.319,inner*1.831,.154,4.661,'black')
    for j in [-1,1]:
        u=j*inner*.437
        door.block(u,.185,h+2.299,inner*.859,.164,4.533,'red' if not left else 'wood')
        if mid:
            for k in range(3):
                for i in range(7):
                    door.ball(u+(k-1)*inner*.288,.301,h+.421+i*.612,.061,.043,.062,'bronze',8,3)
            door.ball(j*.269,.378,h+1.96,.163,.056,.168,'gold',10)
            for k in range(12):
                a=k*pi/6;b=a+pi/6
                door.line((j*.269+.096*cos(a),.443,h+1.821+.111*sin(a)),(j*.269+.096*cos(b),.443,h+1.821+.111*sin(b)),.019,'bronze',6)
    segment(label+' · 彩绘雀替与剪瓷花饰')
    f.block(0,0,wallH-1.154,w-.152,.51,.573,'cinnabar')
    f.block(0,0,wallH-.447,w-.131,.76,.502,'wood')
    if mid:
        scroll(Facade(0,6.175),w-.172,wallH-1.144,pattern)
        frieze(Facade(0,6.431),w-.114,wallH-.551)
        plaque(Facade(0,6.594),'通淮关岳庙' if center else sign,0,wallH-1.199,5.223 if center else 3.288,1.302 if center else 1.093,'ink' if not left else 'red')
        if center:plaque(Facade(0,4.483),sign,0,5.997,2.199,.813,'blue')
    gable(w-.017,d+1.406,wallH,3.566 if center else 2.941,sweep,True)
    if mid:
        segment(label+' · 脊头花鸟')
        for j in [-1,1]:
            pts=[]
            for i in range(9):
                t=i/8
                pts.append(V((j*(w*.5-.084-.168*sin(t*pi)),-7.023+t*2.315,wallH+.17+sweep*.324+t*.716+.539*sin(pi*t))))
            for a,b in zip(pts,pts[1:]):
                tube(a,b,.084,'emerald',7)
                oval(a,(.171,.095,.099),pattern[int(abs(a.y)*7)%3],7,3)
            p=pts[4]
            oval(p+ez*.164,(.167,.208,.102),'jade',8,4)
            oval(p+V((0,-.148,.314)),(.102,.114,.111),pattern[0],8,4)
            if high:
                for k in range(5):
                    tube(p+ez*.131,p+V((j*.259,.471-k*.095,.289+k*.084)),.081,pattern[k%3],6,.023)
    return '通淮关岳庙'+label
