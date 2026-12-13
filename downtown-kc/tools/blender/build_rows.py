"""1500 blocks of Grand and Walnut: upper facades, cornices, parapets and awnings from Mapillary 2018 street photos.
Ground-floor storefronts and business signs from the existing game stay as they are."""
import bpy, bmesh, json, math, random
import numpy as np, cv2, cairocffi as cairo
from mathutils import Vector
T = '/home/claude/hd/tex/'; UP = Vector((0, 0, 1)); PX = 60; ZU = 4.3
F = json.load(open('/home/claude/hd/fronts.json'))
PLAN = json.load(open('/home/claude/portfolio/downtown-kc/assets/facades.json'))
RED, BROWN, DRED, TAN, CREAM = (0.55, 0.28, 0.20), (0.40, 0.25, 0.18), (0.42, 0.20, 0.16), (0.74, 0.64, 0.48), (0.84, 0.80, 0.70)
# name: (wall colour, painted?, window style, windows per floor, cornice colour, awning colour or None)
B = {
 '1508 Grand Boulevard': (CREAM, True, 'ribbon', 0, (0.78, 0.75, 0.66), None),
 '1512 Grand Boulevard': (TAN, False, 'rect', 5, (0.70, 0.66, 0.56), None),
 '1516 Grand Boulevard': (BROWN, False, 'tall', 5, (0.30, 0.20, 0.15), None),
 'recordBar': (DRED, False, 'rect', 5, (0.33, 0.18, 0.14), None),
 '1524 Grand Boulevard': ((0.76, 0.54, 0.50), True, 'tall', 2, (0.64, 0.44, 0.40), None),
 '1526 Grand Boulevard': (RED, False, 'arch', 2, (0.36, 0.20, 0.15), None),
 '1532 Grand Boulevard': (RED, False, 'none', 0, (0.36, 0.20, 0.15), (0.86, 0.42, 0.14)),
 '1501 Grand Boulevard': (TAN, False, 'none', 0, (0.62, 0.56, 0.45), None),
 '1513 Grand Boulevard': (RED, False, 'rect', 2, (0.80, 0.76, 0.66), (0.42, 0.08, 0.10)),
 '1515 Grand Boulevard': ((0.86, 0.83, 0.74), True, 'bigpane', 2, (0.34, 0.42, 0.38), None),
 '1517 Grand Boulevard': ((0.88, 0.88, 0.85), True, 'rect', 3, (0.80, 0.80, 0.77), None),
 '1519 Grand Boulevard': (DRED, False, 'rect', 3, (0.30, 0.17, 0.13), (0.42, 0.08, 0.10)),
 '1521 Grand Boulevard': (RED, False, 'none', 0, (0.36, 0.20, 0.15), (0.42, 0.08, 0.10)),
 '1523 Grand Boulevard': (BROWN, False, 'arch', 5, (0.30, 0.20, 0.15), (0.08, 0.38, 0.27)),
 '1527 Grand Boulevard': (TAN, False, 'none', 0, (0.62, 0.56, 0.45), None),
 '1529 Grand Boulevard': (RED, False, 'rect', 3, (0.80, 0.76, 0.66), (0.08, 0.38, 0.27)),
 '1531 Grand Boulevard': (RED, False, 'none', 0, (0.36, 0.20, 0.15), (0.08, 0.38, 0.27)),
 '1535 Grand Boulevard': ((0.28, 0.58, 0.62), True, 'none', 0, (0.20, 0.42, 0.45), (0.06, 0.06, 0.07)),
 '1510 Walnut Street': (RED, False, 'rect', 5, (0.36, 0.20, 0.15), None),
 '1518 Walnut Street': (TAN, False, 'rect', 4, (0.62, 0.55, 0.42), (0.28, 0.17, 0.10)),
 '1522 Walnut Street': (RED, False, 'rect', 3, (0.36, 0.20, 0.15), None),
 '1524 Walnut Street': (DRED, False, 'arch', 4, (0.30, 0.17, 0.13), None),
 '1515 Walnut': (RED, False, 'rect', 3, (0.36, 0.20, 0.15), None),
 'Atlas': (RED, False, 'loft', 5, (0.36, 0.20, 0.15), None),
 '1535 Walnut Street': (TAN, False, 'none', 0, (0.62, 0.56, 0.45), None),
}

def tex(name, w, h, wall, painted, style, nwin, cornice):
    W, H = max(8, int(w * PX)), max(8, int(h * PX)); rng = np.random.default_rng(abs(hash(name)) % 2**32)
    base = np.array(wall) * 255
    img = np.zeros((H, W, 3), np.float32); img[:] = base; hgt = np.full((H, W), 150, np.float32)
    if not painted:
        bw, bh = 0.20 * PX, 0.067 * PX; img[:] = base * 0.62
        for r in range(int(H / bh) + 1):
            y0 = int(r * bh); x = -(bw / 2) * (r % 2)
            while x < W:
                x0, x1 = int(max(x + 1, 0)), int(min(x + bw - 1, W))
                if x1 > x0:
                    img[y0 + 1:min(y0 + int(bh) - 1, H), x0:x1] = base * (0.82 + 0.3 * rng.random())
                    hgt[y0 + 1:min(y0 + int(bh) - 1, H), x0:x1] = 175
                x += bw
    img += cv2.GaussianBlur(rng.normal(0, 1, (H, W)).astype(np.float32), (0, 0), 1.5)[:, :, None] * (5 if painted else 8)
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H); c = cairo.Context(s); c.scale(PX, PX)
    hs = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H); hc = cairo.Context(hs); hc.scale(PX, PX)
    trim = (0.86, 0.82, 0.72) if not painted else tuple(min(1, v * 1.08) for v in wall)
    def glass(x, y, ww, hh, arch=False):
        for ctx, hp in ((c, False), (hc, True)):
            ctx.new_path()
            if arch:
                ctx.move_to(x, y + hh); ctx.line_to(x, y + ww / 2); ctx.arc(x + ww / 2, y + ww / 2, ww / 2, math.pi, 2 * math.pi); ctx.line_to(x + ww, y + hh); ctx.close_path()
            else: ctx.rectangle(x, y, ww, hh)
            if hp: ctx.set_source_rgb(0.2, 0.2, 0.2); ctx.fill(); continue
            g = cairo.LinearGradient(0, y, ww * 0.3, y + hh); t = random.uniform(-0.04, 0.06)
            g.add_color_stop_rgb(0, 0.36 + t, 0.42 + t, 0.47 + t); g.add_color_stop_rgb(1, 0.10, 0.11, 0.12); ctx.set_source(g); ctx.fill_preserve()
            ctx.set_source_rgb(0.90, 0.89, 0.85); ctx.set_line_width(0.07); ctx.stroke()
            if random.random() < 0.3: ctx.set_source_rgba(0.86, 0.82, 0.72, 0.6); ctx.rectangle(x + 0.05, y + 0.05 + (ww / 2 if arch else 0), ww - 0.1, (hh - (ww / 2 if arch else 0)) * random.uniform(0.2, 0.6)); ctx.fill()
            ctx.set_source_rgb(0.90, 0.89, 0.85); ctx.rectangle(x, y + hh * 0.55, ww, 0.05); ctx.fill()
    nfl = max(1, round((h - 0.9) / 3.5)); fh = (h - 0.9) / nfl
    random.seed(abs(hash(name)) % 1000)
    for f in range(nfl):
        y0 = 0.9 + f * fh
        if style in ('rect', 'tall', 'arch', 'loft') and nwin:
            ww = {'rect': 1.0, 'tall': 1.1, 'arch': 1.0, 'loft': 1.3}[style]; hh = min(fh - 0.8, {'tall': 2.4, 'loft': 2.3}.get(style, 1.9))
            for k in range(nwin):
                x = (k + 0.5) * w / nwin - ww / 2
                glass(x, y0 + 0.4, ww, hh, arch=(style == 'arch'))
                c.set_source_rgb(*trim)
                if style != 'arch': c.rectangle(x - 0.12, y0 + 0.4 - 0.22, ww + 0.24, 0.22); c.fill()     # lintel
                else:
                    c.set_line_width(0.14); c.arc(x + ww / 2, y0 + 0.4 + ww / 2, ww / 2 + 0.08, math.pi, 2 * math.pi); c.stroke()
                c.rectangle(x - 0.1, y0 + 0.4 + hh, ww + 0.2, 0.12); c.fill()                               # sill
        elif style == 'ribbon':
            n = max(2, int(w / 1.6))
            for k in range(n): glass(0.4 + k * (w - 0.8) / n, y0 + 0.5, (w - 0.8) / n, fh - 1.1)
            c.set_source_rgb(*trim); c.rectangle(0, y0 + fh - 0.6, w, 0.12); c.fill()
        elif style == 'bigpane':
            for k in range(nwin):
                ww = w / nwin - 0.9; x = (k + 0.5) * w / nwin - ww / 2
                glass(x, y0 + 0.35, ww, fh - 0.75)
                c.set_source_rgb(0.92, 0.91, 0.87); c.set_line_width(0.05)
                for i in range(1, 6): c.move_to(x + i * ww / 6, y0 + 0.35); c.line_to(x + i * ww / 6, y0 + fh - 0.4); c.stroke()
                for i in (1, 2): c.move_to(x, y0 + 0.35 + i * (fh - 0.75) / 3); c.line_to(x + ww, y0 + 0.35 + i * (fh - 0.75) / 3); c.stroke()
    # cornice band with dentils / corbels across the top 0.9 m
    c.set_source_rgb(*cornice); c.rectangle(0, 0, w, 0.32); c.fill()
    for k in range(int(w / 0.3)): c.rectangle(k * 0.3 + 0.05, 0.32, 0.18, 0.2); c.fill()
    if not painted:
        c.set_source_rgba(0, 0, 0, 0.18)
        for k in range(int(w / 0.6)): c.rectangle(k * 0.6 + 0.1, 0.55, 0.38, 0.3); c.fill()                  # corbel shadows
    a = np.frombuffer(s.get_data(), np.uint8).reshape(H, W, 4).astype(np.float32); al = a[:, :, 3:4] / 255
    img = img * (1 - al) + a[:, :, [2, 1, 0]]
    ha = np.frombuffer(hs.get_data(), np.uint8).reshape(H, W, 4).astype(np.float32); al2 = ha[:, :, 3] / 255
    hgt = hgt * (1 - al2) + ha[:, :, 2] * al2
    hgt = cv2.GaussianBlur(hgt, (0, 0), 1) / 255
    dx = (np.roll(hgt, -1, 1) - np.roll(hgt, 1, 1)) * 2.5; dy = (np.roll(hgt, -1, 0) - np.roll(hgt, 1, 0)) * 2.5
    nm = np.dstack([-dx, dy, np.ones_like(hgt)]); nm /= np.linalg.norm(nm, axis=2, keepdims=True)
    slug = name.replace(' ', '_').lower()
    cv2.imwrite(T + f'row_{slug}.png', cv2.cvtColor(np.clip(img, 0, 255).astype(np.uint8), cv2.COLOR_RGB2BGR))
    cv2.imwrite(T + f'row_{slug}_n.png', cv2.cvtColor(((nm * .5 + .5) * 255).astype(np.uint8), cv2.COLOR_RGB2BGR))
    return f'row_{slug}.png', f'row_{slug}_n.png'

bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(n, c=(1, 1, 1), r=.85, m=0, tex=None, nrm=None):
    M = bpy.data.materials.new('HD ' + n); M.use_nodes = True; nt = M.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = m
    if tex: t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(T + tex); nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    if nrm:
        tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = bpy.data.images.load(T + nrm); tn.image.colorspace_settings.name = 'Non-Color'
        nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(tn.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], b.inputs['Normal'])
    return M
def obj(name, k, faces, M):
    bm = bmesh.new(); uvl = bm.loops.layers.uv.verify()
    for pts, uvs in faces:
        f = bm.faces.new([bm.verts.new(p) for p in pts])
        for l, uv in zip(f.loops, uvs): l[uvl].uv = uv
    me = bpy.data.meshes.new(k); bm.normal_update(); bm.to_mesh(me); bm.free(); me.materials.append(M)
    ob = bpy.data.objects.new(f'HD {name} - {k}', me); bpy.context.collection.objects.link(ob)
def box(a, b, n, z0, z1, d, ext=0.0):
    t = (b - a).normalized(); a2, b2 = a - t * ext, b + t * ext; o = n * d
    return [([a2 + UP * z0 + o, b2 + UP * z0 + o, b2 + UP * z1 + o, a2 + UP * z1 + o], [(0, 0), (1, 0), (1, 1), (0, 1)]),
            ([a2 + UP * z1, a2 + UP * z1 + o, b2 + UP * z1 + o, b2 + UP * z1], [(0, 0)] * 4),
            ([a2 + UP * z0, b2 + UP * z0, b2 + UP * z0 + o, a2 + UP * z0 + o], [(0, 0)] * 4),
            ([a2 + UP * z0, a2 + UP * z0 + o, a2 + UP * z1 + o, a2 + UP * z1], [(0, 0)] * 4),
            ([b2 + UP * z0, b2 + UP * z1, b2 + UP * z1 + o, b2 + UP * z0 + o], [(0, 0)] * 4)]
for name, (wall, painted, style, nwin, cornice, awning) in B.items():
    fr = F[name]; a = Vector((*fr['a'], 0)); b = Vector((*fr['b'], 0)); n = Vector((*fr['n'], 0)).normalized()
    L = (b - a).length; top = PLAN[name]['top']
    one = top <= 5.0
    z0, z1 = (3.3, top + 1.0) if one else (ZU, top)        # one-storey fronts get a parapet sign wall above the roof
    tx, tn = tex(name, L, z1 - z0, wall, painted, 'none' if one else style, nwin, cornice)
    o = n * 0.12
    obj(name, 'facade', [([a + o + UP * z0, b + o + UP * z0, b + o + UP * z1, a + o + UP * z1], [(0, 0), (1, 0), (1, 1), (0, 1)])], mat(name + ' facade', tex=tx, nrm=tn))
    obj(name, 'cornice', box(a, b, n, z1 - 0.35, z1 + 0.08, 0.55, 0.05) + box(a, b, n, z1 - 0.75, z1 - 0.35, 0.3), mat(name + ' cornice', cornice, .7))
    if not one: obj(name, 'storefront cornice', box(a, b, n, 3.95, 4.35, 0.32), mat(name + ' storefront cornice', cornice, .7))
    if awning:
        t = (b - a).normalized(); A, Bb = a + t * 0.35, b - t * 0.35; out = n * 1.6
        faces = [([A + UP * 3.85 + o, Bb + UP * 3.85 + o, Bb + out + UP * 3.05, A + out + UP * 3.05], [(0, 0)] * 4),
                 ([A + out + UP * 3.05, Bb + out + UP * 3.05, Bb + out + UP * 2.75, A + out + UP * 2.75], [(0, 0)] * 4),
                 ([A + o + UP * 3.85, A + out + UP * 3.05, A + out + UP * 2.75], [(0, 0)] * 3),
                 ([Bb + o + UP * 3.85, Bb + out + UP * 2.75, Bb + out + UP * 3.05], [(0, 0)] * 3)]
        obj(name, 'awning canopy', faces, mat(name + ' awning', awning, .9))
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath='/home/claude/hd/rows_hd.glb', export_format='GLB', use_selection=True)
print(len(bpy.data.objects), 'objects')
