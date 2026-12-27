// The four established OSM bays in assets/businesses.json. Reference for
// transoms, glass, masonry and canopy shadows: lvl5 1109030849589092 and
// 496193674907322 (see CREDITS). No inference of a real interior layout.
import * as T from './vendor/three.module.js';
import {loadModel} from './asset-loader.js';
import {radial} from './hybrid.js';
import {look} from './hours.js';
import {options} from './options.js';
import {gi} from './gi14.js';
export async function displays(city,shapes,renderer){
  const {box,face,tube,steel,wood,bronze,black,signBack,silver}=shapes;
  const keys={'Bristol Seafood Grill':'bristol','Insomnia Cookies':'cookies','801 Chophouse':'chop','BRGR Kitchen + Bar':'brgr'};
  const rooms={},loader=new T.TextureLoader();
  const light=(color,intensity)=>new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:intensity});
  const ink=light(0xffe8bd,(gi.on?.02:.12)+look.dusk*.89); // same letters; their daytime glow was set for the old, darker exposure
  const milk=light(0xffcd89,.77+look.dusk*1.2);
  const pane=new T.MeshStandardMaterial({color:0x82989e,transparent:true,opacity:.207,roughness:.117,metalness:.49,depthWrite:false});
  const slate=new T.MeshStandardMaterial({color:0x192221,metalness:.53,roughness:.43});
  const sill=new T.MeshStandardMaterial({color:0x6c6154,roughness:.75});
  try{
    const [letters]=await Promise.all([loadModel(renderer,'./assets/letters14.glb'),...Object.values(keys).map(async id=>{
      const tex=await loader.loadAsync('./assets/room-'+id+'.webp');
      tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
      rooms[id]=new T.MeshStandardMaterial({color:0x292629,map:tex,roughness:1,
        emissive:0xffffff,emissiveMap:tex,emissiveIntensity:gi.on?.17:.43+look.dusk*.26});
    })]);
    letters.scene.updateMatrixWorld(true);letters.scene.traverse(o=>{if(o.isMesh){
      // main-south.js letters the corner building itself.
      const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone(),p=g.attributes.position,v=new T.Vector3(),keep=[];
      for(let i=0;i<p.count;i+=3){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);if(!(v.x<-170&&v.x>-190))keep.push(i,i+1,i+2);}
      if(keep.length<p.count){g.setIndex(keep);o.geometry=g;}
      o.material=ink;o.receiveShadow=true;}});
    radial(ink,'fixture');city.add(letters.scene);
  }catch(e){console.warn('14th display assets unavailable',e);return ()=>false;}
  return (row,at)=>{
    const id=keys[row.name];if(!id)return false;
    const A=.912,B=A+1,C=(A+B)*.5;
    // Rear image, side reveals and a shallow, real foreground for parallax.
    at('Dining panorama',face,rooms[id],0,1.54,.23,7.56,2.72,1);
    for(const s of [-1,1]){
      at('Window return',box,slate,s*3.74,1.53,.54,.132,2.75,.78);
      at('Reveal bead',box,bronze,s*3.73,1.53,.942,.025,2.75,.03);
    }
    at('Fascia',box,slate,0,3.19,.643,7.6,.708,.52);
    for(const y of [2.87,3.522])at('Brass reveal',box,bronze,0,y,.91,7.58,.021,.032);
    at('Soffit',box,black,0,2.805,.565,7.52,.09,.702);
    for(const [l,r] of [[-3.74,A],[B,3.74]]){
      const u=(l+r)/2,w=r-l;
      at('Window plinth',box,slate,u,.208,.572,w,.392,.75);
      at('Stone ledge',box,sill,u,.415,.615,w,.066,.715);
      at('Display pane',face,pane,u,1.604,.855,w,2.316,1);
      at('Glazing rail',box,steel,u,2.27,.88,w,.071,.09);
      at('Bead',box,bronze,u,.463,.872,w,.019,.052);
    }
    for(const u of [-3.69,-2.20,-.63,A,B,3.69]){
      at('Window posts',box,steel,u,1.551,.848,.071,2.58,.142);
      at('Gasket',box,black,u,1.549,.924,.032,2.58,.018);
    }
    for(const u of [A,B])at('Entrance return',box,slate,u,1.19,.733,.089,2.34,.357);
    at('Entrance transom',face,pane,C,2.524,.85,.98,.47,1);
    at('Entrance lintel',box,steel,C,2.263,.725,1.055,.091,.38);
    at('Door glass',face,pane,C,1.268,.591,.962,1.93,1);
    for(const u of [A+.06,B-.06])at('Door stile',box,steel,u,1.30,.615,.064,1.89,.074);
    at('Door kick',box,slate,C,.196,.595,.984,.388,.105);
    at('Threshold',box,sill,C,.046,.76,1.04,.049,.465);
    at('Door handle',tube,silver,B-.18,1.16,.729,.033,.775,.033);
    for(const y of [.83,1.49])at('Handle stem',box,silver,B-.18,y,.675,.031,.033,.129);
    if(!options.low){
      for(const x of [-2.919,-1.426,.12,2.79]){
        const y=id==='chop'?2.02:2.155;
        at('Flex',box,black,x,(2.78+y)/2,.55,.012,2.78-y,.012);
        at('Shade',tube,id==='bristol'?bronze:black,x,y,.55,.271,.145,.271);
        at('Opal lamp',tube,milk,x,y-.091,.55,.194,.058,.194);
        if(id==='cookies'){
          at('Pastry shelf',box,wood,x,.87,.56,1.26,.064,.41);
          for(let i=-3;i<=3;i++)for(let k=0;k<2;k++)
            at('Biscuits',tube,k?bronze:wood,x+i*.15,.922+.03*k,.61,.132,.033,.131);
        }else{
          at('Table stem',tube,black,x,.604,.51,.065,.36,.065);
          at('Table top',box,wood,x,.797,.518,.887,.062,.442);
          at('Table light',tube,milk,x,.915,.50,.075,.163,.075);
          for(const s of [-1,1]){
            at('Plates',tube,sill,x+s*.26,.846,.523,.234,.03,.234);
            at('Chair rail',box,slate,x+s*.52,.869,.511,.049,.434,.381);
          }
        }
      }
    }
    return true;
  };
}
