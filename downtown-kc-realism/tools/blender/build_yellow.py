"""Double yellow centre lines: each single strip of 'Two-way center lines' becomes two parallel strips with a gap."""
import bpy, bmesh
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath='/home/claude/portfolio/downtown-kc/Downtown_KC.glb')
o = bpy.data.objects['Two-way center lines']; M = o.matrix_world
out = bmesh.new()
for p in o.data.polygons:
    vs = [M @ o.data.vertices[i].co for i in p.vertices]
    edges = [(vs[i], vs[(i + 1) % 3]) for i in range(3)]
    a, b = max(edges, key=lambda e: (e[1] - e[0]).length)
    d = (b - a); d.z = 0
    if d.length < 1e-4: continue
    n = Vector((-d.y, d.x, 0)).normalized()
    for s in (-0.115, 0.115):
        out.faces.new([out.verts.new(v + n * s + Vector((0, 0, 0.002))) for v in vs])
for ob in list(bpy.data.objects): bpy.data.objects.remove(ob)
m = bpy.data.materials.new('HD double yellow'); m.use_nodes = True; bsdf = m.node_tree.nodes['Principled BSDF']
bsdf.inputs['Base Color'].default_value = (0.86, 0.62, 0.08, 1); bsdf.inputs['Roughness'].default_value = .7
me = bpy.data.meshes.new('yy'); out.normal_update(); out.to_mesh(me); out.free(); me.materials.append(m)
for poly in me.polygons:
    if poly.normal.z < 0: poly.flip()
ob = bpy.data.objects.new('HD Road markings - double yellow canopy', me); bpy.context.collection.objects.link(ob)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath='/home/claude/hd/double_yellow_hd.glb', export_format='GLB', use_selection=True)
print('tris', len(me.polygons))
