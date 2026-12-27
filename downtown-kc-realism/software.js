// Reduced-resolution, depth-buffered fallback for browsers without WebGL2.
import * as T from './vendor/three.module.js';
const pack=(r,g,b)=>(255<<24)|(b<<16)|(g<<8)|r;
export class SoftwareView {
  constructor(canvas){
    this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:false});
    this.shadowMap={};this.cache=new Map();this.images=new WeakMap();this.instances=new WeakMap();
  }
  setPixelRatio(){}
  setSize(w,h){
    const scale=Math.min(1,640/Math.max(w,h));
    this.w=this.canvas.width=Math.max(1,Math.round(w*scale));
    this.h=this.canvas.height=Math.max(1,Math.round(h*scale));
    this.image=this.ctx.createImageData(this.w,this.h);
    this.rgba=new Uint32Array(this.image.data.buffer);this.depth=new Float32Array(this.w*this.h);
  }
  indices(geometry){
    if(!geometry.index)geometry.setIndex(Array.from({length:geometry.attributes.position.count},(_,i)=>i));
    return geometry.index.array;
  }
  prepare(mesh){
    const geom=mesh.geometry,pos=geom.attributes.position,idx=this.indices(geom);
    const faces=[],points=new Float32Array(pos.count*3);
    const v=i=>new T.Vector3().fromBufferAttribute(pos,i);
    const sun=new T.Vector3(-.425,.80,.425).normalize(),base=mesh.material.color;
    for(let k=0;k<idx.length;k+=3){
      const a=v(idx[k]),b=v(idx[k+1]),c=v(idx[k+2]);
      const normal=b.clone().sub(a).cross(c.clone().sub(a)).normalize();
      const light=.48+.22*Math.max(0,normal.y)+.6*Math.max(0,sun.dot(normal));
      const color=base.clone().multiplyScalar(light).convertLinearToSRGB();
      const rgb=[color.r,color.g,color.b].map(x=>Math.min(255,Math.round(255*x)));
      faces.push([idx[k]*3,idx[k+1]*3,idx[k+2]*3,pack(...rgb),pack(...rgb.map(x=>Math.round(x*.74))),Math.max(a.y,b.y,c.y)<.23]);
    }
    let map=mesh.material.map && this.images.get(mesh.material.map.image);
    const img=mesh.material.map?.image;
    if(!map && img?.width && img.height && !mesh.material.map.isCompressedTexture &&
       ((img instanceof HTMLImageElement && img.complete && img.naturalWidth) ||
        img instanceof HTMLCanvasElement ||
        (typeof ImageBitmap!=='undefined' && img instanceof ImageBitmap) ||
        (typeof OffscreenCanvas!=='undefined' && img instanceof OffscreenCanvas))){
      const c=document.createElement('canvas');c.width=img.width;c.height=img.height;
      const ctx=c.getContext('2d');ctx.drawImage(img,0,0);
      map={w:c.width,h:c.height,bytes:ctx.getImageData(0,0,c.width,c.height).data};this.images.set(img,map);
    }
    const batch={pos,faces,points,uv:geom.attributes.uv,map};this.cache.set(mesh.userData.batchSource||mesh,batch);return batch;
  }
  bake(meshes){
    const mask=document.createElement('canvas');mask.width=1340;mask.height=2592;
    const ctx=mask.getContext('2d');ctx.fillStyle='#fff';
    for(const mesh of meshes){
      if(!mesh.castShadow||mesh.isSkinnedMesh||mesh.isInstancedMesh)continue;
      const geo=mesh.geometry,p=geo.attributes.position,idx=this.indices(geo);
      ctx.beginPath();
      for(let k=0;k<idx.length;k+=3){
        for(let j=0;j<3;j++){const i=idx[k+j],h=p.getY(i),x=(p.getX(i)+.425/.80*h+420)*2,z=(p.getZ(i)-.425/.80*h+754)*2;
          if(!j)ctx.moveTo(x,z);else ctx.lineTo(x,z);}
        ctx.closePath();
      }ctx.fill('nonzero');
    }
    this.mask=ctx.getImageData(0,0,1340,2592).data;
  }
  render(scene,camera){
    scene.updateMatrixWorld(true);camera.updateMatrixWorld();
    const ordinary=[],meshes=[];
    scene.traverseVisible(o=>{
      if(!o.isMesh||o.material.isShaderMaterial)return;
      if(!o.isInstancedMesh){ordinary.push(o);meshes.push(o);return;}
      if(!o.boundingSphere)o.computeBoundingSphere();
      if(o.boundingSphere.clone().applyMatrix4(o.matrixWorld).distanceToPoint(camera.position)>65)return;
      let copies=this.instances.get(o);
      if(!copies||o.userData.dynamicStreetInteriors && copies.version!==o.instanceMatrix.version){
        copies=[];for(let i=0;i<o.count;i++){
          const child=new T.Mesh(o.geometry,o.material);child.userData.batchSource=o;child.userData.slot=i;if(o.userData.streetTint){const color=new T.Color();o.getColorAt(i,color);child.userData.streetTint=color.convertLinearToSRGB();}o.getMatrixAt(i,child.matrixWorld);
          child.matrixWorld.premultiply(o.matrixWorld);copies.push(child);
        }
        copies.version=o.instanceMatrix.version;this.instances.set(o,copies);
      }
      for(const copy of copies){
        const v=copy.matrixWorld.elements;
        if(Math.hypot(v[12]-camera.position.x,v[14]-camera.position.z)<65)meshes.push(copy);
      }
    });
    meshes.sort((a,b)=>Number(a.material.transparent)-Number(b.material.transparent));
    if(!this.mask)this.bake(ordinary);
    const {w,h,rgba,depth}=this, f=h/(2*Math.tan(camera.fov*Math.PI/360));depth.fill(0);
    for(let y=0;y<h;y++){
      const t=Math.min(1,Math.max(0,y/h+.18));rgba.fill(pack(104+Math.round(107*t),170+Math.round(56*t),213+Math.round(18*t)),y*w,(y+1)*w);
    }
    const cm=camera.matrixWorld.elements, cp=camera.position;
    for(const mesh of meshes){
      if(!mesh.visible)continue;
      const {pos,faces,points:p,uv,map}=this.cache.get(mesh.userData.batchSource||mesh)||this.prepare(mesh);
      const m=new T.Matrix4().multiplyMatrices(camera.matrixWorldInverse,mesh.matrixWorld).elements;
      const vertex=new T.Vector3();
      for(let i=0;i<pos.count;i++){
        if(mesh.isSkinnedMesh)mesh.getVertexPosition(i,vertex);else vertex.fromBufferAttribute(pos,i);
        const {x:a,y:b,z:c}=vertex,k=i*3;
        p[k]=m[0]*a+m[4]*b+m[8]*c+m[12];p[k+1]=m[1]*a+m[5]*b+m[9]*c+m[13];p[k+2]=-(m[2]*a+m[6]*b+m[10]*c+m[14]);
      }
      for(const [i,j,k,color,shadow,ground] of faces){
        if(p[i+2]<.07&&p[j+2]<.07&&p[k+2]<.07)continue;
        if(p[i+2]>0&&p[j+2]>0&&p[k+2]>0){
          const a=w/(2*f),b=h/(2*f);
          if((p[i]>a*p[i+2]&&p[j]>a*p[j+2]&&p[k]>a*p[k+2])||
             (p[i]<-a*p[i+2]&&p[j]<-a*p[j+2]&&p[k]<-a*p[k+2])||
             (p[i+1]>b*p[i+2]&&p[j+1]>b*p[j+2]&&p[k+1]>b*p[k+2])||
             (p[i+1]<-b*p[i+2]&&p[j+1]<-b*p[j+2]&&p[k+1]<-b*p[k+2]))continue;
        }
        let poly=[i,j,k].map(o=>[p[o],p[o+1],p[o+2],uv?.getX(o/3)||0,uv?.getY(o/3)||0]);
        const rect=mesh.geometry.attributes.labelRect;
        if(rect){const slot=mesh.userData.slot;for(const v of poly){v[3]=rect.getX(slot)+v[3]*rect.getZ(slot);v[4]=1-rect.getY(slot)-v[4]*rect.getW(slot);}}
        if(poly.some(v=>v[2]<.07)){
          const out=[];for(let q=0;q<3;q++){const a=poly[q],b=poly[(q+1)%3];if(a[2]>=.07)out.push(a);
            if((a[2]>=.07)!==(b[2]>=.07)){const t=(.07-a[2])/(b[2]-a[2]);out.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),.07,a[3]+t*(b[3]-a[3]),a[4]+t*(b[4]-a[4])]);}}
          poly=out;
        }
        const screen=poly.map(([x,y,z,u,v])=>[w*.5+f*x/z,h*.5-f*y/z,1/z,u/z,v/z]);
        for(let q=2;q<screen.length;q++){
          const [ax,ay,az]=screen[0],[bx,by,bz]=screen[q-1],[cx,cy,cz]=screen[q];
          const lowX=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),highX=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)-.5));
          const lowY=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),highY=Math.min(h-1,Math.floor(Math.max(ay,by,cy)-.5));
          if(lowX>highX||lowY>highY)continue;
          const den=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(den)<1e-7)continue;
          const dx=(by-cy)/den,dy=(cy-ay)/den;
          for(let y=lowY;y<=highY;y++){
            const py=y+.5,wy=(h*.5-py)/f;
            let u=((by-cy)*(lowX+.5-cx)+(cx-bx)*(py-cy))/den,v=((cy-ay)*(lowX+.5-cx)+(ax-cx)*(py-cy))/den;
            for(let x=lowX;x<=highX;x++,u+=dx,v+=dy){
              if(u<-.000001||v<-.000001||u+v>1.000001)continue;
              const iz=cz+u*(az-cz)+v*(bz-cz),n=y*w+x;if(iz<=depth[n])continue;
              let col=color,alpha=mesh.material.opacity;
              if(ground){
                const wx=(x+.5-w*.5)/f;
                const sx=Math.floor((cp.x+(cm[0]*wx+cm[4]*wy-cm[8])/iz+420)*2);
                const sz=Math.floor((cp.z+(cm[2]*wx+cm[6]*wy-cm[10])/iz+754)*2);
                if(sx>=0&&sx<1340&&sz>=0&&sz<2592&&this.mask[(sz*1340+sx)*4+3]>100)col=shadow;
              }
              if(map){
                const A=screen[0],B=screen[q-1],C=screen[q],k1=1-u-v;
                const tu=(A[3]*u+B[3]*v+C[3]*k1)/iz,tv=(A[4]*u+B[4]*v+C[4]*k1)/iz;
                const off=(Math.floor((tv-Math.floor(tv))*map.h)*map.w+Math.floor((tu-Math.floor(tu))*map.w))*4;
                alpha*=map.bytes[off+3]/255;if(alpha<mesh.material.alphaTest)continue;
                const glow=mesh.material.emissiveMap ? mesh.material.emissiveIntensity : 0;
                const light=Math.min(1.5,(col&255)/255+glow),b=map.bytes;
                col=pack(Math.min(255,Math.round(b[off]*light)),Math.min(255,Math.round(b[off+1]*light)),Math.min(255,Math.round(b[off+2]*light)));
              }
              const tint=mesh.userData.streetTint;
              if(tint)col=pack(Math.round((col&255)*tint.r),Math.round(((col>>8)&255)*tint.g),Math.round(((col>>16)&255)*tint.b));
              if(mesh.material.transparent){
                const a=alpha,b=1-a,old=rgba[n];
                col=pack(Math.round((col&255)*a+(old&255)*b),Math.round(((col>>8)&255)*a+((old>>8)&255)*b),Math.round(((col>>16)&255)*a+((old>>16)&255)*b));
              }if(mesh.material.depthWrite)depth[n]=iz;rgba[n]=col;
            }
          }
        }
      }
    }
    this.ctx.putImageData(this.image,0,0);
  }
}
