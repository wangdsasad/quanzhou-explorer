"""Meishan Tianfei temple at the river bend. The main hall replaces the
surveyed footprint, outlying elements use their own sloping site datums."""
from craft import *
import craft
import ornament as art
from oldtown import colours,gable as plain
from harbours import place_plan
from shaolin import stage,guard,ringwindow,gable
from stonehalls import guardian
from halls import hip,lion
from streets import rosace
from south import winding

def palace(name,level):
    colours(level)
    for k,c in [('granite','969993'),('lightstone','bab6a4'),('marble','dbd8cb'),('basalt','495f5c'),('greenstone','708577'),('carving','86958b'),('white','dddacc'),('ochre','d59942'),('gilt','efaf59'),('block','959285'),('plinth','7d7972'),('paving','aca99e'),('cream','f2d7a4'),('celadon','6b997e'),('cobalt','234763'),('beam','422c26'),('steel','6d726e')]:
        material(k,c,.826,stone=('法石青石',c,670,.607) if art.high and k in ['basalt','granite'] else None)
    key=name[8:]
    if key=='hall':hall();return '美山天妃宫大殿'
    if key=='gate':gate();return '美山天妃宫山门'
    if key=='west':arcade(False);return '美山天妃宫西廊'
    if key=='east':arcade(True);return '美山天妃宫东廊'
    if key=='rear':upper();return '美山天妃宫后殿'
    if key=='stage':theatre();return '美山天妃宫戏台'
    raise ValueError(key)

def wave(f,u,z,s):
    if not art.high:return
    for j in range(4):
        a=u+s*(j-1.5)*.374
        p=(a-.179*s,.179,z)
        for t in range(13):
            h=-.814+t*.419
            q=(a+.113*s*cos(h),.173,z+.118*s+.121*s*sin(h))
            f.line(p,q,.024*s,'celadon',5);p=q

def hall():
    segment('沿原有殿宇轮廓砌筑的花岗岩台基')
    for z,w,d,h,m in [(-.64,27.894,19.592,1.839,'block'),(.347,27.938,19.675,.171,'lightstone'),(.706,27.463,19.447,.588,'granite'),(1.082,27.898,19.652,.197,'marble'),(1.244,27.814,19.619,.156,'paving')]:
        box((0,0,z),(w,d,h),m)
    f=Facade(0,9.787)
    for j in range(9):
        z=1.325-(j+.5)*.175
        f.block(0,.184+j*.373,z*.5-.678,6.86,.394,z+1.357,'granite')
        if art.mid:
            for i in range(5):f.block((i-2)*1.35,.194+.373*j,z-.039,1.339,.384,.086,'lightstone')
    for s in [-1,1]:
        for i in range(4):
            f.block(s*3.362,i*1.107,1.847-i*.53,.233,.254,1.167,'lightstone')
        for z in [1.426,2.234]:f.beam((s*3.36,0,z),(s*3.36,3.359,z-1.576),.161,'marble')
        guard(Facade(0,9.429),s*8.603,1.329,10.319,5)
        guard(Facade(pi*.5*s,13.58),0,1.329,18.775,8)
    segment('朱漆五开间与神龛外檐')
    box((0,1.216,4.482),(24.665,14.011,6.458),'shrine')
    box((0,1.216,1.872),(24.801,14.088,1.211),'granite')
    box((0,1.216,2.536),(24.913,14.237,.137),'lightstone')
    f=Facade(0,5.814)
    for j in range(-2,3):
        u=j*4.858
        art.lattice(f,u,4.048 if not j else 4.332,4.413,5.307 if not j else 4.587,6)
        if art.high:
            if j:
                f.block(u,.197,1.753,4.423,.261,.613,'basalt')
                g=Facade(0,6.017)
                wave(g,u,1.602,1.13)
                for k in [-1,1]:lion(g,u+1.558*k,1.738,.864,True)
            for k in range(6):rosace(f,u+(k-2.5)*.723,.297,6.98,.179,'gilt')
        f.block(u-2.426,.166,4.537,.354,.348,6.343,'red')
    for j in range(1,4):
        f=Facade(j*pi/2,12.361 if j%2 else 7.046,0,0,1.216)
        count=3 if j%2 else 5
        w=14.011 if j%2 else 24.665
        for i in range(count):
            u=(i+.5-count*.5)*w/count
            f.block(u,.088,4.508,w/count-.373,.17,3.962,'wall')
            if j%2:ringwindow(f,u,4.541,1.399)
            else:
                f.block(u,.199,4.511,3.719,.211,2.667,'teak')
                if art.mid:
                    f.block(u,.338,4.457,3.337,.146,2.296,'back')
                    for t in range(9):f.block(u+(t-4)*.372,.418,4.439,.139,.116,2.348,'red')
            f.block(u-w/count*.5,.162,4.463,.311,.311,6.189,'red')
            if art.high:
                for s in [-1,1]:
                    for t in range(5):
                        f.block(u+s*1.892,.211,2.983+t*.761,.176,.233,.337,'cream')
    segment('盘龙石柱 · 丹漆额枋与斗拱')
    f=Facade(0,8.178)
    for i in range(6):
        x=(i-2.5)*4.851
        if i in [2,3]:winding(x,-8.178,-1 if i==2 else 1,1.324)
        else:art.column(f(x,0,1.295),5.721,.281,False)
        if art.mid:art.bracket(f,x,6.688,1.117)
    f.block(0,.106,7.197,25.617,.759,.516,'wood')
    art.frieze(f,25.037,6.711,.209)
    art.plaque(Facade(0,8.859),'天妃宫',0,6.364,3.842,1.266,'ink','gold')
    for i in [-2,-1,1,2]:art.lantern(f,i*4.848,6.349,.992)
    box((0,0,7.549),(25.724,17.176,.403),'wood')
    segment('双坡翘脊与四角垂脊')
    hip(29.076,21.246,7.936,2.693,19.062,10.735,1.363,2.977)

def gate():
    # At the south end the old lane clips the forecourt. The narrow flight
    # lands before the road. This also supplies the walk for the hall steps.
    top=1.204
    parts,walks=stage(top,-.338,20.713,-4.647,3.422,5.206,5.992,2.544,False)
    walks.extend([[0,-7.986,-4.622,6.529,2.776,top],[0,-8.247,-7.957,6.529,2.776,2.776]])
    with section_at('天妃宫三开间山门',0,0,top):
        segment('石抱框与红墙裙')
        for s in [-1,1]:
            x=5.129*s
            box((x,0,2.311),(5.883,4.294,4.656),'wall')
            box((x,0,.537),(6.011,4.459,1.127),'block')
            box((x,0,1.132),(6.049,4.513,.141),'lightstone')
            parts.append([x,0,5.982,4.493,0,top+5.749])
            for a in [0,pi]:
                f=Facade(a,2.153)
                u=x if a==0 else -x
                for m in [-1,1]:
                    f.block(u+2.624*m,.173,2.261,.363,.344,4.638,'marble')
                    f.block(u+2.617*m,.231,.506,.553,.429,1.001,'lightstone')
                    if art.high:
                        for j in range(6):
                            t=u+1.921*m
                            f.block(t,.044,1.422+j*.466,.261,.164,.328,'mortar')
                            rosace(f,t,.156,1.431+j*.466,.131,'carving')
                ringwindow(f,u,2.634,1.167)
            f=Facade(-pi*.5*s,-2.146)
            for j in range(2):
                u=(j-.5)*1.919
                f.block(u,.087,1.801,1.861,.173,3.62,'teak')
                f.block(u,.154,1.818,1.722,.143,3.364,'red')
                if art.mid:
                    for m in range(5):
                        for t in range(7):f.ball(u+(m-2)*.317,.247,.392+t*.466,.064,.042,.064,'gold',7,4)
            f=Facade(0,3.591)
            z=top-.086
            parts.append([s*4.408,3.591,1.546,1.547,0,top+2.939])
            f.block(4.408*s,0,-.19,1.716,1.691,.829,'block')
            f.block(4.408*s,0,.498,1.558,1.553,.687,'basalt')
            f.block(4.408*s,0,.871,1.685,1.714,.137,'carving')
            guardian(f,s*4.408,.695,2.565)
        segment('门额、木作与辉绿岩门狮')
        box((0,0,4.311),(16.561,4.817,.989),'timber')
        for a in [0,pi]:
            f=Facade(a,2.426)
            for u in [-7.833,-2.596,2.596,7.833]:
                art.column(f(u,0,-.033),4.408,.218,True)
                if art.mid:art.bracket(f,u,3.976,.714)
            f.block(0,.122,4.524,16.507,.577,.287,'wood')
            art.frieze(f,16.037,4.103,.264)
            if art.mid:
                for u in [-6.84,-3.428,3.428,6.84]:art.lantern(f,u,3.764,.669)
            art.plaque(Facade(a,2.924),'敕封天上圣母' if a==0 else '天妃宫',0,4.039,4.591,1.061,'ink','gold')
        segment('硬山翘脊与剪瓷双龙')
        gable(17.471,6.892,4.977,1.871,.917,True)
    place_plan('meishan-gate',parts,[[0,0,5.251,6.108,0,top+5.719]],walks)

def arcade(east):
    parts=[];walks=[];heads=[]
    sign=-1 if east else 1
    # A sequence of landings, using the graded slope of the existing
    # alley rather than carrying a continuous upper plinth across it.
    length=8.111
    for section in range(-1,2):
        z=.623+sign*section*.703
        x=section*length
        with section_at(('东廊' if east else '西廊')+str(section+2),x,0,z):
            segment('分段廊座与背墙')
            box((0,0,-.728),(8.104,5.032,1.477),'granite')
            box((0,0,.041),(8.09,5.154,.106),'lightstone')
            box((0,1.99,1.919),(8.104,.383,3.781),'shrine')
            box((0,1.99,.412),(8.116,.449,.839),'block')
            parts.append([x,-1.99,8.11,.469,0,z+4.057])
            walks.append([x,-2.451,2.52,length+.005,z+.094,z+.094])
            for k in [-1,1]:
                u=-.013+k*1.862
                f=Facade(0,-1.782)
                if east:
                    ringwindow(f,u,2.172,1.053)
                else:
                    art.lattice(f,u,2.216,2.938,2.337,4)
                    f.block(u,.119,1.026,3.015,.251,.142,'granite')
                g=Facade(pi,2.196)
                g.block(u,.047,2.154,2.421,.101,2.407,'wall')
                if art.mid:
                    for i in range(5):
                        g.block(u+(i-2)*.369,.083,2.168,.136,.129,1.126,'timber')
                        g.block(u+(i-2)*.369,.153,2.168,.061,.102,1.047,'marble')
                    if art.high:
                        wave(Facade(0,-1.726),u,.329,.839)
                        for j in [-1,1]:rosace(f,u+1.489*j,.091,2.159,.243,'cream')
            segment('莲柱与长凳')
            f=Facade(0,1.963)
            for j in range(3):
                u=(j-1)*3.685
                art.column(f(u,0,.081),3.756,.156,True)
                if art.mid:art.bracket(f,u,3.452,.742)
                parts.append([x+u,1.963,.394,.394,0,z+3.742])
                box((u,0,3.766),(.223,4.724,.239),'timber')
            if art.high:
                for u in [-1.856,1.856]:
                    art.lantern(f,u,3.416,.524)
            f.block(0,.016,3.812,8.084,.414,.314,'teak')
            art.frieze(f,8.039,3.426,.069)
            for k in [-1,1]:
                f.block(1.86*k,-3.044,.477,3.407,.488,.136,'granite')
                for s in [-1,1]:f.block(1.86*k+1.247*s,-3.044,.301,.281,.443,.483,'block')
            parts.append([x,-1.08,7.343,.479,0,z+.547])
            heads.append([x,0,8.23,5.261,0,z+4.568])
            segment('错落的硬山檐')
            if east:plain(8.347,5.834,4.089,1.309,'ridge','roof','tile',.223)
            else:gable(8.419,5.799,4.187,1.288,.416,False)
            if section==0:
                for k in range(4):
                    b=.078-k*.146
                    box((0,-2.696-k*.308,b-.526),(3.292,.319,1.043),'stone')
                walks.append([0,2.519,3.824,3.264,z+.094,z-.53])
    for j in [-1,1]:
        uw=j*length*.5
        high=.714+sign*j*.352+.357
        for k in range(4):
            x=uw-sign*(k+.5)*.257
            z=high-.176*(k+.5)
            box((x,-.366,z-.129),(.265,2.196,.259),'paving')
            walks.append([x,-.729,1.431,.261,z,z])
    place_plan('meishan-'+('east' if east else 'west'),parts,heads,walks)

def upper():
    top=1.022
    parts,walks=stage(top,-.967,25.37,-7.316,6.374,10.549,7.129,2.638,False)
    parts.append([0,-.866,21.354,9.476,0,top+6.398])
    with section_at('天妃宫后殿',0,0,top):
        segment('石造抱鼓、门廊与檐柱')
        box((0,.866,2.536),(21.289,9.429,5.162),'wall')
        box((0,.866,.576),(21.414,9.548,1.199),'granite')
        box((0,.866,1.239),(21.563,9.637,.164),'lightstone')
        f=Facade(0,3.914)
        for i in range(5):
            u=(i-2)*4.198
            art.lattice(f,u,2.059 if i==2 else 2.541,3.642,4.079 if i==2 else 2.863,5)
            if art.mid:
                f.block(u,.063,4.309,3.878,.242,.303,'jade')
                if art.high:
                    for k in range(5):rosace(f,u+(k-2)*.711,.197,4.309,.137,'cream')
        for a in [-pi/2,pi/2]:
            g=Facade(a,10.672,0,0,.867)
            for i in [-1,1]:
                ringwindow(g,i*2.326,2.936,1.263)
                g.block(i*4.523,.067,2.612,.313,.19,4.881,'granite')
        g=Facade(pi,5.621)
        for j in range(5):
            u=(j-2)*4.164
            g.block(u,.131,2.976,3.513,.321,2.642,'wood')
            if art.mid:
                g.block(u,.239,2.976,3.256,.213,2.432,'back')
                for i in range(9):g.block(u+(i-4)*.361,.327,2.976,.086,.126,2.574,'lightstone')
        f=Facade(0,5.661)
        for j in range(6):
            x=(j-2.5)*4.203
            art.column(f(x,0,0),4.941,.193,False)
            parts.append([x,5.661,.408,.416,0,top+5.048])
            if art.mid:art.bracket(f,x,4.384,.849)
        f.block(0,.073,4.877,21.843,.441,.359,'timber')
        art.frieze(f,21.456,4.528,.223)
        if art.mid:
            for i in [-1,1]:
                art.lantern(f,4.271*i,4.185,.846)
                for k in [1,2]:
                    x=4.198*i*k
                    f.block(x,0,.577,3.772,.196,.897,'granite')
                    f.block(x,0,1.093,3.782,.233,.174,'lightstone')
                    parts.append([x,5.661,3.791,.243,0,top+1.231])
                    if art.high:
                        for j in range(4):rosace(f,x+(j-1.5)*.837,.127,.572,.282,'marble')
        segment('硬山红瓦与双龙剪瓷')
        gable(23.417,13.71,5.427,2.694,.969,True)
    place_plan('meishan-rear',parts,[[0,5.216,22.453,2.506,0,top+5.768]],walks)

def theatre():
    parts=[[0,-3.027,13.319,3.079,0,6.787]]
    with section_at('妈祖宫戏台',0,0):
        segment('须弥座 · 朱栏及木质台板')
        box((0,0,.086),(14.46,9.84,1.804),'block')
        box((0,0,1.062),(14.608,9.972,.169),'lightstone')
        box((0,0,1.298),(14.571,9.934,.313),'teak')
        if art.high:
            for j in range(39):
                box(((j-19)*.369,0,1.477),(.357,9.847,.054),rng.choice(['timber','teak','board']))
        for side in [-1,1]:
            f=Facade(pi*.5*side,6.871)
            f.block(0,0,2.319,9.196,.138,.144,'wood')
            f.block(0,0,1.698,9.096,.133,.181,'red')
            if art.mid:
                for i in range(29):f.block((i-14)*.307,0,1.999,.074,.107,.688,'red')
            parts.append([6.871*side,0,.284,9.162,0,2.391])
            f=Facade(0,4.922)
            f.block(4.957*side,.028,.598,4.158,.086,.739,'basalt')
            parts.append([4.97*side,4.911,4.298,.251,0,1.506])
            if art.high:
                for j in range(6):rosace(f,4.939*side+(j-2.5)*.62,.089,.588,.207,'lightstone')
        segment('九级登台石阶')
        for i in range(9):
            z=1.482-.139*(i+.5)
            f.block(0,.174+i*.336,(z-.18)/2,5.644,.343,z+.181,'granite')
            f.block(0,.187+i*.336,z-.045,5.711,.357,.097,'stone')
        segment('画屏、出将入相与帷幔')
        box((0,3.078,4.051),(13.351,3.01,5.167),'red')
        f=Facade(0,-1.557)
        f.block(0,.033,4.056,7.383,.301,4.918,'wood')
        f.block(0,.201,4.063,6.911,.116,4.406,'cobalt')
        for s in [-1,1]:
            x=5.002*s
            f.block(x,.062,3.546,2.36,.266,4.194,'beam')
            if art.mid:
                for i in range(6):
                    f.block(x+s*(.594+.112*i),.196,3.559,.139,.242,4.172,'red' if i%2 else 'lantern')
            art.plaque(Facade(0,-1.284),'出将' if s<0 else '入相',x,5.591,1.789,.594,'board','gold')
            if art.high:
                for j in range(4):
                    wave(f,1.64*s,2.281+j*.336,.832)
                for k in range(3):
                    p=f(s*(2.083+.421*k),.34,3.872)
                    for i in range(21):
                        t=(i+1)/21
                        q=f(s*(2.083+.421*k-.979*t),.331,3.872+t*.897+.238*sin(t*tau))
                        tube(p,q,.064,'gilt' if k==1 else 'jade',6);p=q
        f.line((0,.317,4.483),(0,.407,4.483),.768,'gilt',36 if art.mid else 9)
        f.line((0,.391,4.483),(0,.438,4.483),.681,'cinnabar',36 if art.mid else 9)
        for j in range(3):
            f=Facade(0,4.369-j*4.321)
            for s in [-1,1]:
                x=s*6.489
                art.column(f(x,0,1.421),5.006,.221,False)
                parts.append([x,4.369-j*4.321,.488,.489,0,6.724])
                if art.mid:art.bracket(f,x,6.013,.911)
                f.beam((x,0,4.982),(x-s*1.268,0,6.264),.242,'wood')
            f.block(0,.074,6.449,13.888,.469,.36,'timber')
            art.frieze(f,13.14,6.094,.169)
            if j==0 and art.mid:
                for x in [-5.114,-3.821,3.821,5.114]:art.lantern(f,x,5.658,.714)
        segment('戏台歇山与藻井')
        box((0,0,6.737),(13.459,9.44,.248),'wood')
        if art.mid:
            for i in range(5):
                r=2.561-i*.433;z=6.548-i*.077
                lathe(0,-1.318,[(z-.047,r),(z+.089,r+.148)],'jade' if i%2 else 'gilt',8)
        hip(16.087,11.979,7.101,1.923,9.763,5.442,1.021,1.908)
    place_plan('meishan-stage',parts,[[0,0,14.137,9.671,0,7.631]],[[0,-4.963,4.962,14.46,1.514,1.514],[0,4.913,8.022,5.713,1.503,.246]])
