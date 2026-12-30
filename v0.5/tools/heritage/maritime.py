"""Projected footprint of the museum facing Donghu Street."""
from craft import *
import ornament as art
from oldtown import colours
from harbours import place_plan

def museum(name,level):
    colours(level)
    for key,col in [('glaze','738d8b'),('jadeglass','3e6b6b'),('lagoon','608585'),('white','e9e5d6'),('hull','caad79'),('ochre','ae8950'),('ivory','efe9d7'),('sail','ddd9ca'),('chalk','dcd5c6'),('screen','80847c'),('brass','af8755'),('mist','c2c1b2'),('rust','864b35'),('truss','697272')]:
        material(key,col,.726 if key not in ['jadeglass','glaze'] else .267,stone=('东湖展馆外墙',col,377,.172) if art.high and key in ['hull','sail'] else None)
    if name=='seamuseum-body':body();return '东湖海交馆两翼与门厅'
    if name=='seamuseum-sails':sails();return '东湖海交馆帆桅楼'
    raise ValueError(name)

def curtain(f,x,z,w,h,columns,tiers):
    f.block(x,.096,z,w,.196,h,'jadeglass')
    if art.mid:
        for i in range(columns):
            u=x+(i+.5-columns*.5)*w/columns
            f.block(u-w/columns*.5,.249,z,.089,.194,h,'iron')
            if art.high:
                for j in range(tiers):
                    y=z+(j+.5-tiers*.5)*h/tiers
                    f.block(u,.199,y,w/columns-.074,.031,h/tiers-.057,rng.choice(['jadeglass','glaze','skyglass','lagoon','jadeglass']))
        f.block(x+w*.5,.249,z,.091,.194,h,'iron')
        for j in range(tiers+1):f.block(x,.243,z+(j-tiers*.5)*h/tiers,w,.137,.094,'iron')
    f.block(x,.199,z-h*.5-.099,w+.298,.447,.212,'white')

def body():
    segment('东湖馆 · 船身形底层和展厅基座')
    box((0,0,.142),(87.985,36.161,3.021),'grey')
    box((0,0,1.811),(88.392,36.455,.492),'stone')
    box((0,0,3.592),(86.226,35.871,4.199),'hull')
    box((0,0,8.092),(88.52,36.714,4.694),'sail')
    box((0,0,5.724),(88.796,36.893,.577),'white')
    box((0,0,10.472),(88.991,37.211,.288),'white')
    box((0,0,10.654),(87.776,36.021,.154),'mist')
    for s in [-1,1]:
        with section_at('西翼 · 舟船展览馆' if s>0 else '东翼 · 宗教石刻馆',s*26.819,0):
            segment('船舷、连续横窗与圆形采光窗')
            v=Facade(0,18.384)
            curtain(v,0,8.133,30.516,2.217,17,2)
            for y in [6.263,10.103]:v.block(0,.171,y,34.534,.432,.315,'white')
            f=Facade(0,17.956)
            for j in range(9):
                x=(j-4)*3.729
                f.block(x,.21,3.884,2.974,.45,3.654,'hull')
                f.line((x,.476,3.816),(x,.617,3.816),.896,'white',24 if art.high else 10)
                f.line((x,.614,3.816),(x,.642,3.816),.722,'jadeglass',24 if art.high else 10)
                if art.mid:
                    for k in range(12):
                        t=k*pi/6
                        f.ball(x+.816*cos(t),.667,3.816+.816*sin(t),.032,.042,.032,'brass')
                    f.block(x,.674,3.827,1.42,.073,.062,'bronze')
                    f.block(x,.674,3.827,.061,.074,1.432,'bronze')
                    f.block(x+1.693,.327,4.031,.19,.789,3.421,'white')
                    if art.high:
                        for k in range(6):f.block(x,.443,2.224+k*.592,2.955,.052,.024,'ochre')
            segment('上扬舷墙和外伸短檐')
            def p(t,z=0,back=0):
                return V((s*(32.792*t-16.312),-18.776+back,10.673+1.872*t**3+z))
            n=22 if art.mid else 5
            for i in range(n):
                a=i/n;b=(i+1)/n
                x=p(a);y=p(b)
                panel([[V((x.x,x.y,10.33)),V((y.x,y.y,10.33))],[x,y]],'hull',s<0)
                panel([[x,y],[p(a,0,1.531),p(b,0,1.531)]],'chalk',s<0)
                rod(x,y,.144,'white')
                if art.high:rod(p(a,-.142,-.022),p(b,-.142,-.022),.035,'brass')
            for j in range(13):
                u=s*(.333+j*1.178)
                v.block(u,.144,8.507,.233,.856,3.634,'white')
    segment('侧立面 · 层间挑板和高窗')
    for s in [-1,1]:
        f=Facade(s*pi*.5,44.293)
        for k in range(11):
            u=(k-5)*3.264
            curtain(f,u,8.142,2.157,2.584,2,3)
            f.block(u,.077,3.57,2.856,.224,4.491,'hull')
            curtain(f,u,3.828,1.282,2.251,2,2)
            f.block(u+1.401,.27,6.215,.326,.464,8.055,'ivory')
        f.block(0,.035,1.044,36.726,.368,1.942,'stone')
        f.block(0,.169,5.78,36.712,.416,.331,'white')
    segment('后场 · 库房和装卸口')
    f=Facade(pi,18.413)
    for k in range(16):
        x=(k-7.5)*5.367
        curtain(f,x,7.934,4.385,2.031,4,2)
        f.block(x,.075,3.21,5.31,.192,4.584,'hull')
        if k in [1,5,11,14]:
            f.block(x,.197,3.116,3.43,.142,4.526,'iron')
            f.block(x,1.016,5.348,4.201,2.097,.194,'ivory')
            if art.mid:
                for j in range(18):f.block(x,.32,1.207+j*.211,3.282,.114,.058,'screen')
        else:curtain(f,x,3.927,3.614,1.714,3,2)
        f.block(x-2.592,.18,5.745,.229,.564,9.237,'chalk')
    segment('甲板 · 天窗及遮挡设备的格栅')
    for s in [-1,1]:
        for j in range(3):
            u=s*(17.813+j*9.311)
            box((u,0,10.957),(6.436,19.028,.593),'chalk')
            box((u,0,11.285),(6.106,18.684,.117),'glaze')
            if art.mid:
                for k in range(14):box((u,(k-6.5)*1.396,11.37),(6.155,.101,.127),'white')
                for k in range(4):box((u+(k-1.5)*1.946,0,11.385),(.113,18.79,.114),'ivory')
    segment('东湖街入口 · 立柱、玻璃门与标牌')
    x=-1.872
    box((x,-20.539,5.392),(15.848,6.894,10.353),'sail')
    box((x,-21.432,10.689),(16.382,8.371,.444),'white')
    box((x,-22.553,.343),(16.009,8.729,1.519),'stone')
    f=Facade(0,23.999,0,x)
    curtain(f,0,6.021,13.151,8.767,10,6)
    for j in range(5):
        u=(j-2)*2.367
        for s in [-1,1]:
            f.block(u+s*.568,.342,2.659,1.099,.16,3.101,'glass')
            if art.mid:
                f.block(u+s*.043,.453,2.614,.086,.107,3.127,'bronze')
                f.block(u+s*.194,.561,2.742,.043,.042,.72,'brass')
        f.block(u,.429,1.309,2.377,.081,.288,'bronze')
    for u in [-7.036,-5.706,5.706,7.036]:
        f.line((u,1.438,.909),(u,1.438,10.625),.331,'white',12)
        f.line((u,1.438,1.077),(u,1.438,1.636),.49,'stone',12)
    f.block(0,1.612,4.746,15.509,3.565,.246,'jadeglass')
    f.block(0,3.336,4.709,15.641,.205,.473,'white')
    f.block(0,1.713,9.192,15.811,.849,2.17,'sail')
    art.lettering(f,'泉州海外交通史博物馆',0,2.234,9.206,15.119,1.544,'bronze')
    if art.mid:
        for j in range(19):f.block((j-9)*.819,1.799,4.901,.078,2.997,.099,'bronze')
    for j in range(10):
        y=26.937+j*.268
        h=1.099-(j+.5)*.162
        box((x,-y,h-.493),(14.718,.296,1.018),'stone')
        if art.mid:
            for i in range(9):box((x+1.625*(i-4),-y,h),(1.611,.277,.042),'pale')
    for s in [-1,1]:
        for j in range(5):
            u=x+s*6.151
            box((u,-26.861-.637*j,1.534-j*.383),(.076,.076,.9),'bronze')
        tube((u,-26.861,1.983),(u,-29.506,.385),.048,'brass',8)
    place_plan('seamuseum-body',[[0,0,87.78,36.716,0,10.364],[x,20.859,15.842,5.793,0,10.618]]+[[x+u,25.419,.758,.771,0,10.647] for u in [-7.036,-5.706,5.706,7.036]],[[x,24.844,16.04,2.416,0,10.726]],[[x,23.711,26.816,15.934,1.103,1.103],[x,26.813,29.506,14.712,1.104,-.521]])

def sails():
    segment('七层帆桅楼 · 核心筒和两端竖井')
    x=-1.872
    box((x,-1.091,19.301),(14.82,17.281,17.357),'hull')
    box((x,-1.091,28.116),(15.016,17.446,.384),'white')
    box((x,1.395,28.942),(6.991,7.221,1.528),'sail')
    box((x,1.395,29.781),(7.262,7.614,.219),'white')
    for s in [-1,1]:
        u=x+s*7.133
        box((u,-1.013,19.937),(1.163,17.996,18.638),'sail')
        box((u,-1.013,29.441),(1.458,18.143,.374),'ivory')
        f=Facade(s*pi*.5,u*s+.597,0,0,-1.024)
        for k in range(5):
            h=12.452+k*3.468
            curtain(f,0,h,13.891,2.189,9,2)
            f.block(0,.353,h+1.383,16.857,.836,.298,'chalk')
            if art.mid:
                for j in range(7):f.block((j-3)*2.277,.662,h,.083,.986,2.939,'white')
    segment('南面 · 窄窗、百叶与楼顶桅杆')
    f=Facade(pi,7.568,0,x)
    for k in range(5):
        h=12.591+k*3.439
        for i in range(6):curtain(f,(i-2.5)*2.161,h,1.319,2.033,2,2)
        f.block(0,.119,h+1.462,14.633,.353,.266,'ivory')
    for u in [-1.038,1.038]:
        tube((x+u,1.391,29.805),(x+u,1.391,32.491),.081,'truss',8,.046)
    segment('北面 · 竖向采光带和檐下开孔')
    f=Facade(0,9.731,0,x)
    curtain(f,0,19.239,13.151,16.711,10,11)
    for k in range(6):f.block(0,.392,10.685+k*3.439,14.359,.772,.373,'white')
    for i in [-1,1]:
        f.block(i*.539,.581,20.602,.442,1.485,20.503,'sail')
        f.block(i*.539,1.351,20.639,.076,.133,20.194,'bronze')
    segment('帆板 · 两片斜收曲面与横向分缝')
    def sail(s):
        # The curved external screens are not a reconstruction of the exhibit ship.
        peak=28.644 if s<0 else 26.371
        foot=11.138
        def point(v,t,back=0):
            w=(15.765 if s<0 else 13.446)*(1-.653*t)+1.43*sin(t*pi)
            return V((x+s*(.964+w*v),-11.316-3.191*v-1.261*sin(pi*v)*sin(pi*t)+back,foot+(peak-foot)*t+(.299+1.029*t)*v**3))
        n=20 if art.high else 10 if art.mid else 4
        m=24 if art.high else 12 if art.mid else 4
        rows=[[point(i/n,j/m) for i in range(n+1)] for j in range(m+1)]
        rear=[[p+ey*.417 for p in row] for row in rows]
        panel(rows,'sail',s<0);panel(rear,'chalk',s>0)
        panel([rows[m],rear[m]],'white',s<0)
        panel([rear[0],rows[0]],'truss',s<0)
        for i in [0,-1]:
            panel([[r[i] for r in rows],[r[i] for r in rear]],'ivory',(i==0)!=(s<0))
            for a,b in zip(rows,rows[1:]):rod(a[i],b[i],.162,'white')
        for j in range(1,10 if art.mid else 4):
            t=j/(10 if art.mid else 4)
            for i in range(n):
                rod(point(i/n,t,-.104),point((i+1)/n,t,-.104),.161,'hull' if j%2 else 'white')
                if art.high:rod(point(i/n,t-.014,-.041),point((i+1)/n,t-.014,-.041),.034,'brass')
            if art.mid:
                for k in range(3):rod(point((k+1)*.287,t,.342),V((x+s*(k+1)*1.763,-9.578,foot+(peak-foot)*t)),.086,'truss')
        if art.high:
            for i in range(1,14):
                for j in range(m):tube(point(i/14,j/m,-.016),point(i/14,(j+1)/m,-.016),.018,'mist',4,caps=False)
        for u in [.226,.952]:
            rod(point(u,.054,.317),point(u,.054,.317)+V((0,.231,-1.372)),.175,'truss')
    for s in [-1,1]:sail(s)
    segment('前桅与斜拉杆')
    tube((x,-11.159,10.816),(x,-11.159,33.825),.229,'hull',14,.088)
    for s in [-1,1]:
        tube((x,-11.159,32.539),(x+s*19.664,-15.693,10.721),.033,'truss',6)
        if art.high:
            for j in range(5):tube((x,-11.161,31.451-j*.493),(x+s*9.34,-9.077,17.051-j*1.095),.017,'truss',5)
    place_plan('seamuseum-sails',[],[[x,.957,15.189,17.425,0,28.348],[x,.957,5.114,5.338,0,30.073]])
