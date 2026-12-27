"""Turns the raw Cycles output into the game's light sheets and probe grid. Nothing is brightened: values are stored as computed."""
import numpy as np,cv2,json,os,sys,glob,hashlib
from PIL import Image
B=sys.argv[1]+'/';A='/home/claude/kc/r/downtown-kc-realism/assets/gi/';os.makedirs(A+'phone',exist_ok=True);R=2.0;LOG={}
ld=lambda n:np.load(B+n+'.npy').astype(np.float32)
def fill(a,m):   # carry light outward past every edge so filtering and mipmaps never touch empty space
    a=a*m[...,None];k=m.astype(np.float32);out=a.copy();done=m.copy()
    for s in(1,2,4,8,16,40):
        b=cv2.GaussianBlur(a,(0,0),s);w=cv2.GaussianBlur(k,(0,0),s);new=(~done)&(w>1e-3);out[new]=(b/np.maximum(w,1e-6)[...,None])[new];done|=new
    return out
def calm(a,m,g):  # joint filter: smooths leftover grain, keeps shadow edges found in the clean sky mask
    out=np.zeros_like(a);ws=np.zeros(a.shape[:2],np.float32);M=m.astype(np.float32)
    for dy in range(-3,4):
        for dx in range(-3,4):
            s=np.roll(a,(dy,dx),(0,1));w=np.roll(M,(dy,dx),(0,1))*np.exp(-(dx*dx+dy*dy)/6.)*np.exp(-((np.roll(g,(dy,dx),(0,1))-g)/.05)**2);out+=s*w[...,None];ws+=w
    return np.where(ws[...,None]>1e-4,out/np.maximum(ws,1e-4)[...,None],a)
info=json.load(open(B+'probes.json'));nx,ny,nz=info['shape']
def probes(n):
    a=ld(n)[...,:3];a=a.reshape(nz*ny,4,nx*6,4,3).mean((1,3));return a.reshape(nz,ny,nx,6,3)
sky=probes('probe_sky')[...,0]
# a probe that landed inside a wall sees almost nothing on any side: it borrows from its open neighbours
for t in('day','overcast','golden'):
    if not os.path.exists(B+f'probe_{t}_fromsky.npy'):continue
    p=probes(f'probe_{t}_fromsky')+probes(f'probe_{t}_fromsun');lum=p.mean((3,4));U=np.array(info['U']);V=np.array(info['V'])
    ref=np.stack([np.median(lum[(np.abs(V)<8)][:,y]) for y in range(ny)]);bad=lum<ref[None,:,None]*.16
    P=p.copy();S=sky.copy();ok=~bad
    for _ in range(12):
        if ok.all():break
        n=np.zeros_like(P);ns=np.zeros_like(S);w=np.zeros(ok.shape,np.float32)
        for ax,d in((0,1),(0,-1),(2,1),(2,-1)):
            q=np.roll(ok,d,ax).astype(np.float32);ix=[slice(None)]*3;ix[ax]=0 if d==1 else -1;q[tuple(ix)]=0;n+=np.roll(P,d,ax)*q[...,None,None];ns+=np.roll(S,d,ax)*q[...,None];w+=q
        new=(~ok)&(w>0);P[new]=(n/np.maximum(w,1)[...,None,None])[new];S[new]=(ns/np.maximum(w,1)[...,None])[new];ok|=new
    v=np.concatenate([P,S[...,None]],-1).transpose(3,0,1,2,4)   # face, z, y, x, rgba
    f=A+f'probes-{t}.bin';v.astype(np.float16).tofile(f);LOG['probes-'+t]=dict(bytes=os.path.getsize(f),mean=[round(float(x),4) for x in P.mean((0,1,2,3))],borrowed=int(bad.sum()),total=int(bad.size));print(t,LOG['probes-'+t])
json.dump(info,open(A+'probes.json','w'))
for part,phone in(('ground',(1024,384)),('walls',(1024,1024))):
    s0=ld(part+'_sky');m=s0[...,3]>.5;g=cv2.GaussianBlur(s0[...,0],(0,0),.8)
    for t in('day','overcast','golden'):
        if not os.path.exists(B+f'{part}_{t}_fromsky.npy'):continue
        a=ld(f'{part}_{t}_fromsky')[...,:3]+ld(f'{part}_{t}_fromsun')[...,:3];a=calm(a,m,g);a=fill(a,m);s=fill(calm(s0[...,:1].repeat(3,2),m,g),m)[...,0]
        e=np.sqrt(np.clip(a/R,0,1))*255;im=np.dstack([e,(.25+.75*np.clip(s,0,1))*255]).round().astype(np.uint8);I=Image.fromarray(im)
        for d,z in((A,None),(A+'phone/',phone)):
            (I if z is None else I.resize(z,1)).save(d+f'{part}-{t}.webp',quality=92,method=5,exact=True)
        LOG[f'{part}-{t}']=dict(size=im.shape[:2],mean=a[m].mean(0).round(4).tolist(),p5=np.percentile(a[m],5).round(4).item(),p95=np.percentile(a[m],95).round(4).item(),clipped=float((a[m]>R).mean()),sha256=hashlib.sha256(open(A+f'{part}-{t}.webp','rb').read()).hexdigest());print(part,t,LOG[f'{part}-{t}'])
        Image.fromarray(im[...,:3]).save(f'/home/claude/fx/gi_{part}_{t}.png')
json.dump(LOG,open(A+'bake-info.json','w'),indent=1)
