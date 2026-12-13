"""1300 block west of Main (13th to the Hilton, Main to Baltimore), rebuilt from Mapillary 2020 street photos on West 13th St.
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

# ---- facade textures (each one horizontal module, full height)
RB = (0.50, 0.27, 0.20)
s, c = surf(8, 10.4); img = brick(8, 10.4, RB)                               # Yard House: 8 m bay
glass(c, 0.5, 0.25, 7.0, 4.1, cols=4, rows=2, top=(0.30, 0.34, 0.37))
c.set_source_rgb(0.07, 0.07, 0.08); c.rectangle(0, 4.4, 8, 0.75); c.fill()      # black canopy fascia
for x in (0.7, 4.3):
    glass(c, x, 5.75, 3.0, 3.3, frame=(0.12, 0.12, 0.13), cols=2, rows=1, shade=random.uniform(.45, .75))
    c.set_source_rgb(0.78, 0.72, 0.62); c.rectangle(x - 0.15, 5.55, 3.3, 0.2); c.fill()
c.set_source_rgb(0.32, 0.32, 0.33); c.rectangle(0, 10.0, 8, 0.4); c.fill()
save('b13_yh.png', grab(s, img))
s, c = surf(8, 10.0); img = flat(8, 10.0, (0.62, 0.63, 0.62), (2.0, 1.25))      # grey metal box
for x in (0.4, 2.95, 5.5): glass(c, x, 5.4, 2.1, 3.6, frame=(0.55, 0.56, 0.56), rows=2)
for x, col in ((0.4, (0.72, 0.18, 0.20)), (2.95, (0.15, 0.32, 0.55)), (5.5, (0.85, 0.62, 0.15))):
    c.set_source_rgb(0.20, 0.20, 0.21); c.rectangle(x, 0.35, 2.1, 3.4); c.fill()
    c.set_source_rgb(*col); c.rectangle(x + 0.12, 0.5, 1.86, 3.1); c.fill()
    for k in range(4): c.set_source_rgba(1, 1, 1, 0.25 + 0.15 * k % 2); c.rectangle(x + 0.3, 0.9 + k * 0.6, 1.5 - 0.25 * k, 0.28); c.fill()
c.set_source_rgb(0.48, 0.49, 0.49); c.rectangle(0, 4.6, 8, 0.5); c.fill()
save('b13_grey.png', grab(s, img))
s, c = surf(8, 9.2); img = flat(8, 9.2, (0.13, 0.13, 0.14), (1.6, 9.2), 1.35)   # charcoal box
glass(c, 0.4, 0.25, 7.2, 3.6, frame=(0.05, 0.05, 0.05), cols=3, top=(0.28, 0.27, 0.25))
c.set_source_rgb(0.05, 0.05, 0.05); c.rectangle(0, 4.1, 8, 1.0); c.fill()
for k in range(32): c.set_source_rgb(1.0, 0.85, 0.55); c.arc(0.125 + k * 0.25, 4.6, 0.045, 0, 2 * math.pi); c.fill()
save('b13_dark.png', grab(s, img))
TAN = (0.76, 0.68, 0.55)                                                       # beige precast: 6 m x 3.3 m tile
s, c = surf(6, 3.3); img = flat(6, 3.3, TAN, (3.0, 3.3), 0.86)
for x in (0.7, 3.7): glass(c, x, 0.6, 1.6, 2.0, frame=(0.20, 0.20, 0.21), cols=2)
c.set_source_rgb(*(v * 0.88 for v in TAN)); c.rectangle(0, 0, 6, 0.3); c.fill()
save('b13_tan.png', grab(s, img))
s, c = surf(12, 12.0); img = brick(12, 12.0, (0.47, 0.25, 0.19))              # rest of the block
for x in (0.5, 4.5, 8.5): glass(c, x, 0.3, 3.2, 3.6, cols=2, top=(0.30, 0.34, 0.37))
c.set_source_rgb(0.10, 0.10, 0.11); c.rectangle(0, 4.1, 12, 0.5); c.fill()
for f in range(2):
    for k in range(4):
        x = 0.9 + k * 3.0; y = 5.3 + f * 3.3; glass(c, x, y, 1.3, 2.1, frame=(0.80, 0.78, 0.72), rows=2, shade=random.choice((0, 0, .4)))
        c.set_source_rgb(0.72, 0.66, 0.56); c.rectangle(x - 0.1, y - 0.15, 1.5, 0.15); c.fill()
c.set_source_rgb(0.62, 0.56, 0.46); c.rectangle(0, 11.4, 12, 0.6); c.fill()
save('b13_brick.png', grab(s, img))
s = cairo.ImageSurface(cairo.FORMAT_ARGB32, 1024, 96); c = cairo.Context(s); c.set_source_rgb(0.06, 0.06, 0.07); c.paint()
c.select_font_face('DejaVu Sans', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD); c.set_font_size(64)
xb, yb, w, h, _, _ = c.text_extents('YARD HOUSE'); c.move_to((1024 - w) / 2 - xb, 48 - yb - h / 2); c.set_source_rgb(0.95, 0.93, 0.88); c.show_text('YARD HOUSE')
save('b13_yhsign.png', grab(s))
s = cairo.ImageSurface(cairo.FORMAT_ARGB32, 128, 768); c = cairo.Context(s); c.set_source_rgb(0.78, 0.10, 0.08); c.paint()
c.set_source_rgb(0.98, 0.94, 0.88); c.set_line_width(6); c.rectangle(10, 10, 108, 748); c.stroke()
for k in range(24): c.set_source_rgb(1.0, 0.86, 0.58); c.arc(28, 40 + k * 29, 5, 0, 2 * math.pi); c.fill(); c.arc(100, 40 + k * 29, 5, 0, 2 * math.pi); c.fill()
save('b13_blade.png', grab(s))

# ---- geometry
bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(n, c=(1, 1, 1), r=.7, m=0, tex=None, es=0):
    M = bpy.data.materials.new('HD ' + n); M.use_nodes = True; nt = M.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = m
    if tex:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(T + tex); nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
        if es: nt.links.new(t.outputs['Color'], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = es
    return M
MAT = {'yard house brick': mat('yard house brick', tex='b13_yh.png', r=.85), 'grey metal': mat('grey metal box', tex='b13_grey.png', r=.55, m=.3),
       'charcoal': mat('charcoal box', tex='b13_dark.png', r=.6, m=.2), 'tan precast': mat('beige precast tower', tex='b13_tan.png', r=.8),
       'brick': mat('block brick', tex='b13_brick.png', r=.85), 'roof': mat('block roof', (0.30, 0.30, 0.29), .95),
       'dark glass': mat('tower glass', (0.12, 0.14, 0.16), .12, .4), 'cornice': mat('tower cornice', (0.16, 0.15, 0.14), .6, .3),
       'balcony rails canopy': mat('balcony rails', (0.06, 0.06, 0.06), .5, .6), 'slab canopy': mat('balcony slabs', (0.42, 0.37, 0.30), .85),
       'sign': mat('yard house sign', tex='b13_yhsign.png', es=.6), 'blade': mat('red blade sign', tex='b13_blade.png', es=1.2),
       'steel': mat('sign steel', (0.10, 0.10, 0.10), .5, .7)}
bms = {k: bmesh.new() for k in MAT}
def face(k, pts, uvs):
    bm = bms[k]; uvl = bm.loops.layers.uv.verify(); f = bm.faces.new([bm.verts.new(p) for p in pts])
    for l, uv in zip(f.loops, uvs): l[uvl].uv = uv
    return f

yc13 = lambda x: -15.4 - 0.058 * (x + 100)
F = lambda x: yc13(x) - 9.5                                                   # 13th St south sidewalk back edge
xm = lambda y: -201.7 + 0.054 * (y + 22.8)                                     # Main frontage (city model)
xb = lambda y: -276.4 + 0.054 * (y + 21.5)                                     # Baltimore frontage (city model)
def meet(line):
    x = -240.0
    for _ in range(30): x = line(F(x))
    return Vector((x, F(x), 0))
CM, CB = meet(xm), meet(xb)
t = (CB - CM).normalized(); UL = (CB - CM).length                             # t: west along 13th
n = Vector((t.y, -t.x, 0))
if n.y < 0: n = -n                                                             # n: north, out to the street
P = lambda u, d, z=0: CM + t * u + n * d + UP * z
DEEP = -(F(-204) + 102.0)                                                      # south end, next to the Hilton block

def prism(k, u0, u1, d0, d1, z0, z1, mod_w=8.0, mod_h=None, roof='roof'):
    q = [(u0, d1), (u1, d1), (u1, d0), (u0, d0)]                               # north, west, south, east walls in turn
    for i in range(4):
        (ua, da), (ub, db) = q[i], q[(i + 1) % 4]; L = abs(ub - ua) + abs(db - da)
        va, vb = (z0 / mod_h, z1 / mod_h) if mod_h else (0, 1)
        face(k, [P(ua, da, z0), P(ub, db, z0), P(ub, db, z1), P(ua, da, z1)], [(0, va), (L / mod_w, va), (L / mod_w, vb), (0, vb)])
    if roof: face(roof, [P(u, d, z1) for u, d in q], [(0, 0)] * 4)
    face(roof or k, [P(u, d, z0) for u, d in reversed(q)], [(0, 0)] * 4)
def plane(k, u, d, z0, z1, w, out=1, uv=((0, 0), (1, 0), (1, 1), (0, 1))):   # facade-parallel quad centred on u, facing +n (out=1)
    a, b = (u - w / 2, u + w / 2) if out > 0 else (u + w / 2, u - w / 2)
    face(k, [P(a, d, z0), P(b, d, z0), P(b, d, z1), P(a, d, z1)], uv)

U1, U2, U3 = 24.0, 40.0, 56.0
prism('yard house brick', 0, U1, -26, 0, 0, 10.4)
prism('grey metal', U1, U2, -22, 0, 0, 10.0)
prism('charcoal', U2, U3, -22, 0, 0, 9.2)
prism('tan precast', 26, U3, -42, -14, 0, 21.0, 6.0, 3.3)
prism('dark glass', U3 + 0.3, UL - 0.3, -29.7, -0.3, 0, 4.6, roof=None)
prism('tan precast', U3, UL, -30, 0, 4.6, 33.0, 6.0, 3.3)
prism('cornice', U3 - 0.8, UL + 0.8, -30.8, 0.8, 33.0, 34.3)
prism('brick', 0, UL, DEEP, -42, 0, 12.0, 12.0)
prism('brick', 0, 26, -42, -26, 0, 12.0, 12.0)
prism('brick', U3, UL, -42, -30, 0, 12.0, 12.0)
plane('sign', U1 / 2, 0.06, 4.45, 5.1, 7.5)                                    # Yard House fascia name
# tower: recessed centre bay with stacked balconies and an arched top, balconies on the Baltimore side too
UC = (U3 + UL) / 2; BW = 7.6
for e in (-1, 1): prism('tan precast', UC + e * (BW / 2 + 1.0) - 1.0, UC + e * (BW / 2 + 1.0) + 1.0, 0, 0.5, 4.6, 33.0, 6.0, 3.3, roof='tan precast')
plane('dark glass', UC, 0.03, 4.6, 29.2, BW)
bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=BW / 2, depth=0.06, location=P(UC, 0.03, 29.2), rotation=(math.pi / 2, 0, math.atan2(t.y, t.x)))
arc = bpy.context.active_object; bm = bmesh.new(); bm.from_mesh(arc.data)
bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0), plane_no=(0, -1, 0), clear_outer=True); bm.to_mesh(arc.data); bm.free()
arc.data.materials.append(MAT['dark glass']); arcs = [arc]
for f in range(1, 8):
    z = 4.6 + f * 3.3
    prism('slab canopy', UC - BW / 2, UC + BW / 2, 0, 1.3, z - 0.18, z, 4, roof='slab canopy')
    prism('balcony rails canopy', UC - BW / 2, UC + BW / 2, 1.25, 1.3, z, z + 1.05, 4, roof=None)
    for dd in (-24, -16, -8):
        prism('slab canopy', UL, UL + 1.3, dd - 5, dd, z - 0.18, z, 4, roof='slab canopy')
        prism('balcony rails canopy', UL + 1.25, UL + 1.3, dd - 5, dd, z, z + 1.05, 4, roof=None)
# red blade sign at the east end of the charcoal box, sticking out over the sidewalk
prism('blade', U3 - 1.6, U3 - 1.45, 0.3, 1.9, 4.2, 11.0, 1.0, roof=None)
prism('steel', U3 - 1.65, U3 - 1.4, 0.0, 0.3, 6.0, 6.2, roof='steel'); prism('steel', U3 - 1.65, U3 - 1.4, 0.0, 0.3, 9.4, 9.6, roof='steel')
uvl = bms['blade'].loops.layers.uv.verify()
for f2 in bms['blade'].faces:                                                  # map the blade art to both broad faces
    zs = [l.vert.co.z for l in f2.loops]
    for l in f2.loops:
        d = (l.vert.co - CM).dot(n); l[uvl].uv = ((d - 0.3) / 1.6, (l.vert.co.z - 4.2) / 6.8)

objs = []
for k, bm in bms.items():
    if not bm.faces: continue
    me = bpy.data.meshes.new(k); bm.normal_update(); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new('tmp', me); bpy.context.collection.objects.link(ob); me.materials.append(MAT[k]); objs.append((ob, k))
objs += [(a, 'dark glass') for a in arcs]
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
bpy.ops.export_scene.gltf(filepath='/home/claude/hd/block1300_hd.glb', export_format='GLB', use_selection=True)
print('CM', tuple(round(v, 1) for v in CM), 'CB', tuple(round(v, 1) for v in CB), 'UL', round(UL, 1), 'DEEP', round(DEEP, 1))
