"""Midland block (13th to the Midland's north end, Main to Baltimore), built from scratch: the city model stops here.
Facts: Loew's Midland at the northwest corner of 13th & Main (1929 postcard), NRHP 1232-1234 Main and 1221-1233 Baltimore;
cream glazed terra cotta, engaged pilasters, four-storey arched window over a copper and gold marquee, five-level office
portion facing Main (Wikipedia); 13th St side with colossal arched windows and a one-way westbound street (Mapillary 2020);
marquee position and wedge shape (Mapillary 2019). Street lines from Mapillary capture positions."""
import bpy, bmesh, math, random
import numpy as np, cv2, cairocffi as cairo
from mathutils import Vector
T = '/home/claude/hd/tex/'; UP = Vector((0, 0, 1)); NAME = 'HD Midland Theatre'
random.seed(7); rng = np.random.default_rng(7)

def save(n, a): cv2.imwrite(T + n, cv2.cvtColor(np.clip(a, 0, 255).astype(np.uint8), cv2.COLOR_RGB2BGR))
# ---- textures: reader board, bulb soffit, asphalt, sidewalk concrete
W, H = 1024, 360
s = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H); c = cairo.Context(s)
c.set_source_rgb(0.05, 0.05, 0.06); c.paint(); c.set_source_rgb(0.55, 0.36, 0.16); c.rectangle(0, 0, W, 70); c.fill()
def centered(txt, size, y, col, face='DejaVu Serif'):
    c.select_font_face(face, cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD); c.set_font_size(size)
    xb, yb, w, h, _, _ = c.text_extents(txt); c.move_to((W - w) / 2 - xb, y); c.set_source_rgb(*col); c.show_text(txt)
centered('THE MIDLAND', 56, 56, (0.98, 0.90, 0.62))
centered('LIVE MUSIC', 92, 190, (0.96, 0.96, 0.94), 'DejaVu Sans'); centered('TONIGHT', 92, 300, (0.96, 0.96, 0.94), 'DejaVu Sans')
save('mid_board.png', np.frombuffer(s.get_data(), np.uint8).reshape(H, W, 4)[:, :, [2, 1, 0]].astype(np.float32))
s = cairo.ImageSurface(cairo.FORMAT_ARGB32, 512, 128); c = cairo.Context(s); c.set_source_rgb(0.45, 0.30, 0.12); c.paint()
for i in range(32):
    for j in range(8): c.set_source_rgb(1.0, 0.86, 0.55); c.arc(8 + i * 16, 8 + j * 16, 4.5, 0, 2 * math.pi); c.fill()
save('mid_bulbs.png', np.frombuffer(s.get_data(), np.uint8).reshape(128, 512, 4)[:, :, [2, 1, 0]].astype(np.float32))
a = np.full((512, 512, 3), 74, np.float32) + cv2.GaussianBlur(rng.normal(0, 1, (512, 512)).astype(np.float32), (0, 0), 1.2)[:, :, None] * 9
a += (rng.random((512, 512)) > 0.985)[:, :, None] * 30; save('asphalt_hd.png', a)          # 4 m tile with aggregate specks
a = np.full((512, 512, 3), (176, 173, 165), np.float32) + cv2.GaussianBlur(rng.normal(0, 1, (512, 512)).astype(np.float32), (0, 0), 2)[:, :, None] * 6
a[::171, :, :] *= 0.75; a[:, ::171, :] *= 0.75; save('sidewalk_hd.png', a)                  # 4.5 m tile, 1.5 m joints

bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(n, c=(1, 1, 1), r=.6, m=0, tex=None, nrm=None, es=0):
    M = bpy.data.materials.new('HD ' + n); M.use_nodes = True; nt = M.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = m
    if tex:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(T + tex); nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
        if es: nt.links.new(t.outputs['Color'], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = es
    elif es: b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = es
    if nrm:
        tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = bpy.data.images.load(T + nrm); tn.image.colorspace_settings.name = 'Non-Color'
        nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(tn.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], b.inputs['Normal'])
    return M
MAT = {'terra': mat('midland cream terra cotta', tex='terra.png', nrm='terra_n.png', r=.45),
       'frieze': mat('midland frieze', tex='frieze.png', nrm='frieze_n.png'),
       'trim': mat('midland terra cotta trim', (0.86, 0.82, 0.70), .45),
       'glass': mat('midland arched glass', tex='glass_arch.png', r=.15, m=.2),
       'dark glass': mat('midland window glass', (0.16, 0.19, 0.22), .12, .3),
       'office tower': mat('midland building limestone grid', tex='pl_shaft.png', nrm='pl_shaft_n.png', r=.7),
       'roof': mat('midland roof', (0.25, 0.24, 0.23), .95),
       'copper': mat('marquee copper and gold', (0.80, 0.52, 0.22), .3, .9),
       'marquee sign board': mat('marquee reader boards', tex='mid_board.png', es=0.9, r=.4),
       'marquee bulbs': mat('marquee bulb soffit', tex='mid_bulbs.png', es=1.8, r=.5),
       'crest': mat('marquee crest', (0.36, 0.52, 0.44), .5, .3),
       'road': mat('west 13th and baltimore asphalt', tex='asphalt_hd.png', r=.92),
       'sidewalk': mat('midland block sidewalks', tex='sidewalk_hd.png', r=.85),
       'curb': mat('curbs', (0.62, 0.61, 0.58), .8), 'paint': mat('lane paint', (0.92, 0.92, 0.90), .7)}
bms = {k: bmesh.new() for k in MAT}; objs = []
def face(k, pts, uvs=None, planar=None):
    bm = bms[k]; uvl = bm.loops.layers.uv.verify(); f = bm.faces.new([bm.verts.new(p) for p in pts])
    for i, l in enumerate(f.loops):
        l[uvl].uv = uvs[i] if uvs else ((l.vert.co.x / planar, l.vert.co.y / planar) if planar else (0, 0))
    return f
def keep(o, k): o.data.materials.clear(); o.data.materials.append(MAT[k]); objs.append((o, k)); return o
def half(o):
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0), plane_no=(0, -1, 0), clear_outer=True)
    uvl = bm.loops.layers.uv.verify()
    for f in bm.faces:
        for l in f.loops: l[uvl].uv = (l.vert.co.x / 6 + .5, l.vert.co.y / 6 + .5)
    bm.to_mesh(o.data); bm.free(); return o

# ---- street geometry (Blender XY). 13th: centre y = -15.4 - 0.058 (x + 100), 10 m wide. Baltimore: centre x = -286 + 0.054 (y + 21), 7 m wide.
yc13 = lambda x: -15.4 - 0.058 * (x + 100)
xcB = lambda y: -286.0 + 0.054 * (y + 21)
xMainCurb = lambda y: -192.4 + 0.068 * (y - 40)
V = lambda x, y, z=0: Vector((x, y, z))
def strip(k, pts, z, planar):
    face(k, [p + UP * z for p in pts], planar=planar)
X0, X1 = -345.0, -193.2
strip('road', [V(X0, yc13(X0) - 5), V(X1, yc13(X1) - 5), V(X1, yc13(X1) + 5), V(X0, yc13(X0) + 5)], 0.06, 4.0)
for x in np.arange(X0 + 2, X1 - 3, 9.0):                                              # dashed lane line, one-way westbound
    strip('paint', [V(x, yc13(x) - .06), V(x + 3, yc13(x + 3) - .06), V(x + 3, yc13(x + 3) + .06), V(x, yc13(x) + .06)], 0.065, 1)
Y0, Y1 = yc13(-286) + 5, 140.0
strip('road', [V(xcB(Y0) - 3.5, Y0), V(xcB(Y0) + 3.5, Y0), V(xcB(Y1) + 3.5, Y1), V(xcB(Y1) - 3.5, Y1)], 0.06, 4.0)
def walk(pts): strip('sidewalk', pts, 0.21, 4.5)
def curb(a, b): face('curb', [a + UP * 0.06, b + UP * 0.06, b + UP * 0.21, a + UP * 0.21], [(0, 0)] * 4)
walk([V(X0, yc13(X0) + 5), V(X1, yc13(X1) + 5), V(X1, yc13(X1) + 9.5), V(X0, yc13(X0) + 9.5)])
walk([V(X0, yc13(X0) - 9.5), V(X1, yc13(X1) - 9.5), V(X1, yc13(X1) - 5), V(X0, yc13(X0) - 5)])
curb(V(X0, yc13(X0) + 5), V(X1, yc13(X1) + 5)); curb(V(X1, yc13(X1) - 5), V(X0, yc13(X0) - 5))
walk([V(xcB(Y0) + 3.5, Y0 + 4.5), V(xcB(Y0) + 8.0, Y0 + 4.5), V(xcB(Y1) + 8.0, Y1), V(xcB(Y1) + 3.5, Y1)])
walk([V(xcB(Y0) - 8.0, Y0 + 4.5), V(xcB(Y0) - 3.5, Y0 + 4.5), V(xcB(Y1) - 3.5, Y1), V(xcB(Y1) - 8.0, Y1)])
curb(V(xcB(Y0) + 3.5, Y0), V(xcB(Y1) + 3.5, Y1)); curb(V(xcB(Y1) - 3.5, Y1), V(xcB(Y0) - 3.5, Y0))
walk([V(xMainCurb(-4.7) - 5.4, -4.7), V(xMainCurb(-4.7), -4.7), V(xMainCurb(140), 140), V(xMainCurb(140) - 5.4, 140)])
curb(V(xMainCurb(140), 140), V(xMainCurb(-4.7), -4.7))
walk([V(xcB(52) + 8, 52), V(xMainCurb(52) - 5.4, 52), V(xMainCurb(120) - 5.4, 120), V(xcB(120) + 8, 120)])

# ---- the Midland complex in a frame along Main: u north along the front, d east (out to Main); negative d goes west
tt = Vector((0.058, 1, 0)).normalized(); nn = Vector((tt.y, -tt.x, 0))
Y_S = yc13(-200) + 9.5
O = Vector((xMainCurb(Y_S) - 5.4, Y_S, 0))
UB = 48.7
DB = (xcB(Y_S) + 8.0) - O.x
P = lambda u, d, z: O + tt * u + nn * d + UP * z
def box(k, u0, u1, d0, d1, z0, z1, tile=2.4):
    q = [(u0, d0), (u1, d0), (u1, d1), (u0, d1)]
    for i in range(4):
        (ua, da), (ub, db) = q[i], q[(i + 1) % 4]; L = abs(ub - ua) + abs(db - da)
        face(k, [P(ua, da, z0), P(ub, db, z0), P(ub, db, z1), P(ua, da, z1)], [(0, z0 / tile), (L / tile, z0 / tile), (L / tile, z1 / tile), (0, z1 / tile)])
    face(k, [P(u, d, z1) for u, d in q], [(u / tile, d / tile) for u, d in q])
    face(k, [P(u, d, z0) for u, d in reversed(q)], [(u / tile, d / tile) for u, d in reversed(q)])
def plane(k, u, d, z, w, h, south=False):
    phi = math.atan2(tt.y, tt.x) if not south else math.atan2(nn.y, nn.x)
    bpy.ops.mesh.primitive_plane_add(size=1, location=P(u, d, z), rotation=(math.pi / 2, 0, phi)); o = keep(bpy.context.active_object, k); o.scale = (w, h, 1); return o
def arch(k, u, d, z, r, south=False, depth=0.1, torus=None):
    phi = math.atan2(tt.y, tt.x) if not south else math.atan2(nn.y, nn.x)
    if torus: bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=torus, location=P(u, d, z), rotation=(math.pi / 2, 0, phi))
    else: bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=r, depth=depth, location=P(u, d, z), rotation=(math.pi / 2, 0, phi))
    return half(keep(bpy.context.active_object, k))
OF0, OF1, Dof = 18.7, UB, -12.0
box('terra', OF0, OF1, Dof, 0, 0, 22)
box('terra', 0, OF0, -52, 0, 0, 26)
box('terra', OF0, OF1, -52, Dof, 0, 26)
box('office tower', 0, UB, DB, -52, 0, 46.3, 3.86 * 4)
box('trim', -0.4, UB + 0.4, DB - 0.4, -51.6, 46.3, 47.2)
for u0, u1, d0, d1, z in ((OF0, OF1, Dof, 0, 22.02), (0, OF0, -52, 0, 26.02), (OF0, OF1, -52, Dof, 26.02), (0, UB, DB, -52, 47.22)):
    face('roof', [P(u0, d0, z), P(u1, d0, z), P(u1, d1, z), P(u0, d1, z)], [(0, 0)] * 4)
C = (OF0 + OF1) / 2
box('dark glass', C - 4.6, C + 4.6, -0.6, -0.55, 6.6, 16.0)
plane('glass', C, 0.06, 11.8, 8.0, 10.4); arch('glass', C, 0.06, 17.0, 4.0)
arch('trim', C, 0.15, 17.0, 4.35, torus=0.35)
for u in (C - 4.35, C + 4.35): box('trim', u - 0.35, u + 0.35, 0, 0.3, 6.6, 17.0)
for u in (C - 5.6, C + 5.6, OF0 + 0.6, OF1 - 0.6):
    box('trim', u - 0.5, u + 0.5, 0, 0.45, 6.2, 20.6); box('trim', u - 0.7, u + 0.7, 0, 0.6, 20.6, 21.2)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.45, location=P(u, 0.3, 25.0)); keep(bpy.context.active_object, 'trim')
    bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.3, depth=0.8, location=P(u, 0.3, 24.3)); keep(bpy.context.active_object, 'trim')
for u0 in (OF0 + 1.8, OF1 - 8.6):
    for col in range(2):
        for lvl in range(4):
            u = u0 + col * 3.6; z = 7.0 + lvl * 3.6
            box('dark glass', u, u + 1.7, 0.02, 0.06, z, z + 2.3); box('trim', u - 0.15, u + 1.85, 0.0, 0.18, z - 0.25, z - 0.05); box('trim', u - 0.15, u + 1.85, 0.0, 0.18, z + 2.3, z + 2.55)
box('frieze', OF0 - 0.2, OF1 + 0.2, 0, 0.25, 21.2, 22.4, 1.5); box('trim', OF0 - 0.5, OF1 + 0.5, -0.2, 0.85, 22.4, 23.1)
box('trim', OF0 - 0.3, OF1 + 0.3, -0.3, 0.25, 23.1, 23.4)
for k in range(int((OF1 - OF0) / 0.6)): box('trim', OF0 + k * 0.6 + 0.15, OF0 + k * 0.6 + 0.35, 0.0, 0.2, 23.4, 24.1)
box('trim', OF0 - 0.3, OF1 + 0.3, -0.3, 0.3, 24.1, 24.35)
box('dark glass', C - 4.5, C + 4.5, 0.02, 0.06, 0.2, 4.0)
for u in (C - 4.5, C - 1.5, C + 1.5, C + 4.5): box('copper', u - 0.06, u + 0.06, 0, 0.1, 0.2, 4.0)
box('trim', 0, UB, 0, 0.3, 5.9, 6.6)
for u in (0.6, 9.35, OF0 - 0.6): box('trim', u - 0.5, u + 0.5, 0, 0.45, 6.2, 24.0)
for u in (5.0, 13.9):
    plane('dark glass', u, 0.05, 11.0, 3.2, 8.0); arch('dark glass', u, 0.05, 15.0, 1.6)
    arch('trim', u, 0.12, 15.0, 1.8, torus=0.2)
box('frieze', -0.2, OF0, 0, 0.25, 24.0, 25.2, 1.5); box('trim', -0.5, OF0, -0.2, 0.85, 25.2, 26.0)
box('trim', -0.3, 0.0, -51.8, 0.3, 6.6, 7.4)
bays = [(-4.5 - i * 9.4) for i in range(5)]
for d in bays:
    plane('glass', -0.06, d, 12.5, 5.4, 9.0, south=True); arch('glass', -0.06, d, 17.0, 2.7, south=True)
    arch('trim', -0.14, d, 17.0, 2.95, south=True, torus=0.28)
    plane('dark glass', -0.05, d, 2.6, 3.6, 3.6, south=True)
    box('trim', -0.25, 0.0, d - 2.0, d + 2.0, 4.4, 4.7)
for d in [b + 4.7 for b in bays] + [bays[-1] - 4.7]:
    for e in (-0.65, 0.65): box('trim', -0.45, 0.0, d + e - 0.4, d + e + 0.4, 7.4, 21.6)
box('frieze', -0.3, 0.0, -51.8, 0.3, 21.6, 23.0, 1.5); box('trim', -1.0, 0.0, -52.0, 0.5, 23.0, 23.8)
for k in range(int(51 / 0.6)): box('trim', -0.25, 0.0, -0.6 - k * 0.6, -0.4 - k * 0.6, 23.8, 24.6)
box('trim', -0.35, 0.0, -51.8, 0.3, 24.6, 24.85)
A = P(C - 5.0, 0, 0); Bm = P(C + 5.0, 0, 0); Pm = P(C, 4.6, 0)
for p0, p1 in ((A, Pm), (Pm, Bm)):
    t2 = (p1 - p0); t2.normalize(); o2 = Vector((t2.y, -t2.x, 0))
    if o2.dot(nn) < 0: o2 = -o2
    q0, q1 = p0 + o2 * 0.2, p1 + o2 * 0.2
    face('marquee sign board', [q0 + UP * 4.3, q1 + UP * 4.3, q1 + UP * 6.1, q0 + UP * 6.1], [(0, 0), (1, 0), (1, 1), (0, 1)])
    face('copper', [q0 + UP * 6.1, q1 + UP * 6.1, q1 + UP * 6.45, q0 + UP * 6.45]); face('copper', [q0 + UP * 4.0, q1 + UP * 4.0, q1 + UP * 4.3, q0 + UP * 4.3])
face('marquee bulbs', [A + UP * 4.0, Bm + UP * 4.0, Pm + UP * 4.0], [(0, 0), (1, 0), (0.5, 1)])
face('copper', [A + UP * 6.45, Pm + UP * 6.45, Bm + UP * 6.45])
bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=1.7, depth=0.25, location=Pm - nn * 1.2 + UP * 6.45, rotation=(math.pi / 2, 0, math.atan2(nn.y, nn.x)))
half(keep(bpy.context.active_object, 'crest'))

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
bpy.ops.export_scene.gltf(filepath='/home/claude/hd/midland_hd.glb', export_format='GLB', use_selection=True)
print(sorted(o.name for o in bpy.data.objects), 'O', tuple(round(v, 1) for v in O), 'DB', round(DB, 1))
