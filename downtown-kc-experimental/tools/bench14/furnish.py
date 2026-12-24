"""Big-leaf, planter, bark and mulch textures for 14th Street. CC0 scans: Calathea Orbifolia 01, Japanese Hackberry Bark, Wood Chips."""
from tiles import *
P2='/home/claude/work/ph/'
# one scanned leaf, stripes softened toward the elephant ears in 160914405983535, plus a strip for stalks
d=cv2.imread(P2+'calathea_orbifolia_01/textures/calathea_orbifolia_01_diff_1k.jpg')[:,:,::-1].astype(np.float32);n=cv2.imread(P2+'calathea_orbifolia_01/textures/calathea_orbifolia_01_nor_gl_1k.jpg')[:,:,::-1].astype(np.float32)
x0,y0,x1,y1=40,18,424,424;c=cv2.resize(d[y0:y1,x0:x1],(480,512),interpolation=cv2.INTER_CUBIC);c=lin(np.clip(c,0,255));L=c.mean(2,keepdims=True);Lb=cv2.GaussianBlur(L[...,0],(0,0),26)[...,None]
L2=Lb.mean()*(L/Lb)**.55*(Lb/Lb.mean())**.4;c=L2/Lb.mean()*lin([116,146,62])*(.7+.3*(c/L)/np.median(c/L,(0,1)))
yy,xx=np.mgrid[0:512,0:480].astype(np.float32);rib=np.exp(-((xx-240)/5.5)**2)*np.clip(1.1-yy*0/512,0,1);c=c*(1-.5*rib[...,None])+lin([182,196,120])*.5*rib[...,None]
s=np.ones((512,32,3),np.float32)*lin([128,150,78])*np.exp(.15*noise((512,32),40,3,.6,3))[...,None];o=np.hstack([c,s]);save('b14-ear',enc(o),90)
m=cv2.resize(n[y0:y1,x0:x1],(480,512),interpolation=cv2.INTER_AREA);save('b14-ear-normal',np.hstack([m,np.ones((512,32,3),np.float32)*[127.5,127.5,255]]),88)
# planter: pale brushed metal with pressed wave lines, 2.4 x .6 m, 210787554189247 and 160914405983535
Wp,Hp=1024,256;yy,xx=np.mgrid[0:Hp,0:Wp].astype(np.float32);X=xx/Wp*2.4;Y=yy/Hp*.6;h=np.zeros((Hp,Wp),np.float32);r=np.random.default_rng(77)
for cx,cy,a,b in((.32,.72,.05,.62),(1.55,.74,.05,.60)):
    R_=np.hypot(X-cx,(Y-cy)*1.0);w=np.clip((R_-a)/.03,0,1)*np.clip((b-R_)/.03,0,1)*np.clip((.30-np.abs(X-cx))/.05,0,1)*np.clip((Y-.05)/.02,0,1)*np.clip((.55-Y)/.02,0,1);h=np.maximum(h,w*np.clip(np.sin(R_*2*np.pi/.045)*1.6,-1,1)*.5+w*.5)
g1=noise((Hp,Wp),170,4,.6,5);g2=noise((Hp,Wp),30,4,.65,6);run=cv2.resize(r.standard_normal((3,220)).astype(np.float32),(Wp,Hp),interpolation=cv2.INTER_CUBIC);run=np.clip(run-.4,0,2)*(1-Y/.6*.55)
c=lin([190,186,172])*np.exp(.05*g1+.05*g2)[...,None]*(1-.10*run)[...,None];c=c*(1-.38*np.clip((Y-.47)/.13+.15*g1,0,1)**1.5)[...,None];c*=(1-.20*np.clip(1-h*2,0,1)*(cv2.GaussianBlur(h,(0,0),4)>.15))[...,None]
save('b14-planter',enc(c),90);nn=normal(cv2.GaussianBlur(h,(0,0),1.1)*.0032,2.4/Wp);save('b14-planter-normal',(nn+1)*127.5,90)
for a,t,k in(('japanese_hackberry_bark','b14-bark',512),('wood_chips','b14-mulch',512)):
    q=lin(ph(a,'Diffuse',k));q=even(q,60,.6);q=q*(.9 if 'bark' in a else .42);save(t,enc(q),86)
    save(t+'-normal',ph(a,'nor_gl',k),84)
