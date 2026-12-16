import bpy, math, mathutils, sys, json
args=json.loads(sys.argv[sys.argv.index('--')+1])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath='/tmp/game_zip8/x/Downtown_KC.glb')
if args.get('hd',True): bpy.ops.import_scene.gltf(filepath='/home/claude/hd/podiums_hd.glb')
hide=['Three Light - seven-level parking podium','Two Light - seven-level parking podium']+[f'Three Light - garage screen {i}' for i in range(1,10)]+['Three Light - masonry base','Two Light - mural panel 1','Two Light - mural panel 2'] if args.get('hd',True) else []
for n in hide:
    if n in bpy.data.objects: bpy.data.objects[n].hide_render=True
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=args.get('s',24); sc.cycles.device='CPU'; sc.cycles.use_denoising=True
sc.render.resolution_x=args.get('w',960); sc.render.resolution_y=args.get('h',640)
sc.view_settings.view_transform='AgX' if 'AgX' in [i.identifier for i in sc.view_settings.bl_rna.properties['view_transform'].enum_items] else 'Filmic'
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; bg=w.node_tree.nodes['Background']
sky=w.node_tree.nodes.new('ShaderNodeTexSky'); w.node_tree.links.new(sky.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=args.get('sky',1.0)
try: sky.sky_type='NISHITA'; sky.sun_elevation=math.radians(args.get('sun',35)); sky.sun_rotation=math.radians(200)
except Exception: pass
L=bpy.data.lights.new('sun','SUN'); L.energy=args.get('sunE',3.5); lo=bpy.data.objects.new('sun',L); sc.collection.objects.link(lo); lo.rotation_euler=(math.radians(55),0,math.radians(200))
for v in args['views']:
    cam=bpy.data.cameras.new('c'); cam.lens=v.get('lens',28); cam.clip_end=3000
    c=bpy.data.objects.new('c',cam); sc.collection.objects.link(c)
    c.location=v['pos']; d=mathutils.Vector(v['at'])-mathutils.Vector(v['pos']); c.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
    sc.camera=c; sc.render.filepath=v['out']; bpy.ops.render.render(write_still=True)
