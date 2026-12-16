"""Kansas City Power and Light Building textures (Wikimedia night view + base ornament photo, Mapillary 2018)."""
import math, random
import numpy as np, cv2, cairocffi as cairo
T = '/home/claude/hd/tex/'; PX = 80
random.seed(31); rng = np.random.default_rng(31)
STONE = (0.74, 0.66, 0.52); STONE_D = (0.57, 0.50, 0.39); STONE_L = (0.82, 0.75, 0.62)

def save(name, rgb): cv2.imwrite(T + name, cv2.cvtColor(np.clip(rgb, 0, 255).astype(np.uint8), cv2.COLOR_RGB2BGR))
def nrm(h, k=2.5):
    h = cv2.GaussianBlur(h.astype(np.float32), (0, 0), 1.0) / 255.0
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k
    n = np.dstack([-dx, dy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    return (n * 0.5 + 0.5) * 255
def surface(w, h, course=0.62, block=1.2):
    W, H = int(w * PX), int(h * PX)
    img = np.zeros((H, W, 3), np.float32); img[:] = np.array(STONE) * 255; hgt = np.full((H, W), 160, np.float32)
    ch, bw = int(course * PX), int(block * PX)
    for r, y in enumerate(range(0, H, ch)):
        img[y:y + 2] *= 0.86; hgt[y:y + 2] = 120
        tint = 0.96 + 0.06 * rng.random()
        img[y + 2:y + ch] *= tint
        for x in range((r % 2) * bw // 2, W, bw): img[y:y + ch, x:x + 2] *= 0.88; hgt[y:y + ch, x:x + 2] = 120
    img += cv2.GaussianBlur(rng.normal(0, 1, (H, W)).astype(np.float32), (0, 0), 2.5)[:, :, None] * 6
    streak = cv2.resize(cv2.GaussianBlur(rng.normal(0, 1, (H // 10 + 1, W)).astype(np.float32), (0, 0), 1.5), (W, H))
    img -= np.clip(streak, 0, None)[:, :, None] * 9
    return img, hgt
def paint(img, hgt, draw, hdraw=None):
    H, W = img.shape[:2]
    for target, fn in ((img, draw), (hgt, hdraw)):
        if fn is None: continue
        s = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H); c = cairo.Context(s); c.scale(PX, PX); fn(c)
        a = np.frombuffer(s.get_data(), np.uint8).reshape(H, W, 4).astype(np.float32)
        al = a[:, :, 3:4] / 255.0
        if target is img: img[:] = img * (1 - al) + a[:, :, [2, 1, 0]]
        else: hgt[:] = hgt * (1 - al[:, :, 0]) + a[:, :, 2]
def glass(c, x, y, w, h):
    g = cairo.LinearGradient(0, y, w * 0.3, y + h); t = random.random() * 0.12
    g.add_color_stop_rgb(0, 0.36 + t, 0.42 + t, 0.47 + t); g.add_color_stop_rgb(1, 0.11, 0.13, 0.15)
    c.set_source(g); c.rectangle(x, y, w, h); c.fill()
    r = random.random()
    if r < 0.10: c.set_source_rgba(1.0, 0.80, 0.52, 0.45); c.rectangle(x, y, w, h); c.fill()
    elif r < 0.30: c.set_source_rgba(0.85, 0.82, 0.74, 0.55); c.rectangle(x, y, w, h * random.uniform(0.2, 0.7)); c.fill()

# ---- lower shaft: one bay (3.6 m) x four floors (3.86 m)
BW, FL = 3.6, 3.86
img, hgt = surface(BW, FL * 4)
def shaft(c, hp=False):
    for f in range(4):
        x, y, w, h = 1.05, f * FL + 0.85, 1.5, 2.3
        if hp: c.set_source_rgb(0.25, 0.25, 0.25); c.rectangle(x - 0.1, y - 0.1, w + 0.2, h + 0.2); c.fill(); continue
        c.set_source_rgb(*STONE_D); c.rectangle(x - 0.12, y - 0.12, w + 0.24, h + 0.3); c.fill()       # reveal
        c.set_source_rgb(0.20, 0.19, 0.17); c.rectangle(x - 0.04, y - 0.04, w + 0.08, h + 0.08); c.fill()  # frame
        glass(c, x, y, w, h)
        c.set_source_rgb(0.20, 0.19, 0.17); c.rectangle(x, y + h * 0.62, w, 0.05); c.fill()
        c.set_source_rgb(*STONE_L); c.rectangle(x - 0.15, y + h + 0.06, w + 0.3, 0.12); c.fill()         # sill
    if not hp:
        for x in (0, BW - 0.14): c.set_source_rgba(0.45, 0.40, 0.32, 0.35); c.rectangle(x, 0, 0.14, FL * 4); c.fill()  # pier shadow
def shaft_h(c):
    shaft(c, True)
    c.set_source_rgb(0.85, 0.85, 0.85)
    for x in (0, BW - 0.3): c.rectangle(x, 0, 0.3, FL * 4); c.fill()
paint(img, hgt, shaft, shaft_h)
save('pl_shaft.png', img); save('pl_shaft_n.png', nrm(hgt))

# ---- upper tiers: recessed window strip with deco spandrels (bay x 2 floors)
img, hgt = surface(BW, FL * 2)
def upper(c, hp=False):
    x0, w = 0.75, 2.1
    if hp: c.set_source_rgb(0.2, 0.2, 0.2); c.rectangle(x0, 0, w, FL * 2); c.fill(); return
    c.set_source_rgb(0.30, 0.27, 0.22); c.rectangle(x0, 0, w, FL * 2); c.fill()
    for f in range(2):
        y = f * FL
        glass(c, x0 + 0.1, y + 0.75, w - 0.2, 2.45)
        c.set_source_rgb(0.2, 0.19, 0.17); c.rectangle(x0 + w / 2 - 0.03, y + 0.75, 0.06, 2.45); c.fill()
        c.set_source_rgb(*STONE_D); c.rectangle(x0, y + 3.25, w, 0.6); c.rectangle(x0, y, w, 0.75); c.fill()  # spandrels
        c.set_source_rgb(*STONE_L); c.set_line_width(0.06)
        for k in range(4):                                                         # chevrons
            cx = x0 + 0.26 + k * 0.53
            c.move_to(cx - 0.22, y + 0.6); c.line_to(cx, y + 0.18); c.line_to(cx + 0.22, y + 0.6); c.stroke()
paint(img, hgt, upper, lambda c: upper(c, True))
save('pl_upper.png', img); save('pl_upper_n.png', nrm(hgt))

# ---- blank west firewall with vertical fluting (4 m x 4 m)
img, hgt = surface(4.0, 4.0, course=0.8, block=2.0)
for x in range(0, int(4 * PX), int(0.5 * PX)):
    prof = np.cos(np.linspace(-math.pi / 2, math.pi / 2, int(0.5 * PX))) * 60
    hgt[:, x:x + len(prof)] += prof[None, :len(hgt[0, x:x + len(prof)])] - 30
    img[:, x:x + 3] *= 0.9
save('pl_west.png', img); save('pl_west_n.png', nrm(hgt, 3.5))

# ---- plain stone for piers, caps and lantern stages (4 x 4 m)
img, hgt = surface(4.0, 4.0)
save('pl_stone.png', img); save('pl_stone_n.png', nrm(hgt))

# ---- base: two storeys (7.72 m) per bay. Green marble surround, storefront, carved sunburst panel, scroll borders
GH = 7.72
img, hgt = surface(BW, GH)
def base(c, hp=False):
    if hp:
        c.set_source_rgb(0.15, 0.15, 0.15); c.rectangle(0.55, 0.9, 2.5, 3.9); c.fill()
        c.set_source_rgb(0.25, 0.25, 0.25); c.rectangle(0.95, 5.95, 1.7, 1.25); c.fill()
        c.set_source_rgb(0.95, 0.95, 0.95); c.rectangle(0.35, 4.85, 2.9, 1.05); c.fill(); return
    # green marble surround + bulkhead (verde antique)
    c.set_source_rgb(0.07, 0.13, 0.10); c.rectangle(0.35, 0.7, 2.9, 4.2); c.fill()
    c.set_source_rgba(0.75, 0.82, 0.78, 0.5); c.set_line_width(0.012)
    for _ in range(18):
        x, y = random.uniform(0.35, 3.25), random.uniform(0.7, 4.9); c.move_to(x, y)
        for _ in range(4): x += random.uniform(-0.25, 0.25); y += random.uniform(0.05, 0.3); c.line_to(x, y)
        c.stroke()
    glass(c, 0.55, 0.9, 2.5, 3.5)
    c.set_source_rgb(0.62, 0.62, 0.60)                                          # nickel mullions
    for x in (0.55, 1.35, 2.25, 3.0): c.rectangle(x, 0.9, 0.05, 3.5); c.fill()
    c.rectangle(0.55, 1.65, 2.5, 0.05); c.fill()
    # carved deco panel band: sunbursts alternating with stylised plant forms
    c.set_source_rgb(*STONE_L); c.rectangle(0.35, 4.9, 2.9, 1.0); c.fill()
    c.set_source_rgb(*STONE_D); c.set_line_width(0.025)
    for k in range(3):
        cx = 0.35 + 0.48 + k * 0.97
        c.rectangle(cx - 0.44, 4.95, 0.88, 0.9); c.stroke()
        if k % 2 == 1:
            for r in range(9):
                a = r * math.pi / 8; c.move_to(cx, 5.25); c.line_to(cx + 0.38 * math.cos(a), 5.25 + 0.3 * math.sin(a)); c.stroke()
            c.arc(cx, 5.25, 0.09, 0, 2 * math.pi); c.fill()
            c.arc(cx, 4.97, 0.2, 0, math.pi); c.stroke()
        else:
            c.move_to(cx, 5.82); c.line_to(cx, 5.1); c.stroke()
            for s in (-1, 1):
                c.move_to(cx, 5.6); c.curve_to(cx + s * 0.3, 5.5, cx + s * 0.3, 5.2, cx + s * 0.12, 5.05); c.stroke()
                c.move_to(cx, 5.35); c.curve_to(cx + s * 0.22, 5.3, cx + s * 0.2, 5.12, cx + s * 0.06, 5.0); c.stroke()
    # second floor window
    c.set_source_rgb(0.20, 0.19, 0.17); c.rectangle(0.9, 5.95, 1.8, 1.3); c.fill(); glass(c, 0.95, 6.0, 1.7, 1.2)
    # scroll borders up both pilasters
    c.set_source_rgb(*STONE_D); c.set_line_width(0.03)
    for x in (0.18, BW - 0.18):
        for k in range(int(GH / 0.3)):
            y = k * 0.3 + 0.15; c.arc(x, y, 0.1, 0, 1.6 * math.pi); c.stroke()
    c.set_source_rgb(0.35, 0.33, 0.30); c.rectangle(0, 0, BW, 0.5); c.fill()     # granite plinth
paint(img, hgt, base, lambda c: base(c, True))
# rows are drawn top-down from y=0; the base must read with the plinth at the bottom
img = img[::-1].copy(); hgt = hgt[::-1].copy()
save('pl_base.png', img); save('pl_base_n.png', nrm(hgt))

# ---- prismatic lantern glass: ribbed vertical panes, amber-orange (2 m x 6.2 m)
W, H = int(2.0 * PX), int(6.2 * PX)
s = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H); c = cairo.Context(s); c.scale(PX, PX)
c.set_source_rgb(1.0, 0.62, 0.38); c.paint()
for k in range(20):
    x = k * 0.1; g = cairo.LinearGradient(x, 0, x + 0.1, 0)
    g.add_color_stop_rgba(0, 1, 0.9, 0.7, 0.55); g.add_color_stop_rgba(0.5, 1, 0.5, 0.25, 0.0); g.add_color_stop_rgba(1, 0.7, 0.3, 0.15, 0.35)
    c.set_source(g); c.rectangle(x, 0, 0.1, 6.2); c.fill()
c.set_source_rgb(0.55, 0.42, 0.30)
for y in (0, 1.55, 3.1, 4.65, 6.15): c.rectangle(0, y, 2.0, 0.05); c.fill()
c.rectangle(0, 0, 0.06, 6.2); c.rectangle(1.94, 0, 0.06, 6.2); c.fill()
a = np.frombuffer(s.get_data(), np.uint8).reshape(H, W, 4)[:, :, [2, 1, 0]].astype(np.float32)
save('pl_lantern.png', a)
print('ok')
