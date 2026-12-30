"""Chengtian's north-south axis. A path 3.1 m wide runs through relation
12120183 in the game's road network. Keep the centre bay open at every LOD."""
from craft import *
import ornament as art
from ornament import column,bracket,frieze,lattice,lantern,plaque,lettering
from halls import hip,gable
# width, depth, lower eave, open aisle, number of bays, body colour
specs={
 'tianwang':('天王殿',27.8,15.6,7.267,5.16,5,'wall'),
 'mile':('弥勒殿',23.4,13.6,6.315,4.86,5,'ochre'),
 'main':('大雄宝殿',36.8,23.4,9.436,5.93,7,'red'),
 'fatang':('法堂',31.7,17.8,7.183,5.31,5,'lime'),
 'wenshu':('文殊殿',25.94,15.29,6.813,5.14,5,'ochre')
}
def passage(w,d,h,gap,n,style,kind):
    mid=art.mid;high=art.high
    main=kind=='main'
    segment('中轴通道 · 花岗岩地袱和基座')
    sideW=(w-gap)/2
    for j in [-1,1]:
        x=j*(w+gap)/4
        for z,t,delta,col in [(.119,.252,0,'grey'),(.477,.489,.163,'stone'),(.797,.173,.019,'grey')]:
            box((x,0,z),(sideW-delta,d-delta,t),col)
        box((x,0,(h-.222)*.5),(sideW-1.541,d-4.279,h-1.98),style)
        if mid:
            for k in range(round(sideW/1.61)):
                slot=sideW/round(sideW/1.61)
                for a in [0,pi]:
                    f=Facade(a,d/2-.062)
                    f.block(x+(k+.5)*slot-sideW*.5,0,.472,slot-.034,.092,.37,'stone' if k%3 else 'grey')
    # Roofed aisle, crossbeams and open doors. No stair or collider across the lane.
    segment('明间 · 梁架与素木天花')
    box((0,0,h-1.408),(gap+1.865,d-.8,.218),'timber')
    for i in range(5):
        y=(i-2)*(d-2.585)*.244
        box((0,y,h-1.729),(gap+1.43,.231,.481),'red')
        if mid:
            box((0,y,h-1.974),(gap+.687,.245,.055),'jade')
            for j in [-1,1]:
                x=j*(gap/2+.307)
                column((x,y,0),h-1.799,.244,True)
                rod((j*(gap/2+.284),y,h-2.93),(j*(gap/2-.782),y,h-1.839),.178,'wood')
            if high:
                for k in range(-3,4):
                    box((k*gap/8,y,h-2.028),(.252,.215,.039),'yellow')
    for j in [-1,1]:
        f=Facade(j*pi/2,-gap/2-.792)
        f.block(0,0,h/2-.336,d-4.048,.247,h-2.02,style)
        for i in range(-1,2):
            u=i*(d-4.25)/3
            f.block(u,.184,h*.454,(d-4.57)/3,.126,h*.512,'wood')
            f.block(u,.26,h*.454,(d-5.93)/3,.043,h*.474,'red')
            if mid:lattice(f,u,h*.456,(d-6.841)/3,h*.436,4)
    segment('外檐 · 石柱与木隔扇')
    edge=w*.5-1.008;inner=gap*.5+.357
    count=(n-1)//2;bay=(edge-inner)/count
    for side,a in enumerate([0,pi]):
        col=Facade(a,d*.5-1.112)
        wall=Facade(a,d*.5-2.108)
        lintel=h-1.007
        col.block(0,0,lintel,w-.955,.611,.697,'cinnabar' if kind!='fatang' else 'timber')
        if mid:
            frieze(col,w-.852,lintel,.342)
            frieze(col,w-.417,h-.428,.738)
        for j in [-1,1]:
            for k in range(count+1):
                x=j*(inner+k*bay)
                column(col(x,0,.887),lintel-.817,.31 if main else .263,kind!='mile',kind=='fatang')
                if mid:
                    bracket(col,x,h-.884,1.064)
                    col.beam((x,.142,h-1.93),(x-j*.764,.209,h-.787),.139,'timber')
                if k<count:
                    u=x+j*.5*bay
                    wall.block(x,0,lintel/2+.391,.281,.442,lintel-.826,'red')
                    if kind=='wenshu' and k==1 or kind=='mile' and side:
                        r=min(bay*.318,1.448)
                        wall.line((u,0,lintel*.561),(u,.379,lintel*.561),r,'cream',24)
                        wall.line((u,.371,lintel*.561),(u,.396,lintel*.561),r-.135,'ink',24)
                        if mid:
                            for t in range(12):
                                b=t*pi/6
                                wall.line((u,.451,lintel*.561),(u+(r-.099)*cos(b),.458,lintel*.561+(r-.099)*sin(b)),.038,'timber',5)
                            wall.ball(u,.474,lintel*.561,.191,.067,.187,'gold',9,4)
                    else:
                        lattice(wall,u,(lintel+.459)*.5,bay-.325,lintel-1.653,6 if main else 4)
                    if mid and (k==0 or main) and not side:
                        lantern(Facade(a,d*.5-.086),u,h-1.473,1.332 if main else 1.054)
            if mid:
                f=Facade(a,d*.5-.755)
                f.block(j*inner,.065,h*.515,.383,.136,h*.472,'wood')
                if not side:
                    for k in range(6):f.ball(j*inner,.151,h*(.32+.074*k),.064,.036,.065,'bronze')
        if mid:
            plaque(Facade(a,d*.5+.214),specs[kind][0] if not side else '承天禅寺',0,h-1.111,4.693 if main else 3.818,1.397 if main else 1.106,'blue' if main or kind=='wenshu' else 'ink')
    for j in [-1,1]:
        f=Facade(j*pi/2,w*.5-.721)
        f.block(0,0,1.654,d-3.632,.255,1.542,'stone')
        if mid:
            for i in [-1,0,1]:
                u=i*(d-4.71)/3
                lattice(f,u,h*.576,(d-6.136)/3,h*.344,4)
            frieze(f,d-2.731,h-.933,.192)
    box((0,0,h-.455),(w-1.337,d-1.527,.439),'wood')

def chengtian(name,level):
    art.palette(level)
    material('ochre','c68c51')
    kind=name[10:]
    if kind=='pillar':return pillar()
    label,w,d,h,gap,n,style=specs[kind]
    passage(w,d,h,gap,n,style,kind)
    segment(label+' · 飞檐与鸱尾')
    if kind=='tianwang':
        hip(w+1.556,d+1.224,h,2.752,w-8.176,6.558,.965,2.212)
        if art.mid:
            for j in (-1,1):
                f=Facade(0,d*.5-.003)
                for x in [j*(w*.5-1.),j*(w*.5-1.71)]:
                    f.block(x,.058,h*.516,.28,.234,h*.773,'red')
                    for z in [1.291,4.934]:f.block(x,.181,z,.279,.043,.173,'gold')
                f.beam((j*(w*.5-1.99),.11,1.861),(j*(w*.5-.621),.123,1.86),.151,'timber')
    elif kind in ['mile','wenshu']:
        gable(w+1.046,d+1.213,h,3.65 if kind=='mile' else 4.035,.682 if kind=='mile' else .935,kind=='wenshu')
    elif kind in ['main','fatang']:
        upper(w,d,h,kind=='main')
    return '承天寺'+label

def upper(w,d,h,main):
    rw=w-7.853;rd=d-7.152
    hip(w+1.736,d+1.296,h,2.217,rw,rd,1.21 if main else .796,0)
    segment('重檐夹层 · 望板与悬廊')
    top=h+(4.803 if main else 6.54)
    box((0,0,(top+h+1.647)*.5),(rw+.211,rd+.115,top-h-1.651),'red' if main else 'wood')
    for j in range(4):
        a=j*pi/2
        span,z=(rd,rw/2) if j%2 else (rw,rd/2)
        f=Facade(a,z+.072)
        n=5 if j%2==0 else 3
        f.block(0,.047,top-1.02,span+.85,.477,.599,'cinnabar')
        if not art.mid:continue
        frieze(f,span+.836,top-1.019,.266)
        for i in range(n+1):
            u=(i/n-.5)*span
            bracket(f,u,top-.956,1.171)
            f.block(u,.098,(top+h+1.229)*.5,.288,.327,top-h-2.169,'timber')
            if i==n:continue
            x=u+span/(2*n)
            if main:
                f.block(x,.129,h+2.944,span/n-.292,.199,1.018,'ink')
                for t in range(8):f.block(u+(t+1)*span/(9*n),.228,h+2.948,.071,.097,.911,'ochre')
            else:
                lattice(f,x,h+3.631,span/n-.242,2.648,5)
                count=5
                for k in range(count):
                    x2=u+k*span/(n*count)
                    f.block(x2,.918,h+2.754,.127,.133,1.224,'red')
                    f.ball(x2,.918,h+3.386,.103,.114,.121,'gold')
        if not main:
            f.block(0,.623,h+2.237,span+2.487,1.804,.224,'timber')
            for offset in [2.506,2.782,3.169]:f.block(0,.918,h+offset,span+1.829,.141,.104,'red')
        if j==0:plaque(Facade(0,z+1.362),'大雄宝殿' if main else '法堂',0,top-1.074,4.42,1.397)
    segment('上檐 · 歇山屋盖与燕尾脊')
    hip(rw+4.724,rd+4.372,top,3.056 if main else 2.663,rw-6.287,rd*.481,1.157,2.687 if main else 1.781)

def pillar():
    material('mottle','8f8981')
    material('worn','b7ae9e')
    material('incised','625f59')
    mid=art.mid;high=art.high
    segment('八角基座 · 覆莲与须弥束腰')
    lathe(0,0,[(.01,1.093),(.181,1.094),(.214,1.017),(.279,.921),(.353,.97),(.421,.963),(.526,.841),(.578,.704),(.677,.654),(.849,.67),(.943,.843),(1.046,.951),(1.142,.943),(1.173,.778),(1.286,.612),(1.433,.504)],'stone')
    def lotus(z,r,c):
        if not mid:return
        for i in range(16):
            f=Facade(i*pi/8,r,z)
            f.ball(0,.034*r,.044,.184*r,.122*r,.127*r,c,9 if high else 5,4)
            f.line((0,.024*r,.187*r),(0,.191*r,.031*r),.021*r,'worn',5)
            if high:
                for j in [-1,1]:f.line((j*.111*r,.107*r,.019*r),(0,.027*r,.237*r),.034*r,'worn',6,.009)
    lotus(.454,.807,'mottle');lotus(1.174,.66,'stone')
    for idx,(base,summit,r,cap) in enumerate([(1.374,3.693,.449,.851),(4.207,5.037,.339,.649),(5.462,5.978,.257,.512)]):
        segment('第'+str(idx+1)+'节 · 幢身与幢檐')
        lathe(0,0,[(base-.046,r*1.063),(base+.118,r*1.131),(base+.176,r),(summit-.147,r),(summit-.09,r*1.168),(summit,r*1.21)],'stone')
        lathe(0,0,[(summit-.09,r),(summit+.026,cap*.813),(summit+.112,cap),(summit+.162,cap),(summit+.19,cap*.908),(summit+.329,r*.981),(summit+.402,r*.873),(summit+.537,r*.855)],'mottle')
        lotus(summit+.349,r*.914,'worn')
        if not mid:continue
        for j in range(8):
            f=Facade(pi*j/4,r*cos(pi/8))
            h=summit-base-.348
            if idx==0:
                f.block(0,0,base+.178+h*.5,.667*r,.032,h,'mottle')
                if high:
                    for k in range(6):
                        f.block((k-2.5)*.046,.017,base+.179+h*.5,.005,.007,h-.053,'incised')
                    for s in [-1,1]:f.block(s*r*.364,.021,base+.178+h*.5,.021,.029,h,'worn')
            else:
                f.ball(0,.006,base+.171+h*.5,r*.267,.048,r*.317,'mottle')
                f.ball(0,.04,base+.171+h*.5,r*.131,.041,r*.159,'worn')
            f.line((-r*.345,0,summit-.196),(r*.345,0,summit-.196),.021,'worn')
            f.line((0,.024,summit-.022),(0,cap*.885-r*.923,summit+.086),.042,'worn')
            if high:
                p=f(-.383*cap,.931*cap-r*.92,summit+.177)
                tube(p,p+ez*.119,.059,'stone',7,.016)
    segment('莲台宝珠')
    lathe(0,0,[(6.349,.247),(6.475,.299),(6.509,.218),(6.571,.121),(6.651,.164),(6.724,.17),(6.789,.111),(6.866,.092),(7.002,.009)],'stone',16 if mid else 8)
    return '承天寺石经幢'
