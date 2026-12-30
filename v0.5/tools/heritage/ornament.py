"""Minnan timber, ridge work and carving kit. World-space façades face south at angle 0."""
from craft import *
import craft,os
def palette(level):
    global high,mid,levelNow
    high=level==0;mid=level<2;levelNow=level
    for key,col in [('cinnabar','a13829'),('red','88281d'),('wall','ba4731'),('jade','316f65'),('blue','224054'),('ink','292128'),('wood','58281e'),('timber','81412b'),('cream','ebd3a1'),('lime','d4cfbe'),('charcoal','544943'),('roof','af4f30'),('tile','d17b4b'),('ridge','de9561'),('stone','aa9f90'),('grey','807870'),('olive','516252'),('yellow','dda247')]:
        tex=None
        if high and key=='stone':tex=('花岗岩','b5ac9b',724,.48)
        if high and key=='wall':tex=('朱色灰泥','b94731',136,.136)
        material(key,col,.68 if key in ['jade','blue','tile','cinnabar'] else .87,stone=tex)
    material('gold','efbf66',.37,.48)
    material('bronze','8b6746',.47,.62)
    material('lantern','dd4120',.54)
def column(p,h,r,stone=True,square=False):
    x,y,z=p
    if not mid:
        box((x,y,z+h*.5),(r*1.8,r*1.8,h),'stone' if stone else 'cinnabar');return
    lathe(x,y,[(z-.04,1.65*r),(z+.16,1.68*r),(z+.204,1.49*r),(z+.287,1.52*r),(z+.369,1.26*r),(z+.443,1.12*r)],'grey',12 if mid else 6)
    mat='stone' if stone else 'cinnabar'
    if square:
        box((x,y,z+h/2+.2),(r*1.7,r*1.7,h-.4),mat)
    else:
        lathe(x,y,[(z+.412,r*1.035),(z+.78,r*1.067),(z+h*.53,r*1.03),(z+h,r*.868)],mat,14 if mid else 7)
    lathe(x,y,[(z+h-.19,r*1.04),(z+h-.098,r*1.08),(z+h+.01,r*1.26)],'timber',8)
    if high:
        for t,wr in [(.113,1.72),(.238,1.51),(.355,1.32),(.438,1.12)]:
            lathe(x,y,[(z+t,wr*r),(z+t+.028,wr*r)],'stone',16)
def bracket(f,x,z,s=1):
    def b(u,v,y,w,d,h,m):f.block(x+u*s,v*s,z+y*s,w*s,d*s,h*s,m)
    b(0,0,.062,.571,.597,.287,'wood')
    for k in range(3 if high else 1):
        y=.211+k*.216
        b(0,.097+k*.233,y,.672+k*.471,.342,.156,['red','jade','red'][k])
        b(0,.311+k*.227,y+.076,.174,.933+k*.33,.177,'timber')
        if high:
            b(0,.276+k*.231,y,.72+k*.473,.038,.045,'yellow')
            for j in [-1,1]:
                b(j*(.267+k*.233),.123+k*.233,y+.127,.211,.304,.108,'wood')
                b(j*(.267+k*.233),.131+k*.233,y+.189,.274,.353,.052,'jade')
    if high:
        for j in [-1,1]:
            f.beam((x+j*.113*s,.04,z-.058*s),(x+j*1.237*s,.165*s,z+.699*s),.182*s,'wood')
            if high:
                f.line((x+j*.176*s,.155*s,z-.045*s),(x+j*1.254*s,.263*s,z+.691*s),.032*s,'yellow')
                f.ball(x+j*.646*s,.363*s,z+.36*s,.133*s,.068*s,.117*s,'jade',8)
        b(0,.43,.82,2.1,.588,.101,'cinnabar')
        b(0,1.22,.73,.534,.552,.166,'jade')
def frieze(f,w,z,depth=0):
    f.block(0,depth,z,w,.3,.427,'blue')
    for j in [-1,1]:
        f.block(0,depth+.147,z+j*.204,w,.097,.054,'yellow')
    if not high:return
    count=round(w/.737)
    for j in range(count):
        x=(j+.5-count/2)*w/count
        f.ball(x,depth+.161,z,.087,.064,.087,'yellow',6,2)
        for s in [-1,1]:
            f.beam((x+.254*s,depth+.178,z),(x,depth+.178,z+.152),.028,'jade')
            f.beam((x+.254*s,depth+.178,z),(x,depth+.178,z-.152),.027,'cream')
def lattice(f,x,z,w,h,n=5):
    if not high:
        f.block(x,.13,z,w,.211,h,'wood')
        if mid:
            f.block(x,.264,z+h*.108,w-.16,.081,h*.544,'ink')
            for i in range(n-1):f.block(x+(i+1-n/2)*w/n,.319,z,.07,.093,h,'cinnabar')
        return
    f.block(x,.064,z,w,.226,h,'wood')
    for i in range(n):
        u=x+(i+.5-n/2)*w/n
        span=w/n
        f.block(u,.186,z,span-.055,.067,h-.085,'red')
        f.block(u,.23,z+.125*h,span-.107,.047,h*.58,'ink')
        f.block(u,.241,z-h*.303,span-.119,.047,h*.197,'timber')
        if not mid:continue
        for y in [-.458,-.19,.437]:
            f.block(u,.277,z+h*y,span-.026,.071,.074,'cinnabar')
        for j in [-1,1]:
            f.block(u+j*(span*.5-.048),.278,z,.06,.064,h,'cinnabar')
        if high:
            for k in range(-2,3):
                f.block(u+k*span*.144,.281,z+h*.126,.031,.054,h*.59,'timber')
            for k in range(5):
                f.block(u,.279,z+h*(-.099+.113*k),span-.155,.035,.029,'timber')
            for s in (-1,1):
                f.beam((u+s*span*.306,.296,z-h*.31),(u,.296,z-h*.227),.026,'yellow')
                f.beam((u+s*span*.306,.296,z-h*.31),(u,.296,z-h*.389),.026,'yellow')
            f.ball(u,.287,z-h*.314,.069,.047,.074,'bronze')
def lantern(f,u,z,s=1):
    x,y,top=f(u,0,z)
    tube((x,y,top-.19*s),(x,y,top+.176*s),.024*s,'bronze',5)
    lathe(x,y,[(top+t*s,r*s) for t,r in [(-.983,.166),(-.899,.291),(-.753,.4),(-.581,.443),(-.381,.404),(-.255,.313),(-.174,.178)]],'lantern',16 if high else 8)
    for dz in [-1.01,-.223]:
        tube((x,y,top+dz*s),(x,y,top+(dz+.103)*s),.199*s,'gold',12)
    if high:
        for i in range(12):
            a=i*pi/6
            pts=[(x+r*cos(a)*s,y+r*sin(a)*s,top+t*s) for t,r in [(-.967,.2),(-.778,.405),(-.581,.451),(-.375,.417),(-.201,.226)]]
            for p,q in zip(pts,pts[1:]):tube(p,q,.009*s,'yellow',4,caps=False)
    tube((x,y,top-1.51*s),(x,y,top-.961*s),.052*s,'yellow',7,.021*s)
    oval((x,y,top-1.154*s),(.084*s,.084*s,.105*s),'cinnabar')
def lettering(f,text,x,y,z,width,height,mat='gold',vertical=False):
    if not mid:return
    fontpath=os.environ.get('QZ_FONT',r'C:\Windows\Fonts\simkai.ttf')
    font=bpy.data.fonts.load(fontpath,check_existing=True)
    # Convert one glyph at a time to preserve square advances on plaques.
    for i,ch in enumerate(text):
        curve=bpy.data.curves.new('字型','FONT')
        curve.font=font;curve.body=ch;curve.resolution_u=3 if high else 1;curve.fill_mode='FRONT'
        ob=bpy.data.objects.new('字面',curve);scene.collection.objects.link(ob)
        bpy.context.view_layer.update()
        geo=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
        verts=[v.co for v in geo.vertices]
        if verts:
            xmin,xmax=min(v.x for v in verts),max(v.x for v in verts)
            ymin,ymax=min(v.y for v in verts),max(v.y for v in verts)
            h=height/(len(text) if vertical else 1)
            w=width/(1 if vertical else len(text))
            scale=min(w/max(xmax-xmin,.01),h/max(ymax-ymin,.01))*.9
            dx=0 if vertical else (i+.5-len(text)/2)*w
            dz=(len(text)/2-i-.5)*h if vertical else 0
            vs=[f(x+dx+(v.x-(xmin+xmax)*.5)*scale,y,z+dz+(v.y-(ymin+ymax)*.5)*scale) for v in verts]
            craft.part.add(vs,[tuple(p.vertices) for p in geo.polygons],mat)
        ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh_clear()
        bpy.data.objects.remove(ob,do_unlink=True);bpy.data.curves.remove(curve)
    if font.users==0:bpy.data.fonts.remove(font)
def plaque(f,text,x,z,w,h,board='ink',ink='gold',vertical=False):
    f.block(x,0,z,w,.176,h,board)
    for j in [-1,1]:
        f.block(x+w*.48*j,.104,z,.047,.064,h,'bronze')
        f.block(x,.107,z+h*.47*j,w,.069,.047,'bronze')
    lettering(f,text,x,.105,z,w*.9,h*.86,ink,vertical)
def crest(f,width,z,curve=1.17,dragon=True):
    # Stepped spine with swallowtail ends and ceramic floral scrolls.
    def h(x):return z+curve*abs(2*x/width)**4
    count=40 if mid else 6
    for i in range(count):
        x=(i/count-.5)*width;u=x+width/count
        for v,offset,r,mat in ([(0,0,.236,'roof'),(.005,.2,.119,'ridge'),(0,.337,.079,'cream')] if mid else [(0,.02,.275,'tile')]):
            f.line((x,v,h(x)+offset),(u,v,h(u)+offset),r,mat,8)
        if high and i%2==0:f.ball((x+u)*.5,.219,h((x+u)*.5)+.018,.102,.045,.102,'jade',6)
    if not mid:return
    for j in [-1,1]:
        x=j*(width*.5-.175)
        for k in range(4):
            f.line((x,.04,z+curve+.095),(x+j*(.123+k*.154),.032,z+curve+.53+.12*k),.078,'jade' if k%2 else 'tile',6,.022)
        if not dragon or not mid:continue
        # Mirror a pair of ceramic dragons around the flaming pearl.
        def point(t):
            return (j*(1.013+t*min(width*.312,4.87)),.032,z+.735+.298*sin(t*2*pi+.37)+.533*t**5)
        for i in range(22):
            a,b=point(i/22),point((i+1)/22)
            f.line(a,b,.154-i*.004,'jade',7)
            if high:
                x,v,t=a
                f.line((x,v,t+.08),(x+j*.198,v,t+.284),.071,'yellow',5,.009)
                f.ball(x,.136,t-.02,.061,.039,.056,'cream',5,2)
        x,v,t=point(0)
        f.ball(x,0,t,.263,.154,.214,'jade',9,4)
        f.ball(x-j*.22,.03,t-.068,.219,.149,.101,'ridge')
        for side in [-1,1]:
            f.ball(x-j*.071,side*.151,t+.082,.069,.046,.069,'cream')
            f.ball(x-j*.085,side*.192,t+.08,.031,.029,.032,'ink')
            f.line((x+j*.08,side*.081,t+.124),(x+j*.385,side*.131,t+.459),.059,'gold',6,.012)
        f.line((x-j*.09,.023,t-.168),(x-j*.361,.026,t-.221),.033,'cinnabar',6,.012)
    if dragon:
        f.line((0,0,z+.142),(0,0,z+1.23),.162,'bronze',8,.07)
        f.ball(0,0,z+.91,.3,.276,.323,'gold',10,5)
        for j in (-1,1):f.line((0,0,z+.626),(j*.456,0,z+1.233),.078,'cinnabar',6,.017)
