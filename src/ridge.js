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

// Let flat biscuits rest on top of a piped bead, including after reload.
export function icingHeight(parts,p){
 let lift=0;
 for(const line of parts||[]){
  if(line.s!==p.s||line.type!=='pipe'||!line.pts)continue;
  let previous=line.pts[0][1];
  for(const [,current] of line.pts){
   if((previous-p.y)*(current-p.y)<=0){lift=Math.max(lift,line.size*.57);break}
   previous=current;
  }
 }
 return lift;
}
