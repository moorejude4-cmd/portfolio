from kc import *
import cv2,numpy as np
# free cameras: position, target, lens. Street-aligned metres turned into world metres.
M=np.array(json.load(open('exp/exp.json'))['rot']).reshape(4,4).T;n_=np.hypot(1,.055)
def W(u,v,y):
    p=M@np.array([-139.6+(u-.055*v)/n_,y,164.45+(v+.055*u)/n_,1]);return [round(float(q),2) for q in p[:3]]
V={'01 south walk east':((-14,9.5,1.7),(20,9,1.9),58),'02 south walk west':((10,9.5,1.7),(-40,9,2),58),'03 north walk east':((-34,-9,1.7),(10,-9.5,2),58),'04 north walk west':((2,-9,1.7),(-40,-9,2),58),
 '05 street center':((-44,.5,1.7),(10,0,3),60),'06 Bristol windows':((-12,8.4,1.6),(-9.5,14,1.7),58),'07 paver close':((-20,9.4,1.05),(-18,10.4,.2),50),'08 planter close':((-15.5,9.6,1.35),(-12,6.3,.75),50),
 '09 parked cars':((-10,.6,1.5),(3,-4.6,.9),55),'10 brick close':((-3,9.6,1.6),(1.5,13.6,2.0),50),'11 from Walnut':((33,2,2),(-20,0,3.5),58),'12 high over block':((-46,-3,15),(0,2,1),58),
 '13 canopy underside':((-4,9.2,1.6),(6,11.5,4.2),62),'14 curb and gutter':((-24,3.4,1.2),(-19,5.6,.1),52)}
def go(tag,keys=None,mode='webgpu',tm='day',q='',**k):
    g=Game(mode=mode,tm=tm,q=q,**k);out=[]
    for i,(nm,(a,b,f)) in enumerate(V.items()):
        if keys and nm[:2] not in keys:continue
        p=W(*a);g.pg.evaluate(f'__d.put({p[0]+30},{p[2]})') if False else None
        t=W(a[0]-1.5*np.sign(b[0]-a[0]),a[1],0);g.pg.evaluate(f'__d.put({t[0]},{t[2]})');fn=f'gal/{tag}_{nm[:2]}.png';g.shot(fn,0,.02,free=[p,W(*b),f],n=3);im=cv2.resize(cv2.imread(fn),(960,540),interpolation=3);cv2.putText(im,nm+' '+tag,(10,24),0,.6,(255,255,255),2,cv2.LINE_AA);out.append(im)
    e=[x for x in g.errors if 'accounts.google' not in x and 'ERR_' not in x];g.close()
    if len(out)%2:out.append(out[-1]*0)
    cv2.imwrite(f'gal/{tag}.jpg',np.vstack([np.hstack(out[i:i+2]) for i in range(0,len(out),2)]),[1,84]);print(tag,len(out),'errors',e[:3])
if __name__=='__main__':
    os.makedirs('gal',exist_ok=True);go(sys.argv[1],sys.argv[2].split(',') if len(sys.argv)>2 and sys.argv[2] else None,*(sys.argv[3:]))
