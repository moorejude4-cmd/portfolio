import {Vector3,Matrix4} from './vendor/three.module.js';
import {gridToLocal} from './geo-frame.js';
const localToGrid=new Matrix4().copy(gridToLocal).invert();
function insideRing(x,z,ring){
  let inside=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [ax,az]=ring[j],[bx,bz]=ring[i];
    if((az>z)!==(bz>z) && x<(bx-ax)*(z-az)/(bz-az)+ax)inside=!inside;
  }
  return inside;
}
export function insideBuilding(rings,x,z){
  const p=new Vector3(x,0,z).applyMatrix4(localToGrid);
  return rings.some(([outer,...holes])=>insideRing(p.x,p.z,outer)&&!holes.some(h=>insideRing(p.x,p.z,h)));
}
export function streetSpawn(world){
  for(const [x,z] of [[-152,174],[-162,174],[-142,174],[-132,174]]){
    const p=new Vector3(x,0,z).applyMatrix4(gridToLocal);
    if(world.validSpawn(p.x,p.z))return p;
  }
  throw Error('No clear 14th Street sidewalk spawn.');
}
