"""python pj/shoot.py game TAG play|proj   play: three player angles. proj: three calibrated views of the Bristol wall with nothing in front of it."""
import sys;sys.path.insert(0,'/home/claude/fx')
from kc import *
import numpy as np
d,tag,what=sys.argv[1:4];q=sys.argv[4] if len(sys.argv)>4 else ''
g=Game(d=d,mode='webgpu',size=(1344,896),log=False,q=q+'&cells=off&lab='+('gtvbao' if what=='play' else 'gtvbao'))
RU,RV=g.pg.evaluate("import('./gi14.js').then(m=>[m.RU,m.RV])");inv=np.linalg.inv(np.array([RU[:2],RV[:2]]));wz=lambda u,v:[float(x) for x in inv@np.array([u-RU[2],v-RV[2]])]
g.pg.evaluate("()=>{const t=1e6;performance.now=()=>t;__d.scene.traverse(o=>{if(/guest|moving|Moving|Traffic|Streetcar on|Tram/i.test(o.name))o.visible=false;});}")
cams=[]
if 'play' in what:
    for n,u,v,y,p in(('east',-21,9.2,1.82,.03),('west',-5.2,11.2,4.52,.03),('front',-10.7,10.2,3.14,.02)):g.shot(f'pj/b/{tag}_{n}.png',y,p,pos=wz(u,v),n=2);print(n,flush=True)
if 'proj' in what:
    names=g.pg.evaluate("""()=>{const L=[];__d.scene.traverse(o=>{if(!o.isMesh)return;const n=o.name;if(o.isSkinnedMesh||/avaturn|canopy|- rod|soffit$|tree|planter|leaf|leaves|plant|flower|Trailing|Parked|car |lamp post|pole|banner|litter|fallen|Contact|basket|curb wall rail|festoon|catenary|bulb|Seat wall/i.test(n)){o.layers.disableAll();o.layers.mask=0;L.push(n);}});return L}""");print(len(names),'hidden',sorted(set(names))[:60])
    for n,u,v,tu in(('c',-10.7,0.5,-10.7),('l',-20.0,5.2,-11.8),('r',-1.6,5.2,-9.6)):
        a,b=wz(u,v),wz(tu,14.8);cam=dict(n=n,u=u,v=v,y=3.6,tu=tu,tv=14.8,ty=4.2,fov=50);cams.append(cam)
        g.shot(f'pj/b/{tag}_{n}.png',3.14,.02,free=[[a[0],3.6,a[1]],[b[0],4.2,b[1]],50],pos=wz(u,0),n=2)
        cam['view']=g.pg.evaluate('[__d.camera.matrixWorldInverse.elements,__d.camera.projectionMatrix.elements]');print(n,flush=True)
    json.dump(dict(cams=cams,RU=RU,RV=RV,site=g.pg.evaluate('__d.localCity.matrixWorld.elements')),open('pj/b/cams.json','w'))
if 'cal' in what:
    for f in(0,.15,.6):
        g.pg.evaluate("f=>import('./gpu.js').then(m=>{m.kleinTest.value=f})",f)
        for c in cams:a,b=wz(c['u'],c['v']),wz(c['tu'],14.8);g.shot(f"pj/b/cal{f}_{c['n']}.png",3.14,.02,free=[[a[0],3.6,a[1]],[b[0],4.2,b[1]],50],pos=wz(c['u'],0),n=1)
print('maxTex',g.pg.evaluate('window.__maxTex'),'klein',g.pg.evaluate("import('./klein14.js').then(m=>[!!m.klein.map,m.klein.surfaces])"));print('errors',[e[:140] for e in g.errors if '404' not in e and 'accounts' not in e][:3]);g.close()
