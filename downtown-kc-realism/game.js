import {freeUploaded} from './memory.js';
import {nightWindows} from './skyline.js';
import {theaterShading} from './recess.js';
import {walls14} from './bench14.js';
import {fx14,wearWebGL} from './fx14.js';
import {giWebGL} from './gi14.js';
import {openPack,closePack} from './pack14.js';
import {camera14} from './photo.js';
import {localLights} from './pools.js';
import {glazing} from './rooms.js';
import {look as lighting} from './hours.js';
import {soundscape} from './sound.js';
import {reflections} from './reflections.js';
import {streetLife} from './life.js';
import {climate,skyShader,treatments,wet} from './climate.js';
import {shadows} from './shadows.js';
import {streetLevel} from './street-level.js';
import {streetSpawn} from './street-spawn.js';
import * as T from './vendor/three.module.js';
import {updateEast,eastDetail} from './hybrid.js';
import {trafficView} from './traffic-view.js';
import {alignCity} from './geo-frame.js';
import {loadWorld} from './world.js';
import {CollisionWorld,Player} from './controller.js';
import {createCharacter} from './character.js';
import {createPipeline,installEnvironment,sunDirection} from './live-render.js';
const get=id=>document.getElementById(id);
const canvas=get('view'),start=get('start'),hint=get('hint'),prompt=get('prompt');
const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
document.body.classList.toggle('touch',touch);
for(const control of document.querySelectorAll('canvas, #stick, #start, #run, #jump')){
  control.addEventListener('touchstart',event=>event.preventDefault(),{passive:false});
  control.addEventListener('contextmenu',event=>event.preventDefault());
}
import {options,retryGL,graphicsPanel,adaptiveResolution} from './options.js';
async function main(){
  const gpu=options.gpu?await import('./gpu.js'):null;
  let renderer;
  const economy=options.mobile&&options.low;
  const gl=gpu||canvas.getContext('webgl2',{antialias:true,powerPreference:economy?'low-power':'high-performance'});
  if(gpu)renderer=await gpu.openGPU(canvas);
  else if(gl)renderer=new T.WebGLRenderer({canvas,context:gl,antialias:!economy});
  else {const {SoftwareView}=await import('./software.js');renderer=new SoftwareView(canvas);}
  if(gl&&!gpu)renderer.transmissionResolutionScale=.5;
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=lighting.ev;
  renderer.setPixelRatio(options.ratio);renderer.shadowMap.enabled=!economy;
  renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;
  const scene=new T.Scene();scene.fog=new T.Fog(0xd5e4e8,650,3000);
  const sky=new T.Mesh(new T.SphereGeometry(1300,36,18),gpu?gpu.skyMaterial():skyShader(sunDirection));
  sky.renderOrder=-1000;sky.name="Daytime sky";
  scene.add(sky,new T.HemisphereLight(lighting.upper,lighting.lower,.6));
  const sun=new T.DirectionalLight(lighting.sun,3.12);sun.castShadow=!economy;sun.shadow.mapSize.setScalar(options.low?768:options.ultra?2048:1536);
  Object.assign(sun.shadow.camera,{left:-30,right:30,top:30,bottom:-30,near:1,far:220});
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.02;sun.shadow.bias=-.0005;scene.add(sun,sun.target);
  const localCity=new T.Group();scene.add(localCity);
  if(gl)await openPack(renderer);
  const [city,footprints]=await Promise.all([loadWorld(localCity,{hybrid:true,renderer:gl ? renderer : null}),fetch('./assets/spawn-footprints.json').then(r=>r.json()),gpu?gpu.environment(scene):gl?installEnvironment(renderer,scene):null]);
  const updateStreetLevel=await streetLevel(localCity,gl?renderer:null);
  const {triangles,meshes}=city;
  alignCity(localCity,triangles);
  const world=new CollisionWorld(triangles,footprints),spawn=streetSpawn(world),player=new Player(world,spawn.x,spawn.z);
  const avatar=await createCharacter(scene,gl?renderer:null);avatar.root.rotation.y=Math.PI/2;
  const camera=new T.PerspectiveCamera(52,1,.07,3600),ray=new T.Raycaster();
  const weather=gl?climate(scene,sun,camera):null;
  const life=gl?await streetLife(scene,localCity,world,renderer):null;
  const traffic=await trafficView(localCity,world,gl?renderer:null).catch(e=>{console.warn('Traffic unavailable:',e);return null;});localCity.userData.traffic=traffic;
  if(gl){await walls14(localCity);treatments(localCity);await Promise.all([reflections(localCity,wet),theaterShading(localCity)]);glazing(localCity);nightWindows(localCity);}
  const pools=gl?localLights(scene,localCity):null;
  if(gl){await fx14(scene,localCity);closePack();if(!gpu){wearWebGL(scene);giWebGL(scene);}}
  if(gpu){renderer.kcPrepare=gpu.materials(renderer);scene.traverse(renderer.kcPrepare);}
  let updateTiles=null;
  if(gl&&options.far==='built')get('stream-status').hidden=true;
  else if(gl){
    try{ const {streamCity}=await import("./photo-city.js");updateTiles=streamCity(scene,renderer,camera,localCity,world,touch); }
    catch{get("stream-status").textContent="Live renderer unavailable. Local city active.";}
  }else get("stream-status").textContent="Live imagery requires WebGL 2. Local city active.";
  const pipeline=gpu?await gpu.pipeline(renderer,scene,camera,sun):gl?createPipeline(renderer,scene,camera,sun):null;
  const develop=gl?camera14(renderer,scene,gpu):null;
  const updateShadows=gl?shadows(renderer,scene,camera,sun):null;
  const tidy=gl&&!gpu?freeUploaded(renderer):null;
  if(gl&&!gpu)canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();pause();hint.textContent='The graphics reset. Reload the page to keep walking.';start.textContent='Reload';start.onclick=()=>location.reload();});
  const contact=new T.Vector3(),pivot=new T.Vector3(),boom=new T.Vector3(),aim=new T.Vector3(),chest=new T.Vector3();
  const desired=new T.Vector3(),smoothed=new T.Vector3();let first=true,yaw=Math.PI/2,pitch=.03;
  const resize=()=>{renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();pipeline?.resize(innerWidth,innerHeight);};
  const audio=soundscape(),panel=graphicsPanel(audio),adapt=gl?adaptiveResolution(renderer,resize):null;
  resize();addEventListener('resize',resize);
  const economyView=touch&&options.low,blocks=options.cells&&gpu&&(options.mobile||options.cells==='on')&&gl?await import('./cells.js').then(m=>m.cells({T,scene,city:localCity,renderer,camera,sun,gpu:!!gpu,phone:options.mobile})).catch(e=>{console.warn('Block loading unavailable:',e);return null;}):null;
  if(gpu&&!options.mobile&&options.pack){ // Pack the pictures before anything is drawn with them.
    hint.textContent='Packing pictures';
    try{const {squeezer}=await import('./squeeze.js'),run=squeezer(renderer);if(run){const r=await run(scene);console.log('Pictures packed',r.mb.join(' to ')+' MB',r.packed+' packed',r.kept+' kept');}}catch(e){console.warn('Picture packing unavailable:',e);}
  }
  if(gpu){ // Look all the way round once while the title is up, so the first turn has nothing left to build.
    hint.textContent='Getting the street ready';
    // The engine draws a view once per screen refresh. Without waiting for the next one, whole turns were silently skipped.
    const tick=()=>new Promise(r=>{let done=0;const go=()=>{if(!done){done=1;r();}};requestAnimationFrame(()=>setTimeout(go,0));setTimeout(go,250);});
    for(let k=0;k<6;k++){camera.position.set(spawn.x-1,1.75,spawn.z);camera.lookAt(spawn.x-1+Math.sin(k*1.047+.5)*10,1.7,spawn.z-Math.cos(k*1.047+.5)*10);camera.updateMatrixWorld();sky.position.copy(camera.position);
      sun.target.position.set(spawn.x,1.4,spawn.z);sun.position.copy(sun.target.position).addScaledVector(sunDirection,160);
      if(!k)blocks?.ready();develop?.(camera);blocks?.update(k);updateShadows?.(k,true);pipeline.render(0);await tick();}
    if(blocks&&options.mobile)try{ // Both sets of shaders, 14th Street's and the district's, before the walk starts.
      await blocks.warm(done=>{hint.textContent=`Getting the street ready ${Math.round(done*100)}%`;for(const w of [1,0]){gpu.localWeight.value=w;updateShadows?.(6,true);pipeline.render(0);}},tick,eastDetail.map(e=>e.o));
    }catch(e){console.warn('Shaders not prepared:',e);}
  }
  // North-up map from the same mesh triangles as the playable scene.
  const mini=get('mini'),ctx=mini.getContext('2d'),map=document.createElement('canvas');
  map.width=300;map.height=200;const ink=map.getContext('2d');
  const bounds=new T.Box3();
  for(const triangle of triangles)if(triangle.name==='Ground')for(const point of triangle.points)bounds.expandByPoint(point);
  const scale=Math.min(292/(bounds.max.x-bounds.min.x),192/(bounds.max.z-bounds.min.z));
  const mx=x=>150+(x-(bounds.min.x+bounds.max.x)/2)*scale;
  const mz=z=>100+(z-(bounds.min.z+bounds.max.z)/2)*scale;
  ink.fillStyle='#264147';ink.fillRect(0,0,300,200);
  const colors={'Building gray':'#80979a',Asphalt:'#172e34','Sidewalks material':'#557076','Park green':'#718c70'};
  for(const [mat,color] of Object.entries(colors)){
    ink.fillStyle=color;ink.beginPath();
    for(const t of triangles)if(t.material===mat&&t.top){
      const [a,b,c]=t.points;ink.moveTo(mx(a.x),mz(a.z));ink.lineTo(mx(b.x),mz(b.z));ink.lineTo(mx(c.x),mz(c.z));ink.closePath();
    }ink.fill();
  }
  function drawMap(){ctx.drawImage(map,0,0);ctx.save();ctx.translate(mx(player.x),mz(player.z));ctx.rotate(yaw);
    ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(6,7);ctx.lineTo(0,4);ctx.lineTo(-6,7);ctx.closePath();
    ctx.fillStyle='#ffb855';ctx.fill();ctx.strokeStyle='#172c30';ctx.lineWidth=2;ctx.stroke();ctx.restore();}
  let active=false,dragFallback=false,wantJump=false,touchRun=false,stickX=0,stickY=0,stickId=null,lookId=null,lx=0,ly=0;
  const keys=new Set();
  function clearInput(){keys.clear();wantJump=false;touchRun=false;stickX=0;stickY=0;stickId=null;lookId=null;get('stick').firstElementChild.style.transform='';}
  function play(){audio.unlock();active=true;prompt.hidden=true;}
  function pause(){clearInput();active=false;prompt.hidden=false;start.textContent='Resume walk';}
  async function enter(){
    audio.unlock();
    if(touch){play();return;}
    try{
      if(!canvas.requestPointerLock)throw Error();
      await canvas.requestPointerLock();play();
    }catch{dragFallback=true;play();}
  }
  start.disabled=false;start.textContent=touch?'Start walking':'Click to explore';
  hint.textContent=touch?'Left thumb to move · Drag the view to look':'Mouse to look around';
  start.onclick=enter;
  start.addEventListener('pointerup',event=>{if(event.pointerType==='touch'&&!active)enter();});
  document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement===canvas)play();else if(active&&!dragFallback)pause();});
  document.addEventListener('pointerlockerror',()=>{dragFallback=true;play();});
  function look(dx,dy){yaw+=dx*.003;pitch=Math.max(-.5,Math.min(1.12,pitch+dy*.003));}
  document.addEventListener('mousemove',e=>{if(document.pointerLockElement===canvas)look(e.movementX,e.movementY);});
  canvas.onpointerdown=e=>{
    if(!active&&!touch){enter();return;}
    if((touch||dragFallback)&&lookId===null){play();lookId=e.pointerId;lx=e.clientX;ly=e.clientY;canvas.setPointerCapture(e.pointerId);}
  };
  canvas.onpointermove=e=>{if(e.pointerId===lookId){look(e.clientX-lx,e.clientY-ly);lx=e.clientX;ly=e.clientY;}};
  canvas.onpointerup=canvas.onpointercancel=e=>{if(e.pointerId===lookId)lookId=null;};
  document.addEventListener('keydown',e=>{
    if(!active||panel.open)return;
    if(e.code==='Escape'){if(dragFallback||touch)pause();return;}
    if(['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','Space'].includes(e.code)){
      e.preventDefault();keys.add(e.code);if(e.code==='Space'&&!e.repeat)wantJump=true;
    }
  });
  document.addEventListener('keyup',e=>keys.delete(e.code));
  addEventListener('blur',()=>{if(active)pause();});document.addEventListener('visibilitychange',()=>{if(document.hidden&&active)pause();});
  const stick=get('stick');
  function joystick(e){const b=stick.getBoundingClientRect(),x=(e.clientX-b.left-b.width/2)/33,y=(e.clientY-b.top-b.height/2)/33;
    const d=Math.max(1,Math.hypot(x,y));stickX=x/d;stickY=y/d;stick.firstElementChild.style.transform='translate('+stickX*30+'px,'+stickY*30+'px)';}
  stick.onpointerdown=e=>{if(stickId!==null)return;play();stickId=e.pointerId;stick.setPointerCapture(e.pointerId);joystick(e);};
  stick.onpointermove=e=>{if(e.pointerId===stickId)joystick(e);};
  stick.onpointerup=stick.onpointercancel=e=>{if(e.pointerId===stickId){stickId=null;stickX=stickY=0;stick.firstElementChild.style.transform='';}};
  get('run').onpointerdown=e=>{play();touchRun=true;e.target.setPointerCapture(e.pointerId);};
  get('run').onpointerup=get('run').onpointercancel=()=>{touchRun=false;};
  get('jump').onpointerdown=()=>{play();wantJump=true;};
  panel.addEventListener('close',clearInput);
  let previous=performance.now(),acc=0;const fixed=1/90;
  const meter=new URLSearchParams(location.search).has('fps')?document.createElement('output'):null;
  let meterStart=0,meterFrames=0;
  if(meter){meter.style.cssText='position:fixed;right:12px;bottom:27px;color:white;background:#14242ee8;padding:5px 9px;font:14px monospace;pointer-events:none';document.body.append(meter);}
  function frame(now){
    if(economy){
      if(document.hidden){previous=now;requestAnimationFrame(frame);return;}
      const moving=stickId!==null||lookId!==null||wantJump||touchRun||keys.size>0||!player.grounded;
      const interval=1000/(active&&!panel.open?(moving?30:15):8);
      if(now-previous<interval-1){requestAnimationFrame(frame);return;}
    }
    if(meter){if(!meterStart)meterStart=now;
      if(++meterFrames && now-meterStart>=2000){meter.textContent=(meterFrames*1000/(now-meterStart)).toFixed(1)+' FPS';meterFrames=0;meterStart=now;}}

    const elapsed=Math.max(0,(now-previous)/1000),dt=Math.min(.08,elapsed);
    const oldX=player.x,oldZ=player.z;let simTime=0;
    acc+=dt;previous=now;
    const f=(keys.has('KeyW')?1:0)-(keys.has('KeyS')?1:0)-stickY;
    const r=(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0)+stickX;
    const sprinting=touchRun||keys.has('ShiftLeft')||keys.has('ShiftRight');
    const speed=(sprinting?5:1.4)/Math.max(1,Math.hypot(f,r));
    while(acc>=fixed){
      if(active&&!panel.open)player.move(fixed,(f*Math.sin(yaw)+r*Math.cos(yaw))*speed,(-f*Math.cos(yaw)+r*Math.sin(yaw))*speed,wantJump);
      wantJump=false;acc-=fixed;simTime+=fixed;
    }
    chest.set(player.x,player.y+1.42,player.z);
    desired.copy(chest);desired.x+=.46*Math.cos(yaw);desired.z+=.46*Math.sin(yaw);
    if(first)pivot.copy(desired);else pivot.lerp(desired,1-Math.exp(-dt*13));
    aim.copy(pivot);aim.x+=.65*Math.sin(yaw);aim.z-=.65*Math.cos(yaw);
    boom.set(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch)+.13,Math.cos(yaw)*Math.cos(pitch));
    desired.copy(pivot).addScaledVector(boom,3.65);
    if(first)smoothed.copy(desired);else smoothed.lerp(desired,1-Math.exp(-dt*12));
    first=false;boom.subVectors(smoothed,chest);const reach=boom.length();boom.normalize();
    ray.set(chest,boom);let length=reach;
    for(const tri of world.nearby(chest.x,chest.z,reach+.35)){
      if(ray.ray.intersectTriangle(...tri.points,false,contact))length=Math.min(length,Math.max(.09,contact.distanceTo(chest)-.18));
    }
    camera.position.copy(chest).addScaledVector(boom,length);camera.lookAt(aim);
    avatar.update(player,player.x-oldX,player.z-oldZ,dt,simTime,length>.55,sprinting);sky.position.copy(camera.position);
    life?.(camera,now*.001);tidy?.(now*.001);weather?.(now*.001);develop?.(camera);pools?.(camera,now*.001);
    sun.target.position.copy(chest);sun.position.copy(chest).addScaledVector(sunDirection,160);
    if(localCity.userData.arenaGlass)localCity.userData.arenaGlass.emissiveIntensity=.22*(1-T.MathUtils.smoothstep(sun.intensity,0,.65));
    updateShadows?.(now*.001,active&&(!!f||!!r||!player.grounded));
    audio.update(camera,player,Math.hypot(player.x-oldX,player.z-oldZ),wet.value,active&&!panel.open,traffic?.near);
    if(!economy||stickId!==null||lookId!==null||keys.size)adapt?.(elapsed);
    traffic?.update(dt,camera,player);updateEast(player);updateStreetLevel(player,sun.intensity,dt);updateTiles?.(now,elapsed,player);drawMap();blocks?.update(now);try{if(pipeline)pipeline.render(elapsed);else renderer.render(scene,camera);}catch(e){if(gpu){console.error(e);return retryGL(e);}throw e;}
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
main().catch(e=>{console.error(e);if(options.gpu)return retryGL(e);start.disabled=true;start.textContent='Unable to open the city';hint.textContent=e.message;});
new ResizeObserver(entries=>document.body.style.setProperty('--credit-height',entries[0].target.offsetHeight+'px')).observe(document.querySelector('footer'));
