"""SW corner of 13th & Baltimore (1300 Baltimore). Was: 1300 block west of Main (13th to the Hilton, Main to Baltimore), rebuilt from Mapillary 2020 street photos on West 13th St.
Along 13th, Main to Baltimore: Yard House (1300 Main, red-brown brick, two tall storeys, big upper windows), a light grey
metal-and-glass box, a charcoal box with a red blade sign, then a beige precast tower at the Baltimore corner with a recessed
centre bay, stacked balconies and a dark cornice, and a lower beige wing set back behind the boxes. The rest of the block
(Main and Baltimore frontages toward the Hilton) stays three-storey red brick with storefronts, as in the Baltimore photos."""
import bpy, bmesh, math, random
import numpy as np, cv2, cairocffi as cairo
from mathutils import Vector
T = '/home/claude/hd/tex/'; UP = Vector((0, 0, 1)); NAME = 'HD 1300 Main block'; PX = 48
rng = np.random.default_rng(13); random.seed(13)

def save(n, a): cv2.imwrite(T + n, cv2.cvtColor(np.clip(a, 0, 255).astype(np.uint8), cv2.COLOR_RGB2BGR))
def surf(w, h):
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, int(w * PX), int(h * PX)); c = cairo.Context(s)
    c.translate(0, int(h * PX)); c.scale(PX, -PX); return s, c                       # metres, origin bottom-left, y up
def grab(s, base=None):
    a = np.frombuffer(s.get_data(), np.uint8).reshape(s.get_height(), s.get_width(), 4).astype(np.float32)
    rgb = a[:, :, [2, 1, 0]]; al = a[:, :, 3:4] / 255
    return rgb if base is None else base * (1 - al) + rgb
def brick(w, h, col):
    W, H = int(w * PX), int(h * PX); img = np.zeros((H, W, 3), np.float32); img[:] = np.array(col) * 255 * 0.66
    bw, bh = 0.20 * PX, 0.067 * PX
    for r in range(int(H / bh) + 1):
        y0 = int(r * bh); x = -(bw / 2) * (r % 2)
        while x < W:
            x0, x1 = int(max(x + 1, 0)), int(min(x + bw - 1, W))
            if x1 > x0: img[y0 + 1:min(y0 + int(bh) - 1, H), x0:x1] = np.array(col) * 255 * (0.84 + 0.28 * rng.random())
            x += bw
    return img + cv2.GaussianBlur(rng.normal(0, 1, (H, W)).astype(np.float32), (0, 0), 1.4)[:, :, None] * 7
def flat(w, h, col, joints=None, jcol=0.8):
    W, H = int(w * PX), int(h * PX); img = np.zeros((H, W, 3), np.float32); img[:] = np.array(col) * 255
    img += cv2.GaussianBlur(rng.normal(0, 1, (H, W)).astype(np.float32), (0, 0), 2.5)[:, :, None] * 4
    if joints:
        jx, jy = joints
        for x in np.arange(0, w, jx): img[:, int(x * PX):int(x * PX) + 2] *= jcol
        for y in np.arange(0, h, jy): img[H - int(y * PX) - 2:H - int(y * PX), :] *= jcol
    return img
def glass(c, x, y, w, h, frame=(0.08, 0.08, 0.09), lw=0.08, cols=1, rows=1, shade=0.0, top=(0.36, 0.42, 0.47)):
    g = cairo.LinearGradient(x, y + h, x + w * 0.4, y); t = random.uniform(-0.04, 0.05)
    g.add_color_stop_rgb(0, top[0] + t, top[1] + t, top[2] + t); g.add_color_stop_rgb(1, 0.09, 0.10, 0.11)
    c.rectangle(x, y, w, h); c.set_source(g); c.fill()
    if shade: c.set_source_rgba(0.88, 0.86, 0.80, 0.85); c.rectangle(x + 0.05, y + h * (1 - shade), w - 0.1, h * shade - 0.05); c.fill()
    c.set_source_rgb(*frame); c.set_line_width(lw); c.rectangle(x, y, w, h); c.stroke()
    for i in range(1, cols): c.move_to(x + i * w / cols, y); c.line_to(x + i * w / cols, y + h); c.stroke()
    for i in range(1, rows): c.move_to(x, y + i * h / rows); c.line_to(x + w, y + i * h / rows); c.stroke()


# Power & Light Apartments addition at the SW corner of 13th & Baltimore (Mapillary 2020/2018: warm tan precast,
# stacked black balconies, tan piers and dark storefront glass with raised planters along Baltimore). Height from the city model.
NAME = 'HD Power and Light Apartments'
TB = (0.66, 0.55, 0.42)
s, c = surf(6, 3.2); img = flat(6, 3.2, TB, (6.0, 3.2), 0.82)
glass(c, 0.5, 0.35, 2.4, 2.45, frame=(0.10, 0.10, 0.10), cols=2, top=(0.30, 0.33, 0.35))
glass(c, 3.6, 0.95, 1.6, 1.85, frame=(0.10, 0.10, 0.10), cols=1, top=(0.30, 0.33, 0.35))
c.set_source_rgb(*(v * 0.82 for v in TB)); c.rectangle(0, 0, 6, 0.28); c.fill()
save('pla_upper.png', grab(s, img))
s, c = surf(6, 5.0); img = flat(6, 5.0, (0.36, 0.30, 0.25), (6.0, 5.0), 0.8)
glass(c, 0.9, 0.0, 4.2, 4.0, frame=(0.06, 0.06, 0.06), cols=3, top=(0.28, 0.30, 0.31))
c.set_source_rgb(*TB); c.rectangle(0, 0, 0.9, 5.0); c.fill(); c.rectangle(5.1, 0, 0.9, 5.0); c.fill()
c.set_source_rgb(0.22, 0.19, 0.16); c.rectangle(0, 4.3, 6, 0.7); c.fill()
save('pla_base.png', grab(s, img))
# ---- geometry
bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(n, c=(1, 1, 1), r=.7, m=0, tex=None, es=0):
    M = bpy.data.materials.new('HD ' + n); M.use_nodes = True; nt = M.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = m
    if tex:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(T + tex); nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
        if es: nt.links.new(t.outputs['Color'], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = es
    return M
MAT = {'upper': mat('pl apartments precast', tex='pla_upper.png', r=.8), 'base': mat('pl apartments storefronts', tex='pla_base.png', r=.6),
       'roof': mat('pl apartments roof', (0.30, 0.30, 0.29), .95), 'cornice': mat('pl apartments cornice', (0.20, 0.17, 0.15), .6, .2),
       'balcony rails canopy': mat('pl apartments balcony rails', (0.05, 0.05, 0.05), .5, .6), 'slab canopy': mat('pl apartments balcony slabs', (0.36, 0.30, 0.24), .85),
       'planter': mat('pl apartments planters', (0.62, 0.55, 0.45), .85), 'shrubs canopy': mat('planter shrubs', (0.20, 0.32, 0.16), .9)}
bms = {k: bmesh.new() for k in MAT}
def face(k, pts, uvs):
    bm = bms[k]; uvl = bm.loops.layers.uv.verify(); f = bm.faces.new([bm.verts.new(p) for p in pts])
    for l, uv in zip(f.loops, uvs): l[uvl].uv = uv
    return f

yc13 = lambda x: -15.4 - 0.058 * (x + 100)
F = lambda x: yc13(x) - 9.5
xw = lambda y: -295.4 + 0.058 * (y + 21.2)                                     # Baltimore west frontage (city model)
x = -300.0
for _ in range(30): x = xw(F(x))
CE = Vector((x, F(x), 0)); CW = Vector((-338.7, F(-338.7), 0))
t = (CW - CE).normalized(); UL = (CW - CE).length; n = Vector((t.y, -t.x, 0))
if n.y < 0: n = -n
P = lambda u, d, z=0: CE + t * u + n * d + UP * z
DEEP = -(CE.y + 101.5)
def prism(k, u0, u1, d0, d1, z0, z1, mod_w=6.0, mod_h=None, roof='roof'):
    q = [(u0, d1), (u1, d1), (u1, d0), (u0, d0)]
    for i in range(4):
        (ua, da), (ub, db) = q[i], q[(i + 1) % 4]; L = abs(ub - ua) + abs(db - da)
        va, vb = ((z0 / mod_h, z1 / mod_h) if mod_h else (0, 1))
        face(k, [P(ua, da, z0), P(ub, db, z0), P(ub, db, z1), P(ua, da, z1)], [(0, va), (L / mod_w, va), (L / mod_w, vb), (0, vb)])
    if roof: face(roof, [P(u, d, z1) for u, d in q], [(0, 0)] * 4)
    face(roof or k, [P(u, d, z0) for u, d in reversed(q)], [(0, 0)] * 4)
H = 21.0
prism('base', 0, UL, DEEP, 0, 0, 5.0, 6.0)
prism('upper', 0, UL, DEEP, 0, 5.0, H, 6.0, 3.2)
prism('cornice', -0.7, UL + 0.7, DEEP - 0.7, 0.7, H, H + 1.1)
for f in range(5):
    z = 5.0 + f * 3.2 + 0.02
    for u0 in np.arange(1.0, UL - 5, 12.0):                                      # 13th St side, every other bay
        prism('slab canopy', u0, u0 + 4.2, 0, 1.4, z - 0.18, z, 4, roof='slab canopy')
        prism('balcony rails canopy', u0, u0 + 4.2, 1.35, 1.4, z, z + 1.05, 4, roof=None)
    for d0 in np.arange(-7.0, DEEP + 6, -12.0):                                  # Baltimore side
        prism('slab canopy', -1.4, 0, d0 - 4.2, d0, z - 0.18, z, 4, roof='slab canopy')
        prism('balcony rails canopy', -1.4, -1.35, d0 - 4.2, d0, z, z + 1.05, 4, roof=None)
for d0 in np.arange(-3.0, DEEP + 8, -9.0):                                       # raised planters along Baltimore
    prism('planter', -1.6, -0.3, d0 - 5.5, d0, 0, 0.75, 2, roof='planter'); prism('shrubs canopy', -1.5, -0.4, d0 - 5.4, d0 - 0.1, 0.75, 1.25, 2, roof='shrubs canopy')

objs = []
for k, bm in bms.items():
    if not bm.faces: continue
    me = bpy.data.meshes.new(k); bm.normal_update(); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new('tmp', me); bpy.context.collection.objects.link(ob); me.materials.append(MAT[k]); objs.append((ob, k))
for k in MAT:
    sel = [o for o, kk in objs if kk == k]
    if not sel: continue
    bpy.ops.object.select_all(action='DESELECT')
    for o in sel: o.select_set(True)
    bpy.context.view_layer.objects.active = sel[0]
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if len(sel) > 1: bpy.ops.object.join()
    bpy.context.active_object.name = f'{NAME} - {k}'
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath='/home/claude/hd/plapts_hd.glb', export_format='GLB', use_selection=True)
print('CE', tuple(round(v, 1) for v in CE), 'UL', round(UL, 1), 'DEEP', round(DEEP, 1))
