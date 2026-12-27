"""Hilton President facade textures (from Wikimedia 'Hotel President KC 01' + NRHP description)."""
import math, random
import numpy as np, cv2, cairocffi as cairo
T = '/home/claude/hd/tex/'
PX = 100  # pixels per meter
random.seed(5); rng = np.random.default_rng(5)
CREAM = (0.86, 0.80, 0.66); CREAM_D = (0.62, 0.56, 0.45)

def save(name, rgb): cv2.imwrite(T + name, cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR))
def to_np(s):
    a = np.frombuffer(s.get_data(), np.uint8).reshape(s.get_height(), s.get_width(), 4)
    return a[:, :, :3][:, :, ::-1].copy()
def normal_from_height(h, k=3.0):
    h = h.astype(np.float32) / 255.0
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k
    n = np.dstack([-dx, dy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    return ((n * 0.5 + 0.5) * 255).astype(np.uint8)

def tapestry(w, h):
    """Mottled brown tapestry brick (running bond, dark mortar) as RGB + height arrays."""
    W, H = int(w * PX), int(h * PX)
    img = np.zeros((H, W, 3), np.float32); img[:] = (62, 50, 42)
    hgt = np.full((H, W), 90, np.float32)
    pal = np.array([(120, 82, 56), (98, 66, 46), (138, 98, 64), (84, 58, 44), (110, 86, 70), (150, 112, 74), (92, 70, 62), (126, 74, 50)], np.float32)
    bw, bh = 0.20 * PX, 0.067 * PX
    rows = int(H / bh) + 1
    for r in range(rows):
        y0 = int(r * bh); off = (bw / 2) * (r % 2)
        x = -off
        while x < W:
            x0, x1 = int(max(x + 1, 0)), int(min(x + bw - 1, W))
            if x1 > x0:
                c = pal[rng.integers(len(pal))] * (0.85 + 0.3 * rng.random())
                img[y0 + 1:min(y0 + int(bh) - 1, H), x0:x1] = c
                hgt[y0 + 1:min(y0 + int(bh) - 1, H), x0:x1] = 170
            x += bw
    img += cv2.GaussianBlur(rng.normal(0, 1, (H, W)).astype(np.float32), (0, 0), 1.2)[:, :, None] * 9
    return img, hgt

def paint(img, hgt, draw, hdraw=None):
    """Draw cairo vector detail over the numpy image (and a parallel height pass)."""
    H, W = img.shape[:2]
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H); c = cairo.Context(s)
    c.scale(PX, PX); draw(c)
    a = np.frombuffer(s.get_data(), np.uint8).reshape(H, W, 4).astype(np.float32)
    alpha = a[:, :, 3:4] / 255.0; rgb = a[:, :, [2, 1, 0]]
    img[:] = img * (1 - alpha) + rgb  # premultiplied
    if hdraw:
        hs = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H); hc = cairo.Context(hs); hc.scale(PX, PX); hdraw(hc)
        ha = np.frombuffer(hs.get_data(), np.uint8).reshape(H, W, 4).astype(np.float32)
        al = ha[:, :, 3] / 255.0; hgt[:] = hgt * (1 - al) + ha[:, :, 2]

def window(c, x, y, w, h, lit=None):
    """Double-hung window: cream sill, white frame, meeting rail, glass with sky gradient, random blind."""
    c.set_source_rgb(0.93, 0.92, 0.88); c.rectangle(x, y, w, h); c.fill()
    g = cairo.LinearGradient(0, y, 0, y + h)
    tone = random.random()
    g.add_color_stop_rgb(0, 0.42 + tone * .1, 0.50 + tone * .1, 0.56 + tone * .1); g.add_color_stop_rgb(1, 0.14, 0.17, 0.20)
    f = 0.06
    for yy in (y + f, y + h / 2 + f / 2):
        c.set_source(g); c.rectangle(x + f, yy, w - 2 * f, h / 2 - 1.5 * f); c.fill()
    r = random.random()
    if r < 0.45:  # drawn blind / sheer curtain in the upper sash
        c.set_source_rgba(0.88, 0.84, 0.74, 0.85); c.rectangle(x + f, y + f, w - 2 * f, (h / 2 - 1.5 * f) * random.uniform(0.3, 1.0)); c.fill()
    elif r < 0.6:
        c.set_source_rgba(0.80, 0.78, 0.72, 0.55); c.rectangle(x + f, y + f, w - 2 * f, h - 2 * f); c.fill()
    c.set_source_rgb(*CREAM); c.rectangle(x - 0.08, y + h, w + 0.16, 0.12); c.fill()   # sill
def window_h(c, x, y, w, h):
    c.set_source_rgb(0.2, 0.2, 0.2); c.rectangle(x + 0.06, y + 0.06, w - 0.12, h - 0.12); c.fill()
    c.set_source_rgb(0.85, 0.85, 0.85); c.rectangle(x - 0.08, y + h, w + 0.16, 0.12); c.fill()

def pair_x(bw, ww=1.0, gap=0.45):
    x0 = bw / 2 - ww - gap / 2
    return [x0, x0 + ww + gap]

# ---------- shaft: one bay (5.4 m) x three floors (3.067 m each), tiled vertically
BW, FL = 5.4, 3.067
img, hgt = tapestry(BW, FL * 3)
def shaft(c, hpass=False):
    for f in range(3):
        for x in pair_x(BW):
            y = f * FL + 0.55
            (window_h if hpass else window)(c, x, y, 1.0, 1.75)
paint(img, hgt, shaft, lambda c: shaft(c, True))
save('hp_shaft.png', np.clip(img, 0, 255).astype(np.uint8)); save('hp_shaft_n.png', normal_from_height(cv2.GaussianBlur(hgt, (0, 0), 1), 2.2))

# ---------- arch floors (2-3): tall round-arched opening framed in cream terra cotta, 6.6 m
AH = 6.6
img, hgt = tapestry(BW, AH)
def arch(c, hpass=False):
    cx, w = BW / 2, 2.9; top = 0.55; r = w / 2; bot = AH - 0.35
    col = (0.9, 0.9, 0.9) if hpass else CREAM
    c.set_source_rgb(*col)                                    # frame
    c.move_to(cx - r - 0.3, bot); c.line_to(cx - r - 0.3, top + r); c.arc(cx, top + r, r + 0.3, math.pi, 2 * math.pi)
    c.line_to(cx + r + 0.3, bot); c.close_path(); c.fill()
    c.set_source_rgb(*((0.25, 0.25, 0.25) if hpass else (0.16, 0.19, 0.22)))   # glass
    c.move_to(cx - r, bot - 0.15); c.line_to(cx - r, top + r); c.arc(cx, top + r, r, math.pi, 2 * math.pi); c.line_to(cx + r, bot - 0.15); c.close_path(); c.fill()
    if not hpass:
        g = cairo.LinearGradient(0, top, 0, bot); g.add_color_stop_rgba(0, 0.6, 0.68, 0.74, 0.55); g.add_color_stop_rgba(1, 0.2, 0.24, 0.28, 0.0)
        c.set_source(g); c.move_to(cx - r, bot - 0.15); c.line_to(cx - r, top + r); c.arc(cx, top + r, r, math.pi, 2 * math.pi); c.line_to(cx + r, bot - 0.15); c.close_path(); c.fill()
        c.set_source_rgb(0.92, 0.91, 0.87); c.set_line_width(0.07)                 # white mullions
        for k in (-0.5, 0, 0.5): c.move_to(cx + k * r * 1.4, top + 0.3); c.line_to(cx + k * r * 1.4, bot - 0.15); c.stroke()
        for yy in (top + r, top + r + 1.4, 3.6, 4.9): c.move_to(cx - r, yy); c.line_to(cx + r, yy); c.stroke()
        c.set_source_rgb(*CREAM); c.rectangle(cx - r, 2.85, w, 0.5); c.fill()      # spandrel between floors
        c.set_source_rgb(*CREAM_D)
        for k in range(5): c.arc(cx - r + 0.29 + k * 0.58, 3.1, 0.13, 0, 2 * math.pi); c.fill()
        c.set_source_rgb(*CREAM)                                                  # medallions on piers
        for x in (0.0, BW): c.arc(x, 1.2, 0.32, 0, 2 * math.pi); c.fill()
        c.set_source_rgb(*CREAM_D); c.set_line_width(0.05)
        for x in (0.0, BW): c.arc(x, 1.2, 0.2, 0, 2 * math.pi); c.stroke()
        c.set_source_rgb(*CREAM); c.rectangle(0, AH - 0.3, BW, 0.3); c.fill()      # string course
paint(img, hgt, arch, lambda c: arch(c, True))
save('hp_arch.png', np.clip(img, 0, 255).astype(np.uint8)); save('hp_arch_n.png', normal_from_height(cv2.GaussianBlur(hgt, (0, 0), 1), 2.2))

# ---------- ground floor: light stone ashlar, storefront glazing, granite plinth (5.0 m)
GH = 5.0
W, H = int(BW * PX), int(GH * PX)
img = np.zeros((H, W, 3), np.float32); img[:] = (214, 202, 176); hgt = np.full((H, W), 160, np.float32)
for y in range(0, H, 50): img[y:y + 3] = (170, 158, 134); hgt[y:y + 3] = 90
for r, y in enumerate(range(0, H, 50)):
    for x in range((r % 2) * 60, W, 120): img[y:y + 50, x:x + 3] = (170, 158, 134); hgt[y:y + 50, x:x + 3] = 90
img += cv2.GaussianBlur(rng.normal(0, 1, (H, W)).astype(np.float32), (0, 0), 2)[:, :, None] * 6
def base(c, hpass=False):
    x0, x1, y0, y1 = 0.75, BW - 0.75, 1.0, GH - 0.45
    c.set_source_rgb(*((0.15,) * 3 if hpass else (0.10, 0.09, 0.08))); c.rectangle(x0, y0, x1 - x0, y1 - y0); c.fill()
    if not hpass:
        g = cairo.LinearGradient(0, y0, 0, y1); g.add_color_stop_rgb(0, 0.30, 0.34, 0.37); g.add_color_stop_rgb(0.7, 0.14, 0.15, 0.16); g.add_color_stop_rgb(1, 0.22, 0.20, 0.17)
        c.set_source(g); c.rectangle(x0 + 0.08, y0 + 0.08, x1 - x0 - 0.16, y1 - y0 - 0.16); c.fill()
        c.set_source_rgba(0.95, 0.80, 0.55, 0.35); c.rectangle(x0 + 0.08, y0 + 1.2, x1 - x0 - 0.16, y1 - y0 - 1.3); c.fill()   # warm interior
        c.set_source_rgb(0.10, 0.09, 0.08); c.set_line_width(0.07)
        c.move_to(x0, y0 + 0.9); c.line_to(x1, y0 + 0.9); c.stroke()
        for k in (1, 2): c.move_to(x0 + k * (x1 - x0) / 3, y0); c.line_to(x0 + k * (x1 - x0) / 3, y1); c.stroke()
        c.set_source_rgb(0.33, 0.30, 0.28); c.rectangle(0, GH - 0.45, BW, 0.45); c.fill()   # granite plinth
        c.set_source_rgb(0.80, 0.74, 0.60); c.rectangle(0, 0, BW, 0.25); c.fill()          # cap band
paint(img, hgt, base, lambda c: base(c, True))
save('hp_base.png', np.clip(img, 0, 255).astype(np.uint8)); save('hp_base_n.png', normal_from_height(cv2.GaussianBlur(hgt, (0, 0), 1), 2.0))

# ---------- top floors (13-14): window pair in cream aedicule + small pediments drawn, 6.4 m
TH = 6.4
img, hgt = tapestry(BW, TH)
def top(c, hpass=False):
    xs = pair_x(BW, 1.05, 0.5)
    col = (0.9,) * 3 if hpass else CREAM
    c.set_source_rgb(*col); c.rectangle(xs[0] - 0.25, 1.9, xs[1] + 1.05 - xs[0] + 0.5, 3.4); c.fill()   # aedicule surround
    for x in xs:
        c.set_source_rgb(*col); c.move_to(x - 0.2, 1.95); c.line_to(x + 0.525, 1.35); c.line_to(x + 1.25, 1.95); c.close_path(); c.fill()  # gablet
        (window_h if hpass else window)(c, x, 2.2, 1.05, 2.6)
    if not hpass:
        c.set_source_rgb(*CREAM_D); c.set_line_width(0.05); c.rectangle(xs[0] - 0.2, 1.95, xs[1] + 1.05 - xs[0] + 0.4, 3.3); c.stroke()
        for x in (0.25, BW - 0.25):                                   # strapwork piers
            c.set_source_rgb(*CREAM); c.rectangle(x - 0.12, 0.2, 0.24, TH - 0.4); c.fill()
paint(img, hgt, top, lambda c: top(c, True))
save('hp_top.png', np.clip(img, 0, 255).astype(np.uint8)); save('hp_top_n.png', normal_from_height(cv2.GaussianBlur(hgt, (0, 0), 1), 2.2))

# ---------- parapet strip with polychrome diamond tile panel (2.4 m)
PH = 2.4
img, hgt = tapestry(BW, PH)
def parapet(c, hpass=False):
    cx = BW / 2
    if hpass:
        c.set_source_rgb(0.9, 0.9, 0.9); c.rectangle(cx - 0.9, 0.55, 1.8, 1.3); c.fill(); return
    c.set_source_rgb(*CREAM); c.rectangle(cx - 0.95, 0.5, 1.9, 1.4); c.fill()
    c.set_source_rgb(0.22, 0.26, 0.55); c.rectangle(cx - 0.82, 0.62, 1.64, 1.16); c.fill()       # blue tile field
    c.set_source_rgb(0.58, 0.22, 0.24)                                                           # red diamond
    c.move_to(cx, 0.68); c.line_to(cx + 0.72, 1.2); c.line_to(cx, 1.72); c.line_to(cx - 0.72, 1.2); c.close_path(); c.fill()
    c.set_source_rgb(*CREAM)                                                                     # cream quatrefoil
    for dx, dy in ((0, -0.17), (0, 0.17), (-0.17, 0), (0.17, 0)): c.arc(cx + dx, 1.2 + dy, 0.17, 0, 2 * math.pi); c.fill()
    c.set_source_rgb(0.22, 0.26, 0.55); c.arc(cx, 1.2, 0.08, 0, 2 * math.pi); c.fill()
    c.set_source_rgb(*CREAM); c.rectangle(0, 0, BW, 0.22); c.fill()                              # coping
    c.set_source_rgb(*CREAM_D); c.rectangle(0, 0.22, BW, 0.04); c.fill()
paint(img, hgt, parapet, lambda c: parapet(c, True))
save('hp_parapet.png', np.clip(img, 0, 255).astype(np.uint8)); save('hp_parapet_n.png', normal_from_height(cv2.GaussianBlur(hgt, (0, 0), 1), 2.2))

# ---------- banded terra cotta frieze above the 12th floor, 1.4 m x 2.8 m tile
W, H = int(2.8 * PX), int(1.4 * PX)
s = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H); c = cairo.Context(s); c.scale(PX, PX)
c.set_source_rgb(*CREAM); c.paint()
c.set_source_rgb(*CREAM_D)
for k in range(28): c.rectangle(k * 0.1 + 0.02, 0.05, 0.06, 0.12); c.fill()          # dentils
c.rectangle(0, 0.22, 2.8, 0.04); c.fill(); c.rectangle(0, 1.18, 2.8, 0.04); c.fill()
for k in range(8):                                                                   # blue / purple squares
    x = k * 0.35 + 0.1
    c.set_source_rgb(*((0.24, 0.28, 0.58) if k % 2 == 0 else (0.42, 0.26, 0.48))); c.rectangle(x, 0.55, 0.15, 0.3); c.fill()
c.set_source_rgb(*CREAM_D)
for k in range(56): c.arc(k * 0.05 + 0.025, 1.32, 0.018, 0, 2 * math.pi); c.fill()  # bead row
img = to_np(s).astype(np.float32) + cv2.GaussianBlur(rng.normal(0, 1, (H, W)).astype(np.float32), (0, 0), 1.5)[:, :, None] * 6
save('hp_frieze.png', np.clip(img, 0, 255).astype(np.uint8))
print('ok')
