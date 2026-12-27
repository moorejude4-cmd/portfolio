"""Phone-size copies of the block's pictures, so a phone never decodes the desktop ones."""
import cv2,os,glob
from common import *
T=ROOT+'/assets/textures/';os.makedirs(T+'phone',exist_ok=True)
SIZE={'ground':(1536,576),'light-ground':(1152,432),'light-walls':(512,512),'paver':(512,512),'brick':(512,512),'grain':(512,512),'stone':(384,384),'curb':(1024,32),'iron':(256,256),'planter':(384,96),'ear':(256,256),'flowers':(512,512),'leaves':(512,512),'mulch':(256,256),'bark':(256,256),'wall':(256,256)}
n=0
for f in sorted(glob.glob(T+'b14-*')):
    b=os.path.basename(f);k=b[4:].rsplit('.',1)[0];m=cv2.imread(f,cv2.IMREAD_UNCHANGED);h,w=m.shape[:2]
    if k.startswith('bounce'):s=(w,h) if 'ground' in k else (128,128)
    elif k in SIZE:s=SIZE[k]
    else:s=(min(256,w),min(256,h)) if 'planter' not in k else (256,64)
    o=cv2.resize(m,s,interpolation=cv2.INTER_AREA);x=b.rsplit('.',1)[1]
    cv2.imwrite(T+'phone/'+b,o,[1,86,cv2.IMWRITE_JPEG_SAMPLING_FACTOR,cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444] if x=='jpg' else [cv2.IMWRITE_WEBP_QUALITY,88] if x=='webp' else [16,9]);n+=os.path.getsize(T+'phone/'+b)
print('phone set',round(n/1e6,2),'MB; desktop set',round(sum(os.path.getsize(f) for f in glob.glob(T+'b14-*'))/1e6,2),'MB')
