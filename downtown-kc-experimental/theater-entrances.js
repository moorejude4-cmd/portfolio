// Placement follows build_mid.py's Main St axis and build_mst.py's rotunda.
// Sources: Mapillary 2792612610991675 (Midland leaf and stone pier),
// 2865351873775447 (Mainstreet door bank), MidlandTheaterFront.jpg (pilaster).
// Recipes retain source pixels. The sheets sit on the existing collision walls.
import * as T from './vendor/three.module.js';
import {radial} from './hybrid.js';

const midlandAxis = [0.0579013,-0.9983223];
const midlandOrigin = [-200.5268,0.1]; // build_mid.py: O at u=0, d=0
const rotundaCenter = [-214.79,171.96];

function panel(batch, owner, point, left, right, bottom, top, depth, topV=0, bottomV=1, mirror=false) {
  batch.owner = owner;
  for (const [u,v] of [[0,1],[1,1],[1,0],[0,1],[1,0],[0,0]]) {
    batch.vertices.push(...point(left+(right-left)*u,top+(bottom-top)*v,depth));
    batch.uv.push(mirror ? 1-u : u,topV+(bottomV-topV)*v);
  }
}

// Narrow jambs and a head close the gap to the curved or stepped backing at
// oblique angles. The original wall remains the collision surface.
function addFrames(owner, point, centers, width, top, depth) {
  const material = new T.MeshStandardMaterial({color:0x504d44,roughness:.55,metalness:.35});
  radial(material,'fixture');
  const boxes = new T.InstancedMesh(new T.BoxGeometry(),material,centers.length*4);
  const a=point(0,0,depth), b=point(1,0,depth);
  const rotation=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-Math.atan2(b[2]-a[2],b[0]-a[0]));
  let slot=0;
  function bar(u,y,w,h,thickness,front) {
    const center=new T.Vector3(...point(u,y,front-thickness/2));
    boxes.setMatrixAt(slot++,new T.Matrix4().compose(center,rotation,new T.Vector3(w,h,thickness)));
  }
  for (const u of centers) {
    for (const side of [-1,1]) bar(u+side*(width/2+.025),(top+.21)/2,.05,top-.21,.34,depth+.025);
    bar(u,top+.035,width+.10,.07,.34,depth+.025);
    bar(u,.225,width+.10,.035,.40,depth+.09);
  }
  boxes.name='Theater entrance jambs and thresholds';
  boxes.receiveShadow=true;
  owner.add(boxes);
}

function midlandPoint(u,y,d) {
  const [tx,tz] = midlandAxis;
  return [midlandOrigin[0]+u*tx-d*tz,y,midlandOrigin[1]+u*tz+d*tx];
}

export function addMidlandEntrance(batches, owner) {
  // Existing copper mullions enclose three bays, each three metres wide.
  // One complete leaf is visible beside the booth. Pair that leaf in each bay.
  const bays=[30.7,33.7,36.7];
  addFrames(owner,midlandPoint,bays,2.16,2.51,.066);
  for (const u of bays) {
    panel(batches['midland-entry'],owner,midlandPoint,u-1.08,u,.21,2.51,.066);
    panel(batches['midland-entry'],owner,midlandPoint,u,u+1.08,.21,2.51,.066,0,1,true);
  }
  for (const u of [28.83,38.57]) {
    panel(batches['midland-entry-stone'],owner,midlandPoint,u-.29,u+.29,.21,3.99,.112,0,3);
  }
  // Project the fluted shaft and carved capital separately onto the stepped trim.
  for (const u of [19.3,28.1,39.3,48.1]) {
    panel(batches['midland-pilaster'],owner,midlandPoint,u-.5,u+.5,6.2,20.6,.456,.14,1);
    panel(batches['midland-pilaster'],owner,midlandPoint,u-.7,u+.7,20.6,21.2,.606,0,.14);
  }
}

export function addMainstreetEntrance(batches, owner) {
  // The central bay faces the intersection below the arched street window.
  const diagonal = Math.SQRT1_2;
  const point = (u,y,d) => [rotundaCenter[0]+(d-u)*diagonal,y,rotundaCenter[1]+(-u-d)*diagonal];
  addFrames(owner,point,[0],2.9,2.76,7.76);
  panel(batches['mainstreet-doors'],owner,point,-1.45,1.45,.21,2.76,7.76);
}
