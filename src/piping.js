import {clamp,rd,tent} from './freestyle.js';
// Fit a quadratic arc in coordinates aligned with the two endpoints.
// Leave irregular loops and gestures with multiple bends untouched.
export function refine(pts,f){
 if(pts.length<3)return;
 if(pts.length>=5){
  const w=f.width,h=f.height,peak=f.peakHeight||h;
  const coords=samplesAlong(pts.map(([x,y])=>[x*w,y>1?h+(y-1)*peak:y*h]));
  const clean=rectangle(coords)||fitRound(coords,{width:1,height:1});
  if(clean)return clean.map(([x,y])=>[rd(x/w),rd(y>h?1+(y-h)/peak:y/h)]);
 }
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
 if(f.edge||f.ridge||f.door)return [[0,0],[0,1]];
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

// Fit in physical surface units so a rectangular biscuit doesn't stretch circles.
function fitRound(pts,{width:w,height:h}){
 const n=pts.length;
 if(n<8)return;
 const x=pts.reduce((a,p)=>a+p[0],0)*w/n,y=pts.reduce((a,p)=>a+p[1],0)*h/n;
 const local=pts.map(([u,v])=>[u*w-x,v*h-y]);
 let xx=0,yy=0,xy=0,xr=0,yr=0;
 for(const [u,v] of local){
  const r2=u*u+v*v;
  xx+=u*u;yy+=v*v;xy+=u*v;xr+=u*r2;yr+=v*r2;
 }
 const det=2*(xx*yy-xy*xy);
 if(det<1e-8)return;
 const cx=(xr*yy-yr*xy)/det,cy=(yr*xx-xr*xy)/det;
 const radii=local.map(([u,v])=>Math.hypot(u-cx,v-cy));
 const radius=radii.reduce((a,b)=>a+b)/n;
 if(radius<.055||radius>5)return;
 const errors=radii.map(r=>Math.abs(r/radius-1));
 if(Math.max(...errors)>.37||errors.reduce((a,e)=>a+e*e,0)/n>.027)return;
 const angles=local.map(([u,v])=>Math.atan2(v-cy,u-cx));
 let sweep=0,length=0;
 for(let i=1;i<n;i++){
  const diff=angles[i]-angles[i-1],step=Math.atan2(Math.sin(diff),Math.cos(diff));
  if(Math.abs(step)>1.05)return;
  sweep+=step;length+=Math.abs(step);
 }
 const span=Math.abs(sweep),pi=Math.PI;
 if(length>span*1.38)return;
 const full=Math.abs(span-2*pi)<1.02;
 if(!full&&Math.abs(span-pi)>.82)return;
 const turn=Math.sign(sweep)*(full?2*pi:pi),steps=full?80:40;
 const start=angles[0]+(sweep-turn)/2;
 return Array.from({length:steps+1},(_,i)=>{
  const t=start+turn*i/steps;
  return [rd((x+cx+radius*Math.cos(t))/w),rd((y+cy+radius*Math.sin(t))/h)];
 });
}

// Resample by arc length. Pausing in a corner shouldn't bias the fit.
function samplesAlong(path){
 const distances=[0];
 for(let i=1;i<path.length;i++){
  const [x,y]=path[i-1],[u,v]=path[i];
  distances.push(distances[i-1]+Math.hypot(u-x,v-y));
 }
 const total=distances.at(-1);
 if(total<.12)return path;
 let i=1;
 return Array.from({length:65},(_,j)=>{
  const d=total*j/64;
  while(i<path.length-1&&distances[i]<d)i++;
  const k=(d-distances[i-1])/(distances[i]-distances[i-1]||1);
  return path[i-1].map((x,n)=>x+(path[i][n]-x)*k);
 });
}
function rectangle(pts){
 const [x,y]=pts[0],[u,v]=pts.at(-1);
 let best;
 for(let deg=0;deg<90;deg+=2){
  const angle=deg*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
  const a=pts.map(([x,y])=>x*c+y*s),b=pts.map(([x,y])=>y*c-x*s);
  const l=Math.min(...a),r=Math.max(...a),t=Math.min(...b),d=Math.max(...b);
  const w=r-l,h=d-t,k=Math.min(w,h);
  if(k<.07||Math.hypot(x-u,y-v)>.34*k)continue;
  const corners=[[l,t],[r,t],[r,d],[l,d]];
  const errors=a.map((z,i)=>Math.min(z-l,r-z,b[i]-t,d-b[i]));
  const score=Math.sqrt(errors.reduce((sum,e)=>sum+e*e,0)/a.length)/k;
  if(score>.084||score>=(best?.score??Infinity))continue;
  if(corners.some(([m,n])=>!a.some((z,i)=>Math.hypot(z-m,b[i]-n)<k*.16)))continue;
  best={score,points:corners.map(([m,n])=>[m*c-n*s,m*s+n*c])};
 }
 if(!best)return;
 const corners=best.points;
 return Array.from({length:65},(_,j)=>{
  const side=Math.floor(j/16)%4;
  return corners[side].map((v,i)=>v+(corners[(side+1)%4][i]-v)*(j%16)/16);
 });
}
