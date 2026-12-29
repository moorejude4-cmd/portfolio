"""Second round for Klein: lay the paint that already exists into each remaining view, so Klein continues one and the same building.
python carry.py BUILDING.json WORK id,id   -> WORK/carry/<id>.png and WORK/carry.json"""
import sys,os,json,cv2,numpy as np
import geometry as G
from bake import build,rd
def main(bp,W,ids):
    w=build(bp,W);todo=ids.split(',');first=[v['id'] for v in w.vlist() if v['id'] not in todo and os.path.exists(w.klein(v['id']))];K,g,_=w.collect(w.klein,first);g=(g&w.ok).astype(np.float32);S=w.shots;os.makedirs(W+'/carry',exist_ok=True);o={}
    g=cv2.erode(g,np.ones((9,9)));a=np.array(w.fr[0]);b=np.array(w.fr[1])
    for v in w.vlist():
        n=v['id']
        if n not in todo:continue
        V=np.array(S[n]['view'][0]).reshape(4,4).T;P=np.array(S[n]['view'][1]).reshape(4,4).T;zb,t=G.raster(G.project(w.Q,S[n]['view']),1344,896);X,Y=np.meshgrid(np.arange(1344)+.5,np.arange(896)+.5);z=np.where(t>=0,zb,1.)
        c=np.stack([(X/1344*2-1)/P[0,0]*z,(1-Y/896*2)/P[1,1]*z,-z],-1);p=(c-V[:3,3])@V[:3,:3];u=p[...,0]*a[0]+p[...,2]*a[1]+a[2];d=p[...,0]*b[0]+p[...,2]*b[1]+b[2];y=p[...,1];im=cv2.resize(rd(w.game(n)),(1344,896)).astype(np.float32);mask=np.zeros((896,1344),np.float32);own=np.where(t>=0,w.I[t],-1)
        for k,q in [('main',w.main)]+[('front',q) for q in w.front]+[('side',q) for q in w.side]:
            x0,y0,ww,hh=q['rect'];s=(d-q['v0'])/(q['v1']-q['v0']) if k=='side' else (u-q['u0'])/(q['u1']-q['u0']);r=(q['y1']-y)/(q['y1']-q['y0']);ins=(t>=0)&(s>0)&(s<1)&(r>0)&(r<1);s,r=(r,s) if q.get('turn') else (s,r);mx=(x0+s*ww-.5).astype(np.float32);my=(y0+r*hh-.5).astype(np.float32)
            L=lambda A,i:cv2.remap(A.astype(np.float32),np.where(ins,mx,-9).astype(np.float32),np.where(ins,my,-9).astype(np.float32),i)
            near=np.abs(L(w.pt[...,0],0)-u)<.06 if k=='side' else np.abs(L(w.pt[...,2],0)-d)<.05
            m=np.where(ins&near&(L(w.pid.astype(np.float32),0)==own),L(g,1),0);m=cv2.GaussianBlur(np.where(m>.98,1.,0).astype(np.float32),(0,0),1.2);col=np.clip(L(K,1),0,1)**(1/2.2)*255;im=im*(1-m[...,None])+col*m[...,None];mask=np.maximum(mask,m)
        cv2.imwrite(f'{W}/carry/{n}.png',cv2.cvtColor(im.clip(0,255).astype(np.uint8),cv2.COLOR_RGB2BGR));let=np.isin(own,np.where(w.sign)[0]).mean();stone=np.isin(own,[i for i,q in enumerate(w.P) if 'stone' in q['key'].lower()]).mean();o[n]=dict(covered=round(float(mask.mean()),3),sign=bool(let>.0006),stone=bool(stone>.012))
    json.dump(o,open(W+'/carry.json','w'));print(o)
main(*sys.argv[1:4])
