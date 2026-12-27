"""Three Light and Two Light tower details from the Power & Light District residential photo (2023)."""
import bpy, bmesh, json, math, random
import numpy as np, cv2, cairocffi as cairo
from mathutils import Vector
T = '/home/claude/hd/tex/'; UP = Vector((0, 0, 1)); PX = 64; FL = 3.4
random.seed(12)

def grid_tex(name, top, bot, band, mull, blinds=0.07):
    W, H = int(6 * PX), int(2 * FL * PX)
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H); c = cairo.Context(s); c.scale(PX, PX)
    for f in range(2):
        y = f * FL
        for m in range(4):
            g = cairo.LinearGradient(0, y, 0.5, y + FL); t = random.uniform(-0.018, 0.018)
            g.add_color_stop_rgb(0, *[v + t for v in top]); g.add_color_stop_rgb(1, *[v + t for v in bot])
            c.set_source(g); c.rectangle(m * 1.5, y, 1.5, FL); c.fill()
            if random.random() < blinds:
                c.set_source_rgba(0.85, 0.83, 0.77, 0.45); c.rectangle(m * 1.5, y + 0.35, 1.5, (FL - 0.35) * random.uniform(0.3, 1)); c.fill()
        c.set_source_rgb(*band); c.rectangle(0, y, 6, 0.32); c.fill()
    c.set_source_rgb(*mull)
    for m in range(5): c.rectangle(m * 1.5 - 0.03, 0, 0.06, 2 * FL); c.fill()
    a = np.frombuffer(s.get_data(), np.uint8).reshape(H, W, 4)[:, :, [2, 1, 0]]
    cv2.imwrite(T + name, cv2.cvtColor(np.ascontiguousarray(a), cv2.COLOR_RGB2BGR))
grid_tex('tl_light.png', (0.58, 0.68, 0.76), (0.30, 0.40, 0.50), (0.42, 0.46, 0.50), (0.55, 0.58, 0.60))
grid_tex('tl_dark.png', (0.30, 0.32, 0.36), (0.12, 0.13, 0.15), (0.18, 0.19, 0.21), (0.24, 0.25, 0.27), 0.05)
grid_tex('twl_glass.png', (0.62, 0.72, 0.80), (0.34, 0.45, 0.55), (0.82, 0.84, 0.85), (0.70, 0.73, 0.75))

def run(NAME, foot, z0, z1, out, extra):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    def mat(n, c=(1, 1, 1), r=.15, m=.3, tex=None, alpha=None, es=0):
        M = bpy.data.materials.new('HD ' + n); M.use_nodes = True; nt = M.node_tree; b = nt.nodes['Principled BSDF']
        b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = m
        if tex: t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(T + tex); nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
        if alpha is not None: b.inputs['Alpha'].default_value = alpha; M.surface_render_method = 'BLENDED'
        if es: b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = es
        return M
    MAT = {'light glass': mat('tl light glass', tex='tl_light.png'), 'dark glass': mat('tl dark glass', tex='tl_dark.png'),
           'glass grid': mat('twl glass', tex='twl_glass.png'),
           'balcony slab': mat('balcony slab', (0.74, 0.75, 0.75), .6, 0), 'balcony rail': mat('balcony glass rail', (0.30, 0.36, 0.40), .1, .2, alpha=0.55),
           'concrete': mat('white concrete', (0.86, 0.85, 0.82), .55, 0), 'wood soffit': mat('wood soffit', (0.55, 0.36, 0.22), .6, 0),
           'coping': mat('coping', (0.62, 0.64, 0.66), .4, .6), 'sign': mat('sign letters', (0.95, 0.95, 0.93), .4, 0, es=0.9),
           'sign red': mat('sign letters red', (0.80, 0.16, 0.14), .4, 0, es=0.9), 'sign frame': mat('sign frame', (0.12, 0.12, 0.12), .5, .7)}
    bms = {k: bmesh.new() for k in MAT}; objs = []
    def quad(k, pts, uvs=None):
        bm = bms[k]; uvl = bm.loops.layers.uv.verify(); f = bm.faces.new([bm.verts.new(p) for p in pts])
        for i, l in enumerate(f.loops): l[uvl].uv = uvs[i] if uvs else (0, 0)
    def edge(i):
        a, b = foot[i], foot[(i + 1) % len(foot)]; d = (b - a).length; t = (b - a) / d; return a, b, t, Vector((t.y, -t.x, 0)), d
    def panel(k, i, u0, u1, za, zb, off=0.1):
        a, b, t, n, d = edge(i); A = a + t * u0 + n * off; B = a + t * u1 + n * off
        quad(k, [A + UP * za, B + UP * za, B + UP * zb, A + UP * zb], [(u0 / 6, (za - z0) / (2 * FL)), (u1 / 6, (za - z0) / (2 * FL)), (u1 / 6, (zb - z0) / (2 * FL)), (u0 / 6, (zb - z0) / (2 * FL))])
    def balcony(i, u, z, w=4.0, dep=1.6):
        a, b, t, n, d = edge(i); p = a + t * u + n * 0.1; A, B = p - t * w / 2, p + t * w / 2; dp = n * dep
        quad('balcony slab', [A + UP * z, B + UP * z, B + dp + UP * z, A + dp + UP * z]); quad('balcony slab', [A + UP * (z - .25), A + dp + UP * (z - .25), B + dp + UP * (z - .25), B + UP * (z - .25)])
        quad('balcony slab', [A + dp + UP * (z - .25), A + dp + UP * z, B + dp + UP * z, B + dp + UP * (z - .25)])
        for P, Q in ((A + dp, B + dp), (A, A + dp), (B + dp, B)): quad('balcony rail', [P + UP * z, Q + UP * z, Q + UP * (z + 1.05), P + UP * (z + 1.05)])
    def beam(k, p, q, s=0.6):
        d = (q - p); L = d.length
        bpy.ops.mesh.primitive_cube_add(size=1, location=(p + q) / 2); ob = bpy.context.active_object
        ob.scale = (s, s, L); ob.rotation_mode = 'QUATERNION'; ob.rotation_quaternion = d.to_track_quat('Z', 'Y')
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); ob.data.materials.append(MAT[k]); objs.append((ob, k))
    def text(k, body, size, loc, t, n):
        bpy.ops.object.text_add(); tx = bpy.context.active_object; tx.data.body = body; tx.data.size = size; tx.data.extrude = 0.12; tx.data.align_x = 'CENTER'
        bpy.ops.object.convert(target='MESH'); tx = bpy.context.active_object
        tx.rotation_euler = (math.pi / 2, 0, math.atan2(t.y, t.x)); tx.location = loc + n * 0.25
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); tx.data.materials.clear(); tx.data.materials.append(MAT[k]); objs.append((tx, k))
    extra(locals())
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
        if len(sel) > 1: bpy.ops.object.join()
        bpy.context.active_object.name = f'{NAME} - {k}'
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True)
    print(sorted(o.name for o in bpy.data.objects))

V = lambda x, y: Vector((x, y, 0))
# ---------------- Three Light: edges 0 south (SW->SE), 1 east, 2 north (NE->NW), 3 west
TL = [V(-189.65, -246.34), V(-116.77, -251.06), V(-115.80, -233.37), V(-188.48, -228.64)]
def three(L):
    panel, balcony, beam, text, edge, quad = L['panel'], L['balcony'], L['beam'], L['text'], L['edge'], L['quad']
    Z0, Z1, OPEN = 23.8, 91.8, 30.6
    for i in (0, 1, 3): panel('light glass', i, 0, edge(i)[4], Z0, Z1)
    a, b, t, n, d = edge(2)
    panel('light glass', 2, 0, d, OPEN, Z1)                                   # north face above the open level
    panel('dark glass', 2, d * 0.12, d * 0.82, 34.0, 85.2, 0.16)               # the big dark glass field
    panel('light glass', 2, 0, d, Z0, OPEN, -2.6)                              # recessed amenity glass at level 8
    A, B = a - n * 2.6, b - n * 2.6                                            # wood soffit under the tower
    quad('wood soffit', [a + UP * (OPEN - .05) + n * .1, A + UP * (OPEN - .05), B + UP * (OPEN - .05), b + UP * (OPEN - .05) + n * .1])
    c = d * 0.55                                                               # the W: two V columns
    tops = [c - 13, c, c + 13]; bots = [c - 6.5, c + 6.5]
    P = lambda u, z: a + t * u + n * 0.2 + UP * z
    for (ua, za), (ub, zb) in (((tops[0], OPEN), (bots[0], Z0)), ((bots[0], Z0), (tops[1], OPEN)), ((tops[1], OPEN), (bots[1], Z0)), ((bots[1], Z0), (tops[2], OPEN))):
        beam('concrete', P(ua, za), P(ub, zb), 1.1)
    quad('concrete', [P(c - 15, OPEN), P(c + 15, OPEN), P(c + 15, OPEN + 0.8), P(c - 15, OPEN + 0.8)])
    for f in range(3, 18):                                                     # staggered balconies on the dark field
        z = OPEN + f * FL
        for k, u in enumerate((d * 0.2, d * 0.38, d * 0.56, d * 0.74)):
            if (f + k) % 2 == 0: balcony(2, u, z, 3.6)
    for f in range(2, 18):
        balcony(3, 3.5, OPEN + f * FL); balcony(1, edge(1)[4] - 3.5, OPEN + f * FL)   # corner stacks on the ends
        if f % 2 == 0: balcony(0, edge(0)[4] * 0.3, OPEN + f * FL); balcony(0, edge(0)[4] * 0.7, OPEN + f * FL)
    for i in range(4):                                                         # stepped top: parapet screen over the east 60 percent
        a2, b2, t2, n2, d2 = edge(i)
        quad('coping', [a2 + n2 * .2 + UP * Z1, b2 + n2 * .2 + UP * Z1, b2 + n2 * .2 + UP * (Z1 + .6), a2 + n2 * .2 + UP * (Z1 + .6)])
    quad('coping', [p + UP * (Z1 + 0.02) for p in TL])                         # roof
    for i in (0, 1, 3):                                                        # close the recess ends at level 8
        pass
    a, b, t, n, d = edge(2)
    panel('light glass', 2, 0, d * 0.6, Z1, Z1 + 4.2, 0.1)
    a3, b3, t3, n3, d3 = edge(3)
    text('sign', '3', 5.5, a3 + t3 * (d3 / 2) + UP * (Z1 - 4.5), t3, n3)       # plain numeral on the west face top
run('HD Three Light', TL, 23.8, 91.8, '/home/claude/hd/threelight_hd.glb', three)

# ---------------- Two Light: edges 0 west (SW->NW?) ordering from the model loop, made CCW below
TW = [V(-95.81, -252.03), V(-24.13, -256.82), V(-20.44, -239.58), V(-95.07, -234.72)]   # SW, SE, NE, NW
def two(L):
    panel, balcony, text, edge, quad = L['panel'], L['balcony'], L['text'], L['edge'], L['quad']
    Z0, Z1 = 23.8, 82.9
    for i in range(4): panel('glass grid', i, 0, edge(i)[4], Z0, Z1)
    for f in range(1, 17):
        z = Z0 + 3.2 + f * FL
        for u in (4, 10, 16, 22): balcony(2, edge(2)[4] - u, z, 4.4)          # rows on the west end of the north face
        for u in (4, 10, 16, 22): balcony(0, u, z, 4.4)                         # and of the south face
        balcony(1, edge(1)[4] / 2, z); balcony(3, edge(3)[4] / 2, z)            # stacks on the two short ends
    for i in range(4):
        a, b, t, n, d = edge(i)
        quad('coping', [a + n * .2 + UP * Z1, b + n * .2 + UP * Z1, b + n * .2 + UP * (Z1 + .8), a + n * .2 + UP * (Z1 + .8)])
    a, b, t, n, d = edge(2)                                                    # TWO LIGHT on a frame above the west end, facing north
    u = d - 12.0; base = a + t * u + n * 0.4 + UP * (Z1 + 0.8)
    for k in range(5):
        p = base + t * (k * 3.4 - 6.8)
        quad('sign frame', [p - t * .08 + UP * 0, p + t * .08 + UP * 0, p + t * .08 + UP * 4.0, p - t * .08 + UP * 4.0])
    text('sign red', 'TWO LIGHT', 3.0, base + UP * 0.6, t, n)
run('HD Two Light', TW, 23.8, 82.9, '/home/claude/hd/twolight_hd.glb', two)
