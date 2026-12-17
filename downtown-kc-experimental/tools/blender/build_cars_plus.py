"""Generic parked cars (no makes or badges): sedan, SUV, hatchback. Placement into the game's parking stalls,
facing the direction of traffic on their side of Main (sides taken from the streetcar track centrelines)."""
import bpy, bmesh, json, math, random
from mathutils import Vector
random.seed(2026)
bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(n, c, r, m=0, es=0):
    M = bpy.data.materials.new(n); M.use_nodes = True; b = M.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = m
    if es: b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = es
    return M
MAT = {'paint': mat('car paint', (1, 1, 1), .28, .55), 'glass': mat('car glass', (0.06, 0.07, 0.08), .08, .4),
       'tire': mat('car tires', (0.04, 0.04, 0.04), .9), 'rim': mat('car rims', (0.62, 0.63, 0.65), .3, .9),
       'trim': mat('car black trim', (0.03, 0.03, 0.035), .6), 'tail': mat('car tail lights', (0.55, 0.02, 0.02), .3, 0, 0.4),
       'head': mat('car headlights', (0.85, 0.85, 0.80), .15, .2)}
def rbox(bm, cx, cy, cz, lx, ly, lz):
    res = bmesh.ops.create_cube(bm, size=1.0)
    for v in res['verts']: v.co = Vector((cx + v.co.x * lx, cy + v.co.y * ly, cz + v.co.z * lz))
def quad(bm, pts):
    bm.faces.new([bm.verts.new(p) for p in pts])
SIL = {  # side silhouettes (x rear->front, z), belt height, roof height, windshield base/top, rear glass base/top
 'sedan': ([(-2.40, .30), (2.40, .30), (2.42, .62), (2.25, .82), (.95, .93), (.15, 1.42), (-.95, 1.42), (-1.75, .98), (-2.35, .93), (-2.42, .62)],
           .93, 1.42, ((.95, .93), (.15, 1.42)), ((-1.75, .98), (-.95, 1.42)), 4.8, 1.84),
 'suv': ([(-2.37, .36), (2.37, .36), (2.40, .78), (2.25, 1.02), (1.15, 1.10), (.50, 1.74), (-2.02, 1.76), (-2.30, 1.18), (-2.40, .78)],
         1.10, 1.75, ((1.15, 1.10), (.50, 1.74)), ((-2.30, 1.18), (-2.02, 1.76)), 4.75, 1.92),
 'hatchback': ([(-2.12, .30), (2.12, .30), (2.15, .62), (2.00, .82), (.90, .93), (.20, 1.46), (-1.55, 1.44), (-2.08, .98), (-2.15, .62)],
               .93, 1.45, ((.90, .93), (.20, 1.46)), ((-2.08, .98), (-1.55, 1.44)), 4.25, 1.78)}
TUCK = 0.13
def car(kind):
    sil, belt, roof, ws, rw, L, W = SIL[kind]
    parts = {k: bmesh.new() for k in MAT}
    ywid = lambda z: W / 2 - (TUCK * min(1, max(0, (z - belt) / (roof - belt))))
    bm = parts['paint']
    left = [bm.verts.new((x, -ywid(z), z)) for x, z in sil]; right = [bm.verts.new((x, ywid(z), z)) for x, z in sil]
    bm.faces.new(left[::-1]); bm.faces.new(right)
    n = len(sil)
    for i in range(n): bm.faces.new([left[i], left[(i + 1) % n], right[(i + 1) % n], right[i]])
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=0.045, segments=2, affect='EDGES', profile=0.5, clamp_overlap=True)
    g = parts['glass']
    # side windows on the tucked greenhouse, inset from the pillars, with a black B-pillar strip
    (wx0, wz0), (wx1, wz1) = ws; (rx0, rz0), (rx1, rz1) = rw
    sw = [(wx0 - 0.14, belt + 0.04), (wx1 - 0.05, roof - 0.07), (rx1 + 0.08, roof - 0.07), (rx0 + 0.16, max(belt, rz0) + 0.04)]
    for sgn in (-1, 1):
        quad(g, [(x, sgn * (ywid(z) + 0.012), z) for x, z in (sw if sgn > 0 else sw[::-1])])
        bx = (sw[1][0] + sw[2][0]) / 2
        quad(parts['trim'], [(x, sgn * (ywid(z) + 0.02), z) for x, z in ((bx - .07, belt + .04), (bx + .07, belt + .04), (bx + .07, roof - .07), (bx - .07, roof - .07))][:: (1 if sgn > 0 else -1)])
    def slope_glass(p0, p1, inset=0.07, front=True):
        (x0, z0), (x1, z1) = p0, p1
        a0, a1 = Vector((x0, 0, z0)), Vector((x1, 0, z1)); d = (a1 - a0); nrm = Vector((d.z, 0, -d.x)).normalized()
        if (nrm.x > 0) != front: nrm = -nrm
        b0 = a0 + d * 0.06 + nrm * 0.012; b1 = a1 - d * 0.06 + nrm * 0.012
        w0, w1 = ywid(b0.z) - inset, ywid(b1.z) - inset
        pts = [Vector((b0.x, -w0, b0.z)), Vector((b0.x, w0, b0.z)), Vector((b1.x, w1, b1.z)), Vector((b1.x, -w1, b1.z))]
        quad(g, pts if front else pts[::-1])
    slope_glass(ws[0], ws[1], front=True); slope_glass(rw[0], rw[1], front=False)
    for x in (L / 2 - 0.85, -L / 2 + 0.85):                      # wheel wells, tyres, rims
        for sgn in (-1, 1):
            y = sgn * (W / 2 - 0.10)
            r = bmesh.ops.create_circle(parts['trim'], cap_ends=True, segments=20, radius=0.42)
            for v in r['verts']: v.co = Vector((x + v.co.x, sgn * (W / 2 + 0.004), 0.36 + v.co.y))
            r = bmesh.ops.create_cone(parts['tire'], cap_ends=True, segments=20, radius1=0.34, radius2=0.34, depth=0.26)
            for v in r['verts']: v.co = Vector((x + v.co.x, y + v.co.z, 0.34 + v.co.y))
            r = bmesh.ops.create_cone(parts['rim'], cap_ends=True, segments=14, radius1=0.22, radius2=0.22, depth=0.27)
            for v in r['verts']: v.co = Vector((x + v.co.x, y + v.co.z, 0.34 + v.co.y))
    zl = sil[2][1]
    for sgn in (-1, 1):
        rbox(parts['tail'], -L / 2 + 0.02, sgn * (W / 2 - 0.3), zl + 0.12, 0.08, 0.4, 0.13)
        rbox(parts['head'], L / 2 - 0.02, sgn * (W / 2 - 0.3), zl + 0.08, 0.08, 0.36, 0.11)
        rbox(parts['trim'], ws[0][0] - 0.15, sgn * (W / 2 + 0.07), belt + 0.1, 0.16, 0.12, 0.1)      # mirrors
    rbox(parts['trim'], L / 2 - 0.01, 0, zl - 0.12, 0.06, W * 0.5, 0.16)                          # grille
    rbox(parts['trim'], 0, 0, 0.33, L - 0.9, W + 0.01, 0.07)                                     # rocker
    # Original generic hardware and stamped body details, with the original bounds.
    # Same seven materials and instance groups. No markings or registration data.
    rear=-L*.5-.035
    rbox(parts['trim'],rear,0,zl+.016,.048,.419,.19)
    rbox(parts['head'],rear-.026,0,zl+.017,.012,.343,.139)
    rbox(parts['trim'],rear+.011,0,.402,.045,W-.19,.074)
    rbox(parts['rim'],rear-.014,0,zl+.17,.03,.76,.025)
    rbox(parts['trim'],L*.5+.029,0,zl+.034,.05,.86,.176)
    for z in (-.01,.052,.106):
        rbox(parts['rim'],L*.5+.059,0,zl+z,.014,.814,.012)
    for s in (-1,1):
        rbox(parts['head'],rear-.004,s*.584,zl+.105,.028,.19,.027)
        rbox(parts['tail'],rear-.02,s*.685,.405,.013,.18,.035)
        rbox(parts['rim'],0,s*(W*.5+.012),.385,L-.83,.016,.024)
        for x in [bx+.156,rx0+.285]:
            rbox(parts['rim'],x,s*(W*.5+.015),belt-.095,.174,.034,.034)
        rbox(parts['trim'],bx,s*(W*.5+.005),belt*.5+.19,.012,.01,belt-.38)
        for x in [L*.5-.85,-L*.5+.85]:
            for j in range(5):
                a=j*math.pi/5
                res=bmesh.ops.create_cube(parts['trim'],size=1.)
                for v in res['verts']:
                    u,h=v.co.x*.392,v.co.z*.052
                    v.co=Vector((x+u*math.cos(a)-h*math.sin(a),s*(W*.5+.04)+v.co.y*.012,.34+h*math.cos(a)+u*math.sin(a)))
            rbox(parts['rim'],x,s*(W*.5+.052),.34,.088,.021,.088)
    for k, bm in parts.items():
        if not bm.faces: continue
        me = bpy.data.meshes.new(f'car {kind} - {k}'); bm.normal_update(); bm.to_mesh(me); bm.free(); me.materials.append(MAT[k])
        for p in me.polygons: p.use_smooth = (k == 'paint')
        ob = bpy.data.objects.new(f'car {kind} - {k}', me); bpy.context.collection.objects.link(ob)
for kind in ('sedan', 'suv', 'hatchback'): car(kind)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath='assets/cars_plus.glb', export_format='GLB', use_selection=True)

