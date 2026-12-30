"""Repairs only the spots of a Klein picture that the check marked, and leaves the rest as it is.
python mend.py BUILDING.json WORK lay n1,n2   lays the game's own picture into the marked spots, for Klein to continue the photograph there: WORK/mend/<id>.png
python mend.py BUILDING.json WORK join n1,n2  puts the new spots into the old picture, soft edges, same brightness. The old picture is kept as klein/<id>.before.png
python mend.py BUILDING.json WORK stale       pictures whose photograph has changed since Klein painted it (a shadow gone, something moved away): moved to klein/old, listed in WORK/stale.json"""
import sys,os,json,shutil,cv2,numpy as np
rd=lambda f:cv2.resize(cv2.imread(f),(1344,896)).astype(np.float32)
def main(bp,W,do,ids=''):
    ids=[n for n in ids.split(',') if n];os.makedirs(W+'/mend',exist_ok=True)
    if do=='stale':
        B=json.load(open(bp));o={};old=[]
        for f in sorted(os.listdir(W+'/klein')) if os.path.isdir(W+'/klein') else []:
            n=f[:-4]
            if f.startswith('m_') or not f.endswith('.png') or '.' in n:continue
            a,b=W+f'/base_used/{f}',W+f'/base/{f}'
            if not os.path.exists(b):continue
            if not os.path.exists(a):old.append(n);continue
            p,q=[cv2.GaussianBlur(rd(x).mean(-1),(0,0),6) for x in(a,b)];r=np.log((p+12)/(q+12));r-=np.median(r);k=np.zeros(r.shape,bool);k[90:-60,90:-90]=1;o[n]=round(float((np.abs(r)[k]>.28).mean()),4)
            if o[n]>.03:old.append(n)
        os.makedirs(W+'/klein/old',exist_ok=True)
        for n in old:shutil.move(f'{W}/klein/{n}.png',f'{W}/klein/old/{n}.png')
        json.dump(dict(changed=o,stale=old),open(W+'/stale.json','w'));print('changed share',o,'stale',old);return
    for n in ids:
        k=rd(f'{W}/klein/{n}.png');g=rd(f'{W}/base/{n}.png');m=cv2.resize(cv2.imread(f'{W}/mask/{n}.png',0),(1344,896))>127;s=cv2.GaussianBlur(m.astype(np.float32),(0,0),5)[...,None]
        if do=='lay':cv2.imwrite(f'{W}/mend/{n}.png',k*(1-s)+g*s)
        else:
            q=rd(f'{W}/mend/{n}.new.png');ring=(cv2.dilate(m.astype(np.uint8),np.ones((61,61)))>0)&~m
            if ring.any():q=q*np.clip(k[ring].mean(0)/np.maximum(q[ring].mean(0),1),.7,1.4)
            if not os.path.exists(f'{W}/klein/{n}.before.png'):shutil.copy(f'{W}/klein/{n}.png',f'{W}/klein/{n}.before.png')
            cv2.imwrite(f'{W}/klein/{n}.png',(k*(1-s)+q*s).clip(0,255))
main(*sys.argv[1:])
