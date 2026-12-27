// Phase 26. Shared materials for every car, and the parked cars. Close cars use the full shapes from
// car-models.js; cars farther off use the light version of the same shape.
import * as T from './vendor/three.module.js';
import {radial} from './hybrid.js';
import {options} from './options.js';
import {gridToLocal} from './geo-frame.js';
import {carModel,carSize,CAR_KINDS,alloyWheel} from './car-models.js';

let shared=null;
export function carMaterials(){
  if(shared)return shared;
  const M=o=>{const m=new T.MeshStandardMaterial(o);radial(m,'fixture');return m;};
  return shared={paint:M({color:0xffffff,roughness:.27,metalness:.30,envMapIntensity:1.15}),glass:M({color:0x161d21,roughness:.07,metalness:.55,envMapIntensity:1.1}),rest:M({color:0xffffff,vertexColors:true,roughness:.5,metalness:.14}),wheel:alloyWheel()};
}
export const NEAR=options.low?18:options.high?46:34;
export const parked={update:null};

export function parkedCars(scene,spots){
  const mats=carMaterials(),Y=new T.Vector3(0,1,0),one=new T.Vector3(1,1,1),q=new T.Quaternion(),v=new T.Vector3(),c=new T.Color(),sets=[],all=[],meshes=[];
  const make=(name,g,m,n)=>{const o=new T.InstancedMesh(g,m,n);o.name=name;o.castShadow=o.receiveShadow=true;o.count=0;scene.add(o);meshes.push(o);return o;};
  // Soft shade where each car meets the ground.
  const cv=document.createElement('canvas');cv.width=128;cv.height=64;const g=cv.getContext('2d');for(let i=0;i<26;i++){g.fillStyle='rgba(6,6,7,.062)';const e=i*.9;g.beginPath();g.roundRect(2+e,2+e,124-2*e,60-2*e,12);g.fill();}
  const dark=new T.MeshBasicMaterial({map:new T.CanvasTexture(cv),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});radial(dark,'surface');
  const under=make('Parked contact shade',new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),dark,spots.length);under.castShadow=under.receiveShadow=false;
  const wheels=make('Parked cars wheels',mats.wheel,mats.rest,spots.length*4);
  for(const kind of CAR_KINDS){
    const mine=spots.filter(s=>s[3]===kind);if(!mine.length)continue;
    const full=carModel(kind,true),far=carModel(kind,false),set={};
    for(const [k,m] of [['near',full],['far',far]])set[k]=['paint','glass','rest'].map(p=>make(`Parked cars ${kind} ${k} ${p}`,m[p],mats[p],mine.length));
    sets.push(set);
    for(const [x,z,yaw,,col] of mine){
      const m=new T.Matrix4().compose(v.set(x,.06,z),q.setFromAxisAngle(Y,yaw),one),W=full.wheel,turn=(x*7.3+z*3.1)%6.28;
      all.push({set,m,u:m.clone().multiply(new T.Matrix4().compose(new T.Vector3(0,.012,0),new T.Quaternion(),new T.Vector3(full.size.len*1.14,1,full.size.wide*1.42))),c:col,p:new T.Vector3(x,.6,z).applyMatrix4(gridToLocal),w:[[W.front,1],[W.front,-1],[W.rear,1],[W.rear,-1]].map(([a,s])=>m.clone().multiply(new T.Matrix4().compose(new T.Vector3(a,W.r,s*W.z),new T.Quaternion().setFromEuler(new T.Euler(0,s<0?Math.PI:0,turn+a)),new T.Vector3(W.r/.34,W.r/.34,1))))});
    }
  }
  const last=new T.Vector3(1e9,0,0);
  const fill=(eye,near)=>{
    for(const o of meshes)o.count=0;
    for(const e of all){const d=eye?e.p.distanceTo(eye):60;if(d>195)continue;const close=d<near,l=close?e.set.near:e.set.far;
      l.forEach((o,i)=>{if(!i)o.setColorAt(o.count,c.setRGB(e.c[0],e.c[1],e.c[2],T.SRGBColorSpace));o.setMatrixAt(o.count++,e.m);});
      under.setMatrixAt(under.count++,e.u);
      if(close)for(const m of e.w)wheels.setMatrixAt(wheels.count++,m);}
    for(const o of meshes){o.visible=o.count>0;if(!o.count)continue;o.instanceMatrix.needsUpdate=true;if(o.instanceColor)o.instanceColor.needsUpdate=true;o.computeBoundingSphere();}
  };
  fill(null,0);
  parked.update=camera=>{if(camera.position.distanceToSquared(last)<4)return;last.copy(camera.position);fill(last,NEAR);};
  return meshes;
}
export {carSize};
