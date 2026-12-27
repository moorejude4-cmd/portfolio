"""Run from game root. Plain text only, names from existing OSM inventory.
Freely licensed DejaVu type outlines. No logos or copied brand design.
Depth, spacing and sign finish illustrative. Existing sign mounts retained."""
import bpy,json,math
from pathlib import Path
bpy.ops.wm.read_factory_settings(use_empty=True)
root=Path('/usr/share/fonts/truetype/dejavu')
for row in json.load(open('assets/businesses.json'))['placed']:
 name=row['name']
 if name not in ('Bristol Seafood Grill','801 Chophouse','Insomnia Cookies','BRGR Kitchen + Bar'):continue
 x,z=row['bay']['center'];a=math.atan2(*row['bay']['normal'])
 t=bpy.data.curves.new('type','FONT');t.body=name.upper()
 t.font=bpy.data.fonts.load(str(root/('DejaVuSerif.ttf' if name.startswith(('801','Bristol')) else 'DejaVuSans-Bold.ttf')))
 t.align_x='CENTER';t.align_y='CENTER';t.space_character=1.16;t.resolution_u=3;t.extrude=.036
 o=bpy.data.objects.new(name,t);bpy.context.collection.objects.link(o)
 bpy.context.view_layer.update()
 scale=min(6.36/o.dimensions.x,.34/o.dimensions.y);o.scale=(scale,scale,1)
 o.rotation_euler=(math.pi/2,0,a);o.location=(x+math.sin(a)*.945,-z-math.cos(a)*.945,3.407)
bpy.ops.object.select_all(action='SELECT');bpy.context.view_layer.objects.active=o
bpy.ops.object.convert(target='MESH');bpy.ops.object.join()
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
o.name='Fourteenth raised type'
bpy.ops.export_scene.gltf(filepath=str(Path('assets/letters14.glb').resolve()),export_format='GLB',use_selection=True)
