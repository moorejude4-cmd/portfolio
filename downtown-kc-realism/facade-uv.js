// Restore the exact wall planes after decoding centimeter-packed facade vertices.
// Thin triangles at the edges of openings must use the same UV axis as their wall.
export function alignBrickFaces(geometry, shell, meters) {
  const original=shell.attributes.position, indices=shell.index.array, walls=new Map();
  for(let i=0;i<indices.length;i+=3){
    const points=[indices[i],indices[i+1],indices[i+2]].map(j=>[original.getX(j),original.getZ(j)]);
    const unique=[...new Map(points.map(p=>[p.join(','),p])).values()];
    if(unique.length!==2)continue;
    const [[x,z],[bx,bz]]=unique.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
    const length=Math.hypot(bx-x,bz-z);
    if(length>.001)walls.set(unique.join(','),{x,z,dx:(bx-x)/length,dz:(bz-z)/length,length});
  }
  const pos=geometry.attributes.position;
  for(let i=0;i<pos.count;i+=3){
    let best=null,score=Infinity;
    for(const wall of walls.values()){
      let error=0;
      for(let j=i;j<i+3;j++){
        const x=pos.getX(j)-wall.x,z=pos.getZ(j)-wall.z,u=x*wall.dx+z*wall.dz;
        error+=Math.abs(x*wall.dz-z*wall.dx)+Math.max(0,-u,u-wall.length);
      }
      if(error<score){score=error;best=wall;}
    }
    if(!best||score>.09)continue;
    for(let j=i;j<i+3;j++){
      const u=(pos.getX(j)-best.x)*best.dx+(pos.getZ(j)-best.z)*best.dz;
      geometry.attributes.uv.setXY(j,u/meters,pos.getY(j)/meters);
      pos.setXYZ(j,best.x+u*best.dx,pos.getY(j),best.z+u*best.dz);
    }
  }
  geometry.computeVertexNormals();
}
