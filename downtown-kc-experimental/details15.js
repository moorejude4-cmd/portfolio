import {mergeGeometries} from './vendor/addons/utils/BufferGeometryUtils.js';
import * as T from './vendor/three.module.js';
import {radial} from './hybrid.js';
export function details15(city,map,clay,normal){
 const stone=0xdbcdb6,trim=0xf0e2ca,iron=0x252429,glass=0x263339,brick=0x854638;
 const batches=new Map(),cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(.5,.5,1,16);
 const loc=new T.Object3D(),uv=[],pos=[];
 function put(g,x,y,z,w,h,d,c,yaw=0,tilt=0){
   loc.position.set(x,y,z);loc.rotation.set(0,yaw,tilt,'YXZ');loc.scale.set(w,h,d);loc.updateMatrix();
   if(!batches.has(g))batches.set(g,[]);
   batches.get(g).push([loc.matrix.clone(),new T.Color(c)]);
 }
 const box=(...args)=>put(cube,...args);
 function sign(id,x,y,z,w,h,a){
   for(const [i,j] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
     pos.push(x+(i-.5)*w*Math.cos(a),y+(j-.5)*h,z-(i-.5)*w*Math.sin(a));
     uv.push((id%4+.005+.99*i)/4,(Math.floor(id/4)+.5+(id===4?.22:id===3?.35:id===1?.69:.99)*(.5-j))/2);
   }
 }
 const th=x=>.058*(x+200),bay=47.5/8;
 const wall=(x,y,t,w,h,d,c)=>box(x,y,th(x)+t,w,h,d,c,-.058);
 // Arched spandrel with a through opening, plus a separate projecting archivolt.
 function arch(r,depth,rim){
   const s=new T.Shape();
   s.moveTo(r,0);s.absarc(0,0,r,0,Math.PI,false);
   if(rim)s.absarc(0,0,r+.24,Math.PI,0,true);
   else {s.lineTo(-bay/2,0);s.lineTo(-bay/2,3.22);s.lineTo(bay/2,3.22);s.lineTo(bay/2,0)}
   s.closePath();return new T.ExtrudeGeometry(s,{depth,curveSegments:16,bevelEnabled:false});
 }
 const surround=arch(2.19,.78,false),ring=arch(2.19,.23,true);
 for(let i=0;i<=8;i++){
   const x=-249.5+i*bay;
   wall(x,9.39,1.045,1.56,5.78,.77,stone);
   put(tube,x,9.83,th(x)+1.45,.87,4.6,.87,trim);
   for(const [y,w,h] of [[7.42,1.28,.4],[7.72,1.06,.2],[11.9,1.06,.24],[12.16,1.37,.25]])wall(x,y,1.46,w,h,1.01,trim);
   if(i===8)break;
   const a=x+bay/2;
   put(surround,a,12.25,th(a)+.67,1,1,1,stone,-.058);
   put(ring,a,12.25,th(a)+1.45,1,1,1,trim,-.058);
   wall(a,14.72,1.62,.4,.72,.39,trim);
   for(let j=0;j<12;j++){
     const u=x+.71+j*.41;
     put(tube,u,7.07,th(u)+1.34,.15,.92,.15,stone);
     wall(u,7.28,1.34,.21,.21,.21,trim);
   }
 }
 for(const y of [6.16,6.49,7.53,15.53,15.94])wall(-225.75,y,1.14,48,.24,1.32,trim);
 // Ground glazing looks into the existing storefront. The upper photo stays
 // behind the masonry reveals and supplies detail inside each window.
 const panes=new T.PlaneGeometry(),masonry=[];
 function mason(x,y,t,w,h,d,z=th(x)+t,yaw=-.058){
   const g=new T.BoxGeometry(w,h,d),p=g.attributes.position,n=g.attributes.normal,v=g.attributes.uv;
   for(let i=0;i<p.count;i++){
     const u=n.getX(i)?p.getZ(i)+t:p.getX(i)+x;
     v.setXY(i,u/3.84,(n.getY(i)?p.getZ(i)+t:p.getY(i)+y)/3.84);
   }
   masonry.push(g.rotateY(yaw).translate(x,y,z));
 }
 function pane(x,y,t,w,h,c){
   put(panes,x,y,th(x)+t,w,h,1,c,Math.PI-.058);
 }
 const span=39.15/9;
 for(let i=0;i<9;i++){
   const x=-202.2-(i+.5)*span;
   const door=i===1||i===4||i===7;
   wall(x,2.2,18.4,span,4.02,.13,0x524942);
   for(let j=-1;j<=1;j++){
     const u=x+j*1.15;
     pane(u,2.12,18.03,1.15,3.65,0x82999b);
     if(door&&j===0){
       wall(u,2.99,17.94,1.15,.08,.12,iron);
       wall(u+.36,1.41,17.83,.043,.73,.048,0xd4c5a4);
       wall(u,.38,17.96,1.1,.24,.1,iron);
     }else wall(u,.54,18.12,1.15,.64,.15,0x554c43);
   }
   for(const u of [-1.73,-.575,.575,1.73])wall(x+u,2.13,17.94,.084,3.78,.16,iron);
   wall(x,3.23,17.93,3.5,.085,.14,iron);
   mason(x-span/2+.21,2.16,17.96,.43,3.94,.6);
   mason(x+span/2-.21,2.16,17.96,.43,3.94,.6);
   // Continuous lintel and sill courses with a 48 cm return to the glass.
   mason(x,9.07,17.87,span+.014,2.32,.69);
   mason(x,4.88,17.87,span+.014,.68,.69);
   for(const side of [-1,1])mason(x+side*(span/2-.39),6.56,17.87,.79,2.7,.69);
   pane(x,6.56,18.005,2.8,2.69,0xa2b2b4);
   for(const u of [-1.39,-.46,.46,1.39])wall(x+u,6.56,17.96,.059,2.71,.1,0x443f39);
   wall(x,6.09,17.94,2.8,.079,.1,0x443f39);
   wall(x,5.21,17.68,2.91,.115,.53,0x958476);
 }
 wall(-221.775,4.29,17.59,39.22,.7,1.06,iron);
 wall(-217,4.29,17.01,5.64,.75,.14,iron);
 sign(4,-217,4.29,th(-217)+16.92,5.49,.72,Math.PI-.058);
 for(const texture of [clay,normal]){
   texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.anisotropy=4;
 }
 clay.colorSpace=T.SRGBColorSpace;
 function branch(x,y,z,len,r,a,level){
   const dx=-len*Math.sin(a),dy=len*Math.cos(a);
   put(tube,x+dx/2,y+dy/2,z,r,len,r,0x514337,0,a);
   if(level)for(const side of [-1,1])branch(x+dx,y+dy,z,len*(side>0?.68:.77),r*.61,a*.74+side*(.28+.18*Math.sin(x)),level-1);
 }
 for(const x of [-211,-219,-228])branch(x,.45,th(x)+15.98,2.6,.16,.06*Math.cos(x),5);
 // Dark directory on the north curb.
 box(-216,2.27,th(-216)+3.53,1.45,2.54,.33,iron,-.058);
 sign(5,-216,2.27,th(-216)+3.71,1.42,2.5,-.058);
 sign(5,-215.25,2.27,th(-216)+3.53,.32,2.5,Math.PI/2);
 const tw=x=>-141.87+.01745*(x+295.75);
 const twelve=(x,y,t,w,h,d,c)=>box(x,y,tw(x)+t,w,h,d,c,-.01745);
 for(let i=0;i<=19;i++){
   const x=-273.4+i*3.96;
   twelve(x,2.87,-10.33,.47,5.36,.59,0x83817e);
   if(i<19)twelve(x+1.98,2.59,-10.38,.073,4.7,.16,iron);
 }
 twelve(-235.8,5.18,-10.24,75.4,.46,.65,0x898886);
 twelve(-236,2.51,-9.93,6.66,4.7,.32,iron);
 for(let i=0;i<19;i++)twelve(-236,2.57+i*.124,-9.73,6.55,.059,.1,0x787779);
 for(const x of [-239.35,-232.65])twelve(x,2.48,-9.78,.45,4.73,.51,0x797673);
 put(new T.CylinderGeometry(.49,.49,.09,8).rotateZ(Math.PI/2),-237.5,1.73,tw(-237.5)-9.51,1,1,1,0xb02320);
 sign(3,-237.56,1.73,tw(-237.5)-9.51,.82,.39,-Math.PI/2);
 const way=tw(-247)-7.6;
 box(-247,2.11,way,.18,4.11,.18,iron);
 box(-247,3.63,way,.2,2.49,1.9,0x152752);
 sign(0,-247.11,3.63,way,1.86,2.43,-Math.PI/2);
 for(let i=0;i<=15;i++){
   const x=-273.25+i*4.71;
   twelve(x,5.07,10.5,.54,9.89,.69,0x48484e);
 }
 const bus=tw(-245)+7.74;
 box(-245,3.09,bus,.68,5.77,1.16,0x222634);
 sign(1,-245.36,4.37,bus,1.12,3.1,-Math.PI/2);
 sign(2,-245.36,2.34,bus,1.12,.83,-Math.PI/2);
 // North-facing curtain wall. An inset dark liner replaces the solid block.
 const street=x=>161.89+.065*(x+310);
 const office=(x,y,t,w,h,d,c)=>box(x,y,street(x)+t,w,h,d,c,-.065);
 office(-342,10.12,.92,64.93,20,.14,0x293439);
 mason(-342,1.99,0,64.8,3.86,.22,street(-342),-.065);
 // Carry the same courses back to the surveyed podium behind the corner.
 const back=167.37;
 const side=(y,x,h,w,c)=>box(x,y,back,w,h,10.9,c);
 mason(-310.4,1.99,0,10.9,3.86,.22,back,Math.PI/2);
 side(10.12,-311.1,20,.14,0x293439);
 const edge=0xcfc4a9,rail=0xadafa8;
 for(const end of [-373.96,-310.04])office(end,10.1,.34,1.22,20.2,1.05,edge);
 side(19.92,-310.52,.65,.77,edge);
 office(-342,19.92,.34,64.98,.65,1.05,edge);
 for(let row=0;row<5;row++){
   const y=3.94+row*3.13;
   office(-342,y+.54,-.075,62.94,1.08,.16,0x788384);
   put(panes,-342,y+2.1,street(-342)-.16,62.94,2.06,1,0x819a9f,Math.PI-.065);
   side(y+.54,-310.37,1.08,.16,0x788384);
   put(panes,-310.28,y+2.1,back,10.9,2.06,1,0x819a9f,Math.PI/2);
   for(const h of [0,1.08])side(y+h,-310.22,.087,.125,rail);
   for(const h of [0,1.08])office(-342,y+h,-.21,63,.087,.125,rail);
 }
 for(let i=0;i<=44;i++)office(-373.35+i*62.7/44,11.76,-.21,.056,15.7,.13,rail);
 for(let j=0;j<=8;j++)box(-310.21,11.76,back-5.44+j*1.36,.13,15.7,.056,rail);
 const red=new T.MeshStandardMaterial({map:clay,normalMap:normal,normalScale:new T.Vector2(.58,.58),roughness:.87});
 radial(red,'fixture');
 const facade=new T.Mesh(mergeGeometries(masonry),red);
 facade.name='13th and 14th • brick';facade.receiveShadow=facade.castShadow=true;city.add(facade);
 masonry.forEach(g=>g.dispose());
 for(const [g,list] of batches){
   const m=g===panes?new T.MeshStandardMaterial({
     transparent:true,opacity:.69,depthWrite:false,metalness:.62,roughness:.095,envMapIntensity:1.5
   }):new T.MeshStandardMaterial({roughness:.8});
   radial(m,'fixture');
   const o=new T.InstancedMesh(g,m,list.length);
   list.forEach(([matrix,c],i)=>{o.setMatrixAt(i,matrix);o.setColorAt(i,c)});
   o.castShadow=g!==panes;o.receiveShadow=true;o.name='Phase 15 • frontage';city.add(o);
 }
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 const m=new T.MeshBasicMaterial({map});radial(m,'fixture');city.add(new T.Mesh(g,m));
}
