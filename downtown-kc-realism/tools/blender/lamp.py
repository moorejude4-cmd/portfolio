import bpy, bmesh, math
from mathutils import Vector, Matrix
bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(n,c,r=.45,m=.6,e=None,es=0):
    M=bpy.data.materials.new(n); M.use_nodes=True; b=M.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=r; b.inputs['Metallic'].default_value=m
    if e: b.inputs['Emission Color'].default_value=(*e,1); b.inputs['Emission Strength'].default_value=es
    return M
IRON=mat('lamp iron',(0.025,0.027,0.03)); GLOW=mat('lamp glass',(0.9,0.85,0.7),.3,0,(1,0.85,0.6),3.0); RED=mat('banner red',(0.55,0.03,0.04),.8,0)
parts={'iron':[], 'glow':[], 'banner':[]}
def add(kind,op,**kw):
    op(**kw); o=bpy.context.active_object; parts[kind].append(o); return o
C=bpy.ops.mesh.primitive_cylinder_add; S=bpy.ops.mesh.primitive_uv_sphere_add; K=bpy.ops.mesh.primitive_cone_add; B=bpy.ops.mesh.primitive_cube_add
# base + fluted shaft
add('iron',C,vertices=12,radius=0.24,depth=0.5,location=(0,0,0.25))
add('iron',C,vertices=12,radius=0.17,depth=0.35,location=(0,0,0.67))
add('iron',C,vertices=16,radius=0.085,depth=6.4,location=(0,0,4.0))
for z in (1.0,2.2): add('iron',C,vertices=12,radius=0.12,depth=0.08,location=(0,0,z))
add('iron',S,segments=10,ring_count=6,radius=0.13,location=(0,0,7.25))
add('iron',K,vertices=10,radius1=0.06,radius2=0.0,depth=0.35,location=(0,0,7.5))
# two curved arms with pendant bell lanterns
for sgn in (1,-1):
    for i in range(8):
        t=i/7; x=sgn*(0.1+1.0*t); z=6.9+0.45*math.sin(t*math.pi*0.9)
        add('iron',S,segments=6,ring_count=4,radius=0.05,location=(x,0,z))
    x=sgn*1.12
    add('iron',C,vertices=6,radius=0.02,depth=0.35,location=(x,0,6.95))
    add('iron',K,vertices=14,radius1=0.32,radius2=0.08,depth=0.42,location=(x,0,6.62))   # bell hood
    add('glow',C,vertices=14,radius=0.24,depth=0.22,location=(x,0,6.32))
    add('iron',C,vertices=14,radius=0.27,depth=0.04,location=(x,0,6.2))
# banner arms + red banners (one each side)
for sgn in (1,-1):
    for z in (3.0,5.0): add('iron',C,vertices=6,radius=0.025,depth=0.75,location=(0,sgn*0.4,z),rotation=(math.pi/2,0,0))
    add('banner',B,location=(0,sgn*0.42,4.0),scale=(0.012,0.33,0.98))
objs={}
for k,lst in parts.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in lst: o.select_set(True)
    bpy.context.view_layer.objects.active=lst[0]; bpy.ops.object.join(); o=bpy.context.active_object
    o.name='lamp_'+k; o.data.materials.clear(); o.data.materials.append({'iron':IRON,'glow':GLOW,'banner':RED}[k]); objs[k]=o
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath='/home/claude/hd/lamp_hd.glb',export_format='GLB',use_selection=True)
print({k:len(o.data.polygons) for k,o in objs.items()})
