"""Final evidence, all from the running game. Reference views: original game, FLUX picture, updated game. Light: previous, bake off, bake on."""
from kc import *
import cv2,numpy as np
from cmp import tag
E0='/home/claude/kc/r/downtown-kc-experimental'
def two(name,d,q):
    g=Game(d=d,q=q)
    for v,y in(('a',1.5708),('b',4.7124)):g.shot(f'final/{name}_{v}.png',y,.02,n=4)
    e=[x[:200] for x in g.errors if 'ERR_' not in x and '404' not in x];print(name,'load',round(g.load,1),'errors',e[:3],flush=True);g.close()
two('bakeoff','game','&bake=off')
r=lambda f:cv2.imread(f)
cv2.imwrite('final/reference-views.jpg',np.vstack([np.hstack([tag(r(f'final/original_{v}.png'),'1 ORIGINAL GAME'),tag(r(f'ref/{v}_real.jpg'),'2 FLUX REFERENCE (AI picture)'),tag(r(f'final/bakeon_{v}.png'),'3 UPDATED GAME')]) for v in 'ab']),[1,88])
cv2.imwrite('final/lighting.jpg',np.vstack([np.hstack([tag(r(f'final/original_{v}.png'),'1 PREVIOUS LIGHTING'),tag(r(f'final/bakeoff_{v}.png'),'2 NEW BAKE OFF (sun only)'),tag(r(f'final/bakeon_{v}.png'),'3 NEW BAKE ON')]) for v in 'ab']),[1,88])
