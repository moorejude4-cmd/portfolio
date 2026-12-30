"""What a new projection will look like, from pictures of an older one, without opening the game. An estimate, not a render.
The three photographs at known light levels say how much light falls on every spot (picture / old paint). The new paint is put into that light.
python simulate.py BUILDING.json WORK OUT OLD_OUT VIEW,VIEW   OLD_OUT: building.json and paint.webp that the pictures in WORK/cal wear. Runs bake, solve and bake again in between and writes WORK/sim_<view>.jpg"""
import sys,os,json,subprocess,runpy,re,cv2,numpy as np
import geometry as G,bake,lookup
from bake import build,lin,rd,lum
bp,W,out,old,views=sys.argv[1:6]
def run(*a):
    r=subprocess.run([sys.executable,'-W','ignore',*a],capture_output=True,text=True)
    if r.returncode:raise SystemExit(r.stderr[-1500:])
    return r.stdout
def paint_of(d):return lin(cv2.imread(d+'/paint.webp')[...,::-1].astype(np.float32))
run('bake.py',bp,W,out);w=build(bp,W);h=w.main['rect'][3];wide=[v['id'] for v in w.B['views'] if v['fov']>=50];P0=paint_of(old)
assert P0.shape[1]==w.W and json.load(open(old+'/building.json'))['main']['rect']==w.main['rect'],'other front than the old one'
real=bake.Wall.collect;D=[real(w,lambda n,i=i:f'{W}/cal/g{i}_{n}.png',wide) for i in(0,1)];ok=D[0][1]&D[1][1];ok[h:]=False;par=json.load(open(old+'/building.json'))['parts'];L0=np.zeros((w.H,w.W,3),np.float32);L1=L0.copy()
for i in np.unique(w.pid[w.paintable]):
    m=(w.pid==i)&w.paintable;s=m&ok&~w.let;s[:h]&=P0[:h].max(-1)>.004
    if s.sum()<300:s=(w.paintable&ok&~w.let);s[:h]&=P0[:h].max(-1)>.004
    wears=w.P[i]['key'] in par;k=s.astype(np.float32);p=np.zeros_like(L0);p[:h]=P0[:h] if wears else np.broadcast_to(np.maximum(bake.albedo(w,i),.01),P0[:h].shape)
    f=lambda q,c:cv2.GaussianBlur(q*k[...,None],(0,0),40)/np.maximum(cv2.GaussianBlur(p*k[...,None],(0,0),40),1e-4) # light changes slowly along a wall
    a=f(D[0][0],0);b=f(np.maximum(D[1][0]-D[0][0],0),1)/1.5;near=cv2.GaussianBlur(k,(0,0),40)>.02;ma=D[0][0][s].mean(0)/np.maximum(p[s].mean(0),1e-4);mb=np.maximum(D[1][0]-D[0][0],0)[s].mean(0)/1.5/np.maximum(p[s].mean(0),1e-4)
    if not wears or mb.max()<1e-4:mb=ma*.45 # was not painted then: the share of indirect light other walls get
    L0[m]=np.where(near[...,None],a,ma)[m];L1[m]=np.where(near[...,None]&wears,b,mb)[m]
np.savez(W+'/simlight.npz',a=L0,b=L1)
def collect(s,kind,ids=None): # solve.py asks for the photographs at three light levels
    try:q=kind('X')
    except Exception:q=''
    r=re.search(r'cal/g(\d)_',q or '')
    if not r:return real(s,kind,ids)
    a,g,c=real(s,kind,ids);n=[0,1.5,6.][int(r[1])];p=paint_of(out);t=np.where((s.paintable)[...,None],p*(L0+n*L1),a);return t.astype(np.float32),g,c
bake.Wall.collect=collect;sys.argv=['solve.py',bp,W,'first'];runpy.run_path('solve.py',run_name='solve');bake.Wall.collect=real;print(run('bake.py',bp,W,out)[-200:])
box=json.load(open(out+'/building.json'));g=cv2.imread(out+'/guide.png')[...,::-1];p=paint_of(out);F=np.load(W+'/gain.npy')
for n in views.split(','):
    s=w.shots[n];im=cv2.resize(rd(w.game(n)),(1344,896));zb,t=G.raster(G.project(w.Q,s['view']),1344,896);V=np.array(s['view'][0]).reshape(4,4).T;Q=np.array(s['view'][1]).reshape(4,4).T;yy,xx=np.where(t>=0);z=zb[yy,xx];c=np.stack([((xx+.5)/1344*2-1)/Q[0,0]*z,(1-(yy+.5)/896*2)/Q[1,1]*z,-z],-1);q=(c-V[:3,3])@V[:3,:3];a,b=np.array(w.fr[0]),np.array(w.fr[1]);u=q[:,0]*a[0]+q[:,2]*a[1]+a[2];v=q[:,0]*b[0]+q[:,2]*b[1]+b[2];y=q[:,1];T=t[yy,xx];X,Y,on,o,fade,body=lookup.pick(box,g,u,v,y,w.N[T,0],w.N[T,2],w.N[T,1]);ours=np.isin(w.I[T],w.parts);k=on&ours;x_=np.clip(X.astype(int),0,w.W-1);y_=np.clip(Y.astype(int),0,w.H-1);col=p[y_,x_]*(L0[y_,x_]+F[y_,x_][:,None]*L1[y_,x_]);r=im.copy();r[yy[k],xx[k]]=np.clip(col[k],0,1)**(1/2.2)*255
    cv2.imwrite(f'{W}/sim_{n}.jpg',np.hstack([im,r])[...,::-1].clip(0,255).astype(np.uint8),[1,88])
json.dump(dict(wall=float(lum((p*(L0+F[...,None]*L1))[(w.pid==w.wall)&w.paintable&(w.layer==1)]).mean())),open(W+'/sim.json','w'));print(open(W+'/sim.json').read())
