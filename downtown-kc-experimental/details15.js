import * as T from './vendor/three.module.js';
import {radial} from './hybrid.js';
export function details15(city,map){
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
 // Brick bays and bare trees on the opposite sidewalk.
 wall(-221.8,2.23,18.33,39.4,4.35,.36,brick);
 for(let i=0;i<9;i++){
   const x=-204.38-i*4.35;
   for(let j=0;j<2;j++)sign(6,x-2.11,1.23+j*1.95,th(x-2.11)+18.08,.54,1.96,Math.PI-.058);
   wall(x,2.11,18.05,3.71,3.65,.15,glass);
   for(const u of [-1.83,-.62,.62,1.83])wall(x+u,2.14,17.93,.084,3.72,.13,iron);
   wall(x,3.13,17.93,3.67,.09,.12,iron);
   wall(x,4.19,17.65,4.35,.38,1.03,iron);
 }
 wall(-217,4.24,17.06,5.64,.86,.29,iron);
 sign(4,-217,4.24,th(-217)+16.88,5.49,.8,Math.PI-.058);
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
 // West of Baltimore, aligned with the existing office podium.
 const office=(x,y,t,w,h,d,c)=>box(x,y,161.89+.065*(x+310)+t,w,h,d,c,-.065);
 office(-342,10.2,3.08,65,20.4,6,0xc7bda7);
 office(-342,1.99,.037,64.8,3.86,.18,brick);
 for(let i=0;i<32;i++)for(let j=0;j<2;j++){
   const x=-373.4+i*2.025;
   sign(6,x,1.025+j*1.91,161.89+.065*(x+310)-.066,2.031,1.92,Math.PI-.065);
 }
 for(let row=0;row<5;row++){
   const y=5.53+row*3.1;
   office(-342,y,-.12,61.3,2.94,.16,0x34484c);
   office(-342,y-1.5,-.28,61.6,.24,.54,0xb2ae9b);
 }
 for(let i=0;i<=43;i++)office(-372.6+i*1.422,11.69,-.28,.049,15.52,.22,0xbdb8a8);
 for(const [g,list] of batches){
   const m=new T.MeshStandardMaterial({roughness:.8});
   radial(m,'fixture');
   const o=new T.InstancedMesh(g,m,list.length);
   list.forEach(([matrix,c],i)=>{o.setMatrixAt(i,matrix);o.setColorAt(i,c)});
   o.castShadow=o.receiveShadow=true;o.name='Phase 15 • frontage';city.add(o);
 }
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 const m=new T.MeshBasicMaterial({map});radial(m,'fixture');city.add(new T.Mesh(g,m));
}
