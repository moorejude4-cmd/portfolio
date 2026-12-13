"""Textures for the Mainstreet Theater: glazed terra cotta coursing (+normal map), garland frieze, leaded glass."""
import math, random
import numpy as np, cv2, cairocffi as cairo
T = '/home/claude/hd/tex/'
random.seed(14); rng = np.random.default_rng(14)

def to_np(s):
    a = np.frombuffer(s.get_data(), np.uint8).reshape(s.get_height(), s.get_width(), 4)
    return a[:, :, :3][:, :, ::-1].copy()  # BGRA -> RGB

def normal_from_height(h, strength=3.0):
    h = h.astype(np.float32) / 255.0
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 2
    dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 2
    n = np.dstack([-dx * strength, dy * strength, np.ones_like(h)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    return ((n * 0.5 + 0.5) * 255).astype(np.uint8)

def save(name, rgb):
    cv2.imwrite(T + name, cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR))

# ---- terra cotta: 1024 px = 2.4 m square, 4 courses of 0.6 m, blocks 1.2 m staggered
S = 1024; course = S // 4; block = S // 2
base = np.array([214, 204, 184], np.float32)          # warm cream-gray glaze, weathered
img = np.zeros((S, S, 3), np.float32); hgt = np.full((S, S), 200, np.uint8)
for r in range(4):
    off = 0 if r % 2 == 0 else block // 2
    for b in range(-1, 3):
        x0 = b * block + off; y0 = r * course
        tint = base * (0.93 + 0.12 * random.random()) + np.array([4, 2, -3]) * random.random()
        xs = np.arange(x0, x0 + block) % S
        img[y0:y0 + course][:, xs] = tint
for y in range(0, S, course):                          # mortar joints (recessed)
    img[y:y + 5] = [160, 150, 134]; hgt[y:y + 5] = 120
for r in range(4):
    off = 0 if r % 2 == 0 else block // 2
    for b in range(3):
        x = (b * block + off) % S
        img[r * course:(r + 1) * course, x:x + 4] = [150, 144, 132]; hgt[r * course:(r + 1) * course, x:x + 4] = 120
noise = cv2.GaussianBlur(rng.normal(0, 1, (S, S)).astype(np.float32), (0, 0), 3) * 10
img += noise[:, :, None]
streak = cv2.GaussianBlur(rng.normal(0, 1, (S // 8, S)).astype(np.float32), (0, 0), 2, sigmaY=0.6)
streak = cv2.resize(streak, (S, S), interpolation=cv2.INTER_LINEAR)
img -= np.clip(streak, 0, None)[:, :, None] * 14     # rain grime streaks
glaze = (rng.random((S, S)) > 0.9985).astype(np.float32)  # crazing specks
img -= cv2.GaussianBlur(glaze, (0, 0), 1)[:, :, None] * 60
save('terra.png', np.clip(img, 0, 255).astype(np.uint8))
hgt = cv2.GaussianBlur(hgt, (0, 0), 1.6)
save('terra_n.png', normal_from_height(hgt, 4.0))

# ---- garland frieze: 1536x256 = 3.6 m x 0.6 m, swags between round medallions
W, H = 1536, 256
s = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H); c = cairo.Context(s)
c.set_source_rgb(0.76, 0.74, 0.69); c.paint()
hs = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H); hc = cairo.Context(hs)
hc.set_source_rgb(0.5, 0.5, 0.5); hc.paint()
for ctx, light, dark in ((c, (0.84, 0.82, 0.77), (0.55, 0.53, 0.49)), (hc, (0.9, 0.9, 0.9), (0.2, 0.2, 0.2))):
    ctx.set_source_rgb(*dark); ctx.rectangle(0, 0, W, 10); ctx.fill(); ctx.rectangle(0, H - 10, W, 10); ctx.fill()
    for i in range(4):
        cx = i * W / 4 + W / 8
        ctx.set_line_width(26); ctx.set_source_rgb(*light)          # swag garland
        ctx.move_to(cx - W / 8 + 40, 70); ctx.curve_to(cx - 90, 230, cx + 90, 230, cx + W / 8 - 40, 70); ctx.stroke()
        ctx.set_line_width(4); ctx.set_source_rgb(*dark)
        for k in range(14):                                          # leaf texture across the garland
            t = k / 13; bx = (1 - t) ** 3 * (cx - W / 8 + 40) + 3 * (1 - t) ** 2 * t * (cx - 90) + 3 * (1 - t) * t * t * (cx + 90) + t ** 3 * (cx + W / 8 - 40)
            by = (1 - t) ** 3 * 70 + 3 * (1 - t) ** 2 * t * 230 + 3 * (1 - t) * t * t * 230 + t ** 3 * 70
            ctx.arc(bx, by, 9, 0, math.pi); ctx.stroke()
        for mx in [i * W / 4] + ([W] if i == 0 else []):              # medallion with ribbon tails
            ctx.set_source_rgb(*light); ctx.arc(mx, 92, 50, 0, 2 * math.pi); ctx.fill()
            ctx.set_source_rgb(*dark); ctx.set_line_width(6); ctx.arc(mx, 92, 50, 0, 2 * math.pi); ctx.stroke()
            ctx.arc(mx, 92, 30, 0, 2 * math.pi); ctx.stroke()
            for sgn in (-1, 1):
                ctx.set_line_width(10); ctx.set_source_rgb(*light)
                ctx.move_to(mx + sgn * 20, 140); ctx.curve_to(mx + sgn * 30, 180, mx + sgn * 10, 200, mx + sgn * 26, 236); ctx.stroke()
img = to_np(s).astype(np.float32)
img += cv2.GaussianBlur(rng.normal(0, 1, (H, W)).astype(np.float32), (0, 0), 2)[:, :, None] * 7
save('frieze.png', np.clip(img, 0, 255).astype(np.uint8))
save('frieze_n.png', normal_from_height(cv2.GaussianBlur(to_np(hs)[:, :, 0], (0, 0), 2), 5.0))

# ---- leaded glass oculus (radial + ring cames) and arched window (vertical cames + fan)
def glass(name, draw):
    N = 512; s = cairo.ImageSurface(cairo.FORMAT_ARGB32, N, N); c = cairo.Context(s)
    g = cairo.LinearGradient(0, 0, N, N); g.add_color_stop_rgb(0, 0.52, 0.60, 0.60); g.add_color_stop_rgb(0.55, 0.30, 0.36, 0.38); g.add_color_stop_rgb(1, 0.40, 0.46, 0.47)
    c.set_source(g); c.paint()
    for _ in range(140):                                               # slight per-pane tint variation
        c.set_source_rgba(0.75, 0.8, 0.7, random.random() * 0.12)
        c.rectangle(random.random() * N, random.random() * N, 40, 40); c.fill()
    c.set_source_rgb(0.09, 0.08, 0.07); draw(c, N)
    save(name, to_np(s))
def oculus(c, N):
    m = N / 2; c.set_line_width(10)
    for r in (70, 150, 230): c.arc(m, m, r, 0, 2 * math.pi); c.stroke()
    for k in range(8):
        a = k * math.pi / 4; c.move_to(m + 70 * math.cos(a), m + 70 * math.sin(a)); c.line_to(m + 256 * math.cos(a), m + 256 * math.sin(a)); c.stroke()
    c.set_line_width(28); c.arc(m, m, 245, 0, 2 * math.pi); c.stroke()
def arch(c, N):
    c.set_line_width(10)
    for x in (128, 256, 384): c.move_to(x, 0); c.line_to(x, N); c.stroke()
    for y in (170, 340): c.move_to(0, y); c.line_to(N, y); c.stroke()
    c.set_line_width(26); c.rectangle(0, 0, N, N); c.stroke()
glass('glass_oc.png', oculus); glass('glass_arch.png', arch)
print('ok')
