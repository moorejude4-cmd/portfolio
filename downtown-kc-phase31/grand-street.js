// Phase 20. Grand Boulevard from the north edge to Truman at its surveyed width.
// Curb lines come from the OSM streetlight pairs (21 to 23 m apart) and agree with
// the OSM hydrants on both sides to about half a metre. See PHASE_20.md.
const KNOTS=[-132,-85,12,31,133,178,214,259],WEST=[5.7,3.1,-2.6,-3.9,-9.5,-12.2,-14.6,-17.2],EAST=[25.4,22.9,17.4,16.2,10.7,8.0,5.6,3.0];
const lerp=(z,v)=>{let i=1;while(i<KNOTS.length-1&&z>KNOTS[i])i++;const t=(z-KNOTS[i-1])/(KNOTS[i]-KNOTS[i-1]);return v[i-1]+(v[i]-v[i-1])*t;};
export const curbW=z=>lerp(z,WEST),curbE=z=>lerp(z,EAST);
// Lateral position by lane offset: 0 at the west curb, 20 at the east curb.
export const lane=(u,z)=>curbW(z)+(curbE(z)-curbW(z))*u/20;
export const yawAt=z=>Math.atan2(lane(10,z+2)-lane(10,z-2),4);
const BAND=1.3,Z0=-132,Z1=259;
// Openings in each curb: cross streets, garage ramps and service drives.
export const GAPS_W=[[-47.6,-38],[-16.2,-6.4],[14.6,26.9],[167.6,177.4],[225.4,232.6]],GAPS_E=[[-16.2,-6.8],[16.9,28.6],[232.2,236.4]];
const inside=(x,z,m=0)=>z>Z0&&z<Z1&&x>curbW(z)-BAND-m&&x<curbE(z)+BAND+m;

// Subtract the corridor from an indexed mesh. arrays: [[values,stride]], first one holds x and z.
const GRAND=[];for(let k=1;k<KNOTS.length;k++)GRAND.push([KNOTS[k-1],KNOTS[k],WEST[k-1]-BAND,WEST[k]-BAND,EAST[k-1]+BAND,EAST[k]+BAND]);
const subtract=(arrays,ix,iz,idx)=>subtractCells(arrays,ix,iz,idx,GRAND,[-19,27]);
// Cells are [z0,z1,west at z0,west at z1,east at z0,east at z1]. Span is a quick x reject.
export function subtractCells(arrays,ix,iz,idx,cells,span){
  const P=arrays[0][0],s0=arrays[0][1],out=[];
  const put=(i,j,t)=>{const n=P.length/s0;for(const [a,s] of arrays)for(let k=0;k<s;k++)a.push(a[i*s+k]*(1-t)+a[j*s+k]*t);return n;};
  for(let j=0;j<idx.length;j+=3){
    let polys=[[idx[j],idx[j+1],idx[j+2]]];
    const xs=polys[0].map(i=>P[i*s0+ix]),zs=polys[0].map(i=>P[i*s0+iz]);
    if(Math.max(...zs)>cells[0][0]&&Math.min(...zs)<cells.at(-1)[1]&&Math.max(...xs)>span[0]&&Math.min(...xs)<span[1])for(const [a,b,wa,wb,ea,eb] of cells){
      const mw=(wb-wa)/(b-a),me=(eb-ea)/(b-a);
      polys=polys.flatMap(poly=>{
        const kept=[];
        for(const [p,q,c] of [[0,1,-a],[0,-1,b],[1,-mw,mw*a-wa],[-1,me,ea-me*a]]){
          const inn=[],outside=[],d=i=>p*P[i*s0+ix]+q*P[i*s0+iz]+c;
          for(let k=0;k<poly.length;k++){
            const i=poly[k],n=poly[(k+1)%poly.length],u=d(i),v=d(n);
            (u>=0?inn:outside).push(i);
            if((u<0)!==(v<0)){const w=put(i,n,u/(u-v));inn.push(w);outside.push(w);}
          }
          if(outside.length>=3)kept.push(outside);
          if(inn.length<3)return kept;
          poly=inn;
        }
        return kept;
      });
    }
    for(const p of polys)for(let k=2;k<p.length;k++)out.push(p[0],p[k-1],p[k]);
  }
  return out;
}
const CUT=/^(Concrete sidewalks|Roadside curbs|Lane dividers|Two-way center lines|Crosswalk stop bars|Crosswalk \d+)$/;
export const cutsGrand=name=>CUT.test(name);
const on13=(x,z)=>x>-90&&x<-6&&Math.abs(z-20.5-.056*(x+5))<7.5;
export function carveGrand(pos,norm,uv,idx,name){
  const p=Array.from(pos),n=Array.from(norm),u=Array.from(uv);
  let out=subtract([[p,3],[n,3],[u,2]],0,2,idx);
  // 13th from Walnut to Grand gets its own lane lines in grand.js.
  if(name==='Lane dividers'){const k=[];for(let j=0;j<out.length;j+=3){const t=out.slice(j,j+3);if(!on13(t.reduce((a,i)=>a+p[3*i],0)/3,t.reduce((a,i)=>a+p[3*i+2],0)/3))k.push(...t);}out=k;}
  return [p,n,u,out];
}
// Drop whole triangles by centroid, for thin overlays such as the yellow lines.
export function clearGrand(g,test=inside){
  const p=g.attributes.position,i=g.index,k=[];
  for(let j=0;j<i.count;j+=3){const t=[0,1,2].map(q=>i.getX(j+q)),x=t.reduce((a,v)=>a+p.getX(v),0)/3,z=t.reduce((a,v)=>a+p.getZ(v),0)/3;if(!test(x,z))k.push(...t);}
  g.setIndex(k);
}

// Rewrite the district streetscape inside the corridor before anything is drawn.
export function gradeGrand(data){
  if(data.grand)return;data.grand=true;
  for(const s of Object.values(data.surfaces)){
    const flat=s[0].flat(),idx=subtract([[flat,2]],0,1,s[1]);
    s[0]=[];for(let i=0;i<flat.length;i+=2)s[0].push([flat[i],flat[i+1]]);s[1]=idx;
  }
  data.curbFaces=data.curbFaces.filter(([x,z,X,Z])=>!inside((x+X)/2,(z+Z)/2));
  const add=(label,pts)=>{const [P,I]=data.surfaces[label],o=P.length;P.push(...pts);
    for(let k=2;k<pts.length;k++){const [a,b,c]=[pts[0],pts[k-1],pts[k]],up=(b[1]-a[1])*(c[0]-a[0])-(b[0]-a[0])*(c[1]-a[1]);I.push(...(up>0?[o,o+k-1,o+k]:[o,o+k,o+k-1]));}};
  const cuts=(a,b)=>[a,...KNOTS.filter(k=>k>a&&k<b),b];
  // One full-width asphalt bed in 6 m steps, so the road shader has local detail.
  for(let z=Z0;z<Z1-.01;z+=6){const e=Math.min(Z1,z+6);add('asphalt',[[curbW(z)-BAND,z],[curbE(z)+BAND,z],[curbE(e)+BAND,e],[curbW(e)-BAND,e]]);}
  for(const [curb,gaps,s] of [[curbW,GAPS_W,-1],[curbE,GAPS_E,1]]){
    let a=Z0;
    for(const [g0,g1] of [...gaps,[Z1,Z1]]){
      // Raised strip with rounded returns at each opening.
      const zs=[];for(let k=0;k<=5;k++)zs.push(a+BAND*(1-Math.cos(k*Math.PI/10)));zs.push(...cuts(a+BAND,g0-BAND).slice(1,-1));for(let k=5;k>=0;k--)zs.push(g0-BAND*(1-Math.cos(k*Math.PI/10)));
      const depth=z=>{const e=Math.min(z-a,g0-z);return e>=BAND?0:BAND-Math.sqrt(Math.max(0,BAND*BAND-(BAND-e)**2));};
      const edge=zs.map(z=>[curb(z)+s*depth(z),z]);
      for(let k=1;k<edge.length;k++){
        const [p,q]=[edge[k-1],edge[k]];if(q[1]-p[1]<1e-4)continue;
        const back=z=>curb(z)+s*BAND;
        const P=[p[0]+Math.min(.16,Math.abs(back(p[1])-p[0]))*s,p[1]],Q=[q[0]+Math.min(.16,Math.abs(back(q[1])-q[0]))*s,q[1]];
        add('curb',[p,q,Q,P]);
        if(Math.abs(back(p[1])-P[0])+Math.abs(back(q[1])-Q[0])>.01)add('band',[P,Q,[back(q[1]),q[1]],[back(p[1]),p[1]]]);
        data.curbFaces.push([...p,...q]);
      }
      a=g1;
    }
  }
  const road=(x,z)=>x>curbW(z)-2.6&&x<curbE(z)+2.6&&z>Z0&&z<Z1;
  data.trees=data.trees.filter(([x,z])=>!road(x,z));data.otherTrees=data.otherTrees.filter(([x,z])=>!road(x,z)&&!(x>-15&&x<-4&&z>30&&z<200));
  // No street trees or curb parking on 13th between Walnut and Grand. 272410944608725, 306239994287799.
  const bare=(x,z)=>x>-72&&x<-6&&z>6&&z<30;
  data.trees=data.trees.filter(([x,z])=>!bare(x,z));data.otherTrees=data.otherTrees.filter(([x,z])=>!bare(x,z));
  data.parking=data.parking.filter(([x,z])=>!road(x,z)&&!bare(x,z));data.barriers=data.barriers.filter(([x,z])=>!road(x,z));
  // Street trees. West side 13th to 14th in 5768334886540136 and 884556215457927,
  // Rally House frontage in 187451279905031, arena plaza rows in 349437766602060.
  for(const z of [36,45,54.5,63,72,80.5,89,98,106.5])data.trees.push([curbW(z)-1.25,z,Math.PI/2-yawAt(z)]);
  for(const z of [186,195.5,205])data.trees.push([curbW(z)-1.25,z,Math.PI/2-yawAt(z)]);
  for(const z of [40,49,58,67,76,85])data.trees.push([curbE(z)+3.1,z,Math.PI/2-yawAt(z)]);
  data.trees.push([13.2,244.5,Math.PI/2]);
}
