// FLUX.2 Klein views of the running game, projected back onto the building they show. First building: Bristol, south side of 14th.
// Three calibrated views were repainted by Klein, lined up with the real walls by camera matrix and depth, blended by angle and
// written into one sheet that lies on the front (tools/overhaul/bristol). Red, green and blue replace the surface colour.
// Alpha is how far back that point of the wall is, so paint only lands on the surface it was made from.
// The game still does the light, shadow and glass. ?klein=off shows the building without it.
import * as T from './vendor/three.module.js';
import {options} from './options.js';
export const klein={on:new URLSearchParams(location.search).get('klein')!=='off',map:null,box:null,surfaces:0};
const PARTS=/^(Building 186583315|14th benchmark • (window frames|stone)|HD Building 186583315 - stone|Window return|Soffit)$/;
export async function klein14(city){
  if(!klein.on||!options.gpu||options.time!=='day')return;
  try{
    const box=await fetch('./assets/klein/bristol.json').then(r=>r.json()),load=f=>new T.TextureLoader().loadAsync('./assets/klein/'+f);
    const [rgb,depth]=await Promise.all([load('bristol.webp'),load('bristol-depth.png')]);
    rgb.colorSpace=T.SRGBColorSpace;depth.colorSpace=T.NoColorSpace;for(const t of [rgb,depth]){t.flipY=false;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;}
    rgb.anisotropy=options.mobile?4:8;depth.minFilter=depth.magFilter=T.NearestFilter;depth.generateMipmaps=false;
    Object.assign(klein,{map:rgb,depth,box});
    city.traverse(o=>{if(!o.isMesh||!PARTS.test(o.name))return;for(const m of [].concat(o.material)){if(!m.isMeshStandardMaterial||m.transparent||m.metalness>.8||m.userData.klein)continue;m.userData.klein=1;klein.surfaces++;}});
  }catch(e){console.warn('Klein projection unavailable:',e);klein.map=null;}
}
