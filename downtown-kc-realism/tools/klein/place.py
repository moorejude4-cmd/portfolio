"""Finds where the reflection cameras can stand. Two heights in front of the building; the spot with the least right in front of the lens wins.
python place.py BUILDING.json WORK   reads WORK/survey or WORK/geo, writes "mirror" into the settings and WORK/place.json (which heights moved)"""
import sys,os,json,numpy as np
import geometry as G
def main(bp,W):
    B=json.load(open(bp));P,Q,K,C,I=G.load(W+('/survey' if os.path.exists(W+'/survey.bin') else '/geo'),B['frame']);N,A=G.normals(K);c=K.mean(1);u0,u1=B['span'];f=B['front'];L=u1-u0;out={};rep={};moved=[]
    m=(c[:,1]>.35)&(c[:,2]<f-.5)&(c[:,2]>f-12)&(c[:,0]>u0-8)&(c[:,0]<u1+8);c,N,A=c[m],N[m],A[m]
    def near(e): # how much of the view (steradians) is taken by things closer than 6 m, the closest count most
        d=c-e;r=np.linalg.norm(d,axis=1);k=(r<6)&(d[:,2]<-.1);r=np.maximum(r[k],.35);return float((A[k]*np.abs((N[k]*d[k]).sum(1))/r**3*np.clip((6-r)/4,0,1)).sum())
    for r,ys in((0,(2.0,1.7,2.4)),(1,(7.4,6.6,8.2))):
        old=B.get('mirror',{}).get(str(r)) or [(u0+u1)/2,f-2.0,ys[0]];S=[]
        for u in np.linspace(u0+.15*L,u1-.15*L,7):
            for v in(f-2.0,f-1.4,f-2.8,f-3.6):
                for y in ys:e=np.array([u,y,v]);S.append((near(e)+.03*abs(u-(u0+u1)/2)/L*10+.05*(y!=ys[0]),[round(float(u),2),round(float(v),2),y]))
        was=near(np.array([old[0],old[2],old[1]]));best=min(S,key=lambda q:q[0])
        if was>.5 and best[0]<was*.6:out[str(r)]=best[1];moved.append(r)
        else:out[str(r)]=[round(float(x),2) for x in old]
        rep[r]=dict(old=old,blocked_old=round(was,2),chosen=out[str(r)],blocked=round(near(np.array([out[str(r)][0],out[str(r)][2],out[str(r)][1]])),2))
    B['mirror']=out;json.dump(B,open(bp,'w'),indent=1);json.dump(dict(moved=moved,rows=rep),open(W+'/place.json','w'),indent=1);print(json.dumps(rep))
main(*sys.argv[1:3])
