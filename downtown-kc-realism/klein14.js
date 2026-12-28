// FLUX.2 Klein views of the running game, projected back onto the building they show. First building: Bristol, south side of 14th.
// Three calibrated views were repainted by Klein, lined up with the real walls by camera matrix and depth, blended by angle and
// written into one sheet that lies on the front (tools/overhaul/bristol). Red, green and blue replace the surface colour.
// A second picture says how far back each point is, so paint only lands on the surface it was made from. A third carries how much
// of Klein's daylight to add where the game's own shade is darker. Upstairs panes show Klein's glass; downstairs glass is the game's.
// The sun and its shadows stay the game's. ?klein=off shows the building without it.
import * as T from './vendor/three.module.js';
import {options} from './options.js';
export const klein={on:new URLSearchParams(location.search).get('klein')!=='off',map:null,box:null,surfaces:0};
const PARTS=/^(Building 186583315|14th benchmark • (window frames|stone)|HD Building 186583315 - stone|Window return|Soffit)$/;
export async function klein14(city){
  if(!klein.on||!options.gpu||options.time!=='day')return;
  try{
    const box=await fetch('./assets/klein/bristol.json').then(r=>r.json()),load=f=>new T.TextureLoader().loadAsync('./assets/klein/'+f);
    const [rgb,depth,light]=await Promise.all([load('bristol.webp'),load('bristol-depth.png'),load('bristol-light.png')]);
    rgb.colorSpace=T.SRGBColorSpace;depth.colorSpace=light.colorSpace=T.NoColorSpace;for(const t of [rgb,depth,light]){t.flipY=false;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;}
    rgb.anisotropy=options.mobile?4:8;depth.minFilter=depth.magFilter=T.NearestFilter;depth.generateMipmaps=false;
    light.generateMipmaps=false;light.minFilter=T.LinearFilter;Object.assign(klein,{map:rgb,depth,light,box});
    city.traverse(o=>{if(!o.isMesh||!PARTS.test(o.name))return;for(const m of [].concat(o.material)){if(!m.isMeshStandardMaterial||m.transparent||m.userData.klein)continue;m.userData.klein=m.metalness>.8?2:1;klein.surfaces++;}});
  }catch(e){console.warn('Klein projection unavailable:',e);klein.map=null;}
}
