"""Hilton President (Hotel President, 1925) HD rebuild. Footprint from Downtown_KC.glb parts 1346431612-16,
facade from Wikimedia 'Hotel President KC 01' and the NRHP nomination (stone ground floor, terra cotta 2nd-3rd,
strapwork brick shaft, banded frieze above the 12th floor, pedimented windows, corner curved gables)."""
import bpy, bmesh, math
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
T = '/home/claude/hd/tex/'; UP = Vector((0, 0, 1))
NAME = 'HD Hilton President Kansas City'

def mat(n, c=(1, 1, 1), r=.8, m=0, tex=None, nrm=None, es=0):
    M = bpy.data.materials.new('HD ' + n); M.use_nodes = True; nt = M.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = m
    if tex:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(T + tex); nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    if nrm:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(T + nrm); t.image.colorspace_settings.name = 'Non-Color'
        nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(t.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], b.inputs['Normal'])
    if es:
        b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = es
    return M
MAT = {k: mat(k, tex=f'hp_{k}.png', nrm=f'hp_{k}_n.png') for k in ('base', 'arch', 'shaft', 'top', 'parapet')}
MAT['frieze'] = mat('hp frieze', r=.6, tex='hp_frieze.png')
MAT['cream'] = mat('hp terra cotta', (0.80, 0.72, 0.56), .6)
MAT['roof'] = mat('hp roof', (0.16, 0.16, 0.15), .95)
MAT['sign'] = mat('hp PRESIDENT letters', (0.95, 0.95, 0.93), .4, es=0.9)
MAT['signframe'] = mat('hp sign frame', (0.08, 0.08, 0.08), .5, .7)
MAT['pole'] = mat('hp flagpole', (0.8, 0.8, 0.82), .3, .9)

bms = {k: bmesh.new() for k in MAT}
def quad(k, pts, uvs):
    bm = bms[k]; uvl = bm.loops.layers.uv.verify()
    vs = [bm.verts.new(p) for p in pts]; f = bm.faces.new(vs)
    for l, uv in zip(f.loops, uvs): l[uvl].uv = uv
    return f
def poly(k, pts, uvscale=4.0):
    bm = bms[k]; uvl = bm.loops.layers.uv.verify()
    f = bm.faces.new([bm.verts.new(p) for p in pts])
    for l in f.loops: l[uvl].uv = (l.vert.co.x / uvscale, l.vert.co.y / uvscale)

# ---- footprint (CCW, Blender XY), outward normal is to the right of travel
SW, SE = Vector((-283.47, -148.14, 0)), Vector((-251.56, -149.86, 0))
A, B, C, D = Vector((-250.74, -134.67, 0)), Vector((-270.83, -133.58, 0)), Vector((-270.34, -124.54, 0)), Vector((-250.25, -125.64, 0))
NE, NW = Vector((-249.37, -109.60, 0)), Vector((-281.28, -107.88, 0))
FOOT = [SW, SE, A, B, C, D, NE, NW]
Z = dict(base=(0, 5.0), arch=(5.0, 11.6), shaft=(11.6, 39.2), frieze=(39.2, 40.6), top=(40.6, 47.0), parapet=(47.0, 49.4))
ROOF = 48.8
EDGES = [  # a, b, kind, bays
    (SW, SE, 'front', 6), (SE, A, 'plain', 3), (A, B, 'court', 4), (B, C, 'court', 2), (C, D, 'court', 4),
    (D, NE, 'plain', 3), (NE, NW, 'front', 6), (NW, SW, 'front', 7)]

def frame(a, b):
    t = (b - a); L = t.length; t /= L; n = Vector((t.y, -t.x, 0)); return t, n, L
def wall(a, b, k, z0, z1, bw, th, off=0.0, v0=None):
    t, n, L = frame(a, b); o = n * off
    vz0 = (z0 - (v0 if v0 is not None else z0)) / th; vz1 = (z1 - (v0 if v0 is not None else z0)) / th
    quad(k, [a + o + UP * z0, b + o + UP * z0, b + o + UP * z1, a + o + UP * z1], [(0, vz0), (L / bw, vz0), (L / bw, vz1), (0, vz1)])
def ribbon(a, b, k, z0, z1, proj, tw=None, th=None, ext=True):
    """Projecting band: outer face + top + bottom, extended past both ends so corners close."""
    t, n, L = frame(a, b); e = t * (proj if ext else 0)
    a2, b2 = a - e, b + e; o = n * proj
    U = (L + 2 * proj) / (tw or 1.0)
    quad(k, [a2 + o + UP * z0, b2 + o + UP * z0, b2 + o + UP * z1, a2 + o + UP * z1], [(0, 0), (U, 0), (U, 1 if th is None else (z1 - z0) / th), (0, 1 if th is None else (z1 - z0) / th)])
    quad(k, [a2 + UP * z1, a2 + o + UP * z1, b2 + o + UP * z1, b2 + UP * z1], [(0, 0), (0, .1), (U, .1), (U, 0)])
    quad(k, [a2 + UP * z0, b2 + UP * z0, b2 + o + UP * z0, a2 + o + UP * z0], [(0, 0), (U, 0), (U, .1), (0, .1)])
def box(k, p0, p1, z0, z1, tw=4.0):
    """Axis-free box from a footprint rectangle (p0..p1 opposite corners in local frame of edge SW->SE)."""
    pass

for a, b, kind, nb in EDGES:
    t, n, L = frame(a, b); bw = L / nb
    if kind == 'front':
        for k in ('base', 'arch', 'top', 'parapet'):
            wall(a, b, k, *Z[k], bw, Z[k][1] - Z[k][0])
        wall(a, b, 'shaft', *Z['shaft'], bw, 3.067 * 3)
    elif kind == 'plain':
        wall(a, b, 'base', *Z['base'], 5.4, 5.0)
        wall(a, b, 'shaft', 5.0, 39.2, 5.4, 3.067 * 3, v0=5.0)
        wall(a, b, 'shaft', 40.6, 47.0, 5.4, 3.067 * 3, v0=40.6)
        wall(a, b, 'parapet', 47.0, 49.4, 5.4, 2.4)
    else:  # light court walls, above the court infill
        wall(a, b, 'shaft', 15.0, 49.4, 5.4, 3.067 * 3, v0=15.0)
    if kind != 'court':
        ribbon(a, b, 'cream', 4.95, 5.25, 0.18)                       # stone cap over ground floor
        ribbon(a, b, 'cream', 11.45, 11.7, 0.12)                      # string course
        ribbon(a, b, 'frieze', 39.2, 40.6, 0.22, tw=2.8)              # banded terra cotta frieze
        ribbon(a, b, 'cream', 46.95, 47.3, 0.32)                      # cornice under parapet
        ribbon(a, b, 'cream', 49.4, 49.58, 0.1)                       # coping
    else:
        ribbon(a, b, 'cream', 49.4, 49.55, 0.08)

# ---- roofs: main deck, court infill (to 15 m) and its walls, bridge span (41-46 m), penthouse (49-55 m)
poly('roof', [p + UP * ROOF for p in FOOT])
CI = [B, A, Vector((-250.25, -125.64, 0)), C]  # court infill quad (B, A, D, C)
CI = [B + Vector((0, -0.01, 0)), A, D, C]
for a, b in ((A, D),):
    wall(a, b, 'base', 0, 5.0, 5.4, 5.0); wall(a, b, 'shaft', 5.0, 15.0, 5.4, 3.067 * 3, v0=5.0)
    ribbon(a, b, 'cream', 4.95, 5.25, 0.18); ribbon(a, b, 'cream', 15.0, 15.25, 0.12)
poly('roof', [B + UP * 15, A + UP * 15, D + UP * 15, C + UP * 15])
BR = [Vector((-258.09, -134.27, 0)), A, D, Vector((-257.6, -125.23, 0))]
for a, b in ((BR[3], BR[0]), (A, D)):
    wall(a, b, 'shaft', 41.0, 46.0, 5.4, 3.067 * 3, v0=41.0)
poly('roof', [p + UP * 46.0 for p in BR]); poly('roof', [p + UP * 41.0 for p in reversed(BR)])
PH = [Vector((-265.32, -124.81, 0)), Vector((-258.0, -125.23, 0)), Vector((-257.64, -118.89, 0)), Vector((-264.96, -118.48, 0))]
for i in range(4):
    a, b = PH[i], PH[(i + 1) % 4]
    wall(a, b, 'shaft', ROOF, 55.0, 5.4, 3.067 * 3, v0=ROOF - 1.0)
    ribbon(a, b, 'cream', 55.0, 55.25, 0.1)
poly('roof', [p + UP * 55.0 for p in PH])

# ---- corner curved gables, end-bay curved pediments, parapet finials (front faces)
def gable_profile(w):
    """Segmental curved gable: short shoulders, S-curves, rounded crown (s from 0..w, z above parapet)."""
    pts = [(0, 0), (0, 0.9), (0.18 * w, 0.9)]
    for i in range(1, 9):                              # S-curve up to the crown
        u = i / 8; s = 0.18 * w + u * 0.17 * w; z = 0.9 + 1.5 * (3 * u * u - 2 * u ** 3)
        pts.append((s, z))
    for i in range(1, 12):                             # rounded crown
        a = math.pi - i * math.pi / 12; r = 0.15 * w
        pts.append((w / 2 + r * math.cos(a), 2.4 + r * 0.55 * math.sin(a)))
    right = [(w - s, z) for s, z in reversed(pts)]
    return pts + right[1:]
def gable(a, b, s0, w):
    t, n, L = frame(a, b)
    for k, grow, depth, off in (('cream', 0.22, 0.6, -0.05), ('parapet', 0.0, 0.45, 0.0)):
        prof = gable_profile(w)
        if grow:  # enlarged coping silhouette sitting just behind the brick face
            cx = w / 2; prof = [((s - cx) * (1 + 2 * grow / w) + cx, z * (1 + grow / 2.6) + (0 if z == 0 else 0)) for s, z in prof]
        base = a + t * s0 + UP * 49.4 + n * off
        bm = bms[k]; uvl = bm.loops.layers.uv.verify()
        front = [bm.verts.new(base + t * s + UP * z) for s, z in prof]
        back = [bm.verts.new(base + t * s + UP * z - n * depth) for s, z in prof]
        f = bm.faces.new(front)
        for l in f.loops:
            p = l.vert.co - base; l[uvl].uv = (p.dot(t) / w, 0.12 + p.z / 2.4 * 0.75)
        bm.faces.new(list(reversed(back)))
        for i in range(len(prof) - 1):
            q = bm.faces.new([front[i], back[i], back[i + 1], front[i + 1]])
            for l in q.loops: l[uvl].uv = (0.5, 0.05)
    # cartouche on the gable face
    c = a + t * (s0 + w / 2) + UP * (49.4 + 1.55) + n * 0.06
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.42, depth=0.12, location=c, rotation=(math.pi / 2, 0, math.atan2(t.y, t.x)))
    keep_obj(bpy.context.active_object, 'cream')
def pediment(a, b, s0, w):
    """Segmental (curved) pediment over the end-bay window pair, 44.9-45.9 m."""
    t, n, L = frame(a, b)
    c = a + t * (s0 + w / 2) + UP * 45.05 + n * 0.12
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=1.75, depth=0.3, location=c, rotation=(math.pi / 2, 0, math.atan2(t.y, t.x)))
    ob = bpy.context.active_object; ob.scale = (1, 0.5, 1)
    bm = bmesh.new(); bm.from_mesh(ob.data)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0), plane_no=(0, -1, 0), clear_outer=True)
    bm.to_mesh(ob.data); bm.free(); keep_obj(ob, 'cream')
extra = []
def keep_obj(o, k): o.data.materials.clear(); o.data.materials.append(MAT[k]); extra.append((o, k))
def finial(p, n):
    bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.22, radius2=0.02, depth=0.8, location=p + UP * 49.98 - n * 0.05)
    keep_obj(bpy.context.active_object, 'cream')
    bpy.ops.mesh.primitive_cube_add(size=0.34, location=p + UP * 49.62 - n * 0.05); keep_obj(bpy.context.active_object, 'cream')
for a, b, kind, nb in EDGES:
    if kind != 'front': continue
    t, n, L = frame(a, b); bw = L / nb
    for s0 in (0.0, L - bw): gable(a, b, s0, bw); pediment(a, b, s0, bw)
    for i in range(2, nb - 1): finial(a + t * (i * bw), n)

# ---- PRESIDENT roof sign on the 14th Street side (steel frame, white letters)
t, n, L = frame(SW, SE)
bpy.ops.object.text_add(location=(0, 0, 0)); tx = bpy.context.active_object
tx.data.body = 'PRESIDENT'; tx.data.size = 4.3; tx.data.extrude = 0.12; tx.data.align_x = 'CENTER'
bpy.ops.object.convert(target='MESH'); tx = bpy.context.active_object
tx.rotation_euler = (math.pi / 2, 0, math.atan2(t.y, t.x)); tx.location = SW + t * (L / 2) - n * 2.4 + UP * 50.7
keep_obj(tx, 'sign')
for z in (51.0, 53.6):
    bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.06, depth=25.0, location=SW + t * (L / 2) - n * 2.65 + UP * z, rotation=(0, math.pi / 2, math.atan2(t.y, t.x)))
    keep_obj(bpy.context.active_object, 'signframe')
for i in range(10):
    p = SW + t * (L / 2 - 12.2 + i * 2.71) - n * 2.65
    bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.07, depth=5.3, location=p + UP * (ROOF + 2.65)); keep_obj(bpy.context.active_object, 'signframe')
    bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.05, depth=3.6, location=p - n * 1.2 + UP * (ROOF + 1.5), rotation=(0.6, 0, math.atan2(t.y, t.x) + math.pi / 2)); keep_obj(bpy.context.active_object, 'signframe')

# ---- flagpole at the northwest corner gable
p = NW + Vector((2.2, -1.8, 0))
bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.07, depth=9.0, location=p + UP * (ROOF + 4.5)); keep_obj(bpy.context.active_object, 'pole')
bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=6, radius=0.16, location=p + UP * (ROOF + 9.1)); keep_obj(bpy.context.active_object, 'pole')

# ---- assemble one object per material
for k, bm in bms.items():
    if not bm.faces: continue
    me = bpy.data.meshes.new(k); bm.normal_update(); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(f'{NAME} - {k}', me); bpy.context.collection.objects.link(ob); me.materials.append(MAT[k])
for k in MAT:
    sel = [o for o, kk in extra if kk == k]
    main = bpy.data.objects.get(f'{NAME} - {k}')
    if main: sel = sel + [main]
    if not sel: continue
    bpy.ops.object.select_all(action='DESELECT')
    for o in sel: o.select_set(True)
    bpy.context.view_layer.objects.active = sel[-1]
    if len(sel) > 1: bpy.ops.object.join()
    o = bpy.context.active_object; o.name = f'{NAME} - {k}'
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath='/home/claude/hd/president_hd.glb', export_format='GLB', use_selection=True)
print(sorted(o.name for o in bpy.data.objects))
