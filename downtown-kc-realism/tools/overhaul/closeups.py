from gallery import *
g=Game();L=json.load(open('game/assets/litter14.json'));wp=lambda p:(M@np.array([p[0],p[1],p[2],1]))[:3]
P=np.array([[p[0],p[2]] for p in L]);deb=np.array([p[5]>=16 for p in L]);n=((P[:,None]-P[None])**2).sum(2)<.4;c=wp(L[int(np.argmax(n.sum(1)))]);c2=wp(L[int(np.argmax((n&deb[None]).sum(1)))])
d=g.pg.evaluate("""()=>{const o=[];__d.scene.updateMatrixWorld(true);__d.scene.traverse(m=>{if(m.isInstancedMesh&&/^Parked cars/.test(m.name)&&/paint$/.test(m.name)&&!/moving/.test(m.name)){const M=new __d.T.Matrix4();for(let i=0;i<m.count;i++){m.getMatrixAt(i,M);M.premultiply(m.matrixWorld);const e=M.elements;o.push([m.name,e[12],e[13],e[14]])}}});return o}""");print(len(d),d[:3])
near=[q for q in d if -75<q[1]<-25 and 50<q[3]<72];print(near[:12]);car=min(near,key=lambda q:abs(q[1]+45)) if near else None
S=[('leaves',[c[0]+.8,c[1]+.7,c[2]+.45],c,50),('debris',[c2[0]+.45,c2[1]+.5,c2[2]+.25],c2,45)]
if car:
    s=1 if car[3]<60.4 else -1;S+=[('car side',[car[1]+.8,1.2,car[3]+2.9*s],[car[1]-.4,.7,car[3]],50),('tire and paint',[car[1]+2.1,.7,car[3]+2.1*s],[car[1]+1.45,.45,car[3]+.8*s],42)]
S+=[('lamp post',W(-25,-4.4,1.5),W(-22.5,-5.6,1.1),45),('canopy edge',W(-2,9,2.6),W(2.5,11.6,4.0),45)];out=[]
for i,(nm,p,t,f) in enumerate(S):
    p=[float(x) for x in p];t=[float(x) for x in t];g.pg.evaluate(f'__d.put({p[0]+5},{p[2]})');g.shot(f'gal/cu{i}.png',0,.02,free=[p,t,f],n=3);im=cv2.resize(cv2.imread(f'gal/cu{i}.png'),(960,540));cv2.putText(im,nm,(10,24),0,.6,(255,255,255),2);out.append(im)
g.close();out+=[out[-1]*0]*(len(out)%2);cv2.imwrite('final/closeups.jpg',np.vstack([np.hstack(out[i:i+2]) for i in range(0,len(out),2)]),[1,86])
