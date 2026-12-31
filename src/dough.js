import * as THREE from 'three';

const {abs, atan2, cos, sin, hypot, min, max, PI} = Math;
const clamp = (x, a, b) => min(b,max(a,x));


// Biscuit local coordinates: +Z glazed side, -Z underside. Shapes share the
// same silhouette on the two faces, with a plump, gently toasted rolled edge.
export function bakedPanel(w,h,rise,thick,seed=1,opening=false,apex=0,outline=null) {
  const H=h+rise, W=w*.5, S=min(w,H), a=(Number(seed)||0)*.875;
  const radius=min(.075,thick*.455,S*.07,h>0&&rise>0?h*.40:1);
  const lip=radius*.81;
  const points=[[-W,0]];
  if(opening) {
    const d=min(.402,w*.153,H*.187);
    const top=min(1.34,H*.55,h+rise*.57,w*.74);
    const v=max(d*.65,top-d);
    points.push([-d,0]);
    for(let i=0;i<=22;i++){
      const angle=PI*(1-i/22);
      points.push([d*cos(angle),v+d*sin(angle)]);
    }
    points.push([d,0]);
  }
  points.push([W,0]);
  if(h>0) points.push([W,h]);
  if(rise>0) points.push([apex,H]);
  if(h>0) points.push([-W,h]);

  if(outline)points.splice(0,points.length,...outline);
  // Round each corner using circular tangencies to maintain the correct
  // normals even at the sharp tip of a triangular biscuit.
  const path=[];
  const edges=points.map(([x,y],i)=>{
    const [bx,by]=points[(i+1)%points.length];
    const l=hypot(bx-x,by-y);
    return {x:(bx-x)/l,y:(by-y)/l,l};
  });
  const corners=points.map(([x,y],i)=>{
    const A=edges[(i+points.length-1)%points.length],B=edges[i];
    const turn=atan2(A.x*B.y-A.y*B.x,A.x*B.x+A.y*B.y);
    const q=Math.tan(turn*.5);
    const bevel=min(abs(q)*radius*1.39,min(A.l,B.l)*.42);
    const r=abs(q)<1e-6?1:bevel/q;
    const ax=x-A.x*bevel,ay=y-A.y*bevel,bx=x+B.x*bevel,by=y+B.y*bevel;
    return {ax,ay,bx,by,cx:ax-A.y*r,cy:ay+A.x*r,angle:atan2(-A.x,A.y),turn,r};
  });
  const ds=max(.08,(2*w+2*H)/154);
  for(let i=0;i<points.length;i++){
    const c=corners[i],n=corners[(i+1)%points.length],e=edges[i];
    const steps=max(1,Math.ceil(abs(c.turn)*3.3));
    for(let j=0;j<steps;j++){
      const t=c.angle+c.turn*j/steps,nx=cos(t),ny=sin(t);
      path.push([c.cx+nx*c.r,c.cy+ny*c.r,nx,ny]);
    }
    const m=Math.ceil(hypot(n.ax-c.bx,n.ay-c.by)/ds);
    for(let j=0;j<m;j++)path.push([c.bx+(n.ax-c.bx)*j/m,c.by+(n.ay-c.by)*j/m,e.y,-e.x]);
  }
  const position=[],color=[],uv=[],faces=[];
  const varying=(x,y)=>.44*sin(x*5.5+y*3.1+a)+.31*cos(x*8.15-y*9.3+a*5)+.19*sin(18.9*x+23*y+a*6.8)+.06*cos(46*x-31*y+a);
  const strength=min(1,thick/.11,S/.56);
  function vertex(x,y,z,c) {
    const id=position.length/3;
    position.push(x,y,z);
    color.push(c, c*(.84+.16*c), c*(.78+.22*c));
    uv.push(.04+.92*clamp((x-min(-W,apex))/(max(W,apex)-min(-W,apex)),0,1),.04+.92*clamp(y/H,0,1));
    return id;
  }
  const profile=[
    [lip,-thick,.78],[lip*.55,-thick*.967,.68],
    [lip*.23,-thick*.885,.57],[lip*.055,-thick*.776,.55],
    [0,-thick*.61,.62],[0,-thick*.455,.68],
    [lip*.055,-thick*.292,.73],[lip*.19,-thick*.16,.79],
    [lip*.43,-thick*.068,.84],[lip*.69,-thick*.017,.87],
    [lip,.001*strength,.91]
  ];
  const N=path.length;
  for(let row=0;row<profile.length;row++) {
    const [inset,z,c]=profile[row];
    for(let j=0;j<N;j++){
      const [x,y,nx,ny]=path[j];
      const f=varying(x,y),g=varying(x*1.57-13.2,y*1.57+3.75);
      const n=(f*.009+g*.003)*strength-inset;
      vertex(x+nx*n,y+ny*n,z+strength*(g*.004+f*.004),c*.72+f*.09+g*.05);
      if(row) {
        const u=(row-1)*N+j,v=(row-1)*N+(j+1)%N;
        faces.push(u,v,u+N,v,v+N,u+N);
      }
    }
  }
  const front=(profile.length-1)*N;
  const contour=Array.from({length:N},(_,j)=>new THREE.Vector2(position[3*j],position[3*j+1]));
  const area=w*(h+rise*.5);
  const pitch=max(.07,Math.sqrt(area/1150));
  const triangles=tessellate(contour,pitch);
  const frontIds=[],backIds=[];
  for(let i=0;i<contour.length;i++){
    if(i<N){frontIds.push(front+i);backIds.push(i);continue}
    const {x,y}=contour[i];
    let d=Infinity;
    for(let j=0;j<N;j++)d=min(d,contour[i].distanceToSquared(contour[j]));
    const fraction=clamp(Math.sqrt(d)/max(.08,min(.36,S*.25)),0,1);
    const baked=fraction*(2-fraction);
    const f=varying(x,y),g=varying(x*1.57-13.2,y*1.57+3.75);
    const z=strength*(.001+baked*(.013+.004*cos(x*3-y*2+a))+g*.005+f*.005);
    const c=.62+.385*baked+f*.059+g*.036;
    frontIds.push(vertex(x,y,z,c));
    backIds.push(vertex(x,y,-thick+strength*(g*.004+f*.004)-.003*baked,c*.91));
  }
  for(const [i,j,k] of triangles){
    faces.push(backIds[k],backIds[j],backIds[i],frontIds[i],frontIds[j],frontIds[k]);
  }
  // The perimeter is unwrapped onto a band in the middle of the photograph.
  // Share the normals across that UV seam, so icing catches the rounded bevel.
  const source=new THREE.BufferGeometry();
  source.setAttribute('position',new THREE.Float32BufferAttribute(position,3));
  source.setIndex(faces);source.computeVertexNormals();
  const normals=Array.from(source.attributes.normal.array);
  let length=0;
  const uSide=[];
  const phase=.16+Math.abs(sin(a))*.22;
  for(let j=0;j<N;j++){
    if(j)length+=hypot(path[j][0]-path[j-1][0],path[j][1]-path[j-1][1]);
    const q=(length/2.42+phase)%2;
    uSide.push(.1+.8*min(q,2-q));
  }
  for(let row=1;row<=8;row++){
    const v=.45+profile[row][1]*.365;
    for(let j=0;j<N;j++){
      const i=row*N+j;
      uv[2*i]=uSide[j];uv[2*i+1]=v;
    }
  }
  // The perimeter strip ends where the face UVs begin. Reindex its first
  // and last loop only; normals were computed before the split.
  for(const row of [1,8]){
    const offset=position.length/3;
    for(let j=0;j<N;j++){
      const start=(row*N+j)*3;
      const [x,y,z]=position.slice(start,start+3);
      position.push(x,y,z);
      color.push(...color.slice(start,start+3));
      normals.push(...normals.slice(start,start+3));
      uv.push(.04+.92*clamp((x-min(-W,apex))/(max(W,apex)-min(-W,apex)),0,1),.04+.92*clamp(y/H,0,1));
    }
    const start=(row===1?0:8)*6*N;
    for(let j=start;j<start+6*N;j++){
      const index=faces[j]-row*N;
      if(index>=0&&index<N)faces[j]=offset+index;
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(position,3));
  geo.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(color,3));
  geo.setIndex(faces);
  return geo;
}

// Triangulate the front without spanning the notch of the door. Start with a
// constrained ear clipping and insert staggered rows of dough samples. Legal
// flips are restricted to paired interior edges; the silhouette stays intact.
function tessellate(contour,pitch) {
  const N=contour.length;
  const P=contour;
  const F=THREE.ShapeUtils.triangulateShape(P,[]);
  const M=new Map(), work=[];
  const id=(i,j)=>i*65536+j;
  const put=(k,i,j,l)=>{
    F[k]=[i,j,l]; M.set(id(i,j),k); M.set(id(j,l),k); M.set(id(l,i),k);
    work.push(id(i,j),id(j,l),id(l,i));
  };
  const det=(i,j,k)=>(j.x-i.x)*(k.y-i.y)-(j.y-i.y)*(k.x-i.x);
  const third=(tri,i,j)=>tri[0]!==i&&tri[0]!==j?tri[0]:tri[1]!==i&&tri[1]!==j?tri[1]:tri[2];
  const cosine=(a,b,c)=> (a.x-c.x)*(b.x-c.x)+(a.y-c.y)*(b.y-c.y);
  function relax(){
    let limit=16*work.length+32;
    while(work.length&&limit-->0) {
      const key=work.pop(),i=key>>16,j=key&65535,rev=id(j,i);
      const a=M.get(key),b=M.get(rev);
      if(a===undefined||b===undefined)continue;
      const k=third(F[a],i,j),l=third(F[b],i,j);
      const I=P[i],J=P[j],K=P[k],L=P[l];
      if(det(I,L,K)<1e-10||det(J,K,L)<1e-10)continue;
      if(cosine(I,J,K)*det(J,I,L)+cosine(I,J,L)*det(I,J,K)>=-1e-11)continue;
      M.delete(key);M.delete(rev);put(a,i,l,k);put(b,j,k,l);
    }
    work.length=0;
  }
  for(let i=0;i<F.length;i++)put(i,...F[i]);
  relax();
  const maxY=Math.max(...P.map(v=>v.y));
  const minY=Math.min(...P.map(v=>v.y));
  for(let row=0,y=minY+pitch*.68;y<maxY-pitch*.44;y+=pitch*.866,row++){
    const hits=[];
    for(let i=0;i<N;i++){
      const a=P[i],b=P[(i+1)%N];
      if((a.y>y)!==(b.y>y))hits.push(a.x+(b.x-a.x)*(y-a.y)/(b.y-a.y));
    }
    hits.sort((a,b)=>a-b);
    for(let s=0;s<hits.length;s+=2){
      const start=hits[s],end=hits[s+1],step=(end-start)/Math.round((end-start)/pitch);
      for(let x=start+step*(row%2?.69:1.04);x<end-pitch*.51;x+=step) {
        const d=new THREE.Vector2(x,y);
        let nearest=Infinity;
        for(let i=0;i<N;i++)nearest=min(nearest,P[i].distanceToSquared(d));
        if(nearest<pitch*pitch*.28)continue;
        // Recent triangles in this row are most likely to contain the sample.
        for(let f=F.length-1;f>=0;f--) {
          const [i,j,k]=F[f];
          if(det(P[i],P[j],d)<1e-9||det(P[j],P[k],d)<1e-9||det(P[k],P[i],d)<1e-9)continue;
          const l=P.push(d)-1;
          put(f,i,j,l);put(F.length,j,k,l);put(F.length,k,i,l);relax();break;
        }
      }
    }
  }
  return F;
}
