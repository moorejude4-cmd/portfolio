"""Phone pictures to KTX2. Colour as ETC1S (small), light, normals and packed data as UASTC (accurate). Orientation matches how the game reads each one."""
import subprocess,os,json,sys
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
A='/home/claude/fx/game/assets/';K='/home/claude/ktx/usr/';O=A+'ktx14/';os.makedirs(O,exist_ok=True);T='/tmp/ktx/';os.makedirs(T,exist_ok=True)
S='textures/phone/';NOFLIP={'b14-ground','b14-curb','b14-iron','b14-iron-normal'}
J=[(S+n+'.jpg','textures_'+n,'c',n not in NOFLIP) for n in('b14-ground','b14-paver','b14-curb','b14-brick','b14-stone','b14-paint','b14-cross','b14-red','b14-wall','fx-walk')]
J+=[(S+n+'.jpg','textures_'+n,'d',n not in NOFLIP) for n in('b14-grain','b14-grain-normal','b14-paver-normal','b14-paver-orm','b14-brick-normal','b14-brick-orm','b14-stone-normal','b14-iron-normal','fx-walk-normal')]
J+=[(S+n+'.png','textures_'+n,'d',True) for n in('fx-metal','fx-cloth')]+[('crowd14-phone.webp','crowd14-phone','c',False)]
for t in('day','overcast','golden'):J+=[(f'gi/phone/ground-{t}.webp',f'gi_ground-{t}','d',False),(f'gi/phone/walls-{t}.webp',f'gi_walls-{t}','d',False),(f'gi/phone/reflect-{t}.webp',f'gi_reflect-{t}','c0',True)]
def one(j):
    src,name,kind,flip=j
    if not os.path.exists(A+src):return name,None
    i=Image.open(A+src);i=i.convert('RGBA' if i.mode=='RGBA' and kind=='d' else 'RGB');i=i.transpose(Image.FLIP_TOP_BOTTOM) if flip else i;p=T+name+'.png';i.save(p,compress_level=1)
    srgb=kind=='c';a=['--t2','--genmipmap','--threads','1','--assign_oetf','srgb' if srgb else 'linear','--assign_primaries','bt709']
    a+=['--encode','etc1s','--clevel','3','--qlevel','245'] if kind!='d' else ['--encode','uastc','--uastc_quality','2','--uastc_rdo_l','.6','--zcmp','18']
    r=subprocess.run([K+'bin/toktx',*a,O+name+'.ktx2',p],capture_output=True,text=True,env={**os.environ,'LD_LIBRARY_PATH':K+'lib'})
    assert r.returncode==0,(name,r.stderr);return name,(os.path.getsize(O+name+'.ktx2'),os.path.getsize(A+src),i.size)
if __name__=='__main__':
    only=sys.argv[1:]
    with ThreadPoolExecutor(2) as e:R=[x for x in e.map(one,[j for j in J if not only or any(o in j[1] for o in only)])]
    for n,v in R:print(n,v)
    json.dump(sorted(f[:-5] for f in os.listdir(O) if f.endswith('.ktx2')),open(O+'list.json','w'));print('total KB',sum(v[0] for _,v in R if v)//1024,'was',sum(v[1] for _,v in R if v)//1024)
