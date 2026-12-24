// Phase 31. One Gaussian splat object by a storefront on 14th, drawn by VLAM. Test object, not part of the real street.
import * as N from './vendor/three.tsl.js';
import {Scene} from './vendor/three.webgpu.js';
import {SplatMesh} from './vendor/lab/vlam/index.js';
import {loadSplatData} from './vendor/lab/vlam/loaders.js';
import {look} from './hours.js';
import {options} from './options.js';
import {wet} from './climate.js';
export async function placeSplat(){
  const data=await loadSplatData('./assets/lab31/potted-plant.ply');
  const m=new SplatMesh(data,{orientation:'source'});m.name='Lab 31 splat';
  m.position.set(-14,.226,73.02);m.rotation.y=.6;
  // Splats keep the light they were made in. Without this they glow at night. One hand-set tint per time of day;
  // it can't follow the street lamps, cast a shadow or get wet. labsplat=raw shows them untouched.
  if(options.labsplat!=='raw'){
    const tone={day:[.62,.64,.66],overcast:[.6,.62,.65],golden:[.64,.56,.47],blue:[.40,.43,.50],night:[.52,.42,.31]}[options.time],dim=N.uniform(1);
    m.modifiers=[ctx=>({color:N.vec4(ctx.color.rgb.mul(N.vec3(...tone)).mul(dim),ctx.color.a)})];
    const update=m.update.bind(m);m.update=(c,r)=>{dim.value=1-.18*wet.value;return update(c,r);};
  }
  const scene=new Scene();scene.add(m);return {scene,mesh:m};
}
