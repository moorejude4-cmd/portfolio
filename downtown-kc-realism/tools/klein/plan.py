"""Works out every camera for a building from its settings file. Nothing here is specific to one building."""
import json,math,os,sys,names
HIDE='canopy|- rod|- soffit$|Seat wall|awning|Street tree';SKIP=f"raised_type|{names.SIGN}|handle|(?-i:Dining)|interior|display back|Opal lamp|{names.PLANT}|{names.W('bulbs?','tables?','chairs?','umbrellas?')}"
TIMES=['day','overcast','golden','blue','night'];AZ=[-58,0,58]
def load(p):
    B=json.load(open(p));B.setdefault('hide',HIDE);B.setdefault('skip',SKIP);B.setdefault('slab',[-1.7,1.6]);u0,u1=B['span'];f=B['front'];L=u1-u0;have=[v['id'] for v in B.get('views',[])]
    if os.environ.get('KC_FRESH'): # a run that makes everything new: pictures kept from an earlier run are not used, their cameras are
        B['views']=[{k:x for k,x in v.items() if k not in('keep','view','cover')}|({'first':True} if v.get('keep') else {}) for v in B.get('views',[])]
    V=list(B.get('views',[]));y=min(3.6,B['height'][1]*.36)
    if not V: # wide views, square on, about one per 11 m, then one from each end
        n=max(1,round(L/11));
        for i in range(n):c=u0+(i+.5)*L/n;V.append(dict(id=f'c{i}' if n>1 else 'c',eye=[c,f-14.3,y],look=[c,f,B['height'][1]*.42],fov=50))
        B['anchor']=V[len(V)//2]['id'];V+=[dict(id='l',eye=[u0+L*.1,f-9.6,y],look=[u0+L*.5,f,4.2],fov=50),dict(id='r',eye=[u1-L*.1,f-9.6,y],look=[u1-L*.5,f,4.2],fov=50)]
    for v in V:v['first']=True # Klein paints these from the game picture; every other view continues their paint
    seen=[v['look'][0] for v in V if v['id'].startswith('c')]
    for i,s in enumerate([u0,u1]): # each end of the front, if no square view reaches it
        if all(abs(s-c)>8.7 for c in seen):V.append(dict(id=f'e{i}',eye=[s+(4.5 if i==0 else -4.0),f-13.4,y],look=[s+(5.0 if i==0 else -4.5),f,4.4],fov=50))
    n=max(1,round(L/8.5)) # street level, close, where the player walks
    for i in range(n):c=u0+(i+.5)*L/n;V.append(dict(id=f's{i}',eye=[c,f-8.6,2.3],look=[c,f,2.5],fov=46))
    B['views']=V
    if not B.get('walk'): # three standing places on the pavement: looking along the front from each end, and straight at the shop
        s=B.get('shop',(u0+u1)/2);g=lambda d,k:round(max(f-d,B['street'].get('near',f-20)+k),2) # clear of the planters
        B['walk']=[dict(id='east',at=[u0+1.4,g(5.9,2.4)],yaw=yaw(B,.97,.21)),dict(id='front',at=[s+.2,g(4.9,1.9)],yaw=yaw(B,0,1),pitch=.02),dict(id='west',at=[min(u1-1.4,s+6),g(3.9,2.2)],yaw=yaw(B,-.98,.23))]+([dict(id='corner',at=[u0-6.5,f-2.2],yaw=yaw(B,.88,.48),pitch=.02)] if B.get('deep',-1e9)>f+4 else []);B.setdefault('run',yaw(B,.997,.08))
    return B
def yaw(B,du,dv): # a direction in the building's frame as the game's own view angle
    a,b=B['frame'];x=a[0]*du+b[0]*dv;z=a[1]*du+b[1]*dv;return round(math.atan2(x,-z)%(2*math.pi),3)
def unseen(B): # check cameras that Klein never saw: along the wall from both ends, up close from below, high across the street
    u0,u1=B['span'];f=B['front'];L=u1-u0;c=(u0+u1)/2
    return [dict(id='x0',eye=[u0+1.5,f-2.6,1.7],look=[c,f,2.6],fov=60),dict(id='x1',eye=[u1-1.0,f-2.9,1.7],look=[c,f,2.4],fov=60),dict(id='x2',eye=[c-2,f-3.4,1.5],look=[c+1.5,f,3.6],fov=62),dict(id='x3',eye=[u0+L*.3,f-11,7.5],look=[c+2,f,3.5],fov=55),dict(id='x4',eye=[u1+4.5,f-6,1.7],look=[u1-3,f,3.0],fov=58)]
def side_views(B,sides): # one for every large face that turns away from the street
    def deep(i,s): # a whole wall around the corner: square on, far enough back to see all of it
        L=(s['v1']-s['v0']);k=s.get('lean',0);v=(s['v0']+s['v1'])/2;u=s['at']+k*L/2;n=(1+k*k)**.5;d=max(L*.86,(s['y1']-s['y0'])*1.02);return dict(id=f'f{i}',eye=[u+s['sign']/n*d,v-s['sign']*k/n*d-1.2,4.2],look=[u,v,4.8],fov=58)
    def small(i,s): # step: how much closer the camera has to stand where the street is tight
        k=s.get('step',1);h=s['y1']-s['y0'];u=s['at']+s.get('lean',0)*(s['v1']-s['v0'])/2;v=(s['v0']+s['v1'])/2;fov=46 if h<6 else 58
        return dict(id=f'f{i}',eye=[u+s['sign']*max(4.6,h*.62)*k,v-max(4.4,h*.55)*k,min(3.4,(s['y0']+s['y1'])/2+.2)],look=[u+s['sign']*.2,v,(s['y0']+s['y1'])/2],fov=fov if k==1 else round(2*math.degrees(math.atan(math.tan(math.radians(fov/2))/k)),1))
    return [deep(i,s) if s['v1']-s['v0']>4 else small(i,s) for i,s in enumerate(sides)]
def mirrors(B):
    u=sum(B['span'])/2;v=B['front']-2.0;o=[]
    for r,(y,p) in enumerate([(2.0,7),(7.4,25)]):
        if str(r) in B.get('mirror',{}):u,v,y=B['mirror'][str(r)] # place.py looked for a free spot
        else:u=sum(B['span'])/2;v=B['front']-2.0
        for i,a in enumerate(AZ):d=[math.sin(math.radians(a))*math.cos(math.radians(p)),-math.cos(math.radians(a))*math.cos(math.radians(p)),math.sin(math.radians(p))];o.append(dict(id=f'm{r}{i}',row=r,az=a,eye=[u,v,y],look=[u+d[0]*10,v+d[1]*10,y+d[2]*10],fov=62))
    return o
def shot(v,folder,tag='',**k):return dict(do='shot',id=v['id'],file=f"{folder}/{tag}{v['id']}.png",eye=v['eye'],look=v['look'],fov=v['fov'],**k)
def zones(B):
    u0,u1=B['span'];f=B['front'];return dict(clear=dict(more=[[u0-15,u0-.7,f+.2,B['deep']+2]] if B.get('deep',-1e9)>f+4 else [],u0=u0-16,u1=u1+16,v0=f-22,v1=f-1.75,y1=14,s0=f+B['slab'][0],s1=f+B['slab'][1],su0=u0-1,su1=u1+1),export=dict(u0=u0-14,u1=u1+14,v0=f-16,v1=max(f+14,B.get('deep',-1e9)+1)))
