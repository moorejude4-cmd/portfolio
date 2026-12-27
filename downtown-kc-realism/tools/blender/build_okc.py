"""One Kansas City Place, 1200 Main St: the block from the Midland's north end to 12th St, Main to Baltimore.
Facts: tallest building in Missouri, 42 storeys, 189.9 m to the roof, antenna to 199.3 m, completed 1988, a modern take on
the Art Deco City Hall (Wikipedia; CTBUH). Tower centre from Wikipedia coordinates. From Mapillary photos: blue reflective glass
shaft with two dark vertical slots on each face and stepped corner wings rising to a tiered crown (2019, from Main St south);
dark polished red-brown granite base with recessed dark glass, glass pyramid vestibules and planters on Main (2019, 2024);
granite podium with conical evergreens in planters along Baltimore (2018)."""
import bpy, bmesh, math, random
import numpy as np, cv2, cairocffi as cairo
from mathutils import Vector
T = '/home/claude/hd/tex/'; NAME = 'HD One Kansas City Place'; PX = 40
rng = np.random.default_rng(12); random.seed(12)
SC = 1 / 0.9998305077; AR = math.radians(0.9979749486)
def B(lx, lz, h=0.0):                                                          # game-local (x east, z south) to Blender
    xp = lx * math.cos(AR) - lz * math.sin(AR); zp = lx * math.sin(AR) + lz * math.cos(AR)
    return Vector((xp / SC - 100.046, -(zp / SC + 104.4994), h))
def save(n, a): cv2.imwrite(T + n, cv2.cvtColor(np.clip(a, 0, 255).astype(np.uint8), cv2.COLOR_RGB2BGR))
def surf(w, h):
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, int(w * PX), int(h * PX)); c = cairo.Context(s)
    c.translate(0, int(h * PX)); c.scale(PX, -PX); return s, c
def grab(s, base):
    a = np.frombuffer(s.get_data(), np.uint8).reshape(s.get_height(), s.get_width(), 4).astype(np.float32)
    al = a[:, :, 3:4] / 255; return base * (1 - al) + a[:, :, [2, 1, 0]]
def flat(w, h, col, sig=2.5, amp=4):
    W, H = int(w * PX), int(h * PX); img = np.zeros((H, W, 3), np.float32); img[:] = np.array(col) * 255
    return img + cv2.GaussianBlur(rng.normal(0, 1, (H, W)).astype(np.float32), (0, 0), sig)[:, :, None] * amp

# ---- textures
s, c = surf(6, 4.4); img = flat(6, 4.4, (0.33, 0.52, 0.68), 6, 6)            # blue reflective curtain wall, 1 floor x 4 panels
img[:int(0.9 * PX)] *= 0.86                                                    # spandrel band at the floor line
c.set_source_rgb(0.22, 0.34, 0.44); c.set_line_width(0.06)
for x in np.arange(0, 6.01, 1.5): c.move_to(x, 0); c.line_to(x, 4.4); c.stroke()
c.move_to(0, 0.02); c.line_to(6, 0.02); c.stroke(); c.move_to(0, 3.5); c.line_to(6, 3.5); c.stroke()
save('okc_glass.png', grab(s, img))
GR = (0.36, 0.28, 0.25)                                                        # dark polished red-brown granite base, 6 m bay
s, c = surf(6, 10); img = flat(6, 10, GR, 1.2, 9)
for x0, w in ((2.0, 2.0),):
    c.set_source_rgb(0.13, 0.15, 0.17); c.rectangle(x0, 0.3, w, 3.9); c.fill()
    c.set_source_rgb(0.03, 0.03, 0.03); c.set_line_width(0.06); c.rectangle(x0, 0.3, w, 3.9); c.stroke()
    c.move_to(x0 + w / 2, 0.3); c.line_to(x0 + w / 2, 4.2); c.stroke()
    c.set_source_rgb(0.15, 0.17, 0.19); c.rectangle(x0, 5.6, w, 3.2); c.fill()
c.set_source_rgb(0.20, 0.12, 0.10); c.rectangle(0, 4.6, 6, 0.6); c.fill(); c.rectangle(0, 9.4, 6, 0.6); c.fill()
c.set_source_rgba(1, 0.92, 0.86, 0.10)
for x in (0.2, 4.6): c.rectangle(x, 0, 0.25, 10); c.fill()                     # polish highlights on the piers
save('okc_granite.png', grab(s, img))

bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(n, c=(1, 1, 1), r=.7, m=0, tex=None):
    M = bpy.data.materials.new('HD ' + n); M.use_nodes = True; nt = M.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = m
    if tex:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(T + tex); nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    return M
MAT = {'glass': mat('okc blue glass', tex='okc_glass.png', r=.12, m=.55), 'slot': mat('okc dark slots', (0.08, 0.11, 0.15), .2, .5),
       'granite': mat('okc granite base', tex='okc_granite.png', r=.4, m=0), 'roof': mat('okc roofs', (0.28, 0.29, 0.30), .9),
       'pyramid glass': mat('okc vestibule glass', (0.12, 0.15, 0.17), .25, .2), 'frame': mat('okc dark frames', (0.08, 0.08, 0.08), .5, .6),
       'mast': mat('okc antenna', (0.55, 0.55, 0.56), .4, .8), 'planter': mat('okc planters', (0.27, 0.17, 0.14), .3, .1),
       'evergreens canopy': mat('okc evergreens', (0.11, 0.22, 0.12), .9)}
bms = {k: bmesh.new() for k in MAT}
def face(k, pts, uvs, out=None):
    bm = bms[k]; uvl = bm.loops.layers.uv.verify()
    if out is not None:
        nrm = (pts[1] - pts[0]).cross(pts[2] - pts[1])
        if nrm.dot(out) < 0: pts, uvs = pts[::-1], uvs[::-1]
    f = bm.faces.new([bm.verts.new(p) for p in pts])
    for l, uv in zip(f.loops, uvs): l[uvl].uv = uv
    return f
def poly_prism(k, ring, z0, z1, mod_w, mod_h=None, roof='roof', bottom=True):
    """ring: list of (lx, lz) corners in order; walls face away from the centroid of each edge's side."""
    cx = sum(p[0] for p in ring) / len(ring); cz = sum(p[1] for p in ring) / len(ring)
    run = 0.0
    for i in range(len(ring)):
        a, b = ring[i], ring[(i + 1) % len(ring)]; L = math.dist(a, b)
        A0, B0, B1, A1 = B(*a, z0), B(*b, z0), B(*b, z1), B(*a, z1)
        ex, ez = b[0] - a[0], b[1] - a[1]; nx, nz = ez, -ex                   # one of the two normals in local
        mx, mz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        test = B(mx + nx * 0.01, mz + nz * 0.01) - B(mx, mz)
        inward = (mx + nx - cx) ** 2 + (mz + nz - cz) ** 2 < (mx - cx) ** 2 + (mz - cz) ** 2
        out = -test if inward else test
        va, vb = ((z0 / mod_h, z1 / mod_h) if mod_h else (0, 1))
        face(k, [A0, B0, B1, A1], [(run / mod_w, va), ((run + L) / mod_w, va), ((run + L) / mod_w, vb), (run / mod_w, vb)], out)
        run += L
    up = Vector((0, 0, 1))
    if roof: face(roof, [B(*p, z1) for p in ring], [(0, 0)] * len(ring), up)
    if bottom: face(roof or k, [B(*p, z0) for p in ring], [(0, 0)] * len(ring), -up)
def notched(cx, cz, half, notch):
    h, n = half, notch
    return [(cx - h + n, cz - h), (cx + h - n, cz - h), (cx + h - n, cz - h + n), (cx + h, cz - h + n), (cx + h, cz + h - n),
            (cx + h - n, cz + h - n), (cx + h - n, cz + h), (cx - h + n, cz + h), (cx - h + n, cz + h - n), (cx - h, cz + h - n),
            (cx - h, cz - h + n), (cx - h + n, cz - h + n)]
rect = lambda x0, z0, x1, z1: [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]

# ---- tower: notched-corner shaft with tiered crown
CX, CZ = -122.0, -211.0
TIERS = [(20.0, 5.0, 10.0, 150.0), (15.0, 3.5, 150.0, 166.0), (11.0, 2.5, 166.0, 178.0), (7.0, 1.5, 178.0, 189.9)]
for half, nt_, z0, z1 in TIERS:
    poly_prism('glass', notched(CX, CZ, half, nt_), z0, z1, 6.0, 4.4)
for sx in (-1, 1):                                                             # corner pylons rising past the shaft
    for sz in (-1, 1):
        px, pz = CX + sx * (20 - 5 - 1.2), CZ + sz * (20 - 5 - 1.2)
        poly_prism('glass', rect(px - 1.2, pz - 1.2, px + 1.2, pz + 1.2), 150.0, 158.0 + (4 if sx == sz else 0), 6.0, 4.4)
for side in range(4):                                                          # two dark slots on every face of the shaft
    for off in (-6.5, 6.5):
        for z0, z1, hf in ((12.0, 148.0, 20.0), (151.0, 164.0, 15.0)):
            if side == 0: a, b = (CX + off - 0.45, CZ - hf - 0.06), (CX + off + 0.45, CZ - hf - 0.06); o = (0, -1)
            elif side == 1: a, b = (CX + off - 0.45, CZ + hf + 0.06), (CX + off + 0.45, CZ + hf + 0.06); o = (0, 1)
            elif side == 2: a, b = (CX - hf - 0.06, CZ + off - 0.45), (CX - hf - 0.06, CZ + off + 0.45); o = (-1, 0)
            else: a, b = (CX + hf + 0.06, CZ + off - 0.45), (CX + hf + 0.06, CZ + off + 0.45); o = (1, 0)
            out = B(a[0] + o[0], a[1] + o[1]) - B(*a)
            face('slot', [B(*a, z0), B(*b, z0), B(*b, z1), B(*a, z1)], [(0, 0)] * 4, out)
poly_prism('mast', rect(CX - 0.4, CZ - 0.4, CX + 0.4, CZ + 0.4), 189.9, 199.3, 1.0, roof='mast')

# ---- 12th St between Baltimore and Main (the city model stops short of it here): asphalt, double yellow, sidewalks, curbs
for k, tex_, r_ in (('road', 'asphalt_hd.png', .92), ('walk', 'sidewalk_hd.png', .85), ('paint', None, .7), ('curb', None, .8)):
    MAT[k] = mat('12th st ' + k, (0.92, 0.70, 0.12) if k == 'paint' else (0.62, 0.61, 0.58) if k == 'curb' else (1, 1, 1), r_, tex=tex_); bms[k] = bmesh.new()
up = Vector((0, 0, 1))
def slab(k, x0, z0, x1, z1, h, tile):
    face(k, [B(x0, z0, h), B(x1, z0, h), B(x1, z1, h), B(x0, z1, h)], [(x0 / tile, z0 / tile), (x1 / tile, z0 / tile), (x1 / tile, z1 / tile), (x0 / tile, z1 / tile)], up)
RX0, RX1 = -200.0, -97.0
slab('road', RX0, -249.5, RX1, -236.5, 0.06, 4.0)
for dz in (-0.17, 0.17): slab('paint', RX0, -243.0 + dz - 0.06, RX1, -243.0 + dz + 0.06, 0.07, 1.0)
slab('walk', RX0, -236.5, RX1, -232.0, 0.21, 4.5); slab('walk', RX0, -254.0, RX1, -249.5, 0.21, 4.5)
for zc in (-236.5, -249.5):
    face('curb', [B(RX0, zc, 0.06), B(RX1, zc, 0.06), B(RX1, zc, 0.21), B(RX0, zc, 0.21)], [(0, 0)] * 4, B(0, zc + (-1 if zc > -243 else 1)) - B(0, zc))

# ---- granite podium over the rest of the block (Midland north end to 12th St, Main to Baltimore)
PX0, PX1, PZ0, PZ1, ZP = -177.5, -98.0, -232.0, -152.0, -190.0
poly_prism('granite', rect(PX0, PZ0, PX1, ZP), 0.0, 10.0, 6.0)
poly_prism('granite', rect(PX0, ZP, PX1 - 9.0, PZ1), 0.0, 10.0, 6.0)          # set back behind a plaza on Main
poly_prism('roof', rect(PX1 - 9.0, ZP, PX1, PZ1), 0.0, 0.24, 4.0)              # plaza paving
poly_prism('granite', notched(CX, CZ, 20.6, 5.0), 0.0, 10.0, 6.0, roof=None)   # tower base wrapped in granite
for i, z in enumerate((-182.0, -168.0)):                                       # glass pyramid vestibules on Main
    x = PX1 - 4.5; s2 = 3.0
    poly_prism('pyramid glass', rect(x - s2, z - s2, x + s2, z + s2), 0.24, 2.6, 2.0, roof=None)
    apex = B(x, z, 4.7); ring = [B(x - s2, z - s2, 2.6), B(x + s2, z - s2, 2.6), B(x + s2, z + s2, 2.6), B(x - s2, z + s2, 2.6)]
    for j in range(4):
        p, q = ring[j], ring[(j + 1) % 4]; mid = (p + q) / 2
        face('pyramid glass', [p, q, apex], [(0, 0), (1, 0), (.5, 1)], mid - B(x, z, 2.6))
        for e in (p, q): pass
    for j in range(4):
        p = ring[j]; d = (apex - p); d.normalize()
        bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.06, depth=(apex - p).length, location=(p + apex) / 2)
        o = bpy.context.active_object; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d)
        o.data.materials.append(MAT['frame']); o['k'] = 'frame'
for z in np.arange(PZ1 - 5, PZ0 + 4, -9.0):                                    # planters with conical evergreens on Baltimore
    x = PX0 - 1.2
    poly_prism('planter', rect(x - 0.9, z - 0.9, x + 0.9, z + 0.9), 0.0, 0.85, 1.8, roof='planter')
    bpy.ops.mesh.primitive_cone_add(vertices=10, radius1=0.75, depth=3.4, location=B(x, z, 0.85 + 1.7))
    o = bpy.context.active_object; o.data.materials.append(MAT['evergreens canopy']); o['k'] = 'evergreens canopy'

objs = [(o, o['k']) for o in bpy.data.objects if 'k' in o]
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
bpy.ops.export_scene.gltf(filepath='/home/claude/hd/okc_hd.glb', export_format='GLB', use_selection=True)
print('tower centre Blender', tuple(round(v, 1) for v in B(CX, CZ)), 'podium', tuple(round(v, 1) for v in B(PX0, PZ0)), tuple(round(v, 1) for v in B(PX1, PZ1)))
