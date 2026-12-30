"""Keeps the paint's brightness right at every hour. In daylight the paint is so many times brighter than the bare wall; it should be the same at night.
python level.py BUILDING.json WORK OUT HOUR   reads final/off_<hour>_*.png (bare), lev0_ and lev1_ (paint, and paint with a known bit more light), writes "hours" into OUT/building.json"""
import sys,os,json,fcntl,cv2,numpy as np
import geometry as G
from bake import build,lum,lin,rd
bp,W,out,t=sys.argv[1:5];STEP=.25
def measure(w,t,on='lev0'): # over the wall pixels that wear the paint: bare light, painted light, and what one unit of added light gives
    J={s['id']+s.get('tag',''):s for s in json.load(open(f'{W}/l_{t}.json'))['shots']};o=[0.,0.,0.]
    for k,s in J.items():
        if not k.endswith('0'):continue
        n=s['id'];f=lambda q:cv2.resize(lin(rd(f'{W}/final/{q}_{t}_{n}.png')).astype(np.float32),(672,448),interpolation=cv2.INTER_AREA)@np.array([.2126,.7152,.0722],np.float32)
        _,r=G.raster(G.project(w.Q,s['view'],672,448),672,448);own=np.where(r>=0,w.I[r],-1);a,b,c=f('off'),f('lev0'),f('lev1');m=(own==w.wall)&(c-b>.02*b+.0004)
        if m.sum()<300:continue
        o[0]+=a[m].sum();o[1]+=b[m].sum();o[2]+=(c-b)[m].sum()/STEP
    return [float(q) for q in o]
w=build(bp,W);bare,on,unit=measure(w,t);g=np.load(W+'/gain.npy');mean=float(g[w.paintable&(w.layer==1)&(w.pid==w.wall)].mean());E=float(on/max(bare,1e-6));lf=W+'/level.lock'
with open(lf,'w') as L:
    fcntl.flock(L,fcntl.LOCK_EX);f=W+'/level.json';D=json.load(open(f)) if os.path.exists(f) and os.path.getsize(f)>40 else {};B=json.load(open(out+'/building.json'));H=B.get('hours',{});h0=H.get(t,1.)
    if not bare:D[t]=dict(note='wall not in view')
    elif t=='day':D[t]=dict(ratio=round(E,3),level=1.)
    else:
        aim=D['day'].get('ratio',E)*bare;added=mean*unit*h0;h=float(np.clip((aim-(on-added))/max(mean*unit,1e-6),.1,2.5));h=1. if abs(h-1)<.1 else round(h,3);D[t]=dict(ratio=round(E,3),day=D['day'].get('ratio'),level=h);H[t]=h
    B['hours']=H;q=out+'/building.json.new';json.dump(B,open(q,'w'),indent=1);os.replace(q,out+'/building.json');json.dump(D,open(f+'.new','w'),indent=1);os.replace(f+'.new',f);print(t,D[t])
