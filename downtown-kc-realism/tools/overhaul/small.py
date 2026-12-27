from gallery import *
g=Game(mode='webgl',log=False)
want=['litter baskets','hydrant body','meter heads','awnings • rectified elevation','14th Street north awning bays','14th • folded awning edges','14th benchmark • red concrete','14th benchmark • painted brick','14th benchmark • planter soil','Door handle','HD District street details - kiosk','14th benchmark • iron','14th benchmark • stone','Ornamental streetlights lamp_iron','14th benchmark • painted metal','HD Building 195846019 - Chipotle silver rails']
d=g.pg.evaluate("""n=>{const T=__d.T,o={};__d.scene.updateMatrixWorld(true);__d.scene.traverse(m=>{if(!m.isMesh||!n.includes(m.name))return;const a=(o[m.name]??=[]),b=m.geometry;b.computeBoundingBox();const c=b.boundingBox.getCenter(new T.Vector3()),s=b.boundingBox.getSize(new T.Vector3());
 if(m.isInstancedMesh){const M=new T.Matrix4();for(let i=0;i<m.count;i++){m.getMatrixAt(i,M);M.premultiply(m.matrixWorld);const p=c.clone().applyMatrix4(M);a.push([p.x,p.y,p.z,Math.max(s.x,s.y,s.z),0,1,0]);}}
 else{const p=b.attributes.position,ix=b.index,N=(ix?ix.count:p.count)/3,v=[0,1,2].map(()=>new T.Vector3());for(let t=0;t<N;t+=Math.max(1,Math.floor(N/400))){v.forEach((q,k)=>q.fromBufferAttribute(p,ix?ix.getX(t*3+k):t*3+k).applyMatrix4(m.matrixWorld));const e=v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0]));const l=e.length();if(l<1e-4)continue;e.divideScalar(l);a.push([(v[0].x+v[1].x+v[2].x)/3,(v[0].y+v[1].y+v[2].y)/3,(v[0].z+v[1].z+v[2].z)/3,Math.sqrt(l),e.x,e.y,e.z]);}}});return o}""",want)
out=[]
for n in want:
    L=d.get(n);c=np.array([-48,0,60.3])
    if not L:print('ABSENT',n);continue
    L=[p for p in L if abs(p[0]+48)<62 and abs(p[2]-60)<24];
    if not L:print('NOT ON BLOCK',n);continue
    p=max(L,key=lambda p:p[3]-.04*abs(p[0]+48)) if len(L)>60 else min(L,key=lambda p:abs(p[0]+48));s=1 if p[2]<60.3 else -1;r=min(max(p[3]*1.5,1.3),4.5)
    if abs(p[5])>.8 and p[1]<.5:cam=[p[0]+1.1,p[1]+1.3,p[2]+.9*s]
    else:cam=[p[0]+r*.45,max(p[1]+.25,.8),p[2]+r*s]
    g.pg.evaluate(f'__d.put({cam[0]+6},{cam[2]})');g.shot('/tmp/s.png',0,.02,free=[cam,p[:3],50],n=2);im=cv2.resize(cv2.imread('/tmp/s.png'),(640,360));cv2.putText(im,n[:44],(8,20),0,.5,(255,255,255),2,cv2.LINE_AA);out.append(im);print(n,[round(x,1) for x in p[:4]],flush=True)
g.close();out+=[out[0]*0]*(-len(out)%3);cv2.imwrite('final/smallitems.jpg',np.vstack([np.hstack(out[i:i+3]) for i in range(0,len(out),3)]),[1,86])
