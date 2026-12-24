"""Fetches the 2K CC0 originals this block is built from (Poly Haven) into /home/claude/work/ph."""
import json,os,subprocess
OUT='/home/claude/work/ph';UA='Downtown-KC-game/30'
for a in ['red_brick','pavement_03','granular_concrete','concrete_wall_008','brushed_concrete_2','japanese_hackberry_bark','wood_chips']:
    f=json.loads(subprocess.check_output(['curl','-s','-A',UA,f'https://api.polyhaven.com/files/{a}']))
    for m in('Diffuse','nor_gl','arm','Displacement'):
        o=f'{OUT}/{a}/{m}_2k.jpg';os.makedirs(os.path.dirname(o),exist_ok=True)
        if m in f and not os.path.exists(o):subprocess.check_call(['curl','-sf','-A',UA,'-o',o,f[m]['2k']['jpg']['url']])
