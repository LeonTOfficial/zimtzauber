import {Vector3} from 'three';
import {axis,ends,flat,frame,outside,rd,tent,thickness as thick} from './freestyle.js';
const v=(...p)=>new Vector3(...p);
const sub=(a,b)=>a.clone().sub(b);
const position=b=>v(b.x,b.y,b.z);
const point=(f,x,y,z)=>f.origin.clone().addScaledVector(f.x,x).addScaledVector(f.y,y).addScaledVector(f.z,z);
const local=(f,p)=>[f.x,f.y,f.z].map(dir=>rd(sub(p,f.origin).dot(dir)));
const horizontal=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
const epsilon=.045;
const isWall=b=>!flat(b);
const touching=(a,b)=>Math.abs(a-b)<epsilon;

function baseSegments(b){
 const [a,c]=ends(b);
 if(b.t!=='port')return [[a,c]];
 const gap=Math.min(.402,b.w*.153,(b.h+b.r)*.187)+.045;
 return [[a,position(b).addScaledVector(axis(b),-gap)],[position(b).addScaledVector(axis(b),gap),c]];
}

// Trim a potential contact to the actual length supported by the other biscuit.
function clip(p,q,limits){
 let lo=0,hi=1;
 for(const [a,b,min,max] of limits){
  if(Math.abs(b-a)<1e-6){if(a<min||a>max)return;continue}
  const u=(min-a)/(b-a),w=(max-a)/(b-a);
  lo=Math.max(lo,Math.min(u,w));hi=Math.min(hi,Math.max(u,w));
  if(lo>=hi)return;
 }
 return [p.clone().lerp(q,lo),p.clone().lerp(q,hi)];
}
function onSlab(wall,floor,add){
 if(!touching(wall.y,floor.y+thick))return;
 for(const [a,b] of baseSegments(wall)){
  const rel=position(floor);
  const line=clip(a,b,[[axis(floor),floor.w],[outside(floor),floor.h]].map(([dir,size])=>[
   sub(a,rel).dot(dir),sub(b,rel).dot(dir),-size/2-.022,size/2+.022]));
  if(line)add(...line);
 }
}
function wallEdges(b){
 const [p,q]=ends(b);
 p.y=q.y=b.y+b.h;
 if(!b.r)return [[p,q]];
 const peak=position(b);peak.y+=b.h+b.r;
 return [[p,peak],[peak,q]];
}
function walls(a,b,add){
 // A gable can sit directly on another wall.
 for(const [u,l] of [[a,b],[b,a]]){
  if(!l.r&&touching(u.y,l.y+l.h)&&Math.abs(axis(l).dot(axis(u)))>.992){
   const n=outside(l),e=axis(l);
   for(const [p,q] of baseSegments(u)){
    const start=sub(p,position(l)),end=sub(q,position(l));
    if(Math.max(Math.abs(start.dot(n)),Math.abs(end.dot(n)))>.14)continue;
    const line=clip(p,q,[[start.dot(e),end.dot(e),-l.w/2,l.w/2]]);
    if(line)add(...line);
   }
  }
 }
 const y=Math.max(a.y,b.y),h=Math.min(a.y+a.h,b.y+b.h);
 if(h-y<.1)return;
 // Corners and T-junctions use the shared vertical length only.
 for(const [u,l] of [[a,b],[b,a]]){
  for(const p of ends(u)){
   const e=axis(l),t=sub(p,position(l)).dot(e);
   if(Math.abs(t)>l.w/2+.14)continue;
   if(Math.abs(e.dot(axis(u)))>.98&&Math.abs(t)<l.w/2-.07)continue;
   const q=position(l).addScaledVector(e,Math.max(-l.w/2,Math.min(l.w/2,t)));
   if(horizontal(p,q)>.166)continue;
   const m=p.lerp(q,.5);m.y=y;
   add(m,m.clone().setY(h));
  }
 }
}
function roofWall(roof,wall,add){
 const f=frame(roof);
 for(const [p,q] of wallEdges(wall)){
  const a=local(f,p),b=local(f,q);
  if(Math.abs(a[2]-b[2])>.16)continue;
  if([a,b].some(r=>r[2]<-thick-.11||r[2]>.028))continue;
  const limits=[[a[1],b[1],-.045,roof.h+.035]];
  if(tent(roof)){
   // The width of a tent face decreases towards its apex.
   for(const j of [-1,1]){
    const edge=r=>j*(r[0]-roof.tip*roof.w*r[1]/roof.h)-roof.w/2*(1-r[1]/roof.h);
    limits.push([edge(a),edge(b),-Infinity,.045]);
   }
  }else limits.push([a[0],b[0],-roof.w/2,roof.w/2]);
  const line=clip(p,q,limits);
  if(!line)continue;
  const n=outside(wall);
  if(n.dot(sub(position(wall),position(roof)))<0)n.negate();
  add(...line.map(x=>x.clone().addScaledVector(n,thick*.58).addScaledVector(f.z,-.025)));
 }
}
function rim(b){
 const f=frame(b),w=b.w/2;
 const a=[[-w,0],[w,0],...(tent(b)?[[b.tip*b.w,b.h]]:[[w,b.h],[-w,b.h]])].map(([x,y])=>point(f,x,y,-.032));
 return a.map((p,i)=>[p,a[(i+1)%a.length]]);
}
function matchingRims(a,b,add){
 for(const [p,q] of rim(a))for(const [r,s] of rim(b)){
  const e=sub(q,p).normalize(),u=sub(r,p),w=sub(s,p);
  if(Math.abs(e.dot(sub(s,r).normalize()))<.994||Math.max(u.clone().cross(e).length(),w.clone().cross(e).length())>.145)continue;
  const line=clip(r,s,[[u.dot(e),w.dot(e),0,p.distanceTo(q)]]);
  if(line){
   const lift=frame(a).z.add(frame(b).z).normalize().multiplyScalar(.049);
   add(...line.map(x=>x.clone().lerp(p.clone().addScaledVector(e,sub(x,p).dot(e)),.5).add(lift)));
  }
 }
}

export function connections(b,blocks){
 const f=frame(b),out=[];
 const push=(id,a,c)=>{
  if(a.distanceTo(c)<.085)return;
  if(out.some(j=>j.a.distanceTo(a)<.09&&j.c.distanceTo(c)<.09||j.c.distanceTo(a)<.09&&j.a.distanceTo(c)<.09))return;
  out.push({id,a,c});
 };
 for(const o of blocks){
  if(o.id===b.id)continue;
  const add=(a,c)=>push(o.id,a,c);
  if(isWall(b)&&isWall(o))walls(b,o,add);
  else if(isWall(b)||isWall(o)){
   const [wall,slab]=isWall(b)?[b,o]:[o,b];
   if(slab.t==='floor')onSlab(wall,slab,add);else roofWall(slab,wall,add);
  }else matchingRims(b,o,add);
 }
 // The board itself supports a loose wall, but a floor is already a stable base.
 if(isWall(b)&&touching(b.y,0))for(const [a,c] of baseSegments(b))push(0,a,c);
 return out.map(({id,a,c})=>({id,line:[local(f,a),local(f,c)]}));
}
export function locked(b,bs){
 return !!b.glued||bs.some(o=>o.joints?.some(j=>j.id===b.id));
}
// A doorway has two separate seams with the same supporting plate.
// Compare their actual endpoints, including joints saved on the opposite piece.
export function available(b,bs){
 if(b.glued&&!b.joints)return [];
 const f=frame(b);
 const existing=[];
 for(const o of bs){
  if(!o.joints)continue;
  const other=o===b?f:frame(o);
  for(const j of o.joints){
   if(o!==b&&j.id!==b.id)continue;
   existing.push({id:o===b?j.id:o.id,points:j.line.map(p=>point(other,...p))});
  }
 }
 return connections(b,bs).filter(j=>{
  const [a,c]=j.line.map(p=>point(f,...p));
  return !existing.some(({id,points:[p,q]})=>id===j.id&&(
   a.distanceTo(p)<.09&&c.distanceTo(q)<.09||
   a.distanceTo(q)<.09&&c.distanceTo(p)<.09));
 });
}
export function bond(b,joins){
 if(!joins.length)return;
 b.joints=[...(b.joints||[]),...joins];b.glued=true;delete b.partial;
}
export function release(b,bs){
 b.glued=false;delete b.partial;delete b.joints;
 for(const o of bs){
  if(!o.joints)continue;
  o.joints=o.joints.filter(j=>j.id!==b.id);
  if(!o.joints.length){delete o.joints;o.glued=false}
 }
}
export function glueNew(parts,blocks,automatic,width=22){
 for(const part of parts){part.glued=false;delete part.joints;delete part.partial}
 if(automatic)for(const part of parts){part.glueWidth=width;bond(part,available(part,blocks))}
}
