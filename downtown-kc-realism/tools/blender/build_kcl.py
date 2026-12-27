"""KC Live! courtyard: stage at the south (14th St) end facing north (per Jude), 39 x 17 ft LED screen (Flatland 2018),
banner hoop (KCUR 2024), dance floor, fire pits and soft seating (Cordish venue sheet). Coordinates: glTF stations -> Blender (x, -z)."""
import bpy, bmesh, math, json
import numpy as np, cv2, cairocffi as cairo
from mathutils import Vector
T = '/home/claude/hd/tex/'; UP = Vector((0, 0, 1)); NAME = 'HD KC Live courtyard'
st = json.load(open('/home/claude/portfolio/downtown-kc/assets/district.json'))['stations']
B = lambda x, z: Vector((x, -z, 0))            # glTF (x, z) -> Blender (x, y)
L0, R0, Z0 = st[0]; L1, R1, Z1 = st[-1]        # north row, south row
cx_s = (L1 + R1) / 2; cx_n = (L0 + R0) / 2
# ---- LED screen texture: original graphic, plain venue name only
W, H = 1190, 520
s = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H); c = cairo.Context(s)
g = cairo.LinearGradient(0, 0, W, H); g.add_color_stop_rgb(0, 0.04, 0.10, 0.30); g.add_color_stop_rgb(1, 0.10, 0.32, 0.62); c.set_source(g); c.paint()
for k in range(14):
    c.set_source_rgba(1, 1, 1, 0.05); c.move_to(k * 110 - 200, H); c.line_to(k * 110 + 120, 0); c.set_line_width(36); c.stroke()
c.select_font_face('DejaVu Sans', cairo.FONT_SLANT_ITALIC, cairo.FONT_WEIGHT_BOLD); c.set_font_size(190)
xb, yb, ew, eh, _, _ = c.text_extents('KC LIVE!'); c.move_to((W - ew) / 2 - xb, H / 2 + 70); c.set_source_rgb(1, 1, 1); c.show_text('KC LIVE!')
a = np.frombuffer(s.get_data(), np.uint8).reshape(H, W, 4)[:, :, [2, 1, 0]].copy()
a[::4, :, :] = (a[::4, :, :] * 0.55).astype(np.uint8); a[:, ::4, :] = (a[:, ::4, :] * 0.55).astype(np.uint8)   # LED pixel grid
cv2.imwrite(T + 'kcl_screen.png', cv2.cvtColor(np.ascontiguousarray(a), cv2.COLOR_RGB2BGR))

bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(n, c=(1, 1, 1), r=.6, m=0, tex=None, es=0, emit=None):
    M = bpy.data.materials.new('HD ' + n); M.use_nodes = True; nt = M.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = m
    if tex:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(T + tex); nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
        if es: nt.links.new(t.outputs['Color'], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = es
    elif es: b.inputs['Emission Color'].default_value = (*(emit or c), 1); b.inputs['Emission Strength'].default_value = es
    return M
MAT = {'stage deck': mat('stage deck', (0.06, 0.06, 0.07), .5), 'stage skirt': mat('stage skirt', (0.03, 0.03, 0.035), .9),
       'led screen': mat('kcl led screen', tex='kcl_screen.png', es=1.6, r=.3), 'truss': mat('black truss', (0.05, 0.05, 0.055), .45, .7),
       'speakers': mat('line array speakers', (0.04, 0.04, 0.045), .8), 'dance floor': mat('dance floor', (0.10, 0.10, 0.12), .15, .1),
       'hoop': mat('banner hoop', (0.72, 0.74, 0.76), .35, .85), 'stone': mat('fire pit stone', (0.45, 0.42, 0.38), .9),
       'flame': mat('fire pit flame', (1.0, 0.45, 0.12), .9, es=3.0), 'sofa': mat('lounge seating', (0.20, 0.18, 0.17), .85),
       'cushion': mat('lounge cushions', (0.70, 0.66, 0.58), .9)}
BANNERS = [(0.55, 0.06, 0.08), (0.05, 0.20, 0.50), (0.80, 0.55, 0.05), (0.15, 0.40, 0.22), (0.38, 0.12, 0.45), (0.80, 0.30, 0.05), (0.12, 0.12, 0.14), (0.62, 0.62, 0.64)]
for i, col in enumerate(BANNERS): MAT[f'banner sign {i}'] = mat(f'hoop banner {i}', col, .85)
objs = []
def add(k, o): o.data.materials.clear(); o.data.materials.append(MAT[k]); objs.append((o, k)); return o
def cube(k, loc, size, rot=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=(0, 0, rot)); o = bpy.context.active_object; o.scale = size; return add(k, o)
def cyl(k, loc, r, d, v=24, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=v, radius=r, depth=d, location=loc, rotation=rot); return add(k, bpy.context.active_object)
ang = math.atan2(-(Z1 - Z0) * 0, 1)  # rows run east-west; keep axis aligned with the station rows
rowdir = (B(R1, Z1) - B(L1, Z1)).normalized(); yaw = math.atan2(rowdir.y, rowdir.x)
# ---- stage: 14 m wide, 7 m deep, 1.2 m high, back against the south end
S = B(cx_s, Z1 - 4.2)
cube('stage deck', S + UP * 1.15, (14, 7, 0.1), yaw); cube('stage skirt', S + UP * 0.55, (14, 7, 1.1), yaw)
for k in range(3): cube('stage deck', S + Vector((0, 3.5 + 0.35 + k * 0.3, 0)) + UP * (0.2 + k * 0.33), (3.2, 0.3, 0.33), yaw)  # front steps
# ---- LED screen 39 x 17 ft above the stage, facing north
scr = B(cx_s, Z1 - 1.0)
bpy.ops.mesh.primitive_plane_add(size=1, location=scr + UP * 7.4, rotation=(math.pi / 2, 0, yaw + math.pi)); o = bpy.context.active_object; o.scale = (11.9, 5.2, 1); add('led screen', o)
bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
cube('truss', scr + Vector((0, -0.12, 0)) + UP * 7.4, (12.4, 0.2, 5.7), yaw)                  # screen frame behind
for sx in (-7.5, 7.5):                                                                      # truss towers + speaker arrays
    p = scr + rowdir * sx
    cube('truss', p + UP * 5.2, (0.5, 0.5, 10.4), yaw)
    cube('speakers', p + Vector((0, 2.0, 0)) + UP * 7.6, (0.8, 0.9, 3.6), yaw)
cube('truss', scr + Vector((0, 1.0, 0)) + UP * 10.5, (16, 0.5, 0.5), yaw)
# ---- dance floor in front of the stage, about 1,800 sq ft
cube('dance floor', B(cx_s, Z1 - 15.0) + UP * 0.08, (13, 13, 0.05), yaw)
# ---- banner hoop over the middle of the courtyard
mid = B((L0 + R0 + L1 + R1) / 4, (Z0 + Z1) / 2)
bpy.ops.mesh.primitive_torus_add(major_radius=6.0, minor_radius=0.12, major_segments=48, minor_segments=8, location=mid + UP * 9.6); add('hoop', bpy.context.active_object)
for k in range(4):                                                                          # suspension cables to the canopy
    a = k * math.pi / 2 + math.pi / 4; p = mid + Vector((math.cos(a), math.sin(a), 0)) * 6.0
    cyl('hoop', p + UP * 10.7, 0.03, 2.2, 6)
for k in range(16):                                                                         # plain-colour banners, no team marks
    a = k * 2 * math.pi / 16; p = mid + Vector((math.cos(a), math.sin(a), 0)) * 6.0
    bpy.ops.mesh.primitive_plane_add(size=1, location=p + UP * 8.25, rotation=(math.pi / 2, 0, a + math.pi / 2))
    o = bpy.context.active_object; o.scale = (1.3, 2.6, 1); add(f'banner sign {k % len(BANNERS)}', o)
# ---- fire pits and soft seating along both sides
for zf in (0.30, 0.55):
    for side in (L0 + 4.5, R0 - 4.5):
        zz = Z0 + (Z1 - Z0) * zf; p = B(side, zz)
        cyl('stone', p + UP * 0.25, 0.9, 0.5); cyl('flame', p + UP * 0.55, 0.55, 0.12, 16)
        for k in range(3):
            a = k * 2 * math.pi / 3 + 0.5; q = p + Vector((math.cos(a), math.sin(a), 0)) * 2.4
            cube('sofa', q + UP * 0.22, (2.0, 0.9, 0.44), a + math.pi / 2); cube('cushion', q + UP * 0.5, (1.9, 0.8, 0.14), a + math.pi / 2)
            cube('sofa', q + Vector((math.cos(a), math.sin(a), 0)) * 0.4 + UP * 0.6, (2.0, 0.2, 0.8), a + math.pi / 2)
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
bpy.ops.export_scene.gltf(filepath='/home/claude/hd/kclive_court_hd.glb', export_format='GLB', use_selection=True)
print(sorted(o.name for o in bpy.data.objects))
