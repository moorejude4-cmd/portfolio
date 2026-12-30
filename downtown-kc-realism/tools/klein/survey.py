"""Settings for any storefront, from the geometry alone: no names of walls, no settings by hand.
python survey.py GAME_DIR NAME ID WORK      reads WORK/survey.(bin|json) (and WORK/base.json for texture colours if it is there)
Writes buildings/ID.json, and buildings/ID-left.json / ID-right.json for a long wall around a corner: a corner wall is simply another front, seen in a frame turned by 90 degrees."""
import sys,os,json,re,numpy as np
import geometry as G
from new import place,frame
import names
PLANT=names.PLANT;NOT='|'.join([PLANT,names.GROUND,names.SIGN,names.LIGHT,names.W('cars?','sky'),'glass|panorama|canopy|awning|rod$|soffit'])
def turn(F,s):a,b=F;return [[-q for q in b],list(a)] if s<0 else [list(b),[-q for q in a]] # so that v points into the side wall
def look(P,K,I,A,N,F,uc,vc,reach=11.,lim=(-1e9,1e9)):
    """The wall a passer-by sees around (uc,vc): which part, where its plane is, how far it runs, how high."""
    c=K.mean(1);no=np.array([bool(re.search(NOT,p['name'],re.I)) or p['metal']>.8 or p['clear'] for p in P]);R=reach+14;m=(np.abs(c[:,0]-uc)<R)&(c[:,2]>vc-4.5)&(c[:,2]<vc+4.5)&(c[:,1]>.5)&(c[:,1]<16)&(N[:,2]<-.6)
    plant=np.array([bool(re.search(PLANT,p['name'],re.I)) for p in P]);q=10;W,H=int(2*R*q),16*q;S=np.stack([(K[...,0]-uc+R)*q,(16-K[...,1])*q,K[...,2]],-1).copy();S[~m|plant[I]]=np.nan;z,t=G.raster(S,W,H,vc-4.5);part=np.where(t>=0,I[t],-1)
    near=part[:,int((R-7)*q):int((R+7)*q)];cnt=np.bincount(near[near>=0],minlength=len(P))*(~no);
    if cnt.max()<300:return None
    wall=int(cnt.argmax());X=np.arange(W);on=part==wall;V=np.array([np.median(z[on[:,x],x]) if on[:,x].sum()>6 else np.nan for x in X]);i0=int(R*q);k=np.where(np.isfinite(V))[0];i0=int(k[np.abs(k-i0).argmin()]);ends=[];why=[]
    for s in(-1,1):
        i=i0;last=V[i0];gap=0;e=i0;w='open end'
        while 0<=i+s<W:
            i+=s
            if not np.isfinite(V[i]):
                gap+=1
                if gap>8:w='wall ends';break
                continue
            if abs(V[i]-last)>.35:w='wall turns';break
            last=V[i];gap=0;e=i
            if abs(i-i0)>=reach*q or not lim[0]<(i/q-R+uc)<lim[1]:w='reach';break
        if w=='reach': # stop in the middle of a pier, not in a window
            solid=on[:, :].sum(0);lo,hi=sorted((e,e-s*4*q));lo=max(lo,0);seg=solid[lo:hi+1];best=np.where(seg>=seg.max()*.97)[0];e=lo+int(best[len(best)//2])
        ends.append(e);why.append(w)
    a,b=ends;f=float(np.nanmedian(V[a:b+1]));tops=[np.where(on[:,x])[0].min() for x in range(a,b+1) if on[:,x].any()];top=16-np.percentile(tops,20)/q
    cap=(z>f-1.7)&(z<f+.4)&(part>=0);cap=[np.where(cap[:,x])[0].min() for x in range(a,b+1) if cap[:,x].any()];top=max(top,min(16-float(np.median(cap))/q,top+1.5)) # with the coping or cornice that sits on it
    s0,s1=a/q-R+uc,(b+1)/q-R+uc;e=K[(I==wall)&(np.abs(c[:,2]-f)<.6)&(np.abs(N[:,2])>.6)][...,0].ravel() # the wall's own corners, to the centimetre
    if len(e):
        if why[0]!='reach' and (np.abs(e-s0)<.35).any():s0=float(e[np.abs(e-s0)<.35].min())
        if why[1]!='reach' and (np.abs(e-s1)<.35).any():s1=float(e[np.abs(e-s1)<.35].max())
    return dict(wall=wall,span=[round(s0,2),round(s1,2)],front=round(f,2),top=round(float(top),2),why=why,part=part[:,a:b+1],z=z[:,a:b+1])
def words(P,i,C,I,A,colors): # what the wall is made of, for Klein: from the colour it has in the game
    p=P[i];m=I==i;c=np.average(C[m],axis=0,weights=A[m]+1e-9)*np.array(p['color'])*np.array((colors.get(p['map']) if p.get('map') else colors.get(p['name']+'|'+p['mat']) if 'map' not in p else None) or ([.42,.2,.14] if 'brick' in p['key'].lower() else [1,1,1]))
    r,g,b=c;v=max(c);l=float(c@[.2126,.7152,.0722]);sat=1-min(c)/max(v,1e-6);stone=re.search('stone|panel|concrete',p['key'],re.I)
    hue='yellow tan' if g/r>.72 and sat>.3 else ('dark red' if l<.11 else 'old red') if sat>.35 else 'grey' if l<.35 else 'pale';kind='limestone' if stone else 'brick' if sat>.25 or 'brick' in p['key'].lower() else 'masonry';return hue,kind
def describe(id,name,sign,F,P,K,N,A,I,C,colors,w,uc): # everything the later steps need to know about a wall whose place and size are known
    u0,u1=w['span'];f=w['front'];c=K.mean(1);hue,kind=words(P,w['wall'],C,I,A,colors);aw=np.array([bool(re.search('cloth|awning',p['name'],re.I)) for p in P])[I]&(c[:,0]>u0)&(c[:,0]<u1)&(np.abs(c[:,2]-f)<2.5);canopy=(c[:,0]>u0)&(c[:,0]<u1)&(np.abs(N[:,1])>.8)&(c[:,2]<f-1.7)&(c[:,2]>f-3.4)&(c[:,1]>2.8)&(c[:,1]<6);has=(['black cloth awnings'] if A[aw].sum()>4 else [])+(['a flat dark canopy over the sidewalk'] if A[canopy].sum()>6 else [])
    plant=np.array([bool(re.search('planter',p['name'],re.I)) for p in P])[I]&(c[:,0]>u0)&(c[:,0]<u1)&(c[:,2]>f-9.5)&(c[:,2]<f-3);opp=(N[:,2]>.8)&(c[:,2]<f-12)&(c[:,0]>u0-10)&(c[:,0]<u1+10)&(c[:,1]>2);far=float(np.percentile(c[opp,2],90)) if opp.sum()>50 else f-25;top=min(w['top'],14.)
    B=dict(id=id,name=name,kind=f"{hue} {kind} {'two story ' if top>6 else ''}building"+(' with '+' and '.join(has) if has else ''),sign=sign,frame=F,span=[u0,u1],height=[-.1,round(top+.15,2)],front=f,slab=[-1.7,.38],seed=11,wall=P[w['wall']]['key'],
        look=f"Real {hue} {kind}{' wall with individually varied bricks, clearly visible mortar joints' if kind=='brick' else ' with fine joints'}, slight soot and water stains under the sills, {'real black cloth awnings, ' if A[aw].sum()>4 else ''}real dark painted metal with dust and small scuffs, real window glass with soft reflections of trees and sky.",
        street=dict(far=round(far,1),top=24,floor=.05,split=round(top*.5,1),near=round(float(np.median(c[plant,2])) if plant.any() else f-8,1)),shop=round(min(max(uc,u0+1),u1-1),2),ends=w['why'])
    # stone bands, beams and brick that cross in front of a recessed wall are architecture: they stay in the photographs
    kp=[]
    for i,p in enumerate(P):
        if re.search(NOT+'|'+names.STREET+'|seat wall|railing',p['name'],re.I) or p['metal']>.8 or p['clear']:continue
        m=(I==i)&(c[:,0]>u0)&(c[:,0]<u1)&(c[:,2]>f-4.2)&(c[:,2]<f-1.6)&(c[:,1]>1.2)&(c[:,1]<w['top'])
        if A[m].sum()>2 and np.ptp(K[m][...,0])>.6*(u1-u0):kp.append(p['name'])
    if kp:B['keep']='^('+'|'.join(re.escape(n) for n in sorted(set(kp)))+')$'
    return B
def main(game,name,id,W):
    F,uc,vc,b=frame(game,name);H0=os.path.dirname(os.path.abspath(__file__));P,Q,K,C,I=G.load(W+'/survey',F);N,A=G.normals(K);J=json.load(open(game+'/assets/businesses.json'))['placed'];colors={}
    for f in('base.json','survey_out.json'):
        if os.path.exists(W+'/'+f):colors.update(json.load(open(W+'/'+f)).get('colors') or {})
    o={}
    n0=np.array(b['bay']['normal']);R=np.array([r[:2] for r in F]);lim=[-1e9,1e9]
    for q in J: # half way to the next shop on the same front
        if q['name']==name or np.dot(q['bay']['normal'],n0)<.95:continue
        d=R@(np.array(q['bay']['center'])-np.array(b['bay']['center']))
        if abs(d[1])<5 and abs(d[0])<45:
            x=uc+d[0]/2
            if d[0]>0:lim[1]=min(lim[1],x)
            else:lim[0]=max(lim[0],x)
    def write(id,F,K,N,uc,vc,sign,lim,reach):
        w=look(P,K,I,A,N,F,uc,vc,reach,lim)
        if not w:print(id,'no wall found');return None
        B=describe(id,name,sign,F,P,K,N,A,I,C,colors,w,uc)
        json.dump(B,open(f'{H0}/buildings/{id}.json','w'),indent=1);o[id]={k:B[k] for k in B if k in('keep','kind','span','height','front','ends','wall')};return B
    B=write(id,F,K,N,uc,vc,name.upper(),lim,18.)
    if not B:raise SystemExit('no wall at '+name)
    c=K.mean(1);hi=B['front'];sides=[B]
    own=np.array([re.search(r'\b'+re.escape(name.split()[0].upper())+r'\b',p['name']) is not None for p in P])
    for s,e,far in((-1,B['span'][0],lim[0]),(1,B['span'][1],lim[1])): # the shop can go on past a step in the wall, up to half way to the next one
        if B['ends'][s>0]!='reach' and 7<abs(far-e)<60:
            x=e+s*min(abs(far-e)/2,7.);X=write(f"{id}-{'wing-left' if s<0 else 'wing'}",F,K,N,x,hi-1.5,'',(min(e,far),max(e,far)),11.)
            if X and (X['span'][1]-X['span'][0]<5 or X['span'][0]<e-.5 and s>0 or X['span'][1]>e+.5 and s<0):os.remove(f"{H0}/buildings/{X['id']}.json");o.pop(X['id'])
            elif X and not (own[I]&(c[:,0]>X['span'][0])&(c[:,0]<X['span'][1])&(np.abs(c[:,2]-X['front'])<3)).any():os.remove(f"{H0}/buildings/{X['id']}.json");o.pop(X['id']) # without the shop's own sign it is somebody else's
    for D in sides:
     hi=D['front']
     for s,e,tag in((-1,D['span'][0],'left'),(1,D['span'][1],'right')): # does a long wall go back from this corner?
        q=(N[:,0]*s>.85)&(np.abs(c[:,0]-e)<1.6)&(c[:,2]>hi-.5)&(c[:,2]<hi+44)&(c[:,1]>.6)&(c[:,1]<D['height'][1]);
        if A[q].sum()<25 or np.ptp(c[q,2])<6:continue
        F2=turn(F,s);K2=np.stack([-K[...,2],K[...,1],K[...,0]],-1) if s<0 else np.stack([K[...,2],K[...,1],-K[...,0]],-1);N2,_=G.normals(K2);end=1e9 # all of it: a wall that is painted half way shows where the paint stops
        mid=float(np.clip(min(np.ptp(c[q,2]),end-hi)/2,2,13));v=hi+mid;write(f"{D['id']}-{tag}",F2,K2,N2,-v if s<0 else v,e if s<0 else -e,'',(-end,1e9) if s<0 else (-1e9,end),mid+1.5)
    print(json.dumps(o,indent=0))
if __name__=='__main__':main(*sys.argv[1:5])
