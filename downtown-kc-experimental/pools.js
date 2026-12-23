// Bounce near real ornamental lamps and modeled canopies, local metres. Use a small
// fixed pool of lights, fade before reassignment to avoid a shader recompile or a flash.
import * as T from './vendor/three.module.js';
import {look} from './hours.js';
import {options} from './options.js';
export function localLights(scene,city){
 if(look.dusk<.1||!options.high)return ()=>{};
 const coords=[],lamp=city.getObjectByName('Ornamental streetlights lamp_glow');
 if(lamp){
   lamp.updateWorldMatrix(true,false);
   for(let i=0;i<lamp.count;i++){
     const m=new T.Matrix4();lamp.getMatrixAt(i,m);
     const p=new T.Vector3(0,5.98,0).applyMatrix4(m).applyMatrix4(lamp.matrixWorld);
     coords.push({p,power:94,color:0xffdfb4});
   }
 }
 // The black lamps on Oak, 12th and south Main: use the walk lamp on each pole.
 city.traverse(o=>{
   if(!o.isInstancedMesh||!/ lamps.* lens$/.test(o.name))return;
   o.updateWorldMatrix(true,false);const m=new T.Matrix4();
   for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);const p=new T.Vector3().applyMatrix4(m);if(p.y<6.2)coords.push({p:p.applyMatrix4(o.matrixWorld),power:94,color:0xffdfb4});}
 });
 for(const [x,z,h] of [[-97,-136,4],[-108,62,3.9],[-99,-77,3.4],[-78,51,3.2],[-68,68,3.2],[41,-13,4],[59,-14,4],[50,-24,4]]){
    coords.push({p:new T.Vector3(x,h,z),power:55,color:0xffc084});
 }
 const slots=Array.from({length:3},()=>{
   const l=new T.PointLight(0xffd2a3,0,13);scene.add(l);return {l,site:null};
 });
 let previous=null;
 return (cam,t)=>{
   const dt=previous===null?1:Math.min(.09,t-previous);previous=t;
   for(const c of coords)c.d=c.p.distanceToSquared(cam.position);
   coords.sort((a,b)=>a.d-b.d);
   const wanted=coords.slice(0,slots.length).filter(x=>x.d<32**2);
   for(const slot of slots){
     const l=slot.l;
     if(slot.site&&!wanted.includes(slot.site)){
        l.intensity=Math.max(0,l.intensity-260*dt);
        if(l.intensity>0)continue;
        slot.site=null;
     }
     if(!slot.site)slot.site=wanted.find(c=>!slots.some(s=>s.site===c));
     if(!slot.site)continue;
     const {p,power,color,d}=slot.site;l.position.copy(p);l.color.set(color);
     const end=power*look.dusk*(1-T.MathUtils.smoothstep(d,16**2,32**2));
     l.intensity=T.MathUtils.lerp(l.intensity,end,1-Math.exp(-8*dt));
   }
 };
}
