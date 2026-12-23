// Phase 23. Draws the cars and buses that traffic.js drives. Instanced, so the whole street costs
// a fixed handful of draws. Vehicle shapes are generic: no makes, plates, route numbers or logos.
import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/addons/utils/BufferGeometryUtils.js';
import {loadModel} from './asset-loader.js';
import {gridToLocal} from './geo-frame.js';
import {radial} from './hybrid.js';
import {look} from './hours.js';
import {options} from './options.js';
import {sunDirection} from './live-render.js';
import {createTraffic,KINDS} from './traffic.js';
import {buildSignals,clock} from './signals.js';
import {tramFleet} from './tram.js';
const ROAD=.062,WHEEL=.34;

function paintAll(g,hex){const c=new T.Color(hex),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([c.r,c.g,c.b],i*3);g.setAttribute('color',new T.BufferAttribute(a,3));return g;}
const plain=g=>{const o=g.index?g.toNonIndexed():g;for(const k of Object.keys(o.attributes))if(!['position','normal','color'].includes(k))o.deleteAttribute(k);return o;};

// One wheel, axle along Z, outer face at +Z: tire, dark barrel, ten slim spokes, rim lip and hub.
function alloyWheel(){
  const list=[],W=.12,tire=new T.LatheGeometry([[.23,-W],[.315,-W],[.34,-W*.72],[.34,W*.72],[.315,W],[.25,W]].map(([r,y])=>new T.Vector2(r,y)),28).rotateX(Math.PI/2);
  list.push(paintAll(plain(tire),0x17181a),paintAll(plain(new T.CylinderGeometry(.25,.25,.02,24).rotateX(Math.PI/2).translate(0,0,W-.055)),0x1b1d1f));
  list.push(paintAll(plain(new T.TorusGeometry(.246,.013,6,28).translate(0,0,W-.004)),0xc3c6c9),paintAll(plain(new T.CylinderGeometry(.052,.06,.05,12).rotateX(Math.PI/2).translate(0,0,W-.025)),0xb4b7ba));
  for(let i=0;i<10;i++){const a=(i/10)*Math.PI*2+(i%2?-.09:.09);list.push(paintAll(plain(new T.BoxGeometry(.2,.026,.03).translate(.142,0,W-.026).rotateZ(a)),0xb9bcbf));}
  return mergeGeometries(list);
}

// Low-floor city bus: 12.2 m body, dark glass band, red front and roof over gray, as on 12th in 2024.
function busParts(){
  const RED=0xa81d22,GRAY=0x8d9196,DARK=0x3f4448,INK=0x101315,list=[],glass=[];
  const box=(x,y,z,w,h,d,c,out=list)=>out.push(paintAll(plain(new T.BoxGeometry(w,h,d).translate(x,y,z)),c));
  // Rounded body cross-section swept along the length, with the ends pulled in a little.
  const ring=[];const W=1.275,B=.33,H=3.02,R=.26;ring.push([-W,B],[W,B]);for(let i=0;i<=5;i++){const a=i*Math.PI/10;ring.push([W-R+R*Math.cos(a),H-R+R*Math.sin(a)]);}for(let i=0;i<=5;i++){const a=Math.PI/2+i*Math.PI/10;ring.push([-W+R+R*Math.cos(a),H-R+R*Math.sin(a)]);}
  const cuts=[[-6.08,.90],[-5.98,.97],[-5.8,1],[-2.2,1],[1.6,1],[2.6,1],[5.75,1],[6.0,.965],[6.12,.88]],p=[],col=[],c=new T.Color();
  const tri=(a,b,d,hex)=>{c.set(hex);for(const q of [a,d,b]){p.push(...q);col.push(c.r,c.g,c.b);}};
  const at=(k,i)=>{const [x,s]=cuts[k],[z,y]=ring[i%ring.length];return [x,B+(y-B)*(s*.5+.5),z*s];};
  for(let k=0;k<cuts.length-1;k++)for(let i=0;i<ring.length;i++){
    const a=at(k,i),b=at(k+1,i),d=at(k+1,i+1),e=at(k,i+1),mid=(a[0]+b[0])/2,high=(a[1]+e[1])/2,hex=mid>2||high>2.72?RED:mid>1.6?RED:mid>-2.2?GRAY:DARK;tri(a,d,b,hex);tri(a,e,d,hex);}
  for(const [k,f] of [[0,1],[cuts.length-1,-1]])for(let i=1;i<ring.length-1;i++){const a=at(k,0),b=at(k,i),d=at(k,i+1);f>0?tri(a,d,b,DARK):tri(a,b,d,RED);}
  const body=new T.BufferGeometry();body.setAttribute('position',new T.Float32BufferAttribute(p,3));body.setAttribute('color',new T.Float32BufferAttribute(col,3));body.computeVertexNormals();list.push(body);
  for(const s of [-1,1]){
    // Window band with pillars, wheel arches, skirt line and roof edge.
    box(.1,1.98,s*1.268,11.1,1.16,.04,INK,glass);for(const x of [-4.6,-3,-1.4,.2,1.8,3.4])box(x,1.98,s*1.292,.09,1.16,.02,0x23282b);
    for(const x of [3.5,-3.5]){const g=new T.CylinderGeometry(.62,.62,.05,20,1,false,-Math.PI/2,Math.PI).rotateX(Math.PI/2).translate(x,.48,s*1.279);list.push(paintAll(plain(g),INK));}
    box(5.4,2.5,s*1.5,.12,.5,.24,INK);
  }
  // Doors on the curb side (the driver's right).
  for(const x of [4.85,-.95]){box(x,1.46,1.286,1.2,2.1,.03,INK,glass);box(x,1.46,1.305,.05,2.1,.02,0x7d8286);}
  box(6.09,1.72,0,.1,1.42,2.12,INK,glass);box(6.1,2.62,0,.1,.32,1.7,INK);box(6.155,2.62,0,.01,.2,1.3,0x8a5a16);box(6.13,.72,0,.06,.34,2.1,0x24282a);box(-6.05,2.05,0,.06,.8,1.9,INK,glass);box(-6.09,.95,0,.05,.7,2.0,0x2d3134);
  box(-3.4,3.12,0,3.0,.28,1.9,RED);box(1.6,3.09,0,2.0,.2,1.7,0x9aa0a4);
  return {body:mergeGeometries(list),glass:mergeGeometries(glass)};
}

export async function trafficView(city,world,renderer){
  const sim=createTraffic({density:(options.low?.2:.4)*(options.time==='night'?.65:1),max:options.low?44:92,seed:2026}),signals=buildSignals(city,sim.net.edges.filter(e=>e.kind==='lane'));
  clock.t=0;for(let i=0;i<1500;i++)sim.step(.066);
  const model=await loadModel(renderer,options.high?'./assets/cars_plus.glb':'./assets/cars_hd.glb');model.scene.updateMatrixWorld(true);
  const parts={};model.scene.traverse(o=>{if(!o.isMesh)return;const [kind,part]=o.name.replace(/_/g,' ').replace(/^car /,'').split(' - ');(parts[kind]??={})[part]={g:o.geometry.clone().applyMatrix4(o.matrixWorld),m:o.material};});
  for(const P of Object.values(parts))for(const k of ['paint','glass'])radial(P[k].m,'fixture');
  const CAP=options.low?44:92,meshes={},M=(o,mode='fixture')=>{const m=new T.MeshStandardMaterial(o);radial(m,mode);return m;};
  const inst=(name,g,m,n=CAP)=>{const o=new T.InstancedMesh(g,m,n);o.name=name;o.frustumCulled=false;o.receiveShadow=true;o.count=0;o.instanceMatrix.setUsage(T.DynamicDrawUsage);city.add(o);return o;};
  const mixed=M({color:0xffffff,vertexColors:true,roughness:.52,metalness:.12});
  const hexOf=m=>m.color?m.color.getHex():0x222222;const wheel=alloyWheel(),lamps={},hull={};
  for(const kind of ['sedan','suv','hatchback']){
    const P=parts[kind],axle=(()=>{P.tire.g.computeBoundingBox();return P.tire.g.boundingBox.max.x-WHEEL;})(),rest=[];
    KINDS[kind].base=axle*2;
    const side=(()=>P.tire.g.boundingBox.max.z)();
    for(const part of ['tire','rim','trim','head','tail']){
      const g=plain(P[part].g),p=g.attributes.position,n=g.attributes.normal,keep=[],norm=[];
      for(let i=0;i<p.count;i+=3){
        let on=part!=='head'&&part!=='tail';for(let k=0;k<3&&on;k++)on=Math.hypot(Math.abs(p.getX(i+k))-axle,p.getY(i+k)-WHEEL)<(part==='tire'?WHEEL+.01:.27)&&Math.abs(p.getZ(i+k))>.55;if(on)continue; // alloyWheel() replaces them
        for(let k=0;k<3;k++){keep.push(p.getX(i+k),p.getY(i+k),p.getZ(i+k));norm.push(n.getX(i+k),n.getY(i+k),n.getZ(i+k));}
      }
      if(keep.length){const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(keep,3));q.setAttribute('normal',new T.Float32BufferAttribute(norm,3));rest.push(paintAll(q,hexOf(P[part].m)));}
    }
    const box=g=>{g.computeBoundingBox();return g.boundingBox;},t=box(P.tail.g),b=box(P.paint.g);
    lamps[kind]={front:b.max.x+.035,back:b.min.x-.035,h:kind==='suv'?.86:.70,t:kind==='suv'?.90:.74,z:t.max.z-.2};
    const c=box(P.glass.g);hull[kind]=[[b.max.x-.1,.62,.88],[b.min.x+.1,.8,.88],[c.max.x-.5,c.max.y,.68],[c.min.x+.35,c.max.y,.68]];
    KINDS[kind].side=side-.12;
    meshes[kind]={paint:inst('Parked cars moving '+kind+' paint',P.paint.g,P.paint.m),glass:inst('Parked cars moving '+kind+' glass',P.glass.g,P.glass.m),rest:inst('Moving cars '+kind+' details',mergeGeometries(rest),mixed)};
  }
  const B=busParts();meshes.bus={rest:inst('Moving buses',B.body,mixed,8),glass:inst('Moving bus glass',B.glass,M({color:0xffffff,vertexColors:true,roughness:.14,metalness:.35}),8)};
  lamps.bus={front:6.17,back:-6.13,h:.74,t:1.12,z:.95};hull.bus=[[6.0,3.0,1.2],[-6.0,3.0,1.2]];KINDS.bus.side=1.145;
  const trams=tramFleet(city,4);lamps.tram={};hull.tram=[[11.7,2.2,.7],[-11.7,2.2,.7],[9.6,3.5,1.2],[-9.6,3.5,1.2]];
  const wheels=inst('Moving wheels',wheel,mixed,CAP*4);
  const lampBox=new T.BoxGeometry(.05,.12,.34),glowing=(name,hex,power,n=CAP*4)=>{const o=inst(name,lampBox,M({color:0x181818,emissive:hex,emissiveIntensity:power,roughness:.4}),n);return o;};
  const bright=glowing('Moving brake lights',0xff1c10,2.3+1.2*look.dusk),dim=glowing('Moving tail lights',0xff1c10,.65),amber=glowing('Moving turn signals',0xff9a1a,2.6),white=glowing('Moving headlights',0xfff1dc,look.dusk>.1?3.4:1.5);
  // Soft contact shade under each car, plus a sun shadow drawn as one flat outline per car.
  const dot=(w,h,fn)=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;};
  const shade=new T.MeshBasicMaterial({map:dot(128,64,g=>{for(let i=0;i<26;i++){g.fillStyle='rgba(6,6,7,.055)';const q=i*.9;g.beginPath();g.roundRect(2+q,2+q,124-2*q,60-2*q,12);g.fill();}}),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});radial(shade,'surface');
  const under=inst('Moving contact shade',new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),shade);under.receiveShadow=false;
  const HULL=14,sunny=new T.BufferGeometry(),sp=new Float32Array(CAP*HULL*3),sc=new Float32Array(CAP*HULL*4),si=[];for(let c=0;c<CAP;c++)for(let i=1;i<HULL-1;i++)si.push(c*HULL,c*HULL+i+1,c*HULL+i);
  sunny.setAttribute('position',new T.BufferAttribute(sp,3).setUsage(T.DynamicDrawUsage));sunny.setAttribute('color',new T.BufferAttribute(sc,4).setUsage(T.DynamicDrawUsage));sunny.setIndex(si);
  const flat=new T.MeshBasicMaterial({color:0xffffff,vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,side:T.DoubleSide});radial(flat,'surface');
  const cast=new T.Mesh(sunny,flat);cast.name='Moving sun shadows';cast.frustumCulled=false;city.add(cast);
  const strength=look.dusk<.6?Math.min(.62,.62*look.key/2.37):0,toLocal=gridToLocal.clone().invert(),sunSite=sunDirection.clone().transformDirection(toLocal);
  let beams=null;if(look.dusk>.5){const m=new T.MeshBasicMaterial({map:dot(64,128,g=>{g.scale(.5,1);const r=g.createRadialGradient(64,88,0,64,66,60);r.addColorStop(0,'rgba(255,236,205,.55)');r.addColorStop(.35,'rgba(255,233,198,.26)');r.addColorStop(.7,'rgba(255,230,192,.07)');r.addColorStop(1,'rgba(255,228,190,0)');g.fillStyle=r;g.fillRect(0,0,128,128);}),transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.55*look.dusk,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});radial(m,'surface');
    beams=inst('Moving headlight pools',new T.PlaneGeometry(1,1).rotateX(-Math.PI/2).rotateY(-Math.PI/2),m);beams.receiveShadow=false;}
  // Is this spot in the sun? One ray per frame, remembered by four-meter cell.
  const seen=new Map(),ray=new T.Ray(),hit=new T.Vector3(),wp=new T.Vector3();let budget=1;
  const lit=(x,z)=>{const k=Math.round(x/4)+','+Math.round(z/4),v=seen.get(k);if(v!==undefined||!strength||budget<1)return v;budget--;
    wp.set(x,.4,z).applyMatrix4(gridToLocal);ray.set(wp,sunDirection);let open=1;const tall=Math.hypot(sunDirection.x,sunDirection.z)/Math.max(.05,sunDirection.y);
    outer:for(let d=0;d<Math.min(150,90*tall);d+=22)for(const t of world.nearby(wp.x+sunDirection.x*d/Math.hypot(sunDirection.x,sunDirection.z),wp.z+sunDirection.z*d/Math.hypot(sunDirection.x,sunDirection.z),14))if(t.name!=='Parked car'&&t.name!=='Ground'&&ray.intersectTriangle(...t.points,false,hit)&&hit.distanceTo(wp)>3){open=0;break outer;}
    seen.set(k,open);return open;};
  const mat=new T.Matrix4(),q=new T.Quaternion(),q2=new T.Quaternion(),Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1),v=new T.Vector3(),one=new T.Vector3(1,1,1),size=new T.Vector3(),color=new T.Color(),forward=new T.Vector3(),spot=new T.Vector3();
  const reach=options.low?150:300,near=[];
  function lamp(o,c,x,y,z,s=1){v.set(x*c.cos+z*c.sin+c.x,ROAD+y,-x*c.sin+z*c.cos+c.z);o.setMatrixAt(o.count++,mat.compose(v,q,size.set(1,s,s)));}
  function convex(pts){pts.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),lo=[],up=[];for(const p of pts){while(lo.length>1&&cr(lo.at(-2),lo.at(-1),p)<=0)lo.pop();lo.push(p);}for(let i=pts.length-1;i>=0;i--){const p=pts[i];while(up.length>1&&cr(up.at(-2),up.at(-1),p)<=0)up.pop();up.push(p);}return lo.slice(0,-1).concat(up.slice(0,-1));}
  function draw(camera){
    camera.getWorldDirection(forward);budget=1;near.length=0;
    const all=[wheels,bright,dim,amber,white,under,beams,...Object.values(meshes).flatMap(Object.values)].filter(Boolean);for(const o of all)o.count=0;
    let k=0,slot=0;const blink=clock.t%.8<.42;
    for(const c of sim.cars){
      const [x,z,yaw]=sim.pose(c),L=lamps[c.kind],bus=c.kind==='bus';c.x=x;c.z=z;c.yaw=yaw;c.cos=Math.cos(yaw);c.sin=Math.sin(yaw);
      spot.set(x,1,z).applyMatrix4(gridToLocal);const dx=spot.x-camera.position.x,dz=spot.z-camera.position.z,d=Math.hypot(dx,dz);
      c.wx=spot.x;c.wz=spot.z;c.d=d;if(d<(c.kind==='tram'?75:45))near.push(c);
      if(d>reach||d>32&&(dx*forward.x+dz*forward.z)<-12)continue;
      q.setFromAxisAngle(Y,yaw);v.set(x,ROAD,z);mat.compose(v,q,one);const rail=c.kind==='tram';if(rail){if(slot<4)trams.place(sim,c,slot++,ROAD+.02);}
      const set=rail?{}:meshes[c.kind];if(!rail&&set.rest.count>=set.rest.instanceMatrix.count)continue;
      for(const o of Object.values(set)){if(o===set.paint)o.setColorAt(o.count,color.setRGB(...c.color,T.SRGBColorSpace));o.setMatrixAt(o.count++,mat);}
      under.setMatrixAt(under.count++,mat.compose(v.set(x,ROAD+.008,z),q,size.set(c.k.len*1.12,1,c.k.wide*1.3)));
      if(d<130&&!rail){
        const half=c.k.base/2,front=sim.along(c,half+.5),back=sim.along(c,half-.5),steer=Math.max(-.6,Math.min(.6,(Math.atan2(-(front[1]-back[1]),front[0]-back[0])-yaw+Math.PI*3)%(2*Math.PI)-Math.PI))*1.25,r=bus?.48:WHEEL;
        for(const a of [1,-1])for(const s of [1,-1]){
          v.set(a*half*c.cos+s*c.k.side*c.sin+x,ROAD+r,-a*half*c.sin+s*c.k.side*c.cos+z);
          q2.setFromAxisAngle(Y,yaw+(a>0?steer:0)+(s<0?Math.PI:0));q2.multiply(new T.Quaternion().setFromAxisAngle(Z,-c.spin*WHEEL/r*s));
          wheels.setMatrixAt(wheels.count++,mat.compose(v,q2,size.set(r/WHEEL,r/WHEEL,bus?1.3:1)));
        }
      }
      const e=c.edge,link=e.kind==='link'?e:e.len-c.s<34?c.link:null,turn=link?.turn||0;
      if(!rail)for(const s of [1,-1]){
        const side=turn&&s===turn;if(side&&blink){lamp(amber,c,L.back,L.t,s*L.z);lamp(amber,c,L.front,L.h-.02,s*(L.z+.02),.9);}
        else if(c.brake)lamp(bright,c,L.back,L.t,s*L.z);else if(look.dusk>.1)lamp(dim,c,L.back,L.t,s*L.z);
        if(!(side&&blink)&&(look.dusk>.1||c.id%5<2))lamp(white,c,L.front,L.h,s*L.z,.95);
      }
      if(c.brake&&!bus&&!rail)lamp(bright,c,c.kind==='sedan'?-1.55:L.back+.12,c.kind==='sedan'?1.12:c.kind==='suv'?1.62:1.36,0,.7);
      if(beams&&d<140){const l=11,o=c.k.len/2+l/2-.6;beams.setMatrixAt(beams.count++,mat.compose(v.set(x+c.cos*o,ROAD+.012,z-c.sin*o),q,size.set(l,1,6.4)));}
      if(strength){
        const w=lit(x,z);c.sunny??=w??1;c.sunny+=((w??c.sunny)-c.sunny)*.12;
        if(c.sunny>.03&&k<CAP&&d<170){
          const P=[],ex=-sunSite.x/sunSite.y,ez=-sunSite.z/sunSite.y;for(const [a,h,b] of hull[c.kind])for(const s of [1,-1]){const X=a*c.cos+s*b*c.sin+x,Zz=-a*c.sin+s*b*c.cos+z;P.push([X+ex*h,Zz+ez*h]);if(h<1||bus||rail)P.push([X+ex*.15,Zz+ez*.15]);}
          const H=convex(P);for(let i=0;i<HULL;i++){const p=H[Math.min(i,H.length-1)],o=k*HULL+i;sp.set([p[0],ROAD+.006,p[1]],o*3);sc.set([.02,.022,.03,strength*c.sunny],o*4);}k++;
        }
      }
    }
    trams.hide(slot);
    sunny.setDrawRange(0,k*(HULL-2)*3);cast.visible=k>0;if(k){sunny.attributes.position.needsUpdate=sunny.attributes.color.needsUpdate=true;}
    for(const o of all){o.visible=o.count>0;if(o.count){o.instanceMatrix.needsUpdate=true;if(o.instanceColor)o.instanceColor.needsUpdate=true;}}
  }
  // Keep the player out of car bodies. Drivers already brake, so this is only the last step.
  function keepClear(player){
    if(player.y>1.1)return;v.set(player.x,0,player.z).applyMatrix4(toLocal);
    for(const c of near){const dx=v.x-c.x,dz=v.z-c.z,a=dx*c.cos-dz*c.sin,b=dx*c.sin+dz*c.cos,A=c.k.len/2+.3,W=c.k.wide/2+.3;
      if(Math.abs(a)>=A||Math.abs(b)>=W)continue;let na=a,nb=b;if(W-Math.abs(b)<A-Math.abs(a))nb=Math.sign(b||1)*W;else na=Math.sign(a||1)*A;
      v.set(c.x+na*c.cos+nb*c.sin,0,c.z-na*c.sin+nb*c.cos);const p=v.clone().applyMatrix4(gridToLocal),free=world.push(p.x,p.z,player.y,.3);player.x=free.x;player.z=free.z;}
  }
  const seat=new T.Vector3();
  return {sim,near,update(dt,camera,player){
    seat.set(player.x,0,player.z).applyMatrix4(toLocal);sim.setPlayer(player.y<1.2?[seat.x,seat.z]:null);
    for(let left=Math.min(dt,.25);left>1e-4;){const h=Math.min(left,.034);sim.step(h);clock.t=sim.time;left-=h;}
    signals();draw(camera);keepClear(player);
  }};
}
