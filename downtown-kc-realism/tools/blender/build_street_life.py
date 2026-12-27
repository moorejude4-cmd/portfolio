"""Blender 4.3.2. Run blender -b -t 3 -P tools/blender/build_street_life.py
Sources: Main St delineators per handoff A1 (Mapillary images 1221521698307744,
490512065427363, 135293685212742). Hydrant fittings match the dimensions of
street-level.js and the existing OSM inventory. Hardware is an approximation.
Original fictional adult bystanders, informed by the courtyard crowd references
in tools/review/r2/KC-Live-comparison.jpg. No image sampling or real likenesses.
"""
import bpy,math
from pathlib import Path
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
tau=math.tau
def rgb(s):
    return tuple((int(s[i:i+2],16)/255)**2.2 for i in [0,2,4])+(1.,)
def profile(rows,tone,N=12,axis='Z',center=(0,0,0)):
    base=len(positions)
    for h,u,v,x,y in rows:
        for i in range(N):
            a=tau*i/N
            q=(x+u*math.cos(a),y+v*math.sin(a),h)
            if axis=='X':q=(q[2],q[0],q[1])
            if axis=='Y':q=(q[1],q[2],q[0])
            positions.append(tuple(Vector(q)+Vector(center)))
    for j in range(len(rows)-1):
        for i in range(N):
            a=base+j*N+i;b=base+j*N+(i+1)%N
            faces.append((a,b,b+N,a+N));colors.append(rgb(tone if isinstance(tone,str) else tone[j]))
    for j in [0,len(rows)-1]:
        ring=list(range(base+j*N,base+(j+1)*N))
        faces.append(tuple(ring if j else ring[::-1]));colors.append(rgb(tone if isinstance(tone,str) else tone[-1 if j else 0]))
def turn(rows,tone,N=12,**kw):profile([(z,r,r,0,0) for z,r in rows],tone,N,**kw)
def start():
    global positions,faces,colors
    positions=[];faces=[];colors=[]
def finish(name,rough=.65,metal=0):
    m=bpy.data.meshes.new(name);m.from_pydata(positions,[],faces);m.update()
    c=m.color_attributes.new(name='Color',type='BYTE_COLOR',domain='CORNER')
    for f,col in zip(m.polygons,colors):
        f.use_smooth=len(f.vertices)==4
        for i in f.loop_indices:c.data[i].color=col
    mat=bpy.data.materials.new(name);mat.use_nodes=True;nt=mat.node_tree;bs=nt.nodes['Principled BSDF']
    col=nt.nodes.new('ShaderNodeVertexColor');col.layer_name='Color';nt.links.new(col.outputs['Color'],bs.inputs['Base Color'])
    bs.inputs['Roughness'].default_value=rough;bs.inputs['Metallic'].default_value=metal
    m.materials.append(mat);o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o)
bolt='807970';rubber='252326';white='ededdd'
for tone,name in [('ffbe14','yellow'),('efeee6','white')]:
    start()
    turn([(0,.111),(.015,.115),(.024,.105),(.029,.068),(.063,.051),(.083,.045)],rubber,16)
    for i in range(4):
        turn([(.025,.01),(.032,.01),(.035,.008)],bolt,6,center=(.085*math.cos(i*tau/4),.085*math.sin(i*tau/4),0))
    turn([(.055,.045),(.103,.046),(.12,.041),(.15,.04),(.685,.039),(.75,.039),(.796,.039),(.862,.039),(.91,.039),(.97,.039),(.985,.036),(.994,.024)], [tone,tone,tone,tone,white,tone,white,tone,white,tone,tone],16)
    finish(name+'Rod',.43)
start()
red='ab2723';edge='7b2019'
for h in [.02,.58,.66]:
    turn([(h,.126),(h+.01,.164),(h+.039,.164),(h+.046,.129)],[edge,red,edge],16)
    for i in range(8):turn([(h+.036,.013),(h+.055,.013)],bolt,6,center=(.144*math.sin(i*tau/8),.144*math.cos(i*tau/8),0))
turn([(.8,.159),(.827,.149),(.856,.12),(.882,.061)],red,16)
turn([(.877,.047),(.925,.04)],edge,5)
for sign in [-1,1]:
    turn([(sign*.12,.119),(sign*.19,.116),(sign*.2,.13),(sign*.231,.13),(sign*.26,.099)],red,14,axis='X',center=(0,0,.47))
    turn([(sign*.25,.044),(sign*.31,.044)],edge,6,axis='X',center=(0,0,.47))
turn([(-.25,.119),(-.22,.14),(-.175,.142),(-.165,.125),(-.09,.125)],red,16,axis='Y',center=(0,0,.42))
turn([(-.29,.055),(-.24,.055)],edge,6,axis='Y',center=(0,0,.42))
finish('hydrantTrim',.44,.22)
# Elliptical sections for clothed figures. They face -Y in Blender.
for i,(skin,hair,top,pants) in enumerate([
 ('c68e71','3a2c24','304554','393d48'),('83513a','1f1a18','ce9462','263550'),
 ('dfaf8b','916344','e2dbcd','678197'),('ad7152','211e1b','813e39','262a31'),
 ('ebbe99','c39a63','35363e','272e3b'),('653f32','1e1b18','778276','c6af93')]):
    start();f=i in [1,2,4];w=.89 if f else 1
    for k in [-1,1]:
        x=k*(.137 if i%2 else .164);y=.069*k*(-1 if i%2 else 1)
        profile([(.01,.052,.128,x,y-.045),(.036,.056,.139,x,y-.045),(.069,.051,.133,x,y-.04),(.112,.048,.069,x,y)],['b0afa8','242323','302c29'],9)
        profile([(.084,.058,.075,x,y),(.139,.064,.065,x,y),(.161,.059,.064,x,y),(.31,.07,.077,x*.86,y*.7),(.49,.063,.073,x*.78,y*.6-.025),(.53,.071,.084,x*.78,y*.58-.03),(.76,.085,.103,k*.091,0),(.9,.094,.111,k*.082,.005),(.95,.085,.108,k*.08,0)],pants,9)
        h=.015*k*(i%3);r=.236*w*k
        profile([(1.16+h,.046,.05,r*1.09,.003),(1.295,.054,.06,r*1.035,.014),(1.43,.062,.073,r*.94,.005),(1.477,.038,.046,r*.85,.006)],top,9)
        up=(k==1 and i in [0,3,4])
        X,Y,Z=(r*.54,-.24,1.29) if up else (r*1.16,-.071,.888+h)
        profile([(Z,.038,.035,X,Y),(Z+.12,.034,.032,X,Y+.012),(1.09+h,.048,.049,r*1.121,-.025),(1.204+h,.044,.049,r*1.085,.008)] if not up else [(1.105,.045,.054,r*1.08,-.03),(1.149,.05,.057,r*1.04,-.094),(1.25,.04,.041,X,Y+.016),(1.31,.035,.032,X,Y)],skin,8)
        if up:turn([(1.22,.033),(1.35,.047),(1.358,.049)],'c9c0ac',10,center=(X,Y-.038,0))
    profile([(.859,.162,.121,0,.013),(.939,.181,.119,0,.01),(.995,.16,.109,0,.01)],pants)
    profile([(.931,.197*w,.13,0,.006),(.974,.203*w,.134,0,.009),(1.06,.178*w,.118,0,.01),(1.158,.168*w,.113,0,.004),(1.34,.202*w,.128,0,0),(1.435,.223*w,.108,0,.004),(1.487,.176*w,.083,0,.003),(1.517,.087,.081,0,0)],top)
    turn([(1.461,.066),(1.502,.07),(1.56,.057),(1.605,.058)],skin)
    profile([(1.528,.041,.052,0,-.051),(1.572,.076,.084,0,-.022),(1.64,.085,.102,0,-.014),(1.718,.083,.099,0,-.004),(1.761,.064,.073,0,.002)],skin)
    profile([(1.676,.089,.101,0,.003),(1.726,.094,.114,0,0),(1.784,.073,.082,0,.013),(1.798,.031,.045,0,.013)],hair)
    profile([(1.61,.019,.016,0,-.115),(1.662,.01,.009,0,-.109)],skin,6)
    for k in [-1,1]:
        profile([(1.643,.017,.005,.037*k,-.108),(1.653,.017,.005,.037*k,-.108)],hair,6)
    if f:profile([(1.39,.103,.062,0,.098),(1.515,.095,.07,0,.084),(1.686,.096,.083,0,.043),(1.74,.085,.064,0,.046)],hair)
    if i in [0,5]:
        profile([(1.695,.096,.122,0,-.01),(1.767,.091,.11,0,0),(1.81,.035,.06,0,0)],pants)
        profile([(1.707,.102,.083,0,-.108),(1.718,.096,.082,0,-.108)],pants)
    finish('guest'+str(i),.81)
bpy.ops.export_scene.gltf(filepath=str(Path(__file__).resolve().parents[2]/'assets'/'street_life.glb'),export_format='GLB')
