import {radial,updateHybrid} from './hybrid.js';
import * as T from './vendor/three.module.js';
import {TilesRenderer, ReorientationPlugin, CesiumIonAuthPlugin, GLTFLoader, DRACOLoader, KTX2Loader, MeshoptDecoder} from './vendor/tiles.js';
import {apiToken, assetId} from './ion-config.js';
import {latitude, longitude} from './geo-frame.js';

// Centerlines from the two OSM exports, projected into the game frame (east, south).
const ROAD_LINES = [
  [[212.77,-205.61],[210.84,-158.79],[209.35,-122.81],[209.19,-118.7],[207.91,-87.73],[207.61,-80.66]],
  [[-85.45,-205.6],[-86.3,-184.98],[-86.49,-180.39],[-87.57,-151.55],[-87.92,-143.65],[-88.32,-134.37]],
  [[112.78,-205.6],[111.25,-167.41],[110.58,-151.12],[110.36,-145.64],[109.33,-120.27],[109.16,-115.87]],
  [[107.93,-84.74],[100.58,-84.96],[93.54,-85.17],[66.17,-86.28],[62.99,-86.42],[61.2,-86.48],[45.53,-87.13]],
  [[107.93,-84.74],[107.17,-77.14],[101.57,13.04],[99.5,59.63],[99.19,66.57]],
  [[284.78,-78.15],[245.91,-79.41],[227.81,-80.0],[212.72,-80.49],[207.61,-80.66],[202.29,-80.87],[198.57,-81.02],[159.13,-82.64],[139.14,-83.46],[119.25,-84.29],[113.67,-84.51],[107.93,-84.74]],
  [[6.53,-88.7],[-2.02,-89.07],[-79.89,-92.41],[-85.1,-92.54],[-88.32,-92.74]],
  [[-4.14,156.46],[-3.94,148.87],[-3.16,141.69],[-2.15,115.19],[-0.54,72.51],[-0.41,68.33],[-0.16,62.21],[0.05,56.26],[1.59,13.0],[6.06,-81.74],[6.53,-88.7],[6.88,-96.75],[8.69,-139.56],[9.23,-152.1],[9.75,-164.26],[9.9,-168.06],[10.04,-171.2],[10.2,-174.94],[10.23,-175.77],[11.5,-205.6]],
  [[109.16,-115.87],[109.09,-114.17]],
  [[109.09,-114.17],[108.18,-90.98],[107.93,-84.74]],
  [[45.53,-87.13],[32.92,-87.68],[15.1,-88.36],[6.53,-88.7]],
  [[-99.34,153.16],[-102.63,152.89],[-109.45,152.65],[-188.17,148.26],[-198.3,147.31]],
  [[-60.3,363.26],[-48.58,363.81],[-31.42,364.64],[-20.78,365.14],[-12.36,365.5],[-4.3,365.91],[34.77,367.72],[75.33,369.22],[80.96,369.41],[88.92,369.69]],
  [[-96.42,58.89],[-91.01,59.11],[-85.77,59.27],[-38.51,60.65],[-7.66,61.9],[-0.16,62.21],[7.89,62.51],[47.88,64.29],[87.01,66.03],[90.75,66.2],[99.19,66.57]],
  [[-96.42,58.89],[-98.58,58.84],[-105.27,58.54],[-140.99,57.22],[-185.14,54.93],[-192.87,54.78],[-200.31,54.45],[-240.49,52.11]],
  [[192.05,166.84],[184.9,166.25],[148.57,163.24],[109.22,161.3],[104.19,161.21],[96.67,160.63],[87.29,160.34],[83.79,160.23],[4.73,156.66],[-4.14,156.46],[-14.03,156.13],[-75.78,153.95],[-90.52,153.39],[-95.75,153.24],[-99.34,153.16]],
  [[-107.97,361.03],[-112.18,360.74],[-116.94,360.59],[-124.49,360.24],[-148.9,359.11],[-161.52,358.67],[-195.71,356.92],[-205.29,356.47],[-214.25,354.21],[-217.83,353.63],[-218.91,353.45],[-240.5,352.84]],
  [[-200.65,197.22],[-200.85,206.49]],
  [[-101.82,202.67],[-102.38,211.79],[-102.51,213.76],[-103.05,221.99],[-103.41,230.34],[-103.72,239.01],[-105.3,284.47],[-106.25,311.9],[-106.81,327.78]],
  [[-6.44,226.56],[2.01,227.23],[39.98,228.62],[80.25,229.86],[85.78,230.06],[94.46,230.36],[107.36,230.74],[116.6,230.96],[138.92,233.06],[147.34,234.11],[175.22,237.11],[185.68,238.06],[192.05,238.66]],
  [[-200.85,206.49],[-201.46,223.43],[-204.98,346.5],[-205.02,347.96],[-205.29,356.47],[-205.49,362.06],[-206.99,404.32],[-207.56,419.64]],
  [[-187.36,-79.93],[-188.95,-35.44],[-189.84,-10.64],[-189.94,-7.82],[-190.28,1.65],[-190.41,4.22],[-192.6,48.12],[-192.87,54.78],[-193.3,62.73],[-195.57,103.91],[-195.77,107.52]],
  [[-107.97,361.03],[-108.13,368.12],[-109.29,419.64]],
  [[-6.44,226.56],[-5.96,220.08],[-5.33,208.28]],
  [[-4.26,167.37],[-4.26,164.55],[-4.14,156.46]],
  [[-195.77,107.52],[-197.59,140.7],[-198.3,147.31],[-198.6,153.33],[-199.2,155.8]],
  [[-12.36,365.5],[-11.96,358.22],[-11.62,349.16],[-11.0,333.64],[-10.47,319.81],[-10.29,315.37],[-7.68,247.87],[-6.95,234.49],[-6.44,226.56]],
  [[-14.38,419.65],[-12.75,370.44],[-12.36,365.5]],
  [[-107.97,361.03],[-104.04,361.19],[-99.04,361.41],[-97.82,361.46],[-71.49,362.69],[-60.3,363.26]],
  [[94.78,214.51],[94.71,219.96],[94.46,230.36]],
  [[96.67,160.63],[96.36,168.21],[96.22,173.3]],
  [[-97.34,85.35],[-98.14,117.29],[-98.7,134.99],[-99.04,145.78],[-99.34,153.16],[-99.73,159.95],[-99.82,161.75]],
  [[-95.12,28.36],[-96.14,52.38],[-96.42,58.89]],
  [[-96.42,58.89],[-96.6,65.12],[-97.34,85.35]],
  [[-91.86,-50.47],[-92.93,-24.62],[-93.32,-14.88],[-94.15,5.41],[-95.12,28.36]],
  [[-90.65,-79.93],[-91.86,-50.47]],
  [[94.46,230.36],[94.25,239.15],[93.92,253.76],[93.6,261.43],[88.92,369.69]],
  [[87.0,417.77],[86.92,419.64]],
  [[88.92,369.69],[94.47,369.8],[94.77,369.81],[100.66,369.94],[138.69,371.13],[141.7,371.25],[180.56,372.54],[192.05,372.92]],
  [[88.92,369.69],[88.84,374.53],[87.0,417.77]],
  [[-106.81,327.78],[-107.67,352.65],[-107.97,361.03]],
  [[97.92,115.79],[97.75,121.92],[97.66,124.95],[97.58,127.7],[96.94,150.99],[96.67,160.63]],
  [[99.19,66.57],[99.1,72.73],[97.92,115.79]],
  [[-200.85,206.49],[-191.25,208.32],[-181.22,210.28],[-158.07,215.41],[-154.52,216.2],[-141.75,219.1],[-128.22,220.65],[-112.45,221.01],[-106.22,221.71],[-103.05,221.99]],
  [[-103.05,221.99],[-99.47,222.19],[-92.99,223.44],[-54.45,225.38],[-14.96,226.14],[-6.44,226.56]]
];
const ROAD_SAMPLES = [
  [3.83,-34.37],
  [180.45,237.59],
  [-201.16,214.96],
  [265.34,-78.78],
  [-190.11,-3.08],
  [-4.2,160.5],
  [112.01,-186.51],
  [-85.87,-195.29],
  [94.97,66.38],
  [-96.97,75.24],
  [-8.99,281.62],
  [149.13,-83.05],
  [8.96,-145.83],
  [-91.26,-65.2],
  [211.8,-182.2],
  [-103.56,234.67],
  [91.98,160.49],
  [3.87,62.36],
  [-196.68,124.11],
  [94.09,246.46],
  [-83.15,153.67],
  [166.74,164.74],
  [53.37,-86.8],
  [104.37,-32.05]
];

export function streamCity(scene, renderer, camera, localCity, world, mobile) {
  const status = document.querySelector('#stream-status');
  const credits = document.querySelector('#providers');
  const tiles = new TilesRenderer();
  tiles.fetchOptions = {cache: 'no-store'};
  tiles.registerPlugin(new CesiumIonAuthPlugin({assetId, apiToken, autoRefreshToken: true, useRecommendedSettings: true}));
  // Start near the district street elevation above WGS84. Street samples refine this in memory.
  tiles.registerPlugin(new ReorientationPlugin({lat:T.MathUtils.degToRad(latitude),
    lon:T.MathUtils.degToRad(longitude), height:255, azimuth:Math.PI}));
  const draco = new DRACOLoader().setDecoderPath('./vendor/draco/').setWorkerLimit(mobile ? 1 : 3);
  const basis = new KTX2Loader().setTranscoderPath('./vendor/basis/').setWorkerLimit(mobile ? 1 : 3).detectSupport(renderer);
  if (mobile) {
    tiles.downloadQueue.maxJobsPerOrigin=5;
    tiles.parseQueue.maxJobs=1;
  }
  tiles.manager.addHandler(/\.gl(?:tf|b)$/i, new GLTFLoader(tiles.manager).setDRACOLoader(draco).setKTX2Loader(basis).setMeshoptDecoder(MeshoptDecoder));
  tiles.lruCache.minSize = mobile ? 338 : 900;
  tiles.lruCache.maxSize = mobile ? 600 : 1600;
  if (mobile && "minBytesSize" in tiles.lruCache) tiles.lruCache.minBytesSize = 112.5 * 1024 * 1024;
  if ('maxBytesSize' in tiles.lruCache) tiles.lruCache.maxBytesSize = (mobile ? 150 : 400) * 1024 * 1024;
  let detailTarget = 6;
  tiles.errorTarget = detailTarget;
  const isIPhone = /iPhone/i.test(navigator.userAgent);
  camera.near = 0.1;
  camera.far = 4000;
  camera.updateProjectionMatrix();
  function syncCamera() {
    tiles.setCamera(camera);
    tiles.setResolutionFromRenderer(camera, renderer);
  }
  syncCamera();
  window.addEventListener('resize', () => requestAnimationFrame(syncCamera));
  const terrain = new T.Group();
  terrain.add(tiles.group);
  scene.add(terrain);
  const drawnTiles=new Set();
  let lastStats=-Infinity,lastScan=-Infinity,scan=false,openQuery=null,visibleCount=null;
  const gl=renderer.isWebGLRenderer?renderer.getContext():null,pending=[];
  function tileStats(now){
    scan=false;
    if(!gl){
      if(panel.open && now-lastStats>=400){
        stats.textContent='Google tiles drawn: '+drawnTiles.size+' · selected: '+tiles.visibleTiles.size+' · WebGPU (visibility query unavailable)';
        lastStats=now;
      }
      drawnTiles.clear();return;
    }
    if(!panel.open || gl.isContextLost()){
      for(const item of pending)gl.deleteQuery(item.query);
      pending.length=0;visibleCount=null;lastScan=-Infinity;
    }else{
      // Poll completed sample queries without waiting for the GPU. Only the open
      // debug panel measures one frame at a time, at most once every two seconds.
      if(pending.length && pending.every(item=>gl.getQueryParameter(item.query,gl.QUERY_RESULT_AVAILABLE))){
        const passed=new Set();
        for(const {tile,query} of pending){
          if(gl.getQueryParameter(query,gl.QUERY_RESULT))passed.add(tile);
          gl.deleteQuery(query);
        }
        visibleCount=passed.size;pending.length=0;
      }
      if(!drawnTiles.size && !pending.length)visibleCount=0;
      if(ready && !pending.length && now-lastScan>=2000){
        scan=true;lastScan=now;
      }
      if(now-lastStats>=400){
        stats.textContent='Google tiles visible: '+(visibleCount??'…')+' · drawn: '+drawnTiles.size+' · selected: '+tiles.visibleTiles.size;
        lastStats=now;
      }
    }
    drawnTiles.clear();
  }
  const errorByMesh = new WeakMap();
  tiles.addEventListener('load-model', ({scene:model, tile}) => {
    model.traverse(obj => {
      if (!obj.isMesh) return;
      errorByMesh.set(obj, tile.geometricError);
      obj.layers.set(2);
      const before=obj.onBeforeRender,after=obj.onAfterRender;
      obj.onBeforeRender=function(renderer,world,view,...args){
        before.call(this,renderer,world,view,...args);
        if(scan && view===camera && !world.overrideMaterial && !openQuery){
          const query=gl.createQuery();
          if(query){gl.beginQuery(gl.ANY_SAMPLES_PASSED,query);openQuery=query;}
        }
      };
      obj.onAfterRender=function(renderer,world,view,...args){
        if(openQuery){
          gl.endQuery(gl.ANY_SAMPLES_PASSED);pending.push({tile,query:openQuery});openQuery=null;
        }
        after.call(this,renderer,world,view,...args);
        if(view===camera && !world.overrideMaterial)drawnTiles.add(tile);
      };
      obj.receiveShadow = true;
      obj.castShadow = false;
      // Photogrammetry may be supplied as unlit glTF. Retain the image and vertex colors.
      const light = m => {
        if (!m.isMeshBasicMaterial) return m;
        const result = new T.MeshStandardMaterial({map:m.map, color:m.color, vertexColors:m.vertexColors,
          side:m.side, transparent:m.transparent, opacity:m.opacity, alphaTest:m.alphaTest, roughness:1});
        m.dispose();
        return result;
      };
      obj.material = Array.isArray(obj.material) ? obj.material.map(light) : light(obj.material);
      for(const material of [].concat(obj.material)) radial(material,'tiles');
      renderer.kcPrepare?.(obj);
    });
  });
  // A temporary downward-facing camera requests detail at the calibration sites
  // independently of where the player is looking. It never renders a frame.
  const surveyCamera = new T.OrthographicCamera(-310,310,310,-310,1,600);
  surveyCamera.position.set(0,300,0);
  surveyCamera.up.set(0,0,-1);
  surveyCamera.lookAt(0,0,0);
  surveyCamera.updateMatrixWorld();
  camera.layers.enable(2);
  tiles.setCamera(surveyCamera);
  tiles.setResolution(surveyCamera,8192,8192);

  let dirtyCredits = true, ready = false, failed = false;
  let elapsed = 0, frames = 0, slow = 0;
  let began = null, nextProbe = 0, cursor = 0;
  const measured = new Map();
  const ray = new T.Raycaster(), down = new T.Vector3(0,-1,0);
  ray.layers.enable(2);
  ray.firstHitOnly = true;
  const settingsKey = 'kc-photo-road-alignment-v1';
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(settingsKey)) || {}; } catch {}
  let fixedHeight = Number.isFinite(saved.y);
  terrain.position.set(Number.isFinite(saved.x)?saved.x:0, fixedHeight?saved.y:0, Number.isFinite(saved.z)?saved.z:0);
  function persist(){
    try {localStorage.setItem(settingsKey,JSON.stringify({x:terrain.position.x,z:terrain.position.z,y:fixedHeight?terrain.position.y:null}));} catch {}
  }

  const coords=[];
  for(const line of ROAD_LINES) for(let i=1;i<line.length;i++){
    for(const [x,z] of [line[i-1],line[i]]) coords.push(x,.08,z);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  const overlay=new T.LineSegments(geometry,new T.LineBasicMaterial({
    color:0x8de3ed,transparent:true,opacity:.38,depthTest:false,depthWrite:false,toneMapped:false
  }));
  overlay.renderOrder=100;overlay.visible=false;scene.add(overlay);
  let overlayTimer;
  function showRoads(){
    overlay.visible=true;clearTimeout(overlayTimer);
    overlayTimer=setTimeout(()=>{overlay.visible=false;},10000);
  }

  const panel=document.createElement('details');
  panel.style.cssText='position:absolute;left:max(10px,env(safe-area-inset-left));top:115px;background:#162a31ed;color:white;padding:6px;border-radius:5px;font:12px system-ui;max-height:42dvh;overflow:auto;z-index:3';
  const label=document.createElement('summary');label.textContent='Alignment';panel.append(label);
  const readout=document.createElement('output');readout.style.display='block';panel.append(readout);
  const stats=document.createElement('div');stats.textContent='Google tiles visible: 0 · drawn: 0 · selected: 0';panel.append(stats);
  const note=document.createElement('div');panel.append(note);
  function display(){
    const pos=terrain.position;
    readout.textContent='Height '+pos.y.toFixed(1)+' m · E '+pos.x.toFixed(0)+' · N '+(-pos.z).toFixed(0)+' m';
  }
  function row(title,buttons){
    const group=document.createElement('div');group.append(title+' ');
    for(const [name,action] of buttons){
      const b=document.createElement('button');b.type='button';b.textContent=name;
      b.setAttribute('aria-label',title+' '+name);b.style.cssText='min-width:34px;min-height:36px;margin:2px;touch-action:manipulation';
      b.onclick=action;group.append(b);
    }
    panel.append(group);
  }
  function adjust(axis,amount){
    terrain.position[axis]+=amount;
    if(axis==='y') fixedHeight=true;
    else if(!ready){measured.clear();cursor=0;}
    terrain.updateMatrixWorld(true);display();persist();
    if(ready && axis!=='y')showRoads();
  }
  row('Height',[['−',()=>adjust('y',-.5)],['+',()=>adjust('y',.5)]]);
  row('Shift 1 m',[['N',()=>adjust('z',-1)],['S',()=>adjust('z',1)],['E',()=>adjust('x',1)],['W',()=>adjust('x',-1)]]);
  row('Debug',[['Show roads',showRoads]]);
  document.body.append(panel);display();
  function calibrate(now){
    // Keep only the most detailed hit observed for each distinct street point.
    for(let count=0;count<4;count++){
      const i=cursor++ % ROAD_SAMPLES.length;
      const [x,z]=ROAD_SAMPLES[i];
      ray.set(new T.Vector3(x,terrain.position.y+300,z),down);
      const hits=[];tiles.raycast(ray,hits);
      const hit=hits[0],error=hit && errorByMesh.get(hit.object);
      if(!hit || !Number.isFinite(error) || error>=4 || !Number.isFinite(hit.point.y))continue;
      if(!measured.has(i)||error<=measured.get(i).error)
        measured.set(i,{error,y:hit.point.y-terrain.position.y});
    }
    if(measured.size<ROAD_SAMPLES.length && now-began<10000)return;
    tiles.deleteCamera(surveyCamera);
    if(!fixedHeight && measured.size>=15){
      const heights=[...measured.values()].map(p=>p.y).sort((a,b)=>a-b);
      terrain.position.y = 9.0 - heights[Math.ceil(heights.length*.2)-1];
    }
    note.textContent=fixedHeight?'Manual height':measured.size>=15?'Road samples: '+measured.size+'/24':'Too few fine road hits. Adjust height manually.';
    terrain.updateMatrixWorld(true);display();showRoads();
    ready=true;localCity.visible=true;tiles.group.visible=true;
    document.querySelector('#google-credits').hidden=false;
    status.textContent='Live imagery loaded';status.hidden=false;
    window.setTimeout(()=>{status.hidden=true;},5000);
  }
  tiles.addEventListener('tile-visibility-change',()=>{dirtyCredits=true;});
  tiles.addEventListener('load-error', ({tile,error})=>{
    if (failed || ready || (tile && tiles.visibleTiles.size)) return;
    const code = String(error?.message).match(/\b[45]\d\d\b/)?.[0];
    status.textContent = 'Live imagery unavailable'+(code?' (HTTP '+code+')':' (no HTTP status)');
    if (!tile) failed=true;
  });
  function updateCredits() {
    const text = new Set();
    for (const item of tiles.getAttributions()) {
      if (item.type === 'string') text.add(item.value);
      if (item.type === 'html') text.add(new DOMParser().parseFromString(item.value,'text/html').body.textContent.trim());
    }
    if (!tiles.getPluginByName('GOOGLE_CLOUD_AUTH_PLUGIN')) {
      const counts = new Map();
      for (const tile of tiles.visibleTiles) {
        for (const author of (tile.engineData.metadata?.asset?.copyright || '').split(';')) {
          const name = author.trim();
          if (name) counts.set(name,(counts.get(name)||0)+1);
        }
      }
      for (const [name] of [...counts].sort((a,b)=>b[1]-a[1])) text.add(name);
    }
    credits.textContent = [...text].filter(Boolean).join(' · ');
    dirtyCredits=false;
  }
  return (now,dt,player)=>{
    tileStats(now);
    if (failed) return;
    camera.updateMatrixWorld();
    terrain.updateMatrixWorld(true);
    tiles.setResolutionFromRenderer(camera,renderer);
    // Ion can install the Google plugin asynchronously and reset its target to 20.
    tiles.errorTarget = detailTarget;
    tiles.update();
    // Continue refining offscreen until street-level tiles can replace the fallback.
    tiles.group.visible = ready;
    if (!ready && tiles.visibleTiles.size) {
      if (began===null) began=now;
      terrain.updateMatrixWorld(true);
      if(now>=nextProbe){calibrate(now);nextProbe=now+50;}
    }
    updateHybrid(localCity,player,ready);
    if (ready && dirtyCredits) updateCredits();
    if (isIPhone && ready && dt>0 && dt<1 && !document.hidden) {
      elapsed+=dt;frames++;
      if (elapsed>=3) {
        slow=frames/elapsed<30 ? slow+1 : 0;
        if (slow>=2) {detailTarget=Math.min(10,detailTarget+2);slow=0;}
        frames=0;elapsed=0;
      }
    }
  };
}
