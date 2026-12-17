"""Run at the game root with Python 3 and Shapely 2. Verify coverage and car clearance."""
from pathlib import Path
import json,math
def read(folder,k):
 return json.loads(Path(folder,k+'.json').read_text())
def area(d):
 total=0
 for pts,idx in d['surfaces'].values():
  for j in range(0,len(idx),3):
   (x,z),(u,v),(a,b)=[pts[i] for i in idx[j:j+3]]
   total+=abs((u-x)*(b-z)-(v-z)*(a-x))/2
 return total
source='tools/phase3-source'
orig=read(source,'district')
new=read('assets','district')
delta=area(new)-area(orig)
print('Projected surface area delta in sq m',delta)
# The district layer is discontinuous at the plaza edge. Compare geographic
# coverage instead of assuming the two layers cover identical footprints.

import shapely as s
def patch(data):
 out=[]
 for pts,idx in data['surfaces'].values():
  for j in range(0,len(idx),3):
   tri=[pts[i] for i in idx[j:j+3]]
   if min(x for x,z in tri)<-18 and max(x for x,z in tri)>-183 and min(z for x,z in tri)<180 and max(z for x,z in tri)>154:out.append(s.Polygon(tri))
 return s.union_all(out).intersection(s.box(-182,154,-19,180))
a,b=patch(orig),patch(new)

print('Lost / gained district layer coverage (sq m)', (a-b).area,(b-a).area)
assert (a-b).area<.05 and abs((b-a).area-(a-b).area-delta)<.005
assert new['fronts']==orig['fronts'] and new['buildings']==orig['buildings']
cars=read('assets','parked-cars')
old=read(source,'parked-cars')
assert cars[:len(old)]==old
places=[a for a in new['fourteenth'].values() if a]
assert len(places)==18
print('Minimum lamp to planter center distance',min(math.hypot(x-u,z-v) for x,_,z in places for u,v,_ in new['trees']+new['otherTrees']))
for x,z,a,*_ in cars[len(old):]:
 for i in [-2.42,2.42]:
  for j in [-1,1]:
   X=x+i*math.cos(a)+j*math.sin(a)
   Z=z+j*math.cos(a)-i*math.sin(a)
   axis=164.45+(X+139.6)*(.0465 if X<-139.6 else .0583) if X<-100 else 169.605+(X+53.3)*.062
   assert 2.98<abs(Z-axis)<5.19,(X,Z,abs(Z-axis))
print(len(cars)-len(old),'vehicles checked')
