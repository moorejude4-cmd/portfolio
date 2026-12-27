// See tools/fourteenth.py and CC BY-SA sources in CREDITS. Remove only
// superseded base paving in the two runs. The district mesh fills this
// footprint, including tapers. Clip the indexed render and collision input once.
export function cutParking(pos,norm,uv,idx){
  const output=[],vertices=Array.from(pos),normals=Array.from(norm),coords=Array.from(uv);
  function intersect(i,j,t){
    const n=vertices.length/3;
    for(const a of [vertices,normals,coords]){
      const stride=a===coords?2:3;
      for(let k=0;k<stride;k++)a.push(a[i*stride+k]*(1-t)+a[j*stride+k]*t);
    }
    return n;
  }
  function subtract(poly,l,r,z,m){
    let kept=[];
    for(const [a,b,c] of [[1,0,-l],[-1,0,r],[-m,1,6.2-z],[m,-1,6.2+z]]){
      const inside=[],outside=[];
      const dist=i=>a*vertices[3*i]+b*vertices[3*i+2]+c;
      for(let k=0;k<poly.length;k++){
        const i=poly[k],j=poly[(k+1)%poly.length],p=dist(i),q=dist(j);
        (p>=0?inside:outside).push(i);
        if((p<0)!==(q<0)){
          const v=intersect(i,j,p/(p-q));inside.push(v);outside.push(v);
        }
      }
      if(outside.length>=3)kept.push(outside);
      if(inside.length<3)break;
      poly=inside;
    }
    return kept;
  }
  for(let j=0;j<idx.length;j+=3){
    let polys=[[idx[j],idx[j+1],idx[j+2]]];
    const zs=polys[0].map(i=>pos[i*3+2]);
    if(Math.min(...zs)<181&&Math.max(...zs)>154){
      polys=polys.flatMap(p=>subtract(p,-182,-114,164.45+139.6*.052,.052))
                 .flatMap(p=>subtract(p,-89,-19,169.605+53.3*.062,.062));
    }
    for(const p of polys)for(let k=2;k<p.length;k++)output.push(p[0],p[k-1],p[k]);
  }
  return [vertices,normals,coords,output];
}
