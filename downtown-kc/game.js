import {streetLevel} from './street-level.js';
import {streetSpawn} from './street-spawn.js';
import * as T from './vendor/three.module.js';
import {alignCity} from './geo-frame.js';
import {loadWorld} from './world.js';
import {CollisionWorld,Player} from './controller.js';
import {createCharacter} from './character.js';
import {createPipeline,installEnvironment,sunDirection} from './live-render.js';
const get=id=>document.getElementById(id);
const canvas=get('view'),start=get('start'),hint=get('hint'),prompt=get('prompt');
const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
document.body.classList.toggle('touch',touch);
for(const control of document.querySelectorAll('canvas, #stick, button')){
  control.addEventListener('touchstart',event=>event.preventDefault(),{passive:false});
  control.addEventListener('contextmenu',event=>event.preventDefault());
}
async function main(){
  let renderer;
  const gl=canvas.getContext('webgl2',{antialias:true,powerPreference:'high-performance'});
  if(gl)renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true});
  else {const {SoftwareView}=await import('./software.js');renderer=new SoftwareView(canvas);}
  if(gl)renderer.transmissionResolutionScale=.5;
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=.95;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
  const scene=new T.Scene();scene.fog=new T.Fog(0xd5e4e8,650,3000);
  const sky=new T.Mesh(new T.SphereGeometry(1300,36,18),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{sunDirection:{value:sunDirection}},
    vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}',
    fragmentShader:`uniform vec3 sunDirection;varying vec3 dir;void main(){vec3 d=normalize(dir);
    vec3 col=mix(vec3(.84,.89,.89),vec3(.16,.47,.76),smoothstep(-.035,.85,d.y));
    float sun=dot(d,sunDirection);col+=vec3(1.,.83,.62)*smoothstep(.9994,.99986,sun);
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
    }`}));
  sky.renderOrder=-1000;sky.name="Daytime sky";
  scene.add(sky,new T.HemisphereLight(0xc5deff,0xa49a90,.6));
  const sun=new T.DirectionalLight(0xfff1da,2.5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-30,right:30,top:30,bottom:-30,near:1,far:220});
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.02;sun.shadow.bias=-.0005;scene.add(sun,sun.target);
  const localCity=new T.Group();scene.add(localCity);
  const [city,footprints]=await Promise.all([loadWorld(localCity,{hybrid:true,renderer:gl ? renderer : null}),fetch('./assets/spawn-footprints.json').then(r=>r.json()),gl?installEnvironment(renderer,scene):null]);
  const updateStreetLevel=await streetLevel(localCity);
  const {triangles,meshes}=city;
  alignCity(localCity,triangles);
  const world=new CollisionWorld(triangles,footprints),spawn=streetSpawn(world),player=new Player(world,spawn.x,spawn.z);
  const avatar=await createCharacter(scene);avatar.root.rotation.y=Math.PI/2;
  const camera=new T.PerspectiveCamera(52,1,.07,2000),ray=new T.Raycaster();
  let updateTiles=null;
  if(gl){
    try{ const {streamCity}=await import("./photo-city.js");updateTiles=streamCity(scene,renderer,camera,localCity,world,touch); }
    catch{get("stream-status").textContent="Live renderer unavailable. Local city active.";}
  }else get("stream-status").textContent="Live imagery requires WebGL 2. Local city active.";
  const pipeline=gl?createPipeline(renderer,scene,camera,sun):null;
  const contact=new T.Vector3(),pivot=new T.Vector3(),boom=new T.Vector3(),aim=new T.Vector3(),chest=new T.Vector3();
  const desired=new T.Vector3(),smoothed=new T.Vector3();let first=true,yaw=Math.PI/2,pitch=.03;
  const resize=()=>{renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();pipeline?.resize(innerWidth,innerHeight);};
  resize();addEventListener('resize',resize);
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
  function play(){active=true;prompt.hidden=true;}
  function pause(){clearInput();active=false;prompt.hidden=false;start.textContent='Resume walk';}
  async function enter(){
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
    if(!active)return;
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
  let previous=performance.now(),acc=0;const fixed=1/90;
  const meter=new URLSearchParams(location.search).has('fps')?document.createElement('output'):null;
  let meterStart=0,meterFrames=0;
  if(meter){meter.style.cssText='position:fixed;right:12px;bottom:27px;color:white;background:#14242ee8;padding:5px 9px;font:14px monospace;pointer-events:none';document.body.append(meter);}
  function frame(now){
    if(meter){if(!meterStart)meterStart=now;
      if(++meterFrames && now-meterStart>=2000){meter.textContent=(meterFrames*1000/(now-meterStart)).toFixed(1)+' FPS';meterFrames=0;meterStart=now;}}

    const elapsed=(now-previous)/1000,dt=Math.min(.08,elapsed);
    const oldX=player.x,oldZ=player.z;let simTime=0;
    acc+=dt;previous=now;
    const f=(keys.has('KeyW')?1:0)-(keys.has('KeyS')?1:0)-stickY;
    const r=(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0)+stickX;
    const sprinting=touchRun||keys.has('ShiftLeft')||keys.has('ShiftRight');
    const speed=(sprinting?5:1.4)/Math.max(1,Math.hypot(f,r));
    while(acc>=fixed){
      if(active)player.move(fixed,(f*Math.sin(yaw)+r*Math.cos(yaw))*speed,(-f*Math.cos(yaw)+r*Math.sin(yaw))*speed,wantJump);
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
    sun.target.position.copy(chest);sun.position.copy(chest).addScaledVector(sunDirection,160);
    if(localCity.userData.arenaGlass)localCity.userData.arenaGlass.emissiveIntensity=.22*(1-T.MathUtils.smoothstep(sun.intensity,0,.65));
    renderer.shadowMap.needsUpdate=true;
    updateStreetLevel(player,sun.intensity);updateTiles?.(now,elapsed,player);drawMap();if(pipeline)pipeline.render(elapsed);else renderer.render(scene,camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
main().catch(e=>{console.error(e);start.disabled=true;start.textContent='Unable to open the city';hint.textContent=e.message;});
new ResizeObserver(entries=>document.body.style.setProperty('--credit-height',entries[0].target.offsetHeight+'px')).observe(document.querySelector('footer'));
