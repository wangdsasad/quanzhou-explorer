"""Individually fitted storeys above playable arcades. The collision survey, posts,
walkways, interactive shops and signed ground floor stay in the city renderer."""
from craft import *
from ornament import lettering
import ornament as art
def shop_palette(level):
    art.high=level==0;art.mid=level<2
    for key,color in [('lime','e3d7bf'),('plaster','d2c4ad'),('cream','ebd8b1'),('sand','bb9c75'),('crust','a19586'),('grey','837461'),('blue','325359'),('green','385f53'),('brick','a35037'),('red','96332a'),('maroon','6a3126'),('wood','673e30'),('dark','272c2c'),('opal','ffedbb'),('glasslit','8a7258'),('porcelain','719996'),('stone','b6ab95'),('terracotta','ae5035'),('tile','ce8054'),('leaves','476141'),('boxwood','789855')]:
        material(key,color,.79)
    material('bronze','9c805b',.44,.6)
    material('brass','c99d64',.38,.47)
    material('glass','3a5055',.22,.32)
    material('skyglass','658081',.21,.36)
    material('iron','333f3f',.53,.42)
def site(code):
    data=json.loads((root/'public/west.json').read_text(encoding='utf8'))
    for x,z,w,d,a,k in data['houses']:
        if k>=100 and data['fronts'][k-100]['code']==code:
            return w,d,data['fronts'][k-100]['h'],len(data['fronts'][k-100]['signs'])
    raise ValueError(code)
def casing(f,u,h,w,t,panes,warm,shade=False):
    f.block(u,.053,h,w+.141,.159,t+.154,'grey')
    f.block(u,.134,h,w,.047,t,'glasslit' if warm else 'glass')
    f.block(u,.126,h-t/2-.144,w+.381,.441,.132,'lime')
    if not art.mid:return
    for i in range(panes):
        x=u+(i+.5-panes/2)*w/panes;pane=w/panes
        f.block(x,.169,h+.285*t,pane-.071,.033,t*.345,'glasslit' if warm else 'skyglass')
        if art.high:
            for k in [-1,1]:
                f.block(x+k*pane*.451,.186,h,.044,.081,t+.01,'bronze')
                f.block(x+k*pane*.405,.189,h-.236,.021,.048,t*.591,'iron')
            f.block(x,.185,h-.168,pane-.036,.086,.063,'bronze')
            f.block(x,.188,h+.116*t,pane-.041,.091,.042,'dark')
            f.block(x+.012,.201,h-.148,.151,.081,.019,'brass')
        if i:f.block(x-pane*.5,.206,h,.084,.151,t+.05,'plaster')
    for j in [-1,1]:
        f.block(u+j*(w/2+.075),.13,h,.136,.316,t+.328,'plaster')
        f.block(u,.116,h+j*(t/2+.046),w+.237,.291,.108,'sand')
        if art.high:
            f.block(u+j*(w/2+.041),.293,h,.045,.045,t+.268,'cream')
            f.block(u,.213,h+j*(t/2-.049),w,.061,.041,'iron')
    if shade:
        f.block(u,.24,h+t/2+.177,w+.511,.651,.13,'lime')
        f.block(u,.519,h+t/2+.116,w+.43,.106,.07,'bronze')
def machine(f,x,z,w):
    f.block(x,-1.68,z+.41,w,1.13,.84,'grey')
    f.block(x,-1.68,z+.863,w+.106,1.184,.071,'crust')
    if art.high:
        for i in range(13):f.block(x,-1.099,z+.131+.05*i,w-.162,.052,.021,'lime')
        for i in range(2):
            u=x+(i-.5)*w*.49;p=f(u,-1.655,z+.921)
            tube(p-ez*.021,p+ez*.024,.445,'dark',15)
            for j in range(7):
                a=j*tau/7
                rod(p+ez*.051,p+V((.41*cos(a),.41*sin(a),.05)),.043,'grey')
def parapet(w,d,h,flat=True):
    box((0,0,h-.018),(w+.051,d+.07,.146),'grey' if flat else 'terracotta')
    if flat:
        for i in range(4):
            side,wall=(w,d) if i%2==0 else (d,w)
            f=Facade(i*pi/2,wall/2-.137)
            f.block(0,.003,h+.19,side-.258,.177,.317,'plaster')
            f.block(0,.016,h+.374,side-.181,.234,.069,'lime')
        if art.mid and w>6:
            f=Facade(pi,d/2)
            machine(f,-.198*w,h+.058,2.03)
            if w>15:machine(f,-.198*w+2.33,h+.058,2.03)
        if art.high and d>8:
            box((.157*w,1.5,h+.948),(min(3.4,w*.42),2.417,1.824),'crust')
            box((.157*w,1.5,h+1.924),(min(3.62,w*.44),2.654,.138),'plaster')
            for k in range(2):
                tube((.157*w+k*.23,1.5,h+1.944),(.157*w+k*.23,1.5,h+3.261),.032,'iron')
def shell(w,d,h,b,mat='plaster'):
    # Small per-address variation keeps coincident roof planes apart at corners.
    box((0,0,(h+b)/2),(w-.028,d-.021,h-b),mat)
    f=Facade(0,d/2)
    f.block(0,.114,b+.126,w+.011,.41,.192,'lime')
    return f
def hotel_tower(f,w,d,h):
    segment('02 · 错层竖窗与窗间壁')
    ribbon=-w*.394
    f.block(ribbon,.148,11.631,w*.169,.329,15.117,'dark')
    for i in range(4):
        sill=4.36+i*3.657
        f.block(ribbon,.347,sill,w*.177,.421,.164,'plaster')
        for j in range(3):
            u=ribbon+(j-1)*.659
            for m in range(3):
                f.block(u,.316,sill+.672+1.165*m,.604,.056,1.101,'skyglass' if (i+j+m)%3 else 'glass')
                if art.high:
                    f.block(u-.277,.367,sill+.669+1.165*m,.023,.062,1.071,'bronze')
                    f.block(u,.355,sill+.153+1.165*m,.59,.052,.025,'iron')
            if art.mid:f.block(u-.331,.357,sill+1.82,.063,.125,3.552,'bronze')
            f.block(ribbon,.377,sill+j*1.165+.1,w*.163,.074,.055,'crust')
        casing(f,w/3-.24,6.23+i*3.626,w*.302,1.96,3,i==1,False)
    for u in [-w*.488,-w*.289,w*.486]:
        f.block(u,.367,11.619,.237,1.161,15.269,'lime')
        if art.mid:
            f.block(u,.967,11.622,.108,.057,14.733,'cream')
            for k in range(4):f.block(u,.954,4.414+3.657*k,.291,.105,.059,'crust')
    segment('03 · 竖排百货大楼题字')
    f.block(-w*.098,.118,11.661,w*.361,.29,15.12,'lime')
    if art.mid:lettering(f,'泉州钟楼百货大楼',-w*.094,.292,11.64,1.52,12.964,'red',True)
    f.block(0,.347,h-.102,w+.086,1.279,.189,'lime')
    f.block(0,.462,h-.27,w+.052,1.064,.065,'brass')
    segment('04 · 铜包雨篷与门厅灯')
    width=w*.547
    f.block(0,.821,3.972,width,1.917,.162,'green')
    for y in [3.898,4.042]:f.block(0,1.798,y,width+.037,.044,.031,'brass')
    for s in [-1,1]:
        f.line((s*width*.429,.172,4.974),(s*width*.429,1.691,4.04),.026,'bronze')
        f.block(s*width*.311,.784,3.861,1.148,.481,.06,'opal')
    if art.high:
        for j in range(17):f.block(width*(j-8)/17,.79,3.866,.021,1.772,.039,'bronze')
        for s in [-1,1]:
            for k in range(9):
                f.block(s*1.805,.461,5.021+k*1.59,.052,.112,.887,'cream')
def street(name,level):
    shop_palette(level)
    code=name.split('-')[-1].upper()
    w,d,h,n=site(code)
    base=4.06 if code in ['E01','E02','E03'] else 3.79
    segment('01 · 楼体与结构带')
    f=shell(w,d,h,base)
    if code=='E02':
        hotel_tower(f,w,d,h)
        label='泉州钟楼百货大楼'
    else:label=wing_or_arcade(f,code,w,d,h,n)
    segment('屋面 · 女儿墙与附属构件')
    parapet(w,d,h,code not in addresses or addresses[code][1] in ('corner','wide','fan','sugar','tea','east','terrace','court'))
    return code+' '+label

def wing_or_arcade(f,code,w,d,h,n):
    if code not in ['E01','E03']:return arcade(f,code,w,d,h,n)
    east=code=='E03'
    count=4 if east else 3
    span=w/n
    segment('02 · 石质勒脚和窗间横带')
    for floor in range(count):
        y=6.23+floor*3.626
        f.block(0,.076,y+1.113,w,.269,.136,'crust')
        f.block(0,.137,y+1.203,w,.198,.051,'lime')
        for k in range(n):
            if k==0 and east:continue
            u=(k+.5-n/2)*span+.04
            casing(f,u,y,span*(.57 if east else .69),1.953,2,(k+floor*3)%7==2,not east)
            if art.high:
                for i in range(3):
                    f.block(u,.027,y-1.29-i*.122,span-.194,.073,.018,'crust')
            if art.mid:
                for side in [-1,1]:
                    f.block(u+side*(span*.5-.124),.085,y,.138,.23,3.339,'cream')
    segment('03 · 顶檐与排水')
    for z,b,v,m in [(h-.728,.056,.18,'grey'),(h-.566,.192,.24,'lime'),(h-.294,.342,.211,'plaster'),(h-.064,.122,.432,'cream'),(4.435,.091,.265,'sand')]:
        f.block(0,.061,z,w+.074,v*2,b,m)
    if art.mid:
        for s in [-1,1]:
            x=s*(w*.5-.218)
            f.line((x,.316,4.272),(x,.316,h-.198),.064,'bronze',9)
            for i in range(7):
                f.block(x,.256,4.384+(h-5)*i/6,.164,.288,.064,'brass')
        for j in range(round(w/.581)):
            f.block(.287+j*.581-w/2,.307,h-.447,.17,.243,.176,'lime')
    if east:wing_panel(f,w,h)
    return '钟楼百货大楼东翼' if east else '钟楼百货大楼西翼'

def wing_panel(f,w,h):
    segment('04 · 东转角通高玻璃与七栩题字')
    left=-w/2+.073
    f.block(left+1.741,.091,11.604,3.503,.326,14.841,'glass')
    for j in range(4):
        x=left+j*1.164
        f.block(x,.429,11.641,.207,1.041,14.941,'lime')
        if art.high:f.block(x,.96,11.663,.082,.038,14.467,'cream')
        if j==3:continue
        for k in range(4):
            z=6.141+k*3.641
            f.block(x+.579,.328,z,.94,.123,3.452,'skyglass' if (j+k)%3 else 'glasslit')
            if art.mid:
                for t in [-1,1]:
                    f.block(x+.579,.416,z+t*.71,1.046,.139,.056,'bronze')
    for j in range(5):
        f.block(left+1.74,.437,4.337+j*3.645,3.653,1.022,.181,'lime')
    f.block(-w*.187,0,h+.667,9.736,.243,1.375,'plaster')
    if art.mid:lettering(f,'七栩 · 钟楼',-w*.187,.136,h+.655,8.427,1.184,'maroon')

# Addresses from the game's frontage survey. Ornament and unseen elevations
# are original interpretations. No imported advertising or shop imagery.
addresses={
'N01':('旺巴蜀门面','corner','brick','green'),
'N02':('串串香门面','corner','brick','wood'),
'N03':('乐桐家茶空间','tea','brick','wood'),
'N04':('钟楼西北角骑楼','corner','brick','green'),
'N05':('中山北路露台骑楼','terrace','plaster','green'),
'N06':('西街北侧露台骑楼','terrace','brick','green'),
'N07':('西街窗罩骑楼','hood','brick','green'),
'N08':('西街铁艺阳台骑楼','balconies','brick','wood'),
'N09':('西街烘焙店','bakery','plaster','wood'),
'N10':('西街北侧院落','court','brick','dark'),
'N11':('西街北侧商廊东段','walk','brick','wood'),
'N12':('西街北侧商廊西段','walk','brick','green'),
'S00':('糖业烟酒公司钟楼商店','sugar','plaster','green'),
'S01':('钟楼商店转角铺面','corner','brick','wood'),
'S02':('安香门面','fan','brick','green'),
'S03':('钟楼扇窗骑楼','wide','brick','wood'),
'S04':('钟楼西南角骑楼','corner','brick','green'),
'S05':('西街南侧骑楼东段','arcade','brick','wood'),
'S06':('西街南侧骑楼西段','arcade','brick','green'),
'S07':('西街尖顶街屋','pointed','brick','wood'),
'S08':('西街凹阳台街屋','recess','plaster','green'),
'S09':('西街咖啡店','walk','plaster','iron'),
'S10':('西街南侧商廊中段','walk','brick','wood'),
'S11':('西街南侧商廊西段','walk','brick','dark'),
'E04':('东街南侧骑楼','east','plaster','green'),
'E05':('东街转角骑楼','east','plaster','wood'),
'E06':('中山中路东侧骑楼','east','brick','green')
}
def fanlight(f,x,z,w,height,frame,iron=True):
    steps=14 if art.high else 7
    def arc(i,v,k):
        a=i*pi/steps
        return f(x+k*w*.5*cos(a),v,z+height*k*sin(a))
    row=[arc(i,.158,1) for i in range(steps+1)]
    # The front is -Y, so a counter-clockwise fan in (u,z) faces the street.
    import craft
    craft.part.add([f(x,.158,z)]+row,[(0,j+1,j+2) for j in range(steps)],'glass')
    for j in range(steps):
        tube(arc(j,.225,1),arc(j+1,.225,1),.081,frame,5)
        if art.high:tube(arc(j,.305,.936),arc(j+1,.305,.936),.019,'sand',5)
    if art.high:
        for j in range(1,steps):
            if j%2==0:tube(f(x,.21,z),arc(j,.21,.94),.018,'brass' if iron else 'cream',5)
        f.ball(x,.256,z,.093,.062,.091,'brass')
    f.block(x,.211,z,w+.15,.211,.081,frame)
def rosace(f,x,v,z,r,m):
    f.line((x,v,z),(x,v+.056,z),r*.93,'sand',12)
    if art.high:
        for l in range(8):
            a=l*pi/4
            f.ball(x+cos(a)*r*.551,v+.069,z+sin(a)*r*.551,r*.27,.049,r*.269,m,6,3)
    f.ball(x,v+.105,z,r*.297,.075,r*.297,'cream',7,3)
def balcony(f,x,w,base,bowed,plants):
    n=14 if art.high else 6
    def curve(j):return .211+(.688*sqrt(max(0,1-((j*2/n)-1)**2)) if bowed else .604)
    def post(j):return x+w*(j/n-.5)
    for k in range(n):
        u=post(k)
        for y,t,r in [(base,0,.092),(base+.2,.012,.031),(base+.922,.021,.044)]:
            f.line((u,curve(k)+t,y),(post(k+1),curve(k+1)+t,y),r,'iron' if y>base else 'lime',6)
        f.block(u+w/(2*n),curve(k+.5)*.5,base,w/n+.003,curve(k+.5),.132,'plaster')
        if art.high:
            if k%2==0:
                f.beam((u,curve(k),base+.45),(post(k+1),curve(k+1),base+.707),.026,'bronze')
                f.beam((u,curve(k),base+.707),(post(k+1),curve(k+1),base+.45),.026,'bronze')
            else:f.ball(u,curve(k),base+.56,.055,.052,.112,'brass',5)
    for k in range(n+1):
        f.block(post(k),curve(k),base+.493,.039,.038,.907,'iron')
    for j in [0,n]:
        f.block(post(j),curve(j)*.5,base+.922,.083,curve(j),.079,'iron')
        f.beam((post(j),.114,base-.431),(post(j),curve(j)*.93,base-.051),.088,'sand')
    if plants and art.high:
        f.block(x,.496,base+.196,w*.722,.352,.23,'terracotta')
        for i in range(12):
            u=x+(i-5.5)*w*.055
            f.ball(u,.472+rng.random()*.14,base+.32+rng.random()*.169,.163,.157,.169,'leaves' if i%2 else 'boxwood',5,3)
            if i%3:f.ball(u,.681,base+.459+rng.random()*.111,.078,.076,.068,'red')
def gable_end(f,x,h,w,key):
    n=20 if art.high else 8
    def y(t):
        return h+.14+(1-abs(t))*.91 if key=='pointed' else h+.28+1.16*(1-t*t)**2+.091*cos(t*pi*3)
    for i in range(n):
        a=i*2/n-1;b=(i+1)*2/n-1
        u=x+a*w*.5;v=x+b*w*.5
        f.block((u+v)*.5,.015,(y((a+b)/2)+h)/2,w/n+.003,.311,y((a+b)/2)-h+.066,'plaster')
        f.beam((u,.111,y(a)),(v,.111,y(b)),.163,'lime')
        if art.high:f.beam((u,.194,y(a)-.187),(v,.194,y(b)-.187),.049,'sand')
    if art.mid:rosace(f,x,.203,h+.56,.284,'cream')
def tiled_roof(w,d,h):
    rise=min(d*.156,1.79)
    for side in (0,pi):
        f=Facade(side,0,h)
        def p(u,t):return f(u,(1-t)*(d/2+.266),t*rise+.103)
        panel([[p(-w/2,t),p(w/2,t)] for t in (0,1)],'terracotta')
        rod(p(-w/2,0),p(w/2,0),.119,'wood')
        if art.mid:
            count=round(w/(.24 if art.high else .512))
            for j in range(count):
                x=(j+.5-count/2)*w/count
                tube(p(x,0),p(x,1),.061,'tile' if j%4 else 'brick',5,caps=False)
                if art.high:tube(p(x,0),p(x,0)+f.n*.071,.067,'sand',7)
        for j in [-1,1]:
            u0=p(w*.5*j,0);u1=p(w*.5*j,1)
            base=u1.copy();base.z=h+.028
            import craft
            craft.part.add([u0,u1,base],[(0,2,1) if j>0 else (0,1,2)],'brick')
            tube(u0,u1,.094,'lime',6)
    tube((-w*.5-.071,0,h+rise+.097),(w*.5+.071,0,h+rise+.097),.123,'tile',8)
def arcade(f,code,w,d,h,n):
    title,style,wall,frame=addresses[code]
    span=w/n
    is_east=style=='east'
    terrace=style=='terrace'
    flat=style in ['corner','wide','fan','sugar','tea','east','terrace','court']
    for j in range(n):
        x=(j+.5-n/2)*span
        cornice='cream' if wall=='brick' else 'lime'
        segment('铺间 %02d · 窗楣与花砖'%(j+1))
        f.block(x,.031,(h+4.671)/2,span-.021,.094,h-4.671,wall)
        if wall=='brick' and art.high:
            # Long thin Minnan courses with staggered vertical joints.
            for t in range(round((h-4.849)/.146)):
                z=4.864+t*.146
                f.block(x,.085,z,span-.017,.021,.012,'sand')
                for k in range(round(span/.611)):
                    u=x-span/2+.294+(.245 if t%2 else 0)+k*.611
                    if u<x+span/2-.127:f.block(u,.083,z+.073,.014,.023,.137,'sand')
        for z,b,deep,c in [(3.911,.14,.42,'sand'),(4.02,.056,.373,cornice),(4.776,.065,.381,'sand'),(4.874,.119,.449,cornice),(h-.316,.129,.31,'sand'),(h-.189,.102,.453,'plaster'),(h-.048,.124,.594,cornice)]:
            f.block(x,.077,z,span-.006,deep,b,c)
        f.block(x,.144,4.39,span-.191,.19,.638,'plaster')
        if art.mid:
            for s in [-1,1]:
                u=x+s*(span*.5-.117)
                f.block(u,.142,(h+4)/2,.209,.247,h-4,'plaster')
                f.block(u,.221,h-.424,.243,.277,.207,cornice)
                f.block(u,.179,5.035,.265,.329,.15,cornice)
                f.block(u,.262,4.415,.132,.093,.493,'sand')
                f.block(x+s*span*.253,.253,4.392,span*.284,.087,.071,'sand')
            if style not in ('tea','sugar'):
                rosace(f,x,.272,4.408,.228,'porcelain' if terrace else 'lime')
        arched=style in ['corner','wide','fan','court','pointed'] or (is_east and j%3!=1)
        deck=terrace or style in ('recess','wide','tea') or (style in ('arcade','walk','east') and j%3==1)
        count=1 if style=='fan' else 3 if style in ('tea','sugar','wide') or (is_east and j%3==2) else 2
        ww=min(2.22 if style=='fan' else 1.431,(span-.55)/count-.246)
        height=min((h-5.56)-(.782 if arched else .342),2.427)
        bottom=5.09 if deck else 5.221
        for k in range(count):
            u=x+(k+.5-count/2)*(span-.561)/count
            casing(f,u,bottom+height/2,ww,height,4 if style=='fan' else 2,(j+k+int(code[-1]))%5==1,not arched and style!='hood')
            if arched:
                fanlight(f,u,bottom+height+.081,ww+.119,.421 if style!='fan' else .534,cornice)
            if art.mid:
                for s in [-1,1]:
                    f.block(u+s*(ww/2-.063),.269,bottom+height/2,.069,.04,height,frame)
                if style in ('hood','balconies'):
                    balcony(f,u,ww+.192,5.117,True,False)
                    if style=='hood':
                        f.ball(u,.136,bottom+height+.128,ww*.571,.604,.284,'green',12,6)
        if art.mid and deck:balcony(f,x,span-.619,5.006,False,j%2==0)
        if art.mid and ((style=='fan') or (code=='E05' and j==3) or (code=='S07' and j==1) or (code=='E06' and j==1)):
            gable_end(f,x,h,span,style if style!='east' else 'pointed')
        elif flat:
            f.block(x,0,h+.354,span-.03,.27,.728,'plaster')
            f.block(x,0,h+.712,span+.003,.389,.112,cornice)
            if art.mid:
                for k in range(8):
                    f.block(x+span*(k-3.5)/9,.142,h+.371,span*.067,.101,.293,'grey' if not terrace else 'sand')
        if art.high:
            for k in range(7):f.block(x+span*(k-3)/8,.21,h-.346,.134,.196,.16,cornice)
            f.line((x-span*.5+.053,.263,3.997),(x-span*.5+.053,.265,h-.118),.041,'bronze',8)
    if art.mid and style in ['sugar','tea']:
        text='糖业烟酒公司钟楼商店' if style=='sugar' else '乐桐家茶空间'
        width=w-1.093 if style=='sugar' else 5.716
        f.block(0,.348,4.371,width,.177,.794,'maroon' if style=='tea' else 'wood')
        lettering(f,text,0,.455,4.37,width*.931,.701,'cream')
        for s in [-1,1]:f.block(0,.46,4.364+s*.368,width,.068,.036,'brass')
    if not flat:
        segment('后坡 · 红瓦与封火山墙')
        tiled_roof(w,d,h)
    return title

def wall(level):
    art.palette(level)
    high=art.high;mid=art.mid
    for k,c in [('biscuit','fae7c2'),('slate','4c6360'),('brick','9f4233'),('rose','cc4852'),('green','788e46'),('ash','ac9586')]:
        material(k,c)
    f=Facade(0,0)
    segment('小西埕 · 红砖与花岗岩墙基')
    f.block(0,0,1.939,9,.4,4.022,'wall')
    f.block(0,0,.198,9.05,.477,.472,'grey')
    if high:
        rng=random.Random(2043)
        for j in range(14):
            f.block((j-6.5)*.64,.239,.215,.633,.045,.341,rng.choice(['ash','stone','grey']))
        for j in range(28):
            for i in range(30):
                x=(i-14.5)*.294+(j%2-.5)*.145;z=.503+j*.122
                if abs(x)<3.15 and .447<z<3.675:continue
                if rng.random()<.43:f.block(x,.2,z,.284,.013,.111,rng.choice(['brick','roof','cinnabar']))
    f.block(0,.216,2.07,6.31,.063,3.23,'cream')
    f.block(0,.249,2.07,6.21,.024,3.129,'biscuit')
    if mid:
        segment('泉州 · 一生至少来一次')
        lettering(f,'泉州',-.065,.269,2.466,3.313,1.623,'cinnabar')
        lettering(f,'一生至少来一次',0,.269,1.118,3.85,.494,'ink')
        f.block(1.705,.267,1.962,.283,.018,.283,'red')
        lettering(f,'泉',1.705,.279,1.962,.25,.25,'cream')
        for j in [-1,1]:
            f.block(0,.263,2.07+j*1.49,6.061,.008,.019,'timber')
            f.block(3.027*j,.263,2.07,.019,.008,2.99,'timber')
    segment('青瓦覆顶 · 滴水')
    for w,h,z,m in [(.62,.109,3.906,'stone'),(.837,.166,4.032,'slate'),(1.04,.081,4.164,'jade')]:
        f.block(0,0,z,9+w*.45,w,h,m)
    f.line((-4.772,0,4.39),(4.772,0,4.39),.105,'slate',10)
    for j in [-1,1]:
        panel([[f(i*4.7,j*v,z) for i in [-1,1]] for v,z in [(.55,4.166),(.26,4.24),(0,4.386)]],'slate',j<0)
        if mid:
            for i in range(-25,26):
                x=i*.184
                f.line((x,j*.573,4.17),(x,j*.219,4.272),.069,'slate',8 if high else 5)
                f.line((x,j*.223,4.272),(x,0,4.39),.069,'slate')
                if high:
                    f.line((x,j*.554,4.171),(x,j*.591,4.171),.077,'jade',12)
                    f.ball(x,j*.598,4.171,.032,.014,.032,'cream')
        f.block(j*3.98,.245,2.13,.266,.218,3.762,'wood')
        f.block(j*3.98,.288,.294,.55,.534,.636,'stone')
        if mid:
            segment(('东' if j==1 else '西')+' · 灯笼与盆景')
            f.block(j*3.98,.54,3.859,.139,.735,.139,'timber')
            f.beam((j*3.98,.228,3.372),(j*3.98,.789,3.881),.079,'wood')
            art.lantern(Facade(0,.748),j*3.965,3.831,1.107)
            for i in range(4):
                x=j*(2.13+.477*i);y=-.83-.092*sin(i*1.8)
                lathe(x,y,[(0,.127),(.045,.16),(.274,.221),(.329,.222),(.334,.24),(.374,.24)],'roof' if i%2==0 else 'jade',14)
                lathe(x,y,[(.277,.223),(.31,.224)],'cream',14)
                for t in range(7 if high else 3):
                    a=t*2.4+i
                    top=.56+.17*i+.158*sin(t*3.75)
                    tip=V((x+.169*cos(a),y+.188*sin(a),top))
                    tube((x,y,.35),tip,.014,'olive',4,.008)
                    for k in range(4 if high else 1):
                        b=a+k*2.39
                        bud=tip+V((.082*cos(b),.076*sin(b),-.074*k))
                        oval(bud,(.127,.064,.054),'olive' if k%2 else 'green',6,3,b)
                    if high and t%2==0:
                        for q in range(4):
                            oval(tip+V((.031*cos(q*pi/2),.031*sin(q*pi/2),.077)),(.057,.049,.043),'rose',6,3)
    return '小西埕题字墙'
