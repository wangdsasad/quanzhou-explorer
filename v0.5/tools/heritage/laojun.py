"""Convert the authored sweep and loft profiles from hikeLaojun.ts into
editable stone carving groups. The relief, path and terrain keep one datum."""
from craft import *
import craft
def laojun(level):
    buf=(out/('carving-'+str(level)+'.bin')).read_bytes()
    count=np.frombuffer(buf,'<u4',count=1)[0].item()
    ends=np.frombuffer(buf,'<u4',count=2*count,offset=4).reshape(-1,2).astype(np.int64)
    n,m=map(int,ends[-1]);start=4+8*count
    verts=np.frombuffer(buf,'<f4',count=n*3,offset=start).reshape(n,3)
    colors=np.frombuffer(buf,'<f4',count=n*3,offset=start+n*12).reshape(n,3)
    faces=np.frombuffer(buf,'<u4',count=m*3,offset=start+n*24).reshape(m,3)
    keys=['01 岩体与面部','02 耳廓 眉眼与须髯','03 膝上袍褶','04 双手','05 前臂','06 盘膝与衣摆','07 腰带','08 扶手云纹']
    material('stone','b5ada1',.897,stone=('清源山花岗岩','b5ada1',944,.538) if level==0 else None)
    material('weathered','78776e')
    material('shadow','686959')
    material('moss','687053')
    # The surface colour is evaluated from the original height-dependent
    # profile. Add metric mineral normal detail without double-tinting it.
    mat=bpy.data.materials.new('清源山石刻')
    mat.use_nodes=True
    craft.mats['sculpt']=mat
    nodes=mat.node_tree.nodes;links=mat.node_tree.links
    bs=nodes.get('Principled BSDF')
    bs.inputs['Roughness'].default_value=.869
    col=nodes.new('ShaderNodeVertexColor');col.layer_name='StoneTint';col.location=(-521,254)
    links.new(col.outputs['Color'],bs.inputs['Base Color'])
    if level==0:
        img=nodes.new('ShaderNodeTexImage');img.image=list(craft.textures.values())[0][1];img.location=(-764,-286)
        normal=nodes.new('ShaderNodeNormalMap');normal.inputs['Strength'].default_value=.591;normal.location=(-331,-229)
        links.new(img.outputs['Color'],normal.inputs['Color']);links.new(normal.outputs['Normal'],bs.inputs['Normal'])
    x,z,front=verts.T
    grain=.018*np.cos(x*69+z*21)*np.sin(front*72-z*45)+.008*np.sin(102*x+49*front)
    streak=np.sin(13.1*x+1.79*z+np.sin(6*front))*np.cos(z*3.7+front*2.8)
    mineral=1.03+.071*streak+grain
    moss=np.clip((.7-z)*1.55,0,1)*np.maximum(0,np.sin(x*4.7+front*3.1))
    tint=np.clip(colors*mineral[:,None]*(1-moss[:,None]*np.array([.226,.117,.284])),.012,.956)
    # Add very shallow tooling marks to the base and robe only.
    eps=(.0028*np.sin(x*43+z*56)*np.cos(front*71)+.0045*streak)*np.clip((4-z)*.77,0,1) if not level else np.zeros(n)
    points=np.column_stack((x,-front+eps,z))
    rgba=np.column_stack((tint,np.ones(n)))
    for label,(a,i),(b,j) in zip(keys,ends,ends[1:]):
        if j==i:continue
        segment(label)
        piece=craft.part
        piece.add(points[a:b].tolist(),(faces[i:j].astype(np.int64)-a).tolist(),'sculpt')
        piece.smooth=True;piece.tints=rgba[a:b]
    segment('09 连体岩座')
    n=64 if not level else 24 if level==1 else 12
    rows=[]
    for h,rx,ry in [(-.182,4.247,3.461),(.087,4.26,3.414),(.281,4.163,3.379),(.438,3.931,3.213),(.521,3.77,3.012)]:
        row=[]
        for i in range(n):
            a=tau*i/n
            r=1+.026*sin(a*7+.284*h)+.015*cos(a*9)
            row.append((.09+rx*r*cos(a),.219+ry*r*sin(a),h+.037*sin(17*a)))
        rows.append(row+[row[0]])
    panel(rows,'stone');lathe(0,.311,[(.06,2.991),(.419,2.841)],'weathered',16)
    if level<2:
        for i in range(86 if level==0 else 18):
            a=rng.random()*tau
            x=4.15*cos(a);y=.226+3.277*sin(a)
            oval((x,y,rng.uniform(.04,.182)),(rng.uniform(.114,.252),rng.uniform(.073,.185),rng.uniform(.061,.172)),rng.choice(['weathered','moss','stone','shadow']),7,4,a)
    return '清源山老君岩石造像'
