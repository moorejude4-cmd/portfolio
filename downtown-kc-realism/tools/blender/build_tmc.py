"""T-Mobile Center skin: reflective mosaic of grey and blue-grey glass panels (Mapillary 2020 on Grand)."""
import bpy, bmesh, math, random
import numpy as np, cv2, cairocffi as cairo
from mathutils import Vector
T='/home/claude/hd/tex/'; random.seed(8)
W,H=512,512   # 6 m x 6 m tile, panels 1.5 x 1.0 m
s=cairo.ImageSurface(cairo.FORMAT_ARGB32,W,H); c=cairo.Context(s); c.scale(W/6,H/6)
for i in range(2):
    for j in range(4):
        t=random.random(); g=0.14+0.30*t; b=g+random.uniform(0.0,0.05)
        grad=cairo.LinearGradient(0,j*1.5,0,j*1.5+1.5); grad.add_color_stop_rgb(0,g+0.10,g+0.11,b+0.12); grad.add_color_stop_rgb(1,g-0.06,g-0.05,b-0.04)
        c.set_source(grad); c.rectangle(i*3,j*1.5,3,1.5); c.fill()
c.set_source_rgb(0.12,0.12,0.13)
for i in range(3): c.rectangle(i*3-0.03,0,0.06,6); c.fill()
for j in range(5): c.rectangle(0,j*1.5-0.025,6,0.05); c.fill()
a=np.frombuffer(s.get_data(),np.uint8).reshape(H,W,4)[:,:,[2,1,0]]
cv2.imwrite(T+'tmc_mosaic.png',cv2.cvtColor(np.ascontiguousarray(a),cv2.COLOR_RGB2BGR))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath='/home/claude/portfolio/downtown-kc/Downtown_KC.glb')
o=bpy.data.objects['T-Mobile Center']; M=o.matrix_world; R=M.to_3x3()
mt=bpy.data.materials.new('HD tmc glass mosaic'); mt.use_nodes=True; nt=mt.node_tree; b=nt.nodes['Principled BSDF']
b.inputs['Roughness'].default_value=.08; b.inputs['Metallic'].default_value=.7
t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(T+'tmc_mosaic.png'); nt.links.new(t.outputs['Color'],b.inputs['Base Color'])
mb=bpy.data.materials.new('HD tmc base'); mb.use_nodes=True; bb=mb.node_tree.nodes['Principled BSDF']; bb.inputs['Base Color'].default_value=(0.10,0.11,0.12,1); bb.inputs['Roughness'].default_value=.3; bb.inputs['Metallic'].default_value=.4
out={'glass mosaic':bmesh.new(),'base':bmesh.new()}; seen=set()
for p in o.data.polygons:
    n=(R@p.normal).normalized()
    if abs(n.z)>0.2 or p.area<3: continue
    vs=[M@o.data.vertices[i].co for i in p.vertices]
    key=tuple(round(x,1) for x in (sum(v.x for v in vs)/len(vs),sum(v.y for v in vs)/len(vs),sum(v.z for v in vs)/len(vs)))
    if key in seen: continue
    seen.add(key)
    zs=[v.z for v in vs]; k='glass mosaic' if max(zs)>8 else 'base'
    tdir=Vector((-n.y,n.x,0))
    bm=out[k]; uvl=bm.loops.layers.uv.verify()
    f=bm.faces.new([bm.verts.new(v+n*0.08) for v in vs])
    for l in f.loops: l[uvl].uv=(l.vert.co.dot(tdir)/6.0,l.vert.co.z/6.0)
for o2 in list(bpy.data.objects): bpy.data.objects.remove(o2)
for k,bm in out.items():
    me=bpy.data.meshes.new(k); bm.normal_update(); bm.to_mesh(me); bm.free(); me.materials.append(mt if k=='glass mosaic' else mb)
    ob=bpy.data.objects.new(f'HD T-Mobile Center - {k}',me); bpy.context.collection.objects.link(ob)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath='/home/claude/hd/tmobile_hd.glb',export_format='GLB',use_selection=True)
print('faces',len(seen))
