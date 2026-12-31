import {Matrix4,Quaternion} from 'three';

// Walk the outline counterclockwise. Each narrow cut side has its own
// coordinates across the thickness (x) and along the biscuit edge (y).
export function addEdges(faces,key,w,h,rise,thick,tip=0,door=false){
 const f=faces[key],a=w/2;
 const path=[[-a,0],[a,0]];
 if(h)path.push([a,h]);
 if(rise||door)path.push([tip,h+rise]);
 if(h)path.push([-a,h]);
 if(door){
  const gap=Math.min(.402,w*.153,(h+rise)*.187);
  path.splice(1,0,[-gap,0],[gap,0]);
 }
 const world=([u,v])=>f.origin.clone().addScaledVector(f.x,u).addScaledVector(f.y,v).addScaledVector(f.z,-thick/2);
 const count=path.length;
 for(let i=0;i<count;i++){
  // The door is an opening. Both feet still have a paintable lower edge.
  if(door&&i===1)continue;
  const start=world(path[i]),end=world(path[(i+1)%count]);
  const x=f.z.clone().negate(),y=end.sub(start),height=y.length();
  if(height<.001)continue;
  y.normalize();
  const z=x.clone().cross(y);
  faces['edge:'+key+':'+i]={origin:start,x,y,z,width:thick/2,height,edge:key,index:i,count,
   rot:new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,y,z))};
 }
}

export function crossing(a,b){
 if(!a?.edge||a.edge!==b?.edge)return;
 if((a.index+1)%a.count===b.index)return [1,0];
 if((b.index+1)%a.count===a.index)return [0,1];
}
