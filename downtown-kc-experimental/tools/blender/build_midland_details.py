"""Midland Theatre ticket booth and pediment, Main Street, Kansas City.
Booth references: Mapillary 445530513446232 and 2792612610991675.
Pediment: MidlandTheaterFront.jpg (BlueGold73, CC BY 2.5). See CREDITS.md.
Run with the original Commons photo as argument. Requires numpy, pillow,
mapbox-earcut and trimesh. Dimensions are estimates in the existing mesh frame.
"""
from pathlib import Path
import sys
import mapbox_earcut
import numpy as np
from PIL import Image
import trimesh
from trimesh.visual.material import PBRMaterial

scene = trimesh.Scene()
groups = {}
materials = {}
def material(name, rgb, metal, rough, texture=None):
    materials[name] = PBRMaterial(name=name, baseColorFactor=[*rgb,255],
        metallicFactor=metal, roughnessFactor=rough, baseColorTexture=texture,
        doubleSided=True)

material('ticket booth casing', [67,52,43], .48,.46)
material('ticket booth bronze rod', [144,110,75], .62,.38)
material('ticket booth window', [82,94,96], .48,.17)
material('ticket booth inset', [47,42,39], .35,.46)
photo = Image.open(sys.argv[1]).convert('RGB')
if photo.size != (800,669):
    raise ValueError('Use the original 800 x 669 Commons image')
material('pediment carved stone', [255,255,255],0,.91,photo.crop((522,56,747,203)))
material('pediment stone return', [146,132,115],0,.89)
def face(mat, points, uv=None):
    vertices, faces, tex = groups.setdefault(mat, ([],[],[]))
    offset=len(vertices)
    for u,y,d in points:
        vertices.append((-200.5268+.0579013*u+.9983223*d,y,.1-.9983223*u+.0579013*d))
    tex.extend(uv if uv is not None else [(0,0)]*len(points))
    faces.extend((offset,offset+i,offset+i+1) for i in range(1,len(points)-1))

body='ticket booth casing'
trim='ticket booth bronze rod'
glass='ticket booth window'
panel='ticket booth inset'
def ring(y,w,h):
    cut=.28
    return [(33.7+u,y,2+d) for u,d in [(-w+cut,h),(w-cut,h),(w,h-cut),
        (w,-h+cut),(w-cut,-h),(-w+cut,-h),(-w,-h+cut),(-w,h-cut)]]
def band(y1,y2,w1,h1,w2,h2,mat):
    low,high=ring(y1,w1,h1),ring(y2,w2,h2)
    for i in range(8):
        j=(i+1)%8
        face(mat,[low[i],low[j],high[j],high[i]])
def rail(y1,y2,w,h,mat):
    band(y1,y2,w,h,w,h,mat)
rail(.21,.33,.92,.70,body)
band(.33,.38,.92,.70,.86,.64,trim)
rail(.38,1.11,.86,.64,panel)
for y in [.42,.51,1.01,1.09]:
    rail(y,y+.025,.87,.65,trim)
band(1.11,1.17,.87,.65,.96,.73,body)
band(1.17,1.21,.96,.73,.84,.62,trim)
rail(1.21,2.35,.83,.61,glass)
for u,_,d in ring(0,.85,.63):
    for du,dd in [(.027,.014),(.014,.027)]:
        face(trim,[(u-du,.38,d-dd),(u+du,.38,d+dd),(u+du,2.36,d+dd),(u-du,2.36,d-dd)])
for u in [33.46,33.94]:
    face(trim,[(u-.015,1.21,2.616),(u+.015,1.21,2.616),(u+.015,2.34,2.616),(u-.015,2.34,2.616)])
# The service opening sits between the two front mullions, above the counter.
face(panel,[(33.49,1.215,2.622),(33.91,1.215,2.622),(33.91,1.43,2.622),(33.49,1.43,2.622)])
face(trim,[(33.46,1.43,2.626),(33.94,1.43,2.626),(33.94,1.46,2.626),(33.46,1.46,2.626)])
face(trim,[(33.43,1.21,2.61),(33.97,1.21,2.61),(33.97,1.21,2.77),(33.43,1.21,2.77)])
rail(2.09,2.115,.844,.62,trim)
band(2.35,2.43,.85,.63,.95,.73,trim)
rail(2.43,2.53,.95,.73,body)
band(2.53,2.60,.95,.73,.87,.65,trim)
face(body,ring(2.60,.87,.65))
for side in [-1,1]:
    face(trim,[(33.7+side*u,y,2.64) for u,y in [(0,2.79),(.10,2.71),(.22,2.72),(.39,2.6),(0,2.6)]])
def carved(outline,depth):
    pts=np.asarray(outline,dtype=float)
    def point(p,d):
        x,y=p
        return (33.7+(x-337)*.0228,23.25+(415-y)*.0228,d)
    triangles=mapbox_earcut.triangulate_float64(pts,np.array([len(pts)],dtype=np.uint32))
    for ids in triangles.reshape(-1,3):
        corners=pts[ids]
        face('pediment carved stone',[point(p,depth) for p in corners],
             [(x/675,1-y/441) for x,y in corners])
    for a,b in zip(pts,np.roll(pts,-1,axis=0)):
        face('pediment stone return',[point(a,.42),point(b,.42),point(b,depth),point(a,depth)])
carved([(0,385),(670,385),(670,415),(0,415)],1.06)
scroll=[(0,386),(20,376),(43,362),(54,332),(72,308),(100,296),(143,293),
        (160,300),(175,320),(190,330),(207,326),(222,307),(237,271),(261,272),(261,392),(0,392)]
carved(scroll,.96)
carved([(670-x,y) for x,y in scroll],.96)
carved([(218,194),(338,125),(452,194),(432,209),(421,209),(421,399),(244,399),(244,210),(227,210)],1.01)
carved([(216,193),(339,122),(454,192),(447,203),(339,144),(226,206)],1.18)
for x in [246,396]:
    carved([(x,213),(x+24,213),(x+21,222),(x+19,370),(x+25,379),(x+25,392),(x-2,392),(x-2,378),(x+4,370),(x+5,223)],1.13)
def urn(x,y,s):
    half=[(0,0),(5,9),(4,18),(10,24),(12,32),(19,39),(21,50),(18,62),
          (12,69),(9,76),(15,82),(18,87),(18,98),(22,102),(22,119)]
    shape=half+[(-a,b) for a,b in reversed(half[1:])]
    carved([(x+a*s,y+b*s) for a,b in shape],1.01)
urn(334,26,.86)
for x in [61,594]:
    urn(x,161,1.04)
    carved([(x-22,282),(x+23,282),(x+23,303),(x-22,303)],1.04)
for key,(vertices,faces,uv) in groups.items():
    mesh=trimesh.Trimesh(vertices=vertices,faces=faces,process=False)
    mesh.visual=trimesh.visual.TextureVisuals(uv=uv,material=materials[key])
    name='HD Midland Theatre - '+key
    scene.add_geometry(mesh,node_name=name,geom_name=name)
scene.export(Path(__file__).resolve().parents[2]/'assets/midland_details_hd.glb')
