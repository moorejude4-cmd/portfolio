import * as T from './vendor/three.module.js';
import {radial} from './hybrid.js';
import {repair} from './street-repairs.js';

// Survey grid prior to geo-frame alignment. Decorations have no physics proxies.
export async function walnut(owner,batches,loader){
 const steel=0x37393a,cream=0xbfb8a9,al=0x929696;
 const lists=new Map(),cube=new T.BoxGeometry(),glass=new T.BoxGeometry();
 const temp=new T.Object3D();
 function box(x,y,z,w,h,d,c,g=cube,yaw=-.058){
   if(!lists.has(g))lists.set(g,[]);
   temp.position.set(x,y,z);temp.rotation.y=yaw;temp.scale.set(w,h,d);temp.updateMatrix();
   lists.get(g).push([temp.matrix.clone(),new T.Color(c)]);
 }
 const noise=(x,z)=>.64+.19*Math.sin(x*.48+z*.29)+.17*Math.cos(z*.62-x*.19);
 // East side faces towards negative X, with image left at the north end.
 function band(id,X,a,b,lo,hi,n=1,shade=.36,cross=false){
   const q=batches['wal-'+id]??={owner,vertices:[],uv:[],colors:[]};
   const length=Math.abs(b-a),count=Math.ceil(length*2);
   function point(i,t){
     const f=i/count,u=a+(b-a)*f,x=cross?u:X(u),z=cross?X(u):u,y=lo+t*(hi-lo);
     const grime=noise(x,z)*(.48*Math.exp(-2.3*(y-.2))+.25*Math.exp(-2*length*Math.min(f,1-f)));
     const c=(1-grime)*(1-shade*Math.exp(-2.5*(hi-y)));
     q.vertices.push(x,y,z);q.uv.push(n*f,1-t);q.colors.push(c,c,c);
   }
   const cuts=[0,.04,.11,.26,.58,.8,.93,.98,1];
   for(let i=0;i<count;i++)for(let j=1;j<cuts.length;j++){
     const l=cuts[j-1],h=cuts[j];
     point(i,h);point(i,l);point(i+1,l);point(i,h);point(i+1,l);point(i+1,h);
   }
 }
 function road(X,a,b,width,opacity){
   const g=new T.PlaneGeometry(width,b-a,6,Math.ceil((b-a)/2)).rotateX(-Math.PI/2);
   const p=g.attributes.position,v=g.attributes.uv,colors=[];
   for(let i=0;i<p.count;i++){
     const z=p.getZ(i)+(a+b)/2,u=p.getX(i),x=X(z)+u;
     p.setXYZ(i,x,.077,z);
     v.setXY(i,u/27+.36+.21*Math.sin(z*.133),z/28+.12*Math.sin(x*.35));
     colors.push(1,1,1,noise(x,z));
   }
   g.setAttribute('color',new T.Float32BufferAttribute(colors,4));
   const m=new T.MeshBasicMaterial({map:repair,opacity,vertexColors:true,transparent:true,premultipliedAlpha:true,blending:T.MultiplyBlending,depthWrite:false,toneMapped:false});
   radial(m,'surface');const o=new T.Mesh(g,m);o.name='Walnut • road wear';o.renderOrder=3;owner.add(o);
 }
 function frames(X,a,b,lo,hi,count,side,trim=al){
   const w=(b-a)/count;
   for(let i=0;i<count;i++){
     const z=a+(i+.5)*w;
     box(X(z)+side*.06,(lo+hi)/2,z,.052,hi-lo,w-.08,0x809599,glass);
   }
   for(let i=0;i<=count;i++){
     const z=a+i*w;box(X(z)+side*.14,(lo+hi)/2,z,.21,hi-lo,.084,trim);
   }
   for(const y of [lo,hi])box(X((a+b)/2)+side*.15,y,(a+b)/2,.31,.13,b-a,trim);
 }
 async function panel(id,x,y,z,width,height,yaw){
   const map=await loader.loadAsync('./assets/wal-'+id+'.ktx2');
   map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
   const m=new T.MeshBasicMaterial({map,side:id==='way'?T.FrontSide:T.DoubleSide});radial(m,'fixture');
   const g=new T.PlaneGeometry();
   const uv=g.attributes.uv;for(let j=0;j<uv.count;j++)uv.setY(j,1-uv.getY(j));
   const o=new T.Mesh(g,m);o.position.set(x,y,z);o.rotation.y=yaw;o.scale.set(width,height,1);
   o.name='Walnut • '+id;owner.add(o);
 }
 // Plain lettering on the County Road Ice House wall facing Walnut.
 function countyRoad(x,y,z){
   const c=document.createElement('canvas');c.width=1024;c.height=300;
   const g=c.getContext('2d');g.fillStyle='#1d1b1a';g.fillRect(0,0,1024,300);
   g.textAlign='center';g.textBaseline='middle';
   g.font='700 142px Arial';g.fillStyle='#ffc46b';g.fillText('COUNTY ROAD',512,98,960);
   g.font='700 104px Arial';g.fillStyle='#5b9dff';g.fillText('ICE HOUSE',512,222,700);
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
   const m=new T.MeshBasicMaterial({map});radial(m,'fixture');
   const o=new T.Mesh(new T.PlaneGeometry(5.6,1.64),m);
   o.position.set(x-.44,y,z);o.rotation.y=-Math.PI/2-.055;o.name='Walnut • County Road sign';owner.add(o);
   box(x-.2,y,z,.44,1.76,5.72,0x24211f,cube,-.055);
 }
 // 13th to 14th
 const west=z=>-101.02-.055*(z-24),east=z=>-82.8-.056*(z-28);
 const center=z=>-91.2-.063*z;
 road(center,23,154,8.4,.145);
 // Copaken service frontage, with a deep reveal and individual grille slats.
 box(west(62.5)-.09,2.89,62.5,.12,5.34,15,0x343638);
 band('grille',west,70,55,.23,5.52,2,.52);
 band('stone',west,100,49,5.56,7.24,8);
 band('bay',west,100,71,.28,5.55,5,.44);
 for(const z of [54.8,62.5,70.2,76.8,82.6,88.4,94.2,100]){
   box(west(z)+.25,2.93,z,.71,5.46,.58,cream);
 }
 for(let j=0;j<33;j++)box(west(62.5)+.12,.44+j*.151,62.5,.13,.044,14.6,al);
 box(west(75)+.29,5.56,75,.83,.24,51,cream);
 frames(west,71,100,.42,4.73,10,1);
 // East-side commercial bays. The ground floor stops at z 83.5 so the current
 // businesses at 1333 (Guy Fieri's) and 1331 (Mosaic) keep their own storefronts.
 // The 2018 photos show Cleaver & Cork there, which has since closed.
 band('lobby',east,68,83.5,.29,5.4,3);
 frames(east,68,83.5,.3,5.31,10,-1,steel);
 for(let i=0;i<2;i++){
   const h=5.44+2.72*i;
   box(east(82)-.18,h,82,.31,.51,28,cream);
   frames(east,68,96,h+.25,h+2.45,18,-1);
 }
 for(const z of [68,75,83])box(east(z)-.23,2.89,z,.63,5.45,.48,cream);
 countyRoad(-89.2,4.35,150);
 const sw=z=>-107.04-.073*(z-120);
 band('corner',sw,151,142,.28,4,2,.6);
 frames(sw,142,151,.31,3.99,6,1);
 box(sw(146.5)+.89,4.04,146.5,2.23,.31,9.6,0x382f2b);
 box(sw(146.5)+1.97,4.07,146.5,.12,.089,9.63,0xe8bb59);
 // Southbound approach
 const diamond=new T.BoxGeometry().rotateZ(Math.PI/4);
 box(center(101)-5.6,2.18,101,.076,4,.076,steel);
 box(center(101)-5.6,3.44,101,.78,.78,.064,0xe6a231,diamond);
 box(center(101)-5.6,3.39,100.95,.36,.36,.047,0xa92c22,diamond);
 box(center(154),.083,154,9,.004,.32,0xe0ded6);
 box(-104.65,.72,146,.76,1,.72,steel);
 box(-104.65,1.29,146,.84,.14,.81,0x222328);
 // 14th to Truman. Two Light west face, from the service door to the canopy.
 const stone=z=>-95.41-.058*(z-216);
 const sand=0xd3c9b8;
 road(center,178,251,9.2,.19);
 for(const [a,b] of [[216,220],[226,237],[237,241]]){
   band('entry',stone,a,b,.22,4.88,Math.round((b-a)/4.5),.48);
   frames(stone,a,b,.4,4.19,Math.round((b-a)/2),-1,al);
 }
 band('overhead',stone,220,226,.21,4.88);
 for(let i=1;i<8;i++)box(stone(223)-.042,.22+.58*i,223,.07,.038,5.95,al);
 for(const z of [216,220,226,231.5,237,241])box(stone(z)-.12,2.62,z,.68,4.91,.56,sand);
 band('limestone',stone,216,241,4.88,8.78,5);
 for(let j=0;j<10;j++){
   const z=216+2.5*j;
   for(const h of [5.75,9.28,13.38,17.48]){
     const top=h+(h<6?2.18:3.44);
     frames(stone,z+.43,z+2.07,h,top,1,-1,al);
     box(stone(z)-.12,(h+top)/2,z,.58,top-h,.87,sand);
   }
 }
 for(let j=0;j<3;j++){
   const h=9.28+4.1*j;
   band('vent',stone,216,241,h,h+3.44,10);
   box(stone(228.5)-.1,h-.33,228.5,.59,.66,25,sand);
 }
 box(stone(228.5)-.17,5,228.5,.73,.34,25,sand);
 box(stone(228.5)-.15,21.18,228.5,.72,.57,25,sand);
 for(const h of [2.51,6.86,11,15.1,19.2])box(stone(241)-.14,h,241,.62,4.21,.66,sand);
 // Set back the glass under the entrance canopy.
 band('entry',stone,241,251.6,.24,5,3,.78);
 frames(stone,241,251.6,.27,4.95,7,-1,steel);
 box(stone(246.3)-.97,5.04,246.3,2.8,.31,11,steel);
 box(stone(251.6)-.33,2.55,251.6,1,5,.87,sand);
 const pole=-100.5;
 box(pole,1.69,251.3,.125,3.16,.125,steel);
 await panel('way',pole,2.94,251.39,1.55,.49,-.058);
 const pub=z=>-91.66-.058*(z-184);
 band('pub',pub,192,208,.27,6.95,3);
 band('mark',pub,208,214,1.13,5.12);
 for(let i=0;i<3;i++){
   const z=192+i*16/3;
   frames(pub,z+.45,z+4.8,1.69,2.96,3,-1,steel);
   frames(pub,z+.54,z+4.72,4.58,6.3,3,-1,steel);
   box(pub(z+2.66)-.52,3.12,z+2.66,1.42,.19,4.74,steel);
   box(pub(z+2.66)-.12,2.98,z+2.66,.23,.15,4.71,0x201f1e);
 }
 const back=z=>-111.22-.058*(z-179),wing=z=>-112.56-.058*(z-191);
 band('red',back,190.4,185,.22,5.09);
 band('brickwing',wing,209.9,191,.24,9.88);
 frames(wing,192,209,4.33,8.33,10,1,steel);
 // South-facing historic end wall. Keep the newer podium in front of it.
 band('mural',x=>210.06+.058*(x+114.5),-133,-114.55,2.24,9.94,1,.16,true);
 // Truman approach lane and right-turn arrow
 box(-106.16,.086,249.2,9.52,.006,.43,0xdad8cc);
 box(-107.45,.086,240.3,.12,.006,17.3,0xdad8cc);
 box(-109.08,.086,243,.32,.007,2.9,0xdad8cc);
 box(-109.56,.086,244.33,1.33,.007,.31,0xdad8cc);
 for(const r of [-1,1])box(-110.03,.086,244.33+.35*r,.95,.006,.28,0xdad8cc,cube,-.78*r);
 for(const [g,list] of lists){
   const m=new T.MeshStandardMaterial(g===glass?{transparent:true,opacity:.47,depthWrite:false,roughness:.14,metalness:.56,envMapIntensity:1.45}:{roughness:.84});
   radial(m,'fixture');const o=new T.InstancedMesh(g,m,list.length);
   list.forEach(([matrix,color],i)=>{o.setMatrixAt(i,matrix);o.setColorAt(i,color)});
   o.name='Walnut • '+(g===glass?'vision glass':'street detail');
   o.castShadow=g!==glass;o.receiveShadow=true;owner.add(o);
 }
}
