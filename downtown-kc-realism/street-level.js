import {onPlatform} from './platforms.js';
import {baltimore} from './baltimore.js';
import {curvedFront} from "./daylight.js";
import {tracks,brickWalk,refuge} from "./main7.js";
import {mainSignal} from './crossing5.js';
import {loadModel} from './asset-loader.js';
import {displays} from './display14.js';
import * as T from './vendor/three.module.js';
import {radial} from './hybrid.js';
import {gridToLocal} from './geo-frame.js';

const box=new T.BoxGeometry(),tube=new T.CylinderGeometry(.5,.5,1,8);
const face=new T.PlaneGeometry();
const frame=new T.Object3D();
// These storefronts and their signs are modelled in crossblocks.js.
const facades19=new Set(['Blue Sushi Sake Grill','KC Hooley House','Rally House','County Road Ice House','Johnny\'s Tavern','Pizza Bar','McFadden\'s Sports Saloon','KC Live!','Shark Bar','No Other Pub','PBR Big Sky','Howl at the Moon','Power Life Yoga Barre Fitness','BRGR Kitchen + Bar','Chase Bank']);
function standard(color,metalness=0,roughness=.75){
  return new T.MeshStandardMaterial({color,metalness,roughness});
}
function shortName(s){
  return s.replace(/^East /,'E ').replace(/^West /,'W ').replace(/ Street$/,' St').replace(/ Boulevard$/,' Blvd').replace(/ Avenue$/,' Ave').replace(/ Road$/,' Rd');
}
function palette(r){
  if(/chophouse|tavern|bar |pub|saloon|belfry|steak|ice house/i.test(r.name)||['bar','pub','nightclub'].includes(r.category))return ['#38291f','#ecd6a1','Georgia'];
  if(/cafe|fast_food|bakery|pastry/.test(r.category))return ['#147879','#fff0cd','Arial'];
  if(/restaurant/.test(r.category))return ['#803c32','#fff2d2','Georgia'];
  return ['#273b4b','#fff4d8','Arial'];
}
function atlas(labels){
  const canvas=document.createElement('canvas'),cols=4,rows=Math.ceil(labels.size/cols);
  canvas.width=2048;canvas.height=rows*80;canvas.kcKeep=1024*680;
  const c=canvas.getContext('2d'),slots=new Map();let i=0;
  for(const [name,[bg,fg,font]] of labels){
    const x=i%cols*512,y=Math.floor(i/cols)*80;
    c.fillStyle=bg;c.fillRect(x,y,512,80);
    c.fillStyle=fg;c.fillRect(x+10,y+6,492,1);c.fillRect(x+10,y+73,492,1);
    c.font='600 47px '+font;c.textAlign='center';c.textBaseline='middle';
    c.fillText(name,x+256,y+41,478);
    slots.set(name,[x/2048+.001,1-(y+79)/canvas.height,.248,78/canvas.height]);i++;
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const mat=new T.MeshStandardMaterial({map,color:0xffffff,roughness:.8,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.03});
  mat.userData.labelAtlas=true;mat.onBeforeCompile=s=>{
    s.vertexShader='attribute vec4 labelRect;\n'+s.vertexShader.replace('#include <uv_vertex>',
      '#include <uv_vertex>\n vMapUv=labelRect.xy+uv*labelRect.zw; vEmissiveMapUv=vMapUv;');
  };
  mat.customProgramCacheKey=()=>'business-street-atlas-v1';
  return {mat,slots};
}
export async function streetLevel(city,renderer){
  baltimore(city);
  const [businesses,details]=await Promise.all(['businesses','street-details'].map(async name=>{
    const r=await fetch('./assets/'+name+'.json');if(!r.ok)throw Error('Missing '+name+' inventory');return r.json();
  }));
  const labels=new Map(businesses.placed.map(r=>[r.name,palette(r)]));
  for(const e of details.sign)for(const n of e[3].split('|'))labels.set(shortName(n),['#145540','#f4f7e9','Arial']);
  for(const e of [...details.shelter,...details.stop])labels.set(e[3]||'KC Streetcar',['#174c62','#ffffff','Arial']);
  labels.set('Main St',['#312f36','#fff9ee','Arial']);
  let basket,cycle;
  const indicators=[];
  try{
    basket=(await loadModel(renderer,'./assets/basket5.glb')).scene.getObjectByName('Basket');
  }catch(error){console.warn('Using simple bins',error);}
  const {mat:lettering,slots}=atlas(labels);
  const steel=standard(0x333d41,.45),silver=standard(0x899498,.55),wood=standard(0x846045),
    bronze=standard(0x554736,.45),black=standard(0x262a2c),red=standard(0xb33228),green=standard(0x247b61),hydrantBody=standard(0xd4582c),hydrantCap=standard(0x3d6b46),
    yellow=standard(0xd7a53e),paving=standard(0xaba8a0),rail=standard(0x9c9da2,.65,.36);
  const glass=new T.MeshStandardMaterial({color:0x8eb9c1,transparent:true,opacity:.36,depthWrite:false,metalness:.25,roughness:.18});
  const glow=standard(0x94745b);glow.emissive.set(0xcd8954);glow.emissiveIntensity=.24;
  const lamp=standard(0xf3dbab);lamp.emissive.set(0xffc17b);lamp.emissiveIntensity=.75;
  const dim=standard(0x586169);const signBack=standard(0x303535);
  const painted=standard(0xffffff),metal=standard(0xffffff,.50,.65);
  const cellSize=95,batches=new Map(),indoor=[];
  let currentBay=null,interior=false;
  function add(key,g,m,x,y,z,yaw,sx,sy,sz,label=''){
    frame.position.set(x,y,z);frame.rotation.set(0,yaw,0);frame.scale.set(sx,sy,sz);frame.updateMatrix();
    // Tint ordinary opaque props per instance so benches, rails, frames and signs share draws.
    let tint=null;
    if(!m.vertexColors&&!m.transparent&&!m.map&&m.emissive.getHex()===0){
      tint=m.color;m=m.metalness>.30?metal:painted;
    }
    const batchKey=[g.id,m.id,Math.floor(x/cellSize),Math.floor(z/cellSize),interior?1:0].join('/');
    let batch=batches.get(batchKey);
    if(!batch){batch={g,m,matrices:[],labelRects:[],colors:[],owners:[],interior,key};batches.set(batchKey,batch);}
    batch.matrices.push(frame.matrix.clone());if(tint)batch.colors.push(tint);if(label)batch.labelRects.push(...slots.get(label));
    if(interior)batch.owners.push(currentBay);
  }
  function assembly(x,z,yaw,base=.21){
    const cs=Math.cos(yaw),sn=Math.sin(yaw);
    return (key,g,m,u,y,v,w,h,d,label='')=>add(key,g,m,x+cs*u+sn*v,base+y,z-sn*u+cs*v,yaw,w,h,d,label);
  }
  const bays=[];
  const detailed=await displays(city,{box,face,tube,steel,wood,bronze,black,signBack,silver},renderer);
  for(const [i,r] of businesses.placed.entries()){
    const b=r.bay,[x,z]=b.center,[nx,nz]=b.normal,yaw=Math.atan2(nx,nz),w=b.width;
    const at=assembly(x,z,yaw),food=['restaurant','pub','bar','cafe','fast_food','nightclub','bakery','pastry'].includes(r.category);
    if(facades19.has(r.name)||detailed(r,at))continue;
    currentBay=new T.Vector3(x,0,z).applyMatrix4(gridToLocal);bays.push(currentBay);
    // A shallow display recess sits on the existing shell and keeps its original collider.
    at('display back',box,dim,0,1.55,.09,w,2.8,.06);
    interior=true;
    at(food?'warm interior':'shop interior',box,food?glow:dim,0,1.54,.15,w-.18,2.58,.05);
    if(food){
      at('interior wainscot',box,wood,0,.52,.20,w-.19,.84,.06);
      for(const u of [-w*.32,w*.32]){
        at('interior lamp mounts',box,bronze,u,2.10,.20,.21,.36,.07);
        at('interior lamps',box,lamp,u,2.12,.26,.14,.24,.06);
      }
    }
    if(food&&i%3===0)for(const u of [-w*.28,w*.26]){
      at('cafe tabletops',box,wood,u,.77,.49,.87,.065,.51);
      at('cafe table feet',tube,steel,u,.4,.49,.10,.74,.10);
      at('seat pedestals',tube,steel,u+.60,.20,.40,.09,.40,.09);
      at('cafe seats',box,bronze,u+.60,.44,.40,.34,.09,.33);
    }
    interior=false;
    at('shop glazing',box,glass,0,1.54,.85,w-.12,2.66,.035);
    for(const u of [-w/2,-w*.25,w*.12,w*.12+1,w/2])at('window frames',box,steel,u,1.54,.88,.065,2.76,.085);
    at('shop sill',box,steel,0,.14,.87,w,.12,.1);
    at('door head',box,steel,w*.12+.5,2.24,.89,1.04,.07,.11);
    at('door pull',box,bronze,w*.12+.84,1.12,.97,.04,.46,.05);
    at('sign casing',box,signBack,0,3.19,.65,w,.71,.51);
    at('store signs',face,lettering,0,3.19,.918,w-.08,.66,1,r.name);
    // OSM business bays on both blocks of 14th. Dressing only. Historical
    // reference and limitations in tools/fourteenth.py. No new thresholds.
    if(x>-187&&x<-16&&Math.abs(z-165-(x+140)*.056)<15&&Math.abs(nz)>.85){
      const door=w*.12;
      at('transom',box,steel,0,2.26,.901,w,.055,.10);
      for(const u of [-w*.49,w*.49]){
        at('jamb',box,signBack,u,1.53,.83,.128,2.78,.28);
        at('jamb trim',box,steel,u,1.53,.98,.081,2.78,.045);
      }
      at('kickplate',box,steel,door+.5,.275,.902,.91,.166,.035);
      for(const y of [.91,1.33])at('pull bracket',box,bronze,door+.84,y,.936,.044,.04,.091);
      for(const y of [2.86,3.52])at('channel',box,steel,0,y,.933,w,.032,.062);
      interior=true;
      if(food){
        // Warm suspended shades, a slim ledge, stools and foot rails.
        at('counter',box,wood,-1.13,.991,.536,3.68,.067,.38);
        at('rail',box,bronze,-1.13,.33,.58,3.61,.037,.041);
        for(const u of [-2.48,-1.16,.16]){
          at('drop',box,steel,u,2.53,.54,.019,.64,.019);
          at('shade',tube,bronze,u,2.20,.54,.29,.18,.29);
          at('diffuser',tube,lamp,u,2.09,.54,.218,.06,.218);
          at('column',tube,steel,u,.39,.39,.06,.72,.06);
          at('seat',tube,wood,u,.727,.39,.37,.072,.37);
        }
      }
      interior=false;
    }
    if(food && i%3===1)at('shop awnings',box,green,0,2.78,1.02,w*.8,.10,.97);
  }
  for(const [kind,rows] of Object.entries(details)){
    if(kind==="tram"){tracks(city,rows);brickWalk(city);refuge(city);curvedFront(city);continue;}
    for(const [x,z,angle,label,source,id,streetAngles] of rows){
      if(['bin','meter','rack','bench','news','bollard','hydrant'].includes(kind)&&onPlatform(x,z,.6))continue;
      const yaw=-angle,at=assembly(x,z,yaw);
      if(kind==='signal'){
        if(x===-96.972&&z===163.697)continue; // Four stop signs in street_details_hd.
        if(x===-191.771&&z===165.244){
          // Shift off the embedded track to the SE sidewalk, north of the kiosk.
          cycle=mainSignal(assembly(-187.95,166.68,-1.6307),{box,tube,face,steel,black,lettering});
          continue;
        }
        // The other corners get their masts in signals.js.
      }else if(kind==='sign'){
        if([[-101.5,253.9],[-97,163.7],[-196,253.1],[-.2,263.2],[-199.3,318],[-107.5,338.5],[-17.5,343.1]].some(([a,b])=>Math.hypot(x-a,z-b)<.6))continue; // these stood in the road, the signal masts carry the names
        if(id==='191057718')continue; // redundant signpost on track, Main blade now on mast
        at('street sign poles',tube,silver,0,1.56,0,.076,3.12,.076);
        // Names on the same axis (East/West variants) share the mast at separate heights.
        label.split('|').forEach((name,i)=>{
          const txt=shortName(name),a=-streetAngles[i],h=3.20-i*.27;
          const mount=assembly(x,z,a);mount('street sign boards',box,green,0,h,0,1.6,.26,.06);
          mount('street names',face,lettering,0,h,.033,1.55,.235,1,txt);
          assembly(x,z,a+Math.PI)('street names',face,lettering,0,h,.033,1.55,.235,1,txt);
        });
      }else if(kind==='bench'){
        at('bench seats',box,wood,0,.46,0,1.52,.11,.44);at('bench backs',box,wood,0,.79,-.18,1.52,.37,.09);
        for(const u of [-.55,.55])at('bench frames',box,steel,u,.23,0,.1,.45,.37);
      }else if(kind==='rack'){
        for(const u of [-.38,.38])at('rack legs',tube,silver,u,.4,0,.055,.8,.055);
        at('rack crossbars',box,silver,0,.79,0,.80,.059,.059);
      }else if(kind==='bin'||kind==='bollard'){
        if(kind==='bin'&&basket){
          at('litter baskets',basket.geometry,basket.material,0,0,0,1,1,1);
          continue;
        }
        const w=kind==='bin'?.43:.14;
        at(kind,tube,steel,0,.44,0,w,.88,w);
        at(kind+' cap',tube,kind==='bin'?black:silver,0,.89,0,w*1.03,.055,w*1.03);
      }else if(kind==='meter'){
        at('meter poles',tube,silver,0,.52,0,.08,1.04,.08);at('meter heads',box,steel,0,1.19,0,.23,.33,.15);
        at('meter display',box,dim,0,1.22,.08,.14,.11,.02);
      }else if(kind==='news'){
        at('newspaper cases',box,green,0,.65,0,.49,.81,.44);
        at('newspaper windows',box,dim,0,.72,.226,.37,.46,.03);
        at('newspaper feet',box,black,0,.14,0,.42,.24,.38);
      }else if(kind==='hydrant'){
        at('hydrant body',tube,hydrantBody,0,.36,0,.25,.71,.25);at('hydrant bonnet',tube,hydrantCap,0,.74,0,.32,.14,.32);
        at('hydrant branches',box,hydrantBody,0,.47,0,.49,.16,.16);
      }else if(kind==='shelter'&&label==='Power and Light'){continue; // platforms.js
      }else if(kind==='shelter'||kind==='stop'){
        if(kind==='shelter'){
          at('shelter roofs',box,silver,0,2.60,0,4.25,.13,1.58);
          for(const u of [-1.86,1.86])at('platform posts',box,steel,u,1.32,-.46,.085,2.59,.085);
          at('shelter glass',box,glass,0,1.35,-.47,3.74,2.36,.06);at('platform seats',box,wood,0,.46,-.28,2.8,.14,.42);
        }else at('stop pole',tube,steel,0,1.30,0,.11,2.6,.11);
        at('stop names',face,lettering,0,2.37,.05,2.23,.34,1,label||'KC Streetcar');
      }
    }
  }
  for(const b of batches.values()){
    let geometry=b.g;
    if(b.labelRects.length){
      geometry=b.g.clone();geometry.setAttribute('labelRect',new T.InstancedBufferAttribute(new Float32Array(b.labelRects),4));
    }
    const mesh=new T.InstancedMesh(geometry,b.m,b.matrices.length);mesh.name=b.key;
    b.matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));
    b.colors.forEach((color,i)=>mesh.setColorAt(i,color));
    mesh.computeBoundingSphere();mesh.receiveShadow=true;mesh.userData.streetTint=!!b.colors.length;
    if(b.m.userData.glyph)indicators.push({mesh,source:b.m});
    radial(b.m,'fixture');city.add(mesh);
    if(b.interior){mesh.userData.indoor=1;indoor.push({mesh,b});}
  }
  let prevX=Infinity,prevZ=Infinity;
  return (player,solar,dt=0)=>{
    cycle?.(dt);
    for(const {mesh,source} of indicators)mesh.visible=source.emissiveIntensity>0;
    lettering.emissiveIntensity=.035+.55*(1-T.MathUtils.smoothstep(solar,0,.65));
    if(player.x===prevX && player.z===prevZ)return;
    prevX=player.x;prevZ=player.z;
    let changed=false;
    for(const p of bays){const near=(p.x-player.x)**2+(p.z-player.z)**2<=3600;if(near!==p.near){changed=true;p.near=near;}}
    if(!changed)return;
    for(const {mesh,b} of indoor){
      let count=0;
      b.owners.forEach((p,i)=>{if(p.near){mesh.setMatrixAt(count,b.matrices[i]);if(b.colors.length)mesh.setColorAt(count,b.colors[i]);count++;}});
      mesh.userData.dynamicStreetInteriors=true;mesh.count=count;mesh.visible=count>0;mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    }
  };
}
