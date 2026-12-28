from kc import *
import cv2,numpy as np
g=Game(mode='webgpu',phone=True,size=(402,600),log=False)
P=[tuple(p) for p in g.pg.evaluate("fetch('./assets/bench-route.json').then(r=>r.json()).then(r=>Array.isArray(r)?r:(r.points||r.path||Object.values(r).find(Array.isArray)))") or []]
P=[(p[1],p[2]) for p in P];print(len(P),P[:3])
import math
D=[0]
for a,b in zip(P,P[1:]):D.append(D[-1]+math.dist(a,b))
print('route m',round(D[-1]));T=[]
def at(s):
    for i in range(len(P)-1):
        if D[i+1]>=s:
            t=(s-D[i])/max(1e-6,D[i+1]-D[i]);a,b=P[i],P[i+1];return a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,math.atan2(b[0]-a[0],-(b[1]-a[1]))
    return None
s=0;k=0
while s<D[-1]-1:
    x,z,y=at(s);g.pg.evaluate(f'__d.put({x},{z});__d.go({y},.03);__step()')
    if int(s//6)%6==3:g.grab(f'gal/walk_{k}.png');T.append(cv2.resize(cv2.imread(f'gal/walk_{k}.png'),None,fx=.45,fy=.45));k+=1
    s+=6
print('shots',k,'errors',[e[:200] for e in g.errors if '404' not in e][:3]);g.close()
r=[np.hstack(T[i:i+6]+[np.zeros_like(T[0])]*(6-len(T[i:i+6]))) for i in range(0,len(T),6)];cv2.imwrite('gal/walk_sheet.png',np.vstack(r))
