"""Authored street elevations. Coordinates follow the WGS84 grid rotated by 0.15 rad.
A→B is screen left to right when viewed from the street. Normal points to pedestrian.
Map rectangles carry the whole upper floor. Recess and pier positions govern ground access.
See 验证/古城/建筑对照.md for the evidence and limits of each row.
"""
import math
from shapely import Polygon, Point, union_all

TURN=.15
def world(u,v):
    return u*math.cos(TURN)-v*math.sin(TURN),u*math.sin(TURN)+v*math.cos(TURN)
def quad(h):
    x,z,w,d,a,k=h
    ca,sa=math.cos(a),math.sin(a)
    return Polygon([(x+i*w*ca/2-j*d*sa/2,z+i*w*sa/2+j*d*ca/2)
                    for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]])

def rect(u,v,e,f):
    return Polygon([world(i,j) for i,j in ((u,v),(u,f),(e,f),(e,v))])
# The open forecourt and footways are separate from the OSM carriageway.
plazas=[rect(-65.6,-12.4,-12,9.8),rect(-93,-18,-65,-2),rect(-138,-7.4,-89,-2),
        rect(-137,4,-65,8.8),rect(-25,-26,-5,-6),rect(6,-23,28,-4),
        rect(6,8,34,32),rect(22,-13,57,15),rect(-18,7,-6,30)]

def replace(houses, trees):
    fronts=[]
    hand=[]
    def row(code,style,left,right,depth,height,setback,signs):
        u,v=left; e,f=right
        a=math.atan2(f-v,e-u)
        w=math.hypot(e-u,f-v)
        x,z=world((u+e+depth*math.sin(a))/2,(v+f-depth*math.cos(a))/2)
        hand.append([round(x,3),round(z,3),round(w,3),depth,round(a+TURN,6),100+len(fronts)])
        fronts.append(dict(code=code,style=style,h=height,inset=setback,signs=signs))
    # North: southern edge and bevel of OSM 1510172071. The two approaches
    # hit different chainages. Never continue the shops across the two alleys.
    row('N01','corner',(-27.7,-11.4),(-24.45,-12.65),8,8.96,2.4,[105])
    row('N02','corner',(-24.45,-12.65),(-21.65,-15.4),8,8.96,2.4,[106])
    row('N03','tea',(-21.65,-15.4),(-14.05,-21.68),10,8.73,2.15,[104,107])
    row('N04','corner',(-14.05,-21.68),(-10.5,-25.7),9,8.65,2.15,[1])
    row('N05','terrace',(-10.5,-25.7),(-9.7,-40.4),10,8.07,2.1,[6,14,7])
    row('N06','terrace',(-43.75,-11.4),(-27.7,-11.4),12,8.08,2.23,[3,10,108,23])
    row('N07','hood',(-50.5,-11.4),(-43.75,-11.4),12,8.32,2.1,[8,11])
    row('N08','balconies',(-59.9,-11.4),(-50.5,-11.4),12,8.17,2.1,[13,26,110])
    row('N09','bakery',(-63.65,-11.4),(-59.9,-11.4),11.7,7.62,.25,[109])
    row('N10','court',(-91.3,-17.6),(-68.4,-17.6),9,9.85,1.7,[7,13,20,6,15])
    row('N11','walk',(-114.2,-6.6),(-91.3,-6.6),10,7.84,1.86,[19,10,8,4,22])
    row('N12','walk',(-138.9,-5.1),(-114.2,-5.1),10,7.59,1.9,[0,31,3,18,21,12])
    # South: rounded return, two storeys with alternating open loggias.
    row('S00','sugar',(-14.7,33.9),(-13.2,19.15),10,8.28,2.1,[11,6,10])
    row('S01','corner',(-13.2,19.15),(-13.36,15.06),8.8,8.44,2.3,[111])
    row('S02','fan',(-13.36,15.06),(-15.46,11.15),8.6,8.44,2.3,[112])
    row('S03','wide',(-15.46,11.15),(-19.42,9.04),8.6,8.44,2.3,[1])
    row('S04','corner',(-19.42,9.04),(-23.55,8.46),9,8.44,2.3,[7])
    row('S05','arcade',(-23.55,8.46),(-44.9,8.46),10.85,8.18,2.12,[16,3,11,8,14])
    row('S06','arcade',(-44.9,8.46),(-66.62,8.46),11,8.01,2.12,[2,12,10,6,5])
    row('S07','pointed',(-70.7,8.45),(-83.5,8.45),11,8.76,.31,[4,17,24])
    row('S08','recess',(-83.5,8.45),(-91.6,8.45),11,8.9,.48,[10,30])
    row('S09','walk',(-91.6,8.45),(-105.7,8.45),10,8.51,.59,[3,113,13])
    row('S10','walk',(-105.7,7.27),(-118.1,7.27),10,7.84,.4,[21,7,8])
    row('S11','walk',(-118.1,7.27),(-137.45,7.27),10,7.54,.36,[9,12,14,27,23])
    # NE: water-washed stone corner tower and two wings, OSM way 1509403892.
    row('E01','westWing',(17.5,-47.7),(14.9,-21.34),20,15.44,2.8,[0,1,2,3,4,5])
    row('E02','hotel',(14.9,-21.34),(23.9,-12.3),17,19.24,2.6,[0,1,2])
    row('E03','eastWing',(23.9,-12.3),(58.4,-8.9),21,19.04,2.95,[0,1,2,3,4,5,6,7,8])
    # SE: OSM 1509435143 is inside the buffered roadway. Frontage kept
    # at least a walking lane beyond asphalt, preserving its diagonal.
    row('E04','eastArc',(60.2,16.22),(32.6,13.67),14,9.29,2.46,[11,1,13,2,5,6])
    row('E05','eastArc',(32.6,13.67),(6.65,32.01),15,9.29,2.46,[13,1,4,12,5,22,10])
    row('E06','eastArc',(6.65,32.01),(4.12,53.2),11.5,9.29,2.46,[7,10,9,26,4])
    row('P01','kiosk',(-14.5,-9.85),(-10.3,-13.65),2.88,3.12,0,[114])
    # Deliberate replacement after sampling keeps the layout elsewhere unchanged.
    managed=union_all([quad(h) for h in hand]+[rect(-90.9,-17.8,-66,-2),rect(-64,-12,-9,-4),
             rect(-25,-22,-8,-10),rect(16,-42,54,-12),rect(7,18,46,42)]).buffer(.08)
    kept=[(i,h) for i,h in enumerate(houses) if h[0]<-159 or h[0]>86 or abs(h[1])>86 or not managed.intersects(quad(h))]
    trees=[(x,z) for x,z in trees if not managed.intersects(Point(x,z).buffer(1.3))]
    return ([h for i,h in kept]+hand,trees,fronts,[i for i,h in kept])

