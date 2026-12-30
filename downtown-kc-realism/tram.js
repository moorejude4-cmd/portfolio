// Phase 24. The streetcar: three sections, 23.67 m long, 2.65 m wide, 3.66 m tall.
// Shape and colors follow the KC Streetcar's published size, its approved white, graphite and platinum
// scheme, and Wikimedia Commons photo 26813012241. No operator logo, car number or advertising.
import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/addons/utils/BufferGeometryUtils.js';
import {radial} from './hybrid.js';
import {look} from './hours.js';
const WHITE=0xe9ebea,GRAPH=0x5c5954,PLAT=0xa9adb0,INK=0x0b0d0f,ROOF=0x8d9194,DARK=0x2a2d2f,YELLOW=0xd9b32a;
const H=1.325,END=8.95,MID=4.93,GAP=.42; // half width, section lengths, half of each bellows
export const SECTIONS=[MID/2+GAP+END/2,0,-(MID/2+GAP+END/2)];
const bare=g=>{const o=g.index?g.toNonIndexed():g;for(const k of Object.keys(o.attributes))if(!['position','normal','color'].includes(k))o.deleteAttribute(k);return o;};
const tint=(g,hex)=>{const c=new T.Color(hex),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([c.r,c.g,c.b],i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g;};
const box=(list,x,y,z,w,h,d,c)=>list.push(tint(bare(new T.BoxGeometry(w,h,d).translate(x,y,z)),c));

// The first face lies on the +Z side, so its normal should point to +Z.
const outward=g=>g.attributes.normal.getZ(0)*g.attributes.position.getZ(0)>=0;
// The cab: at each height the outline is a rounded nose that reaches less far toward the roof.
function nose(x0,color){
  const Y=[.2,.34,.5,.66,.82,.98,1.14,1.4,1.7,2.0,2.3,2.55,2.76,2.93,3.06,3.15,3.2],R=[2.28,2.42,2.49,2.52,2.52,2.5,2.45,2.32,2.13,1.92,1.69,1.47,1.24,.99,.70,.38,.1],A=30,rows=Y.map((y,i)=>{const w=H+(y<.5?-.05:y>2.7?-(.02+(y-2.7)**2*1.05):y>1.15?-.028*(y-1.15)/1.6:0),L=R[i],r=[];
    for(let k=0;k<=A;k++){const t=k/A*Math.PI,c=Math.cos(t),s=Math.sin(t);r.push([x0+L*Math.pow(s,.78),y,w*Math.sign(c)*Math.pow(Math.abs(c),.62)]);}return r;});
  const P=[],C=[],V=rows.flat(),ix=[],W=A+1;for(let i=0;i<Y.length-1;i++)for(let k=0;k<A;k++)ix.push([i*W+k,i*W+k+1,(i+1)*W+k+1,(i+1)*W+k]);
  const N=V.map(()=>new T.Vector3()),a=new T.Vector3(),b=new T.Vector3(),e=new T.Vector3();for(const q of ix)for(const t of [[0,1,2],[0,2,3]]){a.fromArray(V[q[t[0]]]);b.fromArray(V[q[t[1]]]).sub(a);e.fromArray(V[q[t[2]]]).sub(a);const f=b.cross(e);for(const j of t)N[q[j]].add(f);}
  // Match the flat sides where the nose meets the body.
  for(let i=0;i<Y.length;i++)for(const k of [0,A])N[i*W+k].x=0;
  const col=new T.Color(),n=[];for(const q of ix){const m=[0,1,2].map(j=>q.reduce((s,v)=>s+V[v][j],0)/4);col.set(color(m[0],m[1],Math.abs(m[2])));for(const j of [0,2,1,0,3,2]){P.push(...V[q[j]]);n.push(N[q[j]].x,N[q[j]].y,N[q[j]].z);C.push(col.r,col.g,col.b);}}
  // Roof cap.
  col.set(WHITE);const top=(Y.length-1)*W;for(let k=0;k<A;k++)for(const v of [[x0,3.2,0],V[top+k],V[top+k+1]]){P.push(...v);n.push(0,1,0);C.push(col.r,col.g,col.b);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.normalizeNormals();
  // Normals point away from the cab's middle.
  const p=g.attributes.position,q=g.attributes.normal;let d=0;for(let i=0;i<ix.length*6;i+=6)d+=(p.getX(i)-x0-.6)*q.getX(i)+p.getZ(i)*q.getZ(i);if(d<0)for(let i=0;i<ix.length*18;i++)q.array[i]*=-1;
  // Winding follows the normals.
  for(let i=0;i<p.count;i+=3){a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1).sub(a);e.fromBufferAttribute(p,i+2).sub(a);const f=b.cross(e);if(f.dot(e.fromBufferAttribute(q,i))<0)for(const at of [p,q])for(let k=0;k<3;k++){const o=i*3;[at.array[o+3+k],at.array[o+6+k]]=[at.array[o+6+k],at.array[o+3+k]];}}
  return g;
}
// Sweep a cross-section along x. levels are heights up one side, width and roofline vary with x.
function loft(stations,width,top,color){
  const ring=[.2,.36,.62,.9,1.15,1.6,2.05,2.45,2.75,2.95,3.1,3.2],bow=y=>y<.5?-.05:y>2.75?-(.02+(y-2.75)**2*1.15):y>1.15?-.028*(y-1.15)/1.6:0;
  const rows=stations.map(x=>{const t=top(x),w=width(x),r=[];for(const s of [1,-1]){const L=ring.map(y=>{const Y=Math.min(y,t),cut=y>t?Math.max(0,1-(y-t)*1.0):1;return [x,Y,s*Math.max(0,(w+bow(y))*cut)];});r.push(...(s>0?L:L.reverse()));}return r;});
  const n=rows[0].length,P=[],N=[],C=[],norm=rows.map(r=>r.map(()=>new T.Vector3())),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),faces=[];
  for(let i=0;i<rows.length-1;i++)for(let j=0;j<n-1;j++){const m=[0,1,2].map(k=>(rows[i][j][k]+rows[i+1][j][k]+rows[i+1][j+1][k]+rows[i][j+1][k])/4);for(const t of [[[i,j],[i+1,j+1],[i+1,j]],[[i,j],[i,j+1],[i+1,j+1]]]){
    a.fromArray(rows[t[0][0]][t[0][1]]);b.fromArray(rows[t[1][0]][t[1][1]]).sub(a);c.fromArray(rows[t[2][0]][t[2][1]]).sub(a);const f=b.cross(c);if(f.lengthSq()<1e-10)continue;const u=f.clone();for(const [p,q] of t)norm[p][q].add(u);
    faces.push([t,color(m[0],m[1],Math.abs(m[2]))]);}}
  const col=new T.Color();for(const [t,hex] of faces){col.set(hex);for(const [p,q] of t){P.push(...rows[p][q]);const v=norm[p][q];N.push(v.x,v.y,v.z);C.push(col.r,col.g,col.b);}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.normalizeNormals();
  // Outward check on the first side face.
  if(!outward(g)){const p=g.attributes.position.array,q=g.attributes.normal.array;for(let i=0;i<p.length;i+=9)for(let k=0;k<3;k++){[p[i+3+k],p[i+6+k]]=[p[i+6+k],p[i+3+k]];}for(let i=0;i<q.length;i++)q[i]*=-1;}
  return g;
}
// One texture for the saloon windows: blue seats, gray poles, a few riders, dark ceiling.
function saloon(){
  const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d');const s=g.createLinearGradient(0,0,0,256);s.addColorStop(0,'#59646a');s.addColorStop(.18,'#8d989c');s.addColorStop(.55,'#4a565c');s.addColorStop(1,'#20282c');g.fillStyle=s;g.fillRect(0,0,512,256);
  g.fillStyle='rgba(255,250,235,.8)';g.fillRect(0,16,512,9);g.fillStyle='rgba(180,205,215,.35)';for(const x of [40,205,372])g.fillRect(x,48,112,96);
  g.fillStyle='#1c62b8';for(let x=14;x<512;x+=84){g.beginPath();g.roundRect(x,166,52,90,12);g.fill();}g.fillStyle='#b9bfc2';for(const x of [92,176,344,430])g.fillRect(x,20,5,236);
  for(const [x,h,k] of [[118,102,'#3a2f35'],[262,88,'#5a6b4a'],[396,108,'#7a3b34']]){g.fillStyle=k;g.beginPath();g.roundRect(x-19,h+22,38,140,14);g.fill();g.fillStyle='#8a6650';g.beginPath();g.arc(x,h+8,13,0,7);g.fill();}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
const pane=(list,x,y,w,h,s,u0,u1,z=H+.004)=>{const g=new T.PlaneGeometry(w,h);if(s<0)g.rotateY(Math.PI);g.translate(x,y,s*z);const uv=g.attributes.uv;for(let i=0;i<4;i++)uv.setX(i,u0+(u1-u0)*uv.getX(i));list.push(g.toNonIndexed());};

function endSection(){
  const shell=[],glass=[],x0=-END/2,L=END,at=x=>x-x0;
  const X=6.42,st=[];for(let u=0;u<6.1;u+=.62)st.push(x0+u);st.push(x0+6.08,x0+X);
  shell.push(loft(st,()=>H,()=>3.2,(x,y)=>{if(at(x)>6.1)return y<.62?GRAPH:WHITE;return y<.62?GRAPH:y<1.15?WHITE:y<2.45?INK:y<2.75?PLAT:WHITE;}));
  // White chin and brow, black mask with the raked windshield, a thin silver line under it.
  shell.push(nose(x0+X,(x,y,z)=>{const u=at(x)-X;if(y<.34)return GRAPH;if(y<.9)return y>.8&&u>.6?0x9a9da0:WHITE;if(y>3.0)return WHITE;if(u<=.16)return WHITE;return u>.42&&u<1.25&&y>1.35&&y<2.45||u>1.4&&z<.95&&y>1.35&&y<2.6?0x232d33:INK;}));
  box(shell,x0-.005,1.68,0,.02,2.9,2.4,DARK);
  for(const s of [1,-1]){
    // Door behind the cab, two windows, panel joints, yellow sill.
    const d=x0+5.62;for(const q of [-.49,.49])box(shell,d+q,1.45,s*(H+.004),.022,2.02,.014,DARK);box(shell,d,2.47,s*(H+.004),1.0,.022,.014,DARK);box(shell,d,.46,s*(H-.02),.9,.035,.06,YELLOW);
    pane(glass,d,1.62,.72,1.5,s,.02,.2);pane(glass,x0+3.86,1.82,1.72,1.12,s,.22,.6);pane(glass,x0+1.72,1.82,1.72,1.12,s,.6,.98);
    for(const u of [2.8,4.95,.55])box(shell,x0+u,.66,s*(H+.002),.012,.94,.01,0x9a9d9c);
    // Cab side window and mirror arm.
    box(shell,x0+6.55,2.62,s*(H+.1),.12,.34,.2,WHITE);
  }
  // Roof equipment, bogie, coupler cover.
  box(shell,x0+3.0,3.4,0,3.9,.36,1.75,ROOF);box(shell,x0+3.0,3.59,0,3.96,.03,1.84,0xa3a7a9);box(shell,x0+3.0,3.61,0,.05,.03,1.8,DARK);for(const u of [1.9,4.1])shell.push(tint(bare(new T.CylinderGeometry(.42,.42,.04,18).translate(x0+u,3.62,0)),0x4b4f52));
  for(const u of [5.55])box(shell,x0+u,3.33,0,.9,.22,1.3,0x55595c);
  box(shell,x0+3.4,.22,0,2.4,.34,1.7,0x1a1c1d);
  return {shell:mergeGeometries(shell.map(bare)),glass:mergeGeometries(glass)};
}
function midSection(){
  const shell=[],glass=[],x0=-MID/2,st=[];for(let i=0;i<=6;i++)st.push(x0+MID*i/6);
  shell.push(loft(st,()=>H,()=>3.2,(x,y)=>y<.62?GRAPH:y<1.15?WHITE:y<2.45?INK:y<2.75?PLAT:WHITE));
  for(const e of [-1,1]){
    // Bellows: ribbed gray folds that reach to the end sections.
    for(let i=0;i<7;i++){const x=e*(MID/2+.06+i*.125);box(shell,x,1.62,0,.06,2.72,2.5-(i%2)*.1,i%2?0x3c3f41:0x6d7173);}
    box(shell,e*(MID/2+GAP),1.62,0,2*GAP,2.68,2.3,0x34373a);
    for(const s of [1,-1]){const d=e*1.62;for(const q of [-.66,0,.66])box(shell,d+q,1.45,s*(H+.004),.022,2.02,.014,DARK);box(shell,d,2.47,s*(H+.004),1.34,.022,.014,DARK);box(shell,d,.46,s*(H-.02),1.26,.035,.06,YELLOW);for(const q of [-.33,.33])pane(glass,d+q,1.62,.5,1.5,s,q>0?.3:.42,q>0?.42:.54);}
  }
  for(const s of [1,-1]){pane(glass,0,1.82,1.6,1.12,s,.1,.5);}
  box(shell,-1.0,3.36,0,2.3,.28,1.7,ROOF);box(shell,1.35,3.33,0,1.6,.22,1.5,0x60656a);box(shell,-1.0,3.51,0,2.36,.03,1.76,0xa3a7a9);
  return {shell:mergeGeometries(shell.map(bare)),glass:mergeGeometries(glass)};
}
// Single-arm pantograph, raised to the 5.74 m wire.
function pantograph(){
  const list=[],bar=(a,b,r,c)=>{const p=new T.Vector3(...a),q=new T.Vector3(...b),d=q.clone().sub(p),g=new T.CylinderGeometry(r,r,d.length(),7);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize()));g.translate(...p.add(q).multiplyScalar(.5).toArray());list.push(tint(bare(g),c));};
  box(list,0,3.42,0,1.5,.08,1.1,0x3a3e40);for(const s of [-.5,.5]){bar([-.6,3.3,s],[-.6,3.45,s],.05,0x8d3b2c);bar([.6,3.3,s],[.6,3.45,s],.05,0x8d3b2c);}
  bar([-.55,3.5,0],[1.15,4.55,0],.055,0x2c2f31);bar([-.3,3.48,.12],[1.1,4.42,.12],.022,0x4d5154);
  for(const s of [-1,1])bar([1.15,4.55,s*.07],[-.35,5.62,s*.42],.026,0x35393b);bar([1.15,4.55,-.12],[1.15,4.55,.12],.05,0x2c2f31);
  for(const x of [-.5,-.22]){bar([x,5.70,-.62],[x,5.70,.62],.022,0x23272a);for(const s of [-1,1])bar([x,5.70,s*.62],[x,5.5,s*.86],.02,0x23272a);}bar([-.36,5.62,-.42],[-.36,5.62,.42],.024,0x35393b);
  return mergeGeometries(list);
}
function board(text){
  const c=document.createElement('canvas');c.width=512;c.height=96;const g=c.getContext('2d');g.fillStyle='#070707';g.fillRect(0,0,512,96);g.fillStyle='#ffa62b';g.font='700 66px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(text,256,51,480);
  g.fillStyle='rgba(0,0,0,.42)';for(let x=0;x<512;x+=5)g.fillRect(x,0,1.6,96);for(let y=0;y<96;y+=5)g.fillRect(0,y,512,1.6);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return new T.MeshStandardMaterial({color:0x222222,map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:1.5,roughness:.5});
}
export function tramFleet(city,count=5){
  const M=o=>{const m=new T.MeshStandardMaterial(o);radial(m,'fixture');return m;},end=endSection(),mid=midSection(),pan=pantograph(),inside=saloon();
  const paint=M({color:0xffffff,vertexColors:true,roughness:.3,metalness:.08,envMapIntensity:1.05}),window=M({map:inside,color:0xa8b2b6,roughness:.08,metalness:.25,emissive:0xffffff,emissiveMap:inside,emissiveIntensity:.05+1.0*look.dusk});
  const lamp=(c,p)=>M({color:0x1a1a1a,emissive:c,emissiveIntensity:p,roughness:.4}),head=lamp(0xfff4e2,2.2+1.4*look.dusk),tail=lamp(0xff1c10,1.1+.8*look.dusk),stop=lamp(0xff1c10,3.0),signs={mainS:board('UMKC'),mainN:board('Riverfront')};for(const m of Object.values(signs))radial(m,'fixture');
  const lampG=mergeGeometries([-1,1].map(s=>new T.BoxGeometry(.05,.1,.3).rotateY(s*-.62).translate(4.265,1.03,s*.78))),marker=mergeGeometries([-1,1].map(s=>new T.BoxGeometry(.06,.06,.12).translate(2.75,3.03,s*.5))),signG=new T.PlaneGeometry(1.1,.2).rotateY(Math.PI/2).rotateZ(.72).translate(3.51,2.5,0);
  const fleet=[];
  for(let i=0;i<count;i++){
    const root=new T.Group();root.name='Streetcar';root.userData.moves=1;root.visible=false;const parts=SECTIONS.map((_,k)=>{const g=new T.Group(),S=k===1?mid:end;if(k===2)g.userData.back=true;
      const add=(geo,mat,name)=>{const o=new T.Mesh(geo,mat);o.name='Streetcar '+name;o.receiveShadow=true;g.add(o);return o;};add(S.shell,paint,'body');add(S.glass,window,'windows');
      if(k===0){const p=add(pan,paint,'pantograph');p.position.x=-1.3-END/2+2.6+3.1;}
      if(k!==1){g.userData.front=add(lampG,k===0?head:tail,'lamps');add(marker,k===0?head:tail,'markers');g.userData.sign=add(signG,signs.mainS,'sign');}
      root.add(g);return g;});
    city.add(root);fleet.push({root,parts,car:null});
  }
  return {fleet,
    place(sim,c,slot,y){
      const f=fleet[slot];f.root.visible=true;f.car=c;
      SECTIONS.forEach((o,k)=>{const half=k===1?MID/2:END/2-1.2,a=sim.along(c,o+half),b=sim.along(c,o-half),g=f.parts[k];g.position.set((a[0]+b[0])/2,y,(a[1]+b[1])/2);g.rotation.y=Math.atan2(-(a[1]-b[1]),a[0]-b[0])+(k===2?Math.PI:0);
        if(g.userData.sign)g.userData.sign.material=signs[c.dir]||signs.mainS;if(k===2)g.userData.front.material=c.brake?stop:tail;});
    },
    hide(from){for(let i=from;i<fleet.length;i++)fleet[i].root.visible=false;}};
}
