// Static glTF 2.0 reader for this project's indexed GLB with embedded image textures.
// Grouping by material saves draw calls while preserving source names in collision data.
import * as T from './vendor/three.module.js';

import {installDistrict} from './district.js';

export async function loadWorld(scene, {decodeImages=true}={}) {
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
  const groups=new Map();
  const triangles=[];
  for (const node of gltf.nodes) {
    if(node.name.startsWith('Street and rooftop trees -'))continue;
    const caster=buildings.has(node.name);
    for (const part of gltf.meshes[node.mesh].primitives) {
      const pos=accessor(part.attributes.POSITION), norm=accessor(part.attributes.NORMAL), idx=accessor(part.indices);
      const key=2*part.material+Number(caster);
      if(!groups.has(key))groups.set(key,{material:part.material,caster,p:[],n:[],uv:[],i:[]});
      const group=groups.get(key),offset=group.p.length/3;
      for(const value of pos) group.p.push(value);
      for(const value of norm) group.n.push(value);
      for(const value of accessor(part.attributes.TEXCOORD_0))group.uv.push(value);
      for(const value of idx) group.i.push(value+offset);
      for(let j=0;j<idx.length;j+=3) {
        const points=[idx[j],idx[j+1],idx[j+2]].map(i=>new T.Vector3().fromArray(pos,i*3));
        const label=gltf.materials[part.material].name;
        const mapClass=node.name.startsWith('Road_')?'Asphalt':node.name==='Concrete sidewalks'?'Sidewalks material':
          label.endsWith('/ grass')?'Park green':node.extras?.height_m?'Building gray':label;
        triangles.push({name:node.name,points,material:mapClass,collision:node.extras?.collision!==false});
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
    const mesh=new T.Mesh(geom,mat);mesh.receiveShadow=true;
    mesh.castShadow=group.caster;scene.add(mesh);meshes.push(mesh);
  });
  meshes.push(...installDistrict(scene,district,triangles,decodeImages));
  return {triangles,meshes};
}
