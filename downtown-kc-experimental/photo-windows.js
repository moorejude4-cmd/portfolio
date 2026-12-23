import {walnut} from './walnut.js';
import {crossBlocks} from './crossblocks.js';
import {details15} from './details15.js';
import {relief,extraSkins,runoff} from "./daylight.js";
// Main Street upper-window studies. Source photos, crop coordinates and authors
// are in tools/photo-recipes/{mainstreet,midland}.json and CREDITS.md.
import * as T from './vendor/three.module.js';
import {radial} from './hybrid.js';

// BlueGold73, MidlandTheaterFront.jpg (Commons). The Main Street arch shares
// a mesh with the 13th Street windows. Project only its east-facing front skin.
export function collectMidlandArch(batch, geometry, owner) {
  const pos = geometry.attributes.position, indices = geometry.index;
  const count = indices ? indices.count : pos.count;
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
  const edge = new T.Vector3(), normal = new T.Vector3();
  // South jamb and horizontal tangent from build_mid.py's eight-metre pane.
  const sx = -198.747177, sz = -29.546696, tx = .0579013, tz = -.9983223;
  batch.owner = owner;
  for (let i=0; i<count; i+=3) {
    [a,b,c].forEach((v,k) => v.fromBufferAttribute(pos, indices ? indices.getX(i+k) : i+k));
    normal.subVectors(b,a).cross(edge.subVectors(c,a)).normalize();
    if (normal.x < .99 || Math.max(a.z,b.z,c.z) > sz+.1) continue;
    for (const v of [a,b,c]) {
      const u = ((v.x-sx)*tx+(v.z-sz)*tz)/8;
      // The photographed spring line sits one quarter of the way down.
      const y = v.y >= 17 ? (21-v.y)*.25/4 : .25+(17-v.y)*.75/10.4;
      // The curved cap sits 5 cm forward of the rectangular pane in the GLB.
      // Project both onto one plane to keep the bars continuous at the join.
      batch.vertices.push(sx+u*8*tx+.054*(-tz),v.y,sz+u*8*tz+.054*tx);
      batch.uv.push(u,y);
    }
  }
}

// Ed Roberts, AMCMainStreetFront.jpg (Commons). The photographed garland
// runs around the curved rotunda band built by build_mst.py at 14–15.5 m.
export function collectRotundaGarland(batch, geometry, owner) {
  const pos = geometry.attributes.position, normals = geometry.attributes.normal, index = geometry.index;
  const centerX = -214.79, centerZ = 171.96, radius = 7.96;
  const sides = index ? index.count : pos.count;
  batch.owner = owner;
  for (let i=0; i<sides; i+=3) {
    const ids = [i,i+1,i+2].map(j=>index ? index.getX(j) : j);
    if (Math.abs(normals.getY(ids[0])) > .05) continue;
    const offsets = ids.map(j=>[pos.getX(j)-centerX, pos.getZ(j)-centerZ]);
    if (offsets.some(([x,z])=>Math.abs(Math.hypot(x,z)-radius)>.015)) continue;
    const start = Math.atan2(offsets[0][1], offsets[0][0]);
    offsets.forEach(([x,z],k)=>{
      const y = pos.getY(ids[k]), a = Math.atan2(z,x);
      const angle = a + 2*Math.PI*Math.round((start-a)/(2*Math.PI));
      batch.vertices.push(centerX+x*1.0005,y,centerZ+z*1.0005);
      batch.uv.push(-angle*32/(2*Math.PI),(15.5-y)/1.5);
    });
  }
}

export function collectWindowFaces(batch, geometry, owner, midland) {
  const pos = geometry.attributes.position;
  const indices = geometry.index;
  const count = indices ? indices.count : pos.count;
  const points = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
  const ab = new T.Vector3(), ac = new T.Vector3();
  for (let i = 0; i < count; i += 3) {
    points.forEach((point, k) => point.fromBufferAttribute(pos, indices ? indices.getX(i+k) : i+k));
    const [a,b,c] = points;
    const normal = ab.subVectors(b,a).cross(ac.subVectors(c,a)).normalize();
    if (normal.x < .97) continue;
    const zs = points.map(p => p.z), ys = points.map(p => p.y);
    const top = Math.max(...ys), south = Math.max(...zs);
    const width = south - Math.min(...zs), height = top - Math.min(...ys);
    if (Math.abs(width - (midland ? 1.7 : 1.2)) > .03 ||
        Math.abs(height - (midland ? 2.3 : 2.1)) > .03) continue;
    batch.owner = owner;
    // The Midland boxes have inward-facing normals on the outer surface.
    const offset = midland ? .045 : .003;
    for (const p of points) {
      batch.vertices.push(p.x + normal.x*offset, p.y, p.z + normal.z*offset);
      batch.uv.push((south-p.z)/width, (top-p.y)/height);
    }
  }
}

// Restrict this sample to the existing perforated wall between 4 m and 14 m.
export function collectMainstreetMasonry(batch, geometry, owner) {
  const pos = geometry.attributes.position, normals = geometry.attributes.normal;
  batch.owner = owner;
  for (let i = 0; i < pos.count; i += 3) {
    const nx = normals.getX(i), nz = normals.getZ(i);
    if (nx < .97) continue;
    for (let j = i; j < i + 3; j++) {
      const x = pos.getX(j), y = pos.getY(j), z = pos.getZ(j);
      batch.vertices.push(x + nx*.003, y, z + nz*.003);
      batch.uv.push((nz*x - nx*z)/.72, -y/.98);
    }
  }
}

// Mapillary 315400829994476 and 4077661635652652 show the silver corner.
export function collectYardHouse(batch,owner) {
  // Corner vertices of build_1300.py as exported in block1300_hd.glb.
  const corner=[-201.49551,19.01326];
  const walls=[
    [corner,[-225.45525,17.623596],0],
    [[-203.00098,44.96964],corner,.5]
  ];
  batch.owner=owner;
  for(const [left,right,v0] of walls) {
    const dx=right[0]-left[0], dz=right[1]-left[1], length=Math.hypot(dx,dz);
    for(const [u,v] of [[0,0],[0,1],[1,1],[0,0],[1,1],[1,0]]) {
      batch.vertices.push(left[0]+u*dx-dz/length*.012,(1-v)*10.4,left[1]+u*dz+dx/length*.012);
      batch.uv.push(u,v0+v*.5);
    }
  }
}

// Endpoints follow the outer edge of the band in streets14_hd.glb.
export function collectFourteenthStreet(batches,building,owner) {
  const walls=building==='Building 14367343'
    ? [['14th-north',[-186.04,151.88],[-159.37,153.50],5.10,9.45,6]]
    : [['14th-main-glass',[-171.65,175.39],[-185.49,176.81],5.10,9.45,4],
       ['14th-walnut',[-111.89,178.32],[-123.07,177.65],.55,3.88,3]];
  for(const [name,left,right,bottom,top,repeats] of walls) {
    const batch=batches[name];
    batch.owner=owner;
    for(const [u,v] of [[0,0],[0,1],[1,1],[0,0],[1,1],[1,0]]) {
      batch.vertices.push(left[0]+(right[0]-left[0])*u,top+(bottom-top)*v,
        left[1]+(right[1]-left[1])*u);
      batch.uv.push(u*repeats,v);
    }
  }
}

export async function installWindowPhotos(renderer, batches) {
  extraSkins(batches);
  const {KTX2Loader} = await import('./vendor/tiles.js');
  const loader = new KTX2Loader().setTranscoderPath('./vendor/basis/').setWorkerLimit(1).detectSupport(renderer);
  try {
    if(batches['bal-13-arches'])await walnut(batches['bal-13-arches'].owner,batches,loader);
    for (const [name, batch] of Object.entries(batches)) {
      if (!batch.vertices.length) continue;
      const [map,normalMap,roughnessMap] = await Promise.all(
        ['albedo','normal','roughness'].map(k => loader.loadAsync('./assets/photo-facades/'+name+'/'+k+'.ktx2')));
      const masonry = name === 'mainstreet-masonry';
      if(masonry){
        const broad=new T.TextureLoader().load("./assets/daylight/ashlar.webp");broad.flipY=false;broad.colorSpace=T.SRGBColorSpace;broad.anisotropy=8;broad.wrapS=broad.wrapT=T.MirroredRepeatWrapping;
        broad.repeat.set(.34,.11);batch.weather=broad;
      }
      if (masonry || name.startsWith('wal-') || name.startsWith('bal-') || name.startsWith('14th-') || name === 'mainstreet-garland' || name === 'midland-entry-stone') for (const texture of [map,normalMap,roughnessMap]) {
        texture.wrapS = texture.wrapT = T.RepeatWrapping;
      }
      map.colorSpace = T.SRGBColorSpace;
      const material = new T.MeshStandardMaterial({map,normalMap,roughnessMap,roughness:1,
        normalScale:new T.Vector2(.3,-.3),polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
      if(batch.weather){material.map=batch.weather;material.color.setRGB(2.5,2.25,1.86)}
      radial(material,'fixture');
      const geom = new T.BufferGeometry();
      relief(name,batch);
      if(batch.colors){material.vertexColors=true;geom.setAttribute("color",new T.Float32BufferAttribute(batch.colors,3))}
      geom.setAttribute('position', new T.Float32BufferAttribute(batch.vertices,3));
      geom.setAttribute('uv', new T.Float32BufferAttribute(batch.uv,2));
      geom.computeVertexNormals();
      if((batch.colors||masonry)&&!name.startsWith('wal-')&&!name.startsWith('bal-'))runoff(geom,material);
      const mesh = new T.Mesh(geom,material);
      const labels = {'14th-north':'14th Street north awning bays','14th-main-glass':'14th Street Main corner glass','14th-walnut':'14th Street Walnut brick bays','midland-entry':'Midland entrance doors','midland-entry-stone':'Midland entrance stone',
        'midland-pilaster':'Midland fluted pilasters','mainstreet-doors':'Mainstreet corner entrance',
        'mainstreet-garland':'Mainstreet rotunda garland',
        'midland-arch':'Midland arched window tracery','mainstreet-masonry':'Mainstreet Main-facing masonry'};
      mesh.name = name.startsWith('wal-') ? 'Walnut photo • '+name : name.startsWith('bal-') ? 'Baltimore photo • '+name : labels[name] || name + ' Main Street photo windows';
      mesh.receiveShadow = true;
      batch.owner.add(mesh);
      if(name==='yard-house') {
        mesh.name='Yard House photo facade';
        const oldSign=batch.owner.getObjectByName('HD 1300 Main block - sign');
        if(oldSign) oldSign.visible=false;
      }
    }
    if(batches['bal-13-arches']){
      const owner=batches['bal-13-arches'].owner,maps=await Promise.all(['signs15','brick-16','relief-16'].map(id=>loader.loadAsync('./assets/'+id+'.ktx2')));
      details15(owner,...maps);crossBlocks(owner,maps[1],maps[2]);
    }
  } finally { loader.dispose(); }
}
