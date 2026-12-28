"""Works out every camera for a building from its settings file. Nothing here is specific to one building."""
import json,math,sys
TIMES=['day','overcast','golden','blue','night'];AZ=[-58,0,58]
def load(p):
    B=json.load(open(p));u0,u1=B['span'];f=B['front'];L=u1-u0;have=[v['id'] for v in B.get('views',[])]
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
    B['views']=V;return B
def unseen(B): # check cameras that Klein never saw: along the wall from both ends, up close from below, high across the street
    u0,u1=B['span'];f=B['front'];L=u1-u0;c=(u0+u1)/2
    return [dict(id='x0',eye=[u0+1.5,f-2.6,1.7],look=[c,f,2.6],fov=60),dict(id='x1',eye=[u1-1.0,f-2.9,1.7],look=[c,f,2.4],fov=60),dict(id='x2',eye=[c-2,f-3.4,1.5],look=[c+1.5,f,3.6],fov=62),dict(id='x3',eye=[u0+L*.3,f-11,7.5],look=[c+2,f,3.5],fov=55),dict(id='x4',eye=[u1+4.5,f-6,1.7],look=[u1-3,f,3.0],fov=58)]
def side_views(B,sides): # one for every large face that turns away from the street
    return [dict(id=f'f{i}',eye=[s['at']+s['sign']*max(4.6,(s['y1']-s['y0'])*.62),(s['v0']+s['v1'])/2-max(4.4,(s['y1']-s['y0'])*.55),min(3.4,(s['y0']+s['y1'])/2+.2)],look=[s['at']+s['sign']*.2,(s['v0']+s['v1'])/2,(s['y0']+s['y1'])/2],fov=46 if s['y1']-s['y0']<6 else 58) for i,s in enumerate(sides)]
def mirrors(B):
    u=sum(B['span'])/2;v=B['front']-2.0;o=[]
    for r,(y,p) in enumerate([(2.0,7),(7.4,25)]):
        for i,a in enumerate(AZ):d=[math.sin(math.radians(a))*math.cos(math.radians(p)),-math.cos(math.radians(a))*math.cos(math.radians(p)),math.sin(math.radians(p))];o.append(dict(id=f'm{r}{i}',row=r,az=a,eye=[u,v,y],look=[u+d[0]*10,v+d[1]*10,y+d[2]*10],fov=62))
    return o
def shot(v,folder,tag='',**k):return dict(do='shot',id=v['id'],file=f"{folder}/{tag}{v['id']}.png",eye=v['eye'],look=v['look'],fov=v['fov'],**k)
def zones(B):
    u0,u1=B['span'];f=B['front'];return dict(clear=dict(u0=u0-16,u1=u1+16,v0=f-22,v1=f+B['slab'][0]-.2 if False else f-1.75,y1=14,s0=f+B['slab'][0],s1=f+B['slab'][1],su0=u0-1,su1=u1+1),export=dict(u0=u0-14,u1=u1+14,v0=f-16,v1=f+14))
