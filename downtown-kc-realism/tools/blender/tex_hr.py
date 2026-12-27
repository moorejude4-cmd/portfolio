import numpy as np, cv2, cairocffi as cairo, random
T='/home/claude/hd/tex/'; PX=64; random.seed(9)
def save(n,a): cv2.imwrite(T+n, cv2.cvtColor(np.clip(a,0,255).astype(np.uint8), cv2.COLOR_RGB2BGR))
W,H=int(6*PX),int(8*PX)
s=cairo.ImageSurface(cairo.FORMAT_ARGB32,W,H); c=cairo.Context(s); c.scale(PX,PX)
for f in range(2):
    y=f*4.0
    for m in range(4):                                   # vision glass per mullion bay, slight tone variation
        x=m*1.5; g=cairo.LinearGradient(0,y+0.9,0,y+4.0); t=random.uniform(-0.04,0.05)
        g.add_color_stop_rgb(0,0.42+t,0.58+t,0.62+t); g.add_color_stop_rgb(0.55,0.20+t,0.33+t,0.38+t); g.add_color_stop_rgb(1,0.30+t,0.44+t,0.48+t)
        c.set_source(g); c.rectangle(x,y+0.9,1.5,3.1); c.fill()
        if random.random()<0.35: c.set_source_rgba(0.95,0.88,0.70,0.22); c.rectangle(x,y+1.6,1.5,2.0); c.fill()   # office lights behind
    c.set_source_rgb(0.14,0.22,0.25); c.rectangle(0,y,6,0.9); c.fill()             # spandrel band
    c.set_source_rgb(0.72,0.75,0.76); c.rectangle(0,y+0.82,6,0.08); c.fill(); c.rectangle(0,y,6,0.05); c.fill()
c.set_source_rgb(0.70,0.73,0.74)
for m in range(5): c.rectangle(m*1.5-0.03,0,0.06,8); c.fill()                     # vertical mullions
a=np.frombuffer(s.get_data(),np.uint8).reshape(H,W,4)[:,:,[2,1,0]].astype(np.float32)
save('hr_cw.png',a)
# glass parapet screen at the crown: lighter fritted glass with fins
W,H=int(6*PX),int(6*PX)
s=cairo.ImageSurface(cairo.FORMAT_ARGB32,W,H); c=cairo.Context(s); c.scale(PX,PX)
g=cairo.LinearGradient(0,0,0,6); g.add_color_stop_rgb(0,0.62,0.74,0.76); g.add_color_stop_rgb(1,0.40,0.55,0.58); c.set_source(g); c.paint()
c.set_source_rgb(0.80,0.82,0.82)
for m in range(9): c.rectangle(m*0.75-0.025,0,0.05,6); c.fill()
c.rectangle(0,0,6,0.12); c.fill(); c.rectangle(0,5.88,6,0.12); c.fill()
a=np.frombuffer(s.get_data(),np.uint8).reshape(H,W,4)[:,:,[2,1,0]].astype(np.float32)
save('hr_screen.png',a); print('ok')
