import * as T from './vendor/three.module.js';
export const playerXZ={value:new T.Vector2()}, live={value:0};
// Small Oak St detail (lamps, fences, cars) is skipped while the player is west of `x`.
// EAST is in street-grid metres. `x` is in world metres, 100 more than the grid.
export const eastDetail=[],EAST=112;
const installed=new WeakSet();
export function radial(material,mode){
  if(installed.has(material))return;
  installed.add(material);
  material.userData.hybridMode=mode;
  const prior=material.onBeforeCompile.bind(material),oldKey=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>oldKey+'-kc-'+mode;
  material.onBeforeCompile=(s,r)=>{
    prior(s,r);
    s.uniforms.kcPlayer=playerXZ;s.uniforms.kcLive=live;
    s.vertexShader='varying vec2 kcXZ;\n'+s.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\n kcXZ=(transpose(mat3(viewMatrix))*mvPosition.xyz+cameraPosition).xz;');
    const range=mode==='tiles'?'d < 22500.0':mode==='surface'?'d >= 22500.0':'d > 28900.0';
    s.fragmentShader='varying vec2 kcXZ; uniform vec2 kcPlayer; uniform float kcLive;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',
      '#include <clipping_planes_fragment>\n if(kcLive>0.5){ vec2 delta=kcXZ-kcPlayer; float d=dot(delta,delta); if('+range+') discard; }');
  };
  material.needsUpdate=true;
}
// Runs every frame from game.js, with or without live imagery.
// Entries hide by x alone, or by distance r from a box [x0,z0,x1,z1], all in world metres.
export function updateEast(player){for(const e of eastDetail)e.o.visible=e.box?Math.hypot(Math.max(e.box[0]-player.x,0,player.x-e.box[2]),Math.max(e.box[1]-player.z,0,player.z-e.box[3]))<e.r:player.x>e.x;}
export function updateHybrid(localCity,player,streaming){
  playerXZ.value.set(player.x,player.z);live.value=Number(streaming);
  if(!streaming)return;
  for(const item of localCity.userData.landmarks||[]){
    const p=item.center;item.group.visible=(p.x-player.x)**2+(p.z-player.z)**2<=170**2;
  }
}
