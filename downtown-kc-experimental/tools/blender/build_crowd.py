"""Blender 4.3.2. Run blender -b -t 3 -P tools/blender/build_crowd.py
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
    # Raised shirt collars, jacket plackets, belt and cuffs. No brand markings.
    trim=[' bbc1bd','613f25','c9c5bc','bbb5a2','46617a','928d7f'][i].strip()
    profile([(1.485,.098,.087,0,.006),(1.523,.081,.077,0,.006),(1.537,.073,.069,0,.008)],top)
    profile([(.957,.202*w,.135,0,.004),(.979,.203*w,.135,0,.004)],pants)
    if i in (0,3,5):
        profile([(.99,.006,.006,0,-.122),(1.12,.006,.006,0,-.11),(1.34,.006,.006,0,-.13),(1.455,.006,.006,0,-.097)],trim,5)
        for k in [-1,1]:
            x=.226*k
            profile([(1.176,.054,.057,x*1.11,.005),(1.195,.054,.059,x*1.102,.004)],trim,8)
    for k in [-1,1]:
        profile([(1.6,.008,.008,k*.084,0),(1.639,.015,.021,k*.084,0),(1.66,.008,.014,k*.084,0)],skin,6)
        profile([(1.663,.021,.004,.036*k,-.108),(1.668,.018,.004,.036*k,-.108)],hair,6)
        if i in (0,3,4):
            profile([(1.629,.024,.007,.037*k,-.113),(1.634,.034,.008,.037*k,-.113),(1.657,.035,.009,.037*k,-.113),(1.662,.026,.007,.037*k,-.113)],'232427',8)
    profile([(1.572,.017,.003,0,-.106),(1.577,.021,.003,0,-.106)],'7b443d',6)
    if i in (0,2,5):
        profile([(1.016,.118,.041,0,.15),(1.065,.147,.085,0,.174),(1.35,.135,.084,0,.175),(1.406,.094,.071,0,.163)],pants,9)
        profile([(1.124,.145,.087,0,.177),(1.147,.147,.09,0,.177)],trim,9)
        for k in [-1,1]:
            profile([(1.04,.021,.012,.138*k,-.071),(1.343,.026,.016,.125*k,-.109),(1.48,.024,.019,.114*k,-.065),(1.501,.018,.06,.114*k,-.009)],pants,7)
    finish('guest'+str(i),.81)
bpy.ops.export_scene.gltf(filepath=str(Path(__file__).resolve().parents[2]/'assets'/'crowd.glb'),export_format='GLB')
