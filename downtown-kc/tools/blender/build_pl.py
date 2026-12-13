"""Kansas City Power and Light Building (1931, Hoit Price & Barnes) HD rebuild.
Tier outlines and heights from Downtown_KC.glb; look from Wikimedia night photo, base ornament photo and
Mapillary 2018: buff limestone, punched window grid, blank fluted west firewall, setbacks with rising piers,
prismatic glass lantern that glows red-orange."""
import bpy, bmesh, math
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
T = '/home/claude/hd/tex/'; UP = Vector((0, 0, 1)); NAME = 'HD Kansas City Power and Light Building'

def mat(n, c=(1, 1, 1), r=.75, m=0, tex=None, nrm=None, emit=None, es=0):
    M = bpy.data.materials.new('HD ' + n); M.use_nodes = True; nt = M.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = m
    t = None
    if tex:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(T + tex); nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    if nrm:
        tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = bpy.data.images.load(T + nrm); tn.image.colorspace_settings.name = 'Non-Color'
        nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(tn.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], b.inputs['Normal'])
    if emit:
        if t: nt.links.new(t.outputs['Color'], b.inputs['Emission Color'])
        else: b.inputs['Emission Color'].default_value = (*emit, 1)
        b.inputs['Emission Strength'].default_value = es
    return M
MAT = {k: mat('pl ' + k, tex=f'pl_{k}.png', nrm=f'pl_{k}_n.png') for k in ('base', 'shaft', 'upper', 'west', 'stone')}
MAT['lantern'] = mat('pl lantern glass', r=.2, tex='pl_lantern.png', emit=(1, .4, .15), es=2.2)
MAT['roof'] = mat('pl roof', (0.30, 0.29, 0.27), .95)
MAT['metal'] = mat('pl spire', (0.55, 0.50, 0.40), .35, .8)

bms = {k: bmesh.new() for k in MAT}
def face(k, pts, uvs=None, uvscale=4.0):
    bm = bms[k]; uvl = bm.loops.layers.uv.verify()
    f = bm.faces.new([bm.verts.new(p) for p in pts])
    for i, l in enumerate(f.loops): l[uvl].uv = uvs[i] if uvs else (l.vert.co.x / uvscale, l.vert.co.y / uvscale)
def frame(a, b):
    t = b - a; L = t.length; t /= L; return t, Vector((t.y, -t.x, 0)), L
def wall(a, b, k, z0, z1, bw, th, v0=None, off=0.0):
    t, n, L = frame(a, b); o = n * off; v0 = z0 if v0 is None else v0
    face(k, [a + o + UP * z0, b + o + UP * z0, b + o + UP * z1, a + o + UP * z1],
         [(0, (z0 - v0) / th), (L / bw, (z0 - v0) / th), (L / bw, (z1 - v0) / th), (0, (z1 - v0) / th)])
def prism(k, base, t, n, w, d, z0, z1, uvs=4.0):
    """Box standing on the wall plane: w along t, d out along n."""
    p = [base - t * w / 2, base + t * w / 2, base + t * w / 2 + n * d, base - t * w / 2 + n * d]
    for i in range(4):
        a, b = p[i], p[(i + 1) % 4]; L = (b - a).length
        face(k, [a + UP * z0, b + UP * z0, b + UP * z1, a + UP * z1], [(0, z0 / uvs), (L / uvs, z0 / uvs), (L / uvs, z1 / uvs), (0, z1 / uvs)])
    face(k, [q + UP * z1 for q in p])
def cap(k, base, t, n, w, d, z0, h):
    """Stepped deco cap: shrinking block plus pyramid point."""
    prism(k, base + n * 0.05, t, n, w * 0.72, d * 0.8, z0, z0 + h * 0.4)
    c = base + n * (d * 0.45) + UP * (z0 + h * 0.4); top = base + n * (d * 0.45) + UP * (z0 + h)
    p = [base - t * w * 0.3 + n * 0.1, base + t * w * 0.3 + n * 0.1, base + t * w * 0.3 + n * d * 0.75, base - t * w * 0.3 + n * d * 0.75]
    for i in range(4): face(k, [p[i] + UP * (z0 + h * 0.4), p[(i + 1) % 4] + UP * (z0 + h * 0.4), top])

V = lambda x, y: Vector((x, y, 0))
TIERS = [  # z0, z1, SW, SE, NE, NW  (CCW)
    (0.0, 93.0, V(-333.24, -144.77), V(-302.16, -146.53), V(-299.92, -106.84), V(-331.01, -105.10)),
    (93.0, 107.0, V(-331.76, -143.46), V(-303.48, -145.05), V(-301.40, -108.16), V(-329.69, -106.58)),
    (107.0, 118.0, V(-329.66, -141.57), V(-305.37, -142.94), V(-303.51, -110.05), V(-327.81, -108.69)),
    (118.0, 127.0, V(-327.34, -139.50), V(-307.44, -140.62), V(-305.83, -112.12), V(-325.73, -111.01)),
    (127.0, 134.0, V(-324.17, -136.67), V(-310.27, -137.46), V(-309.00, -114.95), V(-322.91, -114.17))]
PAR = 1.4  # parapet height above each deck
for ti, (z0, z1, SW, SE, NE, NW) in enumerate(TIERS):
    sides = [(SW, SE, 'south'), (SE, NE, 'east'), (NE, NW, 'north'), (NW, SW, 'west')]
    for a, b, side in sides:
        t, n, L = frame(a, b); nb = max(1, round(L / 3.6)); bw = L / nb
        top = z1 + PAR
        if side == 'west':
            wall(a, b, 'west', z0, top, 4.0, 4.0)
        elif ti == 0:
            wall(a, b, 'base', 0, 7.72, bw, 7.72)
            wall(a, b, 'shaft', 7.72, top, bw, 3.86 * 4, v0=7.72)
            # rising piers over the top six floors, every other bay, breaking through the parapet
            for i in range(0, nb + 1, 2):
                p = a + t * (i * bw)
                prism('stone', p, t, n, 0.9 if 0 < i < nb else 1.3, 0.5, 70.0, top + 1.6)
                cap('stone', p, t, n, 0.9 if 0 < i < nb else 1.3, 0.5, top + 1.6, 2.4)
            # projecting band over the base
            prism('stone', a + t * (L / 2), t, n, L + 0.6, 0.35, 7.6, 8.1)
        else:
            wall(a, b, 'upper', z0, top, bw, 3.86 * 2, v0=z0)
            for i in range(nb + 1):                                   # tall piers between the window strips
                p = a + t * (i * bw); corner = i in (0, nb)
                prism('stone', p, t, n, 1.2 if corner else 0.75, 0.55, z0, top + 1.8)
                cap('stone', p, t, n, 1.2 if corner else 0.75, 0.55, top + 1.8, 3.0 if corner else 2.2)
        # coping
        prism('stone', a + t * (L / 2) + n * 0.0, t, n, L + 0.5, 0.25, top, top + 0.3)
    face('roof', [p + UP * z1 for p in (SW, SE, NE, NW)])

# ---- lantern: chamfered stages, prismatic glass with stone mullions, stepped crown, spire
C = V(-316.58, -125.81); ang = math.atan2(-106.84 + 105.10, -299.92 + 331.01)
def octo(s, ch):
    pts = []
    for k in range(4):
        a = ang + k * math.pi / 2
        u, v = Vector((math.cos(a), math.sin(a), 0)), Vector((-math.sin(a), math.cos(a), 0))
        pts += [C + u * (s / 2) - v * (s / 2 - ch), C + u * (s / 2) + v * (s / 2 - ch)]
    return pts
def stage(k, s, ch, z0, z1, uv=4.0, s1=None, ch1=None):
    lo = octo(s, ch); hi = octo(s1 or s, ch1 if ch1 is not None else ch)
    for i in range(8):
        a, b, c, d = lo[i], lo[(i + 1) % 8], hi[(i + 1) % 8], hi[i]; L = (b - a).length
        face(k, [a + UP * z0, b + UP * z0, c + UP * z1, d + UP * z1], [(0, 0), (L / uv, 0), (L / uv, (z1 - z0) / uv), (0, (z1 - z0) / uv)])
    face(k, [p + UP * z1 for p in hi]); return hi
stage('stone', 12.4, 2.6, 134.0, 135.2)
stage('stone', 10.6, 2.2, 135.2, 136.1)
gl = octo(8.6, 1.8)
for i in range(8):
    a, b = gl[i], gl[(i + 1) % 8]; L = (b - a).length
    face('lantern', [a + UP * 136.1, b + UP * 136.1, b + UP * 142.3, a + UP * 142.3], [(0, 0), (L / 2.0, 0), (L / 2.0, 1), (0, 1)])
    t, n, _ = frame(a, b)
    for p in (a, (a + b) / 2):                                   # stone mullions
        prism('stone', p - n * 0.1, t, n, 0.45, 0.35, 136.1, 142.3)
stage('stone', 9.4, 2.0, 142.3, 143.3)
stage('stone', 7.4, 1.6, 143.3, 144.4)
stage('stone', 5.6, 1.2, 144.4, 147.0, s1=1.2, ch1=0.26)
for k in range(4):                                               # corner pinnacles on the top deck
    a = ang + math.pi / 4 + k * math.pi / 2; p = C + Vector((math.cos(a), math.sin(a), 0)) * 9.4
    t = Vector((math.cos(a + math.pi / 2), math.sin(a + math.pi / 2), 0)); n = Vector((math.cos(a), math.sin(a), 0))
    prism('stone', p - n * 0.6, t, n, 1.3, 1.2, 134.0, 138.0); cap('stone', p - n * 0.6, t, n, 1.3, 1.2, 138.0, 2.6)
bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.14, depth=4.2, location=C + UP * 149.0)
spire = bpy.context.active_object
bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=8, radius=0.32, location=C + UP * 151.2)
ball = bpy.context.active_object

for k, bm in bms.items():
    if not bm.faces: continue
    me = bpy.data.meshes.new(k); bm.normal_update(); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(f'{NAME} - {k}', me); bpy.context.collection.objects.link(ob); me.materials.append(MAT[k])
for o in (spire, ball): o.data.materials.append(MAT['metal'])
bpy.ops.object.select_all(action='DESELECT'); spire.select_set(True); ball.select_set(True); bpy.context.view_layer.objects.active = spire
bpy.ops.object.join(); bpy.context.active_object.name = f'{NAME} - metal'; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath='/home/claude/hd/powerlight_hd.glb', export_format='GLB', use_selection=True)
print(sorted(o.name for o in bpy.data.objects))
