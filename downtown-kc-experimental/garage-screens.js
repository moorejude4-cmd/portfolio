import * as T from './vendor/three.module.js';
const section=new T.BoxGeometry(.20,1,.09);
const metal=new T.MeshStandardMaterial({color:0xffffff,metalness:.46,roughness:.46});
function screen(name,a,b,low,high,gold,range){
  const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),n=Math.floor((len+.10)/.30);
  const mesh=new T.InstancedMesh(section,metal,n),matrix=new T.Matrix4(),tint=new T.Color();
  const first=new T.Color(gold?0x86602f:0xeeeae4),last=new T.Color(gold?0xe0b85f:0x202326);
  const rot=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-Math.atan2(dz,dx));
  const size=new T.Vector3(1,high-low,1);
  for(let i=0;i<n;i++){
    const f=(len/2+(i-(n-1)/2)*.30)/len,x=a[0]+dx*f,z=a[1]+dz*f;
    mesh.setMatrixAt(i,matrix.compose(new T.Vector3(x,(high+low)/2,z),rot,size));
    mesh.setColorAt(i,tint.copy(first).lerp(last,range?T.MathUtils.clamp((x+187.2)/65.2,0,1):f));
  }
  mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;mesh.computeBoundingSphere();return mesh;
}
export function screenPieces(name,geom){
  geom.computeBoundingBox();const {min,max}=geom.boundingBox;
  const result=[screen(name,[min.x,min.z+.14],[max.x,max.z-.14],min.y,max.y,false,true)];
  if(name.endsWith(' 1')){
    result.push(screen('Three Light - garage screen west',[-187.54,210.30],[-189.90,246.30],5,21,true,false));
    result.push(screen('Three Light - garage screen east',[-114.45,213.75],[-116.46,251.0],5,21,false,false));
  }
  return result;
}
