"""Eight FLUX surfaces packed into two small pictures: only fine wear is kept, broad reflections of the photo are removed."""
from mats import *
def sw(f,k=1.,s=20):
    a=cv2.resize(tile(f),(512,512),interpolation=cv2.INTER_AREA);l=np.log(lin(a).mean(2)+.01);l=l-wblur(l,s);z=l/l.std();z=np.sign(z)*np.minimum(np.abs(z),4.5);return np.clip(127.5+z*k*24,4,251)
A=[sw('steel_green2_5'),sw('steel_black2_5'),sw('aluminum2_9'),sw('soffit2_5')];B=[sw('rubber2_9'),sw('carpaint2_5'),sw('fabric_3',1.3),sw('grime_3',1.,120)]
for n,q in(('fx-metal',A),('fx-cloth',B)):
    im=np.dstack([q[2],q[1],q[0],q[3]]).round().astype(np.uint8)
    for p in(D,D+'phone/'):cv2.imwrite(p+n+'.png',im if p==D else cv2.resize(im,(256,256),interpolation=3),[16,9])
