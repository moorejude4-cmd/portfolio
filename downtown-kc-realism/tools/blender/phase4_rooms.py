"""Original illustrative interiors behind existing 14th Street display bays.
No photographic input. Run Blender 4.3 from the game root. Y points into the room."""
import math,bpy,random,sys
from pathlib import Path
from mathutils import Vector
from collections import defaultdict
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=12
scene.cycles.max_bounces=3
scene.cycles.use_denoising=False
scene.render.resolution_x=1344
scene.render.resolution_y=480
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='JPEG'
scene.render.image_settings.quality=94
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.world=bpy.data.worlds.new('sky');scene.world.color=(.06,.07,.1)
def material(name,col,metal=0,power=0):
 m=bpy.data.materials.new(name);m.use_nodes=True
 bs=m.node_tree.nodes.get('Principled BSDF')
 bs.inputs['Base Color'].default_value=(*col,1)
 bs.inputs['Roughness'].default_value=.38
 bs.inputs['Metallic'].default_value=metal
 if power:
  bs.inputs['Emission Color'].default_value=(*col,1)
  bs.inputs['Emission Strength'].default_value=power
 return m
black=material('Iron',(.023,.019,.017),.43)
brass=material('Patinated brass',(.55,.294,.087),.71)
oak=material('Walnut',(.19,.072,.025))
paper=material('Linen',(.76,.69,.53))
warm=material('Pendant diffuser',(1,.59,.27),0,9)
silver=material('Nickel',(.46,.45,.43),.86)
greys=material('Stone',(.137,.123,.102))
leaf=material('Foliage',(.064,.138,.031))
bottle=[material('Glass',c,.4) for c in [(.025,.093,.04),(.203,.063,.012),(.38,.216,.063),(.017,.03,.036)]]
def shape(m,x,y,z,rx,ry,h,n=4,top=1):
 v,f=buf[m];i=len(v)
 for dz,s in [(-h/2,1),(h/2,top)]:
  for k in range(n):
   a=(k+.5)*math.tau/n
   v.append((x+rx*s*math.cos(a),y+ry*s*math.sin(a),z+dz))
 f.extend([tuple(range(i+n-1,i-1,-1)),tuple(range(i+n,i+2*n))])
 for j in range(n):
  a=i+j;b=i+(j+1)%n;f.append((a,b,b+n,a+n))
def box(m,x,y,z,w,d,h):shape(m,x,y,z,w*.707107,d*.707107,h)
def rod(m,x,y,z,r,h,top=1):shape(m,x,y,z,r,r,h,14,top)
def light(x,y,z,p,c=(1,.65,.37),r=.38):
 l=bpy.data.lights.new('bulb','POINT');l.energy=p;l.color=c;l.shadow_soft_size=r
 o=bpy.data.objects.new('lighting',l);scene.collection.objects.link(o);o.location=(x,y,z)
for index,key in enumerate(['bristol','cookies','chop','brgr']):
 if len(sys.argv)>1 and '--' in sys.argv and key not in sys.argv[sys.argv.index('--')+1:]:continue
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 buf=defaultdict(lambda:([],[]));random.seed(index)
 bakery=index==1
 wall=material('Plaster',[(.073,.127,.108),(.44,.356,.305),(.102,.038,.021),(.18,.18,.16)][index])
 leather=material('Booth',[(.109,.17,.14),(.08,.05,.135),(.22,.046,.024),(.129,.049,.019)][index])
 box(greys,0,4,-.05,16,10,.1);box(black,0,4,3.52,16,10,.1);box(wall,0,7.8,1.75,16,.15,3.5)
 for i in range(32):
  x=i*.5-7.75;box(oak,x,3.7,.003,.492,8,.006)
  box(oak if bakery else black,x,4,3.36,.05,8,.17)
 for y in [1,3.3,5.6,7.5]:
  box(black,0,y,3.27,16,.15,.22)
  for x in range(-6,7,2):
   rod(brass,x,y,3.12,.107,.105);rod(warm,x,y,3.06,.084,.02)
   light(x,y,2.95,53)
 for s in (-1,1):
  box(wall,7.4*s,4,1.75,.2,8,3.5)
  for k in range(5):
   y=.7+1.32*k
   box(oak,5.35*s,y,1.6,.19,.19,3.2)
   box(wall,5.35*s,y+.65,.67,.18,1.21,1.34)
   box(brass,5.35*s,y+.65,1.34,.19,1.24,.04)
   if k%2==0:
    rod(warm,5.35*s,y,2.05,.11,.39)
    light(5.1*s,y,2.12,61)
 for j in range(-4,5):
  x=j*1.44
  box(black,x,7.31,1.68,1.42,.22,2.64)
  for i in range(4):
   h=1.11+i*.405
   box(oak,x,7.14,h,1.41,.43,.054)
   box(brass,x,6.93,h,1.39,.025,.031)
   box(warm,x,7.19,h+.03,1.35,.025,.018)
   light(x,6.83,h+.19,10,r=.24)
   for k in range(12):
    u=x-.60+k*.109
    if bakery:
     if k%3==0:
      box(paper if (k+j)%2 else leather,u+.10,7.04,h+.128,.30,.237,.187)
      box(brass,u+.10,6.916,h+.125,.14,.014,.046)
     continue
    if index==3:
     if i==1 and k%4==0:rod(paper,u,7.1,h+.129,.073,.21)
     continue
    if random.random()<.13:continue
    m=random.choice(bottle);height=random.uniform(.137,.227)
    rod(m,u,7.08,h+.031+height/2,.043,height)
    rod(paper if k%3 else brass,u,7.08,h+.105,.044,.073)
    rod(m,u,7.08,h+.055+height,.042,.05,.4)
    rod(m,u,7.08,h+.115+height,.017,.07)
  box(oak,x+.71,7.09,1.79,.068,.42,2.83)
  box(brass,x,7,2.9,1.44,.3,.061)
  if bakery and abs(j)<3:
   box(black,x,6.85,2.36,1.38,.09,.83)
   for k in range(7):
    for c in [-.34,.34]:box(paper,x+c,6.79,2.64-.09*k,random.uniform(.2,.54),.01,.016)
 bar=3.8 if bakery else 4.85
 box(oak,0,bar,.52,11,1.13,1.04)
 for k in range(125):box(oak,k*.088-5.46,bar-.59,.52,.057,.071,1)
 box(paper,0,bar,1.06,11.15,1.34,.077)
 box(warm,0,bar-.638,.985,11,.028,.016)
 box(brass,0,bar-.86,.23,11,.035,.035)
 for i in range(-5,6):
  x=i*.94
  if bakery:
   for z in [1.16,1.45,1.74]:
    box(silver,x,bar-.35,z,.94,.54,.032)
    for j in range(6):
     for k in range(3):rod(oak if (i+j)%2 else bottle[2],x-.37+j*.15,bar-.50,z+.044+.039*k,.068,.038)
   box(black,x-.47,bar-.615,1.54,.023,.03,.96)
   box(warm,x,bar-.38,1.98,.91,.06,.028)
   light(x,bar-.72,1.73,18)
   continue
  rod(black,x,bar-1.1,.385,.04,.72)
  rod(black,x,bar-1.1,.04,.226,.055)
  rod(leather,x,bar-1.1,.772,.22,.1)
  if not i%2:
   rod(black,x,bar-.38,2.71,.012,1.14)
   rod(brass,x,bar-.38,2.13,.23,.23,.35)
   rod(warm,x,bar-.38,2.004,.18,.023)
   light(x,bar-.38,1.93,54)
   light(x,bar-.84,.77,17)
  for k in range(5):rod(paper,x,bar-.29,1.106+k*.024,.13,.02)
 for i in [-2,-1,0,1,2]:
  x=i*2.11+(index-1.5)*.21
  y=1.37+.42*(i%2)
  if bakery:
   box(leather,x,y,.47,2.12,.68,.94)
   box(paper,x,y,.96,2.12,.74,.07)
   for k in [-.64,0,.64]:
    box(oak,x+k,y,1.13,.55,.55,.25)
    for u in range(4):
     for v in range(4):
      rod(bottle[2],x+k-.2+.133*u,y-.18+.119*v,1.28,.058,.04)
   continue
  if index==3:
   box(black,x,y+.78,1.63,.068,.06,3.2)
   box(black,x,y+.79,2.34,1.94,.067,.83)
   for line in range(5):
    box(paper,x,y+.75,2.59-line*.115,random.uniform(.5,1.48),.014,.022)
  box(leather,x,y+.51,.48,1.61,.53,.19)
  box(leather,x,y+.76,.82,1.67,.14,.76)
  for j in range(11):box(leather,x-.75+.15*j,y+.68,.87,.145,.07,.63)
  box(oak,x,y,.765,1.32,.69,.073)
  rod(black,x,y,.38,.085,.76)
  for k in (-.39,.39):
   rod(paper,x+k,y,.81,.142,.016)
   rod(silver,x+k+.16,y+.16,.90,.034,.18)
  rod(warm,x,y,.87,.047,.129); light(x,y,1,9,r=.12)
  if i%2==0:
   rod(black,x,y,2.65,.009,1.23);rod(warm,x,y,2.01,.136,.21,.62)
   rod(black,x,y,2.13,.19,.13,.55);light(x,y,1.91,44)
 for x in [-3,0,3]:light(x,-1,2.31,90 if not bakery else 230,(.64,.79,1),1.2)
 for m,(v,f) in buf.items():
  mesh=bpy.data.meshes.new(m.name);mesh.from_pydata(v,[],f);mesh.materials.append(m)
  ob=bpy.data.objects.new(m.name,mesh);scene.collection.objects.link(ob)
 cam=bpy.data.cameras.new('window');cam.lens=24;ob=bpy.data.objects.new('camera',cam);scene.collection.objects.link(ob)
 scene.camera=ob;ob.location=(0,-5.04,1.49);ob.rotation_euler=(math.pi/2,0,0)
 scene.render.filepath=str(Path('assets/room-'+key+'.jpg').resolve())
 bpy.ops.render.render(write_still=True)
