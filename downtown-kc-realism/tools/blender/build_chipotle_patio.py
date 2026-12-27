"""Chipotle at 14th and Walnut. Reference: Mapillary 467154371037016, lvl5.
Run with the 1920x1080 reference JPEG. Requires numpy, Pillow, trimesh.
Footprint aligned to OSM building 195846019; rises and offsets are estimates.
"""
import sys
from pathlib import Path
import numpy as np
import trimesh
from PIL import Image, ImageDraw, ImageFont, ImageOps
from trimesh.visual.material import PBRMaterial

photo=Image.open(sys.argv[1]).convert('RGB')
if photo.size != (1920,1080):
    raise ValueError('Expected 1920 x 1080 Mapillary reference')
detail=photo.crop((1090,0,1815,510))
brick=detail.crop((505,337,592,371))
# Mirror the clean masonry crop to avoid a visible break at the repeat boundary.
tile=Image.new('RGB',(174,68))
tile.paste(brick,(0,0));tile.paste(ImageOps.mirror(brick),(87,0))
tile.paste(ImageOps.flip(tile.crop((0,0,174,34))),(0,34))
sign=Image.new('RGB',(512,90),(36,36,36))
ImageDraw.Draw(sign).text((256,45),'CHIPOTLE',font=ImageFont.truetype('DejaVuSans.ttf',57),
                          anchor='mm',fill=(235,231,219))
materials={}
def material(name,rgb,metal=0,rough=.7,image=None):
    materials[name]=PBRMaterial(name=name,baseColorFactor=[*rgb,255],metallicFactor=metal,
                                roughnessFactor=rough,baseColorTexture=image,doubleSided=True)
material('brick terrace',[255]*3,rough=.9,image=tile)
material('stone steps',[161,155,144])
material('silver rails',[176,181,178],.55,.34)
material('glass',[91,117,120],.44,.18)
material('folded umbrellas',[51,47,52],rough=.94)
material('table metal',[58,57,54],.32,.58)
material('canopy',[53,48,47],.32,.45)
material('sign',[255]*3,image=sign)
material('soffit lamps',[248,221,170])
materials['soffit lamps'].emissiveFactor=[.75,.61,.36]
geometry={}
def face(mat,points,uv=None):
    vertices,faces,tex=geometry.setdefault(mat,([],[],[]))
    n=len(vertices)
    for u,y,v in points:
        vertices.append((-112.09-.99851*u-.0546*v,y,156.056-.0546*u+.99851*v))
    # The west/up/south basis is left handed.
    faces.extend((n,n+i+1,n+i) for i in range(1,len(points)-1))
    tex.extend(uv or [(0,0)]*len(points))
def box(mat,u0,u1,v0,v1,y0,y1):
    corners=[(u0,y0,v0),(u1,y0,v0),(u1,y0,v1),(u0,y0,v1),
             (u0,y1,v0),(u1,y1,v0),(u1,y1,v1),(u0,y1,v1)]
    for ids in [(0,1,2,3),(7,6,5,4),(1,0,4,5),(2,1,5,6),(3,2,6,7),(0,3,7,4)]:
        pts=[corners[i] for i in ids]
        w=np.linalg.norm(np.subtract(pts[1],pts[0]))/1.35
        h=np.linalg.norm(np.subtract(pts[3],pts[0]))/.45
        face(mat,pts,[(0,0),(w,0),(w,h),(0,h)])
def beam(mat,a,b,radius):
    a,b=np.array(a),np.array(b)
    axis=b-a;axis/=np.linalg.norm(axis)
    other=np.eye(3)[np.argmin(np.abs(axis))]
    side=np.cross(axis,other);side/=np.linalg.norm(side)
    up=np.cross(axis,side)
    ring=[radius*(side*np.cos(t)+up*np.sin(t)) for t in np.arange(8)*np.pi/4]
    for i,v in enumerate(ring):
        w=ring[(i+1)%8];face(mat,[a+v,a+w,b+w,b+v])
deck=1.26
for u0,u1,v0,v1 in [(-2.4,16,-.04,2.6),(-2.4,0,-4.4,-.04)]:
    box('brick terrace',u0,u1,v0,v1,.03,deck-.09)
    box('stone steps',u0,u1,v0,v1,deck-.09,deck)
# Steps face Walnut; tread depth exceeds the controller's 0.30 m body radius.
for k in range(7):
    edge=-2.4-(7-k)*.39
    box('stone steps',edge,edge+.39,-.95,1.1,.025,deck-(7-k)*.15)
def guard(a,b):
    a,b=np.array(a),np.array(b)
    count=int(np.ceil(np.linalg.norm(b-a)/1.5))
    for k in range(count+1):
        u,v=a+(b-a)*k/count
        beam('silver rails',(u,deck,v),(u,deck+1.01,v),.035)
    for h,r in [(1.01,.038),(.72,.014),(.48,.014),(.24,.014)]:
        beam('silver rails',(a[0],deck+h,a[1]),(b[0],deck+h,b[1]),r)
guard((-2.36,2.57),(15.96,2.57))
guard((15.96,2.57),(15.96,.04))
guard((-2.36,1.13),(-2.36,2.57))
guard((-2.36,-4.37),(-2.36,-.98))
guard((-2.36,-4.37),(-.04,-4.37))
for v in [-.98,1.13]:
    beam('silver rails',(-5.12,.98,v),(-2.36,2.19,v),.037)
    for u,h in [(-5.10,.98),(-3.75,1.57),(-2.36,2.19)]:
        beam('silver rails',(u,h-.85,v),(u,h,v),.03)
# Glazing and mullions behind the terrace, above the existing ground-floor wall.
box('glass',0,16,.16,.20,deck,4.68)
box('glass',-.40,-.36,-4.4,.20,deck,4.68)
for u in np.linspace(0,16,11):
    box('silver rails',u-.034,u+.034,.20,.26,deck,4.68)
for v in [-4.39,-2.85,-1.45,.17]:
    box('silver rails',-.45,-.40,v-.035,v+.035,deck,4.68)
for h in [1.35,3.80,4.60]:
    box('silver rails',0,16,.20,.26,h,h+.055)
    box('silver rails',-.45,-.40,-4.4,.20,h,h+.055)
box('canopy',-2.48,16.18,-.03,2.70,4.65,4.90)
box('canopy',-2.48,-.10,-4.48,-.03,4.65,4.90)
for u in [1.,4.5,8.,11.5,15.]:
    box('soffit lamps',u-.11,u+.11,2.12,2.30,4.62,4.65)
face('sign',[(4,4.57,2.72),(1.3,4.57,2.72),(1.3,4.99,2.72),(4,4.99,2.72)],
     [(0,0),(1,0),(1,1),(0,1)])
# Closed umbrellas and pedestal tables are visible behind the photo's guardrail.
for u,v in [(3.4,1.35),(9.1,1.38),(14.1,1.35)]:
    beam('table metal',(u,deck,v),(u,deck+2.42,v),.035)
    box('table metal',u-.43,u+.43,v-.38,v+.38,deck+.74,deck+.79)
    rings=[]
    for height,r in [(1.36,.35),(1.50,.34),(2.25,.14),(2.42,.045)]:
        ring=[]
        for i in range(16):
            angle=i*np.pi/8
            radius=r*(.82 if i%2 else 1)
            ring.append((u+radius*np.cos(angle),deck+height,v+radius*np.sin(angle)))
        rings.append(ring)
    for low,high in zip(rings,rings[1:]):
        for i in range(16):
            j=(i+1)%16
            face('folded umbrellas',[low[i],high[i],high[j],low[j]])
scene=trimesh.Scene()
for mat,(verts,faces,uv) in geometry.items():
    mesh=trimesh.Trimesh(vertices=verts,faces=faces,process=False)
    mesh.visual=trimesh.visual.TextureVisuals(uv=uv,material=materials[mat])
    name='HD Building 195846019 - Chipotle '+mat
    scene.add_geometry(mesh,node_name=name,geom_name=name)
scene.export(Path(__file__).resolve().parents[2]/'assets/chipotle_patio_hd.glb')
