"""Two station exteriors scaled to the existing railway and forecourts."""
from craft import *
import craft
import ornament as art
from oldtown import colours

def railway(name,level):
    colours(level)
    for k,c,r,m in [('putty','e6ddca',.77,.025),('zinc','7d898f',.383,.391),('rib','b7bebf',.354,.329),('clad','dddeda',.507,.086),('ashlar','a39e96',.71,.037),('brushed','738281',.316,.454),('dusk','324653',.263,.32),('azure','54747b',.247,.39),('teal','48676f',.221,.372),('ceramic','c85842',.51,.069),('brickwork','a34232',.745,.026),('rooflight','8babb1',.31,.318),('crimson','d42016',.434,.228),('opalwhite','ffeaca',.565,.098)]:
        material(k,c,r,m,stone=('干挂石材',c,397,.137) if k=='ashlar' and art.high else None)
    if name.startswith(('quanzhounan-','quanzhoudong-','quangang-')):
        for key,c in [('limestone','eae6d9'),('burnt','ac4635'),('sand','b69c87'),('marble','e7e6df'),('azure2','4281a0'),('navy','195482'),('gravel','716e6a'),('slab','aba69a'),('shadow','393f40'),('steel','9da5a6'),('yellowline','e4b842'),('eave','7e4134'),('darkred','813322')]:
            material(key,c,.761 if key!='steel' else .491)
        if name.startswith('quanzhoudong-'):
            from eaststation import eastern
            return eastern(name[13:])
        if name.startswith('quangang-'):
            from portstation import port
            return port(name[9:])
        key=name[12:]
        if key=='hall':southstation();return '福厦高铁泉州南站站房'
        if key=='deck':railbed();return '泉州南站站场与七线'
        j=int(key[-1]);shelter(j);return '泉州南站第'+str(j)+'站台雨棚'
    if name=='quanzhou-station':quanzhou();return '泉州站站房'
    if name=='jinjiang-station':jinjiang();return '晋江站站房'
    if name=='jinjiang-platform':platform();return '晋江站站台雨棚'

def curtain(f,x,z,w,h,n,m):
    f.block(x,.004,z,w,.146,h,'teal')
    if not art.mid:return
    for i in range(n):
        u=x+w*((i+.5)/n-.5)
        if art.high:
            for j in range(m):
                f.block(u,.083,z+h*((j+.5)/m-.5),w/n-.044,.051,h/m-.052,rng.choice(['dusk','teal','azure','azure','teal','rooflight']))
        if art.high or i%2==0:f.block(u-w/(2*n),.142,z,.074,.216,h,'rib')
    for j in range(m+1):f.block(x,.158,z+h*(j/m-.5),w,.175,.091,'brushed')
    if art.high:
        for i in range(n//3):
            u=x-w*.5+w*(3*i+1.5)/n
            f.block(u,.228,z,.079,.142,h,'clad')
            for j in range(4):
                f.block(u,.278,z+h*((j+.5)/4-.5),.093,.101,.232,'iron')

def portals(f,x,w,base,num):
    f.block(x,.206,base+1.919,w,.268,3.739,'dusk')
    for k in range(num):
        u=x+w*((k+.5)/num-.5);d=w/num
        f.block(u,.373,base+1.61,d-.153,.109,3.156,'azure')
        if art.mid:
            for j in [-1,1]:
                f.block(u+j*d*.484,.466,base+1.691,.088,.139,3.343,'rib')
                f.block(u+j*d*.218,.451,base+1.326,d*.422,.069,.115,'clad')
                if art.high:
                    f.block(u+j*.126,.544,base+1.219,.044,.119,.828,'brushed')
                    f.block(u+j*d*.417,.517,base+2.871,.126,.067,.083,'opalwhite')
            f.block(u,.431,base+3.264,d,.139,.084,'brushed')
            f.block(u,.491,base+.211,d,.079,.112,'rib')
    f.block(x,.518,base+3.822,w+.919,.74,.162,'clad')

def quanzhou():
    segment('站房 · 红墙与基座')
    box((0,0,3.271),(153.622,33.714,6.616),'ashlar')
    box((0,.701,14.544),(151.774,31.996,16.248),'brickwork')
    box((0,-.52,6.509),(155.042,35.15,.586),'clad')
    box((0,0,22.871),(152.837,33.41,.585),'zinc')
    for s in [-1,1]:
        segment(('东' if s>0 else '西')+'端 · 条形玻璃与遮阳板')
        f=Facade(s*pi*.5,75.938)
        for z in [8.75,13.692,18.783]:curtain(f,0,z,28.823,2.79,16,2)
        for z in [10.447,15.409,20.449]:
            f.block(0,.673,z,31.97,1.423,.183,'clad')
            if art.mid:
                for k in range(7):f.block(0,.212+k*.172,z+.24,31.854,.096,.178,'zinc')
        for u in [-14.893,14.893]:f.block(u,.556,13.765,.908,1.173,18.597,'clad')
    segment('候车厅 · 玻璃幕墙与柱列')
    f=Facade(0,15.376)
    for k in range(7):
        x=(k-3)*17.743
        curtain(f,x,15.775,16.311,12.121,11,6)
        if art.high:
            for j in range(4):
                f.block(x,.349,10.389+j*3.488,16.143,.536,.09,'zinc')
                f.block(x,.619,10.371+j*3.488,16.091,.038,.039,'opalwhite')
    for j in range(9):
        x=(j-4)*17.499
        f.block(x,1.143,14.678,.898,2.274,16.39,'clad')
        f.block(x,1.329,7.447,1.529,2.167,1.626,'pale')
        if art.mid:
            for s in [-1,1]:
                f.beam((x,1.42,19.984),(x+s*1.917,1.498,23.124),.355,'clad')
                f.block(x+s*.322,2.283,14.913,.052,.069,13.667,'rib')
            if art.high:
                for k in range(26):f.block(x,2.292,7.651+.58*k,.903,.033,.027,'ashlar')
        f.block(x,1.226,3.214,1.422,1.583,6.412,'putty')
    f=Facade(0,16.927)
    for j in range(7):curtain(f,(j-3)*19.651,3.353,17.691,4.348,10,3)
    for j in [-1,0,1]:portals(f,j*39.251,15.443,0,7)
    for x in [-39.783,39.783]:
        f.block(x,4.181,4.628,22.247,7.429,.383,'zinc')
        f.block(x,4.184,4.827,22.663,7.645,.13,'rib')
        for s in [-1,1]:f.block(x+s*9.681,6.995,2.316,.308,.373,4.621,'ashlar')
        if art.mid:
            for j in range(15):f.block(x+(j-7)*1.437,4.225,4.416,.172,7.214,.141,'clad')
    f=Facade(pi,16.849)
    for j in range(9):
        u=(j-4)*16.519
        for z in [3.363,11.762,17.826]:curtain(f,u,z,14.985,3.349,7,2)
        f.block(u-7.953,.126,11.462,.374,.626,22.882,'clad')
    segment('大跨度曲檐 · 金属收边与屋脊')
    def pt(t,v):
        x=t*81.786
        return V((x,v*19.714,23.948+2.664*t**6+.614*(1-v*v)+.35*cos(2.87*pi*t)))
    n=96 if art.high else 48 if art.mid else 16
    m=14 if art.high else 6 if art.mid else 3
    rows=[[pt(i*2/n-1,k*2/m-1) for i in range(n+1)] for k in range(m+1)]
    low=[[p-ez*.839 for p in row] for row in rows]
    panel(rows,'zinc');panel(low,'rib',True)
    for j in [0,-1]:
        panel([low[j],rows[j]],'clad',bool(j))
        panel([[r[j] for r in low],[r[j] for r in rows]],'rib',j==0)
        if art.mid:
            for a,b in zip(low[j],low[j][1:]):tube(a,b,.113,'zinc',6,caps=False)
    if art.mid:
        count=184 if art.high else 38
        for i in range(count):
            u=2*(i+.5)/count-1
            for k in range(m):
                a=pt(u,k*2/m-1);b=pt(u,(k+1)*2/m-1)
                tube(a,b,.066,'rib',5,caps=False)
            if art.high:
                rod(pt(u,-1)-ez*.91,pt(u,-.664)-ez*.91,.124,'zinc')
        for s in [-1,1]:
            for j in range(26):
                u=s*(.136+j*.029)
                p=pt(u,.014)
                box(p,(3.668,7.116,.313),'rooflight')
                if art.high:
                    for k in range(5):box(p+ey*(k-2)*1.452+ez*.201,(3.674,.031,.108),'rib')
    segment('站名与支架')
    f=Facade(0,18.052)
    if art.mid:
        for x in [-9.616,0,9.616]:
            for s in [-1,1]:
                f.block(x+s*1.582,0,26.784,.174,.152,5.693,'zinc')
                f.beam((x+s*1.582,0,29.314),(x+s*1.582,-3.899,25.19),.167,'zinc')
        art.lettering(f,'泉州站',0,.158,27.881,28.843,5.814,'crimson')

def jinjiang():
    segment('内坑 · 花岗岩基座与站厅')
    box((0,0,4.685),(41.785,7.908,7.947),'ashlar')
    box((0,0,.991),(42.188,8.145,.573),'pale')
    box((0,0,8.197),(42.913,8.752,.423),'clad')
    for j in range(3):
        x=(j-1)*14.053
        mid=j==1
        w=7.588 if mid else 7.012
        h=8.933 if mid else 8.309
        rise=3.281 if mid else 2.287
        segment(('中央' if mid else '西侧' if not j else '东侧')+'弧窗 · 三段坡顶')
        for direction in [0,pi]:
            f=Facade(direction,3.997,0,x)
            f.block(0,.016,4.497,12.92,.187,7.331,'dusk')
            curtain(f,0,3.568,w*1.693,5.513,8,4)
            if not direction:portals(f,0,9.338,.774,4)
            for s in [-1,1]:
                f.block(s*6.274,.184,4.614,.664,.652,7.693,'ashlar')
                f.block(s*6.274,.211,1.151,.791,.904,.917,'concrete' if 'concrete' in mats else 'pale')
            arc=24 if art.high else 12 if art.mid else 6
            def point(i,dy):
                t=2*i/arc-1
                return f(5.944*t,.267,6.229+(2.107 if mid else 1.618)*sqrt(max(0,1-t*t))+dy)
            for k in range(arc):
                u=point(k,0);v=point(k+1,0)
                a=u.copy();b=v.copy();a.z=b.z=6.123
                craft.part.add([a,b,v,u],[(0,1,2,3)],'teal' if k%3 else 'azure')
                if art.mid:
                    tube(u,v,.092,'clad',6)
                    rod(a,u,.063,'rib')
                    if art.high:
                        for t in [.286,.663]:rod(a.lerp(u,t),b.lerp(v,t),.036,'rib')
            craft.part.add([f(-w,.362,h-.47),f(w,.362,h-.47),f(0,.362,h+rise-.177)],[(0,1,2)],'teal')
            for s in [-1,1]:
                f.beam((s*w,.532,h-.091),(0,.532,h+rise-.082),.361,'clad')
                if art.mid:
                    for q in range(10):
                        u=(q+.5)/10
                        f.block(s*w*u,.459,h-.286+.423*rise*(1-u),.076,.141,rise*(1-u),'rib')
        for s in [-1,1]:
            p=[(0,-6.651,h+rise),(s*w,-6.651,h),(s*w,6.243,h),(0,6.243,h+rise)]
            low=[V(q)-ez*.281 for q in p]
            faces=[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3)]
            craft.part.add([V(q)+ex*x for q in p+low],faces if s>0 else [tuple(reversed(a)) for a in faces],'ceramic')
            if art.mid:
                n=58 if art.high else 18
                for k in range(n):
                    y=-6.611+(k+.5)*12.811/n
                    tube((x,y,h+rise),(x+s*w,y,h),.074,'tile',6,caps=False)
                for k in range(11):
                    t=(k+.5)/11
                    rod((x+s*t*w,-6.632,h+rise*(1-t)-.37),(x+s*t*w,6.233,h+rise*(1-t)-.37),.114,'zinc')
                tube((x+s*w,-6.721,h-.283),(x,-6.721,h+rise-.258),.163,'clad',6)
        tube((x,-6.719,h+rise+.029),(x,6.37,h+rise+.029),.171,'ceramic',9)
    segment('通长雨棚 · 镂空斜梁与格构')
    f=Facade(0,4.751)
    f.block(0,1.103,4.718,44.519,3.562,.261,'rib')
    f.block(0,2.889,4.699,44.608,.197,.396,'clad')
    for x in [-20.763,-6.959,6.959,20.763]:
        f.block(x,.871,3.073,.672,.683,4.682,'ashlar')
        for j in [-1,1]:
            f.beam((x+.228*j,.985,4.711),(x+1.952*j,1.582,8.28),.178,'clad')
            if art.mid:
                f.beam((x+.153*j,.877,4.696),(x+1.796*j,1.019,8.268),.133,'rib')
                for k in range(9):
                    u=x+j*(.171+k*.197)
                    f.beam((u,.911,4.869+k*.383),(u+j*.211,1.046+k*.064,5.171+k*.383),.075,'clad')
        if art.high:
            for k in range(12):f.block(x,1.222,1.003+k*.301,.652,.023,.029,'grey')
    if art.mid:
        for j in range(43):
            x=j-21
            f.block(x,1.024,4.511,.068,3.363,.158,'zinc')
            if art.high:f.block(x,1.054,4.416,.114,1.747,.038,'opalwhite')
        f=Facade(0,5.377)
        for x in [-4.019,0,4.019]:
            f.block(x,.117,12.339,.081,.083,2.94,'iron')
            f.beam((x,.117,13.413),(x,-1.846,11.037),.083,'iron')
        f.block(0,.159,11.333,12.411,.119,.136,'iron')
        art.lettering(f,'晋江站',0,.267,12.687,12.872,2.847,'crimson')

def platform():
    segment('站台 · 避开双线轨面的支柱与斜撑')
    for u in [-29.873,-20.013,-10.121,0,10.121,20.013,29.873]:
        for v in [-2.245,5.367]:
            f=Facade(0,v)
            f.block(u,0,.394,.788,.779,.821,'ashlar')
            f.block(u,0,3.374,.436,.436,6.351,'clad')
            f.block(u,0,6.513,.732,.722,.333,'zinc')
            for j in [-1,1]:
                f.beam((u,0,4.362),(u+1.971*j,0,6.479),.251,'rib')
                f.beam((u,0,4.762),(u,1.967*j,6.519),.217,'rib')
                if art.high:
                    f.block(u+.21*j,0,3.427,.053,.195,4.938,'rib')
                    for k in range(5):f.block(u+.24*j,.114,2.71+k*.364,.116,.083,.096,'iron')
        box((u,0,6.637),(.443,14.21,.295),'zinc')
        if art.mid:
            for j in range(12):
                a=-7.116+j*1.175
                rod((u,a,6.802),(u,a+1.151,7.432),.098,'rib')
                rod((u,a+1.151,7.432),(u,a+1.151,6.871),.079,'rib')
    segment('双层纵桁架与玻璃采光带')
    for k in range(9):
        y=-7.181+1.792*k
        box((0,y,7.043),(64.068,1.814,.158),'rooflight' if k in (2,5) else 'rib')
        box((0,y-.842,6.948),(64.09,.144,.251),'zinc')
        if art.mid:
            for j in range(48):
                x=(j-23.5)*1.331
                box((x,y,7.149),(.073,1.798,.091),'clad')
                if art.high:
                    for m in range(5):
                        box((x+(m-2)*.254,y,7.14),(.041,1.763,.056),'zinc')
    for s in [-1,1]:
        f=Facade(pi*.5*s,31.967)
        f.block(0,0,6.898,16.073,.233,.647,'clad')
        f=Facade(0 if s==1 else pi,8.037)
        f.block(0,0,6.934,64.111,.223,.653,'clad')
        f.block(0,.12,6.819,64.131,.119,.127,'teal')
    if art.mid:
        segment('站台灯具、排水管与站名牌')
        for v in [-2.41,5.354]:
            f=Facade(0,v)
            for j in range(21):
                x=(j-10)*2.91
                f.block(x,0,6.703,1.412,.189,.212,'zinc')
                f.block(x,0,6.571,1.362,.172,.054,'opalwhite')
            for j in [-1,0,1]:
                x=15.038*j+4.292
                f.block(x,0,5.263,4.228,.148,1.138,'blue')
                for s in [-1,1]:f.block(x+s*1.43,0,6.218,.046,.072,.984,'iron')
                if art.high:art.lettering(f,'晋江站',x,.104,5.291,3.261,.803,'ivory')
        for x in [-30.332,30.332]:
            tube((x,2.269,.211),(x,2.269,6.873),.076,'grey',8)

# The front faces the passenger loop. The historic game terrain is retained;
# the station canopy and tracks sample a common reference above the hillside.
qzn_origin=[-651.73,19418.07]
grade=23.26

def spar(f,x,z,w,h,k):
    f.block(x,0,z,w,1.223,h,'clad')
    f.block(x,.637,z,w-.396,.156,h-.468,'brickwork')
    if not art.mid:return
    for i in range(k):
        u=z+(i+.5-k*.5)*(h-.738)/k
        f.block(x,.759,u,w-.391,.126,.117,'ceramic')
        if art.high:
            n=4
            for j in range(n):
                a=x+((j+.5)/n-.5)*(w-.488)
                m='putty' if (3*i+5*j)%11 in [1,2] else 'burnt' if j%3 else 'ceramic'
                f.block(a,.855,u,(w-.488)/n-.048,.061,(h-.738)/k-.054,m)

def swallow(w,d,h,rise,curl,metal=True):
    segment('双坡曲面与上挑燕尾形屋脊')
    def surface(x,y,drop=0):
        u=abs(x/(w*.5));t=abs(y/(d*.5))
        return V((x,y,h+rise*(1-t)**1.354+curl*u**4.9*(1-.324*t)-drop))
    m=64 if art.high else 36 if art.mid else 18
    n=22 if art.high else 12 if art.mid else 6
    grid=[[surface(w*(i/m-.5),d*(j/n-.5)) for i in range(m+1)] for j in range(n+1)]
    panel(grid,'rib' if metal else 'brickwork')
    panel([[p-ez*1.011 for p in row] for row in grid],'putty',True)
    for s in [-1,1]:
        ends=grid[0 if s<0 else -1]
        panel([[a-ez*1.02 for a in ends],ends],'clad',s>0)
        for i in range(m):
            a,b=ends[i:i+2]
            rod(a+ez*.197,b+ez*.197,.424,'brickwork')
            if art.mid:
                rod(a-ez*.854,b-ez*.854,.219,'eave')
                rod(a-ez*.218,b-ez*.218,.111,'ceramic')
        chain=[row[0 if s<0 else -1] for row in grid]
        for a,b in zip(chain,chain[1:]):
            tube(a,b,.473,'brickwork',8)
            panel([[V((p.x,p.y,h-1.583)),p] for p in [a,b]],'limestone',s>0)
    for i in range(m):
        x=w*(i/m-.5);q=x+w/m
        a,b=surface(x,0),surface(q,0)
        rod(a,b,.497,'clad')
        rod(a+ez*.292,b+ez*.292,.354,'ceramic')
    if not art.mid:return
    for j in range(79 if art.high else 23):
        x=w*(j/(78 if art.high else 22)-.5)
        for k in range(n):
            p=surface(x,d*(k/n-.5))
            q=surface(x,d*((k+1)/n-.5))
            tube(p+ez*.077,q+ez*.077,.074,'clad',5,caps=False)
            if art.high and j%4==0:
                rod(p-ez*1.216,q-ez*1.216,.239,'zinc')
                rod(p-ez*1.211,q-ez*2.209,.113,'rib')
                rod(q-ez*2.209,p-ez*2.209,.177,'clad')
    if art.high:
        for i in [-3,-2,-1,1,2,3]:
            x=i*w*.111
            for j in [-1,1]:
                for k in range(3):
                    y=j*d*(.109+k*.093)
                    panel([[surface(u,v)+ez*.157 for u in [x-1.277,x+1.277]] for v in [y-2.673,y+2.673]],'rooflight')
                    for t in [-1,1]:
                        tube(surface(x+t*1.286,y-2.683)+ez*.162,surface(x+t*1.286,y+2.683)+ez*.162,.116,'zinc',6)

def southstation():
    f=Facade(0,0)
    segment('永和 · 站房基座与线侧下式候车楼')
    f.block(0,0,-.192,226.315,82.236,7.201,'ashlar')
    f.block(0,-2.183,12.416,225.448,77.127,26.101,'clad')
    f.block(0,0,3.502,226.093,82.453,.744,'putty')
    f.block(0,-.874,14.225,130.229,79.463,28.41,'dusk')
    f.block(0,38.205,.471,127.963,6.227,6.432,'teal')
    for s in [-1,1]:
        with section_at('东翼站务楼' if s<0 else '西翼客运楼',s*89.388,1.839):
            f.block(0,0,12.166,47.203,78.212,25.842,'brickwork')
            for k in range(5):
                z=2.062+k*5.067
                curtain(Facade(0,39.184),0,z,45.535,3.629,18,2)
                curtain(Facade(pi,39.16),0,z,45.633,3.309,18,2)
                curtain(Facade(s*pi*.5,23.665),0,z,74.623,3.445,30,2)
                f.block(0,0,z+2.116,48.317,78.998,.526,'limestone')
            for j in range(5):
                x=(j-2)*10.573
                spar(Facade(0,39.827),x,12.151,2.277,25.569,46)
                spar(Facade(pi,39.768),x,12.192,2.366,25.471,38)
            for j in range(8):spar(Facade(s*pi/2,24.261),(j-3.5)*10.508,12.183,2.383,25.411,37)
            f.block(0,0,25.287,48.055,79.279,.851,'limestone')
            swallow(49.593,82.295,26.169,2.181,1.719)
    segment('大跨玻璃厅 · 白石柱和错缝陶板')
    g=Facade(0,38.943)
    curtain(g,0,14.405,128.263,27.119,56,12)
    curtain(Facade(pi,40.879),0,15.082,128.547,25.911,48,10)
    for j in range(-5,6):
        x=j*11.74
        if not j:continue
        spar(Facade(0,40.327),x,13.278,3.541 if abs(j)!=5 else 5.691,29.134,52)
        f.block(x,40.416,.527,4.027,2.863,4.214,'ashlar')
        for s in [-1,1]:
            f.beam((x+.486*s,40.329,19.11),(x+s*4.989,41.884,27.873),.829,'clad')
            f.beam((x,40.112,23.154),(x+s*1.969,46.986,27.601),.669,'putty')
            if art.mid:f.block(x+s*1.131,41.109,13.226,.148,.334,25.611,'opalwhite')
    for k in [-2,-1,0,1,2]:
        a=k*23.491
        g=Facade(0,41.469)
        portals(g,a,15.39,-.911,6)
        g.block(a,.228,4.133,17.101,.821,1.469,'navy')
        art.lettering(g,'进站口' if abs(k)<2 else '出站口',a,.708,4.102,4.257,1.087,'opalwhite')
    f.block(0,43.014,5.513,130.457,9.918,.976,'clad')
    f.block(0,43.017,6.023,131.689,10.029,.267,'ceramic')
    for i in range(-7,8):
        x=i*8.481
        f.beam((x,39.727,9.271),(x,47.712,6.232),.138,'zinc')
        if art.mid:
            for j in range(3):f.block(x+1.46*(j-1),44.935,4.963,.529,3.127,.106,'opalwhite')
    for j in range(3):f.block(0,42.068+j*.453,-1.128-j*.081,128.496+j*1.224,1.013,.571-j*.112,'ashlar')
    segment('站台侧出站层与天桥接口')
    f.block(0,-40.683,11.522,220.229,2.024,18.817,'clad')
    for j in [-1,1]:
        curtain(Facade(pi,41.884),60.926*j,15.757,90.183,7.571,26,3)
        f.block(j*60.516,-42.214,20.973,91.447,4.837,.713,'brickwork')
    f.block(0,-43.609,12.191,28.813,8.863,22.043,'ashlar')
    f.block(0,0,28.093,129.841,76.814,.697,'rib')
    swallow(137.647,94.876,29.378,3.827,5.753)
    segment('正面红色大字与背撑')
    for x in [-17.67,-5.89,5.89,17.67]:
        f.block(x,44.608,31.861,.287,.339,6.136,'brushed')
        f.beam((x,44.588,34.034),(x,37.096,29.971),.261,'rib')
        f.block(x,44.721,31.646,10.633,.236,.121,'zinc')
    art.lettering(Facade(0,44.96),'泉州南站',0,.112,32.574,46.683,7.412,'crimson')

def railbed():
    from harbours import place_plan
    f=Facade(0,0);parts=[];heads=[]
    segment('站场桥面 · 横向盖梁与双柱桥墩')
    f.block(0,0,grade-1.171,454.417,77.614,2.159,'slab')
    f.block(0,0,grade-.071,454.382,77.623,.186,'gravel')
    for i in range(-9,10):
        u=i*24.879
        for v in [-29.692,-10.059,10.059,29.692]:
            f.block(u,v,grade-3.181,3.561,19.909,2.084,'ashlar')
            f.block(u,v,grade-4.327,3.168,11.624,.467,'slab')
            for s in [-1,1]:
                x=v+3.845*s
                f.line((u,x,-5.566),(u,x,grade-4.351),1.262,'slab',12 if art.mid else 6,1.417)
                parts.append([u,x,2.591,2.591,0,grade-4.127])
                if art.mid:
                    f.beam((u,x,grade-9.035),(u,x+s*4.129,grade-4.216),1.281,'slab')
                    f.line((u,x,grade-5.248),(u,x,grade-4.184),1.481,'clad',12,1.618)
    for s in [-1,1]:
        f.block(0,s*38.626,grade+.341,454.551,.381,.972,'ashlar')
        f.block(0,s*38.601,grade+1.311,454.551,.166,.169,'brushed')
        if art.mid:
            for j in range(143):f.block((j-71)*3.189,s*38.603,grade+.946,.131,.179,.926,'steel')
        f.block(s*226.162,0,8.717,2.004,77.543,28.003,'ashlar')
        parts.append([s*226.167,0,2.037,77.561,0,grade-.351])
    segment('七线 · 道床、轨枕与钢轨')
    for i,y in enumerate([-68.942,-73.861,-88.963,-94.385,-99.091,-104.916,-120.779]):
        v=y+86.273
        f.block(0,v,grade+.058,454.309,3.473,.143,'ashlar')
        for s in [-1,1]:
            f.block(0,v+s*.751,grade+.323,454.268,.132,.186,'steel')
            if art.mid:f.block(0,v+s*.751,grade+.423,454.247,.152,.047,'rib')
        if art.high:
            for j in range(589):
                u=(j-294)*.771
                f.block(u,v,grade+.193,.243,2.704,.137,'slab')
        if art.mid:
            f.line((-227,v,grade+5.941),(227,v,grade+5.941),.034,'brushed',4)
            for j in range(10):
                x=-224.14+j*49.8
                f.line((x,v,grade+5.951),(x,v,grade+7.133),.034,'zinc',5)
                if j<9:
                    f.line((x,v,grade+7.134),(x+24.92,v,grade+6.119),.033,'brushed',4)
                    f.line((x+24.92,v,grade+6.119),(x+49.81,v,grade+7.134),.033,'brushed',4)
    segment('接触网钢架和巡检边道')
    for j in range(10):
        x=-224.141+j*49.813
        for v in [-37.449,-20.117,3.905,29.083,37.397]:
            f.block(x,v,grade+4.227,.433,.431,8.527,'brushed')
            if art.mid:
                f.block(x,v,grade+7.013,.31,4.721,.164,'rib')
                f.beam((x,v,grade+5.109),(x,v-2.163,grade+7.117),.157,'zinc')
        f.block(x,0,grade+8.478,.341,75.416,.387,'steel')
        if art.mid:
            f.block(x,0,grade+9.367,.227,75.473,.183,'steel')
            for k in range(44):
                v=-37.537+k*1.707
                f.beam((x,v,grade+8.571),(x,v+.85,grade+9.356),.102,'zinc')
                f.beam((x,v+.85,grade+9.356),(x,v+1.708,grade+8.571),.102,'zinc')
    for j in range(-4,5):heads.append([j*50.42,0,50.44,77.633,0,grade+.031])
    place_plan('quanzhounan-deck',parts,heads,[],qzn_origin)

def shelter(j):
    from harbours import place_plan
    widths=[14.749,10.452,9.766]
    roofs=[15.42,11.531,11.407]
    w=widths[j-1];d=roofs[j-1];h=6.593 if j==1 else 6.073
    level=grade+1.654
    g=Facade(0,0,level)
    segment('泉州南站 · 站台面和黄色安全线')
    g.block(0,0,-.838,449.946,w,1.651,'slab')
    g.block(0,0,-.089,450,w+.039,.174,'putty')
    for s in [-1,1]:
        g.block(0,s*(w/2-.899),.01,449.93,.212,.028,'yellowline')
        g.block(0,s*(w/2-.211),.014,449.93,.206,.024,'rib')
        if art.high:
            for k in range(180):
                g.block((k-89.5)*2.498,s*(w/2-1.329),.024,2.412,.438,.047,'sand')
        if art.mid:
            for k in range(-44,45):g.block(k*5,s*(w/2-1.864),.014,.039,3.626,.016,'ashlar')
    segment('雨棚钢管柱 · 伞形托梁和斜撑')
    for k in range(-14,15):
        x=15*k
        anchors=[-2.921,2.928] if j==1 else [0]
        for v in anchors:
            g.block(x,v,.394,.958,.929,.801,'ashlar')
            g.line((x,v,.69),(x,v,h-.348),.334,'clad',10 if art.mid else 6,.411)
            for s in [-1,1]:
                g.beam((x,v,h*.491),(x,v+s*(2.809 if j==1 else 4.066),h-.142),.248,'rib')
                if art.mid:g.beam((x,v,h*.687),(x+3.132*s,v,h-.18),.173,'steel')
        g.block(x,0,h-.176,.427,d-.09,.438,'brushed')
    segment('贯通金属棚、采光带与灯具')
    for s in [-1,1]:
        r=s*d/2
        panel([[g(x,v,z) for x in [-225,225]] for v,z in [(0,h+.21),(r,h+.69)]],'rib',s>0)
        panel([[g(x,v,z) for x in [-225,225]] for v,z in [(0,h-.079),(r,h+.402)]],'clad',s<0)
        g.block(0,r,h+.504,450,.11,.49,'clad')
        g.block(0,r,h+.382,450,.133,.153,'ceramic')
        g.block(0,.04*s,h+.224,450,.16,.568,'zinc')
        if art.mid:
            for k in range(1,7):
                g.block(0,r*k/7,h+.239+k*.069,450,.091,.082,'clad')
            for k in range(-14,14):
                g.block(k*15+7.5,r*.737,h-.124,12.751,.29,.184,'opalwhite')
                g.beam((k*15,0,h+.25),(k*15,r,h+.797),.097,'clad')
                if art.high:
                    for i in range(3):
                        x=k*15+2.5+i*5
                        panel([[g(x+u,v*r,h+.281+.48*v) for u in [-1.427,1.427]] for v in [.216,.462]],'rooflight',s>0)
    for x in [-138,0,138]:
        g.block(x,0,1.604,15.176,3.063,3.252,'zinc')
        for a in [0,pi]:
            t=Facade(a,1.572,level)
            curtain(t,x,1.736,14.937,2.986,8,2)
            t.block(x,.226,3.425,15.658,.67,.232,'clad')
    segment('悬吊站名牌、编组标牌与候车凳')
    if art.mid:
        for k in range(-6,7):
            x=k*30+6.436
            for s in [-1,1]:
                g.block(x+s*2.224,0,h-1.129,.091,.146,2.317,'zinc')
                g.block(x,s*.126,3.766,5.391,.199,1.482,'navy')
                if art.high and k%2==0:
                    art.lettering(Facade(0 if s>0 else pi,.241,level),'泉州南',x*s,.031,3.938,3.113,.701,'clad')
                    art.lettering(Facade(0 if s>0 else pi,.241,level),str(j),x*s-2.257,.042,3.725,.633,.903,'opalwhite')
            if art.high:
                for a in range(-2,3):
                    g.block(x+a*.674,1.527,.42,.617,.545,.087,'slab')
                    g.block(x+a*.674,1.303,.647,.618,.135,.51,'zinc')
    if j==1:
        segment('站台至站房接口')
        g.block(0,9.119,-.879,28.772,5.721,1.787,'ashlar')
        g.block(0,9.139,h-.357,29.024,5.816,.429,'clad')
    # The track slab below is held on piers. No collision walls are added
    # under the canopy, which leaves the undercroft traversable at ground level.
    heads=[[u,0,74.974,d,0,level+h+.491] for u in [-187.5,-112.5,-37.5,37.5,112.5,187.5]]
    place_plan('quanzhounan-p'+str(j),[],heads,[],qzn_origin)
