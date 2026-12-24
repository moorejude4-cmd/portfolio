"""Packs the rendered plants into two sheets with color, transparency and relief."""
import OpenEXR,numpy as np,cv2,math
from common import *
D='/home/claude/work/plants/';T=ROOT+'/assets/textures/'
def exr(n):
    k=OpenEXR.File(D+n+'.exr',separate_channels=True).channels();return [np.array(k['ViewLayer.Combined.'+c].pixels,np.float32) for c in 'RGBA']
def load(n,elev):
    *c,a=exr(n);*m,b=exr(n+'_n');nn=np.stack(m,2)/np.maximum(b,1e-3)[...,None]*2-1;nn[...,2]*=np.sign(np.median(nn[...,2][b>.9]));nn[nn[...,2]<0]*=[-1,-1,-1];return np.stack(c,2),a,nn
def cell(n,elev,gain=1.,deep=1.,sharp=1.35):
    rgb,a,nn=load(n,elev);c=rgb/np.maximum(a,1e-3)[...,None]*gain;l=c.mean(2,keepdims=True);k=np.median(l[a>.9]);c=c*np.clip(l/k,.05,3)**(deep-1)   # deep > 1 darkens the gaps between leaves
    w=np.clip(a*1.2-.1,0,1);f=c.copy()
    for s in(1.5,5,20):
        b=cv2.GaussianBlur(c*w[...,None],(0,0),s);q=cv2.GaussianBlur(w,(0,0),s);m=(w<.5)&(q>.02);f[m]=(b/np.maximum(q,1e-4)[...,None])[m];c=np.where(m[...,None],f,c);w=np.where(m,.6,w)
    a2=np.clip((a-.5)*sharp+.5,0,1);l=np.linalg.norm(nn,axis=2,keepdims=True);nn=np.where(l>.1,nn/np.maximum(l,1e-3),[0,0,1.]);nn=np.where(a[...,None]>.05,nn,[0,0,1.]);nn=nn*[.8,.8,1];nn/=np.linalg.norm(nn,axis=2,keepdims=True)
    print(n,'cover',round(float((a>.5).mean()),2),'mean',(np.clip(rgb.sum((0,1))/a.sum()*gain,0,1)**(1/2.2)*255).round());return np.dstack([np.clip(c,0,1)**(1/2.2)*255,a2*255]),(nn+1)*127.5
def sheet(name,cells):
    C=[cell(*c) for c in cells];g=lambda i:np.vstack([np.hstack([C[0][i],C[1][i]]),np.hstack([C[2][i],C[3][i]])]);c=np.clip(g(0),0,255).astype(np.uint8)
    cv2.imwrite(T+name+'.webp',c[:,:,[2,1,0,3]],[cv2.IMWRITE_WEBP_QUALITY,90]);cv2.imwrite(T+name+'-normal.jpg',np.clip(g(1),0,255).astype(np.uint8)[:,:,::-1],[1,88])
    bg=np.full((1024,1024,3),110,np.float32);al=c[...,3:]/255.;return bg*(1-al)+c[...,:3]*al
a=sheet('b14-flowers',[('flower_white',38,1.5),('flower_pink',38,1.5),('flower_pale',38,1.5),('flower_green',38,1.9)])
b=sheet('b14-leaves',[('shoot0',8,1.5,1.5),('shoot1',8,1.5,1.5),('clump',6,1.4,1.7),('clump',6,1.4,1.7)])
cv2.imwrite('/home/claude/work/b2.jpg',np.hstack([a,b]).astype(np.uint8)[:,:,::-1])
