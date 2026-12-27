# Four straight-on views of each existing pedestrian, for FLUX to dress and for exact projection back onto the same mesh.
import bpy,math,numpy as np,json
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath='/home/claude/fx/game/assets/crowd.glb')
sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=20;sc.cycles.use_denoising=False;sc.render.resolution_x=336;sc.render.resolution_y=896;sc.view_settings.view_transform='Standard'
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1);w.node_tree.nodes['Background'].inputs[1].default_value=.95
cam=bpy.data.cameras.new('c');cam.type='ORTHO';cam.ortho_scale=1.96;co=bpy.data.objects.new('c',cam);sc.collection.objects.link(co);sc.camera=co;sc.render.film_transparent=True
G=[o for o in bpy.data.objects if o.name.startswith('guest')]
for o in G:
    for f in o.data.polygons:f.use_smooth=True
for o in G:
    for q in G:q.hide_render=q is not o
    c=sum((Vector(b) for b in o.bound_box),Vector())/8;c=o.matrix_world@c
    for k in range(4):   # front, his left, back, his right. The figures face -Y
        a=k*math.pi/2;d=Vector((math.sin(a),-math.cos(a),0));co.location=Vector((c.x,c.y,.9))+d*5;co.rotation_euler=(math.pi/2,0,a)
        sc.render.filepath=f'/home/claude/fx/ppl/{o.name}_{k}.png';bpy.ops.render.render(write_still=True)
    print(o.name,c[:])
