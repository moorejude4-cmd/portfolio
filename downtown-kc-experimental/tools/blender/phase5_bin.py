"""Original approximation of the dark open-basket litter bin visible on 14th.
Use existing Phase 1 profile and vertex color routines, without generating guests."""
from pathlib import Path
src=Path(__file__).with_name('build_street_life.py').read_text()
exec(src[src.index('import bpy'):src.index("bolt='807970'")])
start()
iron='303639'
turn([(0,.21),(.025,.234),(.056,.234),(.074,.201),(.15,.195),(.84,.217),(.86,.215)],'212427',20)
for j in range(20):
    a=j*tau/20
    # Four-sided uprights with a shallow flare at the top
    offset=len(positions)
    for h,r in ((.067,.212),(.86,.235)):
        for u,v in ((-.012,-.021),(.012,-.021),(.012,.021),(-.012,.021)):
            positions.append(((r+u)*math.cos(a)-v*math.sin(a),(r+u)*math.sin(a)+v*math.cos(a),h))
    for i in range(4):
        p=offset+i;q=offset+(i+1)%4
        faces.append((p,q,q+4,p+4));colors.append(rgb(iron))
for h,r in ((.105,.232),(.30,.24),(.753,.255)):
    turn([(h-.02,r-.005),(h-.014,r),(h+.014,r),(h+.02,r-.005)],iron,24)
turn([(.825,.248),(.847,.267),(.899,.267),(.915,.259),(.922,.237),(.919,.195),(.91,.183),(.87,.183)],
     [iron,iron,'43494b','525655',iron,'25282a','101213'],24)
finish('Basket',.49,.4)
bpy.ops.export_scene.gltf(filepath=str(Path(__file__).resolve().parents[2]/'assets'/'basket5.glb'),export_format='GLB')
