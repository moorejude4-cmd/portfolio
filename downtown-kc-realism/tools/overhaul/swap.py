from kc import *
import cv2,numpy as np
g=Game(mode='webgpu',phone=True,size=(240,400),log=False,q='&diag=1')
mem=lambda n:print(n,g.pg.evaluate("(()=>{const r=__kcDiag.report();return JSON.stringify([__kcDiag.memory(),r.startup.graphicsMemoryPeakMB,r.lastVisitEndedEarly])})()"),flush=True)
hide="()=>{__d.scene.traverse(o=>{if(/guest|moving|Moving|Traffic|Streetcar/i.test(o.name))o.visible=false;});}"
g.pg.evaluate(hide)
def stay(p,y,n,s):
    g.pg.evaluate(f'__d.put({p[0]},{p[1]});__d.go({y},.05)');t=time.time()
    while time.time()-t<s:g.pg.evaluate('async()=>{__step();await __gpuDevice.queue.onSubmittedWorkDone()}')
    g.grab(f'gal/swap_{n}.png');mem(n)
B=(-60,60);C=(-93,-20)
stay(B,1.57,'block1',12);stay(C,3.14,'city1',12);stay(B,1.57,'block2',2);stay(B,1.57,'block3',8);stay(C,3.14,'city2',2);stay(B,1.57,'block4',9)
print('errors',[e[:200] for e in g.errors if '404' not in e][:5]);g.close()
for a,b in(('block1','block2'),('block1','block4'),('city1','city2')):
    A,Bb=[cv2.imread(f'gal/swap_{n}.png').astype(int) for n in(a,b)];d=np.abs(A-Bb).max(2);print(a,b,'mean',round(float(d.mean()),2),'>40',round(100*float((d>40).mean()),2),'%')
