"""Run at game root. 14th reference lvl5 Mapillary 246861377196014 and
307784887535239, terrace 467154371037016, see CREDITS. A3 parking brief.
Widths, bay occupancy and furnishings are estimates, especially east of Walnut.
All coordinates remain in the original authoring frame. No tile inputs.
"""
import json,math,struct
from pathlib import Path
src=Path('tools/phase3-source')
d,cars=[json.loads((src/f).read_text()) for f in ['district.json','parked-cars.json']]
# Fixed approaches. Piecewise affine displacement is the lower envelope of
# five planes, clamped to zero. Split each source triangle at creases first.
def axis(x):
 return 164.45+(x+139.6)*(.0465 if x<-139.6 else .0583) if x<-100 else 169.605+(x+53.3)*.062
def offset(x,z):
 return z-axis(x)
def width(x):
 return max(0,min(2.26,max(min(x+182,-114-x),min(x+89,-19-x))*.54))
def move(x,z):
 r=offset(x,z)
 return [round(x,6),round(z+math.copysign(max(0,min(width(x),.91*abs(r),.65*(7.65-abs(r)))),r),6)]
def cut(poly,f):
 a,b=[],[]
 for p,q in zip(poly,poly[1:]+poly[:1]):
  v,w=f(*p),f(*q)
  if v>=-1e-8:a.append(p)
  if v<=1e-8:b.append(p)
  if min(v,w)<-1e-8 and max(v,w)>1e-8:
   h=[u+(t-u)*v/(v-w) for u,t in zip(p,q)]
   a.append(h);b.append(h)
 return a,b
def parts(poly):
 if max(p[1] for p in poly)<154 or min(p[1] for p in poly)>180:return [poly]
 out=[]
 for l,r in [(-182,-139.6),(-139.6,-114),(-89,-19)]:
  if not poly:break
  if max(p[0] for p in poly)<=l or min(p[0] for p in poly)>=r:continue
  block,left=cut(poly,lambda x,z:x-l)
  inside,poly=cut(block,lambda x,z:r-x)
  if left:out.append(left)
  for sign,side in zip((1,-1),cut(inside,offset)):
   if not side:continue
   side,outer=cut(side,lambda x,z:7.65-sign*offset(x,z))
   if outer:out.append(outer)
   if not side:continue
   lo,hi=(-182,-114) if l<-100 else (-89,-19)
   planes=[lambda x,z:2.26,lambda x,z:.54*(x-lo),lambda x,z:.54*(hi-x),lambda x,z:.91*sign*offset(x,z),lambda x,z:.65*(7.65-sign*offset(x,z))]
   for f in planes:
    cell=side
    for g in planes:
     if f!=g:cell=cut(cell,lambda x,z:g(x,z)-f(x,z))[0]
     if not cell:break
    if cell:out.append(cell)
 if poly:out.append(poly)
 return out
def area(a,b,c):return (b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
for k,(pts,idx) in d['surfaces'].items():
 table={};indices=[]
 for i in range(0,len(idx),3):
  tri=[pts[j] for j in idx[i:i+3]]
  for cell in parts(tri):
   v=[tuple(move(*p)) for p in cell]
   for a,b,c in zip([v[0]]*len(v),v[1:],v[2:]):
    if abs(area(a,b,c))<1e-9:continue
    assert area(a,b,c)*area(*tri)>=-1e-7
    indices.extend(table.setdefault(p,len(table)) for p in [a,b,c])
 print(k,len(idx)//3,len(indices)//3)
 d['surfaces'][k]=[list(table),indices]
walls=[]
for x,z,X,Z in d['curbFaces']:
 line=[[x,z],[X,Z]]
 points=sorted({tuple(move(*p)) for cell in parts(line) for p in cell},reverse=X<x or (X==x and Z<z))
 walls.extend(a+b for a,b in zip(points,points[1:]))
d['curbFaces']=walls
for t in d['trees']:
 if width(t[0]) and abs(offset(*t[:2]))<5:
  t[1]+=math.copysign(width(t[0])+.09,offset(*t[:2]))
# Resolve each four-node transverse row to two sidewalk standards.
b=Path('Downtown_KC.glb').read_bytes()
g=json.loads(b[20:20+struct.unpack_from('<I',b,12)[0]])
lamps=d['fourteenth']={}
for n in g['nodes']:
 name=n.get('name','')
 if not name.startswith('Streetlight '):continue
 j=int(name.split()[1])-9892524366
 if not 0<=j<36:continue
 if j%4 in (1,2):
  lamps[name]=None;continue
 m=g['accessors'][g['meshes'][n['mesh']]['primitives'][0]['attributes']['POSITION']]
 x,y,z=[(a+b)/2 for a,b in zip(m['min'],m['max'])]
 sign=1 if j%4 else -1
 x=min((x+i*.25 for i in range(-12,13)),key=lambda u:abs(x-u)+100*any(abs(t[0]-u)<1.65 and sign*offset(*t[:2])>0 and abs(offset(*t[:2]))<8 for t in d['trees']))
 lamps[name]=[round(x,4),.224,round(axis(x)+sign*6.08,4)]
# Reuse the existing instanced fleet, with occasional empty slots.
for start,end in [(-174,-120),(-81,-25)]:
 for sign in (-1,1):
  for j in range(9):
   x=start+j*6.54+(.6 if sign>0 else 0)
   if x>end:break
   angle=-math.atan((axis(x+1)-axis(x-1))/2)
   z=round(axis(x)+sign*4.06,4)
   d['parking'].append([x,z,angle])
   if j in ((2,3,6,8) if sign>0 else (0,4,5,7)):continue
   k,col=cars[(j*13+sign*7-start)%65][3:]
   cars.append([x,z,angle+(math.pi if sign<0 else 0),k,col])
print(len(cars),'cars')
for f,data in [('district',d),('parked-cars',cars)]:
 Path('assets/'+f+'.json').write_text(json.dumps(data,separators=(',',':')))
