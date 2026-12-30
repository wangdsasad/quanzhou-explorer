"""Chongwu. Gate axes and outer defences follow OpenStreetMap ways
837879529 and 1217923382–84. Openings are cut for the game's existing lanes."""
from craft import *
import ornament as art
from ornament import lettering,bracket,lattice,column
from halls import gable
survey=json.loads(Path(__file__).with_name('chongwu.json').read_text(encoding='utf8'))
nodes=survey['ways']['837879529']['points']
main={'east':('东门',29,30,None,1217923382),'north':('北门',35,37,36,1217923383),
      'west':('西门',46,48,47,1217923384),'south':('南门',12,14,13,None)}
stone=['warm','dust','stone','slab','slate','warm','sunbleached','grey']
def decorate():
    for k,c in [('slate','8e8980'),('dust','9b9486'),('slab','b5b0a7'),('warm','afa393'),('sunbleached','c6bdae'),('mortar','776f63'),('shadow','56514b'),('lichen','737556'),('cloud','d1c4a9'),('ash','8d8677'),('greyTile','484e4b')]:
        material(k,c)
def fort(name,level):
    global layout,high,mid
    art.palette(level);decorate()
    high=art.high;mid=art.mid
    layout={'segments':[],'lintels':[]}
    ident=name[8:]
    if ident in main:label=gate(ident)
    else:label=curtain(ident)
    if high:
        (out/(name+'-placement.json')).write_text(json.dumps(layout,ensure_ascii=False),encoding='utf8')
    return '崇武古城'+label

def position(key,u,v,w,d,a,h):
    layout[key].append([round(t,4) for t in (u,v,w,d,a,h)])
def stone_run(f,w,d,h,inner=False,full=True):
    if not mid:return
    rows=round(h/(.345 if high and full else .558 if high else .857))
    t=h/rows
    for row in range(rows):
        start=-w/2
        while start<w/2-.079:
            header=(int(start*4+.36)+row)%4==0
            length=rng.uniform(.453,.698) if header else rng.uniform(.946,1.793)
            if inner:length*=.788
            if not high:length*=1.769
            if start+length+.387>w/2:length=w/2-start
            x=start+length*.5
            f.block(x,d+.023,(row+.5)*t-.014,length-.019,.094+rng.random()*.076,t-.021,rng.choice(stone))
            if high and full and rng.random()<.225:
                f.ball(x+.128,d+.077,(row+.614)*t,.104,.037,.038,'lichen' if row<4 else 'dust',5,2)
            start+=length
def crenel(f,w,d,h,parapet=True):
    f.block(0,0,h-.085,w+.053,d+.124,.189,'slab')
    if not parapet:return
    f.block(0,d*.5-.157,h+.227,w+.073,.524,.566,'stone')
    count=max(1,round(w/1.984))
    for i in range(count):
        x=w*((i+.5)/count-.5)
        if not mid:
            f.block(x,d*.5-.152,h+.823,1.131,.501,.953,'stone')
            continue
        f.block(x,d*.5-.163,h+.569,1.153,.548,.207,'warm')
        for j in [-1,1]:
            f.block(x+j*.342,d*.5-.151,h+.839,.462,.549,.417,'stone')
        f.block(x,d*.5-.159,h+1.122,1.156,.552,.183,'warm')
        f.block(x,d*.5-.145,h+1.233,1.232,.608,.107,'sunbleached')
        if high:
            f.block(x,d*.5+.129,h+.633,.303,.178,.073,'slab')
            f.block(x,d*.5+.136,h+1.078,.332,.174,.071,'slab')
    f.block(0,-d*.5+.072,h+.193,w,.258,.403,'ash')
    if high:
        n=max(1,round(w/.918))
        for i in range(n):
            x=w*((i+.5)/n-.5)
            f.block(x,0,h+.029,w/n-.018,d-.731,.044,rng.choice(stone))
def bastion(label,x,z,w,d,a=0,h=5.122,merlons=True,full=True):
    segment(label)
    position('segments',x,z,w,d,a,h+1.221 if merlons else h)
    f=Facade(a,0,0,x,-z)
    f.block(0,0,h*.486-.111,w+.021,d,h*1.029+.225,'mortar' if mid else 'stone')
    f.block(0,0,.121,w+.071,d+.21,.462,'dust')
    for k in [0,pi]:
        stone_run(Facade(a+k,0,0,x,-z),w,d/2,h,k>0,full)
    if full and high:
        for side in [-1,1]:stone_run(Facade(a+side*pi/2,0,0,x,-z),d,w/2,h,True,False)
    crenel(f,w,d,h,merlons)
def vault(label,x,z,r,d,h,spring,a=0,tablet=None):
    segment(label)
    position('lintels',x,z,2*r,d,a,h)
    f=Facade(a,0,0,x,-z)
    steps=32 if high else 16 if mid else 8
    def row(v,radius):
        return [f(-radius*cos(i*pi/steps),v,spring+radius*sin(i*pi/steps)) for i in range(steps+1)]
    # Soffit and trapezoidal keystones. No geometry crosses the road below spring.
    panel([row(d*.5,r),row(-d*.5,r)],'dust',True)
    for j in [-1,1]:
        p=row(j*d*.5,r)
        panel([p,[f(-r*cos(i*pi/steps),j*d*.5,h) for i in range(steps+1)]],'slate',j<0)
        if not mid:continue
        for i in range(steps):
            def pt(t,k):
                ang=pi*t/steps
                return f(-k*cos(ang),j*(d*.5+.147),spring+k*sin(ang))
            t=r+.381 if i not in [steps//2-1,steps//2] else r+.491
            panel([[pt(i+.017,r-.013),pt(i+.983,r-.013)],[pt(i+.019,t),pt(i+.981,t)]],rng.choice(['stone','slab','sunbleached','warm']),j<0)
        for k in [-1,1]:
            f.block(k*(r+.174),j*(d*.5+.114),spring/2,.354,.133,spring,'slab')
            f.block(k*r,j*(d*.5+.132),spring,.607,.249,.169,'sunbleached')
    if high:
        for i in range(0,steps,2):tube(row(-d*.5,r-.017)[i],row(d*.5,r-.017)[i],.014,'shadow',4)
        for v in [-.33,-.167,0,.167,.33]:
            p=row(d*v,r-.013)
            for a1,b1 in zip(p,p[1:]):tube(a1,b1,.018,'mortar',4,caps=False)
    # The entry name is an interpretive label, without a fabricated historical inscription.
    if tablet and mid:
        f.block(0,d*.5+.151,h-.124,2.108,.236,.693,'sunbleached')
        lettering(f,tablet,0,d*.5+.284,h-.125,1.397,.482,'ink')
    f.block(0,0,h+.024,2*r+.023,d+.121,.224,'stone')

def gate(key):
    label,i,j,k,way=main[key]
    x1,z1=nodes[i];x2,z2=nodes[j];a=atan2(z2-z1,x2-x1)
    x,z=nodes[k] if k is not None else ((x1+x2)/2,(z1+z2)/2)
    r=3.063 if key=='east' else 2.183
    d=4.508;h=5.852 if key=='east' else 5.408
    outer=10.047 if key=='west' else 9.31
    for m in [-1,1]:
        bastion(label+('左' if m<0 else '右')+' · 梯形石台',m*(outer+r)/2,0,outer-r,d,0,h,True)
    vault(label+' · 券洞',0,0,r,d,h,2.313 if key=='east' else 2.483,0,label)
    if way:
        points=survey['ways'][str(way)]['points']
        local=[((u-x)*cos(a)+(v-z)*sin(a),(v-z)*cos(a)-(u-x)*sin(a)) for u,v in points]
        if key=='east':
            runs=[local[:3]+[(2.471,12.767)],[(-2.471,13.091)]+local[3:]]
            vault('月城 · 外券洞',0,12.927,2.471,2.984,5.129,2.063,-.064)
        elif key=='north':
            runs=[[local[0],(6.88,5.397)],[(6.765,10.012)]+local[2:]]
            vault('月城 · 东向外门',6.812,7.704,2.314,2.974,4.996,2.072,pi/2)
        else:
            runs=[local[:5]+[(9.754,9.258)],[(9.571,4.112),local[-1]]]
            vault('月城 · 侧门',9.671,6.683,2.584,2.974,5.17,2.041,pi/2)
        for q,run in enumerate(runs):
            for i,((u,v),(s,t)) in enumerate(zip(run,run[1:])):
                bastion('月城 · 第'+str(q+1)+'段'+str(i+1),(u+s)*.5,(v+t)*.5,math.hypot(s-u,t-v)+.404,2.853,atan2(t-v,s-u),4.901,True)
    else:
        bastion('南门 · 临海侧照壁',-5.891,3.472,4.952,.741,0,2.507,False)
    with section_at(label+' · 门楼木构架',0,0,h+.154):
        box((0,0,.192),(10.433,4.18,.431),'dust')
        box((0,0,1.625),(8.331,3.121,2.469),'wall')
        for a in [0,pi]:
            f=Facade(a,1.634)
            f.block(0,.054,2.812,9.658,.381,.332,'wood')
            for t in [-4.117,-1.413,1.413,4.117]:
                column(f(t,.17,.416),2.447,.139,False)
                if mid:bracket(f,t,2.743,.694)
            if mid:
                for t in [-2.768,0,2.768]:lattice(f,t,1.53,2.261,2.061,4)
        gable(10.262,5.84,3.316,1.748,.348,False)
        for p in sections.values():
            p.paint[:]=[{'roof':'greyTile','tile':'slate','ridge':'dust','jade':'ash','yellow':'stone'}.get(m,m) for m in p.paint]
    return label+('与月城' if way else '与照壁')

def curtain(ident):
    plan=json.loads(Path(__file__).with_name('chongwu-plan.json').read_text(encoding='utf8'))
    section=plan['groups'][ident]
    label='城垣'+ident[4:]+'段'
    for i,(x,z,w,a) in enumerate(section['segments']):
        # The wall line crosses existing houses and mapped lanes in places.
        # Only draw the clipped pieces and leave space for those features.
        bastion('第'+str(i+1)+'折 · 石垣与箭窗',x,z,w+.225,4.442,a,5.024,True,False)
        if high:
            f=Facade(a,0,0,x,-z)
            n=max(1,round(w/2.47))
            for t in range(n):
                u=w*((t+.5)/n-.5)
                f.block(u,2.274,.169,w/n-.041,.222,.401,rng.choice(['ash','mortar','slate']))
                f.block(u,-2.276,.551,w/n-.024,.187,.661,rng.choice(['dust','ash','warm']))
                if t%4==1:
                    f.block(u,2.319,.864,.381,.124,.291,'shadow')
                    f.block(u,2.359,1.019,.621,.214,.113,'stone')
                if t%3:
                    for k in range(4):
                        f.ball(u+k*.121,2.329,.481+rng.random()*.218,.093,.059,.064,'lichen',6,3)
    return label
