"""Quanzhou heritage workshop. Native Blender units are metres, front = -Y.
Separate editable parts per storey, finish and function. Baked tileable textures.
Run with the project Blender launcher in background mode via author.py.
"""
import bpy, math, sys, random, json
from math import pi, tau, sin, cos, sqrt, atan2
import numpy as np
from pathlib import Path
from mathutils import Vector as V
from collections import defaultdict
from contextlib import contextmanager

root=Path(__file__).resolve().parents[2]
work=root.parents[1]/'workspace'/'泉州地标'
work.mkdir(exist_ok=True,parents=True)
out=work/'export'
out.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
scene.unit_settings.scale_length=1.
bpy.context.preferences.filepaths.save_version=0
bpy.context.preferences.edit.use_global_undo=False
rng=random.Random(1807)
def rgb(code):
    return tuple(((int(code[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4))
def image(name, pixels, linear):
    n=pixels.shape[0]
    im=bpy.data.images.new(name,n,n,alpha=False)
    im.colorspace_settings.name='Non-Color' if linear else 'sRGB'
    # Write quantized bytes in the image's native colour space.
    rgba=np.ones((n,n,4),np.float32)
    rgba[:,:,:3]=np.clip(pixels,0,1)
    im.pixels.foreach_set(rgba.ravel())
    im.update()
    im.file_format='PNG'
    im.pack()
    return im
quarryResolution=384
def quarry(name,base,seed,grain):
    # Periodic, band-limited stains with fine quartz and feldspar.
    n=quarryResolution
    g=np.random.default_rng(seed)
    def field(k):
        grid=g.standard_normal((k,k))
        t=np.arange(n)*k/n
        i=t.astype(int)%k;j=(i+1)%k
        a=t-i;a=a*a*(3-2*a)
        u=grid[i,:]*(1-a[:,None])+grid[j,:]*a[:,None]
        return u[:,i]*(1-a)+u[:,j]*a
    mineral=field(109)
    veins=field(13)
    pores=g.standard_normal((n,n))
    stain=field(4)*.045+field(24)*.026+.048*veins
    h=grain*(pores*.062+mineral*.063+field(57)*.03+.12*(pores>1.49)-.18*(mineral<-1.15))
    col=np.array([int(base[i:i+2],16)/255 for i in (0,2,4)])
    tone=col+(h+stain)[:,:,None]+veins[:,:,None]*np.array([.009,.002,-.012])
    nx=(np.roll(h,1,1)-np.roll(h,-1,1))*.92
    ny=(np.roll(h,1,0)-np.roll(h,-1,0))*.92
    normal=np.stack([nx,ny,np.ones_like(ny)],-1)
    normal=normal/np.linalg.norm(normal,axis=-1,keepdims=True)
    return image(name+' · 石色',tone,False),image(name+' · 凿痕',.5+normal*.5,True)
textures={}
mats={}
def material(key,code,rough=.8,metal=0.,stone=None):
    m=bpy.data.materials.new(key)
    m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Roughness'].default_value=rough
    bs.inputs['Metallic'].default_value=metal
    bs.inputs['Base Color'].default_value=(*rgb(code),1)
    m.diffuse_color=(*rgb(code),1)
    if stone:
        if stone not in textures:textures[stone]=quarry(*stone)
        diffuse,normal=textures[stone]
        nodes=m.node_tree.nodes;links=m.node_tree.links
        for j,im in enumerate((diffuse,normal)):
            node=nodes.new('ShaderNodeTexImage')
            node.image=im
            node.location=(-670,270-j*350)
            if j:
                norm=nodes.new('ShaderNodeNormalMap')
                norm.inputs['Strength'].default_value=.66;norm.location=(-350,-100)
                links.new(node.outputs[0],norm.inputs['Color'])
                links.new(norm.outputs[0],bs.inputs['Normal'])
            else:
                links.new(node.outputs[0],bs.inputs['Base Color'])
    m.use_backface_culling=True
    mats[key]=m
    return key

class Part:
    def __init__(self):
        self.vertices=[]; self.faces=[]; self.paint=[]
    def add(self,vs,faces,mat):
        offset=len(self.vertices)
        self.vertices.extend(vs)
        for f in faces:
            self.faces.append(tuple(i+offset for i in f));self.paint.append(mat)
    def finish(self,name,parent,collection):
        if not self.faces:return
        me=bpy.data.meshes.new(name)
        me.from_pydata(self.vertices,[],self.faces)
        me.update()
        if getattr(self,'smooth',False):
            me.polygons.foreach_set('use_smooth',np.ones(len(me.polygons),np.bool_))
        if hasattr(self,'tints'):
            attr=me.color_attributes.new(name='StoneTint',type='FLOAT_COLOR',domain='POINT')
            attr.data.foreach_set('color',np.asarray(self.tints,dtype=np.float32).ravel())
            me.color_attributes.active_color_index=0
        keys=list(dict.fromkeys(self.paint))
        for k in keys:me.materials.append(mats[k])
        ix={k:i for i,k in enumerate(keys)}
        me.polygons.foreach_set('material_index',np.array([ix[k] for k in self.paint],np.int32))
        # World-scaled box mapping. Keep the height continuous along masonry.
        if textures:
            norm=np.empty(len(me.polygons)*3,np.float32)
            me.polygons.foreach_get('normal',norm)
            counts=np.empty(len(me.polygons),np.int32);me.polygons.foreach_get('loop_total',counts)
            idx=np.empty(len(me.loops),np.int32);me.loops.foreach_get('vertex_index',idx)
            xyz=np.array(self.vertices,np.float32)[idx]
            axis=np.repeat(np.abs(norm.reshape((-1,3))).argmax(1),counts)
            uv=np.column_stack((np.where(axis==0,xyz[:,1],xyz[:,0]),np.where(axis==2,xyz[:,1],xyz[:,2])))/2.1
            lay=me.uv_layers.new(name='Masonry_2m10')
            lay.data.foreach_set('uv',uv.astype(np.float32).ravel())
        m=bpy.data.objects.new(name,me);collection.objects.link(m);m.parent=parent
        return m
sections=defaultdict(Part)
def segment(name):
    global part
    part=sections[name]
segment('基础')
ex=V((1,0,0));ey=V((0,1,0));ez=V((0,0,1))
def box(p,d,mat,a=0):
    x,y,z=p;w,l,h=(s/2 for s in d)
    c=cos(a);s=sin(a)
    vs=[(x+c*i-s*j,y+s*i+c*j,z+k) for k in (-h,h) for i,j in [(-w,-l),(w,-l),(w,l),(-w,l)]]
    part.add(vs,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],mat)
def tube(p,q,r,mat,n=6,end=None,phase=0,caps=True):
    p,q=V(p),V(q);v=q-p
    if v.length<1e-6:return
    v.normalize();u=(v.cross(ez) if abs(v.z)<.95 else ex-v*v.x).normalized()
    w=v.cross(u);rr=r if end is None else end
    ring=[cos(tau*i/n+phase)*u+sin(tau*i/n+phase)*w for i in range(n)]
    faces=[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
    if caps:faces.extend([tuple(reversed(range(n))),tuple(range(n,n*2))])
    part.add([tuple(p+r*e) for e in ring]+[tuple(q+rr*e) for e in ring],faces,mat)
def rod(p,q,w,mat,end=None):
    tube(p,q,w*.707107,mat,4,None if end is None else end*.707107,pi/4)
def lathe(x,y,rows,mat,n=8,phase=pi/8,caps=True):
    vs=[(x+r*cos(tau*i/n+phase),y+r*sin(tau*i/n+phase),z) for z,r in rows for i in range(n)]
    faces=[(k+i,k+(i+1)%n,k+(i+1)%n+n,k+i+n) for k in range(0,len(vs)-n,n) for i in range(n)]
    if caps:faces.extend([tuple(reversed(range(n))),tuple(range(len(vs)-n,len(vs)))])
    part.add(vs,faces,mat)
def oval(p,r,mat,n=6,m=4,a=0):
    x,y,z=p;w,l,h=r
    vs=[(x,y,z-h)]
    for j in range(1,m):
        t=pi*j/m
        for i in range(n):
            u=w*sin(t)*cos(tau*i/n);v=l*sin(t)*sin(tau*i/n)
            vs.append((x+cos(a)*u-sin(a)*v,y+sin(a)*u+cos(a)*v,z-h*cos(t)))
    top=len(vs);vs.append((x,y,z+h))
    faces=[(0,1+(i+1)%n,1+i) for i in range(n)]
    faces+=[(k+i,k+(i+1)%n,k+n+(i+1)%n,k+n+i) for k in range(1,top-n,n) for i in range(n)]
    faces+=[(top-n+i,top-n+(i+1)%n,top) for i in range(n)]
    part.add(vs,faces,mat)
class Facade:
    def __init__(self,a,r,z=0,x=0,y=0):
        self.a=a;self.t=V((cos(a),sin(a),0));self.n=V((sin(a),-cos(a),0));self.o=V((x,y,z))+r*self.n
    def __call__(self,u,v,z):
        return self.o+self.t*u+self.n*v+ez*z
    def block(self,u,v,z,w,d,h,mat):
        box(self(u,v,z),(w,d,h),mat,self.a)
    def ball(self,u,v,z,w,d,h,mat,n=6,m=4):
        oval(self(u,v,z),(w,d,h),mat,n,m,self.a)
    def line(self,p,q,r,mat,n=6,end=None):
        tube(self(*p),self(*q),r,mat,n,end)
    def beam(self,p,q,r,mat):
        rod(self(*p),self(*q),r,mat)
def panel(rows,mat,reverse=False):
    w=len(rows[0]);vs=sum(rows,[])
    faces=[(k+i,k+i+1,k+i+1+w,k+i+w) for k in range(0,len(vs)-w,w) for i in range(w-1)]
    part.add(vs,[tuple(reversed(f)) for f in faces] if reverse else faces,mat)
def finish(name,label,level):
    col=bpy.data.collections.new(label)
    scene.collection.children.link(col)
    parent=bpy.data.objects.new(label,None);col.objects.link(parent)
    parent['unit']='1m';parent['game_front']='+Z';parent['asset']=name
    for k,g in sections.items():g.finish(k,parent,col)
    bpy.context.view_layer.update()
    if level==0:
        scene.render.engine='BLENDER_EEVEE_NEXT'
        scene.world=bpy.data.worlds.new('霞光');scene.world.color=(.43,.5,.59)
        bpy.context.view_layer.objects.active=parent;parent.select_set(True)
        for screen in bpy.data.screens:
            for area in screen.areas:
                if area.type=='VIEW_3D':
                    space=area.spaces.active
                    space.overlay.show_overlays=False
                    space.shading.color_type='MATERIAL';space.shading.show_cavity=True
                    rv=space.region_3d
                    tallest=max(p[2] for s in sections.values() for p in s.vertices)
                    width=max(abs(p[0]) for s in sections.values() for p in s.vertices)
                    ymin=min(p[1] for s in sections.values() for p in s.vertices)
                    ymax=max(p[1] for s in sections.values() for p in s.vertices)
                    rv.view_location=(0,(ymin+ymax)*.5,tallest*.46)
                    rv.view_distance=max(tallest,width*2,(ymax-ymin)*.712)*1.55
                    rv.view_rotation=V((-0.46,1,-.26)).to_track_quat('-Z','Y')
                    space.clip_end=2000
        bpy.ops.wm.save_as_mainfile(filepath=str(work/(label+'.blend')),compress=True)
    # An instance set stays fully editable in the master. Only export its
    # prototype, since the game reconstructs the repeats on the GPU.
    for ob in list(col.objects):
        if ob.name.startswith('预览实例 · '):bpy.data.objects.remove(ob,do_unlink=True)
    dest=str(out/(name+'.glb'))
    bpy.ops.export_scene.gltf(filepath=dest,export_format='GLB',export_yup=True,export_animations=False,export_cameras=False,export_lights=False,export_extras=False,export_materials='EXPORT',export_texcoords=True,export_normals=True,export_tangents=False,export_apply=True)
    print('AUTHOR',name,len(sections),sum(len(f)-2 for s in sections.values() for f in s.faces),'triangles')
    for ob in list(col.objects):bpy.data.objects.remove(ob,do_unlink=True)
    bpy.data.collections.remove(col)
    sections.clear();mats.clear();textures.clear()
    rng.seed(1807)

@contextmanager
def section_at(title,x,y,z=0,a=0):
    """Local frame for one group of parts. x,y,z are Blender metres."""
    global part
    prev=part;outer=dict(sections)
    sections.clear();segment('构架')
    try:
        yield
    finally:
        local=list(sections.items());sections.clear();sections.update(outer)
        c=cos(a);s=sin(a)
        for name,mesh in local:
            if not mesh.faces:continue
            key=title+' · '+name
            if key in sections:raise ValueError('Duplicate part: '+key)
            mesh.vertices=[(x+u*c-v*s,y+u*s+v*c,z+h) for u,v,h in mesh.vertices]
            sections[key]=mesh
        part=prev
