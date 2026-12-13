import * as T from './vendor/three.module.js';
import {GLTFLoader} from './vendor/addons/loaders/GLTFLoader.js';
function horizontalRoot(clip){
  return clip.tracks.find(t=>/hips\.position$/i.test(t.name))||
    clip.tracks.find(t=>/root\.position$/i.test(t.name));
}
function prepareGait(model,clip,fallback){
  const source=clip.clone(),root=horizontalRoot(source),duration=source.duration;
  if(root){
    const a=root.values,last=a.length-3;
    const dx=a[last]-a[0],dz=a[last+2]-a[2],v=Math.hypot(dx,dz)/duration;
    if(v>.25){
      for(let i=0;i<root.times.length;i++){
        const phase=(root.times[i]-root.times[0])/(root.times.at(-1)-root.times[0]);
        a[i*3]-=dx*phase;a[i*3+2]-=dz*phase;
      }
      return {clip:source,speed:v};
    }
  }
  // Estimate in-place stride from the stance foot's horizontal travel near its lowest point.
  const feet=[];model.traverse(o=>{if(o.isBone && /(?:foot|ankle)(?:[_ .-]?[lr])?$/i.test(o.name))feet.push(o);});
  if(!feet.length)return {clip:source,speed:fallback};
  const sampler=new T.AnimationMixer(model),action=sampler.clipAction(source),positions=feet.map(()=>[]);
  action.play();
  for(let i=0;i<90;i++){
    sampler.setTime(i*duration/90);model.updateMatrixWorld(true);
    feet.forEach((foot,j)=>positions[j].push(foot.getWorldPosition(new T.Vector3())));
  }
  sampler.stopAllAction();sampler.uncacheRoot(model);const speeds=[];
  for(const samples of positions){
    const low=Math.min(...samples.map(p=>p.y));
    for(let i=1;i<samples.length;i++){
      const a=samples[i-1],b=samples[i];
      if(a.y<low+.08 && b.y<low+.08)speeds.push(Math.hypot(b.x-a.x,b.z-a.z)*90/duration);
    }
  }
  speeds.sort((a,b)=>a-b);const estimate=speeds[Math.floor(speeds.length/2)];
  return {clip:source,speed:estimate>.2?estimate:fallback};
}
export async function createCharacter(scene){
  const file=await new GLTFLoader().loadAsync('./assets/Jude_v7.glb');
  const model=file.scene,group=new T.Group();
  group.add(model);scene.add(group);
  const floor=new T.Box3().setFromObject(model,true).min.y;
  model.position.y-=floor;
  model.traverse(o=>{
    if(!o.isMesh)return;
    o.castShadow=false;o.receiveShadow=true;
  });
  const mixer=new T.AnimationMixer(model),actions={},rates={};
  for(const key of ['Idle','Walk','Run','Jump']){
    const clip=T.AnimationClip.findByName(file.animations,key);
    if(!clip)throw Error('Missing Jude_v7 animation: '+key);
    const gait=['Walk','Run'].includes(key)?prepareGait(model,clip,key==='Walk'?1.4:5):{clip,speed:1};
    rates[key]=gait.speed;actions[key]=mixer.clipAction(gait.clip);
  }
  actions.Jump.setLoop(T.LoopOnce,1);actions.Jump.clampWhenFinished=true;
  let current='Idle';actions.Idle.play();
  let speed=0;
  function update(p,dx,dz,dt,simTime,visible,sprinting){
    group.position.set(p.x,p.y,p.z);group.visible=visible;
    if(simTime>0)speed=Math.hypot(dx,dz)/simTime;
    if(speed>.05&&simTime>0){const target=Math.atan2(dx,dz);group.rotation.y+=Math.atan2(Math.sin(target-group.rotation.y),Math.cos(target-group.rotation.y))*(1-Math.exp(-dt*14));}
    const key=!p.grounded?'Jump':speed<.07?'Idle':sprinting?'Run':'Walk';
    const next=actions[key];
    if(next && key!==current){
      next.reset().setEffectiveWeight(1).play();
      if(actions[current])actions[current].crossFadeTo(next,.25,false);
      current=key;
    }
    if(next && (key==='Walk'||key==='Run'))next.timeScale=speed/rates[key];
    mixer.update(dt);
  }
  return {update,root:group};
}
