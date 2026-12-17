"""Original material data, no photography or Google tiles sampled. Run with Python, numpy and Pillow.
R surface wear. G lamp irradiance. B entrance irradiance. Grid coordinates from district.json and
Downtown_KC.glb. Street references in CREDITS.md, Main, Yard House and 14th. Wear is illustrative.
"""
from pathlib import Path
import json,struct,numpy as np
from PIL import Image,ImageDraw,ImageFilter
root=Path(__file__).resolve().parents[1]
rng=np.random.default_rng(621)
d=json.loads((root/'assets/district.json').read_text())
b=(root/'Downtown_KC.glb').read_bytes();doc=json.loads(b[20:20+struct.unpack_from('<I',b,12)[0]])
s=2048
def pt(x,z):return (int((x+350)*5),int((z+140)*5))
def layer():return Image.new('L',(s,s))
def blur(im,r):return np.array(im.filter(ImageFilter.GaussianBlur(r)),dtype='f')
curb=layer();ink=ImageDraw.Draw(curb)
for x,z,X,Z in d['curbFaces']:ink.line([pt(x,z),pt(X,Z)],215,2)
for x,z,*_ in d['trees']+d['otherTrees']:
 u,v=pt(x,z);ink.ellipse((u-4,v-4,u+4,v+4),245)
r=176-.35*blur(curb,.75)-.92*blur(curb,4)
for k,w in [(28,16),(133,13),(561,10)]:
 r+=np.array(Image.fromarray(rng.normal(0,w,(k,k)).astype('f')).resize((s,s),Image.Resampling.BICUBIC))
m=layer();ink=ImageDraw.Draw(m)
# Polished wheel paths follow the modeled street axes. No change to surveyed lane geometry.
for a in [-5.4,-1.86,1.86,5.4]:
 for off in [-.82,.82]:
  ink.line([pt(-195.65-z*.057+a+off+rng.uniform(-.09,.09),z) for z in range(-130,255,4)],110,2)
  if abs(a)<3:ink.line([pt(x,164+(x+190)*.061+a+off+rng.uniform(-.08,.08)) for x in range(-300,31,4)],100,2)
for j in range(390):
 x,z=rng.uniform(-310,12),rng.uniform(-120,284)
 w,h=rng.uniform(.45,3.8,2)
 ink.polygon([pt(x+i*w-j*h*.06,z+j*h+i*w*.06) for i,j in [(0,0),(1,0),(1,1),(0,1)]],int(rng.integers(40,167)))
r-=.56*blur(m,.84)
lights=layer();ink=ImageDraw.Draw(lights);num=0
for n in doc['nodes']:
 if not n.get('name','').startswith('Streetlight '):continue
 a=doc['accessors'][doc['meshes'][n['mesh']]['primitives'][0]['attributes']['POSITION']]
 x,y,z=np.mean([a['min'],a['max']],axis=0)
 place=d.get('fourteenth',{}).get(n['name'],[x,y,z])
 if place is None:continue
 x,y,z=place
 u,v=pt(x,z)
 ink.ellipse((u-12,v-12,u+12,v+12),255);num+=1
 ink2=ImageDraw.Draw(curb);ink2.ellipse((u-1,v-1,u+1,v+1),255)
r-=blur(curb,1)*.13
g=1.48*blur(lights,11)+2.4*blur(lights,23)
doors=layer();ink=ImageDraw.Draw(doors)
# Estimate the spread of existing marquees, shopping bays and courtyard soffits, not new lamp positions.
for x,z,X,Z,w in [(-197,-38,-197.6,-29,23),(-212,165,-207,171,20),(-201,19,-202,45,9),(-185,153,-159,154,10),(-185,175,-160,174,10),(-124,177,-112,178,10),(-62,76,-62,114,12),(-38,76,-38,115,12),(-59,76,-41,76,10)]:
 ink.line([pt(x,z),pt(X,Z)],235,w)
light=blur(doors,6)*1.12+blur(doors,15)*.51
# Phase 4. AO below Main-Walnut planters, lamps and actual inventory bays.
# lvl5 Mapillary 246861377196014 informs the scale, wear is illustrative.
v,u=np.mgrid[1430:1630,790:1210]
x,z=u*.2-350,v*.2-140
R=r[1430:1630,790:1210]
L=light[1430:1630,790:1210]
for X,Z,yaw in d['trees']:
 if not (-181<X<-118 and 154<Z<174):continue
 a=(x-X)*np.cos(yaw)-(z-Z)*np.sin(yaw)
 b=(x-X)*np.sin(yaw)+(z-Z)*np.cos(yaw)
 dist=np.maximum(0,abs(a)-.86)**2+np.maximum(0,abs(b)-.56)**2
 R-=66*np.exp(-dist/.062)+33*np.exp(-dist/.58)
for pos in d.get('fourteenth',{}).values():
 if pos:
  X,_,Z=pos
  R-=78*np.exp(-((x-X)**2+(z-Z)**2)/.145)
for shop in json.loads((root/'assets/businesses.json').read_text())['placed']:
 bay=shop['bay'];X,Z=bay['center'];nx,nz=bay['normal']
 if shop['name'] not in ['Bristol Seafood Grill','Insomnia Cookies','BRGR Kitchen + Bar','801 Chophouse']:continue
 a=nz*(x-X)-nx*(z-Z)
 b=nx*(x-X)+nz*(z-Z)
 R-=65*np.exp(-np.maximum(abs(a)-3.62,0)**2/.27-(b-.81)**2/.21)
 L[:]=np.maximum(L,168*np.exp(-np.maximum(abs(a)-3.14,0)**2/1.4-(b-1.32)**2/4.8)*(.87+.13*np.cos(a*3.95)))
# Short repair seams, wheel polish and oil deposits around occupied stalls.
for X,Z,yaw,*_ in json.loads((root/'assets/parked-cars.json').read_text())[65:]:
 a=np.cos(yaw)*(x-X)-np.sin(yaw)*(z-Z)
 b=np.sin(yaw)*(x-X)+np.cos(yaw)*(z-Z)
 R-=31*np.exp(-((a-1.13)**2/.68+b*b/.16))
 R-=19*np.exp(-((abs(a)-1.42)**2/.36+(abs(b)-.72)**2/.068))
center=164.45+(x+139.6)*np.where(x< -139.6,.0465,.0583)
falloff=np.clip(np.minimum(x+186,-111-x)*.32,0,1)
R-=falloff*(16*np.exp(-((abs(z-center)-5.02)/.21)**2)+13*np.exp(-((abs(abs(z-center)-1.54)-.81)/.25)**2))
arr=np.stack([r,g,light],-1).clip(0,255).astype('uint8')
arr[:4]=arr[-4:]=[176,0,0];arr[:,:4]=arr[:,-4:]=[176,0,0]
Image.fromarray(arr).save(root/'assets/street-field.webp',quality=89,method=5)
print(num,'lamp sources')
