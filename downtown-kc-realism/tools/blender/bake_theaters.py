"""Blender 4.3.2. Offline visibility over the existing Main-facing Midland and
the curved Mainstreet masonry. Coordinates from build_mid.py and build_mst.py.
Only the original local theater meshes participate. No photos or tiles are read.
Outputs single-channel irradiance fields in portable graymap form for pack_theaters.py.
"""
import bpy,math,random,tempfile
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
root=Path(__file__).resolve().parents[2]
for curved in [False,True]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    fs=['mainstreet','mainstreet_marquee'] if curved else ['midland','midland_details']
    for f in fs:bpy.ops.import_scene.gltf(filepath=str(root/'assets'/(f+'_hd.glb')))
    points=[];faces=[]
    for o in bpy.context.scene.objects:
        if o.type!='MESH':continue
        base=len(points)
        points.extend([o.matrix_world@v.co for v in o.data.vertices])
        faces.extend([tuple(base+i for i in p.vertices) for p in o.data.polygons])
    tree=BVHTree.FromPolygons(points,faces)
    w,h=(384,360) if curved else (640,336)
    arr=bytearray();rng=random.Random(4)
    for x in range(w):
        if curved:
            a=(x+.5)/w*math.pi
            n=Vector((math.cos(a),math.sin(a),0))
            origin=Vector((-214.79,-171.96,0))
            r=math.cos(math.pi/40)/math.cos((a%(math.pi/20))-math.pi/40)
        else:
            n=Vector((.9983223,-.0579013,0));origin=Vector((-200.5268,-.1,0))+Vector((.0579013,.9983223,0))*((x+.5)/w*50)
        axis=Vector((-n.y,n.x,0))
        for y in range(h):
            z=(y+.5)/h*(25 if curved else 26)
            reach=((7.72 if z<1.2 else 7.6 if z<14 else 7.96 if z<15.5 else 8.3 if z<17 else 6.7 if z<22 else 7)*r if curved else 0)
            p=origin+n*(reach+.043);p.z=z
            occ=0
            for i in range(18):
                a=i*2.39996+rng.random()*.54
                d=math.sqrt((i+.5)/18)
                ray=n*math.sqrt(1-d*d)+axis*(math.cos(a)*d);ray.z=math.sin(a)*d
                hit=tree.ray_cast(p,ray,6.5)[3]
                if hit is not None:occ+=1/(1+hit*.48)
            arr.append(int(255*max(.19,1-occ/18*1.42)))
    fn=Path(tempfile.gettempdir())/(fs[0]+'-ao.pgm')
    fn.write_bytes(('P5\n%d %d\n255\n'%(h,w)).encode()+arr)
    print(fn,min(arr),sum(arr)/len(arr))
