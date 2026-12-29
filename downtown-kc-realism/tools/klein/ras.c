// triangle rasteriser: nearest depth, triangle id. gcc -O3 -march=native -shared -fPIC
#include <math.h>
float ras_near=-1e30f; // nothing nearer than this is drawn
void ras(const float*p,int nt,int W,int H,float*zb,int*id){ // p: nt*3*(x,y,z) screen pixels, z: smaller is nearer
 for(int t=0;t<nt;t++){const float*a=p+t*9,*b=a+3,*c=a+6;if(!(isfinite(a[0])&&isfinite(b[0])&&isfinite(c[0])))continue;
  float d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(fabsf(d)<1e-7f)continue;
  int x0=fmaxf(0,floorf(fminf(a[0],fminf(b[0],c[0])))),x1=fminf(W-1,ceilf(fmaxf(a[0],fmaxf(b[0],c[0])))),y0=fmaxf(0,floorf(fminf(a[1],fminf(b[1],c[1])))),y1=fminf(H-1,ceilf(fmaxf(a[1],fmaxf(b[1],c[1]))));
  for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){float X=x+.5f,Y=y+.5f,u=((b[1]-c[1])*(X-c[0])+(c[0]-b[0])*(Y-c[1]))/d,v=((c[1]-a[1])*(X-c[0])+(a[0]-c[0])*(Y-c[1]))/d,w=1-u-v;
   if(u<-1e-4f||v<-1e-4f||w<-1e-4f)continue;float z=u*a[2]+v*b[2]+w*c[2];int i=y*W+x;if(z<zb[i]&&z>=ras_near){zb[i]=z;id[i]=t;}}}}
