"""Turns the raw bakes into the game's light sheets."""
import numpy as np,cv2
from common import *
D='/home/claude/work/bake/';T=ROOT+'/assets/textures/'
def load(n):return np.load(D+n+'.npy').astype(np.float32)
def fill(a,w):   # spread values into empty texels so filtering never picks up black
    for k in(3,9,31,91):
        b=cv2.GaussianBlur(a*w[...,None],(0,0),k);s=cv2.GaussianBlur(w,(0,0),k);f=np.clip(s*40,0,1)*(1-w);a=a+(b/np.maximum(s,1e-5)[...,None]-a)*f[...,None];w=np.maximum(w,(s>.02).astype(np.float32)*.999)
    return a
for nm,sund in(('ground',(.742,.273)),('walls',None)):
    ao=load(nm+'_ao');A=ao[...,0];w=((ao[...,3]>.5)&(A>.03)).astype(np.float32)   # texels hidden under other things take their neighbor's light
    A=cv2.bilateralFilter(A,7,.10,2.2)
    sd=load(nm+'_sun_day')[...,0];sg=load(nm+'_sun_golden')[...,0]
    if sund:sd,sg=sd/sund[0],sg/sund[1]
    else:   # divide each chart by its own full-sun value: visibility only
        k=np.ones((9,9));sd,sg=[np.clip(s/np.maximum(cv2.dilate(cv2.medianBlur(s,3),np.ones((41,41))),.08),0,1)*(cv2.dilate(s,np.ones((41,41)))>.06) for s in(sd,sg)]
    o=np.stack([A,np.clip(sd,0,1),np.clip(sg,0,1)],2);o=fill(o,w)
    cv2.imwrite(f'{T}b14-light-{nm}.jpg',np.clip(o*255,0,255).astype(np.uint8)[:,:,::-1],[1,88,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444])
    wb=cv2.resize(w,(w.shape[1]//4,w.shape[0]//4),interpolation=cv2.INTER_AREA);wb=(wb>.95).astype(np.float32)
    for t in('day','golden','overcast'):
        b=load(f'{nm}_bounce_{t}')[...,:3]*np.pi;b=np.minimum(b,np.percentile(b[wb>0],99.7));dark=cv2.resize(A,(w.shape[1]//4,w.shape[0]//4),interpolation=cv2.INTER_AREA);ww=wb*(dark>.02)
        s=1.6 if nm=='walls' else 2.;n=cv2.GaussianBlur(b*ww[...,None],(0,0),s)/np.maximum(cv2.GaussianBlur(ww,(0,0),s),1e-4)[...,None];n=n*(ww>0)[...,None];n=fill(n,ww)
        print(nm,t,'mean',n[ww>0].mean(0).round(3),'max',n.max().round(2));cv2.imwrite(f'{T}b14-bounce-{nm}-{t}.jpg',(np.clip(n/1.2,0,1)**(1/2.2)*255).astype(np.uint8)[:,:,::-1],[1,92])
