import * as T from './vendor/three.module.js';
import {TilesRenderer, ReorientationPlugin, CesiumIonAuthPlugin, GLTFLoader, DRACOLoader, KTX2Loader, MeshoptDecoder} from './vendor/tiles.js';
import {apiToken, assetId} from './ion-config.js';
import {latitude, longitude} from './geo-frame.js';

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
    tiles.downloadQueue.maxJobs=5;
    tiles.parseQueue.maxJobs=1;
    tiles.lruCache.minBytesSize=64*1024*1024;
    tiles.lruCache.maxBytesSize=128*1024*1024;
  }
  tiles.manager.addHandler(/\.gl(?:tf|b)$/i, new GLTFLoader(tiles.manager).setDRACOLoader(draco).setKTX2Loader(basis).setMeshoptDecoder(MeshoptDecoder));
  tiles.setCamera(camera);
  const terrain = new T.Group();
  terrain.add(tiles.group);
  scene.add(terrain);
  const errorByMesh = new WeakMap();
  tiles.addEventListener('load-model', ({scene:model, tile}) => {
    model.traverse(obj => {
      if (!obj.isMesh) return;
      errorByMesh.set(obj, tile.geometricError);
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
    });
  });
  let dirtyCredits = true, ready = false, failed = false;
  let probeTime = -Infinity, lastX = Infinity, lastZ = Infinity, offset = 0;
  let elapsed = 0, frames = 0, slow = 0;
  const down = new T.Vector3(0,-1,0), ray = new T.Raycaster();
  ray.firstHitOnly = true;
  const probes = [[0,0],[2,0],[-2,0],[0,2],[0,-2],[4,0],[-4,0],[0,4],[0,-4]];
  function sampleStreet(player) {
    const samples = [];
    for (const [dx,dz] of probes) {
      const x = player.x + dx, z = player.z + dz;
      const floor = world.floor(x,z,3);
      if (!Number.isFinite(floor) || floor > .32) continue;
      ray.set(new T.Vector3(x,terrain.position.y+55,z),down);
      const hits = []; tiles.raycast(ray,hits);
      const hit = hits[0];
      if (!hit || !(errorByMesh.get(hit.object) < 4)) continue;
      const candidate = terrain.position.y + floor - hit.point.y;
      if (Math.abs(candidate) > 50 || (ready && Math.abs(candidate-offset)>3)) continue;
      samples.push(candidate);
    }
    if (samples.length < 3) return false;
    samples.sort((a,b)=>a-b);
    const median = samples[samples.length >> 1];
    if (samples.filter(v => Math.abs(v-median)<.8).length < 3) return false;
    offset = median;
    return true;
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
    if (failed) return;
    camera.updateMatrixWorld();
    terrain.updateMatrixWorld(true);
    tiles.setResolutionFromRenderer(camera,renderer);
    tiles.update();
    // Continue refining offscreen until street-level tiles can replace the fallback.
    tiles.group.visible = ready;
    if (tiles.visibleTiles.size && now-probeTime > (ready ? 1500 : 450) &&
        (!ready || Math.hypot(player.x-lastX,player.z-lastZ)>2)) {
      probeTime=now;
      if (sampleStreet(player)) {
        if (!ready) {
          terrain.position.y=offset;
          ready=true;
          localCity.visible=false;
          tiles.group.visible=true;
          document.querySelector('#google-credits').hidden=false;
          status.textContent = 'Live imagery loaded';
          status.hidden = false;
          window.setTimeout(() => { status.hidden = true; }, 5000);
        }
        lastX=player.x;lastZ=player.z;
      }
    }
    if (ready) {
      terrain.position.y=T.MathUtils.damp(terrain.position.y,offset,4,Math.min(dt,.1));
      terrain.updateMatrixWorld(true);
      if (dirtyCredits) updateCredits();
    }
    if (mobile && dt>0 && dt<1 && !document.hidden) {
      elapsed+=dt;frames++;
      if (elapsed>=3) {
        slow=frames/elapsed<40 ? slow+1 : 0;
        if (slow>=2) {tiles.errorTarget=Math.min(48,Math.max(20,tiles.errorTarget)+4);slow=0;}
        frames=0;elapsed=0;
      }
    }
  };
}
