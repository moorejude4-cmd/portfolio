"""Looks for things Klein made up: signs, storefronts or walls that are not in the game. Compares the edges in Klein's picture with the game's, spot by spot.
python guard.py BUILDING.json WORK id,id   Pictures that fail are deleted and listed in WORK/guard.json, so they are made again with another seed."""
import sys,os,json,cv2,numpy as np
import geometry as G
from bake import build
LIMIT=.15 # largest connected share of the picture whose edges disagree. Good Bristol pictures reach .13, invented storefronts .18 to .33
def ed(i):
    i=cv2.GaussianBlur(cv2.cvtColor(cv2.resize(i,(672,448),interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2GRAY).astype(np.float32),(0,0),2.2);i=np.log(i+12);return cv2.Sobel(i,5,1,0),cv2.Sobel(i,5,0,1)
def worst(g,k,skip):
    x,y=ed(g);u,v=ed(k);B=lambda q:cv2.GaussianBlur(q,(0,0),16);a=B(x*x+y*y);b=B(u*u+v*v);n=B(x*u+y*v)/np.sqrt(a*b+1e-9);s=np.maximum(a,b);bad=((n<.45)&(s>np.percentile(s,45))&~skip).astype(np.uint8);c,_,st,_=cv2.connectedComponentsWithStats(bad);return float(st[1:,4].max()/bad.size) if c>1 else 0.
PATCH=.004 # largest connected share of the picture where brick turned into something pale: an invented band, ledge or door frame. Good pictures stay under .001, soot and shade are dark and do not count
def pale(g,k,brick):
    if brick.mean()<.02:return 0.
    L=lambda q:cv2.cvtColor(cv2.GaussianBlur(cv2.resize(q,(672,448),interpolation=cv2.INTER_AREA),(0,0),2.5),cv2.COLOR_BGR2LAB).astype(np.float32);C=lambda q:np.hypot(q[...,1]-128,q[...,2]-128)
    a,b=L(g),L(k);m=cv2.erode(brick.astype(np.uint8),np.ones((7,7)))>0;r=C(b)/np.maximum(C(a),6);r/=np.median(r[m]);bad=(m&(r<.5)&(b[...,0]>np.median(b[...,0][m])*1.12)).astype(np.uint8);c,_,st,_=cv2.connectedComponentsWithStats(bad);return float(st[1:,4].max()/bad.size) if c>1 else 0.
if __name__=='__main__':
    bp,W,ids=sys.argv[1:4];w=build(bp,W);o={};bad=[];pl={};BR=[i for i in w.parts if 'brick' in w.P[i]['key'].lower()]
    for n in ids.split(','):
        f=w.klein(n)
        if not os.path.exists(f):bad.append(n);continue
        _,t=G.raster(G.project(w.Q,w.shots[n]['view']),1344,896);own=np.where(t>=0,w.I[t],-1)[::2,::2];o[n]=round(worst(cv2.resize(cv2.imread(w.game(n)),(1344,896)),cv2.imread(f),own<0),3)
        pl[n]=round(pale(cv2.imread(w.game(n)),cv2.imread(f),np.isin(own,BR)),4)
        if o[n]>LIMIT or pl[n]>PATCH:bad.append(n);os.path.dirname(f).endswith('klein') and os.path.exists(f) and os.rename(f,f[:-4]+'.rejected.png')
    json.dump(dict(score=o,pale=pl,bad=bad),open(W+'/guard.json','w'));print('made up, largest share:',o,'pale patches on brick:',pl,'again:',bad)
