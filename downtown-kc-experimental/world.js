import {collectBaltimore} from './baltimore-photos.js';
import {loadModel,withModels} from './asset-loader.js';
import {fittings,garageCut} from "./daylight.js";
import {stopFaces} from './crossing5.js';
import {options} from './options.js';
import {cutParking} from './fourteenth.js';
import {addMidlandEntrance,addMainstreetEntrance} from './theater-entrances.js';
import {collectFourteenthStreet,collectYardHouse,collectRotundaGarland,collectMidlandArch,collectWindowFaces,collectMainstreetMasonry,installWindowPhotos} from './photo-windows.js';
import {alignBrickFaces} from './facade-uv.js';
// Static glTF 2.0 reader for this project's indexed GLB with embedded image textures.
// Grouping by material saves draw calls while preserving source names in collision data.
import * as T from './vendor/three.module.js';

import {screenPieces} from './garage-screens.js';
import {finishes,mapMeters} from './finishes.js';
import {radial,EAST,eastDetail} from './hybrid.js';
import {gridToLocal} from './geo-frame.js';
import {installDistrict} from './district.js';
import {carveGrand,cutsGrand,clearGrand} from './grand-street.js';
import {carveOak} from './oak-street.js';
import {carveTwelfth,inTwelfth} from './twelfth-street.js';
import {mainNB,mainSB,trackShift} from './traffic.js';
import {carveWest,carveWestGeometry} from './west-corners.js';

export async function loadWorld(scene, {decodeImages=true,hybrid=false,renderer=null}={}) {
  const photoFaces = {'14th-north':{vertices:[],uv:[]},'14th-main-glass':{vertices:[],uv:[]},'14th-walnut':{vertices:[],uv:[]},'yard-house':{vertices:[],uv:[]},mainstreet:{vertices:[],uv:[]},midland:{vertices:[],uv:[]},'mainstreet-masonry':{vertices:[],uv:[]},'midland-arch':{vertices:[],uv:[]},'mainstreet-garland':{vertices:[],uv:[]},
    'midland-entry':{vertices:[],uv:[]},'midland-entry-stone':{vertices:[],uv:[]},
    'midland-pilaster':{vertices:[],uv:[]},'mainstreet-doors':{vertices:[],uv:[]}};
  let bytes;
  if (typeof DecompressionStream !== 'undefined') {
    try {
      const response = await fetch('./Downtown_KC.glb.gz');
      if (response.ok) bytes = await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    } catch { /* A static host can transparently decompress .gz files. */ }
  }
  if (!bytes) {
    const response = await fetch('./Downtown_KC.glb');
    if (!response.ok) throw Error('The map could not be downloaded.');
    bytes = await response.arrayBuffer();
  }
  const view = new DataView(bytes);
  if (view.getUint32(0,true)!==0x46546c67) throw Error('Invalid GLB file.');
  const jsonLength = view.getUint32(12,true);
  const gltf = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,jsonLength)));
  const binary = 28 + jsonLength;
  function accessor(id) {
    const a=gltf.accessors[id], v=gltf.bufferViews[a.bufferView];
    const ArrayType=({5126:Float32Array,5123:Uint16Array,5125:Uint32Array})[a.componentType];
    return new ArrayType(bytes,binary+(v.byteOffset||0)+(a.byteOffset||0),a.count*({VEC3:3,VEC2:2,SCALAR:1}[a.type]));
  }
  const maps=decodeImages?await Promise.all(gltf.textures.map(async entry=>{
    const img=gltf.images[entry.source], v=gltf.bufferViews[img.bufferView];
    const url=URL.createObjectURL(new Blob([new Uint8Array(bytes,binary+(v.byteOffset||0),v.byteLength)],{type:img.mimeType}));
    try {
      const element=new Image();element.src=url;await element.decode();
      const texture=new T.Texture(element);texture.colorSpace=T.SRGBColorSpace;
      texture.flipY=false;texture.wrapS=texture.wrapT=T.RepeatWrapping;
      texture.anisotropy=4;texture.needsUpdate=true;return texture;
    } finally {URL.revokeObjectURL(url);}
  })): [];
  const districtResponse=await fetch('./assets/district.json');
  if(!districtResponse.ok)throw Error('Unable to load district streetscape');
  const district=await districtResponse.json(),buildings=new Set(district.buildings);
  const [finish,plan,windows,sharedWalls,pedestrian,pedestrianBytes]=hybrid?await Promise.all([finishes(),
    fetch('./assets/facades.json').then(r=>r.json()),fetch('./assets/window-meshes.bin').then(r=>r.arrayBuffer()),
    fetch('./assets/shared-walls.json').then(r=>r.json()),fetch('./assets/pedestrian-surfaces.json').then(r=>r.json()),
    fetch('./assets/pedestrian-surfaces.bin').then(r=>r.arrayBuffer())]):[];
  const landmarks=new Map();
  scene.userData.landmarks=[];
  function parent(name){
    let family=plan[name]?.parent || name.split(' - ')[0];
    if (/^Building part 134643161[2-5]/.test(name)) family='Hilton President Kansas City';
    if (/^H&R Block|^Building part 13464306|^Kansas City Repertory Theatre/i.test(name))family='H&R Block World Headquarters';
    if (!plan[family])family=name;
    if(!landmarks.has(family)){
      const [x,z]=(plan[family]?.center || [-198.48,-33.54]),group=new T.Group();group.name=family;
      scene.add(group);landmarks.set(family,group);
      scene.userData.landmarks.push({group,center:new T.Vector3(x,0,z).applyMatrix4(gridToLocal)});
    }
    return landmarks.get(family);
  }
  const groups=new Map();
  const triangles=[];
  const lampSpots=new Map(),crosswalkPoints=new Map();
  // Photo-based podium rebuilds (assets/podiums_hd.glb) replace these original pieces in the live renderer.
  const HD_REPLACED=new Set(['Building 1189226232','Building 1189226232 - supports','Building 1189226233','Building 1189226233 - supports','Three Light - seven-level parking podium','Two Light - seven-level parking podium',
    ...Array.from({length:9},(_,i)=>'Three Light - garage screen '+(i+1)),
    // Hilton President HD rebuild (assets/president_hd.glb) replaces the base and all five tower parts.
    'Hilton President Kansas City',...[2,3,4,5,6].map(i=>'Building part 134643161'+i),
    'Kansas City Power and Light Building','Three Light',
    'Two-way center lines','1300-1358 Main Street','Power & Light Apartments']); // redrawn as double yellow in assets/double_yellow_hd.glb
  // Crosswalk pre-pass. Street photos: intersections are reddish pavement bounded by two thin lines; mid-block
  // crosswalks keep their zebra bars. An intersection is a tight group with crosswalks running in crossing directions.
  const xwalk=new Map();
  if(hybrid)for(const node of gltf.nodes){
    if(!/^Crosswalk \d/.test(node.name))continue;
    const pts=[];for(const part of gltf.meshes[node.mesh].primitives){const pos=accessor(part.attributes.POSITION);for(let i=0;i<pos.length;i+=3)pts.push([pos[i],pos[i+2]]);}
    const c=[pts.reduce((a,p)=>a+p[0],0)/pts.length,pts.reduce((a,p)=>a+p[1],0)/pts.length];
    let sxx=0,szz=0,sxz=0;for(const [x,z] of pts){const dx=x-c[0],dz=z-c[1];sxx+=dx*dx;szz+=dz*dz;sxz+=dx*dz;}
    xwalk.set(node.name,{name:node.name,pts,c,ang:.5*Math.atan2(2*sxz,sxx-szz)});
  }
  const inDistrictXZ=c=>c[0]>-300&&c[0]<25&&c[1]>-110&&c[1]<262;
  const crossing=(a,b)=>{let d=Math.abs(a.ang-b.ang)%Math.PI;d=Math.min(d,Math.PI-d);return d>Math.PI/4;};
  const xClusters=[],intersectionWalks=new Set();
  for(const w of [...xwalk.values()].filter(w=>inDistrictXZ(w.c))){
    const cl=xClusters.find(cl=>{const cx=cl.reduce((a,o)=>a+o.c[0],0)/cl.length,cz=cl.reduce((a,o)=>a+o.c[1],0)/cl.length;return Math.hypot(cx-w.c[0],cz-w.c[1])<24;});
    cl?cl.push(w):xClusters.push([w]);
  }
  const allIntersections=xClusters.filter(cl=>cl.some(a=>cl.some(b=>crossing(a,b))));
  for(const cl of allIntersections)for(const w of cl)intersectionWalks.add(w.name);
  // Grand at 13th and 14th is drawn at its real width in grand.js.
  const intersectionClusters=allIntersections.filter(cl=>!cl.some(w=>w.c[0]>0&&w.c[0]<22));
  for (const node of gltf.nodes) {
    if(node.name.startsWith('Street and rooftop trees -'))continue;
    if(hybrid && HD_REPLACED.has(node.name))continue;
    const caster=buildings.has(node.name);
    const lampNode=hybrid && /^Streetlight \d/.test(node.name);
    if(hybrid && /^Crosswalk \d/.test(node.name)){
      const pts=crosswalkPoints.get(node.name)||[];
      for(const part of gltf.meshes[node.mesh].primitives){const pos=accessor(part.attributes.POSITION);for(let i=0;i<pos.length;i+=3)pts.push([pos[i],pos[i+2]]);}
      crosswalkPoints.set(node.name,pts);
      const cx=pts.reduce((a,p)=>a+p[0],0)/pts.length,cz=pts.reduce((a,p)=>a+p[1],0)/pts.length;
      if(intersectionWalks.has(node.name))continue; // intersection crosswalks are redrawn below as double lines
    }
    const anchor=lampNode?district.fourteenth?.[node.name]:undefined;
    if(anchor===null)continue; // paired interior samples, see tools/fourteenth.py
    let shift;
    for (const part of gltf.meshes[node.mesh].primitives) {
      let pos=accessor(part.attributes.POSITION), norm=accessor(part.attributes.NORMAL), idx=accessor(part.indices), uv=accessor(part.attributes.TEXCOORD_0);
      if(hybrid&&['Concrete sidewalks','Roadside curbs','Lane dividers'].includes(node.name)){
        [pos,norm,uv,idx]=cutParking(pos,norm,uv,idx);
      }
      if(hybrid&&cutsGrand(node.name)){
        [pos,norm,uv,idx]=carveGrand(pos,norm,uv,idx,node.name);idx=carveWest(pos,norm,uv,carveTwelfth(pos,norm,uv,carveOak(pos,norm,uv,idx)));
      }
      if(lampNode){
        // Ornamental lamp model replaces the plain pole visually; the original triangles stay for collision.
        let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,y0=1e9;
        for(let i=0;i<pos.length;i+=3){x0=Math.min(x0,pos[i]);x1=Math.max(x1,pos[i]);y0=Math.min(y0,pos[i+1]);z0=Math.min(z0,pos[i+2]);z1=Math.max(z1,pos[i+2]);}
        if(!shift){
          const base=new T.Vector3((x0+x1)/2,y0,(z0+z1)/2);
          const target=anchor?new T.Vector3(...anchor):base;
          // A bent mast's footprint is off-center under its arm. Register
          // collision at the shaft foot while keeping the original triangles.
          if(anchor){
            let l=Infinity,r=-Infinity,n=Infinity,s=-Infinity;
            for(let i=0;i<pos.length;i+=3)if(pos[i+1]<y0+.12){
              l=Math.min(l,pos[i]);r=Math.max(r,pos[i]);n=Math.min(n,pos[i+2]);s=Math.max(s,pos[i+2]);
            }
            base.set((l+r)/2,y0,(n+s)/2);
          }
          shift=target.clone().sub(base);
          lampSpots.set(node.name,target);
        }
        for(let j=0;j<idx.length;j+=3){
          const points=[idx[j],idx[j+1],idx[j+2]].map(i=>new T.Vector3().fromArray(pos,i*3).add(shift));
          triangles.push({name:node.name,points,material:'Streetlight',building:false,collision:true});
        }
        continue;
      }
      const key=hybrid && (caster || pedestrian[node.name] || node.name.startsWith('Plaza ') || node.name==='Concrete sidewalks' || node.name==='Ground') ? node.name+"|"+part.material : 2*part.material+Number(caster);
      if(!groups.has(key))groups.set(key,{name:node.name,material:part.material,caster,p:[],n:[],uv:[],i:[]});
      const group=groups.get(key),offset=group.p.length/3;
      for(const value of pos) group.p.push(value);
      for(const value of norm) group.n.push(value);
      for(const value of uv)group.uv.push(value);
      const hidden=new Set(sharedWalls?.[node.name+'|'+part.material]||[]);
      for(let i=0;i<idx.length;i++){
        if(!hidden.has(Math.floor(i/3)))group.i.push(idx[i]+offset);
      }
      for(let j=0;j<idx.length;j+=3) {
        const points=[idx[j],idx[j+1],idx[j+2]].map(i=>new T.Vector3().fromArray(pos,i*3));
        const label=gltf.materials[part.material].name;
        const mapClass=node.name.startsWith('Road_')?'Asphalt':node.name==='Concrete sidewalks'?'Sidewalks material':
          label.endsWith('/ grass')?'Park green':node.extras?.height_m?'Building gray':label;
        triangles.push({name:node.name,points,material:mapClass,building:caster,collision:node.extras?.collision!==false});
      }
    }
  }
  const meshes=[];
  groups.forEach(group=>{
    if(!group.i.length)return;
    const source=gltf.materials[group.material], pbr=source.pbrMetallicRoughness,rgb=pbr.baseColorFactor||[1,1,1,1];
    const geom=new T.BufferGeometry();
    geom.setAttribute('position',new T.Float32BufferAttribute(group.p,3));
    geom.setAttribute('normal',new T.Float32BufferAttribute(group.n,3)); geom.setIndex(group.i);
    geom.setAttribute('uv',new T.Float32BufferAttribute(group.uv,2));
    const tex=maps[pbr.baseColorTexture.index]||null;
    const mat=new T.MeshStandardMaterial({map:tex,color:new T.Color(...rgb.slice(0,3)),side:T.DoubleSide,
      transparent:source.alphaMode==='BLEND',opacity:rgb[3]??1,depthWrite:source.alphaMode!=='BLEND',metalness:pbr.metallicFactor??1,roughness:pbr.roughnessFactor??1});
    if(source.emissiveTexture){mat.emissiveMap=maps[source.emissiveTexture.index];mat.emissive.setRGB(...(source.emissiveFactor||[1,1,1]));
      mat.emissiveIntensity=source.extensions?.KHR_materials_emissive_strength?.emissiveStrength||1;}
    if(['KC / white','KC / yellow','KC / Surface Crosswalks material'].includes(source.name)){
      mat.userData.paint=true;mat.color.set(source.name==='KC / yellow'?0xc9a640:0xd8d8d2);
      mat.map=null;mat.emissive.set(0);mat.emissiveMap=null;mat.metalness=0;mat.roughness=.8;
    }
    if(source.name==='KC / Surface Crosswalks material'){mat.polygonOffset=true;mat.polygonOffsetFactor=-8;mat.polygonOffsetUnits=-8;}
    if(source.name==='KC / Surface Streetlights material'){
      // District photos: black ornamental poles and mast arms.
      mat.color.set(0x1c1e20);mat.map=null;mat.metalness=.6;mat.roughness=.45;
    }
    if(source.name==='KC / Surface Lamp diffuser'){
      mat.emissive.set(0xffefd5);mat.emissiveIntensity=1.35;
    }
    const entry=hybrid ? plan[group.name] : undefined,kind=entry?.sources[group.material];
    const owner=hybrid && group.caster?parent(group.name):scene;
    function draw(g,m,name=group.name){
      const mesh=new T.Mesh(g,m);mesh.name=name;mesh.receiveShadow=true;mesh.castShadow=group.caster;
      owner.add(mesh);meshes.push(mesh);
    }
    if(pedestrian?.[group.name]){
      for(const [i,[offset,count]] of pedestrian[group.name].entries()){
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.BufferAttribute(new Float32Array(pedestrianBytes,offset*12,count*3),3));
        g.computeVertexNormals();
        const m=finish(i?'pavement':'asphalt');
        mapMeters(g,m.userData.meters);radial(m,'surface');
        draw(g,m,i?'OSM pedestrian paths and arena forecourt':group.name);
      }
      geom.dispose();mat.dispose();return;
    }
    const isBlockWing=group.name==='Kansas City Repertory Theatre Copaken Stage'||group.name==='Building part 1346430620';
    const isPowerLight=group.name==='Kansas City Power and Light Building';
    if(hybrid&&kind==='screen'){
      for(const screen of screenPieces(group.name,geom)){owner.add(screen);meshes.push(screen);}
      geom.dispose();mat.dispose();return;
    }
    if(hybrid&&group.name==='Three Light - seven-level parking podium'){
      const floor=[],structure=[];
      for(let i=0;i<group.i.length;i+=3){
        const tri=group.i.slice(i,i+3);
        const walkable=tri.every(v=>Math.abs(group.p[3*v+1]-.14)<.003 && group.n[3*v+1]>.7);
        (walkable?floor:structure).push(...tri);
      }
      for(const [index,finishName] of [[floor,'pavement'],[structure,'podium']]){
        const g=geom.clone();g.setIndex(index);const m=finish(finishName);mapMeters(g,m.userData.meters);draw(g,m);
      }
      geom.dispose();mat.dispose();return;
    }
    const pieces=entry?.windows.filter(w=>w[0]===group.material);
    if(pieces?.length){
      for(const [,role,offset,count,origin] of pieces){
        const packed=new Uint16Array(windows,offset,count*3),pos=new Float32Array(packed.length);
        for(let i=0;i<pos.length;i++)pos[i]=packed[i]*.01+origin[i%3];
        const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.computeVertexNormals();
        if(renderer && group.name==='1400 Main Street' && (role==='pane'||role==='warm'))
          collectWindowFaces(photoFaces.mainstreet,g,owner,false);
        if(renderer && group.name==='1400 Main Street' && role==='body')
          collectMainstreetMasonry(photoFaces['mainstreet-masonry'],g,owner);
        let surface=kind;
        if(role==='pane')surface=kind==='heritage'?'heritagePane':'pane';
        else if(role==='warm')surface='warmPane';
        else if(role==='reveal')surface=kind==='heritage'||isPowerLight||isBlockWing?'ashlar':'cream';
        else if(isPowerLight)surface=kind==='deco'?'decoStone':'ashlar';
        else if(isBlockWing)surface='ashlar';
        const m=finish(surface,group.name,role==='body'?entry.tint:'',entry.top);
        mapMeters(g,m.userData.meters);
        if(role==='body'&&kind==='heritage')alignBrickFaces(g,geom,m.userData.meters);
        draw(g,m);
      }
      geom.dispose();mat.dispose();return;
    }
    let selected=kind;
    if(isPowerLight && (kind==='deco'||kind==='limestone'))selected=kind==='deco'?'decoStone':'ashlar';
    if(hybrid && (source.name==='KC / terracotta'||kind==='cream'||isBlockWing&&kind==='wing'))selected='ashlar';
    if(hybrid && !group.caster){
      if(source.name==='KC / Surface Asphalt')selected='asphalt';
      if(source.name==='KC / Surface Sidewalks material'||group.name.startsWith('Plaza ')||group.name==='Ground'||group.name==='Concrete sidewalks')selected='pavement';
    }
    const m=selected?finish(selected,group.name,entry?.tint||'',entry?.height):mat;
    if(group.name.startsWith('H&R Block')&&(kind==='green'||kind==='clear') || group.name==='Building part 1346430618'&&kind==='green'){
      m.polygonOffset=true;m.polygonOffsetFactor=-1;m.polygonOffsetUnits=-2;
    }
    if(selected==='arena')scene.userData.arenaGlass=m;
    if(selected){mapMeters(geom,m.userData.meters);mat.dispose();}
    if(hybrid && !group.caster)radial(m,'surface');
    draw(geom,m);
  });
  if(hybrid){
    try{
      const parts=[];
      await withModels(renderer,async loader=>{
        for(const file of ['podiums_hd.glb','streets14_hd.glb','chipotle_patio_hd.glb','kclive_hd.glb','main_hd.glb','mainstreet_hd.glb','president_hd.glb','powerlight_hd.glb','hrblock_hd.glb','onelight_hd.glb','threelight_hd.glb','twolight_hd.glb','rows_hd.glb','kclive_court_hd.glb','kcl_storefronts_hd.glb','midland_hd.glb','midland_details_hd.glb','streetcar_ocs_hd.glb','mainstreet_marquee_hd.glb','street_details_hd.glb','tmobile_hd.glb','double_yellow_hd.glb','block1300_hd.glb','plapts_hd.glb','okc_hd.glb']){
          try{
            const hd=await loader.loadAsync('./assets/'+file);
            hd.scene.updateMatrixWorld(true);
            hd.scene.traverse(o=>{if(o.isMesh)parts.push(o);});
          }catch(error){console.warn('Detail model unavailable:',file,error);}
        }
      });
      for(const o of parts){
        const label=o.name.replace(/_/g,' '),building=label.replace(/^HD /,'').split(' - ')[0];
        let g=o.geometry.clone().applyMatrix4(o.matrixWorld);
        if(hybrid&&/^HD (Midland Theatre|One Kansas City Place) - (sidewalk|walk|curb)$/.test(label))g=carveWestGeometry(g);
        const m=o.material;m.side=T.DoubleSide;
        if(label==='HD District street details - stop sign')stopFaces(g);
        if(label==='HD Road markings - double yellow canopy'||label==='HD District street details - disc screen sign'||label==='HD District street details - sign pole')clearGrand(g);
        if(label==='HD Road markings - double yellow canopy'){clearGrand(g,inTwelfth);clearGrand(g,(x,z)=>z>14&&z<246&&Math.abs(x-(mainSB(z)+mainNB(z))/2)<5.4);} // main7.js redraws this stretch
        if(/^HD Streetcar - /.test(label))continue; // platforms.js
        if(/^HD Streetcar overhead - (wire|insulators)/.test(label)){const p=g.attributes.position;for(let i=0;i<p.count;i++){const z=p.getZ(i);if(p.getX(i)>(mainSB(z)+mainNB(z))/2)p.setX(i,p.getX(i)-trackShift(z));}}
        const mesh=new T.Mesh(g,m);mesh.name=label;mesh.receiveShadow=true;
        mesh.castShadow=!/interior|soffit|sign|blade|garage/.test(label);
        ((plan[building] || building==='Midland Theatre')?parent(building):scene).add(mesh);meshes.push(mesh);
        if(renderer)fittings(mesh);
        if(hybrid&&(/ - (sidewalks?|pavement|walk|curb|plaza paving)$/.test(label)||label==="HD One Kansas City Place - roof"||/ - (road|asphalt)$/.test(label))){
          mesh.material=finish(/ - (road|asphalt)$/.test(label)?"asphalt":"pavement");mapMeters(g,mesh.material.userData.meters);radial(mesh.material,"surface");
        }
        if(renderer && (label==='HD Building 14367343 - stone' || label==='HD Building 186583315 - stone'))
          collectFourteenthStreet(photoFaces,building,mesh.parent);
        if(renderer && label==='HD 1300 Main block - yard house brick') collectYardHouse(photoFaces['yard-house'],mesh.parent);
        if(renderer && label==='HD 1400 Main Street - frieze')
          collectRotundaGarland(photoFaces['mainstreet-garland'],g,mesh.parent);
        if(renderer && label==='HD 1400 Main Street - terra') addMainstreetEntrance(photoFaces,mesh.parent);
        if(renderer && label==='HD Midland Theatre - trim') addMidlandEntrance(photoFaces,mesh.parent);
        if(renderer && label==='HD Midland Theatre - glass')
          collectMidlandArch(photoFaces['midland-arch'],g,mesh.parent);
        if(renderer && label==='HD Midland Theatre - dark glass')
          collectWindowFaces(photoFaces.midland,g,mesh.parent,true);
        if(renderer && /^HD Midland Theatre - (curb|sidewalk|terra)$/.test(label))mesh.geometry=garageCut(g,label);
        if(/canopy|soffit|interior|sign|blade|garage|rod|pylon/.test(label))continue;
        const pos=g.attributes.position,idx=g.index;const pts=[];
        for(let i=0;i<pos.count;i++)pts.push(new T.Vector3().fromBufferAttribute(pos,i));
        const n=idx?idx.count:pos.count;
        for(let j=0;j<n;j+=3){
          const tri=idx?[idx.getX(j),idx.getX(j+1),idx.getX(j+2)]:[j,j+1,j+2];
          // Patio rails on the Grand and 13th frontages are gone from the picture, so drop their collision too.
          if(label==='HD Building 186583444 - rail'&&pts[tri[0]].x>-50&&(pts[tri[0]].z<34||pts[tri[0]].x>-15))continue;
          triangles.push({name:label,points:tri.map(i=>pts[i]),material:'Building gray',building:true,collision:true});
        }
      }
      // Parked cars: generic models (no makes), one instanced mesh per body part, paint colour per car.
      try{
        const [cars,spots]=await Promise.all([loadModel(renderer,options.high?'./assets/cars_plus.glb':'./assets/cars_hd.glb'),fetch('./assets/parked-cars.json').then(r=>r.json())]);
        cars.scene.updateMatrixWorld(true);
        const byKind=new Map();cars.scene.traverse(o=>{if(!o.isMesh)return;const [kind,part]=o.name.replace(/_/g,' ').replace(/^car /,'').split(' - ');
          if(!byKind.has(kind))byKind.set(kind,[]);byKind.get(kind).push({o,part});});
        const M4=new T.Matrix4(),Q4=new T.Quaternion(),Y4=new T.Vector3(0,1,0),S4=new T.Vector3(1,1,1),P4=new T.Vector3(),C4=new T.Color();
        for(const [kind,list] of byKind){
          const every=spots.filter(s=>s[3]===kind);
          for(const [mine,east] of [[every.filter(s=>s[0]<=EAST),0],[every.filter(s=>s[0]>EAST),1]])if(mine.length)for(const {o,part} of list){
            const g=o.geometry.clone().applyMatrix4(o.matrixWorld),m=o.material;
            const inst=new T.InstancedMesh(g,m,mine.length);inst.name='Parked cars '+kind+' '+part;inst.castShadow=true;inst.receiveShadow=true;
            mine.forEach(([x,z,yaw,k,col],i)=>{M4.compose(P4.set(x,.06,z),Q4.setFromAxisAngle(Y4,yaw),S4);inst.setMatrixAt(i,M4);
              if(part==='paint')inst.setColorAt(i,C4.setRGB(col[0],col[1],col[2],T.SRGBColorSpace));});
            radial(m,'fixture');scene.add(inst);meshes.push(inst);if(east)eastDetail.push({o:inst,x:70});
          }
          for(const [x,z,yaw] of every){                                   // simple collision box per car
            const c=Math.cos(yaw),s=Math.sin(yaw),hl=kind==='hatchback'?2.12:2.4,hw=.93,h=kind==='suv'?1.75:1.45;
            const corner=(u,v,y)=>new T.Vector3(x+c*u+s*v,y,z-s*u+c*v);
            const b=[corner(-hl,-hw,.1),corner(hl,-hw,.1),corner(hl,hw,.1),corner(-hl,hw,.1)],t=b.map(p=>p.clone().setY(h));
            for(let i=0;i<4;i++){const j=(i+1)%4;
              triangles.push({name:'Parked car',points:[b[i],b[j],t[j]],material:'Building gray',building:false,collision:true});
              triangles.push({name:'Parked car',points:[b[i],t[j],t[i]],material:'Building gray',building:false,collision:true});}
            triangles.push({name:'Parked car',points:[t[0],t[1],t[2]],material:'Building gray',building:false,collision:true});
            triangles.push({name:'Parked car',points:[t[0],t[2],t[3]],material:'Building gray',building:false,collision:true});
          }
        }
      }catch(error){console.warn('Parked cars unavailable:',error);}
    }catch(error){console.warn('Detailed podiums unavailable:',error);}
  }
  if(hybrid&&crosswalkPoints.size){
    // District street photos: intersections are paved edge to edge in red-brown brick.
    const inDistrict=([x,z])=>x>-300&&x<5&&z>-110&&z<262;
    const walks=[...crosswalkPoints.values()].map(pts=>({pts,c:pts.reduce((a,p)=>[a[0]+p[0]/pts.length,a[1]+p[1]/pts.length],[0,0])}));
    const clusters=[];
    for(const w of walks){
      if(!inDistrict(w.c))continue;
      const near=clusters.find(cl=>cl.some(o=>Math.hypot(o.c[0]-w.c[0],o.c[1]-w.c[1])<30));
      near?near.push(w):clusters.push([w]);
    }
    const hull=pts=>{pts=[...pts].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
      const lo=[],up=[];for(const p of pts){while(lo.length>1&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p);}
      for(const p of pts.reverse()){while(up.length>1&&cr(up[up.length-2],up[up.length-1],p)<=0)up.pop();up.push(p);}
      return lo.slice(0,-1).concat(up.slice(0,-1));};
    const c=document.createElement('canvas');c.width=c.height=256;const g2=c.getContext('2d');
    g2.fillStyle='#6f4a40';g2.fillRect(0,0,256,256);
    for(let r=0;r<16;r++)for(let k=-1;k<9;k++){const x=k*32+(r%2)*16,y=r*16;const t=Math.random();
      g2.fillStyle=`rgb(${104+t*30|0},${62+t*16|0},${54+t*12|0})`;g2.fillRect(x+1,y+1,30,14);}
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;
    const brick=new T.MeshStandardMaterial({map:tex,roughness:.92,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
    radial(brick,'surface');
    const pos=[],uv=[],idx=[];
    for(const cl of intersectionClusters){
      if(cl.some(w=>Math.abs(w.c[0]+201.5)<2&&Math.abs(w.c[1]-248.5)<2))continue; // Truman asphalt, 178531627478963
      const h=hull(cl.flatMap(w=>w.pts));const o=pos.length/3;
      for(const [x,z] of h){pos.push(x,.0641,z);uv.push(x/1.6,z/1.6);}
      for(let i=1;i<h.length-1;i++)idx.push(o,o+i+1,o+i);
    }
    // District crosswalks in street photos are two thin parallel white lines, not zebra bars.
    const lp=[],li=[];
    for(const w of intersectionClusters.flat()){
      let sxx=0,szz=0,sxz=0;for(const [x,z] of w.pts){const dx=x-w.c[0],dz=z-w.c[1];sxx+=dx*dx;szz+=dz*dz;sxz+=dx*dz;}
      const ang=.5*Math.atan2(2*sxz,sxx-szz),ux=Math.cos(ang),uz=Math.sin(ang),vx=-uz,vz=ux;
      let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;
      for(const [x,z] of w.pts){const dx=x-w.c[0],dz=z-w.c[1],a=dx*ux+dz*uz,b=dx*vx+dz*vz;a0=Math.min(a0,a);a1=Math.max(a1,a);b0=Math.min(b0,b);b1=Math.max(b1,b);}
      if(a1-a0<b1-b0){continue;}
      for(const bb of [b0+.05,b1-.35]){
        const mx=w.c[0]+bb*vx,mz=w.c[1]+bb*vz;if(mx>-13.4&&mx<-11.2&&mz>166&&mz<178)continue; // doubled survey crossing at Grand
        const o=lp.length/3;
        for(const [a,b] of [[a0,bb],[a1,bb],[a1,bb+.3],[a0,bb+.3]])lp.push(w.c[0]+a*ux+b*vx,.0655,w.c[1]+a*uz+b*vz);
        li.push(o,o+1,o+2,o,o+2,o+3);
      }
    }
    if(li.length){
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(lp,3));g.setIndex(li);g.computeVertexNormals();
      if(g.attributes.normal.getY(0)<0){for(let i=0;i<li.length;i+=3)[li[i+1],li[i+2]]=[li[i+2],li[i+1]];g.setIndex(li);g.computeVertexNormals();}
      const m=new T.MeshStandardMaterial({color:0xf1f1ec,roughness:.6,polygonOffset:true,polygonOffsetFactor:-8,polygonOffsetUnits:-8});radial(m,'surface');
      const mesh=new T.Mesh(g,m);mesh.name='District double-line crosswalks';mesh.receiveShadow=true;scene.add(mesh);meshes.push(mesh);
    }
    if(idx.length){
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
      if(g.attributes.normal.getY(0)<0){for(let i=0;i<idx.length;i+=3)[idx[i+1],idx[i+2]]=[idx[i+2],idx[i+1]];g.setIndex(idx);g.computeVertexNormals();}
      const mesh=new T.Mesh(g,brick);mesh.name='District brick intersections';mesh.receiveShadow=true;scene.add(mesh);meshes.push(mesh);
    }
  }
  if(hybrid&&lampSpots.size){
    try{
      const lamp=await loadModel(renderer,'./assets/lamp_hd.glb');lamp.scene.updateMatrixWorld(true);
      // 2867848696798469 shows the inner pairs hanging from cables. Keep source triangles unchanged.
      const overhead=new Set([1671,1672,1675,1676,1679,1680,1683,1684].map(i=>"Streetlight 989235"+i));
      const spots=[...lampSpots].filter(([name])=>!overhead.has(name)).map(([,p])=>p);
      // Power & Light district (Baltimore to Grand, 12th to Truman) lamps carry the red district banners.
      const inDistrict=p=>p.x>-300&&p.x<5&&p.z>-110&&p.z<262;
      const yawGrid=-.055,M=new T.Matrix4(),Q=new T.Quaternion(),S=new T.Vector3(1,1,1),P=new T.Vector3(),Y=new T.Vector3(0,1,0);
      lamp.scene.traverse(o=>{
        if(!o.isMesh)return;
        const banner=/banner/.test(o.name);
        // Grand Boulevard lamps (arena side and district side) fly navy banners in street photos; the rest of the district flies red.
        const onGrand=p=>p.x>-25&&p.x<25&&p.z>-110&&p.z<262;
        // 13th, 14th and Walnut east of Main fly black banners in 495229485134206, 836163956986607 and 210787554189247.
        const black=p=>p.x>-182&&p.x<-25&&p.z>-12;
        const groups=banner?[[spots.filter(p=>inDistrict(p)&&!onGrand(p)&&!black(p)&&p!==lampSpots.get("Streetlight 9896579394")),o.material],[spots.filter(p=>inDistrict(p)&&!onGrand(p)&&black(p)),(()=>{const n=o.material.clone();n.color.set(0x050505);n.userData.bannerBlack=true;if(n.map)n.map=null;return n;})()],[spots.filter(onGrand),(()=>{const n=o.material.clone();n.color.set(0x1d2f5c);if(n.map)n.map=null;return n;})()]]:[[spots,o.material]];
        const g=o.geometry.clone().applyMatrix4(o.matrixWorld);
        for(const [list,m] of groups){
          if(!list.length)continue;
          const inst=new T.InstancedMesh(g,m,list.length);inst.name='Ornamental streetlights '+o.name;
          list.forEach((p,i)=>{const turn=((Math.round(p.x*7+p.z*3)%2)+2)%2?Math.PI/2:0;Q.setFromAxisAngle(Y,yawGrid+turn);
            M.compose(P.set(p.x,p.y,p.z),Q,onGrand(p)?S.setScalar(1.22):S.setScalar(1));inst.setMatrixAt(i,M);});
          inst.castShadow=!/glow/.test(o.name);inst.receiveShadow=true;radial(m,'fixture');
          scene.add(inst);meshes.push(inst);
        }
      });
    }catch(error){console.warn('Ornamental streetlights unavailable:',error);}
  }
  if(renderer && hybrid){
    collectBaltimore(scene,photoFaces);
    try { await installWindowPhotos(renderer,photoFaces); }
    catch(error){ console.warn('Photo windows unavailable:',error); }
  }
  const streets=installDistrict(scene,district,triangles,decodeImages);
  if(hybrid)for(const o of streets){
    if(o.name==='District concrete'||o.name==='District asphalt'){
      o.material=finish(o.name==='District concrete'?'pavement':'asphalt');mapMeters(o.geometry,o.material.userData.meters);
    }
    radial(o.material,o.isInstancedMesh?'fixture':'surface');
  }
  meshes.push(...streets);
  if(hybrid){
    const walkable=meshes.filter(o=>/^Plaza |sidewalk|forecourt|^District (concrete|band)$|^Ground$/i.test(o.name)||o.material.userData.finish==='pavement');
    const white=walkable.filter(o=>!o.material.map && Math.min(o.material.color.r,o.material.color.g,o.material.color.b)>.86).map(o=>o.name);
    scene.userData.whiteWalkableMeshes=white;
    console[white.length?'warn':'info']('Walkable meshes with plain white materials:',white.length?white:'none');
  }
  return {triangles,meshes};
}
