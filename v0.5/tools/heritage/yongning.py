"""Yongning Guard City. The forward axis runs slightly west of south.
A shared hillside datum joins the separate halls, lanes and stair flights."""
from craft import *
import craft
import ornament as art
from halls import hip,lion
from harbours import place_plan
from shisun import palette,coiled,pave,stonepost,timber_frame,icon,plate,altar,censer,peacock
from xiyue import steps
datum=[10683.35,26220.677]
rear=2.357
fore=.569
worship=1.842
stage=1.99
gate=-.275
def shrine(k,level):
    if k in ('cub','ball','record','relic'):craft.quarryResolution=192
    palette(level)
    for m,v in [('mortar','d1bba0'),('rose','b04937'),('earth','b95236'),('rust','a1442a'),('scarlet','9e3022'),('onyx','352f2a'),('brass','b79c52'),('verdigris','37675b'),('aqua','568570'),('wheat','d0ad75'),('blueclay','35465c'),('inkstone','615b55'),('pearl','dbd7c8')]:
        material(m,v,.422 if m in ['brass','verdigris','aqua'] else .792,.312 if m=='brass' else .024)
    if k=='rear':hall(k,True);return '永宁城隍庙主殿'
    if k=='front':hall(k,False);return '永宁城隍庙前殿'
    return compound(k)
def plan(k,parts,heads,walks=()):
    place_plan('yongning-'+k,parts,heads,walks,datum)
def podium(f,w,d,z,walks):
    segment('白花岗岩台明 · 叠涩压条与石地坪')
    f.block(0,0,(z-3.414)*.5,w-.314,d-.311,z+2.98,'grey')
    for h,r,m in [(.592,.253,'stone'),(.339,.122,'salt'),(.199,.179,'stone')]:
        f.block(0,0,z-h,w+r,d+r,.252,m)
    pave(f,w,d,0,z)
    walks.append([0,-.5*d,.5*d,w,z,z])

def stair(g,walks,x,width,a,b,z,t,n,reverse=False):
    steps(g,x,width,a,b,z,t,n)
    walks.append([-x,-b-.014,-a+.014,width,t,z] if reverse else [x,a-.014,b+.014,width,z,t])
def blossom(g,x,v,z,r,m):
    g.line((x,v,z),(x,v+.053,z),r,'bluegrey' if m=='pearl' else 'red',12)
    g.line((x,v+.055,z),(x,v+.091,z),r*.847,'marble' if m=='pearl' else 'brass',12)
    if not art.high:return
    for j in range(8):
        a=j*tau/8
        g.line((x+.174*r*cos(a),v+.115,z+.174*r*sin(a)),(x+.717*r*cos(a),v+.115,z+.717*r*sin(a)),r*.143,m,6,r*.086)
    g.ball(x,v+.121,z,.151*r,.105*r,.151*r,'grey' if m=='pearl' else 'gold',8,4)

def brickwork(g,x,z,w,h,style=0,v=0):
    g.block(x,v,z,w,.337,h,'earth')
    g.block(x,v+.178,z-h*.5+.642,w+.042,.134,1.335,'stone')
    g.block(x,v+.218,z-h*.5+1.333,w+.094,.221,.143,'pearl')
    if not art.mid:return
    n=max(1,round((h-1.46)/.214))
    for j in range(1,n):
        y=z-h*.5+1.391+(h-1.4)*j/n
        g.block(x,v+.174,y,w,.025,.018,'mortar')
        if art.high and j%2:
            for i in range(max(1,round(w/.894))):
                u=x-w*.5+.282+(j%4)*.099+i*.894
                if u>=x+w*.5:continue
                g.block(u,v+.176,y+.106,.016,.028,.211,'mortar')
    if w>1.2:
        for s in [-1,1]:
            g.block(x+s*(w*.5-.226),v+.194,z+.55,.237,.094,h-1.255,'mortar')
            g.block(x+s*(w*.5-.226),v+.25,z+.55,.164,.063,h-1.264,'rust')
    if style:
        y=z+.561
        r=min(.851,w*.257,(h-1.571)*.327)
        g.line((x,v+.161,y),(x,v+.27,y),r,'pearl',16)
        g.line((x,v+.253,y),(x,v+.29,y),r*.817,'ink',16)
        for j in range(8):
            t=j*tau/8
            g.line((x+r*.21*cos(t),v+.316,y+r*.21*sin(t)),(x+r*.816*cos(t),v+.316,y+r*.816*sin(t)),.052,'mortar',6)
        blossom(g,x,v+.299,y,r*.369,'pearl')

def girt(f,axes,cols,w,d,z,h,parts):
    segment('五开间三进深 · 柱础、瓜筒与抬梁')
    for j,v in enumerate(cols):
        for i,u in enumerate(axes):
            if j in (0,3):
                if j==3 and abs(u)<3:
                    coiled(f,u,v,z,h-.901,.309,-1 if u<0 else 1)
                else:stonepost(f,u,v,z,h-.901,.264 if i in (1,4) else .227)
            else:
                art.column(f(u,v,z),h-z+1.559,.292 if abs(u)<5 else .261,False)
                if art.high:
                    f.block(u,v,z+.659,.626,.626,.086,'oldgold')
                f.block(u,v,h+.972,.852,.878,.256,'cedar')
            parts.append([u,v,.793 if abs(u)<3 else .648,.732,0,h-.66])
        if j in (0,3):timber_frame(f,3,w-.71,h,v,axes)
        else:
            f.block(0,v,h-.314,w-.538,.434,.516,'cedar')
            f.block(0,v,h+1.398,w-3.492,.384,.431,'timber')
    for i,u in enumerate(axes):
        f.block(u,0,h-.581,.416,d-.239,.54,'wood')
        f.block(u,0,h-.276,.352,d-.671,.146,'red')
        if i in (0,5):continue
        f.block(u,0,h+.372,.334,d*.677,.421,'cedar')
        for s in [-1,1]:
            v=cols[2]*s
            f.block(u,v*.827,h-.026,.557,.711,.62,'red')
            f.block(u,v*.927,h+.601,.424,.579,.437,'carmine')
            if art.mid:
                f.beam((u,v*2.22,h-.291),(u,v*1.18,h+.456),.226,'timber')
                f.beam((u,.227*s,h+.404),(u,v*.716,h+.973),.198,'timber')
                f.block(u,v,h+.976,.676,.457,.271,'brass')
    if art.mid:
        for i in range(5):
            mid=(axes[i]+axes[i+1])*.5
            span=axes[i+1]-axes[i]
            for j in range(3):
                y=(cols[j]+cols[j+1])*.5
                for s in [-1,1]:
                    f.block(mid,y+s*(cols[2]-.391),h-.092,span-.374,.089,.184,'brass')
                f.block(mid,y,h+.061,span-.463,2*cols[2]-.759,.115,'scarlet' if i%2 else 'wood')
    f.block(0,0,h+.283,w-1.297,d-1.184,.198,'timber')

def double(w,d,h,axes,back):
    segment('下檐 · 挑角与莲花瓦当')
    hip(w+2.566,d+2.381,h,1.751,w-4.846,d-4.063,1.06,0)
    segment('檐楼 · 阑额、斗栱与格扇')
    f=Facade(0,0)
    top=h+3.33
    f.block(0,0,h+2.217,w-4.536,d-3.952,2.207,'scarlet')
    for s in range(4):
        span,r=(d-3.952,(w-4.536)*.5) if s%2 else (w-4.536,(d-3.952)*.5)
        g=Facade(s*pi*.5,r)
        g.block(0,.096,top-.355,span+.267,.373,.261,'wood')
        g.block(0,.098,h+1.821,span+.32,.347,.186,'brass')
        n=4 if s%2 else 7
        for j in range(n+1):
            u=span*(j/n-.5)
            g.block(u,.136,h+2.328,.281,.277,1.496,'cinnabar')
            if art.mid:art.bracket(g,u,top-.943,.677)
            if j==n:continue
            u+=span*.5/n
            g.block(u,.079,h+2.354,span/n-.307,.196,.801,'blueclay')
            if art.high:
                for t in [-2,-1,0,1,2]:
                    a=u+t*span*.154/n
                    for k in [-1,1]:g.beam((a-.164,.209,h+2.354-k*.353),(a+.164,.209,h+2.354+k*.353),.054,'wheat')
    segment('上檐 · 歇山双龙脊与剪瓷雕')
    hip(w-1.656,d-1.165,top,2.103 if back else 1.93,w-8.017,d-7.241,.86,1.192)
    if art.mid:
        for s in [-1,1]:
            for t in [-1,1]:
                g=Facade(0 if s==1 else pi,d*.5+.776)
                peacock(g,(w*.5+.586)*t,h+1.059,-t,.98)
                if art.high:
                    for j in range(3):
                        g.ball(t*(w*.5+.243-.395*j),0,h+.899-.148*j,.121,.124,.124,['aqua','gold','blueclay'][j],7,5)

def hall(k,back):
    f=Facade(0,0);parts=[];walks=[]
    w,d,z=(22.764,14.478,rear) if back else (21.742,11.686,fore)
    h=z+(6.153 if back else 5.532)
    axes=[t*w/22.764 for t in [-10.574,-6.76,-2.421,2.421,6.76,10.574]]
    cols=[(d*.5-.752)*i/3 for i in [-3,-1,1,3]]
    podium(f,w,d,z,walks)
    for s in [-1,1]:
        if back and s<0:continue
        g=Facade(0 if s>0 else pi,0)
        landing=1.22 if back else .128
        for u,a in [(0,4.054),(-4.624,3.269),(4.624,3.269)]:
            stair(g,walks,u,a,d*.5,d*.5+(1.903 if back else 1.014),z,landing,6 if back else 3,s<0)
    girt(f,axes,cols,w,d,z,h,parts)
    segment('两山包砖与外檐石窗')
    for s in [-1,1]:
        g=Facade(s*pi*.5,axes[-1])
        for j,v in enumerate([-1,0,1]):
            span=cols[2]*2
            brickwork(g,v*span,(h+z-.406)*.5,span,h-z-.239,j==1)
        parts.append([s*axes[-1],0,.44,2*cols[-1],0,h])
        g=Facade(0 if s>0 else pi,cols[-1])
        if back and s<0:
            g.block(0,0,(z+h)*.5,w-1.601,.446,h-z,'wall')
            g.block(0,.135,z+.684,w-1.493,.48,1.341,'stone')
            parts.append([0,-cols[-1],w-1.714,.467,0,h])
            continue
        for t in [-1,1]:
            x=t*(axes[4]+axes[5])*.5;span=axes[5]-axes[4]
            brickwork(g,x,(h+z-.37)*.5,span,h-z-.264,False)
            parts.append([x,s*cols[-1],span,.445,0,h])
            art.lattice(g,x,z+2.595,span*.67,1.762,6)
            for a in [-1,1]:
                blossom(g,x+a*span*.316,.264,z+1.011,.224,'pearl')
            art.lantern(g,4.53*t,h-1.035,1.04)
            if art.mid:
                for i in range(3):
                    g.block(axes[4]*t,.267,z+2.178+i*.405,.097,.071,.232,'gold')
        plate(Facade(g.a,cols[-1]+.099),4.193,'忠佑侯' if back else '永宁城隍庙',h-1.364)
    if back:
        segment('供案、帷幕与后龛')
        f.block(0,-4.496,z+.631,12.482,3.626,1.211,'wood')
        f.block(0,-4.511,z+1.267,12.616,3.78,.178,'brass')
        f.block(0,-5.906,z+3.448,12.476,.354,4.25,'carmine')
        parts.append([0,-4.492,12.597,3.79,0,z+5.548])
        for u in [-5.96,-2.241,2.241,5.96]:
            art.column(f(u,-2.879,z+1.336),4.027,.157,False)
        for u in [-4.133,0,4.133]:
            f.block(u,-4.149,z+5.332,3.948,3.618,.188,'cedar')
            if art.mid:
                for t in [-1,1]:
                    f.block(u+t*1.646,-2.901,z+4.835,.424,.276,1.151,'scarlet')
                    f.block(u+t*1.646,-2.87,z+4.296,.426,.282,.099,'brass')
        altar(f,parts,6.947,-1.151,z,1.351)
        censer(f,0,-1.123,z+1.121,1.438)
    if not back:front_musical(f,z,h,parts)
    double(w,d,h,axes,back)
    plan(k,parts,[[0,0,w+2.18,d+2.209,0,h+6.674]],walks)

def compound(k):
    if k=='court':patron();return '永宁城隍庙忠佑侯神龛'
    if k=='ladies':sideicons();return '永宁城隍庙三夫人像'
    return theatre(k)

def regalia(x,v,z,a,s,rank,style):
    icon(x,v,z,a,s,style,'城隍' if rank==0 else '文官' if rank==1 else '将军')
    g=Facade(a,0,z,x,-v)
    if not art.mid:return
    def pt(u,t,y):return g(s*u,s*t,s*y)
    def b(u,t,y,w,d,h,m):g.block(u*s,t*s,y*s,w*s,d*s,h*s,m)
    def rod(a,b,r,m,end=None):
        tube(pt(*a),pt(*b),r*s,m,7,(end or r)*s)
    robe=['scarlet','blueclay','verdigris','rust','red','cedar'][style%6]
    b(0,-.021,1.201,.327,.287,.121,'onyx')
    b(0,-.032,1.29,.368,.332,.101,'onyx' if rank else 'scarlet')
    b(0,-.027,1.344,.394,.358,.024,'brass')
    if rank!=2:
        b(0,.286,.74,.107,.034,.321,'pearl')
        b(0,.313,.702,.062,.016,.11,'brass')
    else:
        b(.35,.107,.79,.031,.024,1.067,'bluegrey')
        b(.35,.107,1.35,.091,.035,.136,'pearl')
    for j in [-1,1]:
        rod((j*.12,.024,1.224),(j*.373,-.011,1.285),.017,'onyx',.023)
        rod((j*.241,.004,1.26),(j*.402,-.016,1.279),.038,'brass',.017)
        rod((j*.172,.022,.777),(j*.317,.037,.558),.107,robe,.139)
        rod((j*.294,.059,.518),(j*.107,.175,.634),.147,robe,.076)
        rod((j*.196,.083,.633),(j*.126,.161,.681),.083,'brass',.072)
        for i in range(3):
            q=j*(.021+i*.025)
            rod((q,.143,.992),(q*1.3,.199,.886),.028,'onyx',.026)
            rod((q*1.3,.199,.886),(q*.772,.226,.689+.041*i),.027,'onyx',.006)

    if rank==0:
        b(0,-.018,1.361,.467,.454,.046,'cedar')
        b(0,-.018,1.383,.478,.471,.015,'gold')
        if art.high:
            for i in range(-4,5):
                u=i*.051
                for t in [-.241,.207]:
                    rod((u,t,1.346),(u,t,1.144),.005,'gold')
                    for j in range(4):
                        oval(pt(u,t,1.152+j*.057),(.012*s,.013*s,.014*s),'gold' if j%2 else 'jade',5,4)
    elif art.high:
        oval(pt(0,-.032,1.371),(.044*s,.043*s,.052*s),'brass',7,4)

def patron():
    f=Facade(0,0)
    z=rear+1.349
    for i,x in enumerate([-4.133,0,4.133]):
        segment(['西龛 · 执笏文官','中龛 · 忠佑侯','东龛 · 护卫将军'][i])
        sc=[1.866,2.394,1.831][i]
        f.block(x,-.735,z+1.617,3.312,.217,3.373,'wood')
        for a in [-1,1]:
            f.block(x+a*1.472,-.58,z+1.431,.141,.137,3.104,'brass')
            f.block(x+a*1.24,.096,z+.652,.166,1.009,.186,'cedar')
            f.block(x+a*1.24,.343,z+.316,.117,.122,.654,'brass')
            f.ball(x+a*1.24,.624,z+.694,.109,.132,.12,'gold',8,4)
            if art.mid:
                for j in range(5):
                    blossom(f,x+a*1.446,-.496,z+.997+j*.484,.136,'wheat')
        f.block(x,-.011,z+.053,2.939,1.851,.17,'oldgold')
        f.block(x,-.014,z+.163,2.827,1.772,.121,'scarlet')
        regalia(x,-.012,z+.225,0,sc,[1,0,2][i],[1,6,2][i])
        if art.mid:
            for t in [-1,1]:
                for j in range(4):
                    f.ball(x+.326*t*(j+1),1.061,z+3.791,.203,.154,.191,'red',8,5)
                    f.line((x+.326*t*(j+1),1.061,z+3.68),(x+.326*t*(j+1),1.061,z+3.464),.041,'brass',6)
    plan('court',[[0,0,11.993,1.909,0,z+3.854]],[])

def sideicons():
    f=Facade(0,0)
    segment('三夫人 · 木龛与三尊冠服')
    z=rear
    f.block(0,-.024,z+.631,5.99,1.631,1.257,'cedar')
    f.block(0,0,z+1.261,6.171,1.722,.149,'oldgold')
    f.block(0,-.716,z+2.679,6.104,.201,3.116,'red')
    f.block(0,-.019,z+4.173,6.371,1.936,.207,'wood')
    f.block(0,-.009,z+4.278,6.422,2.062,.069,'brass')
    for i in range(4):
        u=(i-1.5)*1.965
        art.column(f(u,.744,z+1.331),2.783,.103,False)
        if art.mid:art.bracket(Facade(0,.726),u,z+3.724,.316)
    for i in range(3):
        x=(i-1)*1.965
        s=1.496 if i!=1 else 1.771
        b=z+1.441
        lathe(x,0,[(z+1.325,.743),(b,.71)],'brass',16)
        icon(x,0,b,0,s,5 if i==0 else 1,'夫人')
        for j in range(-4,5):
            t=j*pi/9
            u=sin(t)*.202*s;v=cos(t)*.152*s
            g=b+(1.398-.048*abs(j))*s
            f.line((x+.754*u,.778*v,b+1.127*s),(x+u,v,g),.041*s,'brass',6,.026*s)
            f.ball(x+u,v,g,.055*s,.047*s,.054*s,['verdigris','gold','scarlet'][j%3],7,4)
        if art.mid:
            for t in [-1,1]:
                f.line((x+t*.198*s,.036,b+1.237*s),(x+t*.237*s,.081,b+.948*s),.027*s,'gold')
                f.ball(x+t*.237*s,.081,b+.948*s,.035*s,.036*s,.051*s,'jade')
                f.line((x+t*.192*s,.075,b+.728*s),(x+t*.292*s,.085,b+.579*s),.117*s,['scarlet','red','jade'][i],8,.144*s)
        blossom(f,x,.839,z+.727,.399,'brass')
    plan('ladies',[[0,0,6.211,1.76,0,z+4.29]],[])

def theatre(k):
    if k=='worship':canopy();return '永宁城隍庙拜亭'
    if k=='incense':burners();return '永宁城隍庙殿前香炉'
    if k=='stage':opera();return '永宁城隍庙戏台'
    return gallery(k)
def ceiling(f,x,v,z,r,deep):
    n=16 if art.high else 8
    for i in range(5):
        rb=r*(1-i*.144)
        rt=r*(.852-i*.144)
        lo=z+deep*i*.176
        def ring(rr,y,j):
            a=tau*j/n
            return f(x+rr*cos(a),v+rr*sin(a),y)
        for j in range(n):
            p=ring(rb,lo,j);q=ring(rb,lo,j+1)
            a=ring(rt,lo+deep*.181,j);b=ring(rt,lo+deep*.181,j+1)
            panel([[p,q],[a,b]],'scarlet' if (i+j)%2 else 'blueclay',True)
            tube(p,q,.043,'brass',5)
            tube(p,a,.038,'timber' if i%2==0 else 'gold',5)
        if art.high:
            for j in range(n):
                a=tau*(j+.5)/n
                f.ball(x+(rb+rt)*.5*cos(a),v+(rb+rt)*.5*sin(a),lo+.021,.065,.064,.056,'gold' if i%2==0 else 'jade',7,4)
    f.line((x,v,z+deep*.805),(x,v,z+deep*.88),r*.317,'oldgold',n)
    f.ball(x,v,z+deep*.827,.226,.228,.173,'jade',10,6)

def canopy():
    z=worship;h=z+4.647
    f=Facade(0,0);parts=[];walks=[]
    podium(f,10.721,7.087,z,walks)
    stair(f,walks,0,8.453,3.543,5.48,z,.681,6)
    stair(Facade(pi,0),walks,0,8.453,3.543,4.618,z,1.22,4,True)
    segment('拜亭 · 四角石柱、内檐龙柱与抬梁')
    for s in [-1,1]:
        g=Facade(0 if s>0 else pi,2.944)
        for x in [-4.652,-2.189,2.189,4.652]:
            if abs(x)<3:
                coiled(g,x,0,z,h-.874,.234,1 if x>0 else -1)
            else:
                stonepost(g,x,0,z,h-.798,.242)
            parts.append([x,s*2.944,.668,.668,0,h])
        g.block(0,0,h-.441,9.891,.334,.498,'cedar')
        for x in [-4.652,-2.189,2.189,4.652]:
            art.bracket(g,x,h-.946,.704)
        art.frieze(g,9.348,h-.772,.12)
        for x in [-3.464,3.464]:art.lantern(g,x,h-.971,.838)
        f.block(4.65*s,0,h-.486,.387,6.173,.379,'cedar')
        f.block(2.192*s,0,h-.405,.346,6.046,.409,'timber')
        if art.mid:
            for v in [-1.78,1.78]:
                f.beam((4.65*s,2.919*(1 if v>0 else -1),h-1.398),(4.65*s,v,h-.382),.247,'wood')
            f.block(0,s*2.189,h-.342,9.456,.271,.294,'red')
    segment('拜亭 · 内檐斗八藻井与莲蕊')
    if art.mid:ceiling(f,0,0,h-.618,2.118,.938)
    segment('拜亭 · 单檐歇山顶')
    hip(12.112,8.882,h,1.635,6.817,3.851,1.125,1.095)
    segment('供桌与烛台')
    altar(f,parts,3.241,.204,z,.883)
    for s in [-1,1]:
        x=s*1.225
        lathe(x,-.205,[(z+1.068,.151),(z+1.211,.111),(z+1.275,.04),(z+1.485,.041),(z+1.542,.133),(z+1.596,.132)],'brass',10)
        lathe(x,-.205,[(z+1.596,.069),(z+1.916,.061)],'red',10)
        f.ball(x,.205,z+1.951,.022,.023,.058,'gold')
    censer(f,0,.186,z+1.092,.647)
    plan('worship',parts,[[0,0,11.93,8.426,0,h+3.043]],walks)

def burners():
    z=.681;f=Facade(0,0);parts=[]
    segment('正中青铜鼎 · 三兽足、双耳、云纹与盘香')
    lathe(0,0,[(z,.978),(z+.113,.961),(z+.17,.864),(z+.226,.838)],'stone',16)
    for i in range(3):
        t=tau*i/3+.433
        a=(.571*cos(t),.571*sin(t),z+.237)
        b=(.433*cos(t),.433*sin(t),z+.604)
        f.line(a,b,.093,'verdigris',8,.139)
        f.ball(*a,.141,.148,.082,'bronze')
    lathe(0,0,[(z+.448,.317),(z+.503,.528),(z+.624,.745),(z+.782,.796),(z+1.116,.824),(z+1.25,.78),(z+1.346,.851),(z+1.405,.859),(z+1.411,.759),(z+1.297,.756)],'verdigris',32 if art.mid else 12)
    lathe(0,0,[(z+1.272,.731),(z+1.329,.744)],'grey',24)
    for y,r in [(.689,.791),(1.163,.823),(1.375,.872)]:
        lathe(0,0,[(z+y-.018,r),(z+y+.027,r)],'bronze',24)
    for s in [-1,1]:
        pts=[(.656,.798),(.984,1.054),(1.102,1.469),(1.051,1.782),(.911,1.845),(.857,1.693)]
        for (u,y),(b,h) in zip(pts,pts[1:]):
            f.line((u*s,0,z+y),(b*s,0,z+h),.079,'verdigris',8)
        f.ball(s*1.038,0,z+1.812,.153,.106,.139,'verdigris',8,5)
        f.ball(s*1.052,.102,z+1.858,.044,.033,.046,'brass')
    if art.mid:
        for j in range(22):
            t=tau*j/22
            g=Facade(t,.814)
            blossom(g,0,.011,z+.918,.104,'brass')
        for j in range(29):
            a=2.4*j;r=.087*sqrt(j+.3)
            f.line((r*cos(a),r*sin(a),z+1.326),(r*1.376*cos(a),r*1.376*sin(a),z+1.799+.12*(j%4)),.015,'scarlet' if j%2 else 'brass',5)
    parts.append([0,0,1.981,1.912,0,z+1.864])
    for s in [-1,1]:
        x=s*3.734
        segment(('东' if s>0 else '西')+'侧 · 亭式小炉')
        f.block(x,0,z+.173,1.343,1.342,.346,'stone')
        lathe(x,0,[(z+.349,.594),(z+.434,.478),(z+.781,.337),(z+.906,.484),(z+1.226,.518),(z+1.293,.611)],'red',8)
        censer(f,x,0,z+1.263,.911)
        for i in [-1,1]:
            for t in [-1,1]:
                f.line((x+i*.511,.514*t,z+.632),(x+i*.511,.514*t,z+2.406),.064,'brass',7)
            g=Facade(0 if i>0 else pi,.561,0,x)
            g.block(0,0,z+2.337,1.247,.131,.198,'red')
            if art.mid:art.frieze(g,1.151,z+2.317,.006)
        for i in range(4):
            g=Facade(i*pi*.5,0,0,x)
            def spot(u,t):
                r=.906-.823*t
                return g(r*u,r,z+2.521+t*.553+.251*abs(u)**4*(1-t))
            panel([[spot(j*.2,t) for j in range(-5,6)] for t in [0,.42,1]],'brass')
            for j in range(-4,5):
                tube(spot(j/4,0),spot(j/4,1),.029,'gold',6)
        lathe(x,0,[(z+3.027,.124),(z+3.137,.164),(z+3.337,.014)],'brass',8)
        parts.append([x,0,1.361,1.361,0,z+3.336])
    plan('incense',parts,[])

def opera():
    z=stage;h=z+4.531;f=Facade(0,0);parts=[];walks=[]
    # Removable boards are shown in performance position. Separate timbers
    # and framed lattices meet at a narrow seam on the centre line.
    for s in [-1,1]:
        segment(('左' if s<0 else '右')+'半台 · 拼接台板、立架与斜撑')
        x=s*2.496
        f.block(x,0,z-.209,4.958,5.017,.301,'wood')
        for j in range(15):
            f.block(x,(j-7)*.334,z-.041,4.947,.327,.082,'timber' if j%4 else 'cedar')
        walks.append([x,-2.487,2.5,4.979,z,z])
        for t in [-1,1]:
            v=2.266*t
            f.block(x,v,z-.441,4.944,.211,.285,'red')
            for j in range(4):
                u=s*(.231+j*1.508)
                f.block(u,v,(.655+z)*.5,.227,.23,z-.588,'wood')
                f.block(u,v,.76,.309,.31,.196,'taupe')
                if j<3:
                    f.beam((u,v,.752),(s*(.231+(j+1)*1.508),v,z-.496),.105,'cedar')
                    if art.mid:f.beam((u,v,z-.496),(s*(.231+(j+1)*1.508),v,.743),.107,'wood')
            if art.mid:
                f.block(x,2.502*t,z-.176,4.942,.136,.213,'scarlet')
                f.block(x,2.581*t,z-.117,4.862,.04,.043,'brass')
        if art.mid:
            for i in range(6):
                u=x+(i-2.5)*.761
                blossom(Facade(0,2.578),u,0,z-.243,.113,'wheat')
        stair(f,walks,s*3.893,1.804,2.507,4.783,z,.681,8)
        parts.append([s*2.461,-2.397,4.956,.197,0,z])
        parts.append([s*4.88,0,.176,4.941,0,z])
    segment('戏亭 · 朱漆木柱与金线台口')
    for s in [-1,1]:
        for t in [-1,1]:
            u=4.516*s;v=2.162*t
            art.column(f(u,v,z),h-.924-z,.173,False)
            parts.append([u,v,.448,.493,0,h])
            art.bracket(Facade(0 if t>0 else pi,2.162),u,h-.994,.838)
        f.block(4.516*s,0,h-.562,.314,4.617,.322,'cedar')
        f.block(0,2.166*s,h-.567,9.657,.312,.337,'red')
        g=Facade(0 if s>0 else pi,2.166)
        art.frieze(g,9.307,h-.862,.13)
        f.block(0,1.683*s,h-.479,9.158,.263,.24,'wood')
        f.block(1.674*s,0,h-.441,.247,4.371,.263,'wood')
        for y in [-1.615,1.571]:
            f.beam((s*4.51,y,h-1.38),(s*3.445,y,h-.449),.163,'timber')
        g=Facade(pi*s*.5,4.53)
        g.block(0,0,z+.929,4.187,.156,.15,'timber')
        for j in range(11):
            g.block((j-5)*.356,0,z+.448,.093,.096,.822,'red')
    segment('戏台 · 两侧绣幕及帐幔')
    for s in [-1,1]:
        g=Facade(0,-1.841)
        w=2.85
        for i in range(20 if art.mid else 6):
            n=20 if art.mid else 6
            def fabric(j,t):
                a=j/n
                return g((1.451+a*w+.518*sin(pi*t)*(1-a))*s,.121*cos(j*pi*.86),h-.916-t*(h-z-1.017))
            rows=[[fabric(j,t) for j in [i,i+1]] for t in [0,.25,.56,.68,1]]
            panel(rows,'scarlet' if i%3 else 'red',s>0)
            panel(rows,'red',s<0)
            for y in [.094,.631,.927]:
                tube(fabric(i,y),fabric(i+1,y),.036,'brass',6)
        if art.mid:
            for j in range(4):
                blossom(g,s*3.3,.142,z+.516+j*.774,.212,'wheat')
        art.lantern(Facade(0,2.162),3.954*s,h-.737,.801)
    segment('戏亭 · 单檐与藻井')
    if art.mid:ceiling(f,0,0,h-.538,1.58,.816)
    hip(11.033,6.323,h,1.244,6.936,2.465,.821,.916)
    plan('stage',parts,[[0,0,10.894,6.214,0,h+2.643]],walks)

def front_musical(f,z,h,parts):
    for s in [-1,1]:
        x=4.719*s;v=-3.611
        segment('东侧 · 悬钟' if s<0 else '西侧 · 鼓架')
        g=Facade(0,v,0,x)
        for i in [-1,1]:
            g.block(i*.945,0,z+1.486,.16,.167,2.876,'wood')
            g.block(i*.944,0,z+.138,.254,.971,.192,'stone')
            if art.mid:
                for a in [-1,1]:
                    g.beam((i*.941,.423*a,z+.174),(i*.941,0,z+.824),.091,'timber')
            g.beam((i*.941,0,z+2.314),(i*.476,0,z+2.868),.087,'brass')
        g.block(0,0,z+2.914,2.275,.242,.17,'red')
        parts.append([x,v,2.021,1.084,0,z+3.05])
        if s<0:
            lathe(x,-v,[(z+.788,.644),(z+.843,.673),(z+.992,.58),(z+1.276,.498),(z+2.141,.421),(z+2.26,.383),(z+2.411,.223),(z+2.449,.09)],'verdigris',24)
            for y,r in [(.913,.633),(1.177,.546),(1.288,.521),(1.971,.457),(2.169,.435)]:
                lathe(x,-v,[(z+y,r),(z+y+.047,r)],'brass',24)
            if art.mid:
                for j in range(12):
                    t=tau*j/12
                    for i in range(3):
                        g.ball((.49-.019*i)*cos(t),(.49-.019*i)*sin(t),z+1.404+i*.159,.043,.044,.043,'bronze')
            for t in [-1,1]:
                g.line((.104*t,0,z+2.407),(.173*t,0,z+2.622),.066,'bronze',7)
                g.line((.173*t,0,z+2.622),(0,0,z+2.698),.069,'bronze',7)
            g.line((0,0,z+2.662),(0,0,z+2.924),.048,'ink',7)
        else:
            y=z+1.425
            g.block(0,0,z+.639,1.957,.371,.171,'cedar')
            for t in [-1,1]:
                g.line((0,0,y),(0,.467*t,y),.787,'carmine',24,.682)
                g.line((0,.454*t,y),(0,.515*t,y),.682,'wheat',24)
                g.line((0,.517*t,y),(0,.526*t,y),.174,'red',16)
                if art.mid:
                    for j in range(24):
                        a=tau*j/24
                        g.ball(.621*cos(a),.515*t,y+.621*sin(a),.036,.046,.036,'brass',6,3)
            g.line((-.37,.611,z+.596),(.494,.611,z+.596),.035,'timber')
            g.ball(.501,.611,z+.596,.063,.066,.068,'red')
    segment('前殿 · 过厅吊灯与雕花梁枋')
    if art.mid:
        for i in range(3):
            v=(i-1)*2.398
            f.line((0,v,h-.627),(0,v,h+.194),.021,'brass',5)
            art.lantern(Facade(0,v),0,h-.574,.925 if i!=1 else 1.409)
        for s in [-1,1]:
            g=Facade(pi if s<0 else 0,1.724)
            for x in [-4.591,4.591]:
                g.block(x,0,h-1.031,3.79,.144,.813,'red')
                for j in range(-2,3):
                    blossom(g,x+j*.687,.063,h-1.041,.293,'brass')

def gallery(k):
    if k=='escort':guardians();return '永宁城隍庙前殿四将'
    if k in ['east','west']:
        east=k=='east';aisle(k,east)
        return '永宁城隍庙'+('东' if east else '西')+'厢回廊'
    if k in ['es','ws']:
        east=k=='es';officials(k,east)
        return '永宁城隍庙'+('东' if east else '西')+'廊十二司'
    return gateway(k)

def standing(g,dye,face,hand,soldier=True,token=0):
    # Local coordinates run up from the foot of each carved figure.
    if not art.mid:
        g.line((0,0,.114),(0,0,1.631),.432,dye,6,.33)
        g.line((0,0,1.64),(0,0,2.051),.211,face,6)
        g.line((0,0,1.987),(0,0,2.198),.256,'brass' if soldier else 'onyx',6,.178)
        for s in [-1,1]:g.line((.37*s,0,1.46),(.515*s,.204,1.027),.166,dye,5)
        if soldier:g.line((.559*hand,.467,.076),(.559*hand,.467,2.526),.045,'cedar',5)
        return
    def leg(p,q,r,mat,t=None):g.line(p,q,r,mat,8 if art.high else 5,t)
    for s in [-1,1]:
        g.ball(s*.238,.089,.119,.171,.329,.103,'onyx',9,4)
        leg((s*.251,0,.113),(s*.196,0,.862),.117,'onyx',.163)
        g.ball(s*.216,0,.506,.184,.209,.354,dye,8,5)
    def fold(j,t):
        z,r=[(.267,.486),(.352,.471),(.627,.418),(.928,.379),(1.113,.347),(1.387,.432),(1.576,.381),(1.642,.167)][t]
        a=tau*j/24;b=.018*cos(a*8-z)
        return g(cos(a)*(r+b),sin(a)*(.71*r+b),z)
    panel([[fold(j,i) for j in range(25)] for i in range(8)],dye,True)
    for y,r,m in [(.281,.486,'brass'),(.317,.481,'brass'),(.992,.378,'wood'),(1.058,.362,'gold')]:
        for j in range(14):
            a=tau*j/14;b=tau*(j+1)/14
            leg((r*cos(a),r*.773*sin(a),y),(r*cos(b),r*.773*sin(b),y),.027,m)
    if soldier:
        g.ball(0,.209,1.384,.298,.109,.261,'bronze',12,6)
        blossom(g,0,.274,1.395,.161,'wheat')
    g.ball(0,.024,1.827,.22,.213,.26,face,12 if art.high else 7,7 if art.high else 4)
    g.ball(0,.212,1.793,.039,.041,.056,face,8,4)
    g.ball(0,.212,1.707,.078,.018,.012,'rust',7,3)
    for s in [-1,1]:
        g.ball(s*.217,0,1.818,.032,.054,.078,face,7,4)
        g.ball(s*.074,.221,1.85,.046,.018,.018,'onyx',7,4)
        leg((s*.014,.233,1.872),(s*.143,.191,1.916),.024,'onyx',.014)
        leg((s*.021,.228,1.735),(s*.171,.219,1.613),.034,'onyx',.009)
        g.ball(s*.374,0,1.491,.189,.187,.225,dye,10,5)
        elbow=(s*.583,.114,1.191 if s==hand else 1.071)
        palm=(s*.561,.471,1.38) if s==hand else (s*.219,.387,1.144)
        leg((s*.374,0,1.502),elbow,.172,dye,.213)
        leg(elbow,palm,.186,dye,.106)
        leg(tuple(.258*a+.742*b for a,b in zip(elbow,palm)),palm,.147,'brass',.117)
        g.ball(*palm,.096,.099,.117,'oldgold',8,5)
        if soldier:
            g.ball(s*.408,.131,1.507,.207,.168,.166,'brass',8,4)
            leg((s*.364,.144,1.618),(s*.648,.081,1.738),.072,'brass',.017)
    g.ball(0,-.019,2.044,.258,.228,.193,'brass' if soldier else 'onyx',12,7)
    if soldier:
        g.ball(0,.01,2.223,.068,.076,.088,'red',9,5)
        leg((0,-.106,2.176),(hand*.338,-.131,2.434),.067,'scarlet',.034)
        leg((hand*.338,-.131,2.434),(hand*.512,-.374,2.227),.064,'scarlet',.027)
        leg((.559*hand,.467,.076),(.559*hand,.467,2.296),.041,'cedar')
        leg((.559*hand,.467,2.263),(.559*hand,.467,2.639),.094,'stone',.012)
    else:
        for s in [-1,1]:leg((s*.143,0,2.019),(s*.461,-.046,2.111),.034,'onyx',.051)
        if token%4==0:
            g.block(.558*hand,.498,1.407,.123,.044,.531,'pearl')
        elif token%4==1:
            leg((hand*.635,.481,1.246),(hand*.491,.573,1.844),.021,'wood')
            leg((hand*.491,.573,1.844),(hand*.473,.588,1.943),.034,'pearl',.004)
        elif token%4==2:
            g.block(.488*hand,.502,1.434,.298,.074,.424,'blue')
            g.block(.488*hand,.541,1.434,.236,.016,.362,'wheat')
            g.block(.488*hand,.551,1.434,.118,.011,.269,'red')
        else:
            leg((hand*.622,.47,1.159),(hand*.503,.471,1.599),.064,'wheat')
            leg((hand*.552,.47,1.389),(hand*.546,.47,1.417),.072,'red')
    if art.high:
        for j in range(-3,4):
            leg((j*.027,.157,1.662),(j*.026,.354,1.396+.038*abs(j)),.028,'ink',.009)
            g.ball(j*.057,.221-.011*j*j,2.034,.032,.036,.033,'jade' if j%2 else 'gold')

def guardians():
    f=Facade(0,0);parts=[]
    for s in [-1,1]:
        for i,t in enumerate([-1,1]):
            segment(('西侧' if s<0 else '东侧')+('执简' if i==0 else '执戟'))
            x=s*8.256;v=t*1.854
            g=Facade(s*pi*.5,0,fore+.596,x,-v)
            for y,w,d,m in [(-.487,2.111,1.87,'stone'),(-.287,1.958,1.684,'wood'),(-.112,2.122,1.835,'brass')]:
                g.block(0,0,y,w,d,.214,m)
            standing(g,['scarlet','blueclay','jade','red'][i+(2 if s>0 else 0)],'oldgold' if t<0 else 'russet',s*t,i==1)
            parts.append([x,v,1.884,2.165,0,fore+3.197])
    plan('escort',parts,[])

# v positions below are relative to the centre of the entire compound.
gallery_zone=[(-30.5,-16.4,1.841),(-16.4,-6.42,1.327),(-6.42,8.794,.788),(8.794,22.35,.237)]
hallcentre=-4.075
def aisle(k,east):
    s=1 if east else -1
    f=Facade(0,0);w=5.726;d=52.85;h=6.339
    g=Facade(s*pi*.5,2.473);p=Facade(-s*pi*.5,2.647)
    parts=[];walks=[]
    segment('回廊石台 · 随院落逐级跌落')
    f.block(s*2.65,0,2.558,.319,d,7.57,'wall')
    parts.append([s*2.661,0,.389,d,0,h])
    for j,(a,b,z) in enumerate(gallery_zone):
        lo=a-hallcentre;hi=b-hallcentre
        t=hi-(.902 if j<3 else 0)
        v=(lo+t)*.5;length=t-lo
        f.block(0,v,(z-2.571)*.5,w-.162,length,z+1.931,'grey')
        pave(f,w,length,v,z)
        walks.append([0,lo-.008,t+.01,w,z,z])
        if j<3:stair(f,walks,0,w,t,hi,z,gallery_zone[j+1][2],3)
        f.block(-s*2.716,v,z-.149,.297,length,.251,'pearl')
        f.block(s*1.649,v,z+.481,1.483,length-.654,.936,'wood')
        f.block(s*1.659,v,z+.982,1.611,length-.56,.137,'brass')
        f.block(s*2.292,v,z+2.342,.283,length-.612,2.753,'scarlet')
        f.block(s*1.644,v,z+3.764,1.528,length-.432,.213,'red')
        f.block(s*1.642,v,z+3.893,1.674,length-.476,.132,'brass')
        parts.append([s*1.735,v,1.652,length-.567,0,z+3.944])
        for i in range(3):
            y=lo+(i+.5)*length/3
            brickwork(p,-s*y,(z+h)*.5,length/3-.062,h-z-.01,i==1)
            if art.mid:
                for q in [-1,1]:
                    u=s*1.028
                    f.block(u,y+q*(length/6-.212),z+2.387,.138,.141,2.599,'cedar')
                art.lantern(g,s*y,h-1.083,.717)
                for q in [-1,1]:
                    x=s*y+q*.546
                    blossom(g,x,-3.273,z+.522,.227,'brass')
        for i in range(4):
            if i==3 and j<3:continue
            y=lo+.276+i*(hi-lo-.552)/3
            stonepost(f,-s*2.473,y,z,h-.937,.217)
            parts.append([-s*2.473,y,.563,.584,0,h])
            art.bracket(g,s*y,h-.919,.768)
            f.block(0,y,h-.328,5.797,.278,.347,'timber')
        if j==3:
            wallz=z
            for q in [-1,1]:
                u=1.979*q
                f.block(u,hi-.112,(z+h)*.5,1.474,.269,h-z,'wall')
                f.block(u,hi-.103,z+.631,1.495,.325,1.277,'stone')
                parts.append([u,hi-.112,1.46,.278,0,h])
            f.block(0,hi-.186,h-1.297,2.593,.294,2.592,'wood')
            stair(f,walks,0,2.326,hi,hi+1.046,z,-.39,4)
    segment('回廊 · 外山、挑梁和靠背槛窗')
    f.block(0,-d*.5+.118,(1.841+h)*.5,w-.396,.246,h-1.841,'wall')
    f.block(0,-d*.5+.118,2.481,w-.351,.32,1.264,'stone')
    parts.append([0,-d*.5+.118,w-.257,.29,0,h])
    for a in [-1,1]:
        f.block(a*2.474,0,h-.256,.419,d,.341,'cedar')
        f.block(a*2.474,0,h-.573,.457,d,.262,'red')
        f.block(a*1.218,0,h-.163,.212,d,.184,'wood')
    f.block(0,0,h-.022,w-.411,d-.217,.139,'wood')
    art.frieze(g,d-.266,h-.743,.064)
    with section_at('歇山长廊',0,0,0,pi*.5):
        hip(54.234,7.076,h,1.281,49.302,2.243,.714,.896)
    plan(k,parts,[[0,0,6.894,53.946,0,h+2.586]],walks)

def officials(k,east):
    s=1 if east else -1;f=Facade(0,0);parts=[]
    robes=['scarlet','blueclay','jade','cedar','rust','red','verdigris','amber','blue','carmine','russet','ink']
    for j,(a,b,z) in enumerate(gallery_zone):
        lo=a-hallcentre;hi=b-hallcentre-(.902 if j<3 else 0)
        for i in range(3):
            n=i+j*3
            segment(('东' if east else '西')+'廊 · 第'+str(n+1)+'尊')
            v=lo+(i+.5)*(hi-lo)/3;u=1.635*s
            g=Facade(s*pi*.5+((n*3)%5-2)*.058,0,z+1.142,u,-v)
            g.block(0,0,-.053,1.697,1.32,.101,'cedar')
            g.block(0,0,.012,1.534,1.234,.061,'brass')
            standing(g,robes[(n*5+(3 if east else 2))%12],['russet','oldgold','ochre','clay'][(n+s)%4],(-1)**n*s,False,n+(0 if east else 1))
            if art.mid:
                for t in [-1,1]:
                    g.block(t*.704,-.491,1.242,.086,.109,2.417,'brass')
                    if n%3==2:g.ball(t*.338,-.117,2.057,.054,.079,.093,'gold')
                g.block(0,-.49,2.366,1.422,.127,.072,'oldgold')
                g.block(0,.73,-.615,.483,.063,.271,'red')
            parts.append([u,v,1.417,1.593,0,z+3.504])
    plan(k,parts,[])

def gateway(k):
    if k=='gate':highgate();return '永宁城隍庙门楼'
    if k in ('cub','ball'):
        beast(k,k=='cub');return '永宁城隍庙拜亭'+('幼狮石雕' if k=='cub' else '绣球石狮')
    return wall(k)

def carved(g,u,z,s):
    # Original stele and an inset highlight echo the trick of the incised characters.
    g.block(u,0,z+1.912,2.269,.67,3.913,'stone')
    g.block(u,.309,z+2.029,2.221,.212,3.364,'pearl')
    g.block(u,.441,z+2.017,1.81,.09,2.871,'salt')
    for a in [-1,1]:
        g.block(u+a*.986,.453,z+2.047,.113,.091,3.016,'bluegrey')
        g.block(u,.461,z+2.047+a*1.485,2.039,.1,.098,'bluegrey')
    text='雷厉' if s==1 else '风行'
    art.lettering(g,text,u+.038,.498,z+2.069,1.344,2.613,'inkstone',True)
    art.lettering(g,text,u-.024,.502,z+2.002,1.344,2.613,'pearl',True)
    art.lettering(g,text,u,.509,z+2.039,1.344,2.613,'grey',True)
    if art.mid:
        for i in range(-2,3):blossom(g,u+i*.389,.414,z+.311,.135,'pearl')
        for d in [-1,1]:
            for i in range(8):
                g.block(u+d*.988,.511,z+.791+i*.361,.072,.038,.177,'mortar')

def decree(g,y):
    g.block(0,0,y,5.063,.27,1.143,'verdigris')
    for s in [-1,1]:
        g.block(0,.115,y+s*.534,5.184,.13,.071,'brass')
        g.block(s*2.456,.12,y,.091,.129,1.179,'gold')
        if art.mid:
            def q(t):
                return (s*(2.201+.474*sin(tau*t)),.199+.063*cos(3*pi*t),y-.614+1.188*t)
            for j in range(20):
                g.line(q(j/20),q((j+1)/20),.072,'brass',7)
                g.ball(*q(j/20),.069,.082,.048,'gold' if j%2 else 'oldgold',7,4)
            g.ball(s*2.188,.285,y+.566,.212,.127,.133,'oldgold',8,5)
            g.line((s*2.211,.29,y+.608),(s*2.442,.333,y+.841),.048,'brass',6,.012)
            g.ball(s*2.131,.399,y+.584,.035,.032,.033,'onyx',6,3)
    art.lettering(g,'圣旨敕封忠佑侯',0,.158,y,3.737,.813,'gold')

def highgate():
    f=Facade(0,0);parts=[];walks=[];z=gate
    podium(f,16.849,6.424,z,walks)
    stair(f,walks,0,15.949,3.212,5.466,z,-.98,5)
    rear=Facade(pi,0)
    stair(rear,walks,0,14.092,3.212,3.69,z,-.39,1,True)
    segment('门枕与雷厉风行石刻')
    for s in [-1,1]:
        x=3.468*s
        carved(Facade(0,.326),x,z,s)
        parts.append([x,.362,2.329,1.035,0,z+3.993])
        for t in [-1,1]:
            y=t*2.513
            coiled(f,s*2.376,y,z,z+3.906,.247,s*t)
            stonepost(f,s*4.598,y,z,z+3.919,.209)
            parts.append([s*2.376,y,.708,.719,0,z+3.9])
            parts.append([s*4.598,y,.511,.544,0,z+3.9])
        f.block(s*2.454,-1.073,z+1.721,.196,2.219,3.527,'red')
        parts.append([s*2.454,-1.073,.244,2.211,0,z+3.579])
        for j in range(7 if art.mid else 0):
            for k in range(4):
                f.ball(s*2.346,-.393-k*.491,z+.372+j*.448,.038,.062,.062,'brass',7,4)
        x=s*7.333
        for a in [0,pi]:
            g=Facade(a,2.386)
            brickwork(g,x,z+2.204,1.772,4.465,1)
        f.block(s*8.055,0,z+2.166,.361,4.911,4.515,'wall')
        f.block(s*8.064,0,z+.627,.476,4.963,1.293,'stone')
        parts.append([x,0,1.829,5.08,0,z+4.454])
        for u in [s*4.759,s*6.434]:
            f.block(u,0,z+1.771,.234,.527,3.561,'stone')
            parts.append([u,0,.242,.535,0,z+3.524])
        f.block(5.589*s,0,z+3.861,2.073,.595,1.446,'timber')
        f.block(5.592*s,.181,z+3.234,2.142,.521,.257,'pearl')
        art.lantern(Facade(0,1.135),s*5.59,z+3.783,.939)
        with section_at(('东翼' if s>0 else '西翼')+' · 脊饰',6.39*s,0):
            hip(5.414,6.231,z+4.616,1.028,3.029,2.651,.553,.744)
    segment('马鞍石与门楣')
    f.block(0,.271,z+.11,4.773,.465,.237,'stone')
    f.block(0,.39,z+.171,4.81,.379,.154,'pearl')
    art.lettering(f,'民保国靖',0,.595,z+.135,1.924,.213,'inkstone')
    walks.append([0,.008,.519,4.496,z+.192,z+.192])
    f.block(0,.158,z+4.063,9.45,.778,1.063,'wood')
    f.block(0,0,z+5.751,9.098,4.663,2.829,'red')
    for a in [0,pi]:
        segment(('外檐' if a==0 else '内檐')+' · 三叠斗栱与额枋')
        for j in range(3):
            r=2.201+j*.449
            h=z+3.844+j*1.135
            g=Facade(a,r)
            g.block(0,0,h+.041,9.615+j*.443,.411,.363,'cedar')
            g.block(0,0,h+.921,9.847+j*.496,.714,.281,'timber')
            for i in [-4,-3,-2,2,3,4]:
                x=i*(1.107+.049*j)
                art.bracket(g,x,h+.057,.831)
                if art.mid:blossom(g,x,.477,h+.573,.166,'wheat')
            for s in [-1,1]:
                g.block(4.397*s,-.304,h+.491,.341,.581,1.277,'cinnabar')
                g.beam((s*3.387,.093,h+.046),(s*4.378,.131,h+.929),.177,'timber')
            if a==0:
                if j==2:decree(Facade(0,r+.697),h+.554)
                else:
                    art.plaque(Facade(0,r+.559),['永宁福地','永宁卫城隍庙忠佑侯'][j],0,h+.535,4.355 if not j else 5.475,.956,'ink' if j==0 else 'carmine','gold')
            else:art.frieze(g,8.994,h+.489,.349)
        for s in [-1,1]:art.lantern(Facade(a,2.611),s*3.466,z+3.791,1.176)
    segment('门楼 · 翘角、剪粘和藻井')
    if art.mid:ceiling(f,0,0,z+3.689,1.943,.691)
    hip(12.941,8.741,z+7.288,1.672,7.331,3.452,1.173,1.241,'verdigris')
    plan('gate',parts,[[0,0,16.581,6.479,0,z+9.618]],walks)

def beast(k,cub):
    f=Facade(0,0);z=.681;r=1 if cub else -1
    segment('须弥座 · 叠涩、束腰与莲花')
    for h,w,d,t,m in [(.092,1.329,1.626,.233,'stone'),(.268,1.247,1.506,.134,'pearl'),(.481,1.081,1.362,.317,'grey'),(.668,1.124,1.414,.086,'salt'),(.775,1.33,1.593,.153,'stone')]:
        f.block(0,0,z+h,w,d,t,m)
    if art.mid:
        for i in range(4):
            g=Facade(i*pi*.5,.541 if i%2 else .68)
            for x in [-.363,0,.363]:blossom(g,x,.011,z+.479,.123,'pearl')
            for j in range(-3,4):
                g.ball(j*.154,.04,z+.706,.073,.073,.118,'pearl',8,4)
    z+=.849
    segment('狮身 · 回尾与铃铛')
    def ball(u,v,h,w,d,e,m='stone',n=11,b=6):
        f.ball(u*r,v,h+z,w,d,e,m,n if art.mid else 6,b if art.mid else 4)
    def line(p,q,a,m='stone',end=None):
        f.line((r*p[0],p[1],z+p[2]),(r*q[0],q[1],z+q[2]),a,m,8 if art.mid else 5,end)
    ball(0,-.162,.483,.372,.433,.489)
    ball(.011,-.038,.818,.406,.414,.406)
    for t in [-1,1]:
        ball(t*.237,-.251,.277,.224,.367,.253)
        ball(t*.209,-.074,.128,.209,.317,.11,'salt')
        line((t*.254,-.021,.863),(t*.311,.144,.627),.168,'stone',.132)
        line((t*.311,.144,.627),(t*.319,.367,.421 if t>0 else .139),.128,'stone',.085)
        h=.432 if t>0 else .116
        ball(.316*t,.399,h,.156,.169,.094,'salt')
        if art.mid:
            for j in range(3):
                ball(t*.316+.079*(j-1),.51,h-.019,.046,.081,.073,'taupe',7,4)
    if art.mid:
        pts=[(0,-.484,.281),(-.192,-.615,.442),(-.23,-.631,.693),(-.037,-.589,.84),(.193,-.585,.785),(.276,-.618,.624)]
        for p,q in zip(pts,pts[1:]):line(p,q,.068)
        ball(.282,-.609,.607,.113,.093,.131,'taupe')
        for i in range(13):
            a=pi*i/12
            ball(.397*cos(a),.383*sin(a)-.034,.862-.119*sin(a),.063,.063,.069,'salt',7,4)
        ball(0,.377,.649,.12,.115,.134,'grey')
        line((-.081,.461,.598),(.079,.461,.598),.024,'inkstone')
    segment('狮首 · 眉弓、鼻翼与卷鬃')
    ball(.048,.104,1.173,.423,.379,.387,'stone',16,10)
    ball(.083,.291,1.003,.277,.241,.119,'taupe')
    ball(.092,.386,1.056,.242,.159,.087,'inkstone')
    for t in [-1,1]:
        ball(.048+t*.339,-.001,1.366,.148,.114,.166,'stone')
        ball(.048+t*.329,.082,1.382,.082,.052,.09,'grey')
        ball(.094+t*.129,.395,1.127,.146,.136,.093,'salt')
        if art.mid:
            ball(.096+.183*t,.413,1.274,.089,.076,.091,'pearl')
            ball(.107+.18*t,.476,1.269,.041,.027,.044,'grey')
            line((.097+t*.079,.465,1.321),(.089+t*.276,.413,1.399),.049,'stone',.062)
            line((.09+t*.153,.488,1.092),(.114+t*.137,.501,1.001),.032,'pearl',.014)
    ball(.093,.501,1.168,.115,.07,.064,'grey')
    if art.high:
        for t in [-1,1]:
            ball(.093+t*.057,.561,1.161,.026,.016,.021,'inkstone',7,5)
        for j in range(3):
            for i in range(13):
                a=i*tau/13+j*.138
                x=.033+cos(a)*(.371-j*.043);y=.044-j*.119;h=1.19+sin(a)*(.378-j*.04)
                ball(x,y,h,.103,.107,.122,'stone' if i%3 else 'taupe',9,5)
                if j==0:
                    for n in range(10):
                        def whorl(k):
                            q=.067-k*.005
                            return x+q*cos(k*.776),y+.099,h+q*sin(k*.776)
                        line(whorl(n),whorl(n+1),.013,'pearl')
    if cub:cub_sculpture(f,z)
    else:silk_sphere(f,z)
    plan(k,[[0,0,1.357,1.64,0,z+1.656]],[])

def cub_sculpture(f,z):
    segment('仰卧幼狮 · 翻爪、耳廓与腹部石纹')
    g=Facade(0,0,z)
    g.ball(.216,.459,.149,.255,.157,.142,'taupe',11,6)
    g.ball(.004,.457,.182,.158,.168,.149,'stone',11,6)
    g.ball(-.036,.512,.269,.079,.071,.069,'pearl')
    for s in [-1,1]:
        g.ball(-.012,.437+s*.124,.222,.061,.063,.053,'salt')
        for j in range(2):
            u=.156+.207*j
            g.line((u,.439+.066*s,.133),(u+.049,.456+.123*s,.302),.045,'stone',7)
            g.ball(u+.049,.456+.123*s,.303,.059,.051,.053,'pearl')
    if art.mid:
        g.line((.421,.433,.095),(.498,.349,.121),.026,'taupe',6)
        g.line((.498,.349,.121),(.476,.277,.172),.023,'taupe',6,.012)
        g.line((.284,.489,.28),(.397,.549,.232),.013,'pearl',5)
        for i in range(8):
            a=tau*i/8
            g.ball(.129*cos(a),.476+.086*sin(a),.242+.043*sin(a),.043,.039,.047,'taupe',7,4)

def silk_sphere(f,z):
    segment('前爪绣球 · 缠带与四瓣石花纹')
    x=-.316;v=.418;y=z+.212
    f.ball(x,v,y,.212,.211,.211,'taupe',22 if art.high else 9,12 if art.high else 5)
    if not art.mid:return
    def spot(a,t,r=.217):
        return f(x+r*cos(a)*cos(t),v+r*sin(a)*cos(t),y+r*sin(t))
    for j in range(6):
        a=j*tau/6
        for i in range(14):
            t=-pi*.5+pi*i/14
            tube(spot(a,t),spot(a,t+pi/14),.008,'pearl',5)
        for k in [-1,1]:
            for i in range(5):
                u=a+tau*i/30
                tube(spot(u,k*.481),spot(u+tau/30,k*.481),.01,'pearl',5)
        if art.high:
            for t in [-.89,0,.89]:
                for i in range(24):
                    def petal(n):
                        w=tau*n/24
                        r=.258+.134*cos(w*4)
                        return spot(a+pi/6+r*cos(w),t+r*sin(w),.218)
                    tube(petal(i),petal(i+1),.009,'pearl',5)
                oval(spot(a+pi/6,t),(.025,.025,.026),'stone',8,4)

def wall(k):
    if k=='terraces':terraces();return '永宁城隍庙石埕与踏道'
    if k=='walls':perimeter();return '永宁城隍庙红砖围墙'
    if k=='record':record();return '永宁城隍庙重修碑记与碑序'
    if k=='relic':relic();return '永宁城隍庙前明代古炮遗存'
    raise KeyError(k)

def run(f,walks,x,a,b,w,z,seq):
    # A sloped mountain site needs solid risers at its outer edges.
    v=(a+b)*.5;d=b-a
    f.block(x,v,z-1.272,w,d,2.486,'bluegrey')
    f.block(x,v,z-.094,w,d,.168,'taupe')
    walks.append([x,a-.011,b+.011,w,z,z])
    if not art.mid:return
    n=round(d/.793);m=round(w/1.435)
    for j in range(n):
        v=a+d*(j+.5)/n
        if j%2==0 or art.high:
            for i in range(m):
                u=x+w*((i+.5)/m-.5)
                if art.high and (seq==0 and abs(u)<11.12 and -31.39<v<-17.09 or seq==3 and abs(u)<10.66 and 10.63<v<22.256):continue
                f.block(u,v,z-.03,w/m-.019,d/n-.023,.061,['salt','stone','limestone','taupe','taupe','salt','salt'][(i*7+j*13+i*j+seq)%7])
        else:f.block(x,v,z-.031,w-.039,d/n-.026,.064,'salt')

def terraces():
    f=Facade(0,0);walks=[]
    levels=[(-33.38,-16.4,1.72),(-15.498,-6.42,1.22),(-5.518,8.794,.681),(9.572,23.33,.128),(24.24,34.256,-.39)]
    for i,(a,b,z) in enumerate(levels):
        segment(['后殿月台','拜亭内埕','中央天井','前殿台地','门内天井'][i])
        if i<4:
            for s in [-1,1]:
                run(f,walks,s*16.815,a,b,5.844,z,i)
            run(f,walks,0,a,b,27.787,z,i)
        else:run(f,walks,0,a,b,39.421,z,i)
        if i<4:
            hi,k,t=levels[i+1]
            for s in [-1,1]:
                stair(f,walks,s*10.997,5.781,b,hi,z,t,3)
                stair(f,walks,s*16.825,5.842,b,hi,z,t,3)
            stair(f,walks,0,16.224,b,hi,z,t,3)
        if art.mid:
            for s in [-1,1]:
                for u in [12.558,13.031,7.841]:
                    f.block(s*u,(a+b)*.5,z+.011,.141,b-a,.031,'bluegrey')
    segment('门前踏道两侧 · 压边条石')
    for s in [-1,1]:
        stair(f,walks,s*13.849,11.696,34.256,35.524,-.39,-.98,4)
        run(f,walks,s*13.849,35.524,36.622,11.693,-.98,8)
    run(f,walks,0,36.593,38.548,39.388,-.98,7)
    from chapels import incline
    incline(f,walks,39.366,38.548,40.242,-.98,-1.499,.012,4)
    plan('terraces',[],[],walks)

def perimeter():
    f=Facade(0,0);parts=[]
    def section(g,a,b,z,y,count,label,roundel=False):
        segment(label)
        d=b-a;x=(a+b)*.5;r=d/count;h=z+y
        g.block(x,0,(h-3.093)*.5,d,.491,h+3.081,'wall')
        g.block(x,.03,(z-1.833)*.5,d,.567,z+4.236,'stone')
        g.block(x,.047,z+1.064,d+.115,.597,.194,'pearl')
        if art.mid:
            for j in range(1,round((y-1.159)/.168)):
                g.block(x,.259,z+1.121+j*.168,d,.028,.024,'mortar')
                g.block(x,-.253,z+1.163+j*.168,d,.031,.023,'mortar')
            for j in range(count):
                u=a+r*(j+.5)
                if not roundel:continue
                t=z+.47+y*.5
                for s in [-1,1]:
                    g.block(u+s*r*.378,.259,t,.077,.13,y-1.742,'pearl')
                    g.block(u,.288,t+s*.5*(y-1.742),r*.756,.073,.078,'pearl')
                blossom(g,u,.289,t,.486,'pearl')
                for i in [-1,1]:
                    g.beam((u+i*r*.147,.297,t),(u,.297,t+.741),.063,'pearl')
                    g.beam((u+i*r*.147,.297,t),(u,.297,t-.741),.063,'pearl')
        for i in range(count+1):
            u=a+i*r
            g.block(u,0,(h-2.44)*.5,.431,.614,h+2.447,'earth')
            g.block(u,.02,z+.617,.484,.682,1.343,'stone')
            g.block(u,0,h+.123,.648,.851,.369,'mortar')
            g.block(u,0,h+.364,.534,.69,.137,'ridge')
        g.block(x,0,h-.109,d,.664,.215,'mortar')
        g.block(x,0,h+.035,d,.793,.153,'tile')
        g.block(x,0,h+.158,d,.195,.124,'ridge')
        if art.high:
            n=round(d/.241)
            for j in range(n):
                u=a+(j+.5)*d/n
                for t in [-1,1]:
                    g.line((u,0,h+.163),(u,t*.419,h+.068),.071,'tile',7)
                    g.line((u,t*.419,h+.068),(u,t*.458,h+.053),.074,'ridge',7)
        pt=g(x,0,0)
        parts.append([pt.x,-pt.y,d,.63,-g.a,h+.269])
    section(Facade(pi,33.141),-19.717,19.717,1.72,3.258,11,'后围 · 穿斗砖垛')
    for s in [-1,1]:
        side='东' if s>0 else '西'
        for i,(a,b,z) in enumerate([(-33.141,-16.408,1.72),(-16.408,-6.42,1.22),(-6.42,8.794,.681),(8.794,23.33,.128),(23.33,31.119,-.39)]):
            section(Facade(pi*.5*s,19.71),min(s*a,s*b),max(s*a,s*b),z,3.289 if i<4 else 3.641,max(2,round((b-a)/4.028)),side+'围 · 跌落'+str(i+1),i==4)
        section(Facade(0,31.118),min(s*8.212,s*19.71),max(s*8.212,s*19.71),-.39,3.834,3,side+'门墙 · 红砖花堵',True)
    plan('walls',parts,[])

def record():
    g=Facade(0,0);z=-.39;parts=[]
    for s in [-1,1]:
        x=1.294*s
        segment('道光重修 · '+('碑序' if s<0 else '碑记'))
        g.block(x,0,z+.164,1.859,.681,.33,'stone')
        g.block(x,0,z+.369,1.736,.571,.11,'pearl')
        g.block(x,0,z+1.494,1.571,.274,2.149,'inkstone')
        g.block(x,0,z+2.585,1.658,.362,.143,'grey')
        parts.append([x,0,1.83,.614,0,z+2.663])
        if not art.mid:continue
        for t in [-1,1]:
            g.block(x+.744*t,.148,z+1.487,.027,.039,1.973,'taupe')
            g.block(x,.151,z+1.487+t*.981,1.496,.037,.029,'taupe')
        art.lettering(g,'重修碑序' if s<0 else '重修碑记',x+.553,.152,z+1.912,.187,1.008,'pearl',True)
        # Shallow irregular chisel strokes, with no imagined transcription.
        if art.high:
            for i in range(12):
                u=x+.367-i*.089
                for j in range(23-(i*3)%7):
                    h=z+2.324-j*.077
                    g.block(u,.154,h,.047,.018,.011,'taupe')
                    g.block(u+.012*((i+j)%3-1),.154,h-.008,.013,.016,.043,'taupe')
    plan('record',parts,[])

def relic():
    segment('庙前石架 · 古炮残件展示')
    f=Facade(0,0);z=-.39
    material('scale','4b5049',.881,.432)
    material('brown','6f4935',.931,.18)
    f.block(0,0,z+.166,3.914,1.316,.344,'stone')
    f.block(0,0,z+.326,4.082,1.434,.131,'pearl')
    for s in [-1,1]:
        f.block(.977*s,0,z+.521,.4,1.123,.313,'grey')
        for t in [-1,1]:f.block(.977*s,.344*t,z+.693,.414,.31,.211,'stone')
    segment('断裂炮身 · 锈斑、剥落和残缘')
    def pos(x,t,r):
        a=tau*t
        return f(x,r*cos(a),z+.897-.021*x+r*sin(a))
    n=32 if art.mid else 12
    def ring(u,r,depth=0):
        return [pos(u+depth*(.053*cos(j*5*tau/n)+.079*sin(j*7*tau/n)+.054*cos(j*tau/n)),j/n,r*(1+.017*cos(j*7*tau/n))) for j in range(n+1)]
    wall=[(-1.701,.178),(-1.643,.281),(-1.336,.298),(-.288,.267),(.763,.218),(1.31,.187)]
    panel([ring(u,r) for u,r in wall[:-1]]+[ring(1.307,.184,1)],'scale',True)
    panel([ring(1.307,.184,1),ring(1.307,.138,1)],'brown',True)
    panel([ring(1.307,.138,1),ring(.671,.127),ring(.623,.005)],'inkstone',True)
    panel([ring(-1.701,.004),ring(-1.701,.178)],'scale',True)
    for u,r in [(-1.551,.302),(-.862,.296),(-.226,.284),(.586,.243)]:
        f.line((u-.022,0,z+.897-.021*u),(u+.017,0,z+.897-.021*u),r,'scale',n)
    if art.high:
        for j in range(66):
            x=-1.569+(j*37%67)*.041
            t=(j*17%43)/43
            r=.296-max(0,x+1.31)*.0399
            oval(pos(x,t,r),(.014+.034*(j%5)*.25,.022,.023),'brown' if j%3 else 'grey',6,3)
    f.block(0,.732,z+.195,1.336,.068,.271,'inkstone')
    art.lettering(f,'明代古炮',0,.771,z+.203,1.141,.224,'pearl')
    plan('relic',[[0,0,4.103,1.542,0,z+1.232]],[])
