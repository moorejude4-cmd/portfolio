"""Brick and cast-stone tiles. Every brick is a real one cut out of the CC0 'Red Brick' scan, resized to a
2 1/4 x 7 5/8 inch modular brick and moved to the warm orange-brown range seen in 266853268474716 and 505041097513363."""
from tiles import *   # shared helpers; also rebuilds the ground tiles
import cv2
S=1024;M=2.032;NX,NY=10,30;px=M/S
rgb=cv2.imread(PH+'red_brick/Diffuse_2k.jpg')[:,:,::-1].astype(np.float32);nrm=cv2.imread(PH+'red_brick/nor_gl_2k.jpg')[:,:,::-1].astype(np.float32)/127.5-1
hgt=cv2.imread(PH+'red_brick/Displacement_2k.jpg',0).astype(np.float32);hgt=cv2.GaussianBlur(hgt,(0,0),2);m=(hgt>cv2.GaussianBlur(hgt,(0,0),34)+1).astype(np.uint8);m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((17,17),np.uint8))
n0,lab,st,_=cv2.connectedComponentsWithStats(m)
B=[(x,y,w,h) for x,y,w,h,a in st[1:] if 210<w<400 and 62<h<115 and a>.78*w*h and 4<x and 4<y and x+w<2044 and y+h<2044];print('bricks cut from scan',len(B),[tuple(b[2:]) for b in B[:6]])
r=np.random.default_rng(1414);col=np.zeros((S,S,3),np.float32);nm=np.zeros((S,S,3),np.float32);nm[...,2]=1;hh=np.zeros((S,S),np.float32);fa=np.zeros((S,S),np.float32)
bw,bh=S/NX,S/NY;up=3;mort=.0095/px
target=lin([176,112,80]);pal=[lin(c) for c in([178,114,82],[168,104,74],[186,124,92],[160,98,72],[182,118,82],[172,110,82],[150,92,70],[190,130,98])]
for j in range(NY):
    for i in range(NX):
        x0=(i+.5*(j%2))*bw+mort/2+r.normal(0,.35);y0=j*bh+mort/2+r.normal(0,.22);w=bw-mort+r.normal(0,.4);h=bh-mort+r.normal(0,.25)
        X0,Y0=int(np.floor(x0))-1,int(np.floor(y0))-1;W_,H_=int(np.ceil(w))+4,int(np.ceil(h))+4
        bx,by,bW,bH=B[r.integers(len(B))];q=7;c=lin(rgb[by+q:by+bH-q,bx+q:bx+bW-q]);m=nrm[by+q:by+bH-q,bx+q:bx+bW-q]
        m=m-[*m[...,:2].mean((0,1)),0]
        if r.random()<.5:c=c[:,::-1];m=m[:,::-1]*[-1,1,1]
        if r.random()<.5:c=c[::-1];m=m[::-1]*[1,-1,1]
        # keep the scan's own marks but not its white paint and soot
        L=c.mean(2,keepdims=True);L=np.clip(L/np.median(L),.4,2.2)**.9;hue=c/c.mean(2,keepdims=True);hue=.7*hue/np.median(hue,(0,1))+.3;c=L*hue
        c=cv2.resize(c.astype(np.float32),(W_,H_),interpolation=cv2.INTER_AREA);m=cv2.resize(m.astype(np.float32),(W_,H_),interpolation=cv2.INTER_AREA)
        yy,xx=np.mgrid[0:H_,0:W_].astype(np.float32);u=xx+X0+.5-x0;v=yy+Y0+.5-y0;wob=.5*noise((64,128),14,3,.7,j*40+i)[:H_,:W_]
        d=np.minimum(np.minimum(u,w-u),np.minimum(v,h-v))+wob*.55;a=np.clip(d+.5,0,1);t=pal[r.integers(len(pal))]*np.exp(r.normal(0,.075))
        if r.random()<.05:t=t*lin([176,168,176])*2.0
        iy=(np.arange(H_)+Y0)%S;ix=(np.arange(W_)+X0)%S;I=np.ix_(iy,ix);A=a[...,None]
        col[I]=col[I]*(1-A)+c*t*A;tl=r.normal(0,.018,2);nm[I]=nm[I]*(1-A)+(m*[.75,.75,1]+[tl[0],tl[1],0])*A
        fa[I]=np.maximum(fa[I],a);hh[I]=np.maximum(hh[I],np.clip(d/3.2,0,1)*a)
cs=lin(rd('concrete-color'));cs=(cs/wr(cs,60)).mean(2)
mo=lin([176,164,146])*(.62+.38*cs[...,None])*np.exp(.07*noise((S,S),40,4,.6,2))[...,None]*(1-.22*np.clip(wr(fa,1.6)*1.3-.35,0,1))[...,None]
col=col+mo*(1-fa[...,None])*1.0 if False else col*fa[...,None]/np.maximum(fa[...,None],1e-3)*fa[...,None]+mo*(1-fa[...,None])
save('b14-brick',enc(col),90)
e=normal((.0042*(1-(1-hh)**2)).astype(np.float32),px);n=nm*[.9,.9,1];n[...,:2]+=e[...,:2];n[...,:2]+=((1-fa)*.10*noise((S,S),4,2,.7,6))[...,None];n/=np.linalg.norm(n,axis=2)[...,None];save('b14-brick-normal',(n+1)*127.5,90)
ao=np.clip(.52+.48*wr(fa,1.4),0,1);save('b14-brick-orm',np.stack([ao*255,(.93-.07*fa+.03*noise((S,S),30,3,.6,8))*255,0*ao],2),86)
# cast stone, 2.4 x 1.2 m panels in a 4.8 m tile
S=1024;ws=lin(ph('concrete_wall_008','Diffuse'));ws=(ws/wr(ws,40)).mean(2);c=lin([198,180,146])*(.45+.55*np.clip(ws,.3,1.6))[...,None]*np.exp(.05*noise((S,S),330,4,.6,61)+.035*noise((S,S),60,4,.6,62)+.02*noise((S,S),5,2,.7,63))[...,None]
yy,xx=np.mgrid[0:S,0:S].astype(np.float32);jx=np.abs(xx/512-np.round(xx/512))*512;jy=np.abs(yy/256-np.round(yy/256))*256;j=np.minimum(jx,jy)
tone=np.random.default_rng(7).uniform(-1,1,(4,2))[(yy//256).astype(int),(xx//512).astype(int)];c*=(1+.045*tone)[...,None]
st_=cv2.resize(np.random.default_rng(3).standard_normal((4,150)).astype(np.float32),(S,S),interpolation=cv2.INTER_CUBIC);fall=np.clip(1-(yy%256)/256,0,1);run=np.clip(st_-.35,0,2)*(.3+.7*fall)
c=c*(1-.18*run[...,None])+lin([150,118,66])*.16*run[...,None]*.9;c*=(1-.62*np.clip(1-(j-1)/1.3,0,1))[...,None]
save('b14-stone',enc(c),90);h=np.clip((j-.6)/2.2,0,1)*.004+.00025*noise((S,S),7,3,.7,64);save('b14-stone-normal',(normal(h.astype(np.float32),4.8/S)+1)*127.5,88)
# slow variation over 12 m of wall: pale bloom, damp, long faint runs. 0.5 = unchanged
S=512;g=.5*np.exp(.085*noise((S,S),210,4,.6,71)+.05*noise((S,S),44,4,.6,72));s2=cv2.resize(np.random.default_rng(9).standard_normal((3,60)).astype(np.float32),(S,S),interpolation=cv2.INTER_CUBIC)
g*=1-.07*np.clip(cv2.GaussianBlur(s2,(0,0),2)-.3,0,2);bl=np.clip(noise((S,S),120,4,.6,73)-1.0,0,1.5)[...,None]
save('b14-wall',np.clip(g[...,None]*[1.01,1,.985]+bl*[.07,.072,.075],0,1)*255,90)
