// Local metres. Measured against double_yellow_hd and the existing street inventory.
// Historical placement evidence and estimates are documented in build_street_life.py.
import {trees} from './street-trees.js';
import * as T from './vendor/three.module.js';
import {loadModel} from './asset-loader.js';
import {mergeGeometries} from './vendor/addons/utils/BufferGeometryUtils.js';
import {gridToLocal} from './geo-frame.js';
import {PLATFORMS,mainNB,mainSB} from './traffic.js';
import {radial} from './hybrid.js';
import {options} from './options.js';
import {picture} from './pack14.js';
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
  // The source's eight iron beads per arm leave daylight between them in close views.
  // Join those same centers with a narrow tube. No new draw or change to lamp anchors.
  const arms=[full.geometry];
  for(const sign of [-1,1]){
    const path=Array.from({length:8},(_,i)=>new T.Vector3(sign*(.1+i/7),6.9+.45*Math.sin(Math.PI*.9*i/7),0));
    path.unshift(new T.Vector3(0,6.88,0));path.push(new T.Vector3(sign*1.12,6.76,0));
    arms.push(new T.TubeGeometry(new T.CatmullRomCurve3(path),10,.035,5,false));
  }
  full.geometry=mergeGeometries(arms)||full.geometry;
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
export async function streetLife(scene,city,world,renderer){
  const lod=lamps(city),rand=seeded(816);
  const [{scene:models},inventory,cars]=await Promise.all([
    loadModel(renderer,'./assets/street_life.glb'),
    fetch('./assets/street-details.json').then(r=>r.json()),fetch('./assets/parked-cars.json').then(r=>r.json())]);
  const people=options.high?(await loadModel(renderer,'./assets/crowd14.glb').catch(()=>null))?.scene:null;
  if(people){ // the same six people, dressed by FLUX and projected onto their own meshes (tools/overhaul/people_tex.py)
    const t=await picture('./assets/crowd14'+(options.mobile?'-phone':'')+'.webp').catch(()=>null);
    if(t){t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.name='crowd14';const m=new T.MeshStandardMaterial({map:t,roughness:.84,name:'FLUX pedestrians'});people.traverse(o=>{if(o.isMesh)o.material=m;});}
  }
  people?.updateMatrixWorld(true);
  models.updateMatrixWorld(true);
  const animations=[],shades=[];
  function batch(name,matrices,range=130,motion=false){
    const o=(motion&&people||models).getObjectByName(name),g=o.geometry.clone().applyMatrix4(o.matrixWorld);
    let material=o.material;
    if(name==='hydrantTrim'){
      // Orange body and foot, green bonnet and nozzle caps (278205684040075).
      const p=g.attributes.position,c=new T.Color(),v=[];
      for(let i=0;i<p.count;i++){c.set(p.getY(i)>.55||p.getY(i)>.2&&Math.hypot(p.getX(i),p.getZ(i))>.17?0x3d6b46:0xd4582c);v.push(c.r,c.g,c.b);}
      g.setAttribute('color',new T.Float32BufferAttribute(v,3));
      material=new T.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.05});
    }
    const mesh=new T.InstancedMesh(g,material,matrices.length);
    mesh.name='District '+name;radial(mesh.material,'fixture');
    mesh.receiveShadow=true;mesh.castShadow=true;mesh.frustumCulled=false;scene.add(mesh);
    const items=matrices.map(m=>({m,p:new T.Vector3().setFromMatrixPosition(m),phase:rand()*6}));
    const turn=new T.Matrix4(),m=new T.Matrix4();
    const verts=g.attributes.position,rest=motion?verts.array.slice():null;
    const phase=randPhase(name);
    // Skin the head and upper chest only. Soles stay fixed during an idle.
    function randPhase(s){return Number(s.slice(-1))*2.4||0;}
    animations.push((c,t)=>{
      mesh.count=0;
      for(const item of items){
        const d=item.p.distanceToSquared(c.position);
        if(d>range**2 || (motion&&d<.25))continue;
        m.copy(item.m);
        if(motion)m.multiply(turn.makeRotationY(.031*Math.sin(t*.8+item.phase)));
        mesh.setMatrixAt(mesh.count++,m);
      }
      if(motion&&mesh.count&&!options.low){
        const yaw=.16*Math.sin(phase+t*.83)+.08*Math.sin(t*1.47+phase),c=Math.cos(yaw),s=Math.sin(yaw);
        const breath=.005*Math.sin(t*1.86+phase);
        for(let i=0;i<rest.length;i+=3){
          const x=rest[i],y=rest[i+1],z=rest[i+2];
          if(y<.94)continue;
          const w=T.MathUtils.smoothstep(y,1.48,1.61);
          verts.array[i]=x+w*(x*(c-1)+z*s);verts.array[i+2]=z+w*(z*(c-1)-x*s);
          verts.array[i+1]=y+breath*T.MathUtils.smoothstep(y,1,1.44);
        }
        verts.needsUpdate=true;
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
    [-102,3,2],[-103.9,39,2],[-101.8,69.6,3],[-100,75,2],[-69,49.5,2],[-58,68.7,2],
    [-40,51.0,2],[-30,70.8,2],[26,55.0,2],[54,57.2,3],[73,76,2],[48,-13,3],[53,-21,4],[40.6,-17,3],
    [57,-14,2],[49,-24,3],[50,6,3],[54,12,2],[42,-9,2]];
  const actors=Array.from({length:6},()=>[]);
  // Riders on the streetcar platforms, kept behind the tactile strip.
  for(const p of PLATFORMS)for(const [u,d,k] of [[-6.8,2.75,2],[5.2,2.95,3],[8.4,2.7,1]]){const z=p.z+u,v=new T.Vector3((p.side<0?mainSB:mainNB)(z)+p.side*(d+.35),0,z).applyMatrix4(gridToLocal);groups.push([v.x,v.z,k]);}
  for(const g of groups){
    // Some older groups stood in the road before Main was measured. Walk them back to the sidewalk.
    if(g[0]<-92)for(let i=0;i<14;i++){let road=false;for(const [a,b] of [[.8,0],[-.8,0],[0,.8],[0,-.8]])road||=!(world.floor(g[0]+a,g[1]+b,.6)>.15);if(!road)break;g[0]-=.5;}
    const [x,z,k]=g;
    const phase=rand()*6.28,j=Math.floor(rand()*6);
    for(let i=0;i<k;i++){
      const a=phase+i*2*Math.PI/k,r=.62+rand()*.2,X=x+Math.sin(a)*r,Z=z+Math.cos(a)*r;
      const y=world.floor(X,Z,.5);
      if(!Number.isFinite(y)||y<0||y>.45)continue;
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
  // Short, reversible walks between tested points in the furnishing-free
  // strip. Bodies face +Z after conversion from Blender. Decorative only.
  const walkers=[];
  if(people){
    const routes=[[-178,-142,-7.63,1],[-170,-141,7.42,2],[-88,-58,-7.5,5],
                  [-49,-23,-7.58,1],[-54,-33,8.91,2],[-132,-110,8.92,5]];
    for(const [lo,hi,side,variant] of routes){
      const point=x=>new T.Vector3(x,.224,(x<-100?164.45+(x+139.6)*(x<-139.6?.0465:.0583):169.605+(x+53.3)*.062)+side).applyMatrix4(gridToLocal);
      const a=point(lo),b=point(hi),dir=b.clone().sub(a),length=dir.length();
      dir.normalize();
      const o=people.getObjectByName('guest'+variant),g=o.geometry.clone().applyMatrix4(o.matrixWorld);
      const mesh=new T.Mesh(g,o.material);mesh.name='14th sidewalk guest';mesh.receiveShadow=true;
      // Cached directional shadows would leave a stationary silhouette.
      mesh.castShadow=false;mesh.visible=false;scene.add(mesh);
      const attr=g.attributes.position,base=attr.array.slice(),i=walkers.length;
      // Integrate a smooth start and stop. Travel and stride share distance.
      const speed=1.12+.045*i,ramp=.52,duration=length/speed+ramp,hold=2.18+(i%3)*.52;
      const strideLength=1.36+.042*(i%3);
      const swing=new Float32Array(base.length),weights=new Float32Array(base.length);
      for(let j=0;j<base.length;j+=3){
        const x=base[j],y=base[j+1];
        const arm=T.MathUtils.smoothstep(Math.abs(x),.17,.223)*(1-T.MathUtils.smoothstep(y,.98,1.44));
        weights[j]=1-T.MathUtils.smoothstep(y,.12,.91);
        weights[j+1]=T.MathUtils.smoothstep(y,1.45,1.61);
        weights[j+2]=arm;
        swing[j]=x*(1-.365*weights[j]);
        swing[j+1]=Math.max(0,1-Math.abs(y-.49)*2.42)*(1-arm);
        swing[j+2]=Math.sign(x);
      }
      const shadow=new T.Matrix4(),size=new T.Vector3(.72,1,.88);
      const heading=Math.atan2(dir.x,dir.z);
      walkers.push((cam,time)=>{
        const t=(time+i*8.72+4.13)%(2*(duration+hold));
        const back=t>=duration+hold,u=back?t-duration-hold:t;
        const turn=T.MathUtils.smoothstep(u,duration+.36,duration+hold-.32);
        const edge=Math.min(u,duration-u),v=T.MathUtils.clamp(edge/ramp,0,1);
        const ease=ramp*v*v*(1-v*.5)*v;
        const travel=edge<ramp?(u<ramp?speed*ease:length-speed*ease):speed*(u-ramp*.5);
        mesh.position.copy(a).addScaledVector(dir,back?length-travel:travel);
        const dist=mesh.position.distanceToSquared(cam.position);
        mesh.visible=dist>.32&&dist<58*58;
        if(!mesh.visible)return;
        mesh.rotation.y=heading+Math.PI*((back?1:0)+turn);
        const wave=travel*2*Math.PI/strideLength,weight=v*v*(3-2*v);
        const stride=Math.sin(wave)*weight,lift=Math.cos(wave)*weight;
        const bob=.027*lift*lift,glance=.1*Math.sin(time*.96+i)+.32*Math.sin(turn*Math.PI);
        const c=Math.cos(glance),s=Math.sin(glance);
        mesh.position.y+=bob;
        for(let j=0;j<base.length;j+=3){
          const x=base[j],y=base[j+1],z=base[j+2],sgn=swing[j+2];
          const leg=weights[j],head=weights[j+1],arm=weights[j+2];
          const rising=Math.max(0,lift*sgn),knee=swing[j+1];
          const foot=leg*(1-arm);
          attr.array[j]=swing[j]+.021*stride*(1-leg)+head*(x*(c-1)+z*s);
          attr.array[j+1]=y+foot*(.11*rising-bob)+arm*.034*stride*stride;
          attr.array[j+2]=z+sgn*stride*(.277*foot-.193*arm)+.093*knee*rising+
            head*(z*(c-1)-x*s)-x*.095*stride*(1-leg);
        }
        attr.needsUpdate=true;
        shadow.makeRotationY(mesh.rotation.y).scale(size).setPosition(mesh.position.x,.235,mesh.position.z);
        contacts.setMatrixAt(contacts.count++,shadow);
      });
    }
  }
  const ground=document.createElement('canvas');ground.width=ground.height=128;
  const ctx=ground.getContext('2d'),shade=ctx.createRadialGradient(64,64,0,64,64,64);
  for(const [v,w] of [[0,.76],[.51,.54],[.74,.26],[1,0]])shade.addColorStop(v,'rgba(8,7,7,'+w+')');
  ctx.fillStyle=shade;ctx.fillRect(0,0,128,128);
  const mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(ground),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  radial(mat,'surface');
  const contacts=new T.InstancedMesh(new T.PlaneGeometry().rotateX(-Math.PI/2),mat,shades.length+walkers.length);
  contacts.name='Contact undercarriage and feet';contacts.frustumCulled=false;scene.add(contacts);
  const masks=shades.map(([x,y,z,w,d,a])=>({m:transform(x,y,z,a).scale(new T.Vector3(w,1,d)),p:new T.Vector3(x,y,z),foot:w<1}));
  const leaves=city.children.find(o=>o.name.startsWith('Ginkgo leaf'))?.geometry.attributes.position;
  const still=leaves?.array.slice();
  const tips=city.children.find(o=>o.name.startsWith("Ginkgo tips"))?.geometry.attributes.position;
  const tipRest=tips?.array.slice();
  let prev=-1,clock=0,last=-1;
  return (cam,t)=>{
    lod(cam);trees.update?.(cam,t);
    clock+=last<0?0:Math.min(.08,t-last);last=t;
    contacts.count=0;
    for(const walk of walkers)walk(cam,clock);
    if(t-prev>=.065){
    prev=t;
    if(still&&!options.low){
      for(let i=0;i<still.length;i+=3){
        const h=still[i+1],gust=Math.sin(1.7*t+.78*h+still[i+2])+.38*Math.sin(3.1*t+still[i]*2);
        leaves.array[i]=still[i]+gust*.009*Math.max(0,h-2.7);
        leaves.array[i+2]=still[i+2]+.014*Math.sin(t*1.34+still[i]);
      }
      leaves.needsUpdate=true;
      if(tips){
        for(let i=0;i<tipRest.length;i+=3){
          const w=Math.max(0,tipRest[i+1]+.42);
          tips.array[i]=tipRest[i]+.032*w*Math.sin(2.07*t+tipRest[i+2]*2.1);
          tips.array[i+2]=tipRest[i+2]+.022*w*Math.cos(2.76*t+tipRest[i]);
        }
        tips.needsUpdate=true;
      }
    }
    animations.forEach(step=>step(cam,t));
    }
    for(const {m,p,foot} of masks){
      const d=p.distanceToSquared(cam.position);
      if(foot&&(d<.25||d>(options.low?34:70)**2))continue;
      contacts.setMatrixAt(contacts.count++,m);
    }
    contacts.instanceMatrix.needsUpdate=true;
  };
}
