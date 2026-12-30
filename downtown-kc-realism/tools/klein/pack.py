"""Phone copies that stay compressed in graphics memory."""
import sys,json,os,subprocess
from PIL import Image
A=os.environ.get('KC_ASSETS','/v/game/assets/');id=sys.argv[1]
for n in [q+x for q in ['paint']+['reflect-'+t for t in('day','overcast','golden','blue','night')] for x in('','-small')]: # full and far copies
    s=f'{A}klein/{id}/{n}.webp'
    if not os.path.exists(s):continue
    p=f'/tmp/{id}_{n}.png';im=Image.open(s).convert('RGB');im.save(p,compress_level=1);o=f'{A}ktx14/klein_{id}_{n}.ktx2'
    subprocess.run(['toktx','--t2','--genmipmap','--assign_oetf','srgb','--assign_primaries','bt709','--encode','etc1s','--clevel','3','--qlevel','245' if n.startswith('paint') else '200',o,p],check=True);print(n,im.size,os.path.getsize(o)//1024,'KB')
f=A+'ktx14/list.json';L=json.load(open(f));L=sorted(set(L)|{q[:-5] for q in os.listdir(A+'ktx14') if q.startswith('klein_'+id)});json.dump(L,open(f,'w'))
