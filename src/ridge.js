import {Vector3,Matrix4,Quaternion} from 'three';
import {tent} from './freestyle.js';

const up=new Vector3(0,1,0);
function strip(origin,y,height,active){
 const x=y.clone().cross(up);
 return {origin,x,y,z:up,width:.14,height,ridge:true,active,
  rot:new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,y,up))};
}

// The two top edges can be slightly separated by the bevel of the biscuits.
// Use only the shared span and keep the mounting plane level above both edges.
export function ridges(ds){
 const {faces,c}=ds;
 if(!ds.free){
  const level=ds.Y+(c.icing?.305:c.base?.241:.164*ds.C+.036*ds.S);
  faces.roofPeak=strip(new Vector3(0,level,ds.Z),new Vector3(0,0,-1),2*ds.Z,c.walls&&c.roof);
  return;
 }
 const roofs=c.blocks.filter(b=>b.t==='roof'&&!tent(b)).sort((a,b)=>a.id-b.id);
 const edges=roofs.map(b=>{
  const f=faces['f'+b.id];
  return {b,dir:f.x,mid:f.origin.clone().addScaledVector(f.y,b.h)};
 });
 for(const {b,dir,mid} of edges){
  let best=Infinity;
  // Retain a stable anchor for existing decoration when its partner moves.
  let face=strip(mid.clone().addScaledVector(dir,-b.w/2),dir,b.w,false);
  for(const other of edges){
   if(b.pitch<2||other.b.pitch<2||dir.dot(other.dir)>-.998)continue;
   const delta=other.mid.clone().sub(mid),shift=delta.dot(dir);
   delta.addScaledVector(dir,-shift);
   const distance=delta.length();
   if(distance>.36||Math.abs(delta.y)>.115||distance>=best)continue;
   const lo=Math.max(-b.w/2,shift-other.b.w/2),hi=Math.min(b.w/2,shift+other.b.w/2);
   if(hi-lo<.15)continue;
   const origin=mid.clone().addScaledVector(dir,lo).addScaledVector(delta,.5);
   origin.y=Math.max(mid.y,other.mid.y);
   for(const [a,mate] of [[b,other.b],[other.b,b]]){
    if(a.joints?.some(j=>j.id===mate.id))origin.y=Math.max(origin.y,mid.y+(a.glueWidth||22)/200);
   }
   face=strip(origin,dir,hi-lo,b.id<other.b.id);
   best=distance;
  }
  faces['r'+b.id]=face;
 }
}

// Distances are measured on the biscuit, including the two height scales
// of template gables. Interpolate between samples even on a fast stroke.
export function nearestIcing(line,p,face){
 const w=face.width,h=face.height;
 const height=y=>y>1&&face.peakHeight?h+(y-1)*face.peakHeight:y*h;
 let d2=Infinity,best;
 const px=p.x*w,py=height(p.y);
 let [x,y]=line.pts[0];
 for(const [u,v] of line.pts){
  const ax=x*w,ay=height(y),dx=u*w-ax,dy=height(v)-ay;
  const t=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy||1)));
  const dist=(ax+t*dx-px)**2+(ay+t*dy-py)**2;
  if(dist<d2){
   d2=dist;best={s:line.s,x:x+(u-x)*t,y:y+(v-y)*t};
  }
  x=u;y=v;
 }
 return {hit:best,distance:Math.sqrt(d2)};
}
export function icingHeight(parts,p,face={width:1,height:1}){
 let lift=0;
 for(const line of parts||[]){
  if(line.s!==p.s||!line.pts)continue;
  const {distance}=nearestIcing(line,{x:0,...p},face);
  const r=line.size*(line.type==='sprinkles'?.25:.5);
  if(distance<=r+.002)lift=Math.max(lift,line.size*.18+Math.sqrt(Math.max(0,r*r-distance*distance))-.003);
 }
 return lift;
}
