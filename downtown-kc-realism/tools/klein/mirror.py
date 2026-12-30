"""What the glass sees. Klein's views of the street from the building, stitched into one picture per time of day: street floor on top, upstairs below."""
import sys,os,json,cv2,numpy as np
import geometry as G
from plan import load as plan,mirrors,TIMES
def put(f,im): # two neighbours may write the same file at the same time: it is whole or not there
    n=f'{f}.{os.getpid()}.webp';cv2.imwrite(n,im,[cv2.IMWRITE_WEBP_QUALITY,88]);os.replace(n,f)
def main(bp,W,out,own=None,own_bp=None): # own, own_bp: the building that wears these reflections, when a neighbour's are used
    B=plan(bp);M=mirrors(B);az=1.62;el=[-.62,1.0];PW,PH=1280,640;lift={};stat={}
    for t in TIMES:
        jf=f'{W}/m_{t}.json'
        if not os.path.exists(jf):continue
        J=json.load(open(jf));done=os.environ.get('KEEP') and os.path.exists(f'{out}/reflect-{t}.webp');S={s['id']:s for s in J['shots']};fr=J['frame'];full=[]
        if done:lift[t]=float(np.mean([S[m['id']]['lift'] for m in M]));continue # the picture is there, only the numbers are needed
        for r in(0,1):
            a,e=np.meshgrid(((np.arange(PW)+.5)/PW-.5)*2*az,el[1]-(np.arange(PH)+.5)/PH*(el[1]-el[0]));acc=np.zeros((PH,PW,3),np.float32);ww=np.zeros((PH,PW),np.float32)
            for m in M:
                if m['row']!=r:continue
                f=f'{W}/klein/m_{t}_{m["id"]}.png'
                if not os.path.exists(f):f=f'{W}/{t}/{m["id"]}.png'
                im=cv2.resize(cv2.imread(f),(1344,896)).astype(np.float32);u=m['eye'][0]+np.sin(a)*np.cos(e)*60;v=m['eye'][1]-np.cos(a)*np.cos(e)*60;y=m['eye'][2]+np.sin(e)*60
                q=G.project(G.world(u,y,v,fr),S[m['id']]['view']);x,z=q[...,0],q[...,1]
                with np.errstate(invalid='ignore'):i=(x>1)&(x<1343)&(z>1)&(z<895)
                w=np.where(i,np.clip(np.minimum(np.minimum(x,1344-x)/170,np.minimum(z,896-z)/60),0,1),0).astype(np.float32)**2;acc+=cv2.remap(im,np.where(i,x-.5,0).astype(np.float32),np.where(i,z-.5,0).astype(np.float32),1)*w[...,None];ww+=w
            g=ww>1e-4;im=np.where(g[...,None],acc/np.maximum(ww,1e-6)[...,None],0)
            for c in range(PW): # beyond what was photographed: carry the last colour on, softly
                k=np.where(g[:,c])[0]
                if len(k):im[:k[0],c]=im[k[0]:k[0]+6,c].mean(0);im[k[-1]:,c]=im[max(0,k[-1]-6):k[-1]+1,c].mean(0)
            low=int(np.median([np.where(g[:,c])[0][-1] for c in range(PW) if g[:,c].any()]));soft=cv2.GaussianBlur(im.astype(np.float32),(0,0),12);floor=cv2.GaussianBlur(im[max(0,low-40):low].mean(0,keepdims=True).astype(np.float32),(301,1),70)
            Y=np.clip((np.arange(PH)-low)/24.,0,1)[:,None,None];out_=np.where(np.arange(PH)[:,None,None]>low,soft*(1-Y)+floor*Y,soft);im=np.where(g[...,None],im,out_) # nearer than the picture reaches: the plain colour of the ground
            full.append(im)
        o=np.vstack(full).clip(0,255).astype(np.uint8);put(f'{out}/reflect-{t}.webp',o);put(f'{out}/reflect-{t}-small.webp',cv2.resize(o,(PW//8,PH//4),interpolation=cv2.INTER_AREA));lift[t]=float(np.mean([S[m['id']]['lift'] for m in M]))
    W=own or W;R=[next(m for m in M if m['row']==r) for r in(0,1)];old=json.load(open(W+'/reflect.json')) if os.path.exists(W+'/reflect.json') else {}
    k=old.get('day_lift',2.0);O={};at=lambda m:m['eye'][:2]
    if own_bp and os.path.abspath(own_bp)!=os.path.abspath(bp): # one file for both walls. The place it was seen from, in the other wall's own frame
        o_=json.load(open(own_bp));f0,f1=np.array(B['frame']),np.array(o_['frame']);at=lambda m:(f1[:,:2]@(np.linalg.inv(f0[:,:2])@(np.array(m['eye'][:2])-f0[:,2]))+f1[:,2]).tolist();O={'from':B['id']}
    json.dump(dict(**O,rows=[dict(u=round(at(m)[0],3),v=round(at(m)[1],3),y=m['eye'][2]) for m in R],az=az,el=el,base=old.get('base',[.14,.34]),day_lift=k,exposure=lift,lift={t:round(k*lift['day']/x,4) for t,x in lift.items()}),open(W+'/reflect.json','w'),indent=1);print('reflections',list(lift),'camera exposure',{t:round(x,2) for t,x in lift.items()})
main(*sys.argv[1:6])
