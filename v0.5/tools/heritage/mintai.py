"""Retain the authored compound, terrace, stairs and skylight from museum/.
Material groups remain editable. Add ceramic joints, portal panels and brass
signwriting as actual geometry at the measured entrance, using local metres."""
from craft import *
import craft,ornament as art
from ornament import lettering

names={'stone':'石材与飞檐','roof':'红瓦挑檐与坡道','brick':'砖墙与门廊','plain':'梁架与主楼','window':'采光玻璃','silver':'栏杆与五金','ornament':'透空花饰','bronze':'铜件','pave':'台阶与石铺地','block':'勒脚与台基','glass':'夹层玻璃','lamp':'入口灯具','carpet':'入口铺花'}
def source(level):
    stem=out/('mintai-'+str(level))
    data=stem.with_suffix('.bin').read_bytes()
    offset=0
    for index,section in enumerate(json.loads(stem.with_suffix('.json').read_text())):
        kind=section['name']
        points=section['points'];n=section['faces']
        pos=np.frombuffer(data,'<f4',points*3,offset).reshape(points,3);offset+=points*12
        rgb=np.frombuffer(data,'<f4',points*3,offset).reshape(points,3);offset+=points*12
        faces=np.frombuffer(data,'<u4',n*3,offset).reshape(n,3);offset+=n*12
        key=('opal' if kind=='lamp' else 'museum_')+kind
        metal=kind in ('bronze','silver')
        glass=kind in ('glass','window')
        material(key,'ffffff',.25 if glass else .36 if metal else .768,.373 if glass else .647 if metal else 0)
        mat=craft.mats[key];nodes=mat.node_tree.nodes;links=mat.node_tree.links
        bs=nodes.get('Principled BSDF')
        attribute=nodes.new('ShaderNodeVertexColor');attribute.layer_name='StoneTint';attribute.location=(-489,197)
        links.new(attribute.outputs['Color'],bs.inputs['Base Color'])
        if kind in ['stone','pave','block'] and level==0:
            image=nodes.new('ShaderNodeTexImage');image.image=next(iter(craft.textures.values()))[1];image.location=(-811,-144)
            normal=nodes.new('ShaderNodeNormalMap');normal.inputs['Strength'].default_value=.327;normal.location=(-406,-233)
            links.new(image.outputs[0],normal.inputs['Color']);links.new(normal.outputs['Normal'],bs.inputs['Normal'])
        segment('%02d · '%(index+1)+names.get(kind,kind))
        part=craft.part
        x,y,z=pos.T
        part.add(np.column_stack((x,-z,y)).tolist(),faces.tolist(),key)
        values=rgb.copy()
        if kind=='window':values*=np.array([.846,.938,.986])
        if kind=='ornament':values*=np.array([.834,.733,.603])
        if kind=='carpet':values*=np.array([.43,.111,.051])
        if kind=='bronze':values*=np.array([1.,.743,.309])
        part.tints=np.column_stack((np.clip(values,0,1),np.ones(points)))
def motif(f,u,y,z,r):
    f.block(u,y,z,1.89*r,.043,1.89*r,'ornament')
    for j in range(4):
        a=j*pi/2
        def p(t):return (u+r*cos(t),y+.022,z+r*sin(t))
        f.line(p(a),p(a+pi/2),.061*r,'sand',5)
        f.line(p(a+.27),p(a+pi/2-.27),.063*r,'cream',5)
    f.ball(u,y+.041,z,r*.217,.058,r*.217,'cream',8,3)
def mintai(level):
    art.palette(level)
    material('ornament','955131')
    material('sand','f5e8cb')
    material('grout','ad3d25')
    material('border','883e27')
    material('brass','f6c450',.31,.548)
    source(level)
    segment('南立面 · 镌金馆名与贴面砖')
    f=Facade(0,40.2)
    if art.mid:
        lettering(f,'中国闽台缘博物馆',.031,.079,17.993,22.57,2.811,'bronze')
        lettering(f,'中国闽台缘博物馆',0,.135,18.031,22.57,2.811,'brass')
    if art.high:
        for j in range(26):
            y=14.763+j*.262
            f.block(0,-.025,y,31.478,.021,.012,'grout')
            for i in range(-18,19):
                f.block((i+.5*(j%2))* .838,-.023,y+.129,.009,.019,.253,'grout')
        for a in [0,pi]:
            f=Facade(a,0)
            for i in range(27):motif(f,(i-13)*1.33,22.281,25.67,.514)
            for j in [-1,1]:
                for i in range(4):motif(f,j*(7.12+i*1.71),40.227,21,.352)
                for i in range(13):
                    for k in range(3):
                        motif(f,j*(13.86+i*.715),36.201,9.86+k*1.84,.286)
            for j in [-1,1]:
                for i in range(4):
                    x=3.226+j*(i+1)*.931
                    for pos in [x,-x]:f.block(pos,.041+36.288,11.32,.029,.045,5.761,'bronze')
    if art.mid:
        segment('入口平台 · 菱形石嵌花')
        for j in [-1,1]:
            for i in range(4):
                y=j*(38.72+i*5.08)
                h=7.887 if art.high else 7.919
                for size,c,t in [(2.799,'sand',.0),(2.643,'red',.006),(1.902,'cream',.013),(1.719,'border',.02),(.969,'sand',.027),(.767,'ornament',.033)]:
                    box((0,y,h+t),(size,size,.012),c,pi/4)
                if art.high:
                    for k in range(12):
                        a=k*pi/6
                        oval((1.247*cos(a),y+1.247*sin(a),h+.051),(.16,.068,.018),'gold',6,3,a)
    return '中国闽台缘博物馆主楼'
