from kc import *
import cv2,numpy as np
d,tag=sys.argv[1:3];tm=sys.argv[3] if len(sys.argv)>3 else 'day'
g=Game(d=d,mode='webgpu',phone=True,size=(480,600),tm=tm,log=False)
# freeze everything that moves on its own so only real differences show
g.pg.evaluate("()=>{const t=1e6;performance.now=()=>t;__d.scene.traverse(o=>{if(/guest|moving|Moving|Traffic|Streetcar/i.test(o.name))o.visible=false;});}")
V=[('spawnE',None,1.5708),('spawnW',None,4.7124),('main',(-93.2,10),0),('mainS',(-93,-20),3.1416),('walnut',(-9.6,72),.4)]
for n,p,y in V:g.shot(f'gal/same_{tag}_{n}.png',y,.05,pos=p,n=5)
print(tag,'done',[e[:200] for e in g.errors if '404' not in e][:3]);g.close()
