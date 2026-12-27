"""KC Streetcar overhead contact system on Main: contact wire over each track, galvanized poles with cantilever arms.
Track centrelines from the game's street-details.json (glTF x,z -> Blender x,-z)."""
import bpy, bmesh, json, math
from mathutils import Vector
UP = Vector((0, 0, 1)); NAME = 'HD Streetcar overhead'
tr = json.load(open('/home/claude/portfolio/downtown-kc/assets/street-details.json'))['tram']
B = lambda p: Vector((p[0], -p[1], 0))
A = [B(p) for p in tr[0]] + [B(p) for p in tr[1][1:]] + [B(p) for p in tr[2][1:]]       # track A, south to north end
Bt = [B(p) for p in tr[5]] + [B(p) for p in tr[3][1:]] + [B(p) for p in tr[4][1:]]      # track B
def resample(line, step):
    out = [line[0]]; acc = 0.0
    for i in range(1, len(line)):
        a, b = line[i - 1], line[i]; d = (b - a).length
        while acc + d >= step:
            t = (step - acc) / d; a = a + (b - a) * t; d = (b - a).length; out.append(a.copy()); acc = 0.0
        acc += d
    out.append(line[-1]); return out
def nearest(p, line):
    best = (1e9, None)
    for q in line:
        dd = (q - p).length
        if dd < best[0]: best = (dd, q)
    return best
bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(n, c, r, m):
    M = bpy.data.materials.new('HD ' + n); M.use_nodes = True; b = M.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = m; return M
MAT = {'poles': mat('ocs galvanized poles', (0.56, 0.58, 0.59), .45, .8), 'wire canopy': mat('ocs contact wire', (0.12, 0.10, 0.08), .5, .8),
       'arms canopy': mat('ocs cantilever arms', (0.52, 0.54, 0.55), .45, .8), 'insulators canopy': mat('ocs insulators', (0.30, 0.22, 0.16), .6, 0)}
bms = {k: bmesh.new() for k in MAT}
def beam(k, p, q, s):
    d = q - p; L = d.length
    if L < 1e-3: return
    z = d.normalized(); x = z.cross(UP) if abs(z.z) < 0.95 else Vector((1, 0, 0)); x.normalize(); y = z.cross(x)
    bm = bms[k]; vs = []
    for e in (0, 1):
        c = p + d * e
        for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1)): vs.append(bm.verts.new(c + x * sx * s / 2 + y * sy * s / 2))
    for f in ((0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)): bm.faces.new([vs[i] for i in f])
WIRE = 5.75
for line in (A, Bt):                                                         # contact wires, gently zig-zagged
    pts = resample(line, 6.0)
    for i in range(1, len(pts)):
        beam('wire canopy', pts[i - 1] + UP * WIRE, pts[i] + UP * WIRE, 0.03)
poles = 0
def side_poles(line, other, offset0):
    global poles
    oth = resample(other, 1.0)
    for i, p in enumerate(resample(line, 36.0)[1:-1]):
        d, q = nearest(p, oth)
        out = (p - q).normalized() if d < 12 else Vector((1, 0, 0))
        out.z = 0; out.normalize()
        base = p + out * 3.6
        beam('poles', base, base + UP * 7.6, 0.24); beam('poles', base, base + UP * 0.25, 0.5)
        beam('arms canopy', base + UP * 6.5, p - out * 0.4 + UP * 6.5, 0.09)
        beam('arms canopy', base + UP * 7.4, base + (p - base) * 0.6 + UP * 6.5, 0.06)
        beam('insulators canopy', p + UP * 6.45, p + UP * (WIRE + 0.06), 0.07)
        poles += 1
side_poles(A, Bt, 0); side_poles(Bt, A, 18)
for k, bm in bms.items():
    me = bpy.data.meshes.new(k); bm.normal_update(); bm.to_mesh(me); bm.free(); me.materials.append(MAT[k])
    ob = bpy.data.objects.new(f'{NAME} - {k}', me); bpy.context.collection.objects.link(ob)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath='/home/claude/hd/streetcar_ocs_hd.glb', export_format='GLB', use_selection=True)
print('poles', poles)
