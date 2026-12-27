"""Builds the 14th Street ground: smooth curb line, corner ramps, geometry and the ground sheet.
Outlines come from assets/district.json. Joints, drains, patches, ramps and pavers follow the reference
photos 160914405983535, 210787554189247, 508254550328343, 505041097513363, 3032143457019894,
4447579115308973 and 266853268474716. No photo pixels are used; every surface starts from the CC0 scans
already in assets/textures."""
import json,sys,numpy as np,cv2,mapbox_earcut as ear
from shapely.geometry import Polygon,box,LineString,Point,MultiPolygon
from shapely.ops import unary_union
from shapely import prepare,contains_xy
from common import *
X2=lambda a,b:a[0]*b[1]-a[1]*b[0]
D=json.load(open(ROOT+'/assets/district.json'));q=to(D['surfaces']['asphalt'][0]);ix=D['surfaces']['asphalt'][1]
T=[Polygon(q[ix[i:i+3]]) for i in range(0,len(ix),3)]
road=unary_union([t.buffer(1e-3) for t in T if t.area>1e-5 and t.intersects(box(-60,-9,45,9))]).intersection(box(-60,-9,45,9))
# Close the square ramp cut-outs, then round the curb line the way it is poured.
notch=unary_union([box(-52,-9,-50.2,-3.2),box(-52,3.9,-50.2,9),box(32.7,-9,34.2,-3.4),box(32.7,3.6,34.2,9),box(-49.6,-4.2,-45,-2.75),box(-49.6,3.5,-45,4.6),box(28.6,-4.2,33.2,-3.0),box(28.6,3.25,33.2,4.5)])
road=road.difference(notch).buffer(.02)
far=unary_union([box(-70,-40,-51.9,40),box(34.1,-40,60,40)])
walk=box(-51.9,-40,34.1,40).difference(road).difference(far)
walk=walk.buffer(-2.6,quad_segs=24).buffer(2.6,quad_segs=24)          # convex corners
walk=walk.buffer(1.9,quad_segs=24).buffer(-1.9,quad_segs=24)          # hollows
walk=unary_union([p for p in walk.geoms]) if walk.geom_type!='Polygon' else walk
rect=box(*RECT);REC=box(-21.5,-24,12,RECT[1]);walkR=walk.intersection(rect);roadR=rect.difference(walkR)
N,S=[p for p in sorted(walk.geoms,key=lambda p:p.centroid.y)]
# Curb edge, east-running, as one line per side
def edge(poly,sign):
    c=np.array(poly.exterior.coords);keep=[p for p in LineString(c).segmentize(.25).coords if abs(p[1])<13.4 and (abs(p[0]+51.9)>-1)]
    line=poly.boundary.intersection(box(-51.95,-12.1,34.15,13.1))
    from shapely.ops import linemerge
    m=linemerge(line) if line.geom_type!='LineString' else line
    if m.geom_type!='LineString':m=max(m.geoms,key=lambda g:g.length)
    c=np.array(m.coords);c=c if c[0,0]<c[-1,0] else c[::-1];return LineString(c)
edges=[edge(N,-1),edge(S,1)]
CORN=[np.array([-51.9+2.6,-2.68-2.6]),np.array([34.1-2.6,-2.95-2.6]),np.array([-51.9+2.6,3.47+2.6]),np.array([34.1-2.6,3.2+2.6])]
def drop(p):
    """1 at the middle of a corner ramp, 0 where the curb is full height."""
    p=np.atleast_2d(p);r=np.zeros(len(p))
    for c in CORN:
        d=p-c;a=np.degrees(np.arctan2(d[:,1]*np.sign(c[1]),d[:,0]*np.sign(c[0]+9)))   # street quadrant: 0 along 14th, -90 toward the crossing
        L=np.hypot(d[:,0],d[:,1]);ang=np.degrees(np.arctan2(-d[:,1]*np.sign(c[1]),d[:,0]*np.sign(c[0]+9)))
        w=np.clip((62-np.abs(ang-45))/26,0,1);w=w*w*(3-2*w);r=np.maximum(r,np.where(L<4.2,w,0))
    return r
def height(p):
    p=np.atleast_2d(p);P=[Point(a) for a in p];d=np.min([[e.distance(a) for a in P] for e in edges],0)
    f=np.clip(1-(d-.05)/1.7,0,1);return .226-.148*drop(p)*f*f*(3-2*f)
ROADY=.066
# ---- geometry -----------------------------------------------------------------------------------
RECESS=False
G={k:dict(p=[],n=[],u=[],m=[],i=[]) for k in('street','pavers','curb','iron')}
def add(k,P,Nn,Uv,I):
    g=G[k];o=len(g['p']);w=back([a[:2] for a in P])
    for a,(x,z),nn,uv in zip(P,w,Nn,Uv):
        g['p'].append([x,a[2],z]);g['n'].append([nn[0]*U[0]+nn[1]*W[0],nn[2],nn[0]*U[1]+nn[1]*W[1]]);g['u'].append(uv);g['m'].append(sheet_uv(*(a[:2] if k!='pavers' or not RECESS else [a[0],a[1]-2e-6])))
    F=[]
    for a,b,c in zip(I[::3],I[1::3],I[2::3]):   # face every triangle the way its normals point
        A,B,C=(np.array([P[k][0],P[k][2],P[k][1]],float) for k in(a,b,c));m=np.sum([Nn[k] for k in(a,b,c)],0);F+=[a,b,c] if np.dot(np.cross(B-A,C-A),[m[0],m[2],m[1]])>0 else [a,c,b]
    g['i']+= [o+j for j in F]
def tri(poly):
    r=[np.array(poly.exterior.coords)[:-1]]+[np.array(h.coords)[:-1] for h in poly.interiors];v=np.concatenate(r);e=np.cumsum([len(a) for a in r]).astype(np.uint32)
    return v,ear.triangulate_float64(v,e).reshape(-1,3)
def surface(k,poly,cell,fy,uvs):
    fine=unary_union([Point(c).buffer(5.2) for c in CORN]);x0,y0,x1,y1=poly.bounds
    pieces=[]
    for zone,s in((poly.difference(fine),cell),(poly.intersection(fine),.45)):
        x0,y0,x1,y1=(zone.bounds if not zone.is_empty else (0,0,0,0))
        for a in np.arange(np.floor(x0/s)*s,x1,s):
            for b in np.arange(np.floor(y0/s)*s,y1,s):
                c=zone.intersection(box(a,b,a+s,b+s))
                for g in(c.geoms if hasattr(c,'geoms') else [c]):
                    if g.geom_type=='Polygon' and g.area>1e-6:pieces.append(g)
    for g in pieces:
        v,t=tri(g);h=fy(v);e=.05
        if h.min()<.2255 and k!='road' and h.max()-h.min()>1e-4 or (h<.2255).any() and fy is height:
            gx=(fy(v+[e,0])-fy(v-[e,0]))/(2*e);gz=(fy(v+[0,e])-fy(v-[0,e]))/(2*e);nn=np.stack([-gx,-gz,np.ones(len(v))],1);nn/=np.linalg.norm(nn,axis=1)[:,None]
        else:nn=np.tile([0,0,1.],(len(v),1))
        I=[]
        for a,b,c in t:
            cr=X2(v[b]-v[a],v[c]-v[a]);I+=[a,c,b] if cr>0 else [a,b,c]
        add(k,[[*p,y] for p,y in zip(v,h)],nn,[uvs(p) for p in v],I)
strip=walkR.intersection(unary_union([e.buffer(1.0,quad_segs=16) for e in edges]))
nose=.035;inner=walkR.buffer(0).difference(unary_union([e.buffer(nose) for e in edges]))
flat=lambda p:np.full(len(p),ROADY)
surface('street',roadR.buffer(.03).intersection(rect),6,flat,lambda p:[p[0]/2.4,p[1]/2.4])
surface('street',strip.intersection(inner),3,height,lambda p:[p[0]/2.4,p[1]/2.4])
RECESS=True;surface('pavers',REC,6,height,lambda p:[p[0]/2,p[1]/2]);RECESS=False
surface('pavers',walkR.difference(strip.buffer(1e-6)),6,height,lambda p:[p[0]/2,p[1]/2])
# Curb: one swept profile with a rounded nose and a slightly battered face
for e,s in zip(edges,(1,-1)):
    pts=np.array(e.simplify(.004).segmentize(1.5).coords);t=np.gradient(pts,axis=0);t/=np.linalg.norm(t,axis=1)[:,None]
    out=np.stack([-t[:,1],t[:,0]],1)*s;L=np.r_[0,np.cumsum(np.hypot(*np.diff(pts,axis=0).T))];top=height(pts-out*.0)
    prof=[(-nose,0,0,1)]+[(-nose+nose*np.sin(a),-nose+nose*np.cos(a),np.sin(a),np.cos(a)) for a in np.radians([22,45,68,86])]+[(.012,None,.998,.05)]
    rows=[]
    for i in range(len(pts)):
        o=len(rows)
        for d,h,nh,nv in prof:
            y=ROADY-.012 if h is None else max(top[i]+h*min(1,(top[i]-ROADY)/.08),ROADY-.004)
            rows.append(([*(pts[i]+out[i]*d),y],[*(out[i]*nh),nv],[L[i]/12,(top[i]-y)/.176+.02]))
    I=[];K=len(prof)
    for i in range(len(pts)-1):
        for j in range(K-1):
            a,b,c,d=i*K+j,i*K+j+1,(i+1)*K+j+1,(i+1)*K+j;I+=[a,b,c,a,c,d] if s<0 else [a,c,b,a,d,c]
    m0=len(G['curb']['m']);add('curb',[r[0] for r in rows],[r[1] for r in rows],[r[2] for r in rows],I)
    G['curb']['m'][m0:]=[sheet_uv(*(pts[i//K]+out[i//K]*(.12 if i%K>2 else -.08))) for i in range(len(rows))]   # light for the face comes from the street in front of it
# ---- small castings: manhole lids, curb drains and ramp domes on one sheet ------------------------
def patch(u,v,w,h,rect,y=ROADY+.004,yaw=0):
    c,s=np.cos(yaw),np.sin(yaw);P=[]
    for a,b in((-1,-1),(1,-1),(1,1),(-1,1)):P.append([u+a*w/2*c-b*h/2*s,v+a*w/2*s+b*h/2*c,y])
    x0,y0,x1,y1=rect;add('iron',P,[[0,0,1]]*4,[[x0,y0],[x1,y0],[x1,y1],[x0,y1]],[0,2,1,0,3,2])
LID=(0,0,.5,.5);DRAIN=(.5,0,1,.375);LID2=(0,.5,.5,1)
for u,v in((-8,-2.1),(19.5,.9),(-30.5,1.2)):patch(u,v,.78,.78,LID,yaw=u)
for u,v in((4.6,-4.62),(1.6,-4.62),(-14,4.98),(-11,4.98)):patch(u,v,1.02,.76,DRAIN,yaw=0)
for u,v in((-45.2,-8.8),(27.3,-5.0),(26.6,6.3),(-44,8.6)):patch(u,v,.66,.66,LID2,.230,u)
for c in CORN:   # fan of raised domes, set back from the ramp edge
    sx,sy=np.sign(c[0]+9),-np.sign(c[1]);base=np.arctan2(sy,sx);n=16;Pp=[];Uu=[];Nn=[]
    for k in range(n+1):
        a=base+(k/n-.5)*np.radians(66)
        for r in(1.62,2.28):
            p=c+r*np.array([np.cos(a),np.sin(a)]);y=height(p)[0]+.004;Pp.append([*p,y]);Nn.append([0,0,1]);Uu.append([.5+.5*(k/n),.5+(.25 if r>2 else 0)])
    I=[]
    for k in range(n):
        a,b,d,e=2*k,2*k+1,2*k+3,2*k+2;A=X2(np.array(Pp[b][:2])-Pp[a][:2],np.array(Pp[d][:2])-Pp[a][:2]);I+=[a,d,b,a,e,d] if A>0 else [a,b,d,a,d,e]
    add('iron',Pp,Nn,Uu,I)
out={k:dict(count=len(g['p']),index=len(g['i'])) for k,g in G.items()};blob=b''
for k,g in G.items():
    for a,s in(('p',3),('n',3),('u',2),('m',2)):blob+=np.asarray(g[a],np.float32).tobytes()
    blob+=np.asarray(g['i'],np.uint32).tobytes()
open(ROOT+'/assets/block14-ground.bin','wb').write(blob)
json.dump(dict(parts=out,rect=RECT,origin=O.tolist(),slope=.055,curbs=[np.round(np.array(e.simplify(.01).coords),3).tolist() for e in edges]),open(ROOT+'/assets/block14-ground.json','w'),separators=(',',':'))
print(out,len(blob))
if '-g' in sys.argv:sys.exit()
# ---- the ground sheet ----------------------------------------------------------------------------
yy,xx=np.mgrid[0:AH,0:AW].astype(np.float32);uu=xx*PX+A0[0]+PX/2;vv=yy*PX+A0[1]+PX/2
def mask(poly):
    m=np.zeros((AH,AW),np.uint8)
    for g in(poly.geoms if hasattr(poly,'geoms') else [poly]):
        if g.geom_type!='Polygon':continue
        f=lambda c:np.round(((np.array(c)-A0)/PX-.5)*16).astype(np.int32);cv2.fillPoly(m,[f(g.exterior.coords)],255,cv2.LINE_AA,4)
        for h in g.interiors:cv2.fillPoly(m,[f(h.coords)],0,cv2.LINE_AA,4)
    return m.astype(np.float32)/255
def noise(cell,oct=4,gain=.55,seed=0):
    r=np.random.default_rng(seed);o=np.zeros((AH,AW),np.float32);a=1;t=0
    for k in range(oct):
        s=cell/2**k/PX;g=r.standard_normal((int(AH/s)+3,int(AW/s)+3)).astype(np.float32);o+=a*cv2.resize(g,(AW,AH),interpolation=cv2.INTER_CUBIC);t+=a*a;a*=gain
    return o/np.sqrt(t)
lin=lambda c:(np.asarray(c,np.float32)/255)**2.2
def scan(name,m,seed):   # metre-scaled scan divided by its own average: surface variation without its base color
    s=cv2.imread(f'/home/claude/work/ph/{name}/Diffuse_2k.jpg' if '_' in name else f'{ROOT}/assets/textures/{name}-color.jpg')[:,:,::-1].astype(np.float32);k=int(round(m/PX));s=lin(cv2.resize(s,(k,k),interpolation=cv2.INTER_AREA))
    s=s/cv2.GaussianBlur(np.tile(s,(3,3,1)),(0,0),k*.32)[k:2*k,k:2*k];r=np.random.default_rng(seed);x,y=r.integers(0,k,2);return np.tile(s,(AH//k+2,AW//k+2,1))[y:y+AH,x:x+AW]
ed=np.stack([mask(e.buffer(.02)) for e in edges]).max(0)<.5
dist=cv2.distanceTransform(ed.astype(np.uint8),cv2.DIST_L2,5)*PX
R=mask(roadR);ST=mask(strip);PV=1-np.clip(R+ST,0,1)
c1=scan('brushed_concrete_2',2.5,1);c2=scan('brushed_concrete_2',5.6,2);as1=scan('asphalt',2.1,3)
n1=noise(5,5,.6,1);n2=noise(1.1,5,.6,2);n3=noise(.28,3,.6,3);n4=noise(12,3,.5,4)
# street slabs
cen=np.interp(uu[0],[-52,34],[.12,.12]);v0=vv-cen[None]
slabU=(uu+1.7)/4.6;ju=np.abs(slabU-np.round(slabU))*4.6
longj=[0,3.32,-3.05];jv=np.min([np.abs(v0-a) for a in longj],0)
cellv=(v0>0).astype(int)+(v0>3.32)+(v0>-3.05);tone=np.random.default_rng(8).uniform(-1,1,(64,8))[(np.round(slabU-.5).astype(int)+20)%64,cellv]
road_c=lin([163,160,149])*(1+.055*tone[...,None])*(.72+.28*c1)*(.78+.22*c2)
road_c*=np.exp(.055*n1+.05*n2+.02*n3)[...,None]
warm=np.clip(n4*.5,-1,1)[...,None];road_c*=1+warm*np.array([.02,.0,-.035])
wheel=sum(np.exp(-((v0-a)/.34)**2) for a in(-3.45,-1.55,1.45,3.0));road_c*=(1-.075*wheel*(.75+.35*n2.clip(-1,1)))[...,None]
oil=sum(np.exp(-((v0-a)/.42)**2) for a in(-2.5,2.2));road_c*=(1-.12*oil*np.clip(.35+.55*noise(2.2,4,.6,9),0,1.2))[...,None]
def stamp(col,m,a):col[:]=col*(1-(m*a)[...,None])+0
# drips and gum
def spots(n,rmin,rmax,seed,where,dark):
    r=np.random.default_rng(seed);m=np.zeros((AH,AW),np.uint8);c=0
    while c<n:
        x,y=r.integers(0,AW),r.integers(0,AH)
        if where[y,x]<.5:continue
        c+=1;rr=rmin+(rmax-rmin)*r.random()**3;cv2.ellipse(m,(int(x*16),int(y*16)),(int(rr/PX*16),int(rr/PX*16*r.uniform(.6,1))),r.uniform(0,180),0,360,int(r.uniform(90,255)),-1,cv2.LINE_AA,4)
    return cv2.GaussianBlur(m,(0,0),.7).astype(np.float32)/255*dark
road_c*=(1-spots(420,.012,.16,11,R,.42))[...,None];road_c*=(1-cv2.GaussianBlur(spots(46,.12,.6,12,R,.36),(0,0),5))[...,None]
def crack(seed,n,where,ln):
    r=np.random.default_rng(seed);m=np.zeros((AH,AW),np.uint8);c=0
    while c<n:
        x,y=r.uniform(0,AW),r.uniform(0,AH)
        if where[int(y),int(x)]<.5:continue
        c+=1;a=r.choice([0,np.pi/2])+r.normal(0,.35);P=[[x,y]]
        for k in range(int(r.uniform(.4,1)*ln/.12)):a+=r.normal(0,.22);x+=np.cos(a)*.12/PX;y+=np.sin(a)*.12/PX;P.append([x,y])
        cv2.polylines(m,[np.round(np.array(P)*16).astype(np.int32)],False,int(r.uniform(110,230)),1,cv2.LINE_AA,4)
    return m.astype(np.float32)/255
road_c*=(1-.5*crack(21,26,R,3.2))[...,None]
wob=.006*n2;j=np.maximum(1-np.clip((ju+wob-.004)/.018,0,1),1-np.clip((jv+wob-.004)/.018,0,1));halo=np.maximum(np.exp(-(ju/.10)**2),np.exp(-(jv/.13)**2))
road_c*=(1-.6*j)[...,None]*(1-.13*halo*(.7+.4*n2.clip(-1,1)))[...,None]
# darker asphalt utility cut across the south half, 160914405983535
def soft(a,b,x,s=.03):return np.clip((x-a)/s+.5,0,1)*np.clip((b-x)/s+.5,0,1)
pt=soft(-2.9,1.7,uu+.02*n3)*soft(.32,5.6,v0+.015*n3);asp=lin([119,122,123])*(.5+.5*as1)*np.exp(.05*n2)[...,None]
road_c=road_c*(1-pt[...,None])+asp*pt[...,None];pe=soft(-3.0,1.8,uu)*soft(.22,5.7,v0);road_c*=(1-.4*np.clip(pe-pt,0,1))[...,None]
pt2=soft(-24.6,-23.4,uu+.02*n3)*soft(-5.0,-.4,v0);road_c=road_c*(1-.8*pt2[...,None])+.8*pt2[...,None]*lin([134,133,127])*(.5+.5*c2)
# red concrete crossings and corner aprons
red=soft(-49.1,-45.5,uu,.02)+soft(29.0,34.4,uu,.02)+soft(-53,-49.1,uu,.02);red=np.clip(red,0,1)
rc=lin([160,110,98])*(.85+.15*c1)*np.exp(.05*n1+.06*n2+.02*n3)[...,None];rc*=(1-.10*wheel)[...,None];rj=np.abs((v0+.4)/2.9-np.round((v0+.4)/2.9))*2.9
rc*=(1-.5*np.clip(1-(rj-.006)/.02,0,1))[...,None];rc=rc*(1-.45*spots(120,.012,.09,14,np.ones_like(R),1))[...,None]
road_c=road_c*(1-red[...,None])+rc*red[...,None]
# paint: worn through where tires cross
wearp=np.clip(.9-.13*np.clip(noise(.8,4,.6,31),-.5,2)-.13*np.clip(noise(.07,2,.7,32)-.3,0,3)-.10*wheel,.12,1)
def paint(m,c,k=1):
    global road_c;a=(m*np.clip(wearp*k,0,1))[...,None];road_c=road_c*(1-a)+lin(c)*(1+.05*n2[...,None])*a
W_=[205,205,197];Yl=[218,162,34]
run=soft(-43.6,26.9,uu)
for a in(-.14,.14):paint(soft(a-.055,a+.055,v0,.02)*run,Yl,1.3)
for a in(-45.45,-49.1,28.95):paint(soft(a-.05,a+.05,uu,.02)*(dist>.25),W_)
paint(soft(-44.45,-43.95,uu,.02)*soft(-6,-.32,v0,.02)*(dist>.35),W_);paint(soft(27.35,27.85,uu,.02)*soft(.34,6,v0,.02)*(dist>.35),W_)
# surveyors' spray marks
sp=np.zeros((AH,AW),np.uint8);sy=np.zeros((AH,AW),np.uint8);P=lambda u,v:(int(((u-A0[0])/PX)*16),int(((v-A0[1])/PX)*16));r=np.random.default_rng(5)
for u,v in((13.4,-1.0),(5.6,-1.3),(-1.1,-1.0),(-19.4,-1.6),(-33,2.3)):
    for a in(.5,2.1):cv2.line(sp,P(u-.17*np.cos(a),v-.17*np.sin(a)),P(u+.17*np.cos(a),v+.17*np.sin(a)),210,2,cv2.LINE_AA,4)
for u,v in((-36.8,1.0),(-39.2,1.35),(-28.5,-1.4),(21.6,-1.5)):
    cv2.line(sy,P(u-.3,v),P(u+.34,v+.06),190,2,cv2.LINE_AA,4);cv2.line(sy,P(u+.34,v+.06),P(u+.2,v-.09),190,2,cv2.LINE_AA,4)
for m,c in((sp,[214,214,208]),(sy,[196,160,66])):
    a=(cv2.GaussianBlur(m,(0,0),.9).astype(np.float32)/255*np.clip(.72+.35*n3,0,1))[...,None];road_c=road_c*(1-a)+lin(c)*a
# grit, damp line and leaf litter in the gutter
g=np.exp(-(dist/.16)**1.3)*(.62+.5*np.clip(n2+.6*n3,-1,1.4));g2=np.exp(-(dist/.05)**2);road_c=road_c*(1-(.62*np.clip(g,0,1))[...,None])+lin([121,108,84])*(.62*np.clip(g,0,1))[...,None];road_c*=(1-.55*g2)[...,None]
lv=np.zeros((AH,AW),np.uint8);r=np.random.default_rng(77);k=0
while k<720:
    x,y=r.integers(0,AW),r.integers(0,AH);d=dist[y,x]
    if R[y,x]<.5 or r.random()>np.exp(-d/.14)+.004:continue
    k+=1;cv2.ellipse(lv,(x*16+8,y*16+8),(int(r.uniform(.6,1.5)*16),int(r.uniform(.4,.9)*16)),r.uniform(0,180),0,360,int(r.uniform(120,255)),-1,cv2.LINE_AA,4)
a=(lv.astype(np.float32)/255)[...,None];tn=np.clip(.5+.5*n3,0,1)[...,None];road_c=road_c*(1-.85*a)+(lin([176,146,62])*tn+lin([120,82,44])*(1-tn))*.85*a
# curb strip: warmer broom-finished concrete, tooled joints about 3 m apart, dark at the paver joint
s_=np.zeros((AH,AW),np.float32)
for e in edges:
    m=mask(e.buffer(1.06));ys,xs=np.nonzero(m>.01);c=np.array(e.segmentize(.01).coords);L=np.r_[0,np.cumsum(np.hypot(*np.diff(c,axis=0).T))]
    from scipy.spatial import cKDTree
    d,i=cKDTree(c).query(np.stack([xs*PX+A0[0],ys*PX+A0[1]],1));s_[ys,xs]=L[i]
sj=np.abs(s_/3.05-np.round(s_/3.05))*3.05;st=np.random.default_rng(3).uniform(-1,1,80)[np.floor(s_/3.05+.5).astype(int)%80]
sc=lin([178,168,147])*(1+.07*st[...,None])*(.75+.25*c2)*(.8+.2*c1)*np.exp(.07*n1+.06*n2+.025*n3)[...,None]
sc*=(1-.62*np.clip(1-(sj-.003)/.018,0,1)-.10*np.exp(-(sj/.07)**2))[...,None];sc*=(1-.16*np.exp(-(dist/.07)**2)-.30*np.exp(-((dist-1.0)/.035)**2)-.10*np.exp(-((1.0-dist).clip(0)/.16)**2))[...,None]
sc*=(1-spots(520,.01,.05,41,ST,.5))[...,None]*(1-cv2.GaussianBlur(spots(60,.05,.3,42,ST,.4),(0,0),4))[...,None]
# pavers: only slow variation here (their own scan-based tile carries the bricks). 0.5 = unchanged
pm=.5*np.exp(.085*n1+.10*n2*.7+.03*n3)*(1-.10*np.exp(-((dist-1.0).clip(0)/.10)**2));pm=pm*(1-spots(1500,.012,.045,43,PV,.34))*(1-cv2.GaussianBlur(spots(150,.06,.42,44,PV,.42),(0,0),5))
pc=np.repeat(pm[...,None],3,2)*(1+np.clip(noise(3,3,.6,45)+.4,-1.5,2)[...,None]*np.array([.008,0,-.012]))
# blue locate stencils on the walk near the corners, 3032143457019894
bl=np.zeros((AH,AW),np.uint8)
for u,v in((26.2,-6.1),(24.4,-6.4),(-44,-6.4),(26,5.4),(-43.6,7)):cv2.ellipse(bl,P(u,v),(int(.14/PX*16),int(.05/PX*16)),4,0,360,200,-1,cv2.LINE_AA,4)
a=(cv2.GaussianBlur(bl,(0,0),1).astype(np.float32)/255*np.clip(.45+.6*noise(.06,2,.7,51),0,.8))[...,None];pc=pc*(1-a)+np.array([.16,.27,.78])*a
sheet=road_c*R[...,None]+sc*ST[...,None]*(1-R[...,None])+pc*(PV*(1-R))[...,None]*1.0
sheet=np.where((PV>.5)[...,None],pc,sheet)
B0=1222;sheet[B0:]=pc[B0:]   # lower band: walk variation for the recess
enc=np.clip(sheet,0,1)**(1/2.2)*255
cv2.imwrite(ROOT+'/assets/textures/b14-ground.jpg',enc[:,:,::-1].astype(np.uint8),[1,88]);print(cv2.imwrite('/home/claude/work/sheet.jpg',cv2.resize(enc[:,:,::-1].astype(np.uint8),(2048,768),interpolation=cv2.INTER_AREA)))
