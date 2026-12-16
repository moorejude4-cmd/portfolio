// Local metres. Measured against double_yellow_hd and the existing street inventory.
// Historical placement evidence and estimates are documented in build_street_life.py.
import * as T from './vendor/three.module.js';
import {GLTFLoader} from './vendor/addons/loaders/GLTFLoader.js';
import {mergeGeometries} from './vendor/addons/utils/BufferGeometryUtils.js';
import {gridToLocal} from './geo-frame.js';
import {radial} from './hybrid.js';
import {options} from './options.js';
import {seeded} from './district-materials.js';
const up=new T.Vector3(0,1,0);
function transform(x,y,z,angle=0,s=1){
  return new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromAxisAngle(up,angle),new T.Vector3(s,s,s));
}
// Preserve all original transforms. Use the existing lamp profile (tools/blender/lamp.py)
// to build a cheaper silhouette beyond the sidewalk nearest the camera.
function lamps(city){
  const full=city.getObjectByName('Ornamental streetlights lamp_iron');
  if(!full)return ()=>{};
  const parts=[new T.CylinderGeometry(.08,.13,7.1,5,1,true).translate(0,3.55,0),
    new T.BoxGeometry(2.28,.072,.072).translate(0,6.97,0)];
  for(const sign of [-1,1])parts.push(new T.CylinderGeometry(.06,.32,.46,6,1,true).translate(1.12*sign,6.65,0));
  const far=new T.InstancedMesh(mergeGeometries(parts),full.material,full.count);
  far.name='Distant lamp iron';city.add(far);
  const all=Array.from({length:full.count},(_,i)=>{
    const m=new T.Matrix4();full.getMatrixAt(i,m);
    return {m,p:new T.Vector3().setFromMatrixPosition(m).applyMatrix4(gridToLocal)};
  });
  let last=new T.Vector3(Infinity,0,0);
  return camera=>{
    if(camera.position.distanceToSquared(last)<4)return;
    last.copy(camera.position);full.count=far.count=0;
    for(const {m,p} of all){
      const d=p.distanceToSquared(last),o=d<(options.low?28:54)**2?full:far;
      o.setMatrixAt(o.count++,m);
    }
    for(const o of [full,far]){o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();}
  };
}
export async function streetLife(scene,city,world){
  const lod=lamps(city),rand=seeded(816);
  const [{scene:models},inventory,cars]=await Promise.all([
    new GLTFLoader().loadAsync('./assets/street_life.glb'),
    fetch('./assets/street-details.json').then(r=>r.json()),fetch('./assets/parked-cars.json').then(r=>r.json())]);
  models.updateMatrixWorld(true);
  const animations=[],shades=[];
  function batch(name,matrices,range=130,motion=false){
    const o=models.getObjectByName(name),g=o.geometry.clone().applyMatrix4(o.matrixWorld);
    const mesh=new T.InstancedMesh(g,o.material,matrices.length);
    mesh.name='District '+name;radial(mesh.material,'fixture');
    mesh.receiveShadow=true;mesh.castShadow=true;mesh.frustumCulled=false;scene.add(mesh);
    const items=matrices.map(m=>({m,p:new T.Vector3().setFromMatrixPosition(m),phase:rand()*6}));
    const turn=new T.Matrix4(),m=new T.Matrix4();
    animations.push((c,t)=>{
      mesh.count=0;
      for(const item of items){
        const d=item.p.distanceToSquared(c.position);
        if(d>range**2 || (motion&&d<1.7))continue;
        m.copy(item.m);
        if(motion)m.multiply(turn.makeRotationY(.068*Math.sin(t*.8+item.phase)+.04*Math.sin(t*1.74+item.phase)));
        mesh.setMatrixAt(mesh.count++,m);
      }
      mesh.visible=mesh.count>0;mesh.instanceMatrix.needsUpdate=true;
    });
  }
  const rods=[[-84.56,-228],[-84.78,-222.5],[-85,-217],[-89.26,-113],[-89.5,-107.5],
    [-94.94,24],[-92.83,29.5],[-93.06,35],[-93.3,40.5],[-93.52,46]];
  batch('yellowRod',rods.map(([x,z])=>transform(x,.069,z)));
  // Midblock curb edge, dimensions estimated from the modeled west curb.
  batch('whiteRod',[-169,-164,-159].map(z=>transform(-92.4-(z+169)*.05,.069,z)));
  batch('hydrantTrim',inventory.hydrant.map(([x,z,a])=>transform(x,.21,z,-a).premultiply(gridToLocal)),55);
  // Social clusters in open areas. Reject high tabletops, furniture and walls.
  const groups=[[-96.9,-127,3],[-96.6,-143,2],[-98.2,-151,2],[-99.8,-68,3],[-100.6,-55,2],
    [-102,3,2],[-103.9,39,2],[-101.8,69.6,3],[-100,75,2],[-70,53.9,3],[-58,65.9,2],
    [-40,54.5,3],[-31,67,2],[-22,55.1,2],[48,-13,3],[53,-21,4],[40.6,-17,3],
    [57,-14,2],[49,-24,3],[50,6,3],[54,12,2],[42,-9,2]];
  const actors=Array.from({length:6},()=>[]);
  for(const [x,z,k] of groups){
    const phase=rand()*6.28,j=Math.floor(rand()*6);
    for(let i=0;i<k;i++){
      const a=phase+i*2*Math.PI/k,r=.62+rand()*.2,X=x+Math.sin(a)*r,Z=z+Math.cos(a)*r;
      const y=world.floor(X,Z,.4);
      if(!Number.isFinite(y)||y<0||y>.35)continue;
      const clear=world.push(X,Z,y,.32);
      if(Math.hypot(clear.x-X,clear.z-Z)>.03)continue;
      const s=.907+.13*rand();
      actors[(i+j)%6].push(transform(X,y,Z,a+Math.PI+.36*(rand()-.5),s));
      shades.push([X,y+.012,Z,.83,.51,a]);
    }
  }
  actors.forEach((a,i)=>{if(a.length)batch('guest'+i,a,options.low?34:70,true);});
  for(const [x,z,a] of cars){
    const p=new T.Vector3(x,0,z).applyMatrix4(gridToLocal);
    shades.push([p.x,.077,p.z,6.1,2.75,a+.017418]);
  }
  const ground=document.createElement('canvas');ground.width=ground.height=128;
  const ctx=ground.getContext('2d'),shade=ctx.createRadialGradient(64,64,0,64,64,64);
  for(const [v,w] of [[0,.76],[.51,.54],[.74,.26],[1,0]])shade.addColorStop(v,'rgba(8,7,7,'+w+')');
  ctx.fillStyle=shade;ctx.fillRect(0,0,128,128);
  const mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(ground),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  radial(mat,'surface');
  const contacts=new T.InstancedMesh(new T.PlaneGeometry().rotateX(-Math.PI/2),mat,shades.length);
  contacts.name='Contact undercarriage and feet';contacts.frustumCulled=false;scene.add(contacts);
  const masks=shades.map(([x,y,z,w,d,a])=>({m:transform(x,y,z,a).scale(new T.Vector3(w,1,d)),p:new T.Vector3(x,y,z),foot:w<1}));
  let prev=-1;
  return (cam,t)=>{
    lod(cam);if(t-prev<.065)return;prev=t;
    animations.forEach(step=>step(cam,t));
    contacts.count=0;
    for(const {m,p,foot} of masks){
      const d=p.distanceToSquared(cam.position);
      if(foot&&(d<1.7||d>(options.low?34:70)**2))continue;
      contacts.setMatrixAt(contacts.count++,m);
    }
    contacts.instanceMatrix.needsUpdate=true;
  };
}
