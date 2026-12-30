"""Jinjiang passenger terminal, a visual exterior for the city map.
Axes follow OSM way 204232351. All heights reference one apron sample.
The entrance roads in the game remain at ground level."""
from craft import *
import craft
import ornament as art
from oldtown import colours
from harbours import place_plan
from railway import curtain,portals
from streets import rosace
from math import ceil

datum=[124.64,12389.81]

def airport(name,level):
    colours(level)
    for k,c in [('concrete','b6b3a5'),('ashlar','aaa597'),('marble','e6e4da'),('ivory','eee4d5'),('putty','e0dfd5'),('zinc','889295'),('rib','bfc4c0'),('clad','dcdedb'),('brushed','899595'),('dusk','2c4652'),('azure','4a7281'),('teal','31596b'),('ceramic','bd5538'),('brickwork','a54832'),('rooflight','89afbf'),('crimson','bd2d28'),('opalwhite','fbf1d7'),('sea','177e99'),('dark','203640'),('slab','b0ac9e'),('navy','264669'),('charcoal','394241'),('stripe','dfc05e'),('granite','afa99e'),('shadow','39494d'),('teal2','477a8d'),('tangerine','e08029')]:
        metal=k in ('zinc','brushed','rib')
        material(k,c,.391 if metal or k in ('dusk','azure','rooflight','teal') else .736,.357 if metal else .013,stone=('航站石材',c,383,.193) if art.high and k in ('brickwork','granite') else None)
    key=name[4:]
    if key=='main':terminal();return '泉州晋江国际机场主航站楼'
    if key=='north':international();return '晋江机场北侧国际厅'
    if key=='south':domestic();return '晋江机场南扩航站楼'
    if key=='west':west();return '晋江机场西侧连接楼'
    if key=='tower':crown();return '晋江机场塔台'
    if key.startswith('bridge'):
        j=int(key[6:]);bridge(j)
        return '晋江机场登机廊桥'+str(j+1)
    raise ValueError(name)

def shell(w,d,h,peak,swoop,edge,shade='clad',reverse=False):
    segment('金属折边与通长天窗')
    # Crown over the apron and a shallower entrance lip. The centre of the
    # canopy is convex across the terminal, with lifted tips along the kerb.
    def pt(t,k):
        x=w*t/2
        y=k*d/2+edge
        u=(1-k)/2
        z=h+peak*(1-(k+.138)**2)+swoop*((1-abs(t)**2) if reverse else abs(t)**2.731)*(.742+.258*u)
        return V((x,y,z))
    nx,ny=(42,20) if art.high else (24,10) if art.mid else (10,6)
    rows=[[pt(i*2/nx-1,k*2/ny-1) for i in range(nx+1)] for k in range(ny+1)]
    panel(rows,shade)
    panel([[p-ez*1.011 for p in row] for row in rows],'putty',True)
    for s in [-1,1]:
        ends=[row[0 if s<0 else -1] for row in rows]
        for p,q in zip(ends,ends[1:]):
            panel([[V((v.x,v.y,h-1.943)),v] for v in [p,q]],'rib',s>0)
            tube(p,q,.23,'clad',7,caps=False)
        rim=rows[0 if s<0 else -1]
        panel([[v-ez*1.066 for v in rim],rim],'clad',s>0)
        for i,(p,q) in enumerate(zip(rim,rim[1:])):
            rod(p-ez*.763,q-ez*.763,.389,'ceramic')
            if art.mid:rod(p+ez*.145,q+ez*.145,.326,'marble')
    if art.mid:
        for j in range(nx+1):
            for k in range(ny):
                p=rows[k][j];q=rows[k+1][j]
                tube(p+ez*.09,q+ez*.09,.098 if j%3 else .154,'rib',5,caps=False)
                if art.high and j%2==0:
                    rod(p-ez*1.131,q-ez*1.131,.224,'zinc')
                    rod(p-ez*2.19,q-ez*1.216,.131,'rib')
                    rod(p-ez*2.209,q-ez*2.209,.168,'zinc')
        for j in range(5):
            t=(j-2)*.357
            for k in range(6):
                a=(k-3)*.176
                panel([[pt(u,v)+ez*.229 for u in [t-.037,t+.037]] for v in [a,a+.161]],'rooflight')

def checker(f,x,z,w,h,n):
    f.block(x,.07,z,w,.474,h,'brickwork')
    if not art.mid:return
    for i in range(n):
        y=z+((i+.5)/n-.5)*h
        f.block(x,.321,y,w,.08,.11,'ceramic')
        if art.high:
            count=max(2,round(w/2.061))
            for j in range(count):
                u=x+w*((j+.5)/count-.5)
                f.block(u,.403,y,w/count-.071,.084,h/n-.062,rng.choice(['brickwork']*6+['ceramic']*4+['ashlar','putty']))

def kerb(g,centre,z,w,number,label,tint='navy'):
    portals(g,centre,w,z,number)
    g.block(centre,.382,z+4.527,w+.915,.582,1.258,tint)
    g.block(centre,.731,z+4.622,min(6.729,w-.497),.119,1.126,tint)
    art.lettering(g,label,centre,.827,z+4.591,min(5.556,w-.513),.816,'opalwhite')
    if art.mid:
        for s in [-1,1]:
            u=centre+s*(w*.5+.543)
            g.block(u,.523,z+2.576,.473,.775,5.126,'marble')
            g.block(u,.447,z+.314,.637,1.077,.656,'granite')
            for t in [1,2,3]:g.block(u,.942,z+1.619*t,.163,.083,.336,'sea')

def awning(f,x,z,w,d,n):
    f.block(x,d*.5,z,w,d,.463,'clad')
    f.block(x,d*.5,z+.317,w+.463,d+.309,.261,'rib')
    f.block(x,d+.081,z-.089,w+.477,.273,.174,'navy')
    for j in range(n+1):
        u=x+(j/n-.5)*w
        f.beam((u,.124,z+3.23),(u,d-.367,z+.458),.153,'zinc')
        if art.mid:
            f.block(u,d*.469,z-.271,.217,d*.966,.158,'zinc')
            for i in [-1,1]:f.block(u+i*.553,d*.623,z-.243,.336,d*.537,.066,'opalwhite')

def terminal():
    # Local v=0 sits 28.55 m behind the terminal reference.
    f=Facade(0,0);parts=[]
    segment('主航站楼 · 退入的首层与行李厅')
    f.block(0,1.921,7.136,170.488,65.349,23.623,'putty')
    f.block(-42.476,-33.791,6.657,85.438,9.787,22.667,'ashlar')
    f.block(42.47,-29.019,6.512,85.375,4.326,22.552,'concrete')
    f.block(0,3.147,-1.156,170.47,66.822,5.051,'granite')
    parts.extend([[-42.555,-1.179,85.378,74.179,0,19.781],[42.576,2.563,85.143,67.782,0,19.738]])
    segment('双层玻璃幕墙与落客雨棚')
    g=Facade(0,34.686)
    curtain(g,0,9.098,168.852,18.837,64,7)
    f.block(0,35.306,3.037,168.881,2.311,7.721,'teal')
    curtain(Facade(0,36.501),0,3.033,167.203,7.877,72,3)
    for k in range(-3,4):
        u=k*23.624
        z=[.387,-.078,-.464,-.498,-.194,.021,.113][k+3]
        kerb(Facade(0,36.801),u,z,13.741,5,'到达' if k<0 else '出发','navy' if k<0 else 'sea')
        for j in [-1,1]:
            f.block(u+7.513*j,38.146,z-.142,.726,2.012,.551,'ashlar')
            f.block(u+7.587*j,38.158,z+.086,.719,2.082,.152,'putty')
    awning(Facade(0,36.974),0,6.338,167.439,11.297,21)
    segment('出发层外廊 · 人字托柱与石材门架')
    f.block(0,38.137,8.189,164.437,8.174,.881,'marble')
    f.block(0,37.936,12.307,164.321,7.611,7.733,'dusk')
    curtain(Facade(0,41.804),0,12.543,164.134,7.733,76,3)
    for j in range(-7,8):
        u=j*11.417
        f.line((u,38.544,-1.944),(u,38.544,9.118),.573,'clad',10,.639)
        f.block(u,38.541,1.376,1.439,1.626,3.891,'ashlar')
        for s in [-1,1]:
            f.beam((u,38.611,7.231),(u+s*3.547,43.211,17.461),.531,'clad')
            if art.mid:f.beam((u,38.774,9.829),(u+2.316*s,40.213,16.119),.321,'zinc')
        parts.append([u,38.553,1.211,1.363,0,8.419])
    f.block(0,42.283,16.888,161.183,2.923,2.052,'clad')
    if art.mid:
        for i in range(-43,44):f.block(i*1.832,43.765,16.813,.592,.098,1.557,'rib')
    segment('空侧候机厅 · 闽南砖石拼面和廊桥接口')
    for s,r in [(-1,38.745),(1,31.241)]:
        g=Facade(pi,r)
        u=-s*42.435
        curtain(g,u,8.466,84.253,15.368,26,6)
        for j in range(4):
            x=u+(j-1.5)*20.796
            checker(g,x,10.141,4.688,15.297,14)
        for j in range(3):
            g.block(u,.413,3.357+j*5.41,84.938,1.257,.546,'putty')
        g.block(u,.421,17.143,85.916,1.871,1.219,'clad')
    segment('弧形屋盖与出挑梁带')
    f.block(0,0,18.946,170.61,69.314,.664,'zinc')
    shell(174.308,90.28,19.581,3.946,3.166,-3.716,'clad',True)
    segment('机场中英文题字与檐口支架')
    g=Facade(0,47.21)
    g.block(0,.213,18.619,83.214,2.638,4.403,'clad')
    for j in range(-6,7):
        f.beam((j*6.693,47.307,18.864),(j*6.693,42.813,15.604),.464,'zinc')
        f.block(j*6.693,46.666,21.113,.239,.241,6.418,'zinc')
        f.beam((j*6.693,46.781,23.668),(j*6.693,41.138,21.118),.191,'brushed')
    art.lettering(g,'泉州晋江国际机场',0,1.582,21.473,63.922,6.817,'crimson')
    art.lettering(g,'QUANZHOU JINJIANG INTERNATIONAL AIRPORT',0,1.556,17.563,69.814,1.55,'navy')
    place_plan('jjn-main',parts,[[0,43.989,165.317,9.431,0,7.047]],[],datum)

def international():
    f=Facade(0,0)
    segment('国际厅 · 出发大厅与红砖镶边')
    f.block(0,-.111,8.121,101.692,71.321,23.118,'ashlar')
    f.block(0,.013,14.892,101.926,71.946,11.324,'putty')
    f.block(0,0,7.514,101.962,72.013,1.306,'clad')
    g=Facade(0,35.683)
    curtain(g,0,10.629,99.316,15.311,36,6)
    parts=[[0,.051,101.806,71.613,0,19.372]]
    for i in range(-3,4):
        u=i*13.691
        checker(g,u,12.454,2.131,14.877,16)
        g.block(u,.42,11.369,.671,1.038,18.421,'clad')
    for i in range(4):
        u=(i-1.5)*27.683;z=[3.229,3.399,2.976,1.953][i]
        kerb(Facade(0,36.05),u+5.396,z,9.184,3,'国际到达' if i<2 else '国际出发')
        for j in range(3):
            g.block(u+5.409,1.021+j*.351,z-.148-j*.171,10.241+.384*j,.653,.248,'granite')
    awning(Facade(0,36.515),0,9.811,101.067,13.281,16)
    g.block(0,5.927,16.963,95.836,14.485,1.273,'clad')
    for i in range(-6,7):
        u=7.573*i
        g.beam((u,1.334,10.016),(u,11.133,16.796),.551,'rib')
        if art.mid:g.beam((u,.641,14.726),(u,8.583,10.187),.259,'brushed')
    g.block(0,12.984,16.031,69.97,1.658,3.396,'dusk')
    art.lettering(g,'国际及港澳台',0,13.836,16.128,26.926,2.237,'opalwhite')
    segment('空侧 · 不规则砖石和蓝玻璃')
    back=Facade(pi,36.08)
    curtain(back,0,11.737,100.612,14.787,39,6)
    for i in range(6):
        u=(i-2.5)*17.171
        checker(back,u,10.968,6.881,14.965,21)
        back.block(u,.577,18.339,8.714,1.537,.514,'marble')
        if art.mid:
            for k in [-1,1]:
                back.block(u+3.296*k,.458,10.97,.293,.389,14.967,'marble')
    for j in range(3):back.block(0,.242,5.123+j*5.516,101.318,.836,.381,'rib')
    f.block(0,0,19.893,102.171,72.438,.815,'clad')
    shell(103.747,79.803,20.617,2.718,2.161,-2.394,'rib')
    place_plan('jjn-north',parts,[[0,42.486,100.771,13.265,0,10.196]],[],datum)

def domestic():
    f=Facade(0,0);parts=[]
    segment('南扩候机大厅 · 玻璃门斗和登机层')
    f.block(0,1.391,7.996,149.451,64.156,22.168,'ashlar')
    for i in range(4):
        x=(i-1.5)*37.387
        r=34.806-i*1.129
        length=r+33.499
        parts.append([x,(33.499-r)*.5,37.365,length,0,19.016])
        f.block(x,-r+2.902,8.352,37.465,5.804,22.389,'dark')
        g=Facade(pi,r+.067)
        curtain(g,-x,8.606,36.762,16.719,13,6)
        for s in [-1,1]:
            checker(g,-x+s*16.312,9.362,4.196,16.648,16)
            g.block(-x+s*14.47,.481,9.072,.286,.485,16.891,'clad')
        for j in range(3):g.block(-x,.019,4.113+j*6.174,37.227,1.518,.629,'clad')
    g=Facade(0,33.564)
    curtain(g,0,9.143,148.718,19.181,62,7)
    for i in range(-3,4):
        u=i*21.089
        z=-.169-max(0,i)*.084
        kerb(g,u,z,12.487,5,'国内出发' if i<1 else '国内到达')
        g.block(u,.759,z-.211,14.362,2.88,.386,'slab')
    awning(Facade(0,34.284),0,6.166,148.801,7.434,19)
    for i in range(16):
        x=(i-7.5)*9.754
        g.block(x,.334,9.39,.697,.989,20.176,'marble')
        for s in [-1,1]:
            g.beam((x,.416,11.071),(x+s*3.313,5.878,18.901),.467,'clad')
            if art.mid:g.block(x+s*.483,.541,11.661,.154,.238,11.314,'rib')
    g.block(0,2.841,18.048,150.838,7.974,.753,'clad')
    g.block(0,4.291,17.414,149.771,5.092,.944,'brickwork')
    art.lettering(g,'国内候机厅',0,6.906,17.796,16.267,1.374,'putty')
    for a in [0,pi]:
        g=Facade(a,32.974)
        g.block(0,.212,19.357,149.283,1.831,1.244,'clad')
    g=Facade(pi*.5,74.816)
    curtain(g,1.403,9.81,63.322,17.717,22,6)
    for i in range(-2,3):checker(g,i*13.037+.41,9.046,2.419,19.537,17)
    f.block(0,0,19.508,150.017,68.487,.917,'rib')
    shell(151.239,75.537,20.13,2.166,2.478,-2.264,'rib')
    segment('南侧三层和塔台基座')
    f.block(15.317,-12.774,22.122,57.465,27.838,4.452,'clad')
    for a in [0,pi]:
        x=15.317*cos(a)
        g=Facade(a,13.98-12.771*cos(a))
        curtain(g,x,23.026,55.448,2.36,26,1)
        if art.mid:
            for i in range(4):g.block(x,.263,21.991+i*.615,56.633,.457,.117,'rib')
    f.block(15.319,-12.765,24.428,58.067,28.419,.324,'marble')
    place_plan('jjn-south',parts,[[0,37.63,149.357,7.427,0,6.783]],[],datum)

def west():
    f=Facade(0,0)
    segment('西侧连接楼 · 客运大厅与转角玻璃')
    f.block(0,-32.271,6.826,48.839,69.485,19.364,'concrete')
    f.block(0,-32.237,17.096,49.031,69.617,1.552,'clad')
    for a in (pi/2,-pi/2):
        g=Facade(a,24.577)
        curtain(g,-32.29*sin(a),9.224,68.253,14.079,25,6)
        for j in range(6):
            x=((j-2.5)*11.148-32.061)*sin(a)
            g.block(x,.221,8.19,.601,.714,18.816,'marble')
            if j%2==0:checker(g,x,8.342,2.284,17.399,16)
    g=Facade(pi,67.056)
    curtain(g,0,8.331,47.673,16.533,18,6)
    for x in [-21.842,-5.306,5.306,21.842]:checker(g,x,8.563,3.431,15.431,15)
    f.block(0,-32.245,18.186,49.732,70.022,.471,'rib')
    with section_at('国际厅端部曲面',0,31.974):
        shell(50.262,70.944,18.461,1.962,1.297,0,'rib',True)
    g=Facade(0,2.579)
    curtain(g,0,9.447,47.529,16.068,22,6)
    kerb(g,11.976,1.257,15.54,6,'旅客服务','sea')
    awning(g,12,7.019,23.01,4.722,7)
    segment('地面接驳 · 长条候车厅与引导廊架')
    f.block(-14.493,33.971,4.973,24.234,62.145,13.031,'ashlar')
    f.block(-14.426,33.842,11.474,24.953,62.577,.691,'clad')
    for s in [-1,1]:
        x=-14.426+12.172*s
        g=Facade(s*pi/2,x*s)
        curtain(g,33.818*s,5.357,61.847,10.501,24,5)
        for i in range(8):
            u=(7.316+7.486*i)*s
            g.block(u,.323,5.279,.648,1.052,12.719,'clad')
            if s==1 and i in [1,4,6]:kerb(g,u+2.806,-.873,4.436,2,'候车')
            if art.mid:
                g.beam((u,.472,6.284),(u,2.013,11.617),.261,'rib')
                g.beam((u,.478,1.129),(u,1.847,4.315),.157,'zinc')
        awning(g,33.79*s,4.862,62.216,3.158,8)
    g=Facade(0,65.147)
    curtain(g,-14.534,4.863,23.994,10.647,11,4)
    g.block(-14.517,.511,8.466,22.421,1.024,2.554,'navy')
    art.lettering(g,'汽车候车厅',-14.519,1.086,8.533,12.308,1.517,'opalwhite')
    for k in range(-4,5):f.block(-14.421+k*2.767,33.948,11.919,.181,62.274,.237,'zinc')
    place_plan('jjn-west',[[.007,-32.266,48.797,69.103,0,19.093],[-14.465,33.896,24.206,62.223,0,12.046]],[],[],datum)

def crown():
    segment('航站楼屋面 · 塔台核心与环形挑板')
    n=12;phase=pi/n
    lathe(0,0,[(23.64,4.046),(24.733,4.077),(24.878,3.671),(25.457,3.663),(26.983,4.917),(27.159,6.318),(27.482,6.411)],'putty',n,phase)
    lathe(0,0,[(24.592,4.217),(24.799,4.142)],'teal',n,phase)
    lathe(0,0,[(27.512,5.142),(31.151,6.319)],'dusk',n,phase)
    lathe(0,0,[(31.109,6.536),(31.714,6.64),(32.097,5.716),(32.68,3.597),(33.026,.524)],'clad',n,phase)
    lathe(0,0,[(31.244,6.676),(31.426,6.681)],'ceramic',n,phase)
    segment('外倾玻璃、分格与检修栏杆')
    for j in range(n):
        a=tau*j/n
        f=Facade(a,0)
        for k in [-1,1]:
            p=f(k*5.142*sin(phase),5.142*cos(phase)+.02,27.487)
            q=f(k*6.32*sin(phase),6.32*cos(phase)+.02,31.157)
            tube(p,q,.104,'rib',8)
        if art.mid:
            def panes(r,z):return [f(t*r*sin(phase),r*cos(phase)+.034,z) for t in [-.942,.942]]
            panel([panes(5.198,27.685),panes(6.251,30.958)],'teal2' if j%3 else 'azure')
            for z in [27.603,28.122,28.502]:f.block(0,6.083,z,3.233,.086,.083,'clad')
            for k in range(3):f.block((k-1)*1.203,6.068,27.996,.077,.088,1.128,'brushed')
            f.beam((0,3.761,25.321),(0,5.966,27.162),.233,'rib')
    if art.high:
        for j in range(6):
            a=j*pi/3
            f=Facade(a,5.521)
            f.ball(0,0,32.135,.16,.144,.178,'crimson',10,5)
            f.block(0,0,31.983,.414,.324,.167,'zinc')
    place_plan('jjn-tower',[],[[0,0,10.012,10.015,0,32.087]],[],datum)

# Bridge polylines from the same local road segments and the corresponding
# OSM jet_bridge ways. The origin of each is the point on the facade.
arcs=[
    (1336731479,[[0,0],[-17.4,-1.29],[-35.76,14.92]]),
    (1336731480,[[0,0],[-18.277,-1.32],[-35.751,11.087]]),
    (1336731481,[[0,0],[-11.726,-0.31],[-12.854,-13.359],[-28.823,-15.732],[-31.641,-3.676]]),
    (1336731482,[[0,0],[0.744,-23.998],[-17.468,-37.39],[-19.758,-35.824]]),
    (1336731483,[[0,0],[1.404,-24.562],[-10.4,-56.131]]),
    (1336731484,[[0,0],[1.12,-20.172],[-7.514,-59.365]]),
    (1336731485,[[0,0],[1.895,-21.425],[-7.633,-51.238]]),
    (1336731486,[[0,0],[0.491,-20.865],[-4.596,-42.838]]),
    (1336731487,[[0,0],[1.024,-19.197],[-4.686,-40.033]]),
    (1336731488,[[0,0],[1.395,-18.431],[-4.356,-46.077]]),
    (1336731489,[[0,0],[2.16,-26.374],[-5.396,-53.049]]),
    (1336731490,[[0,0],[0.891,-26.344],[-5.52,-39.455],[-7.914,-39.858]]),
    (1336731491,[[0,0],[1.855,-25.617],[-6.011,-44.516],[-12.026,-44.418]]),
    (1515282215,[[0,0],[1.856,-25.617],[-6.015,-44.525],[-12.026,-44.418]]),
    (1515282216,[[0,0],[1.856,-25.616],[-6.015,-44.524],[-12.026,-44.417]]),
]
ramps=[-2.61,-2.17,-2.6,-2.75,-2.57,-2.09,-1.73,-1.66,-1.74,-1.92,-1.95,-1.88,-2.68,-2.96,-2.82]

def bridge(j):
    sid,path=arcs[j]
    parts=[];heads=[];f=Facade(0,0)
    bottom=ramps[j]
    turn=2 if j==2 else 1
    apron=bottom+5.969
    lobby=8.134 if 4<=j<=7 else 7.269
    def lock(x,y,z,r,root=False):
        lathe(x,-y,[(z-.492,r),(z-.157,r+.138),(z+.022,r),(z+2.851,r),(z+3.116,r+.158),(z+3.297,r+.097)],'clad',15 if art.mid else 7)
        lathe(x,-y,[(z+.15,r+.054),(z+2.727,r+.054)],'teal',16 if art.mid else 7)
        if art.mid:
            for i in range(10):
                phi=tau*i/10
                f.line((x+r*cos(phi),y+r*sin(phi),z),(x+r*cos(phi),y+r*sin(phi),z+2.987),.09,'rib')
        if root:
            for s in [-1,1]:
                u=x+s*2.201*sin(a);v=y+s*2.201*cos(a)
                f.block(u,v,z*.5-2.264,.487,.574,z+4.024,'slab')
                parts.append([u,v,.493,.567,0,z-.334])
            Facade(a,0,0,x,-y).block(0,0,z-.679,1.623,5.173,.427,'concrete')
    lengths=[math.hypot(u-x,v-y) for (x,y),(u,v) in zip(path,path[1:])]
    total=sum(lengths[turn:])
    built=0
    segment('固定连接廊 · 玻璃格栅与转台')
    for i,((x,y),(u,v),length) in enumerate(zip(path,path[1:],lengths)):
        a=-atan2(v-y,u-x)
        g=Facade(a,0,0,x,-y)
        fixed=i<turn
        if i==turn:segment('伸缩廊 · 分节板、侧窗与导轮')
        pitch=0 if fixed else (apron-lobby)/total
        def slant(t,v,z,L,W,H,col):
            vs=[g(t+b,v+c,z+pitch*b+k) for k in [-H*.5,H*.5] for b,c in [(-L/2,W/2),(L/2,W/2),(L/2,-W/2),(-L/2,-W/2)]]
            craft.part.add(vs,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],col)
        def h(t):return lobby+pitch*(built+t)
        width=3.616 if fixed else 3.195
        heads.append([(x+u)*.5,(y+v)*.5,length,width,-a,h(length*.5)+3.012])
        if i>0:lock(x,y,h(0),width*.571,i==turn)
        elif i==0:
            g.block(-.435,0,lobby+1.267,3.929,4.358,4.489,'clad')
            g.block(.71,0,lobby+1.346,1.983,4.429,3.709,'navy')
        n=max(1,ceil(length/(2.129 if art.high else 3.581 if art.mid else 6.121)))
        for k in range(n):
            t=(k+.5)*length/n;sl=length/n
            z=h(t)
            w=width-.238*k/n if not fixed else width
            solid='brushed' if fixed else 'clad'
            slant(t,0,z+1.341,sl+.136,w-.158,2.809,'dusk' if fixed else 'putty')
            slant(t,0,z-.187,sl+.19,w+.054,.444,solid)
            slant(t,0,z+2.874,sl+.18,w+.148,.364,'rib')
            if not art.mid:continue
            for s in [-1,1]:
                slant(t,s*w*.495,z+1.488,sl-.038,.132,2.334 if fixed else 1.079,'azure' if fixed else 'teal')
                slant(t,s*w*.501,z+.244,sl+.033,.156,.287,'navy')
                g.block(t-sl/2,s*w/2,z+1.441,.108,.174,2.78,'clad')
                if art.high:
                    slant(t,s*w*.509,z+2.518,sl-.043,.174,.106,'rib')
                    slant(t,s*w*.531,z+.756,sl+.027,.077,.078,'brushed')
                    if fixed:g.beam((t-sl/2,s*w*.523,z+.289),(t+sl/2,s*w*.523,z+2.617),.091,'clad')
                    if not fixed and k%3==0:g.block(t,s*w*.541,z+.169,.577,.136,.142,'stripe')
            if art.high:slant(t,.467,z+3.114,sl-.13,.291,.174,'clad')
        if i==turn:
            t=length*.716;r,z=1.753,h(t)
            g.block(t,0,z-.663,1.389,4.177,.666,'zinc')
            for s in [-1,1]:
                g.line((t,s*r,bottom+.571),(t,s*r,z-.443),.182,'brushed',10)
                g.line((t,s*r,bottom+.302),(t,s*r,z-1.253),.29,'navy',9)
                g.block(t,s*r,bottom+.448,2.123,.731,.412,'stripe')
                for side in [-1,1]:
                    b=t+.689*side
                    g.line((b,s*r-.32,bottom+.409),(b,s*r+.32,bottom+.409),.448,'charcoal',13)
                    g.line((b,s*r-.354,bottom+.409),(b,s*r+.354,bottom+.409),.233,'rib',12)
                point=g(t,s*r,0)
                parts.append([point.x,-point.y,2.091,.692,-a,z-.364])
        if not fixed:built+=length
    segment('旋转接机舱与折叠风琴罩')
    x,v=path[-1]
    lock(x,v,apron,1.731)
    g=Facade(a,0,apron,x,-v)
    g.block(1.325,0,1.411,2.171,3.466,3.074,'clad')
    for s in [-1,1]:g.block(1.469,1.739*s,1.823,1.296,.094,.967,'teal')
    g.block(2.487,0,1.401,1.12,3.091,2.95,'dark')
    if art.mid:
        for i in range(6):
            b=2.031+i*.18
            for s in [-1,1]:g.block(b,1.55*s,1.413,.067,.137,3.049,'brushed')
            g.block(b,0,2.957,.067,3.319,.113,'brushed')
    g.block(3.069,0,1.391,.107,2.193,2.409,'dusk')
    g.block(3.085,0,.087,.106,2.619,.099,'stripe')
    place_plan('jjn-bridge'+str(j),parts,heads,[],datum)
