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
def regions(g,k,own,w,on):
    """Spots where Klein changed what is there, as a mask: a pane or metal that turned into wall, wall that turned into something else, strong lines the game does not have."""
    L=lambda q:cv2.cvtColor(cv2.GaussianBlur(cv2.resize(q,(672,448),interpolation=cv2.INTER_AREA),(0,0),3),cv2.COLOR_BGR2LAB).astype(np.float32);b=L(k);wall=own==w.wall;m=np.zeros(own.shape,bool)
    if wall.sum()<2000:return m
    W_=np.median(b[cv2.erode(wall.astype(np.uint8),np.ones((9,9)))>0],0) if (cv2.erode(wall.astype(np.uint8),np.ones((9,9)))>0).any() else np.median(b[wall],0);dist=lambda c:np.linalg.norm((b-c)*[.5,1.3,1.3],axis=-1)
    for i in np.unique(own[own>=0]):
        if i==w.wall or w.sign[i]:continue
        q=cv2.erode((own==i).astype(np.uint8),np.ones((7,7)))>0
        if q.sum()<1500:continue
        c=np.median(b[q],0)
        if np.linalg.norm((c-W_)*[.5,1.3,1.3])<16:continue # looks like the wall anyway
        m|=q&(dist(W_)<.55*dist(c))
    x,y=ed(g);u,v=ed(k);B=lambda q:cv2.GaussianBlur(q,(0,0),7);a=B(x*x+y*y);e=B(u*u+v*v);n=B(x*u+y*v)/np.sqrt(a*e+1e-9);real=a[own>=0];m|=(own>=0)&(e>np.percentile(real,90))&(a<np.percentile(real,45))&(n<.3)
    m&=on;m=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((9,9)));c,lb,st,_=cv2.connectedComponentsWithStats(m);o=np.zeros(own.shape,np.uint8)
    for i in range(1,c):
        if st[i,4]>SPOT*own.size:o[lb==i]=1
    return cv2.dilate(o,np.ones((15,15)))>0
SPOT=.0012 # smallest spot worth mending, as a share of the picture
PATCH=.004 # largest connected share of the picture where brick turned into something pale: an invented band, ledge or door frame. Good pictures stay under .001, soot and shade are dark and do not count
def pale(g,k,brick):
    if brick.mean()<.02:return 0.
    L=lambda q:cv2.cvtColor(cv2.GaussianBlur(cv2.resize(q,(672,448),interpolation=cv2.INTER_AREA),(0,0),2.5),cv2.COLOR_BGR2LAB).astype(np.float32);C=lambda q:np.hypot(q[...,1]-128,q[...,2]-128)
    a,b=L(g),L(k);m=cv2.erode(brick.astype(np.uint8),np.ones((7,7)))>0;r=C(b)/np.maximum(C(a),6);r/=np.median(r[m]);bad=(m&(r<.5)&(b[...,0]>np.median(b[...,0][m])*1.12)).astype(np.uint8);c,_,st,_=cv2.connectedComponentsWithStats(bad);return float(st[1:,4].max()/bad.size) if c>1 else 0.
if __name__=='__main__':
    bp,W,ids=sys.argv[1:4];w=build(bp,W);o={};bad=[];pl={};spots={};c3=w.K.mean(1);m_=w.main;f_=w.B['front'];mine=list(w.parts)+[int(i) for i in np.where(w.glass)[0]];e_=(c3[:,0]>m_['u0']-.3)&(c3[:,0]<m_['u1']+.3)&(c3[:,1]>.2)&(c3[:,2]>f_-3.7)&(c3[:,2]<m_['v1']+.6) # only what this building will wear counts
    BR=[i for i in w.parts if 'brick' in w.P[i]['key'].lower()]
    for n in ids.split(','):
        f=w.klein(n)
        if not os.path.exists(f):bad.append(n);continue
        _,t=G.raster(G.project(w.Q,w.shots[n]['view']),1344,896);own=np.where(t>=0,w.I[t],-1)[::2,::2];o[n]=round(worst(cv2.resize(cv2.imread(w.game(n)),(1344,896)),cv2.imread(f),~np.isin(own,w.parts)),3)
        pl[n]=round(pale(cv2.imread(w.game(n)),cv2.imread(f),np.isin(own,BR)),4)
        if len(sys.argv)<5:
            r=regions(cv2.resize(cv2.imread(w.game(n)),(1344,896)),cv2.resize(cv2.imread(f),(1344,896)),own,w,np.isin(own,mine)&(e_[t]&(t>=0))[::2,::2]);os.makedirs(W+'/mask',exist_ok=True);cv2.imwrite(f'{W}/mask/{n}.png',r.astype(np.uint8)*255);spots[n]=round(float(r.mean()),4)
        if o[n]>LIMIT or pl[n]>PATCH:bad.append(n);os.path.dirname(f).endswith('klein') and os.path.exists(f) and os.rename(f,f[:-4]+'.rejected.png')
    json.dump(dict(score=o,pale=pl,bad=bad,spots=spots),open(W+'/guard.json','w'));print('made up, largest share:',o,'pale patches on brick:',pl,'again:',bad,'spots:',spots)
