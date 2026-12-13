import {alignBrickFaces} from './facade-uv.js';
// Static glTF 2.0 reader for this project's indexed GLB with embedded image textures.
// Grouping by material saves draw calls while preserving source names in collision data.
import * as T from './vendor/three.module.js';

import {screenPieces} from './garage-screens.js';
import {finishes,mapMeters} from './finishes.js';
import {radial} from './hybrid.js';
import {gridToLocal} from './geo-frame.js';
import {installDistrict} from './district.js';

export async function loadWorld(scene, {decodeImages=true,hybrid=false}={}) {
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
    let family=plan[name].parent || name.split(' - ')[0];
    if (/^Building part 134643161[2-5]/.test(name)) family='Hilton President Kansas City';
    if (/^H&R Block|^Building part 13464306|^Kansas City Repertory Theatre/i.test(name))family='H&R Block World Headquarters';
    if (!plan[family])family=name;
    if(!landmarks.has(family)){
      const [x,z]=plan[family].center,group=new T.Group();group.name=family;
      scene.add(group);landmarks.set(family,group);
      scene.userData.landmarks.push({group,center:new T.Vector3(x,0,z).applyMatrix4(gridToLocal)});
    }
    return landmarks.get(family);
  }
  const groups=new Map();
  const triangles=[];
  const lampSpots=new Map();
  // Photo-based podium rebuilds (assets/podiums_hd.glb) replace these original pieces in the live renderer.
  const HD_REPLACED=new Set(['Three Light - seven-level parking podium','Two Light - seven-level parking podium',
    ...Array.from({length:9},(_,i)=>'Three Light - garage screen '+(i+1))]);
  for (const node of gltf.nodes) {
    if(node.name.startsWith('Street and rooftop trees -'))continue;
    if(hybrid && HD_REPLACED.has(node.name))continue;
    const caster=buildings.has(node.name);
    const lampNode=hybrid && /^Streetlight \d/.test(node.name);
    for (const part of gltf.meshes[node.mesh].primitives) {
      const pos=accessor(part.attributes.POSITION), norm=accessor(part.attributes.NORMAL), idx=accessor(part.indices);
      if(lampNode){
        // Ornamental lamp model replaces the plain pole visually; the original triangles stay for collision.
        let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,y0=1e9;
        for(let i=0;i<pos.length;i+=3){x0=Math.min(x0,pos[i]);x1=Math.max(x1,pos[i]);y0=Math.min(y0,pos[i+1]);z0=Math.min(z0,pos[i+2]);z1=Math.max(z1,pos[i+2]);}
        if(!lampSpots.has(node.name))lampSpots.set(node.name,{x:(x0+x1)/2,y:y0,z:(z0+z1)/2});
        for(let j=0;j<idx.length;j+=3){
          const points=[idx[j],idx[j+1],idx[j+2]].map(i=>new T.Vector3().fromArray(pos,i*3));
          triangles.push({name:node.name,points,material:'Streetlight',building:false,collision:true});
        }
        continue;
      }
      const key=hybrid && (caster || pedestrian[node.name] || node.name.startsWith('Plaza ') || node.name==='Concrete sidewalks' || node.name==='Ground') ? node.name+"|"+part.material : 2*part.material+Number(caster);
      if(!groups.has(key))groups.set(key,{name:node.name,material:part.material,caster,p:[],n:[],uv:[],i:[]});
      const group=groups.get(key),offset=group.p.length/3;
      for(const value of pos) group.p.push(value);
      for(const value of norm) group.n.push(value);
      for(const value of accessor(part.attributes.TEXCOORD_0))group.uv.push(value);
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
      mat.color.set(source.name==='KC / yellow'?0xc9a640:0xd8d8d2);
      mat.map=null;mat.emissive.set(0);mat.emissiveMap=null;mat.metalness=0;mat.roughness=.8;
    }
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
      const {GLTFLoader}=await import('./vendor/addons/loaders/GLTFLoader.js');
      const hd=await new GLTFLoader().loadAsync('./assets/podiums_hd.glb');
      hd.scene.updateMatrixWorld(true);
      const parts=[];hd.scene.traverse(o=>{if(o.isMesh)parts.push(o);});
      for(const o of parts){
        const label=o.name.replace(/_/g,' '),building=/Three Light/.test(label)?'Three Light':'Two Light';
        const g=o.geometry.clone().applyMatrix4(o.matrixWorld);
        const m=o.material;m.side=T.DoubleSide;
        const mesh=new T.Mesh(g,m);mesh.name=label;mesh.receiveShadow=true;
        mesh.castShadow=!/interior|soffit|sign|blade|garage/.test(label);
        parent(building).add(mesh);meshes.push(mesh);
        if(/canopy|soffit|interior|sign|blade|garage/.test(label))continue;
        const pos=g.attributes.position,idx=g.index;const pts=[];
        for(let i=0;i<pos.count;i++)pts.push(new T.Vector3().fromBufferAttribute(pos,i));
        const n=idx?idx.count:pos.count;
        for(let j=0;j<n;j+=3){
          const tri=idx?[idx.getX(j),idx.getX(j+1),idx.getX(j+2)]:[j,j+1,j+2];
          triangles.push({name:label,points:tri.map(i=>pts[i]),material:'Building gray',building:true,collision:true});
        }
      }
    }catch(error){console.warn('Detailed podiums unavailable:',error);}
  }
  if(hybrid&&lampSpots.size){
    try{
      const {GLTFLoader}=await import('./vendor/addons/loaders/GLTFLoader.js');
      const lamp=await new GLTFLoader().loadAsync('./assets/lamp_hd.glb');lamp.scene.updateMatrixWorld(true);
      const spots=[...lampSpots.values()];
      // Power & Light district (Baltimore to Grand, 12th to Truman) lamps carry the red district banners.
      const inDistrict=p=>p.x>-300&&p.x<5&&p.z>-110&&p.z<262;
      const yawGrid=-.055,M=new T.Matrix4(),Q=new T.Quaternion(),S=new T.Vector3(1,1,1),P=new T.Vector3(),Y=new T.Vector3(0,1,0);
      lamp.scene.traverse(o=>{
        if(!o.isMesh)return;
        const banner=/banner/.test(o.name),list=banner?spots.filter(inDistrict):spots;
        const g=o.geometry.clone().applyMatrix4(o.matrixWorld),m=o.material;
        const inst=new T.InstancedMesh(g,m,list.length);inst.name='Ornamental streetlights '+o.name;
        list.forEach((p,i)=>{const turn=((Math.round(p.x*7+p.z*3)%2)+2)%2?Math.PI/2:0;Q.setFromAxisAngle(Y,yawGrid+turn);
          M.compose(P.set(p.x,p.y,p.z),Q,S);inst.setMatrixAt(i,M);});
        inst.castShadow=!/glow/.test(o.name);inst.receiveShadow=true;radial(m,'fixture');
        scene.add(inst);meshes.push(inst);
      });
    }catch(error){console.warn('Ornamental streetlights unavailable:',error);}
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
