"""Quanzhou Straits Sports Centre. The real stadium is north/south.
The game road loop defines the stand clearances. Platform heights are
measured from the playing field; all components sample the north apron."""
from craft import *
import craft
import ornament as art
from harbours import place_plan
from stadium import sports_palette,field,curtain,run
from math import ceil,asin,acos

datum=[7040.3,-1715.5]
track=2.413

def sports_park(name,level):
    sports_palette(level)
    for k,col in [('fog','ecede8'),('pearl','d9deda'),('rib','c1c6c2'),('linen','d4d7cf'),('silver','b3bebb'),('teal','318ba6'),('cobalt','265a8d'),('night','283e51'),('ocean','377c9a'),('bluesky','5ba9bd'),('lemon','eec641'),('coral','cb5742'),('scarlet','b93630'),('screenface','11283a'),('grate','627275'),('panel','9ba8a5'),('plaza','bbb8ab'),('riser','8f938d'),('fabric','e8e6d7'),('led','f1e1ab'),('mint','4eadae'),('darkseat','305381'),('wave','4b93c1')]:
        material(k,col,.534 if k in ['pearl','panel','rib','fog','silver'] else .787,.194 if k in ['rib','grate','silver'] else 0.)
    key=name[7:]
    if key=='field':
        field(name,datum,track,True)
        return '海峡体育场天然草坪与八道跑道'
    if key in ('west','east'):
        side(key=='east')
        return '海峡体育场东区看台' if key=='east' else '海峡体育场西区主看台'
    if key in ('north','south'):
        endbank(key=='south')
        return '海峡体育场南区看台与主屏' if key=='south' else '海峡体育场北区看台'
    if key.startswith('mast'):
        corner(int(key[-1]))
        return '海峡体育场'+['东北','东南','西南','西北'][int(key[-1])]+'角灯塔'
    if key=='training':barrel();return '海峡体育中心训练馆'
    if key=='gym':arena();return '海峡体育中心综合体育馆'
    raise ValueError(key)

class Bank:
    """Straight units and circular ends share the same tangents where
    the four stands meet. t is distance along the 72 m reference curve.
    u is left/right along a stand, v points away from the playing area."""
    def __init__(self,key):
        self.key=key
        self.long=key in ('east','west')
        self.straight=run if self.long else 0.
        self.edge=self.straight+(12*pi if self.long else 24*pi)
        self.way=5.479 if self.long else 7.914
        self.parts=[];self.heads=[];self.walks=[]
        self.f=Facade(0,-73,track)
    def uv(self,t,r):
        mid=max(-self.straight,min(self.straight,t))
        q=(t-mid)/72
        return mid+r*sin(q),r*cos(q)-73
    def p(self,t,r,h):
        x,v=self.uv(t,r)
        return V((x,-v,track+h))
    def seq(self,a,b,step=None):
        if step is None:step=3.2 if art.high else 6 if art.mid else 10
        stops=sorted(set([a,b]+[t for t in [-self.straight,self.straight] if a<t<b]))
        seq=[a]
        for i,j in zip(stops,stops[1:]):
            n=max(1,ceil((j-i)/(step if abs((i+j)/2)>self.straight else max(step,14.2))))
            seq.extend(i+(j-i)*k/n for k in range(1,n+1))
        return seq
    def strip(self,a,b,r,q,z,h,m,step=None,flip=False):
        panel([[self.p(t,r,z),self.p(t,q,h)] for t in self.seq(a,b,step)],m,flip)
    def lip(self,a,b,r,z,w,m):
        seq=self.seq(a,b)
        for i,j in zip(seq,seq[1:]):tube(self.p(i,r,z),self.p(j,r,z),w,m,6 if art.mid else 4,caps=False)
    def pad(self,a,b,r,q,z,h,m,top='concrete',bottom=False):
        self.strip(a,b,r,r,z,h,m)
        self.strip(a,b,q,q,h,z,m)
        self.strip(a,b,r,q,h,h,top)
        if bottom:self.strip(a,b,q,r,z,z,'soffit')
        for t in [a,b]:
            panel([[self.p(t,i,j) for i in (r,q)] for j in (z,h)],m,t==a)
    def limit(self,a,b,r,q,h,head=False):
        seq=self.seq(a,b,9)
        for i,j in zip(seq,seq[1:]):
            x,v=self.uv(i,(r+q)*.5);y,w=self.uv(j,(r+q)*.5)
            (self.heads if head else self.parts).append([(x+y)*.5,(v+w)*.5,math.hypot(x-y,v-w)+.083,q-r,atan2(w-v,y-x),track+h])
    def record(self):
        place_plan('strait-'+self.key,self.parts,self.heads,self.walks,datum)
    def passage(self):
        segment('入场坡道与运动员通道')
        f=self.f
        end,dip={'east':(122,-4.52),'west':(122,-3.269),'north':(96.82,-2.859),'south':(96.82,-4.138)}[self.key]
        start=51.031 if self.long else 54.313
        w=10.997 if self.long else 11.779
        f.block(0,start+.173,-4.003,w,.519,7.993,'concrete')
        self.walks.append([0,start-73.062,end-72.996,w,track,track+dip])
        verts=[[f(x,r,z) for x in [-w/2,w/2]] for r,z in [(start,0),(end,dip)]]
        panel(verts,'walk',True)
        for s in [-1,1]:
            u=s*w/2
            panel([[f(u,r,h) for h in [-10,z]] for r,z in [(start,0),(end,dip)]],'panel',s<0)
            f.line((u*.936,start,.041),(u*.936,end,dip+.042),.051,'chalk',5)
            if art.mid:
                f.line((u*.971,start,.938),(u*.971,end,dip+.938),.056,'rail')
                for i in range(18):
                    r=start+(end-start)*i/17;z=dip*i/17
                    f.line((u*.971,r,z),(u*.971,r,z+.978),.047,'rail')
                    if art.high and i%2==0:f.block(u*.951,r,z+.322,.134,.321,.217,'led')
            x=5.626*s if self.long else 6.25*s
            f.block(x,76.811,.024,.46,30.167,10.787,'concrete')
            self.parts.append([x,3.811,.466,30.179,0,track+5.57])
            for i in range(6):
                f.block(x*.956,64.312+i*5.214,2.248,.213,1.263,3.319,'ocean')
        f.block(0,77.707,5.53,11.958,32.122,.44,'soffit')
        for i in range(6):f.block(0,64.323+i*5.041,5.245,3.307,.467,.156,'light')
        self.heads.append([0,4.743,10.987,32.073,0,track+6.26])
    def podium(self):
        segment('看台基座 · 疏散口与外圈柱廊')
        e=self.edge;l=self.way

        for a,b in [(-e,-l),(l,e)]:
            self.pad(a,b,51.016,90.774,-8.521,.832,'panel')
            self.limit(a,b,51.211,90.793,15.393)
            self.pad(a,b,61.77,87.216,.791,6.129,'night')
            self.strip(a,b,51.084,61.802,.787,6.229,'concrete')
            for t in [a,b]:

                craft.part.add([self.p(t,r,h) for r,h in [(51.026,.746),(61.915,.746),(61.915,6.342)]],[(0,1,2)],'panel')
            self.lip(a,b,51.137,1.776,.067,'silver')
            if art.mid:
                for i in range(33):
                    t=a+(b-a)*i/32
                    tube(self.p(t,51.096,.831),self.p(t,51.096,1.812),.047,'rail',5)
            for j in range(9):
                t=a+(b-a)*(j+.5)/9
                self.strip(t-3.39,t+3.39,50.983,50.983,.108,.778,['ocean','scarlet','wave','navy'][j%4])
        self.pad(-e,e,61.759,94.197,5.741,6.245,'pearl','plaza',True)
        self.strip(-e,e,66.367,66.367,6.254,7.228,'riser')
        self.pad(-e,e,87.884,93.671,6.248,6.501,'silver','concrete')
        if art.mid:
            for a,b in ([(-e,-36.14),(-21.86,21.86),(36.14,e)] if self.key=='east' else [(-e,e)]):
                self.lip(a,b,94.127,7.394,.082,'rail')
        for j in range(25 if art.mid else 13):
            t=-e+j*2*e/(24 if art.mid else 12)
            if abs(t)>l:
                tube(self.p(t,91.547,-7.24),self.p(t,92.766,5.924),.548,'concrete',8,.737)
            if art.mid:
                if self.key!='east' or not 21.84<abs(t)<36.15:
                    tube(self.p(t,93.949,6.427),self.p(t,94.119,7.392),.092,'rail',5)
                tube(self.p(t,86.935,1.024),self.p(t,86.951,5.878),.173,'rib',6)
                if abs(t)>l+3.4:
                    self.strip(t-2.638,t+2.638,87.334,87.334,.926,5.423,'sky')
                    for k in [-2,0,2]:
                        tube(self.p(t+k,87.469,1.047),self.p(t+k,87.469,5.749),.097,'shell')
        self.passage()

    def seat(self,t,r,z,m):
        x,v=self.uv(t,r)
        a=(t-max(-self.straight,min(self.straight,t)))/72
        u=V((cos(a),sin(a),0));out=V((sin(a),-cos(a),0))
        c=V((x,-v,track+z))
        # One folded moulding per seat, scalloped shoulder and a short skirt.
        vs=[c+out*offset+ez*h+u*s*w for offset,h,w in [(-.198,.091,.185),(-.203,.331,.223),(.135,.286,.225),(.211,.727,.216),(.222,.789,.161)] for s in [-1,1]]
        craft.part.add(vs,[(2,3,1,0),(4,5,3,2),(6,7,5,4),(8,9,7,6)],m)
    def banking(self):
        e=self.edge;w=self.way
        for tier in (0,1):
            segment('上层看台 · 分区、阶级和出入口' if tier else '下层看台 · 排座、横通道和踏步')
            bars=10
            count=26 if tier and self.long else 19 if tier else 13
            span=.833 if tier else .814
            base=66.372 if tier else 51.197
            z0=7.314 if tier else 1.062
            step=.53225 if tier else .419
            end=base+count*span;top=z0+(count-1)*step
            mat='cobalt' if tier else 'teal'
            for a,b in ([(-e,e)] if tier else [(-e,-w),(w,e)]):
                if tier:
                    self.strip(a,b,base,end,z0-.337,top-.603,'concrete',flip=True)
                    self.strip(a,b,end,end,top,6.327,'sky')
                    self.lip(a,b,end,top+.818,.081,'rail')
                    self.pad(a,b,end-.217,end+.649,top-.639,top+.087,'fog')
                if not art.mid:
                    self.strip(a,b,base,end,z0+.21,top+.559,mat)
                    self.strip(a,b,base,base,z0-.446,z0+.244,'concrete')
                    continue
                for j in range(count):
                    r=base+j*span;z=z0+step*j
                    self.strip(a,b,r,r,z-step,z,'riser',6)
                    self.strip(a,b,r,r+span,z,z,'plaza',7)
            if not art.mid:continue
            for block in range(bars):
                a=-e+2*e*block/bars
                b=a+2*e/bars
                # Two banks per side have a landing interruption for vomitories.
                if not tier:
                    if b<=0.0001:b=min(b,-w)
                    else:a=max(a,w)
                for j in range(count):
                    r=base+(j+.512)*span;z=z0+step*j
                    m=['cobalt','wave','ocean','darkseat','bluesky'][((block//2)+j//6+tier)%5]
                    if j in [5,6] and tier:m='lemon'
                    if not tier and block in (4,5) and self.key=='west':m='scarlet'
                    if not tier and self.long and abs((a+b)*.5)<run and j>10:m='ocean'
                    gap=1.873 if tier and 5<=j<=10 and block%2==0 else .797
                    ca=a+gap;cb=b-.799
                    scale=1 if abs((a+b)*.5)<self.straight else r/72
                    k=max(1,round((cb-ca)*scale/.507))
                    if art.high:
                        for i in range(k):self.seat(ca+(cb-ca)*(i+.5)/k,r,z,m)
                    else:
                        self.strip(ca,cb,r-.289,r+.258,z+.235,z+.433,m,6)
                        self.strip(ca,cb,r+.258,r+.258,z+.417,z+.67,m,6)
                    if art.high and block>0:
                        for k in [0,1]:
                            rr=r+span*(k-.5)*.5
                            yy=z+(k-.5)*step*.5
                            self.strip(a-.73,a+.73,rr-.203,rr+.209,yy+.052,yy+.052,'fog')
                    if j==6 and tier and block%2==0:
                        self.pad(a-1.433,a+1.797,r-.362,r+3.779,z-.224,z+1.483,'night','panel',True)
            if art.high:
                for j in range(1,bars):
                    t=-e+2*e*j/bars
                    if not tier and abs(t)<w:continue
                    for i in range(4):
                        q=base+(end-base)*i/4
                        z=z0+i*count*step/4
                        tube(self.p(t,q,z+.821),self.p(t,q+(end-base)/4,z+.821+count*step/4),.048,'rail',5)
                        tube(self.p(t,q,z),self.p(t,q,z+.851),.046,'rail',5)

    def skin(self):
        e=self.edge
        segment('外场环带 · 托柱、通风格栅与检修层')
        high=21.313 if self.long else 17.119
        self.pad(-e,e,87.596 if self.long else 82.124,91.306,10.936,11.572,'fog','panel',True)
        self.pad(-e,e,87.559 if self.long else 82,92.194,high-.649,high,'silver','panel',True)
        bays=26 if self.long else 24
        for i in range(bays):
            a=-e+2*e*i/bays;b=a+2*e/bays
            for m,h,r,q,col in [(6.668,10.914,90.185,91.041,'sky'),(11.596,high-.659,91.242,92.069,'ocean')]:
                self.strip(a+.066,b-.066,q,r,h,m,col)
                if art.mid:
                    for j in range(4 if art.high else 2):
                        k=(j+.5)/(4 if art.high else 2)
                        self.lip(a,b,r+(q-r)*k,m+(h-m)*k,.092,'silver')
            if art.mid:
                tube(self.p(a,90.311,6.613),self.p(a,92.68,high),.17,'pearl',6)
                if art.high:
                    for j in range(4):
                        t=a+(b-a)*j/4
                        tube(self.p(t,91.339,11.584),self.p(t+.395,92.322,high-.604),.093,'rib',5)
        for r,z in [(89.957,6.646),(91.266,11.758),(92.207,high-.278)]:
            self.lip(-e,e,r,z,.244,'fog')
    def petal(self):
        segment('四瓣罩棚 · 弧面、檐口和排水边')
        e=self.edge
        def pt(t,k,dz=0):
            a=max(0,cos(pi*t/(2*e)))**1.382
            r=63.127-(16.413 if self.long else 9.431)*a+k*(35.611+(26.379 if self.long else 14.466)*a)
            h=27.54+(.727+4.11*k)*sin(pi*k)-3.882*k+a*((9.483 if self.long else 4.003)+(1.533 if self.long else .736)*sin(pi*k)-1.226*k)
            return self.p(t,r,h+dz)
        arcs=36 if self.long else 32
        n=arcs*3 if art.high else arcs if art.mid else 14
        def across(t,k):return pt(-e+t*2*e,k)
        m=14 if art.high else 7 if art.mid else 4
        for j in range(m):
            r,s=j/m,(j+1)/m
            surface=[[across(i/n,k) for k in [r,s]] for i in range(n+1)]
            panel(surface,'bluesky' if j==1 and art.mid else 'pearl' if j%3 else 'linen')
            panel([[p-.496*ez for p in row] for row in surface],'soffit',True)
        for k in [0,1]:
            for i in range(n):
                a=across(i/n,k);b=across((i+1)/n,k)
                panel([[p,p-ez*(.962 if k==0 else 1.782)] for p in (a,b)],'fog',k==0)
                if art.mid:tube(a-ez*.784,b-ez*.784,.213,'teal' if k==0 else 'silver',6)
        segment('索杆与悬挑桁架')
        for i in range(arcs+1):
            t=(2*i/arcs-1)*e
            if i%3 and not art.mid:continue
            if not i%2:
                c=self.p(t,92.719,6.29)
                q=pt(t,.868,-1.489)
                tube(c,q,.488,'pearl',9 if art.mid else 5,.792)
                if art.mid:
                    for s in [-1,1]:
                        tube(self.p(t,93.12,11.899),pt(t+s*2.132,.778,-1.481),.23,'silver',7,.318)
            if not art.mid:continue
            n=11 if art.high else 6
            def bottom(k):return pt(t,k,-.923-2.721*sin(k*pi)**1.465)
            for j in range(n):
                a,b=j/n,(j+1)/n
                tube(bottom(a),bottom(b),.147,'rib',6,caps=False)
                if art.high:
                    tube(pt(t,a,.073),pt(t,b,.073),.079,'fog',5,caps=False)
                    tube(pt(t,a,-.437),bottom(b),.084,'silver',5,caps=False)
                    tube(pt(t,b,-.443),bottom(a),.078,'silver',5,caps=False)
            if art.high and i%2==0:
                for k in [-1,0,1]:
                    u=t+k*.837
                    tube(pt(u,.017,-.688),pt(u,.023,-1.765),.058,'rail')
                    tube(pt(u,.028,-1.687),pt(u,.008,-1.978),.358,'grate',9)
                    tube(pt(u,.011,-1.971),pt(u,.006,-2.006),.309,'light',9)

def side(east):
    key='east' if east else 'west'
    b=Bank(key);f=b.f
    b.podium();b.banking();b.skin()
    segment('包厢、遮阳挑板与检修廊')
    count=11 if east else 12
    for j in range(count):
        x=(j+.5-count/2)*76.49/count
        w=76.49/count
        f.block(x,64.497,7.474,w-.044,3.709,2.367,'navy')
        curtain(Facade(pi,-62.629,track),-x,7.561,w-.196,2.093,3,1,'glasslit','fog')
        f.block(x,64.413,8.742,w,4.219,.241,'fog')
    if not east:
        segment('西区记者包厢与转播室')
        f.block(0,90.546,23.073,68.447,4.944,3.523,'night')
        for a,r in [(pi,-88.034),(0,93.096)]:
            curtain(Facade(a,r,track),0,23.083,68.315,3.17,44,2,'sky','silver')
        for j in range(6):f.block((j-2.5)*11.34,90.636,24.963,11.113,6.625,.383,'pearl')
    else:east_stairs(b)
    b.petal()
    segment('外侧入口门楣与区名')
    f.block(0,93.047,8.972,27.011,2.266,3.493,'night')
    f.block(0,93.638,10.806,28.577,3.076,.341,'fog')
    art.lettering(Facade(0,94.223,track),'海峡体育中心' if east else '泉州海峡体育场',0,.082,8.959,22.911,2.376,'fog')
    b.record()

def east_stairs(b):
    segment('东门两侧大台阶 · 休息平台与分流扶手')
    f=b.f
    for s in [-1,1]:
        x=s*29;lo=-4.298 if s>0 else -4.68
        b.walks.append([x,17.893,21.177,14.217,track+6.25,track+6.25])
        z=6.25;r=94.143
        f.block(x,92.731,6.194,14.381,3.077,.124,'plaza')
        for i in range(7):
            flight=i%2==0
            q=r+(6.176 if flight else 1.713)
            h=z-(6.25-lo)/4 if flight else z
            b.walks.append([x,r-73.009,q-72.989,14.257,track+z,track+h])
            count=(16 if art.mid else 5) if flight else 1
            for j in range(count):
                v=r+(q-r)*(j+.5)/count
                y=z+(h-z)*(j+.422)/count
                f.block(x,v,(y-6.259)*.5,14.314,(q-r)/count+.014,y+6.238,'concrete')
                if art.mid:f.block(x,v,y-.044,14.366,(q-r)/count+.053,.091,'plaza' if j%2 else 'concrete')
            for a in [-7.067,-2.363,2.363,7.067]:
                if not art.mid and abs(a)<4:continue
                f.line((x+a,r,z+.937),(x+a,q,h+.937),.089,'rail',7)
                if abs(a)>5:
                    f.beam((x+a,r,z+.086),(x+a,q,h+.086),.263,'shell')
                n=4 if flight else 1
                for j in range(n+1):
                    v=r+(q-r)*j/n;y=z+(h-z)*j/n
                    f.line((x+a,v,y-.176),(x+a,v,y+.973),.068,'rail')
            r=q;z=h
        for k in [-1,1]:b.parts.append([x+k*7.128,36.03,.241,29.79,0,track+6.97])

def endbank(south):
    b=Bank('south' if south else 'north')
    b.podium();b.banking();b.skin()
    f=b.f
    if south:
        segment('南看台主屏 · 十六米屏体、箱体与检修走道')
        for x in [-7.043,-3.497,0,3.497,7.043]:
            f.block(x,83.191,21.261,.679,.661,12.657,'grate')
            if art.mid:
                f.beam((x,88.431,17.073),(x,83.183,24.14),.312,'rail')
                for i in range(9):f.block(x+.009,83.46,17.736+i*1.074,3.609,.526,.133,'silver')
        f.block(0,82.254,22.821,16.858,1.362,10.92,'night')
        f.block(0,81.516,22.82,16.018,.314,10.014,'screenface')
        f.block(0,83.124,17.367,17.853,3.749,.423,'pearl')
        if art.mid:
            g=Facade(pi,-81.342,track)
            for s in [-1,1]:
                for j in range(8):
                    g.block(s*8.884,0,19.932+j,1.051,1.483,.917,'night')
                    g.ball(s*8.877,.747,19.919+j,.37,.081,.371,'grate',10,5)
            art.lettering(g,'泉州',0,.056,25.876,6.056,1.839,'fog')
            art.lettering(g,'00   00',0,.078,22.312,14.713,3.389,'led')
            for j in [-1,1]:g.ball(0,.104,22.314+j*.563,.203,.068,.214,'pearl',11,5)
            g.block(0,.062,20.138,13.88,.079,.101,'teal')
            for i in range(11):
                g.block((i-5)*1.131,.083,19.371,1.037,.109,.352,'cobalt' if abs(i-5)>2 else 'wave')
            if art.high:
                for i in range(29):
                    x=(i-14)*.586
                    f.block(x,84.846,17.94,.067,.087,1.078,'rail')
                f.block(0,84.846,18.465,16.604,.111,.108,'silver')
                for j in range(85):f.block(0,81.323,17.921+.116*j,15.961,.013,.013,'navy')
    else:
        segment('北门题名 · 外圈檐板与旗台')
        f.block(0,93.481,9.03,25.319,2.914,3.267,'navy')
        f.block(0,93.213,10.68,26.42,3.672,.352,'pearl')
        art.lettering(Facade(0,94.948,track),'海峡体育中心',0,.091,9,21.13,2.216,'fog')
        if art.mid:
            for i in range(9):
                u=(i-4)*2.664
                f.line((u,93.878,10.83),(u,93.878,16.781),.066,'silver',7,.037)
                f.ball(u,93.878,16.818,.131,.132,.134,'brass')
                if art.high:
                    panel([[f(u+j*.291,93.89+.223*sin(i+j),h-.264*j/6) for j in range(7)] for h in (15.522,16.649)],['teal','lemon','scarlet'][i%3])
    b.petal()
    b.record()

def stairs_corner(i,parts,walks):
    # The tower is rotated so u is radially outward. Take the longer of the
    # two tangential approaches to keep the foot clear of the ring road.
    f=Facade(0,0,track)
    s=1 if i%2==0 else -1
    end=[-2.434,-4.543,-3.523,-3.716][i]
    segment('角部梯道 · 切向登高与分段平台')
    f.block(-2.082,0,.232,12.096,10.132,11.897,'panel')
    f.block(-2.083,0,6.083,12.217,10.267,.366,'plaza')
    walks.append([-2.084,-5.18,5.18,12.15,track+6.25,track+6.25])
    x=-1.0;z=6.25;r=5.061
    for j in range(7):
        step=j%2==0
        q=r+(5.314 if step else .893)
        h=z-(6.25-end)*.25 if step else z
        if s>0:walks.append([x,r-.017,q+.018,6.117,z+track,h+track])
        else:walks.append([x,-q-.018,-r+.017,6.117,h+track,z+track])
        n=(16 if art.mid else 4) if step else 1
        for k in range(n):
            a=(k+.46)/n;v=r+a*(q-r);y=z+a*(h-z)
            f.block(x,v*s,(y-6.599)/2,6.267,(q-r)/n+.034,y+6.609,'riser')
            if art.mid:f.block(x,v*s,y-.041,6.286,(q-r)/n+.062,.097,'plaza')
        for off in [-3.011,0,3.011]:
            u=x+off
            if off==0 and not art.mid:continue
            f.line((u,r*s,z+1.067),(u,q*s,h+1.067),.066,'rail',6)
            if off:f.beam((u,r*s,z+.119),(u,q*s,h+.119),.213,'pearl')
            count=4 if step and art.mid else 1
            for k in range(count+1):
                v=(r+(q-r)*k/count)*s;y=z+(h-z)*k/count
                f.line((u,v,y-.107),(u,v,y+1.062),.05,'rail',6)
        r=q;z=h
    for u in [x-3.09,x+3.09]:parts.append([u,s*17.046,.244,23.919,0,track+6.61])
    parts.append([-2.072,-4.977*s,11.727,.392,0,track+6.963])
    parts.append([3.861,0,.411,10.046,0,track+6.966])
    for j in range(9):
        f.block(3.841,(j-4)*1.102,1.481,.417,.641,8.852,'navy' if j%2 else 'wave')
    art.lettering(Facade(pi/2,4.078,track),'ABCD'[i],0,.071,2.419,4.353,4.661,'fog')

def corner(i):
    f=Facade(0,0,track)
    parts=[];walks=[];stairs_corner(i,parts,walks)
    segment('角塔 · 双叉钢管、交叉腹杆与背索')
    h=60.814 if i==3 else 56.718
    def axis(t,s,k):
        return V((2.914+3.41*t-8.311*t*t+k*(1.109-.611*t),s*(3.779-7.431*t+6.55*t*t),track+6.183+t*(h-6.186)))
    slices=16 if art.mid else 9
    for s in [-1,1]:
        parts.append([2.587,-s*3.749,2.72,1.406,0,track+29])
        for k in [-1,1]:
            for j in range(slices):
                a=j/slices;b=a+1/slices
                tube(axis(a,s,k),axis(b,s,k),.387-.203*a,'pearl',9 if art.mid else 5,.387-.203*b,caps=False)
                if art.mid:
                    tube(axis(a,s,k),axis(b,s,-k),.068,'silver',6,caps=False)
                    tube(axis(a,s,k),axis(a,s,-k),.092,'rib',6,caps=False)
                    if k==1:
                        tube(axis(a,s,1),axis(a,-s,1),.107,'pearl',6)
                        tube(axis(a,s,1),axis(b,-s,1),.072,'silver',6)
                if art.high:
                    for m in [-1,1]:tube(axis(a,s,k)+ez*.063*m,axis(a,s,k)+ez*(.063*m+.107),.468-.176*a,'rib',7)
        for k in range(3):
            tube(axis(.827-.09*k,s,-1),f(-11.844+s*k*.337,s*(2.791+k*3.734),24.113+1.339*k),.112,'silver',7)
        f.line((2.391,s*3.786,6.171),(3.168,s*3.344,10.672),.784,'panel',11,.403)
    if art.mid:
        for j in range(6):
            t=(j+1)*.125;p=axis(t,1,1);x=p.x;y=p.y
            box((x,0,p.z),(.934,2*y+.8,.138),'rail')
        for j in range(140 if art.high else 33):
            q=j/(140 if art.high else 33)
            tube(axis(q,-1,1)+V((.279,.266,0)),axis(q,-1,1)+V((.279,.973,0)),.028,'rail',5)
    segment('朝向内场的多排投光灯与检修平台')
    g=Facade(-pi/2,0,track)
    for j in range(6):
        z=h-5.829+j*1.074
        v=1.637+(j-2.5)*.459
        size=12-(2 if j in [0,5] else 0)
        g.block(0,v,z,size*1.019,.566,1.084,'night')
        if not art.mid:
            g.block(0,v+.304,z,size-.559,.277,.816,'led')
            continue
        for k in range(size):
            u=(k-(size-1)*.5)*1.015
            a=(u,v+.286,z+.111);b=(u*.983,v+.849,z-.159)
            g.line(a,b,.295,'grate',10,.454)
            g.line(b,(u*.982,v+.903,z-.183),.41,'light',10,.352)
            if art.high:
                g.ball(u*.982,v+.892,z-.198,.276,.103,.261,'led',11,5)
                g.line((u-.39,v,z-.408),(u+.39,v,z-.408),.052,'rib')
    for u in [-4.117,-1.91,1.91,4.117]:
        g.beam((u,-.524,h-6.908),(u,2.841,h+.317),.248,'silver')
    g.block(0,.111,h-6.865,13.176,4.619,.441,'pearl')
    g.block(0,-1.911,h-5.791,12.99,.119,.105,'rail')
    for k in range(-7,8):g.block(k*.908,-1.91,h-6.301,.09,.111,1.046,'rail')
    if i==3:
        segment('主火炬塔 · 炬盆、花瓣与冠口')
        lathe(-2.101,0,[(track+z,r) for z,r in [(h-.993,1.398),(62.841,1.311),(64.104,1.712),(65.371,2.339),(66.511,3.946),(68.571,4.338),(68.711,4.177),(68.042,3.706)]],'brass',26)
        for j in range(13):
            a=2*pi*j/13
            for k in [-1,1]:
                t=a+k*.232
                p=f(-2.101+1.671*cos(a),1.671*sin(a),63.612)
                q=f(-2.101+4.139*cos(t),4.139*sin(t),67.239)
                r=f(-2.101+4.899*cos(a),4.899*sin(a),70.01)
                craft.part.add([p,q,r],[(0,1,2)],'coral' if k>0 else 'lemon')
                tube(q,r,.117,'brass',7,.059)
    place_plan('strait-mast'+str(i),parts,[],walks,datum)

def arena():
    # Main arena on the oval end of way 538349873. The western barrel-vault
    # hall uses the same ground datum and its own independent stream.
    segment('综合体育馆 · 椭圆基座与下层蓝玻璃环廊')
    z=-3.571;n=152 if art.high else 76 if art.mid else 36
    def ovalpos(t,r,h):
        return V((70.534*r*cos(t)-1.682,-59.179*r*sin(t)+1.531*r*cos(t),z+h))
    def band(r,q,h,k,col):
        panel([[ovalpos(t*tau/n,a,b) for a,b in [(r,h),(q,k)]] for t in range(n+1)],col)
    for r,q,h,k,m in [(1.019,1.019,-7.45,.427,'panel'),(1.019,1.029,.427,.783,'concrete'),(1.029,.923,.783,.841,'plaza'),(.922,.977,.828,9.847,'navy'),(.977,1,9.837,10.661,'fog'),(1,.987,10.661,13.412,'panel')]:
        band(r,q,h,k,m)
    for i in range(n):
        t=i*tau/n
        a=ovalpos(t,.934,.847);b=ovalpos(t,.989,9.915)
        if art.mid:
            tube(a,b,.114 if i%4 else .211,'rib',6)
            for j in range(5 if art.high else 2):
                u,v=j/(5 if art.high else 2),(j+1)/(5 if art.high else 2)
                p=ovalpos(t,.93+.055*u,.86+8.927*u)
                q=ovalpos(t+tau/n,.93+.055*u,.86+8.927*u)
                row=[p,q]
                bc=[ovalpos(k,.93+.055*v,.86+8.927*v) for k in [t,t+tau/n]]
                panel([row,bc],rng.choice(['sky','sky','ocean','glasslit','navy']),True)
                if art.high:tube(p,q,.05,'rail',5)
        if not i%(4 if art.high else 3):
            tube(ovalpos(t,1.003,.831),ovalpos(t,1.037,12.629),.394,'pearl',10,.594)
    segment('金属椭球 · 环向条板与扭转进光带')
    def pt(t,s,push=0):
        # Clipped ellipsoid, tilted at its rim. Roof taper also shifts its crown.
        angle=s*1.906-.479
        wide=cos(angle)*1.085
        r=wide+push*.013
        q=ovalpos(t,r,18.469+19.046*sin(angle)+2.113*cos(t+.674)*wide+push*sin(angle))
        q.x+=s**3*4.443
        q.y+=sin(t*2+.463)*1.882*(1-s)
        return q
    m=34 if art.high else 17 if art.mid else 8
    for j in range(m):
        a=j/m;b=(j+1)/m
        for i in range(n):
            u=i*tau/n;v=(i+1)*tau/n
            d=.247*sin(u+.367)+.066*sin(2*u)
            stripe=abs((a+b)/2-.289-d)
            colour='teal' if stripe<.062 else 'glasslit' if stripe<.097 else ('fog' if j%4==2 else 'silver' if j%4==3 else 'pearl')
            if j>m*.76:colour='linen' if i%3 else 'pearl'
            panel([[pt(t,s) for t in [u,v]] for s in [a,b]],colour,True)
            if art.high:
                tube(pt(u,a,.071),pt(v,a,.071),.045,'rail' if stripe<.097 else 'panel',4,caps=False)
                if i%2==j%2:tube(pt(u,a,.07),pt(u,b,.07),.037,'rib',4,caps=False)
    for t in range(n):
        a=t*tau/n;b=(t+1)*tau/n
        panel([[ovalpos(u,.969,9.377),pt(u,0)] for u in [a,b]],'soffit')
        tube(pt(a,.004),pt(b,.004),.247,'fog',6)
        if art.mid and t%4==0:
            for j in range(11):
                u=j/11;v=(j+1)/11
                tube(pt(a+u*.117,u,.181),pt(a+v*.117,v,.181),.083,'fog',6,caps=False)
    segment('屋脊采光顶与辐射龙骨')
    crown=V((2.757,0,z+37.597))
    for i in range(n):
        p=pt(tau*i/n,1);q=pt(tau*(i+1)/n,1)
        craft.part.add([p,crown,q],[(0,1,2)],'glasslit')
        if art.mid:
            tube(p,q,.176,'pearl',6)
            if i%3==0:tube(crown,p,.071,'silver',5)
    segment('南北入口 · 大挑檐与玻璃门厅')
    for a in [0,pi]:
        g=Facade(a,57.391,z)
        g.block(0,0,5.203,39.179,7.749,10.459,'navy')
        curtain(Facade(a,61.356,z),0,4.426,38.697,8.273,24,4,'sky','silver')
        g.block(0,5.261,5.745,41.614,6.576,.43,'panel')
        g.block(0,5.291,6.131,42.182,6.807,.374,'fog')
        g.block(0,4.248,8.337,39.329,1.094,3.619,'navy')
        art.lettering(g,'泉州海峡体育馆',0,4.853,8.384,24.049,2.284,'fog')
        for j in [-3,-2,-1,1,2,3]:
            u=j*5.116
            g.block(u,4.483,2.03,3.921,1.743,4.031,'silver')
            g.block(u,5.414,1.722,3.579,.274,3.398,'navy')
            for k in [-1,1]:
                g.block(u+.881*k,5.581,1.752,1.62,.183,3.174,'glasslit')
                if art.high:g.block(u+.138*k,5.751,1.621,.064,.083,.788,'fog')
        for x in [-19.407,-12.801,12.801,19.407]:
            g.line((x,6.757,-1.784),(x,6.757,5.574),.288,'concrete',11)
            if art.mid:g.line((x,6.76,3.423),(x,8.267,5.627),.149,'rib',7)
        for j in range(4 if a==0 else 10):
            g.block(0,5.552+j*.328,-1.919-j*.084,38.994+j*.528,1.588,3.883-.163*j,'plaza')

def barrel():
    # Western lobe of the existing footprint. The narrow part of the hall
    # adjoins the oval arena through a lower, glazed connector.
    f=Facade(0,0);w=82.092;parts=[[0,0,81.623,59.828,0,19.662]]
    segment('球类训练馆 · 清水混凝土基座与玻璃首层')
    def dep(x):return 33.427+.054*x
    def corner(x,s,z,e=0):return V((x,s*(dep(x)+e),z))
    for s in [-1,1]:
        for h,k,m in [(-5.643,.715,'concrete'),(.715,5.922,'sky'),(5.922,6.669,'fog')]:
            panel([[corner(x,s,a) for x in [-w*.5,w*.5]] for a in [h,k]],m,s>0)
        for j in range(37 if art.mid else 13):
            x=w*(j/(36 if art.mid else 12)-.5)
            tube(corner(x,s,.063,.094),corner(x,s,6.341,.079),.13,'rib',6)
            if j%4==0:tube(corner(x,s,-1.927,.571),corner(x,s,6.629,.931),.377,'pearl',8)
        if art.mid:
            for h in [1.073,3.663,5.613]:
                tube(corner(-w/2,s,h,.157),corner(w/2,s,h,.157),.106,'silver',6)
    segment('圆筒壳 · 弧面铝板、日光天窗和圈梁')
    n=58 if art.high else 32 if art.mid else 16
    def p(x,t,dist=0):
        return V((x,sin(t)*(dep(x)+1.087+dist),6.419+(16.813+dist)*cos(t)+.014*x*cos(t)))
    x0=-w/2-.866;x1=w/2+.866
    for j in range(n):
        a=pi*(j/n-.5);b=a+pi/n
        middle=abs((a+b)/2)
        m='sky' if .29<middle<.409 or .864<middle<.968 else 'fog' if j%4==2 else 'pearl' if j%4 else 'rib'
        panel([[p(x,t) for x in [x0,x1]] for t in [a,b]],m)
        if art.mid:
            tube(p(x0,a,.05),p(x1,a,.05),.072,'panel',5)
            for i in range(25 if art.high else 9):
                x=x0+(x1-x0)*i/(24 if art.high else 8)
                tube(p(x,a,.117),p(x,b,.117),.122 if not i%4 else .233,'silver',6,caps=False)
    for s in [-1,1]:
        x=s*w/2
        g=Facade(s*pi/2,w/2)
        g.block(0,0,1.295,dep(x)*2.01,.5,10.48,'navy')
        for j in range(n):
            a=pi*(j/n-.5)
            panel([[V((x,k.y,6.418)),k] for k in (p(x,a),p(x,a+pi/n))],'glasslit' if j%3 else 'sky',s>0)
            if art.mid:
                tube(V((x+.314*s,p(x,a).y,6.388)),p(x+.316*s,a),.104,'rib',6)
                tube(p(x+.271*s,a),p(x+.271*s,a+pi/n),.231,'fog',6)
        for i in range(12 if art.mid else 4):
            h=6.71+i*(1.361 if art.mid else 4.013)
            d=dep(x)*math.sqrt(max(.01,1-((h-6.419)/(16.813+.014*x))**2))
            g.block(0,.41,h,d*2,.392,.152,'pearl')
        if s<0:
            curtain(g,0,3.301,59.917,6.271,28,3)
            g.block(0,2.721,4.575,36.732,6.853,.372,'pearl')
            g.block(0,1.118,8.314,26.628,1.254,3.471,'night')
            art.lettering(g,'训练馆',0,1.855,8.278,11.032,2.213,'fog')
            for j in range(-2,3):
                g.block(4.213*j,.966,1.271,3.819,1.403,4.741,'rail')
                for k in [-1,1]:g.block(4.213*j+k*.911,1.776,1.053,1.671,.137,4.05,'glasslit')
    segment('连向主馆的矮廊、飘板与进深肋')
    f.block(45.263,0,5.273,26.592,68.73,13.55,'navy')
    f.block(45.167,0,12.469,27.039,70.871,.991,'pearl')
    for a in [0,pi]:
        g=Facade(a,34.576)
        curtain(g,45.128*cos(a),6.366,25.663,10.81,13,4,'sky','rib')
        for j in range(4):g.block(45.114*cos(a),.247,2.614+2.722*j,26.649,.971,.261,'fog')
    place_plan('strait-training',parts,[],[])
