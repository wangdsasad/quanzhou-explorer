"""Donghai public cultural centre. Build the actual clipped parcel, round
the corners inwards, then fit independent rainscreens over a glazed curtain
wall. The architectural scale is matched to the game's original profile."""
from craft import *
import craft
from streets import shop_palette
import ornament as art

spec={
    'science':(162,'泉州科技与规划馆',14.85,'d0af93','142d55'),
    'theatre':(163,'泉州大剧院',15.677,'cea995','4f6377'),
    'library':(164,'泉州图书馆东海馆',13.91,'e7bca3','6176a0'),
    'workers':(165,'泉州工人文化宫',13.91,'a08074','475c9c')
}

def centre(name,level):
    global mode,index,title,h,points,front,ref,axis,normal,length,plaza,leaf
    mode=name[8:]
    index,title,h,paint,reflect=spec[mode]
    shop_palette(level)
    for key,col,r,m in [('skin',paint,.418,.274),('champagne','e0bd9c',.49,.35),('portal','f82c2a',.346,.229),('shadow','1e2934',.761,.06),('bronzed','66554d',.521,.34),('sky',reflect,.238,.32),('inkglass','24384f',.219,.432),('pearl','edd9c8',.564,.27),('anodized','b19a83',.528,.43),('ember','f6421f',.411,.233),('seal','383637',.656,.152),('pebble','b5b1a7',.89,.014),('rib','a9b1b8',.389,.48),('reef','3b6382',.22,.38),('opalwhite','ffe6bd',.428,.187)]:
        material(key,col,r,m)
    source=json.loads((root/'src/footageLots.json').read_text(encoding='utf-8-sig'))
    item=next(b for b in source if b['id']=='base-lot:'+str(index))
    ring=item['parts'][0]
    lot=json.loads((root/'expansion/geo/base.json').read_text(encoding='utf-8-sig'))['lots'][index]
    xx,zz=lot[:2]
    front=item['fronts'][0]['edge']
    x,z=ring[front];a,b=ring[(front+1)%len(ring)]
    angle=atan2(b-z,a-x)
    def local(x,z):
        dx=x-xx;dz=z-zz
        return V((dx*cos(angle)+dz*sin(angle),dx*sin(angle)-dz*cos(angle),0))
    points=[local(x,z) for x,z in ring]
    ref=points[front];axis=ex;normal=-ey;length=(points[(front+1)%len(points)]-ref).length
    plaza=local(8970,5009).normalized()
    leaf=max(points,key=lambda p:p.normalized().dot(plaza))*.674
    build()
    return title

def rounded_outline():
    corners=[]
    for j,p in enumerate(points):
        q=points[j-1];r=points[(j+1)%len(points)]
        a=(q-p).normalized();b=(r-p).normalized()
        d=min(13.092,.441*(q-p).length,.441*(r-p).length)
        corners.append((p+a*d,p,p+b*d))
    step=1.496 if art.high else 3.355 if art.mid else 9.672
    sections=[]
    for j,(a,b,c) in enumerate(corners):
        count=max(1,math.ceil((a-c).length/step))
        if art.high:count=max(count,3)
        for k in range(count):
            t=k/count
            sections.append((a*(1-t)**2+b*2*t*(1-t)+c*t*t,-1))
        stop=corners[(j+1)%len(corners)][0]
        n=max(1,math.ceil((stop-c).length/step))
        for k in range(n):sections.append((c.lerp(stop,k/n),j))
    return sections

def surface(start,end,lo,hi,mat):
    craft.part.add([start+lo*ez,end+lo*ez,end+hi*ez,start+hi*ez],[(0,1,2,3)],mat)

def disk(ps,z,m):
    craft.part.add([V((0,0,z))]+[p+ez*z for p in ps],[(0,k+1,(k+1)%len(ps)+1) for k in range(len(ps))],m)

def build():
    sections=rounded_outline()
    segment('地台 · 收边与内层玻璃幕墙')
    ps=[p for p,j in sections]
    disk([p*.988 for p in ps],h-1.003,'pebble')
    disk(ps,.218,'stone')
    for k,(p,j) in enumerate(sections):
        q=ps[(k+1)%len(ps)]
        surface(p,q,-.389,.221,'pebble')
        surface(p*.958,q*.958,.183,h-1.032,'inkglass' if k%7 in [1,4,5] else 'sky')
        if art.mid:
            rod(p*.961+ez*.141,p*.961+ez*(h-1.025),.098,'rib')
            for z in [1.106,3.477,5.44,8.486,10.672]:
                rod(p*.961+ez*z,q*.961+ez*z,.086,'rib')
            if art.high:
                for z in [.43,4.816,8.26]:
                    surface(p*.963,q*.963,z,z+.263,'shadow')
                if j==front:
                    surface(p*.964,q*.964,.478,3.535,'sky' if k%5 else 'inkglass')
                    rod(p*.966+ez*1.399,q*.966+ez*1.399,.072,'anodized')
    segment('穿孔表皮与上沿')
    for k,(p,j) in enumerate(sections):
        q=ps[(k+1)%len(ps)]
        a=ps[(k-1)%len(ps)];b=ps[(k+2)%len(ps)]
        # Average adjacent normals so that long bands join at the corners.
        n=(q-a).normalized().cross(ez);m=(b-p).normalized().cross(ez)
        screen(k,p,q,n,m,j)
    entrance()
    atrium()
    rooftop()

def face_shape(p):
    u=(p.x-ref.x)/length
    facing=max(0,min(1,1-(p.y-ref.y)/9.2))
    t=atan2(p.y,p.x)
    toward=max(0,min(1,(p.normalized().dot(plaza)-.821)*6.1))
    if mode=='theatre':
        low=.769+facing*6.249*max(0,min(1,(u-.201)*15,(.903-u)*9.583))
        top=h-.34+.235*sin(t*3+.313)
    elif mode=='science':
        low=.992+facing*5.534*math.exp(-((u-.589)/.153)**4)
        top=h-.119+.176*cos(3*t)
    elif mode=='library':
        low=1.392+1.74*sin(t*2.221+.462)**2
        top=h-.185+.327*sin(t*4)
    else:
        low=1.108+1.774*math.exp(-((u-.511)/.22)**2)*facing
        top=h-.197+.164*sin(t*3)
    return max(low,toward*6.324),top,u,facing,toward,t

def screen(k,p,q,n,m,j):
    z0,y0,u0,f0,i0,t0=face_shape(p)
    z1,y1,u1,f1,i1,t1=face_shape(q)
    x=p*.991;y=q*.991
    def quad(a,b,c,d,key):
        craft.part.add([a,b,c,d],[(0,1,2,3)],key)
    def ribbon(lo0,lo1,hi0,hi1,mat,offset=.0):
        a=x+n*offset;b=y+m*offset
        quad(a+ez*lo0,b+ez*lo1,b+ez*hi1,a+ez*hi0,mat)
    ribbon(y0-.19,y1-.19,y0,y1,'champagne',.092)
    quad(x+n*.092+ez*y0,y+m*.092+ez*y1,y*.978+ez*y1,x*.978+ez*y0,'pearl')
    quad(x*.978+ez*y0,y*.978+ez*y1,y*.978+ez*(h-1.162),x*.978+ez*(h-1.162),'anodized')
    quad(x*.949+ez*z0,y*.949+ez*z1,y+ez*z1,x+ez*z0,'bronzed' if mode=='theatre' else 'champagne')
    if not art.mid:
        ribbon(z0,z1,y0-.178,y1-.178,'skin')
        return
    if mode=='theatre':
        ribbon(z0,z1,y0-.163,y1-.163,'bronzed',-.144)
        num=18 if art.high else 9
        def height(t,lo,hi,u,exposure,a):
            drape=.212*exposure*sin(3.58*u-1.522)+.058*sin(3*a)
            return hi-.189-(hi-lo-.189)*(t+drape*sin(pi*t))
        for j in range(num):
            a=j/num;b=(j+1)/num
            zt0=height(a,z0,y0,u0,f0,t0);zt1=height(a,z1,y1,u1,f1,t1)
            zb0=height(b,z0,y0,u0,f0,t0)+.063;zb1=height(b,z1,y1,u1,f1,t1)+.063
            r=.143*sin(7.191*a-.368)+.068
            ribbon(zb0,zb1,zt0,zt1,'skin',r)
            if art.high:
                quad(x+n*r+ez*zb0,y+m*r+ez*zb1,y+m*(r-.185)+ez*(zb1-.047),x+n*(r-.185)+ez*(zb0-.047),'anodized')
                ribbon(zt0-.046,zt1-.046,zt0,zt1,'champagne',r+.012)
                if k%3==0:ribbon(zb0-.028,zb1-.028,zb0+.017,zb1+.017,'opalwhite',r-.037)
        return
    if not art.high:
        ribbon(z0,z1,y0-.162,y1-.162,'skin')
        for u in range(6):
            z=z0+(y0-z0)*(.146+.122*u)
            a=x.lerp(y,.245 if (u+k)%2 else .627)
            rod(a+ez*z,a+ez*(z+.194),.22,'bronzed')
        return
    perforate(x,y,n,m,z0,z1,y0-.165,y1-.165,k)
    if k%2==0:rod(x+ez*z0,x+ez*(y0-.186),.046,'anodized')

def entrance():
    segment('临街入口与雨棚')
    v=-ref.y
    centre={'theatre':.387,'science':.541,'library':.426,'workers':.484}[mode]
    f=Facade(0,v-.42,0,ref.x,0)
    u=length*centre
    if mode=='theatre':
        f.block(length*.133,-.071,1.11,length*.201,.346,1.914,'red')
        f.block(length*.227,-.021,3.483,7.766,.169,6.892,'ember')
        if art.mid:
            for j in range(24):
                f.block(length*.227+(j-11.5)*.303,.106,3.538,.145,.329,6.963,'portal' if j%3 else 'ember')
        for j in range(3):f.block(u+length*.121*j,.341,4.812,length*.121,.964,.206,'bronzed')
    if mode=='science':science_entry(f)
    if mode in ['library','workers']:
        if mode=='library':reading_room(f,u)
        else:workers_window(f,u)
        f.block(u,.129,3.791,10.562,1.028,.194,'champagne')
    if art.mid:
        for j in range(4):
            a=u+(j-1.5)*1.775
            f.block(a,-.497,1.869,1.672,.157,3.282,'inkglass')
            for sign in [-1,1]:
                f.block(a+sign*.823,-.391,1.856,.052,.124,3.28,'rib')
                if art.high:f.block(a+sign*.083,-.349,1.698,.041,.047,.741,'pearl')
        f.block(u,-.391,3.54,7.228,.124,.172,'rib')
        if mode in ['theatre','science']:
            f.block(u,.012,4.019,9.121,.213,.823,'shadow')
            art.lettering(f,title,u,.143,4.019,8.414,.703,'opalwhite')

def atrium():
    # Glazed leaf facing the four-way centre. Fit the lens inside all
    # supporting half planes of the footprint, preserving the outer walk.
    segment('向心玻璃体 · 菱形分格与金属肋')
    t=plaza.cross(ez)
    if mode in ('workers','library'):t=-t
    a=16.72;b=9.072
    c=leaf*.951
    steps=72 if art.high else 36 if art.mid else 14
    def base(i):
        phi=tau*i/steps
        return c+t*a*cos(phi)+plaza*b*sin(phi)*(.716+.283*abs(sin(phi)))
    def pos(i,v):
        z=1.721+(h+2.34+2.982*cos(tau*i/steps+.485))*v
        return c+(base(i)-c)*(.827+.127*v+.071*sin(v*pi))+ez*z
    rows=10 if art.high else 5 if art.mid else 2
    rev=t.cross(plaza).z<0
    for i in range(steps):
        for j in range(rows):
            pts=[pos(i,j/rows),pos(i+1,j/rows),pos(i+1,(j+1)/rows),pos(i,(j+1)/rows)]
            craft.part.add(pts,[(3,2,1,0) if rev else (0,1,2,3)],['reef','sky','inkglass','sky'][(i+j//2)%4])
            if art.mid:
                tube(pts[0],pts[3],.072,'rib',5,caps=False)
                tube(pts[2],pts[3],.044,'rib',4,caps=False)
                if art.high and j%2==0:tube(pts[0],pts[2],.029,'skyglass',4,caps=False)
        p,q=pos(i,1),pos(i+1,1)
        craft.part.add([c+ez*(h+4.081),p,q],[(0,2,1) if rev else (0,1,2)],'sky')
        tube(p,q,.173,'pearl',6 if art.mid else 4)
        if art.mid and i%2==0:rod(c+ez*(h+4.151),p+ez*.044,.093,'rib')
    if art.mid:
        for j in range(7):
            x=(j-3)*.911
            rod(c+ez*3.057+t*x,c+ez*(h+3.86)+t*x,.094,'rib')

def rooftop():
    segment('屋面 · 设备平台和遮栅')
    long=mode in ('theatre','science')
    a=0 if long else pi*.5
    f=Facade(a,0)
    f.block(0,0,h-.938,48.431,25.668,.252,'grey')
    f.block(-7.6,-2.494,h-.108,26.29,14.065,1.731,'pebble')
    if mode=='theatre':f.block(3,-8.866,h+.987,21.934,12.772,3.942,'pearl')
    if not art.mid:return
    for j in range(4):
        for k in range(2):
            x=6.947+j*4.394;y=1.449+k*4.413
            f.block(x,y,h-.164,3.494,3.472,1.496,'rib')
            p=f(x,y,h+.511)
            tube(p,p+ez*.196,1.295,'seal',16)
            if art.high:
                for i in range(12):
                    b=i*pi/6
                    rod(p+ez*.244,p+ez*.244+V((cos(b),sin(b),0))*1.241,.086,'grey')
                tube(p+ez*.166,p+ez*.308,.302,'rib',12)
    for j in [-1,1]:
        for i in range(4 if art.high else 1):
            f.block(0,12.641*j,h-.63+.241*i,48.262,.134,.092,'anodized')
            f.block(24.151*j,0,h-.63+.241*i,.133,25.27,.092,'anodized')
        if art.high:
            for i in range(21):f.block((i-10)*2.393,12.656*j,h-.269,.059,.084,1.013,'rib')

def perforate(x,y,n,m,z0,z1,y0,y1,k):
    # Open holes with a folded dark return, not a grid of dark decals.
    science=mode=='science'
    library=mode=='library'
    rows=14 if science else 13 if library else 12
    axis=(y-x).normalized()
    outward=axis.cross(ez)
    wid=(y-x).length
    if wid<.18:
        craft.part.add([x+ez*z0,y+ez*z1,y+ez*y1,x+ez*y0],[(0,1,2,3)],'skin');return
    for j in range(rows):
        seed=abs(sin((k*147+j*7.3+8.42)*4.525))
        t=j/rows;b=(j+1)/rows
        a0=z0*(1-t)+y0*t;a1=z1*(1-t)+y1*t
        b0=z0*(1-b)+y0*b;b1=z1*(1-b)+y1*b
        outer=[x+ez*a0,y+ez*a1,y+ez*b1,x+ez*b0]
        low=min(b0-a0,b1-a1)
        pat=.448+.29*cos(k*.193+j*.28)+.119*cos(k*.794) if science else .657+.251*sin(k*.144+j*.416)
        opening=(seed<pat if science or library else (k+j//2)%4!=1) and low>.301 and wid>.344
        key='skin' if (k+1)%9 else 'champagne' if mode!='workers' else 'anodized'
        if not opening:
            craft.part.add(outer,[(0,1,2,3)],key);continue
        x0=(.461 if j%2 else .539) if not science else .5
        centre=outer[0].lerp(outer[1],x0).lerp(outer[3].lerp(outer[2],x0),.5)
        if mode=='workers':
            angle=.566;w=.067;ht=.247
        elif library:
            angle=.198;w=ht=.061+.144*seed
        else:
            angle=0;w=ht=.067+.117*seed
        w=min(w,wid*.225,low*.275)
        ht=min(ht,wid*.271,low*.316)
        t1=axis*cos(angle)-ez*sin(angle)
        t2=axis*sin(angle)+ez*cos(angle)
        inner=[centre+t1*(r*w)+t2*(s*ht) for r,s in [(-1,-1),(1,-1),(1,1),(-1,1)]]
        craft.part.add(outer+inner,[(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)],key)
        under=[p-.061*outward for p in inner]
        craft.part.add(inner+under,[(i,(i+1)%4,4+(i+1)%4,4+i) for i in range(4)],'bronzed')

def science_entry(f):
    a=length*.469;w=length*.226
    # Recessed, curved red return inside the entrance notch.
    steps=64 if art.high else 24 if art.mid else 10
    def pos(i,depth,dy=0):
        t=i/steps
        return f(a+w*t,depth,6.492*sqrt(max(0,1-t*t))+dy)
    for i in range(steps):
        craft.part.add([pos(i,-1.302),pos(i+1,-1.302),pos(i+1,.041),pos(i,.041)],[(0,1,2,3)],'ember')
        craft.part.add([pos(i,.041,-.418),pos(i+1,.041,-.418),pos(i+1,.041,.045),pos(i,.041,.045)],[(0,1,2,3)],'portal')
        if art.high:
            tube(pos(i,-1.264),pos(i,.018),.024,'red',5)
            tube(pos(i,.062,-.322),pos(i+1,.062,-.322),.044,'ember',6)
    f.block(a,-.688,3.246,.591,1.563,6.482,'portal')
    f.block(a+w*.817,-.376,.661,w*.36,.913,1.085,'ember')
    if art.mid:
        for i in range(8):f.block(a+.432+i*.214,-.744,3.183,.123,.381,6.328,'ember' if i%2 else 'portal')

def reading_room(f,u):
    # Recessed entrance, projecting bronze reveals and a bank of curved glass.
    segment('图书馆 · 大兴街入口及高侧窗')
    a=length*.128
    count=48 if art.high else 20 if art.mid else 8
    def edge(k,top):
        t=k/count
        return f(a+length*.602*t,.471+.347*sin(pi*t),.516+(3.114+2.604*cos(pi*t*.5))*top)
    for j in range(count):
        p,q=edge(j,0),edge(j+1,0);r,s=edge(j+1,1),edge(j,1)
        craft.part.add([p,q,r,s],[(0,1,2,3)],'sky' if j%3 else 'reef')
        if art.mid:
            rod(p,s,.059,'rib');rod(s,r,.146,'champagne')
            rod(p.lerp(s,.66),q.lerp(r,.66),.099,'rib')
            if art.high:
                for k in range(3):
                    root=p.lerp(s,.157+k*.206)
                    rod(root,root.lerp(q.lerp(r,.157+k*.206),.57),.022,'pearl')
    if not art.mid:return
    f.block(u,.879,3.846,10.138,.956,.219,'anodized')
    f.block(u,.846,4.273,9.842,.266,.619,'inkglass')
    art.lettering(f,'泉州市图书馆',u,1.023,4.28,7.771,.54,'opalwhite')
    for j in range(4):
        x=u+(j-1.5)*1.945
        f.block(x,.982,1.961,1.854,.158,3.341,'inkglass')
        f.block(x,.999,3.577,1.879,.112,.112,'pearl')
        for k in [-1,1]:
            f.block(x+k*.897,1.078,1.982,.091,.088,3.274,'rib')
            if art.high:
                f.block(x+k*.116,1.107,1.691,.057,.078,.724,'rib')
                f.block(x+k*.482,1.084,2.269,.826,.051,.097,'pearl')
    for j in range(13):
        f.block(u+5.531+j*.267,.218,2.304,.101,.794,4.105-j*.059,'champagne')

def workers_window(f,u):
    segment('文化宫 · 滨海街弧窗与交错孔阵')
    count=36 if art.high else 18 if art.mid else 8
    def ends(k,side):
        t=k/count
        return f(length*(.024+.266*t),.423,3.216+.301*t+side*1.069*sqrt(max(0,1-(t*2-1)**2)))
    for j in range(count):
        p=ends(j,-1);q=ends(j+1,-1);r=ends(j+1,1);s=ends(j,1)
        craft.part.add([p,q,r,s],[(0,1,2,3)],'inkglass')
        if art.mid:
            tube(p,q,.084,'anodized',6);tube(s,r,.084,'anodized',6)
            if j%4==0:rod(p,s,.049,'rib')
    if not art.mid:return
    for k in range(4):
        f.block(u+8.233,.441,2.791+k*.53,4.823,.133,.344,'inkglass')
        for j in range(7):f.block(u+6.043+j*.707,.536,2.794+k*.53,.054,.079,.341,'anodized')
    for j in range(3):
        x=u+2.34*(j-1)
        f.block(x,.422,1.995,2.187,.092,3.38,'sky')
        f.block(x,.482,1.937,.064,.072,3.372,'rib')
        f.block(x,.49,1.425,2.18,.071,.083,'pearl')
        for t in [-1,1]:f.block(x+t*1.067,.504,1.906,.069,.081,3.277,'rib')
    f.block(u,.474,4.341,8.918,.161,.861,'bronzed')
    art.lettering(f,'泉州工人文化宫',u,.569,4.365,8.012,.701,'opalwhite')
    if art.high:
        for k in range(15):
            x=u+(k-7)*.662
            f.block(x,.713,3.687,.493,.381,.061,'opalwhite')

def spiral(level):
    # Position inside the closed pedestrian loop of the source map, leaving
    # the full existing width of the surrounding path available to visitors.
    shop_palette(level)
    for key,col,r,m in [('scarlet','cf231c',.396,.157),('redgrc','d92a23',.411,.139),('poppy','e2382d',.384,.167),('shadowred','8f241e',.524,.107),('lowe','294558',.23,.33),('aluminium','adb0aa',.387,.306),('opalwhite','ffead9',.47,.236)]:
        material(key,col,r,m)
    def at(a,r,z):
        return V((r*cos(a),r*sin(a)*.957,z))
    def band(a,t,bias=0):
        # Descending overlap of a ribbon on a flared, twisting cylinder.
        theta=-1.407+a*1.248*tau+.376*t
        radius=14.252+2.147*t*t+1.215*sin(theta-.3)*t-.689*sin(t*pi)-2.21*a+bias
        floor=.346+4.487*a**1.781
        height=(9.534-4.728*a**2.328)*(.278+.722*min(1,a*7.652))
        z=floor+t*height+.497*t*sin(2*theta-.223)
        return at(theta,radius,z)
    segment('小剧场 · 弧形玻璃与基座')
    count=112 if art.high else 52 if art.mid else 24
    for i in range(count):
        a=tau*i/count;b=tau*(i+1)/count
        for r,lo,hi,m in [(13.081,-.116,.26,'stone'),(11.801,.247,6.331,'lowe' if i%5 else 'skyglass'),(12.103,6.29,6.611,'shadowred')]:
            craft.part.add([at(a,r,lo),at(b,r,lo),at(b,r,hi),at(a,r,hi)],[(0,1,2,3)],m)
        if art.mid:
            rod(at(a,11.827,.268),at(a,11.827,6.392),.146,'aluminium')
            for z in [1.211,3.492,5.872]:rod(at(a,11.852,z),at(b,11.852,z),.076,'aluminium')
        craft.part.add([at(a,12.094,6.593),at(b,12.094,6.593),at(b,6.226,6.836),at(a,6.226,6.836)],[(0,1,2,3)],'redgrc')
        craft.part.add([at(a,6.242,6.836),at(b,6.242,6.836),at(0,0,7.369)],[(0,1,2)],'lowe')
        if art.mid and i%2==0:rod(at(a,6.234,6.902),at(0,0,7.426),.095,'aluminium')
        if art.high:
            for j in range(6):
                r0=6.287+1.124*j
                tube(at(a,r0,6.891-j*.041),at(b,r0,6.891-j*.041),.021,'shadowred',4,caps=False)
    segment('中国红 · 双曲面螺旋外皮')
    n=164 if art.high else 72 if art.mid else 38
    height=14 if art.high else 7 if art.mid else 4
    for j in range(height):
        lo=j/height;hi=(j+1)/height
        for i in range(n):
            u=i/n;v=(i+1)/n
            m=['scarlet','redgrc','redgrc','poppy'][(j//2+i//3)%4] if art.high else 'scarlet'
            pts=[band(u,lo),band(v,lo),band(v,hi),band(u,hi)]
            inner=[band(u,lo,-.223),band(v,lo,-.223),band(v,hi,-.223),band(u,hi,-.223)]
            faces=[(0,1,2,3),(7,6,5,4)]
            if i==0:faces.append((4,0,3,7))
            if i==n-1:faces.append((1,5,6,2))
            if j==height-1:faces.append((3,2,6,7))
            if not j:faces.append((1,0,4,5))
            craft.part.add(pts+inner,faces,m)
            if art.high:
                tube(pts[0],pts[1],.014,'shadowred',4,caps=False)
                tube(pts[0],pts[3],.012,'shadowred',4,caps=False)
                if j%4==0:
                    oval(band(u+.00068,lo+.009,.02),(.015,.015,.013),'aluminium',5,3)
        if j==height-1 or j==0:
            for i in range(n):
                t=0 if not j else 1
                a=band(i/n,t,.028);b=band((i+1)/n,t,.028)
                tube(a,b,.069,'poppy',7 if art.mid else 4,caps=False)
                if art.mid:tube(a-ez*.073,b-ez*.073,.029,'opalwhite',5,caps=False)
    segment('入口扇门与不锈钢扶手')
    f=Facade(-.571,11.814)
    for j in range(4):
        u=(j-1.5)*1.489
        f.block(u,0,1.927,1.424,.173,3.244,'lowe')
        if art.mid:
            f.block(u,.108,1.367,1.417,.045,.102,'opalwhite')
            for sign in [-1,1]:f.block(u+.696*sign,.112,1.922,.047,.092,3.282,'aluminium')
    if art.high:
        slots=[]
        for j in range(16):
            v=(j-7.5)*1.489
            width=2*sqrt(max(0,12.551**2-(v/.957)**2))
            slots.append([0,round(v,3),round(width,3),1.493,0,6.671])
        (out/'donghai-spiral-placement.json').write_text(json.dumps(dict(segments=slots,lintels=[])),encoding='utf8')
    return '东海公共文化中心红色螺旋小剧场'
