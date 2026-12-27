"""Interior KC Live courtyard elevations, modeled against Commons files
50298033597 and 50298033407 (CC BY 2.0, Steam Pipe Trunk Distribution Venue).
Run with the original 4032x3024 JPEG of 50298033597. See CREDITS.md.
Dimensions follow the inner faces of Downtown_KC.glb building 186583444.
Requires Pillow, numpy, trimesh and basisu on PATH. The two named fronts are historical photo studies.
"""
import io
import json
import math
import struct
import subprocess
import tempfile
from pathlib import Path
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps
import trimesh
from trimesh.visual.material import PBRMaterial

source=Image.open(sys.argv[1]).convert('RGB')
if source.size!=(4032,3024):
    raise ValueError('Expected the 4032 x 3024 original of 50298033597')
def sample(bounds):
    return source.crop(tuple(round(x*4032/1100) for x in bounds))
def repeat_tile(im):
    w,h=im.size
    tile=Image.new('RGB',(w*2,h*2))
    tile.paste(im,(0,0));tile.paste(ImageOps.mirror(im),(w,0))
    tile.paste(ImageOps.flip(tile.crop((0,0,2*w,h))),(0,h))
    return tile
materials={}
def material(key,color,metal=.0,rough=.7,texture=None):
    materials[key]=PBRMaterial(name=key,baseColorFactor=[*color,255],metallicFactor=metal,
                               roughnessFactor=rough,baseColorTexture=texture,doubleSided=True)
material('west brick',[255]*3,texture=repeat_tile(sample((158,412,195,436))))
material('east cladding',[255]*3,rough=.55,texture=repeat_tile(sample((865,436,909,480))))
material('glazing',[190,195,195],.36,.28,repeat_tile(sample((781,485,803,497))))
material('timber canopy',[155,106,64],rough=.82)
material('frame',[58,53,47],.35,.46)
material('deck canopy',[87,83,77],.25,.7)
material('steel rod',[136,139,136],.48,.42)
for key,label in [('west sign',"GUY FIERI’S  /  DIVE & TACO JOINT"),('east sign',"McFADDEN’S")]:
    im=Image.new('RGB',(768,106),(48,42,38));draw=ImageDraw.Draw(im)
    draw.text((384,54),label,font=ImageFont.truetype('DejaVuSans.ttf',37 if key=='west sign' else 60),
              anchor='mm',fill=(238,229,209))
    material(key,[255]*3,texture=im)
groups={}
def face(key,pts,uv=None):
    vertices,faces,tex=groups.setdefault(key,([],[],[]))
    n=len(vertices);vertices.extend(pts);tex.extend(uv or [(0,0)]*len(pts))
    faces.extend((n,n+i,n+i+1) for i in range(1,len(pts)-1))

class Wall:
    def __init__(self,a,b):
        self.a=np.array(a);self.length=math.dist(a,b)
        self.t=(np.array(b)-self.a)/self.length
        self.normal=np.array([-self.t[1],self.t[0]])
    def point(self,u,y,d):
        x,z=self.a+self.t*u+self.normal*d
        return [x,y,z]
    def panel(self,mat,u0,u1,y0,y1,d,repeat=(1,1)):
        w,h=repeat
        face(mat,[self.point(u,y,d) for u,y in [(u0,y1),(u0,y0),(u1,y0),(u1,y1)]],
             [(0,h),(0,0),(w,0),(w,h)])
    def box(self,mat,u0,u1,y0,y1,d0,d1):
        pts=[self.point(u,y,d) for u,y,d in [(u0,y0,d0),(u1,y0,d0),(u1,y1,d0),(u0,y1,d0),
            (u0,y0,d1),(u1,y0,d1),(u1,y1,d1),(u0,y1,d1)]]
        for ids in [(3,2,1,0),(4,5,6,7),(0,1,5,4),(7,6,2,3),(1,2,6,5),(0,4,7,3)]:
            face(mat,[pts[i] for i in ids])
    def windows(self,a,b,bottom,top):
        self.panel('glazing',a,b,bottom,top,.47,(3,2))
        for u in np.linspace(a,b,4):
            self.box('frame',u-.04,u+.04,bottom,top,.46,.56)
        for y in (bottom,bottom+(top-bottom)*.73,top):
            self.box('frame',a,b,y-.045,y+.045,.46,.56)
    def balcony(self):
        L=self.length
        self.box('deck canopy',0,L,5.0,5.22,.38,1.48)
        for u in np.linspace(.05,L-.05,math.ceil(L/1.65)+1):
            self.box('steel rod',u-.032,u+.032,5.22,6.24,1.38,1.45)
        for y in [5.51,5.82,6.20]:
            self.box('steel rod',0,L,y,y+.047,1.38,1.45)

# West wall from the stage toward the courtyard's north end.
west=Wall((-64.27,104.8),(-62.96,78.2))
L=west.length
west.panel('west brick',0,L,.2,5.05,.42,(L/2.1,2.6))
for i in range(5):
    a=i*L/5+.43;b=(i+1)*L/5-.43
    west.windows(a,b,.48,3.13)
west.balcony()
west.box('timber canopy',0,L,3.19,3.40,1.72,1.89)
for u in np.linspace(.14,L-.14,34):
    west.box('timber canopy',u-.08,u+.08,3.36,3.53,.36,2.12)
west.panel('west sign',1.0,8.1,3.71,4.65,.49)

# Follow the actual three changes of angle at the front of McFadden's.
east_vertices=[(-32.40,97.20),(-34.30,99.10),(-35.2,101.40),(-35.40,104.20),
               (-34.90,106.70),(-34.0,108.80),(-32.30,110.50)]
for i,(a,b) in enumerate(zip(east_vertices,east_vertices[1:])):
    wall=Wall(a,b);L=wall.length
    wall.panel('east cladding',-.025,L+.025,.20,5.03,.39,(L/1.2,2))
    wall.balcony()
    if i in (1,3,5):
        wall.windows(.17,L-.17,.45,2.95)
        wall.panel('east sign',.13,L-.13,3.00,3.53,.49)

scene=trimesh.Scene()
for key,(vertices,faces,uv) in groups.items():
    mesh=trimesh.Trimesh(vertices=vertices,faces=faces,process=False)
    mesh.visual=trimesh.visual.TextureVisuals(uv=uv,material=materials[key])
    name='HD Building 186583444 - courtyard '+key
    scene.add_geometry(mesh,node_name=name,geom_name=name)
# Build embedded KTX2 mip chains. Keep small JPEG fallbacks for non-WebGL views.
raw=scene.export(file_type='glb')
size=struct.unpack_from('<I',raw,12)[0]
doc=json.loads(raw[20:20+size])
original=raw[28+size:]
buffer=bytearray()
def append(data):
    buffer.extend(bytes((-len(buffer))%4))
    offset=len(buffer)
    buffer.extend(data)
    return dict(buffer=0,byteOffset=offset,byteLength=len(data))
images={im['bufferView']:im for im in doc['images']}
compressed={}
with tempfile.TemporaryDirectory() as tmp:
    for i,view in enumerate(list(doc['bufferViews'])):
        start=view.get('byteOffset',0)
        data=original[start:start+view['byteLength']]
        if i in images:
            pixels=Image.open(io.BytesIO(data)).convert('RGB')
            # Power-of-two dimensions support the desktop block-compressed mip chain.
            dims=tuple(2**round(math.log2(v)) for v in pixels.size)
            png=Path(tmp)/'source.png'
            pixels.resize(dims,Image.Resampling.LANCZOS).save(png)
            ktx=Path(tmp)/'photo.ktx2'
            subprocess.run(['basisu','-ktx2','-uastc','-mipmap','-file',str(png),
                            '-output_file',str(ktx)],check=True,stdout=subprocess.DEVNULL)
            compressed[i]=ktx.read_bytes()
            pixels.thumbnail((192,96))
            fallback=io.BytesIO()
            pixels.save(fallback,format='JPEG',quality=85)
            data=fallback.getvalue()
            images[i]['mimeType']='image/jpeg'
        view.update(append(data))
for tex in doc['textures']:
    src=doc['images'][tex['source']]['bufferView']
    tex['extensions']={'KHR_texture_basisu':{'source':len(doc['images'])}}
    doc['images'].append({'bufferView':len(doc['bufferViews']),'mimeType':'image/ktx2'})
    doc['bufferViews'].append(append(compressed[src]))
doc.setdefault('extensionsUsed',[]).append('KHR_texture_basisu')
doc['buffers'][0]['byteLength']=len(buffer)
header=json.dumps(doc,separators=(',',':')).encode()
header+=b' '*((-len(header))%4)
buffer.extend(bytes((-len(buffer))%4))
glb=struct.pack('<4sIIII',b'glTF',2,28+len(header)+len(buffer),len(header),0x4E4F534A)
glb+=header+struct.pack('<I4s',len(buffer),b'BIN\0')+buffer
(Path(__file__).resolve().parents[2]/'assets/kcl_storefronts_hd.glb').write_bytes(glb)
