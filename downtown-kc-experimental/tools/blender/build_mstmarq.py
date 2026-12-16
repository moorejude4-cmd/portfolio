"""Mainstreet Theater corner marquee (Mapillary 2019, 14th & Main): curved canopy round the rotunda with a bright blue
LED fascia, bulb strips top and bottom, bulb-lit soffit, dark sign band above with white lettering."""
import bpy, bmesh, json, math
import numpy as np, cv2, cairocffi as cairo
from mathutils import Vector
T = '/home/claude/hd/tex/'; UP = Vector((0, 0, 1)); NAME = 'HD 1400 Main Street'

F = json.load(open('/home/claude/hd/fmst.json'))['1400 Main Street']; E = {tuple(e['mid']): e for e in F['edges']}
east = E[(-210.1, -201.0)]; north = E[(-232.5, -167.2)]
corner = Vector((max(east['a'][0], east['b'][0]), max(north['a'][1], north['b'][1]), 0))
c = corner + Vector((-6.2, -6.2, 0)); R = 7.6
# LED fascia texture: blue pixel field; sign band texture: white lettering on near-black
W, H = 2048, 160
a = np.zeros((H, W, 3), np.float32); a[:] = (230, 150, 40)
a[:, :, :] = np.array([235, 160, 40], np.float32)[None, None, :]                                  # BGR-agnostic below
img = np.zeros((H, W, 3), np.float32); img[:] = (30, 150, 235)
img += cv2.GaussianBlur(np.random.default_rng(3).normal(0, 1, (H, W)).astype(np.float32), (0, 0), 8)[:, :, None] * 18
img[::4, :] *= 0.7; img[:, ::4] *= 0.7
cv2.imwrite(T + 'mst_led.png', cv2.cvtColor(np.clip(img, 0, 255).astype(np.uint8), cv2.COLOR_RGB2BGR))
s = cairo.ImageSurface(cairo.FORMAT_ARGB32, 2048, 256); cx = cairo.Context(s); cx.set_source_rgb(0.06, 0.06, 0.07); cx.paint()
cx.select_font_face('DejaVu Serif', cairo.FONT_SLANT_ITALIC, cairo.FONT_WEIGHT_BOLD); cx.set_font_size(170)
xb, yb, w, h, _, _ = cx.text_extents('Mainstreet'); cx.move_to((2048 - w) / 2 - xb, 200); cx.set_source_rgb(0.97, 0.97, 0.95); cx.show_text('Mainstreet')
cv2.imwrite(T + 'mst_signband.png', cv2.cvtColor(np.frombuffer(s.get_data(), np.uint8).reshape(256, 2048, 4)[:, :, [2, 1, 0]].copy(), cv2.COLOR_RGB2BGR))
bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(n, c=(1, 1, 1), r=.5, m=0, tex=None, es=0):
    M = bpy.data.materials.new('HD ' + n); M.use_nodes = True; nt = M.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = m
    if tex:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(T + tex); nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
        if es: nt.links.new(t.outputs['Color'], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = es
    return M
MAT = {'marquee led sign': mat('mainstreet marquee led', tex='mst_led.png', es=1.6, r=.35),
       'marquee bulbs sign': mat('mainstreet marquee bulbs', tex='mid_bulbs.png', es=1.8),
       'marquee band sign': mat('mainstreet marquee sign band', tex='mst_signband.png', es=0.7),
       'marquee frame canopy': mat('mainstreet marquee frame', (0.08, 0.08, 0.09), .5, .6)}
bms = {k: bmesh.new() for k in MAT}
A0 = math.radians(45)                         # rotunda faces the corner (north-east)
SPAN = math.radians(75); N = 40; RO = R + 3.4
def ring(k, r, z0, z1, u_scale=1.0):
    bm = bms[k]; uvl = bm.loops.layers.uv.verify()
    for i in range(N):
        a0 = A0 - SPAN + 2 * SPAN * i / N; a1 = A0 - SPAN + 2 * SPAN * (i + 1) / N
        p0 = c + Vector((math.cos(a0), math.sin(a0), 0)) * r; p1 = c + Vector((math.cos(a1), math.sin(a1), 0)) * r
        f = bm.faces.new([bm.verts.new(p1 + UP * z0), bm.verts.new(p0 + UP * z0), bm.verts.new(p0 + UP * z1), bm.verts.new(p1 + UP * z1)])
        u0, u1 = i / N, (i + 1) / N
        for l, uv in zip(f.loops, [(u1 * u_scale, 0), (u0 * u_scale, 0), (u0 * u_scale, 1), (u1 * u_scale, 1)]): l[uvl].uv = uv
def sector(k, r0, r1, z, down=True):
    bm = bms[k]; uvl = bm.loops.layers.uv.verify()
    for i in range(N):
        a0 = A0 - SPAN + 2 * SPAN * i / N; a1 = A0 - SPAN + 2 * SPAN * (i + 1) / N
        q = [c + Vector((math.cos(a), math.sin(a), 0)) * r + UP * z for a, r in ((a0, r0), (a1, r0), (a1, r1), (a0, r1))]
        f = bm.faces.new([bm.verts.new(p) for p in (q if not down else q[::-1])])
        for l, uv in zip(f.loops, [(i / N * 8, 0), ((i + 1) / N * 8, 0), ((i + 1) / N * 8, 1), (i / N * 8, 1)]): l[uvl].uv = uv
ring('marquee led sign', RO, 4.15, 5.85)
ring('marquee bulbs sign', RO + 0.01, 5.85, 6.05, 10); ring('marquee bulbs sign', RO + 0.01, 3.95, 4.15, 10)
sector('marquee bulbs sign', R + 0.1, RO, 3.95, down=True)
sector('marquee frame canopy', R + 0.1, RO, 6.05, down=False)
ring('marquee band sign', RO - 0.9, 6.05, 7.4)
ring('marquee frame canopy', RO - 0.95, 6.05, 7.4)
for k, bm in bms.items():
    me = bpy.data.meshes.new(k); bm.normal_update(); bm.to_mesh(me); bm.free(); me.materials.append(MAT[k])
    ob = bpy.data.objects.new(f'{NAME} - {k}', me); bpy.context.collection.objects.link(ob)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath='/home/claude/hd/mainstreet_marquee_hd.glb', export_format='GLB', use_selection=True)
print('c', tuple(round(v, 1) for v in c))
