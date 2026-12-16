"""Street details seen in the Mapillary audit: mid-block zebra crosswalk on Main (13th-14th), blue wayfinding signs at
district corners (destination names only), the round advertising kiosk at 14th & Main."""
import bpy, bmesh, json, math
import numpy as np, cv2, cairocffi as cairo
from mathutils import Vector
T = '/home/claude/hd/tex/'; UP = Vector((0, 0, 1)); NAME = 'HD District street details'
SC = 1 / 0.9998305077; A = math.radians(0.9979749486)
def L2B(lx, lz):
    x = lx * math.cos(A) - lz * math.sin(A); z = lx * math.sin(A) + lz * math.cos(A)
    gx, gz = x / SC - 100.046, z / SC + 104.4994
    return Vector((gx, -gz, 0))
tr = json.load(open('/home/claude/portfolio/downtown-kc/assets/street-details.json'))['tram']
# ---- textures
def sign_tex(name, lines):
    W, H = 512, 1024
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H); c = cairo.Context(s)
    c.set_source_rgb(0.07, 0.22, 0.45); c.paint()
    c.set_source_rgb(0.95, 0.95, 0.93); c.rectangle(0, 0, W, 110); c.fill()
    c.select_font_face('DejaVu Sans', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
    c.set_source_rgb(0.07, 0.22, 0.45); c.set_font_size(58); c.move_to(30, 78); c.show_text('DOWNTOWN')
    y = 220
    for arrow, txt in lines:
        c.set_source_rgb(0.97, 0.97, 0.95); c.set_font_size(46)
        for i, part in enumerate(txt.split('|')): c.move_to(110, y + i * 54); c.show_text(part)
        c.set_line_width(10); ax, ay = 55, y - 15
        dx, dy = {'up': (0, -1), 'left': (-1, 0), 'right': (1, 0)}[arrow]
        c.move_to(ax - dx * 26, ay - dy * 26); c.line_to(ax + dx * 26, ay + dy * 26); c.stroke()
        c.move_to(ax + dx * 30, ay + dy * 30); c.line_to(ax + dx * 8 - dy * 18, ay + dy * 8 + dx * 18); c.line_to(ax + dx * 8 + dy * 18, ay + dy * 8 - dx * 18); c.close_path(); c.fill()
        y += 60 + 54 * len(txt.split('|')) + 40
    a = np.frombuffer(s.get_data(), np.uint8).reshape(H, W, 4)[:, :, [2, 1, 0]]
    cv2.imwrite(T + name, cv2.cvtColor(np.ascontiguousarray(a), cv2.COLOR_RGB2BGR))
sign_tex('wayfind_a.png', [('left', 'Convention|Center'), ('up', 'Financial|District'), ('right', 'Crossroads|Arts District')])
sign_tex('wayfind_b.png', [('up', 'T-Mobile|Center'), ('left', 'Power & Light|District'), ('right', 'Crossroads|Arts District')])
# kiosk wrap (Mapillary 2019 at 14th & Main): silver column, dark glass district directory facing the corner, blue dome cap
W, H = 1024, 512
s = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H); c = cairo.Context(s)
g = cairo.LinearGradient(0, 0, W, 0)
for k in range(9): g.add_color_stop_rgb(k / 8, *([0.80, 0.82, 0.84] if k % 2 else [0.66, 0.68, 0.71]))
c.set_source(g); c.paint()
x0, x1 = int(W * (0.375 - 0.225)), int(W * (0.375 + 0.225))
c.set_source_rgb(0.06, 0.07, 0.09); c.rectangle(x0, 18, x1 - x0, H - 36); c.fill()
c.set_source_rgb(0.85, 0.87, 0.90); c.set_line_width(4); c.rectangle(x0, 18, x1 - x0, H - 36); c.stroke()
c.select_font_face('DejaVu Sans', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD); c.set_font_size(30)
c.move_to(x0 + 24, 70); c.set_source_rgb(0.95, 0.95, 0.95); c.show_text('DISTRICT DIRECTORY')
for col in range(3):
    for row in range(9):
        c.set_source_rgba(0.9, 0.9, 0.92, 0.55 + 0.3 * ((row + col) % 2)); c.rectangle(x0 + 24 + col * 150, 100 + row * 40, 120 - 25 * (row % 3), 12); c.fill()
a = np.frombuffer(s.get_data(), np.uint8).reshape(H, W, 4)[:, :, [2, 1, 0]]
cv2.imwrite(T + 'kiosk_poster.png', cv2.cvtColor(np.ascontiguousarray(a), cv2.COLOR_RGB2BGR))

W2 = 512; s2 = cairo.ImageSurface(cairo.FORMAT_ARGB32, W2, W2); c2 = cairo.Context(s2)
g2 = cairo.LinearGradient(0, 0, W2, W2); g2.add_color_stop_rgb(0, 0.45, 0.25, 0.65); g2.add_color_stop_rgb(0.45, 0.95, 0.45, 0.75); g2.add_color_stop_rgb(0.7, 0.55, 0.55, 0.85); g2.add_color_stop_rgb(1, 0.30, 0.20, 0.45)
c2.set_source(g2); c2.paint()
a2 = np.frombuffer(s2.get_data(), np.uint8).reshape(W2, W2, 4)[:, :, [2, 1, 0]].astype(np.float32); a2[::3, :] *= 0.8; a2[:, ::3] *= 0.8
cv2.imwrite(T + 'disc_screen.png', cv2.cvtColor(np.clip(a2, 0, 255).astype(np.uint8), cv2.COLOR_RGB2BGR))
s3 = cairo.ImageSurface(cairo.FORMAT_ARGB32, 256, 256); c3 = cairo.Context(s3); c3.set_source_rgb(0.95, 0.95, 0.95); c3.paint()
for rr, col in ((128, (0.95, 0.95, 0.95)), (118, (0.72, 0.06, 0.08))):
    c3.set_source_rgb(*col); c3.new_path()
    for k in range(8):
        a = math.pi / 8 + k * math.pi / 4; c3.line_to(128 + rr * math.cos(a), 128 + rr * math.sin(a))
    c3.close_path(); c3.fill()
c3.select_font_face('DejaVu Sans', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD); c3.set_font_size(78); xb, yb, w, h, _, _ = c3.text_extents('STOP')
c3.move_to(128 - w / 2 - xb, 128 + h / 2); c3.set_source_rgb(1, 1, 1); c3.show_text('STOP')
cv2.imwrite(T + 'stop_sign.png', cv2.cvtColor(np.frombuffer(s3.get_data(), np.uint8).reshape(256, 256, 4)[:, :, [2, 1, 0]].copy(), cv2.COLOR_RGB2BGR))
bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(n, c=(1, 1, 1), r=.5, m=0, tex=None, es=0):
    M = bpy.data.materials.new('HD ' + n); M.use_nodes = True; nt = M.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = m
    if tex:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(T + tex); nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
        if es: nt.links.new(t.outputs['Color'], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = es
    return M
MAT = {'zebra paint canopy': mat('zebra crosswalk paint', (0.93, 0.93, 0.91), .7), 'sign pole': mat('wayfinding pole', (0.03, 0.03, 0.035), .5, .6),
       'wayfinding a sign': mat('wayfinding panel a', tex='wayfind_a.png', r=.4, es=0.15), 'wayfinding b sign': mat('wayfinding panel b', tex='wayfind_b.png', r=.4, es=0.15),
       'disc screen sign': mat('round led screens', tex='disc_screen.png', r=.3, es=1.4), 'stop sign': mat('stop sign face', tex='stop_sign.png', r=.5), 'kiosk': mat('district kiosk silver', (0.74, 0.76, 0.78), .35, .6), 'kiosk poster sign': mat('kiosk directory wrap', tex='kiosk_poster.png', r=.25, es=0.15), 'kiosk dome': mat('kiosk blue dome', (0.12, 0.30, 0.78), .3, .3)}
bms = {k: bmesh.new() for k in MAT}
def quad(k, pts, uvs=None):
    bm = bms[k]; uvl = bm.loops.layers.uv.verify(); f = bm.faces.new([bm.verts.new(p) for p in pts])
    for i, l in enumerate(f.loops): l[uvl].uv = uvs[i] if uvs else (0, 0)
def boxw(k, c, ax, w, d, z0, z1):
    ay = Vector((-ax.y, ax.x, 0)); p = [c - ax * w / 2 - ay * d / 2, c + ax * w / 2 - ay * d / 2, c + ax * w / 2 + ay * d / 2, c - ax * w / 2 + ay * d / 2]
    for i in range(4): quad(k, [p[i] + UP * z0, p[(i + 1) % 4] + UP * z0, p[(i + 1) % 4] + UP * z1, p[i] + UP * z1])
    quad(k, [q + UP * z1 for q in p])
# ---- mid-block zebra on Main: centre between the two tracks at local z = 9, bars along traffic, 0.6 m wide, 1.2 m pitch
gz_mid = 9 + 104.5
def at(line, gz):
    for i in range(len(line) - 1):
        (x0, z0), (x1, z1) = line[i], line[i + 1]
        if min(z0, z1) <= gz <= max(z0, z1): t = (gz - z0) / (z1 - z0 + 1e-9); return x0 + (x1 - x0) * t, (x1 - x0) / (z1 - z0 + 1e-9)
xa, sa = at([p for l in (tr[0], tr[1], tr[2]) for p in l], gz_mid); xb, sb = at([p for l in (tr[5], tr[3], tr[4]) for p in l], gz_mid)
cx = (xa + xb) / 2; dirv = Vector((sa, -1, 0)).normalized()          # along Main in Blender XY (north = -gz)
across = Vector((-dirv.y, dirv.x, 0))
centre = Vector((cx, -gz_mid, 0))
for k in range(-7, 8):
    p = centre + across * (k * 1.2)
    a2 = p - across * 0.3 - dirv * 1.5; b2 = p + across * 0.3 - dirv * 1.5
    quad('zebra paint canopy', [a2 + UP * 0.066, b2 + UP * 0.066, b2 + dirv * 3.0 + UP * 0.066, a2 + dirv * 3.0 + UP * 0.066])
# ---- wayfinding signs (local coordinates at district corners), double-faced
SIGNS = [((-216, -2.6), 'a'), ((-186, -156), 'b'), ((-12, -29), 'b'), ((-12, -165.5), 'b')]   # Blender XY, from road edges
for (bx, by), kind in SIGNS:
    p = Vector((bx, by, 0)); ax = Vector((1, 0, 0))
    boxw('sign pole', p - ax * 0.62, ax, 0.12, 0.12, 0.2, 3.3); boxw('sign pole', p + ax * 0.62, ax, 0.12, 0.12, 0.2, 3.3)
    boxw('sign pole', p, ax, 1.36, 0.14, 3.25, 3.38)
    for sgn in (1, -1):
        o = Vector((0, sgn * 0.075, 0)); a2, b2 = p - ax * 0.55 + o, p + ax * 0.55 + o
        pts = [a2 + UP * 1.0, b2 + UP * 1.0, b2 + UP * 3.2, a2 + UP * 3.2]
        quad(f'wayfinding {kind} sign', pts if sgn < 0 else pts[::-1], [(0, 0), (1, 0), (1, 1), (0, 1)] if sgn < 0 else [(0, 1), (1, 1), (1, 0), (0, 0)])
# ---- round advertising kiosk, 14th & Main south-east corner
kp = Vector((-187.5, -169.5, 0))
bm = bms['kiosk']; r = bmesh.ops.create_cone(bm, cap_ends=True, segments=24, radius1=0.62, radius2=0.62, depth=0.35)
for v in r['verts']: v.co = kp + Vector((v.co.x, v.co.y, 0.38 + v.co.z))
r = bmesh.ops.create_cone(bm, cap_ends=True, segments=24, radius1=0.64, radius2=0.64, depth=0.22)
for v in r['verts']: v.co = kp + Vector((v.co.x, v.co.y, 2.91 + v.co.z))
bm = bms['kiosk dome']; r = bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=12, radius=0.6)
bmesh.ops.delete(bm, geom=[v for v in r['verts'] if v.co.z < -0.01], context='VERTS')
for v in bm.verts: v.co = kp + Vector((v.co.x, v.co.y, 3.02 + v.co.z * 0.75))
bm = bms['kiosk poster sign']; uvl = bm.loops.layers.uv.verify()
for i in range(24):
    a0, a1 = i * 2 * math.pi / 24, (i + 1) * 2 * math.pi / 24
    q = [kp + Vector((math.cos(a) * 0.56, math.sin(a) * 0.56, z)) for a, z in ((a0, 0.55), (a1, 0.55), (a1, 2.8), (a0, 2.8))]
    f = bm.faces.new([bm.verts.new(x) for x in q])
    for l, uv in zip(f.loops, [(i / 24, 0), ((i + 1) / 24, 0), ((i + 1) / 24, 1), (i / 24, 1)]): l[uvl].uv = uv
# ---- round LED screens on black posts, T-Mobile Center plaza at 14th & Grand (Mapillary 2018)
def disc(lx, lz, face_deg, h=4.4, r=1.3):
    p = L2B(lx, lz); f = Vector((math.sin(math.radians(face_deg)), math.cos(math.radians(face_deg)), 0))   # facing direction in Blender XY
    ax = Vector((-f.y, f.x, 0))
    boxw('sign pole', p, ax, 0.24, 0.24, 0.0, h - r + 0.2)
    bm = bms['sign pole']; rr = bmesh.ops.create_cone(bm, cap_ends=True, segments=36, radius1=r + 0.14, radius2=r + 0.14, depth=0.3)
    for v in rr['verts']: v.co = p + ax * v.co.x + f * v.co.z + UP * (h + v.co.y)
    bm = bms['disc screen sign']; uvl = bm.loops.layers.uv.verify()
    for sgn in (1, -1):
        ring = [p + ax * (r * math.cos(t)) + UP * (h + r * math.sin(t)) + f * (sgn * 0.16) for t in [k * 2 * math.pi / 36 for k in range(36)]]
        fc = bm.faces.new([bm.verts.new(q) for q in (ring if sgn > 0 else ring[::-1])])
        for l in fc.loops:
            d = l.vert.co - p; l[uvl].uv = (d.dot(ax) / (2 * r) + .5, (d.z - h) / (2 * r) + .5)
disc(99, 77, 135); disc(105.5, 102, 150)
# ---- all-way stop at 14th & Walnut: one sign on the right-hand corner of each approach, facing oncoming traffic
def stop(lx, lz, face_deg):
    p = L2B(lx, lz); f = Vector((math.sin(math.radians(face_deg)), math.cos(math.radians(face_deg)), 0)); ax = Vector((-f.y, f.x, 0))
    boxw('sign pole', p, ax, 0.07, 0.07, 0.2, 2.6)
    q0 = p + f * 0.05 - ax * 0.38; q1 = p + f * 0.05 + ax * 0.38
    quad('stop sign', [q0 + UP * 2.0, q1 + UP * 2.0, q1 + UP * 2.76, q0 + UP * 2.76], [(0, 0), (1, 0), (1, 1), (0, 1)])
WX, WZ = 1.7, 58.0
stop(WX - 9, WZ + 8, 270 - 180 + 180)      # eastbound approach (SW corner), sign faces west
stop(WX + 9, WZ - 8, 90)                   # westbound approach (NE corner), faces east
stop(WX + 9, WZ + 8, 180)                  # northbound approach (SE corner), faces south
stop(WX - 9, WZ - 8, 0)                    # southbound approach (NW corner), faces north
for k, bm in bms.items():
    me = bpy.data.meshes.new(k); bm.normal_update(); bm.to_mesh(me); bm.free(); me.materials.append(MAT[k])
    ob = bpy.data.objects.new(f'{NAME} - {k}', me); bpy.context.collection.objects.link(ob)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath='/home/claude/hd/street_details_hd.glb', export_format='GLB', use_selection=True)
print('zebra centre', tuple(round(v, 1) for v in centre), 'kiosk', tuple(round(v, 1) for v in kp))
