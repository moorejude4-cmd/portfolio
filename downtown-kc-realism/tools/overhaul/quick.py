from kc import *
import cv2,numpy as np
V={'a':(1.5708,.02,None),'b':(4.7124,.02,None),'c':(2.32,-.12,None)}
def run(tag,mode='webgpu',views='abc',q='',**k):
    g=Game(mode=mode,q=q,**k);r=[]
    for v in views:
        y,p,pos=V[v];g.shot(f'{tag}_{v}.png',y,p,pos,n=4 if v==views[0] else 3);r.append(cv2.imread(f'{tag}_{v}.png'))
    s=g.pg.evaluate("async()=>{const a=await import('./gi14.js'),b=await import('./fx14.js');return [a.gi.on,a.gi.loaded,a.gi.sampled,b.fx.assigned.length,b.fx.litter]}");print(tag,s);g.close();return r
if __name__=='__main__':
    t=sys.argv[1];r=run(t,*(sys.argv[2:5]));cv2.imwrite(t+'.jpg',np.vstack([cv2.resize(x,(1120,630),interpolation=3) for x in r]))
