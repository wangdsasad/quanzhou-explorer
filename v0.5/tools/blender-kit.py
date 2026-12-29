"""Blender 5.2, headless authoring aid for the master biped.
Coordinates in the data sheets are glTF metres, Y up and +Z forward.
Open the resulting .blend to edit the geometry and vertex groups normally.
No Python, drivers, animation or custom extensions are packed into the files.
"""
import bpy
import json
import math
import sys
from mathutils import Vector, Euler
from pathlib import Path

def xyz(p):
    return Vector((p[0], -p[2], p[1]))

def linear(c):
    def channel(n):
        n = int(n, 16) / 255
        return n / 12.92 if n <= .04045 else ((n+.055)/1.055)**2.4
    return Vector(tuple(channel(c[i:i+2]) for i in (0, 2, 4)))

def skeleton(spec, model=None):
    create = model is None
    if create:
        arm = bpy.data.armatures.new('QZ Biped 2')
        model = bpy.data.objects.new('QZ_Biped', arm)
        bpy.context.collection.objects.link(model)
    else:
        arm = model.data
    bpy.context.view_layer.objects.active = model
    model.select_set(True)
    model.show_in_front = True
    arm.display_type = 'STICK'
    bpy.ops.object.mode_set(mode='EDIT')
    def bone(name, parent, start, end):
        b = arm.edit_bones.new(name) if create else arm.edit_bones[name]
        if not create:
            assert (b.parent.name if b.parent else None) == parent
        b.head = xyz(start)
        b.tail = xyz(end)
        if create and parent:
            b.parent = arm.edit_bones[parent]
        if create:
            b.use_connect = False
        return b
    h, s, c, n, t, top, mouth, seat = spec['trunk']
    bone('Root', None, [0,0,0], [0,.12,0])
    bone('Hips', 'Root', [0,h,0], [0,s,0])
    bone('Spine','Hips',[0,s,0],[0,c,0])
    bone('Chest','Spine',[0,c,0],[0,n,0])
    bone('Neck','Chest',[0,n,0],[0,t,0])
    bone('Head','Neck',[0,t,0],[0,top,0])
    bone('Mouth','Head',mouth,Vector(mouth)+Vector((0,0,.045)))
    bone('Seat','Hips',seat,Vector(seat)+Vector((0,0,.045)))
    for sign, side in [(1,'_L'),(-1,'_R')]:
        def mirrored(p):
            return Vector((sign*p[0],p[1],p[2]))
        a,b,d,g = map(mirrored,spec['arm'])
        l,k,f,toe = map(mirrored,spec['leg'])
        bone('UpperArm'+side,'Chest',a,b)
        bone('Forearm'+side,'UpperArm'+side,b,d)
        bone('Hand'+side,'Forearm'+side,d,d+(g-d)*2)
        bone('Grip'+side,'Hand'+side,g,g+Vector((0,0,.04)))
        bone('Thigh'+side,'Hips',l,k)
        bone('Shin'+side,'Thigh'+side,k,f)
        bone('Foot'+side,'Shin'+side,f,toe)
    bpy.ops.object.mode_set(mode='OBJECT')
    return model

def mesh_sheet(model, sheet):
    palette = sheet['colors']
    materials = {}
    def material(key):
        if key not in materials:
            mat = bpy.data.materials.new(key)
            mat.use_nodes = True
            bs = mat.node_tree.nodes.get('Principled BSDF')
            color = mat.node_tree.nodes.new('ShaderNodeVertexColor')
            color.layer_name = 'Color'
            color.location = (-440,280)
            mat.node_tree.links.new(color.outputs['Color'],bs.inputs['Base Color'])
            bs.inputs['Roughness'].default_value = sheet.get('finishes',{}).get(key,.68)
            bs.inputs['Specular IOR Level'].default_value = .23
            materials[key] = mat
        return materials[key]
    for part in sheet['parts']:
        for sign in ([1,-1] if part.get('pair') else [1]):
            sides = part.get('n',20)
            faces,verts,weights,colors = [],[],[],[]
            def row(r):
                w = r[5] if len(r)>5 and r[5] else part['bind']
                if isinstance(w,str):
                    w = {w:1.}
                col = r[6] if len(r)>6 else part['color']
                return Vector(r[:3]),Vector(r[3:5]),w,linear(palette.get(col,col))
            def mix(a,b,t):
                keys = sorted(set(a[2]) | set(b[2]))
                ws = {k:(1-t)*a[2].get(k,0)+t*b[2].get(k,0) for k in keys}
                return (a[0].lerp(b[0],t),a[1].lerp(b[1],t),ws,a[3].lerp(b[3],t))
            if 'ellipsoid' in part:
                x,y,z,w,h,d = part['ellipsoid']
                rings = []
                steps = part.get('steps',max(8,sides//2))
                for i in range(steps+1):
                    a = math.pi*(i/steps-.5)
                    r = max(.001,math.cos(a))
                    rings.append(row([x,y+h*math.sin(a),z,w*r,d*r]))
            else:
                rings = list(map(row,part['rings']))
            for level in range(part.get('smooth',0)):
                rings = [rings[0]]+[mix(a,b,t) for a,b in zip(rings,rings[1:]) for t in (.25,.75)]+[rings[-1]]
            axis = Vector(part.get('axis',[0,1,0])).normalized()
            ref = Vector(part.get('across',[1,0,0]))
            center = Vector(part.get('pivot',part.get('ellipsoid',[0,0,0])[:3]))
            rotation = Euler(tuple(map(math.radians,part.get('turn',[0,0,0])))).to_matrix()
            # Soft ellipsoidal masks paint vertex colours without a texture.
            masks = [(Vector(m['center']), Vector(m['radii']), linear(palette.get(m['color'],m['color'])),
                      m.get('softness',.15), m.get('opacity',1)) for m in part.get('paint',[])]
            for j,(p,rad,ws,col) in enumerate(rings):
                if part.get('sweep'):
                    axis = (rings[min(j+1,len(rings)-1)][0]-rings[max(j-1,0)][0]).normalized()
                v = axis.cross(ref).normalized()
                u = v.cross(axis).normalized()
                for i in range(sides):
                    a = 2*math.pi*i/sides
                    point = p+rad.x*math.cos(a)*u+rad.y*math.sin(a)*v
                    point = center + rotation @ (point-center)
                    color = col
                    for origin,radii,tint,soft,opacity in masks:
                        r = math.sqrt(sum(((point[k]-origin[k])/radii[k])**2 for k in range(3)))
                        t = min(1.,max(0.,(1.-r)/soft))
                        color = color.lerp(tint,t*t*(3-2*t)*opacity)
                    point.x *= sign
                    verts.append(xyz(point))
                    colors.append((*color,1))
                    weights.append(ws)
                    if j:
                        k = (j-1)*sides+i
                        l = (j-1)*sides+(i+1)%sides
                        faces.append((k,l,l+sides,k+sides))
            faces.extend([tuple(reversed(range(sides))), tuple(range(len(verts)-sides,len(verts)))])
            if sign<0:
                faces = [tuple(reversed(f)) for f in faces]
            data = bpy.data.meshes.new(part['name'])
            data.from_pydata(verts,[],faces)
            data.update()
            attr = data.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
            for k,color in enumerate(colors):
                attr.data[k].color = color
            data.materials.append(material(part.get('finish','Matte')))
            for poly in data.polygons:
                poly.use_smooth = True
            name = part['name'] + (('_L' if sign==1 else '_R') if part.get('pair') else '')
            obj = bpy.data.objects.new(name,data)
            bpy.context.collection.objects.link(obj)
            obj.parent = model
            groups = {}
            for i,ws in enumerate(weights):
                for key,val in ws.items():
                    joint = key if sign==1 else key.replace('_L','_R')
                    assert joint in model.data.bones and 0<=val<=1
                    if val<=1e-6:
                        continue
                    if joint not in groups:
                        groups[joint] = obj.vertex_groups.new(name=joint)
                    groups[joint].add([i],val,'REPLACE')
            obj.modifiers.new('Skin','ARMATURE').object = model

def build(source, target):
    sheet = json.loads(Path(source).read_text(encoding='utf-8-sig'))
    if 'geometry' in sheet:
        shared = Path(source).resolve().parent/sheet['geometry']
        sheet = {**json.loads(shared.read_text(encoding='utf-8-sig')), **sheet}
    if 'template' in sheet:
        path = Path(source).resolve().parent/sheet['template']
        bpy.ops.wm.open_mainfile(filepath=str(path),load_ui=False,use_scripts=False)
        model = bpy.data.objects['QZ_Biped']
        for ob in list(bpy.context.scene.objects):
            if ob.type=='MESH':
                bpy.data.objects.remove(ob,do_unlink=True)
        bpy.data.orphans_purge(do_recursive=True)
        if 'proportions' in sheet:
            skeleton(sheet['proportions'],model)
    else:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        model = skeleton(sheet)
    mesh_sheet(model,sheet)
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active = model
    bpy.context.scene.unit_settings.system = 'METRIC'
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                space = area.spaces.active
                space.shading.color_type = 'VERTEX'
                space.shading.light = 'STUDIO'
                space.overlay.show_floor = False
                space.overlay.show_axis_x = space.overlay.show_axis_y = False
                space.overlay.show_bones = 'template' not in sheet
                space.region_3d.view_location = (0,0,.89)
                space.region_3d.view_distance = 3.1
                space.region_3d.view_rotation = Euler((math.radians(83),0,math.radians(13))).to_quaternion()
                space.region_3d.view_perspective = 'ORTHO'
    bpy.context.preferences.filepaths.save_version = 0
    path = Path(target).resolve()
    path.parent.mkdir(exist_ok=True,parents=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(path.with_suffix('.blend')),compress=True)
    # Keep separate editable parts in the source. Merge the export copy so
    # there is one draw per material, even on a many-piece character.
    meshes = [obj for obj in bpy.context.scene.objects if obj.type=='MESH']
    for obj in meshes:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    if len(meshes)>1:
        bpy.ops.object.join()
    bpy.context.view_layer.objects.active.name = 'Skin'
    bpy.ops.export_scene.gltf(filepath=str(path.with_suffix('.glb')),export_format='GLB',
        export_animations=False,export_skins=True,export_vertex_color='ACTIVE',export_def_bones=False,
        export_yup=True,export_leaf_bone=False,export_influence_nb=4,export_cameras=False,export_lights=False)

if __name__=='__main__':
    build(*sys.argv[sys.argv.index('--')+1:])
