import {visitKC} from './visit-kc.js';
// Photo pass, in the original city grid. All additions are visual only.
import * as T from './vendor/three.module.js';
import {radial} from './hybrid.js';
export function baltimore(city){
 const batches=new Map(),unit=new T.BoxGeometry(),Y=new T.Vector3(0,1,0);
 const B=z=>-284.87-.054*z;
 function box(x,y,z,w,h,d,color,angle=0,kind='stone'){
   if(!batches.has(kind))batches.set(kind,[]);
   batches.get(kind).push([new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromAxisAngle(Y,angle),new T.Vector3(w,h,d)),new T.Color(color)]);
 }
 function along(u,y,z,w,h,d,color,kind){box(B(z)+u,y,z,w,h,d,color,-.054,kind)}
 function finish(){
  for(const [kind,list] of batches){
   const m=new T.MeshStandardMaterial(kind==='glass'?{metalness:.48,roughness:.24}:{roughness:.86});
   if(kind==='asphalt')Object.assign(m,{transparent:true,opacity:.94,depthWrite:false});
   if(kind==='paving')Object.assign(m,{transparent:true,opacity:.45,depthWrite:false});
   radial(m,'fixture');
   const o=new T.InstancedMesh(unit,m,list.length);
   list.forEach(([matrix,color],i)=>{o.setMatrixAt(i,matrix);o.setColorAt(i,color)});
   o.name='Baltimore • '+kind;o.receiveShadow=true;o.castShadow=kind!=='paint';city.add(o);
  }
 }
 function paving(a,b,width=7){
   const z=(a+b)/2,l=b-a;
   along(0,.063,z,width,.004,l,0x777573,'paving');
   for(const u of [-.14,.14])along(u,.071,z,.104,.006,l,0xd6a245,'paint');
 }
 // 12th–13th. Reconstruct only the visible street elevations.
 paving(-136,-5);
 const metal=0x38393b,stone=0xc9c1ac;
 function bays(u,a,b,count,base,h,glass,trim){
   const stride=(b-a)/count,sign=Math.sign(u);
   for(let i=0;i<count;i++){
    const z=a+(i+.5)*stride;
    along(u,base+h/2,z,.14,h,stride-.08,glass,'glass');
    for(const t of [-.48,0])along(u-sign*.1,base+h/2,z+t*stride,.145,h,.075,trim);
   }
 }
 along(-10.35,8.15,-84,3.8,16.3,90,0x915f49);
 bays(-8.36,-125,-84,10,.37,3.86,0x394346,metal);
 for(const z of [-77,-69,-61,-53,-45]){
   along(-8.36,2.25,z,.25,4.14,7.46,0x292728);
   for(let j=-3;j<=3;j++)along(-8.17,2.24,z+j,.12,4,.05,0x544d47);
 }
 for(let i=0;i<3;i++){
   along(-8.4,6.85+i*3.54,-83,.21,3.18,87,0x443738);
   for(let j=0;j<13;j++)along(-8.19,5.45+i*3.54+j*.227,-83,.19,.062,87,0x76594a);
 }
 for(let j=-122;j<-40;j+=8)along(-8.17,10.22,j,.38,11.2,.38,0x936553);
 along(-8.19,4.5,-82,.46,.29,86,0xb39b83);
 along(-10.23,9.1,-22,3.6,18.2,34,0xb3a08a);
 bays(-8.32,-38,-6,8,1,4.05,0x393736,metal);
 for(const y of [7.2,10.7,14.2])bays(-8.34,-38,-6,11,y,2.19,0x40454b,0x83705d);
 for(let z=-38;z<-5;z+=4)along(-8.14,3.2,z,.56,6,.64,stone);
 along(-8,6.31,-22,.82,.36,34,stone);
 // Midland Building ground floor and pale window piers.
 bays(7.91,-52,-6,14,.42,4,0x537076,metal);
 for(let z=-51;z<-6;z+=3.25)along(7.79,8.55,z,.37,7.2,.26,0xd3cdbf);
 along(7.76,4.74,-29,.6,.55,46,0xd0c7b7);
 for(const z of [-74,-43,-24]){
  along(-4.55,3,z,.13,5.63,.13,metal);
  along(-4.55,5.81,z,.42,.56,.42,0x353337);
 }

 for(let z=-36;z<-5;z+=4)for(let i=0;i<15;i++){
  const t=(i+.5)*Math.PI/15;
  along(-8.18,4.12+Math.sin(t)*.88,z+Math.cos(t)*1.72,.28,.27,.41,stone);
 }

 function sign(x,y,z,w,h,yaw,lines,bg,ink){
  const c=document.createElement('canvas');c.width=512;c.height=Math.round(512*h/w);
  const ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height);
  ctx.fillStyle=ink;ctx.font='bold '+Math.floor(.78*c.height/lines.length)+'px Arial';
  ctx.textAlign='center';ctx.textBaseline='middle';
  lines.forEach((s,i)=>ctx.fillText(s,256,c.height*(i+.5)/lines.length,464));
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const m=new T.MeshStandardMaterial({map});radial(m,'fixture');
  const o=new T.Mesh(new T.PlaneGeometry(w,h),m);o.rotation.y=yaw;o.position.set(x,y,z);city.add(o);
 }
 // 13th–14th. President's projecting canopy, parking gateway and low red-brick storefront.
 along(0,.068,80,9,.002,136,0x777a7e,'asphalt');
 along(6.38,4.4,128,4.18,.5,35,0x2a2b30);
 along(4.28,4.62,128,.14,.1,35,0xb69662);
 for(let z=113;z<146;z+=6)along(4.55,2.28,z,.16,4.18,.16,metal);
 along(7.62,4.34,78,2.45,.21,37,0x1b3953);
 along(6.39,4.39,78,.09,.32,37,0x377cb7);
 visitKC(city,along,B);
 bays(8.73,60,96,8,.7,3.46,0x516063,0x979282);
 for(let z=62;z<96;z+=4.6)along(8.61,2.42,z,.32,3.94,.27,0x977e6b);
 along(-9.2,2.33,94,.31,4.48,10.4,0x272427);
 along(-8.97,4.72,94,.68,.54,11,0xab9884);
 for(const z of [88.8,99.2])along(-8.82,2.37,z,.96,4.55,.74,0xbda990);
 along(-4.22,.33,97,.85,.25,.5,0x97866c);
 along(-4.22,1.06,97,.93,1.32,.11,0xe0deca);
 sign(B(97)-4.22,1.06,96.93,.91,1.31,Math.PI,['EVENT','PARKING','←','ENTER','HERE'],'#efeede','#263755');
 sign(B(97)-4.22,1.06,97.07,.91,1.31,0,['P','→'],'#efeede','#263755');

 // 14th–Truman. North-facing frames show the hotel return and signal at 14th.
 along(0,.068,205,9,.002,80,0x9c9991,'paving');
 for(let z=171;z<243;z+=6.5)along(0,.075,z,9,.004,.029,0x524e49,'paint');
 along(0,.076,164.6,9.7,.006,.28,0xdedbcf,'paint');
 box(-280.68,4.27,149.6,6.8,.86,2.5,0xefe0bc,-.058);
 box(-280.68,4.8,149.64,6.85,.19,2.54,0x825445,-.058);
 const bulbs=new T.InstancedMesh(new T.SphereGeometry(.073,8,6),new T.MeshBasicMaterial({color:0xffda91}),24);
 for(let i=0;i<24;i++){const u=(i%12-5.5)*.55;bulbs.setMatrixAt(i,new T.Matrix4().makeTranslation(-280.68+u,3.824,149.04+Math.floor(i/12)*1.56+.058*u))}
 bulbs.name="President • canopy lamps";radial(bulbs.material,"fixture");city.add(bulbs);
 for(const x of [-283.51,-277.96])box(x,2,150.47,.23,3.8,.23,0xbba98b);
 function mast(x,z,dir){
  box(x,3.28,z,.21,6.22,.21,metal);
  box(x+dir*2.91,5.84,z,.104,.104,5.92,metal,Math.PI/2);
  box(x+dir*5.74,5.33,z,.46,1.36,.36,0x222325);
  for(let j=0;j<3;j++)box(x+dir*5.74,5.73-.4*j,z+.19,.238,.24,.035,j===2?0x13835e:0x121f1d);
 }
 mast(-287.6,148.9,-1);
 // Fence and paving boundary only. No predicted development behind it.
 for(const u of [-6.3,6.3]){
  along(u,1.23,269,.093,2.12,24,0x616467);
  for(let z=257;z<=281;z+=3)along(u,1.25,z,.14,2.32,.093,0xb4b5ad);
  along(u,2.34,269,.135,.085,24,0xacaead);
 }

 // 12th, looking east. Only the visible lower wall and windows are represented.
 function cross(x,y,z,l,h,d,c,k){box(x,y,z,l,h,d,c,-.01745,k)}
 const tw=x=>-141.87+.01745*(x+295.75);
 cross(-236,.074,tw(-236),81,.004,12.65,0x626468,'paint');
 for(let x=-273;x<-198;x+=9)for(const off of [-2,2])
   cross(x,.081,tw(x)+off,3,.004,.127,0xe9e6dc,'paint');
 for(const [x,l,h,col] of [[-254,39,10,0xb1aea7],[-226,17,8,0xc0afa0],[-206,23,11,0xccc1ad]]){
   cross(x,h/2,tw(x)-12,l,h,2.6,col);
   const cnt=Math.floor(l/4),s=l/cnt;
   for(let j=0;j<cnt;j++){
    const t=x-l/2+s*(j+.5);
    for(const y of [2.65,6.7]){
     cross(t,y,tw(t)-10.64,s-.71,y<4?4.5:2.48,.15,0x354044,'glass');
     cross(t,y,tw(t)-10.53,.079,y<4?4.5:2.48,.09,metal);
    }
   }
 }
 for(const x of [-250,-229,-210]){
   cross(x,3,tw(x)-7.52,.15,5.72,.15,metal);
   cross(x,5.86,tw(x)-7.52,.43,.5,.43,metal);
 }
 cross(-247,3.42,tw(-247)-7.6,.14,2.06,1.07,0x1c2d49);
 cross(-245,2.3,tw(-245)+7.74,.55,4.26,.96,metal);
 cross(-245,4.96,tw(-245)+7.74,.55,2.4,.96,0x152959);

 // 13th westbound. 182688723729005.
 const th=(x,y,offset,l,h,d,c,k)=>box(x,y,9.6+.058*(x+200)+offset,l,h,d,c,-.058,k);
 th(-238,.074,0,76,.003,9.9,0x656360,'paint');
 for(const u of [-1.62,1.62])for(let x=-274;x<-201;x+=7.2)
   th(x,.079,u,3.38,.004,.108,0xe3dfd2,'paint');
 for(const x of [-204,-209,-214,-219,-224,-229,-234,-239,-244,-249]){
   th(x,3.09,-9.38,4.96,5.8,.24,0xd1c8b7);
   for(let i=0;i<7;i++)th(x,2.94+i*.42,-9.25,4.97,.024,.052,0x94897d);
   th(x,4.53,-9.18,.86,1.38,.14,0x424649,'glass');
   th(x,1.61,-9.19,3.72,2.72,.17,0x323937,'glass');
   for(const t of [-1.79,-.61,.61,1.79])th(x+t,1.63,-9.05,.083,2.82,.19,metal);
 }
 th(-215.8,3.27,-8.58,13.3,.38,1.68,0x2a2925);
 th(-215.8,3.08,-7.77,12.65,.058,.08,0xffd787);
 for(let x=-209;x>=-220;x-=2.2)th(x,.79,-6.88,.097,1.15,.097,metal);
 for(const x of [-211,-219]){
  th(x,.51,6.38,3.2,.58,1.03,0x898478);
  th(x,.817,6.38,2.87,.048,.81,0x4f4739);
 }
 th(-215,.72,6.19,1.11,1,.8,0x292d30);
 th(-215,1.25,6.19,1.16,.13,.86,0x191e20);

 // 14th westbound. Catenary lights and the longer pale planter surrounds.
 const four=x=>161+.059*(x+210);
 for(let i=0;i<3;i++){
  const x=-222.5-24*i;
  box(x,.068,four(x),24,.003,6.66,0xa39e95,-.059,'paving');
 }
 const shades=[],cords=[];
 for(const x of [-220.85,-232.55,-251.85,-262.95]){
   const z=four(x);
   box(x,6.73,z,.024,.026,14.8,metal,-.059);
   for(const dz of [-1.58,1.58]){
     const u=x-.059*dz,v=z+dz;
     box(u,6.44,v,.041,.6,.041,metal);
     shades.push([u,6.16,v]);cords.push([u,5.96,v]);
   }
 }
 for(const [pts,geo,color] of [[shades,new T.CylinderGeometry(.105,.36,.23,16),0x322f2a],[cords,new T.CylinderGeometry(.206,.13,.215,12),0xcac6af]]){
   const m=new T.MeshStandardMaterial({color});radial(m,'fixture');
   const o=new T.InstancedMesh(geo,m,pts.length);o.name='14th • suspended lights';
   pts.forEach((p,i)=>o.setMatrixAt(i,new T.Matrix4().makeTranslation(...p)));city.add(o);
 }
 for(const [x,z] of [[-217.414,156.856],[-225.477,156.417],[-233.539,155.978]]){
   box(x,.51,z,3.88,.56,1.24,0xc2bfb5,-.055);
   box(x,.808,z,3.72,.067,1.11,0x6b593c,-.055);
 }

 // BLOCKS
 finish();
}
