import * as T from 'three';

const {sin,cos,PI,ceil,min,max,exp,abs} = Math;
const V = (x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const palette = new Map();
let texture;

// Fine sugar grains, tiny trapped air bubbles and a softer field of satin patches.
// The green channel drives roughness. Red carries the much finer height field.
function sugar(){
  if(texture)return texture;
  const n=128, pixels=new Uint8Array(4*n*n);
  let seed=81443;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const grains=Float32Array.from({length:n*n},()=>random()-.5);
  const at=(x,y)=>grains[(x&127)+n*(y&127)];
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    let i=4*(x+y*n);
    const fine=at(x,y), patch=(at(x-1,y)+at(x+1,y)+at(x,y+1)+at(x,y-1))*.25;
    const pore=fine<-.483?42:0;
    pixels[i]=136+fine*88+patch*52-pore;
    pixels[i+1]=211+fine*38+patch*42;
    pixels[i+2]=pixels[i+3]=255;
  }
  texture=new T.DataTexture(pixels,n,n);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.magFilter=T.LinearFilter;
  texture.minFilter=T.LinearMipmapLinearFilter;
  texture.generateMipmaps=true;
  texture.needsUpdate=true;
  return texture;
}

export function royalMaterial(c=0xfffaf0){
  if(!palette.has(c)){
    const tex=sugar();
    const m=new T.MeshStandardMaterial({
      color:c,roughness:.565,roughnessMap:tex,bumpMap:tex,
      bumpScale:.00052,metalness:0,envMapIntensity:.91
    });
    m.name='Royal icing';
    palette.set(c,m);
  }
  return palette.get(c);
}

// A small moving average represents the radius of the nozzle rather than
// smoothing a whole gesture. Preserve exact endpoints at each contact edge.
function centreline(points,n,r,span){
  const c=new T.CatmullRomCurve3(points,false,'centripetal');
  c.arcLengthDivisions=min(2600,max(24,n*2,points.length*4));
  let a=c.getSpacedPoints(n);
  const passes=min(4,max(1,Math.round((r*n/span)**2*.36)));
  for(let k=0;k<passes;k++){
    const b=[a[0]];
    for(let i=1;i<n;i++)b.push(V().copy(a[i]).multiplyScalar(.5)
      .addScaledVector(a[i-1],.25).addScaledVector(a[i+1],.25));
    b.push(a[n]); a=b;
  }
  return a;
}

export function icingTube(pts,r,steps=0){
  r=max(.0001,r);
  const knots=[];
  for(const p of pts){
    const q=V(...p);
    if(!knots.length||knots.at(-1).distanceToSquared(q)>r*r*.0001)knots.push(q);
  }
  if(knots.length<2){
    const p=knots[0]||V();
    return new T.SphereGeometry(r,14,10).translate(p.x,p.y,p.z);
  }

  const pos=[],uv=[],tri=[],seams=[];
  const sides=r<.029?12:16, stride=sides+1;
  const first=knots[0];
  const phase=first.x*14.75+first.y*7.9+first.z*3.1+r*431;
  let length=0;
  const runs=[{start:0,length:0}];
  let prev;
  // A retrace is two superposed strands. Splitting a cusp prevents a flipped
  // cross section and a pinched black seam in a quickly drawn zigzag.
  for(let i=1;i<knots.length;i++){
    const d=V().subVectors(knots[i],knots[i-1]),l=d.length();
    d.multiplyScalar(1/l);
    if(prev&&prev.dot(d)<-.55)runs.push({start:i-1,length:0});
    runs.at(-1).length+=l;
    prev=d;length+=l;
  }

  for(let b=0;b<runs.length;b++){
    const segment=runs[b], span=segment.length;
    const points=knots.slice(segment.start,b+1<runs.length?runs[b+1].start+1:knots.length);
    const n=min(980,max(3,ceil(span/(r*1.1)),steps?ceil(steps*span/length):points.length*3));
    const a=centreline(points,n,r,span);
    const t=[],distance=[0];
    for(let i=0;i<=n;i++){
      const tangent=V().subVectors(a[min(n,i+1)],a[max(0,i-1)]);
      if(tangent.lengthSq()<1e-16)tangent.copy(t.at(-1)||V(1,0,0));
      t.push(tangent.normalize());
      if(i)distance.push(distance[i-1]+a[i].distanceTo(a[i-1]));
    }
    const full=distance[n];
    const axis=abs(t[0].z)<.945?V(0,0,1):V(0,1,0);
    const U=axis.addScaledVector(t[0],-axis.dot(t[0])).normalize();
    const B=V(),turn=new T.Quaternion(),offset=V(),bend=V(),centre=V();
    let last=-1;

    function ring(i,profile=1,advance=0){
      const q=distance[i]/r,k=phase+q;
      const tail=max(0,advance);
      // A bead at first contact, then a soft waist as pressure is released.
      const pressure=1+.048*sin(k*.617)+.034*sin(k*1.175+.4)
        +.022*sin(phase*3+q*.244)+.076*exp(-q*q*.32)
        -.058*exp(-.87*((full-distance[i])/r-1.1)**2);
      const twist=.39*phase+.118*sin(k*.26)+.028*q;
      const nozzle=(.034+.013*sin(k*.382))*profile;
      const rad=pressure*r*profile;
      B.crossVectors(t[i],U).normalize();
      centre.copy(a[i]).addScaledVector(t[i],advance*r)
        .addScaledVector(U,r*(.031*sin(k*.43)+tail*tail*.155))
        .addScaledVector(B,r*(.041*sin(k*.36)+.023*sin(k*.94)));
      if(i>0&&i<n){
        bend.subVectors(t[i+1],t[i-1]).multiplyScalar(r/max(1e-8,distance[i+1]-distance[i-1]));
      }else bend.set(0,0,0);
      const start=pos.length/3;
      for(let j=0;j<=sides;j++){
        const angle=(j%sides)*2*PI/sides;
        const x=cos(angle),y=sin(angle),v=angle+twist;
        const flutes=1+nozzle*cos((sides===16?5:4)*v)
          +.024*sin(3*v+k*.12)+.012*cos(2*v-k*.12);
        // Slightly flatten one side. Limit only the inner radius at a bend.
        offset.copy(U).multiplyScalar(x*(.925+.034*x)).addScaledVector(B,y*1.035);
        const inside=offset.dot(bend);
        const gain=rad*flutes/max(1,inside*1.38);
        offset.multiplyScalar(gain).add(centre);
        pos.push(offset.x,offset.y,offset.z);
        uv.push((distance[i]+advance*r)/.395,j/sides);
        if(last!==-1&&j){
          const p=last+j-1,z=start+j-1;
          tri.push(p,p+1,z,p+1,z+1,z);
        }
      }
      seams.push(start);last=start;
    }
    function cap(i,advance){
      const apex=pos.length/3;
      const k=phase+distance[i]/r;
      const p=a[i].clone().addScaledVector(t[i],advance*r)
        .addScaledVector(U,r*(.031*sin(k*.43)+max(0,advance)**2*.155))
        .addScaledVector(B,r*(.041*sin(k*.36)+.023*sin(k*.94)));
      pos.push(p.x,p.y,p.z);
      uv.push((distance[i]+advance*r)/.395,.5);
      for(let j=0;j<sides;j++){
        if(i===0)tri.push(apex,last+j+1,last+j);
        else tri.push(apex,last+j,last+j+1);
      }
    }

    ring(0,.35,-.84);cap(0,-.90);
    ring(0,.68,-.68);ring(0,.91,-.39);ring(0);
    for(let i=1;i<=n;i++){
      turn.setFromUnitVectors(t[i-1],t[i]);
      U.applyQuaternion(turn);
      U.addScaledVector(t[i],-U.dot(t[i])).normalize();
      ring(i);
    }
    ring(n,.912,.39);ring(n,.668,.77);ring(n,.331,1.05);cap(n,1.24);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(tri);
  geo.computeVertexNormals();
  // UV wrap is split. Restore shading continuity across the duplicate vertices.
  const norm=geo.attributes.normal, avg=V(),end=V();
  for(const i of seams){
    avg.fromBufferAttribute(norm,i).add(end.fromBufferAttribute(norm,i+sides)).normalize();
    norm.setXYZ(i,avg.x,avg.y,avg.z);norm.setXYZ(i+sides,avg.x,avg.y,avg.z);
  }
  return geo;
}
