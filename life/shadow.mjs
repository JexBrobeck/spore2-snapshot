// Project actual mesh triangles onto a flat receiver in local coordinates.
// Two soft masks separate near-ground contact from the broad sun shadow.
// Rasterization is done once per growth snapshot, outside the render loop.
function blur(a,tmp,n,r){
  const scale=1/(r+r+1);
  // A pass transposes the result, so both passes have contiguous input.
  for(let pass=0;pass<2;pass++){
    const src=pass?tmp:a,dst=pass?a:tmp;
    for(let y=0;y<n;y++){
      const row=y*n;
      let s=0;
      for(let x=0;x<r;x++)s+=src[row+x];
      for(let x=0;x<n;x++){
        if(x+r<n)s+=src[row+x+r];
        if(x>r)s-=src[row+x-r-1];
        dst[x*n+y]=s*scale;
      }
    }
  }
}

function raster(out,mesh,n,span,contact){
  const {position,index,bounds}=mesh;
  const scale=n/span,floor=bounds.low[1];
  const p=new Float32Array(position.length);
  for(let i=0;i<position.length;i+=3){
    const h=Math.max(0,position[i+1]-floor);
    p[i]=n*.5-.5+(position[i]+(contact?0:h*.55))*scale;
    p[i+1]=n*.5-.5+(position[i+2]-(contact?0:h*.48))*scale;
    p[i+2]=contact?Math.exp(-h*.34):1/(1+.041*h);
  }
  for(let t=0;t<index.length;t+=3){
    const a=index[t]*3,b=index[t+1]*3,c=index[t+2]*3;
    const x=p[a],y=p[a+1],u=p[b]-x,v=p[b+1]-y,w=p[c]-x,q=p[c+1]-y;
    const det=u*q-v*w;
    if(Math.abs(det)<1e-7)continue;
    const l=Math.max(0,Math.ceil(Math.min(x,p[b],p[c])));
    const r=Math.min(n-1,Math.floor(Math.max(x,p[b],p[c])));
    const top=Math.max(0,Math.ceil(Math.min(y,p[b+1],p[c+1])));
    const bottom=Math.min(n-1,Math.floor(Math.max(y,p[b+1],p[c+1])));
    for(let j=top;j<=bottom;j++){
      for(let i=l;i<=r;i++){
        const s=((i-x)*q-(j-y)*w)/det,k=((j-y)*u-(i-x)*v)/det;
        if(s<-.0001||k<-.0001||s+k>1.0001)continue;
        const alpha=(1-s-k)*p[a+2]+s*p[b+2]+k*p[c+2];
        const f=j*n+i;
        if(alpha>out[f])out[f]=alpha;
      }
    }
  }
}

export function shadowMap(mesh,n=256){
  if(![128,256].includes(n))throw RangeError('shadow resolution');
  const {low:l,high:h}=mesh.bounds;
  const span=2*Math.ceil(7+Math.max(-l[0],h[0]+.55*(h[1]-l[1]),-l[2]+.48*(h[1]-l[1]),h[2]));
  const tmp=new Float32Array(n*n),a=new Float32Array(n*n),b=new Float32Array(n*n);
  raster(a,mesh,n,span,false);
  raster(b,mesh,n,span,true);
  const contact=Math.max(1,Math.round(.33*n/span)),soft=Math.max(1,Math.round(1.22*n/span));
  blur(a,tmp,n,soft);blur(a,tmp,n,soft);
  blur(b,tmp,n,contact);blur(b,tmp,n,contact);
  const data=new Uint8Array(n*n);
  for(let i=0;i<data.length;i++)data[i]=Math.round(255*Math.min(.86,a[i]*.37+b[i]*.52));
  return {data,n,span};
}
