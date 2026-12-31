import {clamp,rd,tent} from './freestyle.js';
// Fit a quadratic arc in coordinates aligned with the two endpoints.
// Leave loops and gestures with multiple bends untouched.
export function refine(pts,f){
 if(pts.length<3)return;
 const [x,y]=pts[0],last=pts.at(-1),w=f.width,h=f.height;
 const dx=(last[0]-x)*w,dy=(last[1]-y)*h,l=dx*dx+dy*dy;
 if(l<.012)return;
 const samples=pts.map(([a,b])=>{
  const u=(a-x)*w,v=(b-y)*h,t=(u*dx+v*dy)/l;
  return {t,q:4*t*(1-t),z:(v*dx-u*dy)/l};
 });
 if(samples.some(({t},i)=>t<-.08||t>1.08||i&&samples[i-1].t>t+.09))return;
 let bend=samples.reduce((n,p)=>n+p.q*p.z,0)/Math.max(.001,samples.reduce((n,p)=>n+p.q*p.q,0));
 if(Math.abs(bend)<.065)bend=0;
 if(samples.some(p=>Math.abs(p.z-p.q*bend)>.115))return;
 return Array.from({length:41},(_,i)=>{
  const t=i/40,z=bend*4*t*(1-t);
  return [rd(x+(dx*t-dy*z)/w),rd(y+(dy*t+dx*z)/h)];
 });
}
export function outline(ds,s){
 const f=ds.faces[s],b=ds.c.blocks?.find(o=>o.id===Number(s.slice(1)));
 if(f.door)return [[0,0],[0,1]];
 let a=[[-1,0],[1,0]];
 if(b&&tent(b))a.push([(s[0]==='b'?-2:2)*b.tip,1]);
 else if(b?.r||s==='front'||s==='back'){
  const e=b?b.h/f.height:1;
  if(e)a.push([1,e]);
  a.push([0,b?1:2]);if(e)a.push([-1,e]);
 }else a.push([1,1],[-1,1]);
 if(b?.t==='port'){
  const {d,v}=ds.faces['i'+b.id].door;
  a.push([-d/f.width,0]);
  for(let i=0;i<=24;i++)a.push([-d*Math.cos(Math.PI*i/24)/f.width,(v+d*Math.sin(Math.PI*i/24))/f.height]);
  a.push([d/f.width,0]);a=a.slice(1);
 }
 a.push(a[0]);return a;
}
export function nearestBorder(ds,p){
 const f=ds.faces[p.s],path=outline(ds,p.s);
 let best=Infinity,point;
 for(let i=1;i<path.length;i++){
  const [x,y]=path[i-1],dx=(path[i][0]-x)*f.width,dy=(path[i][1]-y)*f.height;
  const u=(p.x-x)*f.width,v=(p.y-y)*f.height;
  const t=clamp((u*dx+v*dy)/(dx*dx+dy*dy||1),0,1),dist=Math.hypot(u-t*dx,v-t*dy);
  if(dist<best){best=dist;point=[rd(x+t*dx/f.width),rd(y+t*dy/f.height)]}
 }
 return point;
}
// Intermediate points keep the curved tube from bowing out at sharp corners.
export function perimeter(ds,s){
 const path=outline(ds,s),f=ds.faces[s],pts=[path[0]];
 for(let i=1;i<path.length;i++){
  const [x,y]=path[i-1],dx=path[i][0]-x,dy=path[i][1]-y;
  const n=Math.ceil(Math.hypot(dx*f.width,dy*f.height)/.145);
  for(let j=1;j<=n;j++)pts.push([rd(x+dx*j/n),rd(y+dy*j/n)]);
 }
 return pts;
}
